import { test } from 'node:test'
import assert from 'node:assert/strict'
import { create, advance } from '../simulation.js'
import { restoreLife, lifeReport } from '../lifestyle.js'
import { storyStep, caption } from '../story.js'
import { progress, reconstruct } from '../chronicle.js'

test('a workshop shift interrupted by fatigue resumes after rest, including after reload',()=>{
  const s=create(18,false)
  s.time=600
  s.next=602
  s.routine='work'
  s.recovery=20
  progress(s,2)
  assert.equal(s.story.pending,'work')
  assert.equal(s.routine,'rest')
  assert.match(caption(s),/puts off the workshop/)
  assert.equal(s.story.craft,1)
  const resumed=JSON.parse(JSON.stringify(s))
  progress(s,165)
  progress(resumed,165)
  assert.equal(s.story.pending,null)
  assert.ok(s.story.craft>1)
  assert.match(lifeReport(s),/back to the workshop/)
  assert.deepEqual(s.story,resumed.story)
  assert.deepEqual(s.story,reconstruct(s,s.time).body.story)
})
test('the career, family launch and relay follow actual routines and keep a bounded diary',()=>{
  const s=create(51,false)
  s.routine='work'
  for(let n=0;n<1800;n++)storyStep(s)
  assert.equal(s.story.rank,1)
  assert.equal(s.story.stage,3)
  s.routine='family'
  storyStep(s)
  assert.equal(s.story.stage,4)
  s.routine='sport'
  for(let n=0;n<5000;n++)storyStep(s)
  assert.ok(s.story.relays>=20)
  assert.equal(s.story.moments.length,16)
  assert.match(lifeReport(s),/Juniper/)
})
test('a save predating the diary preserves physiology, contacts and age',()=>{
  const s=create(8,false)
  s.time+=365*1440
  s.contacts.friend=61
  delete s.story
  const body=s.body
  restoreLife(s)
  assert.equal(s.contacts.friend,61)
  assert.equal(s.body,body)
  advance(s,1)
  assert.match(lifeReport(s),/Age 27/)
  assert.ok(s.story)
})
