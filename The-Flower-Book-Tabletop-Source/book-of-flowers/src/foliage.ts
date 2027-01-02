/** Cut specimens. Leaf dimensions are in the same units as the petals, so
 * a long iris blade and a short lavender leaf retain different proportions. */
import { Color, Vector3 } from 'three'
import type { Surface } from './botany.ts'
import type { Flower } from './catalog.ts'

type Habit = 'alternate'|'opposite'|'basal'|'pinnate'|'feather'|'palm'|'pad'
type Blade = 'ovate'|'heart'|'tooth'|'lobe'|'strap'|'spoon'|'linear'|'sword'|'lance'|'round'
type Profile = [habit:Habit, blade:Blade, count:number, length:number, halfWidth:number,
  firstNode:number, lastNode:number, angle:number, radius:number, leafColor:string]
const rose:Profile = ['pinnate','tooth',3,.98,.11,.14,.48,21,.025,'#345b32']
const profiles:Record<string,Profile> = {
  'red-rose': rose,
  'golden-rose': rose,
  peony: ['pinnate','lance',3,.96,.094,.12,.5,24,.028,'#385f38'],
  sunflower: ['alternate','heart',3,.91,.249,.12,.52,15,.042,'#497433'],
  lavender: ['opposite','linear',10,.46,.032,.08,.49,45,.015,'#80957b'],
  chamomile: ['feather','linear',4,.69,.014,.095,.45,29,.016,'#5b812e'],
  tulip: ['alternate','strap',3,1.23,.162,.045,.28,57,.035,'#598466'],
  daisy: ['basal','spoon',7,.68,.12,.027,.069,24,.019,'#427332'],
  iris: ['basal','sword',5,1.54,.094,.026,.08,64,.03,'#598461'],
  poppy: ['alternate','lobe',4,.74,.135,.08,.53,26,.019,'#59753a'],
  hydrangea: ['opposite','tooth',4,.91,.225,.17,.49,19,.031,'#305e34'],
  magnolia: ['alternate','ovate',4,.91,.188,.18,.55,20,.035,'#284c2c'],
  dahlia: ['pinnate','tooth',4,.81,.1,.15,.47,25,.028,'#366232'],
  daffodil: ['basal','strap',4,1.43,.062,.016,.04,65,.026,'#588564'],
  orchid: ['basal','round',4,.92,.18,.043,.12,17,.024,'#2e5732'],
  cosmos: ['feather','linear',4,.83,.013,.12,.46,26,.017,'#567932'],
  lily: ['alternate','lance',9,.61,.082,.09,.65,37,.029,'#3d7032'],
  foxglove: ['alternate','spoon',5,.78,.159,.08,.6,25,.03,'#59743b'],
  lotus: ['pad','round',2,.55,.49,.012,.02,0,.029,'#428466'],
  marigold: ['pinnate','tooth',4,.78,.046,.12,.53,26,.025,'#48712d'],
  anemone: ['pinnate','lobe',4,.65,.102,.05,.59,23,.019,'#476631'],
  'sweet-william': ['opposite','lance',6,.59,.068,.08,.58,37,.022,'#55784a'],
  bluebell: ['basal','strap',4,1.32,.058,.03,.07,56,.019,'#43743a'],
  zinnia: ['opposite','ovate',6,.61,.152,.12,.59,31,.026,'#487333'],
  jasmine: ['pinnate','ovate',4,.77,.063,.18,.55,24,.016,'#32652f'],
  hibiscus: ['alternate','tooth',4,.84,.19,.13,.54,18,.027,'#315d29'],
  'forget-me-not': ['alternate','spoon',5,.54,.081,.1,.62,38,.016,'#50723a'],
  camellia: ['alternate','tooth',4,.78,.15,.2,.57,22,.029,'#234a29'],
  delphinium: ['palm','lobe',3,.84,.066,.08,.52,27,.022,'#436f47'],
  'cherry-blossom': ['alternate','tooth',3,.59,.101,.28,.61,24,.026,'#775638'],
  'black-eyed-susan': ['alternate','lance',4,.72,.103,.06,.51,31,.023,'#567436'],
  harebell: ['alternate','linear',5,.43,.023,.06,.57,37,.013,'#54833e'],
  carnation: ['opposite','linear',8,.56,.042,.11,.61,49,.022,'#527866'],
  clematis: ['pinnate','ovate',3,.77,.103,.16,.57,19,.017,'#417234'],
  'water-lily': ['pad','round',2,.62,.52,.014,.02,0,.029,'#39693d'],
  'california-poppy': ['feather','linear',4,.73,.024,.07,.5,32,.017,'#558976'],
  lilac: ['opposite','heart',4,.72,.208,.17,.52,16,.028,'#36643c'],
  gardenia: ['opposite','ovate',4,.8,.165,.21,.51,17,.028,'#254c2b'],
  lupine: ['palm','spoon',3,.94,.047,.09,.5,31,.023,'#487855'],
  aster: ['alternate','lance',5,.55,.08,.09,.61,36,.019,'#476731'],
  plumeria: ['alternate','spoon',3,.98,.18,.19,.5,21,.05,'#305d30'],
  ranunculus: ['pinnate','lobe',3,.69,.112,.075,.45,22,.02,'#3b712c'],
  crocus: ['basal','linear',6,1.13,.031,.018,.055,66,.022,'#285239'],
  cornflower: ['alternate','lance',5,.58,.055,.11,.61,43,.017,'#61856b'],
  'iceland-poppy': ['basal','lobe',5,.75,.139,.035,.077,28,.018,'#588374'],
  daylily: ['basal','strap',6,1.58,.069,.026,.051,53,.029,'#538435'],
  hyacinth: ['basal','strap',5,1.21,.103,.03,.063,63,.039,'#3e7537'],
  'evening-primrose': ['alternate','lance',6,.7,.095,.06,.58,28,.026,'#648132'],
  strawflower: ['alternate','lance',5,.61,.066,.13,.61,45,.018,'#698460'],
  'chocolate-cosmos': ['pinnate','lance',3,.7,.058,.1,.54,31,.019,'#405e2e'],
  azalea: ['alternate','spoon',5,.49,.097,.23,.62,32,.022,'#36572a'],
  moonflower: ['alternate','heart',3,.86,.214,.13,.49,15,.021,'#34652d'],
}
const {sin, cos, PI, abs, min, max} = Math
const tau = 2*PI
const V = (x=0,y=0,z=0) => new Vector3(x,y,z)
const wood = new Set(['magnolia','lilac','camellia','cherry-blossom','azalea','plumeria'])
const opposite = new Set(['jasmine','dahlia','cosmos','marigold'])

