import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { gsap } from 'gsap'
import wrapUrl from './wrap.glb?url'
import { createFlower, disposeTree } from './botany.ts'
import { softwareRender } from './fallback.ts'
import type { Flower } from './catalog.ts'

export const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)')
const wrap = new GLTFLoader().loadAsync(wrapUrl).then((file) => file.scene)
const clamp = (x: number) => Math.min(1, Math.max(0, x))
const ease = (x: number) => 1 - (1 - clamp(x)) ** 3
const up = new T.Vector3(0, 1, 0)

// Each concentric ring has capacity in proportion to its circumference.
// A phase offset keeps neighboring rings from hiding one another.
function domeSlot(i: number, n: number) {
  if (i === 0) return new T.Vector3(0, 1.93, 1.55)
  const rings = Math.max(2, Math.round(Math.sqrt((n - 1) / 3.1)))
  let start = 1
  for (let k = 1; k <= rings; k++) {
    const end = 1 + Math.round(((n - 1) * k * (k + 1)) / (rings * (rings + 1)))
    if (i < end) {
      const t = (k + 0.14) / (rings + 0.14)
      const a = ((i - start) * Math.PI * 2) / (end - start) + k * 2.4
      const y = t * Math.sin(a)
      return new T.Vector3((1.42 + n * 0.004) * t * Math.cos(a), 2.17 + 1.1 * y, 1.11 - 0.88 * t * t - 0.62 * y)
    }
    start = end
  }
  throw new RangeError('Flower outside bouquet')
}

function arrangement(flowers: Flower[], paper: T.Group) {
  const root = new T.Group(),
    n = flowers.length
  const paperSize = n === 1 ? 0.79 : 1
  const paperBag = paper.clone()
  const bow = paperBag.getObjectByName('Bow')!
  const ribbon = paperBag.getObjectByName('Ribbon')!
  root.add(paperBag)
  const group = new T.Group()
  root.add(group)
  const blooms = flowers.map((f, i) => {
    const model = createFlower(f, n > 7),
      { head, stalk } = model
    const len = head.position.length()
    const radius = n === 1 ? 0.92 : n === 2 ? 0.8 : n === 3 ? 0.77 : Math.min(0.705, 1.8 / Math.sqrt(n))
    const target = n > 10 ? domeSlot(i, n) : new T.Vector3()
    if (n === 1) target.set(0, 1.71, 0.24)
    if (n === 2) target.set(i === 0 ? -0.68 : 0.68, i === 0 ? 2.04 : 1.84, i ? 0.53 : 0.19)
    if (n === 3)
      target.set(
        ...([
          [0, 2.45, -0.15],
          [-0.81, 1.73, 0.38],
          [0.79, 1.61, 0.57],
        ][i] as [number, number, number]),
      )
    if (n === 4 || n === 5) {
      if (i === 0) target.set(0, 1.55, 0.92)
      else
        target.set(
          1.14 * Math.cos(((i - 1) * Math.PI) / (n - 2)),
          1.78 + 0.84 * Math.sin(((i - 1) * Math.PI) / (n - 2)),
          0.05,
        )
    }
    if (n >= 6 && n <= 10) {
      if (!i) target.set(0, 1.87, 1.12)
      else {
        const angle = ((i - 1) * 2 * Math.PI) / (n - 1) + Math.PI * 0.5
        target.set(1.25 * Math.cos(angle), 2.08 + 0.89 * Math.sin(angle), 0.32 - 0.56 * Math.sin(angle))
      }
    }
    const vertical = ['lavender', 'spike', 'bell'].includes(f.form)
    if (vertical) {
      target.y += radius * 0.52
      target.z += 0.19
    }
    const size = radius * (0.96 + 0.06 * Math.cos(i * 17)) * (vertical ? 1.24 : 1)
    const axis = target.clone().normalize()
    const bundle = new T.Group()
    bundle.name = f.name
    group.add(bundle)
    head.position.copy(target)
    head.rotation.y += target.x * 0.25
    head.rotation.z = -target.x * (vertical ? 0.34 : 0.23)
    head.rotation.x += vertical ? 0 : 0.158
    head.scale.setScalar(size)
    stalk.quaternion.setFromUnitVectors(up, axis)
    stalk.scale.set(size * 0.52, target.length() / len, size * 0.52)
    bundle.add(stalk, head)
    return { bundle, head, size }
  })
  function reveal(t: number, base = 0) {
    const opening = ease((t - 0.23) / 0.48)
    root.position.y = base * opening
    paperBag.scale.set(
      paperSize * (0.07 + 0.93 * opening),
      paperSize * (0.04 + 0.96 * opening),
      paperSize * opening,
    )
    bow.scale.setScalar(ease((t - 0.75) / 0.23))
    ribbon.scale.setScalar(ease((t - 0.62) / 0.22))
    paperBag.visible = t > 0.23
    blooms.forEach(({ bundle, head, size }, i) => {
      const local = (t - (0.33 * i) / n) / 0.43
      bundle.visible = local > 0
      bundle.scale.setScalar(0.025 + 0.975 * ease(local))
      bundle.rotation.z = 0.34 * (1 - ease(local))
      head.scale.setScalar(size * (0.23 + 0.77 * ease((local - 0.15) * 1.17)))
    })
    root.rotation.y = (1 - t) * -0.58
    root.rotation.x = 0.065
  }
  reveal(1)
  return { root, group, reveal }
}

