import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { Surface } from '../src/botany.ts'
import { greenery } from '../src/foliage.ts'
import { flowers } from '../src/catalog.ts'
import { goldenRose } from '../src/secret.ts'

function specimen(f,small) {
  const height=f.id==='lilac'?1.34:['lavender','spike','bell'].includes(f.form)?1.48:2.1
  const mesh=new Surface()
  // Straight test stems make it possible to check where every leaf folds.
  greenery(mesh,t=>new Vector3(0,t*height,0),small,f)
  return {mesh,height}
}
test('each plate has attached folding foliage and a lighter print mesh',()=>{
  for(const f of [...flowers,goldenRose]){
    const {mesh,height}=specimen(f,false)
    const {mesh:print}=specimen(f,true)
    assert.ok(print.indices.length<mesh.indices.length,f.name)
    assert.ok(print.xyz.length<3*1200,f.name)
    assert.equal(mesh.bud.length,mesh.xyz.length,f.name)
    let spread=0,folded=0
    for(let j=0;j<mesh.xyz.length;j+=3){
      spread=Math.max(spread,Math.hypot(mesh.xyz[j],mesh.xyz[j+2]))
      folded=Math.max(folded,Math.hypot(mesh.bud[j],mesh.bud[j+2]))
      assert.ok(mesh.xyz[j+1]>=-.001 && mesh.xyz[j+1]<=height+.001,f.name)
    }
    assert.ok(spread>.21 && spread<1.24,f.name)
    assert.ok(folded<.06,f.name)
  }
})

test('lavender leaves end below the flower spike in both resolutions',()=>{
  const lavender=flowers.find(f=>f.id==='lavender')
  for(const small of [false,true]){
    const {mesh,height}=specimen(lavender,small)
    for(let j=0;j<mesh.xyz.length;j+=3){
      const r=Math.hypot(mesh.xyz[j],mesh.xyz[j+2])
      assert.ok(r<.43)
      if(mesh.xyz[j+1]>.73*height) assert.ok(r<.02)
    }
  }
})
