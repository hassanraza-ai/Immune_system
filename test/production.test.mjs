import { test } from 'node:test'
import assert from 'node:assert/strict'
import { create, advance, expose } from '../simulation.js'
import { command, progress, reconstruct } from '../chronicle.js'
import { production } from '../reserves.js'
import { remember, recall } from '../adaptive.js'

test('production priority redistributes throughput, completes in order and replays',()=>{
  const s=create(7,false)
  s.pools=[71,30,40,30]
  const sum=xs=>xs.reduce((a,b)=>a+b,0)
  const before=production(s)
  command(s,'queue',12,0)
  command(s,'queue',13,2)
  const after=production(s)
  assert.ok(after[0]>before[0] && after[1]<before[1])
  assert.ok(Math.abs(sum(before)-sum(after))<1e-8)
  progress(s,20)
  const replay=reconstruct(s,s.time).body
  assert.deepEqual(replay.queue,s.queue)
  assert.deepEqual(replay.pools,s.pools)
  progress(s,190)
  assert.equal(s.queue[0].type,2)
  assert.equal(s.pools[0]>=95,true)
  assert.equal(command(s,'queue',12,-1),'')
  assert.equal(s.queue.length,0)
})

test('lineage memory wanes independently and repeated recognition lasts longer',()=>{
  const s=create(7,false)
  remember(s,'flu')
  const first=s.recall.flu.bUntil
  s.time=first
  assert.deepEqual(recall(s,'flu'),{b:false,t:true})
  assert.deepEqual(recall(s,'staph'),{b:false,t:false})
  remember(s,'flu')
  assert.ok(s.recall.flu.bUntil-s.time>30*1440)
})

test('only mucosal sites produce local IgA and matched viral targets activate cytotoxic cells',()=>{
  const s=create(1,false)
  for (const [i,key] of [[1,'rhino'],[0,'staph']]) {
    expose(s,i,key,'Test')
    Object.assign(s.regions[i],{prime:0,latent:0,load:75})
  }
  advance(s,80)
  const [skin,nose]=s.regions.map(r=>r.adaptive)
  assert.ok(nose.iga>0 && nose.igg>0 && nose.igm>0 && nose.cytotoxic>0)
  assert.ok(skin.complement>0)
  assert.equal(skin.iga,0)
  assert.equal(skin.cytotoxic,0)
})
