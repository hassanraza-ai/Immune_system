import { test } from 'node:test'
import assert from 'node:assert/strict'
import { create,advance } from '../simulation.js'
import { chooseActivity } from '../community.js'
import { storyStep,storyReport } from '../story.js'

test('hospital visits, club absence and a family invitation survive discharge and resume',()=>{
  const s=create(41,false)
  s.time=550
  s.routine='sport'
  s.next=850
  advance(s,2)
  s.body=18
  advance(s,1)
  assert.ok(s.inCare && s.story.visitUntil>s.time)
  assert.equal(s.story.admissions,1)
  assert.equal(s.story.missed,1)
  const resumed=JSON.parse(JSON.stringify(s))
  resumed.body=95
  advance(resumed,90)
  assert.equal(resumed.inCare,false)
  assert.equal(resumed.story.invited,'family')
  assert.equal(chooseActivity(resumed,'read',()=>{}),'family')
  resumed.routine='family'
  storyStep(resumed)
  assert.equal(resumed.story.invited,null)
  assert.match(storyReport(resumed),/Dinner together/)
})
test('close friends open club days without forcing an exposure',()=>{
  const s=create(42,false)
  s.contacts.friend=57
  storyStep(s)
  assert.ok(s.story.club)
  assert.ok(Array.from({length:60},()=>chooseActivity(s,'meet',()=>{})).includes('sport'))
  assert.ok(s.regions.every(r=>!r.key))
})
