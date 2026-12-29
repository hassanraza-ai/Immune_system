import { test } from 'node:test'
import assert from 'node:assert/strict'
import { create,advance } from '../simulation.js'
import { age,lifeReport } from '../lifestyle.js'
import { progress,reconstruct } from '../chronicle.js'
import { production } from '../reserves.js'
import { year,stage,routineFor,repairRate,stature } from '../lifetime.js'

test('childhood, school, birthdays and an adult career stay within one timeline',()=>{
  const s=create(22,false,3)
  assert.equal(age(s),10)
  assert.equal(stage(s),'Childhood')
  assert.equal(routineFor(s,'work'),'school')
  const h=stature(s)
  s.time=8*year-1
  s.next=s.time+10
  assert.equal(stage(s),'Adolescence')
  progress(s,2)
  assert.equal(age(s),18)
  assert.equal(routineFor(s,'work'),'work')
  assert.ok(stature(s)>h)
  assert.match(lifeReport(s),/turns 18/)
  assert.deepEqual(reconstruct(s,s.time).body.story,s.story)
})
test('a healed deep injury persists on reload and slows repair without creating new infections',()=>{
  let s=create(2,false)
  s.regions[0].damage=20
  advance(s,1)
  s.regions[0].damage=1
  advance(s,1)
  s=JSON.parse(JSON.stringify(s))
  const r=s.regions[0]
  assert.equal(r.injuries,1)
  assert.ok(repairRate(s,r)<repairRate(s,s.regions[1]))
  advance(s,10)
  assert.equal(r.injuries,1)
  assert.equal(r.key,null)
})
test('later life changes reserve turnover and repair while old slots keep age 26',()=>{
  const s=create(89,false)
  assert.equal(age(s),26)
  s.pools.fill(0)
  const rates=production(s)
  s.time+=45*year
  assert.equal(stage(s),'Later life')
  assert.ok(production(s).every((v,i)=>v<rates[i]))
  assert.ok(repairRate(s,{})<1)
})
