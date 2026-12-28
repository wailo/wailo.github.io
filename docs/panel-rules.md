# Pilot, Instructor, and Panel Rules

This document defines the panel model for the simulator workspace:

- **Docked** panels own layout space and stay visible while other work opens.
- **Stage** panels share one two-slot split beside the cockpit; every Pilot overlay uses the same geometry.
- **Tabs** are used only in the Instructor dashboard, where panels are contained inside a docked panel.

## 1. Choose the panel pattern

```mermaid
flowchart TD
  Start["New surface"] --> Always{"Needed while flying<br/>or alongside another panel?"}
  Always -- Yes --> Docked["DOCKED<br/>Owns layout space"]
  Always -- No --> Pilot{"Available in the Pilot workspace?"}
  Pilot -- Yes --> Stage["STAGE<br/>Two shared slots beside the cockpit"]
  Pilot -- No --> Tabs["TABS<br/>Contained in an Instructor panel"]

  classDef docked fill:#0d1116,stroke:#65e07b,color:#d7dde3;
  classDef stage fill:#0d1116,stroke:#5d8cff,color:#d7dde3;
  classDef tabs fill:#0d1116,stroke:#f0b45a,color:#d7dde3;
  class Docked docked;
  class Stage stage;
  class Tabs tabs;
```

| Pattern | Owns layout space                                    | Visibility control              | Use for                                                                                   |
| ------- | ---------------------------------------------------- | ------------------------------- | ----------------------------------------------------------------------------------------- |
| Docked  | Yes                                                  | Independent toggle / fixed slot | Continuous monitoring and side-by-side comparison                                         |
| Stage   | Half the cockpit row, or the whole row when two open | HUD toggle / close button       | Every Pilot overlay: Controls, Joystick, Airport, Classroom, Lessons, Airflow, Whiteboard |
| Tabs    | No, it shares an existing panel                      | Tab selection                   | Instructor dashboard only; not an independent Pilot visibility mechanism                  |

## 2. Pilot layout

```mermaid
flowchart TB
  subgraph Pilot["PILOT LAYOUT"]
    direction TB
    subgraph Workspace["Workspace · fills the space above the HUD"]
      direction LR
      subgraph Left["Cockpit column · 75%"]
        direction TB
        subgraph Row["Cockpit row · full height above avionics"]
          direction LR
          Cockpit["Cockpit<br/>left half when one stage panel is open"]:::docked
          Stage["Stage slot(s)<br/>Controls, Joystick, Airport,<br/>Classroom, Lessons, Airflow, Whiteboard"]:::stage
        end
        subgraph Avionics["Avionics row · split horizontally"]
          direction LR
          Autopilot["Autopilot<br/>A/P toggle"]:::docked
          Navigation["Navigation<br/>NAV toggle"]:::docked
          Radio["Radio<br/>RADIO toggle"]:::docked
        end
      end
      subgraph Right["Teaching deck · 25%"]
        direction TB
        Console["Console<br/>CONSOLE toggle"]:::docked
        Plots["Plots<br/>PLOTS toggle"]:::docked
      end
    end
    HUD["HUD · solid footer row<br/>deck │ stage"]:::hud
  end

  Workspace -. hosts .-> HUD
  HUD -. controls .-> Cockpit
  HUD -. controls .-> Console
  HUD -. controls .-> Stage

  classDef docked fill:#0d1116,stroke:#65e07b,color:#d7dde3;
  classDef stage fill:#0d1116,stroke:#5d8cff,color:#d7dde3;
  classDef hud fill:#0d1116,stroke:#f0b45a,color:#d7dde3;
```

### Pilot docked surfaces

| Surface    | Toggle         | Rules                                 |
| ---------- | -------------- | ------------------------------------- |
| Cockpit    | Always visible | Base flight view                      |
| Autopilot  | `A/P`          | Independent docked panel in avionics  |
| Navigation | `NAV`          | Independent docked panel in avionics  |
| Radio      | `RADIO`        | Independent docked panel in avionics  |
| Console    | `CONSOLE`      | Independent docked panel              |
| Plots      | `PLOTS`        | Independent docked panel              |

