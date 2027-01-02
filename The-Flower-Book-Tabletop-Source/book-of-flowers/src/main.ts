import { Stems, capacity } from './stems.ts'
import './style.css'
import './table.css'
import '@fontsource/dancing-script/latin-500.css'
import { createStudio, sound, whisper } from './studio.ts'
import { createGifts } from './gift.ts'
import { load, save, goldenRose } from './secret.ts'
import { bindViewer, makeEnding } from './viewer.ts'
import './edition.css'
import { Table } from './table.ts'
import { flowers as printed, type Flower, searchKey } from './catalog.ts'
import { gsap } from 'gsap'
import { Stage, reduceMotion } from './stage.ts'
import { glitter, icon, inkDecorations, miniature, num } from './ornaments.ts'
import { turn } from './turn.ts'

// Keep the page release and bloom clocks in real time even after slow
// GPU frames. The default ticker otherwise drops long frames on slow phones.
gsap.ticker.lagSmoothing(0)

// A gift embeds only the initial document, never a partially edited letter or live canvas.
const original='<!DOCTYPE html>\n'+document.documentElement.outerHTML
const flowers=printed.slice()
const known=load<string[]>('discoveries',[])
const visited=new Set((Array.isArray(known)?known:[]).filter(id=>printed.some(f=>f.id===id)))
if(visited.size===printed.length) flowers.push(goldenRose)
const el = (id: string) => document.getElementById(id)!
const body = document.body,
  volume = el('volume')
const modal = document.querySelector('dialog')!,
  input = modal.querySelector('input')!
const portrait = el('portrait'),
  tip = el('tip'),
  pick = el('pick')
// A cover swipe can leave :focus-visible active on a programmatically
// focused button. Only move focus between book views for keyboard readers.
let usingKeyboard = false
document.addEventListener('keydown', () => { usingKeyboard = true }, true)
function focusForKeyboard(target: HTMLElement) {
  if (usingKeyboard) target.focus({ preventScroll: true })
}
const entries = modal.querySelector('.entries') as HTMLElement
const store = 'hey-you.stems.v2'
const chosen = new Stems()
const catalog = new Map(flowers.map((f) => [f.id, f]))
try {
  const saved = JSON.parse(localStorage.getItem(store) ?? localStorage.getItem('hey-you.picked.v1') ?? '[]')
  chosen.load(saved, id => catalog.has(id))
} catch {
  /* A private session can still make a bouquet. */
}
const selected = () => Array.from(chosen, (id) => catalog.get(id)!)
let arrangedIds = ''
let page = 0,
  final = false,
  cover = true,
  locked = false,
  review = false
