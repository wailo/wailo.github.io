<script setup lang="ts">
import Panel from './Panel.vue'
import ControlsBody from './ControlsBody.vue'
import Joystick, { type JoystickInput } from './Joystick.vue'
import type { SimulationProperties } from '../wasm/siminterface'

type JoystickProps = InstanceType<typeof Joystick>['$props']

const props = withDefaults(
  defineProps<{
    groups: Record<string, SimulationProperties[]>
    joystickProps: JoystickProps
    status?: string
    airportStatus?: string
    panelId?: string
  }>(),
  {
    status: 'UNKNOWN',
    airportStatus: 'NO AIRPORT',
    panelId: 'flight-model',
  },
)

const emit = defineEmits<{
  (event: 'maximize', panelId: string): void
  (event: 'joystick-input', changes: Partial<JoystickInput>): void
}>()
</script>

<template>
  <Panel
    :panel-id="props.panelId"
    :status="props.status"
    :tab-status="{ Airport: props.airportStatus }"
    @header-dblclick="emit('maximize', props.panelId)"
  >
    <template #Controls>
      <ControlsBody :groups="props.groups" />
    </template>

    <template #Airport>
      <slot name="airport" />
    </template>

    <template #Joystick>
      <Joystick
        v-bind="props.joystickProps"
        @input="(changes: Partial<JoystickInput>) => emit('joystick-input', changes)"
        class="w-full h-full p-1"
      />
    </template>
  </Panel>
</template>
