export const VALID_OS = ['windows', 'linux', 'macos']

export const OS_LABELS = {
  windows: 'Windows',
  linux: 'Linux',
  macos: 'macOS'
}

export const OS_INLINE_TIP_REASON =
  'Adapted to your active OS. Switch OS in the footer or any OS code tab.'

export function normalizeOs(raw) {
  if (typeof raw !== 'string') return null
  const val = raw.trim().toLowerCase()
  return VALID_OS.includes(val) ? val : null
}

export function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export function escapeHtmlAttr(str) {
  return escapeHtml(str).replace(/\n/g, '&#10;')
}

export function toWindowsNikrunPath(unixPath) {
  if (typeof unixPath !== 'string') return null
  const match = unixPath.match(/^~\/\.nikrun(\/[^\s]*)?$/)
  if (!match) return null

  const rest = match[1] || ''
  let winPath = `%USERPROFILE%\\.nikrun${rest.replace(/\//g, '\\')}`
  if (winPath.endsWith('\\bin\\nik')) {
    winPath = `${winPath}.exe`
  }
  return winPath
}

export function shouldSkipOsAutoPath(contextText) {
  if (typeof contextText !== 'string' || !contextText) return false
  return (
    contextText.includes('%USERPROFILE%') ||
    /\bLinux\s*\/\s*macOS\b/i.test(contextText) ||
    /\bactions\/cache\b/i.test(contextText)
  )
}

export function buildOsTooltip({ win = '', linux = '', macos = '' }) {
  if (linux === macos) {
    return `Windows: ${win}\nLinux / macOS: ${linux}`
  }
  if (win === linux) {
    return `Windows / Linux: ${win}\nmacOS: ${macos}`
  }
  return `Windows: ${win}\nLinux: ${linux}\nmacOS: ${macos}`
}

export function renderOsCodeHtml(unixPath, formatInlineCodeFn) {
  const winPath = toWindowsNikrunPath(unixPath)
  if (!winPath) return null

  const fmt =
    typeof formatInlineCodeFn === 'function'
      ? formatInlineCodeFn
      : (raw) => ({ nowrap: false, html: escapeHtml(raw) })

  const unixFmt = fmt(unixPath)
  const winFmt = fmt(winPath)
  const tooltip = buildOsTooltip({
    win: winPath,
    linux: unixPath,
    macos: unixPath
  })

  const unixClass = `nik-os-v nik-os-unix${unixFmt.nowrap ? ' nik-code-nowrap' : ''}`
  const winClass = `nik-os-v nik-os-win${winFmt.nowrap ? ' nik-code-nowrap' : ''}`

  return (
    `<code class="nik-os-code" data-nik-tip-title="${escapeHtmlAttr(tooltip)}" ` +
    `data-nik-tip="${escapeHtmlAttr(OS_INLINE_TIP_REASON)}" data-nik-tip-mono="true">` +
    `<span class="${unixClass}">${unixFmt.html}</span>` +
    `<span class="${winClass}">${winFmt.html}</span>` +
    `</code>`
  )
}

export function enhanceOsCodeInHtml(html) {
  if (typeof html !== 'string' || !html) return ''
  return html.replace(/<code>(~\/\.nikrun(?:\/[^\s<]*)?)<\/code>/g, (full, unixPath) => {
    return renderOsCodeHtml(unixPath) ?? full
  })
}
