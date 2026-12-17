import test from 'node:test'
import assert from 'node:assert/strict'

import {
  OS_INLINE_TIP_REASON,
  normalizeOs,
  toWindowsNikrunPath,
  shouldSkipOsAutoPath,
  buildOsTooltip,
  renderOsCodeHtml,
  enhanceOsCodeInHtml
} from '../.vitepress/os-paths.mjs'

test('normalizeOs validates and normalizes supported OS names', () => {
  assert.equal(normalizeOs('Windows'), 'windows')
  assert.equal(normalizeOs(' linux '), 'linux')
  assert.equal(normalizeOs('macOS'), 'macos')
  assert.equal(normalizeOs('Terminal'), null)
  assert.equal(normalizeOs(''), null)
  assert.equal(normalizeOs(null), null)
})

test('toWindowsNikrunPath converts ~/.nikrun paths and rejects unrelated tokens', () => {
  assert.equal(toWindowsNikrunPath('~/.nikrun'), '%USERPROFILE%\\.nikrun')
  assert.equal(toWindowsNikrunPath('~/.nikrun/'), '%USERPROFILE%\\.nikrun\\')
  assert.equal(toWindowsNikrunPath('~/.nikrun/sdk/'), '%USERPROFILE%\\.nikrun\\sdk\\')
  assert.equal(
    toWindowsNikrunPath('~/.nikrun/sdk/compilers/<id>/component.json'),
    '%USERPROFILE%\\.nikrun\\sdk\\compilers\\<id>\\component.json'
  )
  assert.equal(toWindowsNikrunPath('~/.nikrun/bin/nik'), '%USERPROFILE%\\.nikrun\\bin\\nik.exe')

  assert.equal(toWindowsNikrunPath('.nik/bin/my-app'), null)
  assert.equal(toWindowsNikrunPath('/etc/fpc.cfg'), null)
  assert.equal(toWindowsNikrunPath('~/.nikrun/bin/nik self uninstall --purge'), null)
})

test('shouldSkipOsAutoPath detects explicit multi-OS and actions/cache lines', () => {
  assert.equal(shouldSkipOsAutoPath('Windows: %USERPROFILE%\\.nikrun'), true)
  assert.equal(shouldSkipOsAutoPath('Linux / macOS: ~/.nikrun'), true)
  assert.equal(
    shouldSkipOsAutoPath('On Linux/macOS with custom shell setups, verify ~/.nikrun/bin is in echo $PATH.'),
    true
  )
  assert.equal(shouldSkipOsAutoPath('combine nikrun/github-setup with actions/cache:'), true)
  assert.equal(shouldSkipOsAutoPath('Installs strictly into your user directory (~/.nikrun).'), false)
})

test('buildOsTooltip lists Windows, Linux, and macOS individually even when values match', () => {
  assert.equal(
    buildOsTooltip({
      win: '%USERPROFILE%\\.nikrun\\sdk\\',
      linux: '~/.nikrun/sdk/',
      macos: '~/.nikrun/sdk/'
    }),
    'Windows: %USERPROFILE%\\.nikrun\\sdk\\\nLinux: ~/.nikrun/sdk/\nmacOS: ~/.nikrun/sdk/'
  )
  assert.equal(
    buildOsTooltip({
      win: 'Ctrl+Shift+B',
      linux: 'Ctrl+Shift+B',
      macos: 'Cmd+Shift+B'
    }),
    'Windows: Ctrl+Shift+B\nLinux: Ctrl+Shift+B\nmacOS: Cmd+Shift+B'
  )
})

test('renderOsCodeHtml emits unix and win spans with tooltip and preserves custom formatter', () => {
  const html = renderOsCodeHtml('~/.nikrun/cache/pkg/', (raw) => ({
    nowrap: false,
    html: raw.replace(/([/\\])/g, '$1<wbr>')
  }))

  assert.ok(html)
  assert.ok(html.includes('class="nik-os-code"'))
  assert.ok(
    html.includes(
      'data-nik-tip-title="Windows: %USERPROFILE%\\.nikrun\\cache\\pkg\\&#10;Linux: ~/.nikrun/cache/pkg/&#10;macOS: ~/.nikrun/cache/pkg/"'
    )
  )
  assert.ok(html.includes(`data-nik-tip="${OS_INLINE_TIP_REASON}"`))
  assert.ok(html.includes('data-nik-tip-mono="true"'))
  assert.ok(html.includes('<span class="nik-os-v nik-os-unix">~/<wbr>.nikrun/<wbr>cache/<wbr>pkg/<wbr></span>'))
  assert.ok(
    html.includes(
      '<span class="nik-os-v nik-os-win">%USERPROFILE%\\<wbr>.nikrun\\<wbr>cache\\<wbr>pkg\\<wbr></span>'
    )
  )
  assert.equal(renderOsCodeHtml('/etc/fpc.cfg'), null)
})

test('enhanceOsCodeInHtml converts ~/.nikrun inline code and leaves other code intact', () => {
  const input =
    'Install <code>nik</code> strictly in user scope (<code>~/.nikrun</code>) — no global <code>PATH</code> or <code>/etc/fpc.cfg</code> edits.'
  const actual = enhanceOsCodeInHtml(input)

  assert.ok(actual.includes('<code class="nik-os-code"'))
  assert.ok(actual.includes('<code>nik</code>'))
  assert.ok(actual.includes('<code>PATH</code>'))
  assert.ok(actual.includes('<code>/etc/fpc.cfg</code>'))
})
