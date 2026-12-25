<script setup lang="ts">
import Panel from './Panel.vue'
import ControlsBody from './ControlsBody.vue'
import type { SimulationProperties } from '../wasm/siminterface'

const props = withDefaults(
  defineProps<{
    groups: Record<string, SimulationProperties[]>
    status?: string
    active?: boolean
  }>(),
  {
    status: 'UNKNOWN',
    active: false,
  },
)

const emit = defineEmits<{
  (event: 'close'): void
}>()
</script>

<template>
  <Panel :status="props.status" :active="props.active">
    <template #header-actions>
      <button
        type="button"
        class="flex h-full flex-none items-center px-1.5 text-sm leading-none text-secondary hover:text-panelActive"
        title="Close controls"
        aria-label="Close controls"
        @click.stop="emit('close')"
      >
        ×
      </button>
    </template>

    <template #Controls>
      <ControlsBody :groups="props.groups" />
    </template>
  </Panel>
</template>
