// Each band defines a section of the head and its corresponding span on the
// 800x1120 portrait texture. The profile tapers forward at the bottom of the jaw.
import * as T from 'three'

export const cast = [
  { name: 'Zac', role: 'Inmate #73927' },
  {
    name: 'Nan',
    role: 'The Warden',
    photo: 'warden',
    uniform: 0x1a2432,
    part: -1,
    nose: [426, 769],
    eyes: [265, 555],
    lip: 917,
    bands: [
      [65, 300, 360, 1, 0, 0],
      [89, 248, 426, 146, 142, 166],
      [140, 177, 506, 252, 258, 300],
      [222, 117, 591, 313, 339, 404],
      [350, 76, 661, 355, 402, 485],
      [478, 69, 680, 357, 416, 482],
      [570, 80, 689, 347, 401, 467],
      [690, 91, 680, 336, 410, 432],
      [798, 112, 656, 313, 389, 342],
      [893, 145, 634, 284, 375, 215],
      [961, 181, 594, 242, 365, 82],
      [1023, 261, 531, 177, 352, -48],
      [1063, 342, 457, 86, 323, -173],
      [1076, 389, 417, 1, 262, -262],
    ],
  },
  {
    name: 'Nan',
    role: 'Yard Patrol',
    photo: 'patrol',
    uniform: 0x2d465e,
    part: 0,
    nose: [409, 789],
    eyes: [250, 554],
    lip: 924,
    bands: [
      [4, 340, 395, 1, 0, 0],
      [32, 220, 520, 171, 189, 191],
      [80, 151, 585, 261, 282, 304],
      [172, 105, 650, 334, 385, 412],
      [339, 73, 705, 363, 423, 464],
      [470, 69, 712, 354, 411, 463],
      [570, 72, 710, 346, 399, 444],
      [680, 104, 688, 327, 401, 390],
      [790, 146, 661, 298, 387, 311],
      [890, 183, 587, 246, 371, 177],
      [966, 248, 527, 186, 360, 38],
      [1018, 306, 475, 128, 347, -122],
      [1044, 348, 436, 82, 323, -193],
      [1050, 380, 409, 1, 266, -266],
    ],
  },
  {
    name: 'Nan',
    role: 'Cell Block Officer',
    photo: 'smile',
    uniform: 0x334842,
    part: 1,
    nose: [433, 767],
    eyes: [277, 546],
    lip: 895,
    bands: [
      [42, 300, 380, 1, 0, 0],
      [69, 230, 421, 153, 164, 177],
      [159, 175, 556, 273, 299, 320],
      [255, 110, 637, 324, 373, 426],
      [396, 86, 674, 355, 419, 474],
      [480, 78, 682, 349, 406, 479],
      [570, 89, 678, 338, 400, 457],
      [700, 109, 697, 341, 410, 402],
      [792, 119, 691, 329, 389, 308],
      [882, 166, 655, 288, 383, 195],
      [963, 234, 590, 232, 369, 61],
      [1024, 286, 545, 174, 350, -54],
      [1062, 363, 501, 105, 332, -171],
      [1075, 418, 448, 1, 260, -260],
    ],
  },
  { name: 'Nan', role: 'Night Shift', uniform: 0x282d46 },
]
export function relief(person, x, y) {
  const [tipX, tipY] = person.nose
  const bump = (cx, cy, w, h) => Math.exp(-(((x - cx) / w) ** 2 + ((y - cy) / h) ** 2))
  const mid = (person.eyes[0] + person.eyes[1]) / 2
  const lips = person.lip
  let z =
    44 * bump((mid + tipX) / 2, 675, 55, 134) +
    66 * bump(tipX, tipY, 71, 60) +
    32 * bump(tipX, lips - 8, 137, 75) +
    14 * bump(tipX, lips + 24, 112, 28) -
    13 * bump(tipX, lips + 62, 96, 25) +
    39 * bump(mid, 1024, 140, 72)
  for (const eye of person.eyes) {
    const sign = Math.sign(eye - mid)
    z +=
      27 * bump(tipX + sign * 66, tipY + 11, 36, 35) +
      17 * bump(eye, 501, 106, 45) -
      23 * bump(eye, 566, 96, 59) +
      32 * bump(eye + sign * 50, 690, 97, 94)
  }
  return z
}

