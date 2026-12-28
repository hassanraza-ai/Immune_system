// Simplified game signals. Activities are normalized strengths, not clinical counts.
const clamp = n => Math.min(100, Math.max(0, n))
const approach = (v, target, speed) => {
  const next = (v || 0) + (target - (v || 0)) * speed
  return next < .05 ? 0 : clamp(next)
}

export const strategies = [
  ['Balance', 'Let resident sentinels respond automatically.'],
  ['Surveillance', 'Accelerate recognition and early antiviral patrols. Costs energy and adds inflammation.'],
  ['Repair', 'Spend extra nutrients on barrier closure and rebuilding tissue. Slows recognition.'],
  ['Regulate', 'Dampen inflammation and allergy signals. Slower pathogen clearance while active.'],
]

export function localPolicy(s, i) {
  if (s.directive?.site !== i) return 0
  if (s.energy < 1 || (s.directive.mode === 2 && s.nutrition < 1)) return 0
  return s.directive.mode
}

export function policyStep(s, i, viral) {
  const r = s.regions[i]
  const mode = localPolicy(s,i)
  const threat = r.key && !r.latent ? r.load : 0
  const injury = r.damage + r.wound
  const active = !!(r.key || injury > .5 || r.pollen || r.inflammation > 1)
  const watch = active && mode === 1
  const repair = injury > .5 && mode === 2
  const regulate = active && mode === 3
  if (watch || repair || regulate) s.energy = clamp(s.energy - (watch ? .125 : .085))
  if (repair) s.nutrition = clamp(s.nutrition - .035)

  // Pollen can coexist with an infection. It has no pathogen load or antigen timer.
  if (r.pollen > 0) {
    r.pollen = Math.max(0, r.pollen - (r.boost > s.time ? .62 : .24) - (regulate ? .2 : 0))
    if (r.pollen < .1) r.pollen = 0
  }
  const goal = r.pollen || 0
  r.mast = approach(r.mast, goal * (regulate ? .35 : 1), .09)
  r.eosinophils = approach(r.eosinophils, r.mast * .62, .018)
  r.nk = approach(r.nk, viral && threat ? Math.min(100, threat * (watch ? 2 : 1)) : 0, .032)
  r.regulatory = approach(r.regulatory,
    (regulate ? 64 : 0) + Math.max(0, r.inflammation - threat) * .55, .025)
  // Keep priming tied to one clock. Early presentation gives way to lymphocyte expansion.
  if (r.key && r.prime > 0) {
    r.initialPrime ??= r.prime
    r.presentation = clamp(100 * (1 - r.prime / r.initialPrime))
  } else {
    r.presentation = r.key ? 100 : 0
    r.initialPrime = null
  }
  return {
    priming: watch ? 2 : repair && s.time % 2 ? 0 : 1,
    repair: repair ? 1.9 : 1,
    clearance: regulate ? .68 : 1,
    irritation: r.mast * .65 + r.eosinophils * .34 + (watch && threat ? 6 : 0),
    suppression: 1 - .006 * r.regulatory,
  }
}

export function immuneReadout(s, i) {
  const r = s.regions[i]
  const rows = [
    ['Platelet response', r.wound],
    ['Mast cells', r.mast],
    ['Eosinophils', r.eosinophils],
    ['Natural killer cells', r.nk],
    ['Regulatory T cells', r.regulatory],
  ]
  if (r.key) {
    const progress = r.prime ? r.presentation || 0 : 100
    rows.push(['Dendritic presentation', Math.min(100, progress * 4)])
    rows.push(['Helper T activation', clamp((progress - 25) * 2)])
    rows.push(['B cell expansion', clamp((progress - 50) * 2)])
    if (!r.prime) rows.push(['Plasma cell response', 100])
  }
  return rows.filter(([,v]) => v >= .5).map(([name,n]) => [name, Math.round(n)])
}
