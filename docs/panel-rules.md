# Pilot, Instructor, and Panel Rules

This document defines the panel model for the simulator workspace:

- **Docked** panels own layout space.
- **Overlay** panels borrow attention without reflowing the layout.
- **Tabs** select between alternative views inside one panel; they are not an independent visibility mechanism.

## 1. Choose the panel pattern

```mermaid
flowchart TD
  Start["New surface"] --> WhileFlying{"Needed while flying<br/>or alongside another panel?"}
  WhileFlying -- Yes --> Docked["DOCKED<br/>Owns layout space"]
  WhileFlying -- No --> Focused{"Focused task with<br/>open/close lifecycle?"}
  Focused -- Yes --> Overlay["OVERLAY<br/>Borrows cockpit area"]
  Focused -- No --> Alternatives{"True alternatives<br/>in one stable slot?"}
  Alternatives -- Yes --> Tabs["TABS<br/>View selector inside one panel"]
  Alternatives -- No --> Rethink["Not a panel<br/>or split the content"]

  classDef docked fill:#0d1116,stroke:#65e07b,color:#d7dde3;
  classDef overlay fill:#0d1116,stroke:#5d8cff,color:#d7dde3;
  classDef tabs fill:#0d1116,stroke:#f0b45a,color:#d7dde3;
  class Docked docked;
  class Overlay overlay;
  class Tabs tabs;
```

| Pattern | Owns layout space               | Visibility control                      | Use for                                                    |
| ------- | ------------------------------- | --------------------------------------- | ---------------------------------------------------------- |
| Docked  | Yes                             | Independent toggle or fixed layout slot | Continuous monitoring and side-by-side comparison          |
| Overlay | No, it covers the cockpit       | HUD toggle / close button               | Focused tools that would otherwise squeeze the base layout |
| Tabs    | No, it shares an existing panel | Tab selection                           | True alternatives that cannot be visible together          |

## 2. Pilot layout

```mermaid
flowchart TB
  subgraph Pilot["PILOT LAYOUT"]
    direction TB
    subgraph Workspace["Workspace · fills the space above the HUD"]
      direction LR
      subgraph Left["Cockpit column · 75%"]
        direction TB
        Cockpit["Cockpit<br/>always visible"]:::docked
        Autopilot["Autopilot<br/>A/P toggle"]:::docked
      end
      subgraph Right["Teaching deck · 25%"]
        direction TB
        Console["Console<br/>CONSOLE toggle"]:::docked
        Plots["Plots<br/>PLOTS toggle"]:::docked
      end
    end
    HUD["HUD · solid footer row<br/>always visible"]:::hud
  end

  Workspace -. hosts .-> HUD
  HUD -. controls .-> Cockpit
  HUD -. controls .-> Console
  HUD -. controls .-> Airport["Airport overlay<br/>AIRPORT toggle"]:::primary

  classDef docked fill:#0d1116,stroke:#65e07b,color:#d7dde3;
  classDef hud fill:#0d1116,stroke:#f0b45a,color:#d7dde3;
  classDef primary fill:#0d1116,stroke:#5d8cff,color:#d7dde3;
```

### Pilot docked surfaces

| Surface   | Toggle         | Rules                    |
| --------- | -------------- | ------------------------ |
| Cockpit   | Always visible | Base flight view         |
| Autopilot | `A/P`          | Independent docked panel |
| Console   | `CONSOLE`      | Independent docked panel |
| Plots     | `PLOTS`        | Independent docked panel |

The cockpit column defaults to `75%`; the teaching deck defaults to `25%`. Both remain user-resizable, and the saved sizes are restored. The deck exists while either Console or Plots is visible. Docked toggles do not affect overlay visibility. The HUD is a solid footer row below the workspace: the workspace shrinks to make room for it, so no panel, canvas or overlay is ever behind it.

## 3. Pilot overlay rules

```mermaid
flowchart TD
  Base["Base workspace<br/>Cockpit + deck"]:::base
  Primary["Primary overlay<br/>Controls / Lessons / Airport / Classroom<br/>one at a time"]:::primary
  Tools["Tool overlay<br/>Airflow / Whiteboard<br/>independent toggles"]:::tool

  Base -->|"Open a primary overlay"| Primary
  Primary -->|"Close primary"| Base
  Base -->|"Open Airflow or Whiteboard"| Tools
  Tools -->|"Close last tool"| Base
  Primary -->|"Open Airflow or Whiteboard"| Tools
  Tools -->|"Open a primary overlay"| Primary
  Tools -->|"Toggle the other tool"| Tools

  classDef base fill:#0d1116,stroke:#8b96a3,color:#d7dde3;
  classDef primary fill:#0d1116,stroke:#5d8cff,color:#d7dde3;
  classDef tool fill:#0d1116,stroke:#b07cff,color:#d7dde3;
```