let hair
function silk() {
  if (hair) return hair
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 512
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#181319'
  ctx.fillRect(0, 0, 512, 512)
  for (let i = 0; i < 1420; i++) {
    const x = Math.random() * 512
    const n = 12 + Math.sin(x * 0.14) * 5 + Math.random() ** 4 * 33
    ctx.strokeStyle = 'rgb(' + (n + 5) + ',' + n + ',' + (n + 1) + ')'
    ctx.lineWidth = 0.3 + Math.random()
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.bezierCurveTo(x + 10 * Math.sin(x * 0.07), 201, x - 10 * Math.sin(x * 0.11), 372, x, 512)
    ctx.stroke()
  }
  const tex = new T.CanvasTexture(c)
  tex.colorSpace = T.SRGBColorSpace
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  hair = new T.MeshStandardMaterial({
    map: tex,
    bumpMap: tex,
    bumpScale: 0.05,
    roughness: 0.67,
    side: T.DoubleSide,
  })
  return hair
}

// Flow the part around the temples and out over the shoulders as a curved
// shell. Taper individual locks along the front edge so they read in profile.
export function hairMesh(part) {
  const pos = [],
    uv = [],
    index = []
  function strip(cols, rows, sample) {
    const start = pos.length / 3
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++) {
        const [x, y, z, u, v] = sample(i / cols, j / rows)
        pos.push(x, y, z)
        uv.push(u, v)
        const a = start + j * (cols + 1) + i
        if (i < cols && j < rows) index.push(a, a + cols + 1, a + 1, a + 1, a + cols + 1, a + cols + 2)
      }
  }
  const smooth = T.MathUtils.smoothstep
  strip(96, 38, (u, v) => {
    const end = 1.12 - 0.14 * smooth(v, 0.24, 0.5) + 0.12 * smooth(v, 0.65, 1)
    const a = T.MathUtils.lerp(end, 2 * Math.PI - end, u)
    const side = Math.sin(a)
    const scalp = Math.sqrt(1 - (1 - Math.min(1, v * 2.65)) ** 2)
    const weight = smooth(v, 0.18, 0.77)
    const flow = part * side
    const fall =
      0.69 + 0.14 * flow + 0.12 * Math.cos(a * 3) + 0.047 * Math.sin(u * 53) + 0.024 * Math.sin(u * 139)
    const y = 0.497 - v * (0.497 + fall)
    const waves = 0.009 * Math.cos(a * 16 + v * 4) + 0.008 * Math.sin(31 * a - v * 6)
    return [
      side * (0.384 + waves + 0.037 * weight) * scalp + 0.022 * Math.sin(7 * v) * weight,
      y,
      (0.505 + waves) * Math.cos(a) * scalp - 0.041 - weight * (0.078 - 0.085 * flow),
      u * 3,
      v * 1.3,
    ]
  })
  for (const side of [-1, 1]) {
    for (let k = 0; k < 6; k++) {
      const full = side === part
      const length = (full ? 1.55 : part ? 1.05 : 1.33) - 0.045 * k
      strip(11, 32, (u, t) => {
        const a = u * Math.PI * 2
        const shape = Math.sin(Math.pow(t, 0.8) * Math.PI) ** 0.54
        const fall = smooth(t, 0.32, 0.94)
        const width = (0.074 - 0.004 * k) * shape
        const x =
          0.155 +
          0.197 * smooth(t, 0, 0.32) +
          0.016 * Math.sin(t * 6 + 0.6 * k) +
          0.009 * k -
          (full ? 0.039 : 0.013) * fall
        return [
          side * (x + Math.cos(a) * width),
          0.459 - length * t,
          0.142 +
            0.082 * smooth(t, 0, 0.31) -
            0.053 * k +
            0.133 * Math.sin(a) * shape +
            fall * (full ? 0.25 : part ? -0.35 : 0.105) +
            0.024 * Math.cos(8 * t + k),
          u * 0.5 + k * 0.21,
          t,
        ]
      })
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  return new T.Mesh(geometry, silk())
}
