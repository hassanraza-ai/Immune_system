import { test } from 'node:test'
import assert from 'node:assert/strict'
import { posture, symptoms } from '../care.js'
import { advance, create, expose, deploy } from '../simulation.js'
import { orderWork, trip } from '../routes.js'

test('over seven autonomous days the same host supplies symptoms and external poses',()=>{
  const s=create(90,false)
  let movingInjury=false
  expose(s,7,null,'A scrape',34)
  for(let minute=0;minute<7*1440;minute+=5) {
    const before=s.seed
    const pose=posture(s)
    const symptomsNow=symptoms(s)
    assert.equal(s.seed,before)
    assert.equal(pose.limp>.28,symptomsNow.includes('Sore leg'))
    assert.equal(pose.protect>.28,symptomsNow.includes('Sore arm'))
    assert.equal(pose.breath>0,s.oxygen<75)
    assert.equal(pose.tired>0,s.recovery<34)
    assert.equal(!!s.inCare,symptomsNow.includes('Under urgent care'))
    if(pose.limp && s.routine==='walk')movingInjury=true
    advance(s,5)
  }
  assert.ok(movingInjury)
})

test('follow one neutrophil cohort from launch through retirement and cleanup',()=>{
  const s=create(1,false)
  s.routine='sleep'
  s.next=10000
  expose(s,0,'staph','Cut',38)
  Object.assign(s.regions[0],{latent:0,load:70,mild:false})
  deploy(s,0,0)
  deploy(s,0,1)
  const [first,second]=s.orders
  assert.equal(trip(first,s.time).phase,'To heart')
  advance(s,first.arrive-s.time-1)
  assert.equal(trip(first,s.time).phase,'To tissue')
  advance(s,1)
  assert.equal(trip(first,s.time).phase,'On site')
  assert.equal(orderWork(first,s.regions[0],s.time),'Investigating')
  advance(s,second.arrive-s.time)
  assert.equal(orderWork(second,s.regions[0],s.time),'Clearing debris')
  advance(s,60-s.regions[0].age)
  assert.equal(orderWork(first,s.regions[0],s.time),'Engulfing bacteria')
  advance(s,first.until-s.time)
  assert.equal(trip(first,s.time).phase,'Retired')
  assert.ok(!s.orders.includes(first) && s.orders.includes(second))
})
