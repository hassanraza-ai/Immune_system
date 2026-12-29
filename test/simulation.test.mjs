import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  create,
  advance,
  areas,
  deploy,
  expose,
  condition,
  priorities,
  unavailable,
} from '../simulation.js'

function sample(index = 0, key = 'staph') {
  const s = create(819, false)
  s.routine = 'sleep'
  s.next = 100000
  expose(s, index, key, 'Test exposure', index === 0 ? 30 : 0)
  Object.assign(s.regions[index], { mild: false, load: 38, latent: 0 })
  return s
}
test('fixed minute steps survive speed changes and persistence', () => {
  const s = create(2367),
    other = structuredClone(s)
  advance(s, 2880)
  for (let i = 0; i < 1920; i++) advance(other, 1.5)
  assert.deepEqual(s, JSON.parse(JSON.stringify(other)))
})
test('Sami eats, works, travels, socializes, sleeps and encounters microbes independently', () => {
  const s = create(39, false),
    activities = new Set(),
    positions = new Set(),
    events = new Set()
  for (let i = 0; i < 1440 * 7; i++) {
    advance(s, 1)
    positions.add(Math.floor(s.x))
    activities.add(s.routine)
    for (const r of s.regions) if (r.key) events.add(r.key)
  }
  for (const a of ['sleep', 'eat', 'work', 'walk', 'meet']) assert.ok(activities.has(a), a)
  assert.ok(positions.size > 20)
  assert.ok(events.size >= 4)
})
test('exposure outcomes follow activity and ignore world coordinates', () => {
  const s = create(888, false)
  s.routine = 'meet'
  s.next = 3000
  const other = structuredClone(s)
  other.x = 20
  other.z = -30
  advance(s, 1500)
  advance(other, 1500)
  assert.ok(s.log.some((e) => e.kind === 'incident'))
  assert.deepEqual(s.regions, other.regions)
  assert.deepEqual(s.log, other.log)
})
test('wounds can heal without infection and clotting accelerates closure', () => {
  const s = create(405, false)
  s.routine = 'sleep'
  s.next = 100000
  expose(s, 7, null, 'Scrape', 40)
  const other = structuredClone(s)
  assert.equal(condition(s.regions[7]), 'Open wound')
  assert.equal(deploy(s, 7, 4), '')
  advance(s, 25)
  advance(other, 25)
  assert.equal(s.regions[7].wound, 0)
  assert.ok(other.regions[7].wound > 20)
  advance(other, 1000)
  assert.equal(condition(other.regions[7]), 'Healthy')
})
test('multiple sites persist and reinforcements act only after arrival', () => {
  const s = sample()
  expose(s, 4, 'pneumo', 'Respiratory exposure')
  assert.equal(priorities(s).length, 2)
  const other = structuredClone(s)
  assert.equal(deploy(s, 0, 0), '')
  assert.equal(s.energy, 76)
  const minutes = s.orders[0].arrive - s.time - 1
  advance(s, minutes)
  advance(other, minutes)
  assert.equal(s.regions[0].load, other.regions[0].load)
  advance(s, 50)
  advance(other, 50)
  assert.ok(s.regions[0].load < other.regions[0].load - 7)
  assert.equal(s.regions[4].load, other.regions[4].load)
  assert.ok(s.orders.some((o) => o.auto))
})
test('adaptive recognition and memory shorten the delay on repeat exposure', () => {
  const s = sample(1, 'rhino'),
    r = s.regions[1]
  assert.equal(unavailable(s, 1, 3), 'Awaiting recognition')
  assert.equal(unavailable(s, 0, 3), 'Needs infected cells')
  const first = r.prime
  deploy(s, 13, 4)
  advance(s, 100)
  assert.equal(r.prime, first - 300)
  advance(s, first - 300)
  assert.equal(deploy(s, 1, 3), '')
  advance(s, 700)
  assert.equal(r.key, null)
  assert.ok(s.memory.rhino > s.time)
  expose(s, 1, 'rhino', 'Second exposure')
  assert.ok(r.prime < first / 5)
})
test('fever depends on inflammatory signals and raises energy expenditure', () => {
  const s = sample(4, 'pneumo'),
    r = s.regions[4]
  Object.assign(r, { inflammation: 87, load: 80 })
  assert.equal(condition(r), 'Unknown disturbance')
  const other = structuredClone(s)
  deploy(s, 14, 4)
  other.energy = s.energy
  advance(s, 80)
  advance(other, 80)
  assert.equal(condition(r), 'Pneumonia')
  assert.ok(s.temp > 38.5 && s.temp > other.temp)
  assert.ok(s.energy < other.energy)
  assert.ok(s.alert >= 3)
  const well = create(9, false)
  deploy(well, 14, 4)
  advance(well, 10)
  assert.ok(well.temp < 37)
})
test('deployments respect regional limits and the energy budget', () => {
  const s = sample()
  for (let i = 0; i < 3; i++) assert.equal(deploy(s, 0, 0), '')
  assert.equal(deploy(s, 0, 0), 'At capacity')
  s.energy = 0
  assert.equal(deploy(s, 1, 1), 'Low energy')
  assert.equal(deploy(s, 12, 4), 'Low energy')
  assert.equal(s.energy, 0)
})
test('state stays bounded over 90 simulated days', () => {
  const s = create(28334)
  for (let i = 0; i < 90 * 24; i++) {
    advance(s, 60)
    const j = priorities(s)[0]
    if (j !== undefined) deploy(s, j, i % 5)
    for (const value of [
      s.oxygen,
      s.nutrition,
      s.water,
      s.marrow,
      s.energy,
      s.recovery,
      s.immune,
      s.body,
      ...s.regions.flatMap((r) => [r.load, r.inflammation, r.wound, r.damage]),
    ])
      assert.ok(Number.isFinite(value) && value >= 0 && value <= 100)
    assert.ok(s.temp > 35 && s.temp < 41)
    assert.ok(s.log.length <= 50)
    assert.equal(s.regions.length, areas.length)
    assert.ok(s.orders.length < 48)
  }
})

