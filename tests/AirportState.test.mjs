import assert from 'node:assert/strict'
import test from 'node:test'
import {
  activeRunwayEndName,
  airportEnumValue,
  airportStatus,
  approachKey,
  draftNumber,
  invalidateAirportLayout,
  runwayEnumValue,
  snapshotAirport,
} from '../src/AirportState.ts'

const approach = ({
  runwayIndex,
  endIndex,
  runwayName = '27R',
  endName = '27R',
  course = 271,
  glideslope = 3,
}) => ({
  runway_index: runwayIndex,
  end_index: endIndex,
  runway_name: runwayName,
  end_name: endName,
  course_true_deg: course,
  glideslope_deg: glideslope,
  ils_frequency: 11030,
  tch_m: 15,
  length_m: 3658,
  width_m: 45,
  displaced_m: 0,
})

const runway = {
  name: '27R/09L',
  length_m: 3658,
  width_m: 45,
  end0: {
    name: '27R',
    true_heading_deg: 271,
    displaced_m: 300,
    blastpad_m: 60,
    markings: 3,
    approach: 2,
    touchdown: 1,
    reil: 2,
    glideslope_deg: 3,
  },
  end1: {
    name: '09L',
    true_heading_deg: 91,
    displaced_m: 0,
    blastpad_m: 60,
    markings: 2,
    approach: 12,
    touchdown: 0,
    reil: 2,
    glideslope_deg: 3,
  },
}

const parking = (name, type, lat, lon) => ({
  name,
  type,
  operation: 'airline',
  true_heading_deg: 180,
  icao_width: 'E',
  location: { lat, lon },
  aircraft_types: ['jets'],
  airlines: ['BAW'],
})

const holdingPoint = (name, lat, lon, runwayEnds, heading = 148, painted = true) => ({
  name,
  location: { lat, lon },
  true_heading_deg: heading,
  runway_ends: runwayEnds,
  painted,
})

const layout = (overrides = {}) => ({
  approaches: [approach({ runwayIndex: 0, endIndex: 0 })],
  runways: [runway],
  parking: [parking('12', 'gate', 51.47, -0.46), parking('A1', 'tie_down', 51.48, -0.47)],
  // Painted hold-short lines are the only real holding positions.
  holding_points: [
    holdingPoint('A_stop', 51.471, -0.461, ['09L']),
    // Painted holds are named after the paint path; some carry no designator.
    holdingPoint('unnamed entity(split)', 51.472, -0.462, ['09L']),
    // A point that protects no published end is still a holding position.
    holdingPoint('B_start', 51.473, -0.463, []),
    // A hold whose source name carries no taxiway designator.
    holdingPoint('_stop', 51.474, -0.464, ['09L']),
    // Node-derived fallback: no paint, so it is not a marked hold.
    holdingPoint('C_stop', 51.475, -0.465, ['09L'], 148, false),
    // Two painted holds on the same taxiway are separate positions.
    holdingPoint('A_stop', 51.479, -0.469, ['09L']),
  ],
  ...overrides,
})

const simulation = (world) => world

const layoutProperties = (target, metadata, onRead = () => {}) => {
  for (const key of ['runways', 'parking', 'holding_points', 'approaches']) {
    Object.defineProperty(target, key, {
      enumerable: true,
      get: () => {
        onRead()
        return metadata[key]
      },
    })
  }
  return target
}

const world = (metadata, id = 'EGLL', name = 'Heathrow') =>
  layoutProperties({ id, airport_name: name }, metadata)

// The layout cache outlives a single snapshot, so a world-less snapshot starts
// each test from a clean cache.
const noWorld = () => snapshotAirport(simulation(null))

test('no loaded world reports no identity and no visibility flag', () => {
  noWorld()
  const snapshot = snapshotAirport(simulation(null))
  assert.equal(snapshot.airportId, '')
  assert.equal(snapshot.airportName, '')
  assert.equal(snapshot.airportVisible, false)
  assert.equal(snapshot.metadata, null)
})

