/** Surface modeler. The same parametric patches make the high-detail book
 * specimens and the small blooms in the one-pass-per-head bouquet. */
import * as T from 'three'
import type { Flower } from './catalog.ts'
import { spray, branched } from './sprays.ts'
import { greenery } from './foliage.ts'
import { cluster } from './clusters.ts'
import { leafSurface, petalSurface } from './living.ts'
export { breeze } from './living.ts'

const { sin, cos, sqrt, abs, pow, PI, min, max } = Math
const tau = PI * 2,
  golden = 2.39996323
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
const C = (s: string) => new T.Color(s)
type Vec = T.Vector3
const smooth = (t: number) => {
  t = max(0, min(1, t))
  return t * t * (3 - 2 * t)
}
const material = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.78 })
const leaves = leafSurface()
const petalMaterial = petalSurface()
type Point = [Vec, T.Color, Vec?]
type Blade = {
  phase: number
  flex: number
  linear: boolean
  joined?: boolean
  drop?: number
  pin?: [number,number]
}

export class Surface {
  xyz: number[] = []
  bud: number[] = []
  rgb: number[] = []
  uv: number[] = []
  blade: number[] = []
  indices: number[] = []
  grid(m: number, n: number, fn: (u: number, v: number) => Point, blade?: Blade) {
    const start = this.xyz.length / 3
    for (let i = 0; i <= n; i++)
      for (let j = 0; j <= m; j++) {
        const [p, c, q = p] = fn(j / m, i / n)
        this.xyz.push(p.x, p.y, p.z)
        this.rgb.push(c.r, c.g, c.b)
        if (blade) {
          const x = blade.pin?.[0] ?? j / m, y = blade.pin?.[1] ?? i / n
          const u = cos(blade.phase * 3.51) < 0 ? x : 1 - x
          this.uv.push((blade.linear ? 0.5 : 0) + 0.004 + 0.492 * u, y)
          // Fused sectors of the moonflower share a phase and bend weight
          // exactly at each seam. Their centres can flutter independently.
          const edge=blade.joined ? sin(PI*x) : x
          const phase=blade.joined ? .7+edge*sin(blade.phase) : blade.phase
          this.blade.push(phase, blade.flex * y * y * (0.88 + 0.34 * edge), y, blade.pin ? 1 : 0)
        } else {
          this.uv.push(0.198, 0.55)
          this.blade.push(0, 0, 0, 0)
        }
        this.bud.push(q.x, q.y, q.z)
        if (i && j) {
          const a = start + i * (m + 1) + j,
            b = a - m - 1
          this.indices.push(b - 1, b, a, b - 1, a, a - 1)
        }
      }
    if (blade?.drop) {
      // Grow a lens directly on a sampled vertex. A shared phase, fold and
      // bend weight keep each droplet in contact with its support.
      const j = max(1,min(m - 1,Math.round(m * (0.49 + 0.23 * sin(blade.phase * 4.7)))))
      const i = max(1,min(n - 1,Math.round(n * (0.79 + 0.13 * cos(blade.phase * 2.9)))))
      const at = start + j + i * (m + 1)
      const anchor = V().fromArray(this.xyz,at * 3), closed = V().fromArray(this.bud,at * 3)
      const delta = (d: number) => V().fromArray(this.xyz,(at+d)*3).sub(V().fromArray(this.xyz,(at-d)*3))
      const dx = delta(1).normalize(), dy = delta(m + 1).normalize()
      const normal = dx.clone().cross(dy).normalize()
      if (normal.lengthSq() < 0.5) return
      if (normal.z < 0) normal.negate()
      dy.crossVectors(normal,dx)
      const ink = new T.Color().fromArray(this.rgb, at * 3)
      const radius = blade.drop
      this.grid(15, 8, (u,v) => {
        const a = -tau * u, theta = v * 1.74
        const point = dx.clone().multiplyScalar(radius * cos(a) * sin(theta))
          .addScaledVector(dy, 1.08 * radius * sin(a) * sin(theta))
          .addScaledVector(normal, radius * (0.085 + 0.87 * cos(theta)))
        return [anchor.clone().add(point), ink.clone().lerp(C('#dbf2ff'),0.052), closed.clone().addScaledVector(point,0.24)]
      }, {...blade, drop: 0, pin: [j / m, i / n]})
    }
  }
  bead(p: Vec, rx: number, ry: number, rz: number, c: T.Color, k = 6) {
    this.grid(k, Math.max(3, Math.ceil(k / 2)), (u, v) => {
      const a = u * tau,
        b = v * PI
      return [
        V(p.x + rx * cos(a) * sin(b), p.y + ry * sin(a) * sin(b), p.z + rz * cos(b)),
        c.clone().multiplyScalar(0.68 + 0.32 * cos(b)),
      ]
    })
  }
  // In a composite flower each dot is a floret. Older ones split into
  // five tiny lobes and carry bright loose pollen around the outside.
  floret(p: Vec, r: number, c: T.Color, angle: number, age: number, yellow: boolean) {
    const lobe = C(yellow ? '#ffde58' : '#f0a133')
    const maturity = smooth((age - 0.27) / 0.71)
    const depth = 1.04 + 0.39 * sin(angle * 13) + 0.27 * maturity
    const nx = 0.51 * age * cos(angle), ny = 0.51 * age * sin(angle)
    this.grid(10, 3, (u,v) => {
      const a = u * tau + angle
      const tip = 0.5 + 0.5 * cos(5 * u * tau)
      const d = (0.59 + 0.31 * sin(PI * v) + (0.1 + 0.36 * maturity) * tip * v) * r
      const z = r * (-0.44 + (0.27 + 0.45 * tip) * v ** 3 * maturity + depth * v)
      const tone = c.clone().lerp(lobe, (0.13 + 0.43 * maturity) * v * v * tip)
        .multiplyScalar(0.46 + 0.49 * v + 0.16 * tip)
      return [V(p.x + d*cos(a) + nx*z, p.y + d*sin(a) + ny*z, p.z + z), tone]
    })
    if (maturity > 0.41 && sin(angle * 13) > -0.42) {
      const h = r * (depth - 0.03)
      this.bead(V(p.x + h*nx,p.y + h*ny,p.z + h),r*0.39,r*0.38,r*0.46,
        C(yellow ? '#fff5ac' : '#ffc347'), 4)
    }
  }

  // Twin pollen sacs with individual grains. Their long axis runs across
  // the filament so that the anthers have distinct poses in profile.
  anther(p: Vec, c: T.Color, azimuth: number, size: number, count: number) {
    const along = V(cos(azimuth),sin(azimuth),0.2*sin(azimuth*3)).normalize()
    const across = V(-sin(azimuth),cos(azimuth),0)
    const n = along.clone().cross(across)
    const sample = (u: number,v: number,side: number) => {
      const t = 2 * v - 1, radius = 0.24 * sqrt(max(0, 1 - t * t))
      return p.clone().addScaledVector(along,size*t)
        .addScaledVector(across,size*(0.167*side + radius*cos(u)))
        .addScaledVector(n,size*(0.24*t*t + radius*sin(u)))
    }
    for (const side of [-1,1]) {
      this.grid(8,8,(u,v) => [sample(tau*u,v,side),c.clone().multiplyScalar(0.7 + 0.28*sin(tau*u) + 0.11*cos(PI*v))])
      for (let i = 0; i < count; i++) {
        const k = i + 1 + 13 * side
        const b = sample(0.5 * PI + 1.86 * cos(k*golden), (0.8 + 0.83*i) / count,side)
        const r = size * (0.058 + 0.026 * sin(k * 27))
        this.bead(b,r,r,r*1.3,c.clone().lerp(C('#ffc33f'),0.23 + 0.15 * cos(k*7)),4)
      }
    }
  }
  tube(path: (t: number) => Vec, radius: number, ink: string, n = 10, k = 7) {
    const c = C(ink)
    this.grid(k, n, (u, t) => {
      const p = path(t),
        dir = path(t + 0.005)
          .sub(path(t - 0.005))
          .normalize()
      const x = (abs(dir.z) > 0.998 ? V(1, 0, 0) : V(0, 0, 1)).cross(dir).normalize(),
        y = dir.clone().cross(x)
      const r = radius * (1.12 - 0.27 * t)
      return [
        p.addScaledVector(x, r * cos(tau * u)).addScaledVector(y, r * sin(tau * u)),
        c.clone().multiplyScalar(0.65 + 0.42 * t + 0.14 * cos(3 * tau * u)),
      ]
    })
  }
  mesh(name: string, morph = false) {
    const g = new T.BufferGeometry()
    g.setIndex(this.indices)
    g.setAttribute('color', new T.Float32BufferAttribute(this.rgb, 3))
    if (morph) {
      const p = new T.Float32BufferAttribute(this.bud, 3)
      p.name = 'Fold'
      g.setAttribute('position', p)
      g.computeVertexNormals()
      g.morphAttributes.position = [p]
      g.morphAttributes.normal = [g.getAttribute('normal') as T.BufferAttribute]
      g.deleteAttribute('normal')
    }
    g.setAttribute('position', new T.Float32BufferAttribute(this.xyz, 3))
    g.computeVertexNormals()
    const petal = name.startsWith('Petals') || name === 'Florets' || name === 'Heart' && morph
    if (petal) {
      g.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2))
      if (typeof document !== 'undefined') g.setAttribute('blade', new T.Float32BufferAttribute(this.blade, 4))
    }
    const mesh = new T.Mesh(g, petal ? petalMaterial : name==='Foliage'? leaves : material)
    mesh.name = name
    return mesh
  }
}

