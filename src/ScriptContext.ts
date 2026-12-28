// ==============================
// 1. TYPES (Single Source of Truth)
// ==============================

import {
  ExtendedMainModule,
  SimulationProperties,
  repositionWithAutopilot,
  notifyUser,
} from './core'

import { LayoutTypes } from '../src/wasm/siminterface.ts'
import { isLessonCancelled } from './LessonCancellation'
import type {
  b747SimProps,
  c172SimProps,
  graphicsSimProps,
} from './wasm/generated/flightsimulator_exec_meta'

export interface WaitForUserOptions {
  title: string
  message?: string
  buttonLabel?: string
  replace?: boolean
}

export interface QuestionChoice {
  id: string
  label: string
}

interface BaseQuestionOptions {
  id?: string
  title: string
  question: string
  replace?: boolean
}

export interface MultipleChoiceQuestionOptions extends BaseQuestionOptions {
  type: 'multiple-choice'
  /** Practice retries until correct; assessment accepts the first submitted choice. */
  mode?: 'practice' | 'assessment'
  choices: QuestionChoice[]
  correctAnswer?: string
  correctFeedback?: string
  incorrectFeedback?: string
}

export interface EssayQuestionOptions extends BaseQuestionOptions {
  type: 'essay'
  placeholder?: string
  submitLabel?: string
}

export type AskQuestionOptions = MultipleChoiceQuestionOptions | EssayQuestionOptions

export type PilotAttention = 'console' | 'plots' | 'instruments'

export interface PilotViewOptions {
  console?: boolean
  plots?: boolean
  autopilot?: boolean
  nav?: boolean
  radio?: boolean
  airport?: boolean
  controls?: boolean
  joystick?: boolean
  classroom?: boolean
  lessons?: boolean
  airflow?: boolean
  whiteboard?: boolean
  attention?: PilotAttention | null
}

export interface QuestionResult {
  questionId?: string
  type: AskQuestionOptions['type']
  answer: string
  correct?: boolean
  attempts: number
  elapsedMs: number
  cancelled?: boolean
}

/** JSON-compatible evidence; use explicit units in measurement names. */
export interface CheckpointData {
  [key: string]: unknown
}

/** Script-owned score and threshold, not an independently verified assessment. */
export interface AssessmentSubmission {
  score: number
  maxScore: number
  passingScore: number
}

export interface LessonAIRequest {
  purpose: 'debrief'
  evidence: CheckpointData
  /** Includes queueing and instructor review; defaults to five minutes. */
  timeoutMs?: number
}

export type LessonAIResponse =
  | { status: 'completed'; message: string }
  | { status: 'unavailable' | 'timeout' | 'cancelled' | 'failed' | 'dismissed'; reason: string }

export type B747SimProps = b747SimProps
export type C172SimProps = c172SimProps
export type GraphicsSimProps = graphicsSimProps
export type ActiveFlightModelSimProps = B747SimProps | C172SimProps
export type FlightModelSimProps = B747SimProps & C172SimProps
export type ScriptSimProps = ActiveFlightModelSimProps | FlightModelSimProps | GraphicsSimProps

export interface ScriptContext<TProps extends ScriptSimProps = FlightModelSimProps> {
  controls: ExtendedMainModule
  props: TProps
  repositionWithAutopilot: typeof repositionWithAutopilot
  waitFor: (ms: number) => Promise<void>
  waitForCondition: (
    condition: () => boolean,
    confirmationMs?: number,
    pollIntervalMs?: number,
    hardTimeoutMs?: number | null,
    throwOnTimeout?: boolean,
  ) => Promise<boolean>

  notifyUser: typeof notifyUser
  /** Pause lesson progression until the user acknowledges the prompt. */
  waitForUser: (options: WaitForUserOptions) => Promise<void>
  /** Ask a multiple-choice or essay question and return the submitted result. */
  askQuestion: (options: AskQuestionOptions) => Promise<QuestionResult>
  dataView: (prop: SimulationProperties, state: boolean) => void
  plotView: (prop: SimulationProperties | SimulationProperties[], state: boolean) => void
  dataDisplayReset: () => void
  /** Control Pilot workspace visibility and direct the pilot's attention. */
  setPilotView: (view: PilotViewOptions) => void
  setLayout: (mode: LayoutTypes) => void
  layoutTypes: typeof LayoutTypes
  setVisuals: (state: boolean) => void
  setMap: (state: boolean) => void
  setTheme: (dark: boolean) => void
  setTab: {
    (panelId: 'cockpit', tabName: 'Cockpit' | 'Keyboard-Commands'): void
    (panelId: 'realtime', tabName: 'Flight-Data' | 'Airflow'): void
    (panelId: 'simulation', tabName: 'Simulation'): void
    (panelId: 'learning-modules', tabName: 'Learning-Modules'): void
    (panelId: 'autopilot', tabName: 'Autopilot'): void
    (panelId: 'nav', tabName: 'Nav'): void
    (panelId: 'radio', tabName: 'Radio'): void
    (panelId: 'flight-model', tabName: 'Controls' | 'Joystick' | 'Airport' | 'Reposition'): void
    (panelId: 'classroom', tabName: 'Classroom'): void
    (panelId: 'prompt', tabName: 'Console' | 'whiteboard'): void
  }
  resetPanels: () => void
  checkPoint: (content: string, data?: CheckpointData) => void
  /** Submit once per run. The backend finalizes the outcome only on successful completion. */
  assessment: { submit: (result: AssessmentSubmission) => void }
  ai: { request: (request: LessonAIRequest) => Promise<LessonAIResponse> }
  metrics: any[]
}

