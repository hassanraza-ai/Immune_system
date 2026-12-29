import { abilities, useAbility, watchOrder } from './watch.js'
import { tactics, stances } from './commanders.js'
import { maneuver, advance, allocate, deploy, direct, prioritize, areas, label, levels } from './simulation.js'
import { cells } from './data.js'

// Increment this whenever the rules that advance the body change.
// A segment is a JSON-safe snapshot followed by actions at integer minute boundaries.
const rules = 14
const clone = value => JSON.parse(JSON.stringify(value))
function checkpoint(s) {
  const { history, tape, ...state } = s
  state.fraction = 0
  const segments = s.tape.segments
  segments.push({ state: clone(state), actions: [] })
  if (segments.length > 8) segments.shift()
}
export function startRecording(s) {
  if (s.tape?.rules !== rules || !Array.isArray(s.tape.segments) || !s.tape.segments.length) {
    s.tape = { rules, segments: [] }
    checkpoint(s)
  }
}
export function progress(s, minutes) {
  startRecording(s)
  while (minutes > 0) {
    const left = 360 - (s.time - s.tape.segments.at(-1).state.time)
    if (left <= 0) { checkpoint(s); continue }
    const step = Math.min(minutes, left)
    advance(s, step)
    minutes -= step
    if (s.time - s.tape.segments.at(-1).state.time >= 360) checkpoint(s)
  }
}
function perform(s,kind,site,value){
  const error=apply(s,kind,site,value)
  if(!error)watchOrder(s,kind,site,value)
  return error
}
function apply(s, kind, site, value) {
  switch (kind) {
    case 'ability': return useAbility(s,site,value)
    case 'tactic': return maneuver(s, site, value)
    case 'queue': return allocate(s, value)
    case 'send': return deploy(s, site, value)
    case 'priority': return prioritize(s, site)
    case 'directive': return direct(s, site, value)
    default: throw Error('Unknown recorded action')
  }
}
export function command(s, kind, site, value = 0) {
  startRecording(s)
  const error = perform(s, kind, site, value)
  if (error) return error
  const actions = s.tape.segments.at(-1).actions
  actions.push([s.time,kind,site,kind==='tactic'?clone(value):value])
  if (actions.length >= 128) checkpoint(s)
  return ''
}

export function reconstruct(s, minute, omit = false) {
  const segments = s.tape.segments
  const through = Math.max(segments[0].state.time, Math.min(s.time,Math.trunc(minute)))
  const segment = segments.findLast(part => part.state.time <= through)
  const body = clone(segment.state)
  if (!omit) {
    for (const [at,kind,site,value] of segment.actions) {
      if (at > through) break
      advance(body, at - body.time)
      if (perform(body, kind, site, value)) throw Error('Order could not be reproduced')
    }
  }
  advance(body, through - body.time)
  return { body, from: segment.state.time, actions: segment.actions.filter(a=>a[0]<=through) }
}

const date = time => 'Day '+(Math.floor(time/1440)+1)+' · '+label(time)
const metrics = [
  ['Body',s=>s.body], ['Energy',s=>s.energy], ['Marrow',s=>s.marrow],
  ['Total load',s=>s.regions.reduce((sum,r)=>sum+r.load,0)],
  ['Damage',s=>s.regions.reduce((sum,r)=>sum+r.damage,0)],
]
export function decisionFrame(s, minute) {
  const { body, from, actions } = reconstruct(s, minute)
  const baseline = actions.length ? reconstruct(s, minute, true).body : body
  const records = actions.slice(-8).reverse().map(([at,kind,i,v]) => {
    const name = kind==='ability'?abilities[v]:kind==='tactic'? (v.kind==='stance'?stances[v.mode][0]:tactics[v.kind]) : kind==='queue' ? (v===-1?'Clear production queue':'Produce '+cells[v].name) : kind === 'send' ? cells[v]?.name || areas[i].tool :
      kind === 'priority' ? 'Toggle priority' : ['Balance','Surveillance','Repair','Regulate'][v]
    return '<li>'+label(at)+' · '+areas[i].name+' · '+name+'</li>'
  })
  return '<h3>'+date(body.time)+' · '+levels[body.alert]+'</h3>'+
    '<p>Both versions start at '+date(from)+'. The second skips new orders since then. Earlier commitments and natural defenses stay active.</p>'+
    '<table class="outcomes"><thead><tr><th>Score</th><th>Recorded</th><th>No new orders</th></tr></thead><tbody>'+
    metrics.map(([name,read])=>'<tr><th>'+name+'</th><td>'+read(body).toFixed(1)+'</td><td>'+read(baseline).toFixed(1)+'</td></tr>').join('')+
    '</tbody></table><p>Load and damage are totals across sites. Lower is better for both.</p>'+
    (records.length ? '<b>Latest decisions</b><ol>'+records.join('')+'</ol>' : '<p>No new orders in this interval.</p>')
}

export function decisionHTML(s) {
  const start = s.tape.segments[0].state.time
  return '<p>Scrub by minute to compare your decisions with automatic responses in the same interval. The comparison starts over at each checkpoint.</p>'+
    '<label for="decisionTime">Review from '+date(start)+'</label>'+
    '<input type="range" id="decisionTime" step="1" min="'+start+'" max="'+s.time+'" value="'+s.time+'">'+
    '<div id="decisionFrame">'+decisionFrame(s,s.time)+'</div>'
}
