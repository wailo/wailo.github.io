import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const source = readFileSync(new URL('../src/components/Sim.vue', import.meta.url), 'utf8')

// A lesson run lives in the editor component. Switching layout used to unmount the
// instructor panel's editor (or the pilot drawer's), and unmounting cancels the run:
// the demo froze at the take-off while the aircraft kept flying. The surface is now
// mounted once and teleported between layout hosts, which keeps the instance alive.
test('the lesson surface is mounted once and teleported between layouts', () => {
  const surfaces = source.match(/<LearningModulesSurface/g) ?? []
  assert.equal(
    surfaces.length,
    1,
    'one lesson surface: a second copy would be destroyed by the next layout change',
  )

  const portal = source.indexOf('<SurfacePortal surface="learningmodules">')
  assert.ok(portal >= 0, 'the surface must live in a stable surface portal')
  assert.ok(
    source.indexOf('<LearningModulesSurface') > portal,
    'the surface must be inside the portal, not rendered per layout',
  )
})

test('each layout provides a host for the lesson surface', () => {
  assert.match(
    source,
    /<template #learningmodules>[\s\S]*?<SurfaceHost surface="learningmodules"[\s\S]*?<\/template>/,
    'the instructor panel must expose a host for the teleported surface',
  )
  assert.match(
    source,
    /<template #stage>[\s\S]*?surface="learningmodules"[\s\S]*?<\/template>/,
    'the pilot stage must expose a host for the same surface',
  )
})
