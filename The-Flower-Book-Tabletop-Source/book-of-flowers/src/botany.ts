/** Surface modeler. The same parametric patches make the high-detail book
 * specimens and the small blooms in the one-pass-per-head bouquet. */
import * as T from 'three'
import type { Flower } from './catalog.ts'
import { petalSurface } from './living.ts'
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

class Surface {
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
    const mesh = new T.Mesh(g, petal ? petalMaterial : material)
    mesh.name = name
    return mesh
  }
}

// A small height field estimates how much sky a point sees through adjacent
// petals. The result lives in the vertex colours and survives GLB export.
function shadeFolds(parts: T.Mesh[]) {
  const scale = 32, stride = 96
  const roof = new Float32Array(stride * stride)
  const buffers = parts.map(m => m.geometry.attributes)
  for (const {position} of buffers) {
    for (let i = 0; i < position.count; i++) {
      const x = Math.round(48 + scale * position.getX(i))
      const y = Math.round(48 + scale * position.getY(i))
      const z = position.getZ(i)
      const id = x + stride * y
      roof[id] = max(roof[id], z)
    }
  }
  for (const {position,color} of buffers) {
    const ink = color.array
    for (let i = 0; i < position.count; i++) {
      const x = Math.round(48 + scale * position.getX(i))
      const y = Math.round(48 + scale * position.getY(i))
      const z = position.getZ(i)
      let occlusion = 0
      for (let j = -3; j <= 3; j++) {
        for (let k = -3; k <= 3; k++) {
          const d = roof[(y + j) * stride + x + k] - z
          if (d > 0.01) occlusion += d / (0.04 + d + (j*j + k*k) * 0.011)
        }
      }
      const contrast = 1.08 - 0.98 * occlusion / 49
      ink[3*i] *= contrast
      ink[3*i+1] *= contrast * contrast
      ink[3*i+2] *= contrast * (0.59 + 0.41 * contrast)
    }
  }
}