export class Stage {
  scene = new T.Scene()
  camera = new T.OrthographicCamera(-2, 2, 2, -2, 0.01, 80)
  private gl?: T.WebGLRenderer
  private canvas: HTMLCanvasElement
  private slot: HTMLElement
  private sceneRoot = new T.Group()
  private subject?: ReturnType<typeof createFlower>
  private display?: ReturnType<typeof arrangement>
  private transition?: gsap.core.Tween
  private sequence = 0
  private offset = 0
  private height = 3.55
  private width = 2.47
  private pending = false
  private callback: () => void
  private pixelScale = 1
  private grounded = false
  private pressedShadow?: HTMLCanvasElement
  private floor = 0
  opened = false
  busy = false
  constructor(slot: HTMLElement, onChange: () => void) {
    this.slot = slot
    this.callback = onChange
    this.camera.position.set(0, 0, 10)
    this.scene.add(this.sceneRoot, new T.HemisphereLight(0xfff7f1, 0xffd4be, 1.69))
    const light = new T.DirectionalLight(0xfffbf4, 2.44),
      rim = new T.DirectionalLight(0xffe4cc, 1.27)
    light.position.set(-3, 5, 6)
    rim.position.set(4, 3, -4)
    this.scene.add(light, rim)
    this.canvas = document.createElement('canvas')
    try {
      const context = this.canvas.getContext('webgl2', { alpha: true, antialias: true })
      if (context) {
        this.gl = new T.WebGLRenderer({ canvas: this.canvas, context, alpha: true, antialias: true })
        this.canvas.addEventListener('webglcontextlost', (e) => {
          e.preventDefault()
          this.gl = undefined
          this.canvas = document.createElement('canvas')
          this.slot.replaceChildren(this.canvas)
          this.resize()
        })
      }
    } catch {
      this.canvas = document.createElement('canvas')
    }
    this.slot.replaceChildren(this.canvas)
    new ResizeObserver(() => this.resize()).observe(slot)
    this.resize()
  }
  private resize() {
    const w = this.slot.clientWidth,
      h = this.slot.clientHeight
    if (!w || !h) return
    this.pixelScale = this.gl ? Math.min(2, Math.max(1.35, devicePixelRatio)) : Math.min(1.4, devicePixelRatio)
    this.setSize(Math.round(w * this.pixelScale), Math.round(h * this.pixelScale))
    this.paint()
  }
  private setSize(w: number, h: number) {
    if (this.gl) this.gl.setSize(w, h, false)
    else {
      this.canvas.width = w
      this.canvas.height = h
    }
    const aspect = w / h,
      half = Math.max(this.height, this.width / aspect) / 2,
      c = this.camera
    c.top = half
    c.bottom = -half
    c.left = -half * aspect
    c.right = half * aspect
    c.position.y = this.grounded ? 0.88 * half : this.offset
    c.updateProjectionMatrix()
  }
  private paint() {
    if (!this.canvas.width || !this.canvas.height) return
    if (this.gl) this.gl.render(this.scene, this.camera)
    else softwareRender(this.canvas, this.scene, this.camera)
    if (this.pressedShadow && this.grounded && this.opened) {
      // Project the rendered silhouette back across the page. Its foot
      // stays put while individual leaves and petals follow the reader's drag.
      const shadow = this.pressedShadow,
        ctx = shadow.getContext('2d')!
      const w = shadow.width,
        h = shadow.height
      ctx.clearRect(0, 0, w, h)
      ctx.save()
      const ratio = this.canvas.width / this.canvas.height
      ctx.translate(w * 0.5, h * 0.5)
      ctx.transform(1, 0, -0.53, 1, 0, 0)
      ctx.drawImage(this.canvas, -h * 0.265 * ratio, -h * 0.94 * 0.53, h * 0.53 * ratio, h * 0.53)
      ctx.restore()
    }
  }
  private draw() {
    if (!this.pending) {
      this.pending = true
      requestAnimationFrame(() => {
        this.pending = false
        this.paint()
      })
    }
  }
  ground(shadow?: HTMLCanvasElement) {
    this.grounded = !!shadow
    this.pressedShadow = shadow
    if (this.display) this.display.root.position.y = this.grounded ? -this.floor : 0
    this.resize()
  }
  retract() {
    if (!this.opened) return
    this.transition?.pause()
    this.busy = true
    const pose = this.sceneRoot.rotation.clone()
    const from = this.transition?.progress() ?? 1
    const state = { t: 1 }
    this.transition = gsap.to(state, {
      t: 0,
      duration: reduceMotion.matches ? 0 : 0.62,
      ease: 'power2.inOut',
      onUpdate: () => {
        if (this.subject) this.subject.grow(from * state.t)
        this.display?.reveal(from * state.t, -this.floor)
        this.sceneRoot.rotation.set(pose.x * state.t, pose.y, 0)
        this.draw()
      },
    })
  }
  private clear() {
    ++this.sequence
    this.transition?.kill()
    if (this.subject) disposeTree(this.subject.root)
    if (this.display) disposeTree(this.display.group)
    this.subject = this.display = undefined
    this.sceneRoot.clear()
    this.sceneRoot.rotation.set(0, 0, 0)
    this.opened = this.busy = false
  }
  private frame(box: T.Box3, minimumWidth = 0) {
    this.height = (box.max.y - box.min.y) * 1.1
    this.width = Math.max(minimumWidth, Math.max(Math.abs(box.max.x), Math.abs(box.min.x)) * 2.18)
    this.offset = (box.max.y + box.min.y) * 0.5
    this.resize()
  }
  show(f: Flower) {
    this.clear()
    const model = (this.subject = createFlower(f))
    this.sceneRoot.add(model.root)
    // The initial impression is a full-sized, motionless print on the page.
    model.root.rotation.y = -0.23
    this.frame(new T.Box3().setFromObject(model.root, true), 2.48)
    this.callback()
  }
  bloom() {
    const model = this.subject
    if (!model || this.busy) return
    const state = { t: 0 },
      here = this.sceneRoot.rotation.y % (Math.PI * 2)
    this.busy = true
    this.opened = true
    this.callback()
    const animate = () => {
      const t = state.t
      this.sceneRoot.rotation.y = (1 - ease(t / 0.76)) * here
      this.sceneRoot.rotation.x *= 0.8
      model.grow(t)
      model.root.rotation.set(
        0.67 * (1 - t) ** 2,
        -0.86 * (1 - t) + 0.52 * Math.sin(t * Math.PI),
        0.063 * Math.sin(t * Math.PI * 2),
      )
      model.root.position.z = 0
      model.root.scale.setScalar(1 + 0.065 * Math.sin(t * Math.PI))
      this.draw()
    }
    animate()
    this.paint()
    this.transition = gsap.to(state, {
      t: 1,
      duration: reduceMotion.matches ? 0 : 2.85,
      ease: 'none',
      onUpdate: animate,
      onComplete: () => {
        this.busy = false
        this.callback()
      },
    })
  }
  async arrange(list: Flower[]) {
    if (!list.length) return
    this.clear()
    const token = this.sequence,
      paper = await wrap
    if (token !== this.sequence) return
    const display = (this.display = arrangement(list, paper))
    this.sceneRoot.add(display.root)
    const box = new T.Box3().setFromObject(display.root, true)
    this.floor = box.min.y
    this.frame(box, 3.65)
  }
  replay() {
    const display = this.display
    if (!display) return
    this.transition?.kill()
    this.busy = true
    this.opened = true
    this.callback()
    this.sceneRoot.rotation.set(0, 0, 0)
    const state = { t: 0 }
    display.reveal(0)
    this.paint()
    this.transition = gsap.to(state, {
      t: 1,
      duration: reduceMotion.matches ? 0 : 3.25,
      ease: 'none',
      onUpdate: () => {
        display.reveal(state.t, -this.floor)
        this.draw()
      },
      onComplete: () => {
        this.busy = false
        this.callback()
      },
    })
  }
  turn(dx: number, dy: number) {
    if (!this.opened || this.busy) return
    const r = this.sceneRoot.rotation
    r.y += dx * 0.011
    r.x = Math.min(0.38, Math.max(-0.38, r.x + dy * 0.005))
    this.draw()
  }
  still() {
    this.paint()
    return this.canvas.toDataURL('image/png')
  }
  download() {
    if (!this.display) return
    this.transition?.progress(1)
    const out = document.createElement('canvas')
    out.width = 1350
    out.height = 1650
    const ctx = out.getContext('2d')!
    const bg = ctx.createRadialGradient(600, 640, 70, 650, 760, 1250)
    bg.addColorStop(0, '#fffdf0')
    bg.addColorStop(1, '#ebd4b0')
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, out.width, out.height)
    ctx.strokeStyle = '#b98b49'
    ctx.lineWidth = 2
    for (const p of [46, 57]) ctx.strokeRect(p, p, out.width - 2 * p, out.height - 2 * p)
    const wasGrounded = this.grounded
    this.grounded = false
    this.display.root.position.y = 0
    this.setSize(1220, 1280)
    this.paint()
    ctx.shadowColor = '#4e2f2344'
    ctx.shadowBlur = 28
    ctx.shadowOffsetY = 22
    ctx.drawImage(this.canvas, 65, 90)
    ctx.shadowColor = 'transparent'
    ctx.textAlign = 'center'
    ctx.fillStyle = '#70263e'
    ctx.font = 'italic 500 98px "Cormorant Garamond", Georgia'
    ctx.fillText('A bouquet for you', 675, 1465)
    ctx.font = '500 23px Jost, sans-serif'
    ctx.fillStyle = '#8c642d'
    ctx.fillText('✦     T H E   F L O W E R   B O O K     ✦', 675, 1541)
    this.grounded = wasGrounded
    this.display.root.position.y = this.grounded ? -this.floor : 0
    this.resize()
    const link = document.createElement('a')
    link.download = 'A-bouquet-for-you.png'
    link.href = out.toDataURL()
    link.click()
  }
}
