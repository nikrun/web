import fs from 'node:fs'
import path from 'node:path'

const DEFAULT_SITE_URL = 'https://nikrun.dev'
const SITE_TITLE = 'Nikrun'
const SITE_SUMMARY =
  'Modern, zero-config toolchain for Free Pascal & Object Pascal: standalone `nik` CLI, portable multi-arch SDK in `~/.nikrun/sdk`, declarative `nik.yaml` builds, decentralized `nik.lock` packages, auto-discovered `nik test`, read-only `nik inspect` code intelligence, and built-in `nik lsp` / `nik dap`.'

function normalizeLineEndings(text) {
  return text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')
}

function normalizeSiteUrl(siteUrl) {
  return (siteUrl || DEFAULT_SITE_URL).replace(/\/+$/, '')
}

/**
 * Maps a VitePress docs link (e.g. `/docs/`, `/docs/builds`, `/docs/reference/cli`)
 * to a POSIX relative path under `srcDir` / `outDir` (e.g. `docs/index.md`).
 */
export function linkToRelativeDocPath(link) {
  if (!link || typeof link !== 'string') {
    throw new Error(`Invalid doc link: ${String(link)}`)
  }
  const withoutHash = link.split('#')[0].split('?')[0].trim()
  let rel = withoutHash.replace(/^\/+/, '')
  if (rel === '' || rel === 'docs') {
    return 'docs/index.md'
  }
  if (rel.endsWith('/')) {
    return `${rel}index.md`
  }
  if (rel.endsWith('.html')) {
    return `${rel.slice(0, -5)}.md`
  }
  if (rel.endsWith('.md')) {
    return rel
  }
  return `${rel}.md`
}

/**
 * Extracts simple top-level `title` / `description` fields from YAML frontmatter.
 */
export function extractFrontmatter(raw) {
  const text = normalizeLineEndings(raw)
  const match = text.match(/^---\n([\s\S]*?)\n---(?:\n|$)/)
  if (!match) {
    return { data: {}, body: text }
  }

  const data = {}
  for (const line of match[1].split('\n')) {
    const kv = line.match(/^([A-Za-z0-9_-]+)\s*:\s*(.+?)\s*$/)
    if (!kv) continue
    const [, key, rawVal] = kv
    if (key !== 'title' && key !== 'description') continue
    let val = rawVal
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1)
    }
    data[key] = val
  }

  return {
    data,
    body: text.slice(match[0].length)
  }
}

function findClosingBackticks(str, startIdx) {
  let count = 0
  while (startIdx + count < str.length && str[startIdx + count] === '`') {
    count++
  }
  const marker = '`'.repeat(count)
  let pos = startIdx + count
  while (pos < str.length) {
    const found = str.indexOf(marker, pos)
    if (found === -1) return -1
    const beforeOk = found === 0 || str[found - 1] !== '`'
    const afterOk = found + count >= str.length || str[found + count] !== '`'
    if (beforeOk && afterOk) {
      return found + count
    }
    pos = found + 1
  }
  return -1
}

/**
 * Rewrites `/docs...` links and `<code v-pre>` outside inline backtick spans on a single line.
 */
