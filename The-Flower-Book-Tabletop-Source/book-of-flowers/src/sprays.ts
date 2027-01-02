import { Color, Quaternion, Vector3 } from 'three'
import type { Surface } from './botany.ts'
import type { Flower } from './catalog.ts'

const {cos,sin,PI} = Math
const V=(x=0,y=0,z=0)=>new Vector3(x,y,z)
const olive=new Color('#618341')
export const branched=new Set(['sweet-william','forget-me-not','jasmine','cherry-blossom'])

// Each secondary bloom uses the same surfaces and bud coordinates as the
// primary one. Re-express them in its pedicel's frame before merging the
// meshes so all flowers in a spray draw in a single pass.
function imprint(dst:Surface,src:Surface,base:Vector3,orientation:Quaternion,
  scale:number,seed:number,blush:number){
  const offset=dst.xyz.length/3, p=V()
  const value=.95+.11*cos(3.74*seed)
  for(let i=0,j=0;i<src.xyz.length;i+=3,j+=4){
    p.fromArray(src.xyz,i).applyQuaternion(orientation).multiplyScalar(scale).add(base)
    dst.xyz.push(p.x,p.y,p.z)
    p.fromArray(src.bud,i).applyQuaternion(orientation).multiplyScalar(scale).add(base)
    dst.bud.push(p.x,p.y,p.z)
    dst.rgb.push(src.rgb[i]*value*(1+blush),src.rgb[i+1]*value*(1-.22*blush),src.rgb[i+2]*value)
    dst.blade.push(src.blade[j]+1.683*seed,src.blade[j+1]*scale,src.blade[j+2],src.blade[j+3])
  }
  for(const u of src.uv)dst.uv.push(u)
  for(const i of src.indices)dst.indices.push(i+offset)
}

export function spray(s:Surface,flower:Surface,f:Flower,small:boolean){
  const cherry=f.id==='cherry-blossom', forget=f.id==='forget-me-not'
  const william=f.id==='sweet-william', jasmine=f.id==='jasmine'
  const wood=cherry?'#874136':william?'#637f42':'#73964c'
  const calyx=cherry?new Color('#a63444'):olive
  const budInk=new Color(cherry?'#f49bb1':jasmine?'#e6b3b8':forget?'#c38dd6':'#e73c6f')
  let serial=0
  function sprig(from:Vector3,foot:Vector3,r:number,tilt:number,yaw:number,closed=false){
    const i=serial++
    const normal=V(yaw,tilt,1).normalize()
    const rotation=new Quaternion().setFromUnitVectors(V(0,0,1),normal)
      .multiply(new Quaternion().setFromAxisAngle(V(0,0,1),2.39996*i))
    const throat=foot.clone().addScaledVector(normal,-r*(jasmine?.63:william?.5:.32))
    s.tube(t=>from.clone().lerp(throat,t).add(V(.038*sin(i*2.1),.07*cos(i*.69),-.06).multiplyScalar(sin(PI*t))),
      forget?.009:william?.011:.013,wood,small?4:8,small?4:6)
    const map=(x:number,y:number,z:number)=>V(x,y,z).applyQuaternion(rotation).multiplyScalar(r).add(foot)
    s.grid(small?7:15,small?3:7,(u,v)=>{
      const a=u*2*PI, lobes=sin(a*5+i)*.5+.5
      const radius=.025+.082*v+.075*lobes*v**3
      const point=throat.clone().lerp(foot,v).add(V(radius*cos(a),radius*sin(a),.097*v**5*lobes).applyQuaternion(rotation).multiplyScalar(r))
      return [point,calyx.clone().lerp(new Color(f.light),jasmine?.61*v:.11*v)]
    })
    if(closed){
      s.grid(small?9:21,small?6:12,(u,v)=>{
        const a=2*PI*u+.74*v, fold=.5+.5*cos(5*a-2*v)
        const w=(.21+.036*fold)*sin(PI*v)**.62
        const tone=budInk.clone().lerp(new Color(f.light),v*.57).multiplyScalar(.65+.37*fold)
        return [map(w*cos(a),w*sin(a),-.11+v*(jasmine?1.08:.7)),tone]
      })
    }else imprint(s,flower,foot,rotation,r,i,forget?.26*sin(i):.12*cos(2.1*i))
  }
  if(william){
    // Flat-topped cymes, with younger, more upright flowers at the centre.
    for(let i=0;i<14;i++){
      const a=i*2.4+.82,k=Math.sqrt((i+.32)/14)
      sprig(V(),V(.84*k*cos(a),.64+.66*k*sin(a),.41-.37*k*k),.287+.021*cos(i*7),
        .69*k*sin(a)+.07,.78*k*cos(a))
    }
    for (const side of [-1,1])sprig(V(),V(side*.79,.42+side*.32,-.06),.29,.9,side*1.6,true)
  }else if(forget){
    // A loose pair of curling sprays. Smaller pink buds sit at the tips.
    for(const side of [-1,1]){
      const axis=(t:number)=>V(side*(.6*t+.1*sin(PI*t)-.17*t**6),
        (side===1?1.22:1.42)*t-.22*t**7,-.055*sin(5*t))
      s.tube(axis,.013,wood,small?9:18,small?4:6)
      for(let i=0;i<7;i++){
        const t=.155+.133*i, end=i>=5
        const angle=side*(i%2===0?1:-1)
        const point=axis(t).add(V(angle*(end?.115:.218),.095, .14+.09*sin(i*1.6+side)))
        sprig(axis(t),point,(end?.192:.248)-.009*i,.15+.31*cos(i*2),angle*(.42+.13*side),end)
      }
      sprig(axis(1),axis(1).add(V(-.08*side,.066,.045)),.146,.15,-1.4*side,true)
    }
  }else {
    // Cherry flowers share a woody spur. Jasmine has a lighter open truss.
    const joint=V(-.095,.32,-.055)
    s.tube(t=>joint.clone().multiplyScalar(t),cherry?.028:.017,wood,5,6)
    sprig(joint,V(-.48,.84,-.09),.504,.47,-.58)
    sprig(joint,V(.45,.79,.058),.525,.15,.46)
    sprig(V(),V(-.045,.24,.44),.59,-.44,-.12)
    sprig(joint,V(.07,1.15,-.09),.35,1.4,.52,true)
    sprig(V(),V(.65,.27,.092),.345,.12,1.8,true)
    if(jasmine)sprig(joint,V(-.64,.31,.02),.34,-.19,-1.69,true)
  }
}
