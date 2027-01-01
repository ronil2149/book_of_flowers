import type { Shape } from './composition.ts'
import * as T from 'three'
import type { Design } from './arrangement.ts'

const tau = 2 * Math.PI
const { sin, cos } = Math
const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z)
const color = (s: string) => new T.Color(s)

/** Small surfaces share a single draw call. Each strip gets its own vertices so
 * sharp transitions between a leaf and its central vein keep separate normals. */
export class Details {
  private positions: number[] = []
  private colors: number[] = []
  private indices: number[] = []

  patch(m: number, n: number, sample: (u: number, t: number) => [T.Vector3, T.Color]) {
    for (let j = 0; j <= n; j++) for (let i = 0; i <= m; i++) {
      const [p, ink] = sample(i / m, j / n)
      const a = this.positions.length / 3
      this.positions.push(p.x, p.y, p.z)
      this.colors.push(ink.r, ink.g, ink.b)
      if (i && j) this.indices.push(a - m - 2, a - m - 1, a, a - m - 2, a, a - 1)
    }
  }

  strand(fn: (t: number) => T.Vector3, width: number, c: T.Color, steps = 5, sides = 4, tip = 0.62) {
    const pts = Array.from({ length:steps + 1 }, (_, i) => fn(i / steps))
    const axis = pts.map((_,i) => pts[Math.min(i+1, steps)].clone().sub(pts[Math.max(i-1,0)]).normalize())
    const ref = Math.abs(axis[0].z) > 0.94 ? v(1,0,0) : v(0,0,1)
    const normals: T.Vector3[] = []
    for (const direction of axis) {
      const prev = normals.at(-1) ?? ref
      normals.push(prev.clone().addScaledVector(direction, -prev.dot(direction)).normalize())
    }
    const across = normals.map((p,i)=>axis[i].clone().cross(p))
    this.patch(sides,steps,(u,t)=>{
      const i = Math.round(t * steps), r = width * (1 - t + tip * t)
      return [pts[i].clone().addScaledVector(normals[i],r * cos(tau*u)).addScaledVector(across[i],r * sin(tau*u)), c]
    })
  }
  bead(p: T.Vector3, r: number, c: T.Color) {
    this.patch(5, 3, (u,t) => [p.clone().add(v(sin(Math.PI*t)*cos(tau*u), cos(Math.PI*t), sin(Math.PI*t)*sin(tau*u)).multiplyScalar(r)), c])
  }
  mesh(name: string) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.positions, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3))
    g.setIndex(this.indices)
    g.computeVertexNormals()
    const obj = new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors:true, roughness:0.8, side:T.DoubleSide }))
    obj.name = name
    return obj
  }
}

// Branches of baby's breath split twice. Each tip bears a rosette of five
// ivory petals around a warm ochre centre.
function lace(s: Details, start: T.Vector3, tip: T.Vector3, phase: number) {
  const green = color('#91a15f')
  const branch = (t: number) => start.clone().lerp(tip,t).add(v(0,0.15*sin(Math.PI*t),0))
  s.strand(branch, 0.009, green, 8)
  const petal = color('#fffcf2'), centre = color('#fabc52')
  for (let k = 0; k < 6; k++) {
    const a = phase + 2.4 * k, root = branch(0.64 + k * 0.069)
    const fork = root.clone().add(v(0.21*cos(a),0.19,0.15*sin(a)))
    s.strand(t => root.clone().lerp(fork,t),0.005,green,2)
    for (let j = 0; j < 3; j++) {
      const b = a + j * tau/3
      const p = fork.clone().add(v(0.065*cos(b),0.068 + 0.035*sin(b),0.047*sin(b)))
      s.strand(t => fork.clone().lerp(p,t),0.0036,green,1,3)
      const size = 0.016 + 0.005 * sin(5 * a + b)
      for (let i = 0; i < 5; i++) {
        const c = i * tau/5 + a, r = size * 0.81
        s.bead(p.clone().add(v(r*cos(c),r*sin(c),0.005*cos(b+c))), size*0.81, petal)
      }
      s.bead(p.clone().add(v(0,0,size*0.62)),size*0.44,centre)
    }
  }
}

function foliage(s: Details, tip: T.Vector3, phase: number, round: boolean) {
  const green = color(round ? '#628574' : '#426431')
  const high = color(round ? '#beccb0' : '#9db95f')
  const line = (t: number) => tip.clone().multiplyScalar(t).add(v(
    0.11 * sin(t * Math.PI) * cos(phase),0.23 * sin(t * Math.PI),0.05 * sin(2.3 * phase + t*6) * t))
  s.strand(line, round ? 0.018 : 0.012, green, 14, 5, 0.26)
  const n = round ? 6 : 9
  for (let i = 0; i < n; i++) for (const side of [-1, 1]) {
    const t = 0.43 + 0.565 * i/(n-1)
    const at = line(t)
    const axis = line(t + 0.01).sub(at).normalize()
    const span = v(axis.y, -axis.x, 0.53 * sin(phase + 1.4*i)).normalize().multiplyScalar(side)
    const len = (round ? 0.31 : 0.50) * (1.35 - 0.83 * t)
    const stem = axis.clone().multiplyScalar(round ? 0.44 : 0.78).addScaledVector(span,round ? 0.93 : 0.61)
    const cross = v(stem.y,-stem.x,0.62 * cos(phase + i*1.73)).normalize()
    const normal = cross.clone().cross(stem).normalize()
    const shape = (x: number, y: number) => {
      const width = (round ? 0.48 : 0.143) * Math.sin(Math.PI*y) ** (round ? 0.56 : 0.83)
      return at.clone().addScaledVector(stem,len*y)
        .addScaledVector(cross, len*width*x)
        .addScaledVector(normal, len*(0.11*sin(Math.PI*y) + 0.24*width*x*x))
    }
    s.patch(6,9,(u,t)=>{
      const x = u*2-1
      return [shape(x,t),green.clone().lerp(high,0.11 + 0.13*t + 0.1*x + (x === 0 ? 0.22 : 0) + 0.06*cos(phase+i))]
    })
    if (round) s.strand(y => shape(0,y),0.002,high,7,3)
  }
}