### Overlay groups

| Group   | Members                                        | Exclusivity                      | Placement                                                                          |
| ------- | ---------------------------------------------- | -------------------------------- | ---------------------------------------------------------------------------------- |
| Primary | Controls/Joystick, Lessons, Airport, Classroom | One at a time                    | Controls, Airport and Classroom are right-side drawers; Lessons covers the cockpit |
| Tool    | Airflow, Whiteboard                            | Independent; both can be visible | Over the cockpit; side-by-side above `1280px`, stacked at or below `1280px`        |

### Cross-group rules

1. Opening a primary overlay closes Airflow and Whiteboard.
2. Opening Airflow or Whiteboard closes the primary overlay.
3. Airflow and Whiteboard can be open together.
4. The HUD is a docked footer row outside the workspace, so it never covers the cockpit or an overlay and remains available.
5. The deck remains visible while overlays cover the cockpit.
6. Tool panels have their own close button.
7. In Pilot, Airflow and Whiteboard tabs are hidden; they are accessed through the HUD.
8. Starting a lesson closes the Lessons overlay, opens Console, and selects the Console tab.

### HUD active states

| HUD button                    | Reflects                                    |
| ----------------------------- | ------------------------------------------- |
| `CONSOLE`, `PLOTS`, `A/P`     | Docked panel visibility                     |
| `AIRFLOW`, `BOARD`            | Tool overlay visibility                     |
| `AIRPORT`, `LESSONS`, `CLASS` | Primary overlay visibility                  |
| `CONTROLS`, `JOYSTICK`        | Controls drawer visibility and selected tab |

`CONTROLS` and `JOYSTICK` address tabs inside the same drawer, so users do not have to open the drawer and hunt for the tab. The drawer remembers its last tab: `CONTROLS` reopens it on the remembered tab, while `JOYSTICK` always opens the Joystick tab. Only the button matching the visible tab is highlighted, so the active state always says where you are. The drawer's own tab bar stays visible as a secondary switcher, and changing tabs there updates the HUD highlight.

The HUD message card is a notification, not a transcript. While the Console panel is closed it shows the latest message, clipped to one line; when the text does not fit, a `MORE →` cue appears and clicking the card opens Console at the latest message. While the Console panel is visible the card collapses to a compact `CONSOLE · OPEN` strip with the title only, so the message body is not shown twice and the ribbon keeps its size.

## 4. Instructor layout

