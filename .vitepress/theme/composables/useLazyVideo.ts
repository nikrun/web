import { inBrowser } from 'vitepress'
import type { Directive } from 'vue'
import { createLazyVideoPlayer } from '../../lazy-video.mjs'

type LazyVideoPlayer = ReturnType<typeof createLazyVideoPlayer>

let player: LazyVideoPlayer | null = null

function sharedPlayer(): LazyVideoPlayer | null {
  if (!inBrowser) return null
  if (!player) {
    player = createLazyVideoPlayer({
      IntersectionObserver: window.IntersectionObserver,
      motionQuery:
        typeof window.matchMedia === 'function'
          ? window.matchMedia('(prefers-reduced-motion: reduce)')
          : null
    })
  }
  return player
}

// v-lazy-play: start a muted video once it is near the viewport and pause it off screen.
export const vLazyPlay: Directive<HTMLVideoElement> = {
  mounted(el) {
    sharedPlayer()?.observe(el)
  },
  beforeUnmount(el) {
    sharedPlayer()?.unobserve(el)
  }
}
