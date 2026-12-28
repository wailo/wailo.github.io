import { computed, ref, shallowRef, nextTick } from 'vue'
import * as metadata from '../../src/wasm/generated/flightsimulator_exec_meta.ts'
import { trackSimulationValues } from '../../src/SimulationValues.ts'
import { componentScript, declarations, evaluate } from './vue-script.mjs'

export function model(name = 'b747', overrides = {}) {
  const Model = name === 'c172' ? c172 : b747
  return new Model(overrides)
}

// The generated catalog dispatches on `constructor.name`, matching the embind
// classes, so fixtures must be real instances rather than object literals.
class b747 {
  constructor(overrides = {}) {
    Object.assign(
      this,
      {
        name: 'b747',
        altitude_ft: 1000,
        aoa_deg: 3,
        pitch_deg: 5,
        speed_indicated_knots: 100,
        autopilot_altitude_hold: false,
        autopilot_altitude_target: 2000,
        autopilot_master_switch: false,
        radio_nav_ils_active: 11050,
        radio_crs: 0,
        fcu_mode: 0,
        fcu_nav_switch1: 1,
        fcu_nav_switch2: 1,
        fcu_data_mode: 0,
        engine_throttle_position: 0.5,
        set_autopilot_master_switch(value) {
          this.autopilot_master_switch = value
        },
        set_radio_nav_ils_active(value) {
          this.radio_nav_ils_active = value
        },
        set_radio_crs(value) {
          this.radio_crs = value
        },
        set_fcu_mode(value) {
          this.fcu_mode = value
        },
        set_fcu_nav_switch1(value) {
          this.fcu_nav_switch1 = value
        },
        set_fcu_nav_switch2(value) {
          this.fcu_nav_switch2 = value
        },
        set_fcu_data_mode(value) {
          this.fcu_data_mode = value
        },
        set_autopilot_altitude_hold(value) {
          this.autopilot_altitude_hold = value
        },
        set_autopilot_altitude_target(value) {
          this.autopilot_altitude_target = value
        },
        set_engine_throttle_position(value) {
          this.engine_throttle_position = value
        },
      },
      overrides,
    )
  }
}

class c172 extends b747 {
  constructor(overrides = {}) {
    super(overrides)
    this.name = 'c172'
  }
}

export function world(id = 'EGLL') {
  return {
    id,
    airport_name: 'Heathrow',
    pavements_visible: true,
    runways_visible: true,
    lights_visible: false,
    set_pavements_visible(value) {
      this.pavements_visible = value
    },
    set_runways_visible(value) {
      this.runways_visible = value
    },
    set_lights_visible(value) {
      this.lights_visible = value
    },
  }
}

export function simPropertiesFixture() {
  const counts = { aircraft: 0, simulation: 0, autopilot: 0, world: 0 }
  const deps = {
    computed,
    ref,
    shallowRef,
    nextTick,
    trackSimulationValues,
    // These tests exercise catalog rebuilds, not remote mirroring.
    manager: undefined,
    rawSimulationWorldGetter: undefined,
    wrappedSimulationWorld: null,
    getFlightModelParameters: (...args) => {
      counts.aircraft++
      return metadata.getFlightModelParameters(...args)
    },
    get_Parameters_graphics: (...args) => {
      counts.simulation++
      return metadata.get_Parameters_graphics(...args)
    },
    get_Parameters_World: (...args) => {
      counts.world++
      return metadata.get_Parameters_World(...args)
    },
    getAutopilotProperties: (...args) => {
      counts.autopilot++
      return metadata.getAutopilotProperties(...args)
    },
    FlightSimModule: {
      flightModel: model(),
      simulation: {
        simulation_pause: false,
        flight_model_id: 1,
        flight_model: 1,
        airport_world_id: 1,
        world: world(),
      },
      GRAPHICSEFlightModel: { B747: 1, C172: 0 },
    },
    LayoutTypes: { INSTRUCTOR: 'instructor', PILOT: 'pilot' },
    layout: ref('instructor'),
    isDarkMode: ref(false),
    isVisuals: ref(true),
    isMapOpen: ref(false),
    openLayersMapRef: ref(null),
    dataDisplayRef: ref(null),
    simFunctions: {
      setLayout(value) {
        deps.layout.value = value
      },
      setVisuals(value) {
        deps.isVisuals.value = value
      },
    },
    toggleFullscreen() {},
    toggleTheme() {
      deps.isDarkMode.value = !deps.isDarkMode.value
    },
    lastAirportWorldId: 1,
    // Mirrors the generated fetchSimData: the engine reports a reallocated
    // airport world through `airport_world_id`, not through the handle identity.
    fetchSimData(module, onFlightModelChange, onAirportWorldChange) {
      onFlightModelChange()
      if (module.simulation.airport_world_id === deps.lastAirportWorldId) return
      deps.lastAirportWorldId = module.simulation.airport_world_id
      onAirportWorldChange?.()
    },
  }
  const source = componentScript('Sim')
  const surfaceSource = componentScript('ControlsBody')
  const names = [
    'renderSignal',
    'activeAircraftType',
    'layoutControls',
    'flightModelProps',
    'simulationProperties',
    'simulationControlsProps',
    'allSimProps',
    'simulationPanelControls',
    'autopilotControls',
    'autopilotEngaged',
    'groupedSimProps',
    'navigationControls',
    'radioControls',
    'enumDisplayName',
    'navigationStatus',
    'radioStatus',
    'computedJoystickInputs',
    'computedJoystickOptions',
    'metadataModel',
    'metadataSimulation',
    'metadataModelId',
    'rebuildSimulationProperties',
    'initFlightModelParams',
    'simDisposed',
    'updateSim',
  ]
  const surfaceNames = ['flightModelFilter', 'filteredGroupedSimProps']
  const api = evaluate(
    `${declarations(source, names)}
    const props = { get groups() { return groupedSimProps.value } }
    ${declarations(surfaceSource, surfaceNames)}; return {
    ${[...names, ...surfaceNames].filter((name) => !['simDisposed', 'metadataModel', 'metadataSimulation', 'metadataModelId'].includes(name)).join(',')},
    dispose() { simDisposed = true },
  }`,
    deps,
  )
  return { ...api, deps, counts }
}
