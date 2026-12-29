// Read the minutes that actually elapsed, even when a frame covers multiple
// arrivals. A shot is view state only and is never written to the save.
export function highlight(s, before, previousAlert) {
  if(s.time<=before)return null
  if(s.alert>=3 && s.alert>previousAlert){
    let at=s.oxygen<50 ? 4 : 14, peak=0
    if(s.oxygen>=50)for(let i=0;i<9;i++){
      const r=s.regions[i], weight=(r.latent?0:r.load)+r.inflammation+r.damage*.35
      if(weight>peak){at=i;peak=weight}
    }
    return {type:'critical',at,text:'Alert '+s.alert, cue:'fever'}
  }
  if(previousAlert>=3 && s.alert<3)
    return {type:'recovery',at:14,text:'Systemic stress easing',cue:'heal'}
  const clear=s.log.find(o=>o.time>before && o.kind==='clear')
  if(clear)return {type:'recovery',at:clear.at,text:clear.text,cue:'heal'}
  const d=s.discovery
  if(d?.time>before && s.regions[d.at].key)
    return {type:'discovery',at:d.at,text:d.text,cue:'pickup'}
  const arrivals=s.orders.filter(o=>o.arrive>before && o.arrive<=s.time && (!o.auto || o.from!==undefined))
  if(arrivals.length){
    const at=arrivals[0].to
    const count=arrivals.filter(o=>o.to===at).length
    return {type:'arrival',at,text:count===1?'Group #'+arrivals[0].id+' arrived':count+' groups arrived',cue:'pulse'}
  }
  const incident=s.log.find(o=>o.time>before && o.kind==='incident')
  return incident ? {type:'incident',at:incident.at,text:incident.text,cue:'alarm'} : null
}
export function allowFocus(event,settings,state) {
  return event?.type==='critical' && settings.cinematic && settings.motion &&
    !state.reduced && state.idle>8 && !state.busy && state.view==='map' && state.zoom===1
}