test('approaches, runways, gates and holding points come from the engine layout', () => {
  noWorld()
  const holds = layout().holding_points
  const snapshot = snapshotAirport(simulation(world(layout())), '27R')

  assert.equal(snapshot.metadata.approaches.length, 1)
  assert.deepEqual(snapshot.metadata.approaches[0], {
    key: '0:0',
    runwayIndex: 0,
    endIndex: 0,
    runwayName: '27R',
    endName: '27R',
    courseTrueDeg: 271,
    glideslopeDeg: 3,
    ilsFrequency: 11030,
    tchM: 15,
    lengthM: 3658,
    widthM: 45,
    displacedM: 0,
  })
  assert.equal(snapshot.metadata.selectedKey, '0:0')

  assert.equal(snapshot.metadata.runways.length, 1)
  assert.equal(snapshot.metadata.runways[0].ends.length, 2)
  assert.equal(snapshot.metadata.runways[0].ends[0].key, '0:27R/09L:27R')
  assert.equal(snapshot.metadata.runways[0].ends[0].headingDeg, 271)

  // Only charted gates are offered; the tie-down is dropped.
  assert.equal(snapshot.metadata.gates.length, 1)
  assert.deepEqual(snapshot.metadata.gates[0], {
    key: '0:12',
    name: '12',
    type: 'gate',
    operation: 'airline',
    widthClass: 'E',
    headingDeg: 180,
    lat: 51.47,
    lon: -0.46,
    aircraftTypes: ['jets'],
    airlines: ['BAW'],
  })
  // The engine's `_stop` suffix marks the hold, so the label leaves it out.
  assert.deepEqual(snapshot.metadata.holdings[0], {
    key: '0:A_stop',
    name: 'A',
    headingDeg: 148,
    lat: 51.471,
    lon: -0.461,
    runwayEnds: ['09L'],
    painted: true,
  })
  // Only painted points are offered: the node-derived `C_stop` is dropped,
  // while the split node, the hold with no runway ends and the second hold on
  // the same taxiway survive.
  assert.equal(snapshot.metadata.holdings.length, holds.length - 1)
  assert.ok(snapshot.metadata.holdings.every((holding) => holding.painted))
  assert.equal(snapshot.metadata.holdings[1].name, '')
  assert.equal(snapshot.metadata.holdings[1].key, '1:unnamed entity(split)')
  assert.deepEqual(snapshot.metadata.holdings[2].runwayEnds, [])
  // A hold with no source designator becomes an empty label.
  assert.equal(snapshot.metadata.holdings[3].name, '')
  assert.equal(snapshot.metadata.holdings[3].key, '3:_stop')
  assert.equal(snapshot.metadata.holdings[4].lat, 51.479)
})

test('the layout is read once per airport, however often it is snapshotted', () => {
  noWorld()
  let reads = 0
  const heroWorld = layoutProperties({}, layout(), () => {
    reads += 1
  })
  const simulationView = simulation(heroWorld)

  snapshotAirport(simulationView)
  snapshotAirport(simulationView)
  snapshotAirport(simulationView)

  assert.equal(reads, 4)
})

test('a different airport ident rebuilds the layout', () => {
  noWorld()
  let reads = 0
  const countingWorld = (id) =>
    layoutProperties({ id, airport_name: 'Heathrow' }, layout(), () => {
      reads += 1
    })

  snapshotAirport(simulation(countingWorld('EGLL')))
  snapshotAirport(simulation(countingWorld('EHAM')))

  assert.equal(reads, 8)
})

test('invalidation rereads the property snapshots', () => {
  noWorld()
  let reads = 0
  const world = layoutProperties(
    { id: 'EGLL', airport_name: 'Heathrow' },
    layout(),
    () => {
      reads += 1
    },
  )

  snapshotAirport(world)
  snapshotAirport(world)
  assert.equal(reads, 4)

  invalidateAirportLayout()
  snapshotAirport(world)
  assert.equal(reads, 8)
})

