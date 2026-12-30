import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { computed, reactive, ref } from 'vue'
import { componentScript, declarations, evaluate } from './helpers/vue-script.mjs'

const airportBody = componentScript('AirportBody')
const sim = readFileSync(new URL('../src/components/Sim.vue', import.meta.url), 'utf8')
const airportSurface = readFileSync(
  new URL('../src/components/AirportSurface.vue', import.meta.url),
  'utf8',
)

test('approach placement defaults to the active model speed until edited', () => {
  const props = reactive({ aircraftType: 'B747' })
  const api = evaluate(
    `${declarations(airportBody, [
      'defaultSpeedKt',
      'speedDraft',
      'speedSetByThreshold',
      'speedInput',
      'targetSpeedKt',
    ])}
     return { defaultSpeedKt, speedDraft, speedInput, targetSpeedKt }`,
    { computed, ref, props },
  )
  assert.equal(api.defaultSpeedKt.value, 180)
  assert.equal(api.speedInput.value, '180')
  assert.equal(api.targetSpeedKt.value, 180)

  props.aircraftType = 'C172'
  assert.equal(api.defaultSpeedKt.value, 80)
  assert.equal(api.speedInput.value, '80')
  assert.equal(api.targetSpeedKt.value, 80)

  api.speedDraft.value = '95'
  assert.equal(api.targetSpeedKt.value, 95)
  api.speedDraft.value = 'not a number'
  assert.equal(api.targetSpeedKt.value, 80)
})

test('the selected approach displays its ILS frequency in MHz', () => {
  const formatFrequency = evaluate(
    `${declarations(airportBody, ['formatFrequency'])}; return formatFrequency`,
    {},
  )
  assert.equal(formatFrequency(11030), '110.30 MHz')
  assert.equal(formatFrequency(0), '—')
})

test('the airport panel reuses the Controls active_airport enum control', () => {
  const props = reactive({
    airportControl: {
      id: 'active_airport',
      label: 'Airport',
      type: 'enum',
      inputValue: 2,
      enumValues: [
        { enumName: 'EHAM', enumValue: 1 },
        { enumName: 'EGLL', enumValue: 2 },
      ],
    },
  })
  const emitted = []
  const api = evaluate(
    `${declarations(airportBody, ['airportOptions', 'activeAirport', 'selectAirport'])}
     return { airportOptions, activeAirport, selectAirport }`,
    { computed, props, emit: (...args) => emitted.push(args) },
  )

  assert.equal(api.activeAirport.value, 2)
  assert.deepEqual(
    api.airportOptions.value.map((option) => option.enumName),
    ['EHAM', 'EGLL'],
  )
  api.selectAirport({ target: { value: '1' } })
  assert.deepEqual(emitted, [['select-airport', 1]])
})

test('switching airport from the panel runs the control setter and refreshes the view', () => {
  const source = componentScript('Sim')
  const order = []
  const selectAirport = evaluate(
    `${declarations(source, ['selectAirport'])}; return selectAirport`,
    {
      airportControl: {
        value: {
          setterFunc: (airport) => order.push(['setter', airport]),
        },
      },
      invalidateAirportLayout: () => order.push('invalidate'),
      refreshAirportView: () => order.push('refresh'),
    },
  )

  selectAirport(2)
  assert.deepEqual(order, [['setter', 2], 'invalidate', 'refresh'])
})

test('the airport surface forwards the airport selector to its body', () => {
  assert.match(airportSurface, /airportControl\?: SimulationProperties \| null/)
  assert.match(airportSurface, /:airport-control="props\.airportControl"/)
  assert.match(airportSurface, /@select-airport="\(airport: number \| string\) => emit\('select-airport', airport\)"/)
  assert.equal((sim.match(/:airport-control="airportControl"/g) ?? []).length, 2)
  assert.equal((sim.match(/@select-airport="selectAirport"/g) ?? []).length, 2)
})

test('the airport panel forwards the active aircraft type to its placement controls', () => {
  const airportIndex = sim.indexOf('<AirportSurface')
  const bodyIndex = sim.indexOf('<AirportBody', sim.indexOf('surface="flightmodel"'))
  assert.ok(airportIndex >= 0 && bodyIndex >= 0)
  assert.match(
    sim.slice(airportIndex, airportIndex + 400),
    /:aircraft-type="activeAircraftType"/,
  )
  assert.match(sim.slice(bodyIndex, bodyIndex + 200), /:aircraft-type="activeAircraftType"/)
  assert.match(airportSurface, /aircraftType\?: string/)
  assert.match(airportSurface, /:aircraft-type="props\.aircraftType"/)
})

test('approach reposition waits for the engine promise before refreshing', async () => {
  const source = componentScript('Sim')
  const order = []
  let settle
  const engine = new Promise((resolve) => {
    settle = resolve
  })
  const repositionApproach = evaluate(
    `${declarations(source, ['repositionApproach'])}; return repositionApproach`,
    {
      FlightSimModule: {
        GRAPHICSEAirport: { EHAM: 1 },
        GRAPHICSERunway: { EHAM_36R: 2 },
        approachReposition: (...args) => {
          order.push(['call', args])
          return engine
        },
      },
      airportEnumValue: () => 1,
      runwayEnumValue: () => 2,
      refreshAirportView: () => order.push('refresh'),
    },
  )

  const pending = repositionApproach({
    airportId: 'EHAM',
    runwayId: '36R',
    distanceNm: 3,
    lateralOffsetNm: 0,
    headingOffsetDeg: 0,
    altitudeOffsetFt: 0,
    targetSpeedKt: 80,
  })
  assert.ok(pending instanceof Promise)
  await Promise.resolve()
  assert.deepEqual(
    order.map((entry) => entry[0]),
    ['call'],
  )
  assert.equal(order[0][1][6], 80)

  settle(true)
  assert.equal(await pending, true)
  assert.deepEqual(
    order.map((entry) => (entry === 'refresh' ? 'refresh' : entry[0])),
    ['call', 'refresh'],
  )
})

test('airport world layer toggles are wrapped when the world handle is captured', () => {
  assert.match(
    sim,
    /if \(manager && world\) manager\.wrapObject\('FlightSimModule\.airportWorld', world, \['set'\]\)/,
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

test('airportWorld publishes the wrapped handle to direct callers', () => {
  assert.match(sim, /const world = module\.airportWorld\(\)/)
  assert.match(
    sim,
    /if \(manager && world\) manager\.wrapObject\('FlightSimModule\.airportWorld', world, \['set'\]\)/,
  )
  assert.match(sim, /FlightSimModule\.airportWorld = \(\)/)
  assert.doesNotMatch(sim, /simulation\.world|module\.world|rawSimulationWorldGetter|wrappedSimulationWorld/)
})

test('the remote manager exists before the first world catalog is built', () => {
  const mount = sim.slice(sim.indexOf('onMounted(async () => {'))
  assert.ok(mount.length > 0)
  const managerIndex = mount.indexOf('manager = createRemoteManager(FlightSimModule)')
  assert.ok(managerIndex >= 0, 'onMounted must create the remote manager')
  const initIndex = mount.indexOf('initFlightModelParams()', managerIndex)
  assert.ok(initIndex > managerIndex, 'the manager must be created before initFlightModelParams()')
})