The cockpit column defaults to `75%`; the teaching deck defaults to `25%`. Both remain user-resizable, and the saved sizes are restored. The deck exists while either Console or Plots is visible. Autopilot, Navigation and Radio share the strip under the cockpit as one horizontal row of equal panes; each opens and closes from its own HUD toggle or header button, and the remaining panes fill the strip when one is hidden. Navigation controls come from the `Navigation` metadata group and report the selected display mode; Radio controls come from the `Radio` metadata group and report the active ILS frequency. Docked toggles never change stage visibility, and stage panels never hide the deck. The HUD is a solid footer row below the workspace: the workspace shrinks to make room for it, so no panel, canvas or stage panel is ever behind it.

### Pilot stage geometry

The stage occupies the full height of the cockpit row, above the avionics row. It always fills from the right:

| Open stage panels | Cockpit row                    | Stage                               |
| ----------------- | ------------------------------ | ----------------------------------- |
| 0                 | Cockpit owns the full width    | None                                |
| 1                 | Cockpit left half, full height | One panel right half, full height   |
| 2                 | Cockpit hidden                 | Two panels, `50%` each, full height |

The first stage panel opens beside the cockpit; the second expands the stage across the full cockpit row in open order, so the older member stays on the left. Closing one leaves the survivor filling the right half and restores the cockpit on the left. The cockpit keeps its rendering canvas while hidden behind the two-panel state, so opening the second panel does not jump the camera until it is replaced.

Capacity is **two**. Toggling a third panel opens it and evicts the oldest open stage panel, so “click opens” always stays honest. There is no full-cover panel and no drag-resize in the stage: every member uses the same geometry.

## 3. Pilot stage rules

```mermaid
flowchart LR
  Zero["0 panels<br/>cockpit full width"]:::state
  One["1 panel<br/>cockpit | stage"]:::state
  Two["2 panels<br/>stage | stage<br/>cockpit hidden"]:::state
  Zero -->|"open"| One
  One -->|"open another"| Two
  Two -->|"open a third<br/>evict oldest"| Two
  Two -->|"close one"| One
  One -->|"close"| Zero

  classDef state fill:#0d1116,stroke:#5d8cff,color:#d7dde3;
```

### Stage members

| Member     | Content                           | Notes                                                     |
| ---------- | --------------------------------- | --------------------------------------------------------- |
| Controls   | Flight-model property inspector   | Independent panel; filter and collapsed groups            |
| Joystick   | Hand-flying deck                  | Independent panel; same setters as Controls, so they sync |
| Airport    | Approach configuration and layers | Same panel in every layout                                |
| Classroom  | Classroom and account             | Same surface, hosted in the stage                         |
| Lessons    | Lesson editor                     | Shared like any other stage panel                         |
| Airflow    | Airflow visualisation             | Pairs with Whiteboard as the two slots                    |
| Whiteboard | Drawing surface                   | Pairs with Airflow as the two slots                       |

### Stage rules

1. Every stage panel uses the same geometry, header and close button; no panel is full-cover.
2. `CONTROLS` and `JOYSTICK` are independent panels, not tabs of one drawer. They have different content — a property inspector and a hand-flying deck — and stay in sync through the same setters. Opening both is the intended two-panel state.
3. `AIRFLOW` and `BOARD` pair simply by filling both slots; there is no separate tool-overlay layer.
4. `LESSONS` is a normal stage panel. Starting a lesson keeps its slot; there is no “close the overlay” rule, and the console lives in the deck where it is always available.
5. Every stage panel closes from its own header button, and `Esc` closes the focused stage panel.
6. The deck is outside the stage. A stage panel never hides, shrinks or closes Console, Plots or the avionics row.
7. Pilot has no tabs on stage panels; a surface that cannot be visible with another is simply a second slot.

### HUD active states

