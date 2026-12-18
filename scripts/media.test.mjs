import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import {
  DOC_MEDIA,
  DOC_SHOTS,
  HOME_MEDIA,
  HOME_SHOTS,
  MEDIA_THEMES,
  mediaFiles,
  referencedMediaFiles
} from '../.vitepress/media.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const publicDir = path.join(root, 'src', 'public')

test('mediaFiles derives one MP4 and one WebP poster per video and theme', () => {
  assert.deepEqual(mediaFiles(DOC_SHOTS, 'sdks', 'video', 'dark'), {
    video: '/docs-shots/sdks-dark.mp4',
    poster: '/docs-shots/sdks-dark-poster.webp'
  })
  assert.deepEqual(mediaFiles(HOME_SHOTS, 'vscode', 'video', 'light'), {
    video: '/home-shots/vscode-light.mp4',
    poster: '/home-shots/vscode-light-poster.webp'
  })
})

test('mediaFiles derives one WebP image per screenshot and theme', () => {
  assert.deepEqual(mediaFiles(DOC_SHOTS, 'ci', 'image', 'light'), {
    image: '/docs-shots/ci-light.webp'
  })
})

test('mediaFiles rejects unknown media types and themes', () => {
  assert.throws(() => mediaFiles(DOC_SHOTS, 'ci', 'gif', 'light'), /media type/)
  assert.throws(() => mediaFiles(DOC_SHOTS, 'ci', 'image', 'sepia'), /theme/)
})

test('both shot sets declare their intrinsic size for layout reservation', () => {
  assert.deepEqual([DOC_SHOTS.width, DOC_SHOTS.height], [960, 540])
  assert.deepEqual([HOME_SHOTS.width, HOME_SHOTS.height], [854, 354])
})

test('every doc media entry has a type and a non-empty alt text', () => {
  for (const [id, entry] of Object.entries(DOC_MEDIA)) {
    assert.ok(['video', 'image'].includes(entry.type), `${id} has type ${entry.type}`)
    assert.ok(entry.alt.length > 0, `${id} has no alt text`)
  }
})

test('every doc page references only known media ids', () => {
  const docsDir = path.join(root, 'src', 'docs')
  const files = fs.readdirSync(docsDir, { recursive: true }).filter((f) => f.endsWith('.md'))
  for (const file of files) {
    const text = fs.readFileSync(path.join(docsDir, file), 'utf8')
    for (const match of text.matchAll(/<NikDocMedia\s+id="([^"]+)"/g)) {
      assert.ok(match[1] in DOC_MEDIA, `${file} uses unknown media id ${match[1]}`)
    }
  }
})

test('every referenced media file exists for both themes', () => {
  const files = referencedMediaFiles()
  assert.equal(files.length, new Set(files).size)
  for (const file of files) {
    assert.ok(fs.existsSync(path.join(publicDir, file)), `${file} is missing`)
  }
  assert.ok(files.some((f) => f.endsWith('-dark.mp4')))
  assert.ok(files.every((f) => MEDIA_THEMES.some((t) => f.includes(`-${t}`))))
})

test('the shot folders hold no files the site does not reference', () => {
  const referenced = new Set(referencedMediaFiles())
  for (const dir of [DOC_SHOTS.dir, HOME_SHOTS.dir]) {
    for (const name of fs.readdirSync(path.join(publicDir, dir))) {
      const file = `${dir}/${name}`
      assert.ok(referenced.has(file), `${file} is deployed but never shown`)
    }
  }
})

test('home cards use the scene ids in display order', () => {
  assert.deepEqual(
    HOME_MEDIA.map((m) => m.name),
    ['isolation', 'sdks', 'builds', 'packages', 'vscode', 'ci']
  )
})

test('scenes record MP4 only, because the site serves no WebM', () => {
  const scenesDir = path.join(root, 'scenes')
  for (const name of fs.readdirSync(scenesDir).filter((f) => f.endsWith('.json'))) {
    const text = fs.readFileSync(path.join(scenesDir, name), 'utf8')
    for (const match of text.matchAll(/"formats":\s*(\[[^\]]*\])/g)) {
      assert.deepEqual(JSON.parse(match[1]), ['mp4'], `${name} records ${match[1]}`)
    }
  }
})
