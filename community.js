import { remember } from './adaptive.js'
import { weather } from './climate.js'

// Discrete life events use an independent saved stream. Viewing a location
// never draws from either this stream or the pathogen generator.
const clamp = x => Math.min(100,Math.max(0,x))
function draw(s) {
  s.socialSeed=(Math.imul(s.socialSeed ?? s.climateSeed ?? 7,22695477)+1)>>>0
  return s.socialSeed/4294967296
}
export function restoreCommunity(s) {
  s.contacts ??= {family:40,friend:30,team:20}
  s.visits ??= []
  s.exposure ??= {damp:0,air:0,strain:0}
  return s
}
export function chooseActivity(s,proposed,note) {
  const day=Math.floor(s.time/1440), hour=Math.floor(s.time/60)%24
  if (day>=4 && hour>=9 && hour<=16 && s.alert<2 &&
      s.time-(s.lastVisit??-365*1440)>120*1440 && draw(s)<.027) {
    s.lastVisit=s.time
    const vaccine = draw(s)<.82
    s.visits.push({time:s.time,vaccine})
    if(s.visits.length>16)s.visits.shift()
    if(vaccine) s.learnAt=s.time+7*1440
    note(s,vaccine ? 'Sami receives a flu vaccine at his checkup. Recognition takes time.' :
      'Sami visits the clinic for a checkup.',13)
    return 'clinic'
  }
  if(s.story?.invited && !s.inCare && s.alert<3)return s.story.invited
  if(s.story?.club && proposed==='meet' && s.contacts.team>=20 && s.alert<2 && draw(s)<.28)return 'sport'
  if (proposed==='meet' && draw(s)<.23+s.contacts.family*.002) return 'family'
  if (proposed==='train' || proposed==='walk') {
    if(weather(s).season!=='Winter' && s.alert<2 && draw(s)<(s.profile===1?.22:.08)) return 'swim'
    if(draw(s)<(s.profile===1?.32:.09)) return 'sport'
  }
  return proposed
}
export function communityStep(s,note,expose) {
  if(s.learnAt && s.time>=s.learnAt) {
    remember(s,'flu')
    delete s.learnAt
    note(s,'Flu vaccine response matured. Matching memory is available.',13,'order')
  }
  const routine=s.routine
  const contact=routine==='family'?'family':routine==='meet'?'friend':routine==='sport'?'team':null
  if(contact) {
    s.contacts[contact]=clamp(s.contacts[contact]+.019)
    s.stress=clamp(s.stress-s.contacts[contact]*.00045)
  }
  const e=s.exposure
  const outdoor=['walk','train','work','sport'].includes(routine)
  const active=routine==='sport'||routine==='swim'
  if(active) {
    s.energy=clamp(s.energy-.068)
    s.water=clamp(s.water-.022)
    s.recovery=clamp(s.recovery-.025)
  }
  e.damp=clamp(e.damp+(routine==='swim'?.7:-.032))
  if(s.time%60!==0) return
  if(s.time%1440===0) for(const k in s.contacts) s.contacts[k]=clamp(s.contacts[k]-.65)
  const w=weather(s)
  e.air=clamp(e.air*.996+(outdoor && w.pollen?.23:0))
  e.strain=clamp(e.strain*.992+Math.max(0,s.stress-55)*.018)
  if(s.inCare) return
  if(e.damp>10 && draw(s)<e.damp*.00021)
    expose(s,8,'fungus','A patch of skin irritation develops on Sami’s foot.')
  if((routine==='eat'||routine==='swim') && draw(s)<.012)
    expose(s,5,'parasite','Unfamiliar particles reach the gut.')
  if(outdoor && w.pollen && e.air>18 && draw(s)<e.air*.0004) {
    s.regions[1].pollen=48
    note(s,'Repeated pollen exposure irritates the nose.',1,'incident')
  }
  // Independent examples of inflammation without an infectious target.
  if(draw(s)<.00055) {
    const r=s.regions[7]
    if(!r.flare) {
      r.flare=52
      note(s,'An autoimmune flare affects the knee. Regulate local signals.',7,'incident')
    }
  }
  if(draw(s)<.001) {
    const r=s.regions[5]
    if(!r.atypical){
      r.atypical=32
      note(s,'Immune patrols detect abnormal cells in the intestine.',5,'incident')
    }
  }
}
export function communityReport(s) {
  const rows = s.visits.slice().reverse().map(v=>'<li>Day '+(Math.floor(v.time/1440)+1)+
    (v.vaccine?' · Checkup and flu vaccination':' · Checkup')+'</li>')
  return '<h3>Connections</h3><p>Family '+Math.round(s.contacts.family)+' · Friend '+Math.round(s.contacts.friend)+
    ' · Team '+Math.round(s.contacts.team)+'</p><p>Time together eases stress. Scores fade between visits.</p>'+
    '<h3>Recent exposure</h3><p>Outdoor pollen '+Math.round(s.exposure.air)+' · Dampness '+Math.round(s.exposure.damp)+
    ' · Accumulated strain '+Math.round(s.exposure.strain)+'</p>'+
    '<h3>Clinic visits</h3>'+(s.learnAt?'<p>Flu response developing.</p>':'')+
    (rows.length?'<ol>'+rows.join('')+'</ol>':'<p>No checkups recorded yet.</p>')
}
