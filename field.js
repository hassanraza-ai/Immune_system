import { cells } from './data.js'
import { areas,condition,activity,levels } from './simulation.js'
import { stances, fatigue, travel, detail } from './commanders.js'
import { icon } from './icons.js'

export function gauges(s) {
  return [['energy','Energy','#ffce74'],['marrow','Marrow','#78d9ff'],['recovery','Recovery','#79f4c4']].map(([key,label,color])=>
    '<span style="--resource:'+color+';--fill:'+Math.floor(s[key])+'%"><b>'+Math.floor(s[key])+'</b>'+label+'</span>').join('')
}
export function situation(s,sites) {
  const focus=sites[0], r=s.regions[focus]
  const threats = sites.filter(i=>s.regions[i].key || s.regions[i].wound>1)
  const message = threats.length>1?'Pressure on '+threats.length+' fronts':r?condition(r):'All barriers stable'
  return '<span class="fieldTag">'+(r ? '◆ '+areas[focus].name : '◇ Sami')+' · '+levels[s.alert]+'</span>'+
    '<strong>'+message+'</strong><span>'+(r ? 'Respond '+icon('right') : activity[s.routine]+' '+icon('eye'))+'</span>'
}
export function forces(s) {
  return s.orders.map(o=>'<button class="cohort" data-act="cohort:'+o.id+'" style="--unit:#'+cells[o.type].color.toString(16).padStart(6,'0')+'">'+
    '<b>'+cells[o.type].name+' #'+o.id+'</b><small>'+ (o.arrive>s.time?'→ ':'')+areas[o.to].name+' · '+
    (o.arrive>s.time?(o.arrive-s.time)+'m':Math.floor(fatigue(o,s.time))+'% tired')+'</small></button>').join('')
}
export function stanceCards(s) {
  return stances.map(([name,why],i)=>'<button class="groupCard" data-act="stance:'+i+'" aria-pressed="'+((s.stance||0)===i)+'"><b>'+name+'</b><span>'+why+'</span></button>').join('')
}
export function routeCard(s,o,i) {
  const reason=detail(s,o.to,{kind:'route',ids:[o.id],to:i},areas)
  return '<button class="groupCard" '+(reason?'disabled':'')+' data-act="route:'+i+'"><b>'+areas[i].name+' · '+condition(s.regions[i])+
    '</b><span>'+(reason||travel(s,areas,o.to,i)+' min via heart · 4 energy')+'</span></button>'
}
export function crossing(s,o,to) {
  const n=s.orders.filter(x=>x.to===o.to && x!==o && x.arrive<=s.time).length
  return '<p>'+cells[o.type].name+' #'+o.id+' · '+areas[o.to].name+' → Heart → '+areas[to].name+'</p>'+
    '<p>'+areas[o.to].name+' will have '+n+' other groups on site. '+
    (n===0?'Local cells will have to hold alone. ':'')+'This transfer costs 4 energy and takes '+travel(s,areas,o.to,to)+' min. The original duty deadline stays in effect.</p>'
}
