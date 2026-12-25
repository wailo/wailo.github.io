<template>
  <div
    v-for="plot in plotList"
    :key="plot.id"
    class="relative w-full min-h-0 flex-1 border-b border-simElementBorder/75 last:border-b-0"
  >
    <!-- Overlay -->
    <div
      class="absolute top-1 left-2 right-1 z-10 flex items-start justify-end pointer-events-none"
    >
      <!-- Buttons -->
      <div class="flex gap-1 pointer-events-auto">
        <!-- The Data Display palette closes on any document click. Stop this one
             from reaching that listener, or it closes the composer it opened. -->
        <button
          @click.stop="emit('editPlot', { plotId: plot.id, sourceIds: [...plot.sourceIds] })"
          class="rounded-[2px] border border-simElementBorder/75 bg-opacity-60 px-0.5 py-0.5 text-secondary hover:border-panelActive hover:bg-simInputBackground"
          title="Add or remove series"
        >
          +
        </button>
        <button
          @click="resetPlot(plot.id)"
          class="rounded-[2px] border border-simElementBorder/75 bg-opacity-60 px-0.5 py-0.5 text-secondary hover:border-panelActive hover:bg-simInputBackground"
        >
          ⟲
        </button>

        <button
          @click="emit('removePlotRequest', plot.id)"
          class="rounded-[2px] border border-simElementBorder/75 bg-opacity-60 px-0.5 py-0.5 text-secondary hover:border-panelActive hover:bg-simInputBackground"
        >
          ✕
        </button>
      </div>
    </div>

    <!-- Plot -->
    <div
      :ref="
        (el) => {
          setPlotRef(plot.id, el as HTMLElement | null)
        }
      "
      class="w-full h-full"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted, onBeforeUnmount, nextTick, PropType } from 'vue'

import uPlot from 'uplot'
import { PlotBuffer } from '../PlotBuffer'
import 'uplot/dist/uPlot.min.css'

import type { SimulationProperties } from '../wasm/siminterface'

const emit = defineEmits<{
  editPlot: [plot: { plotId: string; sourceIds: string[] }]
  plotsChange: [plotIds: string[]]
  removePlotRequest: [plotId: string]
}>()

// -------------------------------------------------------------------------------------------------
// TYPES
// -------------------------------------------------------------------------------------------------

interface PlotDefinition {
  id: string
  sourceIds: string[]
}

// -------------------------------------------------------------------------------------------------
// PROPS
// -------------------------------------------------------------------------------------------------

const props = defineProps({
  sources: {
    type: Object as PropType<Record<string, SimulationProperties>>,
    required: true,
  },

  pause: {
    type: Boolean,
    required: true,
  },

  max_duration_ms: {
    type: Number,
    default: 120_000,
  },

  max_plots: {
    type: Number,
    default: Math.floor(window.innerHeight / 70),
  },

  update_intervals: {
    type: Number,
    required: true,
  },
})

defineExpose({
  addPlot,
  replacePlot,
  removePlot,
  reset,
  reset_x_axis,
  tick,
})

// -------------------------------------------------------------------------------------------------
// STATE
// -------------------------------------------------------------------------------------------------

const plotRefs = reactive<Record<string, HTMLElement>>({})

const plots = new Map<string, uPlot>()

const plotDefinitions = ref<PlotDefinition[]>([])

const plotBuffers = new Map<string, PlotBuffer>()
const MAX_POINTS = Math.max(1, Math.ceil(props.max_duration_ms / props.update_intervals))

let plotResizeObserver: ResizeObserver | null = null

let recreateFrame: number | null = null

let recreateQueue: Promise<void> = Promise.resolve()

let disposed = false

// -------------------------------------------------------------------------------------------------
// COMPUTED
// -------------------------------------------------------------------------------------------------

const plotList = computed(() => plotDefinitions.value.slice(0, props.max_plots))

// -------------------------------------------------------------------------------------------------
// HELPERS
// -------------------------------------------------------------------------------------------------

function getStrokeColor(index: number) {
  const palette = [
    '--color-secondary',
    '--color-warning',
    '--color-plotBlue',
    '--color-simActiveButton',
    '--color-caution',
    '--color-mode',
  ]

  const cssVar = palette[index % palette.length]

  const val = getComputedStyle(document.documentElement).getPropertyValue(cssVar).trim()

  if (!val) {
    return `${cssVar}`
  } else {
    return `rgb(${val})`
  }
}

function createPlotId(sourceIds: string[]) {
  return sourceIds.join('|')
}

function setPlotRef(plotId: string, el: HTMLElement | null) {
  if (el) plotRefs[plotId] = el
  else delete plotRefs[plotId]
}

// -------------------------------------------------------------------------------------------------
// PUBLIC API
// -------------------------------------------------------------------------------------------------

