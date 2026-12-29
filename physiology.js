// Game indices from 0 to 100. Oxygen represents delivery headroom, never a clinical reading.
export function restoreSupplies(s) {
  s.oxygen ??= 98
  s.water ??= 87
  s.nutrition ??= 81
  s.marrow ??= 100
  return s
}

export const recruitment = [16, 22, 0, 0, 0]
const clamp = (n) => Math.min(100, Math.max(0, n))
const demand = (s) => ['walk', 'work', 'home','train','swim','sport'].includes(s.routine)
const burden = (r) => (r.latent ? 0 : r.load)
const uptake = (s) => 1 - 0.006 * burden(s.regions[5])
const lungStress = (s) => burden(s.regions[4]) * 0.52 + s.regions[4].damage * 0.17
const heat = (s) => Math.max(0, s.temp - 37)
export const supply = (s) => 0.44 + 0.56 * Math.min(1, s.oxygen / 80, s.water / 55, s.nutrition / 55)

export function metabolism(s, rest, effort) {
  const active = demand(s),
    eating = s.routine === 'eat'
  const target = 99 - lungStress(s) - (active ? 6 : 0) - heat(s) * 3
  s.oxygen = clamp(s.oxygen + (target - s.oxygen) * 0.057)
  const absorption = uptake(s)
  s.water = clamp(
    s.water +
      (eating ? 0.52 * absorption : 0) -
      0.021 -
      (active ? 0.022 : 0) -
      heat(s) * 0.029 -
      (1 - absorption) * 0.094,
  )
  // Drinking between meals is an autonomous action. Apply the absorbed amount once.
  if (s.water < 56 && !['sleep', 'eat'].includes(s.routine) && s.time >= (s.nextDrink ?? 0)) {
    s.water = clamp(s.water + 20 * absorption)
    s.nextDrink = s.time + 70
    s.drankAt = s.time
  }
  s.nutrition = clamp(
    s.nutrition +
      (eating ? 0.84 * absorption : 0) -
      (rest ? 0.021 : active ? 0.052 : 0.033) -
      effort * 0.16,
  )
  const capacity = supply(s)
  const production = (rest ? 0.087 : 0.052) + (s.regions[12].boost > s.time ? 0.19 : 0)
  const made = Math.min(100 - s.marrow, production * capacity * (0.55 + 0.0045 * s.immune))
  s.marrow = clamp(s.marrow + made)
  s.nutrition = clamp(s.nutrition - made * 0.05)
  return capacity
}

export function explanations(s) {
  const eating = s.routine === 'eat',
    active = demand(s)
  return [
    [
      'oxygen',
      'Oxygen',
      lungStress(s) > 3
        ? 'Lung illness or damage limits delivery.'
        : heat(s) > 0.4
          ? 'Fever increases demand.'
          : active
            ? 'Movement raises demand.'
            : 'Breathing restores delivery capacity.',
    ],
    [
      'water',
      'Hydration',
      eating
        ? 'Drinking with a meal.'
        : uptake(s) < 0.9
          ? 'Gut illness increases fluid loss.'
          : heat(s) > 0.4
            ? 'Fever increases fluid use.'
            : s.time - s.drankAt < 35
              ? 'Sami stopped for water.'
              : 'Sami drinks when thirsty.',
    ],
    [
      'nutrition',
      'Nutrients',
      uptake(s) < 0.9
        ? 'Gut illness reduces absorption.'
        : eating
          ? 'Digesting a meal.'
          : active
            ? 'Movement uses more fuel.'
            : 'Meals replenish the supply for repair.',
    ],
    [
      'marrow',
      'Marrow',
      s.regions[12].boost > s.time
        ? 'Production is temporarily accelerated.'
        : s.marrow < 100
          ? 'Rebuilding reserves after recruitment.'
          : 'Ready to supply innate cells.',
    ],
  ]
}