| HUD button                                                                | Reflects         |
| ------------------------------------------------------------------------- | ---------------- |
| `CONSOLE`, `PLOTS`, `A/P`, `NAV`, `RADIO`                                 | Docked visibility |
| `CONTROLS`, `JOYSTICK`, `AIRPORT`, `AIRFLOW`, `BOARD`, `CLASS`, `LESSONS` | Stage membership |

A vertical divider separates the deck buttons from the stage buttons. The HUD carries no group labels and no occupancy counter: every stage button is an independent toggle, and clicking it again closes its panel. Opening a third stage panel evicts the oldest one silently.

The HUD message card is a notification, not a transcript. While the Console panel is closed it shows the latest message, clipped to one line; when the text does not fit, a `MORE →` cue appears and clicking the card opens Console at the latest message. While the Console panel is visible the card collapses to a compact `CONSOLE · OPEN` strip with the title only, so the message body is not shown twice and the ribbon keeps its size.

## 4. Instructor layout

```mermaid
flowchart LR
  subgraph Instructor["INSTRUCTOR LAYOUT"]
    direction LR
    subgraph C1["Column 1 · 50%"]
      direction TB
      ICockpit["Cockpit"]:::docked
      IAvionics["Autopilot · Navigation · Radio"]:::docked
      ILessons["Learning modules"]:::docked
    end
    subgraph C2["Column 2 · 25%"]
      direction TB
      IPrompt["Prompt<br/>Console / Whiteboard tab"]:::tabbed
      IClassroom["Classroom"]:::docked
    end
    subgraph C3["Column 3 · 25%"]
      direction TB
      IRealtime["Flight Data / Airflow tab"]:::tabbed
      IFlightModel["Flight Model<br/>Controls / Airport / Joystick tabs"]:::tabbed
    end
  end

  classDef docked fill:#0d1116,stroke:#65e07b,color:#d7dde3;
  classDef tabbed fill:#0d1116,stroke:#f0b45a,color:#d7dde3;
```

### Instructor rules

1. Instructor is a fixed three-column dashboard; it has no Pilot HUD and no Pilot stage.
2. Panels are visible through the layout preset; the simulation panel is hidden (`0`).
3. Airflow remains a tab in the Flight Data panel.
4. Whiteboard remains a tab in the Prompt panel.
5. Controls, Airport and Joystick are tabs in the Flight Model panel.
6. `setTab()` dispatches directly to the target panel in Instructor.
7. Switching layouts closes Pilot stage panels.
8. `setPilotView()` does not alter the Instructor layout.
9. Airport is the middle tab of the Flight Model panel; approaches and layer toggles live there. Its always-visible `LAYERS` grid mirrors the Controls `airport` group, so layer toggles are counted and labelled from the engine layout rather than hand-coded. The panel status follows the active tab, so Airport reports the loaded airport (or `NO AIRPORT`) instead of the aircraft type. Its top row pairs an airport selector mirroring the Controls `active_airport` enum with the `AIRPORT WORLD` toggle. Runway selection and placement are one workflow under a single `APPROACH CONFIGURATION` caption, with a quieter `REPOSITION` sub-caption carrying the selected runway end and its ILS frequency; the runway grid always forms two even rows, so every button has the same size. Placement is a spatial diagram, not a button matrix: the runway strip at the top is the 0 NM threshold target (which stops the aircraft), then distance runs down the left gutter and side across the centreline, with one dot per target at 3/6/9 NM. A line above the strip edits course and glideslope and reads out TCH. The 30° intercept sits inside the 90° base turn on each side, and the 3 NM row offers only the final dot because an intercept from there crosses the localizer behind the threshold. The threshold dot sits inside the runway threshold markings. Five numeric fields sit in a four-column grid, labels above fields, the four placement arguments first and `SPD` alone on the second row: `DIST` in nautical miles from the threshold (pre-filled by the target clicked, 3 at first), `LAT OFS` in nautical miles from the extended centreline (pre-filled by the target side, positive right), `ALT OFS` in feet (an offset added to the glide-path altitude, not an altitude, so the threshold uses -100 ft), `HDG OFS` in degrees from the final course (an offset pre-filled by the target that is clicked, not a heading) and `SPD` in knots (defaults to 180, not the aircraft current speed, and becomes 0 at the threshold). Fields, diagram and layer grid share one horizontal margin, and only the major areas (`APPROACH CONFIGURATION`, `LAYERS`) carry a hairline separator. Every button in the panel, including the layer toggles, uses the same flat chip style — solid filled when active, bordered otherwise, with a hover state for what can be pressed; section labels are quiet ruled captions rather than filled header bars. Layer toggles stay in a four-column grid with two-line labels so long names are not truncated, and both `APPROACH CONFIGURATION` and `LAYERS` show their count at the right of the caption. Approaches are listed by runway designator (06, 09L, 09R, 18, 36R) and the first is selected once the airport loads, so the diagram is never inert without a selection; the reposition block stays visible but disabled when there is no approach. Runway-end, gate and holding-point placement are no longer offered.
10. The Joystick tab stacks FLAPS and GEAR as two rows, with `PARK BRK` following the gear chips on the same row. The FLAPS row pairs the detent chips — the command — with a right-aligned readout of the measured flap position in degrees, so partial travel is visible while the selected chip blinks; the readout wraps onto a second line rather than clipping when the panel is narrow. The engine fuel cut-off sits under the levers in the ENGINE section (`FUEL SWITCH`, one numbered chip per engine; the C172 shows a single chip). Both come from the flight-model metadata rather than the aircraft name. Switches render solid green in their normal state and red in an abnormal one — parking brake on, fuel switch off — and write through the same setters as the Controls tab, so the two views stay in sync. The body is two columns — ENGINE and FLIGHT CONTROLS — and rudder plus the three trims share one stack of label-left, slider, value-right rows.
11. Autopilot, Navigation and Radio share the autopilot row and split it horizontally. Each panel closes independently; closing all three collapses the row. In Instructor the closed panels appear in the `Closed panels` strip for restoring; in Pilot the HUD toggles reopen them.

