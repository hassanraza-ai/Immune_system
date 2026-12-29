// Isolated, seeded playthrough. No forced incidents in the actual game.
import assert from 'node:assert/strict'
import { create,expose } from '../simulation.js'
import { command,progress,reconstruct } from '../chronicle.js'

export function opening(plan){
  let s=create(5127,false)
  s.next=1700
  s.routine='rest'
  expose(s,0,'staph','Grazed arm',45)
  expose(s,4,'pneumo','Lung contact')
  for(const i of [0,4])Object.assign(s.regions[i],{load:66,latent:0,age:93,mild:false,evidence:60})
  const send=(i,k)=>assert.equal(command(s,'send',i,k),'')
  send(0,0);send(0,1);send(4,0)
  progress(s,52)
  const ids=s.orders.filter(o=>!o.auto&&o.to===0).map(o=>o.id)
  assert.equal(ids.length,2)
  const order=(kind,which=ids)=>assert.equal(command(s,'tactic',0,{ids:which,kind}),'')
  if(plan==='surge'){order('surround');order('surge')}
  if(plan==='repair'){order('sweep',[ids[0]]);order('mend',[ids[1]])}
  if(plan==='sweep')order('sweep')
  progress(s,24)
  const r=s.regions[0]
  const row={plan}
  for(const k of ['load','wound','damage','inflammation'])row[k]=+r[k].toFixed(2)
  row.energy=+s.energy.toFixed(2)
  row.recovery=+s.recovery.toFixed(2)
  const earlier=reconstruct(s,s.time).body
  assert.deepEqual(earlier.regions,s.regions)
  const saved=JSON.parse(JSON.stringify(s))
  // Twenty minutes of real time at normal speed equals 3,600 game minutes.
  progress(s,3524)
  for(let j=0;j<88;j++)progress(saved,40)
  progress(saved,4)
  assert.deepEqual(s,saved)
  assert.ok(s.defenses?.some(a=>a.site===0))
  assert.ok(s.regions.every(a=>Number.isFinite(a.damage)))
  return row
}
const results=['auto','sweep','surge','repair'].map(opening)
console.table(results)
assert.ok(results[2].load<results[0].load)
assert.ok(results[3].wound<results[0].wound)
assert.ok(results[2].energy<results[0].energy)
assert.ok(results[2].inflammation>results[3].inflammation)
console.log('Four 3,600-minute timelines match their reloaded copies.')
