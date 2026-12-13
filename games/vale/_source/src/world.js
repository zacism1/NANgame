import * as T from 'three'
import { character, mesh, glow, group, oval } from './models.js'
import { scenery } from './scenery.js'
import { animal, explorer } from './creatures.js'
import {
  vaults,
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
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(54, 1, 0.08, 540)
  let quality = touch ? 1 : 1.35
  function resize() {
    cam.aspect = innerWidth / innerHeight
    cam.fov = cam.aspect < 0.9 ? 69 : 54
    cam.updateProjectionMatrix()
    renderer.setPixelRatio(min(quality, devicePixelRatio))
    renderer.setSize(innerWidth, innerHeight, false)
  }
  resize()
  window.addEventListener('resize', resize)
  scene.background = new T.Color(0xffefba)
  scene.fog = new T.FogExp2(0xc2e6d3, 0.0108)
  const sky = new T.Mesh(
    new T.SphereGeometry(435, 32, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      vertexShader:
        'varying vec3 v; void main(){ v=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec3 v; void main(){vec3 dir=normalize(v);float sun=max(0.,dot(dir,normalize(vec3(.52,.38,-1.))));gl_FragColor=vec4(mix(vec3(.84,.95,.8),vec3(.08,.5,.91),smoothstep(-.09,.6,dir.y))+vec3(1.,.65,.22)*pow(sun,10.)+pow(sun,700.),1.);
 #include <colorspace_fragment>
 }`,
    }),
  )
  scene.add(sky)
  const light = new T.DirectionalLight(0xffe1a5, 2.17)
  light.castShadow = true
  light.shadow.mapSize.set(1536, 1536)
  Object.assign(light.shadow.camera, { left: -21, right: 21, top: 21, bottom: -21, near: 1, far: 100 })
  light.shadow.normalBias = 0.025
  light.shadow.bias = -0.00033
  scene.add(light, light.target, new T.HemisphereLight(0xfff9e9, 0xb3c6c1, 1.71))
  const { chunks, blocks, terrain, sea } = scenery(scene)
  const hero = explorer(),
    actors = [],
    fires = [],
    encounters = [],
    animals = [],
    gems = []
  const rng = random(96147)
  const disk = new T.CircleGeometry(1, 18),
    shadow = new T.MeshBasicMaterial({
      color: 0x1c1610,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    })
  function mount(model) {
    const o = model.root
    scene.add(o)
    o.traverse((n) => {
      if (n.isMesh) n.castShadow = true
    })
    const shade = mesh(o, disk, shadow, 0, 0.035, 0)
    shade.rotation.x = -PI / 2
    shade.scale.set(0.52, 0.34, 1)
    return shade
  }
  mount(hero)
  function npc(c, type, dx, dz, rot, seat, kind, name) {
    const x = c.x + dx,
      z = c.z + dz,
      model = character(type)
    mount(model)
    model.root.position.set(x, floor(x, z), z)
    model.root.rotation.y = rot
    if (seat) {
      model.body.position.y = -0.17
      for (const l of model.legs) {
        l.position.y -= 0.17
        l.rotation.x = -1.24
      }
    }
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
        range: kind === 'chess' ? 4.4 : 3.7,
      })
  }
  const flame = new T.ConeGeometry(1, 1, 6),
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
    npc(c, 1 + (id % 4), -1.65, 1.43, 0.84, false, 'trial', c.nan)
    npc(c, 2, 1.76, -1.35, -0.86, true, 'shop', 'Merchant Nan')
    npc(c, 4, -1.76, -1.35, 0.84, true, 'story', 'Nan the Bard')
    npc(c, 3, 4, 0.73, 0, true, 'chess', 'Chess Nan')
    const f = group(scene, x, floor(x, z), z)
    for (let i = 0; i < 9; i++) {
      const p = mesh(
        f,
        flame,
        glow([0xff5505, 0xffb30c, 0xfff88d][i % 3]),
        0.38 * cos(i * 2.4),
        0.7,
        0.38 * sin(i * 2.4),
      )
      p.scale.set(0.32, 1, 0.31)
    }
    for (let i = 0; i < 14; i++) mesh(f, spark, glow(0xffeb72), rng() - 0.5, 1, rng() - 0.5)
    const sprite = new T.Sprite(aura)
    sprite.position.y = 1
    sprite.scale.setScalar(4)
    f.add(sprite)
    fires.push(f)
  }
  const crystal = new T.OctahedronGeometry(1)
  const beacon = mesh(scene, crystal, glow(0x37ffef), 0, 24, -238)
  beacon.scale.set(3.2, 6, 3.2)
  for (let i = 0; i < 72; i++) {
    const a = i * 2.4,
      d = 13 + rng() * 42,
      c = camps[i % 6]
    let x = c.x + sin(a) * d,
      z = c.z + cos(a) * d
    if (i < 3) {
      x = [-5.5, 7, 3.8][i]
      z = [94.3, 96, 86][i]
    }
    if (heights(x, z) < 0.4 || z < -252) continue
    const type = i % 3,
      model = animal(type),
      shade = mount(model)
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
  for (let i = 0; i < 96; i++) {
    const x = rng() * 476 - 238,
      z = rng() * 470 - 235
    if (floor(x, z) < 0 || blocks.some((b) => near(b, { x, z }) < b.r + 1)) continue
    const ob = mesh(scene, crystal, glow(0x51ffea), x, floor(x, z) + 1, z)
    ob.scale.set(0.35, 0.68, 0.35)
    const gem = { x, z, ob, id: i, kind: 'gem', name: 'Jade shard', height: 2.15, range: 2.9 }
    gems.push(gem)
    encounters.push(gem)
  }
  const treasures = vaults.map((v) => {
    const o = mesh(scene, crystal, glow(0xffbd35), v.x, floor(v.x, v.z) + 1.64, v.z)
    o.scale.set(0.45, 0.65, 0.45)
    return { ...v, kind: 'vault', name: 'Sun vault', height: 2.9, range: 3.4, ob: o }
  })
  encounters.push(...treasures)
  const mist = group(scene, camps[1].x, 3.5, camps[1].z - 12)
  for (let j = 0; j < 55; j++) {
    const streak = mesh(
      mist,
      crystal,
      glow(j % 3 ? 0x7ceafa : 0xcfffff),
      rng() * 5.4 - 2.7,
      0,
      rng() * 0.24 - 0.21,
    )
    streak.scale.set(0.047 + rng() * 0.11, 1.5 * rng() + 0.34, 0.1)
  }
  const glints = new T.BufferGeometry(),
    gp = []
  for (let i = 0; i < 900; i++) gp.push(rng() * 520 - 260, 0.06, -79 + rng() * 60 - 30)
  glints.setAttribute('position', new T.Float32BufferAttribute(gp, 3))
  const points = new T.Points(glints, new T.PointsMaterial({ color: 0xd6ffff, size: 0.11 }))
  scene.add(points)
  let t = 0,
    step = 0,
    pitch = 0.36,
    zoom = 6.6,
    yaw = s.yaw || 0,
    facing = yaw + PI
  window.addEventListener('resize', () => renderer.render(scene, cam))
  const point = new T.Vector3(),
    focus = new T.Vector3(),
    desired = new T.Vector3()
  let frames = 0,
    elapsed = 0
  function update(dt, motion) {
    t += dt
    frames++
    elapsed += dt
    if (elapsed > 4) {
      if (frames / elapsed < 27 && quality > 0.74) {
        quality -= 0.22
        resize()
      }
      frames = 0
      elapsed = 0
    }
    yaw += motion.turn * dt * 2.1 - motion.dx * 0.005
    pitch = clamp(pitch + motion.dy * 0.004, 0.12, 1.12)
    zoom = clamp(zoom + motion.zoom, 3.3, 12)
    s.yaw = yaw
    const forward = motion.forward,
      side = motion.side,
      speed = min(1, hypot(side, forward)),
      run = motion.run && s.energy > 1 && speed > 0.1
    const swimming = floor(s.x, s.z) < -0.15
    const v = (run ? 11.6 : 5.9) * (s.boots ? 1.35 : 1) * (swimming ? 0.58 : 1)
    if (speed > 0.01) {
      facing = atan2(side, -forward) + yaw
      const dist = dt * v * speed
      s.x += sin(facing) * dist
      s.z += cos(facing) * dist
      for (const b of blocks) {
        if (abs(s.x - b.x) > b.r + 0.31 || abs(s.z - b.z) > b.r + 0.31) continue
        const d = near(s, b)
        if (d < b.r + 0.31) {
          const a = atan2(s.x - b.x, s.z - b.z)
          s.x = b.x + sin(a) * (b.r + 0.31)
          s.z = b.z + cos(a) * (b.r + 0.31)
        }
      }
      s.x = clamp(s.x, -254, 254)
      s.z = clamp(s.z, -254, 254)
      step += dt * (run ? 14 : 10)
    }
    s.energy = clamp(s.energy + dt * (run ? -15 : 9), 0, 100)
    const y = floor(s.x, s.z),
      walk = sin(step) * speed
    hero.root.position.set(s.x, y, s.z)
    const angle = hero.root.rotation.y
    hero.root.rotation.y += atan2(sin(facing - angle), cos(facing - angle)) * min(1, dt * 17)
    hero.body.position.y = abs(walk) * 0.077 + 0.018 * sin(t * 3)
    hero.body.rotation.x = run ? 0.18 : 0.04
    hero.legs.forEach((l, i) => {
      l.rotation.x = walk * (i ? 1 : -1) * 0.76
      hero.arms[i].rotation.x = -l.rotation.x * 0.79 - 0.12
    })
    const camp = camps.reduce((a, c) => (near(c, s) < near(a, s) ? c : a))
    for (const tile of chunks) {
      const d = near(tile, s)
      if (tile.trees) tile.trees.visible = d < 128
      if (tile.flora) tile.flora.visible = d < 63
    }
    for (const [i, m] of actors.entries()) {
      m.root.visible = near(s, m.root.position) < 37
      if (!m.root.visible) continue
      m.head.rotation.y = sin(t * 0.95 + i) * 0.33
      m.body.rotation.z = sin(t * 1.8 + i) * 0.028
      m.arms[0].rotation.x = -0.42 + 0.34 * sin(2 * t + i)
    }
    firelight.position.set(camp.x, 5, camp.z)
    firelight.intensity = 13 + 2 * sin(t * 13)
    fires.forEach((f) => {
      f.visible = near(f.position, s) < 65
      if (f.visible)
        f.children.forEach((p, i) => {
          if (i < 9) {
            p.scale.y = 1 + sin(i + t * 8) * 0.48
            p.position.y = 0.35 + p.scale.y * 0.5
            p.rotation.z = 0.29 * sin(t * 7 + i)
          } else if (i < 23) {
            p.position.y = 0.7 + ((i * 0.43 + t * 1.25) % 2.3)
            p.position.x = 0.37 * sin(t * 2 + i)
          }
        })
    })
    mist.visible = near(mist.position, s) < 90
    if (mist.visible) mist.children.forEach((p, i) => (p.position.y = 10 - ((t * 7 + i * 0.618) % 10)))
    for (const g of treasures) {
      g.ob.visible = !s.vaults.includes(g.id) && near(g, s) < 78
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
      root.visible = near(s, { x: a.bx, z: a.bz }) < 43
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
      g.ob.visible = !s.gems.includes(g.id) && near(g, s) < 65
      g.ob.rotation.y = t
      g.ob.position.y = floor(g.x, g.z) + 1 + 0.18 * sin(2 * t)
    }
    light.target.position.set(s.x, y, s.z)
    light.position.set(s.x + 17, y + 28, s.z - 17)
    focus.set(s.x, y + 1.38, s.z)
    let len = cam.aspect < 0.8 ? zoom * 1.2 : zoom
    for (const b of blocks) {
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
      (o) => near(o, s) < 14 && (!o.ob || o.ob.visible) && (o.kind !== 'pet' || o.model.root.visible),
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
    project,
    terrain,
    turn(a) {
      yaw = a
      pitch = 0.36
      zoom = 6.6
    },
    renderer,
  }
}
