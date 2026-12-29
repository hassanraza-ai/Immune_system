import {test} from 'node:test'
import assert from 'node:assert/strict'
import {coverage,concealed,report} from '../intel.js'
import {create,expose} from '../simulation.js'
import {progress,command} from '../chronicle.js'
import {known} from '../scouting.js'
import {remember} from '../adaptive.js'

function contact(){
  const s=create(915,false)
  expose(s,4,'flu','Respiratory droplets')
  return s
}
test('limited coverage hides an unconfirmed exposure until evidence accumulates',()=>{
  const s=contact()
  assert.ok(concealed(s,4))
  assert.equal(report(s,4),'')
  progress(s,18)
  assert.equal(report(s,4),'signal')
  assert.equal(known(s.regions[4]),false)
  progress(s,42)
  assert.ok(known(s.regions[4]))
  s.regions[4].latent=0
  assert.equal(report(s,4),'infection')
  s.regions[4].wound=16
  assert.equal(report(s,4),'breach')
  Object.assign(s.regions[4],{key:null,wound:0,load:0,damage:5})
  assert.equal(report(s,4),'repair')
})
test('patrols, lymph support, memory and funded surveillance extend watch',()=>{
  for(const cause of ['patrol','lymph','memory','surveillance']){
    const s=contact()
    const base=coverage(s,4)
    if(cause==='patrol'){
      command(s,'send',4,0)
      assert.equal(coverage(s,4),base)
      s.orders[0].arrive=s.time
    }else if(cause==='lymph')command(s,'send',13,4)
    else if(cause==='memory')remember(s,'flu')
    else command(s,'directive',4,1)
    assert.ok(coverage(s,4)>base,cause)
    assert.equal(report(s,4),'signal',cause)
    if(cause==='surveillance'){
      s.energy=0
      assert.ok(concealed(s,4))
    }
  }
})
test('frequent observation cannot trigger, suppress or alter life events',()=>{
  const watched=contact(),other=contact()
  for(let j=0;j<180;j++){
    for(let i=0;i<15;i++){report(watched,i);coverage(watched,i)}
    progress(watched,10)
    progress(other,10)
  }
  assert.deepEqual(watched,other)
})
