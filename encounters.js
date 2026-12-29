import { germs } from './data.js'
import { recall } from './adaptive.js'

// Keep a bounded account of completed defenses across years and save upgrades.
export function beginIncident(s,r,key,wound){
  r.incident={at:s.time,key:key||null,opening:wound||0,peak:r.damage,
    start:r.damage,recalled:!!key && (recall(s,key).b||recall(s,key).t),
    clot:0,responders:0,overdrive:0}
}
export function incidentTick(s,r,i,medics,heat){
  if(!r.incident){
    if(!r.key && !r.wound)return
    beginIncident(s,r,r.key,r.wound)
  }
  const a=r.incident
  a.peak=Math.max(a.peak,r.damage)
  a.overdrive+=heat
  if(a.opening){
    const sealed=1-r.wound/a.opening
    a.clot=Math.min(1,Math.max(a.clot+.005+.008*medics,sealed))
  }
  if(s.time%5===0)a.responders=Math.max(a.responders,s.orders.filter(o=>o.to===i&&o.arrive<=s.time).length)
  if(r.key||r.wound>.01)return
  s.defenses??=[]
  s.defenses.unshift({...a,site:i,until:s.time,damage:r.damage})
  s.defenses.length=Math.min(24,s.defenses.length)
  r.lastDefense=s.time
  delete r.incident
}

export function woundPhase(r){
  if(r.wound>0)return (r.incident?.clot||0)<.32?'Bleeding':r.wound>5?'Clot forming':'Closing'
  if(r.damage>.5)return 'Rebuilding'
  return r.scar?'Scar':'Intact'
}
export function defenseHistory(s,areas){
  const rows=(s.defenses||[]).map(a=>{
    const title=a.key?germs[a.key]?.[0]||'Contact':'Wound'
    const label=areas[a.site].name+' · '+title
    return '<button class="groupCard" data-act="revisit:'+a.site+'"><b>'+label+' ↗</b><span>Day '+
      (1+Math.floor(a.at/1440))+' · '+(a.until-a.at)+' min · '+a.responders+' groups at peak'+
      (a.recalled?' · Memory response':'')+(a.overdrive?' · Surge used':'')+
      ' · Peak damage '+Math.round(a.peak)+'</span></button>'
  })
  return '<h3>Past defenses</h3><p>Return to a site to see how it has changed. Each entry ends when the threat clears and any open wound closes.</p>'+
    (rows.join('')||'<p>No completed incidents recorded yet.</p>')
}
