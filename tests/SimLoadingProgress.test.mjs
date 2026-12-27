import assert from 'node:assert/strict'
import test from 'node:test'
import { ref } from 'vue'
import { componentScript, declarations, evaluate } from './helpers/vue-script.mjs'

const sim = componentScript('Sim')

function loadingApi() {
  return evaluate(
    `${declarations(sim, [
      'loadingStatus',
      'loadingProgress',
      'loadingDownloadedBytes',
      'loadingTotalBytes',
      'updateLoadingStatus',
    ])}
     return {
       loadingStatus,
       loadingProgress,
       loadingDownloadedBytes,
       loadingTotalBytes,
       updateLoadingStatus,
     }`,
    { ref },
  )
}

test('loading progress reports normal asset downloads', () => {
  const api = loadingApi()
  api.updateLoadingStatus('Downloading data... (500/1000)')

  assert.equal(api.loadingStatus.value, 'Downloading assets')
  assert.equal(api.loadingProgress.value, 50)
  assert.equal(api.loadingDownloadedBytes.value, 500)
  assert.equal(api.loadingTotalBytes.value, 1000)
})

test('loading progress clamps compressed asset downloads and hides bogus totals', () => {
  const api = loadingApi()
  api.updateLoadingStatus('Downloading data... (24400000/18300000)')

  assert.equal(api.loadingProgress.value, 100)
  assert.equal(api.loadingDownloadedBytes.value, 24400000)
  assert.equal(api.loadingTotalBytes.value, null)
})

test('loading progress stays indeterminate without a valid total', () => {
  const api = loadingApi()
  api.updateLoadingStatus('Downloading data... (500/0)')

  assert.equal(api.loadingProgress.value, null)
  assert.equal(api.loadingDownloadedBytes.value, 500)
  assert.equal(api.loadingTotalBytes.value, null)
})
