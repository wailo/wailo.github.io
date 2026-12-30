import type {
  Approach,
  GRAPHICSEAirport,
  GRAPHICSERunway,
  HoldingPoint,
  ParkingPosition,
  RunwayEndInfo,
  RunwayInfo,
  World,
} from './wasm/generated/flightsimulator_exec'

/** What the panel asks the engine to reposition to. The engine owns the
 * geometry: the panel only forwards the selected approach and the preset.
 */
export interface ApproachRepositionRequest {
  airportId: string
  /** The runway end name, for example `36R`. */
  runwayId: string
  /** Distance from the threshold along the final course, in nautical miles. */
  distanceNm: number
  /** Positive is right of the extended centreline, in nautical miles. */
  lateralOffsetNm: number
  /** The track flown, relative to the final course. */
  headingOffsetDeg: number
  /** Added to the glide-path altitude, in feet. */
  altitudeOffsetFt: number
  /** Target speed in knots. */
  targetSpeedKt: number
}

/** A per-runway-end true-course override requested by the panel. */
export interface ApproachCourseRequest {
  airportId: string
  /** The runway end name, for example `36R`. */
  runwayId: string
  /** True course in degrees; the engine normalises it into [0, 360). */
  courseTrueDeg: number
}

/** A per-runway-end glide-slope override requested by the panel. */
export interface ApproachGlideslopeRequest {
  airportId: string
  /** The runway end name, for example `36R`. */
  runwayId: string
  /** Glide slope in degrees, greater than 0 and less than 90. */
  glideslopeDeg: number
}

/** One approach as the Airport panel renders it. */
export interface AirportApproachView {
  key: string
  runwayIndex: number
  endIndex: number
  runwayName: string
  endName: string
  courseTrueDeg: number
  glideslopeDeg: number
  /** ILS frequency in hundredths of a MHz; 0 means no ILS on this end. */
  ilsFrequency: number
  tchM: number
  lengthM: number
  widthM: number
  displacedM: number
}

/** One runway end as the Airport panel renders it. */
export interface AirportRunwayEndView {
  key: string
  name: string
  headingDeg: number
  displacedM: number
  blastpadM: number
  markings: number
  approach: number
  touchdown: number
  reil: number
  glideslopeDeg: number
}

export interface AirportRunwayView {
  key: string
  name: string
  lengthM: number
  widthM: number
  ends: AirportRunwayEndView[]
}

/** One gate: a parking position the panel offers as a placement target. */
export interface AirportGateView {
  key: string
  name: string
  type: string
  operation: string
  widthClass: string
  headingDeg: number
  lat: number
  lon: number
  aircraftTypes: string[]
  airlines: string[]
}

/** One runway holding point: where an aircraft waits to enter a runway. */
export interface AirportHoldingView {
  key: string
  name: string
  headingDeg: number
  lat: number
  lon: number
  runwayEnds: string[]
  /** Placed from a painted hold-short line, rather than inferred from nodes. */
  painted: boolean
}

/**
 * The airport layout the panel renders. It is sampled from the engine once per
 * loaded airport, because building it allocates a tree of roughly two thousand
 * objects (about 12 ms on EHAM).
 */
export interface AirportMetadata {
  approaches: AirportApproachView[]
  runways: AirportRunwayView[]
  gates: AirportGateView[]
  holdings: AirportHoldingView[]
  /** The selection changes without the layout changing, so it is merged per snapshot. */
  selectedKey: string | null
}

/** A render-ready snapshot of the airport and approach state. */
export interface AirportView {
  airportVisible: boolean
  airportName: string
  airportId: string
  metadata: AirportMetadata | null
}

export const approachKey = (runwayIndex: number, endIndex: number) => `${runwayIndex}:${endIndex}`

/**
 * The engine enumerates runway ends as `<airport>_<designation>` (for example
 * `EHAM_36R`), and the designation is exactly the metadata `end_name`. These
 * helpers translate between the panel's strings/keys and the embind enums
 * without duplicating the engine's runway table.
 */
