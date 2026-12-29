import { known } from './scouting.js'
// Resource meters describe one shared body. Anchor each reading at a related
// organ rather than pretending that the simulation models local concentrations.
const readings = {
  11: [4, 'oxygen', 'Oxygen delivery', '#9ceaff'],
  12: [5, 'nutrition', 'Nutrient reserve', '#ffdc81'],
  13: [14, 'temp', 'Core temperature', '#ffae84'],
  14: [9, 'water', 'Hydration', '#78bcff'],
}
export function resourcePin(layer, index, s) {
  const item = readings[layer]
  if (!item || item[0] !== index) return
  const [,key,name,color] = item
  const value = s[key]
  const temp = key === 'temp'
  const low = temp ? value >= 38 : value < 45
  const label = temp ? value.toFixed(1)+'°C' : Math.floor(value)+'/100'
  return {
    color: low ? '#ff977e' : color, label,
    description: name+' · '+label+' · whole body',
    strength: temp ? Math.max(0, Math.min(1,(value-36)/5)) : value/100,
    dashed: low,
  }
}

export function lensOptions(r) {
  return [
    ['field','Tissue overview','Watch all activity at this site.'],
    ['resident','Resident macrophage','Follow a local patrol.'],
    ...(known(r) && r.key && r.load>0 && !r.latent ? [
      ['pathogen','Detected pathogen','Track a representative particle.'],
      ...(!r.prime ? [['binding','Antibody binding','Illustration of matching after recognition. Sizes are symbolic.']] : [])
    ] : []),
  ]
}

export function validLens(r, lens, key) {
  if (lens==='resident' || lens==='field') return true
  return key===r.key && lensOptions(r).some(([id])=>id===lens)
}
