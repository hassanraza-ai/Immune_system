import { test } from 'node:test'
import assert from 'node:assert/strict'
import { create, advance, deploy, unavailable } from '../simulation.js'
import { germs } from '../data.js'
import { maintainPools, poolCosts } from '../reserves.js'

function resting() {
  const s = create(425, false)
  s.routine = 'sleep'
  s.next = 100000
  return s
}

function shortage() {
  const s = resting()
  s.marrow = 2
  for (const i of [0, 6, 7])
    Object.assign(s.regions[i], { key: 'staph', load: i ? 31 : 16, inflammation: 22, prime: 600 })
  return s
}

test('old saves gain full reserves and preserve depleted pools and priority on reload', () => {
  const s = resting()
  delete s.pools
  delete s.priority
  advance(s, 0)
  assert.deepEqual(s.pools, [100, 100, 100, 100])
  assert.equal(s.priority, -1)
  s.priority = 0
  s.pools = [0, 45.5, 101, -1]
  advance(s, 0)
  assert.deepEqual(s.pools, [0, 45.5, 100, 0])
  assert.equal(s.priority, 0)
  s.priority = 12
  advance(s, 0)
  assert.equal(s.priority, -1)
})

test('a scarce patrol follows unmet need, stable index ties and an explicit override', () => {
  const s = shortage()
  const directed = structuredClone(s)
  directed.priority = 0
  advance(s, 1)
  advance(directed, 1)
  assert.deepEqual(s.orders.map((o) => o.to), [6])
  assert.deepEqual(directed.orders.map((o) => o.to), [0])
  assert.deepEqual(s.pools, [98, 100, 100, 100])
  assert.deepEqual(directed.pools, s.pools)
  assert.equal(directed.marrow, s.marrow)
  const order = s.orders[0]
  assert.ok(order.auto)
  assert.equal(order.arrive - order.depart, 30)
  assert.equal(order.until - order.arrive, 132)
  const baseline = structuredClone(s)
  advance(baseline, 40)
  advance(directed, 40)
  assert.ok(directed.regions[0].load < baseline.regions[0].load)
  assert.ok(baseline.regions[6].load < directed.regions[6].load)
  s.marrow = 2
  advance(s, 1)
  assert.deepEqual(s.orders.map((o) => o.to), [6, 7])
})

test('a single available patrol in one pool cannot be spent twice', () => {
  const s = shortage()
  s.marrow = 100
  s.pools[0] = 2
  const idle = structuredClone(s)
  for (const r of idle.regions) r.inflammation = 0
  maintainPools(idle, germs)
  maintainPools(s, germs)
  assert.deepEqual(s.orders.map((o) => o.to), [6])
  assert.equal(s.marrow, 98)
  assert.equal(s.pools[0], idle.pools[0] - 2)
  assert.equal(s.nutrition, idle.nutrition)
})

test('empty reserves skip unaffordable sites without consuming their marrow', () => {
  const s = shortage()
  s.priority = 6
  s.pools[0] = 0
  s.regions[1].inflammation = 15
  s.regions[9].boost = s.time + 100
  maintainPools(s, germs)
  assert.equal(s.orders.length, 1)
  assert.equal(s.orders[0].to, 1)
  assert.equal(s.orders[0].type, 1)
  assert.equal(s.orders[0].arrive - s.time, 15)
  assert.equal(s.marrow, 0)
  assert.equal(s.pools[1], 98)
  assert.ok(s.pools[0] > 0 && s.pools[0] < 2)
})

test('each manual order debits only its own pool and failed orders change nothing', () => {
  for (let type = 0; type < 4; type++) {
    const s = resting()
    Object.assign(s.regions[1], { key: 'rhino', load: 22, prime: 0 })
    s.pools[type] = poolCosts[type]
    assert.equal(deploy(s, 1, type), '')
    assert.equal(s.marrow, [84, 78, 100, 100][type])
    assert.deepEqual(s.pools, [0, 1, 2, 3].map((j) => type === j ? 0 : 100))
    const before = structuredClone(s)
    assert.match(unavailable(s, 1, type), /reserve/)
    assert.equal(deploy(s, 1, type), unavailable(s, 1, type))
    assert.deepEqual(s, before)
  }
})

test('marrow and lymph support replenish their respective pools faster than rest alone', () => {
  const control = resting()
  control.pools.fill(0)
  control.marrow = 0
  const marrow = structuredClone(control)
  const lymph = structuredClone(control)
  assert.equal(deploy(marrow, 12, 4), '')
  assert.equal(deploy(lymph, 13, 4), '')
  for (const s of [control, marrow, lymph]) advance(s, 190)
  assert.ok(marrow.marrow > control.marrow)
  for (let type = 0; type < 4; type++) {
    const accelerated = type < 2 ? marrow : lymph
    const other = type < 2 ? lymph : marrow
    assert.ok(control.pools[type] > 0 && control.pools[type] < poolCosts[type])
    assert.ok(accelerated.pools[type] >= poolCosts[type])
    assert.ok(other.pools[type] < poolCosts[type])
  }
  assert.equal(deploy(marrow, 6, 0), '')
  advance(lymph, 3000)
  assert.deepEqual(lymph.pools, [100, 100, 100, 100])
})

test('multiple unattended sites resolve after shortages and save/resume is deterministic', () => {
  const s = shortage()
  s.priority = 7
  s.pools[0] = 2
  advance(s, 10)
  const resumed = JSON.parse(JSON.stringify(s))
  advance(s, 2880)
  for (let hour = 0; hour < 48; hour++) {
    advance(resumed, 60)
    for (const value of resumed.pools) assert.ok(value >= 0 && value <= 100)
  }
  assert.deepEqual(s, resumed)
  for (const i of [0, 6, 7]) assert.equal(s.regions[i].key, null)
})
