<script lang="ts" setup>
import { inBrowser } from 'vitepress'
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useOs, type TargetOs } from '../composables/useOs'

type ThemeMode = 'auto' | 'light' | 'dark'
const THEME_STORAGE_KEY = 'vitepress-theme-appearance'

const { activeOs, detectedOs, mode, osReady, setOs } = useOs()

const themeMode = ref<ThemeMode>('auto')
const themeReady = ref(false)

function normalizeThemeMode(raw: string | null): ThemeMode {
  return raw === 'light' || raw === 'dark' ? raw : 'auto'
}

const themeOptions: Array<{ id: ThemeMode; label: string }> = [
  { id: 'auto', label: 'System' },
  { id: 'light', label: 'Light' },
  { id: 'dark', label: 'Dark' }
]

const themeTips = computed<Record<ThemeMode, { title: string; reason: string }>>(() => ({
  auto: {
    title:
      themeReady.value && themeMode.value === 'auto' ? 'Theme: System (active)' : 'Theme: System',
    reason: "Follows your operating system's light or dark appearance automatically."
  },
  light: {
    title: themeReady.value && themeMode.value === 'light' ? 'Theme: Light (active)' : 'Theme: Light',
    reason: 'Always uses the light color theme across the site.'
  },
  dark: {
    title: themeReady.value && themeMode.value === 'dark' ? 'Theme: Dark (active)' : 'Theme: Dark',
    reason: 'Always uses the dark color theme across the site.'
  }
}))

function setThemeMode(next: ThemeMode) {
  if (!inBrowser) return
  let oldValue: string | null = null
  try {
    oldValue = window.localStorage.getItem(THEME_STORAGE_KEY)
    window.localStorage.setItem(THEME_STORAGE_KEY, next)
  } catch {
    // Ignore storage errors
  }
  themeMode.value = next
  try {
    window.dispatchEvent(
      new StorageEvent('storage', {
        key: THEME_STORAGE_KEY,
        oldValue,
        newValue: next,
        storageArea: window.localStorage
      })
    )
  } catch {
    // Ignore StorageEvent construction issues
  }
}

function onThemeStorageChange(e: StorageEvent) {
  if (e.key === null || e.key === THEME_STORAGE_KEY) {
    themeMode.value = normalizeThemeMode(e.newValue)
  }
}

onMounted(() => {
  try {
    themeMode.value = normalizeThemeMode(window.localStorage.getItem(THEME_STORAGE_KEY))
  } catch {
    themeMode.value = 'auto'
  }
  themeReady.value = true
  window.addEventListener('storage', onThemeStorageChange)
})

onUnmounted(() => {
  if (inBrowser) {
    window.removeEventListener('storage', onThemeStorageChange)
  }
})

const osOptions: Array<{ id: TargetOs; label: string }> = [
  { id: 'windows', label: 'Windows' },
  { id: 'linux', label: 'Linux' },
  { id: 'macos', label: 'macOS' }
]

const osTips = computed<Record<TargetOs, { title: string; reason: string }>>(() => {
  const result = {} as Record<TargetOs, { title: string; reason: string }>
  for (const opt of osOptions) {
    let title = `Switch to ${opt.label}`
    if (osReady.value && mode.value === 'auto' && detectedOs.value === opt.id) {
      title = `${opt.label} (detected)`
    } else if (osReady.value && activeOs.value === opt.id) {
      title = `${opt.label} (active)`
    }
    result[opt.id] = {
      title,
      reason: `Tailors paths, commands, and code tabs across the site to ${opt.label}.`
    }
  }
  return result
})
</script>

