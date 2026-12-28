import { areas, advance, deploy, unavailable, priorities } from './simulation.js'
import { cells } from './data.js'
import { progress } from './chronicle.js'

// Project each legal choice on a copy of the same minute. Leave all existing
// commitments in place. Exclude the graph and recording to bound copy cost.
export function forecast(s, site, type) {
  const blocked = unavailable(s,site,type)
  if (blocked) return { blocked }
  const { history, tape, ...snapshot } = s
  const baseline = JSON.parse(JSON.stringify(snapshot))
  const trial = JSON.parse(JSON.stringify(snapshot))
  deploy(trial,site,type)
  const conflicts = priorities(s).filter(i => i !== site && !areas[i].organ &&
    !unavailable(s,i,type) && unavailable(trial,i,type))
  const immediate = { energy:trial.energy, marrow:trial.marrow, pools:trial.pools.slice() }
  const order = type === 4 ? null : trial.orders.at(-1)
  advance(baseline,180)
  advance(trial,180)
  return { baseline, trial, immediate, conflicts, order }
}

const table = (left,right,rows) => '<table class="outcomes"><thead><tr><th>Score</th><th>'+left+'</th><th>'+right+
  '</th></tr></thead><tbody>'+rows.map(([label,a,b])=>'<tr><th>'+label+'</th><td>'+a.toFixed(1)+
  '</td><td>'+b.toFixed(1)+'</td></tr>').join('')+'</tbody></table>'

export function previewHTML(s, site, type) {
  const { blocked, baseline, trial, immediate, conflicts, order } = forecast(s,site,type)
  if (blocked) return '<p>'+blocked+'</p>'
  const title = type === 4 ? areas[site].tool : cells[type].name
  const a = baseline.regions[site], b = trial.regions[site]
  const costs = [['Energy',s.energy,immediate.energy],['Marrow',s.marrow,immediate.marrow]]
  if (order) costs.push(['Readiness',s.pools[type],immediate.pools[type]])
  const scores = [['Body health',baseline.body,trial.body],['Energy',baseline.energy,trial.energy]]
  if (!areas[site].organ) scores.push(['Local load',a.load,b.load],['Inflammation',a.inflammation,b.inflammation],
    ['Damage',a.damage,b.damage],['Opening',a.wound,b.wound])
  else scores.push(['Total load', ...[baseline,trial].map(x=>x.regions.reduce((sum,r)=>sum+r.load,0))])
  return '<h3>'+title+' · '+areas[site].name+'</h3><p>'+
    (order ? 'Travel '+(order.arrive-s.time)+' min · Up to '+(order.until-order.arrive)+' min on duty.' :
      areas[site].help)+'</p>'+table('Now','After order',costs)+
    (conflicts.length ? '<p>This would temporarily block the same response at '+conflicts.map(i=>areas[i].name).join(', ')+'.</p>' : '')+
    '<h3>Three simulated hours later</h3>'+table('No order','With order',scores)+
    '<p>Both projections include natural defenses and orders already given. Lower load, inflammation, damage and opening scores indicate less local stress. New events can change the outcome.</p>'
}

// Stop on the very first severe minute. The UI divides long observations
// into small chunks so cancel, visibility changes and saving still work.
export function observeUntil(s, end, limit) {
  for (let i=0; i<limit && s.time<end && s.alert<4 && !s.inCare; i++) progress(s,1)
  return s.alert>=4 || s.inCare ? 'care' : s.time>=end ? 'done' : ''
}
