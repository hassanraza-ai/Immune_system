import { germs } from './data.js'
import { fatigue, position } from './commanders.js'
import { known } from './scouting.js'

// Local coordinates are shared with the 3D tissue floor. Fronts divide the
// region's single load budget. No clock or camera state enters this module.
const span=(x,y)=>Math.hypot(x[0]-y[0],x[1]-y[1])
const pi=Math.PI
export const sitePoint=(r,k=0)=>r.fronts?.[k]?.p || [0,-1.85]
function spawn(r,k){
  const angle=2.4*k+.71*r.site+.013*(r.initialPrime||0)
  return {p:[2.35*Math.cos(angle),-1.45+1.48*Math.sin(angle)],mass:1,phase:angle,pressure:0}
}
// Preview the same drift used by combat, without advancing any clocks.
export function drift(r,f,minutes=0){
  const family=germs[r.key][1]
  const a=f.phase+(r.age+minutes)*(family==='b'?.012:family==='v'?.02:family==='p'?.008:0)
  return [(family==='p'?3:2.35)*Math.cos(a),-1.45+1.48*Math.sin(a)]
}
function updateFronts(r){
  const family=germs[r.key][1]
  const count=family==='p'?1:r.latent?1:Math.min(4,1+Math.floor(r.load/(family==='f'?21:32)))
  const fronts=r.fronts??=[]
  if(!fronts.length)fronts.push(spawn(r,0))
  if(fronts.length<count && (!r.splitAt || r.age>=r.splitAt)){
    const first=fronts[0],next=spawn(r,(r.branches||0)+1)
    next.mass=first.mass*.36
    first.mass-=next.mass
    fronts.push(next)
    r.branches=(r.branches||0)+1
    r.splitAt=r.age+55
  }
  if(fronts.length>count) {fronts.sort((a,b)=>b.mass-a.mass);fronts.length=count}
  const sum=fronts.reduce((v,f)=>v+f.mass,0)
  for(const f of fronts){
    f.mass=r.load*f.mass/sum
    f.pressure=0
    f.p=drift(r,f)
  }
  r.hiddenCells=family==='v' && !r.latent && (r.age%110)<65 && !!r.prime
  return fronts
}
export function fieldStep(s,r,i){
  const fronts=r.key?updateFronts(r):[]
  const units=[0,0,0,0], contacts=[]
  let guard=0,wall=0,medics=0,heat=0
  for(const o of s.orders){
    if(o.to!==i || o.arrive>s.time || o.target && o.target!==r.key)continue
    const tired=fatigue(o,s.time)>=85
    const kind=o.tactic||'auto'
    let target=fronts[0]
    if(kind==='pin')target=fronts.find(f=>f.phase===o.focus)||target
    if(kind==='sweep'&&fronts.length)target=fronts[o.slot%fronts.length]
    const defensive=kind==='guard'||kind==='hold'||kind==='line'||kind==='rank'||kind==='mend'
    const base=position(o,s.time)
    const pursuit=['auto','surround','hunt','pin','sweep','mend'].includes(kind)
    const angle=kind==='surround' ? o.arc??0 : o.auto ? i*2.4 : o.id*2.4
    const offset=kind==='surround'?1.03:.61
    if(pursuit){
      const goal=kind==='mend'?[0,-4.1]:target?.p || (r.wound>1?[0,-4.1]:[0,.05])
      const dest=[goal[0]+offset*Math.cos(angle),goal[1]+offset*Math.sin(angle)]
      const prev=o.xy||base||[0,3.5]
      const d=span(dest,prev),step=Math.min(1,(o.type===1?.54:.84)/Math.max(.01,d))
      o.xy=prev.map((v,j)=>v+step*(dest[j]-v))
    }else if(base)o.xy=base
    const p=o.xy||[0,0]
    if(!tired){
      if(kind==='mend'&&span(p,[0,-4.1])<1.42 && (r.wound||r.damage) && s.recovery>.1){
        const help=(o.auto?.23:1)*(o.type===1?1:.35)
        medics+=help
        s.recovery-=help*.045
      }
      if(kind==='rank' && Math.abs(p[1]+1.45)<1.3)wall+=.75
      if(kind==='guard'&&p[1]>.1)guard++
      if(kind==='hold'&&p[1]<-3.1)wall++
      if(kind==='line'&&Math.abs(p[1]+1.1)<.7)wall+=.6
    }
    let nearest=null,distance=Infinity
    for(const f of fronts){
      const d=span(p,f.p)
      if(d<distance){nearest=f;distance=d}
    }
    const radius=o.type===2?3.6:o.type===1?1.95:1.68
    const reach=!nearest?1:distance<=radius?1:Math.max(.04,1-(distance-radius)*1.4)
    const power=(o.auto?.12:1)*(tired?.48:1)*(defensive?.55:kind==='hunt'?1.25:1)
    const boost=!tired && o.burst>s.time && kind!=='mend'
    const hit=kind==='mend'?0:power*reach*(boost?1.95:1)
    if(boost && nearest && distance<=radius)heat+=power
    o.contact=kind!=='mend' && nearest && distance<=radius ? fronts.indexOf(nearest) : -1
    if(nearest && o.contact>=0){
      o.impact=nearest.p
      const v=[p[0]-nearest.p[0],p[1]-nearest.p[1]]
      contacts.push({o,nearest,v,hit})
      nearest.pressure+=hit
      if(nearest.film)nearest.film=Math.max(0,nearest.film-hit*(o.type===1?.038:.004))
    }
    units[o.type]+=hit
  }
  // Count a flank only when a live ally actually reaches the opposite side.
  for(const a of contacts){
    if(a.o.tactic!=='surround' && a.o.tactic!=='move')continue
    if(contacts.some(b=>b!==a && b.nearest===a.nearest && a.v[0]*b.v[0]+a.v[1]*b.v[1]<-.22)){
      units[a.o.type]+=a.hit*.94
      a.nearest.pressure+=a.hit*.94
      if(a.nearest.film)a.nearest.film=Math.max(0,a.nearest.film-a.hit*.021)
    }
  }
  if(fronts.length) {
    for(const f of fronts){
      if(!r.latent && germs[r.key][1]==='b' && r.age>75 && f.mass>8 && f.pressure<.1)
        f.film=Math.min(1,(f.film||0)+.009)
      f.mass=Math.max(.001,f.mass-f.pressure*.21*(1-(f.film||0)*.63))
    }
    if(fronts.length>1 && fronts.some(f=>f.mass<.28)){
      r.fronts=fronts.filter(f=>f.mass>=.28)
      r.splitAt=r.age+135
      r.lastBreachClosed=s.time
    }
    if(r.fronts[1]?.mass>r.fronts[0].mass+7)r.fronts.sort((a,b)=>b.mass-a.mass)
  }
  return {units,guard,wall,medics,heat}
}
export function pattern(r){
  if(!known(r))return 'Unidentified movement'
  if(r.flare>0 || r.pollen>0)return 'Inflammation · regulate'
  if(r.atypical)return 'Abnormal growth · use Surveillance'
  if(!r.key)return r.wound>0?'Cover the breach':'Patrol'
  if(r.latent)return 'Watch the barrier'
  if(r.hiddenCells)return 'Concealed · use Surveillance'
  if(r.fronts?.some(f=>f.film>.3))return 'Biofilm · flank or send Mac'
  const n=r.fronts?.length||1
  return ({b:n+(n===1?' colony':' colonies')+' · flank',v:'Exposed · intercept',f:'Anchored · clear patches',p:'Large target · sustain support'})[germs[r.key][1]]
}
