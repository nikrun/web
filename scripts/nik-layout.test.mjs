import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const layout = fs.readFileSync(
  path.join(root, '.vitepress', 'theme', 'components', 'NikLayout.vue'),
  'utf8'
)

test('the layout loads the hero install menu as an async chunk, not with every page', () => {
  assert.doesNotMatch(layout, /^import\s+NikHeroInstall\b/m)
  assert.match(layout, /defineAsyncComponent\(\(\) => import\('\.\/NikHeroInstall\.vue'\)\)/)
})
