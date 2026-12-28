import { test } from 'node:test'
import assert from 'node:assert/strict'
import { create, advance, direct, expose, condition, deploy } from '../simulation.js'
import { immuneReadout } from '../network.js'
import { weather } from '../climate.js'

function quiet() {
  const s = create(90,false)
  s.routine='sleep'
  s.next=5000
  s.energy=50
  return s
}
test('surveillance speeds recognition but uses energy and amplifies inflammation',()=>{
  const s=quiet()
  expose(s,1,'rhino','Exposure')
  Object.assign(s.regions[1], {load:30, latent:0, mild:false})
  const other=structuredClone(s)
  direct(s,1,1)
  for (const host of [s,other]) advance(host,70)
  assert.ok(s.regions[1].nk > other.regions[1].nk)
  assert.ok(s.regions[1].prime < other.regions[1].prime)
  assert.ok(s.regions[1].inflammation > other.regions[1].inflammation)
  assert.ok(s.energy < other.energy)
})
test('pollen creates a local reaction without infection, fever or matching antibodies',()=>{
  const s=quiet()
  s.regions[3].pollen=62
  const other=structuredClone(s)
  direct(s,3,3)
  for(const host of [s,other]) advance(host,90)
  const eye=s.regions[3]
  assert.equal(condition(eye),'Pollen reaction')
  assert.ok(eye.inflammation < other.regions[3].inflammation)
  assert.equal(eye.load,0)
  assert.ok(other.temp<37.2)
  assert.equal(deploy(s,3,2),'Awaiting recognition')
  assert.ok(immuneReadout(s,3).some(([name])=>name==='Mast cells'))
  advance(s,1000)
  assert.equal(condition(eye),'Healthy')
})
test('repair spends nutrients to seal an injury more quickly',()=>{
  const s=quiet()
  expose(s,0,null,'Scratch',36)
  const other=structuredClone(s)
  direct(s,0,2)
  for(const host of [s,other]) advance(host,70)
  assert.ok(s.regions[0].wound<other.regions[0].wound)
  assert.ok(s.nutrition<other.nutrition)
  direct(s,1,1)
  assert.equal(s.directive.site,1)
  direct(s,1,0)
  assert.equal(s.directive,null)
})
test('weather observation does not consume exposure draws',()=>{
  const s=create(9,false)
  const before=structuredClone(s)
  assert.equal(weather(s).season,'Spring')
  assert.deepEqual(s,before)
  s.time+=1440*14
  assert.equal(weather(s).season,'Summer')
})