<template>
  <div class="nik-footer-options" aria-label="Site options">
    <div class="nik-opt-group">
      <span class="nik-opt-label">OS</span>

      <div class="nik-opt-switcher" role="group" aria-label="Operating system">
        <button
          v-for="opt in osOptions"
          :key="opt.id"
          type="button"
          class="nik-opt-btn"
          :class="{ 'is-active': osReady && activeOs === opt.id }"
          :aria-label="opt.label"
          :aria-pressed="osReady && activeOs === opt.id ? 'true' : 'false'"
          :data-nik-tip-title="osTips[opt.id].title"
          :data-nik-tip="osTips[opt.id].reason"
          @click="setOs(opt.id)"
        >
          <svg
            v-if="opt.id === 'windows'"
            class="nik-opt-icon"
            viewBox="0 0 24 24"
            fill="currentColor"
            aria-hidden="true"
          >
            <path
              d="M0 3.449L9.75 2.1v9.451H0zm10.55-1.512L24 0v11.4h-13.45zM0 12.6h9.75v9.451L0 20.7zm10.55 0H24V24l-13.45-1.899z"
            />
          </svg>
          <svg
            v-else-if="opt.id === 'linux'"
            class="nik-opt-icon"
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
            v-else
            class="nik-opt-icon"
            viewBox="0 0 24 24"
            fill="currentColor"
            aria-hidden="true"
          >
            <path
              d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.37c.62-.75 1.04-1.8 0.92-2.87-.9.04-2 .6-2.64 1.35-.57.65-.07 1.72.05 2.78 1.01.08 2.05-.51 2.67-1.26z"
            />
          </svg>
        </button>
      </div>
    </div>

    <span class="nik-opt-divider" aria-hidden="true" />

    <div class="nik-opt-group">
      <span class="nik-opt-label">Theme</span>

      <div class="nik-opt-switcher" role="group" aria-label="Color theme">
        <button
          v-for="t in themeOptions"
          :key="t.id"
          type="button"
          class="nik-opt-btn"
          :class="{ 'is-active': themeReady && themeMode === t.id }"
          :aria-label="t.label"
          :aria-pressed="themeReady && themeMode === t.id ? 'true' : 'false'"
          :data-nik-tip-title="themeTips[t.id].title"
          :data-nik-tip="themeTips[t.id].reason"
          @click="setThemeMode(t.id)"
        >
          <svg
            v-if="t.id === 'auto'"
            class="nik-opt-icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <rect x="2" y="3" width="20" height="14" rx="2" />
            <path d="M8 21h8" />
            <path d="M12 17v4" />
          </svg>
          <svg
            v-else-if="t.id === 'light'"
            class="nik-opt-icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2" />
            <path d="M12 20v2" />
            <path d="m4.93 4.93 1.41 1.41" />
            <path d="m17.66 17.66 1.41 1.41" />
            <path d="M2 12h2" />
            <path d="M20 12h2" />
            <path d="m6.34 17.66-1.41 1.41" />
            <path d="m19.07 4.93-1.41 1.41" />
          </svg>
          <svg
            v-else
            class="nik-opt-icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
          </svg>
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.nik-footer-options {
  margin-top: 14px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 8px 14px;
}

.nik-opt-group {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.nik-opt-label {
  font-size: 13px;
  font-weight: 500;
  color: var(--vp-c-text-2);
}

.nik-opt-divider {
  width: 1px;
  height: 14px;
  background-color: var(--vp-c-divider);
}

.nik-opt-switcher {
  display: inline-flex;
  align-items: center;
  gap: 2px;
}

.nik-opt-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  padding: 0;
  border: none;
  border-radius: 0;
  background: transparent;
  color: var(--vp-c-text-3);
  cursor: pointer;
  transition:
    color 0.2s,
    background-color 0.2s,
    box-shadow 0.2s;
}

.nik-opt-btn:hover {
  color: var(--vp-c-text-1);
  background-color: var(--vp-c-bg-soft);
}

.nik-opt-btn.is-active {
  color: var(--vp-c-brand-1);
  background-color: transparent;
  box-shadow: inset 0 -2px 0 var(--nik-accent);
}

.nik-opt-btn:focus-visible {
  outline: 2px solid var(--nik-accent);
  outline-offset: 1px;
}

.nik-opt-icon {
  width: 14px;
  height: 14px;
  flex-shrink: 0;
}
</style>
