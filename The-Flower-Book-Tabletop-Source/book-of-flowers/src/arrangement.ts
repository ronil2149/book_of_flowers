import * as T from 'three'
import { createFlower, disposeTree } from './botany.ts'
import type { Flower } from './catalog.ts'
import { sprigs, leafCollar } from './sprigs.ts'
import { place, silhouette, isSpike, type Shape } from './composition.ts'
import { vessel } from './vessels.ts'

export type Design = {
  vessel: 'wrap' | 'vase' | 'basket' | 'box'
  paper: 'kraft' | 'ivory' | 'black' | 'vellum'
  ribbon: string
  fabric: 'satin' | 'linen' | 'velvet'
  eucalyptus: boolean
  gypsophila: boolean
  greenery: boolean
  card: string
}
export const defaults: Design = {
  vessel: 'wrap', paper: 'ivory', ribbon: '#941d3e', fabric: 'satin',
  eucalyptus: false, gypsophila: true, greenery: false, card: '',
}
const clamp = (x: number) => Math.min(1, Math.max(0, x))
export const ease = (x: number) => 1 - (1 - clamp(x)) ** 3
const smooth = (x:number) => clamp(x)**2 * (3-2*clamp(x))
const {sin,cos} = Math

// Keep shader extensions on tinted clones and share the small palette across
// every species. The original materials also serve the single-flower viewer.
function tintPalette() {
  const variants = new Map<T.Material, T.MeshStandardMaterial[]>()
  const tints = [0xffe1d3, 0xfff7fc, 0xffdce8, 0xf2ecff]
  function tint(m:T.Mesh, index:number) {
    if (!(m.material instanceof T.MeshStandardMaterial)) return
    const base=m.material
    let colors=variants.get(base)
    if(!colors) {
      colors=tints.map(hex=>{
        const mat=base.clone()
        mat.color.multiply(new T.Color(hex))
        mat.onBeforeCompile=base.onBeforeCompile
        mat.customProgramCacheKey=base.customProgramCacheKey
        return mat
      })
      variants.set(base,colors)
    }
    m.material=colors[index%colors.length]
  }
  return { tint, dispose() { for (const colors of variants.values()) for (const m of colors) m.dispose() } }
}

// Bend stalks into the cone at the tie and let them separate above the lip.
// Work in bouquet space so the same limit applies to leaning stems and fillers.
function gather(mesh:T.Mesh, shape:Shape, tipY=Infinity) {
  mesh.updateMatrix()
  const inverse = mesh.matrix.clone().invert()
  const size = shape.cuff
  const point = new T.Vector3()
  const free=Math.min(1.22,tipY*.96/shape.height)
  const neck=Math.min(.72,free*.77)
  const attr = mesh.geometry.getAttribute('position')
  for (let i=0; i<attr.count; i++) {
    point.fromBufferAttribute(attr,i).applyMatrix4(mesh.matrix)
    const y = point.y / shape.height
    if(y>=free)continue
    const amount = smooth((y-neck)/(free-neck))
    const radius = size*(0.11+Math.max(0,y)*0.48)
    const r = Math.hypot(point.x*0.68,point.z)
    if (r>radius) {
      const pinch = radius/r*(1-amount)+amount
      point.x*=pinch
      point.z*=pinch
      point.applyMatrix4(inverse)
      attr.setXYZ(i,point.x,point.y,point.z)
    }
  }
}

