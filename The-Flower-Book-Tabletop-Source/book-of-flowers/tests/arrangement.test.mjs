import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Group } from 'three'
import { flowers } from '../src/catalog.ts'
import { arrangement } from '../src/arrangement.ts'
import { disposeTree } from '../src/botany.ts'

test('repeated stems share geometry but have distinct positions in the wrap', () => {
  const paper = new Group()
  for (const name of ['Ribbon', 'Bow']) paper.add(Object.assign(new Group(), { name }))
  for (const n of [7, 9, 12, 51, 120]) {
    const list = Array.from({ length: n }, (_, i) => i < 7 ? flowers[0] : flowers[4])
    const { group, reveal } = arrangement(list, paper)
    for (const t of [0, 0.5, 1]) reveal(t)
    const heads = group.children.map(b => b.getObjectByName('Bloom'))
    assert.equal(group.children.filter(b => b.name === 'Red Rose').length, 7)
    assert.equal(new Set(heads.map(h => h.position.toArray().join(','))).size, n)
    assert.notEqual(heads[0], heads[6])
    assert.equal(heads[0].children[0].geometry, heads[6].children[0].geometry)
    disposeTree(group)
  }
})
