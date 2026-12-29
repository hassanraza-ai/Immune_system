import { orderPoint } from './geography.js'
// Orders use stable cohort IDs and integer minutes. One visible fighter stands
// for its cohort. The renderer samples the same route that affects defense.
export const stances = [
  ['Balanced','Patrol and repair automatically.'],
  ['Contain','Clear active threats faster. Drains energy and recovery and adds inflammation.'],
  ['Preserve','Reduce collateral damage and spend recovery on repair. Clearance is slower.']
]
export const tactics = {
  auto:'Patrol', hunt:'Pursue', line:'Line', move:'Move', hold:'Hold', surround:'Surround', guard:'Shield', withdraw:'Withdraw',
  sweep:'Sweep', pin:'Intercept', circuit:'Loop', rank:'Formation', surge:'Surge', mend:'Mend',
  route:'Redirect', rally:'Rally'
}
export function standing(s,active) {
  if(!active || s.recovery<2 || s.energy<2) return 0
  return s.stance || 0
}
export const fatigue=(o,now)=>Math.max(0,Math.min(100,(o.strain||0)+
  72*Math.max(0,now-o.arrive)/Math.max(1,o.until-o.arrive)))
export const travel=(s,areas,from,to)=>Math.ceil((18+Math.abs(areas[from].point[1]-1.28)*24+
  Math.abs(areas[to].point[1]-1.28)*24)*(s.regions[9].boost>s.time?.6:1))
export function detail(s,site,p,areas){
  const {kind,ids,to,points}=p
  if(!Number.isInteger(site)||site<0||site>=9||!Object.hasOwn(tactics,kind))return 'Invalid command'
  if(kind==='rally'){
    if(s.regions[site].rally>s.time)return 'Recruitment signal already active'
    return s.energy<9 || s.recovery<5 ? 'Needs 9 energy and 5 recovery':''
  }
  if(!Array.isArray(ids)||!ids.length||ids.length>48||new Set(ids).size!==ids.length)return 'Select a group'
  const groups=ids.map(id=>s.orders.find(o=>o.id===id))
  if(groups.some(o=>!o||o.to!==site||o.until<=s.time))return 'Group no longer available'
  if(kind==='withdraw'||kind==='auto')return ''
  if(groups.some(o=>o.arrive>s.time))return 'Wait for arrival'
  if(groups.some(o=>fatigue(o,s.time)>=85))return 'Exhausted · withdraw or patrol'
  if(kind==='route'){
    if(!Number.isInteger(to)||to<0||to>=9||to===site)return 'Choose a different tissue'
    if(groups.some(o=>o.type>=2))return 'Only innate groups can change fronts'
    if(groups.some(o=>o.until<=s.time+travel(s,areas,site,to)))return 'Duty ends before arrival'
    for(const type of [0,1])if(groups.filter(o=>o.type===type&&!o.auto).length+
      s.orders.filter(o=>o.to===to&&o.type===type&&!o.auto).length>3)return 'Destination at capacity'
  }
  if(kind==='pin' && (!Number.isFinite(p.phase)||s.regions[site].latent||
    !s.regions[site].fronts?.some(f=>f.phase===p.phase)))return 'Pocket dispersed'
  if(kind==='surge'){
    if(!s.regions[site].key)return 'No active contact'
    if(groups.some(o=>o.cool>s.time))return 'Recovering from surge'
    if(s.recovery<groups.length*3 || s.energy<groups.length*5)return 'Needs 5 energy and 3 recovery per group'
  }
  if(kind==='rank' && groups.length<2)return 'Select at least two groups'
  if(['move','rank','circuit'].includes(kind) && (!Array.isArray(points)||!points.length||points.length>18||
    points.some(v=>!Array.isArray(v)||v.length!==2||v.some(n=>!Number.isFinite(n)||Math.abs(n)>7))))return 'Invalid path'
  if(['rank','circuit'].includes(kind) && (points.length<2 ||
    points.every(p=>Math.hypot(p[0]-points[0][0],p[1]-points[0][1])<.35)))return 'Draw a longer path'
  if(kind==='surround' && groups.length<2)return 'Surround needs two groups'
  if(s.energy<groups.length*(kind==='route'?4:2))return 'Insufficient energy'
  return ''
}

