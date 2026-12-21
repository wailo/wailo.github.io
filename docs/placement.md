# Placing the aircraft on an approach

The Airport panel can put the aircraft on the selected approach: at the threshold
with the aircraft stopped, or at 3, 6 or 9 NM from it on the extended centreline,
a 30° intercept or a 90° base turn. This is an experimental training aid.

## The panel is a thin layer

The panel does no geometry. It names the airport, the runway end and the diagram
target, and the engine does the rest:

```ts
FlightSimModule.approachReposition(
  GRAPHICSEAirport.EHAM, // airport enum value, e.g. EHAM
  GRAPHICSERunway.EHAM_36R, // runway-end enum value, e.g. EHAM_36R
  distanceNm, // nautical miles from the threshold along the final course
  lateralOffsetNm, // signed nautical miles: positive is right of the centreline
  headingOffsetDeg, // track relative to the final course, positive clockwise
  altitudeOffsetFt, // feet added to the glide-path altitude
  targetSpeedKt, // knots
)
```

The panel speaks ICAO idents and end names (`EHAM`, `36R`), while the engine
bindings take enums. `src/components/Sim.vue` maps them by name: each
`GRAPHICSERunway` key is `<airport>_<end>` (for example `EHAM_36R`), and each
`GRAPHICSEAirport` key is the ICAO ident, so the mapping neither hard-codes nor
duplicates a runway table. An unknown pair is ignored rather than mapped to
`None`.

The engine resolves the threshold position, the height on the glide path and the
heading, applies them to the flight model and handles a paused simulation
itself. Calling the function is therefore the whole placement: there is no
unpause/pause dance and no returned position to apply.

`src/components/AirportBody.vue` only maps the diagram dots onto the arguments
above and emits an `ApproachRepositionRequest`; `src/components/Sim.vue`
forwards it to the engine. Nothing else in the frontend needs to know where the
threshold is, and no unit conversion happens between the panel and the engine:
the diagram's nautical miles are the engine's nautical miles.

## The diagram

The placement control is a map, not a table:

```
              │               │
              │      27R      │
  0 NM        │▐▐▐▐  ●  ▐▐▐▐ │
              └───────┬───────┘
                      │
  3 NM                ●
                      │
  6 NM      ●→ ●↗  ●  ↖● ←●
                      │
  9 NM      ●→ ●↗  ●  ↖● ←●
```

Distance runs down the left gutter, the extended centreline runs down the
middle, and side is read across it. The runway is open-topped and drawn in the
centreline: the aircraft lands flying up the diagram. Its strip is the 0 NM
target — the dot in the threshold markings marks the point — and clicking it
places the aircraft at the threshold with `targetSpeedKt = 0` and
`altitudeOffsetFt = -100`, so it settles on the ground instead of hovering at the
threshold crossing height. The line above the strip edits the approach course
and glide slope and reads out TCH; the selected end's ILS frequency is shown in
the `REPOSITION` caption; see below.

Every other dot is one `approachReposition` call with the arguments below; the
bar through the dot is the track over the ground, so a dot and its bar say
"here, pointing this way" without a legend. The dot clicked last stays filled in
the active colour, and its bar turns solid, so the active preset is visible from
the fields down to the diagram. Typing in `DIST`, `LAT OFS` or `HDG OFS` clears
that mark, because the placement no longer matches any preset, and selecting
another approach clears it too.

| Target           | `distanceNm` | `lateralOffsetNm` default | `headingOffsetDeg` default |
| ---------------- | ------------ | ------------------------- | -------------------------- |
| threshold (0 NM) | `0`          | `0`                       | `0°`                       |
| final (centre)   | row distance | `0`                       | `0°`                       |
| 30° left (↗)     | row distance | `-2`                      | `+30°`                     |
| 30° right (↖)    | row distance | `+2`                      | `-30°`                     |
| 90° left (→)     | row distance | `-2`                      | `+90°`                     |
| 90° right (←)    | row distance | `+2`                      | `-90°`                     |

The lateral and heading columns are the fields' defaults: the target fills them
in, and a typed value replaces them. The `distanceNm` column works the same way
through `DIST`, so a typed distance replaces the row's for every target.