// ==============================
// 2. CONTEXT FACTORY (ONLY PLACE YOU UPDATE)
// ==============================

export function createScriptContext<TProps extends ScriptSimProps>(
  deps: Omit<ScriptContext<TProps>, 'assessment'>,
): ScriptContext<TProps> {
  let assessmentSubmitted = false
  return {
    controls: deps.controls,
    props: deps.props,
    repositionWithAutopilot: deps.repositionWithAutopilot,
    waitFor: deps.waitFor,
    waitForCondition: deps.waitForCondition,
    notifyUser: deps.notifyUser,
    waitForUser: deps.waitForUser,
    askQuestion: deps.askQuestion,
    dataView: deps.dataView,
    plotView: deps.plotView,
    dataDisplayReset: deps.dataDisplayReset,
    setPilotView: deps.setPilotView,
    checkPoint: deps.checkPoint,
    assessment: {
      submit(result) {
        const { score, maxScore, passingScore } = result
        if (
          ![score, maxScore, passingScore].every(Number.isFinite) ||
          maxScore <= 0 ||
          score < 0 ||
          score > maxScore ||
          passingScore < 0 ||
          passingScore > maxScore
        )
          throw new Error('Invalid assessment score or threshold')
        if (assessmentSubmitted) throw new Error('Assessment already submitted for this run')
        deps.checkPoint(
          `Assessment submitted: ${score}/${maxScore} · Pass mark ${passingScore}/${maxScore}`,
          {
            assessment: { score, maxScore, passingScore },
          },
        )
        assessmentSubmitted = true
      },
    },
    ai: deps.ai,
    setLayout: deps.setLayout,
    layoutTypes: LayoutTypes,
    setVisuals: deps.setVisuals,
    setMap: deps.setMap,
    setTheme: deps.setTheme,
    setTab: deps.setTab,
    resetPanels: deps.resetPanels,
    metrics: deps.metrics,
  }
}

// ==============================
// 3. SCRIPT RUNNER
// ==============================

export type UserScript<TProps extends ScriptSimProps = FlightModelSimProps> = (
  ctx: ScriptContext<TProps>,
) => Promise<void>

export async function runUserScript<TProps extends ScriptSimProps>(
  script: UserScript<TProps>,
  ctx: ScriptContext<TProps>,
) {
  try {
    await script(ctx)
  } catch (err) {
    // A replaced or stopped run unwinds through this path; it is not a script bug.
    if (isLessonCancelled(err)) throw err
    console.error('Script execution failed:', err)
    // Reporting must not mask the original failure, and the run may be cancelled
    // while the notification is still in flight.
    await ctx.notifyUser('Script Error', String(err)).catch(() => {})
    throw err
  }
}

// ==============================
// 4. OPTIONAL: FRIENDLIER API WRAPPER
// ==============================

// export class ScriptAPI {
//   constructor(private ctx: ScriptContext) {}

//   wait(ms: number) {
//     return this.ctx.waitFor(ms);
//   }

//   waitUntil(condition: () => boolean) {
//     return this.ctx.waitForCondition(condition);
//   }

//   notify(title: string, body?: string) {
//     this.ctx.notifyUser(title, body);
//   }

//   reposition(
//     flightModel: FlightModelInstance,
//     altitude: number,
//     speed: number,
//     heading: number,
//     timeout: number,
//   ) {
//     return this.ctx.repositionWithAutopilot(
//       ,
//       altitude,
//       speed,
//       heading,
//       timeout,
//     );
//   }

//   checkpoint(label: string) {
//     this.ctx.checkPoint(label);
//   }
// }

// ==============================
// 5. USER SCRIPT TEMPLATE (STATIC - NEVER UPDATE)
// ==============================

// export const exampleUserScript: UserScript = async (ctx) => {
//   // Option A: direct usage
//   await ctx.waitFor(1000);
//   ctx.notifyUser("Script started");

//   // Option B: nicer wrapper
//   const api = new ScriptAPI(ctx);

//   await api.wait(500);
//   api.notify("Using API wrapper");

//   // Example autopilot call
//   api.reposition({} as any, 10000, 250, 180, 5000);

//   api.checkpoint("Reached reposition step");
// };

// ==============================
// 6. ENGINE ENTRY (HOW YOU RUN IT)
// ==============================

// async function engineMain() {
//   // ⚠️ Replace these with real implementations
//   const deps = {
//     controls: {} as ExtendedMainModule,
//     simProps: {},

//     repositionWithAutopilot:
//       (() => {}) as ScriptContext["repositionWithAutopilot"],

//     waitFor: (ms: number) => new Promise<void>((res) => setTimeout(res, ms)),

//     waitForCondition: async () => true,

//     notifyUser: (title: string, body?: string, timeOut? : number) =>
//       console.log("NOTIFY:", title, body, timeOut),

//     dataView: () => {},
//     plotView: () => {},
//     dataDisplayReset: () => {},

//     checkPoint: (msg: string) => console.log("CHECKPOINT:", msg),
//     metrics: [],
//   };

//   const ctx = createScriptContext(deps);

//   await runUserScript(exampleUserScript, ctx);
// }

// Uncomment to test locally
// engineMain();
