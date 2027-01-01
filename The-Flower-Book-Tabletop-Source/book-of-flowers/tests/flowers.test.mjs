import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { flowers } from '../src/catalog.ts'
import { createFlower, disposeTree } from '../src/botany.ts'

test('the book contains 51 unique, complete entries', () => {
  assert.equal(flowers.length, 51)
  assert.equal(flowers[4].id, 'chamomile')
  assert.equal(new Set(flowers.map((x) => x.id)).size, flowers.length)
  for (const f of flowers) {
    for (const field of ['name', 'id', 'latin', 'verse', 'meaning', 'form']) assert.ok(f[field].length, f.name)
    for (const field of ['color', 'shadow', 'light', 'center']) assert.match(f[field], /^#[a-f0-9]{6}$/i)
  }
})

test('every flower grows from a bud and has a lighter bouquet mesh', () => {
  for (const f of flowers) {
    const hero = createFlower(f)
    const mini = createFlower(f, true)
    assert.equal(mini.head.children.length, 1)
    const height = hero.head.position.y
    for (const t of [0, 0.4, 0.75, 1]) {
      hero.grow(t)
      hero.root.updateMatrixWorld()
      if (!t) assert.ok(hero.head.position.y < height * 0.3)
      if (t === 1) assert.equal(hero.head.position.y, height)
      hero.root.traverse((o) => {
        assert.ok(o.matrixWorld.elements.every(Number.isFinite), f.name)
        if (o.morphTargetInfluences)
          for (const value of o.morphTargetInfluences) assert.ok(value >= 0 && value <= 1)
      })
    }
    for (const { root } of [hero, mini]) {
      root.traverse((o) => {
        if (!o.isMesh) return
        const g = o.geometry
        assert.ok(g.index.count > 0)
        for (const attr of Object.values(g.attributes)) assert.ok(attr.array.every(Number.isFinite), f.name)
        for (const attr of g.morphAttributes.position ?? []) assert.ok(attr.array.every(Number.isFinite), f.name)
      })
      disposeTree(root)
    }
  }
})

test('the Blender model exposes the animation groups', async () => {
  const bytes = await readFile(new URL('../src/wrap.glb', import.meta.url))
  const file = await new GLTFLoader().parseAsync(
    bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
    '',
  )
  for (const name of ['Paper', 'Bow', 'Ribbon']) assert.ok(file.scene.getObjectByName(name), name)
})
