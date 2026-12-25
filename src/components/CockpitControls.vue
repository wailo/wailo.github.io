<template>
  <div
    ref="menuRoot"
    class="pointer-events-auto absolute left-1 top-1 z-30 font-mono text-[10px] text-secondary"
  >
    <!-- Quick access stays beside the burger so the most-used switches do not
         need the full menu. The dropdown below remains the complete catalog. -->
    <div class="flex items-center gap-1" role="toolbar" aria-label="Quick access">
      <wButton
        button-label="☰"
        :button-state="open"
        :button-click="() => (open = !open)"
        class="h-5 w-7"
        title="Cockpit controls"
        aria-label="Cockpit controls"
        aria-haspopup="true"
        :aria-expanded="open"
      />

      <span class="h-3 w-px bg-simElementBorder/75" aria-hidden="true"></span>

      <wButton
        button-label="AUDIO"
        :button-icon="controlIcon(audioControl)"
        button-icon-only
        :button-state="audioControl.value"
        :button-click="() => toggleControl(audioControl)"
        class="h-5 w-5"
      />

      <wButton
        button-label="2D MAP"
        :button-icon="controlIcon(mapControl)"
        button-icon-only
        :button-state="mapControl.value"
        :button-click="() => toggleControl(mapControl)"
        class="h-5 w-5"
      />

      <wButton
        button-label="3D WORLD"
        :button-icon="controlIcon(visualsControl)"
        button-icon-only
        :button-state="visualsControl.value"
        :button-click="() => toggleControl(visualsControl)"
        class="h-5 w-5"
      />

      <wButton
        button-label="AIRPORT"
        :button-icon="controlIcon(airportControl)"
        button-icon-only
        :button-state="airportControl.value"
        :button-click="() => toggleControl(airportControl)"
        class="h-5 w-5"
      />

      <span class="h-3 w-px bg-simElementBorder/75" aria-hidden="true"></span>

      <wButton
        button-label="PFD"
        button-icon="pfd"
        button-icon-only
        :button-state="pfdGroup.master.value"
        :button-click="() => toggleControl(pfdGroup.master)"
        class="h-5 w-5"
      />

      <wButton
        button-label="NFD"
        button-icon="compass"
        button-icon-only
        :button-state="nfdControl.value"
        :button-click="() => toggleControl(nfdControl)"
        class="h-5 w-5"
      />

      <wButton
        button-label="SIX INSTRUMENTS"
        button-icon="six-instruments"
        button-icon-only
        :button-state="sixGroup.master.value"
        :button-click="() => toggleControl(sixGroup.master)"
        class="h-5 w-5"
      />

      <wButton
        button-label="THEME"
        :button-icon="themeControl.value ? 'moon' : 'sun'"
        button-icon-only
        :button-state="themeControl.value"
        :button-click="() => toggleControl(themeControl)"
        class="h-5 w-5"
      />

      <wButton
        button-label="FULLSCREEN"
        :button-icon="controlIcons[fullscreenControl.id]"
        button-icon-only
        :button-state="fullscreenControl.value"
        :button-click="() => toggleControl(fullscreenControl)"
        class="h-5 w-5"
      />
    </div>

    <div
      v-if="open"
      class="cockpit-menu mt-1 w-72 border border-panelBorder bg-panelContentBackground p-1"
      role="dialog"
      aria-label="Cockpit display controls"
    >
      <div class="mb-1 flex items-center justify-between border-b border-simElementBorder/75 pb-1">
        <span class="text-[9px] uppercase tracking-[0.16em] text-mutedText"
          >COCKPIT CONTROLS</span
        >
        <button
          class="px-1 text-secondary hover:text-panelActive focus-visible:outline focus-visible:outline-1 focus-visible:outline-panelActive"
          title="Close controls"
          @click="open = false"
        >
          ×
        </button>
      </div>

      <section class="control-group">
        <div class="group-caption">
          <span class="group-caption-label">WORKSPACE</span>
        </div>
        <div class="mt-0.5 grid grid-cols-2 gap-1">
          <wButton
            v-for="control in layoutControls"
            :key="control.id"
            :button-label="control.label"
            :button-state="control.value"
            :button-click="() => control.setValue(true)"
            class="h-5 min-w-0"
          />
        </div>
      </section>

      <section class="control-group">
        <div class="group-caption">
          <span class="group-caption-label">APPEARANCE</span>
        </div>
        <div class="mt-0.5 grid grid-cols-2 gap-1">
          <wButton
            button-label="DARK THEME"
            :button-icon="controlIcons[themeControl.id]"
            button-icon-only
            :button-state="themeControl.value"
            :button-click="() => toggleControl(themeControl)"
            class="h-5 min-w-0"
          />
          <wButton
            button-label="FULLSCREEN"
            :button-icon="controlIcons[fullscreenControl.id]"
            button-icon-only
            :button-state="fullscreenControl.value"
            :button-click="() => toggleControl(fullscreenControl)"
            class="h-5 min-w-0"
          />
        </div>
      </section>

      <section class="control-group">
        <div class="group-caption">
          <span class="group-caption-label">VISUALS</span>
          <span class="group-caption-state"
            >{{ enabledCount(utilityControls) }}/{{ utilityControls.length }}</span
          >
        </div>
        <div class="mt-0.5 grid grid-cols-5 gap-1">
          <wButton
            v-for="control in utilityControls"
            :key="control.id"
            :button-label="control.label"
            :button-icon="controlIcon(control)"
            button-icon-only
            :button-state="control.value"
            :button-click="() => toggleControl(control)"
            class="h-5 min-w-0"
          />
        </div>
      </section>

      <section class="control-group">
        <div class="group-caption">
          <span class="group-caption-label">SIX INSTRUMENTS</span>
          <span class="group-caption-side">
            <span class="group-caption-state">{{ groupState(sixGroup) }}</span>
            <wButton
              button-label="MASTER"
              button-icon="power"
              button-icon-only
              :button-state="sixGroup.master.value"
              :button-click="() => toggleControl(sixGroup.master)"
              class="h-5 w-7"
            />
          </span>
        </div>
        <div class="mt-0.5 grid grid-cols-3 gap-1">
          <wButton
            v-for="control in sixGroup.children"
            :key="control.id"
            :button-label="control.label"
            :button-state="control.value"
            :button-click="() => toggleControl(control)"
            class="h-5 min-w-0"
          />
        </div>
      </section>

      <section class="control-group">
        <div class="group-caption">
          <span class="group-caption-label">PFD</span>
          <span class="group-caption-side">
            <span class="group-caption-state">{{ groupState(pfdGroup) }}</span>
            <wButton
              button-label="MASTER"
              button-icon="power"
              button-icon-only
              :button-state="pfdGroup.master.value"
              :button-click="() => toggleControl(pfdGroup.master)"
              class="h-5 w-7"
            />
          </span>
        </div>
        <div class="mt-0.5 grid grid-cols-5 gap-1">
          <wButton
            v-for="control in pfdGroup.children"
            :key="control.id"
            :button-label="control.label"
            :button-state="control.value"
            :button-click="() => toggleControl(control)"
            class="h-5 min-w-0"
          />
        </div>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, type PropType } from 'vue'