export function greenery(s:Surface,path:(t:number)=>Vector3,small:boolean,f:Flower) {
  const id=f.id
  const [habit,shape,n,length,width,low,high,angle,radius,hue] = profiles[id]
  const basal=habit==='basal', paired=habit==='opposite'||opposite.has(id)
  const stem = wood.has(id)?'#70542e':id==='lavender'?'#8b9e72':id==='carnation'?'#75947a':'#61813f'
  const green=new Color(hue)
  const highlight=new Color(id==='lavender'||id==='crocus'?'#d3ddbc':'#acc46a')
  const soft = shape==='linear'||shape==='lance'||shape==='strap'||shape==='sword'
  const compound = habit==='palm'||habit==='pinnate'||habit==='feather'
  const toothed = shape==='tooth'||['sunflower','foxglove','evening-primrose'].includes(id)
  const glaucous = ['lavender','carnation','tulip','daffodil','iceland-poppy'].includes(id)
  s.tube(path,radius,stem,small?9:24,small?5:10)

  function blade(base:Vector3,delta:Vector3,half:number,seed:number,bow:number) {
    const len=delta.length(), dir=delta.clone().normalize()
    const cross=V(-dir.y,dir.x,0).normalize().applyAxisAngle(dir,.47*sin(seed*2.39+.45))
    const normal=dir.clone().cross(cross)
    const shade=green.clone().multiplyScalar(.92+.12*cos(seed*4.71))
    const spread = shape==='strap'||shape==='sword'
    const center=(v:number)=>base.clone().addScaledVector(delta,v)
      .add(V(.038*len*sin(seed),bow,.071*len*cos(2*seed)).multiplyScalar(sin(PI*v)))
    const lobed=shape==='lobe'
    const n=small ? (lobed?10:6) : lobed?36 : toothed?(half<.05?18:36) : compound?(half<.03?9:16):28
    const m=small ? (half<.055?2:4) : half<.05?4:compound?8:12
    s.grid(m,n,(u,row)=>{
      const x=2*u-1, edge=abs(x)
      // Bend the grid toward the tip. Lateral veins follow its contours
      // and the slightly puckered tissue between them catches grazing light.
      const veinRows=compound?4:7
      const v=soft||lobed?row:row + row*(1-row)*(.84*edge-.23*edge*edge+.047*x)
      const swell=max(0,sin(PI*v))
      let w=swell**.76
      if(shape==='tooth'||shape==='ovate') w=swell**.75*(1.19-.49*v)
      if(shape==='heart') w=swell**.54*(1.62-1.45*v)
      if(shape==='round') w=swell**.46
      if(shape==='spoon') w=swell**.51*(.32+1.13*v)
      if(shape==='strap') w=(.68+.36*swell)*(1-v**(id==='tulip'?2:6))**(id==='tulip'?.83:.45)
      if(shape==='sword') w=(1-v**3)**.89
      if(spread) w*=.12+.88*min(1,(v*4.5)**.66)
      if(shape==='linear') w=swell**(id==='lavender'?.43:.64)
      if(lobed) w=swell**.55*(.52+.60*v)*(.7+.29*cos((v*(compound?6.5:8.5)+sin(v*6)*.21+.24*x)*PI))
      if(toothed) w*=1+.055*cos(row*PI*29+.4*x)
      const twist=.56*sin(seed+3.75*v)*(spread?1.16:.74)
      const side=half*w*x
      const vein=sin(PI*row*veinRows)
      const crease=spread?.56:id==='lavender'?-.46:.27
      const relief=crease*edge + edge**2*(.079*sin(18*v+seed)+.026*vein)+.056*edge*vein**2
      const p=center(v).addScaledVector(cross,side*cos(twist))
        .addScaledVector(normal,side*sin(twist)+half*w*relief)
      if(shape==='heart') p.addScaledVector(delta,-.36*edge**2*w*(1-v)**2)
      if(lobed) p.addScaledVector(delta,.088*edge*w)
      const midrib=(x===0 ? (id==='crocus'?.71:width<.04?.14:.20)*(1-.58*v):0)
      const secondary=soft?.05*cos(14*x):.15*(1-abs(vein))**4*(1-.5*edge)
      const light = .017+.058*v+midrib+secondary+(glaucous?.08*edge**3:0)
      const ink=shade.clone().lerp(highlight,max(0,light))
        .multiplyScalar(.68+.24*swell+.125*v+.078*x+.045*sin(v*7+seed))
      return [p,ink]
    })
    if(!small && half>.08){
      s.tube(t=>center(.97*t).addScaledVector(normal,.001),min(.0052,half*.029),'#8fa25b',14,4)
    }
  }

  // Radial veins on an upturned peltate lotus, or a flat pad with a basal
  // sinus on the water lily. Both petioles sprout from the foot of the stem.
  function aquatic(base:Vector3,i:number) {
    const lotus=id==='lotus', side=i?-1:1
    const center=V(side*(i?.47:lotus?.55:.51),lotus?(i?.32:.59):.21-.063*i,i?-.24:.24)
    s.tube(t=>base.clone().lerp(center,t).add(V(-side*.082*sin(PI*t),0,0)),.018,stem,8,5)
    const scale=i?.78:1
    s.grid(small?24:96,small?4:14,(u,v)=>{
      const a=tau*u*(lotus?1:.89)+(lotus?0:.34)+side*1.6
      const wave=cos(16*tau*u)
      const r=v*scale*(1+.03*cos(7*a)+.015*sin(13*a))
      const x=length*cos(a)*r, z=width*sin(a)*r
      const y=-(lotus?.46:.27)*z+(lotus?.13:.019)*r*r+.022*sin(6*a)*v*v-.004*wave*v
      const light=.25*(1-v)**2+.12*max(wave,0)**3+.017*sin(a*16+v*17)
      return [center.clone().add(V(x,y,z)),green.clone().lerp(highlight,light)]
    })
  }

  function divided(base:Vector3,axis:Vector3,l:number,i:number) {
    const reach=axis.clone().multiplyScalar(l)
    const spine=(v:number)=>base.clone().addScaledVector(reach,v).add(V(0,.055*sin(v*PI),0))
    const perpendicular=V(-axis.y,axis.x,0).normalize().applyAxisAngle(axis,.48*cos(i*4))
    if(habit==='palm'){
      const tip=spine(.5)
      s.tube(t=>spine(.5*t),.009,stem,6,4)
      const count=id==='lupine'?10:5
      for(let j=0;j<count;j++){
        const a=id==='lupine'?tau*j/count:(j-2)*.67
        const delta=axis.clone().multiplyScalar(cos(a)).addScaledVector(perpendicular,sin(a))
          .multiplyScalar(l*(.38+.12*cos(a)))
        delta.z+=.071*sin(a*2)
        blade(tip,delta,width,i+j*.61,.035)
      }
      return
    }
    const feather=habit==='feather'
    const pairs=feather?(small?4:6):id==='marigold'?5:id==='jasmine'?3:
      ['clematis','anemone','ranunculus','dahlia'].includes(id)?1:2
    const end=feather?.9:pairs===1?.49:pairs>2?.72:.62
    s.tube(t=>spine(t*end),feather?.006:.009,stem,small?4:9,4)
    for(let j=0;j<pairs;j++)for(const side of [-1,1]){
      const t=feather?.2+j*.69/pairs:end*(.32+.68*j/pairs)
      const from=spine(t)
      const extent=l*(feather?.34-.22*t:pairs>2?.29-.13*t:(pairs===1?.446:.35)-.145*t)
      const dir=axis.clone().multiplyScalar(.65).addScaledVector(perpendicular,side*(.84-.25*t))
      dir.z+=.16*sin(2*j+i+side)
      dir.normalize().multiplyScalar(extent)
      const spread=width*(.82-.17*t)
      blade(from,dir,spread,i+j+.67*side,.024)
      if(feather&&!small&&j<pairs-1){
        // A second division gives the fine leaves a feathery outline.
        const fork=from.clone().addScaledVector(dir,.48).add(V(0,.024*sin(.48*PI),0))
        blade(fork,dir.clone().multiplyScalar(.45).addScaledVector(axis,.088),spread*.71,i+j,.011)
      }
    }
    blade(spine(end),reach.multiplyScalar(1-end),width,i,.023)
  }

  // Nodes move alternately around the stem, in opposite pairs at a common
  // height, or in a low rosette. The iris leaves share a single fan plane.
  const count=small?min(n,id==='lavender'?10:paired||basal?4:habit==='feather'?2:3):n
  for(let i=0;i<count;i++){
    const node=paired?Math.floor(i/2)/max(1,Math.ceil(count/2)-1):i/max(1,count-1)
    const t=low+(high-low)*node
    const start=path(t), first=s.bud.length
    const a = id==='iris'?i*PI+.055*i:paired?i*PI-.71+1.48*Math.floor(i/2):
      basal?i*2.4-.21:i*2.63+.39
    const incline=angle*PI/180+.143*sin(4.7*i)+(basal?.28*node:0)
    const axis=V(cos(a)*cos(incline),sin(incline),sin(a)*cos(incline))
    const size=(1-.24*node)*(1+.088*sin(1+4*i))
    const l=length*size
    if(habit==='pad') aquatic(start,i)
    else if(compound) divided(start,axis,l,i)
    else {
      const petiole=basal||soft||id==='orchid'||id==='zinnia'?0:shape==='heart'?.22:.13
      const base=start.clone().addScaledVector(axis,petiole*l)
      if(petiole) s.tube(t=>start.clone().lerp(base,t),.012,stem,4,5)
      const delta=axis.multiplyScalar(l*(1-petiole))
      const bow=(id==='daylily'?.29:id==='iris'?.032:soft?.084:.122)*l
      if(id==='daylily'||id==='bluebell')delta.y*=.68+.22*node
      blade(base,delta,width*size,i,bow)
    }
    // Every leaflet and vein on this branch unfurls from the same live node.
    // A tiny nonzero bud prevents collapsed normals during interpolation.
    if(!small)for(let j=first;j<s.bud.length;j+=3){
      s.bud[j]   =start.x+(s.xyz[j]   -start.x)*.016
      s.bud[j+1] =start.y+(s.xyz[j+1] -start.y)*.016
      s.bud[j+2] =start.z+(s.xyz[j+2] -start.z)*.016
    }
  }
}