export function position(o,now){
  const path=o.course
  if(!path)return null
  if(o.tactic==='circuit'||o.tactic==='rank'){
    // Travel along the stroke at a fixed pace, independent of pointer sample rate.
    let left=Math.max(0,now-o.issued)*(o.type===1?.54:.84)
    const lengths=path.slice(1).map(([x,y],j)=>Math.hypot(x-path[j][0],y-path[j][1]))
    const lap=lengths.slice(1).reduce((a,b)=>a+b,0)
    if(lap>0 && left>lengths[0])left=lengths[0]+(left-lengths[0])%lap
    for(let j=0;j<lengths.length;j++){
      if(left<lengths[j])return path[j].map((x,k)=>x+(path[j+1][k]-x)*left/lengths[j])
      left-=lengths[j]
    }
    return path.at(-1)
  }
  const step=Math.max(0,now-o.issued)/3
  const j=Math.min(path.length-1,Math.floor(step)), k=Math.min(j+1,path.length-1)
  return path[j].map((v,i)=>v+(path[k][i]-v)*(step-j))
}

export function issue(s,site,p,areas,note){
  if(p.kind==='stance'){
    if(!Number.isInteger(p.mode)||!stances[p.mode])return 'Unknown policy'
    s.stance=p.mode
    note(s,stances[p.mode][0]+' defense adopted.',-1,'order')
    return ''
  }
  const error=detail(s,site,p,areas)
  if(error)return error
  const {kind,to,ids}=p
  const where=areas[site].name
  if(kind==='rally'){
    s.energy-=9
    s.recovery-=5
    s.regions[site].rally=s.time+80
    note(s,'Chemical signal draws patrols to '+where+'.',site,'order')
    return ''
  }
  const groups=ids.map(id=>s.orders.find(o=>o.id===id))
  if(kind==='withdraw'){
    s.orders=s.orders.filter(o=>!ids.includes(o.id))
    // A retreat ends duty immediately, with no refund of the original investment.
    s.regions[site].standDown=s.time+45
  }else for(let k=0;k<groups.length;k++){
    const o=groups[k], angle=2*Math.PI*k/groups.length
    const start=o.xy||position(o,s.time)||[0,1]
    if(kind==='surge'){
      s.energy-=5;s.recovery-=3
      o.burst=s.time+18;o.cool=s.time+75
      o.strain=(o.strain||0)+12
      continue
    }
    delete o.focus
    delete o.slot
    delete o.arc
    delete o.course
    o.tactic=kind
    o.issued=s.time
    if(kind==='auto')continue
    s.energy-=kind==='route'?4:2
    if(kind==='route'){
      o.strain=fatigue(o,s.time)+12
      o.launch=orderPoint(o,s.time)
      delete o.xy
      delete o.contact
      o.from=site
      o.origin=site
      o.arrive=s.time+travel(s,areas,site,to)
      o.depart=s.time
      delete o.fast
      o.to=to
      o.tactic='auto'
    }else{
      o.strain=(o.strain||0)+(kind==='surround'?15:6)
      const spread=(k-(groups.length-1)/2)*.8
      if(kind==='surround')o.arc=angle
      if(kind==='pin')o.focus=p.phase
      if(kind==='sweep')o.slot=k
      if(['surround','hunt','pin','sweep','mend'].includes(kind))continue
      if(kind==='rank'){
        const a=p.points[0],b=p.points.at(-1)
        o.course=[start,a.map((v,j)=>v+(b[j]-v)*k/(groups.length-1))]
        continue
      }
      if(kind==='circuit'){
        const trail=p.points.map(([x,z])=>[Math.max(-7,Math.min(7,x+spread*.55)),z])
        o.course=[start,...trail,trail[0]]
        continue
      }
      o.course=[start,...(kind==='move'?p.points.map(([x,z])=>[x+spread*.55,z]):
        [[spread,kind==='hold'?-3.95:kind==='line'?-1.1:.92]])]
    }
  }
  note(s,tactics[kind]+' · '+where+(kind==='route'?' → '+areas[to].name:'')+' · '+groups.length+(groups.length===1?' group':' groups'),kind==='route'?to:site,'order')
  return ''
}
