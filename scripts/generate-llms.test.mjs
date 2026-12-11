import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import {
  linkToRelativeDocPath,
  normalizeMarkdownForLlm,
  extractDocMeta,
  generateLlmsArtifacts
} from './generate-llms.mjs'

test('linkToRelativeDocPath resolves docs routes cleanly', () => {
  assert.equal(linkToRelativeDocPath('/docs/'), 'docs/index.md')
  assert.equal(linkToRelativeDocPath('/docs'), 'docs/index.md')
  assert.equal(linkToRelativeDocPath('/docs/builds'), 'docs/builds.md')
  assert.equal(linkToRelativeDocPath('/docs/builds.md'), 'docs/builds.md')
  assert.equal(linkToRelativeDocPath('/docs/builds.html'), 'docs/builds.md')
  assert.equal(linkToRelativeDocPath('/docs/reference/cli'), 'docs/reference/cli.md')
})

test('normalizeMarkdownForLlm strips frontmatter and converts code-group tabs', () => {
  const input = [
    '---',
    'title: Custom Title',
    '---',
    '',
    '# Installation',
    '',
    '::: code-group',
    '',
    '```powershell [Windows]',
    'irm https://nikrun.dev/install.ps1 | iex',
    '```',
    '',
    '```bash [Linux]',
    'curl -fsSL https://nikrun.dev/install.sh | bash',
    '```',
    '',
    ':::',
    ''
  ].join('\n')

  const actual = normalizeMarkdownForLlm(input)
  const expected = [
    '# Installation',
    '',
    '**Windows:**',
    '',
    '```powershell',
    'irm https://nikrun.dev/install.ps1 | iex',
    '```',
    '',
    '**Linux:**',
    '',
    '```bash',
    'curl -fsSL https://nikrun.dev/install.sh | bash',
    '```',
    ''
  ].join('\n')

  assert.equal(actual, expected)
})

test('normalizeMarkdownForLlm drops standalone Vue components but keeps placeholders and code fences', () => {
  const input = [
    '# CI/CD',
    '',
    '<NikDocMedia id="ci" />',
    '',
    'Use `<version>` and `<cpu>-<os>` placeholders.',
    '',
    '```markdown',
    '<NikDocMedia id="example" />',
    '[Overview](/docs/)',
    '```',
    '',
    'Token defaults to <code v-pre>${{ github.token }}</code>.',
    ''
  ].join('\n')

  const actual = normalizeMarkdownForLlm(input)
  assert.ok(!actual.includes('\n<NikDocMedia id="ci" />\n'))
  assert.ok(actual.includes('Use `<version>` and `<cpu>-<os>` placeholders.'))
  assert.ok(actual.includes('<NikDocMedia id="example" />'))
  assert.ok(actual.includes('Token defaults to `${{ github.token }}`.'))
  assert.ok(actual.includes('```markdown\n<NikDocMedia id="example" />\n[Overview](/docs/)\n```'))
})

test('normalizeMarkdownForLlm converts VitePress callout containers to blockquotes', () => {
  const input = [
    '# Builds',
    '',
    '::: warning Watch out',
    'Do not edit `nik.lock` manually.',
    ':::',
    ''
  ].join('\n')

  const actual = normalizeMarkdownForLlm(input)
  assert.equal(
    actual,
    [
      '# Builds',
      '',
      '> [!WARNING]',
      '> **Watch out**',
      '> Do not edit `nik.lock` manually.',
      ''
    ].join('\n')
  )
})

test('normalizeMarkdownForLlm rewrites internal /docs links to absolute .md URLs', () => {
  const input = [
    '# Running',
    '',
    'See [Overview](/docs/), [Building](/docs/builds), and [`windows`](/docs/reference/manifest#windows).',
    'External [GitHub](https://github.com/nikrun/cli) and `inline [code](/docs/builds)` stay untouched.',
    '![Diagram](/docs/diagram.png)',
    ''
  ].join('\n')

  const actual = normalizeMarkdownForLlm(input, { siteUrl: 'https://nikrun.dev/' })
  assert.ok(actual.includes('[Overview](https://nikrun.dev/docs/index.md)'))
  assert.ok(actual.includes('[Building](https://nikrun.dev/docs/builds.md)'))
  assert.ok(actual.includes('[`windows`](https://nikrun.dev/docs/reference/manifest.md#windows)'))
  assert.ok(actual.includes('[GitHub](https://github.com/nikrun/cli)'))
  assert.ok(actual.includes('`inline [code](/docs/builds)`'))
  assert.ok(actual.includes('![Diagram](/docs/diagram.png)'))
})

test('extractDocMeta extracts first sentence or falls back to H2 headings', () => {
  const withLead = [
    '# Building',
    '',
    '`nik build` resolves [`nik.yaml`](https://nikrun.dev/docs/projects.md) and compiles **Pascal** code with FPC `3.2.4`. Extra details here.',
    '',
    '## Basic Usage',
    ''
  ].join('\n')

  const meta1 = extractDocMeta(withLead, withLead, 'Building')
  assert.equal(meta1.title, 'Building')
  assert.equal(
    meta1.description,
    '`nik build` resolves `nik.yaml` and compiles Pascal code with FPC `3.2.4`.'
  )

  const noLead = [
    '# FAQ & Licensing',
    '',
    '## Licensing',
    '',
    '## Architecture & Internals',
    '',
    '## Troubleshooting',
    ''
  ].join('\n')

  const meta2 = extractDocMeta(noLead, noLead, 'FAQ & Licensing')
  assert.equal(meta2.title, 'FAQ & Licensing')
  assert.equal(meta2.description, 'Covers Licensing, Architecture & Internals, Troubleshooting.')
})

