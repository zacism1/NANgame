import * as T from 'three'
import { paint, group, box, mesh, oval, surface, shade } from './mesh.js'
import { PI, abs, cos, sin, max, min, lerp, sample, clamp } from './math.js'

// Metres in model space, -Z towards the grille. Sections follow the three
// orthographic views in gt.webp. X in the side photograph runs tail to nose.
const Z = (x) => (770 - x) * 0.00332,
  Y = (y) => (470 - y) * 0.00312
const project = (x, y, z, u, v) => [x, y, z, u / 1536, 1 - v / 1024]
const flank = [
  [47, 0.78, 160],
  [88, 0.858, 146],
  [141, 0.9, 146],
  [235, 0.939, 145],
  [352, 0.958, 144],
  [435, 0.95, 145],
  [515, 0.931, 148],
  [606, 0.917, 150],
  [730, 0.909, 151],
  [920, 0.915, 153],
  [1068, 0.933, 155],
  [1150, 0.945, 156],
  [1250, 0.95, 160],
  [1325, 0.932, 165],
  [1400, 0.891, 181],
  [1476, 0.818, 211],
]
const upper = [
  [122, 145, 0.66],
  [168, 140, 0.673],
  [240, 118, 0.673],
  [334, 90, 0.674],
  [407, 70, 0.673],
  [483, 50, 0.67],
  [560, 35, 0.659],
  [625, 25, 0.643],
  [687, 20, 0.636],
  [742, 21, 0.636],
  [792, 28, 0.646],
  [830, 40, 0.662],
  [880, 64, 0.67],
  [955, 104, 0.688],
  [1035, 153, 0.725],
  [1110, 151, 0.74],
  [1240, 157, 0.74],
  [1325, 163, 0.727],
  [1400, 181, 0.707],
  [1476, 211, 0.67],
]
export function mustang(tex, env) {
  const root = new T.Group(),
    body = group(root)
  const coated = (color, map, metalness, reflection) =>
    new T.MeshPhysicalMaterial({
      color,
      map,
      metalness,
      roughness: 0.26,
      envMap: env,
      envMapIntensity: reflection,
      clearcoat: 0.88,
      clearcoatRoughness: 0.13,
      side: T.DoubleSide,
    })
  const photo = coated(0xffffff, tex, 0.16, 0.49),
    blue = coated(0x0647a9, null, 0.53, 1.05)
  const glass = coated(0x0b1728, null, 0.58, 0.64),
    black = paint(0x11151c, 0.45),
    rubber = paint(0x141518, 0.91),
    silver = paint(0xb8c3ca, 0.26, 0.55)
  const wheelMat = new T.MeshStandardMaterial({
    map: tex,
    roughness: 0.42,
    envMap: env,
    envMapIntensity: 0.31,
    side: T.DoubleSide,
  })
  const driver = group(body, 0.897, 0.5, Z(1014)),
    left = group(body, -0.897, 0.5, Z(1014)),
    wheels = []
  function mountDoor(part, s) {
    const door = s === 1 ? driver : left
    door.add(part)
    part.position.sub(door.position)
  }
  const chin = paint(0x0b0f15)
  box(body, chin, 0, 0.216, 0, 1.56, 0.15, 4.37, 0.07)
  box(body, black, 0, 0.486, 0.01, 1.58, 0.47, 4.28, 0.12)
  // Wheel arches are openings in the body, with recessed black liners.
  function bottom(x) {
    const r = min(abs(x - 369), abs(x - 1245))
    return r > 137 ? 402 : 350 - Math.sqrt(max(0, 137 ** 2 - r ** 2)) * 0.92
  }
  const edges = [
    [0, -0.079],
    [0.06, -0.043],
    [0.12, -0.022],
    [0.177, -0.006],
    [0.216, 0],
    [0.24, -0.006],
    [0.31, -0.016],
    [0.5, -0.027],
    [0.68, -0.042],
    [0.742, -0.046],
    [0.79, -0.039],
    [0.9, -0.053],
    [0.96, -0.076],
    [1, -0.082],
  ]
  // End panels curve both horizontally and vertically. UVs preserve the
  // three-bar lamps, recessed plate surround, lower grille and pony.
  const ends = [
    [
      [0, 0.758, 0.008],
      [0.13, 0.869, -0.019],
      [0.21, 0.921, -0.055],
      [0.37, 0.937, -0.019],
      [0.49, 0.947, 0.039],
      [0.68, 0.951, 0.02],
      [0.8, 0.943, 0.032],
      [0.935, 0.914, 0.026],
      [1, 0.888, 0.043],
    ],
    [
      [0, 0.724, -0.056],
      [0.068, 0.825, -0.009],
      [0.16, 0.879, -0.035],
      [0.32, 0.923, -0.08],
      [0.4, 0.939, 0.03],
      [0.55, 0.947, 0.057],
      [0.68, 0.939, 0.016],
      [0.768, 0.927, 0.058],
      [0.84, 0.916, 0.022],
      [1, 0.882, -0.04],
    ],
  ]
  function endPoint(back, r, v) {
    const [, w, bulge] = sample(ends[+back], v),
      s = back ? 1 : -1
    const x = w * r,
      corner = abs(r) ** 5
    const y = lerp(back ? 1.027 : 0.867, back ? 0.184 : 0.154, v) - 0.034 * r * r * (1 - v)
    const z = s * ((back ? 2.4 : 2.39) + bulge - corner * (back ? 0.121 : 0.125))
    const u = (back ? 1142 : 397) + (back ? 1 : -1) * x * (back ? 332 : 329)
    return project(x, y, z, u, lerp(back ? 627 : 683, back ? 912 : 920, v) + 9 * r * r * (1 - v))
  }
  function sidePt(s, x, v) {
    const [, w, t] = sample(flank, x),
      low = bottom(x)
    const y = lerp(t, low, v),
      a = (y - t) / (402 - t),
      arch = clamp((400 - low) / 91, 0, 1)
    const dx = sample(edges, a)[1] * (1 - arch * v) + arch * v * 0.008
    const u =
      x < 100
        ? x +
          max(0, 1 - (x - 47) / 53) *
            sample(
              [
                [140, 41],
                [165, 31],
                [195, 49],
                [237, 1],
                [310, 1],
                [340, 11],
                [400, 40],
              ],
              y,
            )[1]
        : x
    // Converge on the corresponding bumper row at either end. Keeping the
    // same vertex positions on both sides of the UV seam closes the corners.
    const edge = x < 165 ? clamp((165 - x) / 118, 0, 1) : clamp((x - 1360) / 116, 0, 1)
    const [ex, ey, ez] = endPoint(x < 165, s, v)
    return project(
      lerp(s * (w + dx), ex, edge ** 2),
      lerp(Y(y), ey, edge ** 2),
      lerp(Z(x), ez, edge ** 2),
      u,
      y,
    )
  }
  for (const s of [-1, 1]) {
    for (const [lo, hi] of [
      [47, 578],
      [578, 1014],
      [1014, 1476],
    ]) {
      const panel = surface(
        body,
        photo,
        Math.ceil((hi - lo) / 3.5),
        48,
        (u, v) => sidePt(s, lerp(lo, hi, u), v),
        s > 0,
      )
      if (lo === 578) mountDoor(panel, s)
    }
    box(body, chin, s * 0.853, 0.19, 0, 0.1, 0.065, 1.98, 0.025)
    for (const p of [369, 1245]) {
      surface(body, black, 50, 1, (u, v) => {
        const x = p + 137 * cos(u * PI),
          pt = sidePt(s, x, 1)
        return [pt[0] - s * 0.34 * v, pt[1], pt[2]]
      }).material.side = T.DoubleSide
      const hub = group(root, s * 0.803, 0.378, Z(p)),
        rotor = group(hub)
      wheels.push({ hub, rotor, front: p > 700 })
      const tyre = mesh(rotor, new T.CylinderGeometry(0.374, 0.374, 0.24, 56), rubber)
      tyre.rotation.z = PI / 2
      for (const offset of [-0.092, -0.04, 0.04, 0.092]) {
        const ring = mesh(rotor, new T.TorusGeometry(0.367, 0.012, 6, 56), rubber, offset)
        ring.rotation.y = PI / 2
      }
      // The tread, machined edges and split spokes rotate together.
      surface(rotor, wheelMat, 64, 7, (u, v) => {
        const a = u * 2 * PI,
          r = 0.377 * v
        return project(
          s * (0.126 + 0.012 * sin(v * PI)),
          r * sin(a),
          -r * cos(a),
          1245 + 114 * v * cos(a),
          348 - 114 * v * sin(a),
        )
      })
      const lip = mesh(rotor, new T.TorusGeometry(0.301, 0.004, 5, 54), silver, s * 0.137)
      lip.rotation.y = PI / 2
    }
    // Sloping quarter glass and B pillars. The right section hinges at the A pillar.
    for (const [a, b] of [
      [122, 579],
      [579, 1014],
      [1014, 1035],
    ]) {
      const pane = surface(
        body,
        photo,
        48,
        12,
        (u, v) => {
          const x = lerp(a, b, u),
            [, t, w] = sample(upper, x),
            [, sw, belt] = sample(flank, x)
          const h = t + min(10, max(0, belt - t) * 0.42)
          const pt = roof(x, s),
            edge = sidePt(s, x, 0)
          return project(
            lerp(pt[0], edge[0], v ** 0.87),
            lerp(pt[1], edge[1], v),
            lerp(pt[2], edge[2], v),
            x,
            lerp(h, belt, v),
          )
        },
        s > 0,
      )
      if (a === 579) mountDoor(pane, s)
    }
    const mirror = group(body, s * 0.867, 0.941, Z(910))
    box(mirror, black, s * 0.062, 0, 0, 0.18, 0.045, 0.096, 0.02)
    oval(mirror, blue, s * 0.135, 0.061, -0.012, 0.113, 0.069, 0.085)
    oval(mirror, black, s * 0.135, 0.054, 0.026, 0.115, 0.064, 0.057)
    oval(mirror, silver, s * 0.135, 0.06, 0.06, 0.098, 0.046, 0.025)
    mountDoor(mirror, s)
  }
  // Compound curvature of the deck, backlight, roof, windscreen and bonnet.
  function roof(x, r) {
    const [, t, w] = sample(upper, x),
      [, sw, belt] = sample(flank, x)
    const hood = x >= 1035,
      edge = hood ? sw - 0.079 : w
    const ridge = hood
      ? Math.exp(-(((abs(r) - 0.53) / 0.066) ** 2)) * min(1, (x - 1035) / 48, (1476 - x) / 100) * 0.026
      : 0
    const drop = hood ? Y(t) - Y(belt) : min(0.031, max(0, belt - t) * 0.0013)
    const y = Y(t) + ridge - drop * r * r
    const tip = clamp((x - 1360) / 116, 0, 1) ** 2
    const [ex, ey, ez] = endPoint(false, r, 0)
    return [lerp(edge * r, ex, tip), lerp(y, ey, tip), lerp(Z(x), ez, tip)]
  }
  for (const [a, b, mat, span] of [
    [122, 228, blue, 1],
    [228, 497, glass, 0.89],
    [497, 828, blue, 1],
    [828, 1035, glass, 0.967],
    [1035, 1476, blue, 1],
  ]) {
    for (const [l, r, m] of [
      [-span, span, mat],
      ...(span < 1
        ? [
            [-1, -span, blue],
            [span, 1, blue],
          ]
        : []),
    ]) {
      surface(body, m, 36, 36, (u, v) => roof(lerp(a, b, u), lerp(l, r, v)), true)
    }
  }
  const taillight = new T.MeshBasicMaterial({
    color: 0xff2115,
    transparent: true,
    opacity: 0.06,
    side: T.DoubleSide,
  })
  for (const back of [true, false]) {
    surface(body, photo, 64, 48, (u, v) => endPoint(back, 2 * u - 1, v), !back)
  }
  // Blend the short boot lid into the rear wings and glass.
  surface(body, blue, 64, 24, (u, v) => {
    const r = 2 * u - 1,
      tail = endPoint(true, r, 0),
      top = roof(122, r)
    const side = sidePt(r < 0 ? -1 : 1, 47 + 75 * v, 0),
      a = abs(r) ** 6
    return [
      lerp(lerp(tail[0], top[0], v), side[0] * abs(r), a),
      lerp(lerp(tail[1], top[1], v) + 0.009 * sin(PI * v), side[1], a),
      lerp(lerp(tail[2], top[2], v), side[2], a),
    ]
  })
  const defrost = new T.LineBasicMaterial({ transparent: true, color: 0x8d8279, opacity: 0.24 })
  const lines = []
  for (let i = 0; i < 13; i++) {
    const x = 259 + i * 17.7
    for (let k = 0; k < 18; k++)
      for (const r of [k, k + 1]) {
        const p = roof(x, (r - 9) * 0.088)
        lines.push(p[0], p[1] + 0.002, p[2] + 0.002)
      }
  }
  const wires = new T.BufferGeometry()
  wires.setAttribute('position', new T.Float32BufferAttribute(lines, 3))
  body.add(new T.LineSegments(wires, defrost))
  for (const s of [-1, 1]) {
    for (const r of [0.566, 0.688, 0.81]) {
      surface(body, taillight, 4, 12, (u, v) => {
        const p = endPoint(true, s * (r + (u - 0.5) * 0.063), 0.137 + v * 0.186)
        return [p[0], p[1], p[2] + 0.008]
      })
    }
    const pipe = mesh(
      body,
      new T.CylinderGeometry(0.065, 0.066, 0.29, 32, 1, true),
      silver,
      s * 0.647,
      0.241,
      2.257,
    )
    pipe.rotation.x = PI / 2
    const tail = mesh(body, new T.TorusGeometry(0.061, 0.007, 10, 30), silver, s * 0.647, 0.241, 2.403)
    mesh(body, new T.CircleGeometry(0.058, 32), black, s * 0.647, 0.241, tail.position.z - 0.001)
    box(body, black, s * 0.411, 0.817, 0.35, 0.47, 0.64, 0.19, 0.085)
    box(body, black, s * 0.411, 1.105, 0.368, 0.24, 0.19, 0.126, 0.055)
  }
  box(body, taillight, 0, 1.327, Z(483), 0.44, 0.018, 0.028, 0.008)
  oval(body, blue, 0, 1.38, Z(556), 0.042, 0.034, 0.096)
  // Raised plates cover the stamped recess and sit clear of the curved bumpers.
  const plate = document.createElement('canvas')
  plate.width = 768
  plate.height = 240
  const ctx = plate.getContext('2d')
  ctx.fillStyle = '#f8f7ed'
  ctx.fillRect(0, 0, 768, 240)
  ctx.strokeStyle = ctx.fillStyle = '#09214b'
  ctx.lineWidth = 9
  ctx.strokeRect(10, 10, 748, 220)
  ctx.textAlign = 'center'
  ctx.font = 'bold 32px Arial'
  ctx.fillText('W E S T E R N   A U S T R A L I A', 384, 51)
  ctx.font = '900 190px Arial, sans-serif'
  ctx.fillText('SAYSUDA', 384, 204, 686)
  for (const x of [81, 687]) {
    ctx.beginPath()
    ctx.arc(x, 41, 10, 0, PI * 2)
    ctx.fill()
  }
  const registration = new T.CanvasTexture(plate)
  registration.colorSpace = T.SRGBColorSpace
  registration.anisotropy = 8
  const face = new T.MeshLambertMaterial({ map: registration })
  const panel = new T.PlaneGeometry(0.524, 0.164)
  for (const s of [1, -1]) {
    const mount = group(body, 0, s === 1 ? 0.564 : 0.332, s === 1 ? 2.46 : -2.431)
    mount.rotation.y = s === 1 ? 0 : PI
    box(mount, black, 0, 0, -0.009, 0.543, 0.181, 0.044, 0.01)
    mesh(mount, panel, face, 0, 0, 0.014).name = 'SAYSUDA'
  }
  root.traverse((o) => {
    if (o.isMesh) o.castShadow = true
  })
  shade(root, 0, 0, 3.12, 6.55, 0.91)
  shade(root, 0, 0, 2.52, 5.7, 0.94)
  return {
    root,
    door: driver,
    left,
    update(dist, steer, braking, roll) {
      for (const { hub, rotor, front } of wheels) {
        rotor.rotation.x -= dist / 0.377
        if (front) hub.rotation.y = -steer
      }
      taillight.opacity = braking ? 0.91 : 0.085
      body.rotation.z = roll
    },
  }
}
