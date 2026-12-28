<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'

type Attention = 'console' | 'plots' | 'instruments' | null
type LessonState = 'idle' | 'running' | 'completed' | 'stopped' | 'error'

const props = withDefaults(
  defineProps<{
    messageTitle?: string
    messageText?: string
    pending?: boolean
    consoleOpen?: boolean
    plotsOpen?: boolean
    autopilotOpen?: boolean
    navOpen?: boolean
    radioOpen?: boolean
    airportOpen?: boolean
    controlsOpen?: boolean
    joystickOpen?: boolean
    classroomOpen?: boolean
    lessonsOpen?: boolean
    airflowOpen?: boolean
    whiteboardOpen?: boolean
    classroomStatus?: string
    attention?: Attention
    lessonTitle?: string
    lessonState?: LessonState
  }>(),
  {
    messageTitle: '',
    messageText: '',
    pending: false,
    consoleOpen: true,
    plotsOpen: true,
    autopilotOpen: true,
    navOpen: true,
    radioOpen: true,
    airportOpen: false,
    controlsOpen: false,
    joystickOpen: false,
    classroomOpen: false,
    lessonsOpen: false,
    airflowOpen: false,
    whiteboardOpen: false,
    classroomStatus: 'Offline',
    attention: null,
    lessonTitle: '',
    lessonState: 'idle',
  },
)

const emit = defineEmits<{
  (event: 'toggle-console'): void
  (event: 'toggle-plots'): void
  (event: 'toggle-autopilot'): void
  (event: 'toggle-nav'): void
  (event: 'toggle-radio'): void
  (event: 'toggle-airport'): void
  (event: 'toggle-controls'): void
  (event: 'toggle-joystick'): void
  (event: 'toggle-classroom'): void
  (event: 'toggle-lessons'): void
  (event: 'toggle-airflow'): void
  (event: 'toggle-whiteboard'): void
  (event: 'open-console'): void
  (event: 'run-lesson'): void
  (event: 'stop-lesson'): void
}>()

// The HUD shows a one-line preview of the latest console message. A message
// that does not fit gets an explicit MORE cue instead of silently clipping.
const consoleTextView = ref<HTMLElement | null>(null)
const consoleHasOverflow = ref(false)
let consoleResizeObserver: ResizeObserver | null = null

const consoleTooltip = computed(
  () => [props.messageTitle, props.messageText].filter(Boolean).join('\n') || 'No console messages',
)

const measureConsoleOverflow = () => {
  const element = consoleTextView.value
  if (!element) {
    consoleHasOverflow.value = false
    return
  }
  consoleHasOverflow.value = element.scrollWidth > element.clientWidth + 1
}

const observeConsoleText = () => {
  consoleResizeObserver?.disconnect()
  consoleResizeObserver = null
  const element = consoleTextView.value
  if (!element) {
    consoleHasOverflow.value = false
    return
  }
  consoleResizeObserver = new ResizeObserver(measureConsoleOverflow)
  consoleResizeObserver.observe(element)
  measureConsoleOverflow()
}

onMounted(observeConsoleText)
onBeforeUnmount(() => {
  consoleResizeObserver?.disconnect()
  consoleResizeObserver = null
})

watch(
  () => [props.messageText, props.consoleOpen],
  async () => {
    await nextTick()
    observeConsoleText()
  },
  { flush: 'post' },
)

const attentionLabel: Record<Exclude<Attention, null>, string> = {
  console: 'CONSOLE',
  plots: 'PLOTS',
  instruments: 'INSTRUMENTS',
}

// The lesson cluster follows the run store: it stays visible after the run
// ends so the pilot can replay it, and drops away when no lesson has started.
const lessonLabel = computed(() => props.lessonTitle || 'lesson')
</script>

