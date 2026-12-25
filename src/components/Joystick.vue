<template>
  <div
    class="joystick-surface flex h-full w-full select-none flex-col gap-1 overflow-hidden p-1 font-mono text-secondary"
    :data-translucent="translucent ? 'true' : 'false'"
  >
    <div
      class="flex shrink-0 flex-col gap-y-1 border-y border-simElementBorder/50 joystick-section px-2 py-1"
    >
      <div class="flex min-w-0 flex-wrap items-center gap-1">
        <span class="w-10 shrink-0 text-[8px] tracking-[0.15em] text-mutedText">FLAPS</span>
        <!-- The detents below are the command; this readout is the wing's
             actual travel, which lags behind the selected detent. -->
        <span
          class="w-11 shrink-0 text-right text-[10px] tabular-nums text-simActiveButton"
          :title="flapsReadoutTitle"
          data-flaps-actual
        >
          {{ flapsReadout }}
        </span>
        <button
          v-for="option in flapOptions"
          :key="`flap-${option.value}`"
          type="button"
          class="h-5 min-w-7 border border-simElementBorder/75 bg-panelHeaderBackground px-1 text-[9px]"
          :class="{
            'border-simActiveButton bg-simInputBackground text-simActiveButton':
              input.flaps === option.value,
            'control-moving': input.flaps === option.value && flapsMoving,
          }"
          :aria-pressed="input.flaps === option.value"
          :aria-label="`Set flaps ${option.label} degrees${input.flaps === option.value && flapsMoving ? ', moving to selected position' : ''}`"
          :title="
            input.flaps === option.value && flapsMoving
              ? 'Flaps moving to selected position'
              : undefined
          "
          @click="setFlaps(option.value)"
        >
          {{ option.label }}
        </button>
      </div>
      <div class="flex min-w-0 items-center gap-1">
        <span class="w-10 shrink-0 text-[8px] tracking-[0.15em] text-mutedText">GEAR</span>
        <button
          v-for="option in gearOptions"
          :key="`gear-${option.value}`"
          type="button"
          :disabled="gearOptions.length === 1"
          class="h-5 min-w-7 border border-simElementBorder/75 bg-panelHeaderBackground px-1 text-[9px] disabled:opacity-50"
          :class="{
            'border-simActiveButton bg-simInputBackground text-simActiveButton':
              input.gear === option.value,
            'control-moving': input.gear === option.value && gearMoving,
          }"
          :aria-pressed="input.gear === option.value"
          :aria-label="`Gear ${option.label}${input.gear === option.value && gearMoving ? ', moving to selected position' : ''}`"
          :title="
            input.gear === option.value && gearMoving
              ? 'Gear moving to selected position'
              : undefined
          "
          @click="setGear(option.value)"
        >
          {{ option.label }}
        </button>
        <button
          v-if="parkingBrake"
          type="button"
          class="h-5 min-w-7 shrink-0 border border-simElementBorder/75 bg-panelHeaderBackground px-1 text-[9px]"
          :class="{
            'border-panelActive bg-simInputBackground text-panelActive': parkingBrake.value,
          }"
          :aria-pressed="parkingBrake.value"
          :aria-label="`${parkingBrake.title}: ${parkingBrake.value ? 'on' : 'off'}`"
          :title="`${parkingBrake.title}: ${parkingBrake.value ? 'ON' : 'OFF'}`"
          @click="toggleSwitch(parkingBrake)"
        >
          {{ parkingBrake.label }}
        </button>
      </div>
    </div>

    <div
      ref="joystickGridRef"
      class="joystick-grid grid min-h-0 flex-1 grid-cols-[minmax(120px,0.9fr)_minmax(180px,1.6fr)] gap-px overflow-auto"
    >
      <section class="flex min-h-[140px] min-w-0 flex-col joystick-section p-1.5">
        <h3 class="mb-1 border-b border-simElementBorder/45 pb-1 text-[9px] tracking-[0.18em] text-mutedText">
          ENGINE
        </h3>
        <div class="flex min-h-fit flex-1 flex-col gap-2 pt-1">
          <div class="flex min-h-fit flex-1 items-stretch justify-center gap-3">
            <div class="flex min-h-fit flex-col items-center gap-1">
              <div class="text-center text-[8px]">
                <span class="block text-mutedText">THR</span>
                <span class="block text-mutedText">Throttle</span>
                <span class="block tabular-nums text-[10px] text-simActiveButton">
                  {{ throttleReadout }}
                </span>
              </div>
              <div class="relative flex min-h-fit flex-1 justify-center">
                <div
                  ref="throttleBaseRef"
                  class="relative h-full w-[18px] touch-none cursor-ns-resize border border-simElementBorder/75 bg-simInputBackground focus-visible:outline focus-visible:outline-1 focus-visible:outline-simActiveButton"
                  role="slider"
                  tabindex="0"
                  aria-label="Engine thrust"
                  aria-orientation="vertical"
                  :aria-valuemin="0"
                  :aria-valuemax="100"
                  :aria-valuenow="Math.round(throttleSliderPosition * 100)"
                  :aria-valuetext="throttleReadout"
                  @keydown="onThrottleKeydown"
                  @pointerdown="startThrottleDrag"
                >
                  <div
                    v-for="i in 10"
                    :key="'throttle-' + i"
                    class="absolute left-[3px] right-[3px] h-px bg-simElementBorder/40"
                    :style="{ bottom: `${i * 10}%` }"
                  ></div>

                  <div
                    v-if="combinedThrottle"
                    class="absolute left-0 right-0 bottom-[5px] bg-simActiveButton/10 pointer-events-none"
                    :style="{ top: markerTop(0.25) }"
                  ></div>
                  <div
                    v-if="combinedThrottle"
                    class="throttle-idle-band absolute left-0 right-0 pointer-events-none"
                    :style="{ top: markerTop(0.3), bottom: `calc(25% + 2.5px)` }"
                  >
                    <span
                      class="absolute left-full ml-2 -translate-y-1/2 top-1/2 text-[8px] text-simActiveButton opacity-90 whitespace-nowrap pointer-events-none"
                    >
                      IDLE
                    </span>
                  </div>

                  <div
                    class="absolute left-1/2 top-1/2 w-7 h-[10px] bg-simActiveButton border border-secondary/40 rounded-[2px] pointer-events-none"
                    :style="throttleStyle"
                  ></div>
                </div>
              </div>
            </div>

            <div
              v-if="input.mixture !== undefined"
              class="flex min-h-fit flex-col items-center gap-1"
            >
              <div class="text-center text-[8px]">
                <span class="block text-mutedText">MIX</span>
                <span class="block text-mutedText">Mixture</span>
                <span class="block tabular-nums text-[10px] text-simActiveButton">
                  {{ percent(input.mixture) }}%
                </span>
              </div>
              <div class="relative flex min-h-fit flex-1 justify-center">
                <div
                  ref="mixtureBaseRef"
                  class="relative h-full w-[18px] touch-none cursor-ns-resize overflow-hidden border border-simElementBorder/75 bg-simInputBackground"
                  @pointerdown="startMixtureDrag"
                >
                  <!-- Tick Marks -->
                  <div
                    v-for="i in 10"
                    :key="'mixture-' + i"
                    class="absolute left-[3px] right-[3px] h-px bg-simElementBorder/40"
                    :style="{ bottom: `${i * 10}%` }"
                  ></div>

                  <!-- Handle -->
                  <div
                    class="absolute left-1/2 top-1/2 w-7 h-[10px] bg-simActiveButton border border-secondary/40 rounded-[2px] pointer-events-none"
                    :style="mixtureStyle"
                  ></div>
                </div>
              </div>
            </div>
          </div>

          <div v-if="fuelOptions.length" class="flex shrink-0 flex-col gap-1">
            <span class="text-[8px] tracking-[0.15em] text-mutedText">FUEL SWITCH</span>
            <div
              class="grid gap-1"
              :style="{ gridTemplateColumns: `repeat(${fuelOptions.length}, minmax(0, 1fr))` }"
            >
              <button
                v-for="item in fuelOptions"
                :key="`fuel-${item.id}`"
                type="button"
                class="h-5 min-w-0 border border-simElementBorder/75 bg-panelHeaderBackground px-1 text-[9px]"
                :class="{
                  'border-simActiveButton bg-simInputBackground text-simActiveButton': item.value,
                  'border-panelActive bg-simInputBackground text-panelActive': !item.value,
                }"
                :aria-pressed="item.value"
                :aria-label="`${item.title}: ${item.value ? 'on' : 'off'}`"
                :title="`${item.title}: ${item.value ? 'ON' : 'OFF'}`"
                @click="toggleSwitch(item)"
              >
                {{ item.label }}
              </button>
            </div>
          </div>
        </div>
      </section>

      <section class="flex min-h-[140px] min-w-0 flex-col joystick-section p-1.5">
        <h3 class="mb-1 border-b border-simElementBorder/45 pb-1 text-[9px] tracking-[0.18em] text-mutedText">
          FLIGHT CONTROLS
        </h3>
        <div ref="flightContentRef" class="flex min-h-fit flex-1 flex-col gap-2 pt-1">
          <div class="flex min-h-fit flex-1 items-center justify-center">
            <div
              class="grid w-fit max-w-full grid-cols-[auto_auto] grid-rows-[auto_auto] items-center justify-center gap-x-1 gap-y-0.5 text-[8px]"
            >
              <span class="col-start-2 text-center">
                <span class="text-mutedText">ELEV</span>
                <span class="ml-1 inline-block w-6 text-right tabular-nums text-simActiveButton">
                  {{ signedPercent(input.elevator) }}
                </span>
                <span class="ml-1 text-mutedText">↑</span>
              </span>
              <span ref="ailLabelRef" class="row-start-2 text-right">
                <span class="text-mutedText">AIL</span>
                <span class="ml-1 inline-block w-6 text-right tabular-nums text-simActiveButton">
                  {{ signedPercent(input.aileron) }}
                </span>
                <span class="ml-1 text-mutedText">↔</span>
              </span>
              <div
                ref="rightBaseRef"
                class="relative col-start-2 row-start-2 aspect-square touch-none cursor-crosshair overflow-hidden border border-simElementBorder/75 bg-simInputBackground"
                :style="{ width: `${stickSize}px` }"
                @pointerdown="startRightDrag"
              >
                <div class="absolute inset-x-0 top-1/2 h-px bg-simElementBorder/50"></div>
                <div class="absolute inset-y-0 left-1/2 w-px bg-simElementBorder/50"></div>
                <div class="absolute inset-[25%] border border-simElementBorder/25"></div>
                <div
                  class="absolute left-1/2 top-1/2 h-3 w-3 border border-secondary/40 bg-simActiveButton pointer-events-none"
                  :style="rightStickStyle"
                ></div>
              </div>
            </div>
          </div>

          <!-- Rudder and trim share one row language: label left, slider right. -->
          <div ref="trimStackRef" class="flex w-full shrink-0 flex-col gap-1.5">
            <div class="flex w-full items-center gap-2 text-[8px]">
              <span class="w-12 shrink-0 text-mutedText">RUDDER</span>
              <div
                ref="rudderBaseRef"
                class="relative h-[14px] min-w-0 flex-1 touch-none cursor-ew-resize overflow-hidden border border-simElementBorder/75 bg-simInputBackground"
                @pointerdown="startRudderDrag"
              >
                <div class="absolute top-0 bottom-0 left-1/2 w-px bg-simActiveButton/60"></div>
                <div
                  class="absolute left-1/2 top-1/2 h-5 w-[8px] rounded-[1px] border border-secondary/40 bg-simActiveButton pointer-events-none"
                  :style="rudderStyle"
                ></div>
              </div>
              <span class="w-7 shrink-0 tabular-nums text-simActiveButton">
                {{ signedPercent(input.rudder) }}
              </span>
            </div>
            <div class="flex w-full items-center gap-2 text-[8px]">
              <span class="w-12 shrink-0 text-mutedText">ELEV TRIM</span>
              <div
                ref="elevTrimRef"
                class="relative h-[14px] min-w-0 flex-1 touch-none cursor-ew-resize overflow-hidden border border-simElementBorder/75 bg-simInputBackground"
                @pointerdown="startElevTrimDrag"
              >
                <div class="absolute top-0 bottom-0 left-1/2 w-px bg-simActiveButton/60"></div>
                <div
                  class="absolute left-1/2 top-1/2 h-5 w-[8px] rounded-[1px] border border-secondary/40 bg-simActiveButton pointer-events-none"
                  :style="elevTrimStyle"
                ></div>
              </div>
              <span class="w-7 shrink-0 tabular-nums text-simActiveButton">
                {{ signedPercent(input.elevatorTrim) }}
              </span>
            </div>
            <div class="flex w-full items-center gap-2 text-[8px]">
              <span class="w-12 shrink-0 text-mutedText">AIL TRIM</span>
              <div
                ref="ailTrimRef"
                class="relative h-[14px] min-w-0 flex-1 touch-none cursor-ew-resize overflow-hidden border border-simElementBorder/75 bg-simInputBackground"
                @pointerdown="startAilTrimDrag"
              >
                <div class="absolute top-0 bottom-0 left-1/2 w-px bg-simActiveButton/60"></div>
                <div
                  class="absolute left-1/2 top-1/2 h-5 w-[8px] rounded-[1px] border border-secondary/40 bg-simActiveButton pointer-events-none"
                  :style="ailTrimStyle"
                ></div>
              </div>
              <span class="w-7 shrink-0 tabular-nums text-simActiveButton">
                {{ signedPercent(input.aileronTrim) }}
              </span>
            </div>
            <div class="flex w-full items-center gap-2 text-[8px]">
              <span class="w-12 shrink-0 text-mutedText">RUD TRIM</span>
              <div
                ref="rudTrimRef"
                class="relative h-[14px] min-w-0 flex-1 touch-none cursor-ew-resize overflow-hidden border border-simElementBorder/75 bg-simInputBackground"
                @pointerdown="startRudTrimDrag"
              >
                <div class="absolute top-0 bottom-0 left-1/2 w-px bg-simActiveButton/60"></div>
                <div
                  class="absolute left-1/2 top-1/2 h-5 w-[8px] rounded-[1px] border border-secondary/40 bg-simActiveButton pointer-events-none"
                  :style="rudTrimStyle"
                ></div>
              </div>
              <span class="w-7 shrink-0 tabular-nums text-simActiveButton">
                {{ signedPercent(input.rudderTrim) }}
              </span>
            </div>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onBeforeUnmount, watch, onMounted, type Ref } from 'vue'
