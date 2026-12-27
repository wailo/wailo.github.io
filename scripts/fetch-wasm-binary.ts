import { createHash } from 'node:crypto'
import {
  createWriteStream,
  mkdirSync,
  existsSync,
  renameSync,
  unlinkSync,
  readFileSync,
} from 'node:fs'
import https from 'node:https'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { pipeline } from 'node:stream/promises'
import { loadEnvFile } from 'node:process'

import pkg from '../package.json' with { type: 'json' }

// Automatically looks for a file named '.env' in the current directory
try {
  loadEnvFile()
} catch (e) {
  console.warn('.env file not found, skipping local load.')
}

// Resolve __dirname for ES Modules (tsx)
const __dirname = dirname(fileURLToPath(import.meta.url))

// Configuration - Use env vars for CI/CD security
const GITHUB_TOKEN = process.env.ACCESS_TOKEN || ''
const OWNER = 'wailo'
const REPO = 'Compact-Flight-Simulator'
const TAG = pkg.wasmTag // You can also use 'latest'

// Hardcoded files and destinations
const ASSETS = [
  {
    name: 'flightsimulator_exec.d.ts',
    dest: 'src/wasm/generated',
  },
  {
    name: 'flightsimulator_exec.js',
    dest: 'src/wasm/generated',
  },
  {
    name: 'flightsimulator_exec_meta.ts',
    dest: 'src/wasm/generated',
  },
  {
    name: 'flightsimulator_exec.wasm',
    dest: 'public',
  },
  {
    name: 'flightsimulator_exec.data',
    dest: 'public',
  },
]

// Emscripten dynamic-link builds publish side modules such as
// `libalut.so.0.1.0`; browsers fetch those alongside the main wasm binary.
const SIDE_MODULE_PATTERN = /\.so(?:\.\d+)*$/
const SIDE_MODULE_REFERENCE_PATTERN = /\b[A-Za-z0-9_+-]+\.so(?:\.\d+)*(?![A-Za-z0-9_.])/g

interface ReleaseAsset {
  id: number
  name: string
  digest: string
}

interface DownloadAsset {
  asset: ReleaseAsset
  dest: string
  filename: string
}

async function fetchReleaseAssets(): Promise<ReleaseAsset[]> {
  const url = `https://api.github.com/repos/${OWNER}/${REPO}/releases/tags/${TAG}`

  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${GITHUB_TOKEN}`,
      'User-Agent': 'CI-Script',
    },
  })

  if (!res.ok) {
    throw new Error(`Failed to fetch release: ${res.status} ${res.statusText}`)
  }

  const release = await res.json()
  return release.assets
}

function findSideModuleAsset(
  name: string,
  releaseAssets: ReleaseAsset[],
): ReleaseAsset | undefined {
  const candidates = releaseAssets.filter(
    (asset) =>
      SIDE_MODULE_PATTERN.test(asset.name) &&
      (asset.name === name ||
        asset.name.startsWith(`${name}.`) ||
        name.startsWith(`${asset.name}.`)),
  )
  return candidates.find((asset) => asset.name === name) ?? candidates[0]
}

function referencedSideModules(generatedJs: string): string[] {
  return [...new Set(generatedJs.match(SIDE_MODULE_REFERENCE_PATTERN) ?? [])]
}

function downloadAssetById(assetId: number): Promise<import('http').IncomingMessage> {
  return new Promise((resolve, reject) => {
    const request = (url: string, withAuth: boolean) => {
      https
        .get(
          url,
          {
            headers: {
              ...(withAuth && {
                Authorization: `Bearer ${GITHUB_TOKEN.trim()}`,
              }),
              ...(withAuth && { Accept: 'application/octet-stream' }),
              'User-Agent': 'CI-Script',
            },
          },
          (res) => {
            const { statusCode, headers } = res

            // 🔁 Handle redirect
            if (statusCode && [301, 302, 303, 307, 308].includes(statusCode)) {
              const location = headers.location
              if (!location) {
                reject(new Error('Redirect without location header'))
                return
              }

              // IMPORTANT: drop auth after redirect (S3 URL)
              request(location, false)
              return
            }

            if (statusCode !== 200) {
              let errorBody = ''
              res.on('data', (chunk) => (errorBody += chunk))
              res.on('end', () => {
                reject(
                  new Error(`Download failed (${statusCode}): ${errorBody || res.statusMessage}`),
                )
              })
              return
            }

            resolve(res)
          },
        )
        .on('error', reject)
    }

    const initialUrl = `https://api.github.com/repos/${OWNER}/${REPO}/releases/assets/${assetId}`

    request(initialUrl, true)
  })
}

async function downloadAsset({ asset, dest, filename }: DownloadAsset) {
  console.log(`⬇️ Downloading ${asset.name}...`)

  const tempPath = join(__dirname, `temp_${asset.name}`)
  const response = await downloadAssetById(asset.id)

  if (response.statusCode !== 200) {
    throw new Error(
      `Failed to download ${asset.name}. Error: ${response.statusCode} ${response.statusMessage}`,
    )
  }

  await pipeline(response, createWriteStream(tempPath))

  // Verify Hash
  const actualHash = createHash('sha256').update(readFileSync(tempPath)).digest('hex')

  if (actualHash !== asset.digest.split(':')[1]) {
    unlinkSync(tempPath)
    throw new Error(`Hash mismatch for ${asset.name}!`)
  }

  if (!existsSync(dest)) {
    mkdirSync(dest, { recursive: true })
  }

  renameSync(tempPath, join(dest, filename))
  console.log(`✅ ${filename} verified and moved to ${dest}`)
}

async function run() {
  if (!GITHUB_TOKEN) {
    throw new Error('GITHUB_TOKEN environment variable is required')
  }

  const releaseAssets = await fetchReleaseAssets()
  const assetsByName = new Map(releaseAssets.map((asset) => [asset.name, asset]))

  for (const asset of ASSETS) {
    console.log(`🔍 Resolving ID for ${asset.name}...`)
    const releaseAsset = assetsByName.get(asset.name)
    if (!releaseAsset) {
      throw new Error(`Asset not found: ${asset.name}`)
    }
    await downloadAsset({ asset: releaseAsset, dest: asset.dest, filename: asset.name })
  }

  const downloads = new Map<string, DownloadAsset>()
  for (const asset of releaseAssets) {
    if (!SIDE_MODULE_PATTERN.test(asset.name)) continue
    downloads.set(asset.name, { asset, dest: 'public', filename: asset.name })
  }

  const generatedJs = readFileSync(
    join(__dirname, '../src/wasm/generated/flightsimulator_exec.js'),
    'utf8',
  )
  for (const name of referencedSideModules(generatedJs)) {
    if (downloads.has(name)) continue
    const asset = findSideModuleAsset(name, releaseAssets)
    if (!asset) {
      throw new Error(
        `WASM release ${TAG} references side module "${name}" but publishes no matching asset`,
      )
    }
    downloads.set(name, { asset, dest: 'public', filename: name })
  }

  for (const download of downloads.values()) {
    await downloadAsset(download)
  }
}

run().catch((err) => {
  console.error(err)
  process.exit(1)
})
