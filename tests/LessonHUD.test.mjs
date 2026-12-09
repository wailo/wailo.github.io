import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const read = (path) => readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8')

const hud = read('components/MissionHUD.vue')
const sim = read('components/Sim.vue')
const editor = read('components/Editor.vue')
const surface = read('components/LearningModulesSurface.vue')

// While a lesson runs the pilot should not have to reopen the Lessons panel to
// stop or replay it. The lower bar carries the run state and the lesson name.
test('the lower bar puts run and stop before the console preview', () => {
  const cluster = hud.indexOf('mission-hud__lesson"')
  const consolePreview = hud.indexOf('mission-hud__console"')
  assert.ok(cluster >= 0, 'the lesson cluster must exist')
  assert.ok(consolePreview > cluster, 'the cluster sits at the far left of the bar')

  assert.match(hud, /v-if="lessonState !== 'idle'"/, 'the cluster hides when no lesson has run')
  assert.match(hud, /emit\('run-lesson'\)/)
  assert.match(hud, /emit\('stop-lesson'\)/)
  assert.match(hud, /:disabled="lessonState === 'running'"/, 'run is idle only while stopped')
  assert.match(hud, /:disabled="lessonState !== 'running'"/, 'stop is idle only while running')
  assert.match(hud, /Run \$\{lessonLabel\}/)
  assert.match(hud, /Stop \$\{lessonLabel\}/)
  assert.match(hud, /mission-hud__lesson-title/, 'the run title is shown, truncating in CSS')
})

test('the lesson cluster keeps the deck and stage divider unique', () => {
  assert.equal(
    (hud.match(/class="mission-hud__divider"/g) ?? []).length,
    1,
    'the deck/stage divider stays the only mission-hud__divider',
  )
  assert.match(hud, /mission-hud__lesson-sep/, 'the lesson cluster uses its own separator')
})

test('the simulator mirrors the shared run store into the lower bar', () => {
  assert.match(sim, /import \{ useLessonRun \} from '\.\.\/useLessonRun'/)
  assert.match(sim, /const lessonRun = useLessonRun\(\)/)
  assert.match(sim, /:lesson-title="hudLessonTitle"/)
  assert.match(sim, /:lesson-state="hudLessonState"/)
  assert.match(sim, /@run-lesson="runHudLesson"/)
  assert.match(sim, /@stop-lesson="stopHudLesson"/)

  assert.match(sim, /editorComponentRef\.value\?\.run\(\)/)
  assert.match(sim, /editorComponentRef\.value\?\.reset\(\)/)
  assert.match(
    sim,
    /status === 'IDLE'\s*\?\s*'idle'\s*:\s*\(status\.toLowerCase\(\)/,
    'run states map directly onto the HUD states',
  )
})

test('the editor exposes the selected lesson and a run command', () => {
  assert.match(editor, /run: \(\) => runSelectedLesson\(\)/)
  assert.match(editor, /lessonTitle: ModuleTitle/)
  assert.match(surface, /const run = \(\) => editorRef\.value\?\.run\(\)/)
  assert.match(
    surface,
    /const lessonTitle = computed\(\(\) => editorRef\.value\?\.lessonTitle \?\? ''\)/,
  )
  assert.match(surface, /defineExpose\(\{ reset, executeExternalCode, run, lessonTitle \}\)/)
})
