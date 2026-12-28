<template>
  <Splitpanes
    class="sim-split-layout"
    :data-active-layout="layout"
    :data-maximized-panel="maximizedPanel ?? ''"
    :data-panel-revision="panelRevision"
    :push-other-panes="false"
    :maximize-panes="false"
    @resize="notifyResize"
    @resized="saveColumnSizes"
  >
    <Pane
      v-for="(column, columnIndex) in activeColumns"
      :key="`column-${columnIndex}`"
      :size="column.size"
      :min-size="column.visible ? column.min : 0"
      :max-size="column.visible ? 100 : 0"
    >
      <div
        class="sim-column-host h-full w-full"
        :class="{ 'sim-column-host-collapsed': !column.visible }"
      >
        <Splitpanes
          horizontal
          :data-active-layout="layout"
          :data-maximized-panel="maximizedPanel ?? ''"
          :data-panel-revision="panelRevision"
          :push-other-panes="true"
          :maximize-panes="false"
          @resize="notifyResize"
          @resized="(event) => savePanelSizes(columnIndex, event)"
        >
          <Pane
            v-for="panel in column.panels"
            :key="panel.id"
            :size="panel.size"
            :min-size="panel.visible ? panel.min : 0"
            :max-size="panel.visible ? panel.max : 0"
          >
            <div
              class="sim-panel-host h-full w-full"
              :class="{
                'sim-panel-host-collapsed': !panel.visible,
                'sim-panel-host-maximized': panel.maximized,
                'sim-panel-host-suppressed': panel.suppressed,
              }"
            >
              <!--
                The cockpit wrapper must not depend on the active layout. The
                engine captures #canvas once when the wasm module starts, so
                re-creating the cockpit subtree on a layout switch would leave
                the simulator drawing into a detached canvas (black cockpit).
              -->
              <template v-if="panel.id === 'cockpit'">
                <Splitpanes
                  class="pilot-cockpit-row pilot-cockpit-split"
                  :data-stage-overlay="
                    props.layout === 'pilot' && props.stageCount > 1 ? 'true' : 'false'
                  "
                  :push-other-panes="false"
                  :maximize-panes="false"
                  @resize="notifyResize"
                  @resized="saveStageSizes"
                >
                  <Pane
                    class="pilot-cockpit-split-pane"
                    :size="cockpitPaneSize"
                    :min-size="cockpitPaneMinSize"
                    :max-size="cockpitPaneMaxSize"
                  >
                    <div class="pilot-cockpit-pane h-full min-h-0 min-w-0 overflow-hidden">
                      <slot name="cockpit"></slot>
                    </div>
                  </Pane>
                  <template v-if="layout === 'pilot'">
                    <Pane
                      v-if="props.stageCount > 0"
                      class="pilot-stage-split-pane"
                      :size="stageSize"
                      :min-size="STAGE_MIN_SIZE"
                      :max-size="STAGE_MAX_SIZE"
                    >
                      <div class="pilot-stage-pane h-full min-h-0 min-w-0 overflow-hidden">
                        <slot name="stage"></slot>
                      </div>
                    </Pane>
                  </template>
                </Splitpanes>
              </template>
              <template v-else-if="panel.id === 'autopilot'">
                <Splitpanes
                  class="sim-avionics-row"
                  :data-active-layout="layout"
                  :data-panel-revision="panelRevision"
                  :push-other-panes="false"
                  :maximize-panes="false"
                  @resize="notifyResize"
                >
                  <Pane
                    v-for="avionic in avionicsPanels"
                    :key="avionic.id"
                    :size="avionic.size"
                    :min-size="avionic.visible ? AVIONIC_MIN_SIZE : 0"
                    :max-size="avionic.visible ? 100 : 0"
                  >
                    <div
                      class="sim-panel-host h-full w-full"
                      :class="{ 'sim-panel-host-collapsed': !avionic.visible }"
                    >
                      <slot :name="avionic.id"></slot>
                    </div>
                  </Pane>
                </Splitpanes>
              </template>
              <slot v-else :name="panel.id"></slot>
            </div>
          </Pane>
        </Splitpanes>
      </div>
    </Pane>
  </Splitpanes>
</template>

