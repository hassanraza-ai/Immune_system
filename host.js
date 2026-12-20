// Pinewater uses meters and compressed time for play. These are not clinical measurements.
import { clamp } from './simulation.js'
export const base = { x: 0, z: 35, name: 'Ranger station' }
export const beacons = [
  {
    x: 0,
    z: 12,
    name: 'Briar trail',
    condition: 'Wound infection',
    event:
      'A thorn catches Sami’s sleeve as he clears the first beacon. He scratches his forearm, opening a cut. Skin bacteria slip through.',
    gesture: 'scratch',
    tool: 'Clotting',
    effect: 'Platelets gather at the cut. Fibrin stabilizes the plug and limits further entry.',
    benefit: 'Seal the cut for 20 s and restore 5 body points.',
    cost: 12,
  },
  {
    x: -25,
    z: 6,
    name: 'Ferry landing',
    condition: 'Rhinovirus cold',
    event:
      'On the crowded ferry landing, Sami breathes in respiratory particles. By the next leg of the route his nose is running.',
    gesture: 'cough',
    tool: 'Mucociliary clearance',
    effect: 'Mucus traps particles. Cilia move the trapped material toward the throat.',
    benefit: 'Clear 18 load and slow entry for 14 s.',
    cost: 14,
  },
  {
    x: -24,
    z: -21,
    name: 'Orchard',
    condition: 'Inflamed gum',
    event:
      'A sharp edge of a cracker grazes Sami’s gum during lunch. Bacteria reach the damaged lining.',
    gesture: 'eat',
    tool: 'Salivary defense',
    effect: 'Saliva rinses the surface and carries protective enzymes and antibodies.',
    benefit: 'Clear 16 load and protect the gum for 16 s.',
    cost: 12,
  },
  {
    x: 0,
    z: -34,
    name: 'Windmill ridge',
    condition: 'Conjunctivitis',
    event:
      'Sami rubs his eye with a contaminated hand after adjusting the beacon. The eye becomes irritated as the shift passes.',
    gesture: 'eye',
    tool: 'Tear film',
    effect:
      'Blinking spreads tears and removes loose particles. Infected cells still need a cellular response.',
    benefit: 'Clear 21 load and block entry for 10 s.',
    cost: 15,
  },
  {
    x: 27,
    z: -17,
    name: 'Hill village',
    condition: 'Pneumonia',
    event:
      'Sami spent time in a crowded shelter earlier in the week. A respiratory infection has reached the air sacs. He starts coughing and slows down.',
    gesture: 'cough',
    tool: 'Alveolar macrophages',
    effect:
      'Resident macrophages patrol the air sacs and engulf microbes. Certain surfactant proteins assist recognition.',
    benefit: 'Clear 22 load and strengthen lung defenses for 14 s.',
    cost: 21,
  },
  {
    x: 27,
    z: 13,
    name: 'Lakeside camp',
    condition: 'Gastroenteritis',
    event:
      'An earlier meal carried an intestinal pathogen. As Sami checks the last tents he feels weak and his stomach cramps.',
    gesture: 'gut',
    tool: 'Intestinal mucus',
    effect:
      'The mucus layer limits contact between microbes and the intestinal lining. Secretory IgA helps keep invaders away.',
    benefit: 'Clear 16 load and slow entry for 20 s.',
    cost: 17,
  },
]
export const trails = [
  [6, 0],
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 4],
  [4, 5],
  [5, 0],
  [0, 3],
  [2, 4],
  [6, 5],
  [6, 1],
]
export const stops = [...beacons, base]
export const alerts = ['Stable', 'Watch', 'Local response', 'Systemic', 'Critical']
export const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
export const lake = { x: 14, z: -3, rx: 8, rz: 10 }
export const supplies = [
  [-11, 9],
  [13, 12],
  [-23, -7],
  [-12, -27],
  [14, -25],
  [27, 0],
  [0, -9],
  [-10, 23],
  [12, 25],
].map(([x, z]) => ({ x, z }))
const limit = (v) => clamp(v, 0, 100)
export function newHost() {
  return {
    x: 0,
    z: 30,
    yaw: 0,
    face: Math.PI,
    elapsed: 0,
    body: 100,
    immune: 100,
    capacity: 100,
    energy: 100,
    temperature: 37,
    boost: 0,
    resting: false,
    active: null,
    cleared: [],
    seen: [],
    pack: 2,
    picked: {},
    steps: 0,
    incidents: 0,
    nextIncident: 48,
    log: [],
    won: false,
    lost: false,
    guide: 0,
    started: false,
    session: 1,
  }
}
export function objective(h) {
  if (h.active) return h.active.index
  if (h.cleared.length === 6) return 6
  return h.guide < 6 && !h.cleared.includes(h.guide)
    ? h.guide
    : beacons.findIndex((_, i) => !h.cleared.includes(i))
}
export function alertLevel(h) {
  if (h.lost) return 4
  if (!h.active) return 0
  const v = h.active.load
  return v >= 82 || h.body < 24 ? 4 : v >= 55 || h.boost > 0 ? 3 : v >= 28 ? 2 : 1
}
export function log(h, text) {
  h.log.unshift({ at: Math.floor(h.elapsed), text })
  h.log = h.log.slice(0, 20)
}
export function expose(h, index, incidental = false) {
  if (h.active || h.lost || h.won) return false
  const b = beacons[index]
  const cuts = index === 0 || index === 2
  h.active = {
    index,
    load: [32, 23, 30, 24, 57, 40][index],
    age: 0,
    barrier: 0,
    cooldown: 0,
    feverWait: 0,
    incidental,
    failed: 0,
  }
  if (!incidental && !h.seen.includes(index)) h.seen.push(index)
  h.resting = false
  if (cuts) h.body = limit(h.body - (index === 0 ? 7 : 4))
  if (incidental) {
    h.active.story = [
      'An itchy spot on Sami’s arm turns into a shallow scratch. Bacteria reach the broken skin.',
      'After clearing brush, Sami rubs his eye with a contaminated hand. The surface is irritated.',
      'Sami stumbles on a stone and scrapes his forearm. The outer layer of skin is broken.',
    ][h.incidents % 3]
    h.incidents++
    h.active.load = 12
  }
  log(h, incidental ? h.active.story : b.name + ' · ' + b.condition)
  return true
}
export function localDefense(h) {
  const a = h.active
  if (!a || a.cooldown > 0 || h.energy < beacons[a.index].cost) return false
  h.energy -= beacons[a.index].cost
  a.load = Math.max(
    a.incidental ? 0 : 7,
    a.load - [12, 18, 16, 21, 22, 16][a.index] - (a.incidental ? 5 : 0),
  )
  a.barrier = [20, 14, 16, 10, 14, 20][a.index]
  a.cooldown = 27
  if (a.index === 0) h.body = Math.min(h.capacity, h.body + 5)
  log(h, beacons[a.index].tool + ' activated')
  return true
}
export function raiseFever(h) {
  if (!h.active || h.boost > 0 || h.active.feverWait > 0 || h.energy < 18 || h.active.load < 28)
    return false
  h.boost = 18
  h.active.feverWait = 38
  h.energy -= 10
  log(h, 'Fever response · stronger defenses, higher energy cost')
  return true
}
export function eat(h) {
  if (!h.pack || h.energy >= 99) return false
  h.pack--
  h.energy = limit(h.energy + 35)
  h.immune = limit(h.immune + 4)
  log(h, 'Ate a trail ration · energy restored')
  return true
}
export function tickHost(h, dt, moving = false, running = false) {
  if (h.lost || h.won) return
  h.elapsed += dt
  if (moving) {
    h.resting = false
    h.steps += dt * (running ? 1.7 : 1)
  }
  let a = h.active
  h.boost = Math.max(0, h.boost - dt)
  const level = alertLevel(h)
  const goal = h.boost > 0 ? 39.2 : level === 4 ? 39 : level === 3 ? 38.4 : level === 2 ? 37.4 : 37
  h.temperature += (goal - h.temperature) * (1 - Math.exp(-dt * 0.32))
  const fever = h.temperature >= 38
  const atBase = distance(h, base) < 4
  const rest = h.resting ? (atBase ? 2 : 1) : 0
  const spend =
    (moving ? (running ? 1.33 : 0.36) : -0.36) +
    (fever ? 0.56 : 0) +
    (a ? 0.21 : 0) +
    (h.boost > 0 ? 0.65 : 0)
  h.energy = limit(h.energy + dt * (rest * 2.6 - spend))
  h.immune = limit(h.immune + dt * (rest * 1.45 + (a ? -0.09 : 0.32) - (h.energy < 5 ? 0.45 : 0)))
  if (!a) {
    h.capacity = limit(h.capacity + dt * rest * 0.58)
    h.body = Math.min(h.capacity, h.body + dt * (rest * 1.63 + (h.energy > 15 ? 0.21 : 0)))
  } else {
    a.age += dt
    for (const key of ['barrier', 'cooldown', 'feverWait']) a[key] = Math.max(0, a[key] - dt)
    const growth = a.barrier > 0 ? -0.31 : (0.37 + 0.048 * a.index) * (1.32 - h.immune * 0.0032)
    a.load = limit(a.load + dt * (growth - (fever ? 0.17 : 0) - (h.boost > 0 ? 0.35 : 0)))
    h.body = limit(h.body - dt * ([0, 0.018, 0.07, 0.24, 0.79][level] + (h.energy < 1 ? 0.14 : 0)))
    if (level === 4) h.capacity = Math.max(42, h.capacity - dt * 0.13)
    h.body = Math.min(h.body, h.capacity)
    if (h.energy < 1) h.boost = 0
  }
  if (h.body <= 0) {
    h.lost = true
    log(h, 'The patrol ended. Sami needs help.')
  }
}
export function tuneBattle(h, game) {
  const a = h.active
  const charged = h.boost > 0
  game.signal = Math.round(
    clamp(38 + h.energy * 0.38 + h.immune * 0.14 + (game.signal === 100 ? 14 : 0), 40, 100),
  )
  game.mult *= clamp(0.92 + a.load * 0.0025 - (a.barrier > 0 ? 0.1 : 0), 0.69, 1.18)
  game.hostRate = 0.62 + 0.003 * h.immune + 0.0015 * h.energy + (charged ? 0.25 : 0)
  game.site = {
    ...game.site,
    waves: a.incidental ? 1 : Math.min(game.site.waves, 2 + (a.load >= 55 ? 1 : 0)),
  }
}
export function resolve(h, win, integrity, sent) {
  const a = h.active
  if (!a) return
  const i = a.index
  h.energy = limit(h.energy - (sent ? 5 : 0))
  h.immune = limit(h.immune - (win ? 6 : 14) - sent * 0.38)
  h.capacity = Math.max(42, h.capacity - (win ? 2 : 6))
  h.body = Math.min(h.capacity, limit(h.body - (win ? (100 - integrity) * 0.12 : 17)))
  h.boost = 0
  if (win) {
    if (!a.incidental && !h.cleared.includes(i)) h.cleared.push(i)
    log(h, (a.incidental ? 'Trail injury' : beacons[i].name) + ' · infection contained')
    h.active = null
    h.guide = objective(h)
    h.nextIncident = h.steps + 42 + Math.random() * 36
  } else {
    a.load = 58
    a.failed++
    a.cooldown = 0
    a.barrier = 0
    a.feverWait = 0
    log(h, 'Defense failed · rest or regroup')
  }
  if (h.body <= 0) h.lost = true
}

// Scale systemic time to the local battle and keep the player's temperature
// and metabolic cost visible as the fever response develops.
export function battleVitals(h, game, dt) {
  const a = h.active
  if (!a || game.over) return
  tickHost(h, dt * 0.36)
  game.hostRate = 0.62 + 0.003 * h.immune + 0.0015 * h.energy + (h.boost > 0 ? 0.25 : 0)
  game.feverPower = h.temperature >= 38 ? 1.14 : 1
  if (h.lost) {
    game.over = 'lose'
    game.emit('lose')
  }
}
