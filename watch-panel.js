import {areas,label,costs,unavailable} from './simulation.js'
import {abilities,blocked,inbound,missions,objective,rank,reward} from './watch.js'
import {icon} from './icons.js'
import {cells} from './data.js'

const outcome={won:'Watch won',missed:'Time expired',natural:'Natural recovery'}
const bar=n=>'<span class="watchTrack"><i style="width:'+Math.round(n*100)+'%"></i></span>'
const crest=n=>'<span class="crest" aria-label="Rank '+n+'">'+n+'</span>'
const clock=n=>n<60?n+'m':Math.floor(n/60)+'h '+n%60+'m'
const stars=n=>'◆'.repeat(n)+'◇'.repeat(3-n)
export function watchChip(s,compact,showResult=false){
  const w=s.watch,m=w.current,q=objective(s)
  const place=areas[m.site].name
  const last=w.recent[0]
  const result=last && showResult
  const title=result?outcome[last.outcome]+(last.xp?' +'+last.xp+' XP':''):q.step
  if(compact)return crest(rank(w))+'<b>Watch</b>'+bar(q.ratio)
  return crest(rank(w))+'<span class="watchText"><small><span>Watch · </span>'+place+' <em>'+stars(w.charges)+'</em></small>'+
    '<b>'+title+'</b></span><span class="watchLeft">'+clock(q.left)+' ›</span>'+bar(q.ratio)
}
function suggestion(s,m){
  const i=m.site
  if(m.kind==='shield'&&s.orders.some(o=>o.to===i&&o.arrive<=s.time&&!o.auto)){
    return '<small>All → More → Shield</small>'
  }
  const mode={growth:1,identify:1,calm:3,repair:2}[m.kind]
  if(mode){
    if(s.directive?.site===i&&s.directive.mode===mode)return '<small>Local signal active</small>'
    return '<button data-act="watchSignal:'+mode+'">'+['','Surveillance','Repair','Regulate'][mode]+' · uses energy</button>'
  }
  const type=m.kind==='breach'&&!unavailable(s,i,4)?4:m.kind==='contain'&&!unavailable(s,i,3)?3:1
  const error=unavailable(s,i,type)
  if(error)return '<small>'+error+'</small>'
  const name=type===4?areas[i].tool:'Send '+cells[type].name
  return '<button data-act="watchSend:'+type+'">'+name+' · '+costs(s,type)+' ⚡</button>'
}
export function briefing(s,index,compact,message=''){
  const w=s.watch,m=w.current,q=objective(s)
  const i=m.site,pledged=m.pledge===1
  const award=reward(w)
  const place=areas[i].name
  const chosen=index<9?index:i
  const sites=[...new Set([i,chosen])]
  const powers=sites.map(site=>{
    const o=inbound(s,site),r=s.regions[site]
    const button=(kind,detail)=>{
      const reason=blocked(s,site,kind)
      return '<button data-act="'+kind+':'+site+'" '+(reason?'disabled':'')+'><b>'+abilities[kind]+'</b><small>'+(reason||detail)+'</small></button>'
    }
    return '<div class="watchPower"><strong>'+areas[site].name+(r.relief>s.time?' · Relief '+(r.relief-s.time)+'m':'')+'</strong>'+
      button('rush',o?'#'+o.id+' · save '+Math.floor((o.arrive-s.time)/2)+' min':'')+button('relief','60 min protection')+'</div>'
  }).join('')
  const pledge=blocked(s,i,'pledge')
  const history=w.recent.map(a=>'<li><span>'+areas[a.site].name+' · '+missions[a.kind][0]+'<small>Day '+(1+Math.floor(a.end/1440))+' · '+label(a.end)+'</small></span><b>'+outcome[a.outcome]+(a.xp?' +'+a.xp:'')+'</b></li>').join('')
  return `<section id="briefing">
    <div class="watchHero">
      <div class="watchHead">${crest(rank(w))}<span>Watch ${m.id} · ${place}</span><time>${clock(q.left)} left</time></div>
      <h3>${q.title}</h3>
      <div class="watchSteps"><span>${q.achieved?'✓':'1'} · ${q.first}</span><b>${q.detail}</b></div>
      ${bar(q.ratio)}
      <div class="watchSteps"><span>2 · Hold steady</span><b>${m.hold} / ${m.duration} min</b></div>
      <p>${missions[m.kind][1]}</p>
      <div class="watchPair"><button class="primary" data-act="watchGo">Go to ${place} ${icon('right')}</button>${suggestion(s,m)}</div>
    </div>
    ${message?'<p role="status" class="watchAck">'+message+'</p>':''}
    <div class="watchPrize">Win +${award} XP · +1 charge <span aria-label="${w.charges} charges">${stars(w.charges)}</span></div>
    ${pledged?'<p>Reserve pledge active · stay at 40 energy or higher for the included 20 XP bonus.</p>':m.pledge<0?'<p>Reserve spent. You can still win this watch.</p>':pledge?'':'<button class="pledge" data-act="pledge">Pledge to keep 40 energy · +20 XP</button>'}
    ${w.recent.length?'<p class="lastResult">Last watch · '+areas[w.recent[0].site].name+' · '+outcome[w.recent[0].outcome]+(w.recent[0].xp?' +'+w.recent[0].xp+' XP':'')+'</p>':''}
    <details open><summary>Field powers · 1 charge each</summary>${powers}
      <p>Rapid response halves remaining travel for the next eligible player group. Relief removes up to 30 fatigue per group and reduces incoming tissue damage for an hour.</p>
    </details>
    <div class="watchScore"><b>Rank ${rank(w)} · ${w.xp%100}/100 XP</b>${bar(w.xp%100/100)}
    <span>${w.wins} ${w.wins===1?'win':'wins'}</span><span>${w.streak} streak</span><span>${w.best} best</span></div>
    <details><summary>How watches work · Recent results</summary>
    <p>Respond here with a deployment, a local signal or field orders. A player group on site also counts. Natural recovery earns no XP. Losing a watch resets your streak. The next one starts immediately.</p>
    <p>Visible threats interrupt quiet patrols without penalty. Keep a group on site for patrols or meet the target shown for threats. Losing control restarts the hold. Commit your energy pledge within 30 minutes before the hold starts. Store up to three charges.</p>
    <ul>${history||'<li>Your first watch is underway.</li>'}</ul></details>
    <button class="pledge" data-act="watchFold">${compact?'Expand':'Minimize'} the watch display</button>
  </section>`
}
