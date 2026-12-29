import { stage, yearsOld } from './lifetime.js'
import { storyReport, restoreStory } from './story.js'
// These are alternative timelines for the same fictional character. Calendar and
// resource coefficients are play-balancing choices, not health measurements.
import { restoreCommunity, communityReport } from './community.js'
export const lifestyles = [
  { name: 'Pinewater', detail: 'Mixed days of work, trail walks and visits.',
    schedule: ['walk','walk','work','work','read','meet','meet'] },
  { name: 'Trail club', detail: 'Brisk training walks, more outdoor exposure and higher fluid demand.',
    schedule: ['train','walk','work','train','train','read','meet'] },
  { name: 'Community hub', detail: 'Busy social days, longer shifts and later nights.',
    schedule: ['meet','work','meet','meet','walk','work','meet','read'] },
  { name: 'Growing up', detail: 'Begin at ten. Follow school days, adolescence, work and later life in a separate save.',
    schedule: ['walk','work','work','work','train','read','meet','family'] },
]

export function restoreLife(s, profile = 0) {
  if (!Number.isInteger(s.profile) || !lifestyles[s.profile]) s.profile = profile
  restoreCommunity(s)
  restoreStory(s)
  s.stress ??= 22
  s.sleepQuality ??= 88
  s.sleepMinutes ??= 0
  s.lastNight ??= 0
  s.archive ??= []
  s.period ??= { start: s.time, minutes:0, sick:0, training:0, sleep:0, health:0, orders:0, care:0 }
  return s
}
export const age=yearsOld
export const stride = s => s.routine === 'train' ? .68 : s.routine === 'work' ? .23 : .47
const clamp = x => Math.min(100, Math.max(0,x))

export function dailyRhythm(s) {
  const sleep = s.routine === 'sleep'
  const train = s.routine === 'train'
  if (sleep) {
    s.sleepMinutes++
    s.sleepQuality = clamp(100 - s.stress * .5 - s.exposure.strain * .13 - Math.max(0,s.temp-37)*10)
  } else if (s.sleepMinutes) {
    s.lastNight = s.sleepMinutes
    s.sleepMinutes = 0
  }
  const job = s.routine === 'work' || (s.profile === 2 && s.routine === 'meet')
  const strain = job ? .062 : train ? .018 : ['rest','read'].includes(s.routine) ? -.065 : .004
  s.stress = clamp(s.stress + (sleep ? -.10 : strain) + s.alert * .006)
  s.recovery = clamp(s.recovery - (sleep ? (100 - s.sleepQuality)*.00075 :
    (train ? .055 : 0) + Math.max(0, s.stress-45)*.0004))
  if (train) {
    s.water = clamp(s.water-.026)
    s.energy = clamp(s.energy-.08)
  }
  const p = s.period
  p.minutes++
  p.health += s.body
  if (s.alert >= 2) p.sick++
  if (train || ['sport','swim'].includes(s.routine)) p.training++
  if (sleep) p.sleep++
  if (s.inCare) p.care++
  if (p.minutes === 30*1440) {
    s.archive.push({ ...p, mean: Math.round(p.health/p.minutes), end:s.time })
    if (s.archive.length > 36) s.archive.shift()
    delete s.period
    restoreLife(s)
  }
}

export function lifeReport(s) {
  const hours = n => (n/60).toFixed(1)+'h'
  const row = (name,value) => '<div class="reserveRow"><b>'+name+'</b><span>'+value+'</span></div>'
  const p = s.period
  const recorded = s.archive.slice().reverse().map(a =>
    '<tr><th>'+ (1+Math.floor(a.start/1440))+'</th><td>'+a.mean+'</td><td>'+hours(a.sick)+'</td><td>'+a.orders+'</td></tr>'
  ).join('')
  return '<p>'+lifestyles[s.profile].name+' · Age '+age(s)+' · Day '+ (Math.floor(s.time/1440)+1)+'</p>'+
    row('Life stage',stage(s))+
    row('Healed injuries',s.regions.reduce((n,r)=>n+(r.injuries||0),0))+
    row('Stress', Math.round(s.stress)+'/100') +
    row('Last completed sleep',s.lastNight ? hours(s.lastNight) : 'No record yet')+
    row('Sleep quality',s.sleepMinutes || s.lastNight ? Math.round(s.sleepQuality)+'/100' : 'No record yet')+
    '<h3>Current 30-day period</h3>'+
    row('Average body health',p.minutes ? Math.round(p.health/p.minutes)+'/100' : '—')+
    row('Local response or higher',hours(p.sick))+row('Urgent support',hours(p.care))+
    row('Training',hours(p.training))+row('Time asleep',hours(p.sleep))+row('Your deployments',p.orders)+
    storyReport(s)+communityReport(s)+
    (recorded ? '<h3>Earlier periods</h3><table class="outcomes"><tr><th>Start day</th><th>Health</th><th>Alert 2+</th><th>Orders</th></tr>'+recorded+'</table>' :
      '<p>The first summary is archived after 30 simulated days.</p>')
}
