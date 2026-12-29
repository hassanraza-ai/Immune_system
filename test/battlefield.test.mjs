import {test} from 'node:test'
import assert from 'node:assert/strict'
import {create,expose} from '../simulation.js'
import {command,progress,reconstruct} from '../chronicle.js'
import {position} from '../commanders.js'
import {woundPhase} from '../encounters.js'

function scene(wound=30,key='staph'){
  const s=create(5127,false)
  s.routine='sleep'
  s.next=3000
  expose(s,0,key,'Fall',wound)
  if(key)Object.assign(s.regions[0],{age:120,latent:0,mild:false,load:85,evidence:60})
  s.orders=[0,1].map((type,j)=>({id:j+1,type,to:0,depart:300,arrive:355,until:900,xy:[j,0]}))
  progress(s,6)
  return s
}
const act=(s,kind,points,ids=[1,2],phase)=>command(s,'tactic',0,{kind,points,ids,phase})
function same(s){
  const t=reconstruct(JSON.parse(JSON.stringify(s)),s.time).body
  for(const k of ['regions','orders','energy','recovery','defenses'])assert.deepEqual(t[k],s[k])
}

test('formation endpoints, repeating patrols, invalid strokes and interruption',()=>{
  const s=scene()
  assert.match(act(s,'rank',[[0,0],[1,0]],[1]),/two/)
  assert.ok(act(s,'circuit',[[2,2]]))
  assert.ok(act(s,'circuit',[[0,0],[Infinity,1]]))
  assert.equal(act(s,'rank',[[-3,-2],[3,0]]),'')
  progress(s,15)
  assert.deepEqual(s.orders.slice(0,2).map(o=>o.xy),[[-3,-2],[3,0]])
  assert.equal(act(s,'circuit',[[-3,-2],[1.2,-2]],[1]),'')
  progress(s,3)
  const o=s.orders[0]
  assert.ok(Math.abs(position(o,s.time+10)[0]-o.xy[0])<1e-6)
  const here=o.xy
  act(s,'move',[[4,-1]],[1])
  assert.deepEqual(o.course[0],here)
  progress(s,4)
  same(s)
})
test('sweep allocates groups, intercept follows pocket identity and film responds to contact',()=>{
  const s=scene()
  const r=s.regions[0]
  assert.equal(act(s,'sweep'),'')
  progress(s,20)
  assert.notEqual(s.orders[0].slot,s.orders[1].slot)
  assert.ok(r.fronts.length>1)
  assert.ok(act(s,'pin',null,[2],-52))
  const phase=r.fronts.at(-1).phase
  assert.equal(act(s,'pin',null,[2],phase),'')
  progress(s,6)
  assert.equal(s.orders[1].focus,phase)
  same(s)
  const b=scene(0)
  b.orders=[]
  progress(b,56)
  const f=b.regions[0].fronts.find(a=>a.film>.3)
  assert.ok(f)
  const before=f.film
  b.orders=[{id:8,to:0,type:1,arrive:b.time,depart:b.time-22,until:b.time+390,xy:f.p}]
  act(b,'pin',null,[8],f.phase)
  progress(b,10)
  assert.ok(f.film<before)
})
test('surge leaves a cost, keeps formation and cannot be spammed',()=>{
  const s=scene()
  act(s,'hunt')
  const rest=structuredClone(s)
  assert.equal(act(s,'surge'),'')
  assert.equal(s.orders[0].tactic,'hunt')
  assert.match(act(s,'surge'),/Recover/)
  progress(s,17);progress(rest,17)
  assert.ok(s.regions[0].load<rest.regions[0].load)
  assert.ok(s.recovery<rest.recovery)
  assert.ok(s.regions[0].inflammation>rest.regions[0].inflammation)
  same(s)
})
test('a sustained wound, mending, scar history, offscreen pressure and save continuity',()=>{
  const s=scene(44,null),other=structuredClone(s)
  assert.equal(woundPhase(s.regions[0]),'Bleeding')
  assert.equal(act(s,'mend'),'')
  progress(s,30);progress(other,30)
  assert.ok(s.regions[0].wound<other.regions[0].wound)
  assert.equal(woundPhase(s.regions[0]),'Clot forming')
  same(s)
  expose(s,4,'flu','Second site')
  delete s.tape
  const saved=JSON.parse(JSON.stringify(s))
  progress(s,1200)
  for(let i=0;i<120;i++)progress(saved,10)
  assert.deepEqual(saved,s)
  assert.ok(s.defenses.some(a=>a.site===0&&a.opening===44))
  assert.ok(s.regions[0].scar>0)
  assert.ok(s.defenses.length<=24)
})

test('legacy in-progress wounds acquire a local record and visits stay bounded',()=>{
  const s=scene(19,null)
  const r=s.regions[0]
  delete r.incident
  delete s.tape
  s.defenses=Array.from({length:24},(_,i)=>({site:4,at:200-i,until:280-i}))
  progress(s,1)
  assert.ok(r.incident.opening>0)
  progress(s,180)
  assert.equal(s.defenses.length,24)
  assert.equal(s.defenses[0].site,0)
  assert.ok(s.defenses[0].until>s.defenses[0].at)
  same(s)
})
