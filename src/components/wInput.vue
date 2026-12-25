<template>
  <input
    type="number"
    class="inset-input bg-simInputBackground border-l border-simElementBorder/75 pl-1 h-full tabular-nums text-secondary outline-none transition-colors focus:border-panelActive focus:bg-panelActive/5"
    v-model="localValue"
    :min="inputMin"
    :max="inputMax"
    :step="inputStep"
    @change="onChange"
    @blur="onBlur"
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

// STRING while editing
const localValue = ref(String(props.textInput ?? ''))

watch(
  () => props.textInput,
  (newVal) => {
    localValue.value = String(newVal ?? '')
  },
)

function commitValue() {
  // user cleared field -> restore previous valid value
  if (localValue.value === '') {
    localValue.value = String(props.textInput ?? '')
    return
  }

  const num = Number(localValue.value)

  if (!isNaN(num) && num >= props.inputMin && num <= props.inputMax) {
    props.inputChange?.(num)
  } else {
    // invalid -> revert
    localValue.value = String(props.textInput ?? '')
  }
}

function onChange() {
  commitValue()
}

function onBlur() {
  commitValue()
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
</style>
