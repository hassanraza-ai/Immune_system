import { watchMinute } from './watch.js'
import { beginIncident,incidentTick } from './encounters.js'
import { routineFor, milestone, healHistory, repairRate, yearsOld } from './lifetime.js'
import { resistance } from './pressure.js'
import { fieldStep } from './skirmish.js'
import { readyPlan, tired, postpone, storyStep } from './story.js'
import { known, observed, investigate } from './scouting.js'
import { standing, issue } from './commanders.js'
import { chooseActivity, communityStep } from './community.js'
import { matching, recall, remember } from './adaptive.js'
import { lifestyles, restoreLife, dailyRhythm, stride } from './lifestyle.js'
import { outsideStep } from './climate.js'
import { policyStep, strategies } from './network.js'
import { assignGroups, journeyMinutes } from './routes.js'
import { courseStep } from './courses.js'
import { enqueue, restorePools, maintainPools, poolBlock, spendPool } from './reserves.js'
import { recordHistory } from './history.js'
import { careStep } from './care.js'
import { restoreSupplies, supply, recruitment, metabolism } from './physiology.js'
// All rates, times and meters are game parameters. One logical step is one simulated minute.
import { cells, germs, pad, sites } from './data.js'
import { stops, trails, distance } from './land.js'

export const areas = [
  // display name, local tissue type, anatomical landmark in meters, side of map and label height
  ['Forearm', 0, [-0.246, 1.015, 0.027], -1, 0.455],
  ['Nose', 1, [0, 1.565, 0.09], 1, 0.12],
  ['Mouth', 2, [0, 1.533, 0.089], -1, 0.153],
  ['Eye', 3, [0.034, 1.599, 0.076], 1, 0.048],
  ['Lungs', 4, [-0.077, 1.325, 0.043], -1, 0.257],
  ['Intestine', 5, [0.012, 1.015, 0.084], 1, 0.49],
  ['Hand', 0, [0.289, 0.832, 0.025], 1, 0.604],
  ['Knee', 0, [-0.084, 0.464, 0.029], -1, 0.736],
  ['Foot', 0, [0.093, 0.056, 0.071], 1, 0.945],
  [
    'Heart',
    4,
    [0.033, 1.282, 0.073],
    1,
    0.284,
    'Circulation',
    'Speed up new deployments throughout the body.',
  ],
  [
    'Liver',
    5,
    [-0.06, 1.166, 0.065],
    -1,
    0.355,
    'Complement',
    'Enhance the clearance of bacteria in all affected tissues.',
  ],
  [
    'Spleen',
    5,
    [0.09, 1.164, -0.022],
    1,
    0.389,
    'Blood filtration',
    'Support immune reserve during widespread inflammation.',
  ],
  [
    'Marrow',
    0,
    [0.084, 0.681, 0],
    1,
    0.71,
    'Cell production',
    'Boost immune reserve and lower the cost of innate cells.',
  ],
  [
    'Lymph nodes',
    1,
    [-0.054, 1.473, 0.01],
    1,
    0.196,
    'Antigen presentation',
    'Speed up the development of matching immune responses.',
  ],
  [
    'Brain',
    1,
    [0, 1.653, 0.005],
    -1,
    0.056,
    'Thermoregulation',
    'Allow a stronger fever response when inflammatory signals are high.',
  ],
].map(([name, site, point, side, y, tool, help]) => ({
  name,
  site,
  point,
  side,
  y,
  tool: tool || sites[site].guard,
  help: help || sites[site].lesson,
  organ: !!tool,
}))

