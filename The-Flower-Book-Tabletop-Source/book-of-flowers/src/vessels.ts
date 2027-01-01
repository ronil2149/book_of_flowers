import * as T from 'three'
import type { Shape } from './composition.ts'
import { Details } from './sprigs.ts'
import type { Design } from './arrangement.ts'

const { cos, sin, PI } = Math
const tau = 2*PI
const v = (x:number,y:number,z:number) => new T.Vector3(x,y,z)
const c = (s:string) => new T.Color(s)
const palette = {
  ivory:  ['#f1ccbf','#d2ae82','#fff0dc','#f8debb'],
  kraft:  ['#835031','#995926','#d89453','#bd7945'],
  black:  ['#542f44','#170f1c','#35303a','#211d29'],
  vellum: ['#efd3de','#c9c5d4','#fff2ef','#e7e2f5']
}
function smooth(t:number) {
  t = Math.max(0,Math.min(1,t))
  return t*t*(3-2*t)
}

function ring(r:number,y:number,thickness:number,mat:T.Material, container:T.Group) {
  const m = new T.Mesh(new T.TorusGeometry(r,thickness,8,80),mat)
  m.rotation.x = PI/2
  m.position.y = y
  container.add(m)
}
function profile(points:number[][],mat:T.Material,parent:T.Group,flutes = 0) {
  const mesh = new T.LatheGeometry(points.map(([x,y])=> new T.Vector2(x,y)), flutes ? 160 : 80)
  if (flutes) {
    const p = mesh.getAttribute('position')
    for (let i = 0;i<p.count;i++) {
      const a = Math.atan2(p.getZ(i),p.getX(i))
      const relief = 1 + 0.02*cos(a*flutes)*smooth((-p.getY(i)+0.1)*3)
      p.setXYZ(i,p.getX(i)*relief,p.getY(i),p.getZ(i)*relief)
    }
    mesh.computeVertexNormals()
  }
  const vessel = new T.Mesh(mesh,mat)
  parent.add(vessel)
  return vessel
}

function glassVase(parent:T.Group, gold:T.Material, count:number) {
  // Faintly tinted fluted glass with a clear centre and bright glancing edges.
  const glass = new T.MeshStandardMaterial({color:0xa9cdc8,metalness:0.1,roughness:0.14,
    transparent:true,opacity:0.33,side:T.DoubleSide,depthWrite:false})
  glass.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>',`
      float edge = 1.0 - abs(dot(normal, normalize(vViewPosition)));
      float reflection = pow(max(0.0, dot(normal, normalize(vec3(-0.45,0.15,0.71)))), 28.0);
      outgoingLight += vec3(0.85,0.95,0.91) * (0.45*edge + 0.65*reflection);
      diffuseColor.a = min(0.91, diffuseColor.a + edge*edge*0.68 + 0.48*reflection);
      #include <opaque_fragment>`)
  }
  const rim = new T.MeshStandardMaterial({color:0xd4efec,metalness:0.22,roughness:0.12,transparent:true,opacity:0.77})
  const water = new T.MeshStandardMaterial({color:0x739f97,roughness:0.28,transparent:true,opacity:0.32,side:T.DoubleSide,depthWrite:false})
  profile([[0,-1.33],[0.57,-1.33],[0.68,-1.3],[0.78,-1.20],[0.87,-1.05],[0.91,-0.83],
    [0.88,-0.61],[0.81,-0.47],[0.65,-0.26],[0.53,-0.13],[0.484,0.05],[0.49,0.24],[0.57,0.4],
    [0.61,0.44],[0.57,0.45]],glass,parent,20).renderOrder=2
  profile([[0,-1.24],[0.62,-1.24],[0.72,-1.16],[0.81,-1.03],[0.87,-0.83],[0.84,-0.62],
    [0.77,-0.49],[0.716,-0.42],[0,-0.42]],water,parent,20).renderOrder=1
  ring(0.59,0.45,0.024,rim,parent)
  ring(0.71,-0.42,0.008,rim,parent)
  ring(0.581,-1.30,0.045,rim,parent)
  ring(0.54,0.32,0.01,gold,parent)
  const stems = new Details()
  for (let i=0;i<Math.min(count,26);i++) {
    const a = i*2.39996, x = 0.48*sin(a), z = 0.48*cos(a)
    stems.strand(t=>v(x*t,-1.22*t,z*t),0.023,c(i%2 ? '#557138' : '#778d43'),3,6)
  }
  parent.add(stems.mesh('Cut stems in water'))
}