## 5. Tabs and compatibility

Tabs are a containment pattern used by the Instructor dashboard, not a Pilot visibility mechanism. In Pilot every overlay surface is a stage panel, so `setTab` maps the requested panel and tab to the matching stage panel.

```mermaid
flowchart TD
  SetTab["setTab(panel, tab)"] --> IsPilot{"Pilot layout?"}
  IsPilot -- Yes --> Mapping{"Match panel and tab"}
  Mapping -- "realtime / Airflow" --> OpenAirflow["Open stage Airflow"]
  Mapping -- "realtime / Flight-Data" --> CloseAirflow["Close stage Airflow"]
  Mapping -- "prompt / whiteboard" --> OpenWhiteboard["Open stage Whiteboard"]
  Mapping -- "prompt / Console" --> CloseWhiteboard["Close stage Whiteboard"]
  Mapping -- "flight-model / Controls" --> OpenControls["Open stage Controls"]
  Mapping -- "flight-model / Joystick" --> OpenJoystick["Open stage Joystick"]
  Mapping -- "flight-model / Airport" --> OpenAirport["Open stage Airport"]
  Mapping -- "other" --> DispatchPilot["Dispatch to panel tabs<br/>absent panels are no-ops"]
  IsPilot -- No / Instructor --> Dispatch["Dispatch sim:set-panel-tab<br/>select tab in target panel"]

  classDef action fill:#0d1116,stroke:#65e07b,color:#d7dde3;
  class OpenAirflow,CloseAirflow,OpenWhiteboard,CloseWhiteboard,OpenControls,OpenJoystick,OpenAirport,DispatchPilot,Dispatch action;
```

| Request                   | Pilot behavior         | Instructor behavior    |
| ------------------------- | ---------------------- | ---------------------- |
| `realtime / Airflow`      | Open stage Airflow     | Select Airflow tab     |
| `realtime / Flight-Data`  | Close stage Airflow    | Select Flight Data tab |
| `prompt / whiteboard`     | Open stage Whiteboard  | Select Whiteboard tab  |
| `prompt / Console`        | Close stage Whiteboard | Select Console tab     |
| `flight-model / Controls` | Open stage Controls    | Select Controls tab    |
| `flight-model / Joystick` | Open stage Joystick    | Select Joystick tab    |
| `flight-model / Airport`  | Open stage Airport     | Select Airport tab     |
| Other requests            | Dispatch normally      | Dispatch normally      |

