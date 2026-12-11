import type { MarkdownRenderer } from 'vitepress'
import { renderOsCodeHtml, shouldSkipOsAutoPath } from './os-paths.mjs'
import { osIconKeyForTripletOs, renderOsIcon } from './os-icons.mts'

type Token = ReturnType<MarkdownRenderer['parse']>[number]
const PLATFORM_TRIPLET_RE = /^(x86_64|aarch64)-(win64|linux|darwin)$/

const SEP_RE = /(:\/\/|[\/\\])/
const SPACE_SPLIT_RE = /(\s+)/

function extractPlainText(tokens: Token[] | null | undefined): string {
  if (!tokens) return ''
  let text = ''
  for (const token of tokens) {
    if (token.type === 'text' || token.type === 'code_inline') {
      text += token.content
    } else if (token.type === 'softbreak' || token.type === 'hardbreak') {
      text += ' '
    }
  }
  return text
}

function isWhitespace(value: string): boolean {
  return value.length > 0 && /^\s+$/.test(value)
}

function isSeparator(value: string): boolean {
  return value === '://' || value === '/' || value === '\\'
}

export function formatInlineCode(
  raw: string,
  escapeHtml: (value: string) => string
): { nowrap: boolean; html: string } {
  if (raw.includes('/') || raw.includes('\\')) {
    if (raw.length <= 14) {
      return { nowrap: true, html: escapeHtml(raw) }
    }

    const parts = raw.split(SPACE_SPLIT_RE)
    let html = ''
    for (const part of parts) {
      if (!part) continue
      if (isWhitespace(part)) {
        html += escapeHtml(part)
        continue
      }

      const segs = part.split(SEP_RE).filter(Boolean)
      for (let i = 0; i < segs.length; i++) {
        const seg = segs[i]
        if (isSeparator(seg)) {
          html += i < segs.length - 1 ? `${escapeHtml(seg)}<wbr>` : escapeHtml(seg)
        } else if (seg.includes('-') && seg.length <= 22) {
          html += `<span class="nik-nowrap">${escapeHtml(seg)}</span>`
        } else {
          html += escapeHtml(seg)
        }
      }
    }
    return { nowrap: false, html }
  }

  if (raw.length <= 22 || (!raw.includes(' ') && raw.length <= 28)) {
    return { nowrap: true, html: escapeHtml(raw) }
  }

  if (raw.includes(' ')) {
    const parts = raw.split(SPACE_SPLIT_RE)
    let html = ''
    for (const part of parts) {
      if (!part) continue
      if (!isWhitespace(part) && part.includes('-') && part.length <= 24) {
        html += `<span class="nik-nowrap">${escapeHtml(part)}</span>`
      } else {
        html += escapeHtml(part)
      }
    }
    return { nowrap: false, html }
  }

  if (!raw.includes('-') && raw.includes('.')) {
    const segs = raw.split(/(\.)/).filter(Boolean)
    let html = ''
    for (let i = 0; i < segs.length; i++) {
      const seg = segs[i]
      if (seg === '.' && i < segs.length - 1) {
        html += `${escapeHtml(seg)}<wbr>`
      } else {
        html += escapeHtml(seg)
      }
    }
    return { nowrap: false, html }
  }

  return { nowrap: false, html: escapeHtml(raw) }
}

interface TableState {
  thTokens: Token[]
  headerTexts: string[]
  maxBodyLen: number[]
  hasProse: boolean[]
  inThead: boolean
  inTbody: boolean
  inTh: boolean
  inTd: boolean
  colIdx: number
  cellText: string
  cellInlineToken: Token | null
}

function decoratePlatformCell(
  state: InstanceType<MarkdownRenderer['core']['State']>,
  cellText: string,
  inlineToken: Token | null
): void {
  const match = PLATFORM_TRIPLET_RE.exec(cellText)
  if (!match || !inlineToken?.children) return
  const osKey = osIconKeyForTripletOs(match[2])
  if (!osKey) return

  const open = new state.Token('html_inline', '', 0)
  open.content = `<span class="nik-platform-cell">${renderOsIcon(osKey, 'nik-os-icon')}`
  const close = new state.Token('html_inline', '', 0)
  close.content = '</span>'
  inlineToken.children.unshift(open)
  inlineToken.children.push(close)
}

