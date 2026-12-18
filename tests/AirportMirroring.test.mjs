import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const sim = readFileSync(new URL('../src/components/Sim.vue', import.meta.url), 'utf8')

test('airport world layer toggles are wrapped when the world handle is captured', () => {
  assert.match(
    sim,
    /if \(manager && world\) manager\.wrapObject\('FlightSimModule\.simulation\.world', world, \['set'\]\)/,
    'the world handle used by the layer catalog must be wrapped for mirroring',
  )
})

test('approach reposition goes through the wrapped module function', () => {
  assert.match(
    sim,
    /remoteManager\.wrapObject\('FlightSimModule\.approach', approachCalls, \['approachReposition'\]\)/,
  )
  assert.match(
    sim,
    /FlightSimModule\.approachReposition = approachCalls\.approachReposition/,
    'direct script calls on the module must use the wrapped holder too',
  )
  const reposition = sim.slice(
    sim.indexOf('const repositionApproach'),
    sim.indexOf('const setApproachCourse'),
  )
  assert.match(reposition, /module\.approachReposition\(/)
  assert.doesNotMatch(reposition, /approachCalls\.approachReposition\(/)
})

test('simulation.world publishes the wrapped handle to direct callers', () => {
  assert.match(sim, /Object\.defineProperty\(simulation, 'world', \{/)
  assert.match(sim, /rawSimulationWorldGetter\.call\(module\.simulation\)/)
  assert.match(
    sim,
    /if \(manager && world\) manager\.wrapObject\('FlightSimModule\.simulation\.world', world, \['set'\]\)/,
  )
  assert.match(sim, /wrappedSimulationWorld = world/)
})

test('the remote manager exists before the first world catalog is built', () => {
  const mount = sim.slice(sim.indexOf('onMounted(async () => {'))
  assert.ok(mount.length > 0)
  const managerIndex = mount.indexOf('manager = createRemoteManager(FlightSimModule)')
  assert.ok(managerIndex >= 0, 'onMounted must create the remote manager')
  const initIndex = mount.indexOf('initFlightModelParams()', managerIndex)
  assert.ok(initIndex > managerIndex, 'the manager must be created before initFlightModelParams()')
})
