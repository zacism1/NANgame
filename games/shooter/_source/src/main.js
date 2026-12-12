import { cast } from './portraits.js'
import { createGame } from './game.js'
import './style.css'
import {
  createIcons,
  Volume2,
  VolumeX,
  Settings,
  Play,
  UsersRound,
  Gamepad2,
  ChevronLeft,
  ChevronRight,
  MoveHorizontal,
  HeartPulse,
  Zap,
  Crosshair,
  RotateCw,
  Pause,
  X,
} from 'lucide'
createIcons({
  icons: {
    Volume2,
    VolumeX,
    Settings,
    Play,
    UsersRound,
    Gamepad2,
    ChevronLeft,
    ChevronRight,
    MoveHorizontal,
    HeartPulse,
    Zap,
    Crosshair,
    RotateCw,
    Pause,
    X,
  },
})
const $ = (id) => document.getElementById(id)
const rand = Math.random
function distress() {
  const c = document.createElement('canvas'),
    g = c.getContext('2d')
  c.width = 430
  c.height = 240
  g.fillRect(0, 0, 430, 240)
  g.globalCompositeOperation = 'destination-out'
  for (let i = 0; i < 3800; i++) {
    const x = rand() * 430,
      y = rand() * 240,
      r = rand() ** 8 * 1.2 + 0.35
    g.globalAlpha = rand() * 0.84
    g.fillRect(x, y, r, r * 1.2)
    if (r > 1.4)
      for (let j = 0; j < 10; j++)
        g.fillRect(x + rand() * 5, y + rand() * 4, rand() * 1.3, rand() * 1.3)
  }
  document.documentElement.style.setProperty('--wear', 'url(' + c.toDataURL() + ')')
  for (let i = 0; i < 38; i++) {
    const e = document.createElement('i')
    e.style.cssText =
      'left:' +
      rand() * 95 +
      '%;top:' +
      (50 + rand() * 70) +
      '%;animation-duration:' +
      (4 + rand() * 7) +
      's;animation-delay:-' +
      rand() * 12 +
      's'
    $('embers').append(e)
  }
}
distress()

import { engine } from './engine.js'
import { sound, enable, soundtrack } from './sound.js'
const touch = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0
document.body.classList.toggle('touch', touch)
const settings = { audio: true, music: 58, quality: true, sensitivity: 100, assist: true }
try {
  Object.assign(settings, JSON.parse(localStorage.getItem('nan-options')))
} catch {}
let mode = 'menu',
  stage,
  game,
  index = 0,
  angle = 0,
  prev = 0,
  drag = null
function save() {
  $('audio').classList.toggle('off', !settings.audio)
  try {
    localStorage.setItem('nan-options', JSON.stringify(settings))
  } catch {}
}
save()
document.addEventListener('pointerdown', () => enable(settings.audio, settings.music), {
  capture: true,
})
document.addEventListener('click', (e) => {
  if (e.target.closest('button')) sound('click')
})
$('audio').onclick = () => {
  settings.audio = !settings.audio
  enable(settings.audio, settings.music)
  save()
}
function change(to) {
  mode = to
  soundtrack(to, game?.section() ?? 0)
  document.body.classList.toggle('result', mode === 'over')
  for (const [id, visible] of Object.entries({
    menu: to === 'menu',
    tools: to === 'menu',
    world: to !== 'menu',
    viewer: to === 'viewer',
    hud: to === 'play',
  }))
    $(id).hidden = !visible
  if (to !== 'play') {
    document.exitPointerLock?.()
    game?.clear()
  }
  if (to === 'viewer' || to === 'play') resize()
}
function resize() {
  stage?.resize(settings.quality)
  if (mode === 'play') game?.resize()
}
window.addEventListener('resize', resize)
function dialog(title, html, buttons) {
  $('content').innerHTML = '<h2>' + title + '</h2>' + html
  buttons.forEach(([label, fn], i) => {
    const b = document.createElement('button')
    b.className = i ? 'minor' : 'cta'
    b.textContent = label
    b.onclick = () => {
      $('modal').close()
      fn?.()
    }
    $('content').append(b)
  })
  $('modal').showModal()
}
const rows = (items) =>
  items
    .map(([title, value]) => '<div class="row"><b>' + title + '</b><span>' + value + '</span></div>')
    .join('')
