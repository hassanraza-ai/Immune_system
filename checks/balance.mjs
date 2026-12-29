// Repeatable comparisons only. Never call this from the running game.
import { create, expose, priorities, advance } from '../simulation.js'
import { command,progress } from '../chronicle.js'
import { known } from '../scouting.js'
import { germs } from '../data.js'

function playDay(seed,style){
  const s=create(seed)
  let minimum=100,peak=0,orders=0
  for(let n=0;n<1440;n+=5){
    if(style!=='idle'&&n%30===0) for(const i of priorities(s)){
      const r=s.regions[i]
      const send=type=>{if(!command(s,'send',i,type))orders++}
      if((r.wound>2||r.key&&r.latent)&&r.boost<=s.time)send(4)
      if(!r.key||r.latent)continue
      const assigned=s.orders.filter(o=>o.to===i&&!o.auto)
      if(style==='simple'){
        if(r.load>15&&!assigned.length)send(0)
      }else if(known(r)){
        const viral=germs[r.key][1]==='v'
        if(viral && r.prime && !s.directive && s.energy>40)command(s,'directive',i,1)
        if(viral && r.prime && s.regions[13].boost<=s.time && s.energy>30)send(4)
        if(viral && r.prime && s.regions[13].boost<=s.time && s.energy>30){
          if(!command(s,'send',13,4))orders++
        }
        if(s.directive?.site===i && !r.prime)command(s,'directive',i,0)
        if(!assigned.length&&r.load>9)send(viral?(!r.prime?3:1):r.key==='staph'||r.key==='pneumo'?0:1)
        if(viral&&!r.prime&&!assigned.some(o=>o.type===3)&&assigned.length)send(3)
        if(!viral&&r.load>28&&assigned.length===1)send(1)
        const ready=assigned.filter(o=>o.arrive<=s.time)
        if(ready.length>1&&ready.every(o=>!o.tactic))command(s,'tactic',i,{kind:'surround',ids:ready.map(o=>o.id)})
      }
    }
    advance(s,5)
    minimum=Math.min(minimum,s.body)
    peak=Math.max(peak,s.alert)
  }
  return {minimum,peak,orders}
}

export function openings(style,count=32){
  const days=Array.from({length:count},(_,i)=>playDay(i+1,style))
  return {style,count,systemic:days.filter(x=>x.peak>=3).length,
    above95:days.filter(x=>x.minimum>=95).length,
    minimum:+Math.min(...days.map(x=>x.minimum)).toFixed(2),
    meanLow:+(days.reduce((v,d)=>v+d.minimum,0)/count).toFixed(2),
    orders:days.reduce((v,d)=>v+d.orders,0)}
}
export function conflict(style){
  const s=create(81,false)
  s.next=9999
  s.routine='sleep'
  for(const [i,key] of [[0,'staph'],[4,'pneumo']]){
    expose(s,i,key,'Exposure')
    Object.assign(s.regions[i],{load:75,latent:0,mild:false})
  }
  command(s,'send',0,0)
  progress(s,32)
  if(style==='redirect')command(s,'tactic',0,{kind:'route',ids:[s.orders[0].id],to:4})
  if(!['stay','redirect'].includes(style))command(s,'send',4,0)
  progress(s,25)
  const ids=s.orders.filter(o=>o.to===4&&o.arrive<=s.time).map(o=>o.id)
  if(style==='surround')command(s,'tactic',4,{kind:'surround',ids})
  if(style==='center')command(s,'tactic',4,{kind:'move',ids:[ids.at(-1)],points:[[0,-1.85]]})
  progress(s,69)
  return {style,lungs:+s.regions[4].load.toFixed(1),arm:+s.regions[0].load.toFixed(1),energy:Math.floor(s.energy)}
}