// The larger colour gradients remain in the geometry for the software renderer.
function corolla(s: Surface, f: Flower, k: number, small: boolean, gathered: boolean) {
  const form = f.form,
    rose = form === 'rose',
    peony = form === 'peony',
    cup = form === 'tulip',
    full = rose || peony || form === 'carnation',
    pointed = ['lily', 'star', 'magnolia', 'lotus', 'iris'].includes(form),
    radiate = ['daisy', 'sunflower', 'dahlia'].includes(form),
    wavy = ['carnation', 'poppy', 'iris', 'cosmos', 'peony'].includes(form)
  const n = rose ? max(3, f.petals - k) : full || form === 'dahlia' ? max(4, f.petals - 2 * k) : f.petals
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
    if (form === 'iris') a = (tau * i) / 3 + PI * (k ? -0.5 : 0.5)
    if (form === 'orchid') a = (tau * i) / 5 + PI / 2
    if (form === 'lily') a = (tau * i) / 6 + 0.18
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
        const t = v * (1 - 0.19 * edge ** 2.7)
        const rolled = smooth((t - 0.67) * 3.03)
        const lip = (0.048*cos(seed+3.3*u) + 0.017*pleat)*v*v
        ang = a + u * PI/n * (1.15+0.37*spread) + (0.57+0.314*level)*t + level*0.7
        rad = size*(0.05 + 0.83 * sin(t*(1.48+0.32*level)) + 0.119*u*t +
          (0.159*outer+0.026)*rolled + 0.04*phase*t + lip)
        z = (0.71 + 0.40*level + offset)*t + 0.084*tip -
          outer*(0.45+0.09*phase)*t**5 - (0.08+0.052*outer)*u*t +
          (0.07*cos(u*4+seed)+0.025*sin(10*u+seed))*t*t - 0.03*edge*t
      } else if (cup || peony) {
        // Overlapping, slightly helicoidal, spoon-shaped petals.
        const turn = (cup ? 1.35 : 0.24) + 0.1 * phase
        const az = ((cup ? 1.34 : 1.45) * PI) / n
        const cap = pow(edge, 3) * 0.26
        ang = a + u * az * (0.66 + 0.36 * spread) + turn * (v - 0.6) * 0.6 + (peony ? 0.024 : 0.01) * pleat * v * v
        const outer = 1 - level
        rad = size * (0.08 + 0.91 * spread + 0.048 * tip - 0.14 * pow(edge, 2) * v + wave)
        if (cup) {
          rad = size * (0.08 + 0.64 * sin(v * 2.41) + 0.1 * v ** 6 + 0.12 * u * v)
          z = 1.26 * v - 0.26 * cap - 0.18 * edge * edge * v + 0.12 * offset + wave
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
          z += 0.084 * phase * spread + 0.031 * sin(6 * u + seed) * v
        }
      } else {
        const width = f.width * (form === 'orchid' ? (i === 1 || i === 4 ? 1.22 : 0.55) : 1)
        const curve = pow(max(0.0001, sin(PI * pow(v, pointed ? 1.05 : 1.33))), pointed ? 0.79 : 0.46)
        const r0 = form === 'sunflower' ? 0.25 : form === 'daisy' ? 0.11 : 0.035
        const len = (1 - r0) * size * (form === 'orchid' ? (i === 1 || i === 4 ? 1.1 : 0.87) : 1)
        let reach = r0 + v * len + (wavy ? 0.042 * pleat * v : 0)
        const lateral = u * width * curve * 0.5 * size * (1 + (wavy ? 0.062 * sin(26 * v) : 0))
        let lift = (0.15 + 0.15 * phase) * v + (0.3 + level * 0.28) * tip * 0.46 + wave
        if (form === 'lily') lift = 0.54 * sin(v * 2.96) + 0.05 * cos(6 * u) * v
        if (form === 'lotus' || form === 'magnolia') lift += 0.16 * v + level * 0.93 * v
        if (form === 'anemone' || form === 'poppy' || form === 'hibiscus') lift += 0.27 * v + 0.1 * tip
        if (form === 'dahlia') lift += level * 0.74 * v + 0.22 * v ** 5
        if (form === 'carnation') lift += 0.57 * v * level + 0.112 * pleat * v
        if (form === 'iris') {
          lift += k === 0 ? 0.28 * tip - 0.34 * rim : 0.9 * v
          if (k) reach *= 0.74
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
      if (peony) {
        z += (0.055 * pleat + 0.065 * sin(4 * u + seed)) * v * (0.4 + level)
        rad *= 1 + 0.07 * sin(9 * u + phase) * level * v
      }
      if (radiate) z += (0.022 * cos(3 * PI * u) * tip - 0.09 * rim) * (1 - level)
      if (form === 'dahlia') z += 0.14 * edge ** 3 * spread - 0.08 * tip
      if (form === 'carnation') rad += 0.045 * sin(22 * u + phase) * rim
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
        case 'camellia': z -= 0.11 * spread * level; rad *= 1 + 0.14 * level; break
        case 'gardenia': ang += 0.43 * v; z += 0.115 * u * v; break
        case 'ranunculus': z += 0.16 * spread - 0.06 * pleat * rim; rad *= 1 - 0.085 * rim; break
        case 'crocus': rad *= 0.78; z += 0.12 * spread; break
        case 'black-eyed-susan': z -= 0.19 * v ** 2; break
        case 'aster': z += (0.09 + phase * 0.12) * v; break
        case 'daisy': z -= 0.074 * spread; break
        case 'sunflower': z += 0.085 * phase * rim; rad *= 1 - 0.045 * edge * spread; break
        case 'magnolia': z += 0.23 * sin(v * 2.7); break
        case 'water-lily': z -= 0.19 * v * (1 - level); break
        case 'zinnia': z -= 0.15 * v ** 4; break
        case 'strawflower': z += 0.19 * edge * tip; break
        case 'california-poppy': rad *= 1 - 0.26 * spread; z += 0.39 * v; break
        case 'iceland-poppy': z -= 0.15 * v; rad += 0.035 * pleat * v; break
        case 'evening-primrose': rad -= 0.09 * rim * (1 - edge); z -= 0.12 * v; break
        case 'cherry-blossom': rad -= 0.15 * rim * max(0, 1 - 4 * edge); z -= 0.07 * spread; break
        case 'chocolate-cosmos': z += 0.105 * v - 0.04 * rim; break
        case 'cosmos': rad -= 0.038 * rim * cos(3 * PI * u); break
        case 'marigold': z += (0.09 * sin(10 * u + phase) + 0.21) * spread; break
        case 'sweet-william': z -= 0.26 * v * level; break
        case 'cornflower': z += 0.19 * edge * spread; rad += 0.094 * cos(4 * PI * u) * rim; break
        case 'clematis': ang -= 0.24 * v; z += 0.088 * edge * tip; break
        case 'daylily': rad *= 0.88; z += 0.19 * sin(v * 4); break
        case 'jasmine': ang += 0.18 * v; z -= 0.1 * spread; break
        case 'plumeria': ang += 0.23 * v; z += 0.21 * u * spread; break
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
        tone.g *= 0.58 + 0.18*spread
        tone.b *= 0.65 + 0.16*spread
      }
      if (f.id === 'plumeria' || (form === 'iris' && !k && edge < 0.13))
        tone.lerp(C(f.center), max(0, 1 - v * 1.72))
      if (form === 'poppy' && v < 0.31) tone.lerp(C(f.center), max(0, 0.83 - v * 2.7))
      if (form === 'lily' && v < 0.55 && sin(65 * u) * cos(90 * v + seed) > 0.88) tone.lerp(C(f.center), 0.62)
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
      if (f.id === 'sweet-william') tone.lerp(C('#fff2dd'), 0.57 * smooth((v - 0.82) * 6))
      if (f.id === 'hibiscus' || f.id === 'azalea') {
        tone.lerp(C(f.center), 0.82 * (1 - smooth(v * 2.45)))
        if (f.id === 'azalea' && i === 1 && v < 0.7 && sin(u * 36) * sin(v * 36) > 0.76)
          tone.lerp(C('#731e45'), 0.68)
      }
      return [p, tone, q]
    }, {
      phase: seed % tau, linear, joined, flex: joined ? .57 : flexibility,
      drop: hasDew ? (0.015 + 0.009 * (0.5 + 0.5 * phase)) * (1 - level * 0.67) : 0
    })
  }
}

