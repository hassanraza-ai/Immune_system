import { test } from 'node:test'
import assert from 'node:assert/strict'
import { areas, create, advance, deploy } from '../simulation.js'
import { trip, journeyMinutes } from '../routes.js'

test('preview matches a real journey, with a continuous handoff at the heart', () => {
  const s = create(55, false)
  for (const type of [0, 3]) {
    Object.assign(s.regions[1], { key:'rhino', prime:0, load:25 })
    const minutes = journeyMinutes(s, areas[1].point, type)
    assert.equal(deploy(s, 1, type), '')
    const o = s.orders.at(-1)
    assert.equal(o.arrive - o.depart, minutes)
    const start = trip(o, s.time)
    assert.equal(start.path, type === 0 ? 12 : 13)
    assert.equal(start.position, 1)
    const handoff = o.depart + minutes * (type === 0 ? .36 : .24)
    assert.ok(trip(o, handoff - .001).position < .001)
    assert.ok(trip(o, handoff + .001).position < .001)
    assert.equal(trip(o, o.arrive).path, 1)
    assert.equal(trip(o, o.arrive).position, 1)
    assert.equal(trip(o, o.until).phase,'Retired')
  }
})
test('old orders receive stable IDs and a completed patrol is logged only once', () => {
  const s = create(6, false)
  s.routine='sleep'
  s.next=10000
  deploy(s,0,0)
  deploy(s,0,1)
  for(const o of s.orders) { delete o.id; delete o.origin }
  delete s.nextGroup
  advance(s, 0)
  assert.deepEqual(s.orders.map(o=>o.id),[1,2])
  advance(s, 190)
  assert.equal(s.orders[0].id,2)
  assert.equal(s.log.filter(e=>e.text.includes('#1 finished')).length,1)
  const saved=JSON.parse(JSON.stringify(s))
  deploy(saved,1,0)
  assert.equal(saved.orders.at(-1).id,3)
})
