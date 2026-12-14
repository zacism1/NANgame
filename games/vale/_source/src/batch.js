import * as T from 'three'
import { weave } from './models.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
const cache = new Map()
const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 })
const small = new T.SphereGeometry(1, 10, 8)
// Combine rigid pieces once per model, leaving joints and textured faces intact.
export function batch(model, key) {
  mat.map ??= weave()
  const joints = [
    model.body,
    ...model.legs,
    ...(model.knees || []),
    ...(model.arms || []),
    model.head,
  ].filter(Boolean)
  model.root.updateMatrixWorld()
  joints.forEach((joint, id) => {
    const meshes = []
    function collect(node) {
      for (const m of node.children) {
        if (joints.includes(m)) continue
        if (
          m.isMesh &&
          m.material.isMeshStandardMaterial &&
          (!m.material.map || m.material.map === mat.map) &&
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
        // The uniform, boots and leather all share one grain texture and a tint.
        // Unwrap custom pieces without UVs using their local axes.
        if (!geo.attributes.uv) {
          const p = geo.attributes.position,
            uv = new Float32Array(p.count * 2)
          for (let i = 0; i < p.count; i++) {
            uv[2 * i] = p.getX(i) + 0.5
            uv[2 * i + 1] = p.getY(i) + 0.5
          }
          geo.setAttribute('uv', new T.BufferAttribute(uv, 2))
        }
        geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, m.matrixWorld))
        const data = new Float32Array(geo.attributes.position.count * 3)
        const tint = m.material.color.clone()
        if (!m.material.map) tint.multiplyScalar(1.43)
        for (let i = 0; i < data.length; i += 3) tint.toArray(data, i)
        geo.setAttribute('color', new T.BufferAttribute(data, 3))
        return geo
      })
      cache.set(label, mergeGeometries(parts))
    }
    for (const m of meshes) m.removeFromParent()
    joint.add(new T.Mesh(cache.get(label), mat))
  })
}
