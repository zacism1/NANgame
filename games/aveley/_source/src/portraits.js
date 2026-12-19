import * as T from 'three'
import { random } from './math.js'

const { cos, sin, PI, abs, exp } = Math
const smooth = (v, a, b) => T.MathUtils.smoothstep(v, a, b)
// Eye line is zero. Horizontal sections are [height below eyes, half width,
// front, back]. The lower sections turn in under the jaw towards the neck.
// Nan's straight-on arcade portrait defines the proportions for every pose.
const contour = [
  [-537, 2, -25, -26],
  [-511, 151, 149, -194],
  [-431, 257, 282, -352],
  [-299, 325, 371, -444],
  [-160, 341, 399, -467],
  [-76, 338, 395, -465],
  [0, 336, 373, -456],
  [80, 333, 368, -426],
  [154, 322, 354, -376],
  [228, 305, 344, -302],
  [295, 283, 337, -205],
  [357, 257, 334, -106],
  [409, 219, 328, -23],
  [457, 169, 318, 74],
  [492, 116, 301, 160],
  [511, 64, 282, 204],
  [517, 2, 241, 239],
]
// Per-photo measurements in a common 520px or 800px tall reference view.
// Each row maps a landmark to image y, midline x and local image scale.
// This keeps the pupils, nose and lips aligned even for off-centre photos.
const looks = [
  null,
  {
    photo: 'warden',
    width: 371.43,
    height: 520,
    part: 0.074,
    skin: 0xb97455,
    tilt: 0.004,
    border: [
      [0, 187, 188],
      [115, 118, 272],
      [179, 77, 292],
      [266, 53, 308],
      [324, 53, 312],
      [382, 67, 306],
      [425, 76, 288],
      [463, 102, 260],
      [510, 149, 218],
    ],
    uv: [
      [-537, 18, 157, 0.44],
      [-340, 103, 187, 0.437],
      [-87, 227, 190, 0.451],
      [0, 265, 191, 0.452],
      [118, 319, 195, 0.445],
      [192, 358, 198, 0.453],
      [235, 380, 198, 0.443],
      [340, 425, 196, 0.432],
      [437, 471, 192, 0.44],
      [517, 501, 192, 0.41],
    ],
  },
  {
    photo: 'patrol',
    width: 371.43,
    height: 520,
    part: -0.045,
    skin: 0xe6ab94,
    tilt: -0.008,
    border: [
      [0, 178, 179],
      [94, 114, 252],
      [165, 71, 298],
      [225, 56, 307],
      [269, 53, 305],
      [318, 59, 302],
      [369, 75, 294],
      [411, 96, 271],
      [443, 125, 242],
      [463, 142, 227],
      [495, 168, 204],
    ],
    uv: [
      [-537, 1, 165, 0.38],
      [-340, 79, 178, 0.465],
      [-87, 221, 185, 0.469],
      [0, 264, 187, 0.473],
      [118, 318, 188, 0.464],
      [192, 367, 189, 0.46],
      [235, 384, 190, 0.45],
      [340, 428, 189, 0.436],
      [437, 462, 188, 0.413],
      [517, 488, 186, 0.385],
    ],
  },
  {
    photo: 'smile',
    width: 371.43,
    height: 520,
    part: -0.085,
    skin: 0xc88166,
    tilt: -0.044,
    border: [
      [0, 185, 186],
      [115, 128, 243],
      [183, 92, 267],
      [267, 60, 294],
      [318, 60, 312],
      [373, 66, 317],
      [408, 84, 309],
      [464, 136, 265],
      [513, 167, 235],
    ],
    uv: [
      [-537, 10, 163, 0.37],
      [-340, 105, 175, 0.43],
      [-87, 229, 186, 0.44],
      [0, 267, 190, 0.435],
      [118, 319, 195, 0.431],
      [192, 358, 197, 0.446],
      [235, 379, 198, 0.436],
      [326, 411, 199, 0.432],
      [437, 466, 202, 0.441],
      [517, 500, 204, 0.43],
    ],
  },
  {
    photo: 'portrait',
    width: 622.22,
    height: 800,
    part: -0.012,
    skin: 0xb57b5f,
    tilt: -0.026,
    border: [
      [0, 287, 288],
      [136, 212, 366],
      [218, 156, 421],
      [303, 137, 441],
      [375, 143, 441],
      [452, 158, 434],
      [489, 178, 422],
      [540, 219, 374],
      [590, 260, 334],
    ],
    uv: [
      [-537, 29, 284, 0.58],
      [-340, 114, 286, 0.536],
      [-87, 255, 287, 0.52],
      [0, 302, 286, 0.523],
      [118, 362, 285, 0.505],
      [192, 404, 285, 0.521],
      [235, 428, 285, 0.512],
      [340, 481, 286, 0.521],
      [437, 535, 290, 0.514],
      [517, 570, 292, 0.52],
    ],
  },
]
export function partOffset(n) {
  return looks[n].part * 0.4
}
export function complexion(n) {
  return looks[n].skin
}
function along(rows, y) {
  const i = Math.max(
    1,
    rows.findIndex((r) => r[0] >= y),
  )
  const a = rows[i - 1],
    b = rows[i],
    t = (y - a[0]) / (b[0] - a[0])
  return a.map((v, k) => {
    const slope = (j) => {
      const lo = rows[Math.max(0, j - 1)],
        hi = rows[Math.min(rows.length - 1, j + 1)]
      return ((hi[k] - lo[k]) * (b[0] - a[0])) / (hi[0] - lo[0])
    }
    return v + (b[k] - v) * t * t * (3 - 2 * t) + t * (1 - t) * ((1 - t) * slope(i - 1) - t * slope(i))
  })
}
// Model both sides of each feature. The smile lifts the cheeks and mouth corners.
function relief(x, y, smiling) {
  const a = abs(x)
  function bump(cx, cy, w, h) {
    return exp(-(((a - cx) / w) ** 2 + ((y - cy) / h) ** 2))
  }
  const lips = (smiling ? 326 : 340) - (smiling ? 28 : 8) * smooth(a, 28, 129)
  return (
    31 * bump(0, 96, 52, 135) +
    22 * bump(0, 153, 63, 100) +
    60 * bump(0, 196, 66, 51) +
    31 * bump(66, 213, 35, 31) -
    10 * bump(41, 226, 22, 15) +
    11 * bump(0, 223, 19, 29) -
    5 * bump(0, 264, 13, 33) +
    19 * bump(142, -73, 126, 44) -
    26 * bump(147, -2, 107, 58) +
    13 * bump(147, 3, 61, 32) +
    (smiling ? 47 : 33) * bump(186, smiling ? 85 : 112, 105, 103) +
    18 * bump(0, 313, 147, 107) +
    14 * bump(0, lips - 14, 98, 21) +
    19 * bump(0, lips + 18, 87, 22) -
    9 * bump(0, 395, 80, 25) +
    23 * bump(0, 448, 134, 63) -
    8 * bump(smiling ? 131 : 117, lips, 25, 30)
  )
}

