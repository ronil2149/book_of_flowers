import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Stems, capacity } from '../src/stems.ts'

test('old picks, seven roses, save, reload and removal', () => {
  const stems = new Stems()
  const known = id => ['red-rose', 'chamomile'].includes(id)
  stems.load(['red-rose', 'removed-id', null, 'chamomile'], known)
  for (let i = 0; i < 6; i++) stems.adjust('red-rose', 1)
  stems.load(JSON.parse(JSON.stringify([...stems])), known)
  assert.equal(stems.count('red-rose'), 7)
  assert.equal(stems.size, 8)
  assert.equal(new Set(stems).size, 2)
  for (let i = 0; i < 9; i++) stems.adjust('red-rose', -1)
  assert.deepEqual([...stems], ['chamomile'])
  stems.load(Array(capacity + 3).fill('red-rose'), known)
  assert.equal(stems.size, capacity)
})
