import { test } from 'node:test'
import assert from 'node:assert/strict'
import { create, advance, deploy } from '../simulation.js'
import { courseStep, courseHint } from '../courses.js'

function illness(i, key) {
  const s = create(724, false)
  s.routine = 'sleep'
  s.next = 100000
  Object.assign(s.regions[i], { key, load: 52, prime: 500, inflammation: 28, damage: 8 })
  return s
}

test('quiet, healing and latent sites get no extra illness effects or random draws', () => {
  const s = illness(1, 'rhino')
  s.regions[1].latent = 20
  s.regions[0].wound = 16
  s.regions[3].damage = 9
  const before = structuredClone(s)
  courseStep(s)
  assert.equal(courseHint(s, 4), '')
  assert.equal(courseHint(s, 12), '')
  assert.match(courseHint(s, 1), /exposure/)
  assert.match(courseHint(s, 0), /repair/)
  assert.match(courseHint(s, 3), /Healing/)
  assert.deepEqual(s, before)
})

test('equal lung burdens have different costs in recovery and tissue damage', () => {
  const flu = illness(4, 'flu')
  const other = illness(4, 'pneumo')
  advance(flu, 60)
  advance(other, 60)
  assert.ok(flu.recovery < other.recovery)
  assert.ok(flu.regions[4].damage < other.regions[4].damage)
  assert.ok(flu.oxygen > other.oxygen)
})

test('different gut illnesses spend water or nutrients, and local defense reduces loss', () => {
  const water = illness(5, 'noro')
  const nutrition = illness(5, 'coli')
  const supported = structuredClone(water)
  assert.equal(deploy(supported, 5, 4), '')
  for (const s of [water, nutrition, supported]) advance(s, 50)
  assert.ok(water.water < nutrition.water)
  assert.ok(nutrition.nutrition < water.nutrition)
  assert.ok(supported.water > water.water)
})

test('an open wound and eating with an injured gum increase local damage', () => {
  const wound = illness(7, 'staph')
  wound.regions[7].wound = 35
  const clot = structuredClone(wound)
  assert.equal(deploy(clot, 7, 4), '')
  const gum = illness(2, 'strep')
  gum.regions[2].wound = 15
  const meal = structuredClone(gum)
  meal.routine = 'eat'
  for (const s of [gum, meal, wound, clot]) courseStep(s)
  assert.ok(wound.regions[7].damage > clot.regions[7].damage)
  assert.ok(meal.regions[2].damage > gum.regions[2].damage)
})

test('a cilia sweep limits congestion and leaves every other site alone', () => {
  const cold = illness(1, 'rhino')
  const supported = structuredClone(cold)
  assert.equal(deploy(supported, 1, 4), '')
  for (const s of [cold, supported]) courseStep(s)
  assert.ok(cold.regions[1].inflammation > supported.regions[1].inflammation)
  assert.deepEqual(cold.regions.slice(2), supported.regions.slice(2))
  assert.equal(cold.seed, supported.seed)
})

test('an extra attack clears more load but injures the eye only after arrival', () => {
  const single = illness(3, 'adeno')
  single.regions[3].prime = 0
  assert.equal(deploy(single, 3, 3), '')
  const stacked = structuredClone(single)
  assert.equal(deploy(stacked, 3, 3), '')
  const travel = single.orders[0].arrive - single.time
  for (const s of [single, stacked]) advance(s, travel - 1)
  assert.deepEqual(single.regions[3], stacked.regions[3])
  for (const s of [single, stacked]) advance(s, 30)
  assert.ok(stacked.regions[3].load < single.regions[3].load)
  assert.ok(stacked.regions[3].damage > single.regions[3].damage)
  assert.ok(stacked.regions[3].inflammation > single.regions[3].inflammation)
  assert.match(courseHint(stacked, 3), /injuring/)
  advance(stacked, 3000)
  assert.equal(stacked.regions[3].key, null)
  assert.equal(stacked.regions[3].damage, 0)
})

test('simultaneous effects stay bounded and ignore expired or mismatched orders', () => {
  const s = illness(3, 'adeno')
  Object.assign(s.regions[5], { key: 'noro', load: 90 })
  s.water = 0
  const r = s.regions[3]
  r.inflammation = 100
  r.damage = 100
  const active = { to: 3, type: 3, arrive: s.time, until: s.time + 20, target: 'adeno' }
  s.orders.push(active, { ...active, target: 'flu' }, { ...active, until: s.time })
  courseStep(s)
  assert.equal(s.water, 0)
  assert.equal(r.inflammation, 100)
  assert.equal(r.damage, 100)
  assert.match(courseHint(s, 3), /sensitive/)
})