test('a missing or malformed layout yields an empty panel instead of throwing', () => {
  noWorld()
  const snapshot = snapshotAirport(
    simulation({
      approaches: 'nonsense',
      runways: null,
      parking: 7,
      holding_points: {},
    }),
  )

  assert.deepEqual(snapshot.metadata, {
    approaches: [],
    runways: [],
    gates: [],
    holdings: [],
    selectedKey: null,
  })
})

test('a world without layout properties degrades to no layout', () => {
  noWorld()
  const snapshot = snapshotAirport(
    simulation({ approaches: undefined, runways: undefined, parking: undefined, holding_points: undefined }),
  )

  assert.equal(snapshot.metadata.approaches.length, 0)
  assert.equal(snapshot.metadata.gates.length, 0)
})

test('approach keys combine the runway and end indices', () => {
  assert.equal(approachKey(2, 1), '2:1')
})

test('the selected approach follows the active runway end name', () => {
  noWorld()
  const twoEnds = layout({
    approaches: [
      approach({ runwayIndex: 0, endIndex: 0, runwayName: '27R/09L', endName: '27R' }),
      approach({ runwayIndex: 0, endIndex: 1, runwayName: '27R/09L', endName: '09L' }),
    ],
  })

  assert.equal(snapshotAirport(simulation(world(twoEnds)), '09L').metadata.selectedKey, '0:1')
  assert.equal(snapshotAirport(simulation(world(twoEnds)), null).metadata.selectedKey, null)
  assert.equal(snapshotAirport(simulation(world(twoEnds)), '99X').metadata.selectedKey, null)
})

test('runway and airport enums map by the engine name', () => {
  // Embind exposes the names plus reverse numeric keys. The reverse entries hold
  // strings, so they never match a numeric enum value.
  const runways = {
    None: 0,
    EHAM_09: 1,
    EHAM_27: 2,
    EGLL_27L: 3,
    0: 'None',
    1: 'EHAM_09',
    2: 'EHAM_27',
    3: 'EGLL_27L',
  }
  const airports = { None: 0, EHAM: 1, EGLL: 2, 0: 'None', 1: 'EHAM', 2: 'EGLL' }

  assert.equal(activeRunwayEndName(runways, 2), '27')
  assert.equal(activeRunwayEndName(runways, 0), null)
  assert.equal(activeRunwayEndName(runways, 99), null)

  assert.equal(runwayEnumValue(runways, 'EHAM', '27'), 2)
  assert.equal(runwayEnumValue(runways, 'EGLL', '27L'), 3)
  assert.equal(runwayEnumValue(runways, 'EHAM', '36R'), null)

  assert.equal(airportEnumValue(airports, 'EHAM'), 1)
  assert.equal(airportEnumValue(airports, 'EGLL'), 2)
  assert.equal(airportEnumValue(airports, 'LFPG'), null)
})

test('a numeric field follows its source until it is edited', () => {
  // Empty or unreadable text means "use the source again".
  assert.equal(draftNumber(null, 30), 30)
  assert.equal(draftNumber('', 30), 30)
  assert.equal(draftNumber('   ', 30), 30)
  assert.equal(draftNumber('abc', 30), 30)
  assert.equal(draftNumber('45', 30), 45)
  // v-model on an <input type="number"> hands the setter a number, not text.
  assert.equal(draftNumber(500, 0), 500)
  assert.equal(draftNumber(-45, 0), -45)
  assert.equal(draftNumber(Number.NaN, 0), 0)
})

test('status names the loaded airport and refuses to guess without a world', () => {
  noWorld()
  assert.equal(airportStatus(snapshotAirport(simulation(world(layout())))), 'EGLL')
  assert.equal(airportStatus(snapshotAirport(simulation(null))), 'NO AIRPORT')
  assert.equal(airportStatus(null), 'LOADING')
})
