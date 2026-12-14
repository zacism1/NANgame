import * as T from 'three'
import { loadTex } from './models.js'

// One draw per landmark. Corners run clockwise from top left in the texture.
let material
export class Inlay {
  p = []
  uv = []
  indices = []
  patch(tile, a, b, c, d, top = 1, bottom = 0) {
    const i = this.p.length / 3
    this.p.push(...a, ...b, ...c, ...d)
    const u = (tile % 2) * 0.5 + 0.007,
      v = tile < 2 ? 0.518 : 0.007
    const l = v + bottom * 0.474,
      h = v + top * 0.474
    this.uv.push(u, h, u + 0.486, h, u + 0.486, l, u, l)
    this.indices.push(i, i + 3, i + 1, i + 1, i + 3, i + 2)
  }
  face(tile, x, y, z, w, h, top = 1, bottom = 0) {
    this.patch(
      tile,
      [x - w / 2, y + h, z],
      [x + w / 2, y + h, z],
      [x + w / 2, y, z],
      [x - w / 2, y, z],
      top,
      bottom,
    )
  }
  mat(tile, x, y, z, w, d) {
    this.patch(
      tile,
      [x - w / 2, y, z - d / 2],
      [x + w / 2, y, z - d / 2],
      [x + w / 2, y, z + d / 2],
      [x - w / 2, y, z + d / 2],
    )
  }
  finish(scene) {
    if (!this.p.length) return
    material ??= new T.MeshLambertMaterial({ map: loadTex('regalia'), side: T.DoubleSide })
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(this.p, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2))
    geo.setIndex(this.indices)
    geo.computeVertexNormals()
    const mesh = new T.Mesh(geo, material)
    mesh.castShadow = true
    mesh.receiveShadow = true
    scene.add(mesh)
  }
}
