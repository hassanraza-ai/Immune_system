import { concealed } from './intel.js'
import { known } from './scouting.js'
import { fatigue } from './commanders.js'
import { trip } from './routes.js'

// Objectives read the same observed state as the tactical view. In particular,
// no calls to the life/exposure generator and no simulation effects on expiry.
export const missions={
  patrol:['Stand watch','Deploy a macrophage here. Keep a player group on site for the full watch.'],
  identify:['Trace the signal','Set Surveillance or send a scout. Identification and priming have separate clocks.'],
  breach:['Seal the breach','Use the local barrier or send a macrophage and order Mend.'],
  shield:['Protect the tissue','Select an arrived group, tap More and choose Shield. Protect healthy tissue until the hold ends or the threat subsides.'],
  split:['Close the gaps','Use Sweep to divide your groups. Cover every pocket or reduce the colony to one.'],
  contain:['Turn the tide','Intercept the leading pocket. Use the dotted path to anticipate movement.'],
  calm:['Cool the flare','Use Regulate. Extra attackers can make inflammation worse.'],
  repair:['Rebuild tissue','Choose Repair or send macrophages to Mend. Shield limits further damage.'],
  growth:['Stop expansion','Choose Surveillance to help local patrols check abnormal growth.']
}
export const abilities={rush:'Rapid response',relief:'Relief',pledge:'Reserve pledge'}
export const rank=w=>1+Math.floor(w.xp/100)
const clamp=x=>Math.max(0,Math.min(1,x))
const local=(s,i)=>s.orders.filter(o=>o.to===i&&!o.auto&&o.until>s.time)
const onSite=(s,i)=>local(s,i).filter(o=>o.arrive<=s.time)
const fields={breach:'wound',contain:'load',repair:'damage',growth:'atypical'}
function value(s,m){
  const r=s.regions[m.site]
  switch(m.kind){
    case 'patrol':return onSite(s,m.site).length?0:1
    case 'shield':return !candidate(s,m.site)||onSite(s,m.site).some(o=>o.tactic==='guard'&&o.xy?.[1]>.1&&fatigue(o,s.time)<85)?0:1
    case 'identify':return known(r)?0:60-r.evidence
    case 'calm':return Math.max(r.inflammation,r.pollen||0,r.flare||0)
    case 'split':return !r.key||r.fronts?.length<=1?0:(r.fronts||[]).filter(f=>f.pressure<.1).length
    default:return r[fields[m.kind]]||0
  }
}
function candidate(s,i){
  const r=s.regions[i]
  if(concealed(s,i))return null
  if(r.wound>4)return ['breach',70+r.wound]
  if(!known(r))return ['identify',65]
  if(r.key&&r.fronts?.length>1&&!r.latent&&r.fronts.some(f=>f.pressure<.1))return ['split',80+r.load]
  if(r.key&&r.load>.4)return ['contain',50+r.load]
  if(r.atypical>1)return ['growth',44+r.atypical]
  const heat=Math.max(r.inflammation,r.pollen||0,r.flare||0)
  if(heat>=9)return ['calm',24+heat]
  if(r.damage>=1.5)return ['repair',12+r.damage]
  return null
}
function priority(s,w){
  let top=null
  for(let i=0;i<9;i++){
    const c=candidate(s,i)
    if(!c)continue
    const [kind,score]=c
    const last=w.recent[0]
    const follow=last?.site===i&&last.kind===kind&&s.time-last.end<60
    if(!top||score>top.score)top={kind:follow?'shield':kind,site:i,score}
  }
  return top
}
function start(s,w,target){
  if(!target){
    const site=w.route
    w.route=(site+5)%9
    target={site,kind:'patrol'}
  }
  const {kind,site}=target
  const tier=Math.min(5,rank(w)-1)
  const m={kind,site,start:s.time,id:++w.serial,hold:0,pledge:0,acted:false}
  m.initial=value(s,m)
  m.goal=0
  const span={shield:200,patrol:240,identify:115,split:205,breach:210,contain:360,repair:360,growth:300,calm:240}
  m.duration=(kind==='patrol'?35:kind==='split'?8:14)+tier*2
  if(fields[kind]||kind==='calm'){
    const maxChange={breach:38,contain:20,repair:6,growth:6,calm:22}[kind]
    m.goal=Math.max(0,Math.floor(m.initial-Math.min(maxChange,m.initial*(.42+tier*.035))))
  }
  m.end=s.time+span[kind]+Math.floor(Math.min(100,m.initial))
  w.current=m
}
export function startWatch(s){
  if(!s.watch){
    const route=((s.climateSeed||0)>>>0)%9
    s.watch={serial:0,route,xp:0,charges:1,wins:0,streak:0,best:0,recent:[]}
    start(s,s.watch,priority(s,s.watch))
  }
  return s.watch
}
export function reward(w){
  return (w.current.kind==='patrol'?25:40)+(w.current.pledge===1?20:0)+Math.min(15,w.streak*3)
}
export function objective(s){
  const m=s.watch.current
  const v=value(s,m)
  const title=missions[m.kind][0]
  const achieved=v<=m.goal
  const label={contain:'Load',repair:'Damage',breach:'Opening',calm:'Reaction',growth:'Growth'}
  const first=m.kind==='shield'?'Shield the tissue':m.kind==='patrol'?'Station a group':m.kind==='identify'?'Identify contact':
    m.kind==='split'?'Cover all pockets':label[m.kind]+' ≤ '+m.goal
  const detail=m.kind==='shield'?(achieved?'Protected':'Unprotected'):m.kind==='identify'?(60-v)+'/60 evidence':m.kind==='split'?v+' open':
    m.kind==='patrol'?(achieved?'On site':'Awaiting patrol'):Math.ceil(v)+' → '+m.goal
  const ratio=achieved?.5+.5*m.hold/m.duration:.5*clamp((m.initial-v)/Math.max(.01,m.initial-m.goal))
  return {title,first,detail,ratio,achieved,left:m.end-s.time,step:achieved?'Hold '+m.hold+'/'+m.duration+'m':first}
}
export function watchOrder(s,kind,site,value){
  const m=s.watch?.current
  if(!m)return
  if(m.pledge===1&&s.energy<40)m.pledge=-1
  if(site===m.site&&(kind==='send'||kind==='directive'&&value>0||
      kind==='tactic'&&!['withdraw','stance','route'].includes(value.kind)))m.acted=true
}
function finish(s,w,outcome){
  const m=w.current,won=outcome==='won'
  const xp=won?reward(w):0
  if(won){
    w.wins++;w.streak++;w.best=Math.max(w.best,w.streak)
    w.charges=Math.min(3,w.charges+1)
    w.xp+=xp
  }else if(outcome==='missed')w.streak=0
  w.recent.unshift({id:m.id,kind:m.kind,site:m.site,end:s.time,outcome,xp,pledge:m.pledge})
  if(w.recent.length>12)w.recent.pop()
  start(s,w,priority(s,w))
}
export function watchMinute(s){
  const w=s.watch
  if(!w)return
  const m=w.current
  if(m.kind==='patrol'){
    const threat=priority(s,w)
    if(threat){start(s,w,threat);return}
  }
  if(m.pledge===1&&s.energy<40)m.pledge=-1
  if(!m.acted&&onSite(s,m.site).length)m.acted=true
  m.hold=value(s,m)<=m.goal?m.hold+1:0
  if(m.hold>=m.duration)finish(s,w,m.acted?'won':'natural')
  else if(s.time>=m.end)finish(s,w,'missed')
}

