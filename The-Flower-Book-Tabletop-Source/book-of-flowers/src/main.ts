import './style.css'
import './table.css'
import { Table } from './table.ts'
import { flowers, type Flower } from './catalog.ts'
import { gsap } from 'gsap'
import { Stage, reduceMotion } from './stage.ts'
import { glitter, icon, inkDecorations, miniature, num } from './ornaments.ts'
import { turn } from './turn.ts'

const el = (id: string) => document.getElementById(id)!
const body = document.body,
  volume = el('volume')
const modal = document.querySelector('dialog')!,
  input = modal.querySelector('input')!
const portrait = el('portrait'),
  tip = el('tip'),
  pick = el('pick')
const entries = modal.querySelector('.entries') as HTMLElement
const store = 'hey-you.picked.v1'
const chosen = new Set<string>()
const catalog = new Map(flowers.map((f) => [f.id, f]))
try {
  const saved = JSON.parse(localStorage.getItem(store) || '[]')
  if (Array.isArray(saved)) for (const id of saved) if (catalog.has(id)) chosen.add(id)
} catch {
  /* A private session can still make a bouquet. */
}
const selected = () => Array.from(chosen, (id) => catalog.get(id)!)
let arrangedIds = ''
let page = 0,
  final = false,
  cover = false,
  locked = false,
  review = false
const total = flowers.length
inkDecorations()
const stage = new Stage(el('picture'), syncTip)
const table = new Table(stage)

function lift(after?: () => void) {
  if (locked) return
  locked = true
  table.leave(() => {
    locked = false
    show(page)
    portrait.focus({ preventScroll: true })
    after?.()
  })
}
el('lift').onclick = () => lift()

function syncTip() {
  portrait.classList.toggle('opened', stage.opened)
  const caption = stage.busy
    ? final
      ? 'Gathering flowers…'
      : 'Blooming…'
    : stage.opened
      ? 'Drag to rotate · Tap to replay'
      : 'Tap to bloom'
  tip.innerHTML = icon(stage.opened ? 'spin' : 'star') + '<span>' + caption + '</span>'
  portrait.setAttribute('aria-label', (final ? 'Your bouquet' : flowers[page].name) + '. ' + caption)
}
function updateCount() {
  const included = chosen.has(flowers[page].id)
  pick.setAttribute('aria-pressed', String(included))
  pick.querySelector('span')!.textContent = included ? 'In your bouquet' : 'Add to bouquet'
  pick.title = included ? 'Remove ' + flowers[page].name : 'Add ' + flowers[page].name
  el('count').textContent = String(chosen.size)
  el('arrange').toggleAttribute('disabled', !chosen.size)
}
function toggle(f: Flower) {
  if (chosen.has(f.id)) chosen.delete(f.id)
  else chosen.add(f.id)
  try {
    localStorage.setItem(store, JSON.stringify([...chosen]))
  } catch {}
  updateCount()
  el('status').textContent = f.name + (chosen.has(f.id) ? ' added. ' : ' removed. ') + chosen.size + ' selected.'
  if (!reduceMotion.matches)
    gsap.fromTo(el('count'), { scale: 1.42 }, { scale: 1, duration: 0.4, ease: 'back.out' })
}

function screen(type: 'plate' | 'bouquet' | 'cover') {
  final = type === 'bouquet'
  cover = type === 'cover'
  body.classList.toggle('show-bouquet', final)
  el('basket').querySelector('span')!.textContent = final ? 'Edit bouquet' : 'My bouquet'
  body.classList.toggle('show-cover', cover)
  el('spread').inert = cover
}
function show(i: number) {
  screen('plate')
  page = i
  const f = flowers[i]
  el('name').textContent = f.name
  el('name').className = f.name.length > 13 ? 'wide' : f.name.length > 9 ? 'long' : ''
  el('plate').textContent = 'Flower No. ' + num(i + 1)
  el('verse').textContent = f.verse
  el('meaning').textContent = f.meaning
  el('latin').textContent = f.latin
  el('page').firstElementChild!.textContent = num(i + 1)
  el('next').setAttribute('aria-label', i + 1 === total ? 'Finish bouquet' : 'Next flower')
  el('prev').setAttribute('aria-label', i === 0 ? 'Book cover' : 'Previous flower')
  el('page').setAttribute('aria-label', 'Flower ' + (i + 1) + ' of ' + total + '. Open index')
  el('status').textContent = i + 1 + ' of ' + total + '. ' + f.name
  document.querySelector('.specks')!.replaceChildren()
  stage.show(f)
  updateCount()
}
function appear() {
  if (!reduceMotion.matches)
    gsap.fromTo(
      volume,
      { opacity: 0.2, scale: 0.965, rotationY: -8 },
      { opacity: 1, scale: 1, rotationY: 0, duration: 0.57, clearProps: 'transform,opacity', ease: 'power2.out' },
    )
}
function toCover() {
  if (locked || modal.open) return
  if (table.active) {
    lift(toCover)
    return
  }
  if (cover) {
    show(page)
  } else screen('cover')
  appear()
}
function openBook() {
  if (table.active) {
    lift()
    return
  }
  show(page)
  appear()
}
function assemble() {
  if (locked) return
  if (table.active) {
    modal.close()
    lift(assemble)
    return
  }
  if (!chosen.size) {
    dialog(true)
    return
  }
  arrangedIds = JSON.stringify([...chosen])
  modal.close()
  screen('bouquet')
  el('name').textContent = 'Your Bouquet'
  el('name').className = 'long'
  el('plate').textContent = 'The final page'
  el('verse').textContent =
    chosen.size === 1
      ? 'There are fifty flowers in this book. My eyes came back to just one.'
      : 'Of all the flowers I could gather, these are the ones that made me think of you.'
  el('latin').textContent = chosen.size === 1 ? 'One flower' : chosen.size + ' flowers'
  el('meaning').textContent = 'With love'
  el('status').textContent = 'Your bouquet of ' + chosen.size + ' flowers'
  locked = true
  void stage.arrange(selected()).then(() => {
    table.present(true, () => {
      stage.replay()
      glitter()
    })
    locked = false
  })
}
function nextBy(d: number, dragging = false, grab = 1) {
  if (locked || modal.open) return
  if (cover) {
    openBook()
    return
  }
  if (final) {
    if (d < 0) openBook()
    return
  }
  if (table.active) {
    lift(() => nextBy(d))
    return
  }
  const old = page,
    target = page + d
  if (target < 0) {
    toCover()
    return
  }
  if (target >= total) {
    assemble()
    return
  }
  if (reduceMotion.matches) {
    show(target)
    return
  }
  locked = true
  const turning = turn(
    d,
    () => show(target),
    () => {
      show(old)
    },
    () => stage.still(),
    () => {
      locked = false
    },
    grab,
  )
  if (!dragging) turning.finish(true)
  return turning
}

