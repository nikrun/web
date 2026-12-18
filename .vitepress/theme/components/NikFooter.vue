<script setup lang="ts">
import { inBrowser, useData, useRoute } from 'vitepress'
import { nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { createFooterVisibility } from '../../footer-visibility.mjs'
import NikFooterOptions from './NikFooterOptions.vue'

const { theme, frontmatter } = useData()
const route = useRoute()
const footerEl = ref<HTMLElement | null>(null)

let resizeObserver: ResizeObserver | null = null
let visibility: ReturnType<typeof createFooterVisibility> | null = null

function schedule() {
  visibility?.schedule()
}

onMounted(() => {
  visibility = createFooterVisibility({
    style: document.documentElement.style,
    viewportHeight: () => window.innerHeight,
    footer: () => footerEl.value,
    requestFrame: (fn: FrameRequestCallback) => window.requestAnimationFrame(fn),
    cancelFrame: (id: number) => window.cancelAnimationFrame(id)
  })
  visibility.update()
  window.addEventListener('scroll', schedule, { passive: true })
  window.addEventListener('resize', schedule, { passive: true })
  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(schedule)
    resizeObserver.observe(document.body)
    if (footerEl.value) {
      resizeObserver.observe(footerEl.value)
    }
  }
})

onUnmounted(() => {
  if (!inBrowser) return
  window.removeEventListener('scroll', schedule)
  window.removeEventListener('resize', schedule)
  resizeObserver?.disconnect()
  visibility?.stop()
  visibility = null
})

watch(
  () => route.path,
  () => {
    nextTick(schedule)
  }
)
</script>

<template>
  <footer
    v-if="theme.footer && frontmatter.footer !== false"
    ref="footerEl"
    class="VPFooter"
  >
    <div class="container">
      <p v-if="theme.footer.message" class="message" v-html="theme.footer.message"></p>
      <p v-if="theme.footer.copyright" class="copyright" v-html="theme.footer.copyright"></p>
      <NikFooterOptions />
    </div>
  </footer>
</template>

<style scoped>
.VPFooter {
  position: relative;
  z-index: var(--vp-z-index-footer);
  width: 100%;
  border-top: 1px solid var(--vp-c-gutter);
  padding: 32px 24px;
  background-color: var(--vp-c-bg);
}

@media (min-width: 960px) {
  .VPFooter {
    z-index: calc(var(--vp-z-index-sidebar) + 1);
  }
}

.VPFooter :deep(a) {
  text-decoration-line: underline;
  text-underline-offset: 2px;
  transition: color 0.25s;
}

.VPFooter :deep(a:hover) {
  color: var(--vp-c-text-1);
}

@media (min-width: 768px) {
  .VPFooter {
    padding: 32px;
  }
}

.container {
  margin: 0 auto;
  max-width: var(--vp-layout-max-width);
  text-align: center;
}

.message,
.copyright {
  line-height: 24px;
  font-size: 14px;
  font-weight: 500;
  color: var(--vp-c-text-2);
}
</style>
