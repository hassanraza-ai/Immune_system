import { test } from 'node:test'
import assert from 'node:assert/strict'
import { create, advance, direct, condition, expose } from '../simulation.js'
import { communityStep, chooseActivity } from '../community.js'
import { lifeReport } from '../lifestyle.js'

test('social contacts, exertion and dampness accumulate without map coordinates',()=>{
  const s=create(4,false)
  s.next=2000
  s.routine='family'
  advance(s,30)
  assert.ok(s.contacts.family>40)
  s.routine='swim'
  advance(s,45)
  assert.equal(s.period.training,45)
  assert.ok(s.exposure.damp>20)
  assert.match(lifeReport(s),/Connections/)
})
test('a checkup can record delayed flu learning and it survives JSON resume',()=>{
  const s=create(12,false)
  s.time=1440*6+600
  for(let j=0;j<500 && !s.lastVisit;j++) chooseActivity(s,'read',()=>{})
  assert.equal(s.visits.length,1)
  assert.ok(s.learnAt)
  assert.equal(s.memory.flu,undefined)
  const loaded=JSON.parse(JSON.stringify(s))
  loaded.time=loaded.learnAt
  communityStep(loaded,()=>{},()=>{})
  assert.ok(loaded.memory.flu>loaded.time)
  assert.equal(loaded.memory.rhino,undefined)
})
test('sterile inflammation responds to regulation, surveillance supports patrols',()=>{
  const s=create(7,false)
  s.regions[7].flare=52
  s.regions[5].atypical=36
  s.routine='sleep'
  s.next=9000
  const watch=structuredClone(s)
  direct(s,7,3)
  direct(watch,5,1)
  advance(s,90)
  advance(watch,90)
  assert.equal(condition(s.regions[7]),'Autoimmune flare')
  assert.ok(s.regions[7].inflammation<watch.regions[7].inflammation)
  assert.ok(s.regions[5].atypical>watch.regions[5].atypical)
  assert.equal(s.regions[7].key,null)
})
test('fungal and parasitic responses differ from a viral response',()=>{
  const s=create(19,false)
  for(const [i,k] of [[5,'parasite'],[8,'fungus']]){
    expose(s,i,k,'Test')
    Object.assign(s.regions[i],{load:52,latent:0,mild:false})
  }
  advance(s,70)
  assert.equal(condition(s.regions[5]),'Parasitic illness')
  assert.equal(condition(s.regions[8]),'Fungal rash')
  assert.ok(s.regions[5].eosinophils>10)
  assert.equal(s.regions[8].eosinophils,0)
})
