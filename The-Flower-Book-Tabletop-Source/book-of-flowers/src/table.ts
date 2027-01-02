import { gsap } from 'gsap'
import { Stage, reduceMotion } from './stage.ts'
import { imprint } from './turn.ts'

const get = (id: string) => document.getElementById(id)!
const volume = get('volume'),
  spread = get('spread'),
  exhibit = get('exhibit')
const portrait = get('portrait'),
  dock = get('deskActions'),
  tip = get('tip')
const pick = get('pick'),
  download = get('download'),
  back = get('return')
const caption = document.querySelector<HTMLElement>('.table-caption')!
const motion = { progress: 0 }
const clamp = (n: number) => Math.max(0, Math.min(1, n))

// A still impression rides down on the paper. The live Three.js model
// stands vertically above it, anchored at the projected spine.
export class Table {
  active = false
  private stage: Stage
  private move?: gsap.core.Tween
  private plate?: HTMLElement
  private original?: HTMLElement
  private shadow?: HTMLCanvasElement
  private animation?: gsap.core.Tween
  private bouquet = false
  private depth = 0
  private shift = 0
  private scaleX = 0
  private scaleY = 0
  private tilt = 0
  private single = false
  private lifted = false
  constructor(stage: Stage) {
    this.stage = stage
    const resize = () => {
      if (this.active) {
        this.measure()
        this.paint()
      }
    }
    new ResizeObserver(resize).observe(volume)
    window.addEventListener('resize', resize)
  }
  private measure() {
    const w = volume.clientWidth,
      h = volume.clientHeight
    const vw = document.documentElement.clientWidth,
      vh = window.innerHeight
    this.single = getComputedStyle(spread.querySelector('.gutter')!).display === 'none'
    const narrow = vw / vh < 0.87
    const fraction = narrow ? Math.min(0.855, 0.96 - (0.18 * vw) / vh) : 0.708
    const panelWidth = Math.min(vw * fraction, vh * 1.04, 1140)
    const panelHeight = panelWidth * 0.655
    this.depth = Math.max(panelHeight * 3.2, vh * 1.8)
    this.tilt = narrow ? 54 : 67
    // Solve for the projected front edge, including the thickness of the
    // binding. This leaves a strip of bare wood above the action buttons.
    const angle = (this.tilt * Math.PI) / 180
    const near = panelHeight * 0.586
    const free = dock.getBoundingClientRect().top - vh * 0.5 - Math.max(16, vh * 0.037)
    this.shift = Math.min(
      vh * (narrow ? 0.224 : 0.183),
      free * (1 - (near * Math.sin(angle)) / this.depth) - near * Math.cos(angle),
    )
    this.scaleX = panelWidth / w
    this.scaleY = panelHeight / h
    const printHeight = w * 0.655
    this.plate!.style.height = printHeight + 'px'
    this.plate!.style.transform = 'scaleY(' + h / printHeight + ')'
    const height = Math.min(vh * 0.44 + this.shift, vh * 0.607, vw * (this.bouquet ? 1.12 : 1.24))
    exhibit.style.height = height + 'px'
    exhibit.style.width = Math.min(height * 1.12, vw * 0.98) + 'px'
    exhibit.style.top = 'calc(50% + ' + this.shift + 'px)'
    caption.classList.toggle('below-brand', vw <= 900 && vh * 0.5 + this.shift - height * 0.94 > vh * 0.165)
  }
  private paint() {
    const p = motion.progress
    const scale = (target: number) => 1 + (target - 1) * p
    volume.style.transform = `perspective(${this.depth}px) translateY(${this.shift * p}px) rotateX(calc(${this.tilt * p}deg - var(--closed,0)*${this.tilt-30}deg)) scale(${scale(this.scaleX)},${scale(this.scaleY)})`
    volume.style.setProperty('--down', String(p))
    // Phones open from a single leaf to a spread. Fade the type out before
    // reflowing it. The desktop book retains its original lettering throughout.
    this.plate!.style.opacity = String(this.single ? clamp((p - 0.38) / 0.28) : 1)
    this.original!.style.opacity = String(this.single ? 1 - clamp((p - 0.46) / 0.18) : 1)
    exhibit.style.opacity = String(this.stage.opened ? clamp((p - 0.75) / 0.25) : 0)
    caption.style.opacity = String(clamp((p - 0.68) / 0.32))
    dock.style.opacity = String(clamp((p - 0.7) / 0.3))
  }
  private print(image: string) {
    const original = (this.original = imprint(image))
    original.classList.add('reading-copy')
    original.inert = true
    const plate = (this.plate = document.createElement('div'))
    plate.className = 'table-page'
    plate.setAttribute('aria-hidden', 'true')
    plate.innerHTML = `<div class="paper">
      <div class="frame"></div><div class="gutter"></div><div class="ribbon"></div>
      <div class="inscription">
        <span data-print="plate" class="caps"></span><h2></h2><i></i>
        <span class="dari" lang="fa-AF" dir="rtl"></span>
        <div class="flourish"></div><p></p>
      </div>
      <div class="etching"><img alt=""><span class="caps"></span></div>
    </div>
    <canvas class="cast" width="500" height="328"></canvas><span class="contact"></span>`
    for (const cl of ['frame', 'ribbon', 'flourish'])
      plate.querySelector('.' + cl)!.innerHTML = spread.querySelector('.' + cl)!.innerHTML
    for (const [selector, id] of [
      ['[data-print=plate]', 'plate'],
      ['h2', 'name'],
      ['i', 'latin'],
      ['.dari', 'dari'],
      ['p', 'verse'],
      ['.etching span', 'meaning'],
    ]) {
      plate.querySelector(selector)!.textContent = get(id).textContent
    }
    plate.querySelector('img')!.src = image
    this.shadow = plate.querySelector('canvas')!
    volume.append(original, plate)
  }
  private buttons(open: boolean) {
    if (open) {
      exhibit.append(portrait)
      if (this.bouquet) dock.append(back)
      dock.append(tip, this.bouquet ? download : pick)
    } else {
      spread.querySelector('.right')!.append(portrait, tip, pick, download)
      document.querySelector('.finish')!.prepend(back)
    }
  }
  present(bouquet: boolean, ready: () => void) {
    this.active = true
    this.bouquet = bouquet
    this.lifted = false
    gsap.killTweensOf(volume)
    volume.style.removeProperty('opacity')
    this.print(this.stage.still())
    this.buttons(true)
    caption.textContent = get('name').textContent
    document.body.classList.add('tabletop')
    spread.inert = true
    motion.progress = 0
    this.measure()
    this.paint()
    this.stage.ground(this.shadow)
    const duration = reduceMotion.matches ? 0 : 1.14
    const grow = () => {
      ready()
      this.paint()
    }
    if (!duration) {
      motion.progress = 1
      grow()
      return
    }
    this.animation = gsap.delayedCall(duration * 0.69, grow)
    this.move = gsap.to(motion, { progress: 1, duration, ease: 'power2.inOut', onUpdate: () => this.paint() })
  }
  replacePrint(){
    if(!this.active || !this.bouquet)return
    const image=this.stage.still()
    for(const node of [this.original,this.plate]){
      const picture=node?.querySelector<HTMLImageElement>('[data-print=picture] img,.etching img')
      if(picture)picture.src=image
    }
  }
  leave(done: () => void) {
    if (!this.active) {
      done()
      return
    }
    if (this.lifted) return
    this.lifted = true
    this.animation?.kill()
    this.move?.kill()
    this.stage.retract()
    const finish = () => {
      this.active = false
      this.buttons(false)
      document.body.classList.remove('tabletop')
      volume.style.removeProperty('transform')
      volume.style.removeProperty('--down')
      this.plate?.remove()
      this.original?.remove()
      this.plate = this.original = this.shadow = undefined
      spread.inert = false
      this.stage.ground()
      done()
    }
    if (reduceMotion.matches) {
      finish()
      return
    }
    this.move = gsap.to(motion, {
      progress: 0,
      delay: this.stage.opened ? 0.34 : 0,
      duration: 0.76,
      ease: 'power2.inOut',
      onUpdate: () => this.paint(),
      onComplete: finish,
    })
  }
}
