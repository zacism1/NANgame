import './style.css'
import {
  createIcons,
  Play,
  Pause,
  Keyboard,
  MoveLeft,
  Star,
  Volume2,
  VolumeX,
  House,
  ChevronsDown,
  ChevronsUp,
  CarFront,
  SkipForward,
} from 'lucide'
import { map } from './map.js'
import { engine } from './audio.js'
import { clamp, hypot, abs, min } from './math.js'
import { targets } from './layout.js'
const $ = (s) => document.querySelector(s),
  show = (s, visible) => {
    const el = $(s)
    if (el.hidden === visible) el.hidden = !visible
  }
function label(selector, value) {
  const el = $(selector)
  if (el.textContent !== String(value)) el.textContent = value
}
const lang =
  new URLSearchParams(location.search).get('lang') ||
  (() => {
    try {
      return localStorage.getItem('nan-arcade-language')
    } catch {}
  })()
const th = lang === 'th'
if (th) document.documentElement.lang = 'th'
const words = {
  start: ['Start game', 'เริ่มเกม'],
  controls: ['Controls', 'วิธีเล่น'],
  skip: ['Skip', 'ข้าม'],
  pause: ['Paused', 'หยุดชั่วคราว'],
  resume: ['Resume', 'เล่นต่อ'],
  home: ['Return to driveway', 'กลับบ้าน'],
  back: ['Back', 'ย้อนกลับ'],
  retry: ['Retry', 'ลองอีกครั้ง'],
  sound: ['Sound', 'เสียง'],
  enter: ['Get in', 'ขึ้นรถ'],
  exit: ['Get out', 'ลงรถ'],
  stop: ['Brake to a stop first', 'เบรกให้รถหยุดก่อน'],
  closer: ['Walk up to the Mustang', 'เดินไปที่รถมัสแตง'],
  space: ['Park clear of the wall', 'จอดให้ห่างจากกำแพง'],
  reverse: ['Hold S to reverse out of the driveway', 'กด S ค้างเพื่อถอยออกจากบ้าน'],
  touchReverse: ['Hold ▼ to reverse', 'กด ▼ ค้างเพื่อถอยรถ'],
  star: ['Star collected', 'เก็บดาวได้แล้ว'],
  won: ['All six stars! Keep exploring Aveley.', 'ครบหกดาวแล้ว! เที่ยวต่อได้เลย'],
  loading: ['Loading Aveley…', 'กำลังโหลด…'],
  error: ['Couldn’t start 3D. Check WebGL 2 and try again.', 'เปิดเกม 3 มิติไม่ได้ ตรวจสอบ WebGL 2 แล้วลองอีกครั้ง'],
  goal: [
    'Find six gold stars around Aveley on foot or by car. Hit trees and houses at speed to smash through. Return to the driveway to restore the neighbourhood.',
    'เดินหรือขับรถเก็บดาวสีทอง 6 ดวงทั่วเอเวอลีย์ ขับชนต้นไม้และบ้านด้วยความเร็วเพื่อพังสิ่งกีดขวาง เลือกกลับบ้านเพื่อซ่อมแซมทั้งย่าน',
  ],
  foot: ['WASD  Move    ·    Shift  Run    ·    Drag  Look', 'WASD  เดิน    ·    Shift  วิ่ง    ·    ลากเพื่อมอง'],
  car: [
    'WASD  Drive    ·    Space  Brake    ·    Drag  Look',
    'WASD  ขับ    ·    Space  เบรก    ·    ลากเพื่อมอง',
  ],
}
const t = (k) => words[k][th ? 1 : 0]
const audio = engine(),
  mobile = matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 0
document.body.classList.toggle('mobile', mobile)
document.querySelectorAll('[data-t]').forEach((el) => (el.textContent = t(el.dataset.t)))
document
  .querySelectorAll('a')
  .forEach(
    (a) =>
      (a.href =
        (location.protocol === 'file:' ? 'https://zacism1.github.io/NANgame/' : '../../') +
        '?lang=' +
        (th ? 'th' : 'en')),
  )
