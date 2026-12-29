import { test } from 'node:test'
import assert from 'node:assert/strict'
import { create, expose, advance, deploy, unavailable } from '../simulation.js'
import { resistance } from '../pressure.js'
import { conflict } from '../checks/balance.mjs'
test('one early intervention cannot be spammed throughout a contact',()=>{
  const s=create(33,false)
  expose(s,4,'flu','Contact')
  s.regions[4].latent=480
  assert.equal(deploy(s,4,4),'')
  advance(s,105)
  assert.match(unavailable(s,4,4),/Barrier spent/)
  assert.ok(s.regions[4].load>0)
})
test('classes reward observation, coverage and cleanup differently',()=>{
  const r={fronts:[{pressure:0}],hiddenCells:true,key:'flu',eosinophils:60}
  const hit=(n,m,watch=false)=>resistance(r,n,m,0,0,watch)
  assert.ok(hit(0,1,true).power>hit(0,1).power)
  r.key='staph'
  const pace=hit(1,0).pace
  r.fronts[0].pressure=1
  assert.ok(hit(1,0).pace<pace)
  r.key='fungus'
  r.anchor=.95
  assert.ok(hit(0,1).power>hit(1,0).power)
  r.key='parasite'
  assert.ok(hit(0,1).power>hit(1,0).power)
})
test('the 81 two-front opening rewards flanking over center placement and preserves transfer costs',()=>{
  const ring=conflict('surround'), center=conflict('center')
  const stay=conflict('stay'),swap=conflict('redirect')
  assert.ok(ring.lungs<center.lungs && ring.energy<center.energy)
  assert.ok(swap.arm>stay.arm && swap.lungs<stay.lungs)
})
