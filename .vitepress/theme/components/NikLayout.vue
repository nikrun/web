<script lang="ts" setup>
import { inBrowser, onContentUpdated, useData } from 'vitepress'
import DefaultTheme from 'vitepress/theme-without-fonts'
import { defineAsyncComponent, nextTick, onMounted, onUnmounted, watch } from 'vue'
import { normalizeOs } from '../../os-paths.mjs'
import { OS_STORAGE_KEY, useOs, type TargetOs } from '../composables/useOs'
const NikHeroInstall = defineAsyncComponent(() => import('./NikHeroInstall.vue'))
import NikTooltip from './NikTooltip.vue'

const { isDark } = useData()
const { activeOs, initOs, setOs, syncCodeGroupsToOs } = useOs()

function syncThemeColor(dark: boolean) {
  if (!inBrowser) return
  let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"][data-nik-active]')
  if (!meta) {
    meta = document.createElement('meta')
    meta.name = 'theme-color'
    meta.setAttribute('data-nik-active', '')
    document.head.appendChild(meta)
  }
  meta.content = dark ? '#0b0e14' : '#ffffff'
}

function onDocumentClick(e: MouseEvent) {
  const target = e.target
  if (!(target instanceof HTMLInputElement)) return
  if (!target.matches('.vp-code-group input')) return

  const group = target.closest<HTMLElement>('.vp-code-group')
  if (!group) return

  const label = target.id
    ? group.querySelector<HTMLLabelElement>(`label[for="${CSS.escape(target.id)}"]`)
    : null
  const os = normalizeOs(label?.dataset.title ?? '') as TargetOs | null
  if (!os) return

  setOs(os)
  nextTick(() => syncCodeGroupsToOs(os, group))
}

function onStorageChange(e: StorageEvent) {
  if (e.key === null || e.key === OS_STORAGE_KEY) {
    initOs()
    nextTick(() => syncCodeGroupsToOs(activeOs.value))
  }
}

onMounted(() => {
  initOs()
  syncThemeColor(isDark.value)
  nextTick(() => syncCodeGroupsToOs(activeOs.value))
  window.addEventListener('click', onDocumentClick)
  window.addEventListener('storage', onStorageChange)
})

onUnmounted(() => {
  if (!inBrowser) return
  window.removeEventListener('click', onDocumentClick)
  window.removeEventListener('storage', onStorageChange)
})

onContentUpdated(() => {
  nextTick(() => syncCodeGroupsToOs(activeOs.value))
})

watch(activeOs, (next) => {
  nextTick(() => syncCodeGroupsToOs(next))
})

watch(isDark, (dark) => {
  syncThemeColor(dark)
})
</script>

<template>
  <DefaultTheme.Layout>
    <template #home-hero-info-after>
      <div class="nik-hero-break" aria-hidden="true" />
      <NikHeroInstall />
    </template>
  </DefaultTheme.Layout>
  <NikTooltip />
</template>