function wickerBasket(parent:T.Group) {
  const wood = c('#bd7944'), honey = c('#e4aa61')
  const s = new Details()
  profile([[0,-1],[0.91,-1],[1.13,-0.76],[1.29,0.32],[1.26,0.39]],
    new T.MeshStandardMaterial({color:0x633617,side:T.DoubleSide,roughness:0.93}),parent)
  const radius = (t:number) => 0.969 + t*0.337 + 0.064*sin(t*PI)
  const p = (a:number,r:number,y:number) => v(r*sin(a),y,r*cos(a))
  // Adjacent reeds alternate in front of and behind each upright.
  for (let i=0;i<48;i++) {
    const a=i*tau/48
    s.strand(t=>p(a,radius(t),-1+t*1.38),0.04,wood.clone().lerp(honey,0.24),10,6,1)
  }
  for(let i=0;i<15;i++) {
    const h=(i+0.5)/15
    s.strand(t=>p(t*tau,radius(h)+0.053+0.052*cos(t*tau*24+i*PI),-1+1.38*h),
      0.051,wood.clone().lerp(honey,0.35+0.31*cos(6.97*i)),144,6,1)
  }
  for (const top of [0,1]) for (const sign of [-1,1]) {
    s.strand(t=>p(t*tau,radius(top)+0.035+sign*0.036*sin(t*tau*35),
      -0.98+1.37*top+sign*0.036*cos(t*tau*35)),0.056,sign>0?honey:wood,240,6,1)
  }
  for (let i=0;i<3;i++) {
    s.strand(t=>{
      const a=i*tau/3+t*tau*30
      return v((1.37+0.052*sin(a))*cos(t*PI),0.36+(2.72+0.052*sin(a))*sin(t*PI),
        -0.58*sin(t*PI)+0.046*cos(a))
    },0.058,i===1?honey:wood,170,6,1)
  }
  parent.add(s.mesh('Braided willow'))
}
function hatbox(parent:T.Group,gold:T.Material,d:Design) {
  const inks = palette[d.paper]
  const linen = new T.MeshStandardMaterial({color:inks[3],side:T.DoubleSide,roughness:0.83})
  const cuff = new T.MeshStandardMaterial({color:inks[0],side:T.DoubleSide})
  profile([[0,-1.12],[1.10,-1.12],[1.14,-1.07],[1.14,0.52],[1.08,0.52],[1.08,-1.08]],linen,parent)
  profile([[1.14,-1.11],[1.17,-1.11],[1.17,-0.93],[1.14,-0.91]],cuff,parent)
  for(const y of [-1.1,-0.96,0.44,0.49]) ring(y<0?1.171:1.143,y,0.011,gold,parent)
  const foam = new T.Mesh(new T.CylinderGeometry(1.08,1.08,0.09,56),new T.MeshStandardMaterial({color:0x3c4521}))
  foam.position.y=0.12
  parent.add(foam)
}

