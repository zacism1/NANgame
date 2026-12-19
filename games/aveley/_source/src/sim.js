import { nearby } from './spatial.js'
import { home, targets, bounds, roads } from './layout.js'
import { sin, cos, atan2, PI, hypot, abs, angle, lerp, clamp, ease, max, min } from './math.js'

const approach = (n, goal, step) => n + clamp(goal - n, -step, step)
export function offset(obj, r, f) {
  return { x: obj.x + r * cos(obj.yaw) + f * sin(obj.yaw), z: obj.z + r * sin(obj.yaw) - f * cos(obj.yaw) }
}
export function simulation(obstacles, notify, damage) {
  const candidates = nearby(obstacles, 1)
  const car = {},
    nan = {},
    collected = new Set()
  const state = { nan, car, collected, reset, update, action, near, look, skip, mode: 'intro' }
  function reset(intro = false) {
    damage?.reset()
    Object.assign(car, { x: home[0], z: home[1], yaw: -PI / 2, speed: 0, steer: 0, travel: 0, brake: false })
    Object.assign(nan, offset(car, 1.73, -0.65), { yaw: -2.2, speed: 0, sit: 0 })
    Object.assign(state, {
      mode: intro ? 'intro' : 'foot',
      time: 0,
      camYaw: -2.2,
      pitch: 0.205,
      orbit: 0,
      door: 0,
      shock: 0,
      progress: 0,
    })
    if (intro) collected.clear()
  }
  function blocked(x, z, r) {
    if (x < bounds[0] + r || x > bounds[2] - r || z < bounds[1] + r || z > bounds[3] - r) return true
    for (const rect of candidates(x, z)) {
      if (!rect.owner?.broken && x > rect[0] - r && x < rect[2] + r && z > rect[1] - r && z < rect[3] + r)
        return rect
    }
    return false
  }
  function near() {
    return hypot(car.x - nan.x, car.z - nan.z) < 3.55
  }
  function skip() {
    if (state.mode === 'intro') {
      state.mode = 'foot'
      state.time = 5.35
    }
  }
  function look(dx, dy) {
    if (!['foot', 'car'].includes(state.mode)) return
    state.camYaw += dx
    state.pitch = clamp(state.pitch + dy, -0.04, 0.79)
    state.orbit = 1.7
  }
  let origin, goal, side
  function freeDoor(s) {
    const p = offset(car, 1.65 * s, -0.22)
    return !blocked(p.x, p.z, 0.34)
  }
  function action() {
    if (state.mode === 'intro') return skip()
    if (state.mode === 'car' && abs(car.speed) > 1.2) {
      notify('stop')
      return
    }
    if (state.mode === 'foot' && !near()) {
      notify('closer')
      return
    }
    if (state.mode !== 'car' && state.mode !== 'foot') return
    const signed = (nan.x - car.x) * cos(car.yaw) + (nan.z - car.z) * sin(car.yaw)
    side = state.mode === 'foot' && signed < 0 ? -1 : 1
    if (!freeDoor(side)) side *= -1
    if (!freeDoor(side)) {
      notify('space')
      return
    }
    origin = { ...nan }
    goal = offset(car, side * 1.68, -0.32)
    car.speed = car.steer = 0
    state.progress = 0
    state.orbit = 0
    state.side = side
    state.mode = state.mode === 'foot' ? 'enter' : 'exit'
  }
  function switchSeat(dt) {
    state.progress = min(1, state.progress + dt / 1.35)
    const entering = state.mode === 'enter',
      t = entering ? state.progress : 1 - state.progress
    const seat = offset(car, 0.405, -0.12),
      from = entering ? origin : goal
    const walk = ease(t / 0.34),
      sit = ease((t - 0.33) / 0.38)
    state.door = ease((t - 0.1) / 0.23) * (1 - ease((t - 0.71) / 0.29))
    nan.x = lerp(lerp(from.x, goal.x, walk), seat.x, sit)
    nan.z = lerp(lerp(from.z, goal.z, walk), seat.z, sit)
    nan.sit = sit
    nan.speed = 0
    nan.yaw = car.yaw - side * (1 - sit) * 1.32
    state.camYaw += angle(state.camYaw, car.yaw - side * 0.62) * (1 - Math.exp(-dt * 4))
    state.pitch = lerp(state.pitch, 0.205, dt * 3)
    if (state.progress === 1) {
      state.mode = entering ? 'car' : 'foot'
      if (entering) {
        state.orbit = 0.35
        if (hypot(car.x - home[0], car.z - home[1]) < 1.7) notify('reverse')
      } else {
        state.camYaw = car.yaw - side * 0.58
        nan.yaw = state.camYaw
      }
    }
  }
  function step(dt, input) {
    const { x, y, run } = input,
      mag = min(1, hypot(x, y)),
      speed = mag * (run ? 6.1 : 3.18)
    const heading = state.camYaw + atan2(x, y)
    if (mag > 0.05) nan.yaw += angle(nan.yaw, heading) * min(1, dt * 15)
    nan.speed = approach(nan.speed, speed, dt * 22)
    function allowed(px, pz) {
      const rx = px - car.x,
        rz = pz - car.z
      return (
        !blocked(px, pz, 0.275) &&
        (abs(rx * cos(car.yaw) + rz * sin(car.yaw)) > 1.223 ||
          abs(rx * sin(car.yaw) - rz * cos(car.yaw)) > 2.68)
      )
    }
    const dist = dt * nan.speed,
      u = mag ? heading : nan.yaw
    const nx = nan.x + sin(u) * dist,
      nz = nan.z - cos(u) * dist
    if (allowed(nx, nan.z)) nan.x = nx
    if (allowed(nan.x, nz)) nan.z = nz
  }
  function drive(dt, { x, y, brake }) {
    car.steer = approach(car.steer, x * (car.speed < 0 ? 0.68 : 0.59), dt * 3.4)
    const v = car.speed
    car.brake = brake || v * y < -0.01
    if (brake || !y) car.speed = approach(v, 0, dt * (brake ? 16 : v < 0 ? 12 : 3.45 + 0.076 * abs(v)))
    else car.speed = clamp(v + y * dt * (car.brake ? 14 : y > 0 ? 8.7 - v * 0.205 : 5.5), -6.35, 31)
    if (
      !roads.some(
        ([a, b, c, d]) => car.x > a - 5.3 && car.x < c + 5.3 && car.z > b - 5.3 && car.z < d + 5.3,
      ) &&
      abs(v) > 7.1
    )
      car.speed = approach(v, 0, dt * 17)
    const dist = car.speed * dt,
      turn = (dist * Math.tan(car.steer)) / (2.87 + 0.008 * v * v)
    const next = {
      x: car.x + sin(car.yaw + turn / 2) * dist,
      z: car.z - cos(car.yaw + turn / 2) * dist,
      yaw: car.yaw + turn,
    }
    let hit = false
    const speed = abs(car.speed),
      heading = car.speed < 0 ? -1 : 1
    const forwardX = sin(next.yaw) * heading,
      forwardZ = -cos(next.yaw) * heading
    // Test the leading bumper first, including while backing up.
    for (let i = 1; i >= -1; i--) {
      const px = next.x + forwardX * i * 1.53,
        pz = next.z + forwardZ * i * 1.53
      const rect = blocked(px, pz, 0.96)
      if (!rect) continue
      if (
        rect.owner &&
        damage?.impact(
          rect.owner,
          clamp(px, rect[0], rect[2]),
          clamp(pz, rect[1], rect[3]),
          forwardX,
          forwardZ,
          speed,
        )
      ) {
        car.speed *= rect.owner.kind === 'tree' ? 0.62 : 0.38
        state.shock = min(1, speed / 11)
        notify(rect.owner.kind)
        continue
      }
      hit = true
      break
    }
    if (!hit) {
      Object.assign(car, next)
      car.travel += dist
    } else {
      if (abs(v) > 4) {
        state.shock = 0.25
        notify('bump')
      }
      car.speed = 0
    }
    if (state.orbit <= 0 && (abs(v) > 0.18 || state.orbit > -0.15)) {
      state.camYaw += angle(state.camYaw, car.yaw) * (1 - Math.exp(-dt * (abs(v) > 0.2 ? 5.4 : 2.7)))
      state.pitch += dt * 3 * (0.23 - state.pitch)
    }
  }
  function update(dt, input) {
    state.time += dt
    state.shock = max(0, state.shock - 2.8 * dt)
    damage?.update(dt)
    state.orbit -= dt
    if (state.mode === 'intro') {
      if (state.time >= 5.35) skip()
      return
    }
    if (state.mode === 'enter' || state.mode === 'exit') return switchSeat(dt)
    if (state.mode === 'foot') step(dt, input)
    else drive(dt, input)
    const a = state.mode === 'car' ? car : nan
    targets.forEach(([x, z], i) => {
      if (!collected.has(i) && hypot(a.x - x, a.z - z) < (a === car ? 3 : 1.65)) {
        collected.add(i)
        notify(collected.size === targets.length ? 'won' : 'star')
      }
    })
  }
  reset(true)
  return state
}
