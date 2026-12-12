import { preload } from './assets.js'
import { touch, viewport, measure, toggleSideways, fitDialog } from './viewport.js'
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

import { sound, enable, soundtrack } from './sound.js'
let cast,
  createGame,
  loading = false
document.body.classList.toggle('touch', touch)
const settings = {
  audio: true,
  music: 58,
  quality: true,
  shadows: !touch,
  sensitivity: 100,
  assist: true,
}
try {
  Object.assign(settings, JSON.parse(localStorage.getItem('nan-options')))
} catch {}
let mode = 'menu',
  stage,
  game,
  focusTimer,
  resultReady = 0,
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
  clearTimeout(focusTimer)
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
  resize()
  // Fill the canvas before the browser can show the previous scene.
  if (to === 'viewer' || to === 'over') showCharacter(performance.now())
}
function resize() {
  const wasWide = viewport.width > viewport.height
  const wasTurned = viewport.turned
  measure(['play', 'paused', 'over'].includes(mode))
  // Safari sends resize events for browser chrome as well as real rotations.
  const isWide = viewport.width > viewport.height
  if (wasTurned !== viewport.turned || wasWide !== isWide) game?.clear()
  if (mode !== 'menu') stage?.resize(settings.quality, settings.shadows)
  if (mode === 'play' || mode === 'paused') game?.resize()
  if (mode === 'paused') game.drawScene()
}

let pendingResize = false
function queueResize() {
  pendingResize = true
}
window.addEventListener('resize', queueResize)
window.visualViewport?.addEventListener('resize', queueResize)
window.visualViewport?.addEventListener('scroll', queueResize)
window.addEventListener('orientationchange', queueResize)
// Reserve two-finger movement for the game. Leave menus and dialogs alone.
function blockZoom(e) {
  if (mode === 'play' && e.cancelable) e.preventDefault()
}
for (const type of ['gesturestart', 'gesturechange', 'gestureend'])
  document.addEventListener(type, blockZoom, { capture: true, passive: false })
for (const type of ['touchstart', 'touchmove'])
  $('hud').addEventListener(
    type,
    (e) => {
      if (e.touches.length > 1) blockZoom(e)
    },
    { passive: false },
  )
$('hud').addEventListener(
  'touchend',
  (e) => {
    if (!e.target.closest('#pause,#rotate')) blockZoom(e)
  },
  { passive: false },
)
// A swipe across a control or the release of a gesture from a previous screen
// must not activate a navigation button. Keep keyboard and assistive clicks.
function onTap(button, action) {
  let press
  button.onpointerdown = (e) => {
    // Repeated gameplay taps can still be arriving as the result appears.
    if (mode === 'over' && performance.now() < resultReady) {
      press = null
      return
    }
    press = { id: e.pointerId, x: e.clientX, y: e.clientY }
  }
  button.onpointermove = button.onpointerup = (e) => {
    if (press?.id !== e.pointerId) return
    if (Math.hypot(e.clientX - press.x, e.clientY - press.y) > 13) press = null
    else if (e.type === 'pointerup') press.released = true
  }
  button.onpointercancel = () => (press = null)
  button.onclick = (e) => {
    const intentional = !e.detail || press?.released
    press = null
    if (intentional) action()
  }
}
onTap($('rotate'), () => {
  toggleSideways()
  resize()
})

