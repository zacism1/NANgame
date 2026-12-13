import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
const cache = new Map()
const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 })
const small = new T.SphereGeometry(1, 8, 6)
// Combine rigid pieces once per model, leaving joints and textured faces intact.
export function batch(model, key) {
  const joints = [model.body, ...model.legs, ...(model.arms || []), model.head].filter(Boolean)
  model.root.updateMatrixWorld()
  joints.forEach((joint, id) => {
    const meshes = []
    function collect(node) {
      for (const m of node.children) {
        if (joints.includes(m)) continue
        if (
          m.isMesh &&
          m.material.isMeshStandardMaterial &&
          !m.material.map &&
          !m.material.transparent &&
          !m.children.length
        )
          meshes.push(m)
        else collect(m)
      }
    }
    collect(joint)
    if (!meshes.length) return
    const label = key + ':' + id
    if (!cache.has(label)) {
      const inv = joint.matrixWorld.clone().invert()
      const parts = meshes.map((m) => {
        const shape = m.geometry.type === 'SphereGeometry' ? small : m.geometry
        const geo = shape.index ? shape.toNonIndexed() : shape.clone()
        geo.deleteAttribute('uv')
        geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, m.matrixWorld))
        const data = new Float32Array(geo.attributes.position.count * 3)
        for (let i = 0; i < data.length; i += 3) m.material.color.toArray(data, i)
        geo.setAttribute('color', new T.BufferAttribute(data, 3))
        return geo
      })
      cache.set(label, mergeGeometries(parts))
    }
    for (const m of meshes) m.removeFromParent()
    joint.add(new T.Mesh(cache.get(label), mat))
  })
}
