import { heights, size, sin, cos } from './land.js'
import * as T from 'three'
import { loadTex } from './models.js'
// Shared samples for the terrain grid and the contact shadows on top of it.
const extent = size + 12
const grid = new Float32Array((extent + 1) ** 2).fill(NaN)
export function gridHeight(x, z) {
  if (Math.abs(x) > extent || Math.abs(z) > extent) return heights(x, z)
  const i = (x + extent) / 2 + ((extent + 1) * (z + extent)) / 2
  if (Number.isNaN(grid[i])) grid[i] = heights(x, z)
  return grid[i]
}

const shadeMat = new T.MeshBasicMaterial({
  transparent: true,
  depthWrite: false,
  vertexColors: true,
  side: T.DoubleSide,
})
let leaves
// Alpha-tested geometry can share the depth buffer and cast a clean cached shadow.
// A single wind uniform drives all the live patches, including those streamed in later.
export function canopyMaterial(clock) {
  const map = loadTex('botany')
  map.anisotropy = 2
  leaves = new T.MeshBasicMaterial({ map, vertexColors: true, alphaTest: 0.56, side: T.DoubleSide })
  leaves.onBeforeCompile = (shader) => {
    shader.uniforms.breeze = clock
    shader.vertexShader =
      'uniform float breeze;attribute float bend;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
   #include <begin_vertex>
   float ripple=sin(position.x*.63+position.z*.25+breeze*1.52);
   transformed.xz+=bend*vec2(ripple,.48*cos(position.z*.41+breeze));
   transformed.y+=bend*.33*ripple;
  `,
      )
  }
}
const tint = new T.Color()
const regions = [
  [0.074, 0.501, 0.426, 0.996],
  [0.503, 0.536, 0.998, 0.977],
  [0.006, 0.013, 0.494, 0.488],
  [0.504, 0.012, 0.997, 0.497],
]
// Curved strips for palm fronds and overlapping, bowed planes for dense foliage.
export class Foliage {
  shadowPos = []
  shadowColor = []
  shadowIndex = []
  shade(x, y, z, r) {
    if (Math.abs(heights(x, z) - y) > 0.55) return
    const start = this.shadowPos.length / 3
    for (let i = -1; i < 8; i++) {
      const a = (i * Math.PI) / 4,
        u = x + (i < 0 ? 0 : r * sin(a)),
        v = z + (i < 0 ? 0 : r * 0.8 * cos(a))
      // Interpolate exactly the same triangles as the two metre terrain grid.
      const x0 = Math.floor(u / 2) * 2,
        z0 = Math.floor(v / 2) * 2,
        s = (u - x0) / 2,
        t = (v - z0) / 2
      const mid = s + t <= 1 ? gridHeight(x0, z0) : gridHeight(x0 + 2, z0 + 2)
      const h =
        Math.abs(1 - s - t) * mid +
        Math.min(s, 1 - t) * gridHeight(x0 + 2, z0) +
        Math.min(1 - s, t) * gridHeight(x0, z0 + 2)
      this.shadowPos.push(u, h + 0.046, v)
      this.shadowColor.push(0.004, 0.019, 0.012, i < 0 ? 0.74 : 0)
      if (i >= 0) this.shadowIndex.push(start, start + i + 1, start + 1 + ((i + 1) % 8))
    }
  }
  p = []
  uv = []
  colors = []
  bend = []
  idx = []
  strip(tile, x, y, z, a, width, h, span = 0, drop = 0, tone = 0xffffff, light = 1) {
    const [left, bottom, right, top] = regions[tile]
    const rows = tile === 0 ? 5 : 2
    const sx = sin(a),
      sz = cos(a),
      start = this.p.length / 3
    tint.set(tone)
    for (let k = 0; k <= rows; k++) {
      const t = k / rows
      const lift = h * t - drop * t * t
      for (let j = -1; j <= 1; j++) {
        const side = j * width * 0.5
        const depth = t * span + (tile === 0 ? 0 : j * j * width * 0.135)
        this.p.push(
          x + sx * depth + sz * side,
          y + lift - (tile === 0 ? Math.abs(side) * 0.24 * sin(t * Math.PI) : 0),
          z + sz * depth - sx * side,
        )
        this.uv.push(left + (right - left) * (j + 1) * 0.5, bottom + (top - bottom) * t)
        const v = (0.28 + t * 0.93) * light
        this.colors.push(tint.r * v, tint.g * v, tint.b * v)
        this.bend.push(t * (tile === 0 ? 0.23 : tile === 1 ? 0.115 : 0.055) * Math.min(1, width))
        if (k && j !== -1) {
          const i = start + k * 3 + j + 1
          this.idx.push(i - 4, i - 3, i, i - 4, i, i - 1)
        }
      }
    }
  }
  shrub(x, y, z, h, flower = false) {
    this.shade(x, y, z, h * 0.84)
    const a = sin(x * 13 + z * 3) * 3
    const w = h * 1.81
    this.strip(2, x, y - 0.13, z, a, w, h * 1.33, h * 0.14, 0, 0xe2f4d9)
    this.strip(
      flower ? 3 : 2,
      x,
      y - 0.15,
      z,
      a + 1.57,
      flower ? w * 0.87 : w * 0.96,
      h * (flower ? 1.78 : 1.18),
      -h * 0.18,
    )
  }
  crown(x, y, z, a, autumn, highland) {
    const tone = autumn ? 0xffab68 : highland ? 0x9ad7ed : 0xd2f2b7
    for (let i = 0; i < 3; i++)
      this.strip(1, x, y - 2.2, z, a + i * 2.09, 8.9, 6.8, 1.24, 0, tone, 0.86 + 0.12 * i)
    this.strip(1, x, y + 0.5, z, a + 1.43, 8, 1.4, 5.5, 1.65, tone)
  }
  finish(root, cast) {
    if (this.shadowIndex.length) {
      const g = new T.BufferGeometry()
      g.setAttribute('position', new T.Float32BufferAttribute(this.shadowPos, 3))
      g.setAttribute('color', new T.Float32BufferAttribute(this.shadowColor, 4))
      g.setIndex(this.shadowIndex)
      root.add(new T.Mesh(g, shadeMat))
    }
    if (!this.idx.length) return
    const geometry = new T.BufferGeometry()
    for (const [key, data, size] of [
      ['position', this.p, 3],
      ['uv', this.uv, 2],
      ['color', this.colors, 3],
      ['bend', this.bend, 1],
    ])
      geometry.setAttribute(key, new T.Float32BufferAttribute(data, size))
    geometry.setIndex(this.idx)
    const ob = new T.Mesh(geometry, leaves)
    ob.castShadow = cast
    root.add(ob)
  }
}
