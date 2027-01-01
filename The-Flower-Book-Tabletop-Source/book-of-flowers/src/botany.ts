/** Surface modeler. The same parametric patches make the high-detail book
 * specimens and the small blooms in the one-pass-per-head bouquet. */
import * as T from 'three'
import type { Flower } from './catalog.ts'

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
type Point = [Vec, T.Color, Vec?]

class Surface {
  xyz: number[] = []
  bud: number[] = []
  rgb: number[] = []
  indices: number[] = []
  grid(m: number, n: number, fn: (u: number, v: number) => Point) {
    const start = this.xyz.length / 3
    for (let i = 0; i <= n; i++)
      for (let j = 0; j <= m; j++) {
        const [p, c, q = p] = fn(j / m, i / n)
        this.xyz.push(p.x, p.y, p.z)
        this.rgb.push(c.r, c.g, c.b)
        this.bud.push(q.x, q.y, q.z)
        if (i && j) {
          const a = start + i * (m + 1) + j,
            b = a - m - 1
          this.indices.push(b - 1, b, a, b - 1, a, a - 1)
        }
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
  tube(path: (t: number) => Vec, radius: number, ink: string, n = 10, k = 7) {
    const c = C(ink)
    this.grid(k, n, (u, t) => {
      const p = path(t),
        dir = path(t + 0.005)
          .sub(path(t - 0.005))
          .normalize()
      const x = V(0, 0, 1).cross(dir).normalize(),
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
    const mesh = new T.Mesh(g, material)
    mesh.name = name
    return mesh
  }
}

// Veins, highlighted lip and shaded throat are part of the mesh colors. They
// remain visible without texture maps or extra draw calls on mobile devices.
function corolla(s: Surface, f: Flower, k: number, small: boolean) {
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
  const slices = small ? (n > 12 ? 4 : 6) : n > 12 ? 10 : 22
  const rows = small ? 6 : n > 12 ? 13 : 21
  for (let i = 0; i < n; i++) {
    const seed = i * 17.4 + k * 21.6,
      offset = 0.055 * sin(seed),
      phase = cos(seed * 3.2)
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
      if (rose || cup || peony) {
        // Overlapping, slightly helicoidal, spoon-shaped petals.
        const turn = (cup ? 1.35 : rose ? 0.56 : 0.24) + 0.1 * phase
        const az = ((cup ? 1.34 : rose ? 1.57 : 1.45) * PI) / n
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
            (rose ? 0.28 : 0.18) * rim * outer +
            ruffle
          if (rose) z += 0.047 * cos(u * 4 + seed) * v + 0.063 * sin(ang * 2 + v) * v
          else z += 0.084 * phase * spread + 0.031 * sin(6 * u + seed) * v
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
      if (f.id === 'plumeria' || (form === 'iris' && !k && edge < 0.13))
        tone.lerp(C(f.center), max(0, 1 - v * 1.72))
      if (form === 'poppy' && v < 0.31) tone.lerp(C(f.center), max(0, 0.83 - v * 2.7))
      if (form === 'lily' && v < 0.55 && sin(65 * u) * cos(90 * v + seed) > 0.88) tone.lerp(C(f.center), 0.62)
      return [p, tone, q]
    })
  }
}

function center(s: Surface, f: Flower, small: boolean) {
  const form = f.form,
    c = C(f.center),
    sun = form === 'sunflower',
    disk = ['sunflower', 'daisy', 'anemone', 'cosmos', 'poppy', 'dahlia', 'star', 'lotus'].includes(form)
  if (form === 'rose' || form === 'peony' || form === 'carnation') {
    // A rolled central petal hides the stem even when viewed from above.
    const p = C(f.shadow),
      l = C(f.color)
    s.bead(V(0, 0, 0.07), 0.23, 0.23, 0.09, p, 8)
    s.grid(small ? 28 : 78, small ? 4 : 12, (u, v) => {
      const a = u * PI * 4.7,
        r = (0.024 + u * 0.203) * (0.05 + v * 0.95)
      return [V(r * cos(a), r * sin(a), v * (1.039 - 0.21 * u + 0.04 * sin(7 * u))), p.clone().lerp(l, v ** 3)]
    })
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
    s.grid(16, 11, (u, v) => {
      const a = u * PI * 1.44 - 0.22 * PI
      return [
        V(0.29 * cos(a) * v, -0.4 * v + 0.21 * sin(a) * v, 0.35 + 0.25 * v),
        C('#8f124c')
          .lerp(C('#ffebed'), u ** 2)
          .lerp(c, 1 - v),
      ]
    })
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
      s.bead(
        V(r * cos(a), r * sin(a), depth * 0.84 + 0.115 * sqrt(1 - t * t)),
        rad,
        rad,
        rad * 1.45,
        color,
        small ? 3 : 5,
      )
    }
    if (!['anemone', 'poppy', 'lotus'].includes(form)) return
  }
  const tall = form === 'hibiscus',
    lily = form === 'lily',
    mag = form === 'magnolia'
  const num = tall ? 15 : lily ? 6 : small ? 14 : 32
  if (tall || mag) s.tube((t) => V(0.21 * t * t, t * 0.28, t * (tall ? 1.12 : 0.82)), 0.035, '#ff9876')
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
    s.bead(p, lily ? 0.062 : 0.022, 0.029, 0.043, c, small ? 4 : 7)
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
      s.grid(small ? 3 : 6, small ? 4 : 8, (u, v) => {
        const theta = (tau * (i + u + 0.06 * v)) / f.petals + a
        const lobe = sin(u * PI),
          width = dome ? v * (0.58 + 0.47 * lobe) : 0.16 + 0.23 * sin(PI * v) + 0.21 * v + 0.18 * v ** 5
        const z = dome ? 0.15 + v * 0.29 : v * (1 + 0.18 * lobe)
        const p = V(width * cos(theta), width * sin(theta), z)
          .multiplyScalar(len)
          .applyQuaternion(rot)
          .add(foot)
        const q = p.clone().lerp(foot, 0.8)
        return [
          p,
          dark
            .clone()
            .lerp(flowerColor, v)
            .lerp(light, v ** 5 * 0.58),
          q,
        ]
      })
    }
    if (dome) s.bead(foot.clone().addScaledVector(axis, 0.09), 0.04, 0.04, 0.04, C('#ffeaad'), 4)
  }
}

function greenery(s: Surface, path: (t: number) => Vec, small: boolean, f: Flower) {
  const thin = ['lavender', 'spike', 'tulip', 'bell', 'lily', 'daffodil', 'iris'].includes(f.form)
  const broad = ['sunflower', 'rose', 'peony', 'hydrangea'].includes(f.form)
  const stalk = f.form === 'sunflower' ? 0.045 : 0.029
  s.tube(path, stalk, '#527537', small ? 8 : 24, small ? 6 : 12)
  const leaves = small ? 2 : thin ? 4 : broad ? 5 : 3
  for (let i = 0; i < leaves; i++) {
    const leafStart = s.bud.length
    const start = path(thin ? 0.06 + 0.113 * i : 0.135 + 0.121 * i)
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
export function createFlower(f: Flower, small = false) {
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
      corolla(row, f, k, small)
      if (!small) rows.push(row.mesh('Petals ' + (k + 1), true))
    }
    center(whole, f, small)
  }
  const core = whole.mesh(clustered ? 'Florets' : 'Heart', clustered && !small)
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
  root.traverse((o) => {
    if (o instanceof T.Mesh) o.geometry.dispose()
  })
}