export const activity = {
  walk: 'Walking the trails',
  train: 'Training on the trail',
  school: 'In the school workshop',
  work: 'Working at the workshop',
  family: 'Visiting family',
  clinic: 'At the clinic',
  swim: 'Swimming laps',
  sport: 'Team practice',
  meet: 'Visiting friends',
  eat: 'Having a meal',
  sleep: 'Sleeping',
  rest: 'Resting',
  read: 'Taking a break',
  home: 'Walking home',
}
export const label = (time) => pad(Math.floor((time % 1440) / 60)) + ':' + pad(Math.floor(time % 60))
export const day = (s) => Math.floor(s.time / 1440) + 1
const bound = (n) => Math.max(0, Math.min(n, 100))
function random(s) {
  s.seed = (Math.imul(1664525, s.seed) + 1013904223) >>> 0
  return s.seed / 4294967296
}
function choose(s, list) {
  return list[Math.floor(random(s) * list.length)]
}
export function note(s, text, at = -1, kind = 'note') {
  s.log.unshift({ text, at, time: s.time, kind })
  if (s.log.length > 50) s.log.length = 50
}
export function create(seed = Math.floor(Math.random() * 4294967296), warm = true, profile = 0) {
  const s = {
    version: 3,
    seed,
    climateSeed: seed,
    time: 360,
    fraction: 0,
    body: 100,
    immune: 96,
    recovery: 90,
    energy: 90,
    temp: 36.7,
    alert: 0,
    orders: [],
    log: [],
    memory: {},
    regions: areas.map(({ site }) => ({
      site,
      key: null,
      load: 0,
      inflammation: 0,
      damage: 0,
      wound: 0,
      boost: 0,
      latent: 0,
      prime: 0,
      age: 0,
    })),
    routine: 'walk',
    next: 430,
    x: 0,
    z: 35,
    from: 6,
    to: 0,
    face: Math.PI,
    gesture: '',
    gestureEnd: 0,
  }
  restoreLife(s, profile)
  assignGroups(restorePools(restoreSupplies(s)))
  note(s, 'Sami heads out for the morning.')
  recordHistory(s)
  // Simulate an ordinary morning before the observer joins. There is no scripted first incident.
  if (warm) advance(s, 165 + Math.floor(random(s) * 240))
  return s
}
export function active(r) {
  return Math.max(r.flare||0,r.chronic||0,r.atypical||0,r.pollen || 0, r.load, r.inflammation * 0.65, r.wound, r.damage * 0.5)
}
export function priorities(s) {
  return s.regions
    .map((r, i) => i)
    .filter((i) => active(s.regions[i]) >= 0.6)
    .sort((a, b) => active(s.regions[b]) - active(s.regions[a]))
}
export function condition(r) {
  if (!known(r)) return observed(r)
  if (r.key && r.latent > 0) return 'Exposed'
  if (r.key==='fungus') return 'Fungal rash'
  if (r.key==='parasite') return 'Parasitic illness'
  if (r.load > 0)
    return r.site === 4 && r.load >= 36
      ? 'Pneumonia'
      : r.site === 0
        ? 'Wound infection'
        : {
            rhino: 'Common cold',
            adeno: 'Conjunctivitis',
            flu: 'Influenza',
            pneumo: 'Lung infection',
            strep: 'Gum infection',
            noro: 'Gastroenteritis',
            coli: 'Gastroenteritis',
          }[r.key] || 'Local infection'
  if (r.flare>0) return 'Autoimmune flare'
  if (r.atypical>0) return 'Abnormal cells'
  if (r.chronic>.5) return 'Chronic inflammation'
  if (r.pollen > 0) return 'Pollen reaction'
  if (r.wound > 0.5) return 'Open wound'
  if (r.damage > 0.5 || r.inflammation > 0.5) return 'Healing'
  return 'Healthy'
}
export function gesture(s, key) {
  s.gesture = key
  s.gestureEnd = s.time + 9
}
// Exposures are stochastic consequences of activities and barriers. No coordinate or path is consulted.
export function expose(s, i, key, text, wound = 0) {
  const r = s.regions[i]
  if (r.key || r.wound > 2) return false
  beginIncident(s,r,key,wound)
  if (wound) {
    r.wound = wound
    r.damage = bound(r.damage + wound * 0.45)
    r.inflammation = Math.max(r.inflammation, 6)
    if (i === 0 || i === 6) gesture(s, 'scratch')
  }
  note(s, text, i, 'incident')
  if (key && s.memory[key] > s.time) note(s, 'Memory cells recognize ' + germs[key][0] + '.', i, 'order')
  if (key) {
    r.key = key
    r.age = 0
    r.initialPrime = null
    r.load = 9 + random(s) * 10
    r.latent = Math.floor(
      (i === 0 || r.site === 0 || i === 2 ? 22 : 140) + random(s) * (r.site === 0 ? 48 : 480),
    )
    const prior = recall(s,key)
    r.evidence = prior.b ? 60 : prior.t ? 45 : 0
    r.prime = prior.b ? 45 : prior.t ? 240 : Math.round(720 + random(s) * 420)
    r.mild = random(s) < 0.35
  }
  return true
}
function hazards(s) {
  const a = s.routine
  if (s.inCare || a === 'sleep' || a === 'rest' || a==='clinic') return
  const chance = (n) => random(s) < n / 60
  if (chance(a === 'work' ? 0.24 : a === 'train' ? .21 : a === 'walk' ? 0.153 : 0.02)) {
    const i = choose(s, [0, 0, 6, 7, 8])
    const desc = {
      0: 'Sami scratches his forearm.',
      6: 'A rough edge grazes his hand.',
      7: 'Sami slips and scrapes his knee.',
      8: 'A blister on his foot breaks open.',
    }
    expose(s, i, random(s) < 0.51 ? 'staph' : null, desc[i], 12 + random(s) * 36)
  }
  if (chance(a === 'meet' ? 0.34 : a==='family' || a==='sport' ? .16 : 0.032)) {
    let i = random(s) < 0.73 ? 1 : 4
    expose(
      s,
      i,
      i === 1 ? 'rhino' : choose(s, ['pneumo', 'flu']),
      'Sami breathes in respiratory particles.',
    )
  }
  if (a === 'eat' && chance(0.46)) {
    if (random(s) < 0.56)
      expose(s, 2, random(s) < 0.58 ? 'strep' : null, 'A crisp bite grazes Sami’s gum.', 17)
    else expose(s, 5, choose(s, ['coli', 'noro']), 'Microbes reach the gut with a meal.')
  }
  if (chance(0.036) && expose(s, 3, 'adeno', 'Sami rubs his eye after touching a shared surface.'))
    gesture(s, 'eye')
}
const links = stops.map((_, i) => trails.filter((t) => t.includes(i)).map((t) => t.find((j) => j !== i)))
export function moving(s) {
  return ['walk', 'home', 'train'].includes(s.routine) && s.from !== s.to
}
function plan(s) {
  const m = s.time % 1440
  const bedtime = yearsOld(s)<18 ? 1260 : s.profile === 2 ? 1410 : 1350
  if (m >= bedtime || m < 390) {
    if (s.from !== 6 || s.to !== 6) {
      s.routine = 'home'
      s.next = s.time + 1
    } else {
      s.routine = 'sleep'
      s.next = s.time + ((1830 - m) % 1440)
    }
  } else if (
    [410, 755, 1125].some((t) => m >= t && m < t + 55) &&
    s.lastMeal !== Math.floor(s.time / 180)
  ) {
    s.lastMeal = Math.floor(s.time / 180)
    s.routine = 'eat'
    s.next = s.time + 28
  } else if (tired(s) || (s.story.pending && !readyPlan(s))) {
    postpone(s,s.routine)
    s.routine = 'rest'
    s.next = s.time + 50
  } else {
    s.routine = readyPlan(s) || chooseActivity(s,routineFor(s,choose(s, lifestyles[s.profile].schedule)),note)
    const meal = [410, 755, 1125, bedtime].find((t) => t > m)
    s.next = s.time + Math.min(meal - m, 33 + Math.floor(random(s) * 65))
  }
  if (s.routine !== s.previousRoutine) {
    if (['swim','family','sport','work'].includes(s.routine)) note(s,activity[s.routine]+'.')
    if (s.routine === 'sleep') note(s, 'Sami goes to sleep. Recovery increases.')
    if (s.routine === 'rest') note(s, 'Sami feels unwell and stops to rest.')
    s.previousRoutine = s.routine
  }
}
function life(s) {
  if (s.time >= s.next) plan(s)
  if (s.inCare && !['eat', 'sleep'].includes(s.routine)) s.routine = 'rest'
  if (!['walk', 'home', 'train'].includes(s.routine)) return
  if (s.from === s.to) {
    if (s.routine === 'home') {
      if (s.from === 6) return
      s.to = links[s.from].includes(6) ? 6 : (links[s.from].find((j) => links[j].includes(6)) ?? 0)
    } else s.to = choose(s, links[s.from])
  }
  const goal = stops[s.to],
    d = distance(s, goal)
  const step = stride(s) * (0.6 + 0.004 * s.body)
  s.face = Math.atan2(goal.x - s.x, goal.z - s.z)
  if (d <= step) {
    s.x = goal.x
    s.z = goal.z
    s.from = s.to
  } else {
    s.x += ((goal.x - s.x) * step) / d
    s.z += ((goal.z - s.z) * step) / d
  }
}
export const costs = (s, type) =>
  type === 4 ? 12 : cells[type].cost - (type < 2 && s.regions[12].boost > s.time ? 5 : 0)
