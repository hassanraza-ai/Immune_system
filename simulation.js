import { sites, cells, germs } from './data.js'
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
const rnd = (a, b) => a + Math.random() * (b - a)
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))
export const lanes = [-5, 0, 5]
export const channel = (x) => 4.85 + 0.36 * Math.sin(x * 0.52)
export const launchX = -9.6
function move(a, b, n) {
  const d = dist(a, b)
  if (d <= n) {
    a.x = b.x
    a.z = b.z
    return true
  }
  a.x += (n * (b.x - a.x)) / d
  a.z += (n * (b.z - a.z)) / d
  return false
}
function nearest(a, list, test, score = (o) => dist(a, o)) {
  let best = null,
    value = Infinity
  for (let b of list)
    if (test(b) && score(b) < value) {
      value = score(b)
      best = b
    }
  return best
}
export class Battle {
  constructor(index, difficulty = 'Normal', memory = false, event = () => {}) {
    this.response = null
    this.offered = false
    this.site = sites[index]
    this.index = index
    this.emit = event
    this.t = 0
    this.integrity = 100
    this.signal = memory ? 100 : 80
    this.cooldown = 0
    this.guard = 0
    this.wave = 0
    this.cleared = 0
    this.sent = 0
    this.units = []
    this.enemies = []
    this.hosts = []
    this.queue = []
    this.until = 2
    this.next = 0
    this.difficulty = difficulty
    this.mult = { Relaxed: 0.74, Normal: 1, Severe: 1.33 }[difficulty]
    this.lanes = index < 2 ? [0] : index < 4 ? [-5, 5] : lanes
    for (let x of lanes)
      for (let i = -1; i <= 1; i++)
        this.hosts.push({ x: x + i * 1.05, z: 2.19 + Math.abs(i) * 0.6, host: true })
    this.options = cells
      .map((_, i) => i)
      .filter((i) => i === 1 || this.site.threats.some((k) => germs[k][1] === (i === 0 ? 'b' : 'v')))
  }
  cost(type) {
    return cells[type].cost - (type === 2 && this.response === 'antibodies' ? 10 : 0)
  }
  reinforce(key) {
    if (this.response || this.over || !this.offered) return false
    this.response = key
    if (key === 'repair') {
      this.integrity = Math.min(100, this.integrity + 15)
      this.cooldown = 0
    }
    return true
  }
  deploy(type, x, z) {
    const c = cells[type]
    if (!this.options.includes(type) || this.signal < this.cost(type) || this.over) return false
    if (this.units.length >= 12) return false
    const u = {
      type,
      key: c.key,
      x: launchX,
      z: channel(launchX),
      rally: { x, z },
      life: c.life,
      route: true,
      cool: 0,
      ordered: true,
    }
    this.units.push(u)
    this.signal -= this.cost(type)
    this.sent++
    this.emit('deploy', u)
    return u
  }
  order(u, x, z) {
    if (!this.units.includes(u)) return
    u.rally = { x, z }
    u.ordered = true
    u.target = null
    this.emit('move', u)
  }
  protect() {
    if (this.cooldown > 0 || this.over) return false
    this.cooldown = 24
    this.guard = [7, 6, 1, 1, 8, 8][this.index]
    if (this.index === 0) this.integrity = Math.min(this.integrity + 8, 100)
    for (let e of this.enemies) {
      if (e.host) continue
      if (this.index === 1 || this.index === 3) e.z = Math.max(-4.9, e.z - 3.5)
      if (this.index === 2) e.hp *= 0.4
      if (this.index === 3 && e.kind === 'v') e.hp = 0
    }
    this.emit('heal')
    return true
  }
  spawn(key, x, z, host = null) {
    const [, kind, , hp, speed] = germs[key]
    const e = { key, kind, x, z, max: hp * this.mult, hp: hp * this.mult, speed, host, cool: 0, age: 0 }
    if (host) host.infected = e
    this.enemies.push(e)
    this.emit('spawn', e)
    return e
  }
  hurt(n, h) {
    this.integrity = Math.max(0, this.integrity - n * this.mult)
    this.emit('hit', h)
  }
  startWave() {
    this.wave++
    const count = 4 + 2 * this.wave + this.index
    for (let i = 0; i < count; i++) {
      const lane = this.lanes[(i + this.wave) % this.lanes.length]
      this.queue.push([
        this.site.threats[(i + this.wave + Math.floor(i / 2)) % this.site.threats.length],
        lane + rnd(-0.81, 0.81),
      ])
    }
    this.emit('wave')
  }
  tick(dt) {
    if (this.over) return
    this.t += dt
    this.signal = Math.min(
      100,
      this.signal + dt * (this.hostRate ?? 1) * (this.difficulty === 'Relaxed' ? 5 : 3.7),
    )
    this.cooldown = Math.max(0, this.cooldown - dt)
    this.guard = Math.max(0, this.guard - dt)
    const sealed = this.guard > 0 && (this.index === 0 || this.index === 5)
    if (!this.queue.length && !this.enemies.length) {
      if (this.wave === this.site.waves) {
        this.over = 'win'
        this.emit('win')
        return
      }
      if (this.wave === 1 && !this.offered) {
        this.offered = true
        this.emit('response')
        return
      }
      this.until -= dt
      if (this.until <= 0) this.startWave()
    } else this.until = 4
    this.next -= dt
    if (this.queue.length && this.next <= 0 && !sealed) {
      let [key, x] = this.queue.shift()
      this.spawn(key, x, -4.98)
      this.next = rnd(0.68, 1.53)
    }
    for (let u of this.units) {
      const c = cells[u.type]
      u.cool -= dt
      if (u.route) {
        u.x = Math.max(u.x, Math.min(u.rally.x, u.x + 6.7 * dt))
        u.z = channel(u.x)
        if (u.x >= u.rally.x) u.route = false
        continue
      }
      if ((u.life -= dt) <= 0) continue
      const valid = (e) => e.hp > 0 && ['b', 'bv', 'v', 'i'][u.type].includes(e.kind)
      const e = nearest(
        u,
        this.enemies,
        valid,
        (e) => dist(u, e) + 0.55 * dist(u.rally, e) + (u.type === 1 && e.kind === 'v' ? 2 : 0),
      )
      u.target = e
      const d = e ? dist(u, e) : Infinity
      if (u.ordered && dist(u, u.rally) < 0.1) u.ordered = false
      if (e && d <= c.range && (!u.ordered || dist(u.rally, e) < 2)) {
        if (u.cool <= 0) {
          u.cool = 0.54
          const bonus =
            (this.guard && this.index === 4 ? 2 : 1) *
            (this.response === 'complement' && e.kind === 'b' ? 1.3 : 1)
          e.hp -=
            c.damage *
            0.54 *
            (this.feverPower ?? 1) *
            bonus *
            (u.type === 1 && e.kind === 'v' ? 0.32 : 1)
          this.emit('attack', u, e)
        }
      } else
        move(
          u,
          u.ordered || !e ? u.rally : e,
          c.speed * dt * (this.response === 'recruitment' && u.type !== 2 ? 1.35 : 1),
        )
    }
    for (let i = this.units.length - 1; i >= 0; i--) {
      let u = this.units[i]
      if (u.life <= 0) {
        this.units.splice(i, 1)
        this.emit('expire', u)
      }
    }
    for (let e of this.enemies.slice()) {
      if (e.hp <= 0) continue
      e.cool -= dt
      e.age += dt
      if (e.host) {
        if (e.cool <= 0) {
          e.cool = 2.5
          this.hurt(3, e)
          if (e.age > 4 && this.enemies.length < 32)
            this.spawn(e.source, e.x + rnd(-0.6, 0.6), e.z - 0.85)
        }
        if (e.age > 12) {
          e.hp = 0
          e.ruptured = true
          this.hurt(7, e)
        }
        continue
      }
      const h = nearest(e, this.hosts, (h) => !h.infected)
      if (!h) continue
      const speed = e.speed * (this.guard && (this.index === 1 || this.index === 5) ? 0.24 : 1)
      if (dist(e, h) > 0.55) move(e, h, speed * dt)
      else if (e.kind === 'v') {
        e.hp = 0
        e.entered = true
        const infected = this.spawn('infected', h.x, h.z, h)
        infected.source = e.key
        infected.cool = 1.3
        this.emit('infection', h)
      } else if (e.cool <= 0) {
        this.hurt(4, h)
        e.cool = 1.16
      }
    }
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i]
      if (e.hp > 0) continue
      if (e.host) e.host.infected = null
      this.enemies.splice(i, 1)
      if (!e.entered && !e.ruptured) {
        this.cleared++
        this.signal = Math.min(100, this.signal + 2)
      }
      this.emit('kill', e)
    }
    if (!this.integrity) {
      this.over = 'lose'
      this.emit('lose')
    }
  }
}