## 6. Opacity policy

All stage panels are opaque. A single stage panel sits beside the cockpit rather than over it, and two panels replace it, so there is no translucent-drawer case left to explain.

| Surface                          | Opacity | Reason                                            |
| -------------------------------- | ------- | ------------------------------------------------- |
| Cockpit                          | Opaque  | The primary flight view                           |
| Docked panels and HUD            | Opaque  | Monitoring and notification, always readable      |
| Stage panels                     | Opaque  | Reading, drawing, editing and focused instruction |
| Buttons, sliders, inputs, labels | Opaque  | Operability and contrast                          |

Opacity applies to surface backgrounds only. Text and interactive controls do not become transparent.

## 7. `setPilotView()` priority

| Request                                                                                 | Result                                                                                          |
| --------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `console`, `plots`, `autopilot`, `nav`, `radio`                                         | Set docked panel visibility independently                                                       |
| `controls`, `joystick`, `lessons`, `airport`, `classroom`, `airflow`, `whiteboard` true | Open each in that priority order; the two-slot capacity keeps the last two, evicting the oldest |
| The same flags false                                                                    | Close that stage panel                                                                          |
| `attention`                                                                             | Direct the pilot's attention without changing panel state                                       |

Explicit `false` closes that panel even when another flag opens one. If more than two flags are true, the last two in the priority list stay open.

## 8. Surface lifetime

A layout is a view of the workspace, not an owner of its panels. Switching between Pilot and Instructor, closing a stage panel, or toggling a docked panel must move a surface, never recreate it.

```mermaid
flowchart LR
  Root["Application root<br/>one instance per surface"] --> Portal["SurfacePortal"]
  Portal -->|"host registered"| Host["SurfaceHost<br/>active layout or stage slot"]
  Portal -->|"no host"| Hidden["Hidden fallback<br/>display: none"]

  classDef root fill:#0d1116,stroke:#65e07b,color:#d7dde3;
  classDef host fill:#0d1116,stroke:#5d8cff,color:#d7dde3;
  classDef hidden fill:#0d1116,stroke:#8b96a3,color:#d7dde3;
  class Root root;
  class Host host;
  class Hidden hidden;
```

1. Each stateful surface (Flight Data, Simulation, Autopilot, Navigation, Radio, Flight Model, Controls, Joystick, Classroom, Lessons, Prompt) is declared once in `Sim.vue`, inside its `SurfacePortal`. Airport, Controls, Joystick, Classroom and Lessons are stage surfaces in Pilot; Instructor hosts Flight Model with Airport as a tab and the same Classroom/Lessons surfaces in its docked columns. The cockpit stays inside the layout because it occupies the same pane in every layout and owns the rendering canvas.
2. `SurfacePortal` teleports that single instance into the `SurfaceHost` registered for the active layout or stage slot. Vue moves the DOM; the component instance and its state stay alive.
3. When the active layout has no host for a surface (for example, the Instructor layout does not host the Pilot Controls surface, or a stage panel is closed), the surface stays mounted in a hidden fallback. Reopening the host re-attaches the same instance.
4. A hidden surface keeps its state and buffers, but suspends rendering: `display: none` removes it from layout and paint, and time plots skip buffer copies and `uPlot.setData` while the host is disconnected, zero-sized, or the page is hidden. Samples continue to accumulate so the plots are current when shown again.
5. Domain work that must not stop does not depend on hosting. A running lesson and the classroom connection stay live while their surfaces are hidden or moved, including across a layout switch.
6. Panel chrome belongs to the surface, not the slot: a panel tab selection, filter, scroll position, collapsed section and maximized state survive a layout change.
7. A `SurfaceHost` must render exactly one host element per surface per layout. When several hosts exist for different layouts, the registry keeps the most recently mounted one and a stale unmount cannot clear it.
