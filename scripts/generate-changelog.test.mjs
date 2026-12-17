import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import {
  PRODUCTS,
  parseReleaseNotesMarkdown,
  escapeForVitePressMarkdown,
  selectReleaseNotesAsset,
  resolveChannel,
  buildLatestReleasesSummary,
  renderChangelogPage,
  generateChangelog
} from './generate-changelog.mjs'

test('parseReleaseNotesMarkdown parses all categories, unknown headings, and compare URL', () => {
  const input = [
    '\uFEFF### Features',
    '',
    '- **cli:** add `nik run` ([1111111](https://github.com/nikrun/cli/commit/1111111))',
    '',
    '### Breaking Changes',
    '',
    '- Drop legacy flag',
    '',
    '### Bug Fixes',
    '',
    '- Fix path handling',
    '',
    '### Security',
    '',
    '- Verify archive digest',
    '',
    '### Performance',
    '',
    '- Cache unit graph',
    '',
    '### Refactoring',
    '',
    '- Simplify resolver',
    '',
    '### Documentation',
    '',
    '- Update quickstart',
    '',
    '### Other Changes',
    '',
    '- Misc update',
    '',
    '### Maintenance',
    '',
    '- Update CI runner',
    '',
    '### Custom Section',
    '',
    '- Experimental note',
    '',
    '**Full Changelog:** https://github.com/nikrun/cli/compare/v0.4.0...v0.5.0',
    ''
  ].join('\r\n')

  const parsed = parseReleaseNotesMarkdown(input)
  assert.equal(parsed.compareUrl, 'https://github.com/nikrun/cli/compare/v0.4.0...v0.5.0')
  assert.deepEqual(
    parsed.items.map((item) => [item.type, item.label]),
    [
      ['breaking', 'Breaking'],
      ['feature', 'Feature'],
      ['fix', 'Fix'],
      ['security', 'Security'],
      ['perf', 'Performance'],
      ['refactor', 'Refactor'],
      ['docs', 'Docs'],
      ['other', 'Other'],
      ['maintenance', 'Maintenance'],
      ['info', 'Custom Section']
    ]
  )
  assert.equal(
    parsed.items[1].text,
    '**cli:** add `nik run` ([1111111](https://github.com/nikrun/cli/commit/1111111))'
  )
  assert.equal(parsed.summaryLines.length, 0)
})

test('parseReleaseNotesMarkdown captures no-notable-changes summary lines', () => {
  const input = [
    'No notable changes since `v0.5.0-build.34-channel.stable`.',
    '',
    '**Full Changelog:** https://github.com/nikrun/cli/compare/v0.5.0-build.34-channel.stable...v0.6.0-build.35-channel.insider',
    ''
  ].join('\n')

  const parsed = parseReleaseNotesMarkdown(input)
  assert.equal(parsed.items.length, 0)
  assert.deepEqual(parsed.summaryLines, [
    'No notable changes since `v0.5.0-build.34-channel.stable`.'
  ])
  assert.equal(
    parsed.compareUrl,
    'https://github.com/nikrun/cli/compare/v0.5.0-build.34-channel.stable...v0.6.0-build.35-channel.insider'
  )
})

test('escapeForVitePressMarkdown escapes HTML/Vue outside backticks and wraps mustache inside code', () => {
  const input =
    '**cli:** ask in nik run <url> for <cpu>-<os> with {{ expr }}, keep `code <T>` and `{{ github.token }}` ([abc](https://example.com))'
  const actual = escapeForVitePressMarkdown(input)

  assert.equal(
    actual,
    '**cli:** ask in nik run &lt;url&gt; for &lt;cpu&gt;-&lt;os&gt; with &#123;&#123; expr &#125;&#125;, keep `code <T>` and <code v-pre>{{ github.token }}</code> ([abc](https://example.com))'
  )
})

test('selectReleaseNotesAsset prefers exact prefix match and skips releases without md assets', () => {
  const noMd = {
    tag_name: 'channels',
    assets: [{ name: 'index.json', browser_download_url: 'https://example.com/index.json' }]
  }
  assert.equal(selectReleaseNotesAsset(noMd, 'nikrun-cli-'), null)

  const multi = {
    tag_name: 'v0.5.0-build.34-channel.stable',
    assets: [
      {
        name: 'other-release-notes.md',
        browser_download_url: 'https://example.com/other-release-notes.md'
      },
      {
        name: 'nikrun-cli-v0.5.0-build.34-channel.stable-release-notes.md',
        browser_download_url: 'https://example.com/exact.md'
      }
    ]
  }
  assert.equal(selectReleaseNotesAsset(multi, 'nikrun-cli-')?.browser_download_url, 'https://example.com/exact.md')

  const fallback = {
    tag_name: 'v0.1.0-build.23-channel.stable',
    assets: [
      {
        name: 'custom-release-notes.md',
        browser_download_url: 'https://example.com/custom.md'
      }
    ]
  }
  assert.equal(
    selectReleaseNotesAsset(fallback, 'nikrun-vscode-')?.browser_download_url,
    'https://example.com/custom.md'
  )
})

