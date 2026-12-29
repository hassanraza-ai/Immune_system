import {test} from 'node:test'
import assert from 'node:assert/strict'
import {startWatch,watchMinute,objective,rank,blocked} from '../watch.js'
import {create,expose,advance} from '../simulation.js'
import {command,progress,reconstruct} from '../chronicle.js'
import {fatigue} from '../commanders.js'
import {trip} from '../routes.js'
import {drift} from '../skirmish.js'

function quiet(){
  const s=create(5127,false)
  s.routine='sleep'
  s.next=3000
  return s
}
function wound(){
  const s=quiet()
  expose(s,0,null,'scratch',30)
  startWatch(s)
  return s
}
test('a watch never creates an infection, alters the host RNG, or reveals a hidden signal',()=>{
  const s=quiet()
  expose(s,1,'rhino','quiet contact')
  const copy=structuredClone(s)
  startWatch(s)
  assert.equal(s.watch.current.kind,'patrol')
  advance(s,18)
  assert.equal(s.watch.current.kind,'identify')
  assert.equal(s.watch.current.site,1)
  assert.ok(!JSON.stringify(s.watch).includes('rhino'))
  advance(s,1800)
  advance(copy,1818)
  const {watch,...body}=s
  assert.deepEqual(body,copy)
  assert.equal(watch.xp,0)
  assert.ok(watch.recent.some(a=>a.outcome==='natural'))
})
test('a patrol needs a group and consecutive minutes. It rotates and can yield to a breach',()=>{
  const s=quiet(),w=startWatch(s),m=w.current
  const i=m.site
  assert.equal(command(s,'send',i,1),'')
  progress(s,s.orders[0].arrive-s.time+5)
  assert.equal(m.hold,6)
  assert.ok(objective(s).ratio>.5)
  s.orders=[]
  progress(s,1)
  assert.equal(m.hold,0)
  assert.equal(command(s,'send',i,1),'')
  progress(s,100)
  assert.equal(w.wins,1)
  assert.notEqual(w.current.site,i)
  s.regions[0].wound=25
  progress(s,1)
  assert.equal(w.current.kind,'breach')
  assert.equal(w.streak,1)
})
test('deadline, rank and reward limits remain bounded through repeated watches',()=>{
  const s=quiet(),w=startWatch(s)
  w.streak=2
  for(let k=0;k<90;k++){
    const m=w.current
    if(k===0)s.time=m.end
    else{
      s.time+=60
      s.orders=[{to:m.site,until:s.time+1,arrive:s.time}]
      m.hold=m.duration-1
    }
    watchMinute(s)
    if(!k){
      assert.equal(w.streak,0)
      assert.equal(w.recent[0].outcome,'missed')
    }
  }
  assert.equal(w.recent.length,12)
  assert.equal(w.best,89)
  assert.equal(w.serial,91)
  assert.ok(rank(w)>20)
  assert.equal(w.charges,3)
  assert.ok(w.current.duration<=45)
})
test('an intervention can win and earn a bonus. Same-minute spending breaks only the bonus',()=>{
  for(const energy of [50,90]){
    const s=wound()
    s.energy=energy
    assert.equal(command(s,'ability',0,'pledge'),'')
    assert.equal(command(s,'send',0,4),'')
    assert.equal(s.watch.current.pledge,energy===90?1:-1)
    progress(s,15)
    assert.equal(s.watch.wins,1)
    assert.equal(s.watch.xp,energy===90?60:40)
    assert.equal(s.watch.charges,2)
    assert.deepEqual(reconstruct(s,s.time).body.watch,s.watch)
  }
})
test('rapid response preserves position, shortens travel and keeps duty duration through replay',()=>{
  const s=wound()
  assert.ok(command(s,'ability',0,'rush'))
  assert.equal(s.watch.charges,1)
  assert.equal(command(s,'send',0,1),'')
  progress(s,8)
  const o=s.orders[0],old=trip(o,s.time),duration=o.until-o.arrive,end=o.arrive
  assert.equal(command(s,'ability',0,'rush'),'')
  assert.deepEqual(trip(o,s.time),old)
  assert.equal(o.until-o.arrive,duration)
  assert.ok(o.arrive<end)
  assert.ok(command(s,'ability',0,'rush'))
  assert.equal(s.watch.charges,0)
  progress(s,85)
  const replay=reconstruct(JSON.parse(JSON.stringify(s)),s.time).body
  assert.deepEqual(replay.orders,s.orders)
  assert.deepEqual(replay.watch,s.watch)
})
test('relief reduces fatigue and local damage for one hour, then expires',()=>{
  const s=quiet()
  expose(s,4,'flu','cough')
  Object.assign(s.regions[4],{load:80,latent:0,evidence:60})
  startWatch(s)
  assert.ok(blocked(s,4,'relief'))
  command(s,'send',4,1)
  progress(s,70)
  const before=fatigue(s.orders[0],s.time),base=structuredClone(s)
  assert.equal(command(s,'ability',4,'relief'),'')
  assert.ok(fatigue(s.orders[0],s.time)<before)
  assert.ok(command(s,'ability',4,'relief'))
  progress(s,61);progress(base,61)
  assert.ok(s.regions[4].relief<s.time)
  assert.ok(s.regions[4].damage<base.regions[4].damage)
  assert.deepEqual(reconstruct(s,s.time).body.regions,s.regions)
})
test('forecast follows the same rotating pocket after a minute step',()=>{
  const s=quiet()
  expose(s,4,'flu','cough')
  Object.assign(s.regions[4],{load:18,latent:0,evidence:60})
  progress(s,5)
  const r=s.regions[4]
  const point=drift(r,r.fronts[0],14)
  progress(s,15)
  assert.deepEqual(r.fronts[0].p,point)
})
test('a persistent threat offers a shield follow-up, and guarding earns credit',()=>{
  const s=quiet()
  expose(s,4,'flu','cough')
  Object.assign(s.regions[4],{load:24,latent:0,evidence:60})
  const w=startWatch(s)
  assert.equal(w.current.kind,'contain')
  s.time=w.current.end
  watchMinute(s)
  assert.equal(w.current.kind,'shield')
  command(s,'send',4,1)
  progress(s,45)
  assert.equal(command(s,'tactic',4,{kind:'guard',ids:[s.orders[0].id]}),'')
  progress(s,21)
  assert.equal(w.recent[0].kind,'shield')
  assert.equal(w.recent[0].outcome,'won')
})
test('an older profile can join a watch and resume through many deadlines',()=>{
  const s=quiet()
  s.tape={rules:13,segments:[{old:true}]}
  startWatch(s)
  progress(s,1440)
  const copy=JSON.parse(JSON.stringify(s))
  progress(s,1440*3)
  for(let i=0;i<3;i++)progress(copy,1440)
  assert.deepEqual(copy.watch,s.watch)
  assert.equal(copy.tape.rules,14)
  assert.deepEqual(reconstruct(copy,copy.time).body.watch,s.watch)
})
