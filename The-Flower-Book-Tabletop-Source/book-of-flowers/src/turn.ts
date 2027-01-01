import { gsap } from 'gsap'
import { reduceMotion } from './stage.ts'
import { foldShape } from './paper.ts'

const sheet = document.getElementById('spread')!,
  area = document.getElementById('fold')!

export function imprint(src: string) {
  const copy = sheet.cloneNode(true) as HTMLElement
  const slot = copy.querySelector('#picture')!
  const img = new Image()
  img.alt = ''
  img.src = src
  slot.replaceChildren(img)
  copy.querySelectorAll('[id]').forEach((node) => {
    node.setAttribute('data-print', node.id)
    node.removeAttribute('id')
  })
  copy.removeAttribute('id')
  copy.querySelectorAll('.specks,.hotspot').forEach((el) => el.remove())
  return copy
}

// On a touch screen, keep the original paper and move only the printed
// content and a single shaded crease. Never read pixels during a swipe.
function softTurn(direction: number, change: () => void, end: () => void, grab: number) {
  const pages = Array.from(sheet.querySelectorAll<HTMLElement>('.left,.right'))
  const shade = document.createElement('div')
  shade.className = 'silk-fold'
  sheet.classList.add('touch-swipe')
  sheet.append(shade)
  sheet.parentElement!.classList.add('turning')
  for (const page of pages) page.style.willChange = 'transform,opacity'
  let frame = 0, finished = false, flipped = false
  const state = { t: 0 }
  function paint() {
    frame = 0
    const t = state.t, amount = t <= 1 ? t : 2 - t
    const shift = (t <= 1 ? -1 : 1) * direction * amount
    const transform = 'translate3d(' + 9 * shift + '%,0,0) scaleX(' + (1 - 0.135 * amount) + ') skewY(' +
      (grab - 0.5) * shift * 3.2 + 'deg)'
    for (const page of pages) {
      page.style.transform = transform
      page.style.opacity = String(1 - amount * amount)
    }
    shade.style.transform = 'translate3d(' + (1 - t) * direction * 172 + '%,0,0) skewX(' +
      (grab - 0.5) * direction * 12 + 'deg) scaleX(' + direction + ')'
    shade.style.opacity = String(amount)
  }
  const done = () => {
    for (const page of pages) {
      page.style.removeProperty('transform')
      page.style.removeProperty('opacity')
      page.style.removeProperty('will-change')
    }
    shade.remove()
    sheet.classList.remove('touch-swipe')
    sheet.parentElement!.classList.remove('turning')
    end()
  }
  return {
    drag(p: number, _dy = 0) {
      if (finished) return
      state.t = Math.min(0.94, Math.max(0, p * 1.6))
      if (!frame) frame = requestAnimationFrame(paint)
    },
    finish(go: boolean) {
      if (finished) return
      finished = true
      cancelAnimationFrame(frame)
      const from = state.t
      return gsap.to(state, {
        t: go ? 2 : 0, duration: go ? 0.38 - 0.16 * from : 0.10 + from * 0.15,
        ease: go && from === 0 ? 'sine.inOut' : 'power1.out',
        onUpdate() {
          if (go && !flipped && state.t >= 1) {
            flipped = true
            change()
          }
          paint()
        },
        onComplete: done,
      })
    },
  }
}