function transformInlineOutsideBackticks(line, siteUrl) {
  const cleanSiteUrl = normalizeSiteUrl(siteUrl)
  let result = ''
  let i = 0

  while (i < line.length) {
    if (line[i] === '`') {
      const end = findClosingBackticks(line, i)
      if (end === -1) {
        result += line.slice(i)
        break
      }
      result += line.slice(i, end)
      i = end
      continue
    }

    if (line[i] === '<') {
      const codeMatch = line.slice(i).match(/^<code\s+v-pre>([\s\S]*?)<\/code>/)
      if (codeMatch) {
        result += `\`${codeMatch[1]}\``
        i += codeMatch[0].length
        continue
      }
      const badgeMatch = line.slice(i).match(/^<Badge\b([^>]*)\/>/)
      if (badgeMatch) {
        const textMatch = badgeMatch[1].match(/\btext=(?:"([^"]*)"|'([^']*)')/)
        const badgeText = textMatch ? (textMatch[1] ?? textMatch[2] ?? '').trim() : ''
        if (badgeText) {
          result += `[${badgeText}]`
        }
        i += badgeMatch[0].length
        continue
      }
      const nikOsMatch = line.slice(i).match(/^<NikOs\b([^>]*)\/>/)
      if (nikOsMatch) {
        const attrs = nikOsMatch[1]
        const readAttr = (name) => {
          const m = attrs.match(new RegExp(`(?:^|\\s)${name}=(?:"([^"]*)"|'([^']*)')`))
          return m ? (m[1] ?? m[2] ?? '').trim() : ''
        }
        const winVal = readAttr('win')
        const unixVal = readAttr('unix')
        const linuxVal = readAttr('linux') || unixVal
        const macosVal = readAttr('macos') || unixVal
        const codeMatch = attrs.match(/(?:^|\s):?code=(?:"([^"]*)"|'([^']*)')/)
        const isCode = !codeMatch || (codeMatch[1] ?? codeMatch[2] ?? '').trim().toLowerCase() !== 'false'
        const fmt = (val) => (isCode ? `\`${val}\`` : val)

        if (linuxVal && macosVal && linuxVal === macosVal && winVal) {
          result += `${fmt(linuxVal)} (${fmt(winVal)} on Windows)`
        } else if (winVal && linuxVal && winVal === linuxVal && macosVal) {
          result += `${fmt(winVal)} (${fmt(macosVal)} on macOS)`
        } else {
          const parts = []
          if (winVal) parts.push(`${fmt(winVal)} (Windows)`)
          if (linuxVal) parts.push(`${fmt(linuxVal)} (Linux)`)
          if (macosVal) parts.push(`${fmt(macosVal)} (macOS)`)
          result += parts.join(' / ')
        }
        i += nikOsMatch[0].length
        continue
      }
      const releaseBadgeMatch = line.slice(i).match(/^<a\b([^>]*)>([\s\S]*?)<\/a>/)
      if (releaseBadgeMatch && /\bnik-release-badge\b/.test(releaseBadgeMatch[1])) {
        const hrefMatch = releaseBadgeMatch[1].match(/\bhref=(?:"([^"]*)"|'([^']*)')/)
        const href = hrefMatch ? (hrefMatch[1] ?? hrefMatch[2] ?? '').trim() : ''
        const text = releaseBadgeMatch[2].trim()
        if (text && href) {
          result += `[${text}](${href})`
        } else if (text) {
          result += text
        }
        i += releaseBadgeMatch[0].length
        continue
      }
    }

    const isImage = line[i] === '!' && line[i + 1] === '['
    if (isImage) {
      result += '!['
      i += 2
      continue
    }

    if (line[i] === '[' && (i === 0 || line[i - 1] !== '!')) {
      // Find matching ']' outside inline backticks
      let j = i + 1
      let closeBracket = -1
      while (j < line.length) {
        if (line[j] === '`') {
          const end = findClosingBackticks(line, j)
          if (end === -1) break
          j = end
          continue
        }
        if (line[j] === ']') {
          closeBracket = j
          break
        }
        if (line[j] === '[') {
          break
        }
        j++
      }

      if (closeBracket !== -1 && line[closeBracket + 1] === '(') {
        const closeParen = line.indexOf(')', closeBracket + 2)
        if (closeParen !== -1) {
          const label = line.slice(i + 1, closeBracket)
          const target = line.slice(closeBracket + 2, closeParen)
          const docMatch = target.match(/^\/docs([^)#\s]*)(#[^)\s]*)?$/)
          if (docMatch) {
            const rel = linkToRelativeDocPath(`/docs${docMatch[1]}`)
            const anchor = docMatch[2] || ''
            result += `[${label}](${cleanSiteUrl}/${rel}${anchor})`
            i = closeParen + 1
            continue
          }
        }
      }
    }

    result += line[i]
    i++
  }

  return result
}

function formatContainerHeader(type, title) {
  const lower = type.toLowerCase()
  const alertMap = {
    note: 'NOTE',
    info: 'NOTE',
    tip: 'TIP',
    important: 'IMPORTANT',
    warning: 'WARNING',
    caution: 'CAUTION',
    danger: 'CAUTION'
  }

  const lines = []
  const alertTag = alertMap[lower]
  if (alertTag) {
    lines.push(`> [!${alertTag}]`)
    if (title && title.toLowerCase() !== lower && title.toLowerCase() !== alertTag.toLowerCase()) {
      lines.push(`> **${title}**`)
    }
  } else if (title) {
    lines.push(`> **${title}**`)
  }
  return lines
}

function prefixBlockquote(line, activeContainer) {
  if (!activeContainer || activeContainer.type === 'code-group') {
    return line
  }
  return line === '' ? '>' : `> ${line}`
}

/**
 * Normalizes a VitePress doc page into clean Markdown suitable for LLM consumption.
 */
export function normalizeMarkdownForLlm(raw, { siteUrl = DEFAULT_SITE_URL } = {}) {
  const cleanSiteUrl = normalizeSiteUrl(siteUrl)
  const { body } = extractFrontmatter(raw)
  const lines = body.split('\n')

  const outLines = []
  const containerStack = []
  let fence = null // { char: '`' | '~', length: number }

  for (const rawLine of lines) {
    if (fence) {
      const trimmed = rawLine.trim()
      if (
        trimmed.length >= fence.length &&
        [...trimmed].every((ch) => ch === fence.char)
      ) {
        fence = null
      }
      const active = containerStack[containerStack.length - 1]
      outLines.push(prefixBlockquote(rawLine, active))
      continue
    }

    // Check closing VitePress container (`:::`)
    const closeMatch = rawLine.match(/^\s*(:{3,})\s*$/)
    if (closeMatch && containerStack.length > 0) {
      const top = containerStack[containerStack.length - 1]
      if (closeMatch[1].length >= top.markerLen) {
        containerStack.pop()
        continue
      }
    }

    // Check opening VitePress container (`::: code-group`, `::: tip ...`, etc.)
    const openContainer = rawLine.match(/^\s*(:{3,})\s*([A-Za-z0-9_-]+)(?:\s+(.*))?$/)
    if (openContainer) {
      const [, markers, type, rest] = openContainer
      const title = rest ? rest.trim() : ''
      if (type === 'code-group') {
        containerStack.push({ type: 'code-group', markerLen: markers.length })
        continue
      }
      const container = { type, markerLen: markers.length, title }
      containerStack.push(container)
      const headerLines = formatContainerHeader(type, title)
      for (const h of headerLines) {
        outLines.push(h)
      }
      continue
    }

    const active = containerStack[containerStack.length - 1]

    // Check fenced code block with optional VitePress code-group tab title: ```powershell [Windows]
    const titledFenceMatch = rawLine.match(/^(\s*)(`{3,}|~{3,})([^\s\[]*)\s+\[([^\]]+)\]\s*$/)
    if (titledFenceMatch) {
      const [, indent, fenceTokens, lang, tabTitle] = titledFenceMatch
      if (active && active.type === 'code-group') {
        outLines.push(`${indent}**${tabTitle.trim()}:**`)
        outLines.push('')
      }
      const cleanFenceLine = `${indent}${fenceTokens}${lang}`
      outLines.push(prefixBlockquote(cleanFenceLine, active))
      fence = { char: fenceTokens[0], length: fenceTokens.length }
      continue
    }

    // Check standard fenced code block opening
    const fenceMatch = rawLine.match(/^\s*(`{3,}|~{3,})(.*)$/)
    if (fenceMatch) {
      const [, fenceTokens] = fenceMatch
      outLines.push(prefixBlockquote(rawLine, active))
      fence = { char: fenceTokens[0], length: fenceTokens.length }
      continue
    }

    // Drop standalone self-closing PascalCase Vue component tags (e.g. <NikDocMedia id="ci" />),
    // but keep inline text components like <NikOs ... /> so they expand normally.
    if (/^\s*<[A-Z][A-Za-z0-9]*(?:\s+[^>]*)?\/>\s*$/.test(rawLine) && !/^\s*<NikOs\b/.test(rawLine)) {
      continue
    }

    const transformed = transformInlineOutsideBackticks(rawLine, cleanSiteUrl)
    outLines.push(prefixBlockquote(transformed, active))
  }

  // Collapse 3+ consecutive blank lines outside code fences to a single blank line
  const collapsed = []
  let outFence = null
  let blankRun = 0
  for (const line of outLines) {
    if (outFence) {
      const trimmed = line.trim()
      if (
        trimmed.length >= outFence.length &&
        [...trimmed].every((ch) => ch === outFence.char)
      ) {
        outFence = null
      }
      collapsed.push(line)
      blankRun = 0
      continue
    }

    const fm = line.match(/^\s*(`{3,}|~{3,})/)
    if (fm) {
      outFence = { char: fm[1][0], length: fm[1].length }
      collapsed.push(line)
      blankRun = 0
      continue
    }

    if (line.trim() === '') {
      blankRun++
      if (blankRun <= 1) {
        collapsed.push('')
      }
    } else {
      blankRun = 0
      collapsed.push(line)
    }
  }

  while (collapsed.length > 0 && collapsed[0].trim() === '') {
    collapsed.shift()
  }
  while (collapsed.length > 0 && collapsed[collapsed.length - 1].trim() === '') {
    collapsed.pop()
  }

  return collapsed.length > 0 ? `${collapsed.join('\n')}\n` : ''
}

function stripInlineFormatting(text) {
  let s = text
  // Replace markdown links [label](url) with label (not touching images)
  s = s.replace(/(?<!!)\[([^\]]+)\]\([^)]+\)/g, '$1')
  // Strip bold/italic markers while preserving underscores inside identifiers
  s = s.replace(/\*\*([^*]+)\*\*/g, '$1')
  s = s.replace(/__([^_]+)__/g, '$1')
  s = s.replace(/(^|[\s(])\*([^*]+)\*(?=[\s).,;:!?]|$)/g, '$1$2')
  return s.replace(/\s+/g, ' ').trim()
}

function extractFirstSentence(paragraph) {
  let inBackticks = false
  for (let i = 0; i < paragraph.length; i++) {
    const ch = paragraph[i]
    if (ch === '`') {
      inBackticks = !inBackticks
      continue
    }
    if (inBackticks) continue

    if (ch === '.' || ch === '!' || ch === '?') {
      const next = paragraph[i + 1]
      const prev = i > 0 ? paragraph[i - 1] : ''
      if (ch === '.' && /\d/.test(prev) && /\d/.test(next || '')) {
        continue
      }
      if (next === undefined || /\s/.test(next)) {
        const candidate = paragraph.slice(0, i + 1).trim()
        if (candidate.length <= 200) {
          return candidate
        }
        break
      }
    }
  }

  if (paragraph.length <= 200) {
    return paragraph
  }
  const sliced = paragraph.slice(0, 180)
  const lastSpace = sliced.lastIndexOf(' ')
  return `${(lastSpace > 80 ? sliced.slice(0, lastSpace) : sliced).trim()}...`
}

/**
 * Extracts title and a concise description for `llms.txt` from a doc page.
 */
export function extractDocMeta(raw, normalizedMarkdown, fallbackTitle = '') {
  const { data } = extractFrontmatter(raw)
  const lines = normalizedMarkdown.split('\n')

  let title = data.title || ''
  let h1Index = -1
  let inFence = null

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    if (inFence) {
      const trimmed = line.trim()
      if (trimmed.length >= inFence.length && [...trimmed].every((c) => c === inFence.char)) {
        inFence = null
      }
      continue
    }
    const fm = line.match(/^\s*(`{3,}|~{3,})/)
    if (fm) {
      inFence = { char: fm[1][0], length: fm[1].length }
      continue
    }
    const h1 = line.match(/^#\s+(.+?)\s*$/)
    if (h1) {
      h1Index = i
      if (!title) title = stripInlineFormatting(h1[1])
      break
    }
  }

  if (!title) title = fallbackTitle

  if (data.description) {
    return { title, description: data.description }
  }

  const paraLines = []
  const h2Headings = []
  let collectingPara = false
  let donePara = false
  inFence = null

  const startIdx = h1Index >= 0 ? h1Index + 1 : 0
  for (let i = startIdx; i < lines.length; i++) {
    const line = lines[i]
    if (inFence) {
      const trimmed = line.trim()
      if (trimmed.length >= inFence.length && [...trimmed].every((c) => c === inFence.char)) {
        inFence = null
      }
      continue
    }
    const fm = line.match(/^\s*(`{3,}|~{3,})/)
    if (fm) {
      if (collectingPara) donePara = true
      inFence = { char: fm[1][0], length: fm[1].length }
      continue
    }

    const h2 = line.match(/^##\s+(.+?)\s*$/)
    if (h2) {
      if (collectingPara) donePara = true
      h2Headings.push(stripInlineFormatting(h2[1]))
      continue
    }

    if (h2Headings.length > 0 || donePara) {
      continue
    }

    const trimmed = line.trim()
    if (trimmed === '') {
      if (collectingPara) donePara = true
      continue
    }
    if (
      trimmed.startsWith('>') ||
      trimmed.startsWith('|') ||
      /^(-{3,}|\*{3,}|_{3,})$/.test(trimmed) ||
      /^#{1,6}\s/.test(trimmed)
    ) {
      if (collectingPara) donePara = true
      continue
    }

    collectingPara = true
    paraLines.push(trimmed)
  }

  if (paraLines.length > 0) {
    const cleaned = stripInlineFormatting(paraLines.join(' '))
    return { title, description: extractFirstSentence(cleaned) }
  }

  if (h2Headings.length > 0) {
    return { title, description: `Covers ${h2Headings.join(', ')}.` }
  }

  return { title, description: `${title} documentation.` }
}

function collectMarkdownFiles(dir, baseDir = dir) {
  if (!fs.existsSync(dir)) return []
  const results = []
  const entries = fs.readdirSync(dir, { withFileTypes: true })
  entries.sort((a, b) => a.name.localeCompare(b.name))
  for (const entry of entries) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      results.push(...collectMarkdownFiles(full, baseDir))
    } else if (entry.isFile() && entry.name.endsWith('.md')) {
      const rel = path.relative(baseDir, full).split(path.sep).join('/')
      results.push(rel)
    }
  }
  return results
}

/**
 * Generates `llms.txt`, `llms-full.txt`, and individual clean `.md` files in `outDir`.
 */
export function generateLlmsArtifacts({
  srcDir,
  outDir,
  siteUrl = DEFAULT_SITE_URL,
  sidebar = []
}) {
  const cleanSiteUrl = normalizeSiteUrl(siteUrl)
  const seenRelPaths = new Set()
  const sections = []

  const processPage = (sectionTitle, itemTitle, relPath) => {
    const srcPath = path.join(srcDir, relPath)
    if (!fs.existsSync(srcPath)) {
      throw new Error(`Missing documentation source file for '${relPath}' at '${srcPath}'`)
    }
    const raw = fs.readFileSync(srcPath, 'utf8')
    const content = normalizeMarkdownForLlm(raw, { siteUrl: cleanSiteUrl })
    const { title, description } = extractDocMeta(raw, content, itemTitle || relPath)

    const outPath = path.join(outDir, relPath)
    fs.mkdirSync(path.dirname(outPath), { recursive: true })
    fs.writeFileSync(outPath, content, 'utf8')

    seenRelPaths.add(relPath)
    return {
      section: sectionTitle,
      title: itemTitle || title,
      relPath,
      url: `${cleanSiteUrl}/${relPath}`,
      description,
      content
    }
  }

  for (const group of sidebar) {
    if (!group || !Array.isArray(group.items)) continue
    const pages = []
    for (const item of group.items) {
      if (!item?.link) continue
      const relPath = linkToRelativeDocPath(item.link)
      if (seenRelPaths.has(relPath)) continue
      pages.push(processPage(group.text || 'Documentation', item.text, relPath))
    }
    if (pages.length > 0) {
      sections.push({ title: group.text || 'Documentation', pages })
    }
  }

  // Include any docs/*.md files not listed in the sidebar
  const docsDir = path.join(srcDir, 'docs')
  const extraFiles = collectMarkdownFiles(docsDir)
    .map((rel) => `docs/${rel}`)
    .filter((rel) => !seenRelPaths.has(rel))

  if (extraFiles.length > 0) {
    const extraPages = extraFiles.map((relPath) =>
      processPage('Additional Documentation', '', relPath)
    )
    sections.push({ title: 'Additional Documentation', pages: extraPages })
  }

  const allPages = sections.flatMap((s) => s.pages)

  // Build llms.txt
  const llmsLines = [
    `# ${SITE_TITLE}`,
    '',
    `> ${SITE_SUMMARY}`,
    '',
    `Full single-file documentation: ${cleanSiteUrl}/llms-full.txt`,
    ''
  ]

  for (const section of sections) {
    llmsLines.push(`## ${section.title}`, '')
    for (const page of section.pages) {
      llmsLines.push(`- [${page.title}](${page.url}): ${page.description}`)
    }
    llmsLines.push('')
  }

  const llmsTxtPath = path.join(outDir, 'llms.txt')
  fs.mkdirSync(outDir, { recursive: true })
  fs.writeFileSync(llmsTxtPath, `${llmsLines.join('\n').trimEnd()}\n`, 'utf8')

  // Build llms-full.txt
  const fullParts = [
    `# ${SITE_TITLE} Documentation`,
    '',
    `> ${SITE_SUMMARY}`,
    '',
    `Index: ${cleanSiteUrl}/llms.txt`
  ]

  for (const page of allPages) {
    fullParts.push('', '---', '', `Source: ${page.url}`, '', page.content.trimEnd())
  }

  const llmsFullTxtPath = path.join(outDir, 'llms-full.txt')
  fs.writeFileSync(llmsFullTxtPath, `${fullParts.join('\n')}\n`, 'utf8')

  return {
    pageCount: allPages.length,
    llmsTxtPath,
    llmsFullTxtPath,
    pages: allPages
  }
}
