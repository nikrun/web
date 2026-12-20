<script lang="ts" setup>
import { inBrowser } from 'vitepress'
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue'
import { useOs, type TargetOs } from '../composables/useOs'
import { data as releases } from '../data/releases.data.mts'

type MenuId = 'cli' | 'vscode' | 'agent'

type RowIcon = 'windows' | 'linux' | 'macos' | 'download'

type RowSyntax = 'shell' | 'prompt'

type TokenKind = 'plain' | 'bin' | 'flag' | 'arg' | 'op'

interface SyntaxToken {
  kind: TokenKind
  text: string
}

interface MenuRowCopy {
  kind: 'copy'
  id: string
  method?: string
  icon?: RowIcon
  iconLabel?: string
  syntax?: RowSyntax
  command: string
}

interface MenuRowSoon {
  kind: 'soon'
  id: string
  method?: string
  icon?: RowIcon
  iconLabel?: string
  syntax?: RowSyntax
  command: string
  statusLabel?: string
}

interface MenuRowLink {
  kind: 'link'
  id: string
  method?: string
  icon?: RowIcon
  iconLabel?: string
  label: string
  href: string
  external?: boolean
}

interface MenuRowDivider {
  kind: 'divider'
  id: string
}

type MenuRow = MenuRowCopy | MenuRowSoon | MenuRowLink | MenuRowDivider

const { activeOs, osReady } = useOs()

const CLI_COMMANDS: Record<TargetOs, string> = {
  windows: 'irm https://nikrun.dev/install.ps1 | iex',
  linux: 'curl -fsSL https://nikrun.dev/install.sh | bash',
  macos: 'curl -fsSL https://nikrun.dev/install.sh | bash'
}

const VSCODE_MARKETPLACE_URL =
  'https://marketplace.visualstudio.com/items?itemName=nikrun.nikrun'

const rootEl = ref<HTMLElement | null>(null)
const openMenu = ref<MenuId | null>(null)
const menuShiftX = ref(0)

const copiedRowId = ref<string | null>(null)
const nowMs = ref<number | null>(null)
let rowCopyTimer: ReturnType<typeof setTimeout> | null = null

function formatRelativeAge(isoDate: string | undefined, currentMs: number | null): string | null {
  if (!isoDate || currentMs === null) return null
  const pub = new Date(isoDate)
  if (Number.isNaN(pub.getTime())) return null

  const now = new Date(currentMs)
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  const pubStart = new Date(pub.getFullYear(), pub.getMonth(), pub.getDate()).getTime()
  const days = Math.round((todayStart - pubStart) / 86_400_000)

  if (days <= 0) return 'today'
  if (days === 1) return 'yesterday'
  if (days < 14) return `${days} days ago`
  const weeks = Math.floor(days / 7)
  if (days < 60) return weeks === 1 ? '1 week ago' : `${weeks} weeks ago`
  const months = Math.floor(days / 30)
  if (days < 365) return months === 1 ? '1 month ago' : `${months} months ago`
  const years = Math.floor(days / 365)
  return years === 1 ? '1 year ago' : `${years} years ago`
}

const cliLatest = computed(() => releases.cli.stable ?? releases.cli.insider ?? null)
const vscodeLatest = computed(() => releases.vscode.stable ?? releases.vscode.insider ?? null)

const cliVersion = computed(() => cliLatest.value?.version ?? null)
const vscodeVersion = computed(() => vscodeLatest.value?.version ?? null)

const cliAge = computed(() => formatRelativeAge(cliLatest.value?.publishedAt, nowMs.value))
const vscodeAge = computed(() => formatRelativeAge(vscodeLatest.value?.publishedAt, nowMs.value))

const cliBtnTip = computed(() => {
  if (openMenu.value === 'cli' || !cliLatest.value) return ''
  const datePart = cliLatest.value.publishedAt.slice(0, 10)
  return datePart
    ? `Latest release: v${cliLatest.value.version} (${datePart})`
    : `Latest release: v${cliLatest.value.version}`
})

const vscodeBtnTip = computed(() => {
  if (openMenu.value === 'vscode' || !vscodeLatest.value) return ''
  const datePart = vscodeLatest.value.publishedAt.slice(0, 10)
  return datePart
    ? `Latest release: v${vscodeLatest.value.version} (${datePart})`
    : `Latest release: v${vscodeLatest.value.version}`
})

