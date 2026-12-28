import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

import { getSurfaceHost, registerSurfaceHost, unregisterSurfaceHost } from '../src/SurfaceHosts.ts'

const source = readFileSync(new URL('../src/components/Sim.vue', import.meta.url), 'utf8')
const portal = readFileSync(new URL('../src/components/SurfacePortal.vue', import.meta.url), 'utf8')
const host = readFileSync(new URL('../src/components/SurfaceHost.vue', import.meta.url), 'utf8')

const mountedOnce = [
  ['SimDataDisplay', /<SimDataDisplay/g],
  ['FlightModelSurface', /<FlightModelSurface/g],
  ['ControlsSurface', /<ControlsSurface/g],
  ['JoystickSurface', /<JoystickSurface/g],
  ['ClassroomSurface', /<ClassroomSurface/g],
  ['LearningModulesSurface', /<LearningModulesSurface/g],
  ['AirportSurface', /<AirportSurface/g],
]

test('stateful panel surfaces are mounted once at the application root', () => {
  for (const [name, pattern] of mountedOnce) {
    assert.equal((source.match(pattern) ?? []).length, 1, `${name} must have one instance`)
  }

  for (const surface of [
    'realtime',
    'simulation',
    'autopilot',
    'nav',
    'radio',
    'flightmodel',
    'classroom',
    'learningmodules',
    'prompt',
    'airport',
    'controls',
    'joystick',
  ]) {
    assert.ok(
      source.includes(`<SurfacePortal surface="${surface}">`),
      `${surface} must be mounted through a stable surface portal`,
    )
    assert.ok(
      source.includes(`<SurfaceHost surface="${surface}"`),
      `${surface} must have a layout host`,
    )
  }
})

test('layout slots only host surfaces; they do not own their state', () => {
  for (const surface of [
    'realtime',
    'simulation',
    'autopilot',
    'nav',
    'radio',
    'flightmodel',
    'classroom',
    'prompt',
  ]) {
    assert.match(
      source,
      new RegExp(
        `<template #${surface}>[\\s\\S]*?<SurfaceHost surface="${surface}"[\\s\\S]*?<\\/template>`,
      ),
      `#${surface} must render a host instead of the surface itself`,
    )
  }
})

test('an unhosted surface stays mounted in a hidden fallback', () => {
  assert.match(
    portal,
    /<div class="hidden"[\s\S]*?<Teleport :to="target" :disabled="!target">/,
    'with no host, Teleport is disabled and the slot stays mounted but hidden',
  )
  assert.equal((portal.match(/<slot\s*\/>/g) ?? []).length, 1, 'the surface is rendered once')
})

test('the host registry ignores a stale unmount after a layout switch', () => {
  const first = { id: 'first' }
  const second = { id: 'second' }

  assert.equal(getSurfaceHost('registry-test'), null)
  registerSurfaceHost('registry-test', first)
  assert.equal(getSurfaceHost('registry-test'), first)

  // Layouts can mount the new host before the old one unmounts.
  registerSurfaceHost('registry-test', second)
  unregisterSurfaceHost('registry-test', first)
  assert.equal(getSurfaceHost('registry-test'), second, 'the old host must not clear the new one')

  unregisterSurfaceHost('registry-test', second)
  assert.equal(getSurfaceHost('registry-test'), null)
})

test('surface hosts register and release their element', () => {
  assert.match(host, /registerSurfaceHost\(props\.surface, host\.value\)/)
  assert.match(host, /unregisterSurfaceHost\(props\.surface, host\.value\)/)
})