function face(n, map) {
  const look = looks[n]
  const pos = [],
    uv = [],
    idx = [],
    weights = []
  const lift = [],
    close = []
  const W = 112,
    H = 96
  for (let j = 0; j <= H; j++) {
    // Smaller steps near the ends avoid flattening the crown and chin.
    const y = -10 - 527 * cos((j / H) * PI)
    const [, radius, front, back] = along(contour, y)
    const [, py, cx, k] = along(look.uv, y)
    const [, left, right] = along(look.border, py)
    for (let i = 0; i <= W; i++) {
      const a = ((i / W) * 2 - 1) * PI,
        c = cos(a)
      const x = radius * sin(a)
      const mid = (front + back) / 2
      const cheek = smooth(y, -325, -30) * (1 - smooth(y, 327, 485))
      const depth = c > 0 ? c * (1 + 0.119 * cheek * (1 - c * c)) : c
      const z = mid + (front - mid) * depth + smooth(c, 0.05, 0.58) * relief(x, y, n === 3)
      const jaw = smooth(y, 124, 354) * (1 - smooth(y, 417, 517))
      const width = n === 2 ? 1 - jaw * 0.109 : n === 1 ? 1 - jaw * 0.036 : 1
      pos.push(x * width * 0.000982, -y * 0.000979, z * 0.001)
      // Relative displacements in head space. The smile lifts the corners
      // of the mouth and cheek pads while the upper lids roll forward.
      const mask = smooth(c, 0.22, 0.68)
      const muscle = (cx, cy, w, h) => mask * exp(-(((abs(x) - cx) / w) ** 2 + ((y - cy) / h) ** 2))
      const corner = muscle(140, 295, 84, 62)
      const pad = muscle(183, 125, 109, 118)
      const brow = muscle(155, -82, 118, 56)
      lift.push(
        Math.sign(x) * corner * 0.014,
        0.026 * corner + 0.015 * pad + 0.009 * brow,
        0.011 * pad + 0.004 * corner,
      )
      const lid = muscle(148, -22, 80, 26)
      close.push(0, -0.016 * lid, 0.009 * lid)
      // Feather the source photo into the temple before any hair, clothing
      // or backdrop in that row can wrap around the jaw.
      // Keep the visible face at the measured eye spacing. Ease the outer
      // projection towards the temple instead of stretching the pupils.
      const raw = cx + x * k * width * (n === 2 ? 0.953 : n === 4 ? 0.963 : 0.928)
      const safe = Math.min(raw - left, right - raw)
      const hairArea = 1 - smooth(y, -312, -135)
      const edge = (1 - smooth(safe, 0, look.height * 0.039)) * (1 - hairArea)
      const u = T.MathUtils.lerp(raw, Math.min(right, Math.max(left, raw)), 1 - hairArea)
      uv.push(u / look.width, 1 - (py + look.tilt * x * k) / look.height)
      const hairline = -336 + 119 * (x / 330) ** 2
      const scalp = 1 - smooth(y, hairline - 60, hairline + 18)
      const temple = (1 - smooth(c, 0.22, 0.56)) * (1 - smooth(y, -159, 32))
      // Blend the occluded cheek and underside into skin before reaching
      // the edge of the photograph, so background never wraps around the jaw.
      const jawFade = smooth(y, 350, 483) * (1 - smooth(c, 0.38, 0.82))
      const fade = Math.max(edge, jawFade, 1 - smooth(c, 0.13, 0.53), smooth(y, 470, 514))
      weights.push(fade, Math.max(scalp, temple, 1 - smooth(c, -0.66, -0.22)))
      const p = j * (W + 1) + i
      if (j && i) idx.push(p - W - 2, p - 1, p, p - W - 2, p, p - W - 1)
    }
  }
  const g = new T.BufferGeometry()
  for (const [key, buf, size] of [
    ['position', pos, 3],
    ['uv', uv, 2],
    ['weights', weights, 2],
  ])
    g.setAttribute(key, new T.Float32BufferAttribute(buf, size))
  g.setIndex(idx)
  g.computeVertexNormals()
  g.morphTargetsRelative = true
  g.morphAttributes.position = [new T.Float32BufferAttribute(lift, 3), new T.Float32BufferAttribute(close, 3)]
  const blink = { value: 0 }
  const m = new T.MeshStandardMaterial({ map, roughness: 0.75 })
  m.onBeforeCompile = (s) => {
    s.uniforms.blink = blink
    s.uniforms.complexion = { value: new T.Color(look.skin) }
    s.vertexShader =
      'attribute vec2 weights; varying vec2 vFade;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vFade=weights;')
    s.fragmentShader =
      'varying vec2 vFade; uniform vec3 complexion; uniform float blink;\n' +
      s.fragmentShader.replace(
        '#include <map_fragment>',
        `
    vec3 skin=texture2D(map,vMapUv).rgb;
    // The two eyes have different tilts. Work in the portrait's measured
    // texel coordinates so the eyelid edge follows the lashes on a turn.
    vec2 px=vec2(vMapUv.x,1.-vMapUv.y)*vec2(800.,1120.);
    float side=step(409.,px.x);
    vec2 q=px-mix(vec2(274.,579.),vec2(552.,570.),side);
    float outer=(side*2.-1.)*q.x/81.;
    float across=clamp(1.-outer*outer,0.,1.);
    float rim=12.-outer*12.;
    float top=rim-37.*across;
    float bottom=rim+13.*across;
    float lid=mix(top,bottom,blink);
    if(blink>.001 && abs(outer)<1.1 && q.y>-47. && q.y<45.){
      vec3 tone=texture2D(map,vec2(vMapUv.x,1.-(mix(579.,570.,side)-33.-outer*6.)/1120.)).rgb;
      float cover=smoothstep(top-10.,top+2.,q.y)*(1.-smoothstep(lid-1.,lid+4.,q.y));
      float lashes=(1.-smoothstep(1.,5.,abs(q.y-lid)))*smoothstep(.0,.25,across);
      vec3 lidColor=mix(tone,complexion,.29)*mix(1.06,.67,smoothstep(top-6.,lid+3.,q.y));
      float amount=smoothstep(.0,.28,blink)*(1.-smoothstep(.86,1.075,abs(outer)));
      skin=mix(skin,mix(lidColor,vec3(.031,.011,.008),lashes),max(cover,lashes)*amount);
    }
    vec3 temple=mix(complexion*.88,vec3(.014,.008,.008),vFade.y);
    vec3 albedo=mix(skin,temple,vFade.x);
    diffuseColor.rgb*=albedo*.86;
    totalEmissiveRadiance+=albedo*mix(.32,.12,vFade.x);
  `,
      )
  }
  const portrait = new T.Mesh(g, m)
  portrait.name = 'Expression'
  portrait.userData.animate = (time, stride) => {
    const phase = (time + 0.13) % 8.3
    const pulse = (t) => smooth(t, -0.085, 0.003) * (1 - smooth(t, 0.025, 0.15))
    blink.value = pulse(phase - 1.42) + pulse(phase - 4.92) + pulse(phase - 7.85)
    portrait.morphTargetInfluences[0] =
      0.44 * sin(1.31 * time - 0.63) + 0.19 * sin(2.66 * time) + 0.09 * stride
    portrait.morphTargetInfluences[1] = blink.value
  }
  return portrait
}

