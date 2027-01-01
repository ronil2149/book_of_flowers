// Projection of a leaf wrapped round a cylinder. Coordinates are in CSS pixels.
// x runs left to right. A positive slope puts the lower corner ahead of the top.
const halfPi = Math.PI / 2
export function foldShape(
  width: number,
  height: number,
  single: boolean,
  direction: number,
  progress: number,
  grab: number,
  dy: number,
) {
  const p = Math.min(1, Math.max(0, progress))
  const page = single ? width : width / 2,
    edge = direction > 0 ? width : 0
  const reach = page * p
  const y = height * grab
  const lift = Math.sin(Math.PI * p)
  // Limit the tilt as the curl approaches the binding. The far edge may lift,
  // but the bound edge stays in place. The user's vertical pull biases the fold.
  const angularLimit = Math.min(0.63, (((1 - p) * page) / height) * 0.92)
  const natural = 0.9 * (grab - 0.5) * (1 - p) ** 0.9
  const bias = natural - dy / (reach * 1.8 + 70)
  const ramp = grab === 0 || grab === 1 ? 1 : Math.min(1, p * 8)
  const slope = Math.max(-angularLimit, Math.min(angularLimit, bias)) * ramp
  const length = Math.hypot(1, slope),
    nx = direction / length,
    ny = slope / length
  const pivot = edge - direction * (reach - slope * y)
  const arc = Math.min(86, 0.18 * page) * lift ** 0.7
  const ridge = (1 / halfPi - 1) * arc
  const iso = (d: number, v: number) => pivot + direction * (length * d - slope * v)
  const project = (t: number) => arc * (Math.cos(t * halfPi) / halfPi - 1)
  // Turn the back print over, then compress along the fold's normal. At the
  // end of a full spread turn this resolves to the identity on the new page.
  function band(a: number, b: number) {
    const m = a === 1 ? -1 : (Math.cos(b * halfPi) - Math.cos(a * halfPi)) / (halfPi * (b - a))
    const intercept = project(a) - m * a * arc
    const k = m - 1,
      xx = 1 + k * nx * nx,
      xy = k * nx * ny,
      yy = 1 + k * ny * ny
    const translation = intercept - k * nx * pivot
    const matrix = [-xx, -xy, xy, yy, xx * width + translation * nx, xy * width + translation * ny]
    const overlap = a ? Math.min(1.2, arc * 0.04) : 0
    const lo = a * arc - overlap,
      hi = b > 1 ? width * 3 : b * arc + overlap
    return { matrix, lo, hi }
  }
  return { edge, arc, iso, ridge, lift, band, nx, ny, pivot, project }
}
