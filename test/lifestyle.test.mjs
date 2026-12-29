import { test } from 'node:test'
import assert from 'node:assert/strict'
import { create, deploy, advance } from '../simulation.js'
import { age, lifeReport, dailyRhythm, restoreLife } from '../lifestyle.js'

test('legacy saves start recording life without changing their body or clock', () => {
  const s = create(1,false)
  delete s.period
  delete s.profile
  delete s.archive
  s.body = 70
  restoreLife(s)
  assert.equal(s.profile,0)
  assert.equal(s.period.start,360)
  assert.equal(s.body,70)
  assert.equal(s.time,360)
  assert.match(lifeReport(s), /Pinewater/)
})

test('autonomous schedules differ and survive saving during the day', () => {
  const trail = create(14,false,1)
  const social = create(14,false,2)
  advance(trail,500)
  const resumed = JSON.parse(JSON.stringify(trail))
  advance(trail,2380)
  advance(resumed,2380)
  advance(social,2880)
  assert.deepEqual(trail,resumed)
  assert.ok(trail.period.training > 0)
  assert.equal(social.period.training,0)
  assert.ok(social.lastNight > 0)
  assert.ok(trail.period.sleep > 0 && social.period.sleep > 0)
  assert.match(lifeReport(social), /Community hub/)
})

test('at home with the same health the trail schedule turns in earlier',()=>{
  const trail=create(14,false,1),social=create(14,false,2)
  for(const s of [trail,social]){
    s.time=1349
    s.next=1350
    s.from=s.to=6
    advance(s,1)
  }
  assert.equal(trail.routine,'sleep')
  assert.notEqual(social.routine,'sleep')
})

test('exertion draws on fluids and energy, sleep lowers stress', () => {
  const s = create(3,false,1)
  s.routine = 'train'
  const { water, energy } = s
  dailyRhythm(s)
  assert.ok(s.water < water && s.energy < energy)
  const stress = s.stress
  s.routine = 'sleep'
  dailyRhythm(s)
  assert.ok(s.stress < stress)
  assert.ok(s.sleepQuality <= 100 && s.sleepQuality > 0)
})

test('periods count successful deployments and archive at most 36 summaries', () => {
  const s = create(5,false)
  deploy(s,0,0)
  s.energy = 0
  deploy(s,0,0)
  assert.equal(s.period.orders,1)
  advance(s,30*1440)
  assert.equal(s.archive[0].orders,1)
  assert.equal(s.period.minutes,0)
  assert.equal(s.archive[0].end,s.period.start)
  assert.match(lifeReport(s), /Earlier periods/)
  for(let i=0;i<36;i++) {
    s.period.minutes = 30*1440-1
    dailyRhythm(s)
  }
  assert.equal(s.archive.length,36)
  assert.equal(s.archive[0].orders,0)
  s.time = 365*1440-1
  assert.equal(age(s),26)
  advance(s,1)
  assert.equal(age(s),27)
})
