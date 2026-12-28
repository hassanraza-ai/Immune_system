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
function replenish(s) {
  const fuel = Math.min(1, s.oxygen / 80, s.water / 55, s.nutrition / 55)
  const capacity = (0.44 + 0.56 * fuel) * (0.55 + 0.0045 * s.immune)
  let produced = 0
  for (let type = 0; type < rates.length; type++) {
    const support = s.regions[type < 2 ? 12 : 13].boost > s.time
    const made = Math.min(100 - s.pools[type], rates[type] * capacity * (support ? 4 : 1))
    s.pools[type] += made
    produced += made
  }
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
    if ((!r.key && r.pollen > 0 && !r.wound && !r.damage) || r.inflammation <= 11 || s.orders.some((o) => o.auto && o.to === i)) continue
    const type = germs[r.key]?.[1] === 'b' && r.load > 10 ? 0 : 1
    const score = (r.latent ? 0 : r.load) + r.inflammation + r.wound + 0.5 * r.damage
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
