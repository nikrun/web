<script lang="ts" setup>
import { inBrowser } from 'vitepress'
import { computed, onUnmounted, ref } from 'vue'
import { useOs, type TargetOs } from '../composables/useOs'

const { activeOs, osReady } = useOs()

const INSTALL_COMMANDS: Record<TargetOs, string> = {
  windows: 'irm https://nikrun.dev/install.ps1 | iex',
  linux: 'curl -fsSL https://nikrun.dev/install.sh | bash',
  macos: 'curl -fsSL https://nikrun.dev/install.sh | bash'
}

const OS_NAMES: Record<TargetOs, string> = {
  windows: 'Windows',
  linux: 'Linux',
  macos: 'macOS'
}

const copied = ref(false)
let copyTimer: ReturnType<typeof setTimeout> | null = null

function resolveCurrentOs(): TargetOs {
  if (inBrowser && typeof document !== 'undefined') {
    const attr = document.documentElement.dataset.os
    if (attr === 'windows' || attr === 'linux' || attr === 'macos') {
      return attr
    }
  }
  return activeOs.value
}

const tipTitle = computed(() => {
  if (copied.value) return 'Copied to clipboard'
  if (!osReady.value) return 'Copy install command'
  return `Copy ${OS_NAMES[activeOs.value]} install command`
})

const tipReason = computed(() => {
  if (copied.value) return ''
  const scopePath =
    osReady.value && activeOs.value === 'windows' ? '%USERPROFILE%\\.nikrun' : '~/.nikrun'
  return `Installs nik strictly in user scope (${scopePath}). Switch OS in the footer.`
})

async function copyCommand() {
  if (!inBrowser) return
  const cmd = INSTALL_COMMANDS[resolveCurrentOs()]
  try {
    await navigator.clipboard.writeText(cmd)
  } catch {
    const ta = document.createElement('textarea')
    ta.value = cmd
    ta.setAttribute('readonly', '')
    ta.style.position = 'fixed'
    ta.style.opacity = '0'
    document.body.appendChild(ta)
    ta.select()
    document.execCommand('copy')
    document.body.removeChild(ta)
  }

  copied.value = true
  if (copyTimer !== null) {
    clearTimeout(copyTimer)
  }
  copyTimer = setTimeout(() => {
    copied.value = false
    copyTimer = null
  }, 2000)
}

onUnmounted(() => {
  if (copyTimer !== null) {
    clearTimeout(copyTimer)
  }
})
</script>

<template>
  <div class="action nik-install-action">
    <button
      type="button"
      class="nik-hero-install-btn"
      :class="{ 'is-copied': copied }"
      :aria-label="copied ? 'Copied install command' : 'Copy install command'"
      :data-nik-tip-title="tipTitle"
      :data-nik-tip="tipReason"
      @click="copyCommand"
    >
      <span class="nik-btn-os" aria-hidden="true">
        <svg
          class="nik-os-v nik-os-win nik-btn-os-icon"
          viewBox="0 0 24 24"
          fill="currentColor"
        >
          <path
            d="M0 3.449L9.75 2.1v9.451H0zm10.55-1.512L24 0v11.4h-13.45zM0 12.6h9.75v9.451L0 20.7zm10.55 0H24V24l-13.45-1.899z"
          />
        </svg>
        <svg
          class="nik-os-v nik-os-linux nik-btn-os-icon"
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
          class="nik-os-v nik-os-macos nik-btn-os-icon"
          viewBox="0 0 24 24"
          fill="currentColor"
        >
          <path
            d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.37c.62-.75 1.04-1.8 0.92-2.87-.9.04-2 .6-2.64 1.35-.57.65-.07 1.72.05 2.78 1.01.08 2.05-.51 2.67-1.26z"
          />
        </svg>
      </span>

      <span class="nik-btn-cmd">
        <span class="nik-os-v nik-os-win">irm https://nikrun.dev/install.ps1 | iex</span>
        <span class="nik-os-v nik-os-unix">curl -fsSL https://nikrun.dev/install.sh | bash</span>
      </span>

      <span class="nik-btn-copy" aria-hidden="true">
        <svg
          v-if="!copied"
          class="nik-btn-copy-icon"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <rect x="9" y="9" width="13" height="13" rx="0" />
          <path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1" />
        </svg>
        <svg
          v-else
          class="nik-btn-copy-icon is-check"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2.25"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <polyline points="20 6 9 17 4 12" />
        </svg>
      </span>
    </button>
  </div>
</template>

<style scoped>
.nik-install-action {
  max-width: 100%;
}

.nik-hero-install-btn {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  max-width: 100%;
  height: 38px;
  padding: 0 16px;
  border: 1px solid var(--vp-button-brand-border);
  border-radius: 0;
  background-color: var(--vp-button-brand-bg);
  font-family: var(--vp-font-family-mono);
  font-size: 13px;
  font-weight: 600;
  line-height: 36px;
  letter-spacing: -0.01em;
  color: var(--vp-button-brand-text);
  cursor: pointer;
  transition:
    color 0.25s,
    border-color 0.25s,
    background-color 0.25s;
}

.nik-hero-install-btn:hover {
  border-color: var(--vp-button-brand-hover-border);
  background-color: var(--vp-button-brand-hover-bg);
  color: var(--vp-button-brand-hover-text);
}

.nik-hero-install-btn:active {
  border-color: var(--vp-button-brand-active-border);
  background-color: var(--vp-button-brand-active-bg);
  color: var(--vp-button-brand-active-text);
}

.nik-hero-install-btn:focus-visible {
  outline: 2px solid var(--nik-accent);
  outline-offset: 2px;
}

.nik-btn-os {
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;
  color: var(--vp-button-brand-text);
  opacity: 0.72;
}

.nik-btn-os-icon {
  width: 13px;
  height: 13px;
}

.nik-btn-cmd {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.nik-btn-copy {
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;
  margin-left: 2px;
  color: var(--vp-button-brand-text);
  opacity: 0.72;
  transition: opacity 0.15s ease;
}

.nik-hero-install-btn:hover .nik-btn-copy,
.nik-hero-install-btn.is-copied .nik-btn-copy {
  opacity: 1;
}

.nik-btn-copy-icon {
  width: 13.5px;
  height: 13.5px;
}
</style>

<style>
html:not([data-os]) .nik-hero-install-btn .nik-os-v.nik-os-linux,
html[data-os='linux'] .nik-hero-install-btn .nik-os-v.nik-os-linux,
html[data-os='macos'] .nik-hero-install-btn .nik-os-v.nik-os-macos,
html[data-os='windows'] .nik-hero-install-btn .nik-os-v.nik-os-win {
  display: block;
}

html:not([data-os]) .nik-hero-install-btn .nik-btn-cmd .nik-os-v.nik-os-unix,
html[data-os='linux'] .nik-hero-install-btn .nik-btn-cmd .nik-os-v.nik-os-unix,
html[data-os='macos'] .nik-hero-install-btn .nik-btn-cmd .nik-os-v.nik-os-unix,
html[data-os='windows'] .nik-hero-install-btn .nik-btn-cmd .nik-os-v.nik-os-win {
  display: inline;
}
</style>
