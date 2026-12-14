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
  // The same weave works for tinted cloth and leather.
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
