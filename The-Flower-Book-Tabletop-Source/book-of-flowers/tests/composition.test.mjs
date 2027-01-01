import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { flowers } from '../src/catalog.ts'
import { goldenRose } from '../src/secret.ts'
import { arrangement } from '../src/arrangement.ts'
import { place, silhouette } from '../src/composition.ts'
import { capacity } from '../src/stems.ts'

test('all counts use distinct slots with a neighbour within one paired bloom diameter',()=>{
  for (let n=1;n<=capacity;n++) {
    const shape=silhouette(Array(n).fill(flowers[0]))
    const positions=Array.from({length:n},(_,i)=>place(i,shape))
    for (const p of positions){
      assert.ok(p.radius>0 && p.centre.toArray().every(Number.isFinite))
      if(n===1) continue
      const distances=positions.filter(q=>q!==p).map(q=>Math.hypot(
        p.centre.x-q.centre.x,p.centre.y-q.centre.y)/(p.radius+q.radius))
      const gap=Math.min(...distances)
      assert.ok(gap>.34 && gap<1.05,'count '+n+', nearest face '+gap)
    }
  }
})

test('paper, foliage and stem spread adapt to the order',()=>{
  const size=n=>silhouette(Array(n).fill(flowers[0]))
  for(const n of [1,2,3,4,5,6,7,8]){
    assert.ok(size(n).cuff<size(n+1).cuff)
    assert.ok(size(n).span<size(n+1).span)
  }
  const lavender=silhouette(Array(5).fill(flowers[3]))
  assert.ok(lavender.span<size(5).span && lavender.cuff<size(5).cuff)
})

test('a tulip, four irises and four poppies centre on their open faces',()=>{
  const mix=[5,7,7,7,7,8,8,8,8].map(i=>flowers[i])
  const display=arrangement(mix,new T.Group())
  assert.equal(display.group.children.length,mix.length)
  display.group.children.forEach((bundle,i)=>{
    assert.equal(bundle.name,mix[i].name)
    const bloom=bundle.getObjectByName('Bloom')
    display.root.updateMatrixWorld(true)
    const measured=new T.Box3().setFromObject(bloom,true).getCenter(new T.Vector3())
    const target=bundle.localToWorld(bundle.userData.face.clone())
    assert.ok(measured.distanceTo(target)<.045)
    const stem=bundle.getObjectByName('Foliage')
    const axis=new T.Vector3(.13*Math.sin(1.6*Math.PI)+.043,2.1,0)
    assert.ok(axis.applyMatrix4(stem.matrix).distanceTo(bloom.position)<1e-5)
  })
  display.dispose()
})

test('all 52 plates have a distinct explanation of their symbolism',()=>{
  const plates=[...flowers,goldenRose]
  assert.equal(new Set(plates.map(f=>f.verse)).size,52)
  for(const f of plates) {
    assert.ok(f.meaning && f.verse.length>28 && f.verse.length<70,f.name)
    assert.doesNotMatch(f.verse,/\b(I|you|your|my|our|we)\b/i)
  }
})