export function unavailable(s, i, type) {
  const r = s.regions[i]
  if (type===4 && r.latent && r.barrierUsed && !areas[i].organ)return 'Barrier spent · awaiting contact'
  if (type === 4 && r.boost > s.time) return 'Already active'
  if (type === 4 && !areas[i].organ && r.site === 0 && r.wound <= 0) return 'No open wound'
  if (type !== 4 && areas[i].organ) return 'Use organ support'
  if ((type === 2 || type === 3) && !known(r)) return 'Awaiting recognition'
  if (type === 3 && germs[r.key]?.[1] !== 'v') return 'Needs infected cells'
  if (type >= 2 && type <= 3 && (!r.key || r.prime > 0)) return 'Awaiting recognition'
  if (type !== 4 && s.orders.filter((o) => !o.auto && o.to === i && o.type === type).length >= 3)
    return 'At capacity'
  if (s.marrow < recruitment[type]) return 'Low marrow reserve'
  if (s.energy < costs(s, type)) return 'Low energy'
  return poolBlock(s, i, type)
}
export function deploy(s, i, type) {
  const blocked = unavailable(s, i, type)
  if (blocked) return blocked
  const r = s.regions[i]
  s.period.orders++
  spendPool(s, i, type)
  s.marrow -= recruitment[type]
  s.energy -= costs(s, type)
  if (type === 4) {
    r.boost = s.time + (areas[i].organ ? 210 : 100)
    r.wound *= 0.32
    if (r.latent > 0){
      r.barrierUsed=true
      r.load*=.84
    }
    note(s, areas[i].tool + ' activated.', i, 'order')
  } else {
    const travel = journeyMinutes(s, areas[i].point, type)
    s.orders.push({
      type,
      to: i,
      target: type >= 2 ? r.key : null,
      depart: s.time,
      arrive: s.time + travel,
      until: s.time + travel + [155, 390, 265, 335][type],
    })
    assignGroups(s)
    const group = s.orders.at(-1)
    note(s, cells[type].name + ' #' + group.id + ' · ' + areas[group.origin].name + ' → ' + areas[i].name + '.', i, 'order')
  }
  recordHistory(s)
  return ''
}
export function allocate(s, type) {
  const error=enqueue(s,type)
  if (error) return error
  note(s,type===-1 ? 'Automatic reserve production restored.' : cells[type].name+' reserve added to production queue.',type<2?12:13,'order')
  recordHistory(s)
  return ''
}
export function prioritize(s, i) {
  if (!areas[i] || areas[i].organ) return
  s.priority = s.priority === i ? -1 : i
  note(s, s.priority === -1 ? 'Automatic triage restored.' : areas[i].name + ' gets first access to natural recruitment.', i, 'order')
  recordHistory(s)
}
export function direct(s, i, mode) {
  if (!areas[i] || areas[i].organ || !Number.isInteger(mode) || !strategies[mode]) return
  s.directive = mode ? { site: i, mode } : null
  note(s, mode ? strategies[mode][0] + ' emphasized at ' + areas[i].name + '.' : 'Local response returned to balance.', i, 'order')
  recordHistory(s)
}