import wButton from './wButton.vue'

type CockpitToggle = {
  id: string
  label: string
  value: boolean
  setValue: (state: boolean) => void
}

type CockpitToggleGroup = {
  master: CockpitToggle
  children: CockpitToggle[]
}

defineProps({
  pfdGroup: {
    type: Object as PropType<CockpitToggleGroup>,
    required: true,
  },
  sixGroup: {
    type: Object as PropType<CockpitToggleGroup>,
    required: true,
  },
  nfdControl: {
    type: Object as PropType<CockpitToggle>,
    required: true,
  },
  utilityControls: {
    type: Array as PropType<CockpitToggle[]>,
    required: true,
  },
  audioControl: {
    type: Object as PropType<CockpitToggle>,
    required: true,
  },
  mapControl: {
    type: Object as PropType<CockpitToggle>,
    required: true,
  },
  visualsControl: {
    type: Object as PropType<CockpitToggle>,
    required: true,
  },
  airportControl: {
    type: Object as PropType<CockpitToggle>,
    required: true,
  },
  themeControl: {
    type: Object as PropType<CockpitToggle>,
    required: true,
  },
  fullscreenControl: {
    type: Object as PropType<CockpitToggle>,
    required: true,
  },
  layoutControls: {
    type: Array as PropType<CockpitToggle[]>,
    required: true,
  },
})

const open = ref(false)
const menuRoot = ref<HTMLElement | null>(null)

// Control id -> wIcon name. Controls not listed here stay as text labels.
const controlIcons: Record<string, string> = {
  'dark-theme': 'moon',
  fullscreen: 'fullscreen',
  visual: 'globe',
  map: 'map',
  airport: 'airport',
  motion: 'activity',
}

// Audio has two states, so its icon is resolved from the control value.
const controlIcon = (control: CockpitToggle) =>
  control.id === 'audio' ? (control.value ? 'volume' : 'volume-off') : controlIcons[control.id]

const allEnabled = (group: CockpitToggleGroup) => group.children.every((item) => item.value)
const someEnabled = (group: CockpitToggleGroup) => group.children.some((item) => item.value)
const enabledCount = (controls: CockpitToggle[]) => controls.filter((item) => item.value).length
const groupState = (group: CockpitToggleGroup) =>
  allEnabled(group) ? 'ALL' : someEnabled(group) ? 'MIX' : 'OFF'

const toggleControl = (control: CockpitToggle) => control.setValue(!control.value)

const handleKeydown = (event: KeyboardEvent) => {
  if (event.key === 'Escape' && open.value) {
    event.stopPropagation()
    open.value = false
  }
}

const handlePointerDown = (event: PointerEvent) => {
  if (!open.value || menuRoot.value?.contains(event.target as Node)) return
  open.value = false
}

onMounted(() => {
  window.addEventListener('keydown', handleKeydown, true)
  document.addEventListener('pointerdown', handlePointerDown, true)
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeydown, true)
  document.removeEventListener('pointerdown', handlePointerDown, true)
})
</script>

<style scoped>
.cockpit-menu {
  box-shadow:
    0 10px 24px rgb(0 0 0 / 0.35),
    inset 0 1px 0 rgb(var(--color-panelBorder) / 0.2);
}

.control-group {
  margin-top: 0.35rem;
  padding-top: 0.3rem;
  border-top: 1px solid rgb(var(--color-simElementBorder) / 0.35);
}

.group-caption {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-width: 0;
  padding: 0 2px;
}

.group-caption-label {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  padding-left: 0.3rem;
  border-left: 2px solid rgb(var(--color-panelActive));
  font-size: 9px;
  line-height: 1.1;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: rgb(var(--color-mutedText));
}

.group-caption-side {
  display: flex;
  align-items: center;
  gap: 0.3rem;
}

.group-caption-state {
  font-size: 9px;
  letter-spacing: 0.12em;
  color: rgb(var(--color-mutedText));
}
</style>
