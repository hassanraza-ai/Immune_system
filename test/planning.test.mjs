import { test } from 'node:test'
import assert from 'node:assert/strict'
import { create, deploy, advance } from '../simulation.js'
import { progress, reconstruct } from '../chronicle.js'
import { age } from '../lifestyle.js'
import { observeUntil, forecast, previewHTML } from '../planning.js'

test('forecast isolates both copies and detects competition for the last group', () => {
  const s = create(2,false)
  s.regions[1].damage = 15
  s.pools[0] = 26
  progress(s,.25)
  const before = JSON.stringify(s)
  const { trial, baseline, conflicts, immediate } = forecast(s,0,0)
  assert.deepEqual(conflicts,[1])
  assert.equal(immediate.pools[0],2)
  assert.equal(immediate.marrow,s.marrow-16)
  assert.match(previewHTML(s,0,0),/temporarily block/)
  assert.equal(JSON.stringify(s),before)
  deploy(s,0,0)
  advance(s,180)
  assert.deepEqual(trial.regions,s.regions)
  assert.equal(trial.energy,s.energy)
  assert.equal(baseline.period.orders,0)
})

test('blocked options cannot project an illegal order, organ support has no cell cost', () => {
  const s = create(2,false)
  assert.equal(forecast(s,9,0).blocked,'Use organ support')
  assert.equal(forecast(s,0,3).blocked,'Needs infected cells')
  const x = forecast(s,12,4)
  assert.equal(x.order,null)
  assert.deepEqual(x.immediate.pools,s.pools)
  assert.equal(x.immediate.energy,s.energy-12)
})

test('time lapse matches normal steps, limits work, and stops at the first severe minute', () => {
  const s = create(6,false)
  const normal = structuredClone(s)
  const end = s.time + 90
  assert.equal(observeUntil(s,end,32),'')
  assert.equal(s.time,end-58)
  assert.equal(observeUntil(s,end,100),'done')
  progress(normal,90)
  assert.deepEqual(s,normal)
  s.body = 4
  assert.equal(observeUntil(s,end+30,30),'care')
  assert.equal(s.time,end+1)
  assert.equal(observeUntil(s,end+30,30),'care')
  assert.equal(s.time,end+1)
})

test('a recorded year keeps bounded history, valid scores and a replayable final minute', () => {
  const s = create(756,false,1)
  progress(s,365*1440)
  assert.equal(age(s),27)
  assert.equal(s.archive.length,12)
  assert.equal(s.period.minutes,5*1440)
  assert.equal(s.tape.segments.length,8)
  assert.ok(s.history.events.length <= 300)
  assert.ok(s.history.samples.length <= 168)
  for (const k of ['energy','marrow','water','nutrition','stress','recovery','body','immune','oxygen'])
    assert.ok(s[k] >= 0 && s[k] <= 100,k)
  assert.ok(JSON.stringify(s).length < 500000)
  progress(s,15)
  const after = reconstruct(JSON.parse(JSON.stringify(s)),s.time).body
  assert.deepEqual(after.regions,s.regions)
  assert.deepEqual(after.period,s.period)
})
