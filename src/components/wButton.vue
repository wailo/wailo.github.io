<template>
  <!-- Button or Label -->
  <button
    :title="props.buttonLabel"
    :aria-label="props.buttonIconOnly ? props.buttonLabel : undefined"
    :class="[
      'efis-button relative inline-flex min-w-0 items-center justify-center overflow-hidden text-ellipsis text-nowrap px-1',
      'border border-simElementBorder/75 outline-none cursor-pointer font-medium',
      'active:translate-y-px focus-visible:outline focus-visible:outline-1 focus-visible:outline-panelActive',
      props.momentary
        ? 'bg-panelHeaderBackground text-secondary'
        : props.booleanStatus
          ? 'bg-panelHeaderBackground'
          : props.buttonState === true
            ? 'efis-button-on border-simActiveButton/70 bg-simActiveButton/15 text-simActiveButton'
            : 'bg-panelHeaderBackground text-secondary',
    ]"
    :aria-pressed="props.booleanStatus ? props.buttonState : undefined"
    @click="props.buttonClick"
  >
    <span v-if="props.momentary" class="momentary-bar" aria-hidden="true"></span>
    <span
      v-if="props.booleanStatus"
      aria-hidden="true"
      :class="[
        'pointer-events-none absolute inset-y-0 left-0 w-1',
        props.buttonState ? 'bg-simActiveButton' : 'bg-simElementBorder/45',
      ]"
    ></span>
    <span
      v-if="props.activeIndicator && props.buttonState"
      class="active-indicator mr-1"
      aria-hidden="true"
    >
      ●
    </span>
    <span
      v-if="!props.momentary || props.buttonLabel"
      class="flex min-w-0 items-center justify-center gap-1"
      :class="
        props.booleanStatus ? (props.buttonState ? 'text-simActiveButton' : 'text-secondary') : ''
      "
    >
      <wIcon v-if="props.buttonIcon" :name="props.buttonIcon" class="h-4 w-4 shrink-0" />
      <span v-if="!props.buttonIconOnly" class="min-w-0 truncate">{{ props.buttonLabel }}</span>
    </span>
  </button>
</template>

<script setup lang="ts">
import { PropType } from 'vue'
import wIcon from './wIcon.vue'

// The best thing to do is to seperate the button from text input
// Props
const props = defineProps({
  buttonLabel: {
    type: String,
    required: true,
  },
  buttonState: {
    type: Boolean,
    default: false,
  },
  buttonIcon: {
    type: String,
    default: '',
  },
  buttonIconOnly: {
    type: Boolean,
    default: false,
  },
  activeIndicator: {
    type: Boolean,
    default: false,
  },
  booleanStatus: {
    type: Boolean,
    default: false,
  },
  momentary: {
    type: Boolean,
    default: false,
  },
  buttonClick: {
    type: Function as PropType<(event: MouseEvent) => void>,
    required: true,
  },
})
</script>

<style scoped>
.momentary-bar {
  display: block;
  width: 2rem;
  height: 2px;
  background-color: rgb(var(--color-secondary));
}

.active-indicator {
  animation: active-indicator-pulse 1.2s ease-in-out infinite;
}

@keyframes active-indicator-pulse {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.25;
  }
}

@media (prefers-reduced-motion: reduce) {
  .active-indicator {
    animation: none;
  }
}

.efis-button {
  text-transform: uppercase;
  letter-spacing: 0.07em;
  transition:
    border-color 0.12s ease,
    background-color 0.12s ease,
    color 0.12s ease,
    box-shadow 0.12s ease;
  box-shadow:
    inset 1px 1px 0 rgb(var(--color-simElementBorder) / 0.5),
    inset -1px -1px 0 rgb(var(--color-simElementBorder) / 0.25);
}

.efis-button:hover {
  border-color: rgb(var(--color-panelActive) / 0.85);
}

.efis-button:focus-visible {
  outline: 1px solid rgb(var(--color-panelActive));
  outline-offset: 1px;
}

.efis-button:active {
  box-shadow:
    inset -1px -1px 0 rgb(var(--color-simElementBorder) / 0.5),
    inset 1px 1px 0 rgb(var(--color-simElementBorder) / 0.25);
}

.efis-button.efis-button-on {
  border-color: rgb(var(--color-simActiveButton) / 0.75);
  color: rgb(var(--color-simActiveButton));
  box-shadow:
    inset 0 0 0 1px rgb(var(--color-simActiveButton) / 0.28),
    0 0 5px rgb(var(--color-simActiveButton) / 0.2);
}

.efis-button.efis-button-on:hover {
  border-color: rgb(var(--color-simActiveButton));
  filter: brightness(1.08);
}
</style>
