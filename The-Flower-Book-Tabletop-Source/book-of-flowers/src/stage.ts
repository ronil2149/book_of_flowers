import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { gsap } from 'gsap'
import { Visitors } from './visitors.ts'
import { arrangement, ease, type Design } from './arrangement.ts'
import wrapUrl from './wrap.glb?url'
import { createFlower, disposeTree, breeze } from './botany.ts'
import { softwareRender } from './fallback.ts'
import type { Flower } from './catalog.ts'

export const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)')
const wrap = new GLTFLoader().loadAsync(wrapUrl).then((file) => file.scene)
export class Stage {
  scene = new T.Scene()
  camera = new T.OrthographicCamera(-2, 2, 2, -2, 0.01, 80)
  private visitors = new Visitors()
  private species?:Flower
  private light=new T.DirectionalLight(0xfff6e4,2.7)
  private rim=new T.DirectionalLight(0xffecd3,1.7)
  private sky=new T.HemisphereLight(0xfff8f0,0xe4d8c6,1.37)
  private lightLevel=2.7
  private environment='golden'
  private wind=1
  private running=0
  private lastTick=0
  private lastShadow=0
  private focalY=2.1
  private pan=new T.Vector2()
  private gl?: T.WebGLRenderer
  private canvas: HTMLCanvasElement
  private slot: HTMLElement
  private readonly touch = matchMedia('(pointer: coarse)')
  private print?: Flower
  private prepared=new Map<string,{model:ReturnType<typeof createFlower>,box:T.Box3}>()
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
    this.scene.add(this.sceneRoot,this.visitors.root,this.sky,this.light,this.rim)
    this.light.position.set(-4.7,5,5.4)
    this.rim.position.set(4,3,-4)
    reduceMotion.addEventListener('change',()=>{this.visitors.reset();this.draw();this.wake()})
    document.addEventListener('visibilitychange',()=>this.wake())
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
  illuminate(place:string,season:string){
    this.environment=place
    const [key, cool, fill, level, wind] = ({
      golden:[0xfff4df,0xffcf83,0xfff1de,2.64,0.85],
      rain:[0xe8f6ff,0x93c9ff,0xebf5ff,2.41,1.18],
      midnight:[0xffcf9b,0x8ac9ff,0xc7ccf8,2.19,0.43],
      morning:[0xfffcec,0xc5ffd3,0xf3ffeb,2.7,1.02]
    }[place] || [0xfff4df,0xffcf83,0xfff1de,2.64,0.85])
    this.lightLevel=this.light.intensity=level
    this.light.color.setHex(key)
    this.rim.color.setHex(cool)
    this.rim.intensity=place==='midnight'?2.9:1.9
    this.light.position.set(-4.7,place==='midnight'?0.2:5,5.4)
    this.sky.color.setHex(fill)
    this.sky.groundColor.setHex(season==='winter'?0xddeeff:season==='autumn'?0xffbb8d:0xe4d8c6)
    this.wind=wind*(season==='autumn'?1.22:.92)
    this.draw()
  }
  private wake(){
    if(this.running || !this.grounded || !this.opened || this.busy || document.hidden || reduceMotion.matches || !this.gl)return
    const tick=(ms:number)=>{
      this.running=0
      if(!this.grounded||!this.opened||this.busy||document.hidden||reduceMotion.matches||!this.gl)return
      // Idle pollen and wing movement get a lower refresh rate than manipulation.
      const dt=this.display ? (this.touch.matches?95:63) : (this.touch.matches?54:36)
      if(ms-this.lastTick>=dt && !this.pending && !document.querySelector('dialog[open],body.moving,body.epilogue.bound')){
        this.lastTick=ms
        this.visitors.tick(ms/1000,this.subject?.head)
        this.paint()
      }
      this.running=requestAnimationFrame(tick)
    }
    this.running=requestAnimationFrame(tick)
  }
  private resize(render=true) {
    const w = this.slot.clientWidth,
      h = this.slot.clientHeight
    if (!w || !h) return
    this.pixelScale = this.gl ? Math.min(this.touch.matches ? (this.zoom>1 ? 2 : this.grounded ? 1.7 : 1.45) : 2, Math.max(1.25, devicePixelRatio)) : Math.min(1.4, devicePixelRatio)
    this.setSize(Math.round(w * this.pixelScale), Math.round(h * this.pixelScale))
    if(render)this.paint()
  }
  private setSize(w: number, h: number) {
    if (this.canvas.width !== w || this.canvas.height !== h) {
      if (this.gl) this.gl.setSize(w, h, false)
      else {
        this.canvas.width = w
        this.canvas.height = h
      }
    }
    const aspect = w / h,
      half = Math.max(this.height, this.width / aspect) / 2,
      c = this.camera
    c.top = half
    c.bottom = -half
    c.left = -half * aspect
    c.right = half * aspect
    c.position.x=this.pan.x
    const base=this.grounded ? 0.88 * half : this.offset
    c.position.y=(c.zoom>1?this.focalY:base)+this.pan.y
    c.updateProjectionMatrix()
  }
  private paint() {
    if (!this.canvas.width || !this.canvas.height) return
    const ms=performance.now()
    const moving=this.grounded&&this.opened&&!reduceMotion.matches
    breeze(ms/1000,moving?this.wind:0)
    this.light.intensity=this.lightLevel*(moving&&this.environment==='midnight'?1+.033*Math.sin(ms*.006)+.019*Math.sin(ms*.011):1)
    if (this.gl) this.gl.render(this.scene, this.camera)
    else softwareRender(this.canvas, this.scene, this.camera)
    if (this.pressedShadow && this.grounded && this.opened && this.camera.zoom===1 && (ms-this.lastShadow>(this.busy?90:180)||!moving)) {
      this.lastShadow=ms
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
  get zoom(){return this.camera.zoom}
  magnify(value:number,dx=0,dy=0){
    if(!this.opened || this.busy)return
    this.camera.zoom=T.MathUtils.clamp(value,1,4.5)
    const c=this.camera
    const maxX=c.right*(1-1/c.zoom),maxY=c.zoom>1?c.top:0
    const world=(c.right-c.left)/(Math.max(1,this.slot.clientWidth)*c.zoom)
    this.pan.set(T.MathUtils.clamp(this.pan.x-dx*world,-maxX,maxX),T.MathUtils.clamp(this.pan.y+dy*world,-maxY*1.5,maxY))
    this.setSize(this.canvas.width,this.canvas.height)
    this.camera.updateMatrixWorld()
    this.draw()
    this.callback()
  }
  shed(n=15){
    if(!reduceMotion.matches&&this.gl&&this.species&&!this.busy)this.visitors.shed(n)
  }
  private unzoom(){
    this.camera.zoom=1
    this.pan.set(0,0)
  }
  // Project the real stem positions through the current camera. This keeps
  // hit targets aligned even if a bouquet is turned or magnified.
  slots(){
    if(!this.display)return []
    const rect=this.canvas.getBoundingClientRect()
    this.scene.updateMatrixWorld(true)
    return this.display.group.children.map((bundle,i)=>{
      const p=bundle.localToWorld(bundle.userData.face.clone()).project(this.camera)
      return {x:rect.left+(p.x+1)*rect.width/2,y:rect.top+(1-p.y)*rect.height/2,i}
    })
  }
  ground(shadow?: HTMLCanvasElement) {
    this.grounded = !!shadow
    this.pressedShadow = shadow
    if (this.display) this.display.root.position.y = this.grounded ? -this.floor : 0
    this.resize(false)
  }
  retract() {
    if (!this.opened) return
    this.visitors.reset()
    this.unzoom()
    this.resize()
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
    this.display?.dispose()
    this.visitors.reset()
    this.unzoom()
    this.species=undefined
    this.subject = this.display = this.print = undefined
    this.sceneRoot.clear()
    this.sceneRoot.rotation.set(0, 0, 0)
    this.opened = this.busy = false
  }
  private frame(box: T.Box3, minimumWidth = 0, render=true) {
    this.height = (box.max.y - box.min.y) * 1.1
    this.width = Math.max(minimumWidth, Math.max(Math.abs(box.max.x), Math.abs(box.min.x)) * 2.18)
    this.offset = (box.max.y + box.min.y) * 0.5
    this.resize(render)
  }
  // Only prepare the two neighbouring prints. Heavy tabletop geometry is
  // never built during a turn, and the idle callbacks expire on navigation.
  preload(neighbours:Flower[]){
    if(!this.touch.matches || !window.requestIdleCallback)return
    const token=this.sequence
    for(const [key,entry] of this.prepared){
      if(!neighbours.some(f=>f.id===key)){
        disposeTree(entry.model.root)
        this.prepared.delete(key)
      }
    }
    const prepare=()=>{
      if(this.sequence!==token || this.opened || document.hidden || !neighbours.length)return
      const f=neighbours.shift()!
      if(!this.prepared.has(f.id)){
        const model=createFlower(f,true)
        model.root.rotation.y=-.23
        this.prepared.set(f.id,{model,box:new T.Box3().setFromObject(model.root,true)})
      }
      if(neighbours.length)window.requestIdleCallback(prepare)
    }
    window.requestIdleCallback(prepare)
  }
  show(f: Flower) {
    this.clear()
    this.species=f
    if (this.touch.matches) this.print = f
    const ready=this.print?this.prepared.get(f.id):undefined
    if(ready)this.prepared.delete(f.id)
    const model = (this.subject = ready?.model??createFlower(f, !!this.print))
    this.sceneRoot.add(model.root)
    // The initial impression is a full-sized, motionless print on the page.
    model.root.rotation.y = -0.23
    this.frame(ready?.box??new T.Box3().setFromObject(model.root, true), 2.48)
    this.callback()
  }
  bloom() {
    // The pop-up always uses the detailed folding mesh, including on a phone.
    if (this.print && this.subject && !this.busy) {
      const detailed = createFlower(this.print)
      this.print = undefined
      this.sceneRoot.remove(this.subject.root)
      disposeTree(this.subject.root)
      this.subject = detailed
      this.sceneRoot.add(detailed.root)
      this.frame(new T.Box3().setFromObject(detailed.root, true), 2.48,false)
    }
    const model = this.subject
    if (!model || this.busy) return
    this.visitors.reset()
    this.unzoom()
    this.focalY=model.head.position.y
    this.resize(false)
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
        this.focalY=new T.Box3().setFromObject(model.head,true).getCenter(new T.Vector3()).y
        if(this.gl && this.species && !reduceMotion.matches)this.visitors.settle(model.head,this.species)
        this.callback()
        this.wake()
      },
    })
  }
  async arrange(list: Flower[], design:Design) {
    if (!list.length) return
    this.clear()
    const token = this.sequence,
      paper = await wrap
    if (token !== this.sequence) return
    const display = (this.display = arrangement(list, paper,design))
    this.sceneRoot.add(display.root)
    const box = new T.Box3().setFromObject(display.root, true)
    this.floor = box.min.y
    this.focalY=display.centreY-this.floor
    this.frame(box, 3.65,false)
  }
  async restyle(list: Flower[],design:Design) {
    if(!this.display||!list.length)return
    const current=this.sceneRoot.rotation.clone()
    await this.arrange(list,design)
    if(!this.display)return
    this.display.reveal(1,-this.floor)
    this.sceneRoot.rotation.copy(current)
    this.opened=true
    this.lastShadow=0
    this.draw()
    this.wake()
    this.callback()
  }
  revealBouquet() {
    const display = this.display
    if (!display) return
    this.transition?.kill()
    this.unzoom()
    this.resize(false)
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
        this.wake()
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
    try { return this.canvas.toDataURL('image/png') }
    catch { return 'data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=' }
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
    const zoom=this.camera.zoom,pan=this.pan.clone()
    this.unzoom()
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
    ctx.fillText('✦     A   B O O K   O F   F L O W E R S     ✦', 675, 1541)
    this.camera.zoom=zoom
    this.pan.copy(pan)
    this.grounded = wasGrounded
    this.display.root.position.y = this.grounded ? -this.floor : 0
    this.resize()
    const link = document.createElement('a')
    link.download = 'A-bouquet-for-you.png'
    link.href = out.toDataURL()
    link.click()
  }
}
