import { test } from 'node:test'
import assert from 'node:assert/strict'
import { create, advance } from '../simulation.js'
import { symptoms } from '../care.js'

test('urgent care stabilizes supplies, preserves local damage and ends after observation', () => {
  const s = create(24, false)
  s.body = 20
  s.oxygen = 30
  s.water = 39
  s.regions[4].damage = 40
  advance(s, 1)
  assert.ok(s.inCare && symptoms(s).includes('Under urgent care'))
  assert.ok(s.oxygen > 30 && s.regions[4].damage > 39)
  s.body = 95
  advance(s, 50)
  assert.ok(s.inCare)
  advance(s, 45)
  assert.equal(s.inCare, false)
  assert.equal(s.log.filter(e => e.text.includes('receives urgent')).length, 1)
})

test('brief severe events cause rest while sustained distress brings support', () => {
  const s = create(17, false)
  s.body = 40
  advance(s, 44)
  assert.ok(!s.inCare)
  advance(s, 1)
  assert.ok(s.inCare)
})