```mermaid
flowchart LR
  subgraph Instructor["INSTRUCTOR LAYOUT"]
    direction LR
    subgraph C1["Column 1 · 50%"]
      direction TB
      ICockpit["Cockpit"]:::docked
      IAutopilot["Autopilot"]:::docked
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

1. Instructor is a fixed three-column dashboard; it has no Pilot HUD and no Pilot overlays.
2. Panels are visible through the layout preset; the simulation panel is hidden (`0`).
3. Airflow remains a tab in the Flight Data panel.
4. Whiteboard remains a tab in the Prompt panel.
5. Controls, Airport and Joystick are tabs in the Flight Model panel.
6. `setTab()` dispatches directly to the target panel in Instructor.
7. Switching layouts closes Pilot overlays and tool panels.
8. `setPilotView()` does not alter the Instructor layout.
9. Airport is the middle tab of the Flight Model panel; approaches and layer toggles live there. Its always-visible `LAYERS` grid mirrors the Controls `airport` group, so layer toggles are counted and labelled from the engine layout rather than hand-coded. The panel status follows the active tab, so Airport reports the loaded airport (or `NO AIRPORT`) instead of the aircraft type. Runway selection and placement are one workflow under a single `APPROACH CONFIGURATION` caption, with a quieter `REPOSITION` sub-caption carrying the selected runway end; the runway grid always forms two even rows, so every button has the same size. Placement is a spatial diagram, not a button matrix: the runway strip at the top is the 0 NM threshold target (which stops the aircraft), then distance runs down the left gutter and side across the centreline, with one dot per target at 3/6/9 NM. A line above the strip edits course and glideslope and reads out TCH. The 30° intercept sits inside the 90° base turn on each side, and the 3 NM row offers only the final dot because an intercept from there crosses the localizer behind the threshold. The threshold dot sits inside the runway threshold markings. Five numeric fields sit in a four-column grid, labels above fields, the four placement arguments first and `SPD` alone on the second row: `DIST` in nautical miles from the threshold (pre-filled by the target clicked, 3 at first), `LAT OFS` in nautical miles from the extended centreline (pre-filled by the target side, positive right), `ALT OFS` in feet (an offset added to the glide-path altitude, not an altitude, so the threshold uses -100 ft), `HDG OFS` in degrees from the final course (an offset pre-filled by the target that is clicked, not a heading) and `SPD` in knots (defaults to 180, not the aircraft current speed, and becomes 0 at the threshold). Fields, diagram and layer grid share one horizontal margin, and only the major areas (`APPROACH CONFIGURATION`, `LAYERS`) carry a hairline separator. Every button in the panel, including the layer toggles, uses the same flat chip style — solid filled when active, bordered otherwise, with a hover state for what can be pressed; section labels are quiet ruled captions rather than filled header bars. Layer toggles stay in a four-column grid with two-line labels so long names are not truncated, and both `APPROACH CONFIGURATION` and `LAYERS` show their count at the right of the caption. Approaches are listed by runway designator (06, 09L, 09R, 18, 36R) and the first is selected once the airport loads, so the diagram is never inert without a selection; the reposition block stays visible but disabled when there is no approach. Runway-end, gate and holding-point placement are no longer offered.
10. The Joystick tab stacks FLAPS and GEAR as two rows, with `PARK BRK` following the gear chips on the same row. The FLAPS row pairs the detent chips — the command — with a right-aligned readout of the measured flap position in degrees, so partial travel is visible while the selected chip blinks; the readout wraps onto a second line rather than clipping when the panel is narrow. The engine fuel cut-off sits under the levers in the ENGINE section (`FUEL SWITCH`, one numbered chip per engine; the C172 shows a single chip). Both come from the flight-model metadata rather than the aircraft name. Switches render solid green in their normal state and red in an abnormal one — parking brake on, fuel switch off — and write through the same setters as the Controls tab, so the two views stay in sync. The body is two columns — ENGINE and FLIGHT CONTROLS — and rudder plus the three trims share one stack of label-left, slider, value-right rows.

## 5. Tabs and compatibility

Tabs are a containment pattern, not a visibility pattern. In Pilot, independent surfaces must not be hidden behind tabs. The Airport tab is therefore part of the Instructor Flight Model panel only; the Pilot Controls drawer hides it (`hidden-tabs`) because Airport is an independent overlay there.

```mermaid
flowchart TD
  SetTab["setTab(panel, tab)"] --> IsPilot{"Pilot layout?"}
  IsPilot -- Yes --> Mapping{"Match panel and tab"}
  Mapping -- "realtime / Airflow" --> OpenAirflow["Open Airflow tool overlay"]
  Mapping -- "realtime / Flight-Data" --> CloseAirflow["Close Airflow tool overlay"]
  Mapping -- "prompt / whiteboard" --> OpenWhiteboard["Open Whiteboard tool overlay"]
  Mapping -- "prompt / Console" --> CloseWhiteboard["Close Whiteboard tool overlay"]
  Mapping -- "other" --> DispatchPilot["Dispatch to panel tabs<br/>absent panels are no-ops"]
  IsPilot -- No / Instructor --> Dispatch["Dispatch sim:set-panel-tab<br/>select tab in target panel"]

  classDef action fill:#0d1116,stroke:#65e07b,color:#d7dde3;
  class OpenAirflow,CloseAirflow,OpenWhiteboard,CloseWhiteboard,DispatchPilot,Dispatch action;
