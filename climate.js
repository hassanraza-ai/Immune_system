// Season lengths and probabilities are chosen for the game. Keep the weather
// stream separate from the activity RNG so reading the sky never changes events.
export function weather(s) {
  const day = Math.floor(s.time / 1440)
  const cycle = Math.floor(day / 14) % 4
  const n = (Math.imul((s.climateSeed ?? 17) + day, 2654435761) >>> 0) % 100
  const season = ['Spring','Summer','Autumn','Winter'][cycle]
  const sky = n < 26 ? 'Overcast' : cycle === 1 && n > 64 ? 'Hot' : 'Clear'
  return { season, sky, pollen: cycle < 2 && sky !== 'Overcast' }
}

export function outsideStep(s, note) {
  if (s.inCare || !['walk','home','sport','train'].includes(s.routine)) return
  const w = weather(s)
  if (w.sky === 'Hot') s.water = Math.max(0, s.water - .018)
  if (!w.pollen || s.time < (s.nextPollen ?? 0)) return
  // A separate deterministic exposure draw, independent of travel or location.
  s.pollenSeed = (Math.imul(1664525, s.pollenSeed ?? s.climateSeed ?? 17) + 1013904223) >>> 0
  if (s.pollenSeed / 4294967296 >= .0015) return
  const i = s.pollenSeed % 3 === 0 ? 3 : 1
  s.regions[i].pollen = 64
  s.nextPollen = s.time + 900
  note(s, 'Airborne pollen irritates Sami’s ' + (i === 1 ? 'nose.' : 'eye.'), i, 'incident')
}