// The note is artwork on the tag, so it follows the tied string in every view.
function cardTexture(message:string) {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width=768
  canvas.height=448
  const ctx=canvas.getContext('2d')
  if(!ctx)return null
  ctx.fillStyle='#fff0d5'
  ctx.fillRect(0,0,768,448)
  ctx.strokeStyle='#b18443'
  ctx.lineWidth=5
  ctx.strokeRect(18,18,732,412)
  ctx.lineWidth=2
  ctx.strokeRect(29,29,710,390)
  ctx.fillStyle='#a6783c'
  for(const x of [60,708]) for(const y of [64,384]) {
    ctx.save()
    ctx.translate(x,y); ctx.rotate(PI/4); ctx.fillRect(-9,-9,18,18)
    ctx.restore()
  }
  ctx.fillStyle='#63243a'
  ctx.textAlign='center'
  ctx.textBaseline='middle'
  const text=message.trim().replace(/\s+/g,' ')
  const lines:string[]=[]
  const size=text.length <= 18 ? 98 : text.length <= 38 ? 76 : 62
  ctx.font='italic 600 '+size+'px "Cormorant Garamond", Georgia, serif'
  let row=''
  for (const word of text.split(' ')) {
    const next = (row+' '+word).trim()
    if(row && ctx.measureText(next).width>600){ lines.push(row); row=word } else row=next
  }
  if(row)lines.push(row)
  const shown=lines.slice(0,4)
  if(lines.length>shown.length)shown[3]+='…'
  shown.forEach((str,i)=>ctx.fillText(str,384,224+size*(i-(shown.length-1)/2),626))
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  return map
}

function tag(parent:T.Group, message:string, z:number, y:number, gold:T.Material, clearance=0) {
  const knot = new T.Group()
  knot.name='Handwritten card'
  knot.position.set(0.04,y,z+clearance)
  const paper=new T.Mesh(new T.PlaneGeometry(0.96,0.56),
    new T.MeshStandardMaterial({color:0xfffcf0,map:cardTexture(message),side:T.DoubleSide}))
  paper.position.set(0.57,-0.59,0)
  const thread = new Details()
  thread.strand(t=>v(t*0.23,-t*0.38-0.03*sin(PI*t),0.025*sin(PI*t) - clearance*(1-t)),0.009,c('#c2923c'),10,6)
  const hoop=new T.Mesh(new T.TorusGeometry(0.024,0.008,6,14),gold)
  hoop.position.set(0.23,-0.38,0.012)
  knot.add(paper,hoop,thread.mesh('Golden cord'))
  parent.add(knot)
  return knot
}

/** Build private fold targets from the shared Blender wrap. The thin gold
 * edging and the panel beneath follow the same fold field in local space. */
function folds(part:T.Group, paper:boolean) {
  const animated:T.Mesh[]=[]
  part.traverse(obj=>{
    if(!(obj instanceof T.Mesh))return
    const g = obj.geometry
    const p = g.getAttribute('position').clone()
    for(let i=0;i<p.count;i++) {
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
      if(paper) {
        const a=0.91*smooth(Math.abs(y)*1.7), sn=sin(a), cs=cos(a)
        p.setXYZ(i, x*(1+0.27*a),y*cs-z*sn*0.42,z*cs-Math.abs(y)*sn*0.7)
      } else {
        // Loose trailing ribbons lift into loops, pulling tight at the knot.
        const tail = smooth((-y-0.12)*5)
        p.setXYZ(i,x*(0.38+0.83*tail), y*0.7-0.82*Math.abs(x)*(1-tail),z*0.6)
      }
    }
    g.morphAttributes.position=[p]
    obj.updateMorphTargets()
    animated.push(obj)
  })
  return (fraction:number)=>{for(const m of animated)m.morphTargetInfluences![0]=1-fraction}
}