test('resolveChannel extracts channel suffix or falls back to prerelease flag', () => {
  assert.equal(resolveChannel({ tag_name: 'v0.5.0-build.34-channel.stable', prerelease: false }), 'stable')
  assert.equal(resolveChannel({ tag_name: 'v0.6.0-build.35-channel.INSIDER', prerelease: true }), 'insider')
  assert.equal(resolveChannel({ tag_name: 'v0.1.0', prerelease: true }), 'insider')
  assert.equal(resolveChannel({ tag_name: 'v0.1.0', prerelease: false }), 'stable')
})

test('renderChangelogPage groups newest-first, orders cli before vscode, and disambiguates duplicate stable semvers', () => {
  const [cli, vscode] = PRODUCTS
  const entries = [
    {
      product: vscode,
      tag: 'v0.1.0-build.23-channel.stable',
      channel: 'stable',
      publishedAt: '2026-12-09T14:56:45Z',
      releaseUrl: 'https://github.com/nikrun/vscode/releases/tag/v0.1.0-build.23-channel.stable',
      assetUrl: 'https://example.com/vscode.md',
      parsed: {
        items: [{ type: 'feature', label: 'Feature', text: 'VS Code feature' }],
        summaryLines: [],
        compareUrl: null
      }
    },
    {
      product: cli,
      tag: 'v0.5.0-build.33-channel.stable',
      channel: 'stable',
      publishedAt: '2026-12-09T12:03:49Z',
      releaseUrl: 'https://github.com/nikrun/cli/releases/tag/v0.5.0-build.33-channel.stable',
      assetUrl: 'https://example.com/cli33.md',
      parsed: {
        items: [{ type: 'fix', label: 'Fix', text: 'ask again in nik run <url>' }],
        summaryLines: [],
        compareUrl: 'https://github.com/nikrun/cli/compare/a...b'
      }
    },
    {
      product: cli,
      tag: 'v0.5.0-build.34-channel.stable',
      channel: 'stable',
      publishedAt: '2026-12-09T14:33:43Z',
      releaseUrl: 'https://github.com/nikrun/cli/releases/tag/v0.5.0-build.34-channel.stable',
      assetUrl: 'https://example.com/cli34.md',
      parsed: {
        items: [{ type: 'feature', label: 'Feature', text: 'Publish index' }],
        summaryLines: [],
        compareUrl: null
      }
    },
    {
      product: cli,
      tag: 'v0.6.0-build.35-channel.insider',
      channel: 'insider',
      publishedAt: '2026-12-10T11:46:27Z',
      releaseUrl: 'https://github.com/nikrun/cli/releases/tag/v0.6.0-build.35-channel.insider',
      assetUrl: 'https://example.com/cli35.md',
      parsed: {
        items: [],
        summaryLines: ['No notable changes since `v0.5.0-build.34-channel.stable`.'],
        compareUrl: null
      }
    }
  ]

  const stableMd = renderChangelogPage(entries, 'stable')
  assert.ok(stableMd.includes('title: Changelog\n'))
  assert.ok(
    stableMd.includes(
      '### CLI <a class="VPBadge info vp-external-link-icon nik-release-badge" href="https://github.com/nikrun/cli/releases/tag/v0.5.0-build.34-channel.stable" target="_blank" rel="noreferrer" data-nik-tip-title="v0.5.0-build.34-channel.stable" data-nik-tip="Open the GitHub release for this build." data-nik-tip-mono="true">0.5.0 (build 34)</a>'
    )
  )
  assert.ok(
    stableMd.includes(
      '### CLI <a class="VPBadge info vp-external-link-icon nik-release-badge" href="https://github.com/nikrun/cli/releases/tag/v0.5.0-build.33-channel.stable" target="_blank" rel="noreferrer" data-nik-tip-title="v0.5.0-build.33-channel.stable" data-nik-tip="Open the GitHub release for this build." data-nik-tip-mono="true">0.5.0 (build 33)</a>'
    )
  )
  assert.ok(
    stableMd.includes(
      '### VS Code Extension <a class="VPBadge info vp-external-link-icon nik-release-badge" href="https://github.com/nikrun/vscode/releases/tag/v0.1.0-build.23-channel.stable" target="_blank" rel="noreferrer" data-nik-tip-title="v0.1.0-build.23-channel.stable" data-nik-tip="Open the GitHub release for this build." data-nik-tip-mono="true">0.1.0 (build 23)</a>'
    )
  )
  assert.ok(stableMd.includes('ask again in nik run &lt;url&gt;'))
  assert.ok(stableMd.indexOf('0.5.0 (build 34)') < stableMd.indexOf('0.5.0 (build 33)'))
  assert.ok(
    stableMd.indexOf('data-nik-tip-mono="true">0.5.0 (build 33)</a>') <
      stableMd.indexOf('### VS Code Extension')
  )
  assert.ok(!stableMd.includes('v0.6.0-build.35-channel.insider'))
  assert.ok(!stableMd.includes('[GitHub Release]('))
  assert.ok(!stableMd.includes('[Full Changelog]('))
  assert.ok(!stableMd.includes('[Release Notes (.md)]('))

  const insiderMd = renderChangelogPage(entries, 'insider')
  assert.ok(insiderMd.includes('::: warning You\'re viewing Insider pre-release builds'))
  assert.ok(
    insiderMd.includes(
      '### CLI <a class="VPBadge info vp-external-link-icon nik-release-badge" href="https://github.com/nikrun/cli/releases/tag/v0.6.0-build.35-channel.insider" target="_blank" rel="noreferrer" data-nik-tip-title="v0.6.0-build.35-channel.insider" data-nik-tip="Open the GitHub release for this build." data-nik-tip-mono="true">0.6.0 (build 35)</a>'
    )
  )
  assert.ok(insiderMd.includes('No notable changes since `v0.5.0-build.34-channel.stable`.'))
  assert.ok(!insiderMd.includes('[GitHub Release]('))
  assert.ok(!insiderMd.includes('[Release Notes (.md)]('))
})