// ✅ addPlot('a')
// ✅ addPlot('a', 'b')
// ✅ addPlot('a', 'b', 'c')
function addPlot(...sourceIds: string[]) {
  const filtered = sourceIds.filter((id) => props.sources[id])

  if (filtered.length === 0) {
    return
  }

  const plotId = createPlotId(filtered)

  const exists = plotDefinitions.value.some((p) => p.id === plotId)

  if (exists) {
    return
  }

  if (plotDefinitions.value.length >= props.max_plots) {
    return
  }

  // init all buffers
  plotBuffers.set(plotId, new PlotBuffer(filtered, MAX_POINTS))

  plotDefinitions.value.push({
    id: plotId,
    sourceIds: filtered,
  })
  emit(
    'plotsChange',
    plotDefinitions.value.map((plot) => plot.id),
  )

  scheduleRecreateAllPlots()
}

function removePlot(plotId: string) {
  plotBuffers.delete(plotId)
  plotDefinitions.value = plotDefinitions.value.filter((p) => p.id !== plotId)
  emit(
    'plotsChange',
    plotDefinitions.value.map((plot) => plot.id),
  )

  const plot = plots.get(plotId)

  if (plot) {
    plot.destroy()
    plots.delete(plotId)
  }

  scheduleRecreateAllPlots()
}

function replacePlot(plotId: string, sourceIds: string[]) {
  const filtered = [...new Set(sourceIds)].filter((id) => props.sources[id]?.type === 'number')
  if (filtered.length === 0) {
    removePlot(plotId)
    return
  }

  const index = plotDefinitions.value.findIndex((plot) => plot.id === plotId)
  if (index < 0) return

  const nextId = createPlotId(filtered)
  const duplicateIndex = plotDefinitions.value.findIndex(
    (plot, candidateIndex) => candidateIndex !== index && plot.id === nextId,
  )
  if (duplicateIndex >= 0) {
    plotDefinitions.value.splice(index, 1)
    plotBuffers.delete(plotId)
  } else {
    plotBuffers.delete(plotId)
    plotBuffers.set(nextId, new PlotBuffer(filtered, MAX_POINTS))
    plotDefinitions.value.splice(index, 1, { id: nextId, sourceIds: filtered })
  }
  emit(
    'plotsChange',
    plotDefinitions.value.map((plot) => plot.id),
  )

  const existingPlot = plots.get(plotId)
  existingPlot?.destroy()
  plots.delete(plotId)
  scheduleRecreateAllPlots()
}

function resetPlot(plotId: string) {
  const plotDef = plotDefinitions.value.find((p) => p.id === plotId)

  if (!plotDef) {
    return
  }

  plotBuffers.get(plotId)?.reset()
  updatePlot(plotDef)
}

// -------------------------------------------------------------------------------------------------
// PLOT CREATION
// -------------------------------------------------------------------------------------------------

function scheduleRecreateAllPlots() {
  if (disposed || recreateFrame !== null) return

  recreateFrame = requestAnimationFrame(() => {
    recreateFrame = null
    recreateQueue = recreateQueue.then(async () => {
      if (!disposed) await recreateAllPlots()
    })
  })
}

async function recreateAllPlots() {
  plots.forEach((p) => p.destroy())
  plots.clear()

  if (plotResizeObserver) {
    plotResizeObserver.disconnect()
    plotResizeObserver = null
  }

  await nextTick()

  if (disposed) return

  plotList.value.forEach((plotDef) => {
    const el = plotRefs[plotDef.id]

    if (!el?.isConnected) return

    const width = el.offsetWidth
    const height = el.offsetHeight
    if (width <= 0 || height <= 0) return

    // uPlot owns everything inside this host. Clear any untracked instance left
    // behind by an interrupted or older reconstruction before creating another.
    el.replaceChildren()

    const series: uPlot.Series[] = [
      {
        show: false,
        label: 'Time', // Empty label
      },
    ]

    // dynamic series
    plotDef.sourceIds.forEach((_, i) => {
      series.push({
        stroke: plotDef.sourceIds.length > 1 ? getStrokeColor(i + 1) : getStrokeColor(0),
        width: 1,
        points: {
          show: false,
        },
        dash: i === 0 ? undefined : [10, 5],
        label: `${props.sources[plotDef.sourceIds[i]]?.label} [${props.sources[plotDef.sourceIds[i]]?.unit || ''}]`,
        value: (self, val, seriesIdx, dataIdx) => {
          // When not hovering, dataIdx is null
          if (dataIdx == null) {
            const seriesData = self.data[seriesIdx]
            const lastVal = seriesData[seriesData.length - 1]
            return lastVal != null ? lastVal : '--'
          }
          // Standard behavior when hovering
          return val
        },
      })
    })

    const data: uPlot.AlignedData = [[]]

    plotDef.sourceIds.forEach(() => {
      data.push([])
    })

    const plot = new uPlot(
      {
        legend: {
          show: true,
        },

        width,
        height,

        padding: [25, 1, 5, 1],

        scales: {
          x: {
            time: false,

            range: () => {
              const first = plotBuffers.get(plotDef.id)

              if (!first) {
                return [0, MAX_POINTS]
              }

              return [first.index - MAX_POINTS, first.index]
            },
          },

          y: {
            auto: true,
          },
        },

        axes: [
          {
            show: false,

            stroke: getStrokeColor(0),

            border: {
              show: true,
              stroke: getStrokeColor(0),
            },

            grid: {
              show: false,
            },

            values: (_self, ticks) =>
              ticks.map((i) => (i / (1000 / props.update_intervals)).toFixed(1)),
          },

          {
            show: true,

            stroke: getStrokeColor(0),

            border: {
              show: true,
              stroke: getStrokeColor(0),
            },

            grid: {
              show: false,
            },

            ticks: {
              show: true,
            },

            font: '8px monospace',

            gap: 0,
            labelGap: 0,
            lineGap: 0,
          },
        ],

        series,
      },
      data,
      el,
    )

    plots.set(plotDef.id, plot)
    updatePlot(plotDef)
  })

  plotResizeObserver = new ResizeObserver(() => {
    plots.forEach((plot, id) => {
      const el = plotRefs[id]

      if (!el?.isConnected) return

      const width = el.offsetWidth
      const height = el.offsetHeight
      if (width <= 0 || height <= 0) return

      plot.setSize({
        width,
        height,
      })
      const definition = plotList.value.find((item) => item.id === id)
      if (definition) updatePlot(definition)
    })

    const hasVisibleUnbuiltPlot = plotList.value.some((plotDef) => {
      const el = plotRefs[plotDef.id]
      return Boolean(
        !plots.has(plotDef.id) && el?.isConnected && el.offsetWidth > 0 && el.offsetHeight > 0,
      )
    })
    if (hasVisibleUnbuiltPlot) scheduleRecreateAllPlots()
  })

  plotList.value.forEach((plotDef) => {
    const el = plotRefs[plotDef.id]
    if (el?.isConnected) plotResizeObserver?.observe(el)
  })
}

