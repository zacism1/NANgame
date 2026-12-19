import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
const sphere = new T.SphereGeometry(1, 22, 16),
  cube = new T.BoxGeometry()
export const paint = (color, roughness = 0.7, metalness = 0) =>
  new T.MeshStandardMaterial({ color, roughness, metalness })
export function add(parent, obj, x = 0, y = 0, z = 0) {
  parent.add(obj)
  obj.position.set(x, y, z)
  return obj
}
export const group = (p, ...pos) => add(p, new T.Group(), ...pos)
export const mesh = (p, g, m, ...pos) => add(p, new T.Mesh(g, m), ...pos)
export function oval(p, m, x, y, z, w, h, d) {
  const o = mesh(p, sphere, m, x, y, z)
  o.scale.set(w, h, d)
  return o
}
export function box(p, m, x, y, z, w, h, d, r) {
  if (r) return mesh(p, new RoundedBoxGeometry(w, h, d, 2, r), m, x, y, z)
  const o = mesh(p, cube, m, x, y, z)
  o.scale.set(w, h, d)
  return o
}
// Sample a parametric surface. Last two components are optional atlas UVs.
export function surface(parent, m, w, h, point, flip = false) {
  const a = [],
    uv = [],
    idx = []
  for (let j = 0; j <= h; j++)
    for (let i = 0; i <= w; i++) {
      const [x, y, z, u = i / w, v = j / h] = point(i / w, j / h, i, j)
      a.push(x, y, z)
      uv.push(u, v)
      const k = j * (w + 1) + i
      if (i && j) idx.push(k - w - 2, k - w - 1, k, k - w - 2, k, k - 1)
    }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(a, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(flip ? idx.reverse() : idx)
  g.computeVertexNormals()
  return mesh(parent, g, m)
}
export function shade(parent, x, z, w, d, opacity, y = 0.046) {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const ctx = c.getContext('2d'),
    grad = ctx.createRadialGradient(64, 64, 10, 64, 64, 64)
  grad.addColorStop(0, 'black')
  grad.addColorStop(0.56, '#000b')
  grad.addColorStop(1, '#0000')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 128, 128)
  const o = mesh(
    parent,
    new T.PlaneGeometry(w, d),
    new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, opacity, depthWrite: false }),
    x,
    y,
    z,
  )
  o.rotation.x = -Math.PI / 2
  return o
}