import { sliderFromThrottle, sliderFromReadback, throttleFromSlider } from '../ThrottleControl'
import { describeB747Throttle, reverseIdleEntry, forwardIdleExit } from '../B747ThrottleDetents'
import { formatFlapPosition } from '../FlapPosition'

export interface JoystickInput {
  throttle: number
  reverseCommand?: number
  rudder: number
  elevator: number
  aileron: number
  elevatorTrim: number
  aileronTrim: number
  rudderTrim: number
  mixture?: number // 0 (lean) to 1 (rich)
  flaps: number
  gear: number
  /**
   * Boolean flight-model switches keyed by metadata id, for example
   * `parking_brake` or `engine_1_fuel_switch_state`. Only outgoing changes use
   * this channel; rendering reads the `switches` prop.
   */
  switches?: Record<string, boolean>
}

export type JoystickControlOption = { label: string; value: number }

/** One on/off switch, straight from the flight-model metadata. */
export interface JoystickSwitch {
  id: string
  label: string
  value: boolean
  /** Full name, used in the tooltip and the accessible label. */
  title: string
}

// --- Input Channel (Props) ---
const props = defineProps<{
  externalInputs?: JoystickInput
  actualFlaps?: number
  actualGear?: number
  combinedThrottle?: boolean
  flapOptions: JoystickControlOption[]
  gearOptions: JoystickControlOption[]
  parkingBrake?: JoystickSwitch
  fuelSwitches?: JoystickSwitch[]
  translucent?: boolean
}>()

