import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { extractBuildNumber, fetchRepoReleases, resolveChannel } from './generate-changelog.mjs'

export const CLI_REPO = 'nikrun/cli'
export const CLI_ASSET_PREFIX = 'nikrun-cli-'
export const SCHEMA_ASSET_SUFFIX = '-nik-yaml-schema.json'
export const EXPECTED_SCHEMA_ID = 'https://nikrun.dev/schemas/nik-v1.schema.json'

const ALLOWED_CHANNELS = new Set(['stable', 'insider'])
const DEFAULT_OUT_PATH = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../src/public/schemas/nik-v1.schema.json'
)

export function selectSchemaAsset(release, assetPrefix = CLI_ASSET_PREFIX) {
  const assets = Array.isArray(release?.assets) ? release.assets : []
  const tag = typeof release?.tag_name === 'string' ? release.tag_name : ''
  if (assetPrefix && tag) {
    const preferredName = `${assetPrefix}${tag}${SCHEMA_ASSET_SUFFIX}`
    const exact = assets.find((asset) => asset?.name === preferredName && asset?.browser_download_url)
    if (exact) return exact
  }
  return (
    assets.find(
      (asset) =>
        typeof asset?.name === 'string' &&
        asset.name.endsWith(SCHEMA_ASSET_SUFFIX) &&
        Boolean(asset?.browser_download_url)
    ) ?? null
  )
}

function compareReleasesNewestFirst(a, b) {
  const pubCmp = (b.publishedAt || '').localeCompare(a.publishedAt || '')
  if (pubCmp !== 0) return pubCmp
  const buildDiff = extractBuildNumber(b.tag) - extractBuildNumber(a.tag)
  if (buildDiff !== 0) return buildDiff
  return b.tag.localeCompare(a.tag)
}

export function selectLatestSchemaRelease(releases) {
  const candidates = []
  for (const release of Array.isArray(releases) ? releases : []) {
    if (!release || release.draft) continue
    const asset = selectSchemaAsset(release, CLI_ASSET_PREFIX)
    if (!asset) continue
    const channel = resolveChannel(release)
    if (!ALLOWED_CHANNELS.has(channel)) continue

    candidates.push({
      tag: release.tag_name,
      channel,
      publishedAt: release.published_at || release.created_at || '',
      assetName: asset.name,
      assetUrl: asset.browser_download_url
    })
  }

  const stable = candidates.filter((item) => item.channel === 'stable').sort(compareReleasesNewestFirst)
  if (stable.length > 0) return stable[0]

  const insider = candidates.filter((item) => item.channel === 'insider').sort(compareReleasesNewestFirst)
  if (insider.length > 0) return insider[0]

  return null
}

export function validateSchemaText(rawText) {
  const cleaned = String(rawText || '').replace(/^\uFEFF/, '').trim()
  let parsed
  try {
    parsed = JSON.parse(cleaned)
  } catch (err) {
    throw new Error(`Invalid JSON in downloaded schema: ${err.message}`)
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Downloaded schema must be a JSON object')
  }
  if (typeof parsed.$schema !== 'string' || !parsed.$schema.includes('draft-07')) {
    throw new Error(`Unexpected $schema in downloaded schema: ${parsed.$schema}`)
  }
  if (parsed.$id !== EXPECTED_SCHEMA_ID) {
    throw new Error(`Unexpected $id in downloaded schema: expected '${EXPECTED_SCHEMA_ID}', got '${parsed.$id}'`)
  }
  if (parsed.type !== 'object') {
    throw new Error(`Unexpected root type in downloaded schema: ${parsed.type}`)
  }
  if (!parsed.definitions || typeof parsed.definitions !== 'object' || Array.isArray(parsed.definitions)) {
    throw new Error('Downloaded schema is missing definitions object')
  }

  return `${cleaned}\n`
}

async function downloadSchemaAsset(url, fetchImpl) {
  const res = await fetchImpl(url, {
    headers: { 'User-Agent': 'nikrun-web-schema' }
  })
  if (!res.ok) {
    const err = new Error(`Failed to download schema asset ${url} (${res.status} ${res.statusText})`)
    err.status = res.status
    throw err
  }
  return res.text()
}

export async function fetchSchema({
  outPath = DEFAULT_OUT_PATH,
  token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || '',
  fetchImpl = fetch
} = {}) {
  const releases = await fetchRepoReleases(CLI_REPO, { token, fetchImpl })
  const selected = selectLatestSchemaRelease(releases)
  if (!selected) {
    return {
      written: false,
      reason: 'no-release-asset',
      outPath
    }
  }

  const rawSchema = await downloadSchemaAsset(selected.assetUrl, fetchImpl)
  const normalizedSchema = validateSchemaText(rawSchema)

  fs.mkdirSync(path.dirname(outPath), { recursive: true })
  fs.writeFileSync(outPath, normalizedSchema, 'utf8')

  return {
    written: true,
    outPath,
    tag: selected.tag,
    channel: selected.channel,
    assetName: selected.assetName
  }
}

async function main() {
  const outPath = DEFAULT_OUT_PATH
  try {
    const result = await fetchSchema({ outPath })
    if (result.written) {
      console.log(`[Schema] Fetched ${result.assetName} (${result.channel} ${result.tag}) -> ${result.outPath}`)
    } else {
      console.warn(
        `[Schema WARN] No published ${CLI_REPO} release contains a *${SCHEMA_ASSET_SUFFIX} asset yet. Skipping schema download.`
      )
    }
  } catch (err) {
    if (!process.env.CI && fs.existsSync(outPath)) {
      console.warn(`[Schema WARN] ${err.message}. Keeping existing schema file at ${outPath}.`)
      return
    }
    if (err?.status === 403 || err?.status === 429) {
      console.error(
        `[Schema ERROR] ${err.message}. Set GITHUB_TOKEN (or GH_TOKEN) to avoid GitHub API rate limits.`
      )
    } else {
      console.error(`[Schema ERROR] ${err.message}`)
    }
    process.exit(1)
  }
}

const isEntrypoint =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))

if (isEntrypoint) {
  await main()
}
