import { complexion, partOffset } from './portraits.js'
import * as T from 'three'
import { box, cylinder, group, headModel, loadTex, mesh, oval, put } from './models.js'

const gold = 0xffbf54,
  brass = 0xc47a2c,
  leather = 0x632d19,
  cream = 0xffedb6
const clothes = {
  explorer: [3, 0xb05d2b, 0x125953, 0x50dfcc],
  trial: [0, 0x087a75, 0x054451, 0x31ffd0],
  shop: [1, 0xe85328, 0x952546, 0xffb331],
  story: [2, 0x7e3caa, 0x361b60, 0xce89ff],
  chess: [2, 0x254595, 0x172e5e, 0x58ceff],
  beach: [1, 0xe54056, 0x058d86, 0x6fffea],
}
const tunics = new Map()
let silk
// A single continuous garment around the torso, with a pleated hem shaped
// over the knees for seated characters. Repeat each motif front and back.
function tunic(role, seated, tile) {
  const key = role + seated
  if (tunics.has(key)) return tunics.get(key)
  const g = new T.BufferGeometry(),
    pos = [],
    uv = [],
    idx = []
  const hero = role === 'explorer'
  const rings = [
    [1.39, 0.174, 0.159, 1],
    [1.334, 0.329, 0.222, 0.94],
    [1.25, 0.353, 0.235, 0.8],
    [1.145, 0.329, 0.243, 0.62],
    [1.022, 0.286, 0.204, 0.41],
    [0.89, 0.253, 0.189, 0.17],
    [0.818, 0.275, 0.201, 0.05],
    [0.79, 0.29, 0.217, 0.01],
  ]
  const edge = hero ? 0.695 : role === 'beach' ? 0.375 : 0.197
  const skirt = hero
    ? [
        [0.856, 0.271, 0.2, 1],
        [0.755, 0.306, 0.221, 0.72],
        [edge, 0.325, 0.257, 0.02],
      ]
    : seated
      ? [
          [0.866, 0.286, 0.218, 1],
          [0.807, 0.337, 0.39, 0.92, 0.164],
          [0.72, 0.368, 0.472, 0.79, 0.211],
          [0.58, 0.38, 0.51, 0.57, 0.196],
          [0.467, 0.417, 0.479, 0.25, 0.179],
          [0.392, 0.438, 0.475, 0.02, 0.177],
        ]
      : [
          [0.858, 0.276, 0.207, 1],
          [0.718, 0.342, 0.258, 0.79],
          [0.554, 0.368, 0.27, 0.56],
          [edge + 0.075, 0.425, 0.309, 0.139],
          [edge, 0.463, 0.337, 0.014],
        ]
  for (const rows of [rings, skirt]) {
    const start = pos.length / 3
    const cols = 40
    rows.forEach(([y, w, d, v, offset = 0], row) => {
      for (let j = 0; j <= cols; j++) {
        const fraction = j / cols
        const a = (fraction - 0.25) * 2 * Math.PI
        const pleat =
          rows === skirt && !hero ? (1 - v) * (0.042 * Math.sin(10 * a) + 0.026 * Math.cos(6 * a)) : 0
        pos.push((1 + pleat) * w * Math.sin(a), y + 0.19 * pleat, offset + (1 + pleat) * d * Math.cos(a))
        const u = 1 - Math.abs(2 * fraction - 1)
        uv.push((tile % 2) * 0.5 + 0.007 + 0.486 * u, (tile < 2 ? 0.5 : 0) + 0.006 + 0.488 * v)
        if (row && j) {
          const i = start + row * (cols + 1) + j
          idx.push(i - cols - 2, i - 1, i, i - cols - 2, i, i - cols - 1)
        }
      }
    })
  }
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  tunics.set(key, g)
  return g
}
function band(parent, mat, y, w, d, h, taper = 1) {
  const ring = cylinder(parent, mat, 0, y, 0, w * taper, w, h, 24)
  ring.scale.z = d / w
  return ring
}
const gemShape = new T.OctahedronGeometry(1)
function gem(parent, mat, x, y, z, r) {
  const stone = mesh(parent, gemShape, mat, x, y, z)
  stone.scale.set(r, r * 1.32, r * 0.7)
  return stone
}
function headpiece(head, role, accent, gemColor, n) {
  // Jewellery follows Nan's animated head, including the swept-back hairstyle.
  for (const s of [-1, 1]) {
    const ear = group(head, s * (n === 4 ? 0.335 : 0.288), -0.063, -0.029)
    ear.rotation.y = s * 0.74
    oval(ear, complexion(n), 0, 0, 0, 0.065, 0.128, 0.042)
    oval(ear, 0x91442e, 0, 0.008, 0.029, 0.04, 0.082, 0.019)
    oval(ear, complexion(n), -s * 0.024, -0.011, 0.041, 0.027, 0.046, 0.015)
    const post = group(head, s * (n === 4 ? 0.36 : 0.392), -0.15, n === 4 ? 0.012 : 0.163)
    oval(post, gold, 0, 0, 0, 0.028, 0.03, 0.027)
    cylinder(post, gold, 0, -0.045, 0, 0.006, 0.006, 0.087, 6)
    gem(post, gemColor, 0, -0.102, 0, 0.039)
  }
  if (role === 'beach' || role === 'shop') {
    const clip = group(head, -0.331, 0.24, 0.267)
    clip.rotation.y = -0.74
    for (let i = 0; i < 6; i++) {
      const petal = oval(
        clip,
        i % 2 ? cream : 0xff7051,
        0.093 * Math.sin((i * Math.PI) / 3),
        0.093 * Math.cos((i * Math.PI) / 3),
        0.021,
        0.064,
        0.105,
        0.032,
      )
      petal.rotation.z = (-i * Math.PI) / 3
    }
    oval(clip, 0xffaf23, 0, 0, 0.078, 0.062, 0.063, 0.044)
  } else {
    const circlet = group(head, partOffset(n), 0, -0.038)
    band(circlet, accent, 0.29, 0.404, 0.475, 0.046, 0.992)
    for (const y of [0.269, 0.311]) band(circlet, gold, y, 0.408, 0.481, 0.012)
    for (let j = -2; j <= 2; j++) {
      const a = j * 0.285
      const x = Math.sin(a) * 0.4,
        z = Math.cos(a) * 0.451
      gem(head, gold, x, 0.285 + 0.014 * Math.abs(j), z, j ? 0.043 : 0.083)
    }
    gem(head, gemColor, 0, 0.285, 0.491, 0.055)
    if (role === 'trial') {
      for (const s of [-1, 1])
        for (let j = 0; j < 3; j++) {
          oval(
            head,
            j === 1 ? gemColor : gold,
            s * (0.318 + j * 0.04),
            0.437 - j * 0.061,
            0.185,
            0.042,
            0.147,
            0.036,
          ).rotation.z = -s * (0.33 + j * 0.25)
        }
    }
  }
}
function harness(body) {
  // Diagonal leather strap and a brass compass over the expedition coat.
  const strap = box(body, leather, 0.017, 1.094, 0.231, 0.098, 0.72, 0.041, 0.012)
  strap.rotation.z = -0.807
  for (const s of [-1, 1]) {
    box(body, 0xdda767, 0.017 + s * 0.029, 1.094 - s * 0.03, 0.254, 0.007, 0.706, 0.011).rotation.z =
      -0.807
    box(body, 0xd98039, s * 0.114, 1.31, 0.218, 0.137, 0.228, 0.056, 0.014).rotation.z = -s * 0.51
  }
  cylinder(body, gold, -0.098, 1.014, 0.263, 0.085, 0.085, 0.038, 18).rotation.x = Math.PI / 2
  cylinder(body, 0x0a514d, -0.098, 1.014, 0.287, 0.066, 0.066, 0.02, 18).rotation.x = Math.PI / 2
  gem(body, cream, -0.098, 1.014, 0.296, 0.042).rotation.z = -0.4
}
// Small props sit between the hands and move with the seated character.
function keepsake(body, role) {
  if (role === 'story') {
    const lute = group(body, -0.134, 0.969, 0.524)
    lute.rotation.z = 0.476
    oval(lute, 0x71321c, 0, 0, 0, 0.231, 0.198, 0.103)
    oval(lute, 0xe89c49, 0, 0, 0.035, 0.222, 0.184, 0.092)
    oval(lute, 0x462010, 0.041, 0, 0.126, 0.058, 0.059, 0.01)
    box(lute, 0x8a4121, 0.348, 0, 0.08, 0.434, 0.102, 0.068, 0.017)
    box(lute, gold, 0.578, 0, 0.077, 0.112, 0.137, 0.072, 0.026)
    for (let i = -1; i <= 1; i++) box(lute, cream, 0.22, i * 0.021, 0.14, 0.73, 0.006, 0.006)
    for (const x of [0.534, 0.599])
      for (const s of [-1, 1]) oval(lute, brass, x, s * 0.082, 0.076, 0.022, 0.029, 0.018)
  } else if (role === 'shop') {
    const tray = group(body, 0, 0.942, 0.452)
    band(tray, leather, 0, 0.223, 0.171, 0.061, 1.2)
    band(tray, gold, 0.038, 0.266, 0.209, 0.035)
    for (let i = -2; i <= 2; i++) {
      const x = i * 0.086
      gem(tray, i % 2 ? 0xfc4261 : 0x23ffed, x, 0.085, 0.062 * Math.cos(i * 4), 0.066).rotation.z =
        i * 0.357
    }
  }
}
export function character(n, role = 'explorer', seated = false) {
  const root = new T.Group(),
    body = group(root),
    head = put(body, headModel(n), 0, 1.795, 0)
  head.scale.setScalar(n ? 0.585 : 0.566)
  const [tile, cloth, trim, jewel] = clothes[role]
  const skin = n ? complexion(n) : 0xd69571
  silk ??= new T.MeshStandardMaterial({
    map: loadTex('silk'),
    roughness: 0.67,
    side: T.DoubleSide,
    emissive: 0xffffff,
    emissiveMap: loadTex('silk'),
    emissiveIntensity: 0.24,
  })
  mesh(body, tunic(role, seated, tile), silk)
  band(body, skin, 1.492, n ? 0.104 : 0.127, n ? 0.119 : 0.136, 0.309, n ? 0.92 : 0.84)
  band(body, trim, 1.392, 0.191, 0.179, 0.12, 1.09)
  band(body, gold, 1.443, 0.209, 0.195, 0.021)
  band(body, trim, 0.853, 0.29, 0.224, 0.139, 0.982)
  for (const y of [0.797, 0.905]) band(body, gold, y, 0.295, 0.231, 0.018)
  gem(body, gold, 0, 0.849, 0.246, 0.081)
  gem(body, jewel, 0, 0.849, 0.28, 0.053)
  if (n) {
    headpiece(head, role, cloth, jewel, n)
    // Layered stole and clasp sit above the embroidered front.
    for (const s of [-1, 1]) {
      oval(body, trim, s * 0.187, 1.335, 0.164, 0.237, 0.063, 0.088).rotation.z = s * 0.32
      oval(body, gold, s * 0.189, 1.294, 0.183, 0.225, 0.019, 0.063).rotation.z = s * 0.32
    }
    gem(body, gold, 0, 1.23, 0.269, 0.086)
    gem(body, jewel, 0, 1.23, 0.301, 0.056)
  } else harness(body)
  const legs = [],
    arms = [],
    knees = []
  for (const s of [-1, 1]) {
    const leg = group(root, s * 0.147, 0.76, 0),
      shin = group(leg, 0, -0.335, 0)
    legs.push(leg)
    knees.push(shin)
    if (!n || !seated) {
      oval(leg, 0x49332b, 0, -0.163, 0, 0.138, 0.233, 0.143)
      band(leg, 0x47372c, -0.247, 0.122, 0.132, 0.2, 1.14)
    }
    oval(shin, 0x42322a, 0, -0.022, 0, 0.12, 0.131, 0.121)
    band(shin, leather, -0.176, 0.104, 0.117, 0.274, 1.19)
    band(shin, 0xad5e2a, -0.089, 0.13, 0.144, 0.078, 1.07)
    for (const y of [-0.122, -0.235]) {
      band(shin, 0x452617, y, 0.129, 0.143, 0.032)
      box(shin, brass, s * 0.09, y, 0.1, 0.047, 0.036, 0.031)
    }
    oval(shin, leather, 0, -0.316, 0.071, 0.128, 0.109, 0.208)
    oval(shin, 0x2b1a17, 0, -0.379, 0.052, 0.134, 0.047, 0.225)
    const arm = group(body, s * (n ? 0.35 : 0.362), 1.279, 0)
    if (n) arm.rotation.z = s * (seated ? 0.16 : 0.115)
    if (seated) arm.rotation.x = -0.23
    arms.push(arm)
    const lower = group(arm, 0, -0.36, 0)
    lower.rotation.x = n ? (seated ? -1.22 : -0.34) : -0.32
    if (n) lower.rotation.z = -s * (seated ? 0.45 : 0.22)
    oval(arm, cloth, 0, -0.132, 0, 0.121, 0.236, 0.133)
    band(arm, trim, -0.248, 0.124, 0.138, 0.092, 1.08)
    band(arm, gold, -0.286, 0.126, 0.14, 0.021)
    if (n && role !== 'beach') {
      // Overlapping gilded shoulders, with a different stone for each role.
      for (let j = 0; j < 3; j++) {
        const r = 0.148 - j * 0.009
        oval(arm, j === 1 ? gold : trim, s * 0.024, 0.02 - j * 0.049, 0, r, 0.112, 0.17)
      }
      oval(arm, brass, s * 0.021, 0.049, 0, 0.134, 0.101, 0.157)
      gem(arm, jewel, s * 0.076, 0.048, 0.168, 0.052)
    } else {
      oval(arm, cloth, 0, -0.013, 0, 0.137, 0.146, 0.165)
      band(arm, cream, -0.238, 0.134, 0.148, 0.065)
    }
    oval(arm, skin, 0, -0.34, 0, 0.095, 0.103, 0.111)
    oval(lower, skin, 0, -0.116, 0, 0.086, 0.194, 0.099)
    band(lower, n ? trim : leather, -0.174, 0.088, 0.099, 0.131, 1.13)
    for (const y of [-0.113, -0.237]) band(lower, gold, y, 0.1, 0.11, 0.023)
    oval(lower, skin, 0, -0.314, 0.005, 0.074, 0.117, 0.097)
    oval(lower, skin, -s * 0.062, -0.297, 0.072, 0.041, 0.069, 0.046)
  }
  if (seated) {
    keepsake(body, role)
    body.position.y = -0.17
    for (const leg of legs) {
      leg.position.y -= 0.17
      leg.rotation.x = -1.13
    }
    // Drop the feet vertically beneath the knees, below the draped fabric.
    for (const knee of knees) knee.rotation.x = 1.13
  }
  return { root, body, head, legs, knees, arms, seated }
}
