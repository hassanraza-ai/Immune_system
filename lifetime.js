// Life-stage multipliers are balancing rules for this simulation.
export const year=365*1440
export const yearsOld=s=>(s.profile===3?10:26)+Math.floor(s.time/year)
const age=yearsOld
export const stature=s=>Math.min(1,.79+Math.max(0,age(s)-10)*.02625)
export const stage=s=>age(s)<13?'Childhood':age(s)<18?'Adolescence':age(s)<65?'Adulthood':'Later life'
export function renewal(s) {
  const a=age(s)
  return a<18 ? .84+(a-10)*.02 : Math.max(.66,1-Math.max(0,a-45)*.007)
}
export function repairRate(s,r){
  return (age(s)<18?1.14:Math.max(.71,1-Math.max(0,age(s)-26)*.004))*(1-.0035*(r.scar||0))
}
export function healHistory(s,r){
  if(r.damage>=12) r.worstInjury=Math.max(r.damage,r.worstInjury||0)
  // A deep injury leaves one mark as it resolves. Long term residual
  // damage can improve over months. Repeated injuries accumulate.
  if(r.worstInjury && r.damage<2 && !r.key && r.wound<1){
    r.scar=Math.min(75,(r.scar||0)+r.worstInjury*.31)
    r.injuries=(r.injuries||0)+1
    r.lastInjury=s.time
    delete r.worstInjury
  }
  if(r.scar && s.time%1440===0 && !r.key && r.damage<1)
    r.scar=Math.max(Math.min(6,r.injuries||1),r.scar-.038)
}
export function milestone(s,note){
  if(s.time%year!==0)return
  const a=age(s)
  const line=a===18?'Sami turns 18 and starts work at the boatyard.':
    a===65?'Sami turns 65. He starts mentoring at the workshop.':'Sami turns '+a+'.'
  note(s,line)
  s.story.moments.unshift({time:s.time,line})
  if(s.story.moments.length>16)s.story.moments.pop()
  if(a===18 && s.story.pending==='school')s.story.pending='work'
  if(a===65)s.story.rank=3
}
export function routineFor(s,proposal){
  if(age(s)<18) {
    if(proposal==='work')return 'school'
    if(proposal==='train' && age(s)<13)return 'walk'
  }
  if(age(s)>=65 && proposal==='train')return 'walk'
  return proposal
}
