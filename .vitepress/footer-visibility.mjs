// Publishes how many pixels of the footer are on screen as a CSS variable on
// <html>, so the fixed sidebar and aside can end above the footer.
//
// Writing a custom property on the root restyles the whole document, so it is
// measured at most once per animation frame and written only when it changes.

export const FOOTER_VISIBLE_VAR = '--nik-footer-visible'

export function footerVisibleHeight(rect, viewportHeight) {
  return Math.round(Math.max(0, Math.min(rect.height, viewportHeight - rect.top)))
}

export function createFooterVisibility({ style, viewportHeight, footer, requestFrame, cancelFrame }) {
  let frame = 0
  let written = null

  function update() {
    const el = footer()
    const visible = el ? footerVisibleHeight(el.getBoundingClientRect(), viewportHeight()) : 0
    const value = `${visible}px`
    if (value === written) return
    written = value
    style.setProperty(FOOTER_VISIBLE_VAR, value)
  }

  return {
    update,

    schedule() {
      if (frame) return
      frame = requestFrame(() => {
        frame = 0
        update()
      })
    },

    stop() {
      if (frame) {
        cancelFrame(frame)
        frame = 0
      }
      written = null
      style.removeProperty(FOOTER_VISIBLE_VAR)
    }
  }
}
