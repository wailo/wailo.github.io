<script setup lang="ts">
import { computed } from 'vue'
import { openEnumPicker } from '../enumControl'

type EnumValue = { enumName: string; enumValue: number | string }

const props = withDefaults(
  defineProps<{
    modelValue?: number | string | boolean
    enumValues: EnumValue[]
    label?: string
    compact?: boolean
    setter?: Function
  }>(),
  {
    modelValue: undefined,
    label: '',
    compact: false,
    setter: undefined,
  },
)

// The parent template reads the live simulator getter, but this component only
// re-renders when the primitive value prop changes. Unrelated 200ms ticks
// therefore leave the native select untouched while its Firefox popup is open.
const selectedValue = computed(() => String(props.modelValue ?? ''))

const onChange = (event: Event) => {
  const value = (event.target as HTMLSelectElement).value
  const selected = props.enumValues.find((option) => String(option.enumValue) === value)
  if (!selected) return
  props.setter?.(selected.enumValue)
}
</script>

<template>
  <div
    class="enum-control relative flex min-w-0 cursor-pointer border border-simElementBorder/75 bg-simInputBackground text-secondary"
    :class="compact ? 'h-5 flex-1 items-center' : 'items-stretch'"
    @click="openEnumPicker"
  >
    <select
      class="h-full min-w-0 flex-1 cursor-pointer appearance-none bg-transparent px-1 outline-none"
      :class="compact ? 'text-[0.6rem] uppercase tracking-wider' : 'text-secondary'"
      :value="selectedValue"
      :aria-label="label"
      @change="onChange"
    >
      <option v-for="option in enumValues" :key="option.enumName" :value="String(option.enumValue)">
        {{ option.enumName }}
      </option>
    </select>
    <span v-if="compact" class="pointer-events-none px-1 text-[0.6rem]" aria-hidden="true">▾</span>
    <span v-else class="enum-chevron" aria-hidden="true">⌄</span>
  </div>
</template>