<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import { Pane, Splitpanes } from 'splitpanes'
import 'splitpanes/dist/splitpanes.css'

type LayoutName = 'instructor' | 'pilot'
type PanelId =
  | 'cockpit'
  | 'realtime'
  | 'simulation'
  | 'learningmodules'
  | 'autopilot'
  | 'flightmodel'
  | 'classroom'
  | 'prompt'
type AvionicsPanelId = 'autopilot' | 'nav' | 'radio'

type PanelDefinition = { id: PanelId; min?: number; max?: number }
type ColumnDefinition = { min?: number; panels: PanelDefinition[] }
type LayoutPreset = { columns: number[]; panels: Record<PanelId, number> }
type SplitpanesEvent = { panes: Array<{ size: number }> }

const props = withDefaults(
  defineProps<{
    layout: LayoutName
    maximizedPanel?: string | null
    pilotConsoleOpen?: boolean
    pilotPlotsOpen?: boolean
    pilotAutopilotOpen?: boolean
    pilotNavOpen?: boolean
    pilotRadioOpen?: boolean
    stageCount?: number
    closedPanels?: string[]
  }>(),
  {
    maximizedPanel: null,
    pilotConsoleOpen: true,
    pilotPlotsOpen: true,
    pilotAutopilotOpen: true,
    pilotNavOpen: true,
    pilotRadioOpen: true,
    stageCount: 0,
    closedPanels: () => [],
  },
)

const instructorColumns: ColumnDefinition[] = [
  {
    panels: [{ id: 'cockpit' }, { id: 'autopilot', min: 5 }, { id: 'learningmodules' }],
  },
  {
    panels: [{ id: 'prompt' }, { id: 'classroom' }, { id: 'simulation', min: 5 }],
  },
  {
    panels: [{ id: 'realtime' }, { id: 'flightmodel' }],
  },
]

const pilotColumns: ColumnDefinition[] = [
  {
    min: 20,
    panels: [{ id: 'cockpit' }, { id: 'autopilot', min: 5 }],
  },
  {
    min: 12,
    panels: [{ id: 'prompt' }, { id: 'realtime' }],
  },
]

const layouts: Record<LayoutName, LayoutPreset> = {
  instructor: {
    columns: [50, 25, 25],
    panels: {
      cockpit: 50,
      autopilot: 12.5,
      learningmodules: 37.5,
      prompt: 62.5,
      classroom: 37.5,
      simulation: 0,
      realtime: 62.5,
      flightmodel: 37.5,
    },
  },
  pilot: {
    columns: [75, 25],
    panels: {
      cockpit: 88,
      autopilot: 12,
      learningmodules: 0,
      prompt: 42,
      classroom: 0,
      simulation: 0,
      realtime: 58,
      flightmodel: 0,
    },
  },
}

// v6 drops the airport column/panel; older presets would restore stale sizes.
const storageKey = (layout: LayoutName) => `sim-split-layout-v6-${layout}`

const readSaved = (layout: LayoutName = props.layout) => {
  try {
    return JSON.parse(localStorage.getItem(storageKey(layout)) || '{}')
  } catch {
    return {}
  }
}

const STAGE_DEFAULT_SIZE = 50
const STAGE_MIN_SIZE = 20
const STAGE_MAX_SIZE = 80
const clampStageSize = (value: number) => Math.min(STAGE_MAX_SIZE, Math.max(STAGE_MIN_SIZE, value))
const readStageSize = () => {
  const value = Number(readSaved('pilot').stage)
  return Number.isFinite(value) && value > 0 ? clampStageSize(value) : STAGE_DEFAULT_SIZE
}
const stageSize = ref(readStageSize())
const cockpitPaneSize = computed(() =>
  props.layout === 'pilot' && props.stageCount > 0 ? 100 - stageSize.value : 100,
)
const cockpitPaneMinSize = computed(() =>
  props.layout === 'pilot' && props.stageCount > 0 ? 100 - STAGE_MAX_SIZE : 0,
)
const cockpitPaneMaxSize = computed(() =>
  props.layout === 'pilot' && props.stageCount > 0 ? 100 - STAGE_MIN_SIZE : 100,
)

