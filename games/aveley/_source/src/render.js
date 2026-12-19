import { daylight } from './atmosphere.js'
import { nearby } from './spatial.js'
import * as T from 'three'
import { buildWorld } from './world.js'
import { mustang } from './mustang.js'
import { character } from './nan.js'
import { simulation } from './sim.js'
import { sin, cos, PI, lerp, ease, min, max, clamp, abs } from './math.js'

export function game(canvas, images, notify, mobile) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  const [face, carMap, sky, botany, silk, hills, fronts] = images.map((image) => {
    const t = new T.Texture(image)
    t.colorSpace = T.SRGBColorSpace
    t.anisotropy = 4
    t.needsUpdate = true
    return t
  })
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(57, 1, 0.038, 270)
  sky.mapping = T.EquirectangularReflectionMapping
  const light = daylight(scene, hills, mobile)
  const clock = { value: 0 }
  const { stars, obstacles, blocks, damage, wildlife } = buildWorld(scene, botany, fronts, hills, clock)
  const occluders = nearby(blocks, 12)
  const shake = !matchMedia('(prefers-reduced-motion:reduce)').matches
  const auto = mustang(carMap, sky),
    person = character(face, silk, sky)
  scene.add(auto.root, person.root)
  const state = simulation(obstacles, notify, damage)
  let vw = 0,
    vh = 0,
    ratio = mobile ? 1.35 : 1.75,
    frames = 0,
    elapsed = 0
  function resize() {
    vw = innerWidth
    vh = innerHeight
    camera.aspect = vw / vh
    renderer.setPixelRatio(min(devicePixelRatio, ratio, Math.sqrt(3100000 / (vw * vh))))
    renderer.setSize(vw, vh, false)
  }
  const camTarget = new T.Vector3(),
    eye = new T.Vector3()
  function follow(x, y, z, yaw, distance, pitch, shift, driving = false) {
    const normalDistance = distance
    camTarget.set(x + cos(yaw) * shift, y, z + sin(yaw) * shift)
    const dx = -sin(yaw) * cos(pitch),
      dz = cos(yaw) * cos(pitch),
      dy = sin(pitch)
    // Shorten the boom at fences and walls, including on reverse and on foot.
    for (const rect of occluders(camTarget.x, camTarget.z)) {
      if (rect.owner?.broken) continue
      const [a, b, c, d, h] = rect
      const ix = (a - 0.19 - camTarget.x) / (dx || 1e-8),
        ox = (c + 0.19 - camTarget.x) / (dx || 1e-8)
      const iz = (b - 0.19 - camTarget.z) / (dz || 1e-8),
        oz = (d + 0.19 - camTarget.z) / (dz || 1e-8)
      const near = max(min(ix, ox), min(iz, oz)),
        far = min(max(ix, ox), max(iz, oz))
      if (near > 0 && near < far && near < distance && y + dy * near < h + 0.14)
        distance = max(0.53, near - 0.1)
    }
    // Raise the chase camera behind a parked car instead of moving it inside.
    const lift = driving ? Math.sqrt(max(0, normalDistance ** 2 - distance ** 2)) * 0.92 : 0
    eye.set(camTarget.x + dx * distance, max(0.22, y + dy * distance + lift), camTarget.z + dz * distance)
    camera.position.copy(eye)
    camera.lookAt(camTarget)
  }
  let lastDist = 0
  function draw(dt) {
    if (vw !== innerWidth || vh !== innerHeight) resize()
    const { car, nan, time, camYaw, mode, progress: p, pitch } = state
    const intro = mode === 'intro',
      driving = mode === 'car',
      narrow = clamp(1 - camera.aspect, 0, 0.65)
    const mix = driving ? 1 : mode === 'enter' ? ease(p) : mode === 'exit' ? 1 - ease(p) : 0
    const x = lerp(nan.x, car.x, mix),
      z = lerp(nan.z, car.z, mix)
    camera.fov = 56 + narrow * 33 + abs(car.speed) * 0.3
    if (intro) {
      const zoom = ease(time / 2.1),
        pan = ease((time - 2.25) / 3.1)
      const close = lerp(2.04, 0.77, zoom) + narrow * 0.48
      const pull = ease((pan - 0.12) / 0.88)
      camera.fov = lerp(42 + narrow * 18, camera.fov, pan)
      follow(
        nan.x,
        lerp(lerp(1.224, 1.504, zoom), 1.06, pan),
        nan.z,
        nan.yaw + PI * (1 + pan),
        lerp(close, 4.47 + narrow * 2.55, pull),
        lerp(0.052, 0.205, pan),
        -0.68 * pull,
      )
    } else {
      const dist = lerp(4.47 + narrow * 2.55, 6.26 + abs(car.speed) * 0.045 + narrow * 3.6, mix)
      follow(x, lerp(1.06, 0.978, mix), z, camYaw, dist, pitch, -0.68 * (1 - mix), mix > 0.49)
    }
    if (shake && state.shock) {
      camera.position.y += state.shock * 0.11 * sin(66 * time)
      camera.rotateZ(state.shock * 0.022 * sin(51 * time))
    }
    damage.flush()
    camera.updateProjectionMatrix()
    clock.value = time
    light(camera, x, z)
    wildlife(time, x, z)
    auto.root.position.set(car.x, 0.038, car.z)
    auto.root.rotation.y = -car.yaw
    auto.update(
      car.travel - lastDist,
      car.steer,
      car.brake,
      clamp(car.speed * car.steer * 0.006, -0.036, 0.036),
    )
    lastDist = car.travel
    auto.door.rotation.y = state.door * (state.side === 1 ? 0.99 : 0)
    auto.left.rotation.y = state.door * (state.side === -1 ? -0.99 : 0)
    person.root.visible = nan.sit < 0.94
    person.root.position.set(nan.x, 0.031, nan.z)
    person.root.rotation.y = PI - nan.yaw
    if (person.root.visible) person.pose(time, dt, nan.speed, nan.sit)
    stars.forEach((o, i) => {
      o.visible = !state.collected.has(i)
      o.rotation.y = time * 1.7 + i
      o.position.y = 1.28 + 0.19 * sin(3 * time + i)
    })
    renderer.render(scene, camera)
    if (!intro && dt > 0) {
      elapsed += dt
      frames++
      if (elapsed > 2.5) {
        const fps = frames / elapsed
        const next = clamp(ratio + (fps < 32 ? -0.2 : fps > 53 ? 0.1 : 0), 0.72, mobile ? 1.35 : 1.75)
        if (next !== ratio) {
          ratio = next
          resize()
        }
        frames = elapsed = 0
      }
    }
  }
  draw(0)
  return { state, draw }
}