const cliRows = computed<MenuRow[]>(() => {
  const winGroup: MenuRow[] = [
    {
      kind: 'copy',
      id: 'cli-win',
      icon: 'windows',
      iconLabel: 'Windows (PowerShell)',
      command: CLI_COMMANDS.windows
    },
    {
      kind: 'soon',
      id: 'cli-winget',
      icon: 'windows',
      iconLabel: 'Windows (WinGet)',
      command: 'winget install Nikrun.Cli',
      statusLabel: 'Currently unavailable'
    }
  ]
  const linuxGroup: MenuRow[] = [
    {
      kind: 'copy',
      id: 'cli-linux',
      icon: 'linux',
      iconLabel: 'Linux',
      command: CLI_COMMANDS.linux
    }
  ]
  const macosGroup: MenuRow[] = [
    {
      kind: 'copy',
      id: 'cli-macos',
      icon: 'macos',
      iconLabel: 'macOS',
      command: CLI_COMMANDS.macos
    }
  ]
  const archiveGroup: MenuRow[] = [
    {
      kind: 'link',
      id: 'cli-releases',
      icon: 'download',
      iconLabel: 'Download archive',
      label: 'Manual archives on GitHub Releases',
      href: 'https://github.com/nikrun/cli/releases',
      external: true
    }
  ]

  const currentOs = osReady.value ? activeOs.value : 'linux'
  const groups =
    currentOs === 'windows'
      ? [winGroup, linuxGroup, macosGroup, archiveGroup]
      : currentOs === 'macos'
        ? [macosGroup, linuxGroup, winGroup, archiveGroup]
        : [linuxGroup, macosGroup, winGroup, archiveGroup]

  const rows: MenuRow[] = []
  groups.forEach((group, idx) => {
    if (idx > 0) {
      rows.push({ kind: 'divider', id: `cli-div-${idx}` })
    }
    rows.push(...group)
  })
  return rows
})

const vscodeRows: MenuRow[] = [
  {
    kind: 'copy',
    id: 'vsc-cli',
    method: 'code',
    command: 'code --install-extension nikrun.nikrun'
  },
  { kind: 'divider', id: 'vsc-div-1' },
  {
    kind: 'link',
    id: 'vsc-uri',
    method: 'app',
    label: 'Open directly in Visual Studio Code',
    href: 'vscode:extension/nikrun.nikrun',
    external: false
  },
  { kind: 'divider', id: 'vsc-div-2' },
  {
    kind: 'link',
    id: 'vsc-mkt',
    method: 'web',
    label: 'Visual Studio Marketplace (nikrun.nikrun)',
    href: VSCODE_MARKETPLACE_URL,
    external: true
  },
  { kind: 'divider', id: 'vsc-div-3' },
  {
    kind: 'link',
    id: 'vsc-vsix',
    method: 'vsix',
    label: 'Offline .vsix & insider builds on GitHub',
    href: 'https://github.com/nikrun/vscode/releases',
    external: true
  }
]

const SHELL_SUBCOMMANDS = new Set(['install', 'add', 'mcp', 'skills', 'run', 'init', 'sdk', 'pkg'])

