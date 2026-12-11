<script lang="ts" setup>
import { inBrowser } from 'vitepress'
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue'

const TRIGGER_SELECTOR = '[data-nik-tip], [data-nik-tip-title], [title]'

const visible = ref(false)
const tipTitle = ref('')
const tipReason = ref('')
const tipMono = ref(false)
const posLeft = ref(0)
const posTop = ref(0)
const tipEl = ref<HTMLElement | null>(null)

let activeEl: HTMLElement | null = null
let showTimer: ReturnType<typeof setTimeout> | null = null

const titleLines = computed(() =>
  tipTitle.value
    ? tipTitle.value
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
    : []
)

const isCompact = computed(() => !tipReason.value && titleLines.value.length === 1)

function clearShowTimer() {
  if (showTimer !== null) {
    clearTimeout(showTimer)
    showTimer = null
  }
}

function hideTooltip() {
  clearShowTimer()
  activeEl = null
  visible.value = false
}

function adoptNativeTitle(trigger: HTMLElement) {
  if (!trigger.hasAttribute('title')) return
  const nativeTitle = trigger.getAttribute('title')?.trim() || ''
  trigger.removeAttribute('title')
  if (!nativeTitle) return

  if (!trigger.dataset.nikTip && (!trigger.dataset.nikTipTitle || trigger.dataset.nikNativeAdopted === 'true')) {
    trigger.dataset.nikTipTitle = nativeTitle
    trigger.dataset.nikNativeAdopted = 'true'
  }
}

function shouldSuppressTrigger(trigger: HTMLElement): boolean {
  if (trigger.classList.contains('outline-link')) {
    return trigger.scrollWidth <= trigger.clientWidth + 1
  }
  if (trigger.matches('button.copy') && trigger.classList.contains('copied')) {
    return true
  }
  return false
}

async function positionTooltip(trigger: HTMLElement) {
  await nextTick()
  const el = tipEl.value
  if (!el || !visible.value || activeEl !== trigger) return

  const rect = trigger.getBoundingClientRect()
  const tipRect = el.getBoundingClientRect()
  const margin = 12
  const gap = 8

  let top = rect.top - tipRect.height - gap
  if (top < margin) {
    top = rect.bottom + gap
  }
  if (top + tipRect.height > window.innerHeight - margin) {
    top = Math.max(margin, window.innerHeight - tipRect.height - margin)
  }

  const centerLeft = rect.left + rect.width / 2 - tipRect.width / 2
  const maxLeft = Math.max(margin, window.innerWidth - tipRect.width - margin)
  const left = Math.min(Math.max(margin, centerLeft), maxLeft)

  posTop.value = Math.round(top)
  posLeft.value = Math.round(left)
}

function showForElement(trigger: HTMLElement, delayMs: number) {
  adoptNativeTitle(trigger)
  if (shouldSuppressTrigger(trigger)) return

  const reason = trigger.dataset.nikTip || ''
  const title = trigger.dataset.nikTipTitle || ''
  if (!reason && !title) return

  clearShowTimer()
  const wasVisible = visible.value
  activeEl = trigger

  const apply = () => {
    if (activeEl !== trigger) return
    adoptNativeTitle(trigger)
    if (shouldSuppressTrigger(trigger)) {
      hideTooltip()
      return
    }
    tipTitle.value = trigger.dataset.nikTipTitle || ''
    tipReason.value = trigger.dataset.nikTip || ''
    tipMono.value = trigger.dataset.nikTipMono === 'true'
    visible.value = true
    void positionTooltip(trigger)
  }

  if (wasVisible || delayMs === 0) {
    apply()
  } else {
    showTimer = setTimeout(apply, delayMs)
  }
}

function onPointerOver(e: PointerEvent) {
  if (e.pointerType === 'touch') return
  const target = e.target
  if (!(target instanceof Element)) return
  const trigger = target.closest<HTMLElement>(TRIGGER_SELECTOR)
  if (!trigger) return
  if (trigger === activeEl && (visible.value || showTimer !== null)) return
  showForElement(trigger, 120)
}