function icons() {
  $('#sound').innerHTML = '<i data-lucide="' + (audio.enabled ? 'volume-2' : 'volume-x') + '"></i>'
  $('#sound').setAttribute('aria-pressed', String(audio.enabled))
  $('#sound').setAttribute('aria-label', t('sound'))
  $('#pause').setAttribute('aria-label', th ? 'หยุดชั่วคราว' : 'Pause')
  createIcons({
    icons: {
      Play,
      Pause,
      Keyboard,
      MoveLeft,
      Star,
      Volume2,
      VolumeX,
      House,
      ChevronsDown,
      ChevronsUp,
      CarFront,
      SkipForward,
    },
  })
}
icons()
const bindings = mobile
  ? [
      ['Walk / steer', 'เดิน / เลี้ยว', '◉'],
      ['Look around', 'มองรอบตัว', th ? 'ลากหน้าจอ' : 'Drag'],
      ['Drive / reverse', 'ขับ / ถอย', '▲ / ▼'],
      ['Get in / out', 'ขึ้น / ลงรถ', th ? 'แตะปุ่มรถ' : 'Car button'],
    ]
  : [
      ['Walk / drive', 'เดิน / ขับรถ', 'WASD / ← ↑ ↓ →'],
      ['Look around', 'มองรอบตัว', th ? 'ลากเมาส์' : 'Drag'],
      ['Get in / out', 'ขึ้น / ลงรถ', 'E'],
      ['Run / brake', 'วิ่ง / เบรก', 'Shift / Space'],
      ['Pause', 'หยุดชั่วคราว', 'Esc / P'],
    ]
$('#help').innerHTML =
  bindings.map((r) => '<div>' + r[th ? 1 : 0] + '<b>' + r[2] + '</b></div>').join('') +
  '<p>' +
  t('goal') +
  '</p>'
$('#sound').onclick = () => {
  audio.toggle()
  icons()
}
const radar = map($('#radar'), $('#street'))
let active = false,
  paused = false,
  s,
  draw,
  prev = 0,
  timeout,
  load = false
const keys = new Set(),
  pad = { x: 0, y: 0 },
  touches = new Map()