// Upper leaves on the cut stems form a soft collar at the paper edge.
// The lower half of each blade curls forward. The central vein, uneven
// sides and turned tips catch light separately as the user rotates it.
export function leafCollar(shape:Shape){
  const {span,top,heart,n}=shape
  const s=new Details()
  const count=n===1?12:n===2?14:n<5?16:22
  for(let j=0;j<count;j++){
    const a=j*2.399963+.24, front=Math.max(0,-sin(a))
    const length=.89+.21*(.5+.5*cos(7.31*j))
    const tip=v(span*length*cos(a)*1.1,
      heart+((sin(a)>0 ? top-heart-.28+.17*sin(j*6.96) : heart-.83)*sin(a)*length)+.10*cos(j*4),
      -.18-.43*sin(a)+.92*front+.1*sin(7.8*j))
    const root=v(tip.x*.47, .72*shape.height+.22*(1-front),tip.z*.38)
    const mid=v(root.x*.56,root.y*.64,root.z*.6)
    const axis=tip.clone().sub(root)
    if(axis.length()<.42)axis.y+=.41
    const edge=v(axis.y,-axis.x,.43*cos(j*4.71)).normalize()
    const normal=axis.clone().cross(edge).normalize()
    const shade= color(['#183e2c','#284a2c','#1e4632','#3a532b','#264a3b'][j%5])
    const light= color(j%3===0?'#91b18b':'#b0c15e')
    const width=(.127+.095*(.5+.5*sin(j*5.81)))*shape.cuff
    const blade=(x:number,t:number)=>{
      const spread=Math.pow(Math.max(0,sin(Math.PI*t)),.696)
      const w=width*spread*(1+.021*sin(45*t))
      return root.clone().addScaledVector(axis,t)
        .addScaledVector(edge,x*w+(.162*sin(3.61*j))*sin(Math.PI*t))
        .addScaledVector(normal,(.41*Math.abs(x)+.5*sin(j+t*3)*x)*w+.17*sin(Math.PI*t)-.093*t*t*t)
    }
    s.strand(t=>mid.clone().lerp(root,t),.012,shade,4,4)
    s.patch(8,15,(u,t)=>{
      const x=u*2-1
      const vein=Math.pow(Math.abs(cos(22*t-3.81*Math.abs(x))),8)
      const tone=shade.clone().lerp(light,.041+.15*t+.064*x+.054*vein+(x===0?.142:0))
      tone.multiplyScalar(.47+.48*Math.sqrt(t)+.1*cos(j))
      return [blade(x,t),tone]
    })
    s.strand(t=>blade(0,t).add(v(0,0,.003)),.006,shade.clone().lerp(light,.47),10,3,.2)
  }
  return s.mesh('Leaves beneath the blooms')
}

export function sprigs(d: Design, shape: Shape) {
  const s = new Details()
  if (!d.eucalyptus && !d.greenery && !d.gypsophila) return
  const {n,span,top,heart}=shape
  const wide=span*.99
  for (const side of [-1,1]) {
    if (d.eucalyptus) {
      foliage(s, v(side*wide, heart+.35+side*.20, -.09), side*4.3,true)
      foliage(s, v(side*(wide+.095), 1.28 - .15*side,.55), side*1.7,true)
      foliage(s, v(side*wide*.54, top-.15+.12*side, -.36), side*9,true)
    }
    if (d.greenery) {
      foliage(s, v(side*(wide+.12),heart+side*.13,-.05), side*3,false)
      foliage(s, v(side*wide*.75,top-.29-side*.16,-.21),side*6.3,false)
      foliage(s, v(side*wide*.68,1.1+side*.13,.85), side*5,false)
    }
    if (d.gypsophila) {
      // Arc the sprays around the actual crown instead of extending bare
      // stalks outside a tiny bouquet. Keep a clear window at the centre.
      lace(s,v(0,0,0),v(side*wide*.59,.89+.08*side,n<3?.94:1.31),side*4.1)
      lace(s,v(0,0,0),v(side*wide*.90,heart-.26-side*.18,.64),side*7.8)
      lace(s,v(0,0,0),v(side*wide*(side===1?.52:.39),top-.48+.095*side,.13),side*2.56)
      if(n>=4)lace(s,v(0,0,0),v(side*wide*.41,heart-.16+.23*side,1.34),side*6.02)
    }
  }
  return s.mesh('Companion foliage')
}