// A small height field estimates how much sky a point sees through adjacent
// petals. The result lives in the vertex colours and survives GLB export.
function shadeFolds(parts: T.Mesh[], strength: number) {
  const scale = 32, stride = 136
  const roof = new Float32Array(stride * stride)
  const buffers = parts.map(m => m.geometry.attributes)
  for (const {position} of buffers) {
    for (let i = 0; i < position.count; i++) {
      const x = Math.round(64 + scale * position.getX(i))
      const y = Math.round(64 + scale * position.getY(i))
      const z = position.getZ(i)
      const id = x + stride * y
      roof[id] = max(roof[id], z)
    }
  }
  for (const {position,color} of buffers) {
    const ink = color.array
    for (let i = 0; i < position.count; i++) {
      const x = Math.round(64 + scale * position.getX(i))
      const y = Math.round(64 + scale * position.getY(i))
      const z = position.getZ(i)
      let occlusion = 0
      for (let j = -3; j <= 3; j++) {
        for (let k = -3; k <= 3; k++) {
          const d = roof[(y + j) * stride + x + k] - z
          if (d > 0.01) occlusion += d / (0.04 + d + (j*j + k*k) * 0.011)
        }
      }
      const contrast = 1 + strength*(.048 - .943 * occlusion / 49)
      ink[3*i] *= contrast
      ink[3*i+1] *= contrast * contrast
      ink[3*i+2] *= contrast * (0.59 + 0.41 * contrast)
    }
  }
}

// The larger colour gradients remain in the geometry for the software renderer.
// Broad or notched flowers have a finite, curved outside edge. A radial
// grid pinched to a point at its tip cannot show a cleft or a toothed margin.
// Parameters are breadth, position of greatest fullness, shoulder and corner recession.
const outlines: Record<string,[number,number,number,number]> = {
  'daisy':[.88,1.29,.53,.092], 'aster':[.93,1.05,.32,.069],
  'black-eyed-susan':[.94,1.28,.41,.105], 'sunflower':[.97,1.12,.18,.115],
  'magnolia':[.99,1.07,.31,.155], 'daffodil':[.98,1.16,.23,.125],
  'iris':[1.03,1.41,.42,.154], 'orchid':[1.05,1.16,.32,.166],
  'poppy':[1.11,1.22,.57,.202], 'iceland-poppy':[1.14,1.2,.55,.196],
  'california-poppy':[1.15,1.25,.57,.187], 'evening-primrose':[1.17,1.32,.64,.185],
  'anemone':[1.03,1.15,.50,.174], 'hibiscus':[1.07,1.28,.61,.204],
  'azalea':[1.02,1.38,.60,.176], 'cherry-blossom':[1.09,1.30,.58,.17],
  'cosmos':[1.01,1.16,.66,.117], 'chocolate-cosmos':[1.11,1.16,.57,.143],
  'sweet-william':[1.21,1.47,.75,.136], 'carnation':[1.05,1.38,.73,.135],
  'marigold':[1.02,1.37,.63,.154], 'zinnia':[1.04,1.18,.55,.10],
  'dahlia':[1.1,1.17,.3,.12], 'strawflower':[.88,1.07,.15,.089],
  'forget-me-not':[1.13,1.20,.49,.161], 'plumeria':[1.12,1.1,.47,.181],
  'jasmine':[1.14,1.08,.25,.142], 'clematis':[1.03,1.14,.25,.111],
}

