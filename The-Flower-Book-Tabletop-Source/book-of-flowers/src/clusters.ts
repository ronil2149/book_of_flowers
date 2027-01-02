/** Compound inflorescences. Every flower starts at a node or the tip of a
 * pedicel. All its parts still share one indexed draw call with the raceme. */
import { Color, Vector3 } from 'three'
import type { Surface } from './botany.ts'
import type { Flower } from './catalog.ts'

const {sin,cos,PI,max,min,sqrt,abs}=Math
const tau=PI*2, turn=2.39996323
const V=(x=0,y=0,z=0)=>new Vector3(x,y,z)
const C=(ink:string)=>new Color(ink)
const ease=(p:number)=>{ const t=min(1,max(0,p)); return t*t*(3-2*t) }
const cream=C('#fff0b5'), pearl=C('#fffbf0'), violet=C('#472673')
type Vec=Vector3
type Local=(x:number,y:number,z:number)=>Vec

function frame(foot:Vec,axis:Vec,len:number):Local {
  const z=axis.clone().normalize()
  const x=V(z.z,0,-z.x)
  if(x.lengthSq()<.0001)x.set(1,0,0)
  x.normalize()
  const y=z.clone().cross(x)
  return (u,v,w)=>foot.clone().addScaledVector(x,len*u).addScaledVector(y,len*v).addScaledVector(z,len*w)
}

