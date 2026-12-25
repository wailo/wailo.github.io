<script setup lang="ts">
import Panel from './Panel.vue'
import Joystick, { type JoystickInput } from './Joystick.vue'

type JoystickProps = InstanceType<typeof Joystick>['$props']

const props = withDefaults(
  defineProps<{
    joystickProps: JoystickProps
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
  (event: 'joystick-input', changes: Partial<JoystickInput>): void
}>()
</script>

<template>
  <Panel :status="props.status" :active="props.active">
    <template #header-actions>
      <button
        type="button"
        class="flex h-full flex-none items-center px-1.5 text-sm leading-none text-secondary hover:text-panelActive"
        title="Close joystick"
        aria-label="Close joystick"
        @click.stop="emit('close')"
      >
        ×
      </button>
    </template>

    <template #Joystick>
      <Joystick
        v-bind="props.joystickProps"
        :translucent="false"
        class="w-full h-full p-1"
        @input="(changes: Partial<JoystickInput>) => emit('joystick-input', changes)"
      />
    </template>
  </Panel>
</template>