function corolla(s: Surface, f: Flower, k: number, small: boolean, gathered: boolean) {
  const form = f.form,
    rose = form === 'rose',
    peony = form === 'peony',
    cup = form === 'tulip',
    full = rose || peony || form === 'carnation',
    pointed = ['lily', 'star', 'magnolia', 'lotus', 'iris'].includes(form),
    radiate = ['daisy', 'sunflower', 'dahlia'].includes(form),
    wavy = ['carnation', 'poppy', 'iris', 'cosmos', 'peony'].includes(form)
  const id = f.id, camellia = id === 'camellia', ranunculus = id === 'ranunculus'
  const n = rose ? max(3, f.petals - k) : ranunculus ? f.petals-k : full || form === 'dahlia' ? max(4, f.petals - 2 * k) : f.petals
  const profile = outlines[id]
  const centerInk = C(f.center)
  const level = k / f.layers
  const base = C(f.color),
    dark = C(f.shadow),
    light = C(f.light)
  const slices = small ? (n > 12 ? 6 : 10) : gathered ? (n > 12 ? 10 : wavy ? 19 : 16) : n > 12 ? 16 : wavy ? 34 : 30
  const rows = small ? (n > 12 ? 8 : 10) : gathered ? (n > 12 ? 11 : 15) : n > 12 ? 16 : 25
  const linear = ['tulip','lily','iris','daffodil','lotus','orchid'].includes(form) || radiate
  const flexibility = cup ? 0.63 : (wavy ? 1.27 : 1) * (1 - level * 0.74)
  const joined = f.id === 'moonflower' 
  for (let i = 0; i < n; i++) {
    const seed = i * 17.4 + k * 21.6 + 0.031 * f.name.length,
      offset = 0.063 * sin(seed),
      phase = cos(seed * 3.2)
    const hasDew = !small && level < 0.61 && (i + k * 3 + f.name.length) % (n > 10 ? 5 : 3) === 0
    let a = (tau * i) / n + k * golden + 0.065 * sin(seed * 0.3) + 0.25
    if (form === 'iris') a = (tau * i) / 3 + PI * (k ? 0.5 : -0.5)
    if (cup) a = tau * i / 3 + k * PI / 3 + .045 * phase
    if (id === 'cherry-blossom' || id === 'sweet-william') a = tau*i/n + 0.2 + 0.014*phase
    if (form === 'orchid') a = (tau * i) / 5 + PI / 2
    if (form === 'lily') a = (tau * i) / 6 + 0.18
    if (id === 'cornflower') {
      // A ring of sterile trumpet florets surrounds the narrow fertile ones.
      const dir=V(cos(a),sin(a),.33+.25*k).normalize()
      const side=V(-sin(a),cos(a)), up=dir.clone().cross(side)
      const scale=(1+offset)*(1-.31*k)
      s.grid(small ? 15 : 35, small ? 7 : 17, (uu,v)=>{
        const angle=tau*uu+seed, teeth=.5+.5*cos(5*tau*uu)
        const r=scale*(.023+.117*v*v+.064*v**4*teeth)
        const p=dir.clone().multiplyScalar(.07+scale*(.75*v+.186*v**5*teeth))
          .addScaledVector(side,r*cos(angle)).addScaledVector(up,.108*sin(PI*v)+r*sin(angle))
        const tone=dark.clone().lerp(base,smooth(1.42*v)).lerp(light,.42*v**4*teeth)
        return [p,tone,V(.15*cos(a),.15*sin(a),.68*v)]
      },{phase:seed%tau,linear:true,flex:.65,drop:hasDew ? .011:0})
      continue
    }
    const first=s.xyz.length/3
    s.grid(slices, rows, (uu, v) => {
      const u = uu * 2 - 1,
        edge = abs(u),
        tip = sin(v * PI),
        spread = sin(v * PI * 0.5)
      const pleat =
        sin(11 * u + v * 2 + seed) * 0.54 + cos(u * 17 - 2 * v + phase) * 0.27 + sin(u * 29 + seed) * 0.19
      const wave = (wavy ? 0.082 : 0.025) * pleat * v * v
      const rim = pow(v, 6),
        vein = sin(28 * u + v * 4 + phase) * sin(9 * u + seed)
      let rad, z, ang
      const size = (1 + offset) * (1 - level * (full ? 0.85 : form === 'dahlia' ? 0.87 : 0.58))
      if (rose) {
        // The base of each petal curls around the one next to it. The
        // leading edge rides further out and below the next petal's lip.
        const outer = 1-level
        const t = v * (1 - (camellia ? .30 : .22) * edge ** 2.42)
        const rolled = smooth((t - 0.67) * 3.03)
        const lip = (0.048*cos(seed+3.3*u) + 0.017*pleat)*v*v
        ang = a + u * PI/n * (1.15+0.37*spread) + (0.57+0.314*level)*t + level*0.7
        rad = size*(0.05 + 0.83 * sin(t*(1.48+0.32*level)) + 0.119*u*t +
          (0.159*outer+0.026)*rolled + 0.04*phase*t + lip)
        z = (0.71 + 0.40*level + offset)*t + 0.084*tip -
          outer*(0.45+0.09*phase)*t**5 - (0.08+0.052*outer)*u*t +
          (0.07*cos(u*4+seed)+0.025*sin(10*u+seed))*t*t - 0.03*edge*t
        // Tea roses unfurl asymmetrically, sometimes with a shallow central nick.
        const fold = smooth((v-.57)/.43)
        rad += outer*fold*(.048*phase+.026*cos(4*u+seed)-.013*cos(8*u+seed))
        z += outer*fold*(.089*phase-.038*Math.exp(-42*(u+.16*phase)**2)+.036*sin(7*u+seed))
        if(camellia){
          ang=a+u*PI/n*(1.21+.55*spread)+.18*t+.037*phase
          rad=(1-.71*level)*(.09+.89*spread-.25*edge**2*v+.05*u*v+.035*phase*v)
          z=(.15+.58*level)*v+.14*tip+.11*edge**2*v+.061*u*v+.05*phase*spread
        }
      } else if (cup || peony) {
        const outer = 1-level
        if (cup) {
          const crocus = id==='crocus'
          const t=v*(1-(crocus ? .29:.21)*edge**2.6)
          const bowl = sin(t*(crocus?1.56:2.17))
          const flute = .012*(cos(3*PI*u)-1)*tip
          ang=a+u*(crocus?1.00:1.19)*(1-.39*rim)+(.15+.14*phase)*v
          rad=(1-.19*k)*(.043+(crocus ? .56:.655)*bowl+.088*u*t+.043*phase*t+flute)
          z=1.18*t+.072*phase*t+wave+.033*tip + .025*sin(5*u+seed)*rim
        } else {
          // The cupped edge bends in towards the heart, then rolls out at the lip.
          const cap = pow(edge, 2.7),
            ruffle = (peony ? 0.048 : 0.016) * pleat * v ** 3
          rad =
            size *
            (0.058 +
              0.85 * sin(v * (1.64 + level * 0.3)) +
              0.09 * u * v -
              0.23 * cap * spread +
              (0.16 - 0.21 * level) * rim +
              0.044 * phase * v +
              ruffle)
          z =
            (0.53 + level * 0.59 + offset) * v +
            0.118 * tip -
            0.18 * cap * spread +
            (0.04 + 0.073 * outer) * u * v -
            0.18 * rim * outer +
            ruffle
          ang = a + u * 1.59 * PI/n * (.66+.38*spread) + (.19+.084*phase)*v + .03*pleat*v*v
          if (ranunculus) {
            rad = (.057 + .91 * sin(v*(1.73+.38*level)) + .042*u*v - .115*cap*spread)*(1-.97*level)
            z = (.37+.56*level)*v + .123*tip - .126*cap*spread + .026*u*v
          }
          z += (ranunculus ? .024 : .084) * phase * spread + 0.031 * sin(6 * u + seed) * v
        }
      } else {
        const width = f.width * (form === 'orchid' ? (i === 1 || i === 4 ? 1.22 : 0.55) : 1)
        const taper = profile ? profile[1] : pointed ? 1.05 : 1.33
        const shoulder = profile ? profile[2] : 0
        const curve = profile ? profile[0]*pow(max(0,sin(PI*pow(v,taper)*(1-Math.asin(shoulder**1.55)/PI))),.645)
          : pow(max(.0001,sin(PI*pow(v,taper))),pointed ? .79:.46)
        const r0 = form === 'sunflower' ? 0.25 : form === 'daisy' ? 0.11 : 0.035
        const len = (1 - r0) * size * (form === 'orchid' ? (i === 1 || i === 4 ? 1.1 : 0.87) : 1)
        let reach = r0 + v * len + (wavy ? (form==='poppy' ? .037:.018)*pleat*v : 0)
        if (profile) reach -= profile[3] * len * edge**2.7 * v**4
        if (form === 'poppy') reach *= (i%2 ? 1 : .91)
        if (id === 'cosmos' || id === 'chocolate-cosmos') reach -= .026*rim*cos(PI*u*3)
        if (form === 'hibiscus') reach += .024*pleat*v*v
        if (form === 'iris' && !k) reach += .155*sin(PI*v)-.25*v**4
        const lateral = u * width * curve * .5 * size * (1 + (wavy ? .032 * sin(22*v+seed) : 0))
          * (form==='lily' && i%2 ? 1.23 : 1)
        let lift = (0.15 + 0.15 * phase) * v + (0.3 + level * 0.28) * tip * 0.46 + wave
        if (form === 'lily') lift = 0.54 * sin(v * 2.96) + 0.05 * cos(6 * u) * v
        if (form === 'lotus' || form === 'magnolia') lift += 0.16 * v + level * 0.93 * v
        if (form === 'anemone' || form === 'poppy' || form === 'hibiscus') lift += 0.27 * v + 0.1 * tip
        if (form === 'dahlia') lift += level * 0.74 * v + 0.22 * v ** 5
        if (form === 'carnation') lift += .57*v*level + (id==='sweet-william' ? .028:.1)*pleat*v
        if (form === 'poppy') lift += (i%2 ? -.065:.055)*v + .017*cos(u*22+4*v+seed)*spread
        if (form === 'orchid' && (i===1||i===4)) lift += .145*edge**2*v-.14*rim
        if (id === 'zinnia') lift -= .22*level*v
        if (form === 'iris') {
          lift += k === 0 ? .27*tip-.48*v**3 : .77*v
          if (k) reach = .54*sin(PI*.84*v)+.11*v
        }
        const roll = (radiate ? 0.089 : 0.145) * edge ** 2 * curve
        z = lift + roll + (wavy ? 0.048 : 0.02) * sin(10 * u + seed) * curve + (0.115 * u + 0.059 * k) * spread
        rad = sqrt(reach ** 2 + lateral ** 2)
        ang =
          a +
          Math.atan2(lateral, reach) +
          0.09 * sin(v * 3 + seed) * v +
          (form === 'star' || form === 'hibiscus' ? 0.32 * v : 0)
      }
      // Small variations follow each blade, including its folded silhouette.
      const rib = cos(u * 6.3 + 0.31 * sin(5 * v + seed))
      z += (0.014 * rib + 0.019 * u * phase) * spread + 0.014 * pleat * rim
      ang += 0.027 * v * sin(seed + 3 * v)
      if (peony && !ranunculus) {
        z += (0.055 * pleat + 0.065 * sin(4 * u + seed)) * v * (0.4 + level)
        rad *= 1 + 0.07 * sin(9 * u + phase) * level * v
      }
      if (radiate) z += (0.022 * cos(3 * PI * u) * tip - 0.09 * rim) * (1 - level)
      if (form === 'dahlia') z += 0.14 * edge ** 3 * spread - 0.08 * tip
      if (form === 'carnation') rad += (.017*cos(8*PI*u+phase)+.017*pleat)*rim
      if (form==='iris') {
        z+=(k ? .04:.069)*cos(13*u+seed)*v*v
        if(k) z-=.19*edge**2*v
        else z+=.051*tip
      }
      if (id==='sunflower' || id==='daisy' || id==='black-eyed-susan') z-=.074*edge*edge*tip
      if (form==='lily') z-=.063*edge**2*tip
      if (form === 'iris' && !k) z -= 0.18 * v ** 4
      if (form === 'poppy') z += 0.068 * sin(6 * u + seed) * v * v
      if (form === 'lily') z -= 0.22 * rim
      if (f.id === 'chamomile') {
        // A mature head has a raised centre and a single skirt of white rays.
        const width = 0.112 * (0.45 + 0.55 * sin(2.2 * v)) * (1 - 0.28 * rim)
        const r = 0.205 + 0.735 * v * size - (0.031 * cos(3 * PI * u) + 0.043 * edge ** 4) * rim
        ang = a + Math.atan2(u * width, r) + 0.028 * phase * spread
        rad = Math.hypot(r, u * width)
        z = 0.025 + 0.072 * tip - (0.16 + 0.13 * phase) * v ** 2 +
          0.024 * edge ** 2 + 0.009 * cos(3 * PI * u) * spread + 0.033 * u * v
      }
      switch (f.id) {
        case 'camellia': break
        case 'gardenia': ang += 0.43 * v; z += 0.115 * u * v; break
        case 'ranunculus': z += .022*spread-.018*pleat*rim; break
        case 'crocus': z += .06*spread; break
        case 'black-eyed-susan': z -= 0.19 * v ** 2; break
        case 'aster':
          z=.21*v+.14*phase*v+.06*tip+.054*u*v+.053*edge**2*tip
          ang=a+Math.atan2(u*(.016+.058*sin(2.6*v)),.176+.71*v)+.052*phase*v*v
          rad=.147+.831*v*size-.049*edge**3*rim
          break
        case 'daisy':
          z=.075*phase*v+.119*tip+.018*u*v+.025*edge**2*spread+.009*cos(2*PI*u)*tip
          ang=a+Math.atan2(u*(.027+.058*sin(2.36*v)),.18+.8*v)+.031*phase*spread
          rad=.152+.844*v*size-(.013*cos(2.9*PI*u)+.053*edge**3)*rim
          break
        case 'sunflower': z += 0.085 * phase * rim; rad *= 1 - 0.045 * edge * spread; break
        case 'magnolia': z += .18*sin(v*2.7)-.165*level*v; break
        case 'water-lily': z -= 0.19 * v * (1 - level); break
        case 'zinnia': z -= .195*v**4+.07*edge**2*spread; break
        case 'strawflower': z += 0.19 * edge * tip; break
        case 'california-poppy': rad *= 1 - .22 * spread; z += .38*v-.13*edge**2*v; break
        case 'iceland-poppy': z -= 0.15 * v; rad += 0.035 * pleat * v; break
        case 'evening-primrose': rad -= 0.09 * rim * (1 - edge); z -= 0.12 * v; break
        case 'cherry-blossom':
          rad-=.146*rim*max(0,1-3.7*edge)
          z-=.09*spread+.055*edge*edge*v
          ang-=.08*sin(3*v+seed)*v
          break
        case 'chocolate-cosmos': z += 0.105 * v - 0.04 * rim; break
        case 'cosmos': z -= .065*spread; break
        case 'marigold': z += (.09*sin(10*u+phase) + .22)*spread; rad-=.038*cos(PI*u*3)*v**2; break
        case 'sweet-william': z=.126*tip+.076*phase*v+.082*u*v+.039*pleat*v+.082*edge**2*spread; break
        case 'clematis': ang -= 0.24 * v; z += 0.088 * edge * tip; break
        case 'daylily': rad *= 0.88; z += 0.19 * sin(v * 4); break
        case 'jasmine': ang += 0.18 * v; z -= 0.1 * spread; break
        case 'plumeria': ang += .31*v; z += .18*u*spread-.059*rim; break
        case 'azalea': rad *= 0.92; z += 0.16 * spread + 0.06 * pleat * v; break
        case 'forget-me-not': z -= 0.095 * spread; break
        case 'moonflower': {
          // Five adjoining sectors make one continuous trumpet.
          const angle = (i + uu) * tau / 5
          ang = angle + 0.29 * v
          rad = 0.08 + 0.85 * v ** 1.5 + 0.088 * cos(5 * angle) * v ** 3
          z = 0.74 * spread + 0.034 * cos(5 * angle) * v
          break
        }
      }
      if(id==='plumeria'||id==='jasmine') {
        const throat=1-smooth(2.8*v)
        z+=throat*(.104+.16*v-.04*edge*edge)
        ang+=.041*sin(3*u)*spread
      }
      if(id==='sweet-william') z+=.071*(1-smooth(v*3))
      const p = V(cos(ang) * rad, sin(ang) * rad, z)
      const br = (0.12 + 0.26 * tip + 0.055 * v) * (1 - level)
      const q = V(br * cos(ang), br * sin(ang), v * (0.94 - 0.12 * level) + 0.11 * tip - 0.05 * edge)
      const tone = dark.clone().lerp(base, smooth(v * (rose ? 1.07 : 1.23) + 0.025 + offset))
      const gleam = 0.035 + 0.45 * rim + 0.17 * edge ** 8 + 0.026 * vein + max(0, pleat) * 0.053
      tone
        .lerp(light, min(0.92, gleam * (rose ? 0.61 : 1)))
        .multiplyScalar(
          (0.91 + 0.14 * phase + 0.06 * pleat + 0.05 * vein) *
            (1 - (rose ? 0.44 : 0.18) * level) *
            (1 - (rose ? 0.32 : 0.14) * edge ** 3),
        )
      if (rose) {
        tone.lerp(light,0.095*v**14)
        if (id === 'red-rose') {
          tone.g *= .52 + .18*spread
          tone.b *= .54 + .18*spread
        }
      }
      // Pigment follows the petal ribs, and the pale guard edges catch sky light.
      if(!joined) {
        const ribs = .5+.5*cos(34*u+phase+2*sin(4*v+seed+u))
        tone.multiplyScalar(1+.028*sin(seed*47)+.042*(ribs-.5)*tip)
        tone.lerp(light,.076*edge**12*spread+.049*rim**3)
        if (id==='forget-me-not') tone.lerp(C('#fffbea'),.98*(1-smooth((v-.14)*7)))
        if (id==='cherry-blossom') tone.lerp(C('#d74266'),.83*(1-smooth(2.6*v))*(.73+.27*ribs))
        if (id==='tulip') tone.lerp(C('#ffb249'),.12*ribs*tip**2)
        if (id==='crocus') tone.lerp(C('#ffefba'),.28*(1-smooth(2.1*v)) + .09*ribs**5)
        if (id==='magnolia'||id==='gardenia'||id==='jasmine'||id==='lily') tone.lerp(C('#e9e8aa'),.29*(1-smooth(v*2.3)))
        if (id==='poppy') tone.lerp(C('#260d1a'),.96*(1-smooth(13*(v-.23+.1*edge*edge))))
        if (id==='water-lily') tone.lerp(C('#ffbe26'),.71*(1-smooth(v*1.6)))
        if (id==='lotus') tone.lerp(C('#e64477'),.42*smooth(v**6)).lerp(C('#fffbf2'),.62*(1-smooth(v*1.6)))
        if (id==='gardenia') tone.lerp(C('#fff8e4'),.26*tip)
        if (id==='zinnia') tone.lerp(C('#b82120'),.34*(1-smooth(v*1.5)))
        if (id==='iceland-poppy') tone.lerp(C('#ffbc39'),.77*(1-smooth(v*2.6)))
        if (form==='orchid') {
          const d=abs(sin((6*u+u*v*2+2*sin(v*4+phase))*PI))
          tone.lerp(C('#8f165f'),(.23+.45*(1-v))*d**18*(1-smooth(v)))
            .lerp(C('#ffecf5'),.52*(1-smooth(v*2.8)))
        }
      }
      if (f.id === 'plumeria' || (form === 'iris' && !k && edge < 0.13))
        tone.lerp(C(f.center), max(0, 1 - v * 1.72))
      if (form === 'poppy' && v < 0.31) tone.lerp(C(f.center), max(0, 0.83 - v * 2.7))
      if (form==='lily' && v < .68) tone.lerp(C(id==='daylily'?'#ffc900':'#acb448'),.61*max(0,1-3*edge)*(1-smooth(v*1.59)))
      if (cup && v < 0.34) tone.lerp(C(f.center), smooth(1 - v * 3.3) * (1 - edge * edge))
      if (form === 'iris' && !k && v < 0.65) {
        const beard = max(0, 1 - 5.6 * edge) * smooth((0.66 - v) * 6)
        tone.lerp(C('#ffc645'), beard)
        tone.multiplyScalar(1 - 0.28 * max(0, vein) * (1 - v))
        p.z += 0.042 * beard
      }
      if (f.id === 'daisy') tone.lerp(C('#ee9aaf'), 0.38 * rim)
      if (f.id === 'chamomile') tone.lerp(C('#fffef8'), 0.72 * smooth(v * 3))
      if (f.id === 'daylily' || f.id === 'moonflower') tone.lerp(C('#f6e48a'), 0.47 * max(0,1 - 8 * edge))
      if (id==='sweet-william') {
        tone.lerp(C('#680f32'),.93*smooth((.65-v)*12)).lerp(C('#fff1e8'),.98*smooth((v-.8)*7)+.91*(1-smooth(v*3)))
      }
      if (f.id === 'hibiscus' || f.id === 'azalea') {
        tone.lerp(id==='hibiscus'?C('#790623'):centerInk, .91 * (1 - smooth(v * 2.45)))
        if (f.id === 'azalea' && i === 1 && v < 0.7 && sin(u * 36) * sin(v * 36) > 0.76)
          tone.lerp(C('#731e45'), 0.68)
      }
      return [p, tone, q]
    }, {
      phase: seed % tau, linear, joined, flex: joined ? .57 : flexibility,
      drop: hasDew ? (0.015 + 0.009 * (0.5 + 0.5 * phase)) * (1 - level * 0.67) : 0
    })
    // The beard grows from the upper surface of an iris fall. Sampling
    // the two morph buffers keeps the villi rooted while the flower opens.
    if(!small && id==='iris' && !k) {
      const n=gathered?20:47
      for(let j=0;j<n;j++) {
        const t=.14+.43*j/n, x=.5+.046*sin(4*j)
        const idx=first+Math.round(t*rows)*(slices+1)+Math.round(x*slices)
        const p=V().fromArray(s.xyz,idx*3),q=V().fromArray(s.bud,idx*3)
        const hair=V(.009*cos(j),.01*sin(j),.039+.016*cos(j*11))
        const hairStart=s.blade.length
        s.grid(4,2,(u,v)=>{
          const w=(1-.81*v)*.009
          const tip=V(w*cos(tau*u),w*sin(tau*u),0).addScaledVector(hair,v)
          return [p.clone().add(tip),C('#eb9d17').lerp(C('#ffe885'),v),q.clone().addScaledVector(tip,.18)]
        },{phase:seed%tau,linear:true,flex:0})
        for(let k=hairStart;k<s.blade.length;k+=4){
          s.blade[k+1]=s.blade[idx*4+1]
          s.blade[k+2]=s.blade[idx*4+2]
        }
      }
    }
  }
}

