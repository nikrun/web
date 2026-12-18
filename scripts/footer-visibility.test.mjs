import test from 'node:test'
import assert from 'node:assert/strict'

import {
  createFooterVisibility,
  footerVisibleHeight,
  FOOTER_VISIBLE_VAR
} from '../.vitepress/footer-visibility.mjs'

test('footerVisibleHeight is the part of the footer inside the viewport', () => {
  assert.equal(footerVisibleHeight({ top: 900, height: 120 }, 800), 0)
  assert.equal(footerVisibleHeight({ top: 750, height: 120 }, 800), 50)
  assert.equal(footerVisibleHeight({ top: 600, height: 120 }, 800), 120)
  assert.equal(footerVisibleHeight({ top: 749.6, height: 120 }, 800), 50)
})

function fakeFrames() {
  const queue = new Map()
  let next = 1
  return {
    request(fn) {
      const id = next++
      queue.set(id, fn)
      return id
    },
    cancel(id) {
      queue.delete(id)
    },
    flush() {
      const pending = [...queue.values()]
      queue.clear()
      pending.forEach((fn) => fn())
    },
    get size() {
      return queue.size
    }
  }
}

function fakeStyle() {
  const writes = []
  const values = new Map()
  return {
    writes,
    setProperty(name, value) {
      writes.push([name, value])
      values.set(name, value)
    },
    removeProperty(name) {
      values.delete(name)
    },
    getPropertyValue: (name) => values.get(name) ?? ''
  }
}

function setup(rect = { top: 900, height: 120 }) {
  const frames = fakeFrames()
  const style = fakeStyle()
  const footer = { rect, getBoundingClientRect: () => footer.rect }
  const tracker = createFooterVisibility({
    style,
    viewportHeight: () => 800,
    footer: () => footer,
    requestFrame: frames.request,
    cancelFrame: frames.cancel
  })
  return { tracker, frames, style, footer }
}

test('many scroll events within a frame measure the footer once', () => {
  const { tracker, frames, footer } = setup()
  let reads = 0
  footer.getBoundingClientRect = () => {
    reads++
    return footer.rect
  }
  tracker.schedule()
  tracker.schedule()
  tracker.schedule()
  assert.equal(frames.size, 1)
  frames.flush()
  assert.equal(reads, 1)
})

test('the CSS variable is written only when the visible height changes', () => {
  const { tracker, frames, style, footer } = setup()
  tracker.update()
  tracker.update()
  assert.deepEqual(style.writes, [[FOOTER_VISIBLE_VAR, '0px']])
  footer.rect = { top: 750, height: 120 }
  tracker.schedule()
  frames.flush()
  assert.deepEqual(style.writes.at(-1), [FOOTER_VISIBLE_VAR, '50px'])
  assert.equal(style.writes.length, 2)
})

test('without a footer element the variable is zero', () => {
  const frames = fakeFrames()
  const style = fakeStyle()
  const tracker = createFooterVisibility({
    style,
    viewportHeight: () => 800,
    footer: () => null,
    requestFrame: frames.request,
    cancelFrame: frames.cancel
  })
  tracker.update()
  assert.deepEqual(style.writes, [[FOOTER_VISIBLE_VAR, '0px']])
})

test('stop cancels a pending frame and removes the variable', () => {
  const { tracker, frames, style } = setup({ top: 750, height: 120 })
  tracker.update()
  tracker.schedule()
  tracker.stop()
  assert.equal(frames.size, 0)
  assert.equal(style.getPropertyValue(FOOTER_VISIBLE_VAR), '')
  tracker.update()
  assert.equal(style.getPropertyValue(FOOTER_VISIBLE_VAR), '50px')
})
