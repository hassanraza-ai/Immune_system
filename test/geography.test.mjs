import { test } from 'node:test'
import assert from 'node:assert/strict'
import { places,paths,closest,along,margin,worldPoint,localPoint,toMini,fromMini,orderPoint,distance,tileKey } from '../geography.js'
import { create } from '../simulation.js'
import { command,progress,reconstruct } from '../chronicle.js'

test('every vessel stays on connected ground between heart and tissue',()=>{
  for (const [i,path] of paths.entries()) {
    assert.deepEqual(along(path,0),places[9])
    assert.deepEqual(along(path,1),worldPoint(i,[0,3.5]))
    assert.equal(closest(places[i]),i)
    for(const p of path.points){
      assert.ok(margin(...p)>0)
      assert.ok(distance(fromMini(toMini(p)),p)<1e-8)
    }
    assert.deepEqual(localPoint(i,worldPoint(i,[3,-5])),[3,-5])
  }
  assert.notEqual(tileKey([-.1,-2]),tileKey([.1,-2]))
})
test('a transfer starts at its actual position and flows continuously to a new tissue',()=>{
  const s=create(91,false)
  command(s,'send',4,0)
  progress(s,35)
  const o=s.orders[0],before=orderPoint(o,s.time)
  assert.equal(command(s,'tactic',4,{kind:'route',to:6,ids:[o.id]}),'')
  assert.deepEqual(orderPoint(o,s.time),before)
  for(let t=s.time;t<o.arrive;t+=.05)assert.ok(distance(orderPoint(o,t),orderPoint(o,t+.05))<1)
  progress(s,o.arrive-s.time+3)
  assert.deepEqual(orderPoint(o,s.time),worldPoint(6,o.xy))
  assert.deepEqual(reconstruct(s,s.time).body.orders,s.orders)
})
