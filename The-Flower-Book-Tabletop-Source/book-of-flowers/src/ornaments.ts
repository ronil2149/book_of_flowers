import emblem from './emblem.svg?raw'
import type { Flower } from './catalog.ts'

export const icon = (name: string) => '<svg class="icon" aria-hidden="true"><use href="#' + name + '"/></svg>'
export const num = (n: number) => String(n).padStart(2, '0')
export function inkDecorations() {
  for (const frame of document.querySelectorAll('.frame'))
    frame.innerHTML = '<svg><use href="#corner"/></svg>'.repeat(4)
  document.querySelector('.emblem')!.innerHTML = emblem
  document.querySelector('.flourish')!.innerHTML = `<svg viewBox="0 0 200 26" fill="none" stroke="currentColor">
    <path d="M1 13h62q9 0 18-6c10-7 16 3 9 6q-9 4-14-4m123 4h-62q-9 0-18-6c-10-7-16 3-9 6q9 4 14-4"/>
    <path d="M78 18q6 5 15-1m29 1q-6 5-15-1M100 6l4 7-4 7-4-7Z" fill="currentColor"/>
    <circle cx="70" cy="16" r="1.6"/><circle cx="130" cy="16" r="1.6"/></svg>`
  const sprig = `<path d="M47 58Q14 46 16 18M17 30Q4 28 2 17q10 3 15 13ZM24 42Q11 42 4 33q14 1 20 9ZM34 50Q22 54 12 46q11-3 22 4ZM18 34Q17 26 25 20q0 8-7 14ZM27 42q-3-9 4-15 3 9-4 15ZM38 50q-5-7-2-12 5 3 2 12ZM16 22Q8 15 12 7q6 6 4 15Z"/>`
  document.querySelector('.signet')!.innerHTML =
    `<svg viewBox="0 0 100 62" stroke="currentColor" stroke-width="1.3" fill="none">${sprig}<g transform="translate(100,0) scale(-1,1)">${sprig}</g><g transform="translate(37,8) scale(1.1)"><use href="#heart" width="24" height="24"/></g><path d="M50 39l2 4-2 4-2-4z" fill="currentColor"/></svg>`
}
export function miniature(f: Flower) {
  const count = Math.min(14, Math.max(5, f.petals)),
    ring = (scale: number, c: string) =>
      Array.from(
        { length: count },
        (_, i) =>
          `<ellipse cx="0" cy="${-6 * scale}" ry="${6.7 * scale}" rx="${Math.min(5, 24 / count) * scale}" transform="rotate(${(i * 360) / count + scale * 34})" fill="${c}" stroke="${f.shadow}" stroke-width=".45"/>`,
      ).join('')
  return `<svg aria-hidden="true" viewBox="-14 -14 28 28">${ring(1, f.color)}${ring(0.66, f.light)}<circle r="3.3" fill="${f.center}" stroke="${f.shadow}" stroke-width=".5"/></svg>`
}
export function glitter() {
  const sky = document.querySelector('.specks')!
  sky.replaceChildren()
  for (let i = 0; i < 17; i++) {
    const b = document.createElement('b')
    b.textContent = i % 3 === 0 ? '✦' : '·'
    b.style.cssText = `left:${48 + 36 * Math.sin(i * 7)}%;top:${46 + 29 * Math.cos(i * 13.7)}%;animation-delay:${0.29 + 0.074 * i}s`
    sky.append(b)
  }
}
