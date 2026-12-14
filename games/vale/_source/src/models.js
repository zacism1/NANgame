import { imageFor } from './assets.js'
import { cast, relief, hairMesh } from './portraits.js'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const materials = new Map(),
  shapes = new Map()
function cached(cache, key, build) {
  if (!cache.has(key)) cache.set(key, build())
  return cache.get(key)
}
export function paint(color) {
  if (color.isMaterial) return color
  return cached(materials, color, () => new T.MeshStandardMaterial({ color, roughness: 0.75 }))
}
export const glow = (color) => cached(materials, 'glow' + color, () => new T.MeshBasicMaterial({ color }))
export function put(parent, obj, x = 0, y = 0, z = 0) {
  obj.position.set(x, y, z)
  parent.add(obj)
  return obj
}
export const group = (p, ...pos) => put(p, new T.Group(), ...pos)
export function mesh(p, geometry, mat, ...pos) {
  return put(p, new T.Mesh(geometry, paint(mat)), ...pos)
}
export function box(p, m, x, y, z, w, h, d, r = 0) {
  const shape = cached(shapes, [w, h, d, r].join(), () =>
    r ? new RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry(w, h, d),
  )
  return mesh(p, shape, m, x, y, z)
}
export function oval(p, m, x, y, z, w, h, d) {
  const o = mesh(
    p,
    cached(shapes, 'orb', () => new T.SphereGeometry(1, 14, 10)),
    m,
    x,
    y,
    z,
  )
  o.scale.set(w, h, d)
  return o
}
export function cylinder(p, m, x, y, z, top, base, h, n = 16) {
  return mesh(
    p,
    cached(shapes, ['c', top, base, h, n].join(), () => new T.CylinderGeometry(top, base, h, n)),
    m,
    x,
    y,
    z,
  )
}
const textures = new Map()
export function loadTex(file) {
  if (textures.has(file)) return textures.get(file)
  const tex = new T.Texture(imageFor(file))
  tex.needsUpdate = true
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  textures.set(file, tex)
  return tex
}