function renderList() {
  const matches = (review ? selected() : flowers).filter((f) =>
    (f.name + ' ' + f.latin + ' ' + f.meaning).toLowerCase().includes(input.value.trim().toLowerCase()),
  )
  entries.innerHTML = matches
    .map((f) => {
      const n = flowers.indexOf(f)
      const has = chosen.has(f.id)
      return (
        '<div class="entry ' +
        (n === page ? 'active' : '') +
        '"><button class="row" data-page="' +
        n +
        '"><b>' +
        num(n + 1) +
        '</b>' +
        miniature(f) +
        f.name +
        '</button><button aria-label="' +
        (has ? 'Remove ' : 'Add ') +
        f.name +
        '" aria-pressed="' +
        has +
        '" data-id="' +
        f.id +
        '">' +
        icon(review ? 'x' : 'heart') +
        '</button></div>'
      )
    })
    .join('')
  el('empty').textContent = matches.length
    ? ''
    : review
      ? 'Your bouquet is waiting for its first flower. Pick a favorite on any page.'
      : 'No flowers match that search.'
  el('subheading').textContent = review ? chosen.size + ' of ' + total + ' selected' : 'A collection of fifty'
  el('arrange').textContent = review ? 'Make bouquet' : 'View bouquet (' + chosen.size + ')'
  el('arrange').toggleAttribute('disabled', !chosen.size)
}
function dialog(basket: boolean) {
  if (locked) return
  review = basket
  input.value = ''
  input.hidden = review
  el('headline').textContent = review ? 'My bouquet' : 'Flower index'
  renderList()
  if (!modal.open) modal.showModal()
  entries.scrollTop = 0
  if (!review) {
    const active = entries.querySelector<HTMLElement>('.active')
    if (active) entries.scrollTop = active.offsetTop - entries.offsetTop - entries.clientHeight / 2
  }
}
entries.onclick = (e) => {
  const b = (e.target as Element).closest('button')
  if (!b) return
  if (b.dataset.page) {
    modal.close()
    const jump = () => {
      show(Number(b.dataset.page))
      appear()
    }
    if (table.active) lift(jump)
    else jump()
  } else if (b.dataset.id) {
    const id = b.dataset.id,
      position = entries.scrollTop
    toggle(catalog.get(id)!)
    renderList()
    entries.scrollTop = position
    entries.querySelector<HTMLButtonElement>('[data-id="' + id + '"]')?.focus({ preventScroll: true })
  }
}
input.oninput = () => {
  renderList()
  entries.scrollTop = 0
}
modal.onclick = (e) => {
  if (e.target === modal) modal.close()
}
modal.querySelector<HTMLButtonElement>('.close')!.onclick = () => modal.close()
modal.onclose = () => {
  if (final && arrangedIds !== JSON.stringify([...chosen])) {
    if (chosen.size) assemble()
    else openBook()
  }
}
el('continue').onclick = () => {
  modal.close()
  if (final || cover) openBook()
}
el('arrange').onclick = () => (review ? assemble() : dialog(true))
el('index').onclick = el('page').onclick = () => dialog(false)
el('basket').onclick = el('edit').onclick = () => dialog(true)
el('brand').onclick = toCover
el('return').onclick = el('cover').onclick = openBook
el('next').onclick = () => nextBy(1)
el('prev').onclick = () => nextBy(-1)
el('download').onclick = () => stage.download()
pick.onclick = () => {
  if (!locked) toggle(flowers[page])
}
tip.onclick = portrait.onclick = () => {
  if (locked || stage.busy || suppressClick) return
  if (!table.active) {
    table.present(false, () => {
      stage.bloom()
      glitter()
    })
  } else if (stage.opened) {
    if (final) stage.replay()
    else stage.bloom()
    glitter()
  }
}
for (const side of document.querySelectorAll<HTMLButtonElement>('.hotspot')) {
  const topHalf = (e: MouseEvent) => e.clientY < side.getBoundingClientRect().top + side.clientHeight / 2
  side.onpointermove = (e) => {
    if (e.pointerType === 'mouse' && !e.buttons) side.classList.toggle('upper', topHalf(e))
  }
  side.onclick = (e) => {
    if (!suppressClick) nextBy(side.classList.contains('back') ? -1 : 1, false, topHalf(e) ? 0 : 1)
  }
}

