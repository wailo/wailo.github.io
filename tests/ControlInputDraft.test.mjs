import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { nextTick, reactive, ref, watch } from 'vue'
import { parse } from '@vue/compiler-sfc'
import ts from 'typescript'
import { componentScript, evaluate } from './helpers/vue-script.mjs'

function inputHarness({
  value = 1000,
  min = 0,
  max = 5000,
  onCommit = () => {},
} = {}) {
  const calls = []
  const props = reactive({
    textInput: value,
    inputChange: (next) => {
      calls.push(next)
      onCommit(next)
    },
    inputMin: min,
    inputMax: max,
    inputStep: 1,
  })
  const source = componentScript('wInput')
  const code = source.statements
    .filter((node) => !ts.isImportDeclaration(node))
    .map((node) => node.getText(source))
    .join('\n')
  const component = evaluate(
    `${code};
     return {
       localValue,
       editing,
       dirty,
       committed,
       onFocus,
       onInput,
       onChange,
       onBlur,
       onEnter,
       onEscape,
     }`,
    {
      ref,
      watch,
      defineProps: () => props,
    },
  )
  return { props, calls, ...component }
}

function focus(component) {
  let selected = 0
  component.onFocus({
    currentTarget: {
      select() {
        selected++
      },
    },
  })
  return selected
}

function type(component, value) {
  component.onInput({ target: { value } })
}

test('unfocused inputs continue tracking live simulation values', async () => {
  const input = inputHarness({ value: 1000 })
  assert.equal(input.localValue.value, '1000')

  input.props.textInput = 1100
  await nextTick()
  assert.equal(input.localValue.value, '1100')
})

test('focus selects the current value and freezes live updates until Enter commits', async () => {
  const input = inputHarness({ value: 1000 })
  assert.equal(focus(input), 1)
  assert.equal(input.editing.value, true)

  input.props.textInput = 1100
  await nextTick()
  assert.equal(input.localValue.value, '1000', 'focused field keeps the value it started editing')

  type(input, '2500')
  assert.equal(input.dirty.value, true)
  input.props.textInput = 1200
  await nextTick()
  assert.equal(input.localValue.value, '2500', 'the simulation cannot overwrite the draft')

  input.onEnter()
  assert.deepEqual(input.calls, [2500])
  assert.equal(input.localValue.value, '2500')
  assert.equal(input.editing.value, false)
  assert.equal(input.dirty.value, false)

  input.props.textInput = 2600
  await nextTick()
  assert.equal(input.localValue.value, '2600', 'live updates resume after committing')
})

test('blur commits a valid draft and releases the field to live updates', async () => {
  const input = inputHarness({ value: 1000 })
  focus(input)
  type(input, '3200')
  input.onBlur()

  assert.deepEqual(input.calls, [3200])
  assert.equal(input.localValue.value, '3200')
  assert.equal(input.editing.value, false)
  assert.equal(input.dirty.value, false)

  input.props.textInput = 3300
  await nextTick()
  assert.equal(input.localValue.value, '3300')
})

test('Enter and blur without edits restore the latest live value instead of writing it back', async () => {
  const enterInput = inputHarness({ value: 1000 })
  focus(enterInput)
  enterInput.props.textInput = 1400
  await nextTick()
  assert.equal(enterInput.localValue.value, '1000')

  enterInput.onEnter()
  assert.deepEqual(enterInput.calls, [])
  assert.equal(enterInput.localValue.value, '1400')
  assert.equal(enterInput.editing.value, false)

  const blurInput = inputHarness({ value: 1000 })
  focus(blurInput)
  blurInput.props.textInput = 1500
  await nextTick()
  blurInput.onBlur()
  assert.deepEqual(blurInput.calls, [])
  assert.equal(blurInput.localValue.value, '1500')
  assert.equal(blurInput.editing.value, false)
})

test('Escape discards the draft, restores live value and resumes updates', async () => {
  const input = inputHarness({ value: 1000 })
  focus(input)
  type(input, '2500')
  input.props.textInput = 1100
  await nextTick()
  assert.equal(input.localValue.value, '2500')

  input.onEscape()
  assert.deepEqual(input.calls, [])
  assert.equal(input.localValue.value, '1100')
  assert.equal(input.editing.value, false)
  assert.equal(input.dirty.value, false)

  input.props.textInput = 1200
  await nextTick()
  assert.equal(input.localValue.value, '1200')
})

test('empty and invalid drafts never reach the setter and revert to live value', async () => {
  const emptyInput = inputHarness({ value: 1000 })
  focus(emptyInput)
  type(emptyInput, '')
  emptyInput.onEnter()
  assert.deepEqual(emptyInput.calls, [])
  assert.equal(emptyInput.localValue.value, '1000')
  assert.equal(emptyInput.editing.value, false)

  const highInput = inputHarness({ value: 1000, max: 5000 })
  focus(highInput)
  type(highInput, '9999')
  highInput.props.textInput = 1300
  await nextTick()
  highInput.onBlur()
  assert.deepEqual(highInput.calls, [])
  assert.equal(highInput.localValue.value, '1300')
  assert.equal(highInput.editing.value, false)

  const lowInput = inputHarness({ value: 1000, min: 0 })
  focus(lowInput)
  type(lowInput, '-5')
  lowInput.onEnter()
  assert.deepEqual(lowInput.calls, [])
  assert.equal(lowInput.localValue.value, '1000')
})

test('valid numeric drafts are committed as numbers', async () => {
  const input = inputHarness({ value: 1000 })
  focus(input)
  type(input, '02500')
  input.onEnter()
  assert.deepEqual(input.calls, [2500])
  assert.equal(input.localValue.value, '2500')
})

test('native change commits arrow and spinner steps immediately', async () => {
  const input = inputHarness({ value: 1000 })
  focus(input)

  type(input, '1001')
  input.onChange()
  assert.deepEqual(input.calls, [1001])
  assert.equal(input.localValue.value, '1001')
  assert.equal(input.editing.value, false)

  input.props.textInput = 1001
  await nextTick()
  type(input, '1002')
  input.onChange()
  assert.deepEqual(input.calls, [1001, 1002])
  assert.equal(input.localValue.value, '1002')
})

test('a native change before blur commits once and avoids snapping to a stale prop', async () => {
  const input = inputHarness({ value: 1000 })
  focus(input)
  type(input, '1001')
  input.onChange()
  input.onBlur()

  assert.deepEqual(input.calls, [1001])
  assert.equal(input.localValue.value, '1001')
  assert.equal(input.editing.value, false)
  assert.equal(input.committed.value, false)

  input.props.textInput = 1001
  await nextTick()
  assert.equal(input.localValue.value, '1001')
})

test('Enter and later change do not commit the same draft twice', () => {
  const input = inputHarness({ value: 1000 })
  focus(input)
  type(input, '2500')
  input.onEnter()
  input.onChange()
  assert.deepEqual(input.calls, [2500])
})

test('template wires focus, input, change, blur, Enter and Escape', () => {
  const filename = new URL('../src/components/wInput.vue', import.meta.url)
  const template = parse(readFileSync(filename, 'utf8')).descriptor.template.content
  assert.match(template, /type="number"/)
  assert.match(template, /:value="localValue"/)
  assert.match(template, /@focus="onFocus"/)
  assert.match(template, /@input="onInput"/)
  assert.match(template, /@change="onChange"/)
  assert.match(template, /@blur="onBlur"/)
  assert.match(template, /@keydown\.enter\.prevent="onEnter"/)
  assert.match(template, /@keydown\.esc\.prevent="onEscape"/)
  assert.doesNotMatch(template, /v-model/)
})
