import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

test('.nvmrc names the Node.js major version the site is built with', () => {
  const major = fs.readFileSync(path.join(root, '.nvmrc'), 'utf8').trim()
  assert.match(major, /^\d+$/)
  assert.ok(Number(major) >= 26, `Node.js ${major} is older than the agreed 26 LTS`)
})

test('the Pages workflow takes Node.js from .nvmrc', () => {
  const workflow = fs.readFileSync(path.join(root, '.github', 'workflows', 'pages.yml'), 'utf8')
  assert.match(workflow, /node-version-file: \.nvmrc/)
  assert.doesNotMatch(workflow, /node-version:/)
})