function onPointerOut(e: PointerEvent) {
  if (!activeEl) return
  const related = e.relatedTarget
  if (related instanceof Element) {
    const nextTrigger = related.closest<HTMLElement>(TRIGGER_SELECTOR)
    if (nextTrigger === activeEl) return
  }
  hideTooltip()
}

function onFocusIn(e: FocusEvent) {
  const target = e.target
  if (!(target instanceof Element)) return
  const trigger = target.closest<HTMLElement>(TRIGGER_SELECTOR)
  if (!trigger) return
  showForElement(trigger, 0)
}

function onFocusOut(e: FocusEvent) {
  if (!activeEl) return
  const related = e.relatedTarget
  if (related instanceof Element && related.closest<HTMLElement>(TRIGGER_SELECTOR) === activeEl) {
    return
  }
  hideTooltip()
}

function onKeyDown(e: KeyboardEvent) {
  if (e.key === 'Escape' && visible.value) {
    hideTooltip()
  }
}

onMounted(() => {
  if (!inBrowser) return
  document.addEventListener('pointerover', onPointerOver)
  document.addEventListener('pointerout', onPointerOut)
  document.addEventListener('focusin', onFocusIn)
  document.addEventListener('focusout', onFocusOut)
  document.addEventListener('pointerdown', hideTooltip)
  document.addEventListener('keydown', onKeyDown)
  window.addEventListener('scroll', hideTooltip, { passive: true })
  window.addEventListener('resize', hideTooltip, { passive: true })
})

onUnmounted(() => {
  if (!inBrowser) return
  clearShowTimer()
  document.removeEventListener('pointerover', onPointerOver)
  document.removeEventListener('pointerout', onPointerOut)
  document.removeEventListener('focusin', onFocusIn)
  document.removeEventListener('focusout', onFocusOut)
  document.removeEventListener('pointerdown', hideTooltip)
  document.removeEventListener('keydown', onKeyDown)
  window.removeEventListener('scroll', hideTooltip)
  window.removeEventListener('resize', hideTooltip)
})
</script>

<template>
  <Teleport to="body">
    <Transition name="nik-tip-fade">
      <div
        v-if="visible"
        ref="tipEl"
        role="tooltip"
        class="nik-tooltip"
        :class="{ 'is-compact': isCompact }"
        :style="{ left: `${posLeft}px`, top: `${posTop}px` }"
      >
        <div v-if="titleLines.length" class="nik-tip-title" :class="{ 'is-mono': tipMono }">
          <div v-for="(line, idx) in titleLines" :key="idx" class="nik-tip-line">
            {{ line }}
          </div>
        </div>
        <div v-if="tipReason" class="nik-tip-reason">
          {{ tipReason }}
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.nik-tooltip {
  position: fixed;
  z-index: 100;
  max-width: 310px;
  padding: 8px 10px;
  border: 1px solid var(--vp-c-border);
  border-radius: 6px;
  background-color: var(--vp-c-bg-elv);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.14);
  pointer-events: none;
}

.nik-tooltip.is-compact {
  padding: 5px 8px;
}

.nik-tip-title {
  font-size: 12px;
  font-weight: 600;
  line-height: 1.4;
  color: var(--vp-c-text-1);
}

.nik-tooltip.is-compact .nik-tip-title {
  font-weight: 500;
}

.nik-tip-title.is-mono {
  font-family: var(--vp-font-family-mono);
  font-size: 11.5px;
  font-weight: 500;
  word-break: break-all;
}

.nik-tip-line + .nik-tip-line {
  margin-top: 2px;
}

.nik-tip-reason {
  font-size: 12px;
  line-height: 1.45;
  color: var(--vp-c-text-2);
}

.nik-tip-title + .nik-tip-reason {
  margin-top: 6px;
  padding-top: 6px;
  border-top: 1px solid var(--vp-c-divider);
}

.nik-tip-fade-enter-active,
.nik-tip-fade-leave-active {
  transition: opacity 0.12s ease;
}

.nik-tip-fade-enter-from,
.nik-tip-fade-leave-to {
  opacity: 0;
}
</style>

<style>
.dark .nik-tooltip {
  box-shadow: 0 8px 28px rgba(0, 0, 0, 0.45);
}
</style>
