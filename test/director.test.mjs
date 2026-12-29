import { test } from 'node:test'
import assert from 'node:assert/strict'
import { create, expose, advance } from '../simulation.js'
import { highlight, allowFocus } from '../director.js'

test('priority and regional focus include recovery and quiet minutes',()=>{
  const s=create(11,false)
  assert.equal(highlight(s,s.time-1,0),null)
  s.regions[4].load=65
  s.alert=4
  s.orders.push({arrive:s.time-1,to:0,id:7},{arrive:s.time,to:0,id:8})
  const emergency=highlight(s,s.time-2,1)
  assert.equal(emergency.at,4)
  assert.equal(emergency.type,'critical')
  s.alert=2
  assert.equal(highlight(s,s.time-2,4).type,'recovery')
  assert.equal(highlight(s,s.time-2,2).text,'2 groups arrived')
  assert.equal(highlight(s,s.time,2),null)
})
test('cinematic reframing requires an idle unzoomed map with motion enabled',()=>{
  const e={type:'critical'},prefs={motion:true,cinematic:true}
  const ready={idle:12,busy:false,view:'map',zoom:1}
  assert.ok(allowFocus(e,prefs,ready))
  for(const patch of [{busy:true},{view:'tissue'},{view:'life'},{zoom:3},{idle:7},{reduced:true}])
    assert.ok(!allowFocus(e,prefs,{...ready,...patch}))
  assert.ok(!allowFocus(e,{...prefs,cinematic:false},ready))
  assert.ok(!allowFocus(e,{...prefs,motion:false},ready))
})
test('sampling highlights at different speeds leaves the same body and evidence',()=>{
  const s=create(322,false)
  expose(s,4,'flu','A disturbance')
  const copy=structuredClone(s)
  advance(copy,180)
  const events=[]
  for(let i=0;i<30;i++) {
    const last=s.time,alert=s.alert
    advance(s,6)
    events.push(highlight(s,last,alert)?.type)
  }
  assert.ok(events.includes('discovery'))
  assert.deepEqual(s,copy)
})
