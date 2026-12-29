import { test } from 'node:test'
import assert from 'node:assert/strict'
import { create, expose, advance } from '../simulation.js'
import { highlight, allowFocus, arrivalShot, spatialCue } from '../director.js'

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

test('a watched arrival or idle wave can slow time, busy players retain control',()=>{
  const prefs={cinematic:true,motion:true},event={type:'arrival',count:1,at:4}
  const state={before:22,follow:{to:4,arrive:23},view:'vessel'}
  assert.ok(arrivalShot(event,prefs,state))
  assert.ok(!arrivalShot(event,prefs,{...state,busy:true}))
  assert.ok(!arrivalShot(event,prefs,{...state,reduced:true}))
  assert.ok(!arrivalShot(event,{...prefs,cinematic:false},state))
  const idle={view:'map',zoom:1,idle:12}
  assert.ok(!arrivalShot(event,prefs,idle))
  assert.ok(arrivalShot({...event,count:2},prefs,idle))
})
test('strike and pocket cues are local to real impacts and clearance',()=>{
  const s=create(33,false)
  s.regions[0].key='staph'
  s.orders.push({to:0,contact:0,arrive:100,xy:[-2,1],type:1})
  assert.equal(spatialCue(s,4,359),null)
  assert.deepEqual(spatialCue(s,0,359),{name:'engulf',pan:-.5})
  s.regions[0].lastBreachClosed=s.time
  assert.equal(spatialCue(s,0,359).name,'clearPocket')
})
