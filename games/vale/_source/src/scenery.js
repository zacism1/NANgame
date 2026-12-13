import * as T from 'three'
import {
  vaults,
  size,
  random,
  clamp,
  heights,
  near,
  river,
  trail,
  camps,
  crossings,
  abs,
  hypot,
  sin,
  cos,
  tau,
  PI,
  atlas,
} from './land.js'

const wood = 0x743e23,
  edge = 0xe4ab54,
  stone = 0x626660
const rng = random(34789),
  range = (a, b) => a + rng() * (b - a),
  pick = (a) => a[Math.floor(rng() * a.length)]
const shapes = [
  new T.BoxGeometry(),
  new T.CylinderGeometry(0.68, 1, 1, 7),
  new T.DodecahedronGeometry(1),
  new T.ConeGeometry(1, 1, 7),
]
const m = new T.Matrix4(),
  q = new T.Quaternion(),
  v = new T.Vector3(),
  up = new T.Vector3(0, 1, 0),
  tint = new T.Color()
class Batch {
  constructor() {
    this.p = []
    this.c = []
  }
  tri(a, b, c, color) {
    this.p.push(...a, ...b, ...c)
    tint.set(color)
    for (let j = 0; j < 3; j++) this.c.push(tint.r, tint.g, tint.b)
  }
  shape(i, color, x, y, z, w, h, d, rot = 0) {
    const g = shapes[i],
      a = g.attributes.position
    if (typeof rot === 'number') q.setFromAxisAngle(up, rot)
    else q.copy(rot)
    m.compose(v.set(x, y, z), q, new T.Vector3(w, h, d))
    tint.set(color)
    for (let j = 0; j < (g.index?.count || a.count); j++) {
      v.fromBufferAttribute(a, g.index ? g.index.getX(j) : j).applyMatrix4(m)
      this.p.push(v.x, v.y, v.z)
      this.c.push(tint.r, tint.g, tint.b)
    }
  }
  rod(c, a, b, w) {
    const delta = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
      len = delta.length()
    this.shape(
      1,
      c,
      (a[0] + b[0]) / 2,
      (a[1] + b[1]) / 2,
      (a[2] + b[2]) / 2,
      w,
      len,
      w,
      q.setFromUnitVectors(up, delta.normalize()),
    )
  }
  finish(scene, shadow = true) {
    if (!this.p.length) return
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3))
    g.computeVertexNormals()
    g.computeBoundingSphere()
    const obj = new T.Mesh(g, leafMat)
    obj.castShadow = shadow
    obj.receiveShadow = true
    scene.add(obj)
    return obj
  }
}
const leafMat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
function leaf(b, x, y, z, a, len, width, rise, drop, c, n) {
  let last = [x, y, z],
    l = last,
    r = last
  for (let i = 1; i <= n; i++) {
    const t = i / n,
      pt = [x + sin(a) * len * t, y + rise * t - drop * t * t, z + cos(a) * len * t]
    const s = width * Math.sin(t * PI) ** 0.65
    const side = (k) => [pt[0] + k * s * cos(a), pt[1] - s * 0.44, pt[2] - k * s * sin(a)]
    const u = side(1),
      w = side(-1)
    b.tri(last, u, pt, c)
    b.tri(last, pt, w, c)
    if (i > 1) {
      b.tri(l, u, last, c)
      b.tri(r, last, w, c)
    }
    if (n > 3 && i > 1) {
      for (const sign of [-1, 1]) {
        const spur = [
          last[0] + sign * s * 1.5 * cos(a) + 0.52 * sin(a),
          last[1] - 0.53,
          last[2] - sign * s * 1.5 * sin(a) + 0.52 * cos(a),
        ]
        b.tri(last, spur, pt, c)
      }
    }
    last = pt
    l = u
    r = w
  }
}
const greens = [0x0b5942, 0x228042, 0x53992c, 0x92bb32, 0x216438]
function plant(b, x, y, z, h) {
  const c = pick(greens)
  for (let i = 0; i < 7; i++)
    leaf(
      b,
      x,
      y - 0.09,
      z,
      i * 2.4,
      h * range(0.48, 1.4),
      h * 0.23,
      h * range(1.3, 2.3),
      h * 1.15,
      i % 2 ? c : pick(greens),
      2,
    )
  if (rng() < 0.13) {
    const color = pick([0xfe4734, 0xffb314, 0xed3570])
    for (let i = 0; i < 6; i++) leaf(b, x, y + h * 0.98, z, i * 2.4, 0.34, 0.14, 0.48, 0.26, color, 2)
    b.shape(3, 0xffda37, x, y + h + 0.2, z, 0.085, 0.38, 0.085)
  }
}
function tree(b, x, y, z, h, palm) {
  const dx = range(-1, 1),
    dz = range(-1, 1)
  if (palm) {
    let p = [x, y - 0.46, z]
    for (let i = 1; i <= 5; i++) {
      const j = i / 5,
        k = j * j * 2,
        pt = [x + dx * k, y + h * j, z + dz * k]
      b.rod(i % 2 ? 0x704529 : 0x885433, p, pt, 0.46 - j * 0.2)
      p = pt
    }
    for (let i = 0; i < 10; i++)
      leaf(b, ...p, i * 2.4, h * range(0.43, 0.68), 0.58, range(1.5, 5.1), 3.75, pick(greens), 5)
    for (let i = 0; i < 3; i++)
      b.shape(
        2,
        0x965126,
        p[0] + 0.33 * cos(i * 2),
        p[1] - 0.35,
        p[2] + 0.33 * sin(i * 2),
        0.26,
        0.35,
        0.26,
      )
  } else {
    const c = pick([0x13553d, 0x286438, 0x378333, 0x165947])
    b.rod(0x543731, [x, y - 0.6, z], [x + dx, y + h, z + dz], h * 0.078)
    for (let i = 0; i < 4; i++) {
      const a = i * 2.4,
        xx = x + dx + cos(a) * 3,
        zz = z + dz + sin(a) * 3,
        yy = y + h - range(0, 3)
      b.rod(0x543731, [x + dx * 0.6, y + h * 0.52, z + dz * 0.6], [xx, yy, zz], 0.38)
      b.shape(2, c, xx, yy, zz, 4.7, 2.95, 4.3, a)
      b.shape(2, 0x498934, xx, yy + 1.7, zz, 3.7, 2.2, 3.3, a)
      b.rod(0x563932, [x + cos(a) * 2, y - 0.23, z + sin(a) * 2], [x, y + 2.5, z], 0.42)
      if (i % 2) b.rod(0x194c35, [xx, yy, zz], [xx + 0.3, yy - range(4, 9), zz], 0.1)
    }
  }
}
function tent(b, x, y, z, c) {
  for (const i of [-1, 1]) {
    const l = [x + i * 2.25, y - 0.15, z + 1.9],
      r = [x + i * 2.25, y - 0.15, z - 1.9],
      a = [x, y + 3, z + 1.9],
      d = [x, y + 3, z - 1.9]
    b.tri(l, a, r, c)
    b.tri(r, a, d, c)
    b.tri(l, a, [x + i * 0.98, y, z + 1.92], 0xf8ce82)
    b.tri(r, d, [x, y, z - 1.9], 0x895537)
    b.rod(wood, l, [x - i * 0.22, y + 3.36, z + 1.9], 0.1)
    b.rod(wood, r, [x - i * 0.22, y + 3.36, z - 1.9], 0.1)
    b.rod(edge, l, [l[0] + i * 0.68, y, z + 2.7], 0.034)
  }
  b.rod(wood, [x, y + 3, z - 2.25], [x, y + 3, z + 2.25], 0.1)
  b.shape(0, 0x643729, x, y + 0.06, z, 3.7, 0.13, 3.8)
}
export function scenery(scene) {
  const terrain = atlas(),
    tex = new T.CanvasTexture(terrain)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  const g = new T.PlaneGeometry(size * 2, size * 2, size, size)
  g.rotateX(-PI / 2)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) p.setY(i, heights(p.getX(i), p.getZ(i)))
  g.computeVertexNormals()
  const ground = new T.Mesh(g, new T.MeshLambertMaterial({ map: tex }))
  ground.receiveShadow = true
  scene.add(ground)
  const sea = new T.Mesh(
    new T.PlaneGeometry(1100, 1100),
    new T.MeshPhongMaterial({ color: 0x0aaaac, shininess: 24, specular: 0xc2fafa }),
  )
  sea.rotation.x = -PI / 2
  scene.add(sea)
  const blocks = [],
    chunks = []
  function solid(x, z, r) {
    blocks.push({ x, z, r })
  }
  const bg = new Batch()
  for (let i = 0; i < 72; i++) {
    let a = i * 2.4,
      x = sin(a) * 308,
      z = cos(a) * 308,
      h = range(30, 107)
    bg.shape(2, 0x27584e, x, 0, z, 50, h, 49, a)
    bg.shape(2, 0x38835c, x, h * 0.66, z, 36, h * 0.37, 38, a)
  }
  bg.finish(scene, false)
  for (let ix = -6; ix < 6; ix++)
    for (let iz = -6; iz < 6; iz++) {
      const b = new Batch(),
        flora = new Batch()
      for (let j = 0; j < 106; j++) {
        const x = (ix + rng()) * 44,
          z = (iz + rng()) * 44,
          y = heights(x, z),
          d = trail(x, z)
        const dc = Math.min(...camps.map((c) => near(c, { x, z })))
        if (
          vaults.some((v) => near(v, { x, z }) < 5) ||
          y < 0.17 ||
          dc < 8.6 ||
          d < 2.2 ||
          crossings.some((k) => abs(k - x) < 4 && abs(z - river(k)) < 30)
        )
          continue
        if (j < 16 && d > 4.5 && dc > 13) {
          const palm = rng() < 0.68
          tree(b, x, y, z, range(7, 13) * (palm ? 1 : 1.4), palm)
          solid(x, z, palm ? 0.59 : 1.08)
        } else if (j < 20 && d > 4 && dc > 12) {
          const s = range(0.46, 2)
          b.shape(2, 0x66705c, x, y - 0.35, z, s, s * 1.1, s, range(0, 5))
          b.shape(2, 0x688831, x, y + s * 0.48, z, s * 0.88, s * 0.45, s * 0.87)
          solid(x, z, s * 0.94)
        } else if (j < 46) plant(flora, x, y, z, range(0.46, 1.45))
        else {
          const c = pick(greens)
          for (let k = 0; k < 4; k++) {
            const xx = x + range(-0.5, 0.5),
              zz = z + range(-0.5, 0.5)
            flora.tri(
              [xx - 0.12, y - 0.12, zz],
              [xx + 0.11, y - 0.12, zz],
              [xx + range(-0.4, 0.4), y + range(0.24, 0.75), zz + 0.16],
              c,
            )
          }
        }
      }
      chunks.push({
        x: ix * 44 + 22,
        z: iz * 44 + 22,
        trees: b.finish(scene),
        flora: flora.finish(scene, false),
      })
    }
  for (const { x, z } of vaults) {
    const y = heights(x, z),
      b = new Batch()
    for (const sign of [-1, 1]) {
      const u = x + sign * 2.1
      b.shape(0, stone, u, y + 1.28, z, 1, 4, 0.9)
      for (const f of [0.35, 2.89, 3.45])
        b.shape(0, f === 2.89 ? edge : 0x958967, u, y + f, z, 1.24, 0.31, 1.16)
      b.shape(2, 0x509232, u, y + 3.73, z, 0.93, 0.51, 0.82)
      plant(b, u + 0.65 * sign, y, z + 0.55, 1.1)
      solid(u, z, 0.61)
    }
    b.shape(0, 0x827558, x, y + 3.66, z, 5.28, 0.52, 1.2)
    b.shape(0, edge, x, y + 3.66, z, 1, 0.74, 1.36)
    b.shape(0, 0x12655e, x, y + 3.66, z, 0.55, 0.54, 1.41)
    b.shape(0, stone, x, y + 0.37, z, 1.75, 0.86, 1.52)
    b.shape(0, edge, x, y + 0.78, z, 1.84, 0.15, 1.6)
    solid(x, z, 0.94)
    b.finish(scene)
  }
  for (const x of crossings) {
    let b = new Batch(),
      z = river(x)
    for (let i = -28; i <= 28; i++)
      b.shape(0, pick([wood, 0x995e32, 0xbc8044]), x, 1.99, z + i, 5, 0.22, 0.96)
    for (let s of [-2.4, 2.4])
      for (let i = -28; i <= 28; i += 7) {
        b.rod(wood, [x + s, -1, z + i], [x + s, 3.52, z + i], 0.14)
        if (i < 28) b.rod(edge, [x + s, 3.18, z + i], [x + s, 3.18, z + i + 7], 0.07)
      }
    b.finish(scene)
  }
  for (const c of camps) {
    const { x, z, id } = c,
      y = heights(x, z),
      b = new Batch()
    for (let i = 0; i < 12; i++) {
      const a = (i * tau) / 12
      b.shape(
        2,
        pick([stone, 0x484645, 0x94917b]),
        x + cos(a) * 0.92,
        y + 0.12,
        z + sin(a) * 0.92,
        0.34,
        0.26,
        0.29,
        a,
      )
      if (i % 2)
        b.rod(
          0x4a2515,
          [x + cos(a) * 0.8, y + 0.1, z + sin(a) * 0.8],
          [x - cos(a) * 0.28, y + 0.64, z - sin(a) * 0.28],
          0.18,
        )
    }
    solid(x, z, 1)
    if (id !== 5) {
      for (const s of [-1, 1]) {
        tent(
          b,
          x + s * 6,
          y,
          z - 5,
          [0xe4973b, 0x1c9490, 0xb94a2f, 0x836ab5, 0xdba52d][(id + (s === 1 ? 1 : 0)) % 5],
        )
        solid(x + s * 6, z - 5, 2.2)
        tree(b, x + s * 9, y, z + 1, 8 + s, true)
        solid(x + s * 9, z + 1, 0.57)
        for (let i = 0; i < 14; i++)
          plant(b, x + s * range(7, 10), y, z + range(-3, 8), range(0.48, 1.35))
        for (let i = 0; i < 2; i++) {
          const u = x + s * (5 + i),
            v = z - 2
          b.shape(1, wood, u, y + 0.5, v, 0.51, 1, 0.51, 0)
          for (let f of [0.18, 0.81])
            b.shape(1, stone, u, y + f, v, 0.52 - f * 0.12, 0.072, 0.52 - f * 0.12)
        }
      }
      for (let i = -4; i <= 4; i++) {
        const u = x + i * 0.85,
          v = y + 3.6 + i * i * 0.044
        b.tri(
          [u - 0.41, v, z - 4],
          [u + 0.41, v, z - 4],
          [u, v - 0.86, z - 4],
          i % 2 ? 0xeb6222 : 0x13b7ae,
        )
        b.rod(
          wood,
          [u - 0.44, v + (0.25 - i) * 0.044, z - 4],
          [u + 0.44, v + (0.25 + i) * 0.044, z - 4],
          0.035,
        )
      }
      for (let s of [-1, 1]) b.rod(wood, [x + s * 3.92, y, z - 4], [x + s * 3.92, y + 4.85, z - 4], 0.09)
    } else {
      for (let i = 0; i < 10; i++) {
        b.shape(0, i % 2 ? stone : 0x887961, x, y + i * 1.25, z - 23, 35 - i * 2, 1.35, 28 - i * 1.6)
        for (let j = 0; j < 4; j++)
          b.shape(0, 0xb9a580, x, y + i * 1.25 + j * 0.31, z - 6 - i * 1.3 - j * 0.32, 5, 0.38, 4)
      }
      for (const s of [-1, 1]) {
        b.shape(1, stone, x + s * 5, y + 17, z - 23, 1.4, 11, 1.4)
        b.shape(3, edge, x + s * 5, y + 24, z - 23, 1.4, 4, 1.4)
      }
      solid(x, z - 21, 15)
    }
    const tx = x + 4,
      tz = z + 2
    for (let s of [-0.81, 0.81])
      for (let t of [-0.68, 0.68]) b.shape(0, wood, tx + s, y + 0.42, tz + t, 0.15, 0.9, 0.15)
    b.shape(0, wood, tx, y + 0.86, tz, 2.15, 0.14, 1.82)
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 8; j++) {
        const a = tx + (i - 3.5) * 0.178,
          d = tz + (j - 3.5) * 0.178
        b.shape(0, (i + j) % 2 ? 0x271911 : 0xffe9ad, a, y + 0.95, d, 0.178, 0.046, 0.178)
        if (j < 2 || j > 5)
          b.shape(
            1,
            j < 2 ? 0x181320 : 0xfff2bb,
            a,
            y + 1.06,
            d,
            0.069,
            j === 0 || j === 7 ? 0.24 : 0.17,
            0.069,
          )
      }
    solid(tx, tz, 1.14)
    b.shape(1, wood, tx, y + 0.28, tz - 1.27, 0.42, 0.56, 0.42)
    for (let s of [-1, 1]) b.shape(1, wood, x + s * 1.76, y + 0.285, z - 1.35, 0.43, 0.57, 0.43)
    b.finish(scene)
  }
  // A spring runs down the rock shelf behind Orchid Falls.
  const falls = new Batch(),
    c = camps[1],
    xx = c.x,
    zz = c.z - 13
  for (let j = -3; j <= 3; j++) {
    const u = xx + j * 2.8,
      h = 11 + sin(j * 2) * 1.9
    falls.shape(2, 0x44584d, u, 3, zz - 4, 4.2, h, 4)
    falls.shape(2, 0x397c34, u, h + 2, zz - 4, 3.8, 2, 3.9)
    solid(u, zz - 4, 3.7)
  }
  falls.shape(0, 0x40babc, xx, 8.55, zz, 5.6, 10.2, 1.5)
  falls.shape(2, 0x38aaae, xx, 3.36, zz + 1.2, 5.3, 0.39, 3)
  falls.finish(scene)
  return { terrain, blocks, chunks, sea }
}