export function activeRunwayEndName(
  runways: Readonly<Record<string, number>>,
  activeRunway: number,
): string | null {
  const name = Object.keys(runways).find((key) => runways[key] === activeRunway)
  if (!name) return null
  const separator = name.indexOf('_')
  return separator >= 0 ? name.slice(separator + 1) : null
}

/** The `GRAPHICSERunway` value for an airport's runway end, or null. */
export function runwayEnumValue(
  runways: Readonly<Record<string, number>>,
  airportId: string,
  endName: string,
): GRAPHICSERunway | null {
  const value = runways[`${airportId}_${endName}`]
  return value === undefined ? null : (value as GRAPHICSERunway)
}

/** The `GRAPHICSEAirport` value for an ICAO airport ident, or null. */
export function airportEnumValue(
  airports: Readonly<Record<string, number>>,
  airportId: string,
): GRAPHICSEAirport | null {
  const value = airports[airportId]
  return value === undefined ? null : (value as GRAPHICSEAirport)
}

/**
 * Reads a numeric field that follows a source until it is edited.
 *
 * `v-model` on an `<input type="number">` casts the entered text to a number
 * before it reaches the component, so a draft can be either a number or a
 * string. Empty text means "follow the source again".
 */
export function draftNumber(draft: string | number | null, fallback: number): number {
  const text = draft === null ? '' : String(draft).trim()
  if (!text) return fallback
  const entered = Number(text)
  return Number.isFinite(entered) ? entered : fallback
}

// ---------------------------------------------------------------------------
// The engine exposes the airport layout as property snapshots. It is read once
// per loaded airport into plain objects, so the Vue tree neither owns native
// handles nor touches the engine during rendering.
// ---------------------------------------------------------------------------

type AirportLayoutData = Omit<AirportMetadata, 'selectedKey'>
type AirportLayoutSource = {
  approaches: World['approaches'] | null
  runways: World['runways'] | null
  parking: World['parking'] | null
  holding_points: World['holding_points'] | null
}
type AirportWorld = World

/** Reads an embind vector; malformed data degrades to an empty list. */
const asItems = <T>(value: Iterable<T> | null | undefined): T[] => {
  if (!value || typeof value === 'string') return []
  try {
    return Array.from(value)
  } catch {
    return []
  }
}

const toApproach = (raw: Approach): AirportApproachView => ({
  key: approachKey(raw.runway_index, raw.end_index),
  runwayIndex: raw.runway_index,
  endIndex: raw.end_index,
  runwayName: raw.runway_name,
  endName: raw.end_name,
  courseTrueDeg: raw.course_true_deg,
  glideslopeDeg: raw.glideslope_deg,
  ilsFrequency: raw.ils_frequency,
  tchM: raw.tch_m,
  lengthM: raw.length_m,
  widthM: raw.width_m,
  displacedM: raw.displaced_m,
})

const toRunwayEnd = (raw: RunwayEndInfo, runwayKey: string): AirportRunwayEndView => ({
  key: `${runwayKey}:${raw.name}`,
  name: raw.name,
  headingDeg: raw.true_heading_deg,
  displacedM: raw.displaced_m,
  blastpadM: raw.blastpad_m,
  markings: raw.markings,
  approach: raw.approach,
  touchdown: raw.touchdown,
  reil: raw.reil,
  glideslopeDeg: raw.glideslope_deg,
})

// std::array has no embind container support, so a runway arrives with its two
// ends as end0/end1 instead of a list.
const toRunway = (raw: RunwayInfo, index: number): AirportRunwayView => {
  const key = `${index}:${raw.name}`
  return {
    key,
    name: raw.name,
    lengthM: raw.length_m,
    widthM: raw.width_m,
    ends: [raw.end0, raw.end1].map((end) => toRunwayEnd(end, key)),
  }
}

// Only charted gates are offered; tie-downs and misc aprons would add another
// 144 chips to a panel that already lists every approach.
const isGate = (raw: ParkingPosition) => String(raw.type).toLowerCase() === 'gate'

const toGate = (raw: ParkingPosition, index: number): AirportGateView => ({
  // Stand names repeat across width classes, so the index keeps the key unique.
  key: `${index}:${raw.name}`,
  name: raw.name,
  type: raw.type,
  operation: raw.operation,
  widthClass: raw.icao_width,
  headingDeg: raw.true_heading_deg,
  lat: raw.location.lat,
  lon: raw.location.lon,
  aircraftTypes: asItems(raw.aircraft_types),
  airlines: asItems(raw.airlines),
})

