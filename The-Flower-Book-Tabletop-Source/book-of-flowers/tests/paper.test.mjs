import { test } from 'node:test'
import assert from 'node:assert/strict'
import { foldShape } from '../src/paper.ts'
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, a + ' differs from ' + b)
const layouts = [
  [1024, 670, false],
  [347, 625, true],
]
const stops = [0, 0.28, 0.56, 0.79, 1, 2]

test('the crease begins at either free edge and settles at the binding', () => {
  for (const [w, h, single] of layouts)
    for (const d of [-1, 1])
      for (const grab of [0, 0.36, 0.5, 1]) {
        const start = foldShape(w, h, single, d, 0, grab, 0)
        const end = foldShape(w, h, single, d, 1, grab, 0)
        close(start.arc, 0)
        close(start.iso(start.ridge, h * grab), d === 1 ? w : 0)
        for (const y of [0, h / 2, h]) close(end.iso(end.ridge, y), single ? (d === 1 ? 0 : w) : w / 2)
        if (!single) end.band(1, 2).matrix.forEach((x, i) => close(x, [1, 0, 0, 1, 0, 0][i]))
      }
})

test('adjacent strips meet at each joint of the curled sheet', () => {
  for (const [w, h, single] of layouts)
    for (const d of [-1, 1])
      for (const grab of [0, 0.5, 1])
        for (const p of [0.03, 0.25, 0.6, 0.88, 0.995])
          for (const dy of [-100, 0, 110]) {
            const shape = foldShape(w, h, single, d, p, grab, dy)
            for (let i = 1; i < stops.length - 1; i++)
              for (const y of [0, h / 2, h]) {
                const x = w - shape.iso(stops[i] * shape.arc, y)
                const apply = ([a, b, c, d, dx, dy]) => [a * x + c * y + dx, b * x + d * y + dy]
                const before = apply(shape.band(stops[i - 1], stops[i]).matrix)
                const after = apply(shape.band(stops[i], stops[i + 1]).matrix)
                close(before[0], after[0])
                close(before[1], after[1])
              }
          }
})

test('the grabbed corner leads and vertical motion changes the curl', () => {
  for (const [w, h, single] of layouts)
    for (const d of [-1, 1]) {
      const top = foldShape(w, h, single, d, 0.3, 0, 0)
      const bottom = foldShape(w, h, single, d, 0.3, 1, 0)
      assert.ok((top.iso(0, 0) - top.iso(0, h)) * d < 0)
      assert.ok((bottom.iso(0, 0) - bottom.iso(0, h)) * d > 0)
      close(top.iso(0, 0), bottom.iso(0, h))
      const tug = foldShape(w, h, single, d, 0.3, 0.5, -55)
      assert.ok(tug.ny > 0)
    }
})