Only the threshold forces a speed and an altitude offset: clicking it sets `SPD`
to `0` and `ALT OFS` to `-100` ft, so the panel shows the stop and the drop it
requests. The next 3/6/9 NM placement returns both fields to their defaults, so a
threshold placement does not leave that placement at 0 kt or below the path.

On each side the 30° intercept is drawn inside the 90° base turn, so the dots
nearest the centreline are the intercepts and the outermost dots are the base
turns.

The 30° intercept puts the aircraft 2 NM abeam the centreline with its track 30°
off the final course. The nose points along the intercept, not at the runway: the
track crosses the localizer `2 NM / tan(30°) = 3.5 NM` further in. At 3 NM that
crossing would be behind the threshold, so the 3 NM row offers only the final dot
and the four side slots are left empty.

The 90° dots are the same idea at a right angle: a base turn 2 NM abeam, pointing
straight at the extended centreline. It reaches the localizer after 2 NM, so it is
not offered at 3 NM either.

Both the intercept and the base turn are 2 NM abeam, so the horizontal spacing in
the diagram is schematic: the intercepts are drawn inboard only to keep the two
targets distinguishable. Every dot's tooltip states the real distance and track.

Side is the side of the extended centreline seen inbound, so an aircraft placed
left of the course points right of it — hence the opposite signs on the lateral
offset and the heading offset.

## The fields

`DIST`, `LAT OFS`, `ALT OFS` and `HDG OFS` sit in one four-column grid, label
over field, with `SPD` alone in the first cell of the second row. Each field
follows a source until it is edited, then holds the entered value; clearing it
returns to the source.

| Field     | Source when untouched                | Unit    | Argument           |
| --------- | ------------------------------------ | ------- | ------------------ |
| `DIST`    | the distance of the last target      | NM      | `distanceNm`       |
| `LAT OFS` | the side of the last target clicked  | NM      | `lateralOffsetNm`  |
| `ALT OFS` | `0`; `-100` after the threshold      | feet    | `altitudeOffsetFt` |
| `HDG OFS` | the track of the last target clicked | degrees | `headingOffsetDeg` |
| `SPD`     | `180`; `0` after the threshold       | knots   | `targetSpeedKt`    |

`DIST` is the distance from the threshold along the approach, so `6` is the 6 NM
row and `4.5` is halfway between the 3 and 6 NM rows. It starts at `3` and follows
the last target clicked; typing a value overrides the diagram's distance for every
target, which means a dot keeps its track but is placed at the distance in the
field. `0` is the threshold distance.

The whole block renders disabled — dimmed and with no focusable inputs — until an
approach and an airport are selected, so the workflow is visible before it is
usable.

All three offsets are **offsets**, never absolute values. `LAT OFS` is the
distance from the extended centreline, positive to the right, so `0` is the
final course and `2` puts the aircraft 2 NM right of it. `ALT OFS` is added by
the engine to the altitude the glide path gives at that distance, so `0` puts the
aircraft exactly on the path and `+500` puts it 500 ft above it. `HDG OFS` is the
track relative to the final course, positive clockwise, so `0` flies the final
course and `+30` turns 30° right of it.

`SPD` is a fixed 180 kt approach speed, not the aircraft's current speed, so a
placement always asks for the same speed. Clicking the threshold sets it to `0`.

Clicking a target pre-fills `DIST`, `LAT OFS` and `HDG OFS` with that target's
distance, side and track, so the fields show the position the placement will use.
Typing a value overrides the pre-fill for every target — the bars in the diagram
still show each target's own track — and clearing the field hands control back to
the diagram.

The threshold is a target like the others: it sets `distanceNm` to 0,
`targetSpeedKt` to 0 and `altitudeOffsetFt` to -100 — whatever `DIST` and
`ALT OFS` hold — so the aircraft stops on the ground at the threshold. It fills
`SPD` and `ALT OFS` with those values so the panel shows what it sends.
It keeps the lateral and heading offsets, so clear `LAT OFS` and `HDG OFS` to
park it on the centreline at the threshold itself. The next diagram target returns
`SPD` and `ALT OFS` to their defaults unless they have been edited since the
threshold.

