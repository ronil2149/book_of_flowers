import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createFlower, disposeTree } from '../src/botany.ts'
import { flowers } from '../src/catalog.ts'
import { goldenRose, dayFlower, localSeason } from '../src/secret.ts'

test('the daily flower follows local dates through all 51 species',()=>{
  const seen=new Set()
  for(let i=0;i<153;i++){
    const date=new Date(2027,0,1+i,0,0)
    const today=dayFlower(date,flowers.length)
    date.setHours(23,59,59)
    assert.equal(dayFlower(date,flowers.length),today)
    assert.ok(today>=0&&today<51)
    seen.add(today)
  }
  assert.equal(seen.size,51)
  assert.deepEqual([11,0,2,5,8,10].map(i=>localSeason(new Date(2027,i,1))),
    ['winter','winter','spring','summer','autumn','autumn'])
})

test('all 52 detailed flowers have distinct moving petals and attached dew',t=>{
  // The GLB exporter omits the browser-only motion buffer.
  globalThis.document={}
  t.after(()=>{delete globalThis.document})
  for(const flower of [...flowers,goldenRose]){
    const specimen=createFlower(flower)
    const phases=new Set()
    let droplets=0
    specimen.head.traverse(o=>{
      if(!o.isMesh||(!o.name.startsWith('Petals')&&o.name!=='Florets'))return
      const g=o.geometry
      const {blade,position,uv}=g.attributes
      assert.equal(blade.count,position.count)
      assert.equal(uv.count,position.count)
      for(let i=0;i<blade.count;i++){
        if(blade.getY(i)>0)phases.add(blade.getX(i))
        if(blade.getW(i)>0){
          droplets++
          assert.ok(blade.getY(i)>0)
          assert.ok(g.morphAttributes.position[0])
        }
      }
    })
    assert.ok(phases.size>=3,flower.name)
    assert.ok(droplets>0,flower.name)
    disposeTree(specimen.root)
  }
})

test('medium bouquet roses retain petal folding on a lighter mesh',()=>{
  const full=createFlower(flowers[0])
  const bouquet=createFlower(flowers[0],false,true)
  assert.equal(full.head.children.length,bouquet.head.children.length)
  assert.ok(bouquet.head.children[0].geometry.index.count<full.head.children[0].geometry.index.count)
  bouquet.grow(0)
  assert.equal(bouquet.head.children[0].morphTargetInfluences[0],1)
  bouquet.grow(1)
  assert.equal(bouquet.head.children[0].morphTargetInfluences[0],0)
  disposeTree(full.root)
  disposeTree(bouquet.root)
})
