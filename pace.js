import { progress } from './chronicle.js'

export function quiet(s){
  return s.alert<2 && !s.inCare && !s.orders.some(o=>!o.auto || o.from!==undefined) &&
    !s.regions.some(r=>r.key||r.wound>1||r.flare||r.atypical||r.pollen>2)
}
// Stop accelerating on the very minute something arrives. Do not skip the
// opening of a fight on slow frames.
export function runClock(s,minutes,fast){
  if(!fast||!quiet(s)){progress(s,minutes);return}
  let remaining=minutes*20
  while(remaining>0 && quiet(s)){
    const n=Math.min(remaining,1-s.fraction)
    progress(s,n)
    remaining-=n
  }
}
