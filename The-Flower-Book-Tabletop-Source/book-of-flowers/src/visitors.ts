import * as T from 'three'
import type { Flower } from './catalog.ts'

const {sin,cos,PI}=Math
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const smooth=(x:number)=>T.MathUtils.smoothstep(x,0,1)

// Two jointed fore/hindwing pairs. Branches fan out from the hinge along each wing.
function butterfly() {
  const insect=new T.Group()
  const cut=document.createElement('canvas')
  cut.width=cut.height=512
  const c=cut.getContext('2d',{willReadFrequently:true})!
  const shape=new Path2D('M 22,258 C 64,165 365,-23 480,20 C 529,45 453,210 375,252 Q 427,321 380,409 Q 376,459 318,464 C 292,496 250,468 230,477 Q 182,509 161,457 C 88,452 36,322 22,258')
  c.clip(shape)
  const dye=c.createRadialGradient(265,240,10,260,246,242)
  dye.addColorStop(0,'#ffc265'); dye.addColorStop(.5,'#e56517');dye.addColorStop(.8,'#9e3810');dye.addColorStop(1,'#391709')
  c.fillStyle=dye;c.fillRect(0,0,512,512)
  c.lineJoin='round'
  c.strokeStyle='#201316';c.lineWidth=57;c.stroke(shape)
  for (const [x,y] of [[160,121],[270,52],[400,23],[488,70],[456,155],[402,217],[385,248],[413,315],[381,398],[316,468],[225,487],[135,452],[70,399]]){
    c.beginPath();c.moveTo(25,258);c.quadraticCurveTo(175,255+(y-255)*.27,x,y)
    c.lineWidth=y===248?17:6;c.stroke()
  }
  c.fillStyle='#21171a'
  c.fill(new Path2D('M 289 70 Q 386 93 430 194 L 520 171 L 506 -10 L 300 -5Z'))
  for(let j=0;j<45;j++){
    const t=j/44,a=t*PI*2
    c.beginPath();c.fillStyle=j%4===0?'#ffda87':'#fffadc'
    c.arc(396+65*cos(a),74+38*sin(a),j%3===0?7:3.4,0,2*PI);c.fill()
  }
  const pixels=c.getImageData(0,0,512,512).data
  for(let j=0;j<76;j++){
    const p=pixels.subarray((j*6+20)*2048)
    let x=510
    while(x>30&&p[x*4+3]<80)x--
    if(j%2===1&&x>60){c.beginPath();c.arc(x-13,j*6+20,4.7,0,2*PI);c.fill()}
  }
  const map=new T.CanvasTexture(cut)
  map.colorSpace=T.SRGBColorSpace
  const mat=new T.MeshStandardMaterial({map,alphaTest:.53,side:T.DoubleSide,roughness:.87})
  const wings=[-1,1].map(sign=>{
    const g=new T.PlaneGeometry(.32,.35,10,10).translate(.15,0,0),p=g.attributes.position
    for(let i=0;i<p.count;i++) p.setZ(i,.022*sin(11*p.getX(i))*cos(9*p.getY(i)))
    g.computeVertexNormals()
    const wing=new T.Mesh(g,mat)
    wing.scale.x=sign
    insect.add(wing)
    return wing
  })
  const black=new T.MeshStandardMaterial({color:0x261216})
  const abdomen=new T.Mesh(new T.SphereGeometry(.02,10,8),black)
  abdomen.scale.set(.8,5,.93)
  insect.add(abdomen)
  for(const sign of [-1,1]){
    const antenna=new T.CatmullRomCurve3([V(0,.058),V(.023*sign,.131,.016),V(.05*sign,.15,.022)])
    insect.add(new T.Mesh(new T.TubeGeometry(antenna,7,.002,4,false),black))
  }
  return {insect,wings}
}

function petal() {
  const g=new T.PlaneGeometry(1,1,9,12)
  const attr=g.attributes.position
  const shades=[]
  for(let i=0;i<attr.count;i++) {
    const u=attr.getX(i)*2,v=attr.getY(i)+.5
    const edge=.66+.34*v+.063*cos(7*u+2*v)
    shades.push(edge*1.12,edge,edge*.94)
    attr.setXYZ(i,u*.127*Math.pow(Math.max(0,sin(PI*v**1.36)),.48),.26*(v-.5),
      .048*(u*u+sin(v*PI))+.011*cos(u*5)*v)
  }
  g.setAttribute('color',new T.Float32BufferAttribute(shades,3))
  g.computeVertexNormals()
  return new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.7}))
}

