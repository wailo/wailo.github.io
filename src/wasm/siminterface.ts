import MainModuleFactory, {
  b747,
  c172,
  graphics,
  EmbindModule,
  World,
  type MainModule,
} from './generated/flightsimulator_exec'

export {
  getFlightModelParameters,
  // The generated `getSimulationControlsParameters` spreads the embind handle,
  // which has no own properties, so callers bind the graphics catalog directly.
  get_Parameters_graphics,
  // Airport layers live on the world object, not on `simulation`.
  get_Parameters_World,
  getAutopilotProperties,
  fetchSimData,
  type SimulationProperties,
  type AutopilotProperties,
} from './generated/flightsimulator_exec_meta'
export type FlightModelInstance = b747 | c172
export { type b747, type c172 } from './generated/flightsimulator_exec'
export type ExtendedMainModule = { flightModel: FlightModelInstance } & {
  simulation: graphics
} & { world: World } & EmbindModule
export { type graphics } from './generated/flightsimulator_exec'

export enum LayoutTypes {
  INSTRUCTOR = 'instructor',
  PILOT = 'pilot',
}

export async function initializeModule(options: any): Promise<[MainModule, ExtendedMainModule]> {
  const module: MainModule = await MainModuleFactory(options)
  const simulation: graphics = module.graphics.getContext()
  const world = simulation.world
  if (!world) {
    throw new Error('Failed to initialize simulation world')
  }
  const flightModel: FlightModelInstance = simulation.set_flight_model_b747()
  const extendedModule = Object.assign(module, { flightModel, simulation, world })
  return [module, extendedModule as ExtendedMainModule]
}
