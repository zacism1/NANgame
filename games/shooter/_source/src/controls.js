import { viewport, playPoint } from './viewport.js'
const $ = (id) => document.getElementById(id)
export function controls(settings, active, pause) {
  const keys = new Set(),
    fire = new Set(),
    stick = $('stick'),
    hud = $('hud')
  let move,
    look,
    origin,
    last,
    x = 0,
    y = 0,
    yaw = 0,
    pitch = 0,
    recharge = false,
    locked = false,
    queued = false
  function aim(dx, dy) {
    const scale = settings.sensitivity * 0.000023 * Math.min(2, 880 / viewport.width)
    yaw += dx * scale
    pitch += dy * scale * 0.73
  }
  function clear() {
    // A pending unlock from opening a menu must not pause a quick resume.
    if (!active()) locked = false
    keys.clear()
    fire.clear()
    x = y = yaw = pitch = 0
    move = look = undefined
    queued = false
    recharge = false
    stick.firstElementChild.style.transform = ''
  }
  function lock() {
    if (!matchMedia('(pointer:fine)').matches || !hud.requestPointerLock) return
    try {
      hud.requestPointerLock()?.catch(() => {})
    } catch {}
  }
  window.addEventListener('keydown', (e) => {
    if (!active()) return
    keys.add(e.code)
    if (e.code === 'Space' && !e.repeat) queued = true
    if (e.code === 'KeyR') recharge = true
    if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault()
  })
  window.addEventListener('keyup', (e) => keys.delete(e.code))
  document.addEventListener('pointerlockchange', () => {
    if (locked && !document.pointerLockElement && active()) pause()
    locked = document.pointerLockElement === hud
  })
  document.addEventListener('mousemove', (e) => {
    if (active() && locked) aim(e.movementX, e.movementY)
  })
  hud.oncontextmenu = (e) => e.preventDefault()
  hud.onpointerdown = (e) => {
    if (!active() || e.target.closest('#pause,#rotate')) return
    const [px, py] = playPoint(e)
    if (!locked) hud.setPointerCapture(e.pointerId)
    if (e.target.closest('#reload')) {
      recharge = true
      return
    }
    if (e.pointerType === 'mouse') {
      fire.add(e.pointerId)
      queued = true
      if (!locked) lock()
    }
    if (e.pointerType !== 'mouse' && px < viewport.width * 0.44 && move === undefined) {
      move = e.pointerId
      origin = [px, py]
      return
    }
    if (e.target.closest('#shoot')) {
      fire.add(e.pointerId)
      queued = true
    }
    if (look === undefined) {
      look = e.pointerId
      last = [px, py]
    }
  }
  hud.onpointermove = (e) => {
    const [px, py] = playPoint(e)
    if (e.pointerId === move) {
      const dx = px - origin[0],
        dy = py - origin[1]
      const r = stick.clientWidth * 0.36 || 44,
        dist = Math.max(r, Math.hypot(dx, dy))
      x = dx / dist
      y = dy / dist
      stick.firstElementChild.style.transform = 'translate(' + x * r + 'px,' + y * r + 'px)'
    } else if (e.pointerId === look && !(locked && e.pointerType === 'mouse')) {
      aim(px - last[0], py - last[1])
      last = [px, py]
    }
  }
  function up(e) {
    if (e.pointerId === move) {
      move = undefined
      x = y = 0
      stick.firstElementChild.style.transform = ''
    }
    if (e.pointerId === look) look = undefined
    fire.delete(e.pointerId)
  }
  hud.onpointerup = hud.onpointercancel = hud.onlostpointercapture = up
  function read(dt) {
    const key = (k) => Number(keys.has(k))
    const result = {
      dx: x + key('KeyD') - key('KeyA'),
      dz: y + key('KeyS') - key('KeyW') + key('ArrowDown') - key('ArrowUp'),
      yaw: yaw + dt * 2.12 * (key('ArrowRight') - key('ArrowLeft')),
      pitch,
      shoot: queued || fire.size > 0 || keys.has('Space'),
      recharge,
    }
    yaw = pitch = 0
    queued = false
    recharge = false
    return result
  }
  return { read, lock, clear }
}