// Two overlapping front sheets curl up at the shoulders and fold back
// beneath the ribbon. The narrow piping shares the same surface and morph.
function wrapFront(parent:T.Group,d:Design,n:number) {
  const palette={
    ivory: ['#ffe9ce','#fff5e6','#f9cbb8','#cb9866'],
    kraft: ['#c48350','#e4ae78','#f8d4a3','#91582e'],
    black: ['#352735','#51404a','#d6ab94','#211926'],
    vellum:['#efdae1','#fff2ee','#f9d6d2','#cdaca0'],
  }[d.paper]
  const sheets=new Details(), edge=new Details()
  const thread=c('#e9b856'), light=c('#fff1be')
  for(const sign of [1,-1]){
    const forward=sign<0
    const base=c(palette[forward?1:0])
    const deep=c(palette[3])
    const lining=c(palette[2])
    const extent=(n<=2?1:1.1)*(forward?1:.9)
    const point=(u:number,t:number,lift=0)=>{
      const a=2.04-2.8*u
      const lip=.15*Math.exp(-((u-.26)**2)/.0028)
      const end=extent*(1.05-.84*Math.pow(u,1.5)+.11*sin(6.3*u)+lip)
      const y=.01+t*end
      const side=1-u
      const theta=sign*(a+.22*(1-t))
      const pleat=.074*cos(22*u+1.52*t)+.022*sin(46*u-2*t)
      const offset=(forward?.119:.039)*Math.pow(t,.9)+lift
      const depth=(.163+.63*y)*(1+pleat)+offset+.066*t*t
      const w=(.201+.96*y)*(1+.71*pleat)+.047*t+.053*t*t*side+lift
      return v(w*sin(theta), y,depth*cos(theta))
    }
    sheets.patch(64,16,(u,t)=>{
      const fold=.5+.5*cos(22*u+1.52*t)
      const ink=base.clone().lerp(deep,.34*(1-t)**1.8+.18*(1-fold))
      ink.lerp(lining,.2*(1-t)+.16*t**4)
      ink.multiplyScalar(.87+.24*t+.08*fold)
      return [point(u,t),ink]
    })
    // A contrasting turned hem and two hairline borders.
    sheets.patch(64,2,(u,t)=>[point(u,1-(.006+.033*t),.004),lining.clone().lerp(base,.48+.29*t)])
    for(const gap of [0,.039]){
      edge.patch(64,2,(u,t)=>[point(u,.999-gap-.009*t,.008),thread.clone().lerp(light,.55*t)])
    }
    edge.patch(2,16,(u,t)=>[point(1-u*.003,t,.006),thread])
  }
  const panel=sheets.mesh('Folded tissue')
  if(d.paper==='vellum'){
    panel.material.transparent=true
    panel.material.opacity=.7
    panel.material.depthWrite=false
    panel.material.forceSinglePass=true
  }
  const piping=edge.mesh('Double gilt piping')
  piping.material.metalness=.27
  piping.material.roughness=.44
  parent.add(panel,piping)
}