function center(s: Surface, f: Flower, small: boolean) {
  const form = f.form, c = C(f.center)
  const sun = form === 'sunflower', disk = ['sunflower', 'daisy', 'cosmos', 'dahlia'].includes(form)
  if (f.id === 'chamomile' || f.id === 'black-eyed-susan') {
    const yellow = f.id === 'chamomile'
    const r = yellow ? 0.295 : 0.32, h = yellow ? 0.305 : 0.42
    const count = small ? 48 : 290
    s.bead(V(0, 0, 0.055), r, r, h, c.clone().multiplyScalar(0.75), small ? 12 : 32)
    for (let j = 0; j < count; j++) {
      const a = j * golden, t = sqrt((j + 0.5) / count)
      const radius = r * t
      const height = 0.053 + h * sqrt(1 - t * t) + 0.008 * sin(17 * j)
      const size = (small ? 0.039 : 0.018) * (0.93 + 0.13 * sin(j * 21))
      const ink = c.clone().lerp(C(yellow ? '#ffec62' : '#ab6425'), 0.11 + 0.42 * t ** 4 + 0.1 * cos(a))
      const p = V(radius * cos(a), radius * sin(a), height)
      if (small) s.bead(p,size,size,size*1.55,ink,3)
      else s.floret(p,size,ink,a,t,yellow)
    }
    return
  }
  const id = f.id
  if (form === 'tulip') {
    const crocus = f.id === 'crocus', n = crocus ? 3 : 6
    s.tube(t => V(0, 0, 0.84 * t), 0.032, crocus ? '#e87b15' : '#afb54b')
    if (crocus) {
      for(let j=0;j<3;j++){
        const a = (j+.5)*tau/3
        s.grid(small?5:10,7,(u,v)=>{
          const d=.013+.024*v**3, r=.128*v**1.33
          return [V(r*cos(a)+d*cos(tau*u),r*sin(a)+d*sin(tau*u),.76+.232*v+.008*sin(5*tau*u)*v),C('#e85508').lerp(C('#ffad16'),v**3)]
        })
      }
    } else {
      s.bead(V(0,0,.63),.071,.071,.214,C('#aab340'),small?5:10)
      for(let j=0;j<3;j++)s.bead(V(.047*cos(j*tau/3),.047*sin(j*tau/3),.845),.054,.05,.032,C('#e3db7c'),small?5:10)
    }
    for (let i = 0; i < n; i++) {
      const a = tau * i / n
      const point = V(0.195 * cos(a), 0.195 * sin(a), 0.75 + 0.043 * sin(i * 4))
      s.tube(t => point.clone().multiplyScalar(t), 0.013, '#e5be64', 4, 5)
      for (const side of [-1,1]) {
        const p=point.clone().add(V(.021*side*sin(a),-.021*side*cos(a),.015))
        s.bead(p,.024,.024,.126,c,small?5:11)
      }
    }
    return
  }
  // Lotus carpels are held in recesses of a flat receptacle. In Nymphaea
  // the inner petals grade into long, narrow yellow stamens.
  if (form==='lotus') {
    const pad=id==='lotus', top=pad ? .56:.46, r=pad ? .188:.115
    s.grid(small?12:32,8,(u,v)=>{
      const d = r*(.38+.62*v)
      return [V(d*cos(tau*u),d*sin(tau*u),top*v),C('#af7613').lerp(c,v)]
    })
    s.bead(V(0,0,top),r,r,.031,pad?C('#f1cf42'):c,small?12:30)
    if (pad) for(let i=0;i<17;i++){
      const a=i*golden,d=r*.87*sqrt(i/17)
      const p=V(d*cos(a),d*sin(a),top+.029*sqrt(1-(d/r)**2))
      s.bead(p,.022,.022,.007,C('#ab7914'),small?4:7)
      s.bead(p.add(V(0,0,.006)),.012,.012,.009,C('#e2ad36'),small?3:6)
    }
    const n=small?16:pad?68:44
    for(let i=0;i<n;i++){
      const a=golden*i, d=(pad ? .225:.11)+.155*i/n, z=top+(pad ? .015:.168)+.056*sin(a*9)
      const x=cos(a),y=sin(a)
      if (pad) {
        s.tube(t=>V(x*d*t,y*d*t,z*t),.007,'#edaa18',4,3)
        s.bead(V(x*d,y*d,z),.015,.015,.067,C('#ffce44'),small?4:6)
        if(!small)s.bead(V(x*d,y*d,z+.061),.014,.014,.023,C('#fff6c2'),5)
      } else {
        s.grid(small?3:5,small?4:8,(u,v)=>{
          const w=(u-.5)*.112*sin(PI*v)**.53, q=d*v**1.85
          return [V(q*x-w*y,q*y+w*x,z*v+.03*sin(PI*u)*v),C('#de6e0b').lerp(C('#ffda4f'),v)]
        })
      }
    }
    return
  }
  if (id==='evening-primrose') {
    s.bead(V(0,0,.065),.158,.158,.092,C('#e29914'),small?8:16)
    s.tube(t=>V(.055*t*t,.06*t,.57*t),.014,'#c7bd43')
    for(let i=0;i<4;i++){
      const a=i*PI/2+.31
      s.tube(t=>V(.055+.143*cos(a)*t,.06+.143*sin(a)*t,.57+.035*sin(PI*t)),.018,'#fff590',6,5)
    }
    for(let i=0;i<8;i++){
      const a=i*PI/4+.13
      const p=V(.265*cos(a),.265*sin(a),.38+.045*cos(11*i))
      s.tube(t=>p.clone().multiplyScalar(t).add(V(0,0,.058*sin(PI*t))),.01,'#f5d353',5,4)
      if(small)s.bead(p,.049,.034,.038,c)
      else s.anther(p,c,a+PI/2,.063,10)
    }
    return
  }
  if(form==='poppy' || form==='anemone'){
    const dark=id==='poppy', anemone=form==='anemone', california=id==='california-poppy'
    const pod=anemone?c:C(california?'#d69b26':'#99a44f')
    const r=anemone ? .161:california ? .042:.108, h=anemone ? .246:california ? .35:.208
    s.bead(V(0,0,h*.64),r,r,h*.81,pod,small?10:24)
    if(anemone){
      const count=small?27:109
      for(let i=0;i<count;i++){
        const a=golden*i,v=sqrt(i/count)
        s.bead(V(r*v*cos(a),r*v*sin(a),h*(.64+.8*sqrt(1-v*v))),.018,.018,.03,c.clone().lerp(C('#6d6887'),.25+.23*sin(i*3)),small?3:5)
      }
    } else if(!california) {
      const z=1.42*h
      s.bead(V(0,0,z),r*1.17,r*1.17,.027,C('#b3ad62'),small?10:22)
      for(let i=0;i<11;i++){
        const a=i*tau/11
        s.tube(t=>V(1.14*r*t*cos(a),1.14*r*t*sin(a),z+.035-.019*t*t),.008,dark?'#452434':'#cb9124',4,4)
      }
    }
    const n=small?18:anemone?68:58
    for(let j=0;j<n;j++){
      const a=golden*j,d=(anemone ? .179:california ? .068:.146)+.16*j/n
      const z=(california ? .43:anemone ? .29:.32)+.065*sin(7*j)-.07*j/n
      const p=V(d*cos(a),d*sin(a),z)
      s.tube(t=>V(p.x*(.17+.83*t),p.y*(.17+.83*t),z*t+.024*sin(PI*t)),.0058,dark?'#501830':anemone?'#554481':'#ffc132',4,3)
      const dust=dark?C('#2c1c37'):anemone?C('#302446'):c
      s.bead(p,.016,.017,.037,dust.clone().lerp(C(dark||anemone?'#857293':'#ffe262'),.21+.19*sin(j)),small?4:6)
    }
    return
  }
  if(id==='cornflower'||id==='camellia'||id==='magnolia'||id==='iris'){
    const corn=id==='cornflower',magnolia=id==='magnolia',iris=id==='iris'
    const n=iris?3:small?13:magnolia?81:corn?49:62
    const tone=corn?C('#503490'):iris?C('#fff0c3'):c
    if(magnolia) {
      s.bead(V(0,0,.39),.132,.132,.293,C('#af9349'),small?9:19)
      if(!small)for(let i=0;i<79;i++) {
        const a=golden*i,t=i/79,d=.144*sqrt(1-t*t)
        const p=V(d*cos(a),d*sin(a),.38+.302*t)
        s.bead(p,.024,.024,.036,C('#b69c48').lerp(C('#ffefb5'),t),6)
        s.bead(p.add(V(.017*cos(a),.017*sin(a),.039)),.011,.012,.024,C('#f8df88'),4)
      }
    } else {
      s.bead(V(0,0,.102),.154,.154,.116,C(corn?'#221439':iris?'#53378a':'#d98924'))
    }
    for(let i=0;i<n;i++) {
      const a=i*golden, d=(magnolia ? .13:.026)+(magnolia ? .113:.228)*sqrt(i/n)
      const z=(magnolia ? .4:corn ? .48:iris ? .29:.5)-.112*i/n+.042*cos(13*i)
      const p=V(d*cos(a),d*sin(a),z)
      s.tube(t=>V(p.x*(.43+.57*t),p.y*(.43+.57*t),z*t),corn ? .013:.009,corn?'#54278a':iris?'#f3e9b2':'#ffdf95',4,4)
      s.bead(p,.021,.021,corn ? .058:.044,tone,small?4:6)
      if(corn&&!small)s.bead(p.add(V(0,0,.073)),.012,.013,.042,C('#ebeafa'),5)
    }
    return
  }
  if (form === 'rose' || form === 'peony' || (form === 'carnation' && id !== 'sweet-william')) {
    // A rolled central petal hides the stem even when viewed from above.
    const p = C(f.shadow),
      l = C(f.color)
    s.bead(V(0, 0, 0.07), 0.23, 0.23, 0.09, p, 8)
    if (form==='carnation' || id==='peony'){
      const n=small?9:19
      for(let j=0;j<n;j++){
        const a=golden*j,r=.29*sqrt((j+.5)/n)
        const h=(id==='peony' ? .936:.77)+.046*sin(5*j)-.114*r
        s.grid(small?5:15,small?5:11,(u,v)=>{
          const x=u*2-1,d=v*(r+.054*cos(5*x+a)+.059*x)
          const z=h*v-.101*x*x*v+.045*sin(13*x+j)*v**3
          const w=.131*x*v
          return [V(d*cos(a)-w*sin(a),d*sin(a)+w*cos(a),z),p.clone().lerp(l,v**2).lerp(C(f.light),.39*v**7)]
        })
      }
      return
    }
    s.grid(small ? 40 : 90, small ? 6 : 14, (u, v) => {
      const a = u * PI * 5.7 + 0.61 * sin(PI*v) - 0.28 * v,
        r = (0.016 + u * 0.19) * (0.13 + v * 0.87) * (1 + 0.16 * cos(PI*6*u) + 0.098 * sin(PI*15*u+v)),
        z = 1.031 - 0.218 * u + 0.039 * sin(15*u) + 0.022 * cos(32*u)
      const ink = p.clone().lerp(l,0.11 + 0.56*v*v).lerp(C(f.light),0.22*v**9)
      return [V(r * cos(a), r * sin(a), v * z), ink]
    })
    return
  }
  if (f.id === 'cherry-blossom' || f.id === 'clematis' || f.id === 'sweet-william') {
    const n = id==='sweet-william' ? 10 : small ? 12 : f.id === 'clematis' ? 52 : 27
    s.bead(V(0,0,.079),.129,.129,.067,C(id==='sweet-william'?'#ffedd8':id==='cherry-blossom'?'#ed8693':'#ebbe78'))
    for (let j = 0; j < n; j++) {
      const a = j * golden, r = 0.28 * sqrt(j / n)
      const pt = V(cos(a) * r, sin(a) * r, 0.32 - r * 0.37 + 0.04 * sin(14 * j))
      s.tube(t => pt.clone().multiplyScalar(t).add(V(0, 0, 0.04 * sin(t * PI))), 0.006, '#ffdfb2', 3, 3)
      s.bead(pt, 0.02, 0.017, 0.029, c, small ? 3 : 6)
    }
    return
  }
  if (f.id === 'moonflower' || f.id === 'jasmine' || f.id === 'plumeria' || f.id === 'forget-me-not') {
    const moon=id==='moonflower', blue=id==='forget-me-not', jasmine=id==='jasmine'
    const z=moon ? .63:blue ? .153:.153
    // Cover the sepal cup viewed down the throat, with a gradual dark opening.
    s.grid(small?12:28,6,(u,v)=>{
      const d=(blue ? .171:moon ? .14:.12)*v
      const p=V(d*cos(u*tau),d*sin(u*tau),.104+.018*v*v)
      const ink=blue?C('#473234'):jasmine?C('#ad7f27'):moon?C('#a18221'):C('#d36f05')
      return [p,ink.lerp(C(blue?'#fff2a8':jasmine?'#fff8db':'#ffe576'),smooth(v))]
    })
    if (blue) {
      for(let j=0;j<5;j++){
        const a=j*tau/5+.25
        s.bead(V(.129*cos(a),.129*sin(a),z),.083,.081,.036,c,small?6:12)
      }
      s.bead(V(0,0,.136),.059,.061,.02,C('#4c4437'))
    } else if (moon || jasmine) {
      for(let j=0;j<(moon?5:2);j++){
        const a=moon?j*tau/5:j*PI
        const p=V((moon ? .153:.043)*cos(a),(moon ? .153:.043)*sin(a),z+(moon ? .053:.04)*sin(a*5+.3))
        s.tube(t=>p.clone().multiplyScalar(t),.009,'#ebdd87',4,4)
        s.bead(p,.026,.027,.055,c,small?5:8)
      }
      if(moon)s.tube(t=>V(.05*t,.04*t,.74*t),.012,'#efe2a5')
    }
    return
  }
  if (form === 'daffodil') {
    s.grid(small ? 20 : 60, 8, (u, v) => {
      const a = tau * u,
        r = 0.13 + 0.09 * v + 0.13 * v ** 6 + 0.028 * cos(10 * a) * v
      return [
        V(r * cos(a), r * sin(a), 0.72 * v + 0.027 * cos(12 * a) * v),
        C('#b44208')
          .lerp(c, v)
          .lerp(C('#ffec50'), v ** 6),
      ]
    })
  }
  if (form === 'orchid') {
    // The lip of a moth orchid forms a landing place below its column.
    const velvet = C('#9b104e'), cream = C('#fff0dc')
    for (const side of [-1,1]) {
      s.grid(small ? 5 : 16,small ? 7 : 19,(u,v)=>{
        const opening = sin(PI*v) * (0.14+0.095*u)
        const tone = velvet.clone().lerp(cream,0.82*v**3).lerp(c,0.85*(1-u))
        if (sin(47*v)*cos(26*u)>0.68) tone.multiplyScalar(0.49)
        return [V(side*opening, -0.21*v + 0.16*u*sin(PI*v), 0.08+0.53*v+0.12*u*u),tone]
      })
    }
    s.grid(small ? 9 : 26,small ? 7 : 18,(u,v)=>{
      const x = 2*u-1
      const w = 0.061 + 0.128*sin(PI*v)**0.75
      return [V(w*x,-0.17 - 0.23*v + 0.07*x*x,0.52+0.18*sin(PI*v) + 0.026*cos(x*5)),
        velvet.clone().lerp(cream,0.77*x**6).lerp(c,0.72*max(0,1-3*abs(x))*(1-v))]
    })
    s.tube(t=>V(0,0.11*sin(t*PI),0.39*t),0.046,'#f1c5cd')
    s.bead(V(0,0.016,0.39),0.09,0.086,0.078,cream,10)
    for (const side of [-1,1]) s.bead(V(side*0.04,0.006,0.452),0.025,0.035,0.026,c)
    return
  }
  if (disk) {
    const radius = sun ? 0.398 : form === 'daisy' ? .245 : .206
    const depth = sun ? .172 : id==='zinnia' ? .53 : form === 'dahlia' ? .68 : .18
    const count = small ? (sun ? 75 : 24) : sun ? 560 : 124
    if(id==='zinnia') c.set('#8a3721')
    // A tapered receptacle connects the disc to the peduncle at any viewing angle.
    s.grid(small?10:20,4,(u,v)=>{
      const r=radius*(.24+.76*v)
      return [V(r*cos(tau*u),r*sin(tau*u),depth*.84*v),c.clone().multiplyScalar(.4+.43*v)]
    })
    s.bead(V(0, 0, depth * 0.84), radius, radius, .118, c, small ? 12 : 28)
    if (id==='zinnia')for(let i=0;i<12;i++){
      const a=tau*i/12, p=V(.165*cos(a),.165*sin(a),depth*.84+.111)
      s.grid(small?10:20,4,(u,v)=>{
        const d = .015+v*v*(.029+.014*cos(5*tau*u))
        return [p.clone().add(V(d*cos(tau*u),d*sin(tau*u),.103*v+.016*v**3*cos(5*tau*u)-.056)),
          C('#c67105').lerp(C('#ffdb29'),v)]
      })
    }
    for (let i = 0; i < count; i++) {
      const a = golden * i,
        t = sqrt(i / count),
        r = radius * t,
        rad = (radius * 0.89) / sqrt(count)
      const color = c
        .clone()
        .lerp(sun ? C('#d58017') : C(f.light), 0.08 * (0.5 + 0.5 * sin(i * 17)) + 0.31 * t ** 5)
      const pos = V(r * cos(a),r * sin(a),depth * 0.84 + 0.115 * sqrt(1 - t * t))
      if (!small && ['sunflower','daisy','cosmos','dahlia'].includes(form))
        s.floret(pos,rad,color,a,t,!sun && f.id !== 'chocolate-cosmos')
      else s.bead(pos,rad,rad,rad * 1.45,color,small ? 3 : 5)
    }
    return
  }
  const tall = f.id === 'hibiscus', lily=form==='lily'
  if(tall || id==='azalea') s.bead(V(0,0,.045),.119,.119,.072,C(tall?'#6b071d':'#85205a'),small?6:16)
  const num = f.id === 'azalea' ? 9 : form === 'daffodil' ? 6 : tall ? 15 : lily ? 6 : small ? 14 : 32
  if (lily || tall) {
    const tip = lily ? V(-0.078,0.1,1.09) : V(0.21,0.28,1.12)
    s.tube(t => V(tip.x*t*t,tip.y*t,tip.z*t),lily ? 0.02 : 0.035,lily ? '#c7c779' : '#ff9876')
    const pads = lily ? 3 : 5
    for (let i=0; i<pads; i++) {
      const a = tau*i/pads, w = lily ? 0.023 : 0.085
      const e = tip.clone().add(V(w*cos(a),w*sin(a),0.033))
      if (tall) s.tube(t=>tip.clone().lerp(e,t),0.011,'#fa9293',3,4)
      s.bead(e,0.029,0.03,0.025,C(lily ? '#a19b56' : '#bd1c39'),small ? 4 : 8)
    }
  }
  for (let i = 0; i < num; i++) {
    const a = (tau * i) / num,
      r = tall ? 0.105 : lily ? 0.34 : id==='azalea' ? .278:.164
    const p = V(
      cos(a) * r + (tall ? .18 : id==='azalea' ? .088:0),
      sin(a) * r + (tall ? .26 : id==='azalea' ? .12:0),
      (tall ? 1 : lily ? 0.9 : id==='azalea' ? .66:.49) + 0.11 * sin(i * 4),
    )
    const foot = tall ? V(0.17, 0.23, 0.87) : V()
    s.tube((t) => foot.clone().lerp(p,t).add(V(0,(id==='azalea'?-.14:lily?-.049:0)*sin(PI*t),0)),.009,id==='azalea'?'#f9aac7':'#eebd68',small?3:7,4)
    if (!small && (lily || form === 'daffodil' || f.id === 'azalea')) {
      s.anther(p,c,a + PI * 0.5 + 0.35 * cos(i*13),lily ? 0.102 : 0.049,lily ? 35 : 9)
    } else s.bead(p, lily ? 0.064 : 0.022, 0.029, 0.043, c, small ? 4 : 7)
  }
}