export function cluster(s:Surface, f:Flower, small:boolean){
  const {id}=f
  const lav=id==='lavender', lup=id==='lupine', fox=id==='foxglove', blue=id==='bluebell'
  const hare=id==='harebell', hyac=id==='hyacinth', del=id==='delphinium'
  const lilac=id==='lilac', mop=id==='hydrangea'
  const ink=lav?C('#835bd5'):C(f.color), tint=lav?C('#ceb4ff'):C(f.light), shade=C(f.shadow)
  const count=mop?59:lilac?74:lav?48:lup?54:del?21:fox?14:hyac?29:blue?9:4
  const height=lilac?1.51:lav?1.37:hare?1.48:fox?1.51:1.39
  // Keep the foot precisely on the cut stem. A bluebell's scape bends
  // under its one-sided flowers. A harebell branches into slender arches.
  const rachis=(t:number)=>blue
    ? V(.61*t**3-.41*t,1.86*t-.52*t**4,.068*sin(PI*t))
    : V((hare?.25:.048)*sin(3.53*t),height*t,.04*sin(t*5))
  const green=lav?'#7a9166':lilac?'#79744c':hare?'#7f9856':'#748836'
  if(!mop)s.tube(rachis,hare?.012:blue?.019:hyac?.047:lav?.017:.025,green,small?10:24,small?5:9)

  // Curve a pedicel up to the nodding calyx, leaving its base on the stalk.
  function branch(origin:Vec,foot:Vec,r:number,hump=0){
    s.tube(t=>origin.clone().lerp(foot,t).add(V(0,hump*sin(PI*t))),r,green,hump?(small?3:7):1,small?3:5)
  }

  // A ribbed calyx or an unopened bud, aligned to the individual flower.
  function pod(p:Local,rad:number,len:number,base:Color,tip:Color,ribs=5) {
    s.grid(small?6:2*ribs,small?3:6,(u,v)=>{
      const a=u*tau, rib=cos(a*ribs)
      const w=rad*(.08+.92*sin(PI*v)**.54)*(1+.067*rib)
      return [p(cos(a)*w,sin(a)*w,v*len),base.clone().lerp(tip,v**1.45).multiplyScalar(.86+.1*rib)]
    })
  }

  for(let j=0;j<count;j++){
    const noise=cos(17.132*j+.6), skew=sin(12.9*j+.56)
    const tier=Math.floor(j/6), t=(lav||lup)?tier/(count/6-1):j/(count-1)
    // The lowermost lavender whorls have an unusually long internode.
    const level=lav ? (tier===0?0:.22+.78*((tier-1)/6)**.87) : t
    const a=(lav||lup)?tier*1.57+j*tau/6+(lup?.18:.11)*noise:j*turn+.9+.063*sin(1.48*j)
    const from=rachis(level)
    let foot=from.clone(), axis=V(cos(a),.28+.33*t,sin(a)), len=.18
    let opening=1-ease((t-.66+.055*noise)/.39)
    if(mop){
      // A hemisphere of broad sterile sepals surrounding greenish true flowers.
      const z=1-1.54*t
      const r=sqrt(1-z*z)
      axis=V(r*cos(a),r*sin(a),z).applyAxisAngle(V(1,0,0),-.35)
      foot=V(.787*axis.x,.764*axis.y+.114,.688*axis.z+.083).multiplyScalar(1+.046*noise)
      branch(V(),foot,.013)
      len=.264*(1+.077*noise)
      opening=.95+.05*skew
    } else if(lilac){
      const spread=(.35+.064*noise)*(1-.865*t**1.7)
      foot=from.clone().add(V(spread*cos(a),.134+.054*sin(3.068*j),spread*sin(a)))
      branch(from,foot,.008)
      axis.y=.36+.56*t+.2*noise
      len=.213*(1+.094*noise-.177*t*t)
      opening=.93-.57*ease((t-.78)/.22)
    } else if(lav||lup){
      const r=(lav?.027:.055)*(1-.34*t)
      foot.add(V(r*cos(a),.026*noise+.015,r*sin(a)))
      branch(from,foot,.011)
      axis.y=lav?.48+.19*skew+1.37*t*t:.12+.19*skew+1.08*t**4
      len=(lav?.233:.279)*(1+.085*noise-.29*t**3)
      opening=lav?1-.88*ease((.18*t+.82*t*t+.38*noise-.11)/.95):1-.96*ease((t-.68+.047*noise)/.35)
    } else if(blue||hare){
      const side=hare?[1,-1,1,1][j]:1
      const dx=hare?[.24,-.53,.34,.13][j]:.18+.085*cos(a)
      foot.add(V(dx,.045+skew*.031+.034*t,(hare?.15:.23)*sin(a)))
      branch(from,foot,hare?.009:.011,hare?.125:.067)
      axis=V(side*(.22+.16*cos(a)),-1+.34*t,.4+.45*sin(a))
      len=(hare?.507:.379)*(1-.29*t*t+.075*noise)
      opening=hare?1:1-.94*ease((t-.72)/.31)
    } else if(fox){
      // Nodding, mostly on one side, the older bells face farther down.
      const yaw=1.18*sin(2.64*j-.83)+.063
      axis=V(sin(yaw),-.74+.44*t+.08*skew,cos(yaw))
      foot.add(V(.095*axis.x,.028,.095*axis.z))
      branch(from,foot,.014,.021)
      len=.415*(1-.47*t*t+.083*noise)
    } else if(del||hyac){
      const r=(del?.206:.091)*(1-.57*t*t)
      foot.add(V(r*cos(a),.074+.03*noise,r*sin(a)))
      branch(from,foot,.012)
      axis.y=(hyac?-.5:-.22)+.96*t+.24*noise
      len=(del?.254:.393)*(1-.25*t**3+.082*noise)
    }
    const p=frame(foot,axis,len)
    const body=ink.clone().lerp(tint,.072+.063*skew).multiplyScalar(.96+.091*noise)
    const base=shade.clone().lerp(body,.095+.081*skew)
    if(del||lilac||mop)body.multiplyScalar(.77+.19*cos(6.4*a+j))
    const phase=(i:number)=>((j+.45*i+.1)*turn)%tau
    const dew=(i:number)=>!small&&i===j%f.petals&&j%(hare?2:blue?3:7)===1?len*.042:0
    const bead=(x:number,y:number,z:number,r:number,color:Color)=>{
      s.bead(p(x,y,z),r*len,r*len,r*len,color,small?4:7)
    }
    if(lav)pod(p,.225,.705,C('#4c4468'),base.clone().lerp(body,.56),7)
    else if(!mop&&!lilac&&!small)pod(p,lup?.196:.156,.29,C('#526631'),base)
    if(!mop&&!lilac&&opening<(fox?.42:.144)) {
      pod(p,lav?.205:.22,lav?.87:.73,base,body)
      continue
    }

    if(lup){
      // Pea flowers. The wide, upright banner carries a pale nectar guide.
      // The cupped wings hide the keel when viewed from above.
      for(let k=0;k<4;k++){
        const banner=k===0, keel=k===3, side=k===1?1:-1
        s.grid(small?3:6,small?4:8,(u,v)=>{
          const x=2*u-1, w=sin(PI*v**(banner?1.5:1.08))**.59
          const goal=banner?
            p(.492*w*x,.81*v-.072*w*x*x,.68*v+.15*sin(PI*v)+.143*w*x*x):
            keel?p(x*.115*w,.058*v-.101*w,.97*v):
              p(side*(.327*w-.164*w*x*x),x*.31*w-.079*w+.097*v*v,1.087*v-.045*w*x*x)
          const fold=p(x*.139*w,banner?.16*w:side*.132*w,.78*v)
          const dye=base.clone().lerp(body,.2+.78*v).lerp(tint,.21*v**4)
          if(banner)dye.lerp(pearl,.92*ease((v-.25)*7)*ease((.78-v-.58*x*x)*7))
          if(keel)dye.multiplyScalar(.73)
          return [goal.lerp(fold,1-opening),dye,fold]
        },{phase:phase(k),flex:.24,linear:false,drop:dew(k)})
      }
      continue
    }

    if(mop||lilac||del){
      // Lilac corollas have a long fused tube. Delphinium has a rear spur.
      const throat=lilac?.63:del?.125:.07
      if(lilac)s.tube(v=>p(0,0,v*throat),len*.112,f.shadow,1,small?4:6)
      if(del)s.tube(v=>p(0,.13*v+.18*v*v,-.61*v),len*.098,shade.getStyle(),small?4:7,small?4:7)
      const petals=del?5:4
      for(let k=0;k<petals;k++){
        const angle=k*tau/petals+(del?PI/2:a)+.057*sin(k*41+j)
        const variation=1+.094*cos(k*7+j)
        s.grid(small?3:6,small?4:lilac?6:8,(u,v)=>{
          const x=2*u-1
          const w=sin(PI*v**1.16)**.56*(del?.521:lilac?.417:.594)
          const span=v*variation*(lilac?.81:1)*(1-.038*x*x)-.037*w*cos(x*PI)
          const h=throat+v*(.17*skew+.15)+.18*w*x*x+.127*x*w+.085*sin(PI*v)+.026*cos(7*x+k)*v
          const offset=x*w
          const px=span*cos(angle)-offset*sin(angle), py=span*sin(angle)+offset*cos(angle)
          const fold=p(.146*px,.146*py,throat+.77*v)
          const spot=base.clone().lerp(body,.13+.73*ease(v*2)).lerp(tint,.26*v**3+.081*x*x)
          if(mop)spot.lerp(C('#b3cfb0'),.42*(1-v)**5)
          spot.multiplyScalar(.89+.089*cos(x*PI*2+v)+.08*k/petals+.052*sin(x*23+v))
          return [p(px,py,h).lerp(fold,1-opening),spot,fold]
        },{phase:phase(k),flex:.262,linear:false,drop:dew(k)})
      }
      bead(0,0,throat+.05,lilac?.11:.137,del?violet:mop?C('#cbdaac'):cream)
      if(del)for(let k=0;k<4;k++){
        const step=k*PI/2+.74+.089*skew
        s.grid(small?2:6,small?3:6,(u,v)=>{
          const x=2*u-1, w=.128*x*sin(PI*v)**.45
          const span=.04+.29*v+.022*cos(8*x)*v
          const px=span*cos(step)-w*sin(step),py=span*sin(step)+w*cos(step)
          const fold=p(.23*px,.23*py,.12+.29*v)
          return [p(px,py,.117+.27*v+.097*sin(PI*v)+x*x*.036*v).lerp(fold,1-opening),
            base.clone().lerp(pearl,.93*ease((v-.1)*1.51)),fold]
        },{phase:phase(k),flex:.075,linear:false})
      }
      if(!lilac&&!small)for(let k=0;k<4;k++){
        const step=k*PI/2+a, r=.069
        bead(r*cos(step),r*sin(step),throat+.159,.035,del?cream:pearl)
      }
      continue
    }

    // Fused corollas, with the throat facing local +z and the lower lip at -y.
    const n=f.petals
    for(let i=0;i<n;i++){
      s.grid(small?(fox?4:2):fox?13:lav?8:9,small?(fox?7:5):fox?18:lav?10:13,(u,v)=>{
        const a=lav?(i<2?(i+u)*PI/2:PI+(i-2+u)*PI/3):(i+u)*tau/n+PI*(.5-1/n)
        const dx=cos(a), dy=sin(a), lobe=sin(PI*u)
        const flare=ease((v-.54)/.46)
        let w=.083+.216*sin(v*PI)+.163*v,z=v
        let y=0, xWeight=1
        if(lav){
          const lip=i<2?1:.72
          w=.091+.039*v+.092*flare+(.268*lip*lobe**.67)*flare
          z=.41+.46*v+(.331*lobe**.64*lip-.04)*flare-.12*dy*flare
          y=.083*flare
        }else if(fox){
          w=.032+.245*sin(v*2.69)+.134*v+(.097+.079*lobe)*v**6
          z=.951*v+(.122*lobe+.212*max(0,-dy))*v**4
          y=-.093*v*v
          xWeight=.87
        }else if(hare){
          w=.015+.532*sin(1.68*v)**.78+.164*v**4
          z=v+.31*lobe**1.64*v**4
          w+=.077*lobe*flare
        }else if(blue||hyac){
          const joint=hyac?.46:.61
          const lip=ease((v-joint)/(1-joint))*lobe**.69
          w=.037+.164*sin(v*PI)+.151*v+(hyac?.41:.229)*lip
          z=v-(hyac?.38:.31)*v**3+lip*(.35-(hyac?.37:.445)*v**6)
          y=.03*v*v
        }
        const foldedW=lav?.103:.024+.158*sin(PI*v)**.7
        const fold=p(dx*foldedW,dy*foldedW,lav?.41+.46*v:.77*v)
        const open=p(dx*w*xWeight,dy*w+y,z)
        const pigment=base.clone().lerp(body,.12+.82*v).lerp(tint,v**4*(.224+.224*lobe))
        pigment.multiplyScalar(.88+.142*lobe+.047*cos(17*v+3*a))
        if(fox){
          const patch=ease((.22-dy)*1.42)*ease((v-.38)/.18)*ease((1.025-v)*10)
          const ox=sin(a*8+.83*cos(v*14)+j), oy=sin(v*21+sin(a*5+j))
          const d=ox*ox+oy*oy
          pigment.lerp(pearl,.82*patch).lerp(C('#6d0c47'),patch*ease((.53-d)*6))
        }
        if(lav){
          pigment.lerp(tint,.23*flare*lobe)
          const stripe=.5+.5*cos(8*u+2*v)
          pigment.multiplyScalar(.91+.129*stripe+.056*noise)
          if(i===3)pigment.lerp(pearl,.47*ease((v-.48)*6)*ease((.84-v)*8)*lobe**4)
        }
        if((blue||hyac)&&abs(u-.5)<.095)pigment.multiplyScalar(.8)
        return [open.lerp(fold,1-opening),pigment,fold]
      },{phase:phase(i),linear:true,joined:true,flex:len*.74,drop:dew(i)})
    }
    if(lav){
      if(!small&&opening>.63){
        s.tube(v=>p(0,0,.63+.182*v),len*.015,'#d6ae69',2,3)
        bead(0,0,.818,.04,cream)
      }
    }else if(!small||hare){
      const depth=hare?.99:hyac?.425:blue?.601:.77
      const start=s.bud.length
      const reach=hare?.177:fox?.19:.099
      const filaments=hare?3:fox?4:6
      for(let k=0;k<filaments;k++){
        const a=fox?.59+1.93*k/(filaments-1):tau*k/filaments
        const extent=depth+.047*cos(k*3+a)
        const path=(v:number)=>p(cos(a)*reach*v**(hare?6:1),sin(a)*reach*v**(hare?6:1),extent*v)
        s.tube(path,len*(hare?.022:.014),'#eddfb9',5,4)
        const tip=path(1)
        s.bead(tip,len*.035,len*.037,len*.05,fox?C('#a87369'):cream,5)
      }
      // Follow the maturing tube so the anthers stay inside a closed bud.
      const axial=axis.clone().normalize(),delta=V(),closed=V()
      for(let i=start;i<s.bud.length;i+=3){
        delta.fromArray(s.xyz,i).sub(foot)
        closed.copy(delta).multiplyScalar(.29).addScaledVector(axial,.33*axial.dot(delta)).add(foot).toArray(s.bud,i)
        closed.lerp(delta.add(foot),opening).toArray(s.xyz,i)
      }
    }
  }
}
