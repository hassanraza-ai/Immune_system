// Simplified game signals. Activities are normalized strengths, not clinical counts.
import { matchingRows } from './adaptive.js'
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
  const active = !!(r.key || injury > .5 || r.pollen || r.flare || r.atypical || r.chronic || r.inflammation > 1)
  const watch = active && mode === 1
  const repair = injury > .5 && mode === 2
  const regulate = active && mode === 3
  if (watch || repair || regulate) s.energy = clamp(s.energy - (watch ? .125 : .085))
  if (repair) s.nutrition = clamp(s.nutrition - .035)

  if(r.flare) r.flare=Math.max(0,r.flare-(regulate?.088:.009))
  if(r.atypical){
    // A rare abstract tumour front competes with the standing patrol. Natural
    // control still works if the player is handling an incident elsewhere.
    r.cloneAge=(r.cloneAge||0)+1
    const expanding=r.cloneAge<180 && !watch
    r.atypical=clamp(r.atypical+(expanding?.088:-.026)-(r.nk||0)*.0019)
    if(r.atypical>35)r.damage=clamp(r.damage+.041)
    if(!r.atypical)delete r.cloneAge
  }
  if(r.inflammation>35 || r.chronic) {
    r.chronic=clamp((r.chronic||0)+(r.inflammation>35?.013:regulate?.07*-1:-.012))
    if(r.chronic<.01) r.chronic=0
  }
  // Pollen can coexist with an infection. It has no pathogen load or antigen timer.
  if (r.pollen > 0) {
    r.pollen = Math.max(0, r.pollen - (r.boost > s.time ? .62 : .24) - (regulate ? .2 : 0))
    if (r.pollen < .1) r.pollen = 0
  }
  const goal = r.pollen || 0
  r.mast = approach(r.mast, goal * (regulate ? .35 : 1), .09)
  r.eosinophils = approach(r.eosinophils, r.mast * .62+(r.key==='parasite' ? threat*1.5 : 0), .018)
  r.nk = approach(r.nk, ((viral ? threat : 0)+(r.atypical||0))*(watch?2:1), .032)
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
    irritation: (r.flare||0)+(r.chronic||0)*.5+r.mast * .65 + r.eosinophils * .34 + (watch && threat ? 6 : 0),
    suppression: 1 - .006 * r.regulatory,
  }
}

export function immuneReadout(s, i) {
  const r = s.regions[i]
  const rows = [
    ['Autoimmune flare',r.flare],
    ['Persistent inflammation',r.chronic],
    ['Abnormal cells',r.atypical],
    ['Platelet response', r.wound],
    ['Mast cells', r.mast],
    ['Eosinophils', r.eosinophils],
    ['Natural killer cells', r.nk],
    ['Regulatory T cells', r.regulatory],
  ]
  if (r.key) {
    const progress = r.prime ? r.presentation || 0 : 100
    rows.push(['Dendritic presentation', Math.min(100, progress * 4)])
    rows.push(...matchingRows(s,r))
  }
  return rows.filter(([,v]) => v >= .5).map(([name,n]) => [name, Math.round(n)])
}
