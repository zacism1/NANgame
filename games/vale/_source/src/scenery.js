import { Inlay } from './craft.js'
import { gridHeight, Foliage, canopyMaterial } from './foliage.js'
import { surfaces } from './surfaces.js'
import * as T from 'three'
import {
  sites,
  beachTables,
  cove,
  shore,
  places,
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
let rng = random(34789)
const range = (a, b) => a + rng() * (b - a),
  pick = (a) => a[Math.floor(rng() * a.length)]
const shapes = [
  new T.BoxGeometry(),
  new T.CylinderGeometry(0.68, 1, 1, 7),
  new T.DodecahedronGeometry(1),
  new T.ConeGeometry(1, 1, 7),
  new T.LatheGeometry(
    [
      [0.071, 0],
      [0.071, 0.021],
      [0.049, 0.04],
      [0.026, 0.086],
      [0.043, 0.101],
      [0.044, 0.116],
      [0.015, 0.12],
    ].map(([x, y]) => new T.Vector2(x, y)),
    8,
  ),
]
const origin = new T.Vector3(),
  normal = new T.Vector3(),
  side = new T.Vector3(),
  scale = new T.Vector3(),
  m = new T.Matrix4(),
  q = new T.Quaternion(),
  v = new T.Vector3(),
  up = new T.Vector3(0, 1, 0),
  tint = new T.Color()
class Batch {
  constructor() {
    this.craft = new Inlay()
    this.foliage = new Foliage()
    this.p = []
    this.normals = []
    this.c = []
  }
  tri(a, b, c, color) {
    this.p.push(...a, ...b, ...c)
    origin.fromArray(a)
    normal.fromArray(b).sub(origin).cross(side.fromArray(c).sub(origin)).normalize()
    for (let n = 0; n < 3; n++) this.normals.push(normal.x, normal.y, normal.z)
    tint.set(color)
    for (let j = 0; j < 3; j++) this.c.push(tint.r, tint.g, tint.b)
  }
  shape(i, color, x, y, z, w, h, d, rot = 0) {
    const g = shapes[i],
      a = g.attributes.position
    if (typeof rot === 'number') q.setFromAxisAngle(up, rot)
    else q.copy(rot)
    m.compose(v.set(x, y, z), q, scale.set(w, h, d))
    tint.set(color)
    for (let j = 0; j < (g.index?.count || a.count); j++) {
      const index = g.index ? g.index.getX(j) : j
      v.fromBufferAttribute(i === 2 ? a : g.attributes.normal, index)
      v.set(v.x / w, v.y / h, v.z / d)
        .normalize()
        .applyQuaternion(q)
      this.normals.push(v.x, v.y, v.z)
      v.fromBufferAttribute(a, index).applyMatrix4(m)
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
    this.craft.finish(scene)
    if (!this.p.length) {
      if (!this.foliage.idx.length && !this.foliage.shadowIndex.length) return
      const group = new T.Group()
      this.foliage.finish(group, shadow)
      scene.add(group)
      return group
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3))
    g.setAttribute('normal', new T.Float32BufferAttribute(this.normals, 3))
    g.computeBoundingSphere()
    const obj = new T.Mesh(g, leafMat)
    obj.castShadow = shadow
    obj.receiveShadow = true
    if (this.foliage.idx.length || this.foliage.shadowIndex.length) {
      const group = new T.Group()
      if (this.p.length) group.add(obj)
      this.foliage.finish(group, shadow)
      scene.add(group)
      return group
    }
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
// Eight continuous rings keep the palm silhouette smooth even at eye level.
const rings = new T.CylinderGeometry(1, 1, 1, 9, 7, true)
function palmTrunk(b, x, y, z, h, dx, dz) {
  const pos = rings.attributes.position
  const length = h + 0.52
  for (let i = 0; i < rings.index.count; i++) {
    const j = rings.index.getX(i),
      t = pos.getY(j) + 0.5,
      nx = pos.getX(j),
      nz = pos.getZ(j)
    const r = 0.432 - 0.204 * t + 0.25 * Math.pow(1 - t, 12)
    const bend = 2 * t * t
    b.p.push(x + dx * bend + r * nx, y - 0.52 + length * t, z + dz * bend + r * nz)
    v.set(nx, (0.204 - 4 * t * (dx * nx + dz * nz)) / length, nz).normalize()
    b.normals.push(v.x, v.y, v.z)
    const light = (0.72 + 0.31 * t + 0.1 * nx) * (Math.round(t * 7) % 2 ? 0.89 : 1.14)
    b.c.push(0.236 * light, 0.105 * light, 0.051 * light)
  }
  return [x + dx * 2, y + h, z + dz * 2]
}
function plant(b, x, y, z, h) {
  const flower = rng() < 0.135
  b.foliage.shrub(x, y, z, h, flower)
}
function tree(b, x, y, z, h, palm, autumn, highland) {
  const dx = range(-1, 1),
    dz = range(-1, 1)
  b.foliage.shade(x, y, z, palm ? 1.38 : 2.84)
  if (palm) {
    const p = palmTrunk(b, x, y, z, h, dx, dz)
    for (let i = 0; i < 10; i++)
      b.foliage.strip(
        0,
        ...p,
        i * 2.4,
        range(2.1, 3.4),
        range(2.1, 6.1),
        h * range(0.39, 0.62),
        4.35,
        0xf4ffdf,
        range(0.82, 1.24),
      )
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
    b.rod(0x543731, [x, y - 0.6, z], [x + dx, y + h, z + dz], h * 0.078)
    for (let i = 0; i < 4; i++) {
      const a = i * 2.4,
        xx = x + dx + cos(a) * 3,
        zz = z + dz + sin(a) * 3,
        yy = y + h - range(0, 3)
      // A broad leafy layer under the tree canopy fills gaps along distant trails.
      if (i % 2 === 1) {
        b.foliage.strip(
          1,
          xx,
          heights(xx, zz) - 1.3,
          zz,
          a,
          5.7,
          h * 0.56,
          0.67,
          0,
          highland ? 0x86cdc2 : 0x92be8c,
          0.81,
        )
        b.foliage.strip(1, xx, heights(xx, zz) - 1.1, zz, a + 1.52, 6.1, h * 0.58, 0.9, 0, 0xbdda98, 0.9)
      }
      b.rod(0x543731, [x + dx * 0.6, y + h * 0.52, z + dz * 0.6], [xx, yy, zz], 0.38)
      b.foliage.crown(xx, yy, zz, a, autumn, highland)
      b.rod(0x563932, [x + cos(a) * 2, y - 0.23, z + sin(a) * 2], [x, y + 2.5, z], 0.42)
      if (i % 2) {
        const len = range(4, 9)
        b.rod(0x194c35, [xx, yy, zz], [xx + 0.3, yy - len, zz], 0.054)
        b.foliage.strip(2, xx + 0.18, yy - len * 0.63, zz, a, 1.04, len * 0.36, 0.17, 0, 0x94ad72)
      }
    }
  }
}
function tent(b, x, y, z, c) {
  for (const i of [-1, 1]) {
    const l = [x + i * 2.25, y - 0.15, z + 1.9],
      r = [x + i * 2.25, y - 0.15, z - 1.9],
      a = [x, y + 3, z + 1.9],
      d = [x, y + 3, z - 1.9]
    const emblem = c === 0xe4973b || c === 0xb94a2f ? 1 : 0
    b.craft.patch(emblem, a, d, r, l)
    // Interior curtains, folded valance and gilded seams.
    b.craft.patch(
      emblem,
      a,
      [x + i * 0.74, y + 1.95, z + 1.92],
      [x + i * 1.39, y + 0.05, z + 1.94],
      [x + i * 0.78, y + 0.08, z + 1.96],
    )
    b.rod(edge, [x, y + 3, z + 1.96], [x + i * 0.78, y + 0.12, z + 1.96], 0.034)
    for (const t of [0.57, 1.12, 1.69]) {
      const u = x + i * t
      b.rod(0x985020, [u, y + 0.16, z + 1.52], [u, y + 0.16, z + 2.48], 0.064)
    }
    b.tri(l, a, [x + i * 0.98, y, z + 1.92], 0xf8ce82)
    b.tri(r, d, [x, y, z - 1.9], 0x895537)
    for (let j = 0; j < 9; j++) {
      const k = j / 9,
        px = x + i * 2.25 * k,
        py = y + 3 - 3.15 * k
      b.tri(
        [px, py, z + 1.94],
        [px + i * 0.25, py - 0.35, z + 1.94],
        [px + i * 0.08, py - 0.22, z + 1.97],
        j % 2 ? 0x6a3823 : edge,
      )
    }
    b.rod(wood, l, [x - i * 0.22, y + 3.36, z + 1.9], 0.1)
    b.rod(wood, r, [x - i * 0.22, y + 3.36, z - 1.9], 0.1)
    b.rod(edge, l, [l[0] + i * 0.68, y, z + 2.7], 0.034)
  }
  b.rod(wood, [x, y + 3, z - 2.25], [x, y + 3, z + 2.25], 0.1)
  b.shape(0, 0x442113, x, y + 0.06, z, 3.7, 0.13, 3.8)
  b.craft.mat(0, x, y + 0.13, z + 0.9, 2.6, 2.15)
  b.tri([x - 1.9, y, z], [x, y + 2.74, z], [x + 1.9, y, z], 0x241a18)
  b.shape(2, edge, x, y + 3.1, z + 2.25, 0.18, 0.25, 0.18)
  b.rod(edge, [x, y + 3, z + 2.25], [x, y + 2.3, z + 2.25], 0.018)
  b.shape(1, 0xffae32, x, y + 2.15, z + 2.25, 0.135, 0.31, 0.135)
  b.shape(3, wood, x, y + 2.39, z + 2.25, 0.218, 0.18, 0.218)
}
function coralCove(scene, solid) {
  const b = new Batch(),
    sand = 0xe9b961,
    red = 0xf6492a,
    blue = 0x08a4a3,
    ivory = 0xffedbc
  const seed = random(334)
  // Keep the east-west footpath clear behind the player.
  for (const [x, z, h] of [
    [65, 92, 8],
    [69, 88, 8],
    [76, 89, 10],
    [94, 87, 11],
    [91, 91, 7],
    [97, 95, 12],
    [61, 103, 9],
    [100, 102, 10],
    [110, 89, 11],
    [118, 85, 9],
    [57, 72, 10],
  ]) {
    const y = heights(x, z)
    tree(b, x, y, z, h, true)
    solid(x, z, 0.52)
    for (let i = 0; i < 13; i++) {
      const u = x + 2.4 * cos(i * 2.4) * seed(),
        v = z + 2.4 * sin(i * 2.4) * seed()
      plant(b, u, heights(u, v), v, 0.5 + seed() * 0.97)
    }
  }
  for (const { id, x, z } of beachTables) {
    const y = heights(x, z),
      color = id === 'twenty' ? red : blue
    if (id === 'sand') {
      for (const offset of [-0.39, 0.39]) {
        for (let i = 0; i < 2; i++) {
          b.shape(0, i ? sand : 0x905637, x + offset + i * 0.05, y + 0.023, z + 1.03, 0.048, 0.026, 2.4)
          b.shape(0, i ? sand : 0x905637, x, y + 0.022, z + 1.03 + offset + i * 0.05, 2.4, 0.026, 0.048)
        }
      }
      for (const [dx, dz] of [
        [-0.78, -0.78],
        [0.78, 0],
      ])
        for (const a of [-0.78, 0.78])
          b.shape(0, red, x + dx, y + 0.05, z + 1.03 + dz, 0.08, 0.075, 0.67, a)
      for (const [dx, dz] of [
        [0, 0],
        [-0.78, 0.78],
      ])
        for (let i = 0; i < 13; i++)
          b.shape(
            2,
            blue,
            x + dx + 0.24 * cos((i * tau) / 13),
            y + 0.056,
            z + 1.03 + dz + 0.24 * sin((i * tau) / 13),
            0.076,
            0.07,
            0.075,
          )
    } else {
      for (const a of [-1, 1])
        for (const d of [-1, 1]) b.shape(1, wood, x + a * 0.8, y + 0.39, z + d * 0.47, 0.11, 0.83, 0.11)
      for (let i = -3; i <= 3; i++)
        b.shape(0, i % 2 ? 0xb96c38 : 0xcd8c46, x + i * 0.314, y + 0.84, z, 0.305, 0.14, 1.42)
      b.craft.face(id === 'pairs' ? 0 : 1, x, y + 0.19, z + 0.713, 1.48, 0.62)
      b.shape(0, edge, x, y + 0.92, z, 1.88, 0.025, 1.23)
      b.shape(0, 0x096457, x, y + 0.94, z, 1.82, 0.02, 1.17)
      for (let i = 0; i < 8; i++) {
        const u = x + ((i % 4) - 1.5) * 0.36,
          v = z + (i < 4 ? -0.22 : 0.22)
        b.shape(0, ivory, u, y + 0.957, v, 0.233, 0.015, 0.335)
        b.shape(
          0,
          id === 'pairs' ? blue : i % 2 ? red : 0x1c1618,
          u,
          y + 0.968,
          v,
          id === 'pairs' ? 0.2 : 0.094,
          0.01,
          id === 'pairs' ? 0.31 : 0.094,
          id === 'pairs' ? 0 : 0.785,
        )
      }
      b.shape(1, wood, x, y + 0.31, z - 0.85, 0.45, 0.62, 0.45)
      solid(x, z, 1)
      for (const sign of [-1, 1]) {
        const u = x + sign * 2.18
        b.rod(wood, [u, y - 0.1, z - 1.52], [u, y + 3.46, z - 1.52], 0.1)
        solid(u, z - 1.52, 0.12)
        for (const k of [1.1, 2.6, 2.76, 3.28]) b.shape(1, edge, u, y + k, z - 1.52, 0.137, 0.08, 0.137)
        b.rod(wood, [u, y + 3.24, z - 1.52], [u, y + 3.24, z + 0.65], 0.065)
      }
      for (let i = 0; i < 10; i++) {
        const u = x - 2.5 + i * 0.5,
          c = i % 2 ? ivory : color
        const a = [u, y + 3.68, z - 1.63],
          d = [u + 0.5, y + 3.68, z - 1.63],
          l = [u, y + 3.18, z + 0.78],
          r = [u + 0.5, y + 3.18, z + 0.78]
        b.tri(a, d, l, c)
        b.tri(l, d, r, c)
        b.tri(l, r, [u + 0.25, y + 2.87, z + 0.79], c)
      }
    }
  }
  for (const [x, z, h] of [
    [68, 51, 11],
    [71, 48, 7],
    [106, 39, 14],
    [112, 43, 10],
    [116, 47, 6],
    [99, 39, 6],
    [73, 66, 1.5],
    [75, 65, 1],
  ]) {
    b.shape(2, 0x756157, x, 0, z, 3.2, h, 3.7)
    b.shape(2, 0x529c35, x, 0.85 * h, z, 2.95, h * 0.22, 3.25)
    if (h > 5) {
      tree(b, x, h, z, 6, true)
      // Staggered ledges and an overhanging fringe break up the sea stacks.
      for (let i = 0; i < 13; i++) {
        const a = i * 2.4,
          u = x + 1.9 * cos(a),
          v = z + 2.06 * sin(a)
        const ledge = h * (0.78 + 0.084 * cos(a * 1.8))
        b.shape(2, i % 2 ? 0x736654 : 0x625752, u, ledge * 0.45, v, 1.31, ledge * 0.61, 1.52, a)
        b.foliage.shrub(u, ledge * 0.94, v, 1.9 + 0.5 * sin(i), i % 5 === 0)
        if (i % 3 === 0) {
          b.shape(2, 0x655f4c, x + cos(a) * 2.35, 0.22, z + sin(a) * 2.35, 1.18, 1.43, 1.16)
          b.foliage.strip(1, u, ledge * 0.53, v, a, 2.84, ledge * 0.57, 0.93, 0, 0x99be76)
        }
      }
    }
    solid(x, z, 2.9)
  }
  const x = 93,
    z = 64
  b.shape(2, wood, x, 0.25, z, 3.7, 0.68, 1)
  b.rod(wood, [x, 0, z], [x, 7.5, z], 0.096)
  b.tri([x + 0.1, 7, z], [x + 0.1, 1.12, z], [x + 3.5, 1.12, z], ivory)
  b.tri([x - 0.14, 6.4, z], [x - 0.14, 1.22, z], [x - 2.9, 1.22, z], red)
  b.tri([x, 7.52, z], [x, 6.82, z], [x - 1.7, 7.2, z], blue)
  for (let j = -2; j <= 2; j++) solid(x + 1.16 * j, z, 0.84)
  // Hibiscus, ferns and shell clusters around the edges of the court.
  for (const [x, z] of [
    [70.4, 94],
    [76, 94],
    [83.5, 93],
    [90, 94],
    [69, 98],
    [91, 98],
    [65, 99],
    [96, 100],
  ]) {
    for (let k = 0; k < 7; k++) {
      const u = x + seed() * 1.7 - 0.85,
        v = z + seed() * 1.45 - 0.72,
        h = 0.3 + seed() * 0.8,
        y = heights(u, v)
      plant(b, u, y, v, h)
      if (k % 2 === 0) {
        for (let i = 0; i < 6; i++)
          leaf(b, u, y + h * 0.88, v, (i * tau) / 6, 0.3, 0.13, 0.4, 0.26, k % 4 ? 0xff3854 : 0xff8817, 3)
        b.shape(2, 0xffdc37, u, y + h * 0.88 + 0.14, v, 0.096, 0.12, 0.095)
      }
    }
  }
  for (let k = 0; k < 175; k++) {
    const x = 62 + seed() * 43,
      z = 83 + seed() * 21,
      y = heights(x, z)
    if (y < 0.1 || abs(z - 97) < 1 || beachTables.some((c) => near(c, { x, z }) < 2.5)) continue
    if (k % 11 === 0)
      for (let i = 0; i < 5; i++) {
        const a = (i * tau) / 5
        b.shape(2, 0xfa6632, x + 0.115 * sin(a), y + 0.047, z + 0.115 * cos(a), 0.076, 0.056, 0.17, a)
      }
    else
      b.shape(
        2,
        k % 3 ? ivory : 0xd79158,
        x,
        y + 0.018,
        z,
        0.046 + seed() * 0.079,
        0.047,
        0.082,
        seed() * PI,
      )
  }
  b.finish(scene)
}

function shoreCrab(scene) {
  const shell = new Batch()
  shell.shape(2, 0xea4020, 0, 0.17, 0, 0.27, 0.14, 0.19)
  for (const sign of [-1, 1]) {
    const u = sign * 0.11
    shell.rod(0xde4221, [u, 0.21, 0.1], [u, 0.34, 0.11], 0.032)
    shell.shape(2, 0xffffd8, u, 0.33, 0.12, 0.054, 0.056, 0.054)
    shell.shape(2, 0x120d16, u, 0.34, 0.163, 0.029, 0.032, 0.025)
    shell.rod(0xea5121, [sign * 0.18, 0.15, 0.14], [sign * 0.35, 0.23, 0.27], 0.047)
    shell.shape(2, 0xfe5621, sign * 0.37, 0.24, 0.28, 0.105, 0.096, 0.092)
    for (const p of [-1, 1])
      shell.shape(3, 0xff952b, sign * 0.37 + p * 0.055, 0.34, 0.28, 0.05, 0.15, 0.052)
  }
  const body = shell.finish(scene, false)
  const legs = [0, 1].map((phase) => {
    const b = new Batch()
    for (const sign of [-1, 1])
      for (let i = 0; i < 2; i++) {
        const z = (i * 2 + phase - 1.5) * 0.084
        const knee = [sign * 0.33, 0.14, z * 1.5]
        b.rod(0xff6622, [sign * 0.14, 0.12, z], knee, 0.034)
        b.rod(0xe44521, knee, [sign * 0.43, 0, z * 1.8], 0.026)
      }
    const leg = b.finish(scene, false)
    body.add(leg)
    return leg
  })
  return (t, player) => {
    body.visible = near(player, cove) < 35
    if (!body.visible) return
    const x = 80 + sin(t * 0.48) * 4.9,
      z = 98.9 + 0.55 * cos(t * 0.87)
    const gait = sin(t * 17) * Math.abs(cos(t * 0.48))
    body.position.set(x, heights(x, z) + 0.025 + 0.014 * Math.abs(gait), z)
    legs.forEach((leg, i) =>
      leg.position.set(0.051 * (i ? -gait : gait), 0.056 * Math.max(0, i ? -gait : gait), 0),
    )
  }
}
export function scenery(scene) {
  const terrain = atlas(),
    tex = new T.CanvasTexture(terrain)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  const { ground, water, time } = surfaces(tex, leafMat)
  canopyMaterial(time)
  // Preserve a single continuous height field, split so off-screen terrain is culled.
  function terrainTile(x, z) {
    const g = new T.PlaneGeometry(44, 44, 22, 22)
    g.rotateX(-PI / 2)
    const { position: p, uv } = g.attributes
    for (let i = 0; i < p.count; i++) {
      const u = x + p.getX(i),
        v = z + p.getZ(i)
      p.setY(i, gridHeight(u, v))
      uv.setXY(i, 0.5 + u / (size * 2), 0.5 - v / (size * 2))
    }
    g.computeVertexNormals()
    const ob = new T.Mesh(g, ground)
    ob.receiveShadow = true
    ob.position.set(x, 0, z)
    scene.add(ob)
    return ob
  }
  const sea = new T.Mesh(new T.PlaneGeometry(1100, 1100), water)
  sea.rotation.x = -PI / 2
  scene.add(sea)
  const blocks = []
  function solid(x, z, r) {
    blocks.push({ x, z, r })
  }
  // Soft contact around the base of large props also works without shadow maps.
  const ctx = terrain.getContext('2d')
  function shade(x, z, r) {
    const g = ctx.createRadialGradient(x, z, 0.3, x, z, r)
    g.addColorStop(0, '#172115ac')
    g.addColorStop(1, '#17211500')
    ctx.fillStyle = g
    ctx.fillRect(x - r, z - r, 2 * r, 2 * r)
  }
  const bg = new Batch()
  for (let i = 0; i < 110; i++) {
    let a = i * 2.4,
      x = (sin(a) * (size + 53)) / Math.max(abs(sin(a)), abs(cos(a))),
      z = (cos(a) * (size + 53)) / Math.max(abs(sin(a)), abs(cos(a))),
      h = range(30, 107)
    bg.shape(2, 0x27584e, x, 0, z, 50, h, 49, a)
    bg.shape(2, 0x38835c, x, h * 0.66, z, 36, h * 0.37, 38, a)
  }
  bg.finish(scene, false)
  // Generate only the nearby forest. Each cell has a stable independent seed.
  const cells = new Map()
  function generate(ix, iz) {
    const colliders = []
    function solid(x, z, r) {
      colliders.push({ x, z, r })
    }
    rng = random(184661 + (ix + 11) * 15731 + (iz + 11) * 39293)
    const autumn = ix < -4,
      highland = iz < -4,
      coast = ix > 4
    const b = new Batch(),
      flora = new Batch()
    for (let j = 0; j < 154; j++) {
      const x = (ix + rng()) * 44,
        z = (iz + rng()) * 44,
        y = heights(x, z),
        d = trail(x, z)
      const dc = Math.min(...places.map((c) => near(c, { x, z })))
      if (
        vaults.some((v) => near(v, { x, z }) < 5) ||
        y < 0.17 ||
        shore(x, z) < 9 ||
        near(cove, { x, z }) < 18 ||
        dc < 8.6 ||
        d < 2.2 ||
        crossings.some((k) => abs(k - x) < 4 && abs(z - river(k)) < 30)
      )
        continue
      if (j < 16 && d > 4.5 && dc > 13) {
        const palm = rng() < (coast ? 0.92 : highland ? 0.22 : 0.64)
        tree(b, x, y, z, range(7, 13) * (palm ? 1 : 1.4), palm, autumn, highland)
        solid(x, z, palm ? 0.59 : 1.08)
        if (!palm)
          for (let k = 0; k < 4; k++) {
            const xx = x + cos(k * 2.4) * 1.6,
              zz = z + sin(k * 2.4) * 1.6
            plant(flora, xx, heights(xx, zz), zz, range(0.8, 1.42))
          }
      } else if (j < 20 && d > 4 && dc > 12) {
        const s = range(0.46, 2)
        b.shape(2, 0x66705c, x, y - 0.35, z, s, s * 1.1, s, range(0, 5))
        b.shape(2, 0x688831, x, y + s * 0.48, z, s * 0.88, s * 0.45, s * 0.87)
        flora.foliage.shade(x, y, z, s * 1.58)
        solid(x, z, s * 0.94)
      } else if (j < 92) plant(flora, x, y, z, range(0.45, j < 46 ? 1.85 : 1.05))
      else {
        // Low groundcover stays on the same alpha-tested draw as the larger plants.
        const scale = range(0.32, 0.69)
        flora.foliage.strip(
          2,
          x,
          y - 0.09,
          z,
          range(0, tau),
          scale * 1.72,
          scale,
          scale * 0.21,
          0,
          0xc0d988,
          0.9,
        )
      }
    }
    const x = ix * 44 + 22,
      z = iz * 44 + 22
    return {
      x,
      z,
      colliders,
      ground: terrainTile(x, z),
      trees: b.finish(scene),
      flora: flora.finish(scene, false),
    }
  }
  function stream(player, tier) {
    const cx = Math.floor(player.x / 44),
      cz = Math.floor(player.z / 44)
    const trees = [89, 105, 124, 142][tier],
      flora = [45, 54, 69, 79][tier],
      ground = [116, 134, 151, 167][tier]
    let budget = 1
    for (let ring = 0; ring <= 3; ring++)
      for (let i = -ring; i <= ring; i++)
        for (let j = -ring; j <= ring; j++) {
          if (Math.max(abs(i), abs(j)) !== ring) continue
          const ix = cx + i,
            iz = cz + j,
            key = ix * 100 + iz
          if (ix < -10 || ix >= 10 || iz < -10 || iz >= 10 || cells.has(key)) continue
          // Keep a buffer between the load and disposal radii, including diagonal cells.
          if ((ix * 44 + 22 - player.x) ** 2 + (iz * 44 + 22 - player.z) ** 2 > (ground + 13) ** 2)
            continue
          if (ring > 1 && budget-- <= 0) continue
          cells.set(key, generate(ix, iz))
        }
    const nearby = blocks.filter((o) => abs(o.x - player.x) < o.r + 18 && abs(o.z - player.z) < o.r + 18)
    for (const [key, cell] of cells) {
      const d = near(cell, player)
      if (d > ground + 39) {
        for (const ob of [cell.trees, cell.flora, cell.ground])
          if (ob) {
            scene.remove(ob)
            ob.traverse((part) => part.geometry?.dispose())
          }
        cells.delete(key)
        continue
      }
      cell.ground.visible = d < ground
      if (cell.trees) cell.trees.visible = d < trees
      if (cell.flora) cell.flora.visible = d < flora
      if (d < 52) nearby.push(...cell.colliders)
    }
    return nearby
  }
  for (const { x, z, id } of sites) {
    const b = new Batch(),
      y = heights(x, z),
      color = [0x10af90, 0xe45227, 0x12b9c8, 0xea932a, 0xf3e6bc, 0x9155d4][id]
    for (let i = 0; i < 3; i++)
      b.shape(
        1,
        i === 1 ? edge : stone,
        x,
        y + 0.16 + i * 0.32,
        z,
        1.25 - i * 0.15,
        0.36,
        1.25 - i * 0.15,
      )
    b.craft.mat(3, x, y + 0.035, z, 4, 4)
    solid(x, z, 1.12)
    for (let i = 0; i < 9; i++) {
      const a = (i - 4) * 0.46,
        u = x + sin(a) * 6,
        v = z - cos(a) * 6
      if ((id === 5 || id === 4 || id === 2) && i > 0 && i < 8) continue
      // The trail from Cinder Hollow enters Parrot Court from the north.
      if (id === 1 && i === 4) continue
      const h = 3.5 + Math.cos(i * 1.57 + id) * 1.6
      b.shape(1, stone, u, y + h / 2, v, 0.67, h, 0.67)
      b.shape(1, edge, u, y + h, v, 0.62, 0.25, 0.62)
      b.shape(3, color, u, y + h + 1, v, 0.58, 2, 0.58)
      plant(b, u, y, v + 0.8, 1.4)
      solid(u, v, 0.67)
    }
    shade(x, z, 2.7)
    if (id === 0) {
      // Strangler roots wrap the gate and sink back into the earth.
      for (const side of [-1, 1]) {
        tree(b, x + side * 5, y, z - 5, 12, false)
        solid(x + side * 5, z - 5, 1.1)
        for (let k = 0; k < 6; k++) {
          let prev = [x + side * 5, y + 8, z - 5]
          for (let i = 1; i <= 8; i++) {
            const a = k + i * 0.61
            const pt = [
              x + side * (4.5 - i * 0.36 + cos(a) * 0.66),
              y + 8 - i,
              z - 5 + i * 0.68 + sin(a) * 0.73,
            ]
            b.rod(k % 2 ? wood : 0x39602b, prev, pt, 0.32 - 0.024 * i)
            if (i % 2 === 0) leaf(b, ...pt, a, 1.1, 0.32, 1.12, 0.8, 0x7eba38, 3)
            prev = pt
          }
        }
      }
    }
    if (id === 1) {
      for (let j = 0; j < 20; j++) {
        const a = (j * tau) / 20,
          u = x + 5 * sin(a),
          v = z + 5 * cos(a)
        b.rod(edge, [u, y + 5.4, v], [u, y + 3.9, v], 0.025)
        for (let k = 0; k < 3; k++)
          leaf(b, u, y + 4 - k * 0.34, v, a, 0.38, 0.21, 0.04, 0.88, [0xf0471b, 0xf3ba17, 0x126dbc][k], 4)
      }
    }
    if (id === 2) {
      for (let j = -5; j <= 5; j++) {
        const u = x + j * 1.45,
          h = 6.9 - abs(j) * 0.53
        b.shape(2, stone, u, y + h / 2, z - 8, 1.5, h * 0.61, 2.2)
        b.shape(2, 0x498433, u, y + h, z - 8, 1.42, 0.74, 1.82)
        solid(u, z - 8, 1.54)
        if (abs(j) < 3) b.shape(1, 0x37c7ce, u, y + h / 2, z - 6.1, 1, h, 1)
        else tree(b, u, y + h, z - 8, 7, true)
      }
    }
    if (id === 3) {
      for (let i = 0; i < 21; i++) {
        const a = i * 2.4,
          u = x + sin(a) * 7,
          v = z - 9 + cos(a) * 2,
          h = 3 + 14 * Math.pow(1 - abs(sin(a)), 2)
        b.shape(1, i % 2 ? 0xb85618 : 0xd98a16, u, y + 0.39 * h, v, 1, h * 0.82, 1)
        b.shape(3, 0xffc034, u, y + 0.89 * h, v, 0.71, h * 0.2, 0.71)
        solid(u, v, 0.92)
      }
    }
    if (id === 4) {
      for (let j = -6; j <= 6; j++) {
        const u = x + j * 0.73,
          h = y + 4.1 + j * j * 0.046
        b.tri([u - 0.38, h, z - 3], [u + 0.38, h, z - 3], [u, h - 1, z - 3], j % 2 ? 0xf29432 : 0xee2450)
        b.rod(wood, [u - 0.38, h - j * 0.046, z - 3], [u + 0.38, h + j * 0.046, z - 3], 0.047)
      }
      for (const side of [-1, 1]) {
        const u = x + side * 5.5
        tent(b, u, y, z - 6, side < 0 ? 0xa03521 : 0x2153a5)
        solid(u, z - 6, 2.3)
        b.shape(0, wood, u, y + 0.56, z - 3.7, 3.6, 1.12, 0.95)
        for (let i = -2; i <= 2; i++) {
          const k = u + i * 0.71
          solid(k, z - 3.7, 0.5)
          for (let j = 0; j < 13; j++)
            b.shape(
              2,
              [0xf5ae1a, 0x98c625, 0xc03619, 0x8a2d64, 0x139b6a][i + 2],
              k + 0.22 * cos(j * 2.4),
              y + 1.18 + 0.018 * j,
              z - 3.7 + 0.22 * sin(j * 2.4),
              0.14,
              0.14,
              0.14,
            )
        }
      }
    }
    if (id === 5) {
      for (let i = -4; i <= 4; i++) {
        const u = x + i * 1.6,
          v = z - 8 + abs(i) * 0.62
        b.shape(0, wood, u, y + 2.2, v, 1.6, 4.4, 0.8)
        solid(u, v, 1)
        for (let j = 0; j < 5; j++) {
          b.shape(0, edge, u, y + j * 0.82 + 0.46, v + 0.45, 1.6, 0.11, 0.56)
          for (let k = -3; k <= 3; k++)
            b.shape(
              0,
              pick([0x742348, 0x2f7595, 0xcb9b4a, 0x294035]),
              u + k * 0.21,
              y + j * 0.82 + 0.84,
              v + 0.51,
              0.18,
              range(0.52, 0.71),
              0.37,
            )
        }
      }
    }
    if (id === 1 || id === 5) {
      for (let i = 0; i < 3; i++) {
        b.shape(3, color, x, y + 7 + i * 2, z, 8 - i * 2, 4, 8 - i * 2)
        b.shape(1, edge, x, y + 5 + i * 2, z, 8 - i * 2, 0.18, 8 - i * 2)
      }
    } else if (id === 0 || id === 2) {
      for (let j = 0; j < 22; j++) {
        const at = (a) => [x + 4 * cos(a), y + 5 + 4 * sin(a), z - 3]
        b.rod(j % 2 ? color : edge, at((j * tau) / 22), at(((j + 1) * tau) / 22), 0.34)
      }
    }
    b.finish(scene)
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
      for (const sign of [-1, 1]) b.craft.face(3, u, y + 0.53, z + 0.455 * sign, 0.985, 2.22)
      b.foliage.shrub(u, y + 3.61, z, 1)
      solid(u, z, 0.61)
    }
    b.shape(0, 0x827558, x, y + 3.66, z, 5.28, 0.52, 1.2)
    b.shape(0, edge, x, y + 3.66, z, 1, 0.74, 1.36)
    b.shape(0, 0x12655e, x, y + 3.66, z, 0.55, 0.54, 1.41)
    b.shape(0, stone, x, y + 0.37, z, 1.75, 0.86, 1.52)
    b.shape(0, edge, x, y + 0.78, z, 1.84, 0.15, 1.6)
    b.craft.face(3, x, y + 0.02, z + 0.768, 1.7, 0.68)
    for (const sign of [-1, 1]) b.craft.face(3, x + 1.54 * sign, y + 3.41, z + 0.607, 1.88, 0.5, 0.23, 0)
    solid(x, z, 0.94)
    b.finish(scene)
  }
  for (const x of crossings) {
    let b = new Batch(),
      z = river(x)
    for (let i = -28; i <= 28; i++) {
      b.shape(0, pick([wood, 0x995e32, 0xbc8044]), x, 1.99, z + i, 5, 0.22, 0.96)
      b.craft.mat(2, x, 2.105, z + i, 4.98, 0.95)
    }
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
    for (const sign of [-1, 1]) {
      b.foliage.shade(x + sign * 5.5, y, z - 2, 1.72)
      b.foliage.shade(x + sign * 3.92, y, z - 4, 0.95)
      b.foliage.shade(x + sign * 6, y, z - 5, 3.95)
    }
    shade(x, z, 1.65)
    shade(x + 4, z + 2, 2.2)
    solid(x, z, 1)
    // Forest litter, small ferns and red blossoms just inside the clearing.
    for (let i = 0; i < 105; i++) {
      const a = i * 2.4,
        r = range(5.6, 10.2),
        u = x + r * cos(a),
        v = z + r * sin(a)
      if (trail(u, v) < 1.25) continue
      if (i % 4 === 0) plant(b, u, y, v, range(0.25, 0.82))
      else if (i % 3 === 0) b.shape(2, pick([stone, 0x958967]), u, y + 0.02, v, 0.13, 0.08, 0.12)
      else leaf(b, u, y + 0.03, v, a, 0.38, 0.09, 0.09, 0.07, pick([0xab621e, 0xf5ad31, 0x7b9130]), 2)
    }
    if (id !== 5) {
      for (const s of [-1, 1]) {
        tent(
          b,
          x + s * 6,
          y,
          z - 5,
          [0xe4973b, 0x1c9490, 0xb94a2f, 0x836ab5, 0xdba52d][(id + (s === 1 ? 1 : 0)) % 5],
        )
        // Standards, painted finials and a carpet for each storyteller.
        const flag = x + s * 3
        b.rod(wood, [flag, y, z - 6], [flag, y + 5.15, z - 6], 0.07)
        b.rod(edge, [flag - 0.88, y + 4.84, z - 6], [flag + 0.88, y + 4.84, z - 6], 0.055)
        b.craft.face(s === 1 ? 0 : 1, flag, y + 2.27, z - 5.9, 1.52, 2.55)
        for (let i = -2; i <= 2; i++)
          b.rod(
            edge,
            [flag + i * 0.342, y + 2.28, z - 5.89],
            [flag + i * 0.342, y + 2.06 + 0.07 * (i % 2), z - 5.89],
            0.027,
          )
        b.shape(2, 0xffb838, flag, y + 5.11, z - 6, 0.145, 0.25, 0.145)
        b.craft.mat(s === 1 ? 0 : 1, x + s * 1.91, y + 0.025, z - 1.54, 1.86, 2.06)
        const post = x + s * 3.92
        b.rod(wood, [post, y + 3.1, z - 4], [post, y + 3.1, z - 3.12], 0.055)
        b.rod(edge, [post, y + 3.1, z - 3.18], [post, y + 2.61, z - 3.18], 0.025)
        b.shape(2, 0xffca52, post, y + 2.4, z - 3.18, 0.24, 0.34, 0.24)
        for (const off of [-0.27, 0.27]) b.shape(1, wood, post, y + 2.4 + off, z - 3.18, 0.22, 0.12, 0.22)
        shade(x + s * 6, z - 5, 3.7)
        solid(x + s * 6, z - 5, 2.2)
        tree(b, x + s * 9, y, z + 1, 8 + s, true)
        solid(x + s * 9, z + 1, 0.57)
        for (let i = 0; i < 14; i++)
          plant(b, x + s * range(7, 10), y, z + range(-3, 8), range(0.48, 1.35))
        for (let i = 0; i < 2; i++) {
          const u = x + s * (5 + i),
            v = z - 2
          b.shape(1, wood, u, y + 0.5, v, 0.51, 1, 0.51, 0)
          for (let k = 0; k < 10; k++) {
            const a = (k * tau) / 10
            b.rod(
              0xa96a3a,
              [u + 0.46 * sin(a), y + 0.03, v + 0.46 * cos(a)],
              [u + 0.31 * sin(a), y + 1, v + 0.31 * cos(a)],
              0.027,
            )
            b.shape(
              2,
              i ? (k % 2 ? 0x9cce38 : 0xf9b321) : 0xc03819,
              u + 0.217 * sin(a),
              y + 1.03 + k * 0.016,
              v + 0.217 * cos(a),
              0.122,
              0.135,
              0.125,
            )
          }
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
        for (const side of [-1, 1]) {
          for (let j = 0; j < 3; j++)
            b.craft.face(
              3,
              x + side * (4 + ((j + 0.5) * (13 - i)) / 3),
              y + i * 1.25 - 0.57,
              z - 8.97 - i * 0.8,
              (13 - i) / 3,
              1.18,
              0.35,
              0,
            )
          const u = x + side * (14.9 - i),
            v = z - 10 - i * 0.8
          if (i % 2 === 0) b.foliage.shrub(u, y + i * 1.25 + 0.52, v, 1.97)
        }
        for (let j = 0; j < 4; j++)
          b.shape(0, 0xb9a580, x, y + i * 1.25 + j * 0.31, z - 6 - i * 1.3 - j * 0.32, 5, 0.38, 4)
      }
      for (const s of [-1, 1]) {
        b.shape(1, stone, x + s * 5, y + 17, z - 23, 1.4, 11, 1.4)
        b.shape(3, edge, x + s * 5, y + 24, z - 23, 1.4, 4, 1.4)
      }
      b.shape(0, stone, x, y + 16, z - 23, 8.9, 8, 3)
      b.craft.face(3, x, y + 12, z - 21.47, 8.8, 8.4)
      for (let k = 0; k < 3; k++)
        b.shape(0, k === 1 ? edge : stone, x, y + 20.5 + k * 0.36, z - 23, 11 - k, 0.38, 5 - k * 0.6)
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
        if (j >= 2 && j <= 5) continue
        const pawn = j === 1 || j === 6
        const color = j < 2 ? 0x26172b : 0xfff2bb
        const height = pawn ? 0.84 : [1, 1.16, 1.34, 1.5, 1.65, 1.34, 1.16, 1][i]
        b.shape(4, color, a, y + 0.973, d, 1, height, 1)
        const top = y + 0.973 + 0.119 * height
        if (pawn) b.shape(2, color, a, top + 0.027, d, 0.042, 0.043, 0.042)
        else if (i === 0 || i === 7) b.shape(1, color, a, top + 0.018, d, 0.067, 0.061, 0.067)
        else if (i === 1 || i === 6) {
          b.shape(1, color, a, top + 0.029, d, 0.046, 0.073, 0.046)
          b.shape(2, color, a, top + 0.064, d + (j < 2 ? 0.023 : -0.023), 0.043, 0.039, 0.071)
        } else {
          b.shape(2, color, a, top + 0.027, d, 0.051, 0.062, 0.051)
          if (i === 4) {
            b.shape(0, edge, a, top + 0.112, d, 0.017, 0.082, 0.017)
            b.shape(0, edge, a, top + 0.123, d, 0.062, 0.018, 0.017)
          }
          if (i === 3) b.shape(2, edge, a, top + 0.096, d, 0.025, 0.024, 0.025)
        }
      }
    for (const s of [-1, 1]) {
      b.shape(0, edge, tx + s * 0.727, y + 0.959, tz, 0.034, 0.041, 1.49)
      b.shape(0, edge, tx, y + 0.959, tz + s * 0.727, 1.49, 0.041, 0.034)
    }
    b.craft.mat(2, tx, y + 0.937, tz, 2.14, 1.81)
    b.craft.face(0, tx, y + 0.32, tz + 0.916, 1.44, 0.52, 0.98, 0.78)
    b.craft.mat(1, tx, y + 0.016, tz, 2.94, 2.47)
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
  coralCove(scene, solid)
  return { terrain, blocks, stream, sea, time, crab: shoreCrab(scene) }
}
