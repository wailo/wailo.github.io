import assert from 'node:assert/strict'
import test from 'node:test'
import { applyJoystickChanges } from '../src/JoystickControls.ts'
import { RemoteCallManager } from '../src/RemoteCallManager.ts'

const fields = {
  throttle: 'engine_throttle_position',
  reverseCommand: 'engine_throttle_reverser_position',
  aileron: 'aileron_position',
  elevator: 'elevator_position',
  rudder: 'rudder_position',
  mixture: 'engine_mixture_position',
  flaps: 'flaps_selector_position',
  gear: 'landing_gear_selector_position',
  aileronTrim: 'aileron_trim_position',
  elevatorTrim: 'elevator_trim_position',
  rudderTrim: 'rudder_trim_position',
}
const switchFields = [
  'parking_brake',
  'engine_fuel_switch_state',
  'engine_1_fuel_switch_state',
  'engine_2_fuel_switch_state',
  'engine_3_fuel_switch_state',
  'engine_4_fuel_switch_state',
]

function fixture() {
  const calls = []
  const model = {}
  for (const field of Object.values(fields)) {
    model[field] = 0
    model[`set_${field}`] = function (value) {
      assert.equal(this, model)
      calls.push([field, value])
      this[field] = value
    }
  }
  for (const field of switchFields) {
    model[field] = false
    model[`set_${field}`] = function (value) {
      assert.equal(this, model)
      calls.push([field, value])
      this[field] = value
    }
  }
  return { model, calls }
}

test('throttle motion only updates throttle, preserving other live controls', () => {
  const { model, calls } = fixture()
  model.elevator_position = 0.7
  applyJoystickChanges(model, { throttle: 0.5 })
  assert.deepEqual(calls, [['engine_throttle_position', 0.5]])
  assert.equal(model.elevator_position, 0.7)
  applyJoystickChanges(model, { throttle: 0.5 })
  assert.equal(calls.length, 1)
})

test('stick release applies final zero values and leaves trim untouched', () => {
  const { model, calls } = fixture()
  applyJoystickChanges(model, { aileron: 0.3, elevator: -0.2 })
  applyJoystickChanges(model, { aileron: 0, elevator: 0 })
  assert.equal(calls.length, 4)
  assert.deepEqual(calls.slice(-2), [
    ['aileron_position', 0],
    ['elevator_position', 0],
  ])
})

test('every supported control maps to its setter; unsupported mixture is ignored', () => {
  const { model, calls } = fixture()
  for (const key of Object.keys(fields)) applyJoystickChanges(model, { [key]: 1 })
  assert.equal(calls.length, Object.keys(fields).length)
  delete model.set_engine_throttle_reverser_position
  delete model.set_engine_mixture_position
  applyJoystickChanges(model, { mixture: 0 })
  assert.equal(calls.length, 11)
})

test('invalid or absent values do not call setters', () => {
  const { model, calls } = fixture()
  applyJoystickChanges(model, { throttle: NaN, elevator: Infinity, rudder: undefined, unknown: 1 })
  assert.deepEqual(calls, [])
})

test('one changed axis results in one mirrored call per peer, not seven', () => {
  const { model } = fixture()
  const messages = Array.from({ length: 30 }, () => [])
  const manager = new RemoteCallManager((call) => messages.forEach((peer) => peer.push(call)))
  manager.wrapObject('flightModel', model, ['set_'])
  applyJoystickChanges(model, { throttle: 0.5 })
  applyJoystickChanges(model, { throttle: 0.5 })
  assert.equal(
    messages.reduce((sum, peer) => sum + peer.length, 0),
    30,
  )
  assert.equal(messages[0][0].path.at(-1), 'set_engine_throttle_position')
})

test('a switch change writes only that switch, and only when its value changes', () => {
  const { model, calls } = fixture()
  applyJoystickChanges(model, { switches: { parking_brake: true } })
  assert.deepEqual(calls, [['parking_brake', true]])
  assert.equal(model.parking_brake, true)

  // The metadata getter has already caught up, so the same command is a no-op.
  applyJoystickChanges(model, { switches: { parking_brake: true } })
  assert.equal(calls.length, 1)
})

test('engine fuel switches are independent', () => {
  const { model, calls } = fixture()
  applyJoystickChanges(model, { switches: { engine_2_fuel_switch_state: true } })
  assert.deepEqual(calls, [['engine_2_fuel_switch_state', true]])
  assert.equal(model.engine_1_fuel_switch_state, false)
  assert.equal(model.engine_3_fuel_switch_state, false)
  assert.equal(model.engine_4_fuel_switch_state, false)
  assert.equal(model.parking_brake, false)
})

test('unknown or malformed switches are ignored', () => {
  const { model, calls } = fixture()
  delete model.set_parking_brake
  applyJoystickChanges(model, {
    switches: {
      parking_brake: true,
      unknown_switch: true,
      engine_fuel_switch_state: 'on',
    },
  })
  assert.deepEqual(calls, [])
})

test('switching a system leaves every axis untouched', () => {
  const { model, calls } = fixture()
  model.elevator_position = 0.7
  applyJoystickChanges(model, { switches: { parking_brake: true } })
  assert.deepEqual(calls, [['parking_brake', true]])
  assert.equal(model.elevator_position, 0.7)
  assert.equal(model.engine_throttle_position, 0)
})

test('a switch change mirrors one setter call per peer', () => {
  const { model } = fixture()
  const messages = Array.from({ length: 30 }, () => [])
  const manager = new RemoteCallManager((call) => messages.forEach((peer) => peer.push(call)))
  manager.wrapObject('flightModel', model, ['set_'])
  applyJoystickChanges(model, { switches: { parking_brake: true } })
  assert.equal(
    messages.reduce((sum, peer) => sum + peer.length, 0),
    30,
  )
  assert.equal(messages[0][0].path.at(-1), 'set_parking_brake')
})
