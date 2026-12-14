import { glade } from './glade.js'
import { waterfall } from './waterfall.js'
import { graphics } from './graphics.js'
import { campfire } from './surfaces.js'
import { batch } from './batch.js'
import * as T from 'three'
import { character } from './wardrobe.js'
import { mesh, glow, group, oval } from './models.js'
import { scenery } from './scenery.js'
import { animal, explorer } from './creatures.js'
import {
  beachTables,
  vaults,
  sites,
  size,
  camps,
  floor,
  heights,
  clamp,
  near,
  random,
  PI,
  tau,
  sin,
  cos,
  hypot,
  atan2,
  abs,
  max,
  min,
} from './land.js'

export function world(canvas, s) {
  const touch = matchMedia('(pointer: coarse)').matches
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: !touch,
    alpha: false,
    powerPreference: 'high-performance',
  })
  renderer.shadowMap.enabled = !touch
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  const lastLight = new T.Vector3(0, -100, 0)
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(54, 1, 0.08, 540)
  scene.background = new T.Color(0xffefba)
  scene.fog = new T.FogExp2(0x9ac7b6, 0.0145)
  const sky = new T.Mesh(
    new T.SphereGeometry(435, 32, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      vertexShader:
        'varying vec3 v; void main(){ v=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec3 v; void main(){vec3 dir=normalize(v);float sun=max(0.,dot(dir,normalize(vec3(.52,.38,-1.))));
 float ridge=.115+.04*sin(dir.x*24.)+.031*cos(dir.z*18.)+.006*sin(dir.x*132.);
 float cloud=sin(dir.z*38.+sin(dir.x*18.))*cos(dir.y*33.+dir.x*4.);
 vec3 blue=mix(vec3(.97,.85,.57),vec3(.047,.45,.77),smoothstep(.02,.51,dir.y));
 blue=mix(blue,vec3(.93,.94,.8),smoothstep(.12,.74,cloud)*.28);
 gl_FragColor=vec4(mix(vec3(.29,.56,.5),blue,smoothstep(ridge-.003,ridge+.003,dir.y))+vec3(1.,.65,.22)*pow(sun,13.)+pow(sun,700.),1.);
 #include <colorspace_fragment>
 }`,
    }),
  )
  scene.add(sky)
  const light = new T.DirectionalLight(0xffdd9c, 2.86)
  light.castShadow = true
  light.shadow.mapSize.set(1024, 1024)
  Object.assign(light.shadow.camera, { left: -21, right: 21, top: 21, bottom: -21, near: 1, far: 100 })
  light.shadow.normalBias = 0.025
  light.shadow.bias = -0.00033
  scene.add(light, light.target, new T.HemisphereLight(0xfff6ee, 0x7fa0b1, 1.36))
  const settings = graphics(renderer, cam, touch, light, lastLight)
  const { stream, blocks, terrain, sea, time, crab } = scenery(scene)
  const clearing = glade(scene, time)
  const hero = explorer(),
    actors = [],
    fires = [],
    encounters = [],
    animals = [],
    gems = []
  const rng = random(96147)
  const shadeMap = document.createElement('canvas')
  shadeMap.width = shadeMap.height = 64
  const brush = shadeMap.getContext('2d'),
    fade = brush.createRadialGradient(32, 32, 2, 32, 32, 32)
  fade.addColorStop(0, '#ffffff')
  fade.addColorStop(0.48, '#ffffffaa')
  fade.addColorStop(1, '#ffffff00')
  brush.fillStyle = fade
  brush.fillRect(0, 0, 64, 64)
  const disk = new T.PlaneGeometry(2, 2),
    shadow = new T.MeshBasicMaterial({
      color: 0x1c1610,
      transparent: true,
      opacity: 0.67,
      map: new T.CanvasTexture(shadeMap),
      depthWrite: false,
    })
  function mount(model, key) {
    batch(model, key)
    const o = model.root
    scene.add(o)
    o.traverse((n) => {
      if (n.isMesh) n.receiveShadow = true
    })
    const shade = mesh(o, disk, shadow, 0, 0.035, 0)
    shade.rotation.x = -PI / 2
    shade.scale.set(0.88, 0.59, 1)
    return shade
  }
  const crown = mesh(hero.root, new T.TorusGeometry(0.34, 0.028, 6, 32), glow(0xffdb51), 0, 2.27, 0)
  crown.rotation.x = PI / 2
  mount(hero, 'zac')
  function npc(c, type, dx, dz, rot, seat, kind, name) {
    const x = c.x + dx,
      z = c.z + dz,
      model = character(type, kind, seat)
    mount(model, [kind, type, seat].join('-'))
    model.root.position.set(x, floor(x, z), z)
    model.root.rotation.y = rot
    actors.push(model)
    blocks.push({ x, z, r: 0.3 })
    if (kind)
      encounters.push({
        x,
        z,
        c,
        model,
        kind,
        name,
        height: seat ? 2.56 : 2.8,
        range: kind === 'chess' || kind === 'beach' ? 4.4 : 3.7,
      })
  }
  const flame = new T.PlaneGeometry(2.05, 2.22),
    fireMat = campfire(time),
    spark = new T.OctahedronGeometry(0.038)
  const firelight = new T.PointLight(0xff761f, 13, 6)
  scene.add(firelight)
  const halo = document.createElement('canvas')
  halo.width = halo.height = 128
  const ctx = halo.getContext('2d'),
    grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  grad.addColorStop(0, '#ffc957')
  grad.addColorStop(0.32, '#ff712955')
  grad.addColorStop(1, '#ff581400')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 128, 128)
  const aura = new T.SpriteMaterial({
    map: new T.CanvasTexture(halo),
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  for (const c of camps) {
    const { x, z, id } = c
    npc(c, 1 + (id % 4), -2.64, 1.65, 0.58, false, 'trial', c.nan)
    npc(c, 2, 1.76, -1.35, -0.86, true, 'shop', 'Merchant Nan')
    npc(c, 4, -1.76, -1.35, 0.58, true, 'story', 'Nan the Bard')
    npc(c, 3, 4, 0.73, 0, true, 'chess', 'Chess Nan')
    const f = group(scene, x, floor(x, z), z)
    mesh(f, flame, fireMat, 0, 1.14, 0)
    for (let i = 0; i < 14; i++) mesh(f, spark, glow(0xffeb72), rng() - 0.5, 1, rng() - 0.5)
    const sprite = new T.Sprite(aura)
    sprite.position.y = 1
    sprite.scale.setScalar(4)
    f.add(sprite)
    if (id !== 5)
      for (const sign of [-1, 1]) {
        const bulb = new T.Sprite(aura)
        bulb.scale.setScalar(2.36)
        bulb.position.set(sign * 3.92, 2.4, -3.18)
        f.add(bulb)
        const core = new T.Sprite(aura)
        core.position.copy(bulb.position)
        core.scale.set(0.83, 1.05, 1)
        f.add(core)
      }
    fires.push(f)
  }
  beachTables.forEach((table, i) => npc(table, i + 1, 0, -0.85, 0, i !== 0, 'beach', table.name))
  const jewelCache = new Map()
  function jewel(color) {
    if (!jewelCache.has(color))
      jewelCache.set(
        color,
        new T.MeshStandardMaterial({
          color,
          emissive: color,
          emissiveIntensity: 0.42,
          roughness: 0.16,
          metalness: 0.24,
          flatShading: true,
        }),
      )
    return jewelCache.get(color)
  }
  const crystal = new T.LatheGeometry(
    [new T.Vector2(0, -1), new T.Vector2(0.76, -0.22), new T.Vector2(0.76, 0.22), new T.Vector2(0, 1)],
    6,
  )
  const beacon = mesh(scene, crystal, glow(0x37ffef), 0, 24, -238)
  beacon.scale.set(3.2, 6, 3.2)
  for (let i = 0; i < 102; i++) {
    const a = i * 2.4,
      d = 13 + rng() * 42,
      c = i < 72 ? camps[i % 6] : sites[i % 6]
    let x = c.x + sin(a) * d,
      z = c.z + cos(a) * d
    if (i < 3) {
      x = [-5.5, 7, 3.8][i]
      z = [94.3, 96, 86][i]
    }
    if (beachTables.some((c) => near(c, { x, z }) < 7)) continue
    if (heights(x, z) < 0.4 || (i < 72 && z < -252)) continue
    const type = i % 3,
      model = animal(type),
      shade = mount(model, 'animal' + type)
    const o = {
      x,
      z,
      bx: x,
      bz: z,
      type,
      model,
      shade,
      id: i,
      kind: 'pet',
      name: ['Wild boar', 'Golden jaguar', 'Scarlet macaw'][type],
      range: 3.6,
      height: type === 2 ? 2.8 : 1.68,
    }
    animals.push(o)
    encounters.push(o)
  }
  const companion = animal(2)
  mount(companion, 'animal2')
  const gemRng = random(96147)
  for (let i = 0; i < 6 * 14 * 2 + 72; i++) gemRng()
  for (let i = 0; i < 290; i++) {
    const x = (gemRng() - 0.5) * (i < 96 ? 476 : 825),
      z = (gemRng() - 0.5) * (i < 96 ? 470 : 825)
    if (i >= 96 && abs(x) < 235 && abs(z) < 235) continue
    if (beachTables.some((c) => near(c, { x, z }) < 5)) continue
    if (floor(x, z) < 0 || blocks.some((b) => near(b, { x, z }) < b.r + 1)) continue
    const ob = mesh(scene, crystal, jewel(0x51ffea), x, floor(x, z) + 1, z)
    ob.scale.set(0.35, 0.68, 0.35)
    const gem = { x, z, ob, id: i, kind: 'gem', name: 'Jade shard', height: 2.15, range: 2.9 }
    gems.push(gem)
    encounters.push(gem)
  }
  const treasures = vaults.map((v) => {
    const o = mesh(scene, crystal, jewel(0xffbd35), v.x, floor(v.x, v.z) + 1.64, v.z)
    o.scale.set(0.45, 0.65, 0.45)
    return { ...v, kind: 'vault', name: 'Sun vault', height: 2.9, range: 3.4, ob: o }
  })
  encounters.push(...treasures)
  for (const site of sites) {
    const { x, z, id } = site
    const ob = mesh(
      scene,
      crystal,
      jewel([0x49ffca, 0xff8d47, 0x5bdfff, 0xffb128, 0xffefa1, 0xec97ff][id]),
      x,
      5.5,
      z,
    )
    ob.scale.set(0.63, 1, 0.63)
    const glowOrb = new T.Sprite(aura)
    glowOrb.scale.set(9, 5, 1)
    ob.add(glowOrb)
    const spot = { ...site, ob, kind: 'site', height: 3.65, range: 4.1 }
    encounters.push(spot)
  }
  const landmarks = encounters.filter((o) => o.kind === 'site')
  const pollen = new T.BufferGeometry(),
    dots = []
  for (let i = 0; i < 195; i++) dots.push(rng() * 30 - 15, rng() * 9, rng() * 30 - 15)
  pollen.setAttribute('position', new T.Float32BufferAttribute(dots, 3))
  const motes = new T.Points(
    pollen,
    new T.PointsMaterial({
      color: 0xffe997,
      size: 0.075,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      map: aura.map,
      blending: T.AdditiveBlending,
    }),
  )
  scene.add(motes)
  const cascades = [
    waterfall(scene, time, camps[1].x, 3.53, camps[1].z - 12.1, 6.3, 10.13),
    waterfall(scene, time, sites[2].x, 3.51, sites[2].z - 5.01, 7.68, 6.45),
  ]
  const glints = new T.BufferGeometry(),
    gp = []
  for (let i = 0; i < 900; i++) gp.push(rng() * 520 - 260, 0.06, -79 + rng() * 60 - 30)
  glints.setAttribute('position', new T.Float32BufferAttribute(gp, 3))
  const points = new T.Points(glints, new T.PointsMaterial({ color: 0xd6ffff, size: 0.11 }))
  scene.add(points)
  let t = 0,
    step = 0,
    pitch = 0.3,
    zoom = 6.6,
    yaw = s.yaw || 0,
    facing = yaw + PI
  const redraw = () => renderer.render(scene, cam)
  window.addEventListener('resize', redraw)
  const point = new T.Vector3(),
    focus = new T.Vector3(),
    desired = new T.Vector3()
  function update(dt, motion) {
    t += dt
    time.value = t
    crab(t, s)
    settings.sample(dt)
    scene.fog.density = [0.022, 0.018, 0.0145, 0.013][settings.tier]
    const tier = settings.tier
    clearing(s, tier)
    const obstacles = stream(s, tier)
    yaw += motion.turn * dt * 2.1 - motion.dx * 0.005
    pitch = clamp(pitch + motion.dy * 0.004, 0.12, 1.12)
    zoom = clamp(zoom + motion.zoom, 3.3, 12)
    s.yaw = yaw
    const forward = motion.forward,
      side = motion.side,
      speed = min(1, hypot(side, forward)),
      run = motion.run && s.energy > 1 && speed > 0.1
    const swimming = floor(s.x, s.z) < -0.15
    const v =
      (run ? 11.6 : 5.9) *
      (s.boots ? 1.35 : 1) *
      (swimming ? (s.relics.includes('fins') ? 1.25 : 0.58) : 1) *
      (s.relics.includes('crown') ? 1.18 : 1)
    if (speed > 0.01) {
      facing = atan2(side, -forward) + yaw
      const dist = dt * v * speed
      s.x += sin(facing) * dist
      s.z += cos(facing) * dist
      for (const b of obstacles) {
        if (abs(s.x - b.x) > b.r + 0.31 || abs(s.z - b.z) > b.r + 0.31) continue
        const d = near(s, b)
        if (d < b.r + 0.31) {
          const a = atan2(s.x - b.x, s.z - b.z)
          s.x = b.x + sin(a) * (b.r + 0.31)
          s.z = b.z + cos(a) * (b.r + 0.31)
        }
      }
      s.x = clamp(s.x, 14 - size, size - 14)
      s.z = clamp(s.z, 14 - size, size - 14)
      step += dt * (run ? 14 : 10)
    }
    s.energy = clamp(
      s.energy +
        dt * (run ? (s.relics.includes('wind') ? -5 : -15) : s.gear.includes('canteen') ? 18 : 9),
      0,
      100,
    )
    const y = floor(s.x, s.z),
      walk = sin(step) * speed
    hero.root.position.set(s.x, y, s.z)
    crown.visible = s.gear.includes('halo')
    crown.position.y = 2.28 + 0.052 * sin(t * 3)
    const angle = hero.root.rotation.y
    hero.root.rotation.y += atan2(sin(facing - angle), cos(facing - angle)) * min(1, dt * 17)
    hero.body.position.y = abs(walk) * 0.077 + 0.018 * sin(t * 3)
    hero.body.rotation.x = run ? 0.125 : 0.024
    hero.body.rotation.y = walk * 0.11
    hero.body.rotation.z = walk * 0.029
    hero.legs.forEach((l, i) => {
      const phase = step + i * PI
      const bend = speed * (0.13 + max(0, cos(phase)) * (run ? 1.05 : 0.66))
      hero.knees[i].rotation.x = bend
      l.rotation.x = sin(phase) * speed * (run ? 0.76 : 0.54) - 0.36 * bend
      hero.arms[i].rotation.x = -sin(phase) * speed * (run ? 0.79 : 0.49) - 0.13
      hero.arms[i].rotation.z = (i ? 1 : -1) * (0.09 + 0.05 * abs(walk))
    })
    const camp = camps.reduce((a, c) => (near(c, s) < near(a, s) ? c : a))
    for (const spot of landmarks) {
      spot.ob.visible = near(s, spot) < 90
      spot.ob.rotation.y = t
      spot.ob.position.y = 5.62 + 0.17 * sin(2 * t)
    }
    motes.position.set(
      Math.round(s.x / 10) * 10 + sin(t * 0.6),
      y + 0.4 * sin(t),
      Math.round(s.z / 10) * 10 + cos(t * 0.45),
    )
    companion.root.visible = s.relics.includes('bird')
    if (companion.root.visible) {
      companion.root.position.set(
        s.x + 1.55 * cos(yaw),
        y + 1.9 + 0.16 * sin(t * 3),
        s.z - 1.55 * sin(yaw),
      )
      companion.root.rotation.y = yaw + PI
      companion.legs.forEach((wing, i) => (wing.rotation.z = (i ? 1 : -1) * sin(t * 10) * 0.73))
    }
    for (const [i, m] of actors.entries()) {
      m.root.visible = near(s, m.root.position) < [19, 26, 32, 40][tier]
      if (!m.root.visible) continue
      // Turn towards the approaching player only while they're in front.
      // Smooth the change so moving behind a chair cannot flip the head.
      const dx = s.x - m.root.position.x,
        dz = s.z - m.root.position.z
      const angle = atan2(dx, dz) - m.root.rotation.y
      const bearing = atan2(sin(angle), cos(angle))
      const attention =
        (1 - T.MathUtils.smoothstep(hypot(dx, dz), 2.6, 7)) *
        (1 - T.MathUtils.smoothstep(abs(bearing), 1.2, 2.1))
      const target = T.MathUtils.lerp(sin(t * 0.95 + i) * 0.26, clamp(bearing, -0.73, 0.73), attention)
      m.head.rotation.y += (target - m.head.rotation.y) * (1 - Math.exp(-5.2 * dt))
      m.head.rotation.x +=
        (-attention * (m.seated ? 0.094 : 0.027) - m.head.rotation.x) * (1 - Math.exp(-4 * dt))
      m.body.rotation.z = sin(t * 1.8 + i) * 0.028
      m.arms[0].rotation.x = (m.seated ? -0.23 : -0.19) + (m.seated ? 0.11 : 0.21) * sin(1.5 * t + i)
      m.arms[1].rotation.x = (m.seated ? -0.34 : -0.07) + 0.12 * cos(1.3 * t + i)
      m.body.position.y = (m.seated ? -0.17 : 0) + 0.009 * sin(t * 2 + i)
    }
    firelight.position.set(camp.x, 5, camp.z)
    firelight.intensity = 13 + 2 * sin(t * 13)
    fires.forEach((f) => {
      f.visible = near(f.position, s) < 65
      if (f.visible)
        f.children.forEach((p, i) => {
          if (i > 0 && i < 15) {
            p.position.y = 0.7 + ((i * 0.43 + t * 1.25) % 2.3)
            p.position.x = 0.37 * sin(t * 2 + i)
          }
        })
    })
    for (const spray of cascades) spray.visible = near(spray.position, s) < 74
    for (const g of treasures) {
      g.ob.visible = !s.vaults.includes(g.id) && near(g, s) < 78
      if (!g.ob.visible) continue
      g.ob.rotation.y = t * 1.6
      g.ob.position.y = floor(g.x, g.z) + 1.73 + sin(t * 2) * 0.15
    }
    beacon.material = glow(s.won ? 0xffce36 : 0x37ffef)
    beacon.rotation.y = t
    beacon.position.y = 24 + sin(t)
    points.position.x = sin(t) * 0.9
    sea.position.y = 0.032 * sin(t * 1.3)
    for (const a of animals) {
      const { root, legs, body } = a.model
      root.visible = (s.x - a.bx) ** 2 + (s.z - a.bz) ** 2 < [23, 29, 37, 45][tier] ** 2
      if (!root.visible) continue
      const flying = a.type === 2,
        delta = t * 0.39 + a.id
      if (near(s, a) > 3.15) {
        a.x = a.bx + 2.4 * sin(delta)
        a.z = a.bz + 1.5 * cos(delta)
        root.rotation.y = atan2(2.4 * cos(delta), -1.5 * sin(delta))
      } else root.rotation.y = atan2(s.x - a.x, s.z - a.z)
      root.position.set(a.x, floor(a.x, a.z), a.z)
      if (flying) {
        body.position.y = 1.98 + sin(t * 3) * 0.21
        legs.forEach((l, i) => (l.rotation.z = (i ? 1 : -1) * sin(t * 11) * 0.75))
      } else
        legs.forEach(
          (l, i) =>
            (l.rotation.x =
              (i === 0 || i === 3 ? 1 : -1) * sin(t * 6) * 0.32 * (near(a, s) > 3.15 ? 1 : 0)),
        )
    }
    for (const g of gems) {
      g.ob.visible =
        abs(g.x - s.x) < 65 && abs(g.z - s.z) < 65 && near(g, s) < 65 && !s.gems.includes(g.id)
      if (!g.ob.visible) continue
      if (!g.checked && near(g, s) < 19) {
        // Keep persistent shard IDs but move buried shards clear of regenerated trees.
        for (const b of obstacles) {
          const d = near(g, b)
          if (d < b.r + 0.65) {
            const a = atan2(g.x - b.x, g.z - b.z)
            g.x = b.x + (b.r + 0.8) * sin(a)
            g.z = b.z + (b.r + 0.8) * cos(a)
          }
        }
        g.ob.position.x = g.x
        g.ob.position.z = g.z
        g.checked = true
      }
      g.ob.rotation.y = t
      g.ob.position.y = floor(g.x, g.z) + 1 + 0.18 * sin(2 * t)
    }
    if (lastLight.distanceTo(hero.root.position) > 3) {
      lastLight.copy(hero.root.position)
      light.target.position.copy(lastLight)
      light.position.set(s.x + 17, y + 28, s.z - 17)
      renderer.shadowMap.needsUpdate = true
    }
    focus.set(s.x, y + 1.38, s.z)
    let len = cam.aspect < 0.8 ? zoom * 1.2 : zoom
    for (const b of obstacles) {
      const d = near(b, s)
      if (d > len + 2 || b.r < 0.5) continue
      const along = (b.x - s.x) * sin(yaw) + (b.z - s.z) * cos(yaw)
      if (along > 1.3 && abs((b.x - s.x) * cos(yaw) - (b.z - s.z) * sin(yaw)) < b.r + 0.12)
        len = min(len, max(1.9, along - b.r))
    }
    desired.set(
      s.x + sin(yaw) * cos(pitch) * len,
      y + 1.38 + sin(pitch) * len,
      s.z + cos(yaw) * cos(pitch) * len,
    )
    desired.y = max(desired.y, heights(desired.x, desired.z) + 0.7)
    cam.position.copy(desired)
    cam.lookAt(focus)
    sky.position.copy(cam.position)
    renderer.render(scene, cam)
    const active = encounters.filter(
      (o) =>
        abs(o.x - s.x) < 14 &&
        abs(o.z - s.z) < 14 &&
        near(o, s) < 14 &&
        (!o.ob || o.ob.visible) &&
        (o.kind !== 'pet' || o.model.root.visible),
    )
    active.sort((a, b) => near(a, s) - near(b, s))
    const nearby = active.find((a) => near(s, a) < a.range)
    return { camp, active, nearby, swimming }
  }
  function project(o) {
    point.set(o.x, floor(o.x, o.z) + o.height, o.z).project(cam)
    if (point.z > 1 || point.z < 0 || abs(point.x) > 1 || abs(point.y) > 1) return
    return [((point.x + 1) * innerWidth) / 2, ((1 - point.y) * innerHeight) / 2]
  }
  return {
    update,
    graphics: settings,
    redraw,
    project,
    terrain,
    gems,
    turn(a) {
      yaw = a
      pitch = 0.3
      zoom = 6.6
    },
    renderer,
  }
}