// --- Output Channel (Emits) ---
const emit = defineEmits<{
  (e: 'input', value: Partial<JoystickInput>): void
}>()

// DOM Elements
const throttleBaseRef = ref<HTMLDivElement | null>(null)
const mixtureBaseRef = ref<HTMLDivElement | null>(null) // NEW
const rudderBaseRef = ref<HTMLDivElement | null>(null)
const rightBaseRef = ref<HTMLDivElement | null>(null)
const elevTrimRef = ref<HTMLDivElement | null>(null)
const ailTrimRef = ref<HTMLDivElement | null>(null)
const rudTrimRef = ref<HTMLDivElement | null>(null)
const joystickGridRef = ref<HTMLDivElement | null>(null)
const flightContentRef = ref<HTMLDivElement | null>(null)
const trimStackRef = ref<HTMLDivElement | null>(null)
const ailLabelRef = ref<HTMLSpanElement | null>(null)

// The stick is the one control that can give up a lot of room, so size it in
// pixels from the space the flight section actually has instead of letting it
// stretch and push the trim rows out of the panel.
const STICK_MIN = 48
const STICK_MAX = 200
const stickSize = ref(120)

// Unified component state matching JoystickInput interface
const input = reactive<JoystickInput>({
  throttle: 0,
  rudder: 0,
  elevator: 0,
  aileron: 0,
  elevatorTrim: 0,
  aileronTrim: 0,
  rudderTrim: 0,
  mixture: 1, // Default to full rich
  flaps: 0,
  gear: 0,
})