function center(s: Surface, f: Flower, small: boolean) {
  const form = f.form,
    c = C(f.center),
    sun = form === 'sunflower',
    disk = ['sunflower', 'daisy', 'anemone', 'cosmos', 'poppy', 'dahlia', 'star', 'lotus'].includes(form)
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
  if (form === 'tulip') {
    const crocus = f.id === 'crocus', n = crocus ? 3 : 6
    s.tube(t => V(0, 0, 0.84 * t), 0.032, crocus ? '#e87b15' : '#afb54b')
    for (let i = 0; i < n; i++) {
      const a = tau * i / n
      const point = V(0.195 * cos(a), 0.195 * sin(a), 0.75 + 0.043 * sin(i * 4))
      s.tube(t => point.clone().multiplyScalar(t), 0.013, '#e5be64', 4, 5)
      if (small) s.bead(point,0.036,0.036,0.115,c,5)
      else s.anther(point,c,a + 1.15,0.077,18)
    }
    return
  }
  if (form === 'rose' || form === 'peony' || form === 'carnation') {
    // A rolled central petal hides the stem even when viewed from above.
    const p = C(f.shadow),
      l = C(f.color)
    s.bead(V(0, 0, 0.07), 0.23, 0.23, 0.09, p, 8)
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
    const n = small ? 12 : f.id === 'clematis' ? 52 : 27
    s.bead(V(0, 0, 0.08), 0.114, 0.114, 0.085, C('#ebbe78'))
    for (let j = 0; j < n; j++) {
      const a = j * golden, r = 0.28 * sqrt(j / n)
      const pt = V(cos(a) * r, sin(a) * r, 0.32 - r * 0.37 + 0.04 * sin(14 * j))
      s.tube(t => pt.clone().multiplyScalar(t).add(V(0, 0, 0.04 * sin(t * PI))), 0.006, '#ffdfb2', 3, 3)
      s.bead(pt, 0.02, 0.017, 0.029, c, small ? 3 : 6)
    }
    return
  }
  if (f.id === 'moonflower' || f.id === 'jasmine' || f.id === 'plumeria' || f.id === 'forget-me-not') {
    const z = f.id === 'moonflower' ? 0.58 : 0.145
    const r = f.id === 'forget-me-not' ? 0.175 : 0.087
    s.bead(V(0,0,z - 0.041), r, r, 0.065, c, 14)
    for (let j = 0; j < 5; j++) {
      const a = j * tau / 5
      s.bead(V(r * cos(a), r * sin(a), z), 0.046, 0.046, 0.048, c, 7)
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
    const radius = sun ? 0.398 : form === 'daisy' ? 0.245 : form === 'star' ? 0.145 : 0.206
    const depth = sun ? 0.218 : form === 'dahlia' ? 0.68 : form === 'lotus' ? 0.46 : 0.255
    const count = small ? (sun ? 75 : 24) : sun ? 560 : 124
    s.bead(V(0, 0, depth * 0.84), radius, radius, 0.118, c, small ? 12 : 28)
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
    if (!['anemone', 'poppy', 'lotus'].includes(form)) return
  }
  const tall = f.id === 'hibiscus',
    lily = form === 'lily',
    mag = form === 'magnolia'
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
  if (mag) s.tube((t) => V(0,0,t*0.82),0.035,'#ff9876')
  for (let i = 0; i < num; i++) {
    const a = (tau * i) / num,
      r = tall ? 0.105 : lily ? 0.34 : mag ? 0.12 : 0.228
    const p = V(
      cos(a) * r + (tall ? 0.18 : 0),
      sin(a) * r + (tall ? 0.26 : 0),
      (tall ? 1 : lily ? 0.9 : mag ? 0.68 : 0.4) + 0.11 * sin(i * 4),
    )
    const foot = tall ? V(0.17, 0.23, 0.87) : V()
    if (!small || tall || lily) s.tube((t) => foot.clone().lerp(p, t), 0.009, '#eebd68', 3, 4)
    if (!small && (lily || form === 'daffodil' || f.id === 'azalea')) {
      s.anther(p,c,a + PI * 0.5 + 0.35 * cos(i*13),lily ? 0.102 : 0.049,lily ? 35 : 9)
    } else s.bead(p, lily ? 0.064 : 0.022, 0.029, 0.043, c, small ? 4 : 7)
  }
}

// A small floret can sit on a raceme, an arched bluebell stem, or a dome.
function cluster(s: Surface, f: Flower, small: boolean) {
  const dome = f.form === 'hydrangea',
    bells = f.form === 'bell',
    lav = f.form === 'lavender'
  const count = dome ? (f.id === 'lilac' ? 40 : 32) : f.layers * (bells ? 1 : lav ? 5 : 3)
  const ink = C(f.color),
    light = C(f.light),
    dark = C(f.shadow)
  const path = (t: number) => V(bells ? 0.59 * t * t - 0.26 : 0, 1.48 * t - 0.95, 0)
  if (!dome) s.tube(path, 0.023, '#627135')
  for (let j = 0; j < count; j++) {
    const t = j / count,
      a = golden * j,
      r = sqrt(t) * 0.87
    const axis = dome
      ? V(r * cos(a) * 0.67, r * sin(a) * 0.67, 1)
      : bells
        ? V(0.28, -1, 0.57)
        : V(cos(a), 0.35 + t * 0.43, sin(a) + 0.1)
    const foot = dome ? V(cos(a) * r, sin(a) * r, sqrt(1 - r * r) * 0.58) : path(t)
    if (f.id === 'lilac') {
      foot.set(r * cos(a) * (1 - t * 0.64), 1.63 * t - 0.77, sin(a) * (0.47 - 0.34 * t))
      axis.set(cos(a), 0.55, sin(a) + 0.43)
    }
    if (f.id === 'foxglove') axis.set(0.65 * cos(a), -0.67 + 0.37 * t, 0.72 + 0.45 * sin(a))
    if (f.id === 'bluebell') axis.set(0.3 + 0.21 * cos(a), -1, 0.35)
    if (f.id === 'harebell') axis.x += 0.39 * cos(a)
    if (f.id === 'lupine') axis.y += 0.39
    const length = dome ? 0.217 : bells ? 0.45 : lav ? 0.183 : 0.386
    const len = length * (1 + 0.165 * sin(j * 14)) * (dome ? 1 : 1 - 0.43 * t * t)
    const rot = new T.Quaternion().setFromUnitVectors(V(0, 0, 1), axis.normalize())
    if (bells) {
      const p = foot.clone()
      foot.add(V(j % 2 ? -0.31 : 0.28, 0.045, 0.1))
      s.tube(
        (v) =>
          p
            .clone()
            .lerp(foot, v)
            .add(V(0, 0.08 * sin(PI * v))),
        0.012,
        '#717d32',
        5,
        4,
      )
    }
    const flowerColor = ink.clone().lerp(light, 0.32 * (0.5 + sin(a) * 0.5))
    for (let i = 0; i < f.petals; i++) {
      const spotted = f.id === 'foxglove'
      s.grid(small ? 3 : spotted ? 10 : 8, small ? 4 : spotted ? 16 : 10, (u, v) => {
        const theta = (tau * (i + u + 0.06 * v)) / f.petals + a
        const lobe = sin(u * PI)
        let width = dome ? v * (0.58 + 0.47 * lobe) : 0.16 + 0.23 * sin(PI * v) + 0.21 * v + 0.18 * v ** 5
        let z = dome ? 0.15 + v * 0.29 : v * (1 + 0.18 * lobe)
        if (spotted) {
          width = 0.14 + 0.24 * sin(v * 2.55) + 0.17 * v + 0.085 * v ** 7
          z += 0.28 * v + 0.2 * v ** 3 * max(0, -sin(theta))
        }
        if (f.id === 'bluebell' || f.id === 'hyacinth') {
          width += 0.27 * v ** 6 * lobe
          z -= 0.24 * v ** 8
        }
        if (f.id === 'harebell') width += 0.21 * v * v
        if (f.id === 'delphinium') { width += 0.48 * v * lobe; z *= 0.67 }
        if (f.id === 'lupine') { width *= i === 0 ? 1.55 : 0.92; z *= i === 0 ? 0.87 : 1 }
        if (lav) { z += 0.15 * v * v * sin(theta); width *= 0.87 }
        const p = V(width * cos(theta), width * sin(theta), z)
          .multiplyScalar(len)
          .applyQuaternion(rot)
          .add(foot)
        const q = p.clone().lerp(foot, 0.8)
        const tone = dark.clone().lerp(flowerColor, v).lerp(light, v ** 5 * 0.58)
        if (spotted && sin(theta) < 0.18 && v > 0.36) {
          tone.lerp(C('#fff0e1'), 0.63)
          if (cos(4 * theta + j + 2 * v) * sin(26 * v + j) > 0.66) tone.lerp(C('#6b184f'), 0.91)
        }
        if (f.id === 'delphinium' || f.id === 'lupine') tone.lerp(C('#eee4db'), 0.73 * (1 - v))
        if (f.id === 'hydrangea') tone.multiplyScalar(0.88 + 0.12 * lobe + 0.068 * sin(theta + a))
        return [p, tone, q]
      }, {
        phase: (a + i * golden) % tau, linear: bells || lav, flex: len * 1.57,
        drop: !small && i === j % f.petals && j % 4 === 1 ? len * 0.044 : 0,
      })
    }
    if (dome) {
      const centre = foot.clone().addScaledVector(axis, 0.09)
      s.bead(centre, 0.037, 0.037, 0.035, C('#ffeaad'), 5)
      if (!small) for (let j = 0; j < 4; j++) {
        const offset = V(0.024 * cos(j * PI / 2), 0.024 * sin(j * PI / 2), 0.028).applyQuaternion(rot)
        s.bead(centre.clone().add(offset), 0.009, 0.009, 0.013, C('#f7db88'), 4)
      }
    }
  }
}

function greenery(s: Surface, path: (t: number) => Vec, small: boolean, f: Flower) {
  const thin = ['lavender', 'spike', 'tulip', 'bell', 'lily', 'daffodil', 'iris'].includes(f.form)
  const broad = ['sunflower', 'rose', 'peony', 'hydrangea'].includes(f.form)
  if (f.id === 'chamomile' || f.id === 'cosmos' || f.id === 'chocolate-cosmos') {
    s.tube(path, 0.018, '#637f36', small ? 8 : 22, small ? 5 : 10)
    for (let j = 0; j < (small ? 3 : 6); j++) {
      const start = path(0.11 + 0.117 * j), sign = j % 2 ? -1 : 1
      const length = (0.77 - 0.057 * j)
      const axis = (t: number) => start.clone().add(V(sign * length * t,
        0.37 * t + 0.11 * sin(PI * t), 0.17 * sin(j * 5) * t))
      const leaf = s.bud.length
      s.tube(axis, 0.01, '#618035', 7, 4)
      for (let b = 1; b < (small ? 4 : 7); b++) for (const side of [-1, 1]) {
        const from = axis(0.125 * b), len = 0.29 - b * 0.024
        s.tube(t => from.clone().add(V(sign * len * t, side * len * t + 0.037 * sin(PI * t),
          0.07 * t * cos(b * j))), 0.008, '#789642', 4, 3)
      }
      for (let i = leaf; i < s.bud.length; i += 3) {
        s.bud[i] = start.x
        s.bud[i + 1] = start.y
        s.bud[i + 2] = start.z
      }
    }
    return
  }
  const stalk = f.form === 'sunflower' ? 0.045 : 0.029
  s.tube(path, stalk, '#527537', small ? 8 : 24, small ? 6 : 12)
  const leaves = small ? 2 : thin ? 4 : broad ? 5 : 3
  for (let i = 0; i < leaves; i++) {
    const leafStart = s.bud.length
    const start = path(f.id === 'daisy' ? 0.025 + 0.019 * i : thin ? 0.06 + 0.113 * i : 0.135 + 0.121 * i)
    const sign = i % 2 ? -1 : 1
    const len = (0.95 + 0.087 * cos(i * 4)) * (1 - i * 0.061)
    const bend = 0.184 + 0.105 * sin(2 * i)
    const line = (t: number) =>
      start
        .clone()
        .add(
          V(
            sign * len * t * (thin ? 0.55 : 0.97),
            len *
              ((thin ? 1.38 : 0.29 + 0.22 * sin(i * 2.6)) * t +
                bend * sin(PI * t) +
                0.12 * t ** 4 +
                0.14 * sin(t * PI * 0.65)),
            0.23 * t * sin(i * 17) + 0.08 * sin(PI * t),
          ),
        )
    const green = C(i % 3 === 0 ? '#486337' : '#35572e'),
      lime = C('#96b451')
    s.grid(small ? 6 : 14, small ? 8 : 36, (u, v) => {
      const x = 2 * u - 1,
        w = sin(PI * v) ** 0.84 * (thin ? 0.09 : broad ? 0.216 : 0.145) * len
      const serrate = 1 + (broad ? 0.039 : 0) * sin(v * PI * 25)
      const p = line(v).add(
        V(
          -sign * x * w * (thin ? 1 : 0.34),
          x * w * serrate * (thin ? 0.35 : 1),
          w * (0.44 * abs(x) + sin(v * 4 + i) * x),
        ),
      )
      const vein = abs(sin(PI * (v * 8 - abs(x) * 1.62)))
      const c = green
        .clone()
        .lerp(lime, 0.054 + 0.21 * v + 0.07 * x + (x === 0 ? 0.3 : 0) + 0.105 * (1 - vein) ** 5)
        .multiplyScalar(0.59 + 0.42 * sin(v * PI))
      return [p, c, start.clone().addScaledVector(p.clone().sub(start), 0.09)]
    })
    if (!small) {
      s.tube((v) => line(v).add(V(0, 0, 0.003)), 0.005, '#a7b262', 26, 4)
      if (broad)
        for (let k = 0; k < 7; k++)
          for (const side of [-1, 1]) {
            const start = 0.11 + k * 0.106
            s.tube(
              (t) => {
                const v = start + t * 0.177,
                  x = t * 0.9 * side,
                  w = sin(PI * v) ** 0.84 * 0.216 * len
                return line(v).add(
                  V(-sign * x * w * 0.34, x * w, w * (0.44 * abs(x) + sin(v * 4 + i) * x) + 0.003),
                )
              },
              0.0027,
              '#6c813e',
              8,
              3,
            )
          }
    }
    for (let j = leafStart; j < s.bud.length; j += 3) {
      s.bud[j] = start.x
      s.bud[j + 1] = start.y
      s.bud[j + 2] = start.z
    }
  }
}

export type FlowerModel = ReturnType<typeof createFlower>
export function createFlower(f: Flower, small = false, gathered = false) {
  const root = new T.Group(),
    head = new T.Group(),
    stem = new Surface()
  const clustered = ['hydrangea', 'spike', 'bell', 'lavender'].includes(f.form)
  const tall = clustered && f.form !== 'hydrangea'
  const path = (t: number) => V(0.13 * sin(t * PI * 1.6) + 0.043 * t, (tall ? 2.38 : 2.1) * t, 0.08 * sin(t * PI))
  greenery(stem, path, small, f)
  const stalk = stem.mesh('Foliage', !small)
  root.name = f.name
  head.name = 'Bloom'
  head.position.copy(path(1))
  head.rotation.x = tall ? -0.08 : f.form === 'tulip' ? -1.02 : f.form === 'rose' ? -0.55 : -0.35
  head.rotation.y = 0.115
  root.add(stalk, head)
  const whole = new Surface()
  const rows: T.Mesh[] = []
  if (clustered) cluster(whole, f, small)
  else {
    for (let k = 0; k < f.layers; k++) {
      const row = small ? whole : new Surface()
      corolla(row, f, k, small, gathered)
      if (!small) rows.push(row.mesh('Petals ' + (k + 1), true))
    }
    // A curved calyx and pointed sepals close the back of the bloom.
    if (!['lily','tulip','lotus','orchid','iris','magnolia','daffodil'].includes(f.form)) {
      const bracts = ['daisy','sunflower','dahlia','cosmos'].includes(f.form)
      const count = bracts ? 13 : 5
      whole.bead(V(0,0,-0.012), 0.144, 0.144, 0.115, C('#506e30'), small ? 6 : 12)
      for (let j = 0; j < count; j++) {
        const a = tau * j / count
        whole.grid(small ? 3 : 7, small ? 4 : 10, (u,v) => {
          const x = u * 2 - 1, r = 0.04 + (bracts ? 0.29 : 0.435) * v
          const angle = a + x * sin(PI * v) * (bracts ? 0.38 : 0.69)
          const z = -0.102 + 0.123 * v - 0.052 * sin(PI * v) + 0.02 * abs(x)
          return [V(r * cos(angle), r * sin(angle), z), C('#354923').lerp(C('#93a841'), 0.75 * v)]
        })
      }
    }
    center(whole, f, small)
  }
  const core = whole.mesh(clustered ? 'Florets' : 'Heart', clustered ? !small : small)
  if (!small && ['rose','peony','dahlia','carnation','lotus','tulip'].includes(f.form)) shadeFolds([...rows, core])
  head.add(...rows, core)
  if (clustered && !small) rows.push(core)
  function grow(t: number) {
    const rise = smooth(t / 0.48),
      size = 0.29 + 0.71 * smooth((t - 0.165) / 0.48)
    if (!small) stalk.morphTargetInfluences![0] = 1 - smooth((t - 0.19) / 0.4)
    stalk.scale.set(0.39 + 0.61 * rise, 0.15 + 0.85 * rise, 0.6 + 0.4 * rise)
    head.position.copy(path(1)).multiply(stalk.scale)
    head.scale.setScalar(size)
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
