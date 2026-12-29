import {test} from 'node:test'
import assert from 'node:assert/strict'
import {create,expose} from '../simulation.js'
import {progress,command,reconstruct} from '../chronicle.js'
function pair(key='staph'){
  const s=create(198,false)
  s.routine='sleep'
  s.next=9000
  expose(s,0,key,'Contact')
  Object.assign(s.regions[0],{load:64,latent:0,mild:false})
  command(s,'send',0,0)
  command(s,'send',0,0)
  progress(s,38)
  return s
}
test('firing range and a real flank beat a fixed center and an empty corner',()=>{
  const s=pair(),far=structuredClone(s),center=structuredClone(s)
  const ids=s.orders.slice(0,2).map(o=>o.id)
  const act=(body,kind,points=[])=>command(body,'tactic',0,{ids,kind,points})
  act(s,'surround')
  act(center,'move',[[0,-1.85]])
  act(far,'move',[[5,5]])
  for(const a of [s,far,center])progress(a,40)
  assert.ok(s.regions[0].load<center.regions[0].load-4)
  assert.ok(center.regions[0].load<=far.regions[0].load)
  assert.equal(far.orders[0].contact,-1)
  assert.ok(s.regions[0].fronts.some(f=>f.pressure>1))
  const resumed=reconstruct(JSON.parse(JSON.stringify(s)),s.time).body
  assert.deepEqual(s.regions,resumed.regions)
  assert.deepEqual(s.orders,resumed.orders)
})
test('line forms across the field, pursue returns responders to moving fronts',()=>{
  const s=pair(),ids=s.orders.slice(0,2).map(o=>o.id)
  command(s,'tactic',0,{kind:'line',ids})
  progress(s,5)
  assert.equal(s.orders[0].xy[1],-1.1)
  assert.ok(s.orders[0].xy[0]<s.orders[1].xy[0])
  command(s,'tactic',0,{kind:'hunt',ids})
  progress(s,10)
  assert.ok(s.orders[0].contact>=0)
})
