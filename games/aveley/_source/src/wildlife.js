import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { sin, cos, PI } from './math.js'

// A black swan family follows the near bank. Each bird and its wake share
// the same geometry with the others and disappear beyond the reserve.
export function swans(scene, bank) {
  const parts = []
  function piece(g, color) {
    const c = new T.Color(color),
      attr = g.attributes.position
    const rgb = new T.BufferAttribute(new Float32Array(attr.count * 3), 3)
    for (let i = 0; i < attr.count; i++) rgb.setXYZ(i, c.r, c.g, c.b)
    g.setAttribute('color', rgb)
    parts.push(g)
  }
  function oval(x, y, z, w, h, d, color, tilt = 0) {
    piece(new T.SphereGeometry(1, 14, 10).scale(w, h, d).rotateZ(tilt).translate(x, y, z), color)
  }
  oval(0, 0.035, 0, 0.45, 0.202, 0.219, 0x24212a)
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++)
      oval(
        -0.078 * i - 0.037,
        0.127 + 0.029 * i,
        0.126 * side,
        0.268 - i * 0.022,
        0.095,
        0.063,
        0x363439,
        -0.1 - i * 0.112,
      )
    oval(-0.245, 0.14, side * 0.152, 0.108, 0.032, 0.038, 0xe8e6dc, -0.28)
  }
  const path = new T.CatmullRomCurve3(
    [
      [0.22, 0.102],
      [0.341, 0.204],
      [0.329, 0.437],
      [0.265, 0.598],
      [0.31, 0.76],
      [0.421, 0.813],
    ].map(([x, y]) => new T.Vector3(x, y, 0)),
  )
  piece(new T.TubeGeometry(path, 22, 0.057, 9), 0x201f26)
  oval(0.436, 0.809, 0, 0.105, 0.079, 0.076, 0x18181e)
  oval(0.57, 0.773, 0, 0.104, 0.032, 0.043, 0xd43a25, -0.23)
  oval(0.624, 0.76, 0, 0.019, 0.03, 0.041, 0xffdcc6, -0.23)
  for (const side of [-1, 1]) oval(0.477, 0.832, 0.067 * side, 0.012, 0.012, 0.008, 0xb55b34)
  const geometry = mergeGeometries(parts)
  const mat = new T.MeshLambertMaterial({ vertexColors: true })
  const ripple = new T.RingGeometry(0.968, 1, 48).rotateX(-PI / 2)
  const sheen = new T.MeshBasicMaterial({
    color: 0xe6f4ef,
    transparent: true,
    opacity: 0.37,
    depthWrite: false,
  })
  const family = new T.Group()
  scene.add(family)
  const birds = [
    [-0.5, 0, 1],
    [-3, 1.75, 0.92],
    [-2, 0.4, 0.55],
  ].map(([x, z, s]) => {
    const bird = new T.Mesh(geometry, mat)
    bird.scale.setScalar(s)
    const wake = new T.Mesh(ripple, sheen)
    wake.position.set(-0.17, 0, 0)
    bird.add(wake)
    family.add(bird)
    return { bird, wake, x, z }
  })
  return (t, x, z) => {
    family.visible = Math.abs(bank - z) < 72 && Math.abs(x + 34) < 109
    if (!family.visible) return
    const a = 0.098 * t
    family.position.set(-33 + 17 * sin(a), 0.004, bank + 6.91 + 2.41 * cos(a))
    family.rotation.y = Math.atan2(2.41 * sin(a), 17 * cos(a))
    birds.forEach(({ bird, wake, x, z }, i) => {
      bird.position.set(x + 0.18 * sin(t * 0.5 + i), 0.009 * cos(t * 2 + i), z + 0.15 * sin(t * 0.75 + i))
      bird.rotation.y = 0.118 * sin(0.76 * t + i)
      const d = 1 + 0.128 * sin(t * 2 + i)
      wake.scale.set(d * 0.74, 1, d * 0.36)
    })
  }
}
