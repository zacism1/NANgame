import * as T from 'three'
import { character } from './wardrobe.js'
import { group, box, oval, cylinder, loadTex, mesh } from './models.js'
import { sin, cos, PI } from './land.js'
export function explorer() {
  const hero = character(0)
  const b = hero.body
  const hide = new T.MeshStandardMaterial({ map: loadTex('silk'), roughness: 0.78 })
  // The rear of the pack is always close to the camera. Use the embossed hide swatch.
  function satchel(y, z, w, h, d, r) {
    const shape = box(b, hide, 0, y, z, w, h, d, r)
    shape.geometry = shape.geometry.clone()
    const uv = shape.geometry.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.506 + uv.getX(i) * 0.488, 0.006 + uv.getY(i) * 0.488)
  }
  satchel(1.1, -0.31, 0.59, 0.65, 0.297, 0.096)
  satchel(1.24, -0.445, 0.575, 0.275, 0.062, 0.03)
  box(b, 0x412516, 0, 0.92, -0.46, 0.4, 0.18, 0.065, 0.02)
  for (const s of [-1, 1]) {
    box(b, 0x4a2717, s * 0.185, 1.1, -0.48, 0.056, 0.57, 0.034)
    box(b, 0xe9ae44, s * 0.185, 1.12, -0.501, 0.079, 0.089, 0.02)
    box(b, 0x512813, s * 0.242, 1.23, 0.11, 0.069, 0.35, 0.23, 0.024)
    cylinder(b, 0x174e49, s * 0.245, 1.49, -0.34, 0.147, 0.147, 0.048).rotation.z = PI / 2
  }
  cylinder(b, 0x168781, 0, 1.49, -0.34, 0.138, 0.138, 0.74).rotation.z = PI / 2
  // Wrap a matching camp textile around the bedroll between the leather bands.
  const roll = new T.CylinderGeometry(0.14, 0.14, 0.425, 24, 1, true)
  const uv = roll.attributes.uv
  for (let i = 0; i < uv.count; i++)
    uv.setXY(
      i,
      0.01 + 0.48 * uv.getY(i),
      0.512 + 0.477 * Math.min(1, Math.max(0, (uv.getX(i) - 0.5) * 2 + 0.5)),
    )
  const textile = mesh(
    b,
    roll,
    new T.MeshStandardMaterial({ map: loadTex('regalia'), roughness: 0.88 }),
    0,
    1.49,
    -0.34,
  )
  textile.rotation.z = PI / 2
  // Leather side pouches, rolled map, piping, brass corner plates and compass.
  const brass = 0xe4ae56,
    leather = 0x512918
  for (const d of [-1, 1]) {
    box(b, leather, d * 0.309, 1, -0.319, 0.145, 0.304, 0.23, 0.041)
    box(b, 0xa45b2b, d * 0.312, 1.065, -0.415, 0.136, 0.13, 0.058, 0.024)
    oval(b, brass, d * 0.31, 1.049, -0.45, 0.022, 0.022, 0.016)
    for (const h of [0.855, 1.32]) {
      box(b, brass, d * 0.189, h, -0.506, 0.07, 0.014, 0.016)
      oval(b, 0xfad57d, d * 0.19, h - 0.046, -0.498, 0.009, 0.01, 0.014)
    }
    for (const j of [-1, 1]) box(b, 0xffd68c, d * 0.185 + 0.035 * j, 1.115, -0.516, 0.012, 0.099, 0.015)
    for (let i = 0; i < 4; i++)
      cylinder(
        b,
        i % 2 ? 0x0a514f : 0x33938a,
        d * (0.37 + i * 0.004),
        1.49,
        -0.34,
        0.127 - i * 0.03,
        0.127 - i * 0.03,
        0.012,
      ).rotation.z = PI / 2
    cylinder(b, brass, d * 0.267, 1.49, -0.34, 0.151, 0.151, 0.012).rotation.z = PI / 2
    oval(b, leather, d * 0.25, 1.34, -0.12, 0.092, 0.069, 0.179)
    box(b, 0xc47c39, d * 0.258, 0.819, -0.045, 0.146, 0.138, 0.201, 0.025)
    box(b, brass, d * 0.279, 0.82, -0.148, 0.067, 0.045, 0.025)
  }
  cylinder(b, 0xe6c997, -0.337, 1.192, -0.286, 0.058, 0.061, 0.362).rotation.z = 0.18
  cylinder(b, brass, -0.347, 1.292, -0.286, 0.064, 0.064, 0.028).rotation.z = 0.18
  for (let i = -6; i <= 6; i++) box(b, 0xefcd92, i * 0.035, 1.17, -0.476, 0.021, 0.006, 0.008)
  cylinder(b, brass, 0, 1.196, -0.491, 0.094, 0.094, 0.025, 24).rotation.x = PI / 2
  cylinder(b, 0x103a40, 0, 1.196, -0.508, 0.076, 0.076, 0.018, 24).rotation.x = PI / 2
  for (let i = 0; i < 4; i++)
    box(b, 0xffc96a, 0, 1.196, -0.52, 0.016, 0.14, 0.01).rotation.z = (i * PI) / 4
  oval(b, 0x5ce5ce, 0, 1.196, -0.533, 0.033, 0.033, 0.019)
  return hero
}
export function animal(type) {
  const root = new T.Group(),
    body = group(root, 0, 0.62, 0),
    legs = []
  const bird = type === 2,
    cat = type === 1
  const coat = [0x92401f, 0xec9222, 0xe43819][type],
    black = 0x231820
  if (bird) {
    oval(body, coat, 0, 0, 0, 0.22, 0.22, 0.41)
    oval(body, 0xff5618, 0, 0.2, 0.26, 0.19, 0.21, 0.2)
    oval(body, 0xffbc13, 0, 0.19, 0.455, 0.108, 0.114, 0.105)
    oval(body, 0xffc93d, 0, -0.055, 0.14, 0.202, 0.203, 0.185)
    for (let s of [-1, 1]) {
      const wing = group(body, s * 0.136, 0, 0)
      legs.push(wing)
      for (let i = 0; i < 6; i++) {
        oval(
          wing,
          [coat, coat, 0xfcbc00, 0x009cd7, 0x0765cf, 0x1849aa][i],
          s * (0.08 + i * 0.132),
          0,
          -i * 0.061,
          0.155,
          0.07,
          0.28 - i * 0.023,
        )
      }
      oval(body, black, s * 0.149, 0.26, 0.348, 0.042, 0.045, 0.041)
      oval(body, 0x174fc9, s * 0.058, 0, -0.46, 0.069, 0.085, 0.4)
    }
  } else {
    oval(body, coat, 0, 0, 0, 0.385, 0.39, 0.75)
    oval(body, cat ? 0xe3aa60 : 0x713b22, 0, 0.085, 0.28, 0.386, 0.405, 0.46)
    if (!cat) {
      for (let i = 0; i < 12; i++) {
        const z = -0.43 + i * 0.08
        oval(
          body,
          i % 2 ? 0x48261d : 0x592716,
          0,
          0.335 + 0.12 * sin((i + 1) * 0.21),
          z,
          0.065,
          0.102,
          0.112,
        ).rotation.x = -0.57
      }
    }
    oval(body, coat, 0, 0.1, 0.62, 0.325, 0.329, 0.34)
    oval(body, cat ? 0xffecd0 : 0xd78664, 0, 0.045, 0.88, 0.204, 0.14, 0.18)
    oval(body, black, 0, 0.106, 1, 0.113, 0.064, 0.06)
    for (const s of [-1, 1]) {
      oval(body, cat ? 0xffd484 : 0xea9671, s * 0.24, 0.388, 0.641, 0.062, 0.11, 0.045).rotation.z =
        -s * 0.36
      oval(body, 0xfffae7, s * 0.193, 0.231, 0.905, 0.014, 0.017, 0.011)
      oval(body, black, s * 0.092, 0.079, 1.034, 0.037, 0.044, 0.021)
      if (cat) {
        for (let i = 0; i < 10; i++) {
          const z = (i - 4.5) * 0.111
          const u = s * 0.22
          const v = 0.39 * Math.sqrt(1 - (u / 0.38) ** 2 - (z / 0.75) ** 2)
          oval(body, 0x422511, u, v, z, 0.052, 0.047, 0.053)
        }
      }
      oval(body, black, s * 0.178, 0.216, 0.865, 0.045, 0.054, 0.047)
      oval(body, coat, s * 0.226, 0.377, 0.579, 0.09, 0.158, 0.09).rotation.z = -s * 0.36
      if (!cat) oval(body, 0xfff4de, s * 0.168, 0.04, 0.965, 0.041, 0.144, 0.044).rotation.z = -s * 0.42
      else
        for (let i = 0; i < 9; i++)
          oval(body, black, s * 0.312, 0.18 * (i % 2), 0.36 - i * 0.095, 0.061, 0.066, 0.055)
      for (const z of [-0.41, 0.39]) {
        const leg = group(body, s * 0.205, -0.06, z)
        legs.push(leg)
        cylinder(leg, coat, 0, -0.26, 0, 0.138, 0.09, 0.5)
        oval(leg, black, 0, -0.477, 0.04, 0.113, 0.096, 0.155)
      }
    }
    const tail = group(body, 0, 0.06, -0.61)
    tail.rotation.x = 0.58
    oval(tail, coat, 0, 0, -0.24, 0.066, 0.079, cat ? 0.51 : 0.23)
    if (cat) oval(tail, black, 0, 0, -0.7, 0.07, 0.086, 0.117)
  }
  return { root, body, legs }
}
