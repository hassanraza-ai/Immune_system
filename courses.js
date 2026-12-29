// Fictional consequences for the game's 0–100 meters. The tissue loop still
// owns exposure, recognition, clearance, memory and the recovery of damage.
const bounded = (x) => Math.max(0, Math.min(100, x))

function excess(s, i, r) {
  let attacks = 0
  for (const o of s.orders) {
    if (o.to !== i || o.auto || o.arrive > s.time || o.until <= s.time) continue
    if (o.target && o.target !== r.key) continue
    if (o.type === 0 || o.type === 3) attacks++
  }
  return Math.max(0, attacks - 1)
}

export function courseStep(s) {
  for (let i = 0; i < 9; i++) {
    const r = s.regions[i]
    if (!r.key || r.latent > 0 || r.load <= 0) continue

    // A local defense cushions strain, while an extra attack group clears
    // targets faster at a cost even when very little infection remains.
    const strain = (r.load / 100) * (r.boost > s.time ? 0.3 : 1)
    const pressure = excess(s, i, r) * (r.site === 3 ? 1.8 : 1)
    let injury = pressure * 0.08
    let irritation = pressure * 0.14
    switch (r.site) {
      case 0: // An infected cut remains vulnerable while open.
        injury += strain * Math.min(1, r.wound / 20) * 0.065
        break
      case 1:
        irritation += strain * 0.27
        break
      case 2:
        if (r.wound > 0) injury += strain * (s.routine === 'eat' ? 0.15 : 0.04)
        break
      case 3:
        irritation += strain * 0.18
        injury += strain * 0.035
        break
      case 4:
        if (r.key === 'flu') s.recovery = bounded(s.recovery - strain * 0.095)
        else injury += strain * 0.085 // Lung damage limits oxygen delivery.
        break
      case 5:
        if (r.key === 'noro') s.water = bounded(s.water - strain * 0.095)
        else s.nutrition = bounded(s.nutrition - strain * 0.065)
        break
    }
    r.damage = bounded(r.damage + injury)
    r.inflammation = bounded(r.inflammation + irritation)
  }
}

export function courseHint(s, i) {
  const r = s.regions[i]
  if (!r || i >= 9) return ''
  if(r.key==='fungus') return 'Phagocytes help contain the rash. Avoid repeated attacks on fragile skin.'
  if(r.key==='parasite') return 'Eosinophils are responding. Watch nutrition and avoid wasting neutrophils.'
  if (!r.key) {
    if (r.flare || r.chronic) return 'Regulation can calm inflammation even without infection.'
    if (r.atypical) return 'Surveillance helps natural killer cells remove abnormal cells.'
    if (r.wound > 0.5) return 'The wound needs repair. No infection detected.'
    return r.damage > 0.5 || r.inflammation > 0.5 ? 'Healing continues after the threat has passed.' : ''
  }
  if (r.latent > 0) return 'Early exposure. Local defenses can reduce the load.'
  if (excess(s, i, r)) return 'Stacked attacks are injuring tissue. Let repair catch up.'
  if (r.boost > s.time) return 'Local defense is easing the strain.'
  switch (r.site) {
    case 0:
      return r.wound > 0 ? 'Closing the wound limits further injury.' : 'The cut closed. Infection remains.'
    case 1:
      return 'Congestion adds inflammation. A cilia sweep helps.'
    case 2:
      return r.wound > 0 ? 'Meals irritate the open gum. Saliva helps.' : 'Saliva helps clear the infection.'
    case 3:
      return 'This eye is sensitive to stacked attacks. Try tears.'
    case 4:
      return r.key === 'flu' ? 'Flu drains recovery. Rest helps.' : 'Lung damage limits oxygen delivery.'
    case 5:
      return r.key === 'noro' ? 'Gut illness drains water faster.' : 'Gut illness drains nutrients faster.'
    default:
      return ''
  }
}