const layoutRevision = ref(0)
const panelAliases: Record<string, PanelId> = {
  'learning-modules': 'learningmodules',
  'flight-model': 'flightmodel',
  nav: 'autopilot',
  radio: 'autopilot',
}
const maximizedPanel = computed<PanelId | null>(() => {
  if (!props.maximizedPanel) return null
  return panelAliases[props.maximizedPanel] ?? (props.maximizedPanel as PanelId)
})

const layoutColumns = computed(() => (props.layout === 'pilot' ? pilotColumns : instructorColumns))

// Splitpanes reads pane sizes when its own render runs. The nested workspace
// toggles panels through props, so give each splitpanes instance a changing
// attribute to force that render without remounting the panel contents.
const panelRevision = computed(() =>
  [
    props.layout,
    props.pilotConsoleOpen ? '1' : '0',
    props.pilotPlotsOpen ? '1' : '0',
    props.pilotAutopilotOpen ? '1' : '0',
    props.pilotNavOpen ? '1' : '0',
    props.pilotRadioOpen ? '1' : '0',
    props.closedPanels.join(','),
    props.maximizedPanel ?? '',
    layoutRevision.value,
  ].join(':'),
)

const AVIONIC_MIN_SIZE = 12
const AVIONICS_PANELS: AvionicsPanelId[] = ['autopilot', 'nav', 'radio']
const avionicsPanelVisible = (panelId: AvionicsPanelId) => {
  if (props.layout === 'pilot') {
    if (panelId === 'autopilot') return props.pilotAutopilotOpen
    if (panelId === 'nav') return props.pilotNavOpen
    return props.pilotRadioOpen
  }
  return !props.closedPanels.includes(panelId)
}
const avionicsRowVisible = () => AVIONICS_PANELS.some((panelId) => avionicsPanelVisible(panelId))
const avionicsPanels = computed(() => {
  layoutRevision.value
  const panels = AVIONICS_PANELS.map((id) => ({ id, visible: avionicsPanelVisible(id) }))
  const visibleCount = panels.filter((panel) => panel.visible).length
  const size = visibleCount > 0 ? 100 / visibleCount : 0
  return panels.map((panel) => ({
    ...panel,
    size: panel.visible ? size : 0,
  }))
})

const isPanelVisible = (panelId: PanelId, preset: LayoutPreset) => {
  if (props.layout === 'pilot') {
    switch (panelId) {
      case 'cockpit':
        return true
      case 'autopilot':
        return avionicsRowVisible()
      case 'prompt':
        return props.pilotConsoleOpen
      case 'realtime':
        return props.pilotPlotsOpen
      default:
        return false
    }
  }
  // Instructor layout: a panel the user closed with its × stays collapsed.
  // The cockpit is never closable, so it is exempt. The three avionics panels
  // share the autopilot row, which stays open while any of them is visible.
  if (panelId === 'autopilot') return avionicsRowVisible()
  if (panelId !== 'cockpit' && props.closedPanels.includes(panelId)) return false
  return preset.panels[panelId] > 0
}

const isColumnVisible = (column: ColumnDefinition, preset: LayoutPreset) =>
  column.panels.some((panel) => isPanelVisible(panel.id, preset))

