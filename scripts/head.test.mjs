import test from 'node:test'
import assert from 'node:assert/strict'

import { dropIconsStylesheet, fontPreloadTags } from '../.vitepress/head.mjs'

const assets = [
  '/assets/geist-cyrillic-wght-normal.BEAKL7Jp.woff2',
  '/assets/geist-latin-ext-wght-normal.DC-KSUi6.woff2',
  '/assets/geist-latin-wght-normal.BgDaEnEv.woff2',
  '/assets/geist-mono-latin-ext-wght-normal.Bwz-egvJ.woff2',
  '/assets/geist-mono-latin-wght-normal.XN7g48iV.woff2',
  '/assets/inter-roman-latin.Di8DUHzh.woff2'
]

test('fontPreloadTags preloads exactly the Latin Geist and Geist Mono fonts', () => {
  assert.deepEqual(fontPreloadTags(assets), [
    [
      'link',
      {
        rel: 'preload',
        href: '/assets/geist-latin-wght-normal.BgDaEnEv.woff2',
        as: 'font',
        type: 'font/woff2',
        crossorigin: ''
      }
    ],
    [
      'link',
      {
        rel: 'preload',
        href: '/assets/geist-mono-latin-wght-normal.XN7g48iV.woff2',
        as: 'font',
        type: 'font/woff2',
        crossorigin: ''
      }
    ]
  ])
})

test('fontPreloadTags fails loudly when a preloaded font is not in the build', () => {
  assert.throws(() => fontPreloadTags(assets.slice(0, 3)), /geist-mono-latin/)
})

const head = `<head>
    <link rel="preload stylesheet" href="/assets/style.46vW4qbQ.css" as="style">
    <link rel="preload stylesheet" href="/vp-icons.css" as="style">
    <script type="module" src="/assets/app.BHuEa1tl.js"></script>`

test('dropIconsStylesheet removes the icon stylesheet when the site shows no social icons', () => {
  const html = dropIconsStylesheet(head, { base: '/', socialLinks: undefined })
  assert.doesNotMatch(html, /vp-icons\.css/)
  assert.match(html, /style\.46vW4qbQ\.css/)
  assert.match(html, /app\.BHuEa1tl\.js/)
  assert.equal(dropIconsStylesheet(head, { base: '/', socialLinks: [] }), html)
})

test('dropIconsStylesheet keeps the icon stylesheet when social icons are configured', () => {
  const html = dropIconsStylesheet(head, {
    base: '/',
    socialLinks: [{ icon: 'github', link: 'https://github.com/nikrun' }]
  })
  assert.equal(html, head)
})

test('dropIconsStylesheet honours a non-root base', () => {
  const based = head.replace('/vp-icons.css', '/docs/vp-icons.css')
  assert.doesNotMatch(dropIconsStylesheet(based, { base: '/docs/' }), /vp-icons\.css/)
})