export function turn(
  direction: number,
  change: () => void,
  restore: () => void,
  still: () => string,
  end: () => void,
  grab = 1,
) {
  const single = getComputedStyle(sheet.querySelector('.gutter')!).display === 'none'
  if (single || matchMedia('(pointer: coarse)').matches) return softTurn(direction, change, end, grab)
  const front = imprint(still())
  change()
  const back = single ? (front.cloneNode(true) as HTMLElement) : imprint(still())
  const flap = document.createElement('div')
  flap.className = 'flap' + (single ? ' verso' : '')
  const shade = document.createElement('div')
  shade.className = 'leaf-shadow'
  const oldShadow = document.createElement('div')
  oldShadow.className = 'leaf-shade'
  front.append(oldShadow)
  // Only the curved part needs multiple strips. The relaxed portion stays sharp.
  const stops = [0, 0.28, 0.56, 0.79, 1, 2]
  const bands = stops.slice(1).map((_, i) => {
    const face = (i === stops.length - 2 ? back : back.cloneNode(true)) as HTMLElement
    face.append(Object.assign(document.createElement('div'), { className: 'edge-light' }))
    flap.append(face)
    return face
  })
  area.replaceChildren(shade, front, flap)
  area.parentElement!.classList.add('turning')
  const state = { p: 0, dy: 0 }
  let raf = 0
  function paint() {
    raf = 0
    const W = area.clientWidth,
      H = area.clientHeight
    if (!W || !H) return
    const { edge, iso, arc, ridge, band, lift, nx, ny, pivot } = foldShape(
      W,
      H,
      single,
      direction,
      state.p,
      grab,
      state.dy,
    )
    const far = W - edge
    front.style.clipPath = `polygon(${far}px 0,${iso(ridge, 0)}px 0,${iso(ridge, H)}px 100%,${far}px 100%)`
    // Gradients are perpendicular to the crease. Its position is measured
    // from the start of the CSS gradient line at the nearest bounding corner.
    const angle = Math.atan2(nx, -ny)
    const base = nx * pivot - Math.min(0, nx * W) - Math.min(0, ny * H)
    const cut = base + ridge
    const penumbra = 8 + arc * 0.67
    shade.style.background = `linear-gradient(${angle}rad,transparent ${cut - 3}px,rgba(70,35,10,.24) ${cut + 1}px,rgba(71,32,9,.10) ${cut + penumbra * 0.4}px,transparent ${cut + penumbra}px)`
    oldShadow.style.background = `linear-gradient(${angle}rad,transparent ${cut - 1.5 * penumbra}px,rgba(67,30,10,.21) ${cut}px)`
    shade.style.opacity = oldShadow.style.opacity = String(Math.min(1, lift * 4))
    flap.style.filter = `drop-shadow(${-direction * (4 + 11 * lift)}px ${(grab - 0.5) * 7 * lift}px ${2 + 12 * lift}px rgba(64,31,10,${0.35 * Math.min(1, lift * 5)}))`
    const gradientAngle = Math.atan2(nx, ny)
    const g = nx * (W - pivot) - Math.min(0, nx * W) - Math.min(0, -ny * H)
    flap.style.setProperty(
      '--band',
      `linear-gradient(${gradientAngle}rad,transparent ${g - arc * 1.65}px,rgba(80,41,15,.10) ${g - arc}px,rgba(255,255,244,.43) ${g - arc * 0.52}px,rgba(255,240,209,.42) ${g - arc * 0.22}px,rgba(89,45,17,.28) ${g + 0.12}px)`,
    )
    flap.style.setProperty('--lift', String(Math.min(1, lift * 5)))
    bands.forEach((face, i) => {
      const { matrix, lo, hi } = band(stops[i], stops[i + 1])
      const top = W - iso(lo, 0),
        bot = W - iso(lo, H),
        outside = W - iso(hi, 0),
        bottom = W - iso(hi, H)
      face.style.clipPath = `polygon(${top}px 0,${outside}px 0,${bottom}px 100%,${bot}px 100%)`
      face.style.transform = 'matrix(' + matrix.join(',') + ')'
    })
    if (single) area.style.opacity = String(Math.min(1, (1 - state.p) * 7))
  }
  paint()
  return {
    drag(p: number, dy = 0) {
      if (single) p *= 0.5
      state.p = Math.min(1, Math.max(0, p))
      state.dy = dy
      if (!raf) raf = requestAnimationFrame(paint)
    },
    finish(go: boolean) {
      cancelAnimationFrame(raf)
      const remaining = go ? 1 - state.p : state.p
      return gsap.to(state, {
        p: go ? 1 : 0,
        dy: 0,
        duration: reduceMotion.matches ? 0 : 0.36 + 0.64 * remaining,
        ease: state.p === 0 ? 'sine.inOut' : 'power2.out',
        onUpdate: paint,
        onComplete: () => {
          if (!go) restore()
          area.replaceChildren()
          area.style.opacity = ''
          area.parentElement!.classList.remove('turning')
          end()
        },
      })
    },
  }
}
