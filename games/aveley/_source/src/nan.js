import * as T from 'three'
import { nanHead, complexion } from './portraits.js'
import { group, add, box, oval, mesh, paint, surface, shade } from './mesh.js'
import { cos, sin, PI, sample, lerp } from './math.js'
export function character(face) {
  const root = new T.Group(),
    frame = group(root),
    torso = group(frame, 0, 0.87, 0)
  const skin = paint(complexion(3)),
    denim = paint(0x192436),
    jacket = paint(0xffb51b),
    white = paint(0xf6f3e5),
    trim = paint(0x171a22),
    gold = paint(0xffcd76, 0.34, 0.47)
  function shape(parent, m, stops) {
    const g = surface(parent, m, 26, stops.length * 3, (u, v) => {
      const [h, w, d, z] = sample(stops, lerp(stops[0][0], stops.at(-1)[0], v))
      return [sin(u * PI * 2) * w, h, z + cos(u * PI * 2) * d]
    })
    return g
  }
  const head = add(
    torso,
    nanHead(3, () => face),
    0,
    0.683,
    0.008,
  )
  head.scale.setScalar(0.255)
  oval(torso, skin, 0, 0.521, 0, 0.071, 0.122, 0.074)
  oval(torso, denim, 0, 0.009, -0.014, 0.177, 0.132, 0.125)
  shape(torso, jacket, [
    [-0.005, 0.169, 0.115, 0],
    [0.084, 0.16, 0.118, 0],
    [0.165, 0.145, 0.102, 0],
    [0.26, 0.164, 0.119, 0.01],
    [0.327, 0.183, 0.14, 0.018],
    [0.419, 0.201, 0.116, 0],
    [0.466, 0.193, 0.093, 0],
    [0.491, 0.089, 0.081, 0],
    [0.5, 0, 0, 0],
  ])
  for (const y of [0.015, 0.485]) {
    const r = y > 0.4 ? 0.099 : 0.167
    oval(torso, trim, 0, y, 0, r, 0.036, r * 0.76 + 0.011)
  }
  shape(torso, trim, [
    [0.014, 0.009, 0.006, 0.118],
    [0.18, 0.008, 0.005, 0.108],
    [0.325, 0.009, 0.006, 0.159],
    [0.421, 0.008, 0.006, 0.12],
    [0.491, 0.009, 0.006, 0.081],
  ])
  box(torso, gold, 0, 0.413, 0.136, 0.014, 0.045, 0.01, 0.004)
  const label = document.createElement('canvas')
  label.width = 256
  label.height = 116
  const ctx = label.getContext('2d')
  ctx.fillStyle = '#181c26'
  ctx.font = 'italic 94px Anton, sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText('NAN', 128, 101)
  const cloth = new T.CanvasTexture(label)
  cloth.colorSpace = T.SRGBColorSpace
  const patch = mesh(
    torso,
    new T.PlaneGeometry(0.225, 0.099),
    new T.MeshBasicMaterial({ map: cloth, transparent: true }),
    0,
    0.277,
    -0.117,
  )
  patch.rotation.y = PI
  const limbs = []
  for (const s of [-1, 1]) {
    const hip = group(frame, s * 0.091, 0.845, 0),
      knee = group(hip, 0, -0.395, 0)
    shape(hip, denim, [
      [-0.43, 0.05, 0.054, 0],
      [-0.39, 0.068, 0.07, 0],
      [-0.3, 0.076, 0.081, 0],
      [-0.135, 0.091, 0.103, -0.011],
      [0, 0.087, 0.107, -0.01],
      [0.055, 0.066, 0.071, 0],
    ])
    oval(hip, denim, 0, -0.392, 0, 0.068, 0.074, 0.072)
    shape(knee, denim, [
      [-0.36, 0.05, 0.052, 0],
      [-0.296, 0.048, 0.053, -0.003],
      [-0.154, 0.065, 0.073, -0.013],
      [-0.092, 0.066, 0.069, -0.009],
      [0, 0.062, 0.061, 0],
    ])
    const foot = group(knee, 0, -0.353, 0)
    box(foot, white, 0, -0.022, 0.043, 0.118, 0.108, 0.231, 0.048)
    box(foot, white, 0, -0.068, 0.051, 0.126, 0.045, 0.248, 0.023)
    box(foot, trim, 0, -0.017, -0.066, 0.078, 0.027, 0.018, 0.008)
    const arm = group(torso, s * 0.196, 0.417, 0),
      elbow = group(arm, 0, -0.281, 0)
    oval(arm, jacket, 0, 0, 0, 0.069, 0.072, 0.081)
    shape(arm, jacket, [
      [-0.296, 0.055, 0.057, 0],
      [-0.228, 0.056, 0.066, 0],
      [-0.077, 0.072, 0.078, 0],
      [0, 0.068, 0.079, 0],
    ])
    oval(elbow, jacket, 0, 0, 0, 0.057, 0.062, 0.058)
    shape(elbow, jacket, [
      [-0.244, 0.04, 0.044, 0],
      [-0.19, 0.053, 0.054, 0],
      [-0.154, 0.05, 0.052, 0],
      [-0.082, 0.06, 0.069, 0],
      [0, 0.055, 0.056, 0],
    ])
    oval(elbow, trim, 0, -0.234, 0, 0.044, 0.037, 0.047)
    oval(elbow, skin, 0, -0.303, 0.004, 0.034, 0.07, 0.046)
    oval(elbow, skin, -s * 0.016, -0.292, 0.042, 0.02, 0.043, 0.017)
    for (const h of [-0.162, -0.131]) box(arm, trim, s * 0.066, h, 0, 0.011, 0.018, 0.088, 0.005)
    arm.rotation.z = s * 0.125
    limbs.push({ s, arm, elbow, hip, knee, foot })
  }
  frame.traverse((o) => {
    if (o.isMesh) o.castShadow = true
  })
  const shadow = shade(root, 0, 0.01, 0.87, 0.74, 0.66)
  let phase = 0
  return {
    root,
    pose(time, dt, speed, sit) {
      const moving = Math.min(speed / 2.8, 1),
        run = Math.min(speed / 6, 1)
      phase += dt * (6 + run * 7) * moving
      frame.position.y = 0.012 + 0.031 * moving * absSin(phase) - sit * 0.48
      torso.rotation.y = 0.11 * sin(phase) * moving
      torso.rotation.x = run * 0.18 + sit * 0.21
      head.rotation.z = 0.028 * sin(time * 1.61)
      head.rotation.y = 0.087 * sin(time * 1.21) - torso.rotation.y
      head.position.y = 0.683 + sin(time * 2.4) * 0.003
      shadow.visible = sit < 0.2
      for (const { s, arm, elbow, hip, knee, foot } of limbs) {
        const step = s * cos(phase) * moving,
          bend = Math.max(0, -s * sin(phase)) * moving
        arm.rotation.x = step * (0.49 + run * 0.31) - 0.052 - 0.65 * sit
        elbow.rotation.x = -0.14 - run * 0.93 - sit * 0.8
        hip.rotation.x = -step * (0.53 + 0.24 * run) - bend * 0.27 - sit * 1.45
        knee.rotation.x = 0.06 + bend * (0.82 + 0.55 * run) + sit * 1.14
        foot.rotation.x = -0.05 + bend * 0.35
      }
    },
  }
}
const absSin = (x) => Math.abs(Math.sin(x))