const activeColumns = computed(() => {
  layoutRevision.value
  const preset = layouts[props.layout]
  const columns = layoutColumns.value
  const pilotDeckVisible =
    props.layout === 'pilot' && (props.pilotConsoleOpen || props.pilotPlotsOpen)
  const maximizedColumnIndex = maximizedPanel.value
    ? columns.findIndex((column) =>
        column.panels.some(
          (panel) => panel.id === maximizedPanel.value && isPanelVisible(panel.id, preset),
        ),
      )
    : -1
  const maximizedColumnSiblingMinimum = columns.reduce(
    (sum, column, columnIndex) =>
      columnIndex !== maximizedColumnIndex && isColumnVisible(column, preset)
        ? sum + (column.min ?? 10)
        : sum,
    0,
  )
  let saved: { columns?: number[]; panels?: Partial<Record<PanelId, number>> } = {}
  try {
    saved = JSON.parse(localStorage.getItem(storageKey(props.layout)) || '{}')
  } catch {
    // Ignore stale layout data.
  }
  const savedColumns =
    Array.isArray(saved.columns) && saved.columns.length === columns.length ? saved.columns : null

  return columns.map((column, columnIndex) => {
    const panels = column.panels.map((panel) => {
      const visible = isPanelVisible(panel.id, preset)
      return {
        ...panel,
        visible,
        size: visible ? (saved.panels?.[panel.id] ?? preset.panels[panel.id]) : 0,
        min: panel.min ?? 8,
        max: panel.max ?? 100,
        maximized: false,
        suppressed: false,
      }
    })

    // A single visible panel owns the full column; multiple visible panels share it
    // proportionally so any combination of the toggled panels fills the column.
    if (props.layout === 'pilot') {
      const visiblePanels = panels.filter((panel) => panel.visible)
      if (visiblePanels.length === 1) {
        visiblePanels[0].size = 100
      } else if (visiblePanels.length > 1) {
        const total = visiblePanels.reduce((sum, panel) => sum + panel.size, 0)
        if (total > 0) {
          visiblePanels.forEach((panel) => {
            panel.size = (panel.size / total) * 100
          })
        }
      }
    }

    const maximizedInColumn = panels.some(
      (panel) => panel.visible && panel.id === maximizedPanel.value,
    )
    if (maximizedInColumn) {
      const siblingMinimum = panels
        .filter((panel) => panel.visible && panel.id !== maximizedPanel.value)
        .reduce((sum, panel) => sum + panel.min, 0)

      panels.forEach((panel) => {
        panel.maximized = panel.id === maximizedPanel.value
        panel.suppressed = false
        if (!panel.visible) return
        panel.size = panel.maximized ? 100 - siblingMinimum : panel.min
        if (panel.maximized) panel.max = 100
      })
    }

    const visible = isColumnVisible(column, preset)
    let normalSize = visible ? (savedColumns?.[columnIndex] ?? preset.columns[columnIndex]) : 0
    if (props.layout === 'pilot') {
      if (columnIndex === 0) normalSize = pilotDeckVisible ? (savedColumns?.[0] ?? 75) : 100
      if (columnIndex === 1) normalSize = pilotDeckVisible ? (savedColumns?.[1] ?? 25) : 0
    }
    const maximizedSize =
      maximizedColumnIndex < 0
        ? normalSize
        : columnIndex === maximizedColumnIndex
          ? 100 - maximizedColumnSiblingMinimum
          : visible
            ? (column.min ?? 10)
            : 0

    return {
      ...column,
      visible,
      size: maximizedSize,
      min: column.min ?? 10,
      panels,
    }
  })
})

const saveColumnSizes = ({ panes }: SplitpanesEvent) => {
  if (maximizedPanel.value) return
  if (props.layout === 'pilot' && !props.pilotConsoleOpen && !props.pilotPlotsOpen) {
    return
  }
  const saved = readSaved()
  saved.columns = panes.map((pane) => pane.size)
  localStorage.setItem(storageKey(props.layout), JSON.stringify(saved))
  notifyResize()
}

const savePanelSizes = (columnIndex: number, { panes }: SplitpanesEvent) => {
  if (maximizedPanel.value) return
  const preset = layouts[props.layout]
  const column = layoutColumns.value[columnIndex]
  if (!column) return
  const visiblePanels = column.panels.filter((panel) => isPanelVisible(panel.id, preset))
  if (visiblePanels.length < 2) return
  const saved = readSaved()
  saved.panels ||= {}
  column.panels.forEach((panel, panelIndex) => {
    if (!isPanelVisible(panel.id, preset)) return
    const pane = panes[panelIndex]
    if (pane) saved.panels[panel.id] = pane.size
  })
  localStorage.setItem(storageKey(props.layout), JSON.stringify(saved))
  notifyResize()
}

const saveStageSizes = ({ panes }: SplitpanesEvent) => {
  if (props.layout !== 'pilot' || props.stageCount !== 1) return
  const stagePane = panes[1]
  if (!stagePane) return
  stageSize.value = clampStageSize(stagePane.size)
  const saved = readSaved('pilot')
  saved.stage = stageSize.value
  localStorage.setItem(storageKey('pilot'), JSON.stringify(saved))
  notifyResize()
}