// Angle and bloom-to-stalk proportion in the specimen view. Bouquet
// placement measures each head separately and keeps its existing density.
const nod: Record<string,number> = {
  orchid:-.13,iris:-.86,daffodil:-.21,lotus:-.53,'water-lily':-.61,
  poppy:-.48,magnolia:-.67,peony:-.49,crocus:-.96,'california-poppy':-.77,
  'iceland-poppy':-.64,'evening-primrose':-.44,daylily:-.51,camellia:-.29,
  gardenia:-.46,ranunculus:-.51, 'cherry-blossom':-.2
}
const bloomScale: Record<string,number> = {
  'red-rose':.91,'golden-rose':.91,peony:.93,marigold:.85,chamomile:.69,
  daisy:.74,'chocolate-cosmos':.83,cosmos:.81,aster:.8,carnation:.83,
  'cherry-blossom':.92,'forget-me-not':.88,'sweet-william':.93,
  anemone:.88,camellia:.87,poppy:.9,azalea:.85,clematis:.86,
  'evening-primrose':.81,'black-eyed-susan':.84,cornflower:.78,strawflower:.85,
  zinnia:.84, ranunculus:.86, gardenia:.87,plumeria:.88, 'iceland-poppy':.89
}

export type FlowerModel = ReturnType<typeof createFlower>
export function createFlower(f: Flower, small = false, gathered = false) {
  const root = new T.Group(),
    head = new T.Group(),
    stem = new Surface()
  const truss=branched.has(f.id)
  const clustered = truss || ['hydrangea', 'spike', 'bell', 'lavender'].includes(f.form)
  const tall = clustered && !truss && f.id !== 'hydrangea'
  const stalkHeight=truss?1.64:f.id==='lilac'?1.34:tall?1.48:2.1
  head.rotation.x = tall ? -.06 : nod[f.id] ?? (f.form === 'tulip' ? -1.02 : f.form === 'rose' ? -.55 : -.35)
  head.rotation.y = 0.115
  // Bend the last section behind the flower. From the side this forms a
  // curved neck leading to the receptacle, clear of the downward rays.
  const lean=clustered?0:f.form==='iris'?.66:f.form==='lily'?.44:
    f.id==='chamomile'?.39:f.form==='tulip'?.12:.27*cos(head.rotation.x)
  // Nodal curves stay between the cut and the exact stem attachment.
  const arc = ['sunflower','tulip','dahlia','iris','lotus','water-lily','daffodil','lavender','hyacinth'].includes(f.id)
    ? -.085 : f.id==='orchid' ? .24 : .055*cos(f.petals*1.15)
  const path = (t:number) => V(tall || truss ? -.081*t+.048*sin(PI*t) : .13*sin(PI*t*1.6) + .043*t + arc*sin(PI*t),
    stalkHeight*t + lean*.54*t**6*(1-t),
    (.058+.062*cos(1.74*f.petals))*sin(PI*t) - lean*t**4*(1-t**9)*2.33)
  greenery(stem, path, small, f)
  const stalk = stem.mesh('Foliage', !small)
  root.name = f.name
  head.name = 'Bloom'
  head.position.copy(path(1))
  root.add(stalk, head)
  const whole = new Surface()
  const rows: T.Mesh[] = []
  if (truss) {
    const single=new Surface()
    corolla(single,f,0,small,true)
    center(single,f,small)
    spray(whole,single,f,small)
  } else if (clustered) cluster(whole, f, small)
  else {
    for (let k = 0; k < f.layers; k++) {
      const row = small ? whole : new Surface()
      corolla(row, f, k, small, gathered)
      if (!small) rows.push(row.mesh('Petals ' + (k + 1), true))
    }
    // Short perianth tubes and ovaries where the tepals spring together.
    if (['lily','tulip','lotus','orchid','iris','magnolia','daffodil'].includes(f.form)) {
      const bulb=f.form==='daffodil'||f.form==='iris'
      const foot=C(bulb?'#768d32':'#869743'),rim=C(f.light)
      const r=bulb?.077:f.form==='orchid'?.065:.107
      whole.grid(small?9:19,small?4:10,(u,v)=>{
        const a=tau*u,w=r*(.14+.86*sin(PI*v)**.73)*(1+.125*cos(3*a))
        return [V(w*cos(a),w*sin(a),-.11+v*.208),foot.clone().lerp(rim,.69*v*v)]
      })
    }
    // A curved calyx and pointed sepals close the back of the bloom.
    if (!['lily','tulip','lotus','orchid','iris','magnolia','daffodil'].includes(f.form)) {
      const bracts = ['daisy','sunflower','dahlia','cosmos'].includes(f.form)
      // The cap of a poppy falls as it opens.
      const count = ['poppy','california-poppy','iceland-poppy'].includes(f.id) ? 0 : bracts ? 13 : 5
      whole.bead(V(0,0,-0.012), 0.144, 0.144, 0.115, C('#506e30'), small ? 6 : 12)
      for (let j = 0; j < count; j++) {
        const a = tau * j / count
        whole.grid(small ? 3 : 7, small ? 4 : 10, (u,v) => {
          const x = u * 2 - 1, r = 0.04 + (bracts ? 0.29 : f.form==='rose'?.372:.28) * v
          const angle = a + x * sin(PI * v) * (bracts ? 0.38 : 0.69)
          const z = -.102 + (f.form==='rose'?.232:.113)*v -.038*sin(PI*v) + .034*abs(x)*sin(PI*v)+.031*cos(3.51*j)*v
          return [V(r * cos(angle), r * sin(angle), z), C('#354923').lerp(C('#93a841'), 0.75 * v)]
        })
      }
    }
    center(whole, f, small)
  }
  const core = whole.mesh(clustered ? 'Florets' : 'Heart', clustered ? !small : small)
  if(!small){
    const layered = ['rose','peony','dahlia','carnation','lotus','tulip'].includes(f.form)
    shadeFolds([...rows,core],layered?.93:clustered?.56:.43)
  }
  head.add(...rows, core)
  if (clustered && !small) rows.push(core)
  function grow(t: number) {
    const rise = smooth(t / 0.48),
      size = 0.29 + 0.71 * smooth((t - 0.165) / 0.48)
    if (!small) stalk.morphTargetInfluences![0] = 1 - smooth((t - 0.19) / 0.4)
    stalk.scale.set(0.39 + 0.61 * rise, 0.15 + 0.85 * rise, 0.6 + 0.4 * rise)
    head.position.copy(path(1)).multiply(stalk.scale)
    head.scale.setScalar(size*(bloomScale[f.id]??1))
    head.rotation.z = 0.05 + 0.16 * (1 - smooth(t))
    rows.forEach((m, i) => {
      const open = smooth((t - 0.31 - (i / max(1, rows.length - 1)) * 0.19) / 0.5)
      m.morphTargetInfluences![0] = 1 - open
    })
    if (!clustered && !small) core.scale.setScalar(0.1 + 0.9 * smooth((t - 0.42) / 0.49))
  }
  grow(1)
  return { root, head, stalk, grow }
}
export function disposeTree(root: T.Object3D) {
  const used = new Set<T.BufferGeometry>()
  root.traverse((o) => {
    if (o instanceof T.Mesh) used.add(o.geometry)
  })
  for (const geometry of used) geometry.dispose()
}