function tokenizeRowCommand(command: string, syntax: RowSyntax = 'shell'): SyntaxToken[] {
  const parts = command.split(/(\s+)/)

  if (syntax === 'prompt') {
    return parts
      .filter((part) => part.length > 0)
      .map((part): SyntaxToken => {
        if (/^https?:\/\//.test(part)) return { kind: 'arg', text: part }
        if (part === 'nik') return { kind: 'bin', text: part }
        return { kind: 'plain', text: part }
      })
  }

  const tokens: SyntaxToken[] = []
  let expectBin = true
  let prevSub = ''

  for (const part of parts) {
    if (!part) continue
    if (/^\s+$/.test(part)) {
      tokens.push({ kind: 'plain', text: part })
      continue
    }
    if (part === '|' || part === '--') {
      tokens.push({ kind: 'op', text: part })
      expectBin = true
      prevSub = ''
      continue
    }
    if (expectBin) {
      tokens.push({ kind: 'bin', text: part })
      expectBin = false
      prevSub = ''
      continue
    }
    if (part.startsWith('-')) {
      tokens.push({ kind: 'flag', text: part })
      prevSub = ''
      continue
    }
    if (
      SHELL_SUBCOMMANDS.has(part) &&
      prevSub !== 'add' &&
      prevSub !== 'install'
    ) {
      tokens.push({ kind: 'flag', text: part })
      prevSub = part
      continue
    }
    tokens.push({ kind: 'arg', text: part })
    prevSub = ''
  }

  return tokens
}

const agentRows: MenuRow[] = [
  {
    kind: 'copy',
    id: 'ag-prompt',
    method: 'prompt',
    syntax: 'prompt',
    command: 'Read https://nikrun.dev/llms.txt and install the nik CLI and VS Code extension.'
  },
  { kind: 'divider', id: 'ag-div-1' },
  {
    kind: 'copy',
    id: 'ag-skills',
    method: 'skills',
    command: 'npx skills add nikrun/skills'
  },
  { kind: 'divider', id: 'ag-div-2' },
  {
    kind: 'copy',
    id: 'ag-mcp',
    method: 'claude',
    command: 'claude mcp add nik -- nik mcp'
  },
  { kind: 'divider', id: 'ag-div-3' },
  {
    kind: 'link',
    id: 'ag-llms',
    method: 'llms',
    label: 'https://nikrun.dev/llms.txt',
    href: '/llms.txt',
    external: true
  }
]

async function writeToClipboard(text: string) {
  try {
    await navigator.clipboard.writeText(text)
  } catch {
    const ta = document.createElement('textarea')
    ta.value = text
    ta.setAttribute('readonly', '')
    ta.style.position = 'fixed'
    ta.style.opacity = '0'
    document.body.appendChild(ta)
    ta.select()
    document.execCommand('copy')
    document.body.removeChild(ta)
  }
}

async function copyMenuRow(row: MenuRowCopy) {
  if (!inBrowser) return
  await writeToClipboard(row.command)

  copiedRowId.value = row.id
  if (rowCopyTimer !== null) clearTimeout(rowCopyTimer)
  rowCopyTimer = setTimeout(() => {
    copiedRowId.value = null
    rowCopyTimer = null
  }, 1800)
}

function clampOpenPopover() {
  if (!inBrowser || !rootEl.value || !openMenu.value) return
  const menuEl = rootEl.value.querySelector<HTMLElement>('.nik-pop-menu')
  if (!menuEl) return
  const rect = menuEl.getBoundingClientRect()
  const margin = 16
  if (rect.right > window.innerWidth - margin) {
    const overflow = rect.right - (window.innerWidth - margin)
    const maxShiftLeft = rect.left - margin
    menuShiftX.value = -Math.round(Math.min(overflow, Math.max(0, maxShiftLeft)))
  }
}

function toggleMenu(id: MenuId) {
  if (openMenu.value === id) {
    openMenu.value = null
    menuShiftX.value = 0
    return
  }
  menuShiftX.value = 0
  openMenu.value = id
  void nextTick(clampOpenPopover)
}

function closeMenu() {
  openMenu.value = null
  menuShiftX.value = 0
}

function onDocumentPointerDown(e: PointerEvent) {
  if (!openMenu.value || !rootEl.value) return
  const target = e.target
  if (target instanceof Node && !rootEl.value.contains(target)) {
    closeMenu()
  }
}

function onDocumentKeyDown(e: KeyboardEvent) {
  if (e.key === 'Escape' && openMenu.value) {
    closeMenu()
  }
}

function onWindowResize() {
  if (!openMenu.value) return
  menuShiftX.value = 0
  void nextTick(clampOpenPopover)
}

onMounted(() => {
  if (!inBrowser) return
  nowMs.value = Date.now()
  document.addEventListener('pointerdown', onDocumentPointerDown)
  document.addEventListener('keydown', onDocumentKeyDown)
  window.addEventListener('resize', onWindowResize, { passive: true })
})

onUnmounted(() => {
  if (inBrowser) {
    document.removeEventListener('pointerdown', onDocumentPointerDown)
    document.removeEventListener('keydown', onDocumentKeyDown)
    window.removeEventListener('resize', onWindowResize)
  }
  if (rowCopyTimer !== null) clearTimeout(rowCopyTimer)
})
</script>

<template>
  <div ref="rootEl" class="nik-hero-install-group" role="group" aria-label="Install Nikrun">
    <div class="action nik-install-prefix" aria-hidden="true">
      <span class="nik-install-prefix-text">Install</span>
      <svg
        class="nik-install-prefix-arrow"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2.25"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <path d="M5 12h14" />
        <path d="m12 5 7 7-7 7" />
      </svg>
    </div>

    <!-- 1. CLI Popover Button -->
    <div class="action nik-pop-anchor">
      <button
        type="button"
        class="nik-solid-btn nik-cli-main"
        :class="{ 'is-open': openMenu === 'cli' }"
        aria-haspopup="menu"
        :aria-expanded="openMenu === 'cli' ? 'true' : 'false'"
        :data-nik-tip-title="cliBtnTip || undefined"
        @click="toggleMenu('cli')"
      >
        <span class="nik-solid-icon-wrap" aria-hidden="true">
          <svg
            class="nik-os-v nik-os-win nik-solid-icon"
            viewBox="0 0 24 24"
            fill="currentColor"
          >
            <path
              d="M0 3.449L9.75 2.1v9.451H0zm10.55-1.512L24 0v11.4h-13.45zM0 12.6h9.75v9.451L0 20.7zm10.55 0H24V24l-13.45-1.899z"
            />
          </svg>
          <svg
            class="nik-os-v nik-os-linux nik-solid-icon"
            viewBox="0 0 24 24"
            fill="currentColor"
          >
            <path
              fill-rule="evenodd"
              clip-rule="evenodd"
              d="M12 2C8.68 2 6.5 4.68 6.5 7.85c0 1.48.48 2.87 1.3 4.02l-1.8 3.59c-.43.76-.66 1.61-.66 2.48 0 3.06 3.16 5.41 7 5.41s7-2.35 7-5.41c0-.87-.23-1.72-.66-2.48l-1.8-3.59c.82-1.15 1.3-2.54 1.3-4.02C17.5 4.68 15.32 2 12 2zm-2 4.5a1 1 0 1 1 0 2 1 1 0 0 1 0-2zm4 0a1 1 0 1 1 0 2 1 1 0 0 1 0-2zm-5.8 6.8c.4-2.8 2.1-4.8 3.8-4.8s3.4 2 3.8 4.8c.1.9-.3 1.8-1.1 2.4-1 .8-1.7 1.1-2.7 1.1s-1.7-.3-2.7-1.1c-.8-.6-1.2-1.5-1.1-2.4z"
            />
          </svg>
          <svg
            class="nik-os-v nik-os-macos nik-solid-icon"
            viewBox="0 0 24 24"
            fill="currentColor"
          >
            <path
              d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.37c.62-.75 1.04-1.8 0.92-2.87-.9.04-2 .6-2.64 1.35-.57.65-.07 1.72.05 2.78 1.01.08 2.05-.51 2.67-1.26z"
            />
          </svg>
        </span>
        <span>CLI</span>
        <span v-if="cliVersion" class="nik-btn-version">
          v{{ cliVersion }}<template v-if="cliAge"><span class="nik-ver-sep">·</span>{{ cliAge }}</template>
        </span>
        <svg
          class="nik-chevron"
          :class="{ 'is-up': openMenu === 'cli' }"
          viewBox="0 0 12 12"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M3 4.5L6 7.5L9 4.5"
            stroke="currentColor"
            stroke-width="1.6"
            stroke-linecap="square"
          />
        </svg>
      </button>

      <div
        v-if="openMenu === 'cli'"
        class="nik-pop-menu"
        role="menu"
        aria-label="CLI installation commands"
        :style="menuShiftX ? { transform: `translateX(${menuShiftX}px)` } : undefined"
      >
        <template v-for="row in cliRows" :key="row.id">
          <div
            v-if="row.kind === 'divider'"
            role="separator"
            class="nik-pop-divider"
          />

          <button
            v-else-if="row.kind === 'copy'"
            type="button"
            role="menuitem"
            class="nik-pop-row has-icon"
            :class="{ 'is-copied': copiedRowId === row.id }"
            @click="copyMenuRow(row)"
          >
            <span class="nik-pop-icon-cell" :aria-label="row.iconLabel">
              <svg
                v-if="row.icon === 'windows'"
                class="nik-pop-row-icon"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
              >
                <path
                  d="M0 3.449L9.75 2.1v9.451H0zm10.55-1.512L24 0v11.4h-13.45zM0 12.6h9.75v9.451L0 20.7zm10.55 0H24V24l-13.45-1.899z"
                />
              </svg>
              <svg
                v-else-if="row.icon === 'linux'"
                class="nik-pop-row-icon"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
              >
                <path
                  fill-rule="evenodd"
                  clip-rule="evenodd"
                  d="M12 2C8.68 2 6.5 4.68 6.5 7.85c0 1.48.48 2.87 1.3 4.02l-1.8 3.59c-.43.76-.66 1.61-.66 2.48 0 3.06 3.16 5.41 7 5.41s7-2.35 7-5.41c0-.87-.23-1.72-.66-2.48l-1.8-3.59c.82-1.15 1.3-2.54 1.3-4.02C17.5 4.68 15.32 2 12 2zm-2 4.5a1 1 0 1 1 0 2 1 1 0 0 1 0-2zm4 0a1 1 0 1 1 0 2 1 1 0 0 1 0-2zm-5.8 6.8c.4-2.8 2.1-4.8 3.8-4.8s3.4 2 3.8 4.8c.1.9-.3 1.8-1.1 2.4-1 .8-1.7 1.1-2.7 1.1s-1.7-.3-2.7-1.1c-.8-.6-1.2-1.5-1.1-2.4z"
                />
              </svg>
              <svg
                v-else-if="row.icon === 'macos'"
                class="nik-pop-row-icon"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
              >
                <path
                  d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.37c.62-.75 1.04-1.8 0.92-2.87-.9.04-2 .6-2.64 1.35-.57.65-.07 1.72.05 2.78 1.01.08 2.05-.51 2.67-1.26z"
                />
              </svg>
            </span>
            <span class="nik-pop-cmd">
              <span
                v-for="(tok, tIdx) in tokenizeRowCommand(row.command, row.syntax)"
                :key="tIdx"
                :class="`nik-tok-${tok.kind}`"
              >{{ tok.text }}</span>
            </span>
            <span class="nik-pop-action-wrap" aria-live="polite">
              <span
                class="nik-pop-action"
                :class="{ 'is-copied': copiedRowId === row.id }"
                :aria-label="copiedRowId === row.id ? 'Copied' : 'Copy'"
              >
                <span v-if="copiedRowId === row.id" class="nik-pop-copied-tag">Copied</span>
                <svg
                  class="nik-pop-action-icon"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  aria-hidden="true"
                >
                  <rect width="8" height="4" x="8" y="2" rx="1" ry="1" />
                  <path
                    d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"
                  />
                  <path v-if="copiedRowId === row.id" d="m9 14 2 2 4-4" />
                </svg>
              </span>
            </span>
          </button>

          <div
            v-else-if="row.kind === 'soon'"
            role="menuitem"
            aria-disabled="true"
            class="nik-pop-row has-icon is-soon"
          >
            <span class="nik-pop-icon-cell" :aria-label="row.iconLabel">
              <svg
                class="nik-pop-row-icon"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
              >
                <path
                  d="M0 3.449L9.75 2.1v9.451H0zm10.55-1.512L24 0v11.4h-13.45zM0 12.6h9.75v9.451L0 20.7zm10.55 0H24V24l-13.45-1.899z"
                />
              </svg>
            </span>
            <span class="nik-pop-cmd">
              <span
                v-for="(tok, tIdx) in tokenizeRowCommand(row.command, row.syntax)"
                :key="tIdx"
                :class="`nik-tok-${tok.kind}`"
              >{{ tok.text }}</span>
            </span>
            <span class="nik-pop-soon-label">{{ row.statusLabel ?? 'Soon' }}</span>
          </div>

          <a
            v-else
            role="menuitem"
            class="nik-pop-row has-icon is-link"
            :href="row.href"
            :target="row.external ? '_blank' : undefined"
            :rel="row.external ? 'noopener noreferrer' : undefined"
            @click="closeMenu"
          >
            <span class="nik-pop-icon-cell" :aria-label="row.iconLabel">
              <svg
                class="nik-pop-row-icon"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" y1="15" x2="12" y2="3" />
              </svg>
            </span>
            <span class="nik-pop-cmd">{{ row.label }}</span>
            <span class="nik-pop-action-wrap">
              <span class="nik-pop-action" aria-hidden="true">
                <svg
                  class="nik-pop-action-icon"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                >
                  <path d="M7 17L17 7" />
                  <path d="M7 7h10v10" />
                </svg>
              </span>
            </span>
          </a>
        </template>
      </div>
    </div>

    <!-- 2. VS Code Popover Button -->
    <div class="action nik-pop-anchor">
      <button
        type="button"
        class="nik-solid-btn"
        :class="{ 'is-open': openMenu === 'vscode' }"
        aria-haspopup="menu"
        :aria-expanded="openMenu === 'vscode' ? 'true' : 'false'"
        :data-nik-tip-title="vscodeBtnTip || undefined"
        @click="toggleMenu('vscode')"
      >
        <span class="nik-solid-icon-wrap" aria-hidden="true">
          <svg class="nik-solid-icon" viewBox="0 0 24 24" fill="currentColor">
            <path
              d="M23.15 2.587L18.21.21a1.494 1.494 0 0 0-1.705.29l-9.46 8.63-4.12-3.128a.999.999 0 0 0-1.276.057L.327 7.261A1 1 0 0 0 .326 8.74L3.899 12 .326 15.26a1 1 0 0 0 .001 1.479L1.65 17.94a.999.999 0 0 0 1.276.057l4.12-3.128 9.46 8.63a1.492 1.492 0 0 0 1.704.29l4.942-2.377A1.5 1.5 0 0 0 24 20.06V3.939a1.5 1.5 0 0 0-.85-1.352zm-5.146 14.861L10.826 12l7.178-5.448v10.896z"
            />
          </svg>
        </span>
        <span>VS Code</span>
        <span v-if="vscodeVersion" class="nik-btn-version">
          v{{ vscodeVersion }}<template v-if="vscodeAge"><span class="nik-ver-sep">·</span>{{ vscodeAge }}</template>
        </span>
        <svg
          class="nik-chevron"
          :class="{ 'is-up': openMenu === 'vscode' }"
          viewBox="0 0 12 12"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M3 4.5L6 7.5L9 4.5"
            stroke="currentColor"
            stroke-width="1.6"
            stroke-linecap="square"
          />
        </svg>
      </button>

      <div
        v-if="openMenu === 'vscode'"
        class="nik-pop-menu"
        role="menu"
        aria-label="VS Code Extension installation options"
        :style="menuShiftX ? { transform: `translateX(${menuShiftX}px)` } : undefined"
      >
        <template v-for="row in vscodeRows" :key="row.id">
          <div
            v-if="row.kind === 'divider'"
            role="separator"
            class="nik-pop-divider"
          />

          <button
            v-else-if="row.kind === 'copy'"
            type="button"
            role="menuitem"
            class="nik-pop-row"
            :class="{ 'is-copied': copiedRowId === row.id }"
            @click="copyMenuRow(row)"
          >
            <span class="nik-pop-method">{{ row.method }}</span>
            <span class="nik-pop-cmd">
              <span
                v-for="(tok, tIdx) in tokenizeRowCommand(row.command, row.syntax)"
                :key="tIdx"
                :class="`nik-tok-${tok.kind}`"
              >{{ tok.text }}</span>
            </span>
            <span class="nik-pop-action-wrap" aria-live="polite">
              <span
                class="nik-pop-action"
                :class="{ 'is-copied': copiedRowId === row.id }"
                :aria-label="copiedRowId === row.id ? 'Copied' : 'Copy'"
              >
                <span v-if="copiedRowId === row.id" class="nik-pop-copied-tag">Copied</span>
                <svg
                  class="nik-pop-action-icon"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  aria-hidden="true"
                >
                  <rect width="8" height="4" x="8" y="2" rx="1" ry="1" />
                  <path
                    d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"
                  />
                  <path v-if="copiedRowId === row.id" d="m9 14 2 2 4-4" />
                </svg>
              </span>
            </span>
          </button>

          <a
            v-else-if="row.kind === 'link'"
            role="menuitem"
            class="nik-pop-row is-link"
            :href="row.href"
            :target="row.external ? '_blank' : undefined"
            :rel="row.external ? 'noopener noreferrer' : undefined"
            @click="closeMenu"
          >
            <span class="nik-pop-method">{{ row.method }}</span>
            <span class="nik-pop-cmd">{{ row.label }}</span>
            <span class="nik-pop-action-wrap">
              <span class="nik-pop-action" aria-hidden="true">
                <svg
                  class="nik-pop-action-icon"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                >
                  <path d="M7 17L17 7" />
                  <path d="M7 7h10v10" />
                </svg>
              </span>
            </span>
          </a>
        </template>
      </div>
    </div>

    <!-- 3. AI Agents Popover Button -->
    <div class="action nik-pop-anchor">
      <button
        type="button"
        class="nik-solid-btn"
        :class="{ 'is-open': openMenu === 'agent' }"
        aria-haspopup="menu"
        :aria-expanded="openMenu === 'agent' ? 'true' : 'false'"
        @click="toggleMenu('agent')"
      >
        <span class="nik-solid-icon-wrap" aria-hidden="true">
          <svg
            class="nik-solid-icon nik-bot-icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path d="M12 8V4H8" />
            <rect width="16" height="12" x="4" y="8" rx="2" />
            <path d="M2 14h2" />
            <path d="M20 14h2" />
            <path d="M15 13v2" />
            <path d="M9 13v2" />
          </svg>
        </span>
        <span>AI Agents</span>
        <svg
          class="nik-chevron"
          :class="{ 'is-up': openMenu === 'agent' }"
          viewBox="0 0 12 12"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M3 4.5L6 7.5L9 4.5"
            stroke="currentColor"
            stroke-width="1.6"
            stroke-linecap="square"
          />
        </svg>
      </button>

      <div
        v-if="openMenu === 'agent'"
        class="nik-pop-menu"
        role="menu"
        aria-label="AI agent setup commands"
        :style="menuShiftX ? { transform: `translateX(${menuShiftX}px)` } : undefined"
      >
        <template v-for="row in agentRows" :key="row.id">
          <div
            v-if="row.kind === 'divider'"
            role="separator"
            class="nik-pop-divider"
          />

          <button
            v-else-if="row.kind === 'copy'"
            type="button"
            role="menuitem"
            class="nik-pop-row"
            :class="{ 'is-copied': copiedRowId === row.id }"
            @click="copyMenuRow(row)"
          >
            <span class="nik-pop-method">{{ row.method }}</span>
            <span class="nik-pop-cmd">
              <span
                v-for="(tok, tIdx) in tokenizeRowCommand(row.command, row.syntax)"
                :key="tIdx"
                :class="`nik-tok-${tok.kind}`"
              >{{ tok.text }}</span>
            </span>
            <span class="nik-pop-action-wrap" aria-live="polite">
              <span
                class="nik-pop-action"
                :class="{ 'is-copied': copiedRowId === row.id }"
                :aria-label="copiedRowId === row.id ? 'Copied' : 'Copy'"
              >
                <span v-if="copiedRowId === row.id" class="nik-pop-copied-tag">Copied</span>
                <svg
                  class="nik-pop-action-icon"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  aria-hidden="true"
                >
                  <rect width="8" height="4" x="8" y="2" rx="1" ry="1" />
                  <path
                    d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"
                  />
                  <path v-if="copiedRowId === row.id" d="m9 14 2 2 4-4" />
                </svg>
              </span>
            </span>
          </button>

          <a
            v-else-if="row.kind === 'link'"
            role="menuitem"
            class="nik-pop-row is-link"
            :href="row.href"
            :target="row.external ? '_blank' : undefined"
            :rel="row.external ? 'noopener noreferrer' : undefined"
            @click="closeMenu"
          >
            <span class="nik-pop-method">{{ row.method }}</span>
            <span class="nik-pop-cmd">{{ row.label }}</span>
            <span class="nik-pop-action-wrap">
              <span class="nik-pop-action" aria-hidden="true">
                <svg
                  class="nik-pop-action-icon"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                >
                  <path d="M7 17L17 7" />
                  <path d="M7 7h10v10" />
                </svg>
              </span>
            </span>
          </a>
        </template>
      </div>
    </div>
  </div>
</template>

<style scoped>
.nik-hero-install-group {
  display: contents;
}

.nik-install-prefix {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 38px;
  margin-right: 4px;
  font-family: var(--vp-font-family-mono);
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--vp-c-text-2);
  user-select: none;
}

