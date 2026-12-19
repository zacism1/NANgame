import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { nanHead } from './portraits.js'
import { group, add, oval, mesh, paint, surface, shade } from './mesh.js'
import { cos, sin, PI, sample, lerp, clamp, ease, abs, max } from './math.js'

// The same smile and facial contours as Nan in Embervale, fitted to a
// full-height articulated figure. Local +Z faces the viewer, +X is her left.
export function character(face, silk, env) {
  const root = new T.Group(),
    frame = group(root),
    torso = group(frame, 0, 0.87, 0)
  const skin = paint(0xd39375, 0.62),
    gold = paint(0xffc75e, 0.24, 0.6),
    ruby = paint(0xb40b24, 0.18, 0.23),
    pearl = paint(0xfff5d8, 0.32, 0.17)
  const innerEar = paint(0xa05a42, 0.82)
  skin.emissive.setHex(0x3e1f17)
  skin.emissiveIntensity = 0.46
  const satin = paint(0x830923, 0.46, 0.09),
    sole = paint(0x422620)
  const cloth = new T.MeshStandardMaterial({
    map: silk,
    bumpMap: silk,
    bumpScale: 0.00048,
    roughness: 0.49,
    metalness: 0.12,
    envMap: env,
    envMapIntensity: 0.46,
    side: T.DoubleSide,
  })
  // Raised brighter threads pick up the sun as the cloth changes angle.
  cloth.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <roughnessmap_fragment>',
      `
      #include <roughnessmap_fragment>
      float brocade=smoothstep(.065,.52,diffuseColor.g);
      roughnessFactor-=brocade*.19;
      diffuseColor.rgb*=1.+brocade*.15;
    `,
    )
  }
  for (const m of [gold, ruby, pearl]) {
    m.envMap = env
    m.envMapIntensity = 1.15
  }
  gold.emissive.set(0x492502)
  const head = add(
    torso,
    nanHead(3, () => face),
    0,
    0.657,
    0.012,
  )
  head.scale.set(0.238, 0.234, 0.232)
  const ornaments = group(torso),
    pins = group(head)
  // Small pieces of jewellery are static relative to their parent. Combine
  // their meshes so every bead doesn't cost another draw call on a phone.
  const beadGeom = new T.SphereGeometry(1, 12, 9)
  function bead(p, m, x, y, z, w, h = w, d = w) {
    const o = mesh(p, beadGeom, m, x, y, z)
    o.scale.set(w, h, d)
    return o
  }
  function bundle(parent) {
    const layers = new Map()
    for (const piece of [...parent.children]) {
      const m = piece.material
      if (!layers.has(m)) layers.set(m, [])
      piece.updateMatrix()
      layers.get(m).push(piece.geometry.clone().applyMatrix4(piece.matrix))
      parent.remove(piece)
    }
    for (const [m, shapes] of layers) mesh(parent, mergeGeometries(shapes), m)
  }
  function rope(parent, m, points, r) {
    const curve = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)))
    return mesh(parent, new T.TubeGeometry(curve, 32, r, 7, false), m)
  }
  function clasp(p, x, y, z, r) {
    bead(p, gold, x, y, z, r, r, 0.27 * r)
    for (let i = 0; i < 10; i++) {
      const a = (PI * i) / 5
      bead(p, gold, x + sin(a) * r, y + cos(a) * r, z, 0.26 * r, 0.34 * r, 0.24 * r).rotation.z = -a
    }
    bead(p, ruby, x, y, z + 0.24 * r, 0.48 * r, 0.66 * r, 0.34 * r)
  }
  const drops = []
  // Jasmine flowers, comb and drop earrings. Head-space measurements are in
  // units of one head height and follow the actual animated skull.
  for (const s of [-1, 1]) {
    bead(pins, skin, 0.315 * s, -0.043, -0.01, 0.072, 0.118, 0.052)
    bead(pins, innerEar, 0.375 * s, -0.043, 0, 0.011, 0.071, 0.032)
    const earRim = []
    for (let j = 0; j <= 9; j++) {
      const a = -0.6 + j * 0.548
      earRim.push([s * (0.366 + 0.012 * cos(a)), 0.088 * cos(a) - 0.032, 0.046 * sin(a) - 0.012])
    }
    rope(pins, skin, earRim, 0.012)
    const drop = group(head, 0.36 * s, -0.125, 0.036)
    drops.push(drop)
    bead(pins, gold, 0.358 * s, -0.122, 0.034, 0.039)
    bead(pins, ruby, 0.36 * s, -0.124, 0.064, 0.019)
    bead(drop, gold, 0, -0.062, 0, 0.007, 0.062, 0.008)
    bead(drop, gold, 0, -0.126, 0.008, 0.043, 0.065, 0.038)
    bead(drop, pearl, 0, -0.134, 0.031, 0.029, 0.043, 0.033)
    for (let j = -1; j < 2; j++)
      bead(drop, gold, j * 0.021, -0.189 + 0.008 * abs(j), 0.014, 0.009, 0.024, 0.01)
    bundle(drop)
  }
  for (let i = 0; i < 6; i++) {
    const a = i * 0.3 - 0.3,
      xx = 0.287 * cos(a),
      yy = 0.294 * sin(a) - 0.028,
      zz = -0.421
    for (let k = 0; k < 5; k++) {
      const b = (2 * PI * k) / 5 + i
      bead(pins, pearl, xx + 0.023 * sin(b), yy + 0.031 * cos(b), zz + 0.024 * sin(b), 0.034, 0.039, 0.036)
    }
    bead(pins, gold, xx + 0.026, yy, zz + 0.021, 0.021)
  }
  for (let i = 0; i < 5; i++) {
    const tip = [0.29 + i * 0.04, 0.43 - i * 0.058, -0.325]
    rope(pins, gold, [[0.15, 0.025, -0.48], [0.263, 0.19, -0.402], tip], 0.011)
    bead(pins, gold, ...tip, 0.026, 0.055, 0.023).rotation.z = -0.43
    bead(pins, ruby, tip[0], tip[1], tip[2] + 0.018, 0.017, 0.026, 0.015)
  }
  bundle(pins)
  function profile(parent, m, rows, steps = 36) {
    return surface(parent, m, 36, steps, (u, v) => {
      const [y, w, d, z] = sample(rows, lerp(rows[0][0], rows.at(-1)[0], v))
      return [sin(u * 2 * PI) * w, y, z + cos(u * 2 * PI) * d]
    })
  }
  // Curved neckline, clavicle slope and a single continuous neck.
  const neckline = profile(torso, skin, [
    [0.282, 0.144, 0.095, 0.008],
    [0.37, 0.154, 0.088, 0.009],
    [0.406, 0.17, 0.083, 0.006],
    [0.443, 0.19, 0.08, 0],
    [0.463, 0.174, 0.071, -0.002],
    [0.472, 0.133, 0.068, -0.002],
    [0.483, 0.091, 0.061, 0],
    [0.501, 0.065, 0.054, 0.002],
    [0.525, 0.054, 0.05, 0.006],
    [0.575, 0.053, 0.057, 0.011],
    [0.629, 0.062, 0.066, 0.016],
  ])
  // Soft occlusion beneath the jaw and along the collarbone, in local
  // coordinates so the shadow stays with the neck as Nan turns.
  const shades = [],
    neck = neckline.geometry.attributes.position
  for (let i = 0; i < neck.count; i++) {
    const x = neck.getX(i),
      y = neck.getY(i),
      z = neck.getZ(i)
    const collar = 0.095 * Math.exp(-(((y - 0.456 - abs(x) * 0.09) / 0.009) ** 2)) * ease(z / 0.055)
    const hollow = 0.12 * Math.exp(-((x / 0.023) ** 2) - ((y - 0.47) / 0.023) ** 2) * ease(z / 0.042)
    const value = 1 - 0.38 * ease((y - 0.494) / 0.087) - collar - hollow
    shades.push(value, value * 0.995, value)
  }
  neckline.geometry.setAttribute('color', new T.Float32BufferAttribute(shades, 3))
  neckline.material = skin.clone()
  neckline.material.vertexColors = true
  const body = [
    [0.063, 0.145, 0.11, 0],
    [0.128, 0.139, 0.094, 0.001],
    [0.169, 0.133, 0.092, 0.003],
    [0.212, 0.139, 0.097, 0.006],
    [0.278, 0.156, 0.113, 0.015],
    [0.318, 0.164, 0.126, 0.018],
    [0.348, 0.166, 0.118, 0.016],
    [0.38, 0.164, 0.097, 0.011],
    [0.401, 0.16, 0.087, 0.008],
  ]
  // Silk bodice. The lower edge meets the fitted waist above the front pleat.
  surface(torso, cloth, 60, 26, (u, v) => {
    const a = (u - 0.5) * 2 * PI,
      [y, w, d, z] = sample(body, 0.064 + v * (0.306 + 0.016 * cos(a)))
    return [w * sin(a), y, z + d * cos(a), 0.005 + u * 0.49, 0.44 + v * 0.45]
  })
  profile(
    torso,
    gold,
    [
      [0.108, 0.153, 0.119, 0.002],
      [0.118, 0.157, 0.121, 0.002],
      [0.144, 0.153, 0.106, 0.004],
      [0.152, 0.147, 0.101, 0.004],
    ],
    10,
  )
  for (let i = 0; i < 38; i++) {
    const a = (2 * i * PI) / 38
    bead(ornaments, gold, sin(a) * 0.154, 0.131, cos(a) * 0.118 + 0.003, 0.01, 0.016, 0.009)
  }
  clasp(ornaments, 0, 0.13, 0.133, 0.03)
  const chain = [
    [-0.061, 0.515, 0.005],
    [-0.071, 0.49, 0.052],
    [-0.059, 0.451, 0.081],
    [0, 0.424, 0.094],
    [0.059, 0.451, 0.081],
    [0.071, 0.49, 0.052],
    [0.061, 0.515, 0.005],
  ]
  rope(ornaments, gold, chain, 0.0031)
  const line = new T.CatmullRomCurve3(chain.map((p) => new T.Vector3(...p)))
  for (let i = 1; i < 23; i++) {
    const p = line.getPoint(i / 23)
    const length = 0.003 + 0.007 * sin((i * PI) / 23)
    bead(ornaments, gold, p.x, p.y - length * 0.5, p.z + 0.001, 0.004, length, 0.0033)
    if (i % 2 === 0) bead(ornaments, pearl, p.x, p.y - length * 1.43, p.z + 0.004, 0.0035)
  }
  clasp(ornaments, 0, 0.418, 0.099, 0.012)
  bead(ornaments, pearl, 0, 0.395, 0.106, 0.005, 0.009, 0.005)
  // One continuous beaded sabai over Nan's left shoulder. Sections run
  // from its hanging border up the back and across the fitted front.
  const sashPath = [
    [0, 0.067, -0.446, -0.208, 0.123, 0.014],
    [0.2, 0.076, -0.247, -0.18, 0.122, 0.008],
    [0.4, 0.071, 0.05, -0.151, 0.122, 0.009],
    [0.49, 0.083, 0.289, -0.132, 0.112, 0.014],
    [0.54, 0.12, 0.425, -0.102, 0.095, 0.007],
    [0.577, 0.14, 0.489, -0.052, 0.075, -0.012],
    [0.607, 0.141, 0.505, -0.004, 0.074, -0.011],
    [0.639, 0.138, 0.493, 0.052, 0.074, -0.008],
    [0.678, 0.12, 0.446, 0.092, 0.079, 0.021],
    [0.729, 0.095, 0.396, 0.122, 0.086, 0.044],
    [0.79, 0.058, 0.324, 0.149, 0.083, 0.059],
    [0.845, 0.01, 0.281, 0.145, 0.073, 0.065],
    [0.9, -0.058, 0.249, 0.125, 0.055, 0.073],
    [0.95, -0.119, 0.233, 0.086, 0.034, 0.071],
    [1, -0.145, 0.222, 0.012, 0.01, 0.065],
  ]
  const sash = surface(torso, cloth, 26, 64, (u, v) => {
    const [, cx, cy, cz, w, slope] = sample(sashPath, v),
      q = 2 * u - 1
    const x = cx + w * q,
      y = cy + slope * q
    let z = cz + 0.0043 * sin(10 * PI * u + 0.72 * v)
    if (v < 0.565) z += 0.013 * q * q
    if (v > 0.66) {
      const [, rw, depth, mid] = sample(body, y)
      const lift = (y > 0.39 ? 0.087 : depth) * Math.sqrt(max(0, 1 - (x / rw) ** 2)) + mid
      z = max(z - 0.047 * q * q, lift + 0.009 + 0.004 * sin(10 * PI * u))
    }
    return [x, y, z, 0.502 + u * 0.496, 0.002 + v * 0.996]
  })
  // Tassels and woven trim use the same moving hem as the silk.
  const fringe = group(torso)
  for (let k = 0; k <= 26; k++) {
    const a = sash.geometry.attributes.position
    const x = a.getX(k),
      y = a.getY(k),
      z = a.getZ(k)
    const long = 0.033 + 0.019 * (k % 2)
    bead(fringe, gold, x, y - long * 0.45, z - 0.001, 0.0015, long * 0.55, 0.0015)
    bead(fringe, gold, x, y - long, z - 0.001, 0.0028, 0.004, 0.0028)
    if (k % 2 === 1) bead(fringe, pearl, x, y - long - 0.004, z - 0.001, 0.0021)
  }
  bundle(fringe)
  for (const edge of [0, 26]) {
    const a = sash.geometry.attributes.position,
      points = []
    for (let j = 36; j <= 63; j += 1) {
      const k = 27 * j + edge
      points.push([a.getX(k), a.getY(k) + 0.0008, a.getZ(k) + 0.0023])
    }
    rope(ornaments, gold, points, 0.00165)
  }
  clasp(ornaments, 0.109, 0.427, 0.118, 0.021)
  bundle(ornaments)

  // A front-pleated pha nung. Use a moving cross-section for each height of
  // the skirt so the hem follows the two legs instead of stretching a flat image.
  const hemRows = [
    [0, 0.176, 0.149, -0.003],
    [0.125, 0.172, 0.145, -0.004],
    [0.34, 0.161, 0.132, -0.004],
    [0.57, 0.165, 0.129, -0.002],
    [0.72, 0.181, 0.135, -0.009],
    [0.83, 0.188, 0.139, -0.012],
    [0.92, 0.172, 0.121, -0.006],
    [1, 0.143, 0.105, 0.001],
  ]
  const folds = []
  function skirtPanel(pleat) {
    const panel = surface(frame, cloth, pleat ? 24 : 74, 30, (u, v) => {
      const [, w, d, cz] = sample(hemRows, v),
        a = PI * (2 * u - 1),
        r = 1 + 0.021 * sin(13 * a + 0.3 * v) * (1 - v)
      let x = sin(a) * w * r,
        z = cz + cos(a) * d * r
      if (pleat) {
        x = (u - 0.5) * (0.152 - 0.034 * v)
        z = cz + d * Math.sqrt(1 - (x / w) ** 2) + (0.015 + 0.008 * cos(8 * PI * u)) * ease((1 - v) * 9)
      }
      const h = lerp(0.109, 1.006, v)
      folds.push({ x, y: h, z, v, side: x / w, forward: (z - cz) / d })
      return [x, h, z, pleat ? 0.194 + 0.111 * u : 0.002 + 0.494 * u, 0.003 + v * 0.994]
    })
    panel.frustumCulled = false
    return panel
  }
  const skirt = skirtPanel(false),
    front = skirtPanel(true)
  const limbs = []
  for (const s of [-1, 1]) {
    const arm = group(torso, s * 0.167, 0.421, 0.004),
      elbow = group(arm, 0, -0.277, 0)
    profile(arm, skin, [
      [-0.291, 0.032, 0.032, 0],
      [-0.268, 0.039, 0.038, 0],
      [-0.221, 0.041, 0.044, 0.002],
      [-0.154, 0.047, 0.049, 0.001],
      [-0.106, 0.049, 0.053, -0.001],
      [-0.054, 0.051, 0.057, -0.001],
      [-0.012, 0.05, 0.056, 0],
      [0.013, 0.043, 0.048, 0],
      [0.03, 0.032, 0.038, 0],
      [0.044, 0.015, 0.021, 0],
      [0.047, 0, 0, 0],
    ])
    oval(elbow, skin, 0, 0, 0, 0.039, 0.041, 0.039)
    profile(elbow, skin, [
      [-0.241, 0.024, 0.029, 0],
      [-0.219, 0.024, 0.03, 0],
      [-0.16, 0.027, 0.034, -0.002],
      [-0.086, 0.037, 0.042, -0.001],
      [-0.041, 0.04, 0.044, 0],
      [0, 0.036, 0.037, 0],
    ])
    const wrist = group(elbow, 0, -0.226, 0)
    for (const y of [0.005, 0.017, 0.031]) {
      const bangle = mesh(wrist, new T.TorusGeometry(0.033, 0.0048, 8, 30), gold, 0, y, 0)
      bangle.rotation.x = PI / 2
    }
    const hand = group(wrist)
    bead(hand, skin, 0, -0.044, 0, 0.021, 0.055, 0.037)
    bead(hand, skin, -s * 0.015, -0.049, 0.027, 0.012, 0.036, 0.012).rotation.x = -0.35
    for (let k = 0; k < 4; k++)
      bead(
        hand,
        skin,
        -s * 0.008,
        -0.099 + 0.005 * abs(k - 2),
        0.024 - k * 0.016,
        0.0085,
        0.044 - 0.005 * abs(k - 1),
        0.0085,
      ).rotation.z = -s * 0.19
    bundle(hand)
    const foot = group(frame, s * 0.073, 0, 0)
    profile(
      foot,
      skin,
      [
        [0.054, 0.032, 0.032, 0],
        [0.099, 0.036, 0.037, -0.003],
        [0.157, 0.034, 0.033, -0.005],
        [0.245, 0.047, 0.048, -0.016],
      ],
      12,
    )
    oval(foot, skin, 0, 0.063, 0.028, 0.04, 0.038, 0.079).rotation.x = 0.27
    oval(foot, sole, 0, 0.013, 0.053, 0.05, 0.012, 0.112)
    oval(foot, gold, 0, 0.035, 0.098, 0.048, 0.027, 0.07)
    oval(foot, satin, 0, 0.046, -0.019, 0.044, 0.044, 0.039)
    limbs.push({ s, arm, elbow, wrist, foot })
  }
  frame.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true
      o.receiveShadow = true
    }
  })
  const shadow = shade(root, 0, 0.01, 0.74, 0.59, 0.65)
  const sp = sash.geometry.attributes.position,
    rest = sp.array.slice()
  let phase = 0,
    still = false
  return {
    root,
    pose(time, dt, speed, sit) {
      const moving = clamp(speed / 2.8, 0, 1),
        run = clamp(speed / 6, 0, 1)
      phase += dt * (7 + run * 8) * moving
      const stride = cos(phase) * moving,
        drift = sin(phase) * moving
      const bounce = 0.016 * moving * abs(sin(phase))
      head.userData.animate(time, stride)
      const breathing = sin(time * 1.91)
      drops.forEach((p, i) => {
        p.rotation.x = 0.057 * sin(time * 3 + i * 0.37) + 0.17 * stride
        p.rotation.z = (i ? 1 : -1) * 0.065 + 0.04 * cos(time * 2.67) + drift * 0.09
      })
      frame.position.x = 0.012 * drift + 0.002 * sin(time * 1.12)
      frame.position.y = 0.003 - sit * 0.48
      torso.position.y = 0.87 + bounce + 0.002 * sin(time * 2.2)
      torso.rotation.z = -0.022 * drift + 0.006 * breathing
      torso.rotation.y = 0.095 * drift + 0.019 * sin(time * 1.18)
      torso.rotation.x = 0.08 * run + sit * 0.24
      head.rotation.y = 0.057 * sin(time * 1.21) + 0.041 * sin(time * 2.43) - torso.rotation.y * 0.86
      head.rotation.z = 0.026 * sin(time * 1.61)
      head.rotation.x = 0.018 * cos(time * 1.65) + 0.016 * sin(time * 3.2)
      for (const { s, arm, elbow, wrist, foot } of limbs) {
        const swing = s * stride,
          raise = max(0, -s * drift)
        arm.rotation.x = swing * (0.325 + 0.26 * run) + 0.078 - 0.64 * sit
        arm.rotation.z = s * (0.116 + 0.022 * cos(time * 2.2) + 0.04 * run)
        elbow.rotation.x = -0.22 - 0.52 * run - 0.83 * sit
        wrist.rotation.z = -s * 0.106
        foot.position.z = swing * (0.21 + 0.117 * run) + sit * 0.39
        foot.position.y = 0.077 * raise + sit * 0.42
        foot.rotation.x = 0.38 * raise
      }
      let k = 0
      const stationary = speed === 0 && sit === 0
      if (!stationary || !still)
        for (const panel of [skirt, front]) {
          const g = panel.geometry,
            pos = g.attributes.position
          for (let i = 0; i < pos.count; i++) {
            const { x, y, z, v, side, forward } = folds[k++],
              lo = (1 - v) ** 1.67
            const sweep = lo * stride * (0.22 + run * 0.12),
              reach = lo * abs(stride) * (0.143 + 0.14 * run)
            pos.setXYZ(
              i,
              x + 0.014 * lo * drift,
              y + bounce * v + 0.023 * lo * abs(stride) + sit * (1 - v) * 0.55,
              z + side * sweep + forward * reach + sit * (1 - v) * 0.46,
            )
          }
          pos.needsUpdate = true
          g.computeVertexNormals()
        }
      still = stationary
      const sway = 0.012 * sin(2.2 * time) + 0.042 * drift
      const trail = -0.014 * sin(1.96 * time) - run * 0.24 - 0.025 * moving
      fringe.position.set(sway, 0, trail)
      for (let i = 0; i < sp.count; i++) {
        const wave = ease((0.3 - rest[i * 3 + 1]) / 0.76)
        sp.setXYZ(i, rest[i * 3] + wave * sway, rest[i * 3 + 1], rest[i * 3 + 2] - wave * -trail)
      }
      sp.needsUpdate = true
      shadow.visible = sit < 0.2
    },
  }
}
