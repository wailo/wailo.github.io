import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import * as Vue from 'vue'
import { openEnumPicker } from '../src/enumControl.ts'
import { componentScript, declarations, evaluate } from './helpers/vue-script.mjs'

class FakeElement {
  constructor({ select = null, inSelect = false } = {}) {
    this.select = select
    this.inSelect = inSelect
  }

  closest(selector) {
    return selector === 'select' && this.inSelect ? this : null
  }

  querySelector(selector) {
    return selector === 'select' ? this.select : null
  }
}

globalThis.Element = FakeElement
globalThis.HTMLElement = FakeElement

function makeEvent({ target, currentTarget }) {
  let prevented = false
  return {
    target,
    currentTarget,
    preventDefault() {
      prevented = true
    },
    get defaultPrevented() {
      return prevented
    },
  }
}

test('openEnumPicker leaves direct clicks on the select to the browser', () => {
  let focused = false
  const select = {
    focus: () => {
      focused = true
    },
  }
  const container = new FakeElement({ select })
  const event = makeEvent({
    target: new FakeElement({ inSelect: true }),
    currentTarget: container,
  })

  openEnumPicker(event)
  assert.equal(focused, false)
  assert.equal(event.defaultPrevented, false)
})

test('openEnumPicker opens the native picker when the wrapper is clicked', () => {
  let picked = false
  let focused = false
  const select = {
    showPicker: () => {
      picked = true
    },
    focus: () => {
      focused = true
    },
  }
  const container = new FakeElement({ select })
  const event = makeEvent({
    target: new FakeElement(),
    currentTarget: container,
  })

  openEnumPicker(event)
  assert.equal(picked, true)
  assert.equal(focused, false)
  assert.equal(event.defaultPrevented, true)
})

test('openEnumPicker falls back to focus when the picker cannot open', () => {
  let focused = false
  const select = {
    showPicker: () => {
      throw new Error('blocked')
    },
    focus: () => {
      focused = true
    },
  }
  const container = new FakeElement({ select })
  const event = makeEvent({
    target: new FakeElement(),
    currentTarget: container,
  })

  openEnumPicker(event)
  assert.equal(focused, true)
  assert.equal(event.defaultPrevented, true)
})

test('enum selects pass the selected enum value back to the setter', () => {
  const source = componentScript('EnumSelect')
  const calls = []
  const props = {
    modelValue: 1,
    enumValues: [
      { enumName: 'Center', enumValue: 1 },
      { enumName: 'Side', enumValue: 2 },
    ],
    setter: (value) => calls.push(value),
  }
  const api = evaluate(
    `${declarations(source, ['selectedValue', 'onChange'])}
     return { selectedValue, onChange }`,
    { computed: Vue.computed, props },
  )

  assert.equal(api.selectedValue.value, '1')
  api.onChange({ target: { value: '2' } })
  assert.deepEqual(calls, [2])
  api.onChange({ target: { value: 'missing' } })
  assert.deepEqual(calls, [2], 'unknown option values are ignored')
})

test('enum controls render through the stable-value component', () => {
  for (const name of ['ControlsBody.vue', 'Sim.vue', 'AirportBody.vue']) {
    const source = readFileSync(new URL(`../src/components/${name}`, import.meta.url), 'utf8')
    assert.match(source, /<EnumSelect\b/, `${name} should use the shared enum select`)
    assert.doesNotMatch(source, /enum-control/, `${name} should not own live enum markup`)
  }
})

test('selects are not wrapped in labels, which breaks Firefox pickers', () => {
  for (const name of ['ControlsBody.vue', 'Sim.vue', 'AirportBody.vue', 'ClassRoom.vue']) {
    const source = readFileSync(new URL(`../src/components/${name}`, import.meta.url), 'utf8')
    const labels = source.match(/<label\b[\s\S]*?<\/label>/g) ?? []
    for (const label of labels) {
      assert.equal(label.includes('<select'), false, `${name} wraps a select in a label`)
    }
  }
})