.nik-install-prefix-arrow {
  width: 13.5px;
  height: 13.5px;
  flex-shrink: 0;
  color: var(--nik-accent-active);
}

.nik-pop-anchor {
  position: relative;
}

.nik-solid-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  height: 38px;
  padding: 0 13px 0 15px;
  border: 1px solid var(--vp-button-brand-border);
  border-radius: 0;
  background-color: var(--vp-button-brand-bg);
  font-family: var(--vp-font-family-mono);
  font-size: 13px;
  font-weight: 600;
  line-height: 36px;
  letter-spacing: -0.01em;
  color: var(--vp-button-brand-text);
  white-space: nowrap;
  cursor: pointer;
  transition:
    background-color 0.18s ease,
    border-color 0.18s ease,
    color 0.18s ease;
}

.nik-solid-btn:hover {
  border-color: var(--vp-button-brand-hover-border);
  background-color: var(--vp-button-brand-hover-bg);
  color: var(--vp-button-brand-hover-text);
}

.nik-solid-btn:active,
.nik-solid-btn.is-open,
.nik-solid-btn.is-open:hover {
  border-color: var(--vp-button-brand-active-border);
  background-color: var(--vp-button-brand-active-bg);
  color: var(--vp-button-brand-active-text);
}

.nik-solid-btn:focus-visible {
  position: relative;
  z-index: 3;
  outline: 2px solid var(--nik-accent);
  outline-offset: 2px;
}