```

| Request                  | Pilot behavior           | Instructor behavior    |
| ------------------------ | ------------------------ | ---------------------- |
| `realtime / Airflow`     | Open Airflow overlay     | Select Airflow tab     |
| `realtime / Flight-Data` | Close Airflow overlay    | Select Flight Data tab |
| `prompt / whiteboard`    | Open Whiteboard overlay  | Select Whiteboard tab  |
| `prompt / Console`       | Close Whiteboard overlay | Select Console tab     |
| Other requests           | Dispatch normally        | Dispatch normally      |

## 6. Opacity policy

```mermaid
flowchart LR
  Surface["Overlay surface"] --> InLoop{"Pilot is manipulating<br/>the aircraft?"}
  InLoop -- Yes --> Translucent["Translucent surface<br/>~82% content / ~88% header"]
  InLoop -- No --> Opaque["Opaque surface<br/>clean reading and drawing backdrop"]

  classDef translucent fill:#0d1116,stroke:#65e07b,color:#d7dde3;
  classDef opaque fill:#0d1116,stroke:#f0b45a,color:#d7dde3;
  class Translucent translucent;
  class Opaque opaque;
```

| Surface                                          | Opacity                    | Reason                                                       |
| ------------------------------------------------ | -------------------------- | ------------------------------------------------------------ |
| Lessons, Whiteboard, Airflow, Classroom, Airport | Opaque                     | Reading, drawing, and focused instruction                    |
| Controls / Joystick surface                      | ~82%                       | Keeps the scene visible while the pilot manipulates controls |
| Controls / Joystick header                       | ~88%                       | Title and controls remain readable                           |
| Buttons, sliders, inputs, labels                 | Opaque                     | Operability and contrast                                     |
| HUD                                              | Opaque (solid header tone) | Own footer row below the workspace; nothing is behind it     |

Opacity applies to surface backgrounds only. Text and interactive controls do not become transparent.

## 7. `setPilotView()` priority

| Request                                     | Result                                                                              |
| ------------------------------------------- | ----------------------------------------------------------------------------------- |
| `console`, `plots`, `autopilot`             | Set docked panel visibility independently                                           |
| One primary overlay true                    | Open the last true primary in priority order: Controls, Lessons, Airport, Classroom |
| Airflow / Whiteboard true without a primary | Close the primary overlay and apply tool flags                                      |
| Airflow and Whiteboard both true            | Open both tool overlays                                                             |
| Primary and tool both true                  | Primary wins; tools are closed                                                      |
| `attention`                                 | Direct the pilot's attention without changing the overlay rules                     |

## 8. Surface lifetime

A layout is a view of the workspace, not an owner of its panels. Switching between Pilot and Instructor, closing a drawer, or toggling a docked panel must move a surface, never recreate it.

```mermaid
flowchart LR
  Root["Application root<br/>one instance per surface"] --> Portal["SurfacePortal"]
  Portal -->|"host registered"| Host["SurfaceHost<br/>active layout or drawer"]
  Portal -->|"no host"| Hidden["Hidden fallback<br/>display: none"]

  classDef root fill:#0d1116,stroke:#65e07b,color:#d7dde3;
  classDef host fill:#0d1116,stroke:#5d8cff,color:#d7dde3;
  classDef hidden fill:#0d1116,stroke:#8b96a3,color:#d7dde3;
  class Root root;
  class Host host;
  class Hidden hidden;
```

1. Each stateful surface (Flight Data, Simulation, Autopilot, Flight Model, Classroom, Lessons, Prompt) is declared once in `Sim.vue`, inside its `SurfacePortal`. The Pilot Airport drawer follows the same rule; it is the same surface in the Pilot layout, while Instructor shows the Airport tab inside Flight Model. The cockpit stays inside the layout because it occupies the same pane in every layout and owns the rendering canvas.
2. `SurfacePortal` teleports that single instance into the `SurfaceHost` registered for the active layout or drawer. Vue moves the DOM; the component instance and its state stay alive.
3. When the active layout has no host for a surface (for example, the Pilot layout omits Flight Model and Classroom while their drawers are closed), the surface stays mounted in a hidden fallback. Reopening the host re-attaches the same instance.
4. A hidden surface keeps its state and buffers, but suspends rendering: `display: none` removes it from layout and paint, and time plots skip buffer copies and `uPlot.setData` while the host is disconnected, zero-sized, or the page is hidden. Samples continue to accumulate so the plots are current when shown again.
5. Domain work that must not stop does not depend on hosting. A running lesson and the classroom connection stay live while their surfaces are hidden or moved, including across a layout switch.
6. Panel chrome belongs to the surface, not the slot: a panel tab selection, filter, scroll position, collapsed section and maximized state survive a layout change.
7. A `SurfaceHost` must render exactly one host element per surface per layout. When several hosts exist for different layouts, the registry keeps the most recently mounted one and a stale unmount cannot clear it.
