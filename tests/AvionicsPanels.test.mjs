import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

import { simPropertiesFixture } from './helpers/sim-properties.mjs'

const read = (path) => readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8')

const sim = read('components/Sim.vue')
const layout = read('components/ResizableSimLayout.vue')
const hud = read('components/MissionHUD.vue')
const surfaces = read('SurfaceHosts.ts')
const scriptContext = read('ScriptContext.ts')

test('Navigation and Radio are stable surfaces hosted in the autopilot row', () => {
  for (const surface of ['nav', 'radio']) {
    assert.match(surfaces, new RegExp(`\\| '${surface}'`), `${surface} must be a surface id`)
    assert.match(
      sim,
      new RegExp(`<SurfacePortal surface="${surface}">`),
      `${surface} must have one stable portal`,
    )
    assert.match(
      sim,
      new RegExp(
        `<template #${surface}>[\\s\\S]*?<SurfaceHost surface="${surface}"[\\s\\S]*?</template>`,
      ),
      `#${surface} must render a surface host`,
    )
  }

  assert.match(layout, /type AvionicsPanelId = 'autopilot' \| 'nav' \| 'radio'/)
  assert.match(layout, /const AVIONICS_PANELS: AvionicsPanelId\[\] = \['autopilot', 'nav', 'radio'\]/)
  assert.match(
    layout,
    /v-else-if="panel\.id === 'autopilot'"[\s\S]*?class="sim-avionics-row"[\s\S]*?v-for="avionic in avionicsPanels"[\s\S]*?<slot :name="avionic\.id">/,
    'the autopilot slot must split horizontally into the three avionics panels',
  )
  assert.match(
    layout,
    /avionicsPanels = computed\(\(\) => \{[\s\S]*?const size = visibleCount > 0 \? 100 \/ visibleCount : 0/,
    'visible avionics panels share the row equally',
  )
  assert.match(layout, /pilotNavOpen\?: boolean[\s\S]*?pilotRadioOpen\?: boolean/)
  assert.match(sim, /:pilot-nav-open="pilotNavOpen"[\s\S]*?:pilot-radio-open="pilotRadioOpen"/)
  assert.match(layout, /nav: 'autopilot',\s*radio: 'autopilot'/)
  assert.match(
    layout,
    /if \(panelId === 'autopilot'\) return avionicsRowVisible\(\)/,
    'any visible avionics panel keeps the shared row open',
  )
})

test('each avionics panel toggles and closes independently', () => {
  for (const id of ['nav', 'radio']) {
    assert.match(
      sim,
      new RegExp(`<Panel\\s+panel-id="${id}"[\\s\\S]*?closePanel\\('${id}'\\)`),
      `${id} must have its own closable Panel`,
    )
  }

  assert.match(sim, /const pilotNavOpen = ref\(true\)/)
  assert.match(sim, /const pilotRadioOpen = ref\(true\)/)
  assert.match(sim, /if \(panelId === 'nav'\) pilotNavOpen\.value = false/)
  assert.match(sim, /if \(panelId === 'radio'\) pilotRadioOpen\.value = false/)
  assert.match(sim, /const toggleNavPanel = \(\) => \{\s*pilotNavOpen\.value = !pilotNavOpen\.value/)
  assert.match(sim, /const toggleRadioPanel = \(\) => \{\s*pilotRadioOpen\.value = !pilotRadioOpen\.value/)

  assert.match(scriptContext, /interface PilotViewOptions \{[^}]*nav\?: boolean[^}]*radio\?: boolean/s)
  assert.match(sim, /if \(view\.nav !== undefined\)[\s\S]*?pilotNavOpen\.value = view\.nav/)
  assert.match(sim, /if \(view\.radio !== undefined\)[\s\S]*?pilotRadioOpen\.value = view\.radio/)

  assert.match(
    hud,
    /aria-label="Toggle navigation"[\s\S]*?emit\('toggle-nav'\)[\s\S]*?aria-label="Toggle radio"[\s\S]*?emit\('toggle-radio'\)/,
  )
  assert.match(sim, /:nav-open="pilotNavOpen"[\s\S]*?:radio-open="pilotRadioOpen"/)
  assert.match(hud, /:data-active="navOpen \? 'true' : 'false'"[\s\S]*?:data-active="radioOpen \? 'true' : 'false'"/)
})

test('Navigation and Radio panels render their metadata groups', () => {
  const navPanel = sim.slice(sim.indexOf('<SurfacePortal surface="nav">'))
  const radioPanel = sim.slice(sim.indexOf('<SurfacePortal surface="radio">'))
  assert.match(navPanel, /:status="navigationStatus"/)
  assert.match(navPanel, /v-for="input in navigationControls"/)
  assert.match(navPanel, /input\.type === 'enum' && input\.enumValues/)
  assert.match(navPanel, /input\.setterFunc\?\.\(selected\?\.enumValue\)/)

  assert.match(radioPanel, /class="avionics-control-grid"/)
  assert.match(radioPanel, /:status="radioStatus"/)
  assert.match(radioPanel, /v-for="input in radioControls"/)
  assert.match(radioPanel, /:textInput="input\.inputValue"/)
  assert.match(radioPanel, /:inputChange="input\.setterFunc"/)

  assert.match(
    sim,
    /const navigationControls = computed<SimulationProperties\[\]>\(\s*\(\) => groupedSimProps\.value\.Navigation \?\? \[\],?\s*\)/,
  )
  assert.match(
    sim,
    /const radioControls = computed<SimulationProperties\[\]>\(\(\) => groupedSimProps\.value\.Radio \?\? \[\]\)/,
  )
})

test('Navigation and Radio controls stay live and report status on each UI tick', () => {
  const f = simPropertiesFixture()
  f.initFlightModelParams()

  const navIds = f.navigationControls.value.map((control) => control.id)
  assert.deepEqual(navIds, ['fcu_mode', 'fcu_nav_switch1', 'fcu_nav_switch2', 'fcu_data_mode'])
  const radioIds = f.radioControls.value.map((control) => control.id)
  assert.deepEqual(radioIds, ['radio_nav_ils_active', 'radio_crs'])

  assert.equal(
    f.navigationControls.value.find((control) => control.id === 'fcu_mode'),
    f.flightModelProps.value.fcu_mode,
    'panel controls share the live flight-model definitions',
  )
  assert.equal(
    f.radioControls.value.find((control) => control.id === 'radio_crs'),
    f.flightModelProps.value.radio_crs,
  )

  assert.equal(f.navigationStatus.value, 'ILS')
  assert.equal(f.radioStatus.value, '110.50')

  f.navigationControls.value.find((control) => control.id === 'fcu_mode').setterFunc(3)
  f.radioControls.value.find((control) => control.id === 'radio_nav_ils_active').setterFunc(11195)
  assert.equal(f.deps.FlightSimModule.flightModel.fcu_mode, 3)
  assert.equal(f.deps.FlightSimModule.flightModel.radio_nav_ils_active, 11195)
  assert.equal(f.navigationStatus.value, 'ILS', 'WASM readings refresh with the UI tick')
  assert.equal(f.radioStatus.value, '110.50', 'WASM readings refresh with the UI tick')

  f.renderSignal.value++
  assert.equal(f.navigationStatus.value, 'ARC')
  assert.equal(f.radioStatus.value, '111.95')
})
