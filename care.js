// Fictional game timings. Care responds to sustained distress, independently of camera or input.
export function careStep(s, note) {
  const severe = s.alert >= 4
  s.distress = severe ? (s.distress || 0) + 1 : 0
  if (s.inCare && !severe && s.time >= s.observeUntil) {
    s.inCare = false
    note(s, 'Sami finishes observation and continues recovering.', -1, 'clear')
    s.next = s.time + 1
  }
  if (!s.inCare && (s.alert === 5 || s.distress >= 45)) {
    s.inCare = true
    s.observeUntil = s.time + 90
    note(s, 'Sami receives urgent support. Breathing and hydration are monitored.', -1, 'incident')
  }
  if (s.inCare) {
    if (!['eat', 'sleep'].includes(s.routine)) s.routine = 'rest'
    // Replenish supplies gradually. Care never clears a pathogen or resets damage.
    s.water += Math.max(0, 78 - s.water) * 0.035
    s.oxygen += Math.max(0, 82 - s.oxygen) * 0.045
    s.nutrition += Math.max(0, 60 - s.nutrition) * 0.012
  }
}

export function posture(s) {
  const grade=n=>Math.max(0,Math.min(1,n))
  return {
    breath:grade((75-s.oxygen)/30),
    cold:grade(s.temp-37.7),
    tired:grade((34-s.recovery)/30),
    limp:grade(Math.max(s.regions[7].wound,s.regions[8].wound)/40),
    protect:grade(Math.max(s.regions[0].wound,s.regions[6].wound)/36),
  }
}

export function symptoms(s) {
  const signs = []
  const {limp,protect}=posture(s)
  if(limp>.28)signs.push('Sore leg')
  if(protect>.28)signs.push('Sore arm')
  if (s.inCare) signs.push('Under urgent care')
  if (s.oxygen < 65) signs.push('Breathless')
  if (s.temp >= 38) signs.push('Fever')
  const active = i => !s.regions[i].latent && s.regions[i].load >= 20
  if (active(4)) signs.push('Cough')
  if (s.regions[1].pollen || s.regions[3].pollen) signs.push('Pollen irritation')
  if (active(1)) signs.push('Congestion')
  if (active(3)) signs.push('Irritated eye')
  if (active(5)) signs.push('Stomach discomfort')
  if (s.recovery < 24) signs.push('Fatigue')
  return signs
}
