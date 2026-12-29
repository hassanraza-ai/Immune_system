import { test } from 'node:test'
import assert from 'node:assert/strict'
import { create, advance, deploy, expose } from '../simulation.js'
import { runClock,quiet } from '../pace.js'

test('accelerated time yields on the first active minute even from a fractional frame',()=>{
  const s=create(4),start=s.time
  assert.ok(quiet(s))
  runClock(s,.13,true)
  assert.equal(s.time,start+2)
  runClock(s,60,true)
  assert.ok(!quiet(s))
  assert.ok(s.time<start+1200)
  const now=s.time
  runClock(s,2,true)
  assert.equal(s.time,now+2)
})
test('a large sterile wound summons a cleanup patrol and manual orders keep normal time',()=>{
  const s=create(3,false)
  deploy(s,4,0)
  assert.ok(!quiet(s))
  expose(s,0,null,'Scratch',30)
  advance(s,1)
  assert.ok(s.orders.some(o=>o.auto&&o.to===0&&o.type===1))
})
