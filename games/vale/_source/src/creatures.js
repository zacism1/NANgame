import * as T from 'three'
import { group, box, oval, cylinder, character } from './models.js'
import { sin, cos, PI } from './land.js'
export function explorer() {
  const hero = character(0)
  const b = hero.body
  box(b, 0x683619, 0, 1.1, -0.31, 0.57, 0.65, 0.28, 0.08)
  box(b, 0x95502b, 0, 1.24, -0.445, 0.59, 0.26, 0.06, 0.05)
  box(b, 0x412516, 0, 0.92, -0.46, 0.4, 0.18, 0.065, 0.02)
  for (const s of [-1, 1]) {
    box(b, 0x4a2717, s * 0.185, 1.1, -0.48, 0.056, 0.57, 0.034)
    box(b, 0xe9ae44, s * 0.185, 1.12, -0.501, 0.079, 0.089, 0.02)
    box(b, 0x512813, s * 0.242, 1.23, 0.11, 0.069, 0.35, 0.23, 0.024)
    cylinder(b, 0x174e49, s * 0.245, 1.49, -0.34, 0.147, 0.147, 0.048).rotation.z = PI / 2
  }
  cylinder(b, 0x168781, 0, 1.49, -0.34, 0.138, 0.138, 0.74).rotation.z = PI / 2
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
    oval(body, coat, 0, 0, 0, 0.38, 0.39, 0.75)
    oval(body, coat, 0, 0.1, 0.62, 0.325, 0.329, 0.34)
    oval(body, cat ? 0xffecd0 : 0xd78664, 0, 0.045, 0.88, 0.204, 0.14, 0.18)
    oval(body, black, 0, 0.106, 1, 0.113, 0.064, 0.06)
    for (const s of [-1, 1]) {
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
