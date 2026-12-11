import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import {
  EXPECTED_SCHEMA_ID,
  selectSchemaAsset,
  selectLatestSchemaRelease,
  validateSchemaText,
  fetchSchema
} from './fetch-schema.mjs'

function makeValidSchemaJson(overrides = {}) {
  return JSON.stringify(
    {
      $schema: 'http://json-schema.org/draft-07/schema#',
      $id: EXPECTED_SCHEMA_ID,
      title: 'Nikrun Project Manifest (nik.yaml)',
      type: 'object',
      definitions: {
        binaryArtifact: { type: 'object' }
      },
      ...overrides
    },
    null,
    2
  )
}

test('selectSchemaAsset prefers exact tag filename and falls back to suffix', () => {
  const release = {
    tag_name: 'v0.6.0-build.36-channel.stable',
    assets: [
      {
        name: 'other-nik-yaml-schema.json',
        browser_download_url: 'https://example.invalid/other.json'
      },
      {
        name: 'nikrun-cli-v0.6.0-build.36-channel.stable-nik-yaml-schema.json',
        browser_download_url: 'https://example.invalid/exact.json'
      }
    ]
  }
  assert.equal(
    selectSchemaAsset(release)?.browser_download_url,
    'https://example.invalid/exact.json'
  )

  const fallbackRelease = {
    tag_name: 'v0.6.0-build.37-channel.insider',
    assets: [
      { name: 'missing-url-nik-yaml-schema.json' },
      {
        name: 'custom-nik-yaml-schema.json',
        browser_download_url: 'https://example.invalid/fallback.json'
      }
    ]
  }
  assert.equal(
    selectSchemaAsset(fallbackRelease)?.browser_download_url,
    'https://example.invalid/fallback.json'
  )
})

test('selectLatestSchemaRelease prefers newest stable over newer insider and falls back to insider', () => {
  const releases = [
    {
      tag_name: 'v0.6.0-build.40-channel.insider',
      prerelease: true,
      published_at: '2026-12-12T00:00:00Z',
      assets: [
        {
          name: 'nikrun-cli-v0.6.0-build.40-channel.insider-nik-yaml-schema.json',
          browser_download_url: 'https://example.invalid/insider-40.json'
        }
      ]
    },
    {
      tag_name: 'v0.6.0-build.36-channel.stable',
      prerelease: false,
      published_at: '2026-12-11T00:00:00Z',
      assets: [
        {
          name: 'nikrun-cli-v0.6.0-build.36-channel.stable-nik-yaml-schema.json',
          browser_download_url: 'https://example.invalid/stable-36.json'
        }
      ]
    },
    {
      tag_name: 'v0.6.0-build.38-channel.stable',
      draft: true,
      prerelease: false,
      published_at: '2026-12-12T01:00:00Z',
      assets: [
        {
          name: 'nikrun-cli-v0.6.0-build.38-channel.stable-nik-yaml-schema.json',
          browser_download_url: 'https://example.invalid/draft-38.json'
        }
      ]
    }
  ]

  const picked = selectLatestSchemaRelease(releases)
  assert.equal(picked?.tag, 'v0.6.0-build.36-channel.stable')
  assert.equal(picked?.channel, 'stable')

  const insiderOnly = selectLatestSchemaRelease([releases[0], releases[2]])
  assert.equal(insiderOnly?.tag, 'v0.6.0-build.40-channel.insider')
  assert.equal(insiderOnly?.channel, 'insider')

  assert.equal(selectLatestSchemaRelease([releases[2]]), null)
})

test('validateSchemaText validates Draft-07 metadata and rejects invalid schemas', () => {
  const normalized = validateSchemaText(`\uFEFF${makeValidSchemaJson()}`)
  assert.ok(normalized.endsWith('\n'))

  assert.throws(() => validateSchemaText('{bad json'), /Invalid JSON/)
  assert.throws(
    () => validateSchemaText(makeValidSchemaJson({ $schema: 'https://json-schema.org/draft/2020-12/schema' })),
    /Unexpected \$schema/
  )
  assert.throws(
    () => validateSchemaText(makeValidSchemaJson({ $id: 'https://example.invalid/schema.json' })),
    /Unexpected \$id/
  )
  assert.throws(
    () => validateSchemaText(makeValidSchemaJson({ definitions: null })),
    /missing definitions/
  )
})

test('fetchSchema downloads and writes schema or skips cleanly before first asset release', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'nik-fetch-schema-'))
  try {
    const outPath = path.join(tmpDir, 'schemas', 'nik-v1.schema.json')
    const schemaBody = makeValidSchemaJson()

    const fetchMock = async (url) => {
      if (url.includes('/repos/nikrun/cli/releases')) {
        return {
          ok: true,
          headers: { get: () => null },
          json: async () => [
            {
              tag_name: 'v0.6.0-build.36-channel.stable',
              prerelease: false,
              published_at: '2026-12-11T00:00:00Z',
              assets: [
                {
                  name: 'nikrun-cli-v0.6.0-build.36-channel.stable-nik-yaml-schema.json',
                  browser_download_url: 'https://downloads.example/schema.json'
                }
              ]
            }
          ]
        }
      }
      if (url === 'https://downloads.example/schema.json') {
        return {
          ok: true,
          text: async () => schemaBody
        }
      }
      throw new Error(`Unexpected URL: ${url}`)
    }

    const res = await fetchSchema({ outPath, fetchImpl: fetchMock })
    assert.equal(res.written, true)
    assert.equal(res.tag, 'v0.6.0-build.36-channel.stable')
    assert.equal(res.channel, 'stable')
    assert.ok(fs.existsSync(outPath))
    assert.equal(JSON.parse(fs.readFileSync(outPath, 'utf8')).$id, EXPECTED_SCHEMA_ID)

    const emptyFetch = async () => ({
      ok: true,
      headers: { get: () => null },
      json: async () => [
        {
          tag_name: 'v0.5.0-build.34-channel.stable',
          prerelease: false,
          assets: []
        }
      ]
    })
    const emptyRes = await fetchSchema({ outPath: path.join(tmpDir, 'none.json'), fetchImpl: emptyFetch })
    assert.equal(emptyRes.written, false)
    assert.equal(emptyRes.reason, 'no-release-asset')
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true })
  }
})