let dragging, joy, frame
function notice(key) {
  if (key === 'reverse' && mobile) key = 'touchReverse'
  if (key === 'tree' || key === 'house' || key === 'fence') return audio.crash(key)
  if (key === 'bump') {
    audio.chime('bump')
    return
  }
  $('#message').textContent = t(key)
  clearTimeout(timeout)
  timeout = setTimeout(() => ($('#message').textContent = ''), key === 'won' ? 5500 : 2550)
  if (['star', 'won', 'bump'].includes(key)) audio.chime(key)
}
function clear() {
  keys.clear()
  touches.clear()
  pad.x = pad.y = 0
  dragging = joy = null
  $('#stick div').style.transform = ''
  document.querySelectorAll('.held').forEach((b) => b.classList.remove('held'))
}
function pause(value) {
  if (load && !active) return
  cancelAnimationFrame(frame)
  clear()
  paused = value
  prev = 0
  audio.volume(!value)
  show('#overlay', value)
  show('#toolbar', !value)
  if (value) {
    $('#heading').textContent = t(active ? 'pause' : 'controls')
    $('#resume').textContent = t(active ? 'resume' : 'back')
    show('#reset', active)
    $('#resume').focus({ preventScroll: true })
  } else if (active) frame = requestAnimationFrame(loop)
}
$('#resume').onclick = () => pause(false)
$('#reset').onclick = () => {
  s.reset()
  $('#message').textContent = ''
  pause(false)
}
$('#guide').onclick = $('#pause').onclick = () => pause(true)
$('#skip').onclick = () => s.skip()
$('#action').onclick = () => s.action()
$('#retry').onclick = () => location.reload()
// Warm the GPU once behind the menu. No simulation, animation loop or audio
// starts until the player accepts the opening screen.
async function prepare() {
  let done = 0
  const tick = () => ($('progress').value = ++done / 9)
  const files = ['smile', 'gt', 'sky', 'botany', 'silk', 'hills', 'fronts'].map(async (n) => {
    const image = new Image()
    image.src = './assets/' + n + '.webp'
    await image.decode()
    tick()
    return image
  })
  const [{ game }, images] = await Promise.all([import('./render.js'), Promise.all(files)])
  tick()
  const result = game($('#world'), images, notice, mobile)
  tick()
  return result
}
const ready = prepare().catch((error) => ({ error }))
$('#play').onclick = async () => {
  if (load) return
  load = true
  audio.init()
  audio.chime('go')
  show('#menu', false)
  show('#loading', true)
  show('#toolbar', false)
  $('#status').textContent = t('loading')
  try {
    const result = await ready
    if (result.error) throw result.error
    s = result.state
    draw = result.draw
    show('#loading', false)
    show('#toolbar', true)
    show('#pause', true)
    active = true
    if (matchMedia('(prefers-reduced-motion:reduce)').matches) s.skip()
    frame = requestAnimationFrame(loop)
  } catch (e) {
    console.error(e)
    $('#status').textContent = t('error')
    show('#retry', true)
  }
}
window.addEventListener('keydown', (e) => {
  if (e.code === 'Escape' || e.code === 'KeyP') {
    if (!e.repeat && (active || paused)) pause(!paused)
    return
  }
  if (!active || paused) return
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'Enter'].includes(e.code))
    e.preventDefault()
  if (!e.repeat) {
    if (s.mode === 'intro' && ['Space', 'Enter', 'KeyE'].includes(e.code)) s.skip()
    else if (e.code === 'KeyE' || e.code === 'KeyF') s.action()
  }
  keys.add(e.code)
})
window.addEventListener('keyup', (e) => keys.delete(e.code))
function blur() {
  if (active && !paused) pause(true)
  else clear()
}
window.addEventListener('blur', blur)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) blur()
})
const stick = $('#stick')
function move(e) {
  if (joy === e.pointerId) {
    const r = stick.getBoundingClientRect(),
      x = e.clientX - r.left - r.width * 0.5,
      y = e.clientY - r.top - r.height * 0.5
    const m = Math.max(r.width * 0.32, hypot(x, y))
    pad.x = x / m
    pad.y = -y / m
    $('#stick div').style.transform =
      'translate(' + pad.x * r.width * 0.284 + 'px,' + -pad.y * r.width * 0.284 + 'px)'
  }
  if (dragging?.id === e.pointerId) {
    s.look(((e.clientX - dragging.x) * 4.7) / innerWidth, ((e.clientY - dragging.y) * 1.6) / innerHeight)
    dragging.x = e.clientX
    dragging.y = e.clientY
  }
}
window.addEventListener('pointerdown', (e) => {
  if (!active || paused) return
  const el = e.target.closest('#stick,#gas,#brake,#world')
  if (!el) return
  el.setPointerCapture(e.pointerId)
  if (el === stick) {
    joy = e.pointerId
    move(e)
  } else if (el.id === 'world') dragging = { id: e.pointerId, x: e.clientX, y: e.clientY }
  else {
    touches.set(e.pointerId, el)
    el.classList.add('held')
  }
})
window.addEventListener('pointermove', move)
function up(e) {
  if (dragging?.id === e.pointerId) dragging = null
  if (joy === e.pointerId) {
    joy = null
    pad.x = pad.y = 0
    $('#stick div').style.transform = ''
  }
  touches.get(e.pointerId)?.classList.remove('held')
  touches.delete(e.pointerId)
}
for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) window.addEventListener(name, up)
window.addEventListener('contextmenu', (e) => e.preventDefault())
const held = (a, b) => Number(keys.has(a) || keys.has(b))
let lastMap = -Infinity
function loop(now) {
  if (paused) return
  const dt = prev ? min(0.096, (now - prev) / 1000) : 0
  prev = now
  const gas = $('#gas').classList.contains('held'),
    reverse = $('#brake').classList.contains('held')
  const input = {
    x: clamp(held('KeyD', 'ArrowRight') - held('KeyA', 'ArrowLeft') + pad.x, -1, 1),
    y: clamp(
      held('KeyW', 'ArrowUp') -
        held('KeyS', 'ArrowDown') +
        (s.mode === 'car' ? Number(gas) - Number(reverse) : pad.y),
      -1,
      1,
    ),
    run: held('ShiftLeft', 'ShiftRight') || hypot(pad.x, pad.y) > 0.89,
    brake: keys.has('Space') || (gas && reverse),
  }
  for (let left = dt; left > 0; left -= 1 / 90) s.update(min(left, 1 / 90), input)
  audio.update(s, input.y !== 0)
  draw(dt)
  const driving = s.mode === 'car',
    foot = s.mode === 'foot',
    intro = s.mode === 'intro'
  show('#skip', intro)
  show('#hud', !intro)
  if (!intro) {
    $('#hud').classList.toggle('driving', driving)
    show('#action', (driving && abs(s.car.speed) < 1.2) || (foot && s.near()))
    label('#action b', t(driving ? 'exit' : 'enter'))
    show('#pedals', driving)
    show('#speed', driving)
    label('#gear', s.car.speed < -0.1 ? 'R' : s.car.speed > 0.1 ? 'D' : 'P')
    label('#speed strong', Math.round(abs(s.car.speed) * 3.6))
    label('#hints', driving ? t('car') : foot ? t('foot') : '')
    label('#score strong', s.collected.size + ' / ' + targets.length)
    if (now - lastMap >= 50) {
      radar(s)
      lastMap = now
    }
  }
  frame = requestAnimationFrame(loop)
}
