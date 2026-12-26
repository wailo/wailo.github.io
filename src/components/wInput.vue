<template>
  <input
    type="number"
    class="inset-input bg-simInputBackground border-l border-simElementBorder/75 pl-1 h-full tabular-nums text-secondary outline-none transition-colors focus:border-panelActive focus:bg-panelActive/5"
    :class="{ 'inset-input--editing': editing }"
    :value="localValue"
    :min="inputMin"
    :max="inputMax"
    :step="inputStep"
    :title="editing ? 'Enter to apply · Esc to cancel' : undefined"
    @focus="onFocus"
    @input="onInput"
    @change="onChange"
    @blur="onBlur"
    @keydown.enter.prevent="onEnter"
    @keydown.esc.prevent="onEscape"
  />
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { PropType } from 'vue'

const props = defineProps({
  textInput: {
    type: Number as PropType<number>,
    required: false,
  },
  inputChange: {
    type: Function,
  },
  inputMin: {
    type: Number,
    default: 0,
  },
  inputMax: {
    type: Number,
    default: 100,
  },
  inputStep: {
    type: Number,
    default: 1,
  },
})

function formatValue(value: unknown) {
  return String(value ?? '')
}

// STRING while editing; live simulation updates pause until the draft is released.
const localValue = ref(formatValue(props.textInput))
const editing = ref(false)
const dirty = ref(false)
const committed = ref(false)

function syncFromProp() {
  localValue.value = formatValue(props.textInput)
}

watch(
  () => props.textInput,
  (newVal) => {
    if (editing.value) return
    localValue.value = formatValue(newVal)
  },
)

function onFocus(event: FocusEvent) {
  editing.value = true
  dirty.value = false
  committed.value = false
  syncFromProp()
  ;(event.currentTarget as HTMLInputElement | null)?.select()
}

function onInput(event: Event) {
  const input = event.target as HTMLInputElement | null
  localValue.value = input?.value ?? ''
  dirty.value = true
  editing.value = true
  committed.value = false
}

function commitValue() {
  if (!dirty.value) {
    editing.value = false
    syncFromProp()
    return false
  }

  editing.value = false
  dirty.value = false

  // user cleared field -> restore current live value
  if (localValue.value === '') {
    committed.value = false
    syncFromProp()
    return false
  }

  const num = Number(localValue.value)

  if (!Number.isNaN(num) && num >= props.inputMin && num <= props.inputMax) {
    props.inputChange?.(num)
    localValue.value = String(num)
    committed.value = true
    return true
  }

  // invalid -> revert to current live value
  committed.value = false
  syncFromProp()
  return false
}

function onChange() {
  // Native change fires immediately for arrow/spinner steps and on blur for
  // typed values; Enter is already handled by onEnter.
  if (dirty.value) commitValue()
}

function onEnter() {
  commitValue()
}

function onBlur() {
  if (dirty.value) {
    commitValue()
    committed.value = false
  } else if (committed.value) {
    // The native change event already committed this value; keep it visible
    // until the next live prop refresh instead of snapping to a stale prop.
    editing.value = false
    committed.value = false
  } else {
    editing.value = false
    syncFromProp()
  }
}

function onEscape() {
  editing.value = false
  dirty.value = false
  committed.value = false
  syncFromProp()
}
</script>

<style scoped>
.inset-input {
  box-shadow:
    inset 1px 1px 0 rgb(var(--color-simElementBorder) / 0.5),
    inset -1px -1px 0 rgb(var(--color-simElementBorder) / 0.25);
}

.inset-input:focus {
  box-shadow:
    inset 1px 1px 0 rgb(var(--color-panelActive) / 0.45),
    inset -1px -1px 0 rgb(var(--color-panelActive) / 0.25);
}

.inset-input.inset-input--editing {
  box-shadow:
    inset 1px 1px 0 rgb(var(--color-panelActive) / 0.65),
    inset -1px -1px 0 rgb(var(--color-panelActive) / 0.45);
}
</style>