export class Visitors {
  root=new T.Group()
  private visitor=butterfly()
  private petals=Array.from({length:19},()=>({leaf:petal(),start:-100,offset:0,origin:V()}))
  private perch=V()
  private since=-100
  private nextFall=0
  private flower?:T.Group
  private releasePoints:T.Vector3[]=[]
  private fallWidth=1
  private fallLength=1
  private f?:Flower
  private index=0
  constructor(){
    this.visitor.insect.visible=false
    this.root.add(this.visitor.insect)
    for(const {leaf} of this.petals){leaf.visible=false;this.root.add(leaf)}
  }
  reset(){
    this.root.children.forEach(o=>o.visible=false)
    this.since=-100;this.f=undefined;this.flower=undefined;this.releasePoints.length=0
    this.petals.forEach(item=>item.start=-100)
  }
  settle(head:T.Group,f:Flower){
    this.reset()
    head.updateWorldMatrix(true,true)
    this.since=performance.now()/1000
    this.f=f
    this.nextFall=this.since+5.4
    const box=new T.Box3().setFromObject(head)
    const centre=box.getCenter(V()),span=box.getSize(V())
    this.flower=head
    // Find actual open petal margins in the flower's local frame. When the
    // reader rotates the stem, sample them again in the new world pose.
    const inv=head.matrixWorld.clone().invert()
    head.traverse(o=>{
      if(!(o instanceof T.Mesh))return
      const {position,blade}=o.geometry.attributes
      if(!blade)return
      const relative=inv.clone().multiply(o.matrixWorld)
      const stride=Math.max(1,Math.floor(position.count/260))
      for(let i=0;i<position.count;i+=stride)
        if (blade.getZ(i)>.68&&blade.getW(i)===0&&blade.getY(i)>.02)
          this.releasePoints.push(V().fromBufferAttribute(position,i).applyMatrix4(relative))
    })
    if(!this.releasePoints.length)this.releasePoints.push(centre.clone().applyMatrix4(inv))
    const scale=({lavender:.32,'forget-me-not':.45,lilac:.39,'sweet-william':.48,
      hydrangea:.52,hyacinth:.48,delphinium:.49,foxglove:.64,bluebell:.56,
      lupine:.47,jasmine:.54,'cherry-blossom':.76} as Record<string,number>)[f.id]??1
    this.fallLength=scale*(f.form==='daisy'?1.18:1)
    this.fallWidth=scale*Math.min(1.5,Math.max(.33,1.52*f.width))
    if(!['sunflower','daisy','chamomile','lavender','cosmos','lilac','aster','peony','zinnia','hydrangea','golden-rose'].includes(f.id))return
    const ray=new T.Raycaster()
    for(const x of [.2,.08,0]){
      ray.set(V(centre.x+span.x*x,centre.y+span.y*x,box.max.z+1),V(0,0,-1))
      const hit=ray.intersectObject(head,true)[0]
      if(hit){
        this.perch.copy(head.worldToLocal(hit.point))
        this.visitor.insect.visible=true
        break
      }
    }
  }
  shed(n:number,colour?:string){
    const now=performance.now()/1000
    for(let k=0;k<n;k++){
      const item=this.petals[this.index++%this.petals.length]
      item.start=now+k*.061;item.offset=this.index*2.4
      if(this.flower){
        const pick=Math.floor(this.releasePoints.length*((this.index*.61803)%1))
        item.origin.copy(this.releasePoints[pick])
        this.flower.localToWorld(item.origin)
      }
      item.leaf.material.color.set(colour||this.f?.color||'#db3556')
    }
  }
  tick(now:number,head?:T.Group){
    if(!this.f)return
    const {insect,wings}=this.visitor
    if(insect.visible&&head){
      const t=(now-this.since)%23.5
      const approach=1-smooth(t/3.3)
      const depart=smooth((t-10.6)/3)
      const flying=approach+depart
      insect.position.copy(this.perch)
      head.localToWorld(insect.position)
      insect.position.add(V((2.4+.31*sin(t*5))*(approach-depart),
        (.57+.46*cos(t*3.6))*flying+.021,.036+.21*flying))
      insect.rotation.set(-.29+.24*flying, -.15+.37*sin(t*4)*flying,.56 + .31*flying*cos(t*4))
      wings.forEach((w,i)=>w.rotation.y=(i? -1:1)*(.78+.29*sin(t*3.3)+flying*.62*sin(t*29)))
      insect.scale.setScalar(.82*(1-smooth((flying-.83)*6)))
    }
    if(now>this.nextFall){
      this.shed(1)
      this.nextFall=now+12.5+sin(now)*3
    }
    for(const {leaf,start,offset:a,origin} of this.petals){
      const t=now-start
      leaf.visible=t>=0&&t<9.4
      if(!leaf.visible)continue
      const length=3.18+.44*cos(a), p=Math.min(t/length,1)
      const y=origin.y*(1-p**1.52)
      leaf.position.set(origin.x*(1-p)+sin(a)*.84*p+.23*sin(p*8+a)*sin(p*PI),
        .02+y+.092*sin(10*p)*sin(p*PI),
        origin.z*(1-p)+p*.17*cos(a)+.1*sin(13*p)*sin(p*PI))
      leaf.rotation.set(-1.25+(1-p)*(4*p+1.25*cos(p*13)),(1-p)*sin(a+t*3),a+5*p)
      const size=(.74+.19*sin(a))*(1-smooth((t-7.9)/1.5))
      leaf.scale.set(size*this.fallWidth,size*this.fallLength,size*this.fallLength)
    }
  }
}
