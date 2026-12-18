// Plays muted demo videos only while they are on screen.
//
// Videos carry preload="none", no autoplay attribute and their poster only as
// data-poster, so nothing is downloaded until a video comes near the
// viewport: then the poster is set and play() starts the video.
// Off screen the video pauses again, which saves decoding work. A video the
// visitor paused with its controls stays paused, and reduced motion keeps
// every video on its poster.

export const LAZY_VIDEO_MARGIN = '200px 0px'

export function createLazyVideoPlayer({ IntersectionObserver: Observer, motionQuery }) {
  const tracked = new Map()

  function reducedMotion() {
    return Boolean(motionQuery?.matches)
  }

  function reveal(video, state) {
    if (state.revealed) return
    state.revealed = true
    const poster = video.dataset?.poster
    if (poster) video.poster = poster
  }

  function update(video) {
    const state = tracked.get(video)
    if (!state) return
    if (state.inView) reveal(video, state)
    if (state.inView && !state.userPaused && !reducedMotion()) {
      const started = video.play()
      if (started && typeof started.catch === 'function') started.catch(() => {})
    } else if (!video.paused) {
      state.pausing = true
      video.pause()
      state.pausing = false
    }
  }

  const observer = Observer
    ? new Observer(
        (entries) => {
          for (const entry of entries) {
            const state = tracked.get(entry.target)
            if (!state) continue
            state.inView = entry.isIntersecting
            update(entry.target)
          }
        },
        { rootMargin: LAZY_VIDEO_MARGIN }
      )
    : null

  function onMotionChange() {
    for (const video of tracked.keys()) update(video)
  }
  motionQuery?.addEventListener('change', onMotionChange)

  return {
    observe(video) {
      if (tracked.has(video)) return
      const state = { inView: !observer, revealed: false, userPaused: false, pausing: false }
      state.onPause = () => {
        if (!state.pausing) state.userPaused = true
      }
      state.onPlay = () => {
        state.userPaused = false
      }
      video.addEventListener('pause', state.onPause)
      video.addEventListener('play', state.onPlay)
      tracked.set(video, state)
      if (observer) observer.observe(video)
      else update(video)
    },

    unobserve(video) {
      const state = tracked.get(video)
      if (!state) return
      observer?.unobserve(video)
      state.inView = false
      update(video)
      video.removeEventListener('pause', state.onPause)
      video.removeEventListener('play', state.onPlay)
      tracked.delete(video)
    },

    disconnect() {
      for (const video of [...tracked.keys()]) this.unobserve(video)
      observer?.disconnect()
      motionQuery?.removeEventListener('change', onMotionChange)
    }
  }
}