$('prefs').onclick = () => {
  const options = {
    audio: 'Master sound',
    music: 'Music volume',
    assist: 'Aim assist',
    quality: 'High resolution',
    sensitivity: 'Look sensitivity',
  }
  const html = Object.entries(options)
    .map(
      ([key, title]) =>
        '<label class="row">' +
        title +
        '<input id="set-' +
        key +
        '" ' +
        (key === 'music'
          ? 'type="range" min="0" max="100" value="' + settings[key] + '"'
          : key === 'sensitivity'
            ? 'type="range" min="30" max="180" value="' + settings[key] + '"'
            : 'type="checkbox" ' + (settings[key] ? 'checked' : '')) +
        '></label>',
    )
    .join('')
  dialog('Settings', html, [['Done']])
  Object.keys(options).forEach(
    (key) =>
      ($('set-' + key).oninput = (e) => {
        settings[key] = e.target.type === 'range' ? +e.target.value : e.target.checked
        enable(settings.audio, settings.music)
        save()
      }),
  )
}
$('guide').onclick = () =>
  dialog(
    'How to play',
    "<p>You're Zac. Clear Nan’s guards in each yard to raise the gate. Get through the last gate to reach the forest.</p>" +
      rows(
        touch
          ? [
              ['Move', 'Left thumbstick'],
              ['Look', 'Drag on the right'],
              ['Fire', 'Hold the crosshair'],
              ['Reload', 'Tap the circular arrow'],
            ]
          : [
              ['Move', 'W A S D'],
              ['Look', 'Mouse, drag or arrows'],
              ['Fire', 'Click or hold Space'],
              ['Reload', 'R'],
              ['Pause', 'P or Esc'],
            ],
      ) +
      '<p>Dodge red pulses. Walk over green kits for health and blue cells for an instant reload. Your sidearm also reloads when empty.</p>',
    [['Play', start]],
  )
function back() {
  if (mode === 'paused') resume()
  else if (mode === 'over' || mode === 'viewer') change('menu')
}
$('modal').querySelector('.close').onclick = () => {
  $('modal').close()
  back()
}
$('modal').oncancel = () => back()
function actor(i) {
  index = (i + cast.length) % cast.length
  angle = 0
  $('role').textContent = cast[index].role
  $('name').textContent = cast[index].name
}
function init() {
  if (stage) return true
  try {
    stage = engine($('world'))
    return true
  } catch (e) {
    console.error(e)
    dialog(
      '3D unavailable',
      '<p>Enable WebGL 2 in your browser or try Safari on a recent iPhone.</p>',
      [['Back']],
    )
    return false
  }
}
$('cast').onclick = () => {
  if (init()) {
    actor(0)
    change('viewer')
  }
}
$('viewer').querySelector('.close').onclick = back
for (const b of document.querySelectorAll('#viewer .prev,#viewer .next'))
  b.onclick = () => actor(index + (b.classList.contains('next') ? 1 : -1))
$('viewer').onpointerdown = (e) => {
  if (e.target.closest('button')) return
  drag = e.clientX
  $('viewer').setPointerCapture(e.pointerId)
}
$('viewer').onpointermove = (e) => {
  if (drag === null) return
  angle += (e.clientX - drag) * 0.011
  drag = e.clientX
}
$('viewer').onlostpointercapture = () => (drag = null)
document.addEventListener('keydown', (e) => {
  if ($('modal').open) return
  if (mode === 'viewer') {
    if (e.key === 'Escape') back()
    if (e.key.startsWith('Arrow')) actor(index + (e.key === 'ArrowLeft' ? -1 : 1))
  } else if (mode === 'play' && (e.code === 'Escape' || e.code === 'KeyP')) pause()
  else if (mode === 'menu' && e.code === 'Enter' && e.target === document.body) start()
})
function resume() {
  change('play')
  game.lock()
}
function pause() {
  if (mode !== 'play') return
  change('paused')
  dialog('Paused', '', [
    ['Resume', resume],
    ['Restart', start],
    ['Main menu', () => change('menu')],
  ])
}
function finish(win, kills, time) {
  index = win ? 0 : 1
  change('over')
  sound(win ? 'win' : 'loss')
  dialog(
    win ? 'You escaped!' : 'Busted!',
    (win
      ? '<p>You made it to the forest. Nan wants a rematch.</p>'
      : '<p>Nan caught you. Back to the cell block.</p>') +
      rows([
        ['Guards cleared', kills + ' / 7'],
        ['Time', Math.floor(time / 60) + ':' + String(Math.floor(time % 60)).padStart(2, '0')],
      ]),
    [
      [win ? 'Play again' : 'Try again', start],
      ['Main menu', () => change('menu')],
    ],
  )
}
$('pause').onclick = pause
window.addEventListener('blur', pause)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause()
})
$('play').onclick = start
function start() {
  if (!init()) return
  enable(settings.audio, settings.music)
  game ??= createGame(stage, settings, () => mode === 'play', finish, pause)
  game.reset()
  resume()
}
function frame(ms) {
  requestAnimationFrame(frame)
  const dt = Math.min(0.06, (ms - prev) / 1000)
  prev = ms
  if (mode === 'viewer' || mode === 'over')
    stage.show(index, mode === 'over' ? 0.11 : angle, ms * 0.001, mode === 'over')
  else if (mode === 'play') game.frame(dt)
}
requestAnimationFrame(frame)