test('generateChangelog paginates GitHub API, skips auth on asset downloads, and writes both files', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'nikrun-changelog-'))
  try {
    const assetRequests = []
    const apiRequests = []

    const mockFetch = async (url, options = {}) => {
      if (url.startsWith('https://api.github.com/')) {
        apiRequests.push({ url, headers: options.headers || {} })
        if (url === 'https://api.github.com/repos/nikrun/cli/releases?per_page=100') {
          return new Response(
            JSON.stringify([
              {
                tag_name: 'channels',
                draft: false,
                prerelease: false,
                published_at: '2026-12-09T12:55:09Z',
                assets: [{ name: 'index.json', browser_download_url: 'https://dl.example/index.json' }]
              },
              {
                tag_name: 'v0.5.0-build.34-channel.stable',
                draft: false,
                prerelease: false,
                published_at: '2026-12-09T14:33:43Z',
                html_url: 'https://github.com/nikrun/cli/releases/tag/v0.5.0-build.34-channel.stable',
                assets: [
                  {
                    name: 'nikrun-cli-v0.5.0-build.34-channel.stable-release-notes.md',
                    browser_download_url: 'https://dl.example/cli34.md'
                  }
                ]
              }
            ]),
            {
              status: 200,
              headers: {
                'content-type': 'application/json',
                link: '<https://api.github.com/repos/nikrun/cli/releases?page=2>; rel="next"'
              }
            }
          )
        }
        if (url === 'https://api.github.com/repos/nikrun/cli/releases?page=2') {
          return new Response(
            JSON.stringify([
              {
                tag_name: 'v0.6.0-build.35-channel.insider',
                draft: false,
                prerelease: true,
                published_at: '2026-12-10T11:46:27Z',
                html_url: 'https://github.com/nikrun/cli/releases/tag/v0.6.0-build.35-channel.insider',
                assets: [
                  {
                    name: 'nikrun-cli-v0.6.0-build.35-channel.insider-release-notes.md',
                    browser_download_url: 'https://dl.example/cli35.md'
                  }
                ]
              },
              {
                tag_name: 'v0.9.0-draft',
                draft: true,
                prerelease: false,
                published_at: '2026-12-11T00:00:00Z',
                assets: [
                  {
                    name: 'nikrun-cli-v0.9.0-draft-release-notes.md',
                    browser_download_url: 'https://dl.example/draft.md'
                  }
                ]
              }
            ]),
            { status: 200, headers: { 'content-type': 'application/json' } }
          )
        }
        if (url === 'https://api.github.com/repos/nikrun/vscode/releases?per_page=100') {
          return new Response(
            JSON.stringify([
              {
                tag_name: 'v0.1.0-build.23-channel.stable',
                draft: false,
                prerelease: false,
                published_at: '2026-12-09T14:56:45Z',
                html_url: 'https://github.com/nikrun/vscode/releases/tag/v0.1.0-build.23-channel.stable',
                assets: [
                  {
                    name: 'nikrun-vscode-v0.1.0-build.23-channel.stable-release-notes.md',
                    browser_download_url: 'https://dl.example/vscode23.md'
                  }
                ]
              }
            ]),
            { status: 200, headers: { 'content-type': 'application/json' } }
          )
        }
      }

      if (url.startsWith('https://dl.example/')) {
        assetRequests.push({ url, headers: options.headers || {} })
        const fixtures = {
          'https://dl.example/cli34.md': '### Features\n\n- **cli:** add feature\n',
          'https://dl.example/cli35.md': 'No notable changes since `v0.5.0-build.34-channel.stable`.\n',
          'https://dl.example/vscode23.md': '### Bug Fixes\n\n- **lsp:** fix crash\n'
        }
        return new Response(fixtures[url], { status: 200 })
      }

      throw new Error(`Unexpected URL: ${url}`)
    }

    const result = await generateChangelog({
      outDir: tmpDir,
      token: 'secret-token',
      fetchImpl: mockFetch
    })

    assert.equal(result.entryCount, 3)
    assert.ok(apiRequests.every((r) => r.headers.Authorization === 'Bearer secret-token'))
    assert.ok(assetRequests.every((r) => !('Authorization' in r.headers)))

    const stableText = fs.readFileSync(result.stablePath, 'utf8')
    const insiderText = fs.readFileSync(result.insiderPath, 'utf8')

    assert.ok(
      stableText.includes(
        '### CLI <a class="VPBadge info vp-external-link-icon nik-release-badge" href="https://github.com/nikrun/cli/releases/tag/v0.5.0-build.34-channel.stable" target="_blank" rel="noreferrer" data-nik-tip-title="v0.5.0-build.34-channel.stable" data-nik-tip="Open the GitHub release for this build." data-nik-tip-mono="true">0.5.0 (build 34)</a>'
      )
    )
    assert.ok(
      stableText.includes(
        '### VS Code Extension <a class="VPBadge info vp-external-link-icon nik-release-badge" href="https://github.com/nikrun/vscode/releases/tag/v0.1.0-build.23-channel.stable" target="_blank" rel="noreferrer" data-nik-tip-title="v0.1.0-build.23-channel.stable" data-nik-tip="Open the GitHub release for this build." data-nik-tip-mono="true">0.1.0 (build 23)</a>'
      )
    )
    assert.ok(insiderText.includes('0.6.0 (build 35)</a>'))
    assert.ok(!stableText.includes('v0.9.0-draft'))

    const releasesSummary = JSON.parse(fs.readFileSync(result.releasesJsonPath, 'utf8'))
    assert.deepEqual(releasesSummary, {
      cli: {
        stable: {
          version: '0.5.0',
          build: 34,
          tag: 'v0.5.0-build.34-channel.stable',
          publishedAt: '2026-12-09T14:33:43Z',
          releaseUrl: 'https://github.com/nikrun/cli/releases/tag/v0.5.0-build.34-channel.stable'
        },
        insider: {
          version: '0.6.0',
          build: 35,
          tag: 'v0.6.0-build.35-channel.insider',
          publishedAt: '2026-12-10T11:46:27Z',
          releaseUrl: 'https://github.com/nikrun/cli/releases/tag/v0.6.0-build.35-channel.insider'
        }
      },
      vscode: {
        stable: {
          version: '0.1.0',
          build: 23,
          tag: 'v0.1.0-build.23-channel.stable',
          publishedAt: '2026-12-09T14:56:45Z',
          releaseUrl: 'https://github.com/nikrun/vscode/releases/tag/v0.1.0-build.23-channel.stable'
        },
        insider: null
      }
    })
    assert.deepEqual(buildLatestReleasesSummary([]), {
      cli: { stable: null, insider: null },
      vscode: { stable: null, insider: null }
    })
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true })
  }
})