<template>
  <div
    class="mission-hud"
    :data-pending="pending ? 'true' : 'false'"
    :data-attention="attention ?? 'none'"
  >
    <div class="mission-hud__lesson" :data-state="lessonState" v-if="lessonState !== 'idle'">
      <span class="mission-hud__lesson-dot" aria-hidden="true"></span>
      <button
        type="button"
        class="mission-hud__button mission-hud__button--icon"
        :disabled="lessonState === 'running'"
        :title="`Run ${lessonLabel}`"
        :aria-label="`Run ${lessonLabel}`"
        @click.stop="emit('run-lesson')"
      >
        ▶
      </button>
      <button
        type="button"
        class="mission-hud__button mission-hud__button--icon"
        :disabled="lessonState !== 'running'"
        :title="`Stop ${lessonLabel}`"
        :aria-label="`Stop ${lessonLabel}`"
        @click.stop="emit('stop-lesson')"
      >
        ■
      </button>
      <span class="mission-hud__lesson-title" :title="lessonLabel">{{ lessonLabel }}</span>
      <span class="mission-hud__lesson-sep" aria-hidden="true"></span>
    </div>

    <div class="mission-hud__console">
      <!-- Full card while the console panel is closed; it is the only place the
           latest message is visible, so clicking it opens the transcript. -->
      <button
        v-if="!consoleOpen"
        type="button"
        class="mission-hud__console-card"
        :title="consoleTooltip"
        :aria-label="`Open console${messageTitle ? `: ${messageTitle}` : ''}`"
        @click.stop="emit('open-console')"
      >
        <span class="mission-hud__tag">CONSOLE</span>
        <span class="mission-hud__console-copy">
          <span v-if="messageTitle" class="mission-hud__console-title">{{ messageTitle }}</span>
          <span ref="consoleTextView" class="mission-hud__console-text">
            {{ messageText || 'No console messages' }}
          </span>
        </span>
        <span v-if="consoleHasOverflow" class="mission-hud__more" aria-hidden="true">MORE →</span>
      </button>

      <!-- Compact status while the transcript is visible, so the message body
           is not duplicated and the ribbon keeps its size. -->
      <div
        v-else
        class="mission-hud__console-card mission-hud__console-card--compact"
        :title="messageTitle || undefined"
      >
        <span class="mission-hud__tag">CONSOLE · OPEN</span>
        <span v-if="messageTitle" class="mission-hud__console-title">{{ messageTitle }}</span>
      </div>

      <span v-if="attention" class="mission-hud__look">
        LOOK: {{ attentionLabel[attention] }}
      </span>
    </div>

    <div class="mission-hud__actions">
      <button
        type="button"
        class="mission-hud__button"
        :data-active="consoleOpen ? 'true' : 'false'"
        :data-pending="pending ? 'true' : 'false'"
        :aria-pressed="consoleOpen"
        :aria-label="pending ? 'Answer the active prompt' : 'Toggle console'"
        @click.stop="emit('toggle-console')"
      >
        {{ pending ? 'ANSWER' : 'CONSOLE' }}
      </button>
      <button
        type="button"
        class="mission-hud__button"
        :data-active="plotsOpen ? 'true' : 'false'"
        :aria-pressed="plotsOpen"
        aria-label="Toggle plots"
        @click.stop="emit('toggle-plots')"
      >
        PLOTS
      </button>
      <button
        type="button"
        class="mission-hud__button"
        :data-active="autopilotOpen ? 'true' : 'false'"
        :aria-pressed="autopilotOpen"
        aria-label="Toggle autopilot"
        @click.stop="emit('toggle-autopilot')"
      >
        A/P
      </button>
      <button
        type="button"
        class="mission-hud__button"
        :data-active="navOpen ? 'true' : 'false'"
        :aria-pressed="navOpen"
        aria-label="Toggle navigation"
        @click.stop="emit('toggle-nav')"
      >
        NAV
      </button>
      <button
        type="button"
        class="mission-hud__button"
        :data-active="radioOpen ? 'true' : 'false'"
        :aria-pressed="radioOpen"
        aria-label="Toggle radio"
        @click.stop="emit('toggle-radio')"
      >
        RADIO
      </button>

      <span class="mission-hud__divider" aria-hidden="true"></span>
      <button
        type="button"
        class="mission-hud__button"
        :data-active="controlsOpen ? 'true' : 'false'"
        :aria-pressed="controlsOpen"
        :aria-label="controlsOpen ? 'Close flight controls' : 'Open flight controls'"
        @click.stop="emit('toggle-controls')"
      >
        CONTROLS
      </button>
      <button
        type="button"
        class="mission-hud__button"
        :data-active="joystickOpen ? 'true' : 'false'"
        :aria-pressed="joystickOpen"
        :aria-label="joystickOpen ? 'Close joystick' : 'Open joystick'"
        @click.stop="emit('toggle-joystick')"
      >
        JOYSTICK
      </button>
      <button
        type="button"
        class="mission-hud__button"
        :data-active="airportOpen ? 'true' : 'false'"
        :aria-pressed="airportOpen"
        aria-label="Toggle airport"
        @click.stop="emit('toggle-airport')"
      >
        AIRPORT
      </button>
      <button
        type="button"
        class="mission-hud__button"
        :data-active="airflowOpen ? 'true' : 'false'"
        :aria-pressed="airflowOpen"
        :aria-label="airflowOpen ? 'Hide airflow' : 'Show airflow'"
        @click.stop="emit('toggle-airflow')"
      >
        AIRFLOW
      </button>
      <button
        type="button"
        class="mission-hud__button"
        :data-active="whiteboardOpen ? 'true' : 'false'"
        :aria-pressed="whiteboardOpen"
        :aria-label="whiteboardOpen ? 'Hide whiteboard' : 'Show whiteboard'"
        @click.stop="emit('toggle-whiteboard')"
      >
        BOARD
      </button>
      <button
        type="button"
        class="mission-hud__button mission-hud__button--classroom"
        :data-active="classroomOpen ? 'true' : 'false'"
        :data-online="classroomStatus === 'Online' ? 'true' : 'false'"
        :aria-pressed="classroomOpen"
        aria-label="Toggle classroom and account"
        @click.stop="emit('toggle-classroom')"
      >
        <span class="mission-hud__status-dot" aria-hidden="true"></span>
        CLASS
      </button>
      <button
        type="button"
        class="mission-hud__button"
        :data-active="lessonsOpen ? 'true' : 'false'"
        :aria-pressed="lessonsOpen"
        :aria-label="lessonsOpen ? 'Close lessons' : 'Open lessons'"
        @click.stop="emit('toggle-lessons')"
      >
        LESSONS
      </button>
    </div>
  </div>
