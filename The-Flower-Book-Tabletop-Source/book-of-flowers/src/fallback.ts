import * as THREE from 'three'

// Reuse the frame buffers and a single mesh's worth of transformed vertices.
const frames = new WeakMap<HTMLCanvasElement, { image: ImageData; z: Float32Array }>()
const stride = 9 // screen position, view normal, linear RGB
let vertices = new Float32Array(0)
const srgb = Uint8ClampedArray.from({ length: 4096 }, (_, i) => {
  const x = i / 4095
  return 255 * (x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055)
})
const encode = (x: number) => srgb[Math.max(0, Math.min(4095, Math.round(x * 4095)))]

/** Orthographic renderer for the untextured flowers on devices without WebGL. */
export function softwareRender(
  canvas: HTMLCanvasElement,
  scene: THREE.Scene,
  camera: THREE.OrthographicCamera,
): void {
  const ctx = canvas.getContext('2d')
  const { width, height } = canvas
  if (!ctx || !width || !height) return
  let frame = frames.get(canvas)
  if (!frame || frame.image.width !== width || frame.image.height !== height) {
    frame = { image: ctx.createImageData(width, height), z: new Float32Array(width * height) }
    frames.set(canvas, frame)
  }
  const { image, z } = frame
  const pixels = image.data
  pixels.fill(0)
  z.fill(Infinity)
  scene.updateMatrixWorld()
  camera.updateWorldMatrix(true, false)
  const view = new THREE.Matrix4(),
    mvp = new THREE.Matrix4(),
    normalMatrix = new THREE.Matrix3()
  const point = new THREE.Vector3(),
    target = new THREE.Vector3(),
    tint = new THREE.Color()

  scene.traverseVisible((object) => {
    const mesh = object as THREE.Mesh
    if (!mesh.isMesh || !mesh.layers.test(camera.layers)) return
    const { geometry, material } = mesh
    const { index, drawRange, groups } = geometry
    const { position, color, normal } = geometry.attributes
    const bend = mesh.morphTargetInfluences?.[0] ?? 0
    const closed = geometry.morphAttributes.position?.[0]
    const closedNormal = geometry.morphAttributes.normal?.[0]
    if (!position?.count) return
    if (vertices.length < position.count * stride) vertices = new Float32Array(position.count * stride)
    const v = vertices
    const count = index?.count ?? position.count
    const end = Math.min(count, drawRange.start + drawRange.count)
    view.multiplyMatrices(camera.matrixWorldInverse, mesh.matrixWorld)
    mvp.multiplyMatrices(camera.projectionMatrix, view)
    normalMatrix.getNormalMatrix(view)
    const mirrored = view.determinant() < 0

    for (let i = 0, j = 0; i < position.count; i++, j += stride) {
      point.fromBufferAttribute(position, i)
      if (bend && closed) {
        target.fromBufferAttribute(closed, i)
        if (geometry.morphTargetsRelative) point.addScaledVector(target, bend)
        else point.lerp(target, bend)
      }
      point.applyMatrix4(mvp)
      // Pixel centres lie on integer coordinates after the half-pixel offset.
      v[j] = (1 + point.x) * width * 0.5 - 0.5
      v[j + 1] = (1 - point.y) * height * 0.5 - 0.5
      v[j + 2] = point.z
      if (normal) {
        point.fromBufferAttribute(normal, i)
        if (bend && closedNormal) {
          target.fromBufferAttribute(closedNormal, i)
          if (geometry.morphTargetsRelative) point.addScaledVector(target, bend)
          else point.lerp(target, bend)
        }
        point.applyNormalMatrix(normalMatrix)
      } else point.set(0, 0, 1)
      point.toArray(v, j + 3)
      if (color) point.fromBufferAttribute(color, i).toArray(v, j + 6)
    }

    function draw(mat: THREE.Material & { color?: THREE.Color }, start: number, stop: number) {
      if (!mat?.visible || mat.opacity <= 0) return
      if (mat.color) tint.copy(mat.color)
      else tint.setRGB(1, 1, 1)
      const painted = color && mat.vertexColors
      const alpha = mat.transparent ? mat.opacity * 255 : 255
      for (let i = Math.max(start, drawRange.start); i + 2 < Math.min(stop, end); i += 3) {
        const a = (index ? index.getX(i) : i) * stride
        const b = (index ? index.getX(i + 1) : i + 1) * stride
        const c = (index ? index.getX(i + 2) : i + 2) * stride
        const ax = v[a],
          ay = v[a + 1],
          bx = v[b],
          by = v[b + 1],
          cx = v[c],
          cy = v[c + 1]
        const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax)
        if (Math.abs(area) < 1e-7) continue
        const back = area > 0 !== mirrored
        if (mat.side === (back ? THREE.FrontSide : THREE.BackSide)) continue
        const left = Math.max(0, Math.ceil(Math.min(ax, bx, cx)))
        const right = Math.min(width - 1, Math.floor(Math.max(ax, bx, cx)))
        const top = Math.max(0, Math.ceil(Math.min(ay, by, cy)))
        const bottom = Math.min(height - 1, Math.floor(Math.max(ay, by, cy)))
        if (left > right || top > bottom) continue

        // Orthographic projection makes barycentric weights affine across each row.
        const du = (cy - ay) / area,
          dv = (ay - by) / area
        for (let y = top; y <= bottom; y++) {
          let u = (left - ax) * du + ((y - ay) * (ax - cx)) / area
          let w = (left - ax) * dv + ((y - ay) * (bx - ax)) / area
          for (let p = y * width + left; p <= y * width + right; p++, u += du, w += dv) {
            const t = 1 - u - w
            if (u < -1e-7 || w < -1e-7 || t < -1e-7) continue
            const d = t * v[a + 2] + u * v[b + 2] + w * v[c + 2]
            if (d < -1 || d > 1 || d >= z[p]) continue
            z[p] = d
            const nx = t * v[a + 3] + u * v[b + 3] + w * v[c + 3]
            const ny = t * v[a + 4] + u * v[b + 4] + w * v[c + 4]
            const nz = t * v[a + 5] + u * v[b + 5] + w * v[c + 5]
            const inv = (back && normal ? -1 : 1) / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1)
            const key = Math.max(0, ((-3 * nx + 5 * ny + 6 * nz) * inv) / Math.sqrt(70))
            const hemi = 0.5 + 0.09 * ny * inv
            const edge = 1 - Math.abs(nz * inv)
            const rim = 0.035 * edge * edge * edge
            const r = painted ? t * v[a + 6] + u * v[b + 6] + w * v[c + 6] : 1
            const g = painted ? t * v[a + 7] + u * v[b + 7] + w * v[c + 7] : 1
            const blue = painted ? t * v[a + 8] + u * v[b + 8] + w * v[c + 8] : 1
            pixels[p * 4] = encode(tint.r * r * (hemi + 0.03 + 0.74 * key) + rim * 0.8)
            pixels[p * 4 + 1] = encode(tint.g * g * (hemi + 0.72 * key) + rim * 0.91)
            pixels[p * 4 + 2] = encode(tint.b * blue * (hemi - 0.015 + 0.68 * key) + rim)
            pixels[p * 4 + 3] = alpha
          }
        }
      }
    }
    if (!Array.isArray(material)) draw(material, 0, count)
    else if (!groups.length) draw(material[0], 0, count)
    else
      for (const group of groups) draw(material[group.materialIndex ?? 0], group.start, group.start + group.count)
  })
  ctx.putImageData(image, 0, 0)
}