const percent = (value: number) => Math.round(value * 100)
const signedPercent = (value: number) => {
  const rounded = percent(value)
  return `${rounded > 0 ? '+' : ''}${rounded}`
}

// Actual flap feedback is in degrees; allow for the model's floating-point settling.
const flapsMoving = computed(
  () =>
    props.actualFlaps !== undefined &&
    Number.isFinite(props.actualFlaps) &&
    Math.abs(props.actualFlaps - input.flaps) > 0.1,
)

// The selected detent is the command; the wing reaches it gradually. Show the
// measured position so the pilot can see the travel instead of inferring it
// from the blinking detent.
const flapsReadout = computed(() => formatFlapPosition(props.actualFlaps))

const flapsReadoutTitle = computed(() =>
  flapsMoving.value ? 'Flaps moving — actual position' : 'Actual flaps position',
)

const gearMoving = computed(() => {
  // Selector: DOWN=0, UP=1, OFF=2. Actual extension: retracted=0, extended=1.
  // OFF removes the movement command, so it has no target to flash towards.
  if (
    props.gearOptions.length === 1 ||
    props.actualGear === undefined ||
    !Number.isFinite(props.actualGear) ||
    (input.gear !== 0 && input.gear !== 1)
  )
    return false
  return Math.abs(props.actualGear - (input.gear === 0 ? 1 : 0)) > 0.001
})

const throttleSliderPosition = computed(() => sliderFromThrottle(input.throttle))
// Map axis boundaries to the handle center, accounting for its 10px height.
const markerTop = (axis: number) => `calc(${(1 - axis) * 100}% + ${axis * 10 - 5}px)`
const throttleReadout = computed(() =>
  props.combinedThrottle
    ? describeB747Throttle(throttleSliderPosition.value)
    : `${percent(input.throttle)}%`,
)

// Position state for visual handles
const throttlePos = reactive({ y: 0 })
const mixturePos = reactive({ y: 0 }) // NEW
const rudderPos = reactive({ x: 0 })
const rightPos = reactive({ x: 0, y: 0 })
const elevTrimPos = reactive({ x: 0 })
const ailTrimPos = reactive({ x: 0 })
const rudTrimPos = reactive({ x: 0 })

// Active pointer IDs for drag handling
let activeThrottleId: number | null = null
let activeMixtureId: number | null = null // NEW
let activeRudderId: number | null = null
let activeRightId: number | null = null
let activeElevTrimId: number | null = null
let activeAilTrimId: number | null = null
let activeRudTrimId: number | null = null

// --- Handle Dimensions (MUST match CSS) ---
const HANDLE = {
  throttle: { height: 10 },
  mixture: { height: 10 }, // NEW - same as throttle
  rudder: { width: 8, height: 20 },
  trim: { width: 8, height: 20 },
  stick: { size: 10 },
}

// Computed Styles for handle positioning
const throttleStyle = computed(() => ({
  transform: 'translateX(-50%)',
  top: `${throttlePos.y}px`,
}))

const mixtureStyle = computed(() => ({
  // NEW
  transform: 'translateX(-50%)',
  top: `${mixturePos.y}px`,
}))

const rudderStyle = computed(() => ({
  transform: `translate(calc(-50% + ${rudderPos.x}px), -50%)`,
}))

const rightStickStyle = computed(() => ({
  transform: `translate(calc(-50% + ${rightPos.x}px), calc(-50% + ${rightPos.y}px))`,
}))