.nik-solid-icon-wrap {
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;
}

.nik-solid-icon {
  width: 13.5px;
  height: 13.5px;
}

.nik-bot-icon {
  width: 15px;
  height: 15px;
}

.nik-btn-version {
  display: inline-flex;
  align-items: center;
  height: 19px;
  padding: 0 6px;
  border-radius: 0;
  background-color: color-mix(in srgb, currentColor 14%, transparent);
  font-family: var(--vp-font-family-mono);
  font-size: 11px;
  font-weight: 500;
  line-height: 19px;
  letter-spacing: -0.01em;
  color: currentColor;
  opacity: 0.86;
}

.nik-ver-sep {
  margin: 0 4px;
  opacity: 0.55;
}

.nik-chevron {
  width: 11.5px;
  height: 11.5px;
  flex-shrink: 0;
  transition: transform 0.16s ease;
}

.nik-chevron.is-up {
  transform: rotate(180deg);
}

.nik-pop-menu {
  position: absolute;
  top: calc(100% + 6px);
  left: 0;
  z-index: 60;
  width: max-content;
  min-width: min(460px, calc(100vw - 32px));
  max-width: calc(100vw - 32px);
  padding: 6px 0;
  border: 1px solid var(--vp-c-border);
  border-radius: 0;
  background-color: var(--vp-c-bg-elv);
  box-shadow: 0 12px 32px rgba(15, 23, 42, 0.12);
}

