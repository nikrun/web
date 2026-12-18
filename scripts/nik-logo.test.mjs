import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const logo = fs.readFileSync(path.join(root, '.vitepress', 'theme', 'components', 'NikLogo.vue'), 'utf8')

function attr(name) {
  const match = logo.match(new RegExp(`\\s${name}="([^"]*)"`))
  assert.ok(match, `<animate> has no ${name} attribute`)
  return match[1]
}

function list(value) {
  return value.split(';').map((item) => item.trim()).filter(Boolean)
}

test('the logo mouth <animate> uses SMIL keySplines that browsers accept', () => {
  const splines = list(attr('keySplines'))
  for (const spline of splines) {
    const points = spline.split(/[\s,]+/).map(Number)
    assert.equal(points.length, 4, `keySpline "${spline}" needs four control values`)
    for (const point of points) {
      assert.ok(point >= 0 && point <= 1, `keySpline "${spline}" leaves the range 0..1`)
    }
  }
})

test('the logo mouth <animate> has one spline per interval and matching values', () => {
  const times = list(attr('keyTimes')).map(Number)
  const values = list(attr('values'))
  const splines = list(attr('keySplines'))

  assert.equal(times[0], 0)
  assert.equal(times.at(-1), 1)
  for (let i = 1; i < times.length; i++) {
    assert.ok(times[i] > times[i - 1], `keyTimes must ascend: ${times.join(';')}`)
  }
  assert.equal(values.length, times.length)
  assert.equal(splines.length, times.length - 1)
})