const elevTrimStyle = computed(() => ({
  transform: `translate(calc(-50% + ${elevTrimPos.x}px), -50%)`,
}))

const ailTrimStyle = computed(() => ({
  transform: `translate(calc(-50% + ${ailTrimPos.x}px), -50%)`,
}))

const rudTrimStyle = computed(() => ({
  transform: `translate(calc(-50% + ${rudTrimPos.x}px), -50%)`,
}))

// --- Dynamic Dimensions & Syncing ---
const syncPositionsFromControls = () => {
  // Throttle (vertical slider)
  if (activeThrottleId === null && throttleBaseRef.value) {
    const rect = throttleBaseRef.value.getBoundingClientRect()
    if (rect.height > 0) {
      const handleHeight = HANDLE.throttle.height
      const maxTravel = rect.height - handleHeight
      throttlePos.y = (1 - throttleSliderPosition.value) * maxTravel
    }
  }

  // Mixture (vertical slider)
  if (input.mixture !== undefined && activeMixtureId === null && mixtureBaseRef.value) {
    const rect = mixtureBaseRef.value.getBoundingClientRect()
    if (rect.height > 0) {
      const handleHeight = HANDLE.mixture.height
      const maxTravel = rect.height - handleHeight
      mixturePos.y = (1 - input.mixture!) * maxTravel
    }
  }

  // Yaw/Rudder (horizontal slider)
  if (activeRudderId === null && rudderBaseRef.value) {
    const rect = rudderBaseRef.value.getBoundingClientRect()
    if (rect.width > 0) {
      const handleWidth = HANDLE.rudder.width
      const maxTravel = (rect.width - handleWidth) / 2
      rudderPos.x = input.rudder * maxTravel
    }
  }

  // Right Stick (2D flight stick)
  if (activeRightId === null && rightBaseRef.value) {
    const rect = rightBaseRef.value.getBoundingClientRect()
    if (rect.width > 0 && rect.height > 0) {
      const maxTravelX = (rect.width - HANDLE.stick.size) / 2
      const maxTravelY = (rect.height - HANDLE.stick.size) / 2
      rightPos.x = input.aileron * maxTravelX
      rightPos.y = -input.elevator * maxTravelY
    }
  }

  // Trim controls helper (horizontal sliders)
  const syncTrim = (el: HTMLDivElement | null, value: number, pos: { x: number }) => {
    if (el) {
      const rect = el.getBoundingClientRect()
      if (rect.width > 0) {
        const handleWidth = HANDLE.trim.width
        const maxTravel = (rect.width - handleWidth) / 2
        pos.x = value * maxTravel
      }
    }
  }

  if (activeElevTrimId === null) syncTrim(elevTrimRef.value, input.elevatorTrim, elevTrimPos)
  if (activeAilTrimId === null) syncTrim(ailTrimRef.value, input.aileronTrim, ailTrimPos)
  if (activeRudTrimId === null) syncTrim(rudTrimRef.value, input.rudderTrim, rudTrimPos)
}

let resizeObserver: ResizeObserver | null = null

/**
 * Size the stick square from the room the flight section really has, so a short
 * panel scales the stick down instead of letting it overlap the trim rows.
 */
function updateStickSize() {
  const grid = joystickGridRef.value
  const content = flightContentRef.value
  const trim = trimStackRef.value
  if (!grid || !content || !trim) return

  const gridRect = grid.getBoundingClientRect()
  const contentRect = content.getBoundingClientRect()
  // Grid top to content top, unchanged by scrolling; 6 px is the section's
  // bottom padding. Below the stick grid sit the 4 px top padding, the 8 px
  // gap, the trim stack and the ELEV row (label + row gap).
  const contentAvailable = grid.clientHeight - (contentRect.top - gridRect.top + grid.scrollTop) - 6
  const availableHeight = contentAvailable - 4 - 8 - trim.offsetHeight - 12
  const ailWidth = ailLabelRef.value?.getBoundingClientRect().width ?? 0
  const availableWidth = content.clientWidth - ailWidth - 4
  const size = Math.floor(Math.min(availableHeight, availableWidth, STICK_MAX))
  stickSize.value = Math.max(STICK_MIN, size)
}

onMounted(() => {
  syncPositionsFromControls()
  updateStickSize()
  resizeObserver = new ResizeObserver(() => {
    updateStickSize()
    syncPositionsFromControls()
  })
  if (throttleBaseRef.value) resizeObserver.observe(throttleBaseRef.value)
  if (mixtureBaseRef.value) resizeObserver.observe(mixtureBaseRef.value) // NEW
  if (rudderBaseRef.value) resizeObserver.observe(rudderBaseRef.value)
  if (rightBaseRef.value) resizeObserver.observe(rightBaseRef.value)
  if (elevTrimRef.value) resizeObserver.observe(elevTrimRef.value)
  if (ailTrimRef.value) resizeObserver.observe(ailTrimRef.value)
  if (rudTrimRef.value) resizeObserver.observe(rudTrimRef.value)
  if (joystickGridRef.value) resizeObserver.observe(joystickGridRef.value)
  if (flightContentRef.value) resizeObserver.observe(flightContentRef.value)
  if (trimStackRef.value) resizeObserver.observe(trimStackRef.value)
  if (ailLabelRef.value) resizeObserver.observe(ailLabelRef.value)
})

