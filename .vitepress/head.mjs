// Build-time adjustments of every page's <head>.

// The Latin subsets of the two site fonts render the first screen of every
// page; preloading them avoids discovering them only after the CSS.
const PRELOADED_FONTS = [
  /\/geist-latin-wght-normal\.[\w-]+\.woff2$/,
  /\/geist-mono-latin-wght-normal\.[\w-]+\.woff2$/
]

export function fontPreloadTags(assets) {
  return PRELOADED_FONTS.map((pattern) => {
    const href = assets.find((asset) => pattern.test(asset))
    if (!href) throw new Error(`Font to preload is missing from the build: ${pattern}`)
    return ['link', { rel: 'preload', href, as: 'font', type: 'font/woff2', crossorigin: '' }]
  })
}

// VitePress always links vp-icons.css, which only holds the social link icons.
// Without social links the file is empty and the link a render-blocking request.
export function dropIconsStylesheet(html, { base, socialLinks }) {
  if (Array.isArray(socialLinks) && socialLinks.length > 0) return html
  const href = `${base}vp-icons.css`.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return html.replace(new RegExp(`\\s*<link rel="preload stylesheet" href="${href}" as="style">`), '')
}