let total = flowers.length
el('pageTotal').textContent = el('coverTotal').textContent = String(total)
inkDecorations()
const stage = new Stage(el('picture'), syncTip)
const table = new Table(stage)
let received=false
function unlock(){
  if(catalog.has(goldenRose.id))return
  flowers.push(goldenRose)
  catalog.set(goldenRose.id,goldenRose)
  total=flowers.length
  el('pageTotal').textContent=el('coverTotal').textContent=String(total)
  el('next').setAttribute('aria-label','Next flower')
}
function discover(){
  const f=flowers[page]
  if(!f||cover||final||f.id===goldenRose.id || visited.has(f.id))return
  visited.add(f.id)
  save('discoveries',[...visited])
  if(visited.size===printed.length){
    unlock()
    whisper('All 51 discovered. Your Golden Rose is on page 52.')
  }
}
const studio=createStudio(stage,{
  visited,
  apply:()=>{ if(final && table.active) void restyle(); else assemble() },
  jump:i=>{const jump=()=>{ show(i);appear() }; if(table.active)lift(jump);else jump()},
  read:()=>gifts.read()
})
const gifts=createGifts({
  html:original,
  snapshot:()=>({ids:[...chosen],design:{...studio.design},environment:studio.environment,season:studio.season}),
  open:g=>{
    received=true
    if(g.ids.includes(goldenRose.id))unlock()
    chosen.load(g.ids,id=>catalog.has(id))
    Object.assign(studio.design,g.design)
    studio.atmosphere(g.environment,g.season,false)
    updateCount()
    assemble()
  },
  onNote:card=>{
    studio.design.card=card
    if(!received)save('design',studio.design)
    if(table.active&&final)void restyle()
  },
  sound:sound.play
})
function persist(){
  if(!received)try {localStorage.setItem(store,JSON.stringify([...chosen]))}catch{}
}
async function restyle(){
  if(!final||!table.active||locked||!chosen.size)return
  locked=true
  arrangedIds=JSON.stringify([...chosen])
  try {
    await stage.restyle(selected(),studio.design)
    table.replacePrint()
    viewer.refresh()
  } finally {locked=false}
}
const viewer=bindViewer(stage,portrait,{
  locked:()=>locked||!table.active||!stage.opened,
  flower:()=>final?undefined:flowers[page],
  names:()=>selected(),
  swap:(a,b)=>{
    const ids=[...chosen]
    ;[ids[a],ids[b]]=[ids[b],ids[a]]
    chosen.load(ids,id=>catalog.has(id))
    persist()
    sound.play('leaves')
    void restyle()
  }
})
const ending=makeEnding(stage,()=>gifts.share())
el('cinema').onclick=()=>{if(!locked&&stage.opened){viewer.exit();ending.start()}}
el('design').onclick=()=>{if(!locked&&stage.opened){viewer.exit();studio.tailor()}}
el('give').onclick=()=>{if(!locked){viewer.exit();gifts.share()}}
el('tailor').onclick=()=>{modal.close();studio.tailor()}
el('giftNote').onclick=()=>{modal.close();gifts.write()}
el('dedicate').onclick=el('write').onclick=()=>{if(!locked){viewer.exit();gifts.write()}}
el('place').onclick=()=>{if(!locked){viewer.exit();studio.room()}}
const hiddenNote=document.createElement('button')
hiddenNote.id='hiddenNote'
hiddenNote.innerHTML=icon('i-letter')
hiddenNote.title='A message beneath the last page'
hiddenNote.setAttribute('aria-label',hiddenNote.title)
hiddenNote.onclick=()=>studio.extra('last')
volume.append(hiddenNote)
const tea=document.createElement('button')
tea.id='tea'
tea.innerHTML='<svg class="icon" viewBox="0 0 28 28"><path d="M3 11H21C21 25 3 25 3 11ZM21 12C29 11 26 19 20 18M2 24H23M9 8Q11 6 9 4M14 8Q17 5 14 2"/></svg>'
tea.title='A little cup of tea'
tea.setAttribute('aria-label',tea.title)
tea.onclick=()=>studio.extra('chamomile')
volume.append(tea)
function stopPlay(){
  viewer.exit()
  body.classList.remove('zoomed')
}
function lift(after?: () => void) {
  if (locked) return
  locked = true
  stopPlay()
  sound.play('page')
  table.leave(() => {
    locked = false
    show(page)
    focusForKeyboard(portrait)
    after?.()
  })
}
el('lift').onclick = () => lift()

