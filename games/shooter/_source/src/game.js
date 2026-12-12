import { viewport, playRect } from './viewport.js'
import { sidearm } from './prop.js'
import * as T from 'three'
import { box, cylinder, mesh, put, glow, group, character, oval } from './models.js'
import { batch, buildYard, gateDepth, gatesAt, shadow, halo } from './yard.js'
import { controls } from './controls.js'
import { sound, soundtrack } from './sound.js'
const $ = (id) => document.getElementById(id)
const clamp = T.MathUtils.clamp,
  dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
const zones = ['Intake yard', 'Cell block', 'Outer wall']
const playerRadius = 0.32
// Only commit to a new zone when the player can strafe clear of both posts.
const gateClearance = gateDepth / 2 + playerRadius + 0.05
const spawns = [
  [-0.45, -1],
  [3.2, -8],
  [-2.6, -16],
  [2.2, -21],
  [1.6, -30],
  [-2.2, -34],
  [0, -38],
]
export function createGame(stage, settings, active, finish, pause) {
  const input = controls(settings, active, pause)
  const scene = new T.Scene(),
    camera = put(scene, new T.PerspectiveCamera(65, 1, 0.025, 170))
  camera.rotation.order = 'YXZ'
  const { gun, flash } = sidearm(camera)
  gun.scale.setScalar(0.81)
  const yard = buildYard(scene)
  const enemies = spawns.map(([x, z], i) => {
    const actor = character([1, 2, 3, 4, 2, 3, 1][i])
    const boss = i === spawns.length - 1
    if (boss) {
      // The warden has gold shoulder boards and a stronger shield.
      for (const side of [-1, 1])
        box(actor.body, 0xffbd46, side * 0.329, 1.38, 0, 0.234, 0.061, 0.265, 0.025).rotation.z =
          -side * 0.13
    }
    // Keep only moving parts separate to reduce draw calls on phones.
    const uniform = group(actor.body)
    for (const piece of [...actor.body.children]) {
      if (piece !== uniform && piece !== actor.head && !actor.arms.includes(piece)) uniform.add(piece)
    }
    batch(uniform)
    scene.add(actor.root)
    actor.head.scale.setScalar(0.697)
    for (const item of [...actor.arms, ...actor.legs]) batch(item)
    actor.root.traverse((m) => {
      if (m.isMesh) m.castShadow = true
    })
    shadow(actor.root, 0, 0, 2.62, 2.17)
    const hp = group(actor.root, 0, 2.55, 0)
    box(hp, glow(0x142334), 0, 0, 0, 0.83, 0.077, 0.03)
    const bar = box(hp, glow(boss ? 0xffba38 : 0xff4b32), 0, 0, 0.02, 0.79, 0.043, 0.015)
    return {
      ...actor,
      hp,
      bar,
      boss,
      life: boss ? 10 : 3,
      size: boss ? 1.32 : 1,
      spawn: { x, z },
      area: i < 2 ? 0 : i < 4 ? 1 : 2,
      id: i,
    }
  })
  const pickups = [
    [4.6, 2, 1],
    [-2, -8, 0],
    [-4.5, -13, 1],
    [4.5, -19, 0],
    [2, -23, 1],
    [-2, -27, 0],
    [4.9, -37, 1],
  ].map(([x, z, cell]) => {
    const color = cell ? 0x33baff : 0x36ef91
    const item = group(scene, x, 0.46, z)
    box(item, cell ? 0x0d4771 : 0x147556, 0, 0, 0, 0.64, 0.46, 0.29, 0.054)
    for (const side of [-1, 1]) {
      if (!cell) box(item, glow(0xffffff), 0, 0, side * 0.159, 0.31, 0.08, 0.01)
      for (const i of cell ? [-1, 0, 1] : [0])
        box(item, glow(0xffffff), i * 0.126, 0, side * 0.157, 0.081, 0.296, 0.016)
    }
    halo(item, 0, 0, 0, color, 1.65)
    return { item, cell, collected: false, zone: z < -25 ? 2 : z < -10 ? 1 : 0 }
  })
  const bolts = Array.from({ length: 15 }, () => {
    const item = group(scene)
    oval(item, glow(0xffc467), 0, 0, 0, 0.091, 0.091, 0.091)
    halo(item, 0, 0, 0, 0xff3516, 1.1)
    return { item, v: new T.Vector3() }
  })
  const sparkGeo = new T.BufferGeometry()
  const points = new Float32Array(60 * 3)
  sparkGeo.setAttribute('position', new T.BufferAttribute(points, 3))
  const sparks = put(
    scene,
    new T.Points(sparkGeo, new T.PointsMaterial({ color: 0xffbf54, size: 0.055 })),
  )
  sparks.frustumCulled = false
  const velocities = Array.from({ length: 60 }, () => new T.Vector3())
  let life = 0
  function burst(p) {
    life = 0.38
    sparks.visible = true
    velocities.forEach((v, i) => {
      v.randomDirection().multiplyScalar(Math.random() * 3.8)
      points.set([p.x, 1.62, p.z], i * 3)
    })
  }
  let area,
    kills,
    t,
    health,
    ammo,
    yaw,
    pitch,
    hurt,
    cooldown,
    kick,
    loading,
    notice,
    hit,
    bob,
    step,
    weather,
    bounds
  const p = camera.position
  function resize() {
    const a = viewport.width / viewport.height
    camera.aspect = a
    camera.fov = a < 1 ? 78 : a > 1.85 ? 61 : 66
    camera.updateProjectionMatrix()
    bounds = playRect(document.querySelector('.portrait'))
  }
  function say(msg, duration = 1.44) {
    $('message').textContent = msg
    notice = duration
  }
  function reset() {
    area =
      kills =
      t =
      yaw =
      pitch =
      hurt =
      cooldown =
      kick =
      loading =
      notice =
      hit =
      bob =
      step =
      weather =
      life =
        0
    health = 100
    ammo = 12
    p.set(0, 1.61, 4.8)
    enemies.forEach((e) => {
      e.health = e.life
      e.next = 2.5 + e.id * 0.18
      e.out = 0
      e.root.visible = false
      e.hp.visible = false
      e.root.position.set(e.spawn.x, 0, e.spawn.z)
      e.root.scale.setScalar(e.size)
    })
    yard.gates.forEach((g) => {
      g.open = false
      g.door.position.y = 0
    })
    pickups.forEach((a) => (a.collected = false))
    bolts.forEach((b) => (b.item.visible = false))
    input.clear()
    say('', 0)
  }
  function blocked(x, z, r) {
    return (
      Math.abs(x) > 6.64 - r ||
      z > 6.85 - r ||
      yard.gates.some((g) => g.door.position.y < 2.25 && Math.abs(g.z - z) < r + 0.13) ||
      yard.blocks.some((o) => Math.abs(o.x - x) < o.w * 0.5 + r && Math.abs(o.z - z) < o.d * 0.5 + r)
    )
  }
  function visible(a, b) {
    const steps = Math.ceil(dist(a, b) * 6)
    for (let j = 1; j < steps; j++) {
      const k = j / steps
      if (blocked(a.x + (b.x - a.x) * k, a.z + (b.z - a.z) * k, 0.008)) return false
    }
    return true
  }
  function move(q, dx, dz, r) {
    if (!blocked(q.x + dx, q.z, r)) q.x += dx
    if (!blocked(q.x, q.z + dz, r)) q.z += dz
  }
  const targets = () => enemies.filter((e) => e.health && e.area === area)
  function shoot() {
    cooldown = 0.234
    ammo--
    kick = 1
    sound('shoot')
    let closest = Infinity,
      target
    for (const e of targets()) {
      const q = e.root.position,
        d = dist(p, q)
      const forward = (q.x - p.x) * Math.sin(yaw) - (q.z - p.z) * Math.cos(yaw)
      const side = Math.abs((q.x - p.x) * Math.cos(yaw) + (q.z - p.z) * Math.sin(yaw))
      const aimHeight = p.y - Math.tan(pitch) * forward
      const margin = settings.assist ? Math.min(0.79, d * 0.095) : 0
      if (
        d < closest &&
        forward > 0 &&
        side < 0.48 * e.size + margin &&
        aimHeight > -0.05 - margin &&
        aimHeight < 2.36 * e.size + margin &&
        visible(p, q)
      ) {
        target = e
        closest = d
      }
    }
    if (!target) return
    sound('hit')
    hit = 0.14
    target.out = 0.16
    burst(target.root.position)
    if (--target.health === 0) {
      kills++
      target.out = 0.39
      target.hp.visible = false
      if (targets().length === 0) {
        yard.gates[area].open = true
        sound('gate')
        say(area === 2 ? 'Exit open • Run to the forest' : 'Gate open • Move ahead', 2.6)
        bolts.forEach((b) => (b.item.visible = false))
      }
    }
  }
  function guards(dt) {
    for (const e of enemies) {
      const q = e.root.position,
        d = dist(p, q)
      e.root.visible = e.area === area && !!(e.health || e.out)
      if (!e.root.visible) continue
      e.out = Math.max(0, e.out - dt)
      if (!e.health) {
        e.root.scale.setScalar((e.size * e.out) / 0.39)
        e.root.rotation.y += dt * 11
        continue
      }
      e.hp.visible = e.boss || e.health < e.life
      e.bar.scale.x = e.health / e.life
      e.bar.position.x = (e.bar.scale.x - 1) * 0.395
      const canSee = visible(q, p),
        phase = t * 1.58 + e.id * 3.2
      e.next -= dt
      const dx = (p.x - q.x) / Math.max(d, 0.1),
        dz = (p.z - q.z) / Math.max(d, 0.1)
      let speed = d > 4.4 ? 0.64 : d < 2 ? -1 : 0
      const swing = canSee ? Math.sin(phase) * 0.63 : Math.sign(-q.x) * 1.2
      if (!canSee) speed = 0.08
      move(q, (dx * speed + dz * swing) * dt, (dz * speed - dx * swing) * dt, 0.41)
      q.z = clamp(q.z, gatesAt[area] + 0.88, gatesAt[area] + 14.04)
      e.root.rotation.y = Math.atan2(dx, dz)
      e.body.position.y = Math.abs(Math.cos(t * 5 + e.id)) * 0.035
      e.head.rotation.z = 0.06 * Math.sin(phase) + e.out
      e.head.rotation.x = -e.out * 1.9
      e.legs.forEach((leg, i) => (leg.rotation.x = (i ? 1 : -1) * 0.36 * Math.sin(t * 6 + e.id)))
      e.arms[0].rotation.x = -0.67 + Math.sin(phase) * 0.069
      e.arms[0].rotation.y = 0.218
      e.arms[1].rotation.x = -0.33 + 0.28 * Math.sin(t * 6 + e.id)
      e.body.rotation.y = 0.058 * Math.sin(t * 6 + e.id)
      e.head.rotation.y = -e.body.rotation.y
      if (canSee && e.next <= 0 && d < 13) {
        const b = bolts.find((b) => !b.item.visible)
        if (b) {
          b.item.visible = true
          b.item.position.copy(q)
          b.item.position.y = 1.36
          b.v
            .subVectors(p, b.item.position)
            .normalize()
            .multiplyScalar(4.9 + area * 0.56)
          sound('bolt')
        }
        e.next = e.boss ? 1.62 : 2.72 + Math.random() * 0.98 - area * 0.21
      }
    }
    for (const { item, v } of bolts) {
      if (!item.visible) continue
      const q = item.position
      q.addScaledVector(v, dt)
      if (blocked(q.x, q.z, 0.055) || q.y > 3.3) item.visible = false
      if (item.visible && dist(q, p) < 0.44) {
        item.visible = false
        if (hurt < 0.25) {
          health = Math.max(0, health - 14)
          hurt = 1
          sound('hurt')
        }
      }
    }
  }
  function effects(dt) {
    life -= dt
    sparks.visible = life > 0
    if (life > 0) {
      velocities.forEach((v, i) => {
        v.y -= dt * 8
        points[i * 3] += v.x * dt
        points[i * 3 + 1] += v.y * dt
        points[i * 3 + 2] += v.z * dt
      })
      sparkGeo.attributes.position.needsUpdate = true
    }
    pickups.forEach((pickup) => {
      const { item, cell, zone, collected } = pickup
      item.visible = !collected && (zone === area || (zone === area + 1 && yard.gates[area].open))
      if (!item.visible) return
      item.rotation.y = t * 1.9
      item.position.y = 0.46 + 0.073 * Math.sin(t * 3.6)
      if (dist(p, item.position) < 1.14 && (cell ? ammo < 12 : health < 100)) {
        if (cell) {
          ammo = 12
          loading = 0
          say('Ammo refilled')
        } else {
          say('Health +' + Math.min(100 - health, 40))
          health = Math.min(100, health + 40)
        }
        sound('pickup')
        pickup.collected = true
        item.visible = false
      }
    })
  }
  const write = (id, val) => {
    if ($(id).textContent !== String(val)) $(id).textContent = val
  }
  function ui() {
    write('hp', health)
    write('rounds', loading ? '···' : ammo)
    $('hpBar').firstElementChild.style.width = health + '%'
    $('hit').style.opacity = hurt * 0.95
    $('reticle').classList.toggle('hit', hit > 0)
    write('zone', '0' + (area + 1) + ' / ' + zones[area])
    const remaining = targets().length
    write(
      'objective',
      remaining ? 'Guards left  •  ' + remaining : area === 2 ? 'Reach the exit' : 'Enter next yard',
    )
    if (notice <= 0) write('message', loading ? 'Reloading' : '')
    const to = targets().sort((a, b) => dist(p, a.root.position) - dist(p, b.root.position))[0]?.root
      .position || { x: 0, z: gatesAt[area] }
    const delta = Math.atan2(to.x - p.x, p.z - to.z) - yaw
    const arc = Math.atan2(Math.sin(delta), Math.cos(delta))
    const limit = Math.atan(Math.tan((camera.fov * Math.PI) / 360) * camera.aspect) * 0.92
    $('pointer').hidden = Math.abs(arc) < limit
    $('pointer').className = arc < 0 ? 'left' : 'right'
    $('pointer').style.color = remaining ? '#ff7849' : '#72ffcf'
    const mobile = document.body.classList.contains('touch')
    write(
      'tutorial',
      t < 4.5
        ? mobile
          ? 'Left to move  •  Right to look\nHold ◎ to fire'
          : 'WASD to move   •   Mouse to look   •   Click to fire'
        : p.z < gatesAt[area] + 1.5 && remaining
          ? 'Clear the guards to open the gate'
          : '',
    )
  }
  function frame(dt) {
    t += dt
    weather -= dt
    if (weather <= 0) {
      weather = 0.96
      sound(area === 1 ? 'hall' : 'rain')
    }
    const c = input.read(dt)
    yaw += c.yaw
    pitch = clamp(pitch + c.pitch, -0.8, 0.83)
    const speed = Math.hypot(c.dx, c.dz),
      stride = (dt * 4.36) / Math.max(1, speed)
    const sin = Math.sin(yaw),
      cos = Math.cos(yaw)
    move(p, (cos * c.dx - sin * c.dz) * stride, (sin * c.dx + cos * c.dz) * stride, playerRadius)
    if (speed > 0.13) {
      bob += dt * 10
      if ((step -= dt) < 0) {
        step = 0.41
        sound('step')
      }
    }
    p.y = 1.61 + 0.032 * Math.sin(bob)
    if (p.z < gatesAt[area] - gateClearance) {
      if (area === 2) {
        finish(true, kills, t)
        return
      }
      area++
      soundtrack('play', area)
      enemies.filter((e) => e.area === area).forEach((e) => (e.next = 1.4 + Math.random() * 1.85))
      say(area === 2 ? 'Final yard • Warden Nan' : zones[area])
    }
    for (const e of targets()) {
      const q = e.root.position,
        d = dist(p, q)
      const separation = 1.15 * e.size
      if (d < separation && d > 0.001)
        move(
          p,
          ((p.x - q.x) * (separation - d)) / d,
          ((p.z - q.z) * (separation - d)) / d,
          playerRadius,
        )
    }
    if (area > 0) p.z = Math.min(p.z, gatesAt[area - 1] - gateClearance)
    notice -= dt
    cooldown -= dt
    hit -= dt
    hurt = Math.max(0, hurt - 2.2 * dt)
    kick = Math.max(0, kick - 6.7 * dt)
    if (loading > 0) {
      loading = Math.max(0, loading - dt)
      if (!loading) ammo = 12
    } else if ((c.recharge && ammo < 12) || !ammo) {
      loading = 1
      sound('reload')
    } else if (c.shoot && cooldown <= 0) shoot()
    guards(dt)
    if (!health) {
      finish(false, kills, t)
      return
    }
    effects(dt)
    yard.animate(p, t, dt, area)
    camera.rotation.set(-pitch + 0.009 * kick, -yaw, hurt * 0.029, 'YXZ')
    const dip = Math.sin(loading * Math.PI),
      portrait = camera.aspect < 1
    gun.position.set(
      (portrait ? 0.07 : 0.16) + 0.009 * Math.cos(bob),
      -(portrait ? 0.248 : 0.193) + 0.006 * Math.sin(bob) + kick * 0.024 - dip * 0.23,
      -0.474 + kick * 0.036,
    )
    gun.rotation.set(0.118 + kick * 0.158, 0.18, -dip * 0.72 - 0.053)
    flash.visible = kick > 0.54
    ui()
    drawScene()
    stage.drawPortrait(bounds, clamp(c.yaw * 4, -0.5, 0.5), hurt, t)
  }
  // A paused game can be rotated without advancing its simulation.
  function drawScene() {
    stage.renderer.render(scene, camera)
  }
  return { reset, resize, frame, drawScene, section: () => area, clear: input.clear, lock: input.lock }
}