function dialog(title, html, buttons, panel = '') {
  const modal = $('modal')
  modal.dataset.panel = panel
  $('content').innerHTML = '<h2 id="panelTitle" tabindex="-1">' + title + '</h2>' + html
  buttons.forEach(([label, fn, keepOpen], i) => {
    const b = document.createElement('button')
    b.className = i ? 'minor' : 'cta'
    b.textContent = label
    onTap(b, () => {
      if (!keepOpen) modal.close()
      fn?.()
    })
    $('content').append(b)
  })
  if (!modal.open) modal.showModal()
  $('panelTitle').focus({ preventScroll: true })
  modal.scrollTop = 0
  fitDialog()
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
    shadows: 'Dynamic shadows',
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
              ['Sideways', 'Turn phone or tap below Pause'],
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
function dismiss() {
  if ($('modal').dataset.panel === 'confirm') return pauseMenu()
  $('modal').close()
  back()
}
onTap($('modal').querySelector('.close'), dismiss)
$('modal').oncancel = (e) => {
  e.preventDefault()
  dismiss()
}
function actor(i) {
  index = (i + cast.length) % cast.length
  angle = 0
  $('role').textContent = cast[index].role
  $('name').textContent = cast[index].name
}
// The menu can paint and respond while WebGL code and imagery are on the way.
const runtime = () => import('./runtime.js')
requestAnimationFrame(() => {
  preload().catch(() => {}) // launch() reports a persistent failure and offers a retry
  runtime().catch(() => {})
})
async function launch(viewer = false) {
  if (loading) return
  loading = true
  const loadingScreen = $('loading')
  const cold = !stage || (!viewer && !game)
  if (cold) {
    loadingScreen.hidden = false
    $('menu').inert = $('tools').inert = true
    $('loadText').textContent = 'Loading portraits…'
    $('progress').value = 0
  }
  let phase = 'images'
  try {
    if (!stage) {
      await preload((count, total) => {
        $('progress').value = count
        if (count === total) $('loadText').textContent = 'Preparing the scene…'
      })
      phase = 'code'
      const module = await runtime()
      cast = module.cast
      createGame = module.createGame
      phase = '3d'
      stage = module.engine($('world'))
    }
    phase = '3d'
    if (cold) {
      $('progress').value = 8
      $('loadText').textContent = viewer ? 'Preparing characters…' : 'Opening the gates…'
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    }
    if (viewer) {
      actor(0)
      change('viewer')
    } else {
      game ??= createGame(stage, settings, () => mode === 'play', finish, pause)
      game.reset()
      resume()
      game.frame(0)
      if (document.hidden) pause()
    }
  } catch (error) {
    console.error(error)
    change('menu')
    if (phase === 'images') {
      dialog(
        'Download interrupted',
        '<p>Some images didn’t load. Check your connection and try again.</p>',
        [['Retry', () => launch(viewer)], ['Back']],
      )
    } else {
      dialog(
        phase === 'code' ? 'Game unavailable' : '3D unavailable',
        '<p>Reload the page and try again in a browser with WebGL 2.</p>',
        [['Reload', () => location.reload()], ['Back']],
      )
    }
  } finally {
    loadingScreen.hidden = true
    $('menu').inert = $('tools').inert = false
    loading = false
  }
}
$('cast').onclick = () => launch(true)
$('world').addEventListener('webglcontextlost', () => {
  if (mode === 'play') pause()
})
$('world').addEventListener('webglcontextrestored', queueResize)
onTap($('viewer').querySelector('.close'), back)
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
  if (e.metaKey || e.ctrlKey || e.altKey) return
  if ((e.code === 'Escape' || e.code === 'KeyP') && (mode === 'play' || mode === 'paused')) {
    e.preventDefault()
    if (!e.repeat) mode === 'play' ? pause() : dismiss()
    return
  }
  if ($('modal').open) return
  if (mode === 'viewer') {
    if (e.key === 'Escape') back()
    if (e.key.startsWith('Arrow')) actor(index + (e.key === 'ArrowLeft' ? -1 : 1))
  } else if (mode === 'menu' && e.code === 'Enter' && e.target === document.body) start()
})
function resume() {
  change('play')
  game.lock()
}
function pause() {
  if (mode !== 'play') return
  change('paused')
  pauseMenu()
}
function pauseMenu() {
  dialog(
    'Paused',
    '',
    [
      ['Resume', resume],
      ['Restart', () => confirmExit(true), true],
      ['Main menu', () => confirmExit(false), true],
    ],
    'pause',
  )
}
function confirmExit(restart) {
  dialog(
    restart ? 'Restart run?' : 'Leave run?',
    '<p>Current progress will be lost.</p>',
    [
      [restart ? 'Restart' : 'Main menu', restart ? start : () => change('menu')],
      ['Cancel', pauseMenu, true],
    ],
    'confirm',
  )
}
function finish(win, kills, time) {
  index = win ? 0 : 1
  change('over')
  resultReady = performance.now() + 260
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
onTap($('pause'), pause)
// Brief focus changes from iPhone browser UI are common during play.
// Pause immediately on an actual app or tab switch. A desktop window can
// also lose focus without becoming hidden, so allow a short grace period.
window.addEventListener('blur', () => {
  if (mode !== 'play' || touch) return
  game.clear()
  clearTimeout(focusTimer)
  focusTimer = setTimeout(pause, 300)
})
window.addEventListener('focus', () => clearTimeout(focusTimer))
window.addEventListener('pagehide', pause)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause()
})
$('play').onclick = start
function start() {
  enable(settings.audio, settings.music)
  return launch()
}
function showCharacter(ms) {
  stage.show(index, mode === 'over' ? 0.11 : angle, ms * 0.001, mode === 'over')
}
function frame(ms) {
  requestAnimationFrame(frame)
  if (pendingResize) {
    pendingResize = false
    resize()
  }
  const dt = Math.min(0.06, (ms - prev) / 1000)
  prev = ms
  if (mode === 'play') stage.adapt(dt)
  if (mode === 'viewer' || mode === 'over') showCharacter(ms)
  else if (mode === 'play') game.frame(dt)
}
requestAnimationFrame(frame)