// --- External Input Sync ---
watch(
  () => props.externalInputs,
  (newVal) => {
    if (!newVal) return
    input.throttle = props.combinedThrottle
      ? sliderFromReadback(newVal.throttle ?? 0, newVal.reverseCommand ?? 0)
      : Math.max(0, Math.min(1, newVal.throttle ?? 0))
    input.rudder = Math.max(-1, Math.min(1, newVal.rudder ?? 0))
    input.elevator = Math.max(-1, Math.min(1, newVal.elevator ?? 0))
    input.aileron = Math.max(-1, Math.min(1, newVal.aileron ?? 0))
    input.elevatorTrim = Math.max(-1, Math.min(1, newVal.elevatorTrim ?? 0))
    input.aileronTrim = Math.max(-1, Math.min(1, newVal.aileronTrim ?? 0))
    input.rudderTrim = Math.max(-1, Math.min(1, newVal.rudderTrim ?? 0))
    input.mixture =
      newVal.mixture !== undefined ? Math.max(0, Math.min(1, newVal.mixture)) : undefined
    input.flaps = newVal.flaps
    input.gear = newVal.gear
    syncPositionsFromControls()
  },
  { deep: true, flush: 'post', immediate: true },
)

const setFlaps = (value: number) => {
  input.flaps = value
  emit('input', { flaps: value })
}

const setGear = (value: number) => {
  if (props.gearOptions.length === 1) return
  input.gear = value
  emit('input', { gear: value })
}

// Switches render from the metadata list, so the panel does not decide which
// aircraft has a parking brake or how many engines it has.
const fuelOptions = computed(() => props.fuelSwitches ?? [])

const toggleSwitch = (item: JoystickSwitch) => {
  emit('input', { switches: { [item.id]: !item.value } })
}

// --- Throttle Logic ---
const setThrottleSlider = (position: number) => {
  // `throttle` is the one combined-axis readback and slider position. The
  // command values below select which WASM setter receives the movement.
  input.throttle = Math.max(0, Math.min(1, position))
  const changes = throttleFromSlider(position, props.combinedThrottle)
  emit('input', changes)
}

const onThrottleKeydown = (event: KeyboardEvent) => {
  const position = throttleSliderPosition.value
  const step = event.shiftKey ? 0.1 : 0.01
  const positions: Record<string, number> = {
    ArrowUp: position + step,
    ArrowRight: position + step,
    ArrowDown: position - step,
    ArrowLeft: position - step,
    Home: 0,
    End: 1,
  }
  if (!(event.key in positions)) return
  event.preventDefault()
  // Stop at the first detent crossed; further key presses traverse the idle valley.
  let next = positions[event.key]
  if (props.combinedThrottle && event.key.startsWith('Arrow')) {
    const boundaries =
      next > position ? [reverseIdleEntry, forwardIdleExit] : [forwardIdleExit, reverseIdleEntry]
    for (const boundary of boundaries) {
      if ((position - boundary) * (next - boundary) < -1e-12) {
        next = boundary
        break
      }
    }
  }
  setThrottleSlider(next)
  syncPositionsFromControls()
}

const handleThrottleMove = (event: PointerEvent) => {
  if (!throttleBaseRef.value) return
  const rect = throttleBaseRef.value.getBoundingClientRect()
  const handleHeight = HANDLE.throttle.height
  const maxTravel = rect.height - handleHeight
  if (maxTravel <= 0) return
  let y = event.clientY - rect.top - handleHeight / 2
  y = Math.max(0, Math.min(maxTravel, y))
  throttlePos.y = y
  setThrottleSlider(1 - y / maxTravel)
}

const startThrottleDrag = (e: PointerEvent) => {
  if (activeThrottleId !== null || !throttleBaseRef.value) return
  activeThrottleId = e.pointerId
  throttleBaseRef.value.setPointerCapture(e.pointerId)
  handleThrottleMove(e)
  throttleBaseRef.value.addEventListener('pointermove', onThrottleMove)
  throttleBaseRef.value.addEventListener('pointerup', onThrottleUp)
  throttleBaseRef.value.addEventListener('pointercancel', onThrottleUp)
}

const onThrottleMove = (e: PointerEvent) => {
  if (e.pointerId !== activeThrottleId || !throttleBaseRef.value) return
  handleThrottleMove(e)
}

const onThrottleUp = (e: PointerEvent) => {
  if (e.pointerId !== activeThrottleId || !throttleBaseRef.value) return
  throttleBaseRef.value.releasePointerCapture(e.pointerId)
  throttleBaseRef.value.removeEventListener('pointermove', onThrottleMove)
  throttleBaseRef.value.removeEventListener('pointerup', onThrottleUp)
  throttleBaseRef.value.removeEventListener('pointercancel', onThrottleUp)
  activeThrottleId = null
}

// --- Mixture Logic (NEW - mirrors throttle) ---
const handleMixtureMove = (event: PointerEvent) => {
  if (!mixtureBaseRef.value) return
  const rect = mixtureBaseRef.value.getBoundingClientRect()
  const handleHeight = HANDLE.mixture.height
  const maxTravel = rect.height - handleHeight
  let y = event.clientY - rect.top - handleHeight / 2
  y = Math.max(0, Math.min(maxTravel, y))
  mixturePos.y = y
  input.mixture = 1 - y / maxTravel
  emit('input', { mixture: input.mixture })
}

