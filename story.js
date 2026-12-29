import { yearsOld } from './lifetime.js'
// Personal milestones read the same minute clock as the body. No extra
// random draws and no rewards or forced infections for hitting a milestone.
const work = ['apprentice boatbuilder','boatbuilder','lead boatbuilder','workshop mentor']
const projects = [
  'He sketches a canoe for his sister Lina.',
  'The ribs are bent. Lina picks a name, Juniper.',
  'He fits the last cedar strip to Juniper.',
  'The canoe is ready. He wants Lina there for the launch.',
  'Lina and Sami launch Juniper together.',
]
const activities={school:'woodshop class',work:'the workshop',train:'trail training',sport:'team practice',swim:'the pool',
  family:'a visit with Lina',meet:'coffee with Noor'}
const lines={
  school:'Noor holds the template while Sami traces the first rib of a model boat.',
  train:'He takes the long hill to train for the club relay.',
  sport:'Noor runs the next leg of their relay.',
  swim:'A few lengths before the trails get busy.',
  family:'Lina wants to hear about the workshop.',
  meet:'Noor brings coffee. They plan their next run.',
  sleep:'He leaves tomorrow’s sketchbook by the bed.',
  read:'He studies an old set of boat plans.',
  clinic:'He brought a book for the waiting room.',
  eat:'A quiet moment between plans.',
  walk:'He follows the lake trail, looking for a place to launch.',
  home:'One last walk before bed.',
}
export function restoreStory(s) {
  s.story ??= {craft:0,rank:0,stage:0,training:0,relays:0,moments:[],pending:null}
}
function keep(s,line) {
  s.story.moments.unshift({time:s.time,line})
  s.story.moments.length=Math.min(16,s.story.moments.length)
}
export function tired(s) {
  return s.recovery < 23 || s.temp > 38.2 || s.body < 60 || s.oxygen < 57
}
export function postpone(s,activity) {
  const p=s.story
  if(p.pending || !Object.hasOwn(activities,activity))return
  p.pending=activity
  keep(s,'He puts off '+activities[activity]+(s.recovery<23?' to catch up on rest.':' until he feels better.'))
}
export function readyPlan(s) {
  const next=s.story.pending
  if(next && !s.inCare && !tired(s) && s.alert<3 && s.recovery>=32) return next
}
export function storyStep(s) {
  const p=s.story, a=s.routine
  if(!s.inCare && p.care){
    p.discharge=s.time
    p.reliefUntil=s.time+180
    p.invited=s.contacts.family>=25?'family':'meet'
    keep(s,'Home again. '+(p.invited==='family'?'Lina sets another place at the table.':'Noor offers to walk over.'))
  }
  if(!s.inCare && a===p.invited){
    keep(s,a==='family'?'Lina leaves the porch light on. Dinner together at last.':'Noor returns with the sketchbook Sami left behind.')
    p.invited=null
  }
  if(!s.inCare && !p.club && s.contacts.friend>=55){
    p.club=true
    keep(s,'Noor asks Sami to join the relay team.')
  }
  if(s.inCare || s.alert>=4 || a==='rest') {
    postpone(s,p.previous)
    if(!p.care && s.inCare){
      p.admissions=(p.admissions||0)+1
      p.visitUntil=s.time+(s.contacts.family>=25?75:0)
      if(p.pending==='sport'||p.previous==='train'){
        p.missed=(p.missed||0)+1
        s.contacts.team=Math.max(0,s.contacts.team-3)
        keep(s,'Noor finds a substitute. Sami misses the club run.')
      }
      keep(s,p.visitUntil>s.time?'Lina takes the chair beside his bed.':'Lina calls the clinic to check on him.')
    }
    p.care=!!s.inCare
  } else {
    p.care=false
    if(a===readyPlan(s)) {
      keep(s,'Feeling better, Sami makes it back to '+activities[a]+'.')
      p.pending=null
    }
    if(a==='school'){
      p.school=(p.school||0)+1
      if(p.school===180)keep(s,'His model canoe floats. Lina takes a picture.')
    }
    if(a==='work') {
      p.craft++
      const stage=Math.min(3,Math.floor(p.craft/300))
      if(stage>p.stage) { p.stage=stage; keep(s,projects[stage]) }
      const rank=[1800,9000,25000].filter(n=>p.craft>=n).length
      if(rank>p.rank) { p.rank=rank; keep(s,'Sami becomes a '+work[rank]+'.') }
    }
    if(a==='family' && p.stage===3 && s.contacts.family>=25){
      p.stage=4
      keep(s,projects[4])
    }
    if(a==='sport' || a==='train' || a==='swim') {
      p.training++
      if(a==='sport' && p.training>=(p.relays+1)*240){
        p.relays++
        keep(s,'Noor waits at the finish. Club relay '+p.relays+' is in the books.')
      }
    }
  }
  p.previous=a
}
export function caption(s) {
  const p=s.story
  if(p.moments.length && s.time-p.moments[0].time<50) return p.moments[0].line
  if(s.inCare) return p.visitUntil>s.time?'Lina stays at his bedside.':'Lina is keeping the workshop posted.'
  if(p.pending) return 'He still hopes to get back to '+activities[p.pending]+'.'
  if(s.routine==='rest')return 'He sets his plans aside for a little while.'
  if(yearsOld(s)<18 && (s.routine==='meet'||s.routine==='work'))return 'Noor sketches a new boat for their next school project.'
  if(p.stage===4 && (s.routine==='walk'||s.routine==='work'))return 'A new hull takes shape in the workshop.'
  return lines[s.routine] || projects[p.stage]
}
export function storyReport(s) {
  const p=s.story
  const clean=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
  const title=yearsOld(s)<18?'student':work[p.rank]
  return '<h3>Sami · '+title+'</h3><p>'+projects[p.stage]+
    ' His friend Noor trains with him for the club relay.</p><p>'+Math.floor(p.craft/60)+
    ' hours in the workshop · '+p.relays+' relays together</p>'+
    (p.admissions?'<p>'+p.admissions+' hospital stays · '+(p.missed||0)+' club runs missed</p>':'')+
    (p.pending?'<p>Waiting to return to '+activities[p.pending]+'.</p>':'')+
    (p.moments.length?'<h3>Remembered days</h3><ol>'+p.moments.map(m=>'<li>Day '+
      (1+Math.floor(m.time/1440))+' · '+clean(m.line)+'</li>').join('')+'</ol>':'')
}
