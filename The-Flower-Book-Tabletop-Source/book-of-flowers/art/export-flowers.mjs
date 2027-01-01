// Node 24, after npm ci. Run: node art/export-flowers.mjs [output-directory]
// Each GLB opens in full bloom. Play its Grow action to see the bud unfold.
import { mkdir, writeFile } from 'node:fs/promises'
import { resolve, join } from 'node:path'
import { AnimationClip, VectorKeyframeTrack, QuaternionKeyframeTrack, NumberKeyframeTrack } from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { flowers as printed } from '../src/catalog.ts'
import { goldenRose } from '../src/secret.ts'
const flowers = [...printed, goldenRose]
import { createFlower, disposeTree } from '../src/botany.ts'

// The binary GLTFExporter path needs only this part of the browser FileReader.
globalThis.FileReader ??= class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer()
    this.onloadend()
  }
}

function growClip({ root, grow }) {
  const duration = 2.8,
    steps = Math.round(30 * duration)
  const times = Array.from({ length: steps + 1 }, (_, i) => (duration * i) / steps)
  const curves = []
  root.traverse((node) => {
    for (const [key, Track] of [
      ['position', VectorKeyframeTrack],
      ['quaternion', QuaternionKeyframeTrack],
      ['scale', VectorKeyframeTrack],
      ['morphTargetInfluences', NumberKeyframeTrack],
    ]) {
      if (node[key]) curves.push({ node, key, Track, samples: [] })
    }
  })
  for (let frame = 0; frame <= steps; frame++) {
    grow(frame / steps)
    for (const { node, key, samples } of curves) {
      const property = node[key]
      samples.push(...(Array.isArray(property) ? property : property.toArray()))
    }
  }
  const tracks = []
  for (const { node, key, Track, samples } of curves) {
    const stride = samples.length / times.length
    if (samples.some((v, i) => v !== samples[i % stride])) {
      tracks.push(new Track(node.uuid + '.' + key, times, samples).optimize())
    }
  }
  return new AnimationClip('Grow', duration, tracks)
}

// glTF requires bounded colors and unit normals, even at a petal's collapsed tip.
function prepareMesh({ geometry: g }) {
  if (!g) return
  const color = g.attributes.color.array
  for (let i = 0; i < color.length; i++) color[i] = Math.max(0, Math.min(1, color[i]))
  for (const n of [g.attributes.normal, ...(g.morphAttributes.normal ?? [])]) {
    for (let i = 0; i < n.count; i++) {
      if (n.getX(i) || n.getY(i) || n.getZ(i)) continue
      const j = i + 1 < n.count ? i + 1 : i - 1
      n.setXYZ(i, n.getX(j), n.getY(j), n.getZ(j))
      if (!n.getX(i) && !n.getY(i) && !n.getZ(i)) n.setXYZ(i, 0, 0, 1)
    }
  }
}

const directory = resolve(process.argv[2] || './models')
await mkdir(directory, { recursive: true })
const exporter = new GLTFExporter()
let bytes = 0
for (const flower of flowers) {
  const model = createFlower(flower)
  model.root.traverse(prepareMesh)
  const clip = growClip(model)
  const glb = await exporter.parseAsync(model.root, { binary: true, animations: [clip] })
  await writeFile(join(directory, flower.id + '.glb'), new Uint8Array(glb))
  bytes += glb.byteLength
  disposeTree(model.root)
}
console.log(`Exported ${flowers.length} flowers (${(bytes / 1e6).toFixed(1)} MB) to ${directory}`)