let hair
function strands() {
  if (hair) return hair
  const rng = random(93452)
  const c = document.createElement('canvas')
  c.width = c.height = 512
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#1d1516'
  ctx.fillRect(0, 0, 512, 512)
  for (let i = 0; i < 1520; i++) {
    const x = rng() * 512,
      wave = sin(x * 0.07) * 6
    const v = 12 + sin(x * 0.128) * 6 + rng() ** 4 * 36
    ctx.strokeStyle = 'rgb(' + (v + 6) + ',' + v + ',' + (v + 2) + ')'
    ctx.lineWidth = 0.28 + rng() * 0.95
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.bezierCurveTo(x + wave, 190, x - wave, 370, x, 512)
    ctx.stroke()
  }
  const tex = new T.CanvasTexture(c)
  tex.colorSpace = T.SRGBColorSpace
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  hair = new T.MeshStandardMaterial({
    map: tex,
    roughness: 0.49,
    bumpMap: tex,
    bumpScale: 0.0008,
    side: T.DoubleSide,
  })
  return hair
}
// One flowing surface wraps the skull. The front edges start along Nan's
// part, then sweep over the temples into individual locks at the shoulders.
function hairMesh(n) {
  const look = looks[n],
    up = n === 4 || n === 3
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
  const profile = [
    [0, 0.569, 0.002, 0.002, -0.026, 0],
    [0.12, 0.503, 0.235, 0.249, -0.027, 0],
    [0.25, 0.386, 0.342, 0.397, -0.033, 0.01],
    [0.34, 0.303, 0.37, 0.442, -0.035, 0.67],
    [0.44, 0.155, 0.389, 0.478, -0.042, 0.94],
    [0.56, -0.016, 0.389, 0.484, -0.058, 1.056],
    [0.7, -0.225, 0.376, 0.449, -0.085, 1.025],
    [0.84, -0.49, 0.435, 0.431, -0.133, 1.081],
    [1, -0.832, 0.394, 0.354, -0.194, 1.108],
  ]
  if (up)
    profile.splice(
      5,
      4,
      [0.55, 0.012, 0.372, 0.468, -0.051, 1.248],
      [0.66, -0.047, 0.365, 0.471, -0.061, 1.641],
      [0.82, -0.164, 0.337, 0.414, -0.068, 1.87],
      [0.94, -0.246, 0.248, 0.33, -0.078, 2.254],
      [1, -0.265, 0.221, 0.304, -0.079, 2.56],
    )
  const contourAt = (u, v) => {
    const [, y0, rx, rz, cz, angle] = along(profile, v)
    const end = angle
    const flow = look.part * (1 - smooth(v, 0.32, 0.52))
    const a = end + u * (2 * PI - 2 * end) + flow * 2
    const taper = smooth(v, 0.65, 1)
    const fall = up ? 0 : (0.06 * sin(17 * a) + 0.019 * cos(54 * a) + 0.05 * sin(5 * a)) * taper
    const volume = 1 + 0.013 * sin(a * 12 + v * 5) + 0.006 * sin(a * 26 - v * 6)
    return [rx * sin(a) * volume + flow * 0.4, y0 - fall, cz + rz * cos(a) * volume]
  }
  strip(74, 32, (u, t) => {
    const v = t
    const [x, y, z] = contourAt(u, v)
    return [x, y, z, u * 3.15 + 0.06 * sin(7 * v + u * 23), v * 1.52]
  })
  if (!up)
    for (const side of [-1, 1]) {
      for (let k = 0; k < 7; k++) {
        const prominent = side * look.part < 0
        const front = k < 3 && (prominent || n === 2 || k === 0)
        const begin = 0.31 + k * 0.019
        const end = front ? 0.975 + 0.047 * cos(k * 4) : 0.942 + 0.052 * sin(k * 1.77)
        strip(7, 21, (u, t) => {
          const v = begin + t * (end - begin)
          const theta = u * PI * 2
          const shape = Math.pow(sin(PI * t), 0.57)
          const drape = smooth(t, 0.22, 0.95)
          const [x, y, z] = contourAt(side === 1 ? k * 0.012 : 1 - k * 0.012, Math.min(1, v))
          const offset = 0.015 * sin(8 * t + k * 0.6)
          return [
            x +
              side * shape * (-0.014 + 0.048 * cos(theta) + offset) -
              (front ? side * (0.018 * shape + 0.059 * drape) : 0),
            y - 0.068 * t * t,
            z + shape * (0.049 * sin(theta) + 0.044) + (front ? 0.311 : -0.06) * drape,
            u * 0.34 + 0.2 * k,
            t * 1.32,
          ]
        })
      }
    }
  if (up) {
    // Small swept sections break up the hairline and run behind each ear.
    for (const side of [1, -1])
      for (let k = 0; k < 14; k++) {
        const base = 0.263 + 0.019 * k
        strip(3, 16, (u, t) => {
          const f = base + (0.754 + sin(k * 2.4) * 0.07 - base) * t
          const alongEdge = (k % 4) * 0.006 - 0.012 + 0.015 * sin(t * PI * 1.2 + k * 0.95)
          const [x, y, z] = contourAt(side === 1 ? alongEdge : 1 - alongEdge, f)
          const volume = Math.pow(sin(PI * t), 0.65)
          const r = (0.003 + 0.002 * (k % 3)) * volume
          return [
            x + side * (volume * 0.008 + r * cos(u * PI * 2)),
            y - 0.024 * t * volume,
            z + r * sin(u * PI * 2) + volume * 0.009,
            u * 0.09 + k * 0.11,
            t,
          ]
        })
      }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(index)
  geo.computeVertexNormals()
  return new T.Mesh(geo, strands())
}
export function nanHead(n, loadTex) {
  const head = new T.Group()
  const portrait = face(n, loadTex(looks[n].photo))
  head.add(portrait, hairMesh(n))
  head.userData.animate = portrait.userData.animate
  if (n === 4) {
    // Only the hair knot comes from the original squinting expression.
    const g = new T.SphereGeometry(1, 24, 16),
      { uv, position: p } = g.attributes
    for (let i = 0; i < p.count; i++) uv.setXY(i, 0.506 + 0.125 * p.getX(i), 0.744 + 0.067 * p.getY(i))
    const bun = new T.Mesh(g, new T.MeshStandardMaterial({ map: loadTex('nan'), roughness: 0.77 }))
    bun.position.set(0.012, 0.512, -0.19)
    bun.scale.set(0.24, 0.264, 0.259)
    head.add(bun)
  }
  if (n === 3) {
    // Gather the strands into a low chignon at the nape.
    const knot = new T.Mesh(new T.SphereGeometry(1, 32, 22), strands())
    knot.position.set(0, -0.069, -0.428)
    knot.scale.set(0.276, 0.258, 0.217)
    knot.rotation.z = 0.62
    head.add(knot)
    for (let i = 0; i < 3; i++) {
      const roll = new T.Mesh(new T.TorusGeometry(0.202 + i * 0.017, 0.042, 9, 44), strands())
      roll.position.set(0, -0.06, -0.536 + i * 0.042)
      roll.rotation.set(0.28, -0.12, 0.51 * i)
      head.add(roll)
    }
  }
  return head
}
