import { test } from 'node:test'
import assert from 'node:assert/strict'
import { create, expose } from '../simulation.js'
import { command, progress, reconstruct } from '../chronicle.js'
import { position, fatigue } from '../commanders.js'
import { trip } from '../routes.js'

function conflict(){
  const s=create(81,false)
  s.next=9999
  s.routine='sleep'
  for(const [i,key] of [[0,'staph'],[4,'pneumo']]){
    expose(s,i,key,'Exposure')
    Object.assign(s.regions[i],{load:75,latent:0,mild:false})
  }
  command(s,'send',0,0)
  progress(s,32)
  return s
}

test('transferring a scarce cohort costs time, weakens its old front and helps the lung',()=>{
  const s=conflict()
  const base=structuredClone(s), group=s.orders[0], until=group.until
  assert.equal(command(s,'tactic',0,{kind:'route',ids:[group.id],to:4}),'')
  assert.equal(s.energy,base.energy-4)
  assert.equal(group.origin,0)
  assert.equal(trip(group,s.time).path,0)
  assert.ok(group.arrive>s.time && group.until===until)
  assert.equal(s.orders.filter(o=>o.id===group.id).length,1)
  progress(base,94)
  progress(s,94)
  assert.ok(s.regions[0].load>base.regions[0].load)
  assert.ok(s.regions[4].load<base.regions[4].load)
  assert.deepEqual(reconstruct(s,s.time).body.orders,s.orders)
})

test('protection and containment have distinct costs and outcomes',()=>{
  const s=conflict()
  const rest=structuredClone(s)
  command(s,'tactic',4,{kind:'stance',mode:1})
  command(rest,'tactic',4,{kind:'stance',mode:2})
  progress(s,40)
  progress(rest,40)
  assert.ok(s.regions[4].load<rest.regions[4].load)
  assert.ok(rest.regions[4].damage<s.regions[4].damage)
  assert.ok(s.energy<rest.energy)
})

test('move paths are replayable, fatigue gates orders, withdrawal and rally are finite',()=>{
  const s=conflict()
  const id=s.orders[0].id
  const act=(kind,extra={})=>command(s,'tactic',0,{kind,ids:[id],...extra})
  const before=JSON.stringify(s)
  assert.ok(act('move',{points:[[10,5]]}))
  assert.ok(act('route',{to:14}))
  assert.ok(act('surround'))
  assert.equal(JSON.stringify(s),before)
  assert.equal(act('move',{points:[[1,2],[0,-2]]}),'')
  progress(s,6)
  assert.deepEqual(position(s.orders[0],s.time),[0,-2])
  assert.deepEqual(reconstruct(s,s.time).body.orders,s.orders)
  s.orders[0].strain=90
  assert.ok(fatigue(s.orders[0],s.time)>=85)
  assert.ok(act('hold'))
  assert.equal(act('withdraw'),'')
  assert.ok(!s.orders.some(o=>o.id===id))
  assert.equal(act('rally'),'')
  assert.ok(act('rally'))
})

test('shielding sacrifices clearance, encirclement coordinates both fighters and replays',()=>{
  const s=conflict()
  command(s,'send',0,1)
  progress(s,48)
  const ids=s.orders.filter(o=>o.to===0&&!o.auto).map(o=>o.id)
  const other=structuredClone(s)
  assert.equal(command(s,'tactic',0,{kind:'surround',ids}),'')
  assert.equal(command(other,'tactic',0,{kind:'guard',ids}),'')
  progress(s,36)
  progress(other,36)
  assert.ok(s.regions[0].load<other.regions[0].load)
  assert.ok(other.regions[0].damage<s.regions[0].damage)
  const replay=reconstruct(JSON.parse(JSON.stringify(s)),s.time).body
  assert.deepEqual(replay.regions,s.regions)
  assert.deepEqual(replay.orders,s.orders)
})
