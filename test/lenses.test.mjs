import { test } from 'node:test'
import assert from 'node:assert/strict'
import { resourcePin, lensOptions, validLens } from '../lenses.js'

test('resource layers give one labelled whole-body reading each', () => {
  const s = { oxygen:81.5,nutrition:23,temp:38.6,water:70 }
  for (const id of [11,12,13,14]) {
    const pins = Array.from({length:15},(_,i)=>resourcePin(id,i,s)).filter(Boolean)
    assert.equal(pins.length,1)
    assert.match(pins[0].description,/whole body/)
    assert.ok(pins[0].strength<=1 && pins[0].strength>=0)
  }
  assert.equal(resourcePin(13,14,s).label,'38.6°C')
  assert.ok(resourcePin(12,5,s).dashed)
  assert.equal(resourcePin(11,4,s).dashed,false)
})

test('close-ups respect detection, matching, clearance and a change in pathogen', () => {
  const r = { key:'flu',load:7,latent:10,prime:30 }
  assert.equal(lensOptions(r).length,2)
  assert.ok(validLens(r,'resident',null))
  r.latent = 0
  assert.ok(validLens(r,'pathogen','flu'))
  assert.equal(validLens(r,'binding','flu'),false)
  r.prime = 0
  assert.ok(validLens(r,'binding','flu'))
  r.key = 'rhino'
  assert.equal(validLens(r,'binding','flu'),false)
  r.load = 0
  assert.equal(validLens(r,'pathogen','rhino'),false)
})