test('generateLlmsArtifacts writes llms.txt, llms-full.txt, per-page .md, and unlisted docs', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'nikrun-llms-'))
  try {
    const srcDir = path.join(tmpDir, 'src')
    const outDir = path.join(tmpDir, 'dist')
    fs.mkdirSync(path.join(srcDir, 'docs', 'reference'), { recursive: true })

    fs.writeFileSync(
      path.join(srcDir, 'docs', 'index.md'),
      '# Overview\n\n**Nikrun** is a toolchain.\n',
      'utf8'
    )
    fs.writeFileSync(
      path.join(srcDir, 'docs', 'reference', 'cli.md'),
      '# CLI\n\nSee [Overview](/docs/).\n',
      'utf8'
    )
    fs.writeFileSync(
      path.join(srcDir, 'docs', 'extra.md'),
      '# Extra\n\nUnlisted page.\n',
      'utf8'
    )

    const result = generateLlmsArtifacts({
      srcDir,
      outDir,
      siteUrl: 'https://nikrun.dev',
      sidebar: [
        { text: 'Getting Started', items: [{ text: 'Overview', link: '/docs/' }] },
        { text: 'Reference', items: [{ text: 'CLI', link: '/docs/reference/cli' }] }
      ]
    })

    assert.equal(result.pageCount, 3)

    const llmsTxt = fs.readFileSync(path.join(outDir, 'llms.txt'), 'utf8')
    assert.ok(llmsTxt.includes('## Getting Started'))
    assert.ok(llmsTxt.includes('- [Overview](https://nikrun.dev/docs/index.md): Nikrun is a toolchain.'))
    assert.ok(llmsTxt.includes('## Reference'))
    assert.ok(llmsTxt.includes('- [CLI](https://nikrun.dev/docs/reference/cli.md): See Overview.'))
    assert.ok(llmsTxt.includes('## Additional Documentation'))
    assert.ok(llmsTxt.includes('- [Extra](https://nikrun.dev/docs/extra.md): Unlisted page.'))

    const cliOut = fs.readFileSync(path.join(outDir, 'docs', 'reference', 'cli.md'), 'utf8')
    assert.ok(cliOut.includes('[Overview](https://nikrun.dev/docs/index.md)'))

    const fullTxt = fs.readFileSync(path.join(outDir, 'llms-full.txt'), 'utf8')
    assert.ok(fullTxt.includes('Source: https://nikrun.dev/docs/index.md'))
    assert.ok(fullTxt.includes('Source: https://nikrun.dev/docs/reference/cli.md'))
    assert.ok(fullTxt.includes('Source: https://nikrun.dev/docs/extra.md'))
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true })
  }
})

test('normalizeMarkdownForLlm normalizes Badge and release-badge links outside backticks', () => {
  const input = [
    '# Changelog',
    '',
    '### CLI <a class="VPBadge info vp-external-link-icon nik-release-badge" href="https://github.com/nikrun/cli/releases/tag/v0.5.0-build.34-channel.stable" target="_blank" rel="noreferrer" title="v0.5.0-build.34-channel.stable">0.5.0 (build 34)</a>',
    '',
    '* <Badge type="feature" text="Feature" /> **release:** publish index',
    "* Keep `<Badge text='literal' />` inside inline code.",
    ''
  ].join('\n')

  const actual = normalizeMarkdownForLlm(input)
  assert.ok(
    actual.includes(
      '### CLI [0.5.0 (build 34)](https://github.com/nikrun/cli/releases/tag/v0.5.0-build.34-channel.stable)'
    )
  )
  assert.ok(actual.includes('* [Feature] **release:** publish index'))
  assert.ok(actual.includes("Keep `<Badge text='literal' />` inside inline code."))
})

test('normalizeMarkdownForLlm expands NikOs inline components across OS variants', () => {
  const input = [
    '# Installation',
    '',
    'Extracts <NikOs win="nik.exe" unix="nik" /> to `~/.nikrun/bin`.',
    'Press <NikOs win="Ctrl+Shift+B" linux="Ctrl+Shift+B" macos="Cmd+Shift+B" /> to build.',
    'Plain label <NikOs win="Win" linux="Lin" macos="Mac" :code="false" />.',
    'Keep literal `<NikOs win="nik.exe" unix="nik" />` inside backticks.',
    ''
  ].join('\n')

  const actual = normalizeMarkdownForLlm(input)
  assert.ok(actual.includes('Extracts `nik` (`nik.exe` on Windows) to `~/.nikrun/bin`.'))
  assert.ok(actual.includes('Press `Ctrl+Shift+B` (`Cmd+Shift+B` on macOS) to build.'))
  assert.ok(actual.includes('Plain label Win (Windows) / Lin (Linux) / Mac (macOS).'))
  assert.ok(actual.includes('Keep literal `<NikOs win="nik.exe" unix="nik" />` inside backticks.'))
})