.nik-pop-divider {
  height: 1px;
  margin: 4px 0;
  background-color: var(--vp-c-divider);
}

.nik-pop-row {
  display: grid;
  grid-template-columns: 54px minmax(0, 1fr) auto;
  align-items: center;
  gap: 14px;
  width: 100%;
  padding: 8px 16px;
  border: none;
  border-radius: 0;
  background: transparent;
  font-family: var(--vp-font-family-mono);
  font-size: 12.5px;
  line-height: 1.45;
  text-align: left;
  text-decoration: none;
  color: var(--vp-c-text-1);
  cursor: pointer;
  transition: background-color 0.14s ease;
}

.nik-pop-row.has-icon {
  grid-template-columns: 18px minmax(0, 1fr) auto;
  gap: 12px;
}

.nik-pop-icon-cell {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--vp-c-text-3);
  transition: color 0.14s ease;
}

.nik-pop-row:hover:not(.is-soon) .nik-pop-icon-cell {
  color: var(--vp-c-text-2);
}

.nik-pop-row-icon {
  width: 13.5px;
  height: 13.5px;
  flex-shrink: 0;
}

.nik-pop-row.is-link::after {
  display: none !important;
}

.nik-pop-row:hover {
  background-color: var(--vp-c-bg-soft);
}

