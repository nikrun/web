import test from 'node:test'
import assert from 'node:assert/strict'

import { createLazyVideoPlayer, LAZY_VIDEO_MARGIN } from '../.vitepress/lazy-video.mjs'

class FakeVideo {
  constructor() {
    this.paused = true
    this.plays = 0
    this.listeners = new Map()
  }
  play() {
    this.plays++
    this.paused = false
    return Promise.resolve()
  }
  pause() {
    if (this.paused) return
    this.paused = true
    this.listeners.get('pause')?.forEach((fn) => fn())
  }
  addEventListener(type, fn) {
    if (!this.listeners.has(type)) this.listeners.set(type, new Set())
    this.listeners.get(type).add(fn)
  }
  removeEventListener(type, fn) {
    this.listeners.get(type)?.delete(fn)
  }
  // A pause from the native controls, not from the player.
  userPause() {
    this.pause()
  }
  userPlay() {
    this.paused = false
    this.listeners.get('play')?.forEach((fn) => fn())
  }
}

function fakeObserverClass() {
  const instances = []
  class FakeObserver {
    constructor(callback, options) {
      this.callback = callback
      this.options = options
      this.targets = new Set()
      instances.push(this)
    }
    observe(el) {
      this.targets.add(el)
    }
    unobserve(el) {
      this.targets.delete(el)
    }
    disconnect() {
      this.targets.clear()
    }
    fire(el, isIntersecting) {
      this.callback([{ target: el, isIntersecting }])
    }
  }
  return { FakeObserver, instances }
}

function fakeMotionQuery(matches) {
  const listeners = new Set()
  return {
    matches,
    addEventListener: (_type, fn) => listeners.add(fn),
    removeEventListener: (_type, fn) => listeners.delete(fn),
    set(next) {
      this.matches = next
      listeners.forEach((fn) => fn({ matches: next }))
    },
    listeners
  }
}

function setup(reduced = false) {
  const { FakeObserver, instances } = fakeObserverClass()
  const motion = fakeMotionQuery(reduced)
  const player = createLazyVideoPlayer({ IntersectionObserver: FakeObserver, motionQuery: motion })
  return { player, observer: instances[0], motion }
}

test('a video does not play or load before it comes into view', () => {
  const { player, observer } = setup()
  const video = new FakeVideo()
  player.observe(video)
  assert.equal(video.plays, 0)
  assert.equal(observer.options.rootMargin, LAZY_VIDEO_MARGIN)
})

test('the poster is set only when the video first comes near the viewport', () => {
  const { player, observer } = setup(true)
  const video = new FakeVideo()
  video.dataset = { poster: '/shots/a-poster.png' }
  video.poster = ''
  player.observe(video)
  assert.equal(video.poster, '')
  observer.fire(video, true)
  assert.equal(video.poster, '/shots/a-poster.png')
  video.poster = 'kept'
  observer.fire(video, false)
  observer.fire(video, true)
  assert.equal(video.poster, 'kept')
})

test('a video plays in view and pauses out of view', () => {
  const { player, observer } = setup()
  const video = new FakeVideo()
  player.observe(video)
  observer.fire(video, true)
  assert.equal(video.paused, false)
  observer.fire(video, false)
  assert.equal(video.paused, true)
  observer.fire(video, true)
  assert.equal(video.plays, 2)
})

test('reduced motion keeps videos still, also when it changes at runtime', () => {
  const { player, observer, motion } = setup(true)
  const video = new FakeVideo()
  player.observe(video)
  observer.fire(video, true)
  assert.equal(video.plays, 0)
  motion.set(false)
  assert.equal(video.paused, false)
  motion.set(true)
  assert.equal(video.paused, true)
})

test('a video the user paused stays paused when it scrolls back into view', () => {
  const { player, observer } = setup()
  const video = new FakeVideo()
  player.observe(video)
  observer.fire(video, true)
  video.userPause()
  observer.fire(video, false)
  observer.fire(video, true)
  assert.equal(video.plays, 1)
  assert.equal(video.paused, true)

  video.userPlay()
  observer.fire(video, false)
  assert.equal(video.paused, true)
  observer.fire(video, true)
  assert.equal(video.paused, false)
})

test('unobserve stops tracking and pauses the video', () => {
  const { player, observer } = setup()
  const video = new FakeVideo()
  player.observe(video)
  observer.fire(video, true)
  player.unobserve(video)
  assert.equal(video.paused, true)
  assert.equal(observer.targets.has(video), false)
  assert.equal(video.listeners.get('pause').size, 0)
})

test('disconnect releases the observer and the motion listener', () => {
  const { player, observer, motion } = setup()
  player.observe(new FakeVideo())
  player.disconnect()
  assert.equal(observer.targets.size, 0)
  assert.equal(motion.listeners.size, 0)
})

test('without IntersectionObserver a video plays right away', () => {
  const player = createLazyVideoPlayer({ IntersectionObserver: undefined, motionQuery: null })
  const video = new FakeVideo()
  video.dataset = { poster: '/shots/b-poster.png' }
  player.observe(video)
  assert.equal(video.paused, false)
  assert.equal(video.poster, '/shots/b-poster.png')
})

test('a rejected play() is swallowed', async () => {
  const { player, observer } = setup()
  const video = new FakeVideo()
  video.play = () => Promise.reject(new Error('NotAllowedError'))
  player.observe(video)
  observer.fire(video, true)
  await new Promise((resolve) => setImmediate(resolve))
})