function syncTip() {
  portrait.classList.toggle('opened',stage.opened)
  portrait.setAttribute('aria-busy', String(stage.busy))
  body.classList.toggle('zoomed',stage.zoom>1)
  el('moveFlower').toggleAttribute('disabled',stage.busy||chosen.size<=1)
  el('cinema').toggleAttribute('disabled',stage.busy)
  el('design').toggleAttribute('disabled',stage.busy)
  el('give').toggleAttribute('disabled',!stage.opened)
  // The hint becomes a passive label once the flower is standing.
  tip.toggleAttribute('disabled',stage.busy || (stage.opened && stage.zoom===1))
  const caption = stage.busy
    ? final
      ? 'Gathering flowers…'
      : 'Blooming…'
    : stage.opened
      ? (stage.zoom>1 ? 'Drag to explore · Tap to reset' : (matchMedia('(pointer: coarse)').matches ? 'Drag to rotate · Pinch to zoom' : 'Drag to rotate · Scroll to zoom'))
      : 'Tap to bloom'
  if (tip.textContent!==caption) tip.innerHTML = icon(stage.opened ? 'spin' : 'star') + '<span>' + caption + '</span>'
  portrait.setAttribute('aria-label', (final ? 'Your bouquet' : flowers[page].name) + '. ' + caption)
}
function updateCount() {
  const f = flowers[page], n = chosen.count(f.id)
  pick.setAttribute('aria-label', f.name + ' quantity')
  pick.querySelector('span')!.textContent = n + ' in bouquet'
  pick.title = chosen.size === capacity ? 'Full bouquet · remove a stem to add another' : 'Choose a quantity'
  for (const b of pick.querySelectorAll('button')) {
    const plus = b.dataset.step === '1'
    b.disabled = plus ? chosen.size >= capacity : !n
    b.setAttribute('aria-label', (plus ? 'Add one ' : 'Remove one ') + f.name)
  }
  el('count').textContent = String(chosen.size)
  el('arrange').toggleAttribute('disabled', !chosen.size)
}
function adjust(f: Flower, amount: number) {
  chosen.adjust(f.id, amount)
  persist()
  if(amount>0)sound.play('leaves')
  updateCount()
  el('status').textContent = f.name + ', ' + chosen.count(f.id) + '. ' + chosen.size + (chosen.size === capacity ? ' stems. Bouquet full.' : ' selected.')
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
  if(type!=='plate') {
    body.classList.remove('tea-page','moon-page','last-page')
  }
}
function show(i: number, record=true) {
  screen('plate')
  page = i
  const f = flowers[i]
  body.classList.toggle('tea-page',f.id==='chamomile')
  body.classList.toggle('moon-page',f.id==='moonflower'&&(studio.environment==='midnight'||new Date().getHours()===0))
  body.classList.toggle('last-page',i===printed.length-1)
  if(record)discover()
  el('name').textContent = f.name
  el('name').className = f.name.length > 13 ? 'wide' : f.name.length > 9 ? 'long' : ''
  el('plate').textContent = 'Flower No. ' + num(i + 1)
  el('verse').textContent = f.verse
  el('meaning').textContent = f.meaning
  el('latin').textContent = f.latin
  el('dari').textContent = f.dari
  el('page').firstElementChild!.textContent = num(i + 1)
  el('next').setAttribute('aria-label', i + 1 === total ? 'Finish bouquet' : 'Next flower')
  el('prev').setAttribute('aria-label', i === 0 ? 'Book cover' : 'Previous flower')
  el('page').setAttribute('aria-label', 'Flower ' + (i + 1) + ' of ' + total + '. Open index')
  el('status').textContent = i + 1 + ' of ' + total + '. ' + f.name
  document.querySelector('.specks')!.replaceChildren()
  stage.show(f)
  if(record)stage.preload([flowers[i+1],flowers[i-1]].filter(Boolean))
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
  if (cover) return openBook()
  sound.play('close')
  screen('cover')
  focusForKeyboard(el('cover'))
  appear()
}
function openBook() {
  if(locked)return
  const fromCover=cover
  if(fromCover)sound.play('page')
  if (table.active) {
    lift()
    return
  }
  show(page)
  if(!fromCover)return appear()
  focusForKeyboard(portrait)
  if(reduceMotion.matches)return
  // The same jacket is used for the opening and the closing shot. Only
  // composite its transform while opening, leaving the page canvas still.
  locked=true
  const jacket=el('cover')
  const single=getComputedStyle(el('spread').querySelector('.gutter')!).display==='none'
  volume.classList.add('opening')
  const finish=()=>{volume.classList.remove('opening');locked=false}
  const timing={duration:single?540:720,easing:'cubic-bezier(.33,.08,.22,1)'}
  const swing=jacket.animate([
    {transform:'rotateY(0deg)',opacity:1},
    {transform:'rotateY(-77deg)',opacity:1,offset:.72},
    {transform:'rotateY(-100deg)',opacity:0}
  ],timing)
  if(!single) volume.animate([
    {transform:'translateX(-25%)',clipPath:'inset(-18% -8% -20% 49%)'},
    {transform:'translateX(-20%)',clipPath:'inset(-18% -8% -20% 49%)',offset:.46},
    {transform:'translateX(0)',clipPath:'inset(-18% -8% -20% -9%)'}
  ],timing)
  swing.finished.then(finish,finish)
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
      ? 'Of all the flowers in this book, my eyes came back to just one.'
      : 'Of all the flowers I could gather, these are the ones that made me think of you.'
  el('latin').textContent = chosen.size === 1 ? 'One flower' : chosen.size + ' flowers'
  el('dari').textContent = ''
  el('meaning').textContent = 'With love'
  el('status').textContent = 'Your bouquet of ' + chosen.size + ' flowers'
  locked = true
  sound.play('open')
  stopPlay()
  void stage.arrange(selected(),studio.design).then(() => {
    table.present(true, () => {
      stage.revealBouquet()
      sound.play('leaves')
      if(!reduceMotion.matches)glitter()
    })
    locked = false
  }).catch(err=>{
    console.error(err)
    locked=false
    show(page)
    whisper('The bouquet could not open. Your selection is saved.')
  })
}
// If a second swipe arrives during the previous release, finish settling that
// page before measuring the new drag. Interrupting a drag still cancels it.
let settling:gsap.core.Tween|undefined
document.addEventListener('pointerdown',e=>{
  if (!e.isPrimary) return
  usingKeyboard = false
  // Switching from keys to a swipe doesn't blur the old button by itself.
  const active = document.activeElement
  if (active instanceof HTMLElement && active.matches('#portrait, #cover')) active.blur()
  if(!gesture && settling && e.pointerType!=='mouse')settling.progress(1)
},true)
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
  sound.play('page')
  if (reduceMotion.matches) {
    show(target)
    return
  }
  locked = true
  const turning = turn(
    d,
    () => show(target,false),
    () => {
      show(old,false)
    },
    () => stage.still(),
    () => {
      settling=undefined
      locked = false
      discover()
      stage.preload([flowers[page+1],flowers[page-1]].filter(Boolean))
    },
    grab,
  )
  if (!dragging) settling=turning.finish(true)
  return turning
}

