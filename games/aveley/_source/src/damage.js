import * as T from 'three'
import { sin, cos, PI, max, min, random, clamp } from './math.js'

// A part retains the immutable transform from the intact street. Falling
// pieces reuse their existing instance slots, including the leaf cards.
export function damageSystem(scene) {
  const broken = [],
    moving = [],
    chips = []
  const rng = random(1807),
    range = (a, b) => a + (b - a) * rng()
  const tmp = new T.Object3D(),
    pivot = new T.Matrix4(),
    product = new T.Matrix4()
  const chipMesh = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshLambertMaterial(), 144)
  chipMesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  chipMesh.count = 0
  chipMesh.frustumCulled = false
  chipMesh.castShadow = true
  scene.add(chipMesh)
  const tint = new T.Color()
  const dust = []
  // Reuse a handful of soft, camera-facing puffs. Build the texture on
  // the first crash so ordinary launches do not allocate it.
  function puff(x, z, wood, dx, dz) {
    if (!dust.length) {
      const c = document.createElement('canvas')
      c.width = c.height = 64
      const ctx = c.getContext('2d')
      const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
      grad.addColorStop(0, '#fff')
      grad.addColorStop(0.55, 'rgba(255,255,255,.5)')
      grad.addColorStop(1, 'rgba(255,255,255,0)')
      ctx.fillStyle = grad
      ctx.fillRect(0, 0, 64, 64)
      const map = new T.CanvasTexture(c)
      for (let i = 0; i < 12; i++) {
        const sprite = new T.Sprite(new T.SpriteMaterial({ map, depthWrite: false }))
        scene.add(sprite)
        dust.push(sprite)
      }
    }
    for (const sprite of dust) {
      const a = range(0, PI * 2)
      sprite.visible = true
      sprite.position.set(x + range(-1, 1), range(0.23, wood ? 0.7 : 1.87), z + range(-1, 1))
      sprite.scale.setScalar(0.45)
      sprite.material.color.setHex(wood ? 0xa49a74 : 0xdac6ac)
      sprite.material.opacity = 0.58
      const f = wood ? 0.58 : 1
      sprite.userData = {
        vx: f * (cos(a) * 2 + dx),
        vz: f * (sin(a) * 2 + dz),
        lift: range(0.27, 1.24),
        rate: range(0.42, 0.68) / f,
      }
    }
  }
  function place(part, matrix) {
    const { batch, slot } = part
    batch.setMatrixAt(slot, matrix)
    batch.instanceMatrix.addUpdateRange(slot * 16, 16)
    batch.instanceMatrix.needsUpdate = true
  }
  function splinters(wood, x, z, dx, dz, speed) {
    const colors = wood
      ? [0x88562c, 0xe5b987, 0x56793a, 0x728948]
      : [0xd7c7ad, 0xb35f42, 0xa09383, 0x715e4a, 0x9dc8d5, 0x475765]
    const n = wood ? 23 : 62
    for (let i = 0; i < n; i++) {
      if (chips.length >= chipMesh.instanceMatrix.count) chips.shift()
      const u = range(-3, 4) + speed * 0.19,
        v = range(-6, 6),
        span = range(0.045, 0.19)
      chips.push({
        x: x + range(-0.4, 0.4),
        y: range(0.25, wood ? 1.3 : 2.58),
        z: z + range(-0.4, 0.4),
        vx: dx * u - dz * v,
        vy: range(1, 4.5) + speed * 0.11,
        vz: dz * u + dx * v,
        spin: range(-13, 13),
        angle: range(0, PI),
        size: span,
        stretch: wood ? 3.9 : 1.85,
        life: range(2.3, 4),
        color: colors[i % colors.length],
      })
    }
  }
  function fracture(o, x, z, dx, dz, speed) {
    // Replace walls and fascia with sections at their original positions.
    // The four roof slopes detach independently and land on the slab.
    o.fragments = o.parts.map(({ matrix, role }) => {
      const p = matrix.elements
      const slope = role === 'roof',
        wall = role === 'wall',
        beam = role === 'beam'
      const scale = slope ? 1 : wall ? range(0.8, 1.45) : range(0.32, 0.88)
      let px = p[12],
        pz = p[14]
      const vx = px - o.x,
        vz = pz - o.z
      const r = Math.hypot(vx, vz)
      if (!slope && r > 6) {
        px = o.x + (vx * 6) / r
        pz = o.z + (vz * 6) / r
      }
      const dist = Math.hypot(px - x, pz - z)
      const impulse = min(speed, 18) / (2 + dist)
      const side = range(-1, 1)
      const w = slope ? Math.hypot(p[0], p[2]) : beam ? range(1.6, 3.6) : scale
      const h = slope ? p[5] : beam ? 0.12 : scale * 0.32
      const d = slope ? Math.hypot(p[8], p[10]) : beam ? 0.15 : scale * 0.65
      return {
        x: px,
        y: max(0.11, p[13]),
        z: pz,
        w,
        h,
        d,
        slope,
        angle: o.rot,
        floor: slope ? 0.073 : range(0.05, 0.13) + h * 0.43,
        vx: dx * impulse - dz * side + range(-1, 1),
        vz: dz * impulse + dx * side + range(-1, 1),
        vy: slope ? 0 : range(0.4, 2.7),
        spin: range(-4, 4),
        delay: min(0.34, dist * 0.022) + (slope ? 0.045 : 0),
        bounces: 0,
        rest: false,
      }
    })
  }
  function impact(o, x, z, dx, dz, speed) {
    const tree = o.kind === 'tree',
      wood = o.kind !== 'house'
    if (o.broken || speed < (tree ? 3.8 + o.h * 0.14 : wood ? 3 : 6)) return false
    o.broken = true
    o.time = 0
    broken.push(o)
    moving.push(o)
    if (tree) {
      o.axis = new T.Vector3(dz, 0, -dx)
      o.angle = 0
      o.omega = min(3.2, (speed * 1.38) / o.h)
      o.restAngle = PI * 0.5 - 0.046
      o.bounces = 0
    } else fracture(o, x, z, dx, dz, speed)
    splinters(wood, x, z, dx, dz, speed)
    puff(x, z, wood, dx, dz)
    return true
  }
  function update(dt) {
    for (const p of dust) {
      if (!p.visible) continue
      const { vx, vz, lift, rate } = p.userData
      p.position.x += vx * dt
      p.position.z += vz * dt
      p.position.y += lift * dt
      p.scale.addScalar(dt * 2.3)
      p.material.opacity -= rate * dt
      if (p.material.opacity <= 0) p.visible = false
    }
    for (const o of moving) {
      if (o.done) continue
      o.time += dt
      if (o.kind === 'tree') {
        // Gravitational torque about the roots of a slender trunk.
        o.omega += (dt * 14.715 * sin(o.angle)) / o.h
        o.angle += o.omega * dt
        if (o.angle >= o.restAngle) {
          o.angle = o.restAngle
          o.omega *= -0.165
          if (++o.bounces === 3) o.done = true
        }
        continue
      }
      let movingParts = 0
      for (const p of o.fragments) {
        if (p.rest) continue
        movingParts++
        if (o.time < p.delay) continue
        p.x += dt * p.vx
        p.z += dt * p.vz
        p.y += dt * (p.vy -= dt * 9.81)
        p.angle += dt * p.spin * (p.slope ? 0.065 : 1)
        if (p.y <= p.floor) {
          p.y = p.floor
          p.vy *= -0.21
          p.vx *= 0.49
          p.vz *= 0.49
          p.spin *= 0.42
          if (++p.bounces >= 3 || p.vy < 0.17) p.rest = true
        }
      }
      o.done = !movingParts
    }
    for (let i = chips.length - 1; i >= 0; i--) {
      const p = chips[i]
      if ((p.life -= dt) <= 0) {
        chips[i] = chips.at(-1)
        chips.pop()
        continue
      }
      if (p.rest) continue
      p.y += dt * (p.vy -= dt * 9.81)
      p.x += dt * p.vx
      p.z += dt * p.vz
      p.angle += dt * p.spin
      if (p.y < p.size * 0.46) {
        p.y = p.size * 0.46
        p.vy *= -0.32
        p.vx *= 0.67
        p.vz *= 0.67
        p.spin *= 0.6
        if (p.vy < 0.48) p.rest = true
      }
    }
  }
  function flush() {
    // Physics may step several times per frame. Only upload the last pose.
    for (let i = moving.length - 1; i >= 0; i--) {
      const o = moving[i]
      if (o.kind === 'tree') {
        pivot.makeRotationAxis(o.axis, o.angle)
        tmp.position.set(-o.x, 0, -o.z).applyMatrix4(pivot)
        pivot.setPosition(tmp.position.x + o.x, tmp.position.y + 0.1 * sin(o.angle), tmp.position.z + o.z)
        for (const part of o.parts) place(part, product.multiplyMatrices(pivot, part.matrix))
      } else {
        o.fragments.forEach((p, j) => {
          if (o.time < p.delay || p.settled) return
          const squash = p.slope ? clamp((p.y - 0.075) / 2.9, 0.071, 1) : 1
          tmp.position.set(p.x, p.y, p.z)
          tmp.scale.set(
            p.slope ? p.w * (0.62 + 0.38 * squash) : p.w,
            p.h * squash,
            p.slope ? p.d * (0.66 + 0.34 * squash) : p.d,
          )
          tmp.rotation.set(0, p.angle, p.rest ? 0 : sin(p.angle) * (p.slope ? 0.047 : 0.61))
          tmp.updateMatrix()
          place(o.parts[j], tmp.matrix)
          p.settled = p.rest
        })
      }
      if (o.done) {
        moving.splice(i, 1)
        o.fragments = null
      }
    }
    chipMesh.count = chips.length
    if (!chips.length) return
    chips.forEach((p, i) => {
      const s = p.size * min(1, p.life * 2)
      tmp.position.set(p.x, p.y, p.z)
      tmp.rotation.set(p.rest ? 0 : p.angle, p.angle * 0.63, 0)
      tmp.scale.set(s * p.stretch, s * 0.54, s)
      tmp.updateMatrix()
      chipMesh.setMatrixAt(i, tmp.matrix)
      chipMesh.setColorAt(i, tint.setHex(p.color))
    })
    chipMesh.instanceMatrix.needsUpdate = true
    chipMesh.instanceColor.needsUpdate = true
  }
  function reset() {
    for (const p of dust) p.visible = false
    for (const o of broken) {
      for (const p of o.parts) place(p, p.matrix)
      o.fragments = null
      o.broken = o.done = false
    }
    moving.length = broken.length = chips.length = chipMesh.count = 0
  }
  return { impact, update, flush, reset }
}