// -------------------------------------------------------------------------------------------------
// BUFFERS
// -------------------------------------------------------------------------------------------------

// -------------------------------------------------------------------------------------------------
// TICK
// -------------------------------------------------------------------------------------------------

function tick() {
  if (props.pause) {
    return
  }

  if (plotList.value.length < 1) {
    return
  }

  // update buffers
  plotList.value.forEach((plotDef) => {
    plotBuffers.get(plotDef.id)?.sample((id) => Number(props.sources[id]?.inputValue ?? 0))
  })

  // render plots
  plotList.value.forEach(updatePlot)
}

// -------------------------------------------------------------------------------------------------
// UPDATE PLOT
// -------------------------------------------------------------------------------------------------

function updatePlot(plotDef: PlotDefinition) {
  const u = plots.get(plotDef.id)
  const host = plotRefs[plotDef.id]

  // Sampling continues in tick(); avoid copying buffers/drawing invisible plots.
  if (
    !u ||
    document.hidden ||
    !host?.isConnected ||
    host.offsetWidth <= 0 ||
    host.offsetHeight <= 0
  ) {
    return
  }

  const buffer = plotBuffers.get(plotDef.id)
  if (buffer) u.setData(buffer.data() as uPlot.AlignedData)
}

// -------------------------------------------------------------------------------------------------
// RESET
// -------------------------------------------------------------------------------------------------

function reset() {
  plots.forEach((p) => p.destroy())

  plots.clear()

  plotDefinitions.value = []
  emit('plotsChange', [])

  plotBuffers.clear()
}

function reset_x_axis() {
  plotBuffers.forEach((buffer) => buffer.reset())
  plotList.value.forEach(updatePlot)
}

// -------------------------------------------------------------------------------------------------
// LIFECYCLE
// -------------------------------------------------------------------------------------------------

onMounted(() => {
  window.addEventListener('theme-change', scheduleRecreateAllPlots)
  document.addEventListener('visibilitychange', redrawVisiblePlots)
})

const redrawVisiblePlots = () => {
  if (!document.hidden) plotList.value.forEach(updatePlot)
}

onBeforeUnmount(() => {
  disposed = true
  if (recreateFrame !== null) cancelAnimationFrame(recreateFrame)

  plots.forEach((p) => p.destroy())

  plotResizeObserver?.disconnect()

  window.removeEventListener('theme-change', scheduleRecreateAllPlots)
  document.removeEventListener('visibilitychange', redrawVisiblePlots)
})
</script>

<style scoped>
.uplot {
  background-color: transparent;
}

/* Target the legend inside your component */
:deep(.u-legend) {
  position: absolute;
  top: 10px;
  left: 50%;
  /* Move the left edge to the middle */
  transform: translateX(-50%);
  /* Pull it back by half its own width */

  font-size: 9px;
  z-index: 10;
  pointer-events: none;

  /* Optional: Ensure the legend items sit in one row */
  display: flex;
  gap: 10px;
}

:deep(.u-legend th),
:deep(.u-legend td) {
  padding: 1px 4px;
}

:deep(.u-marker) {
  width: 10px;
  height: 10px;
}

/* Hides the first row of the legend (the X-series) */
:deep(.u-legend tr:first-child) {
  display: none;
}
</style>
