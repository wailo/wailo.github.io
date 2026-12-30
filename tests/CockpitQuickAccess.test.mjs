import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const read = (path) => readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8')

const controls = read('components/CockpitControls.vue')
const sim = read('components/Sim.vue')
const icons = read('components/wIcon.vue')

// The pilot needs the everyday switches without opening the full menu: sound,
// 2D map, 3D world, airport world, PFD and six-instrument masters, theme and
// fullscreen sit beside the burger, while the dropdown below still holds the
// complete catalog.
test('quick access controls sit beside the burger and stay visible', () => {
  const toolbar = controls.indexOf('aria-label="Quick access"')
  assert.ok(toolbar >= 0, 'the quick access row must exist')

  const menu = controls.indexOf('v-if="open"')
  assert.ok(menu > toolbar, 'the dropdown must render below the always-visible strip')

  const strip = controls.slice(toolbar, menu)
  for (const binding of [
    'audioControl',
    'mapControl',
    'visualsControl',
    'airportControl',
    'pfdGroup.master',
    'nfdControl',
    'sixGroup.master',
    'themeControl',
    'fullscreenControl',
  ])
    assert.match(strip, new RegExp(binding), `the strip must expose ${binding}`)
  assert.doesNotMatch(strip, /layoutControls/, 'layout stays in the full menu')

  assert.ok(
    strip.indexOf('airportControl') > strip.indexOf('visualsControl') &&
      strip.indexOf('airportControl') < strip.indexOf('themeControl'),
    'the airport toggle sits beside the 3D world toggle',
  )
})

test('the quick strip toggles the PFD and six-instrument masters', () => {
  const strip = controls.slice(
    controls.indexOf('aria-label="Quick access"'),
    controls.indexOf('v-if="open"'),
  )

  assert.match(strip, /button-label="PFD"[\s\S]*?pfdGroup\.master\.value/)
  assert.match(strip, /toggleControl\(pfdGroup\.master\)/)
  assert.match(strip, /button-label="SIX INSTRUMENTS"[\s\S]*?sixGroup\.master\.value/)
  assert.match(strip, /toggleControl\(sixGroup\.master\)/)

  // Both masters are icon-only in the strip: the PFD display glyph and the
  // six-pack panel glyph carry the meaning without widening the toolbar.
  assert.match(strip, /button-icon="pfd"\s+button-icon-only/)
  assert.match(strip, /button-icon="six-instruments"\s+button-icon-only/)
  assert.match(icons, /name === 'pfd'/)
  assert.match(icons, /name === 'six-instruments'/)
})

test('the quick strip toggles the NFD display with a compass icon', () => {
  const strip = controls.slice(
    controls.indexOf('aria-label="Quick access"'),
    controls.indexOf('v-if="open"'),
  )

  assert.match(strip, /button-label="NFD"[\s\S]*?nfdControl\.value/)
  assert.match(strip, /toggleControl\(nfdControl\)/)
  assert.match(strip, /button-icon="compass"\s+button-icon-only/)
  assert.match(icons, /name === 'compass'/)
  assert.match(sim, /const cockpitNfdControl = computed/)
  assert.match(sim, /:nfd-control="cockpitNfdControl"/)
  assert.match(sim, /value: model\.nfd_visible/)
  assert.match(sim, /set_nfd_visible/)
})

test('quick access state drives the icon and the map toggles', () => {
  assert.match(controls, /control\.id === 'audio' \? \(control\.value \? 'volume' : 'volume-off'\)/)
  assert.match(controls, /controlIcon\(audioControl\)/)
  assert.match(controls, /controlIcon\(mapControl\)/)
  assert.match(controls, /controlIcon\(visualsControl\)/)
  assert.match(controls, /controlIcon\(airportControl\)/)
  assert.match(controls, /themeControl\.value \? 'moon' : 'sun'/)
})

test('the simulator feeds the quick controls and the icons exist', () => {
  assert.match(sim, /const cockpitAudioControl = computed/)
  assert.match(sim, /const cockpitVisualsControl = computed/)
  assert.match(sim, /const cockpitMapControl = computed/)
  assert.match(sim, /:audio-control="cockpitAudioControl"/)
  assert.match(sim, /:map-control="cockpitMapControl"/)
  assert.match(sim, /:visuals-control="cockpitVisualsControl"/)
  assert.match(sim, /:airport-control="cockpitAirportControl"/)
  assert.match(icons, /name === 'volume-off'/)
  assert.match(icons, /name === 'sun'/)
})

test('the quick menu toggles airport visibility and the PFD FD and localizer', () => {
  assert.match(
    sim,
    /const cockpitAirportControl = computed/,
    'airport visibility is a quick control',
  )
  assert.match(sim, /value: model\.airport_visible/)
  assert.match(sim, /set_airport_visible/)
  assert.match(sim, /cockpitAirportControl\.value/, 'it is part of the VISUALS group')

  assert.match(sim, /id: 'pfd-fd'[\s\S]*?pfd_flight_director_visible/, 'FD toggle')
  assert.match(sim, /id: 'pfd-loc'[\s\S]*?pfd_ILS_visible/, 'localizer toggle')

  assert.match(controls, /airport: 'airport'/, 'the airport control has an icon')
  assert.match(icons, /name === 'airport'/)
})
