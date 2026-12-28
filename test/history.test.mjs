import { test } from 'node:test'
import assert from 'node:assert/strict'
import { create, advance, prioritize } from '../simulation.js'
import { historyHTML, recordHistory } from '../history.js'
import { replayHTML, updateReplay } from '../replay.js'

test('saved readings and orders survive resume and remain bounded', () => {
  const s = create(81,false)
  advance(s, 60*180)
  prioritize(s, 5)
  const saved = JSON.parse(JSON.stringify(s))
  recordHistory(saved)
  assert.deepEqual(saved.history, s.history)
  assert.equal(saved.priority, 5)
  assert.equal(saved.history.samples.length, 168)
  assert.equal(saved.history.samples.at(-1).time, s.time)
  assert.match(saved.history.events.at(-1).text, /Intestine/)
  assert.ok(saved.history.events.length <= 300)
})
test('reviewing an earlier hour never changes simulation state or inserts markup', () => {
  const s = create(27, false)
  advance(s, 180)
  s.history.events[0].text = '<img src=x>'
  const html = historyHTML(s)
  assert.ok(!html.includes('<img src=x>'))
  const before = JSON.stringify(s)
  const panel = {}
  assert.ok(replayHTML(s).includes('historyScrub'))
  updateReplay(s, {value:'0',setAttribute(){},ownerDocument:{getElementById(){return panel}}})
  assert.ok(panel.innerHTML.length > 0)
  assert.equal(JSON.stringify(s),before)
})
