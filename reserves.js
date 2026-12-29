import { renewal } from './lifetime.js'
// Readiness out of 100 for each response in data.js order. Regional support
// has no pool cost. Marrow is a separate shared constraint on innate orders.
export const poolCosts = [24, 28, 30, 32, 0]
const names = ['Neutrophil', 'Macrophage', 'Antibody', 'Killer T']
const rates = [0.08, 0.065, 0.055, 0.045]
const localSites = 9
const patrolCost = 2

export function restorePools(s) {
  if (!Array.isArray(s.pools)) s.pools = []
  s.pools.length = rates.length
  for (let type = 0; type < rates.length; type++) {
    const value = s.pools[type]
    s.pools[type] = Number.isFinite(value) ? Math.max(0, Math.min(100, value)) : 100
  }
  if (!Number.isInteger(s.priority) || s.priority < 0 || s.priority >= localSites) s.priority = -1
  if (!Array.isArray(s.queue)) s.queue = []
  return s
}

export function poolBlock(s, i, type) {
  return type < rates.length && s.pools[type] < poolCosts[type]
    ? names[type] + ' reserve low'
    : ''
}

export function spendPool(s, i, type) {
  if (type < rates.length) s.pools[type] -= poolCosts[type]
}

// Production uses nutrients in addition to the host's normal metabolism.
// Marrow support boosts innate readiness and lymph support boosts adaptive
// readiness. A full reserve consumes nothing. Rates are per simulated minute.
export function enqueue(s, type) {
  if (type === -1) { s.queue=[]; return '' }
  if (!Number.isInteger(type) || !rates[type]) return 'Unknown reserve'
  if (s.queue.length >= 4) return 'Queue full'
  const start = Math.max(s.pools[type], ...s.queue.filter(q=>q.type===type).map(q=>q.goal))
  if (start >= 100) return 'Already replenished or queued'
  s.queue.push({type,goal:Math.min(100,start+poolCosts[type])})
  return ''
}
export function production(s) {
  const fuel = Math.min(1, s.oxygen / 80, s.water / 55, s.nutrition / 55)
  const capacity = renewal(s) * (0.44 + 0.56 * fuel) * (0.55 + 0.0045 * s.immune)
  const next = rates.map((rate,i)=>Math.min(100-s.pools[i],
    rate * capacity * (s.regions[i<2?12:13].boost>s.time ? 4 : 1)))
  // Reassign some capacity from other active lines, without creating supply.
  const job = s.queue[0]
  if (job) {
    let room = job.goal-s.pools[job.type]-next[job.type]
    for (let i=0;room>0 && i<next.length;i++) {
      if (i===job.type) continue
      const moved = Math.min(room, next[i]*.45)
      next[i] -= moved
      next[job.type] += moved
      room -= moved
    }
  }
  return next
}
function replenish(s) {
  const next = production(s)
  let produced=0
  for(let i=0;i<next.length;i++) {
    s.pools[i] += next[i]
    produced += next[i]
  }
  while (s.queue.length && s.pools[s.queue[0].type]+1e-8>=s.queue[0].goal) s.queue.shift()
  s.nutrition = Math.max(0, s.nutrition - 0.03 * produced)
}

export function maintainPools(s, germs) {
  replenish(s)
  if (s.marrow < patrolCost) return

  // Compare needs before any tissue changes. Existing patrols, including
  // those in transit, cover their site until the normal order expiry.
  const needs = []
  for (let i = 0; i < localSites; i++) {
    const r = s.regions[i]
    const rally=r.rally>s.time
    if (!rally && r.standDown>s.time) continue
    if ((!r.key && r.pollen > 0 && !r.wound && !r.damage) || (!rally && r.inflammation <= 11 && r.wound<22) || s.orders.some((o) => o.auto && o.to === i)) continue
    if(rally && !r.key && !r.wound && !r.damage && !r.inflammation) continue
    const type = germs[r.key]?.[1] === 'b' && r.load > 10 ? 0 : 1
    const score = (rally?400:0)+(r.latent ? 0 : r.load) + r.inflammation + r.wound + 0.5 * r.damage
    needs.push({ i, type, score })
  }
  needs.sort((a, b) =>
    Number(b.i === s.priority) - Number(a.i === s.priority) || b.score - a.score || a.i - b.i,
  )

  const travel = s.regions[9].boost > s.time ? 15 : 30
  for (const { i, type } of needs) {
    if (s.marrow < patrolCost) break
    if (s.pools[type] < patrolCost) continue
    s.marrow -= patrolCost
    s.pools[type] -= patrolCost
    s.orders.push({
      type,
      to: i,
      depart: s.time,
      arrive: s.time + travel,
      until: s.time + travel + 132,
      auto: true,
    })
  }
}