export function arrangement(flowers: Flower[], paper: T.Group, design:Design=defaults) {
  const root = new T.Group(), group = new T.Group()
  const n = flowers.length
  const shape = silhouette(flowers)
  const holder = vessel(paper, design, shape)
  const accents = sprigs(design,shape)
  const leaves = leafCollar(shape)
  if(design.vessel==='wrap')gather(leaves,shape)
  root.add(leaves)
  const dyes=tintPalette()
  root.add(holder.root,group)
  if(accents){
    if(design.vessel==='wrap')gather(accents,shape)
    root.add(accents)
  }

  // Sharing geometry leaves the layers, transforms, stage of bloom and colour
  // unique to each stem without multiplying GPU buffers for repeated flowers.
  const models = new Map<string, ReturnType<typeof createFlower>>()
  const blooms = flowers.map((f, i) => {
    if (!models.has(f.id)) models.set(f.id, createFlower(f, n > 7, n >= 3))
    const model=models.get(f.id)!
    const head=model.head.clone(), stalk=model.stalk.clone()
    const vertical=isSpike(f)
    const {centre,phase,radius}=place(i,shape)
    if(vertical)centre.y+=radius*.17
    const bundle = new T.Group()
    bundle.name = f.name
    bundle.userData.stemIndex = i
    group.add(bundle)
    const quirk = sin(4*phase)
    const depth = n>1 ? 1+0.14*quirk : 1
    const verticalScale = n>1 ? 1+0.07*cos(phase*2) : 1
    const tight = n===1 ? 0 : (f.form==='rose'?0.29:0.158)*(0.5-0.5*cos(phase))
    const layers:T.Mesh[]=[]
    head.traverse(child=>{
      if (!(child instanceof T.Mesh))return
      if (child.morphTargetInfluences?.length) layers.push(child)
      if(n>1 && (child.morphTargetInfluences?.length || child.name==='Heart'))dyes.tint(child,i)
    })
    head.rotation.y = 0.055+centre.x*0.25 + 0.087*quirk
    head.rotation.z = -centre.x * (vertical?0.23:0.17) + (vertical?0.066:0.46)*sin(phase)
    if (!vertical) head.rotation.x += 0.168 - 0.22 * (centre.y - shape.heart) + 0.088*cos(phase)
    // Measure the actual rotated, partly-open flower, including the cup of
    // a tulip or iris. Align the face first and then attach its stalk.
    const tip=head.position.clone()
    head.position.set(0,0,0)
    head.scale.set(1,verticalScale,depth)
    for(const m of layers)m.morphTargetInfluences![0]=tight
    const bounds=new T.Box3().setFromObject(head,true)
    const dims=bounds.getSize(new T.Vector3())
    const diameter=vertical ? Math.max(dims.y,dims.x) : Math.sqrt(dims.x*dims.y)
    const size=radius*2*(vertical?1.15:1)/Math.max(1.13,diameter)
    const displacement=bounds.getCenter(new T.Vector3()).multiplyScalar(size)
    const target=centre.clone().sub(displacement)
    head.position.copy(target)
    bundle.userData.face=centre
    // Each stem is curved, so align its actual tip with the calyx rather
    // than rotating a straight vertical segment. Keep that final joint free.
    const leafScale = size*(design.vessel==='wrap' ? 0.62 : 0.69)
    const sideways=(tip.x**2+tip.z**2)*leafScale**2
    const stemHeight=Math.sqrt(Math.max(.001,target.lengthSq()-sideways))
    stalk.scale.set(leafScale,stemHeight/tip.y,leafScale)
    stalk.quaternion.setFromUnitVectors(tip.multiply(stalk.scale).normalize(),target.clone().normalize())
    if (design.vessel==='wrap') {
      stalk.geometry=stalk.geometry.clone()
      gather(stalk,shape,target.y)
    }
    bundle.add(stalk,head)
    return (t:number) => {
      const local=(t - 0.235*(i/Math.max(n-1,1)))
      const reach=ease(local/0.46)
      const opening=smooth((local-0.12)/0.37)
      const scale=size*(0.21+0.79*opening)
      bundle.visible=local>0
      bundle.scale.setScalar(0.012+0.988*reach)
      bundle.rotation.z=(0.21+0.39*sin(phase))*(1-reach)
      bundle.rotation.y=0.47*cos(phase)*(1-reach)
      head.scale.set(scale,scale*verticalScale,scale*depth)
      layers.forEach((m,j)=>{
        const start = 0.104+0.092*j/Math.max(1,layers.length-1)
        m.morphTargetInfluences![0] = 1-(1-tight)*smooth((local-start)/0.37)
      })
      if(stalk.morphTargetInfluences)stalk.morphTargetInfluences[0]=1-reach
    }
  })
  function reveal(t:number, base=0) {
    root.position.y=base*smooth((t-0.17)/0.42)
    root.rotation.y=(1-ease(t/0.89))*-0.81
    root.rotation.x=0.075
    for(const grow of blooms)grow(t)
    holder.materialise(t)
    leaves.visible=t>.075
    leaves.scale.setScalar(.015+.985*ease((t-.075)/.53))
    if(accents){
      accents.visible=t>0.11
      accents.scale.setScalar(0.01+0.99*ease((t-0.11)/0.53))
    }
  }
  reveal(1)
  return {root, group, reveal, centreY:shape.heart, dispose() {
    leaves.geometry.dispose()
    leaves.material.dispose()
    disposeTree(group)
    holder.dispose()
    dyes.dispose()
    if(accents){accents.geometry.dispose();accents.material.dispose()}
  }}
}
