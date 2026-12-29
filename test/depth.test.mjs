import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { initialDepth,emphasis,toWorld,strata } from '../depth.js'
import { unpack,lung } from '../anatomical-world.js'
import { sections,sectionPoint,opening,histology } from '../histology.js'
import { T,dispose } from '../graphics.js'
import { create } from '../simulation.js'
import { places,closest,margin } from '../geography.js'

test('the shipped body contains twelve well-formed meshes in map coordinates',()=>{
  const data=readFileSync(new URL('../assets/systems.bin',import.meta.url))
  const raw=data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength)
  const meshes=unpack(raw)
  assert.equal(meshes.length,12)
  for(const {name,pos,indices} of meshes){
    assert.ok(indices.every(j=>j<pos.length/3),name)
    assert.ok(pos.every(Number.isFinite))
    if(name==='surface')for(let i=0;i<pos.length;i+=3){
      assert.ok(Math.abs(pos[i])<89)
      assert.ok(pos[i+2]>-188 && pos[i+2]<182)
    }
  }
  assert.throws(()=>unpack(raw.slice(0,-4)))
  const [x,y,z]=toWorld([.033,1.29,.027])
  assert.ok(y>0)
  assert.equal(closest([x,z]),9)
})
test('the two lung surfaces have different outlines and face outwards',()=>{
  const left=lung(1),right=lung(-1)
  for(const [g,sign] of [[left,1],[right,-1]]){
    g.computeBoundingBox()
    assert.ok(g.boundingBox.min.z<places[4][1] && g.boundingBox.max.z>places[4][1])
    assert.ok(g.getAttribute('normal').getX(22*48)*sign>0)
    assert.ok(g.getAttribute('crease').array.some(v=>v>.9))
  }
  const edge=33*48+24
  assert.ok(left.attributes.position.getX(edge)>Math.abs(right.attributes.position.getX(edge))+4)
})
test('all nine sections can be peeled, hidden, repaired and released without changing biology',()=>{
  const s=create(24,false),before=structuredClone(s)
  const root=new T.Group(),update=histology(root)
  const d=initialDepth(),snapshot=structuredClone(d)
  assert.equal(sections.length,9)
  assert.equal(d.amounts.length,strata.length)
  for(let i=0;i<9;i++){
    const p=sectionPoint(i)
    assert.ok(margin(...p)>0)
    assert.equal(closest(p),i)
    for(const peel of [0,.5,1])update(p,10,peel,s,{peel,blend:0,amount:emphasis(d,i)})
    assert.ok(root.children.some(g=>g.visible))
    update(p,200,1,s,{peel:1,blend:1,amount:d.amounts})
    assert.equal(root.children.length,0)
  }
  assert.equal(opening(0),0)
  assert.ok(opening(32)>opening(8))
  assert.deepEqual(d,snapshot)
  assert.deepEqual(s,before)
  dispose(root)
})