const startMixtureDrag = (e: PointerEvent) => {
  if (activeMixtureId !== null || !mixtureBaseRef.value) return
  activeMixtureId = e.pointerId
  mixtureBaseRef.value.setPointerCapture(e.pointerId)
  handleMixtureMove(e)
  mixtureBaseRef.value.addEventListener('pointermove', onMixtureMove)
  mixtureBaseRef.value.addEventListener('pointerup', onMixtureUp)
  mixtureBaseRef.value.addEventListener('pointercancel', onMixtureUp)
}

const onMixtureMove = (e: PointerEvent) => {
  if (e.pointerId !== activeMixtureId || !mixtureBaseRef.value) return
  handleMixtureMove(e)
}

const onMixtureUp = (e: PointerEvent) => {
  if (e.pointerId !== activeMixtureId || !mixtureBaseRef.value) return
  mixtureBaseRef.value.releasePointerCapture(e.pointerId)
  mixtureBaseRef.value.removeEventListener('pointermove', onMixtureMove)
  mixtureBaseRef.value.removeEventListener('pointerup', onMixtureUp)
  mixtureBaseRef.value.removeEventListener('pointercancel', onMixtureUp)
  activeMixtureId = null
}

// --- Yaw/Rudder Logic ---
const handleRudderMove = (event: PointerEvent) => {
  if (!rudderBaseRef.value) return
  const rect = rudderBaseRef.value.getBoundingClientRect()
  const centerX = rect.left + rect.width / 2
  const handleWidth = HANDLE.rudder.width
  const maxTravel = (rect.width - handleWidth) / 2
  let deltaX = event.clientX - centerX
  deltaX = Math.max(-maxTravel, Math.min(maxTravel, deltaX))
  rudderPos.x = deltaX
  input.rudder = deltaX / maxTravel
  emit('input', { rudder: input.rudder })
}

const startRudderDrag = (e: PointerEvent) => {
  if (activeRudderId !== null || !rudderBaseRef.value) return
  activeRudderId = e.pointerId
  rudderBaseRef.value.setPointerCapture(e.pointerId)
  handleRudderMove(e)
  rudderBaseRef.value.addEventListener('pointermove', onRudderMove)
  rudderBaseRef.value.addEventListener('pointerup', onRudderUp)
  rudderBaseRef.value.addEventListener('pointercancel', onRudderUp)
}

const onRudderMove = (e: PointerEvent) => {
  if (e.pointerId !== activeRudderId || !rudderBaseRef.value) return
  handleRudderMove(e)
}

const onRudderUp = (e: PointerEvent) => {
  if (e.pointerId !== activeRudderId || !rudderBaseRef.value) return
  rudderBaseRef.value.releasePointerCapture(e.pointerId)
  rudderBaseRef.value.removeEventListener('pointermove', onRudderMove)
  rudderBaseRef.value.removeEventListener('pointerup', onRudderUp)
  rudderBaseRef.value.removeEventListener('pointercancel', onRudderUp)
  activeRudderId = null
  rudderPos.x = 0
  input.rudder = 0
  emit('input', { rudder: 0 })
}

// --- Right Stick Logic (Elevator/Aileron) ---
const handleRightMove = (event: PointerEvent) => {
  if (!rightBaseRef.value) return
  const rect = rightBaseRef.value.getBoundingClientRect()
  const centerX = rect.left + rect.width / 2
  const centerY = rect.top + rect.height / 2
  const maxTravelX = (rect.width - HANDLE.stick.size) / 2
  const maxTravelY = (rect.height - HANDLE.stick.size) / 2
  let deltaX = event.clientX - centerX
  let deltaY = event.clientY - centerY
  deltaX = Math.max(-maxTravelX, Math.min(maxTravelX, deltaX))
  deltaY = Math.max(-maxTravelY, Math.min(maxTravelY, deltaY))
  rightPos.x = deltaX
  rightPos.y = deltaY
  input.aileron = deltaX / maxTravelX
  input.elevator = -deltaY / maxTravelY
  emit('input', { aileron: input.aileron, elevator: input.elevator })
}

const startRightDrag = (e: PointerEvent) => {
  if (activeRightId !== null || !rightBaseRef.value) return
  activeRightId = e.pointerId
  rightBaseRef.value.setPointerCapture(e.pointerId)
  handleRightMove(e)
  rightBaseRef.value.addEventListener('pointermove', onRightMove)
  rightBaseRef.value.addEventListener('pointerup', onRightUp)
  rightBaseRef.value.addEventListener('pointercancel', onRightUp)
}

const onRightMove = (e: PointerEvent) => {
  if (e.pointerId !== activeRightId || !rightBaseRef.value) return
  handleRightMove(e)
}

const onRightUp = (e: PointerEvent) => {
  if (e.pointerId !== activeRightId || !rightBaseRef.value) return
  rightBaseRef.value.releasePointerCapture(e.pointerId)
  rightBaseRef.value.removeEventListener('pointermove', onRightMove)
  rightBaseRef.value.removeEventListener('pointerup', onRightUp)
  rightBaseRef.value.removeEventListener('pointercancel', onRightUp)
  activeRightId = null
  rightPos.x = 0
  rightPos.y = 0
  input.elevator = 0
  input.aileron = 0
  emit('input', { aileron: 0, elevator: 0 })
}