export function vessel(paper:T.Group, d:Design, shape:Shape) {
  const n=shape.n
  const body = new T.Group(), root = new T.Group()
  const gold = new T.MeshStandardMaterial({color:0xe8b96d,roughness:0.36,metalness:0.48})
  const wrap = d.vessel==='wrap'
  const bow = paper.getObjectByName('Bow')?.clone() as T.Group ?? new T.Group()
  const band = paper.getObjectByName('Ribbon')?.clone() as T.Group ?? new T.Group()
  root.name=d.vessel
  root.add(body,bow,band)
  if(wrap){
    const sheets=paper.getObjectByName('Paper')?.clone()
    if(sheets) body.add(sheets)
  }
  // Give every customisation its own materials. The loaded wrap remains
  // reusable after editing, and a disposed bouquet cannot invalidate it.
  root.traverse(m=>{
    if(!(m instanceof T.Mesh))return
    m.geometry=m.geometry.clone()
    const original=m.material as T.MeshStandardMaterial
    if(original.name==='Folded silk'||original.name==='Pomegranate satin'){
      const satin=d.fabric==='satin'
      const cloth = new T.MeshPhysicalMaterial({side:T.DoubleSide,color:d.ribbon,
        sheen:d.fabric==='velvet'?0.8:satin?0.36:0.05,sheenColor:new T.Color(d.ribbon).lerp(c('#fff2d7'),0.28),
        sheenRoughness:satin?0.31:0.72,roughness:satin?0.29:d.fabric==='linen'?0.92:0.66,
        metalness:satin?0.12:0})
      if(original.name==='Folded silk')cloth.color.multiplyScalar(0.73)
      m.material=cloth
    }else{
      const mat=m.material=original.clone()
      const index=['Blush lining','Honey lining','Ivory paper','Vanilla vellum'].indexOf(mat.name)
      if(index>=0){
        mat.color.set(palette[d.paper][index])
        if(d.paper==='vellum'){
          mat.transparent=true
          mat.opacity=0.62
          mat.depthWrite=false
          mat.forceSinglePass=true
        }
      }
    }
  })
  if(wrap)wrapFront(body,d,n)
  if(d.vessel==='vase')glassVase(body,gold,n)
  if(d.vessel==='box')hatbox(body,gold,d)
  if(d.vessel==='basket')wickerBasket(body)

  const depth = {wrap:0.225,vase:0.512,box:1.16,basket:1.465}[d.vessel]
  const waist = {wrap:0,vase:0.12,box:0.10,basket:0.105}[d.vessel]
  bow.position.set(0,waist,depth)
  band.position.y=waist
  const note=d.card.trim()?tag(root,d.card,depth+0.231,waist,gold,d.vessel==='vase'?0.29:0):null
  // On the rigid baskets and boxes, golden welts sit on a fitted silk belt.
  // Simply stretching the Blender wrap's pleats would pierce the vessel.
  const belt=d.vessel==='basket'||d.vessel==='box'
  if(belt){
    let ribbon:T.MeshPhysicalMaterial|undefined
    band.traverse(part=>{
      if(part instanceof T.Mesh){
        part.geometry.dispose()
        if(part.material instanceof T.MeshPhysicalMaterial)ribbon=part.material
        else part.material.dispose()
      }
    })
    band.clear()
    const radius=d.vessel==='box'?1.16:1.435
    const mat=ribbon??new T.MeshStandardMaterial({color:d.ribbon})
    const panel=profile([[radius,-0.115],[radius+0.013,-0.10],[radius-0.002,-0.03],
      [radius,0.04],[radius+0.015,0.095],[radius,0.11]],mat,band)
    panel.name='Ribbon sash'
    for(const y of [-0.092,0.09])ring(radius+0.014,y,0.008,gold,band)
  }
  const fold=wrap?folds(body,true):null
  const tie=folds(bow,false)
  const size=shape.cuff
  const materialise=(t:number)=>{
    const rise=smooth((t-0.18)/0.42), turn=smooth((t-0.30)/0.36)
    root.scale.set(size,wrap?shape.height:size,size)
    body.visible=rise>0
    body.scale.set(0.16+0.84*rise,0.03+0.97*rise,0.14+0.86*rise)
    body.rotation.y=wrap?(1-turn)*-0.83:0
    fold?.(turn)
    const gather=smooth((t-0.55)/0.19)
    band.visible=gather>0
    const cinch=1.44-0.44*gather
    if(belt)band.scale.set(cinch,gather,cinch)
    else band.scale.set((wrap?1:depth/0.282)*cinch,gather*(wrap?1:1.33),(wrap?1:depth/0.227)*cinch)
    const knot=smooth((t-0.663)/0.23)
    bow.visible=knot>0
    const loop=knot+0.13*sin(PI*knot)
    bow.scale.set(loop*(wrap ? 1.08 : 1),loop*(wrap?size/shape.height:1),loop)
    bow.rotation.z=0.16*(1-knot)
    tie(smooth((t-0.715)/0.191))
    if(note) {
      const drop=smooth((t-0.78)/0.22)
      note.visible=drop>0
      note.scale.set(drop,drop*(wrap?size/shape.height:1),drop)
      note.rotation.z=-0.13+sin(drop*PI*2.6)*0.62*(1-drop)
    }
  }
  return {root, materialise,dispose(){
    const materials=new Set<T.Material>([gold])
    root.traverse(obj=>{
      if(obj instanceof T.Mesh){
        obj.geometry.dispose()
        materials.add(obj.material)
        obj.material.map?.dispose()
      }
    })
    for(const mat of materials)mat.dispose()
  }}
}
