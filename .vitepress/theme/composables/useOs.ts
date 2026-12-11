import { inBrowser } from 'vitepress'
import { ref } from 'vue'
import { normalizeOs } from '../../os-paths.mjs'

export type TargetOs = 'windows' | 'linux' | 'macos'
export type OsMode = 'auto' | TargetOs

export const OS_STORAGE_KEY = 'nikrun-os'

const activeOs = ref<TargetOs>('linux')
const mode = ref<OsMode>('auto')
const detectedOs = ref<TargetOs>('linux')
const osReady = ref(false)

interface NavigatorUAData {
  platform?: string
}

export function detectBrowserOs(): TargetOs {
  if (!inBrowser || typeof navigator === 'undefined') return 'linux'
  const uaData = (navigator as Navigator & { userAgentData?: NavigatorUAData }).userAgentData
  const platform = String(uaData?.platform || navigator.platform || '').toLowerCase()
  const ua = String(navigator.userAgent || '').toLowerCase()

  if (platform.includes('win') || ua.includes('windows')) {
    return 'windows'
  }
  if (!/iphone|ipad|ipod/.test(ua) && (platform.includes('mac') || /macintosh|mac os x/.test(ua))) {
    return 'macos'
  }
  return 'linux'
}

export function readQueryOs(): TargetOs | null {
  if (!inBrowser) return null
  try {
    const param = new URLSearchParams(window.location.search).get('os')
    return normalizeOs(param) as TargetOs | null
  } catch {
    return null
  }
}

function readStoredOs(): TargetOs | null {
  if (!inBrowser) return null
  try {
    return normalizeOs(window.localStorage.getItem(OS_STORAGE_KEY)) as TargetOs | null
  } catch {
    return null
  }
}

function applyDocumentOs(os: TargetOs) {
  if (!inBrowser || typeof document === 'undefined') return
  document.documentElement.dataset.os = os
}

export function syncCodeGroupsToOs(targetOs: TargetOs, anchorGroup?: HTMLElement | null) {
  if (!inBrowser || typeof document === 'undefined') return

  const beforeTop = anchorGroup ? anchorGroup.getBoundingClientRect().top : 0

  document.querySelectorAll<HTMLElement>('.vp-code-group').forEach((group) => {
    const labels = Array.from(group.querySelectorAll<HTMLLabelElement>('.tabs > label[data-title]'))
    if (!labels.length) return

    const osCount = labels.reduce((count, label) => {
      return normalizeOs(label.dataset.title ?? '') ? count + 1 : count
    }, 0)
    if (osCount < 2) return

    const matchIdx = labels.findIndex(
      (label) => normalizeOs(label.dataset.title ?? '') === targetOs
    )
    if (matchIdx < 0) return

    const matchedLabel = labels[matchIdx]
    const forId = matchedLabel.getAttribute('for')
    const inputs = Array.from(group.querySelectorAll<HTMLInputElement>('.tabs > input'))
    const targetInput =
      (forId ? group.querySelector<HTMLInputElement>(`#${CSS.escape(forId)}`) : null) ??
      inputs[matchIdx]

    if (targetInput && !targetInput.checked) {
      targetInput.checked = true
    }

    const blocks = group.querySelector<HTMLElement>('.blocks')
    if (blocks) {
      Array.from(blocks.children).forEach((child, idx) => {
        child.classList.toggle('active', idx === matchIdx)
      })
    }
  })

  if (anchorGroup) {
    const afterTop = anchorGroup.getBoundingClientRect().top
    const delta = afterTop - beforeTop
    if (Math.abs(delta) > 1) {
      window.scrollBy(0, delta)
    }
  }
}

export function initOs() {
  if (!inBrowser) return
  const detected = detectBrowserOs()
  detectedOs.value = detected

  const queryOs = readQueryOs()
  const storedOs = readStoredOs()

  if (queryOs) {
    mode.value = storedOs ?? 'auto'
    activeOs.value = queryOs
  } else if (storedOs) {
    mode.value = storedOs
    activeOs.value = storedOs
  } else {
    mode.value = 'auto'
    activeOs.value = detected
  }

  applyDocumentOs(activeOs.value)
  osReady.value = true
}

export function setOs(next: TargetOs) {
  mode.value = next
  activeOs.value = next
  applyDocumentOs(next)

  if (inBrowser) {
    let oldValue: string | null = null
    try {
      oldValue = window.localStorage.getItem(OS_STORAGE_KEY)
      window.localStorage.setItem(OS_STORAGE_KEY, next)
    } catch {
      // Ignore storage errors (e.g. private browsing restrictions)
    }
    try {
      window.dispatchEvent(
        new StorageEvent('storage', {
          key: OS_STORAGE_KEY,
          oldValue,
          newValue: next,
          storageArea: window.localStorage
        })
      )
    } catch {
      // Ignore StorageEvent construction issues
    }
    syncCodeGroupsToOs(next)
  }
}

export function resetOsAuto() {
  if (inBrowser) {
    try {
      window.localStorage.removeItem(OS_STORAGE_KEY)
    } catch {
      // Ignore storage errors
    }
  }
  const detected = detectBrowserOs()
  detectedOs.value = detected
  mode.value = 'auto'
  activeOs.value = detected
  applyDocumentOs(detected)
  syncCodeGroupsToOs(detected)
}

export function useOs() {
  return {
    activeOs,
    mode,
    detectedOs,
    osReady,
    setOs,
    resetOsAuto,
    initOs,
    syncCodeGroupsToOs
  }
}
