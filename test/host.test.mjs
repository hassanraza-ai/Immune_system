import test from 'node:test'
import assert from 'node:assert/strict'
import { Battle } from '../simulation.js'
import { T } from '../graphics.js'
import { makeTerrain } from '../terrain.js'
import { route } from '../roaming.js'
import {
  newHost,
  expose,
  localDefense,
  raiseFever,
  alertLevel,
  resolve,
  tickHost,
  base,
  stops,
  beacons,
  objective,
  tuneBattle,
  battleVitals,
  eat,
} from '../host.js'

function advance(h, t, active = false, sprint = false) {
  for (let i = 0; i < Math.round(t * 20); i++) tickHost(h, 0.05, active, sprint)
}
test('each site is reachable, including the walk home, without crossing a solid', () => {
  const { blocked } = makeTerrain(new T.Scene())
  let last = newHost()
  for (let goal of stops) {
    const path = route(last, goal, blocked)
    assert.ok(path.length > 1, goal.name)
    for (let p of path) assert.equal(blocked(p.x, p.z), false)
    last = goal
  }
})
test('wound, fever, recovery and energy are coupled', () => {
  let h = newHost()
  assert.equal(alertLevel(h), 0)
  assert.equal(raiseFever(h), false)
  assert.ok(expose(h, 0))
  assert.ok(h.body < 100)
  assert.ok(raiseFever(h))
  assert.equal(raiseFever(h), false)
  assert.equal(alertLevel(h), 3)
  advance(h, 6)
  assert.ok(h.temperature > 38 && h.energy < 90)
  assert.ok(localDefense(h))
  assert.equal(localDefense(h), false)
  resolve(h, true, 80, 5)
  assert.equal(objective(h), 1)
  advance(h, 24)
  assert.ok(h.temperature < 37.1)
  assert.ok(h.body <= h.capacity && h.capacity < 100)
  h.resting = true
  advance(h, 17)
  assert.ok(h.body === 100 && h.immune === 100 && h.capacity === 100)
})
test('a lung encounter can escalate, weaken the body and end a patrol', () => {
  const h = newHost()
  expose(h, 4)
  assert.equal(alertLevel(h), 3)
  advance(h, 74)
  assert.equal(alertLevel(h), 4)
  assert.ok(h.temperature > 38 && h.capacity < 100)
  advance(h, 240)
  assert.ok(h.lost)
})
test('a tactical response reflects immune state and thermal load', () => {
  const h = newHost()
  expose(h, 4)
  raiseFever(h)
  const b = new Battle(4)
  tuneBattle(h, b)
  assert.equal(b.site.waves, 3)
  const initial = h.energy
  for (let i = 0; i < 400; i++) battleVitals(h, b, 0.05)
  assert.ok(h.energy < initial && b.feverPower > 1)
  resolve(h, false, 0, 5)
  assert.ok(h.active && h.active.failed === 1)
  assert.equal(h.cleared.length, 0)
  const before = h.energy
  assert.ok(eat(h))
  assert.ok(h.energy > before)
})
test('minor breaches can be contained locally and do not count as beacons', () => {
  const h = newHost()
  expose(h, 0, true)
  advance(h, 2)
  localDefense(h)
  assert.equal(h.active.load, 0)
  resolve(h, true, 100, 0)
  assert.equal(h.cleared.length, 0)
  assert.equal(objective(h), 0)
})
test('rest at the station is faster than on the trail', () => {
  const h = newHost()
  h.energy = 10
  h.resting = true
  const home = { ...h, ...base }
  advance(h, 6)
  advance(home, 6)
  assert.ok(home.energy > h.energy)
})
test('out of order patrol completion points to home only after all sites', () => {
  const h = newHost()
  for (let i of [4, 1, 5, 2, 3, 0]) {
    assert.notEqual(objective(h), 6)
    expose(h, i)
    resolve(h, true, 100, 1)
  }
  assert.equal(h.cleared.length, beacons.length)
  assert.equal(objective(h), 6)
})
