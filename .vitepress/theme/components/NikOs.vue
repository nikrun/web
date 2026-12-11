<script lang="ts" setup>
import { computed } from 'vue'
import { buildOsTooltip, OS_INLINE_TIP_REASON } from '../../os-paths.mjs'

const props = withDefaults(
  defineProps<{
    win?: string
    unix?: string
    linux?: string
    macos?: string
    code?: boolean
  }>(),
  { code: true }
)

const winVal = computed(() => props.win ?? '')
const linuxVal = computed(() => props.linux ?? props.unix ?? '')
const macosVal = computed(() => props.macos ?? props.unix ?? '')
const isUnixShared = computed(() => linuxVal.value === macosVal.value)
const tooltip = computed(() =>
  buildOsTooltip({
    win: winVal.value,
    linux: linuxVal.value,
    macos: macosVal.value
  })
)
</script>

<template>
  <component
    :is="code ? 'code' : 'span'"
    :class="code ? 'nik-os-code' : 'nik-os-text'"
    :data-nik-tip-title="tooltip"
    :data-nik-tip="OS_INLINE_TIP_REASON"
    :data-nik-tip-mono="code ? 'true' : undefined"
  >
    <template v-if="isUnixShared">
      <span class="nik-os-v nik-os-unix">{{ linuxVal }}</span>
      <span class="nik-os-v nik-os-win">{{ winVal }}</span>
    </template>
    <template v-else>
      <span class="nik-os-v nik-os-win">{{ winVal }}</span>
      <span class="nik-os-v nik-os-linux">{{ linuxVal }}</span>
      <span class="nik-os-v nik-os-macos">{{ macosVal }}</span>
    </template>
  </component>
</template>