.nik-pop-row:focus-visible {
  outline: 2px solid var(--nik-accent);
  outline-offset: -2px;
}

.nik-pop-row.is-soon {
  cursor: default;
  opacity: 0.52;
}

.nik-pop-row.is-soon:hover {
  background: transparent;
}

.nik-pop-method {
  font-weight: 500;
  color: var(--vp-c-text-3);
  white-space: nowrap;
}

.nik-pop-cmd {
  font-weight: 500;
  color: var(--vp-c-text-1);
  overflow-x: auto;
  white-space: nowrap;
  scrollbar-width: none;
}

.nik-tok-bin {
  color: #6f42c1;
}

.nik-tok-flag {
  color: #005cc5;
}

.nik-tok-arg {
  color: #032f62;
}

.nik-tok-op {
  color: #d73a49;
}

.nik-pop-cmd::-webkit-scrollbar {
  display: none;
}

@media (max-width: 639px) {
  .nik-pop-cmd {
    white-space: normal;
    overflow-wrap: anywhere;
  }
}

.nik-pop-soon-label {
  font-size: 11.5px;
  font-weight: 500;
  color: var(--vp-c-text-2);
  white-space: nowrap;
}

.nik-pop-action-wrap {
  display: inline-flex;
  align-items: center;
  justify-content: flex-end;
  min-width: 22px;
}