export function maneuver(s,i,payload) {
  const error=issue(s,i,payload,areas,note)
  if (!error) recordHistory(s)
  return error
}
function tissue(s, r, i, rest) {
  const signals = policyStep(s, i, germs[r.key]?.[1] === 'v')
  const boosted = r.boost > s.time
  const {units,guard,wall,medics,heat}=fieldStep(s,r,i)
  if(heat){
    r.inflammation=bound(r.inflammation+heat*.33)
    r.damage=bound(r.damage+heat*.037)
  }
  const policy=standing(s,r.key || r.damage>1 || r.wound>1)
  if(policy===1){
    s.energy=bound(s.energy-.063)
    s.recovery=bound(s.recovery-.032)
  }
  if(policy===2)s.recovery=bound(s.recovery-.018)
  const [n, m, a, t] = units
  const innate = 0.55 + 0.0045 * s.immune
  const repair = (policy===2?1.45:1)*(1+Math.min(2,wall)*.45+Math.min(2,medics)*1.25)*repairRate(s,r) * signals.repair * supply(s) * (0.35 + 0.0065 * s.recovery) * (rest ? 1.6 : 1)
  r.wound = bound(r.wound - (0.14 + (boosted ? 0.4 : 0)) * repair)
  if (r.key) {
    const viral = germs[r.key][1] === 'v'
    r.age++
    investigate(s,r,i,signals.priming===2,note)
    if (r.prime > 0) {
      r.prime = Math.max(0, r.prime - signals.priming * (s.regions[13].boost > s.time ? 3 : 1))
      if (!r.prime) note(s, 'Matching defenses ready for ' + germs[r.key][0] + '.', i, 'order')
    }
    const matchingPower=matching(s,r,viral)
    const memory = s.memory[r.key] > s.time
    const {power:cells,pace}=resistance(r,n,m,a,t,signals.priming===2)
    const baseline =
      innate * (0.023 + 0.00055 * r.inflammation) +
      (boosted ? 0.068 : 0) +
      (s.regions[10].boost > s.time && !viral ? 0.06 : 0)
    if (r.latent > 0) {
      r.latent--
      r.load = bound(
        r.load -
          0.002 -
          (r.mild ? 0.019 : 0) -
          cells * 0.8 -
          (boosted ? 0.014 : 0) -
          (memory ? 0.025 : 0),
      )
      if (!r.latent && r.load > 0.4)
        note(
          s,
          observed(r) + ' is spreading in the ' + areas[i].name.toLowerCase() + '.',
          i,
          'incident',
        )
    } else {
      const growth = pace*(r.mild ? 0.025 : 0.105 + 0.001 * r.load) * (1 - r.load / 120)
      const adaptive =
        (!r.prime ? .095 : 0) + matchingPower +
        (memory ? 0.072 : 0) +
        Math.min(0.25, Math.max(0, r.age - 1660) * 0.0005)
      r.load = bound(
        r.load + growth / (1+wall*.42) - (baseline + cells * innate + adaptive + (viral ? r.nk * .00044 : 0)) * signals.clearance * (policy===1?1.38:policy===2?.79:1) - Math.max(0, s.temp - 37.3) * 0.015,
      )
    }
    if (r.load <= 0.4) {
      if (!r.prime) {
        remember(s,r.key)
        note(s, 'Immune memory formed for ' + germs[r.key][0] + '.', 13, 'order')
      }
      note(s, observed(r) + ' cleared from the ' + areas[i].name.toLowerCase() + '.', i, 'clear')
      r.load = 0
      delete r.fronts
      delete r.branches
      delete r.splitAt
      delete r.hiddenCells
      delete r.anchor
      delete r.barrierUsed
      delete r.evidence
      r.key = null
      delete r.adaptive
      r.latent = r.prime = 0
    }
  }
  const burden = r.latent ? 0 : r.load
  const misdirected=(!r.key || germs[r.key][1]==='v')?Math.min(3,n)*12:0
  const desired = bound(misdirected+((policy===1?9:0)+signals.irritation + burden * 1.2 + r.wound * 0.68 + Math.max(0, n - 1) * 5) * signals.suppression * (policy===2?.75:1))
  r.inflammation = bound(r.inflammation + (desired - r.inflammation) * 0.018 - (m ? 0.045 : 0))
  if (r.inflammation < 0.1) r.inflammation = 0
  r.damage = bound(
    r.damage +
      (burden*.00155+Math.max(0,r.inflammation-55)*.00105)*(policy===2?.7:1)/(1+guard*1.3+(r.relief>s.time?1:0)) -
      (0.023 + Math.min(1,m) * 0.042 + guard*.026) * repair,
  )
  incidentTick(s,r,i,medics,heat)
  healHistory(s,r)
  return burden
}
export const levels = [
  'Homeostasis',
  'Detection',
  'Local response',
  'Systemic',
  'Severe illness',
  'Critical',
]
function tick(s) {
  s.time++
  milestone(s,note)
  life(s)
  communityStep(s,note,expose)
  hazards(s)
  outsideStep(s, note)
  const rest = ['sleep', 'rest'].includes(s.routine)
  s.orders = s.orders.filter(o => {
    const lost = o.target && s.regions[o.to].key !== o.target
    if (!o.auto || o.from!==undefined) {
      const tag = cells[o.type].name + ' #' + o.id
      if (lost || o.until <= s.time)
        note(s, tag + (lost ? ' retired after target clearance.' : ' finished its patrol.'), o.to)
      else if (o.arrive === s.time) note(s, tag + ' arrived at ' + areas[o.to].name + '.', o.to, 'order')
    }
    return !lost && o.until > s.time
  })
  maintainPools(s, germs)
  assignGroups(s)
  courseStep(s)
  let systemic = 0,
    inflammation = 0,
    total = 0,
    damage = 0,
    worst = 0
  for (let i = 0; i < 9; i++) {
    const r = s.regions[i]
    total += tissue(s, r, i, rest)
    inflammation += r.inflammation
    if (r.key || r.wound > 0 || (!r.mast && !r.eosinophils)) systemic += r.inflammation
    damage += r.damage
    worst = Math.max(worst, active(r))
  }
  const fever = Math.min(
    s.regions[14].boost > s.time ? 2.8 : 2.15,
    Math.max(0, systemic - 27) * (s.regions[14].boost > s.time ? 0.033 : 0.021),
  )
  const tempGoal = 36.8 + fever - 0.19 * Math.cos((((s.time % 1440) - 260) * Math.PI) / 720)
  s.temp += (tempGoal - s.temp) * 0.026
  const alert =
    s.body < 25 || s.oxygen < 35 || total > 180
      ? 5
      : total > 111 || s.body < 50 || s.oxygen < 50
        ? 4
        : s.temp >= 38 || total > 68
          ? 3
          : total > 11 || inflammation > 12
            ? 2
            : worst > 1
              ? 1
              : 0
  if (alert >= 4 && s.alert < alert) {
    note(s, levels[alert] + '. Sami stops strenuous activity.', s.oxygen < 50 ? 4 : 14, 'incident')
    if (!rest && s.routine !== 'eat') {
      s.routine = 'rest'
      s.next = s.time + 50
    }
  } else if (s.alert < 3 && alert >= 3)
    note(s, 'Systemic response. Sami needs extra rest.', 14, 'incident')
  if (s.alert >= 3 && alert < 3) note(s, 'Systemic stress has eased.', 14, 'clear')
  s.alert = alert
  if (!s.regions[4].latent && s.regions[4].load >= 26 && random(s) < 0.019) gesture(s, 'cough')
  const effort =
    s.orders.reduce((v,o)=>v+(o.arrive>s.time?0:o.auto?.006:o.tactic==='hunt'||o.tactic==='surround'?.042:.018),0) + inflammation * 0.00028 + fever * 0.015
  const fuel = metabolism(s, rest, effort)
  careStep(s, note)
  if (s.drankAt === s.time) note(s, 'Sami drinks some water.')
  const recharge = fuel * (rest ? 0.145 : s.routine === 'eat' ? 0.3 : 0.087)
  s.energy = bound(s.energy + recharge - effort)
  s.recovery = bound(
    s.recovery +
      (rest ? 0.093 : s.routine === 'eat' ? 0.115 : s.routine === 'work' ? -0.035 : -0.012) -
      effort * 0.42 -
      (1 - fuel) * 0.087,
  )
  s.immune = bound(
    s.immune +
      (rest ? 0.063 : 0.025) +
      (s.regions[12].boost > s.time ? 0.115 : 0) +
      (s.regions[11].boost > s.time ? 0.09 : 0) -
      effort,
  )
  s.body = bound(
    s.body +
      (0.014 + (rest ? 0.032 : 0)) * (0.3 + 0.007 * s.recovery) -
      damage * 0.00036 -
      total * 0.00033 -
      fever * 0.009 -
      Math.max(0, 55 - s.oxygen) * 0.001,
  )
}
export function advance(s, minutes) {
  restoreLife(s)
  assignGroups(restorePools(restoreSupplies(s)))
  s.fraction += minutes
  while (s.fraction >= 1) {
    s.fraction--
    tick(s)
    storyStep(s)
    dailyRhythm(s)
    watchMinute(s)
    recordHistory(s)
  }
}
