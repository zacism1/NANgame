import * as T from 'three'
import { mesh, box, paint } from './mesh.js'
import { sin, cos, PI, abs, min, max, random } from './math.js'
import {
  avenues,
  streets,
  roads,
  bounds,
  west,
  inner,
  outer,
  north,
  south,
  end,
  start,
  targets,
} from './layout.js'

function pattern(base, strength, draw) {
  const c = document.createElement('canvas')
  c.width = c.height = 512
  const ctx = c.getContext('2d'),
    rnd = random(305)
  ctx.fillStyle = base
  ctx.fillRect(0, 0, 512, 512)
  draw?.(ctx, rnd)
  const data = ctx.getImageData(0, 0, 512, 512)
  for (let i = 0; i < data.data.length; i += 4) {
    const n = (rnd() + rnd() - 1) * strength
    for (let j = 0; j < 3; j++) data.data[i + j] += n
  }
  ctx.putImageData(data, 0, 0)
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.anisotropy = 4
  return t
}
function brick(ctx, rnd) {
  for (let y = 0; y < 512; y += 32)
    for (let x = -((y / 32) % 2) * 32; x < 512; x += 64) {
      const a = 162 + Math.floor(rnd() * 39)
      ctx.fillStyle = 'rgb(' + a + ',' + a + ',' + (a - 3) + ')'
      ctx.fillRect(x, y, 63, 31)
      ctx.fillStyle = '#eee5'
      ctx.fillRect(x, y, 62, 1)
    }
}
const baseCube = new T.BoxGeometry(),
  ball = new T.IcosahedronGeometry(1, 0),
  cyl = new T.CylinderGeometry(0.5, 0.5, 1, 8)