let resizeQueued = false
const notifyResize = () => {
  if (resizeQueued) return
  resizeQueued = true
  requestAnimationFrame(async () => {
    await nextTick()
    window.dispatchEvent(new Event('resize'))
    resizeQueued = false
  })
}

const reset = (layoutToReset: LayoutName = props.layout) => {
  localStorage.removeItem(storageKey(layoutToReset))
  if (layoutToReset === 'pilot') stageSize.value = STAGE_DEFAULT_SIZE
  layoutRevision.value += 1
  notifyResize()
}

defineExpose({ reset })
</script>

<style scoped>
.sim-split-layout,
.sim-split-layout :deep(.splitpanes),
.sim-split-layout :deep(.splitpanes__pane) {
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
  background: transparent;
}

.sim-split-layout :deep(.splitpanes__splitter) {
  position: relative;
  z-index: 40;
  flex: 0 0 0.25rem;
  background-color: rgb(var(--color-panelHeaderBackground));
  transition:
    background-color 0.12s ease,
    border-color 0.12s ease;
}

.sim-split-layout :deep(.splitpanes--vertical > .splitpanes__splitter) {
  border-left: 1px solid rgb(var(--color-panelBorder));
  border-right: 1px solid rgb(var(--color-panelBorder));
  background-color: rgb(var(--color-panelHeaderBackground));
}

.sim-split-layout :deep(.splitpanes--horizontal > .splitpanes__splitter) {
  border-top: 1px solid rgb(var(--color-panelBorder));
  border-bottom: 1px solid rgb(var(--color-panelBorder));
  background-color: rgb(var(--color-panelHeaderBackground));
}

.sim-split-layout :deep(.splitpanes__splitter::after) {
  content: '';
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  background-color: rgb(var(--color-panelBorder) / 0.55);
}

.sim-split-layout :deep(.splitpanes--vertical > .splitpanes__splitter::after) {
  width: 1px;
  height: 14px;
}

.sim-split-layout :deep(.splitpanes--horizontal > .splitpanes__splitter::after) {
  width: 14px;
  height: 1px;
}

.sim-split-layout :deep(.splitpanes__splitter:hover),
.sim-split-layout :deep(.splitpanes__splitter:focus-visible) {
  border-color: rgb(var(--color-panelActive));
  background-color: rgb(var(--color-panelActive));
  outline: none;
  box-shadow: 0 0 6px rgb(var(--color-panelActive) / 0.35);
}

.sim-split-layout :deep(.splitpanes__splitter:hover::after),
.sim-split-layout :deep(.splitpanes__splitter:focus-visible::after) {
  background-color: rgb(var(--color-onAccent));
}

.sim-split-layout :deep(.sim-panel-host-collapsed),
.sim-split-layout :deep(.sim-column-host-collapsed) {
  overflow: hidden;
}

/* Avionics panes are narrow; let their status readout size to its content
   instead of the shared 25% header slot so values like "Disengaged" fit. */
.sim-split-layout :deep(.sim-avionics-row .panel-header > span) {
  width: auto;
  max-width: 45%;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
}

.pilot-cockpit-split {
  position: relative;
}

.pilot-cockpit-split[data-stage-overlay='true'] :deep(.splitpanes__splitter) {
  display: none;
}

.pilot-cockpit-split[data-stage-overlay='true'] :deep(.pilot-cockpit-split-pane) {
  width: 50% !important;
}

.pilot-cockpit-split[data-stage-overlay='true'] :deep(.pilot-stage-split-pane) {
  position: absolute;
  inset: 0;
  z-index: 30;
  width: 100% !important;
}

.sim-split-layout :deep(.splitpanes__splitter:has(+ .splitpanes__pane > .sim-panel-host-collapsed)),
.sim-split-layout :deep(.splitpanes__pane:has(> .sim-panel-host-collapsed) + .splitpanes__splitter),
.sim-split-layout
  :deep(.splitpanes__splitter:has(+ .splitpanes__pane > .sim-column-host-collapsed)),
.sim-split-layout
  :deep(.splitpanes__pane:has(> .sim-column-host-collapsed) + .splitpanes__splitter) {
  display: none;
}
</style>