type Gesture = {
  id: number
  x: number
  y: number
  lastX: number
  lastY: number
  rotate: boolean
  dir: number
  flip?: ReturnType<typeof turn>
  progress: number
  grab: number
  stamp: number
  velocity: number
}
let gesture: Gesture | undefined,
  suppressClick = false
const main = document.querySelector('main')!
main.addEventListener('pointerdown', (e) => {
  if (locked || e.button !== 0 || !e.isPrimary || gesture) return
  suppressClick = false
  const b = (e.target as HTMLElement).closest('button')
  if (b && b !== portrait && !b.matches('.hotspot,#cover')) return
  if (table.active && b !== portrait) return
  if (!table.active && !volume.contains(e.target as Node)) return
  const bounds = volume.getBoundingClientRect(),
    y = (e.clientY - bounds.top) / bounds.height
  gesture = {
    id: e.pointerId,
    x: e.clientX,
    y: e.clientY,
    lastX: e.clientX,
    lastY: e.clientY,
    rotate: b === portrait && table.active,
    grab: y < 0.27 ? 0 : y > 0.73 ? 1 : y,
    stamp: e.timeStamp,
    velocity: 0,
    dir: 0,
    progress: 0,
  }
})
main.addEventListener('pointermove', (e) => {
  const g = gesture
  if (!g || g.id !== e.pointerId) return
  const dx = e.clientX - g.x,
    dy = e.clientY - g.y
  if (Math.hypot(dx, dy) < 7 && !suppressClick) return
  if (!main.hasPointerCapture(e.pointerId)) main.setPointerCapture(e.pointerId)
  suppressClick = true
  if (g.rotate) stage.turn(e.clientX - g.lastX, e.clientY - g.lastY)
  else if (g.dir || Math.abs(dx) > Math.abs(dy)) {
    if (!g.dir) {
      g.dir = dx > 0 ? -1 : 1
      const target = page + g.dir
      if (!cover && !final && target >= 0 && target < total && !reduceMotion.matches)
        g.flip = nextBy(g.dir, true, g.grab)
    }
    const travel = volume.clientWidth
    const elapsed = e.timeStamp - g.stamp
    if (elapsed > 0) g.velocity = 0.52 * g.velocity + (0.48 * (-g.dir * (e.clientX - g.lastX))) / elapsed
    g.stamp = e.timeStamp
    g.progress = Math.min(1, Math.max(0, (-g.dir * dx) / travel))
    g.flip?.drag(g.progress, dy)
  }
  g.lastX = e.clientX
  g.lastY = e.clientY
})
function release(e: PointerEvent) {
  if (!gesture || e.pointerId !== gesture.id) return
  const g = gesture
  gesture = undefined
  const flick = e.timeStamp - g.stamp < 125 && g.velocity > 0.43 && g.progress > 0.072
  const go = (g.progress > 0.205 || flick) && e.type !== 'pointercancel'
  if (g.flip) g.flip.finish(go)
  else if (go && g.dir) nextBy(g.dir)
  setTimeout(() => {
    if (!gesture) suppressClick = false
  }, 70)
}
window.addEventListener('pointerup', release)
window.addEventListener('pointercancel', release)
document.addEventListener('keydown', (e) => {
  if (modal.open || locked || gesture) return
  if (e.key === 'Escape' && (table.active || cover)) openBook()
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    e.preventDefault()
    const dir = e.key === 'ArrowLeft' ? -1 : 1
    if (final || e.shiftKey) stage.turn(34 * dir, 0)
    else nextBy(dir)
  }
  if (e.key === 'Home' || e.key === 'End') {
    const jump = () => show(e.key === 'Home' ? 0 : total - 1)
    if (table.active) lift(jump)
    else jump()
  }
})
const start = new URLSearchParams(location.hash.slice(1))
const initial = Number(start.get('page'))
show(Number.isInteger(initial) && initial >= 1 && initial <= total ? initial - 1 : 0)
if (location.hash === '#cover') screen('cover')