// Horizontal sections fitted to each portrait. Values are in original image pixels
// (row, left UV, right UV, horizontal radius, front depth, rear depth).
const profiles = [
  [
    [192, 556, 617, 1, 0, 0],
    [216, 389, 803, 192, 185, 191],
    [266, 304, 906, 314, 312, 335],
    [346, 236, 967, 392, 419, 440],
    [478, 206, 1022, 439, 476, 507],
    [620, 184, 1014, 438, 475, 531],
    [750, 190, 990, 418, 451, 520],
    [851, 190, 986, 417, 453, 477],
    [960, 212, 962, 395, 429, 395],
    [1090, 255, 933, 356, 422, 275],
    [1180, 290, 897, 329, 408, 155],
    [1240, 336, 861, 285, 385, 25],
    [1300, 435, 775, 200, 355, -108],
    [1343, 539, 656, 90, 308, -198],
    [1351, 590, 604, 1, 260, -260],
  ],
  [
    [552, 566, 612, 1, 0, 0],
    [600, 381, 819, 231, 218, 264],
    [703, 288, 898, 357, 358, 403],
    [832, 203, 938, 416, 422, 484],
    [944, 209, 943, 414, 439, 507],
    [1090, 232, 923, 378, 425, 497],
    [1190, 247, 900, 361, 402, 455],
    [1290, 260, 855, 340, 392, 394],
    [1370, 278, 824, 311, 379, 320],
    [1490, 329, 774, 260, 372, 180],
    [1570, 393, 715, 210, 364, 55],
    [1640, 441, 650, 133, 349, -72],
    [1680, 479, 574, 78, 318, -180],
    [1698, 522, 542, 1, 257, -257],
  ],
]
function section(rows, y) {
  const i = Math.max(
      1,
      rows.findIndex((r) => r[0] >= y),
    ),
    a = rows[i - 1],
    b = rows[i]
  const t = (y - a[0]) / (b[0] - a[0])
  return a.map((v, k) => {
    const slope = (j) => {
      const u = rows[Math.max(0, j - 1)],
        v = rows[Math.min(rows.length - 1, j + 1)]
      return ((v[k] - u[k]) / (v[0] - u[0])) * (b[0] - a[0])
    }
    return v + (b[k] - v) * t * t * (3 - 2 * t) + t * (1 - t) * ((1 - t) * slope(i - 1) - t * slope(i))
  })
}
function skull(n) {
  const person = cast[n],
    photo = person.photo
  const profile = person.bands || profiles[n ? 1 : 0],
    top = profile[0][0],
    bottom = profile.at(-1)[0]
  const pos = [],
    uv = [],
    idx = [],
    hair = [],
    blend = [],
    W = 68,
    H = 64
  const height = photo ? 1120 : n ? 1805 : 1610,
    eye = photo ? 570 : n ? 1170 : 750
  for (let j = 0; j <= H; j++) {
    const y = T.MathUtils.lerp(top, bottom, j / H)
    const [, l, r, radius, f, b] = section(profile, y)
    for (let i = 0; i <= W; i++) {
      const angle = Math.PI * ((2 * i) / W - 1),
        s = Math.sin(angle),
        c = Math.cos(angle)
      let x = s * radius,
        z = (f - b) / 2 + ((f + b) / 2) * c
      const px = l + (r - l) * (0.5 + s * 0.5)
      const center = n ? 508 : 562
      const g = (dx, dy, w, h) => Math.exp(-(((px - center - dx) / w) ** 2 + ((y - eye - dy) / h) ** 2))
      // Bridge, nasal tip and wings, philtrum, lips, chin, brow, sockets and cheekbones
      let d = 0
      if (c > 0 && photo) d = relief(person, px, y)
      else if (c > 0) {
        d =
          73 * g(0, 84, 62, 159) +
          113 * g(0, 166, 79, 68) +
          36 * g(0, 313, 144, 89) +
          29 * g(0, 367, 116, 43) +
          41 * g(0, 482, 155, 77) -
          17 * g(0, 431, 100, 33)
        for (const sign of [-1, 1]) {
          d +=
            41 * g(sign * 78, 183, 38, 38) +
            36 * g(sign * 169, -75, 128, 47) -
            42 * g(sign * 173, 6, 102, 65) +
            39 * g(sign * 225, 119, 101, 97)
        }
      }
      z += d * T.MathUtils.smoothstep(c, 0, 0.55)
      const unit = photo ? 945 : 1000
      pos.push(x / unit, (eye - y) / unit, z / unit)
      uv.push(px / (photo ? 800 : 1179), 1 - y / height)
      // Blend temple into hair sampled from the crown; keep skin behind the jaw.
      const low = T.MathUtils.smoothstep(y - eye, 124, 380)
      hair.push(angle * 1.67 + (y - eye) * 0.00056, (y - eye) / 285 + c * 0.24)
      blend.push(1 - T.MathUtils.smoothstep(c, -0.15, 0.34), low)
      const a = j * (W + 1) + i
      if (i < W && j < H) idx.push(a, a + W + 1, a + 1, a + 1, a + W + 1, a + W + 2)
    }
  }
  const geo = new T.BufferGeometry()
  for (const [name, data, size] of [
    ['position', pos, 3],
    ['uv', uv, 2],
    ['hairUV', hair, 2],
    ['weights', blend, 2],
  ])
    geo.setAttribute(name, new T.Float32BufferAttribute(data, size))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  const mat = new T.MeshStandardMaterial({
    map: photo ? loadTex(photo) : loadTex(n ? 'nan' : 'zac'),
    roughness: 0.84,
  })
  mat.customProgramCacheKey = () => (photo ? 'portrait-long' : 'portrait-' + n)
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'attribute vec2 hairUV,weights; varying vec4 vHair;\n' +
      shader.vertexShader.replace(
        '#include <uv_vertex>',
        '#include <uv_vertex>\n vHair=vec4(hairUV,weights);',
      )
    shader.fragmentShader =
      'varying vec4 vHair;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
      vec3 photo=texture2D(map,vMapUv).rgb;
      photo=pow(photo,vec3(${photo ? '0.94' : n ? '0.685' : '0.94'}));
      vec2 flow=vHair.xy+0.05*vec2(sin(vHair.y*3.14),cos(vHair.x*6.283));
      vec2 strand = abs(fract(flow)*2.0-1.0);
      vec2 tile = ${photo ? 'vec2(.35,.86)+vec2(.21,.046)*strand' : n ? 'vec2(.382,.711)+vec2(.212,.082)*strand' : 'vec2(.36,.774)+vec2(.29,.067)*strand'};
      vec3 scalp=texture2D(map,tile).rgb;
      scalp=min(scalp,vec3(.18,.115,.065))*.79;
      scalp=mix(scalp,vec3(${n ? '0.023,0.016,0.02' : '0.076,0.041,0.023'}),.45);
      scalp=mix(scalp,vec3(${n ? '0.32,0.126,0.065' : '0.118,0.068,0.042'}),vHair.w);
      diffuseColor.rgb*=mix(photo,scalp,vHair.z);
      totalEmissiveRadiance+=diffuseColor.rgb*${photo ? 0.15 : 0.065};
    `,
      )
  }
  const head = new T.Group()
  mesh(head, geo, mat)
  if (photo) {
    head.add(hairMesh(person.part))
    return head
  }
  if (n) {
    // Hair knot with its own curved UV surface.
    const bun = new T.SphereGeometry(1, 40, 28)
    const attr = bun.attributes.uv
    for (let i = 0; i < attr.count; i++) {
      const p = bun.attributes.position
      attr.setXY(i, (579 + 191 * p.getX(i)) / 1179, 1 - (465 - 153 * p.getY(i)) / height)
    }
    mesh(head, bun, new T.MeshStandardMaterial({ map: mat.map }), 0.015, 0.564, -0.18).scale.set(
      0.279,
      0.32,
      0.294,
    )
  }
  for (const side of [-1, 1]) {
    const a = side * (n ? 0.35 : 0.41),
      skin = n ? 0xaf6749 : 0xd49375
    oval(head, skin, a, -0.056, -0.012, 0.062, 0.121, 0.048)
    oval(head, n ? 0x854329 : 0x9e5c47, a * 1.04, -0.053, 0.013, 0.034, 0.072, 0.027)
    oval(head, skin, a * 1.027, -0.09, 0.029, 0.018, 0.046, 0.017)
    if (n) oval(head, 0xe9c376, a * 1.035, -0.155, 0.02, 0.023, 0.023, 0.023)
  }
  return head
}
const heads = []
export function headModel(n) {
  heads[n] ??= skull(n)
  return heads[n].clone()
}

export function weave() {
  // The same weave works for every uniform tint.
  return cached(materials, 'weave', () => {
    const c = document.createElement('canvas')
    c.width = c.height = 256
    const ctx = c.getContext('2d')
    const data = ctx.createImageData(256, 256)
    for (let y = 0; y < 256; y++)
      for (let x = 0; x < 256; x++) {
        const v =
          199 +
          Math.random() * 35 +
          13 * Math.sin((x + y) * 2) +
          8 * Math.cos(y * 0.16 + Math.sin(x * 0.04))
        const i = 4 * (y * 256 + x)
        data.data[i] = data.data[i + 1] = data.data[i + 2] = v
        data.data[i + 3] = 255
      }
    ctx.putImageData(data, 0, 0)
    const texture = new T.CanvasTexture(c)
    texture.colorSpace = T.SRGBColorSpace
    return texture
  })
}
function fabric(color) {
  const map = weave()
  return cached(
    materials,
    'fabric' + color,
    () => new T.MeshStandardMaterial({ color, map, roughness: 0.87, bumpMap: map, bumpScale: 0.009 }),
  )
}
function identifier(n) {
  return cached(materials, 'nametag' + n, () => {
    const c = document.createElement('canvas')
    c.width = 256
    c.height = 72
    const ctx = c.getContext('2d')
    ctx.fillStyle = n ? '#12171c' : '#cc541b'
    ctx.fillRect(0, 0, 256, 72)
    ctx.strokeStyle = '#dbc295'
    ctx.lineWidth = 4
    ctx.strokeRect(5, 5, 246, 62)
    ctx.font = 'bold 49px monospace'
    ctx.fillStyle = '#fff5df'
    ctx.textAlign = 'center'
    ctx.fillText(n ? 'NAN' : '73927', 128, 54)
    const map = new T.CanvasTexture(c)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 4
    return new T.MeshStandardMaterial({ map })
  })
}
export function character(n) {
  const root = new T.Group(),
    body = group(root),
    head = put(body, headModel(n), 0, 1.772, 0)
  head.scale.setScalar(n ? 0.61 : 0.59)
  const cloth = fabric(cast[n].uniform || 0xe65717),
    trim = fabric(n ? 0x1b2b3e : 0xb63710),
    metal = 0xbbc3cb
  const neck = cylinder(
    body,
    n ? [0, 0xc07e5c, 0xd5957c, 0xce8865, 0x96543b][n] : 0xc58b6e,
    0,
    1.455,
    0,
    n ? 0.113 : 0.139,
    n ? 0.137 : 0.166,
    0.407,
    32,
  )
  neck.scale.z = 1.08
  const neckMat = neck.material.clone()
  neckMat.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <color_fragment>',
      '#include <color_fragment>\n diffuseColor.rgb *= 1.0-0.79*smoothstep(.14,.71,vNeck);',
    )
    s.vertexShader =
      'varying float vNeck;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vNeck=uv.y;')
    s.fragmentShader = 'varying float vNeck;\n' + s.fragmentShader
  }
  neck.material = neckMat
  cylinder(body, trim, 0, 1.361, 0, 0.194, 0.206, 0.095).scale.z = 0.97
  const torso = cylinder(body, cloth, 0, 1.039, 0, 0.351, 0.244, 0.61, 24)
  torso.scale.z = 0.68
  oval(body, cloth, 0, 1.275, 0, 0.376, 0.117, 0.218)
  box(body, trim, 0, 1.085, 0.214, 0.032, 0.515, 0.024)
  box(body, 0x121b24, 0, 0.776, 0, 0.59, 0.108, 0.407, 0.045)
  box(body, metal, 0, 0.781, 0.212, 0.124, 0.077, 0.028, 0.012)
  const legs = [],
    arms = [],
    knees = []
  for (const s of [-1, 1]) {
    const leg = group(root, s * 0.154, 0.754, 0)
    legs.push(leg)
    const shin = group(leg, 0, -0.335, 0)
    knees.push(shin)
    const leather = n ? 0x241c1d : 0x582b14,
      bronze = 0xc4833c
    oval(leg, trim, 0, -0.14, 0, 0.148, 0.239, 0.16)
    cylinder(leg, trim, 0, -0.219, 0, 0.144, 0.116, 0.243).scale.z = 1.16
    oval(shin, trim, 0, -0.022, 0, 0.12, 0.137, 0.134)
    cylinder(shin, leather, 0, -0.184, 0, 0.126, 0.102, 0.245).scale.z = 1.1
    for (const dy of [-0.083, -0.233]) {
      cylinder(shin, dy === -0.083 ? 0x77472a : leather, 0, dy, 0, 0.134, 0.131, 0.045).scale.z = 1.14
      box(shin, bronze, s * 0.089, dy, 0.101, 0.049, 0.033, 0.031)
    }
    oval(shin, leather, 0, -0.305, 0.071, 0.128, 0.107, 0.213)
    box(shin, 0x19191d, 0, -0.385, 0.053, 0.255, 0.062, 0.417, 0.025)
    box(leg, leather, s * 0.128, -0.173, -0.021, 0.084, 0.18, 0.212, 0.024)
    box(leg, bronze, s * 0.136, -0.14, -0.131, 0.053, 0.032, 0.013)
    const arm = group(body, s * 0.361, 1.27, 0)
    arms.push(arm)
    oval(arm, cloth, 0, -0.145, 0, 0.114, 0.244, 0.139)
    cylinder(arm, trim, 0, -0.286, 0, 0.104, 0.092, 0.068).scale.z = 1.12
    const enamel = n ? [0, 0x156264, 0x6d2243, 0x264671, 0x444078][n] : 0x3a4541
    // Layered enamel, leather and gold shoulders with a matching collar clasp.
    oval(arm, bronze, s * 0.025, -0.017, 0, 0.156, 0.142, 0.194)
    oval(arm, enamel, s * 0.029, -0.004, 0, 0.155, 0.139, 0.19)
    for (let j = -1; j <= 1; j++)
      oval(arm, 0xffd786, s * (0.149 - 0.014 * Math.abs(j)), 0.067, 0.076 * j, 0.02, 0.018, 0.021)
    cylinder(arm, bronze, 0, -0.208, 0, 0.118, 0.114, 0.024)
    const lower = group(arm, 0, -0.35, 0)
    lower.rotation.x = n ? (s < 0 ? -1.23 : -0.45) : -0.32
    oval(lower, cloth, 0, -0.126, 0, 0.088, 0.198, 0.098)
    cylinder(lower, trim, 0, -0.24, 0, 0.082, 0.076, 0.066)
    oval(lower, n ? 0x131c27 : 0xdb9c78, 0, -0.324, 0, 0.092, 0.117, 0.111)
    box(body, trim, s * 0.145, 1.31, 0.207, 0.147, 0.226, 0.035, 0.014).rotation.z = s * -0.56
    box(body, cloth, s * 0.184, 1.067, 0.18, 0.163, 0.158, 0.033, 0.012)
    box(body, trim, s * 0.184, 1.12, 0.202, 0.167, 0.048, 0.026, 0.009)
    box(body, trim, s * 0.312, 1.368, 0, 0.153, 0.032, 0.216, 0.009).rotation.z = -s * 0.16
    cylinder(lower, leather, 0, -0.182, 0, 0.104, 0.091, 0.148)
    for (const v of [-0.107, -0.235]) cylinder(lower, bronze, 0, v, 0, 0.106, 0.101, 0.02)
    if (n) {
      box(body, 0xbd7b2e, s * 0.1, 1.278, 0.25, 0.029, 0.246, 0.044).rotation.z = -s * 0.86
      if (s === 1) {
        oval(body, 0xf1b04e, 0, 1.206, 0.258, 0.069, 0.087, 0.036)
        oval(body, 0x35d5ba, 0, 1.21, 0.285, 0.045, 0.065, 0.018)
      }
      for (let i = 0; i < 3; i++)
        box(body, metal, s * (0.287 + i * 0.025), 1.389 - i * 0.004, 0, 0.011, 0.01, 0.164)
      box(body, 0x141a21, s * 0.201, 0.796, 0.199, 0.094, 0.151, 0.062, 0.016)
      box(body, trim, s * 0.201, 0.832, 0.234, 0.083, 0.058, 0.016, 0.005)
      box(arm, 0x101b2a, 0, -0.115, 0.134, 0.087, 0.091, 0.009, 0.004)
      for (let j = 0; j < 2; j++) box(arm, 0xd6b473, 0, -0.108 + j * 0.021, 0.14, 0.064, 0.008, 0.006)
      if (s === -1) {
        box(lower, 0x243042, 0, -0.323, 0.094, 0.122, 0.41, 0.141, 0.024)
        cylinder(lower, glow(0xff542b), 0, -0.536, 0.094, 0.046, 0.046, 0.026)
      }
    }
  }
  mesh(body, new T.PlaneGeometry(0.16, 0.045), identifier(n), -0.156, 1.176, 0.232)
  if (n) {
    const radio = group(body, -0.265, 1.26, 0.171)
    radio.rotation.z = 0.19
    box(radio, 0x0c1419, 0, 0, 0, 0.089, 0.127, 0.066, 0.012)
    for (let i = 0; i < 5; i++) box(radio, 0x495057, 0, 0.008 + i * 0.009, 0.034, 0.069, 0.004, 0.004)
    box(radio, glow(0x8cc889), -0.022, -0.029, 0.034, 0.014, 0.008, 0.004)
    const badge = new T.Shape()
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6,
        r = i % 2 ? 0.051 : 0.081
      badge[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r)
    }
    mesh(
      body,
      new T.ExtrudeGeometry(badge, { depth: 0.01, bevelEnabled: false }),
      0xffcc62,
      0.178,
      1.186,
      0.221,
    )
    oval(body, 0xa57434, 0.178, 1.186, 0.235, 0.031, 0.031, 0.01)
  }
  for (let i = 0; i < 4; i++) oval(body, metal, 0, 0.897 + 0.109 * i, 0.236, 0.012, 0.012, 0.006)
  return { root, head, body, legs, arms, knees }
}
