import { text } from './language.js'
// Light sources use the painting’s coordinate system so they stay attached
// to the same details across different crops and display rotations.
export function menuEffects(title, state) {
  const art = title.querySelector('.painting')
  const canvas = title.querySelector('canvas')
  const context = canvas.getContext('2d')
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const seals = title.querySelector('.seals')
  const stars = [
    [960, 88, 32, 0],
    [1064, 666, 15, 2.1],
    [1555, 620, 21, 4],
    [1355, 435, 10, 5.3],
    [1324, 575, 8, 1.2],
    [1024, 770, 11, 3.6],
    [986, 462, 8, 2.9],
    [1530, 438, 12, 3.9],
  ]
  const rnd = (a, b) => a + (b - a) * Math.random()
  const sparks = Array.from({ length: 70 }, (_, i) => ({
    x: rnd(0, 1),
    y: rnd(0, 1),
    size: rnd(0.6, 2.1),
    phase: rnd(0, 6.28),
    speed: rnd(0.016, 0.052),
    jade: i % 4 === 0,
  }))
  const spray = Array.from({ length: 90 }, (_, i) => ({
    x: i % 2 ? rnd(794, 825) : rnd(890, 915),
    phase: rnd(0, 1),
    speed: rnd(0.55, 1.1),
    length: rnd(4, 24),
  }))
  const TAU = 2 * Math.PI
  function glow(x, y, r, rgb, opacity) {
    const g = context.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, 'rgba(' + rgb + ',' + opacity + ')')
    g.addColorStop(0.34, 'rgba(' + rgb + ',' + opacity * 0.38 + ')')
    g.addColorStop(1, 'rgba(' + rgb + ',0)')
    context.fillStyle = g
    context.fillRect(x - r, y - r, r * 2, r * 2)
  }
  function glint(x, y, r, brightness) {
    if (brightness < 0.015) return
    context.save()
    context.translate(x, y)
    context.rotate(0.19)
    glow(0, 0, r * 1.8, '255,224,129', brightness * 0.7)
    context.globalAlpha = brightness
    context.fillStyle = '#fffce1'
    context.beginPath()
    for (let i = 0; i < 8; i++) {
      const d = i % 2 ? r * 0.1 : r
      context.lineTo(Math.cos((i * TAU) / 8) * d, Math.sin((i * TAU) / 8) * d * 1.3)
    }
    context.fill()
    context.restore()
  }
  let last = 0,
    raf = 0
  function draw(ms) {
    raf = requestAnimationFrame(draw)
    if (ms - last < 1000 / 30 - 1) return
    last = ms
    const t = ms * 0.001,
      rect = art.getBoundingClientRect(),
      width = canvas.clientWidth,
      height = canvas.clientHeight
    const resolution = Math.min(1.5, devicePixelRatio, 1900 / Math.max(width, height))
    const w = Math.round(width * resolution),
      h = Math.round(height * resolution)
    if (!w || !h) return
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w
      canvas.height = h
    }
    context.setTransform(resolution, 0, 0, resolution, 0, 0)
    context.clearRect(0, 0, width, height)
    context.globalCompositeOperation = 'lighter'
    context.save()
    context.translate(rect.x, rect.y)
    context.scale(rect.width / 1672, rect.height / 941)
    // The summit beacon and its reflection in the campfire below.
    const pulse = 0.5 + 0.5 * Math.sin(t * 1.62)
    glow(960, 92, 105, '20,250,220', 0.15 + pulse * 0.24)
    glow(949, 180, 30, '78,248,222', 0.3 + 0.2 * pulse)
    glow(814, 663, 47 + Math.sin(t * 13) * 6, '255,109,19', 0.47 + 0.18 * Math.sin(t * 10.3))
    for (let i = 0; i < 19; i++) {
      const p = (t * (0.28 + 0.011 * i) + i * 0.731) % 1
      glow(813 + Math.sin(i + t * 2) * 12 * p + 12 * p, 660 - p * 70, 2.5, '255,195,65', 1 - p)
    }
    for (const p of spray) {
      const k = (t * p.speed + p.phase) % 1
      context.fillStyle = 'rgba(188,249,255,' + 0.125 * Math.sin(k * Math.PI) + ')'
      const dx = p.x < 850 ? 1 : -1
      context.beginPath()
      context.moveTo(p.x + dx * k * 6, 331 + k * 96)
      context.lineTo(p.x + dx * k * 6 + 1.6, 331 + k * 96)
      context.lineTo(p.x + dx * (k * 6 + 1), 331 + k * 96 + p.length)
      context.fill()
    }
    for (const [x, y, r, delay] of stars) {
      const phase = (t - delay + 8) % 8
      glint(x, y, r, phase < 1.25 ? Math.sin((phase * Math.PI) / 1.25) ** 3 : 0)
    }
    context.restore()
    for (const p of sparks) {
      const phase = t * 1.9 + p.phase
      const y = height * (1 - ((p.y + t * p.speed) % 1))
      const x = p.x * width + 19 * Math.sin(phase * 0.6) + 30 * Math.cos(phase * 0.29)
      // Leave the portraits clear.
      if (y < rect.bottom - rect.height * 0.45 && x > rect.left + rect.width * 0.61) continue
      const a = (0.5 + 0.5 * Math.sin(phase)) ** 2 * Math.min(1, y / 90, (height - y) / 70)
      if (a < 0.08) continue
      const rgb = p.jade ? '70,255,192' : '255,179,50'
      glow(x, y, p.size * 6, rgb, a * 0.51)
      context.beginPath()
      context.arc(x, y, p.size, 0, TAU)
      context.fillStyle = 'rgba(' + rgb + ',' + a + ')'
      context.fill()
    }
  }
  function sync() {
    cancelAnimationFrame(raf)
    if (title.hidden || document.hidden) return
    seals.setAttribute(
      'aria-label',
      text(
        state.seals.length + ' of 5 camp seals earned',
        'ได้รับตราแล้ว ' + state.seals.length + ' จาก 5 ตรา',
      ),
    )
    Array.from(seals.children).forEach((stone, i) =>
      stone.classList.toggle('earned', state.seals.includes(i)),
    )
    if (!motion.matches) raf = requestAnimationFrame(draw)
    else context.clearRect(0, 0, canvas.width, canvas.height)
  }
  new MutationObserver(sync).observe(title, { attributes: true, attributeFilter: ['hidden'] })
  motion.addEventListener('change', sync)
  document.addEventListener('visibilitychange', sync)
  sync()
  return sync
}
