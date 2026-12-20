import test from 'node:test'
import assert from 'node:assert/strict'
import { Battle, channel, launchX } from '../simulation.js'
import { sites } from '../data.js'

function match(index, defend) {
  const teams = [
    [1, 0, 0],
    [2, 3, 2],
    [1, 0, 1],
    [0, 2, 3, 1],
    [1, 2, 3, 0],
    [1, 2, 3, 0],
  ][index]
  let orders = 0
  const battle = new Battle(index, 'Normal', false, (event) => {
    if (event === 'response') battle.reinforce('recruitment')
  })
  for (let step = 0; step < 6000 && !battle.over; step++) {
    battle.tick(0.05)
    if (defend && step % 60 === 0) {
      if (battle.t > 7) battle.protect()
      if (battle.deploy(teams[orders % teams.length], [-4, 0, 4][orders % 3], -2)) orders++
    }
    assert.ok(battle.signal >= 0 && battle.signal <= 100)
    assert.ok(battle.integrity >= 0 && battle.integrity <= 100)
  }
  return battle
}
for (const [index, site] of sites.entries()) {
  test(site.name + ' supports victory and defeat', (t) => {
    let seed = 101
    t.mock.method(Math, 'random', () => (seed = (seed * 16807) % 2147483647) / 2147483647)
    const game = match(index, true)
    assert.equal(game.over, 'win')
    assert.equal(game.wave, site.waves)
    assert.equal(game.enemies.length, 0)
    assert.equal(match(index, false).over, 'lose')
  })
}
test('orders follow the vessel, can be redirected and expire', () => {
  const b = new Battle(0)
  b.until = 20
  assert.equal(b.deploy(3, 0, 1), false)
  const u = b.deploy(0, 6, -3)
  assert.equal(u.x, launchX)
  b.tick(0.05)
  assert.equal(u.z, channel(u.x))
  b.order(u, -4, 1)
  for (let i = 0; i < 40; i++) b.tick(0.05)
  assert.equal(u.route, false)
  assert.equal(u.x, -4)
  assert.ok(u.z < channel(-4))
  u.life = 0.01
  b.tick(0.05)
  assert.equal(b.units.length, 0)
})
test('intracellular virus calls for a killer T cell', () => {
  const b = new Battle(1)
  b.until = 99
  const h = b.hosts[0]
  b.spawn('rhino', h.x, h.z)
  b.tick(0.05)
  assert.ok(h.infected)
  const u = b.deploy(2, h.x, h.z)
  Object.assign(u, { x: h.x, z: h.z, route: false })
  b.tick(0.05)
  assert.equal(u.target, null)
  const killer = b.deploy(3, h.x, h.z)
  Object.assign(killer, { x: h.x, z: h.z, route: false })
  for (let i = 0; i < 30; i++) b.tick(0.05)
  assert.equal(h.infected, null)
})
test('barrier, memory and response bonuses are bounded', () => {
  const b = new Battle(0, 'Normal', true)
  assert.equal(b.signal, 100)
  assert.ok(b.protect())
  assert.equal(b.protect(), false)
  for (let i = 0; i < 75; i++) b.tick(0.05)
  assert.equal(b.enemies.length, 0)
  b.offered = true
  assert.ok(b.reinforce('repair'))
  assert.equal(b.reinforce('recruitment'), false)
  assert.equal(b.cooldown, 0)
  assert.equal(b.integrity, 100)
  const viral = new Battle(1)
  viral.offered = true
  viral.reinforce('antibodies')
  assert.equal(viral.cost(2), 15)
  viral.deploy(2, 0, 0)
  assert.equal(viral.signal, 65)
})