// --- Trim Control Logic (generic factory) ---
const createTrimHandlers = (
  elRef: Ref<HTMLDivElement | null>,
  pos: { x: number },
  key: keyof Pick<JoystickInput, 'elevatorTrim' | 'aileronTrim' | 'rudderTrim'>,
  activeIdRef: { current: number | null },
) => {
  const handleMove = (event: PointerEvent) => {
    if (!elRef.value) return
    const rect = elRef.value.getBoundingClientRect()
    const centerX = rect.left + rect.width / 2
    const handleWidth = HANDLE.trim.width
    const maxTravel = (rect.width - handleWidth) / 2
    let deltaX = event.clientX - centerX
    deltaX = Math.max(-maxTravel, Math.min(maxTravel, deltaX))
    pos.x = deltaX
    input[key] = deltaX / maxTravel
    emit('input', { [key]: input[key] })
  }

  const startDrag = (e: PointerEvent) => {
    if (activeIdRef.current !== null || !elRef.value) return
    activeIdRef.current = e.pointerId
    elRef.value.setPointerCapture(e.pointerId)
    handleMove(e)
    elRef.value.addEventListener('pointermove', onMove)
    elRef.value.addEventListener('pointerup', onUp)
    elRef.value.addEventListener('pointercancel', onUp)
  }

  const onMove = (e: PointerEvent) => {
    if (e.pointerId !== activeIdRef.current || !elRef.value) return
    handleMove(e)
  }

  const onUp = (e: PointerEvent) => {
    if (e.pointerId !== activeIdRef.current || !elRef.value) return
    elRef.value.releasePointerCapture(e.pointerId)
    elRef.value.removeEventListener('pointermove', onMove)
    elRef.value.removeEventListener('pointerup', onUp)
    elRef.value.removeEventListener('pointercancel', onUp)
    activeIdRef.current = null
  }

  return { startDrag, onMove, onUp }
}

// Elevator Trim handlers
const elevTrimActiveRef = { current: activeElevTrimId }
const {
  startDrag: startElevTrimDrag,
  onMove: onElevTrimMove,
  onUp: onElevTrimUp,
} = createTrimHandlers(elevTrimRef, elevTrimPos, 'elevatorTrim', elevTrimActiveRef)
watch(
  () => elevTrimActiveRef.current,
  (val) => {
    activeElevTrimId = val
  },
)

// Aileron Trim handlers
const ailTrimActiveRef = { current: activeAilTrimId }
const {
  startDrag: startAilTrimDrag,
  onMove: onAilTrimMove,
  onUp: onAilTrimUp,
} = createTrimHandlers(ailTrimRef, ailTrimPos, 'aileronTrim', ailTrimActiveRef)
watch(
  () => ailTrimActiveRef.current,
  (val) => {
    activeAilTrimId = val
  },
)

// Rudder Trim handlers
const rudTrimActiveRef = { current: activeRudTrimId }
const {
  startDrag: startRudTrimDrag,
  onMove: onRudTrimMove,
  onUp: onRudTrimUp,
} = createTrimHandlers(rudTrimRef, rudTrimPos, 'rudderTrim', rudTrimActiveRef)
watch(
  () => rudTrimActiveRef.current,
  (val) => {
    activeRudTrimId = val
  },
)

// Cleanup on unmount
onBeforeUnmount(() => {
  if (resizeObserver) resizeObserver.disconnect()
  const cleanup = (ref: HTMLDivElement | null, move: any, up: any) => {
    if (ref) {
      ref.removeEventListener('pointermove', move)
      ref.removeEventListener('pointerup', up)
      ref.removeEventListener('pointercancel', up)
    }
  }
  cleanup(throttleBaseRef.value, onThrottleMove, onThrottleUp)
  cleanup(mixtureBaseRef.value, onMixtureMove, onMixtureUp) // NEW
  cleanup(rudderBaseRef.value, onRudderMove, onRudderUp)
  cleanup(rightBaseRef.value, onRightMove, onRightUp)
  cleanup(elevTrimRef.value, onElevTrimMove, onElevTrimUp)
  cleanup(ailTrimRef.value, onAilTrimMove, onAilTrimUp)
  cleanup(rudTrimRef.value, onRudTrimMove, onRudTrimUp)
})
</script>

<style scoped>
.joystick-surface {
  background-color: rgb(var(--color-simBackground));
}

.joystick-section {
  background-color: rgb(var(--color-panelContentBackground));
}

.joystick-grid {
  background-color: rgb(var(--color-simElementBorder) / 0.45);
}

.joystick-surface[data-translucent='true'],
.joystick-surface[data-translucent='true'] .joystick-section,
.joystick-surface[data-translucent='true'] .joystick-grid {
  background-color: transparent;
}

.throttle-idle-band {
  border-block: 1px solid rgb(var(--color-simActiveButton));
  background: rgb(var(--color-secondary) / 0.12);
}

.control-moving {
  animation: control-travel 0.9s ease-in-out infinite;
}

@keyframes control-travel {
  0%,
  100% {
    border-color: rgb(var(--color-simActiveButton));
  }
  50% {
    border-color: rgb(var(--color-simActiveButton) / 0.15);
  }
}

@media (prefers-reduced-motion: reduce) {
  .control-moving {
    animation: none;
    border-style: dashed;
  }
}
</style>