</template>

<style scoped>
.mission-hud {
  display: flex;
  flex: none;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.45rem;
  min-height: 2.6rem;
  padding: 0.3rem 0.5rem;
  border: 1px solid rgb(var(--color-panelBorder));
  border-radius: 2px;
  background: rgb(var(--color-panelHeaderBackground));
  color: rgb(var(--color-secondary));
  box-shadow: inset 0 1px 0 rgb(var(--color-panelBorder) / 0.18);
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', monospace;
  font-size: 0.65rem;
  line-height: 1.2;
}

.mission-hud[data-pending='true'] {
  border-color: rgb(var(--color-caution));
  box-shadow: 0 0 0 1px rgb(var(--color-caution) / 0.25);
}

.mission-hud[data-attention='plots'] .mission-hud__console-card,
.mission-hud[data-attention='console'] .mission-hud__console-card,
.mission-hud[data-attention='instruments'] .mission-hud__console-card {
  border-color: rgb(var(--color-caution) / 0.7);
}

.mission-hud__console {
  display: flex;
  flex: 1;
  align-items: center;
  gap: 0.4rem;
  min-width: 0;
}

.mission-hud__console-card {
  display: flex;
  flex: 1;
  align-items: center;
  gap: 0.4rem;
  min-width: 0;
  height: 1.9rem;
  padding: 0.05rem 0.4rem;
  border: 1px solid rgb(var(--color-simElementBorder) / 0.75);
  border-radius: 2px;
  background: rgb(var(--color-panelContentBackground));
  color: rgb(var(--color-secondary));
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.mission-hud__console-card:hover {
  border-color: rgb(var(--color-panelActive) / 0.8);
}

.mission-hud__console-card:focus-visible {
  outline: 1px solid rgb(var(--color-panelActive));
  outline-offset: 1px;
}

.mission-hud__console-card--compact {
  cursor: default;
}

.mission-hud__console-card--compact:hover {
  border-color: rgb(var(--color-simElementBorder) / 0.75);
}

.mission-hud__more {
  flex: none;
  padding: 0.08rem 0.28rem;
  border: 1px solid rgb(var(--color-caution) / 0.6);
  border-radius: 2px;
  background: rgb(var(--color-caution) / 0.12);
  color: rgb(var(--color-caution));
  font-size: 0.48rem;
  letter-spacing: 0.08em;
  white-space: nowrap;
}

.mission-hud__tag {
  flex: none;
  font-size: 0.5rem;
  letter-spacing: 0.14em;
  color: rgb(var(--color-mutedText));
}

.mission-hud__console-copy {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  gap: 0.05rem;
  min-width: 0;
}

.mission-hud__console-title,
.mission-hud__console-text {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.mission-hud__console-title {
  font-weight: 600;
}

.mission-hud__console-text {
  color: rgb(var(--color-mutedText));
}

.mission-hud__look {
  flex: none;
  padding: 0.12rem 0.38rem;
  border: 1px solid rgb(var(--color-caution) / 0.8);
  border-radius: 2px;
  background: rgb(var(--color-caution) / 0.12);
  color: rgb(var(--color-caution));
  font-size: 0.54rem;
  font-weight: 600;
  letter-spacing: 0.08em;
  white-space: nowrap;
  animation: mission-hud-look 900ms ease-in-out 2;
}

@keyframes mission-hud-look {
  50% {
    background: rgb(var(--color-caution) / 0.22);
  }
}

.mission-hud__actions {
  display: flex;
  flex: none;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 0.2rem;
  margin-left: auto;
}

.mission-hud__lesson {
  display: flex;
  flex: none;
  align-items: center;
  gap: 0.3rem;
  min-width: 0;
  max-width: 22rem;
}

.mission-hud__lesson-dot {
  flex: none;
  width: 0.4rem;
  height: 0.4rem;
  border-radius: 999px;
  background: rgb(var(--color-simElementBorder) / 0.45);
}

.mission-hud__lesson[data-state='running'] .mission-hud__lesson-dot {
  background: rgb(var(--color-simActiveButton));
  box-shadow: 0 0 4px rgb(var(--color-simActiveButton) / 0.55);
}

.mission-hud__lesson[data-state='error'] .mission-hud__lesson-dot {
  background: rgb(var(--color-warning));
}

.mission-hud__button--icon {
  justify-content: center;
  width: 1.5rem;
  padding: 0;
  font-size: 0.6rem;
}

.mission-hud__button:disabled {
  opacity: 0.35;
  cursor: default;
}

.mission-hud__button:disabled:hover {
  border-color: rgb(var(--color-simElementBorder) / 0.75);
}

.mission-hud__lesson-title {
  max-width: 22ch;
  overflow: hidden;
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.mission-hud__divider,
.mission-hud__lesson-sep {
  flex: none;
  width: 1px;
  height: 1.1rem;
  margin: 0 0.15rem;
  background: rgb(var(--color-simElementBorder) / 0.45);
}

.mission-hud__button {
  display: inline-flex;
  flex: none;
  align-items: center;
  gap: 0.25rem;
  height: 1.5rem;
  padding: 0 0.32rem;
  border: 1px solid rgb(var(--color-simElementBorder) / 0.75);
  border-radius: 2px;
  background: rgb(var(--color-panelHeaderBackground));
  color: rgb(var(--color-secondary));
  font: inherit;
  font-size: 0.5rem;
  letter-spacing: 0.08em;
  cursor: pointer;
}

.mission-hud__button:hover {
  border-color: rgb(var(--color-panelActive));
  color: rgb(var(--color-secondary));
}

.mission-hud__button[data-active='true'] {
  border-color: rgb(var(--color-panelActive));
  background: rgb(var(--color-panelActive) / 0.14);
  color: rgb(var(--color-secondary));
}

.mission-hud__button[data-pending='true'] {
  border-color: rgb(var(--color-caution));
  background: rgb(var(--color-caution) / 0.16);
  color: rgb(var(--color-caution));
}

.mission-hud__button--classroom {
  padding-left: 0.3rem;
}

.mission-hud__status-dot {
  width: 0.35rem;
  height: 0.35rem;
  border-radius: 999px;
  background: rgb(var(--color-simElementBorder) / 0.45);
}

.mission-hud__button--classroom[data-online='true'] .mission-hud__status-dot {
  background: rgb(var(--color-simActiveButton));
  box-shadow: 0 0 4px rgb(var(--color-simActiveButton) / 0.7);
}

.mission-hud__button:focus-visible {
  outline: 1px solid rgb(var(--color-panelActive));
  outline-offset: 1px;
}

@media (max-width: 1120px) {
  .mission-hud {
    gap: 0.3rem;
  }

  .mission-hud__lesson-title {
    display: none;
  }

  .mission-hud__actions {
    gap: 0.16rem;
  }

  .mission-hud__button {
    padding: 0 0.26rem;
    font-size: 0.46rem;
  }
}

@media (max-width: 860px) {
  .mission-hud__look,
  .mission-hud__console-title {
    display: none;
  }

  .mission-hud__console-card {
    padding: 0.05rem 0.3rem;
  }

  .mission-hud__button--classroom {
    padding: 0 0.25rem;
  }
}
</style>