// The layout names a hold `<taxiway>_stop` (or just `_stop` when the source has
// no designator); the suffix marks the stopping point rather than the location,
// so it is dropped from the label. Rows with no name at all arrive as an
// "unnamed entity" sentinel, which is reported as empty so the panel can show a
// placeholder. The key stays index-based and unaffected.
const holdingName = (raw: { name: string }) => {
  const name = String(raw.name ?? '')
    .replace(/_(stop|start)$/i, '')
    .trim()
  return /^unnamed\b/i.test(name) ? '' : name
}

const toHolding = (raw: HoldingPoint, index: number): AirportHoldingView => ({
  // Hold names repeat many times over the airport, so the index disambiguates.
  key: `${index}:${raw.name}`,
  name: holdingName(raw),
  headingDeg: raw.true_heading_deg,
  lat: raw.location.lat,
  lon: raw.location.lon,
  runwayEnds: asItems(raw.runway_ends),
  painted: Boolean(raw.painted),
})

function buildLayout(raw: AirportLayoutSource | null): AirportLayoutData {
  if (!raw) return { approaches: [], runways: [], gates: [], holdings: [] }

  return {
    approaches: asItems(raw.approaches).map(toApproach),
    runways: asItems(raw.runways).map(toRunway),
    gates: asItems(raw.parking).filter(isGate).map(toGate),
    // Only painted hold-short lines are real holding positions: the layout
    // derives one point per painted line, so every painted point is offered as
    // it arrives. Node-derived fallbacks are hints, not marked positions.
    holdings: asItems(raw.holding_points)
      .filter((holding) => Boolean(holding.painted))
      .map(toHolding),
  }
}

// The layout is static for a loaded airport, so it is built once and reused for
// the life of the page. `world` yields a fresh embind handle on every read, so
// the airport ident is the cache key rather than the handle.
let cachedLayout: { airportId: string; layout: AirportLayoutData } | null = null

function readLayout(world: AirportWorld, airportId: string): AirportLayoutData {
  if (cachedLayout && cachedLayout.airportId === airportId) return cachedLayout.layout

  const raw = {
    approaches: world.approaches ?? null,
    runways: world.runways ?? null,
    parking: world.parking ?? null,
    holding_points: world.holding_points ?? null,
  }
  const layout = buildLayout(raw)
  cachedLayout = { airportId, layout }
  return layout
}

/**
 * Drop the cached layout so the next snapshot re-reads the engine layout.
 * Airport approach overrides mutate the engine's layout, so the cached tree
 * would otherwise keep reporting the pre-override course and glide slope.
 */
export function invalidateAirportLayout() {
  cachedLayout = null
}

/**
 * Header status for the Airport surface. Identity belongs to the loaded world:
 * without one the name/id bindings have nothing meaningful to read, so they
 * are reported as absent rather than echoed.
 */
export function airportStatus(view: AirportView | null): string {
  if (!view) return 'LOADING'
  if (!view.metadata) return 'NO AIRPORT'
  return view.airportId || view.airportName || 'NO AIRPORT'
}

/**
 * Embind getters are not reactive, so the caller resamples this on the UI tick.
 * The layout comes from the four world list properties once per loaded airport;
 * only the selection is read every tick, which is free by comparison.
 */
export function snapshotAirport(
  world: AirportWorld | null,
  activeEndName: string | null = null,
  airportVisible = false,
): AirportView {
  const airportId = world?.id ?? ''
  let metadata: AirportMetadata | null = null

  if (world) {
    const layout = readLayout(world, airportId)
    const selected = activeEndName
      ? layout.approaches.find((approach) => approach.endName === activeEndName)
      : undefined
    metadata = {
      ...layout,
      selectedKey: selected?.key ?? null,
    }
  } else {
    cachedLayout = null
  }

  return {
    airportVisible,
    airportName: world?.airport_name ?? '',
    airportId,
    metadata,
  }
}
