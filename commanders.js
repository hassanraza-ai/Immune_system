// Orders use stable cohort IDs and integer minutes. One visible fighter stands
// for its cohort. The renderer samples the same route that affects defense.
export const stances = [
  ['Balanced','Patrol and repair automatically.'],
  ['Contain','Clear active threats faster. Drains energy and recovery and adds inflammation.'],
  ['Preserve','Reduce collateral damage and spend recovery on repair. Clearance is slower.']
]
export const tactics = {
  auto:'Patrol', move:'Move', hold:'Hold', surround:'Surround', guard:'Shield', withdraw:'Withdraw',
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
  if(kind==='move' && (!Array.isArray(points)||!points.length||points.length>18||
    points.some(v=>!Array.isArray(v)||v.length!==2||v.some(n=>!Number.isFinite(n)||Math.abs(n)>7))))return 'Invalid path'
  if(kind==='surround' && groups.length<2)return 'Surround needs two groups'
  if(s.energy<groups.length*(kind==='route'?4:2))return 'Insufficient energy'
  return ''
}

export function position(o,now){
  const path=o.course
  if(!path)return null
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
    const start=position(o,s.time)||[0,1]
    delete o.course
    o.tactic=kind
    o.issued=s.time
    if(kind==='auto')continue
    s.energy-=kind==='route'?4:2
    if(kind==='route'){
      o.strain=fatigue(o,s.time)+12
      o.from=site
      o.origin=site
      o.arrive=s.time+travel(s,areas,site,to)
      o.depart=s.time
      o.to=to
      o.tactic='auto'
    }else{
      o.strain=(o.strain||0)+(kind==='surround'?15:6)
      const spread=(k-(groups.length-1)/2)*.8
      o.course=[start,...(kind==='move'?p.points.map(([x,z])=>[x+spread*.55,z]):
        [kind==='surround'?[1.55*Math.cos(angle),-1.85+1.55*Math.sin(angle)]:
        [spread,kind==='hold'?-3.95:.92]])]
    }
  }
  note(s,tactics[kind]+' · '+where+(kind==='route'?' → '+areas[to].name:'')+' · '+groups.length+' groups',kind==='route'?to:site,'order')
  return ''
}

export function effectiveness(o,time){
  if(!o.tactic||o.tactic==='auto')return 1
  if(fatigue(o,time)>=85)return .62
  if(o.tactic==='guard')return .55
  if(o.tactic==='hold')return .85
  if(o.tactic==='surround')return 1.56
  const p=position(o,time)
  return p ? Math.max(.4,1.68-.23*Math.hypot(p[0],p[1]+1.85)):1
}