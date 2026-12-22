import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { ref } from 'vue'

import { PlotBuffer } from '../src/PlotBuffer.ts'
import { componentScript, declarations, evaluate } from './helpers/vue-script.mjs'

const timePlot = readFileSync(new URL('../src/components/TimePlot.vue', import.meta.url), 'utf8')

test('the plot + button does not dismiss the composer it opens', () => {
  // DataDisplay listens for document clicks to close its signal palette. The +
  // button lives outside that palette, so without stopping propagation the
  // same click reaches the listener and immediately closes the composer.
  assert.match(
    timePlot,
    /@click\.stop="[\s\S]{0,120}?emit\('editPlot'/,
    'the + button must keep its click away from the palette close listener',
  )
})

function composerFixture() {
  const emitted = []
  const props = {
    simProps: {
      altitude: { id: 'altitude', label: 'Altitude', unit: 'ft', type: 'number' },
      speed: { id: 'speed', label: 'Speed', unit: 'kt', type: 'number' },
      gear: { id: 'gear', label: 'Gear', unit: '', type: 'boolean' },
    },
  }
  const plotComposer = ref(null)
  const plotSelection = ref(new Set())
  const searchQuery = ref('leftover search')
  const isFocused = ref(false)
  const names = ['openPlotComposer', 'togglePlotSelection', 'applyPlotSelection', 'closePalette']
  const api = evaluate(
    `${declarations(componentScript('DataDisplay'), names)}
     return {${names.join(',')}}`,
    {
      ref,
      props,
      emit: (...args) => emitted.push(args),
      plotComposer,
      plotSelection,
      searchQuery,
      isFocused,
      isPlottableSimulationProperty: (item) => item?.type === 'number',
    },
  )
  return {
    ...api,
    emitted,
    props,
    plotComposer,
    plotSelection,
    searchQuery,
    isFocused,
  }
}

test('editing a plot starts from its current series and applies added series', () => {
  const f = composerFixture()
  f.openPlotComposer({ plotId: 'altitude', sourceIds: ['altitude'] })

  assert.deepEqual(f.plotComposer.value, { plotId: 'altitude', sourceIds: ['altitude'] })
  assert.deepEqual([...f.plotSelection.value], ['altitude'])
  assert.equal(f.searchQuery.value, '')
  assert.equal(f.isFocused.value, true)

  f.togglePlotSelection('speed')
  f.togglePlotSelection('gear') // not numeric, dropped when applying
  f.applyPlotSelection()

  assert.deepEqual(f.emitted, [['replacePlot', 'altitude', ['altitude', 'speed']]])
  assert.equal(f.plotComposer.value, null)
  assert.equal(f.plotSelection.value.size, 0)
  assert.equal(f.isFocused.value, false)
})

test('multi-series plots use distinct red and blue strokes in both themes', () => {
  const css = readFileSync(new URL('../src/style.css', import.meta.url), 'utf8')
  const themeVars = (selector) => {
    const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const match = css.match(new RegExp(`${escaped}\\s*\\{([^}]*)\\}`))
    assert.ok(match, `missing ${selector} palette`)
    return Object.fromEntries(
      [...match[1].matchAll(/--([\w-]+):\s*([^;]+);/g)].map(([, name, value]) => [
        `--${name}`,
        value.trim(),
      ]),
    )
  }

  let current = {}
  const getStrokeColor = evaluate(
    `${declarations(componentScript('TimePlot'), ['getStrokeColor'])}; return getStrokeColor`,
    {
      document: { documentElement: {} },
      getComputedStyle: () => ({ getPropertyValue: (name) => current[name] ?? '' }),
    },
  )

  for (const [selector, theme] of [
    [':root', 'dark'],
    ['.light', 'light'],
  ]) {
    current = themeVars(selector)
    const red = getStrokeColor(1)
    const blue = getStrokeColor(2)
    assert.equal(red, `rgb(${current['--color-warning']})`, `${theme} first series`)
    assert.equal(blue, `rgb(${current['--color-plotBlue']})`, `${theme} second series`)
    assert.notEqual(red, blue, `${theme} series strokes must stay distinguishable`)
  }
})

test('a replaced plot keeps the original series and adopts the added series', () => {
  const emitted = []
  const scheduled = []
  const names = [
    'plotBuffers',
    'plots',
    'plotDefinitions',
    'createPlotId',
    'removePlot',
    'replacePlot',
  ]
  const api = evaluate(
    `${declarations(componentScript('TimePlot'), names)}
     return {plotDefinitions, plotBuffers, replacePlot}`,
    {
      ref,
      emit: (...args) => emitted.push(args),
      props: { sources: { altitude: { type: 'number' }, speed: { type: 'number' } } },
      PlotBuffer,
      MAX_POINTS: 10,
      scheduleRecreateAllPlots: () => scheduled.push(true),
    },
  )

  api.plotDefinitions.value = [{ id: 'altitude', sourceIds: ['altitude'] }]
  api.plotBuffers.set('altitude', new PlotBuffer(['altitude'], 10))

  api.replacePlot('altitude', ['altitude', 'speed'])

  assert.deepEqual(api.plotDefinitions.value, [
    { id: 'altitude|speed', sourceIds: ['altitude', 'speed'] },
  ])
  assert.deepEqual([...api.plotBuffers.keys()], ['altitude|speed'])
  assert.deepEqual(emitted, [['plotsChange', ['altitude|speed']]])
  assert.deepEqual(scheduled, [true])
})