function hipped() {
  const g = new T.BufferGeometry(),
    a = [-0.5, 0, -0.5],
    b = [0.5, 0, -0.5],
    c = [0.5, 0, 0.5],
    d = [-0.5, 0, 0.5],
    e = [-0.18, 1, 0],
    f = [0.18, 1, 0]
  g.setAttribute(
    'position',
    new T.Float32BufferAttribute([a, e, b, b, e, f, b, f, c, c, f, d, d, f, e, d, e, a].flat(), 3),
  )
  g.computeVertexNormals()
  return g
}
export function buildWorld(scene, botany) {
  const rng = random(9517),
    choose = (a) => a[Math.floor(rng() * a.length)]
  const obstacles = [],
    blocks = [],
    batches = new Map(),
    temp = new T.Object3D(),
    hip = hipped()
  const flat = new T.MeshLambertMaterial(),
    roofMat = new T.MeshLambertMaterial({ side: T.DoubleSide })
  function instance(geo, mat, color, x, y, z, w, h, d, ry = 0, rz = 0, rx = 0) {
    if (!batches.has(geo)) batches.set(geo, [])
    temp.position.set(x, y, z)
    temp.scale.set(w, h, d)
    temp.rotation.set(rx, ry, rz)
    temp.updateMatrix()
    batches.get(geo).push([temp.matrix.clone(), color, mat])
  }
  function block(color, ...params) {
    instance(baseCube, flat, color, ...params)
  }
  function pole(x, z, h, r = 0.08, color = 0x7c8185) {
    instance(cyl, flat, color, x, h / 2, z, r, h, r)
  }
  function obstacle(x, z, w, d, h = 1.8) {
    const rect = [x - w / 2, z - d / 2, x + w / 2, z + d / 2, h]
    obstacles.push(rect)
    if (h >= 1.65) blocks.push(rect)
  }
  function ground(tex, x, z, w, d, y, scale = 5, rotation = 0) {
    const m = new T.MeshLambertMaterial({ map: tex })
    const g = new T.PlaneGeometry(w, d)
    const uv = g.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * w) / scale, (uv.getY(i) * d) / scale)
    const plane = mesh(scene, g, m, x, y, z)
    plane.rotation.x = -PI / 2
    plane.rotation.z = rotation
    plane.receiveShadow = true
    return plane
  }
  const grass = pattern('#809451', 43, (c, r) => {
    for (let i = 0; i < 6500; i++) {
      c.fillStyle = r() < 0.5 ? '#e9d67e39' : '#23472224'
      c.fillRect(r() * 512, r() * 512, 2, 5)
    }
  })
  const road = pattern('#5f6066', 29),
    pavers = pattern('#706d6d', 18, brick)
  ground(grass, -35, -10, 560, 610, -0.04, 7)
  for (const [x, z, a, b] of roads) {
    const X = (x + a) / 2,
      Z = (z + b) / 2,
      w = a - x,
      d = b - z
    ground(road, X, Z, w + 10, d + 10, w ? 0.001 : 0.002, 5)
    for (const s of [-1, 1]) {
      const len = w + d
      for (let v = 0; v < len; v += 2) {
        const px = x + (w ? v : s * 5.8),
          pz = z + (d ? v : s * 5.8)
        if (
          roads.some(
            ([i, j, k, l]) => (i === k) !== (x === a) && px > i - 6 && px < k + 6 && pz > j - 6 && pz < l + 6,
          )
        )
          continue
        block(0xcac4b8, px, -0.046, pz, w ? 1.99 : 1.62, 0.139, w ? 1.62 : 1.99)
        block(
          0xb2afa4,
          px - (w ? 0 : s * 0.83),
          -0.03,
          pz - (w ? s * 0.83 : 0),
          w ? 2 : 0.22,
          0.117,
          w ? 0.22 : 2,
        )
      }
    }
    if (w) for (let v = x + 7; v < a - 5; v += 9) block(0xeae7d6, v, 0.004, z, 3, 0.005, 0.09)
  }
  // Gums and garden beds use intersecting, alpha-tested leaf clusters.
  const plants = [[], []]
  function leaves(x, y, z, size, type = 0) {
    const list = plants[type]
    const count = type ? 3 : 4
    const base = rng() * PI
    for (let j = 0; j < count; j++) {
      const a = (j * PI) / count + base,
        r = size * 0.5
      const dx = cos(a) * r,
        dz = sin(a) * r,
        b = y - size * (type ? 0.05 : 0.4),
        t = b + size * (type ? 0.86 : 0.81)
      list.push(
        x - dx,
        b,
        z - dz,
        x + dx,
        b,
        z + dz,
        x + dx * 0.83,
        t,
        z + dz * 0.83,
        x - dx * 0.83,
        t,
        z - dz * 0.83,
      )
    }
  }
  function tree(x, z, h) {
    pole(x, z, h * 0.76, h * 0.048, 0x827563)
    obstacle(x, z, h * 0.049, h * 0.049, h * 0.75)
    for (let i = 0; i < 4; i++) {
      const a = i * 2.4
      const xx = cos(a) * h * 0.159,
        zz = sin(a) * h * 0.159
      instance(
        cyl,
        flat,
        0x897364,
        x + xx * 0.51,
        h * 0.569,
        z + zz * 0.51,
        h * 0.026,
        h * 0.36,
        h * 0.026,
        -a,
        -0.53,
      )
      leaves(x + xx, h * (0.68 + rng() * 0.16), z + zz, h * (0.49 + rng() * 0.21))
    }
  }
  function plantsBatch(arr, type) {
    const g = new T.BufferGeometry(),
      uv = [],
      indices = []
    for (let i = 0; i < arr.length / 3; i += 4) {
      uv.push(
        ...(type
          ? [0.01, 0.015, 0.49, 0.015, 0.49, 0.49, 0.01, 0.49]
          : [0.504, 0.54, 0.996, 0.54, 0.996, 0.985, 0.504, 0.985]),
      )
      indices.push(i, i + 1, i + 2, i, i + 2, i + 3)
    }
    g.setAttribute('position', new T.Float32BufferAttribute(arr, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    g.setIndex(indices)
    const m = new T.MeshLambertMaterial({
      map: botany,
      alphaTest: 0.5,
      side: T.DoubleSide,
      color: 0xacc08b,
      emissive: 0x253417,
      emissiveIntensity: 0.36,
    })
    const o = mesh(scene, g, m)
    o.castShadow = true
    o.receiveShadow = true
  }
  function house(x, z, side, width, home = false, turn = false) {
    const rot = turn ? (side > 0 ? PI / 2 : -PI / 2) : side > 0 ? 0 : PI,
      cs = cos(rot),
      sn = sin(rot)
    // Local +X points away from the street into each lot.
    const coords = (u, v) => [x + cs * u + sn * v, z - sn * u + cs * v]
    function part(col, u, h, v, w, H, d, geo = baseCube) {
      const [a, b] = coords(u, v)
      instance(geo, geo === hip ? roofMat : flat, col, a, h, b, w, H, d, rot)
    }
    function rect(u, v, w, d, h) {
      const [a, b] = coords(u, v)
      obstacle(a, b, turn ? d : w, turn ? w : d, h)
    }
    const walls = home ? 0xe1ded4 : choose([0xcdc3b4, 0xeee8da, 0xd7c3ab, 0xb2947d, 0xb4b4b0, 0xddc9b2])
    const roof = home ? 0xb2b8be : choose([0x525863, 0x9da9ae, 0x41474c, 0xbfc1be, 0x747777, 0x424a54])
    const w = width - 0.7,
      drive = home ? 2.95 : (w / 2 - 3.36) * (rng() < 0.5 ? 1 : -1),
      entry = drive > 0 ? -1 : 1
    const wall = home ? 13 : 12.6 + rng() * 2.5,
      garage = wall - 0.32
    part(walls, wall + 6.8, 1.41, 0, 13.6, 2.87, w)
    rect(wall + 6.8, 0, 13.65, w, 4.5)
    part(0xf6f4eb, wall + 6.65, 2.874, 0, 14.74, 0.15, w + 0.88)
    part(roof, wall + 6.65, 2.95, 0, 14.8, 1.95, w + 0.98, hip)
    part(roof, wall + 1.87, 2.93, drive, 6.14, 1.27, 6.52, hip)
    part(0xeae5dc, wall + 1.87, 2.84, drive, 6.17, 0.19, 6.55)
    part(walls, wall - 0.15, 1.38, drive, 0.64, 2.8, 6.12)
    rect(wall - 0.15, drive, 0.7, 6.1, 2.8)
    const shade = choose([0x444b52, 0x9a9c99, 0xa29d96, 0xbdb9b3])
    if (home) {
      part(0x191c20, garage - 0.17, 1.22, drive, 0.07, 2.5, 5.57)
      part(0x36302b, garage - 0.22, 1.01, drive - 0.99, 0.08, 1.92, 3.15)
      for (let i = 0; i < 4; i++)
        part(0x11171b, garage - 0.3, 0.45 + i * 0.46, drive - 0.97, 0.13, 0.045, 3.15)
      for (let j = 0; j < 12; j++)
        part(
          choose([0x757365, 0x45413c, 0x282c27]),
          garage - 0.33,
          0.64 + (j % 3) * 0.46,
          drive - 2.2 + Math.floor(j / 3) * 0.76,
          0.22,
          0.33,
          0.5,
        )
      for (let i = 0; i < 2; i++) {
        part(0x263835, garage - 0.55, 0.49, drive + 0.9 + i * 0.69, 0.6, 1, 0.59)
        part(i ? 0xcdaa36 : 0x264c43, garage - 0.55, 1, drive + 0.9 + i * 0.69, 0.69, 0.089, 0.63)
      }
      part(0xf7f2ca, garage - 0.26, 2.32, drive, 0.09, 0.036, 1.04)
      const [a, b] = coords(8.99, drive)
      ground(pavers, a, b, 8.6, 5.94, 0.034, 3.2, rot)
      part(0x474d52, 10.1, 0.91, drive + 3.3, 5.9, 1.82, 0.096)
      for (let i = 0; i < 34; i++) part(0x535a60, 7.24 + i * 0.17, 0.91, drive + 3.229, 0.074, 1.8, 0.053)
      rect(10.1, drive + 3.3, 5.9, 0.1, 1.83)
    } else {
      part(shade, wall - 0.5, 1.188, drive, 0.1, 2.38, 5.48)
      for (let k = 1; k <= 4; k++) part(0x676b6b, wall - 0.56, k * 0.47, drive, 0.016, 0.018, 5.46)
      part(0xb5b2ac, (garage + 4.8) / 2, -0.037, drive, garage - 4.75, 0.129, 5.63)
    }
    const door = drive + entry * 3.82,
      win = drive + entry * 6.62
    part(0x514b42, wall - 0.04, 1.12, door, 0.16, 2.28, 1.18)
    part(0xb2c2c2, wall - 0.18, 1.1, door + 0.4, 0.055, 0.42, 0.05)
    part(0x5a7386, wall - 0.06, 1.42, win, 0.14, 1.89, 3.46)
    part(0x354a57, wall - 0.14, 0.81, win, 0.025, 0.69, 3.44)
    part(0x829199, wall - 0.14, 2.1, win, 0.025, 0.49, 3.44)
    part(0xece5d8, wall - 0.19, 0.43, win, 0.24, 0.108, 3.62)
    if (home || walls === 0xeee8da) {
      // Sloped photovoltaic panels
      const side = drive > 0 ? 1 : -1

      for (let row = -1; row <= 1; row++)
        for (let col = 0; col < 5; col++) {
          const [x, z] = coords(wall + 4.55 + col * 1.15, side * (4.6 + row * 0.85))
          instance(
            baseCube,
            flat,
            0x293951,
            x,
            3.715 - row * 0.236,
            z,
            1.112,
            0.075,
            0.846,
            rot,
            0,
            side * 0.267,
          )
        }
    }
    for (const dz of [-1.7, -0.56, 0.56, 1.7]) part(0xeae5da, wall - 0.15, 1.42, win + dz, 0.084, 1.92, 0.055)
    for (const h of [0.48, 1.87, 2.36]) part(0xcacbc8, wall - 0.16, h, win, 0.09, 0.068, 3.51)
    part(0x444542, 7, 0.59, win, 0.185, 0.12, 0.47)
    part(0x52575b, 7, 0.29, win, 0.092, 0.59, 0.1)
    for (let k = 0; k < 5; k++)
      leaves(...plantCoords(10 + rng(), win - 1.6 + k * 0.73), 0.76 + rng() * 0.41, 1)
    function plantCoords(u, v) {
      const [a, b] = coords(u, v)
      return [a, 0.01, b]
    }
    if (home || rng() < 0.52) tree(...coords(8.1, win + entry * 1.3), home ? 5.6 : 4 + rng() * 3)
    if (home) {
      for (let k = 0; k < 16; k++) leaves(...plantCoords(5 + k * 0.55, -w * 0.5), 1.83, 1)
      for (let k = 0; k < 12; k++) leaves(...plantCoords(5 + k * 0.6, drive - 3.25), 0.33, 1)
    }
  }
  for (const [x] of avenues)
    for (const side of [-1, 1]) {
      const local = x === 0 && side === -1
      const first = local ? start + 2.95 : north + 16
      for (let i = -18; i <= 18; i++) {
        const z = first + i * 14
        if (z < north + 12 || z > south - 12) continue
        house(x, z, side, 14, local && i === 0)
      }
    }
  for (let x = west + 16; x < outer - 11; x += 15) {
    house(x, south, -1, 15, false, true)
    house(x, end, 1, 15, false, true)
    house(x, end, -1, 15, false, true)
  }
  for (const s of [west, outer])
    for (let i = 0; i < 3; i++) house(s, south + 16 + i * 15, s === west ? -1 : 1, 14)
  for (let i = 0; i < 55; i++)
    tree(west - 16 + rng() * (outer - west + 36), north - 44 - rng() * 21, 6 + rng() * 7)
  for (let i = 0; i < 21; i++) tree(west - 5 + i * 12, north - 10 - rng() * 6, 5 + rng() * 5)
  const pond = mesh(scene, new T.CircleGeometry(1, 72), paint(0x48949e, 0.17), -34, -0.018, north - 34)
  pond.scale.set(71, 12, 1)
  pond.rotation.x = -PI / 2
  for (let x = -69; x < 70; x += 4) obstacle(x - 34, north - 34, 4, 24 * Math.sqrt(1 - (x / 71) ** 2), 0.1)
  block(0xc7b396, -26, -0.032, north - 19, 286, 0.028, 2.4)
  function sign(x, z, name, rot) {
    pole(x, z, 2.64, 0.074)
    const c = document.createElement('canvas')
    c.width = 512
    c.height = 96
    const ctx = c.getContext('2d')
    ctx.fillStyle = '#1a655b'
    ctx.fillRect(0, 0, 512, 96)
    ctx.strokeStyle = '#fff'
    ctx.lineWidth = 6
    ctx.strokeRect(6, 6, 500, 84)
    ctx.font = 'bold 53px Arial'
    ctx.fillStyle = 'white'
    ctx.textAlign = 'center'
    ctx.fillText(name, 256, 66, 468)
    const tex = new T.CanvasTexture(c)
    tex.colorSpace = T.SRGBColorSpace
    const m = new T.MeshLambertMaterial({ map: tex }),
      g = new T.PlaneGeometry(1.68, 0.315)
    for (const s of [-1, 1]) {
      const o = mesh(scene, g, m, x, 2.45, z)
      o.rotation.y = rot + (s > 0 ? 0 : PI)
      o.translateZ(0.047)
    }
  }
  for (const [x, label] of avenues) {
    for (const [z, name] of streets.slice(0, 2)) {
      const s = z === north ? 1 : -1
      sign(x - 5.4, z + s * 5.5, label, PI / 2)
      sign(x + 5.4, z + s * 5.5, name, 0)
    }
    for (let z = north + 25; z < south - 10; z += 48) {
      pole(x + 5.44, z, 6.2, 0.12)
      block(0x555b60, x + 4.91, 6.18, z, 1.18, 0.088, 0.09)
      block(0xe2d8b3, x + 4.35, 6.12, z, 0.61, 0.13, 0.22)
    }
  }
  // Boundary fences enclose the playable neighbourhood behind the roadside verges.
  for (const x of [bounds[0], bounds[2]])
    for (const z of [north, south, end]) block(0xf2e2c4, x, 0.46, z, 0.19, 0.92, 10)
  for (const [geo, items] of batches) {
    const o = new T.InstancedMesh(geo, items[0][2], items.length)
    items.forEach(([m, c], i) => {
      o.setMatrixAt(i, m)
      o.setColorAt(i, new T.Color(c))
    })
    o.castShadow = true
    o.receiveShadow = true
    scene.add(o)
  }
  plants.forEach(plantsBatch)
  const shape = new T.Shape()
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 0.287 : 0.585,
      a = (i * PI) / 5
    shape[i ? 'lineTo' : 'moveTo'](r * sin(a), r * cos(a))
  }
  const star = new T.ExtrudeGeometry(shape, {
    depth: 0.09,
    bevelEnabled: true,
    bevelThickness: 0.043,
    bevelSize: 0.036,
    bevelSegments: 3,
  })
  const starMat = new T.MeshStandardMaterial({
    color: 0xffcc13,
    emissive: 0xca7200,
    emissiveIntensity: 0.68,
    metalness: 0.3,
  })
  const stars = targets.map(([x, z]) => mesh(scene, star, starMat, x, 1.24, z))
  return { stars, obstacles, blocks }
}
