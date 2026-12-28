import { test } from 'node:test'
import assert from 'node:assert/strict'
import { create, expose } from '../simulation.js'
import { progress, command, reconstruct, decisionHTML } from '../chronicle.js'

const state = s => {
  const { history, tape, fraction, ...body } = s
  return body
}

test('same-minute orders, fractional frames, multiple snapshots and reload reproduce the body',()=>{
  let s = create(125, false)
  expose(s,0,'staph','Test injury',34)
  const start=s.time
  progress(s,.75)
  command(s,'priority',0)
  command(s,'directive',0,2)
  command(s,'send',0,1)
  const early=structuredClone(state(s))
  progress(s,391.5)
  s=JSON.parse(JSON.stringify(s))
  command(s,'send',12,4)
  progress(s,37.25)
  const before=JSON.stringify(s)
  assert.deepEqual(state(reconstruct(s,start).body),early)
  assert.deepEqual(state(reconstruct(s,s.time).body),state(s))
  assert.ok(decisionHTML(s).includes('Marrow'))
  assert.equal(JSON.stringify(s),before)
})
test('skipping new orders changes results without modifying the recorded state',()=>{
  const s=create(517,false)
  assert.equal(command(s,'send',0,4),'No open wound')
  command(s,'send',0,1)
  progress(s,9)
  const actual=reconstruct(s,s.time)
  const control=reconstruct(s,s.time,true)
  assert.equal(actual.actions.length,1)
  assert.ok(actual.body.energy<control.body.energy)
  assert.equal(control.body.orders.length,0)
  assert.equal(s.orders.length,1)
})
test('high-frequency changes and long runs remain bounded',()=>{
  const s=create(40,false)
  for(let i=0;i<300;i++)command(s,'priority',i%9)
  progress(s,1440*4)
  assert.equal(s.tape.segments.length,8)
  assert.ok(s.tape.segments.every(part=>part.actions.length<=128&&!part.state.tape&&!part.state.history))
  assert.deepEqual(state(reconstruct(s,s.time).body),state(s))
})
