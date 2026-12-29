import { test } from 'node:test'
import assert from 'node:assert/strict'
import { create } from '../simulation.js'
import { progress, startRecording } from '../chronicle.js'
import { restoreLife, age } from '../lifestyle.js'
import { restorePools } from '../reserves.js'

test('legacy history survives upgrade and a two-year timeline matches a reloaded copy',()=>{
  const original=create(1133,false,2)
  delete original.contacts
  delete original.queue
  delete original.exposure
  delete original.visits
  original.tape={rules:2,segments:[{old:true}]}
  const readings=structuredClone(original.history)
  restoreLife(original)
  restorePools(original)
  startRecording(original)
  assert.deepEqual(original.history,readings)
  assert.equal(original.tape.segments.length,1)
  assert.ok(original.tape.segments[0].state)
  progress(original,365*1440)
  const resumed=JSON.parse(JSON.stringify(original))
  progress(original,365*1440)
  for(let i=0;i<365;i++) progress(resumed,1440)
  assert.deepEqual(resumed,original)
  assert.equal(age(original),28)
  assert.equal(original.archive.length,24)
  assert.ok(original.visits.length<=16)
  assert.ok(JSON.stringify(original).length<500000)
})
