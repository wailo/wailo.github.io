import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const read = (path) => readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8')

const sim = read('components/Sim.vue')
const layout = read('components/ResizableSimLayout.vue')
const hud = read('components/MissionHUD.vue')

const STAGE_MEMBERS = [
  'controls',
  'joystick',
  'airport',
  'classroom',
  'lessons',
  'airflow',
  'whiteboard',
]

test('the stage holds two panels and evicts the oldest', () => {
  assert.match(sim, /const STAGE_CAPACITY = 2\b/)

  const open = sim.slice(sim.indexOf('const openStagePanel'), sim.indexOf('const closeStagePanel'))
  assert.match(
    open,
    /openStage\.value\.length >= STAGE_CAPACITY\)\s*openStage\.value\.shift\(\)/,
    'opening into a full stage must remove the oldest entry',
  )
  assert.match(open, /openStage\.value\.push\(panel\)/, 'the new panel is appended after eviction')
})

test('every stage member has one shared panel slot', () => {
  for (const member of STAGE_MEMBERS) {
    assert.match(
      sim,
      new RegExp(`type StagePanel =[\\s\\S]*?'${member}'`),
      `${member} must be a stage member`,
    )
  }

  assert.match(
    sim,
    /<template #stage>[\s\S]*?v-for="panelId in openStage"[\s\S]*?<\/template>/,
    'the stage renders its open panels in one loop',
  )
  assert.match(
    sim,
    /v-for="panelId in openStage"[\s\S]*?<\/div>\s*<\/div>\s*<\/template>/,
    'the open panels share one flex row',
  )
})

test('the cockpit keeps full width with no stage panel, then halves', () => {
  assert.match(
    layout,
    /layout === 'pilot' && props\.stageCount > 0 \? '50%' : '100%'/,
    'the cockpit pane must be full width only when the stage is empty',
  )
  assert.match(
    layout,
    /props\.stageCount > 1[\s\S]*?position: 'absolute'[\s\S]*?inset: '0'/,
    'two stage panels must span the whole cockpit row',
  )
  assert.match(
    layout,
    /props\.stageCount > 1[\s\S]*?: \{ width: '50%' \}/,
    'one stage panel must take half of the cockpit row',
  )
})

test('layout switches keep the cockpit canvas mounted', () => {
  assert.doesNotMatch(
    layout,
    /v-if="layout === 'pilot' && panel\.id === 'cockpit'"/,
    'the cockpit branch must not depend on the active layout',
  )
  assert.match(
    layout,
    /v-if="panel\.id === 'cockpit'"/,
    'the cockpit branch is selected by panel id only',
  )

  const cockpitBranch = layout.slice(
    layout.indexOf(`v-if="panel.id === 'cockpit'"`),
    layout.indexOf(`<slot v-else :name="panel.id"></slot>`),
  )
  const cockpitSlot = cockpitBranch.indexOf('<slot name="cockpit"></slot>')
  const stageBranch = cockpitBranch.indexOf(`v-if="layout === 'pilot'"`)
  assert.ok(cockpitSlot >= 0, 'the cockpit slot lives in the stable branch')
  assert.ok(
    stageBranch > cockpitSlot,
    'the stage branch must sit beside the cockpit slot, not wrap it',
  )
  assert.match(
    cockpitBranch,
    /<slot name="stage"><\/slot>/,
    'the stage slot stays in the same cockpit wrapper',
  )
})

test('the HUD separates the deck and stage clusters with a vertical divider', () => {
  assert.equal(
    (hud.match(/class="mission-hud__divider"/g) ?? []).length,
    1,
    'one vertical separator between the deck and stage buttons',
  )
  assert.doesNotMatch(hud, />\s*(DECK|STAGE[^<]*)\s*</, 'no DECK or STAGE text labels')
  assert.doesNotMatch(hud, /stageCount|stageCapacity/, 'no stage occupancy counter')
})

test('a signed-out pilot session starts with the classroom drawer open', () => {
  assert.match(
    sim,
    /const openStage = ref<StagePanel\[\]>\(pb\.authStore\.isValid \? \[\] : \['classroom'\]\)/,
    'the sign-in drawer must open by itself for guests, and stay closed for signed-in users',
  )
})

test('setTab opens stage panels instead of tabs for overlay surfaces', () => {
  assert.match(sim, /tabName === 'Airflow'\)\s*\{\s*openStagePanel\('airflow'\)/)
  assert.match(sim, /tabName === 'whiteboard'\)\s*\{\s*openStagePanel\('whiteboard'\)/)
  assert.match(
    sim,
    /tabName === 'Controls' \|\| tabName === 'Joystick' \|\| tabName === 'Airport'[\s\S]*?openStagePanel\(/,
  )
})
