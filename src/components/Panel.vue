<script setup lang="ts">
import {
  computed,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
  watchEffect,
  useSlots,
  PropType,
} from 'vue'

const props = defineProps({
  status: {
    type: String as PropType<string>,
    default: 'Idle',
  },
  active: {
    type: Boolean as PropType<boolean>,
    default: false,
  },
  flash: {
    type: Boolean as PropType<boolean>,
    default: false,
  },
  panelId: {
    type: String,
    default: '',
  },
  hiddenTabs: {
    type: Array as PropType<string[]>,
    default: () => [],
  },
  // Tab to select when the panel mounts or when this prop changes. Falls back
  // to the first visible tab.
  initialTab: {
    type: String,
    default: '',
  },
  // Per-tab status overrides, keyed by slot name. A tab that is not listed
  // keeps the panel status.
  tabStatus: {
    type: Object as PropType<Record<string, string>>,
    default: () => ({}),
  },
  translucent: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits<{
  (event: 'header-dblclick', panelId: string): void
  (event: 'tab-change', tabName: string): void
}>()

// Dynamic tab detection via named slots
const tabSlots = useSlots()
const tabMap = ref<{ name: string; display: string }[]>([])
const activeTab = ref<string | null>(null)
const statusLabel = computed(() => {
  const tab = activeTab.value
  if (!tab) return props.status
  return props.tabStatus[tab] ?? props.status
})
const tabDisplayNames: Record<string, string> = {
  Controls: 'CONTROLS',
  Joystick: 'JOYSTICK',
  'Flight-Data': 'FLIGHT DATA',
  Console: 'CONSOLE',
  Classroom: 'CLASSROOM',
  Account: 'ACCOUNT',
  Airport: 'AIRPORT',
}

const setActiveTab = (tabName: string) => {
  if (!tabMap.value.some((tab) => tab.name === tabName)) return
  if (activeTab.value === tabName) return
  activeTab.value = tabName
  emit('tab-change', tabName)
}

const requestActiveTab = (tabName: string) => {
  if (!props.panelId) {
    setActiveTab(tabName)
    return
  }
  window.dispatchEvent(
    new CustomEvent('sim:request-panel-tab', {
      detail: { panelId: props.panelId, tabName },
    }),
  )
}

defineExpose({ setActiveTab })

const handleSetTab = (event: Event) => {
  const detail = (event as CustomEvent<{ panelId: string; tabName: string }>).detail
  if (detail?.panelId === props.panelId) setActiveTab(detail.tabName)
}

const resetActiveTab = () => {
  activeTab.value = tabMap.value[0]?.name || null
}

onMounted(() => {
  window.addEventListener('sim:set-panel-tab', handleSetTab)
  window.addEventListener('sim:reset-panel-tabs', resetActiveTab)
})
onBeforeUnmount(() => {
  window.removeEventListener('sim:set-panel-tab', handleSetTab)
  window.removeEventListener('sim:reset-panel-tabs', resetActiveTab)
})

watchEffect(() => {
  tabMap.value = Object.keys(tabSlots)
    .filter(
      (key) => key !== 'default' && key !== 'header-actions' && !props.hiddenTabs.includes(key),
    )
    .map((slotName) => ({
      name: slotName,
      display: tabDisplayNames[slotName] ?? slotName.replace(/-/g, ' '),
    }))

  if (!tabMap.value.some((tab) => tab.name === activeTab.value)) {
    const preferred = props.initialTab
    activeTab.value =
      preferred && tabMap.value.some((tab) => tab.name === preferred)
        ? preferred
        : (tabMap.value[0]?.name ?? null)
  }
})

watch(
  () => props.initialTab,
  (tabName) => {
    if (tabName) setActiveTab(tabName)
  },
)
</script>

<template>
  <!-- panel frame -->
  <div
    :class="[
      'panel-frame flex flex-col border w-full h-full box-border min-w-0 min-h-0 rounded-[2px] overflow-hidden',
      props.active ? 'border-panelActive' : 'border-panelBorder',
      {
        'panel-attention-flash': props.flash,
        'panel-translucent': props.translucent,
      },
    ]"
  >
    <!-- panel-header -->
    <div
      :class="[
        'panel-header max-h-1/6 text-[10px] font-medium h-5 box-border justify-between border-b pb-0 flex items-center bg-panelHeaderBackground',
        props.active ? 'border-panelActive' : 'border-panelBorder',
      ]"
      :title="props.panelId ? 'Double-click to maximize or restore panel' : undefined"
      @dblclick="props.panelId && emit('header-dblclick', props.panelId)"
    >
      <!-- TABS -->
      <div class="flex h-full min-w-0 items-stretch gap-0.5 text-secondary">
        <button
          v-for="tab in tabMap"
          :key="tab.name"
          type="button"
          :aria-pressed="activeTab === tab.name"
          @click="requestActiveTab(tab.name)"
          :class="[
            'flex h-full min-w-0 items-center whitespace-nowrap rounded-t-[1px] border-b-2 px-1.5 text-[10px] uppercase tracking-[0.14em] transition-colors',
            tabMap.length > 1
              ? activeTab === tab.name
                ? 'border-panelActive bg-panelActive/15 font-semibold text-secondary'
                : 'border-transparent text-mutedText hover:bg-simInputBackground hover:text-secondary'
              : 'border-transparent font-medium text-secondary',
          ]"
        >
          {{ tab.display }}
        </button>
      </div>

      <slot name="header-actions"></slot>

      <!-- panel-status -->
      <span
        :class="[
          'inline-block w-3/12 h-full pl-2 text-nowrap text-[10px] tracking-[0.12em] tabular-nums border-panelBorder/50 border-l flex items-center',
          props.active ? 'bg-panelActive text-onAccent' : 'bg-panelStatusBackground text-statusText',
        ]"
      >
        {{ statusLabel }}
      </span>
    </div>

    <!-- panel-content -->
    <div
      class="panel-content h-5/6 flex flex-1 box-border items-start justify-center pt-2 p-1 overflow-auto text-panelFont text-secondary bg-panelContentBackground w-full"
    >
      <div
        v-for="tab in tabMap"
        v-show="activeTab === tab.name"
        :key="tab.name"
        class="h-full w-full min-h-0 min-w-0"
      >
        <slot :name="tab.name" :active="activeTab === tab.name" />
      </div>
    </div>
  </div>
</template>

<style scoped>
.panel-frame {
  background-color: rgb(var(--color-panelContentBackground));
  box-shadow:
    inset 0 1px 0 rgb(var(--color-panelBorder) / 0.18),
    0 1px 0 rgb(var(--color-primary) / 0.6);
}

.panel-header {
  box-shadow: inset 0 -1px 0 rgb(var(--color-primary) / 0.5);
}

.panel-translucent {
  background-color: transparent;
}

.panel-translucent .panel-header {
  background-color: transparent;
}

.panel-translucent .panel-content {
  background-color: transparent;
}

.panel-attention-flash {
  animation: panel-attention-flash 850ms ease-in-out infinite;
}

@keyframes panel-attention-flash {
  0%,
  100% {
    border-color: rgb(var(--color-panelBorder));
  }

  50% {
    border-color: rgb(var(--color-warning));
  }
}

@media (prefers-reduced-motion: reduce) {
  .panel-attention-flash {
    animation: none;
    border-color: rgb(var(--color-warning));
  }
}
</style>
