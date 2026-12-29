import { test } from 'node:test'
import assert from 'node:assert/strict'
import { create, expose, condition, unavailable } from '../simulation.js'
import { command, reconstruct, progress } from '../chronicle.js'
import { known, observed } from '../scouting.js'
import { remember } from '../adaptive.js'
import { validLens } from '../lenses.js'
import { orderWork } from '../routes.js'

function sample(memory=false) {
  const s=create(822,false)
  if(memory) remember(s,'rhino')
  expose(s,1,'rhino','Particles arrive.')
  Object.assign(s.regions[1],{load:48,latent:0,mild:false})
  return s
}
test('the live feed, name, lens and replay reveal only current evidence',()=>{
  const s=sample(), r=s.regions[1]
  const start=s.time
  assert.equal(condition(r),'Unknown disturbance')
  assert.equal(validLens(r,'pathogen','rhino'),false)
  assert.equal(orderWork({type:0,arrive:0},r,s.time),'Investigating')
  progress(s,18)
  assert.equal(condition(r),'Viral activity')
  assert.ok(!JSON.stringify(s.log).includes('Rhinovirus'))
  progress(s,42)
  assert.equal(observed(r),'Rhinovirus')
  assert.ok(validLens(r,'pathogen','rhino'))
  assert.equal(unavailable(s,1,3),'Awaiting recognition')
  const past=reconstruct(s,start+17).body
  assert.equal(known(past.regions[1]),false)
  assert.ok(!JSON.stringify(past.log).includes('Rhinovirus'))
})
test('surveillance spends energy, memory skips investigation, legacy contacts stay visible',()=>{
  const a=sample(),b=sample(),c=sample(true)
  command(b,'directive',1,1)
  progress(b,20)
  progress(a,20)
  assert.ok(b.energy<a.energy)
  assert.equal(known(a.regions[1]),false)
  assert.ok(known(b.regions[1]))
  assert.ok(known(c.regions[1]))
  assert.ok(c.regions[1].prime>0)
  delete a.regions[1].evidence
  assert.ok(known(a.regions[1]))
})
test('an early clearance ends investigation without revealing an identity',()=>{
  const s=sample()
  s.regions[1].load=.01
  progress(s,1)
  assert.equal(s.regions[1].key,null)
  assert.equal(s.regions[1].evidence,undefined)
  assert.ok(!JSON.stringify(s.log).includes('Rhinovirus'))
})
