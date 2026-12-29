import { known } from './scouting.js'
// Two schematic travel legs share one clock across the atlas and close-up views.
// Marrow supplies innate cells. Lymph nodes stand in for adaptive activation sites.
export const sourceOf = type => type < 2 ? 12 : 13

export function assignGroups(s) {
  if (!Number.isSafeInteger(s.nextGroup)) s.nextGroup = 1
  for (const o of s.orders) {
    if (!Number.isSafeInteger(o.id)) o.id = s.nextGroup++
    else s.nextGroup = Math.max(s.nextGroup, o.id + 1)
    o.origin = o.from ?? sourceOf(o.type)
  }
  return s
}

export function trip(o, now) {
  const fast=o.fast
  const q=fast?.progress||0
  const start=fast?.at??o.depart
  const progress=fast&&now<start ? q*Math.max(0,now-o.depart)/Math.max(1,start-o.depart) :
    Math.max(0,Math.min(1,q+(1-q)*(now-start)/Math.max(1,o.arrive-start)))
  const split = o.type < 2 ? .36 : .24
  const inbound = progress < split
  return {
    progress, inbound,
    path: inbound ? (o.from ?? sourceOf(o.type)) : o.to,
    position: inbound ? 1 - progress / split : (progress - split) / (1 - split),
    phase: now >= o.until ? 'Retired' : progress === 1 ? 'On site' :
      inbound ? 'To heart' : 'To tissue',
  }
}

export function journeyMinutes(s, point, type) {
  return Math.ceil(([21, 39, 15, 29][type] + Math.abs(point[1] - 1.29) * 21) *
    (s.regions[9].boost > s.time ? .55 : 1))
}

export function orderWork(o, r, time) {
  if (time < o.arrive) return trip(o, time).phase
  if (o.target && o.target !== r.key) return 'Target cleared'
  if (o.type === 1 && (r.damage > .5 || r.wound > .5)) return 'Clearing debris'
  if (!r.key) return 'Patrolling'
  if (!known(r)) return 'Investigating'
  if (o.type===0 && (r.key==='fungus' || ['staph','coli','pneumo','strep'].includes(r.key)))
    return r.key==='fungus'?'Containing fungi':'Engulfing bacteria'
  return ['Patrolling', 'Engulfing debris', 'Binding particles', 'Removing infected cells'][o.type]
}
