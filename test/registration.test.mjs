import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {T} from '../graphics.js'
import {unpack,localWindow} from '../anatomical-world.js'
import {airwayAnchors} from '../airways.js'
import {surfaceIndex} from '../surface-index.js'
import {sectionPoint} from '../histology.js'
import {places,paths,branches} from '../geography.js'
import {tissueTile} from '../microstructure.js'

const data=readFileSync(new URL('../assets/systems.bin',import.meta.url))
const atlas=unpack(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength))
const surface=atlas.find(m=>m.name==='surface')
const skin=surfaceIndex(surface)

test('projected skin contains landmarks, sections and transport centerlines',()=>{
  const points=[...places,...places.slice(0,9).map((_,i)=>sectionPoint(i)),...[...paths,...branches].flatMap(p=>p.points)]
  for(const p of points)assert.ok(skin.contains(...p),p.join(','))
  for(const q of [[40,100],[-88,0],[79,-169],[0,135]]){
    assert.ok(!skin.contains(...q))
    const p=skin.constrain(q)
    assert.ok(skin.contains(...p))
    assert.deepEqual(skin.constrain(p),p)
  }
})

test('changing the close camera window preserves atlas positions and restores original indices',()=>{
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(surface.pos,3))
  g.setIndex(new T.BufferAttribute(surface.indices,1))
  const clip=localWindow(g)
  clip(places[0],17,1.5)
  assert.ok(g.drawRange.count>0 && g.drawRange.count<surface.indices.length)
  assert.equal(g.drawRange.count%3,0)
  const included=new Set(g.index.array.slice(0,g.drawRange.count))
  for(let k=0;k<surface.pos.length;k+=3){
    if(Math.abs(surface.pos[k]+54)<13 && Math.abs(surface.pos[k+2]+28)<13)assert.ok(included.has(k/3))
  }
  clip(places[4],120,1)
  assert.deepEqual(g.index.array,surface.indices)
  assert.equal(g.drawRange.count,surface.indices.length)
  g.dispose()
})

test('air sacs on both sides are attached to the original airway coordinates',()=>{
  const {pos}=atlas.find(m=>m.name==='airway')
  const anchors=airwayAnchors(pos)
  for(const side of [-1,1])assert.ok(anchors.filter(([x])=>x*side>0).length>=10)
  for(const [x,z] of anchors){
    assert.ok(skin.contains(x,z))
    assert.ok(pos.some((v,i)=>i%3===0 && v===x && pos[i+2]===z))
  }
})

test('close detail remains stable when the same patch is revisited',()=>{
  for(const [x,z] of [[-5,-3],[0,-2],[-2,-8],[0,-14]]){
    const g=tissueTile(x,z,skin),copy=tissueTile(x,z,skin)
    assert.deepEqual(g.attributes.position.array,copy.attributes.position.array)
    assert.ok(g.index.count>0)
    assert.ok(g.index.array.every(n=>n<g.attributes.position.count))
    assert.ok(g.attributes.normal.array.every(Number.isFinite))
    g.dispose();copy.dispose()
  }
  assert.equal(tissueTile(6,-14,skin).index.count,0)
})