## Selecting an airport

The Airport panel's airport selector reuses the Controls `active_airport`
enum (`SimulationProperties` from `get_Parameters_graphics`). It renders the
same enum names and emits the selected numeric value; `Sim.vue` calls the
control's `setterFunc`, invalidates the cached airport layout and refreshes the
snapshot. Selecting an airport resets the cached approaches and lets the panel
auto-select the first approach of the new airport.

## Selecting an approach

`AirportBody.vue` emits `select-approach(runwayIndex, endIndex)`. `Sim.vue` finds
that end in the metadata, maps its `endName` to `GRAPHICSERunway`, and calls
`simulation.set_active_runway(...)`. `simulation.active_runway` reports the
current selection, and `snapshotAirport` turns it back into `selectedKey` by
matching `endName`, so the panel and the engine never store separate selections.

## Approach course and glide slope

The line above the diagram is editable:

| Field | Engine call                                    | Effect                                                                                      | Limits                                   |
| ----- | ---------------------------------------------- | ------------------------------------------------------------------------------------------- | ---------------------------------------- |
| `CRS` | `set_airport_approach_heading(runway, deg)`    | rotates the approach course, aim point, cues and placement; the runway itself does not move | any finite value, normalised to [0, 360) |
| `GS`  | `set_airport_approach_glideslope(runway, deg)` | rebuilds the approach path and cues and pushes the slope into the ILS beacon                | greater than 0 and less than 90          |
| `TCH` | —                                              | read-out only                                                                               |                                          |

The `REPOSITION` caption shows the selected runway end and its ILS frequency,
for example `RWY 09L · ILS 110.30 MHz`, or `ILS —` when the end has none.

Both fields follow the engine value until edited, then hold the entry and commit
on blur or Enter. An empty entry reverts; a rejected value also reverts, because
`Sim.vue` invalidates the cached layout and refreshes only when the setter
returns `true`.

The glide slope reaches the navigation database as well as the geometry, so the
ILS tracks the slope that is drawn. The course override rotates the rendered
approach and the placement, but the ILS localizer still uses the course baked
from the runway-end heading at load. Making the localizer follow `CRS` needs an
engine-side `nav_bridge` update; until then the field is worded as the true
approach course, not the ILS course.

Overrides are per runway end and last for the loaded airport. Changing airports
rebuilds the world and restores the published values; there is no reset button.

## Airport data

`world.layout()` returns the loaded airport's layout as embind handles:
`AirportLayout` with the approaches, runways, parking and holding-point lists.
Reading it is not cheap: walking the vectors and copying every record into the
panel's plain objects allocates a tree of around two thousand objects and takes
about 12 ms on EHAM, so `snapshotAirport` does it once per loaded airport and
caches the result by airport ident. Do not call `layout()` from a render or
animation path.

The lists are embind vectors (`size()`/`get()`, and iterable), so
`src/AirportState.ts` walks them with `Array.from` and keeps plain objects; the
Vue tree never retains a native handle. `RunwayInfo` exposes its two ends as
`end0`/`end1` rather than a list, and parking and holding points carry their
coordinates in a `Geo` handle named `location`. An `Approach` carries
`ils_frequency` in hundredths of a MHz (for example `11030` is 110.30 MHz);
zero means the runway end has no ILS.

An approach override mutates the engine layout, so `Sim.vue` calls
`invalidateAirportLayout()` after a successful setter and refreshes the snapshot;
without that the cached panel would keep showing the pre-edit course and glide
slope.

The binding carries no taxi nodes or edges; placement never needs them.

## History

Placement used to be computed in the frontend from an OurAirports-derived
threshold table (`src/Placement.ts`, `public/airport-thresholds.json`, the
`data:airport-thresholds` script). The engine's `approachReposition` made that
table, the fetch and the whole calculation redundant, so they were removed.
Ground targets (runway ends, gates, holding points) were dropped with it; they
return when the engine exposes an equivalent call for them.

The engine's distances moved from metres to nautical miles in the same release
cycle, so the panel stopped converting: `distanceNm` and `lateralOffsetNm` are
passed through as the diagram shows them.