export function enhanceMarkdownTables(md: MarkdownRenderer): void {
  md.renderer.rules.table_open = (tokens, idx, _options, _env, self) =>
    `<div class="nik-table-wrap" tabindex="0">\n<table${self.renderAttrs(tokens[idx])}>\n`

  md.renderer.rules.table_close = () => '</table>\n</div>\n'

  md.core.ruler.push('nik_table_meta', (state) => {
    const stack: TableState[] = []

    for (const token of state.tokens) {
      if (token.type === 'table_open') {
        stack.push({
          thTokens: [],
          headerTexts: [],
          maxBodyLen: [],
          hasProse: [],
          inThead: false,
          inTbody: false,
          inTh: false,
          inTd: false,
          colIdx: 0,
          cellText: '',
          cellInlineToken: null
        })
        continue
      }

      const table = stack[stack.length - 1]
      if (!table) continue

      switch (token.type) {
        case 'thead_open':
          table.inThead = true
          break
        case 'thead_close':
          table.inThead = false
          break
        case 'tbody_open':
          table.inTbody = true
          break
        case 'tbody_close':
          table.inTbody = false
          break
        case 'tr_open':
          table.colIdx = 0
          break
        case 'th_open':
          if (table.inThead) {
            table.inTh = true
            table.cellText = ''
            table.cellInlineToken = null
            table.thTokens.push(token)
          }
          break
        case 'th_close':
          if (table.inThead && table.inTh) {
            const text = table.cellText.trim()
            table.headerTexts.push(text)
            decoratePlatformCell(state, text, table.cellInlineToken)
            table.cellInlineToken = null
            table.inTh = false
          }
          break
        case 'td_open':
          if (table.inTbody) {
            table.inTd = true
            table.cellText = ''
            table.cellInlineToken = null
          }
          break
        case 'td_close':
          if (table.inTbody && table.inTd) {
            const text = table.cellText.trim()
            const col = table.colIdx
            decoratePlatformCell(state, text, table.cellInlineToken)
            table.cellInlineToken = null
            table.maxBodyLen[col] = Math.max(table.maxBodyLen[col] ?? 0, text.length)
            if (text.length >= 60 && /\s/.test(text)) {
              table.hasProse[col] = true
            }
            table.inTd = false
            table.colIdx++
          }
          break
        case 'inline':
          if (table.inTh || table.inTd) {
            table.cellText += extractPlainText(token.children)
            table.cellInlineToken = token
          }
          break
        case 'table_close':
          for (let c = 0; c < table.thTokens.length; c++) {
            const thToken = table.thTokens[c]
            const headerText = table.headerTexts[c] ?? ''
            if (headerText.length > 0 && headerText.length <= 18) {
              thToken.attrJoin('class', 'nik-th-nowrap')
            }
            if (table.hasProse[c]) {
              thToken.attrJoin('class', 'nik-col-prose')
            }
          }
          stack.pop()
          break
      }
    }
  })

  md.core.ruler.push('nik_os_inline_meta', (state) => {
    for (const token of state.tokens) {
      if (token.type !== 'inline' || !token.children?.length) continue
      const lineText = extractPlainText(token.children)
      if (!shouldSkipOsAutoPath(lineText)) continue
      for (const child of token.children) {
        if (child.type === 'code_inline') {
          child.meta = { ...(child.meta || {}), skipOsAuto: true }
        }
      }
    }
  })

  md.renderer.rules.code_inline = (tokens, idx, _options, _env, self) => {
    const token = tokens[idx]
    if (!token.meta?.skipOsAuto) {
      const osHtml = renderOsCodeHtml(token.content, (raw) =>
        formatInlineCode(raw, md.utils.escapeHtml)
      )
      if (osHtml) {
        return osHtml
      }
    }
    const { nowrap, html } = formatInlineCode(token.content, md.utils.escapeHtml)
    if (nowrap) {
      token.attrJoin('class', 'nik-code-nowrap')
    }
    return `<code${self.renderAttrs(token)}>${html}</code>`
  }
}
