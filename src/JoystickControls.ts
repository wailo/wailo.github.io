import type { JoystickInput } from './components/Joystick.vue'

const fields = {
  aileron: 'aileron_position',
  elevator: 'elevator_position',
  rudder: 'rudder_position',
  throttle: 'engine_throttle_position',
  reverseCommand: 'engine_throttle_reverser_position',
  mixture: 'engine_mixture_position',
  flaps: 'flaps_selector_position',
  gear: 'landing_gear_selector_position',
  aileronTrim: 'aileron_trim_position',
  elevatorTrim: 'elevator_trim_position',
  rudderTrim: 'rudder_trim_position',
} as const

type Field = (typeof fields)[keyof typeof fields]
type JoystickModel = Partial<Record<Field, number>> & {
  set_aileron_position(value: number): unknown
  set_elevator_position(value: number): unknown
  set_rudder_position(value: number): unknown
  set_engine_throttle_position(value: number): unknown
  set_engine_throttle_reverser_position?(value: number): unknown
  set_engine_mixture_position?(value: number): unknown
  set_flaps_selector_position(value: number): unknown
  set_landing_gear_selector_position(value: number): unknown
  set_aileron_trim_position(value: number): unknown
  set_elevator_trim_position(value: number): unknown
  set_rudder_trim_position(value: number): unknown
}

/**
 * Apply only the controls the user touched, through the existing mirrored setters.
 *
 * Throttle moves carry exactly one thrust channel (see throttleFromSlider): the
 * engine treats the two setters as one lever, so writing both would let the
 * reverser write stomp a forward throttle back to idle.
 *
 * Switches are keyed by metadata id (`parking_brake`, `engine_1_fuel_switch_state`)
 * and only written when the model already exposes the same boolean, so an
 * aircraft without that switch is a no-op rather than a stray setter call.
 */
export function applyJoystickChanges(model: JoystickModel, changes: Partial<JoystickInput>) {
  const keys = Object.keys(changes).filter((key): key is keyof typeof fields => key in fields)
  for (const key of keys) {
    const field = fields[key]
    const value = changes[key]
    if (value === undefined || !Number.isFinite(value) || value === model[field]) continue
    model[`set_${field}`]?.(value)
  }

  for (const [id, value] of Object.entries(changes.switches ?? {})) {
    if (typeof value !== 'boolean') continue
    const target = model as Record<string, unknown>
    if (typeof target[id] !== 'boolean' || target[id] === value) continue
    const setter = target[`set_${id}`]
    if (typeof setter === 'function') (setter as (next: boolean) => unknown).call(model, value)
  }
}