test('version 3 saves acquire supplies without losing history or clock', () => {
  const s = sample(),
    saved = structuredClone(s)
  for (const k of ['oxygen', 'nutrition', 'water', 'marrow']) delete saved[k]
  advance(saved, 0)
  assert.deepEqual(saved, s)
})
test('targeted lung support improves oxygen delivery over untreated illness', () => {
  const s = sample(4, 'pneumo')
  s.regions[4].load = 75
  const other = structuredClone(s)
  deploy(s, 4, 0)
  deploy(s, 4, 1)
  advance(s, 140)
  advance(other, 140)
  assert.ok(s.oxygen > other.oxygen + 8)
  assert.ok(s.regions[4].load < other.regions[4].load)
})
test('digestive illness reduces nutrient uptake and hydration from the same meal', () => {
  const s = sample(5, 'noro'),
    other = create(819, false)
  for (const a of [s, other]) {
    a.routine = 'eat'
    a.water = 56
    a.nutrition = 43
    a.next = a.time + 30
    advance(a, 25)
  }
  assert.ok(s.nutrition > 43 && s.nutrition < other.nutrition)
  assert.ok(s.water > 56 && s.water < other.water)
})
test('scarce marrow makes two regions compete and organ support restores supply faster', () => {
  const s = create(55, false)
  s.marrow = 23
  assert.equal(deploy(s, 6, 1), '')
  const energy = s.energy
  assert.equal(deploy(s, 7, 0), 'Low marrow reserve')
  assert.equal(s.energy, energy)
  const other = structuredClone(s)
  deploy(s, 12, 4)
  advance(s, 90)
  advance(other, 90)
  assert.ok(s.marrow > other.marrow + 12)
  assert.equal(deploy(s, 7, 0), '')
})
test('low resource availability slows repair and energy regeneration', () => {
  const s = create(14, false)
  s.routine = 'sleep'
  s.next = 999
  s.energy = 10
  expose(s, 0, null, 'Scrape', 40)
  const other = structuredClone(s)
  other.nutrition = 18
  advance(s, 80)
  advance(other, 80)
  assert.ok(other.regions[0].wound > s.regions[0].wound)
  assert.ok(other.energy < s.energy)
})
test('critical stress interrupts exertion and resolves as the host recovers', () => {
  const s = create(72, false)
  s.body = 21
  advance(s, 1)
  assert.equal(s.alert, 5)
  assert.equal(s.routine, 'rest')
  s.body = 97
  advance(s, 1)
  assert.equal(s.alert, 0)
})
test('clotting requires a broken barrier and preserves energy when unavailable', () => {
  const s = create(123, false)
  assert.equal(deploy(s, 0, 4), 'No open wound')
  assert.equal(s.energy, 90)
})
