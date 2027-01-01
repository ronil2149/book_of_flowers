import { test } from 'node:test'
import { readFile } from 'node:fs/promises'
import { strict as assert } from 'node:assert'
import { Box3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { arrangement, defaults } from '../src/arrangement.ts'
import { flowers } from '../src/catalog.ts'

test('all four designs reveal and rewind, preserving the shared wrap', async () => {
  const bytes = await readFile(new URL('../src/wrap.glb', import.meta.url))
  const {scene: paper} = await new GLTFLoader().parseAsync(
    bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength), '')
  const ribbon=paper.getObjectByName('Ribbon')
  const original=ribbon.children.map(m=>m.material.color.getHexString())
  let sharedDisposals=0
  paper.traverse(o=>o.geometry?.addEventListener('dispose',()=>sharedDisposals++))
  const vessels=['wrap','vase','basket','box']
  for (const [i,vessel] of vessels.entries()) {
    const design = {
      ...defaults, vessel, paper:['vellum','kraft','ivory','black'][i],
      fabric:['velvet','satin','linen','satin'][i],card:'For my favourite person',
      ribbon:'#f3aa6a', eucalyptus:true, greenery:true,
    }
    const display=arrangement(Array(7).fill(flowers[0]),paper,design)
    const {root,group,reveal}=display
    const tag=root.getObjectByName('Handwritten card')
    assert.ok(tag && root.getObjectByName('Companion foliage'))
    const pose=new Box3().setFromObject(root,true)
    assert.ok(!pose.isEmpty())
    assert.ok([pose.max,pose.min].every(p=>p.toArray().every(Number.isFinite)))
    const blooms=group.children.map(b=>b.getObjectByName('Bloom'))
    assert.equal(new Set(blooms.map(h=>h.children[0].morphTargetInfluences[0])).size,7)
    for(const t of [0,0.28,0.57,0.75,0.94,1,0.26,0,1]) {
      reveal(t)
      assert.equal(tag.visible,t>0.78)
      root.updateMatrixWorld()
      root.traverse(o=>{
        assert.ok(o.matrixWorld.elements.every(Number.isFinite))
        for(const amount of o.morphTargetInfluences??[]) assert.ok(amount>=0&&amount<=1)
      })
    }
    assert.ok(pose.equals(new Box3().setFromObject(root,true)))
    display.dispose()
    assert.deepEqual(ribbon.children.map(m=>m.material.color.getHexString()),original)
    assert.equal(sharedDisposals,0)
  }
})
