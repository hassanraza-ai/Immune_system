import { known } from './scouting.js'
import { localPolicy } from './network.js'

// Read-only projection. Scouting is driven by the simulation clock, never
// by the frame rate, zoom, cursor, selected landmark or camera location.
export function coverage(s,i){
  const r=s.regions[i]
  if(i>=9 || localPolicy(s,i)===1)return 1
  const patrol=s.orders.some(o=>o.to===i && o.arrive<=s.time && s.time<o.until)
  const network=s.regions[13].boost>s.time
  const memory=r.key && s.memory[r.key]>s.time
  return Math.min(1,.28+(patrol?.54:0)+(network?.32:0)+(memory?.45:0)+
    Math.min(.35,(r.presentation||0)/80)+(r.boost>s.time?.24:0))
}
export function concealed(s,i){
  const r=s.regions[i]
  return !!(r.latent && !known(r) && r.evidence<18 && !r.wound && coverage(s,i)<.6)
}
export function report(s,i){
  const r=s.regions[i]
  if(concealed(s,i))return ''
  if(r.wound>0)return 'breach'
  if(r.key && !known(r))return 'signal'
  if(r.load>0)return r.latent?'signal':'infection'
  if(r.atypical)return 'signal'
  if(r.damage>1 || r.inflammation>3 || r.pollen>0)return 'repair'
  return ''
}
export const colors={breach:'#ff9446',infection:'#ff526e',signal:'#ffc559',repair:'#ffd397'}