// An accelerated group keeps its current path fraction and on-site duty.
export function inbound(s,i){
  return local(s,i).filter(o=>o.arrive-s.time>=2&&!o.fast).sort((a,b)=>a.arrive-b.arrive)[0]
}
export function blocked(s,site,kind){
  const w=s.watch
  if(!w||!Number.isInteger(site)||site<0||site>=9||!Object.hasOwn(abilities,kind))return 'Unavailable'
  const m=w.current
  if(kind==='pledge'){
    if(m.site!==site||m.pledge||s.time-m.start>=30||m.hold)return 'Pledge window closed'
    return s.energy<40?'Needs 40 energy':''
  }
  if(!w.charges)return 'Win a watch to recharge'
  if(kind==='rush')return inbound(s,site)?'':'Send a group first'
  if(s.regions[site].relief>s.time)return 'Relief already active'
  return onSite(s,site).length?'':'Needs a group on site'
}
export function useAbility(s,site,kind){
  const error=blocked(s,site,kind)
  if(error)return error
  if(kind==='pledge'){s.watch.current.pledge=1;return ''}
  s.watch.charges--
  if(kind==='rush'){
    const o=inbound(s,site)
    o.fast={at:s.time,progress:trip(o,s.time).progress}
    const gain=Math.floor((o.arrive-s.time)/2)
    o.arrive-=gain
    o.until-=gain
  }else{
    for(const o of onSite(s,site))o.strain=(o.strain||0)-Math.min(30,fatigue(o,s.time))
    s.regions[site].relief=s.time+60
  }
  if(site===s.watch.current.site)s.watch.current.acted=true
  return ''
}