function renderList() {
  const query = searchKey(input.value)
  const matches = (review ? [...new Set(selected())] : flowers).filter((f) =>
    !query || [f.name, f.latin, f.dari, f.meaning].some(value => searchKey(value).includes(query)),
  )
  entries.innerHTML = matches
    .map((f) => {
      const n = flowers.indexOf(f)
      const count = chosen.count(f.id)
      const step = (d: number) => '<button data-id="' + f.id + '" data-step="' + d +
        '" aria-label="' + (d > 0 ? 'Add one ' : 'Remove one ') + f.name + '"' +
        ((d > 0 ? chosen.size >= capacity : !count) ? ' disabled' : '') + '>' +
        (d > 0 ? '+' : '−') + '</button>'
      return (
        '<div class="entry ' +
        (n === page ? 'active' : '') +
        '"><button class="row" data-page="' +
        n +
        '"><b>' +
        num(n + 1) +
        '</b>' +
        miniature(f) +
        '<span>' + f.name + '<bdi lang="fa-AF" dir="rtl">' + f.dari + '</bdi></span>' +
        '</button><div class="stepper" role="group" aria-label="' + f.name + ' quantity">' +
        step(-1) + '<span>' + count + '</span>' + step(1) + '</div></div>'
      )
    })
    .join('')
  el('empty').textContent = matches.length
    ? ''
    : review
      ? 'Your bouquet is waiting for its first flower. Pick a favorite on any page.'
      : 'No flowers match that search.'
  el('subheading').textContent = chosen.size === capacity ? 'Bouquet full · ' + capacity + ' stems' :
    review ? chosen.size + (chosen.size === 1 ? ' stem' : ' stems') + ' · ' + matches.length + (matches.length === 1 ? ' variety' : ' varieties') : 'A collection of ' + total
  el('tailor').toggleAttribute('disabled', !chosen.size)
  el('arrange').textContent = review ? 'Make bouquet' : 'View bouquet (' + chosen.size + ')'
  el('arrange').toggleAttribute('disabled', !chosen.size)
}
function dialog(basket: boolean) {
  if (locked) return
  viewer.exit()
  review = basket
  el('basketTools').hidden=!basket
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
    adjust(catalog.get(id)!, Number(b.dataset.step))
    renderList()
    entries.scrollTop = position
    const selector = '[data-id="' + id + '"]'
    const focus = entries.querySelector<HTMLButtonElement>(selector + '[data-step="' + b.dataset.step + '"]:enabled')
      ?? entries.querySelector<HTMLButtonElement>(selector + ':enabled')
      ?? entries.querySelector<HTMLButtonElement>('.row')
      ?? el('continue')
    focus.focus({ preventScroll: true })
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
  if (!locked && final && arrangedIds !== JSON.stringify([...chosen])) {
    if (chosen.size) void restyle()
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
el('download').onclick = () => {if(!locked){viewer.exit();stage.download()}}
pick.onclick = (e) => {
  const button = (e.target as Element).closest('button')
  if (!locked && button && !button.disabled) adjust(flowers[page], Number(button.dataset.step))
}
tip.onclick = portrait.onclick = () => {
  if (locked || stage.busy || suppressClick) return
  if (!table.active) {
    sound.play('open')
    table.present(false, () => {
      sound.play('leaves')
      stage.bloom()
      if(!reduceMotion.matches)glitter()
    })
  } else if(stage.opened) {
    if(viewer.consumed())return
    if(stage.zoom>1)stage.magnify(1)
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
  travel: number
  grab: number
  stamp: number
  velocity: number
}
let gesture: Gesture | undefined,
  suppressClick = false
const main = document.querySelector('main')!
main.addEventListener('pointerdown', (e) => {
  if (table.active || locked || e.button !== 0 || !e.isPrimary || gesture) return
  suppressClick = false
  const b = (e.target as HTMLElement).closest('button')
  if (pick.contains(e.target as Node)) return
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
    travel: Math.max(1, bounds.width),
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
    const travel = g.travel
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
  if (g.flip) settling=g.flip.finish(go)
  else if (go && g.dir) nextBy(g.dir)
  setTimeout(() => {
    if (!gesture) suppressClick = false
  }, 70)
}
window.addEventListener('pointerup', release)
window.addEventListener('pointercancel', release)
function abandon() {
  const pending = gesture
  gesture = undefined
  suppressClick = false
  if(pending?.flip)settling=pending.flip.finish(false)
}
main.addEventListener('lostpointercapture', e => {
  if (e.target === main && gesture?.id === e.pointerId) abandon()
})
window.addEventListener('blur', abandon)
document.addEventListener('keydown', (e) => {
  if (document.querySelector('dialog[open]') || locked || gesture || e.defaultPrevented) return
  if(viewer.moving() && e.key!=='Escape')return
  if(body.classList.contains('epilogue')){ if(e.key==='Escape')ending.stop();return }
  if(e.key==='Escape'&&viewer.moving()){viewer.exit();return}
  if(e.key==='Escape'&&stage.zoom>1){stage.magnify(1);return}
  if(table.active&&['+','=','-','0'].includes(e.key)){
    stage.magnify(e.key==='0'?1:stage.zoom*(e.key==='-'?1/1.4:1.4))
    return
  }
  if (e.key === 'Escape' && (table.active || cover)) openBook()
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    e.preventDefault()
    const dir = e.key === 'ArrowLeft' ? -1 : 1
    if (table.active || e.shiftKey) stage.turn(34 * dir, 0)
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
// Explicit links keep their destinations. Until a reader opens the
// cover, the rose is neither constructed nor marked as discovered.
if(Number.isInteger(initial) && initial>=1 && initial<=total)show(initial-1)
else {
  screen('cover')
  updateCount()
}
gifts.receive()