.nik-pop-action {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  border: 1px solid var(--vp-code-copy-code-hover-border-color, var(--vp-c-border));
  border-radius: 0;
  background-color: var(--vp-code-copy-code-hover-bg);
  color: var(--vp-c-text-2);
  opacity: 0;
  transition:
    opacity 0.2s ease,
    border-color 0.2s ease,
    background-color 0.2s ease,
    color 0.2s ease;
}

.nik-pop-row:hover .nik-pop-action,
.nik-pop-row:focus-visible .nik-pop-action,
.nik-pop-action.is-copied {
  opacity: 1;
}

.nik-pop-row:hover .nik-pop-action {
  color: var(--vp-c-text-1);
}

.nik-pop-action.is-copied {
  color: var(--vp-c-text-1);
}

.nik-pop-copied-tag {
  position: absolute;
  top: -1px;
  right: calc(100% + 0px);
  display: inline-flex;
  align-items: center;
  height: 22px;
  padding: 0 6px;
  border: 1px solid var(--vp-code-copy-code-hover-border-color, var(--vp-c-border));
  border-right: 0;
  border-radius: 0;
  background-color: var(--vp-code-copy-code-hover-bg);
  font-family: var(--vp-font-family-mono);
  font-size: 11.5px;
  font-weight: 500;
  line-height: 20px;
  color: var(--vp-code-copy-code-active-text, var(--vp-c-text-2));
  white-space: nowrap;
  pointer-events: none;
}

.nik-pop-action-icon {
  width: 14px;
  height: 14px;
  flex-shrink: 0;
}
</style>

<style>
.dark .nik-install-prefix-arrow {
  color: var(--nik-accent);
}

.dark .nik-pop-menu .nik-tok-bin {
  color: #b392f0;
}

.dark .nik-pop-menu .nik-tok-flag {
  color: #79b8ff;
}

.dark .nik-pop-menu .nik-tok-arg {
  color: #9ecbff;
}

.dark .nik-pop-menu .nik-tok-op {
  color: #f97583;
}

.dark .nik-pop-menu {
  box-shadow: 0 14px 36px rgba(0, 0, 0, 0.55);
}

html:not([data-os]) .nik-cli-main .nik-os-v.nik-os-linux,
html[data-os='linux'] .nik-cli-main .nik-os-v.nik-os-linux,
html[data-os='macos'] .nik-cli-main .nik-os-v.nik-os-macos,
html[data-os='windows'] .nik-cli-main .nik-os-v.nik-os-win {
  display: block;
}
</style>
