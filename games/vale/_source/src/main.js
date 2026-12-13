import '@fontsource/cinzel/latin-700.css'
import '@fontsource/cinzel/latin-800.css'
import '@fontsource/alegreya-sans/latin-700.css'
import './style.css'
import {
  createIcons,
  createElement,
  ArrowLeft,
  Flame,
  BookOpen,
  Coins,
  Pause,
  Map as MapIcon,
  Footprints,
  Hand,
  Volume2,
  VolumeX,
  ChessKnight,
  PawPrint,
  Scroll,
  Gem,
  Crown,
  X,
  Check,
  ShoppingBag,
} from 'lucide'
import { preload } from './assets.js'
import {
  vaults,
  camps,
  river,
  crossings,
  size,
  near,
  clamp,
  tau,
  PI,
  atan2,
  hypot,
  sin,
  cos,
} from './land.js'
import { trial, chess } from './trials.js'
const icons = {
  ArrowLeft,
  Flame,
  BookOpen,
  Coins,
  Pause,
  Map: MapIcon,
  Footprints,
  Hand,
  Volume2,
  VolumeX,
  ChessKnight,
  PawPrint,
  Scroll,
  Gem,
  Crown,
  X,
  Check,
  ShoppingBag,
}
createIcons({ icons })
const icon = (name) =>
  createElement(
    icons[
      name
        .split('-')
        .map((w) => w[0].toUpperCase() + w.slice(1))
        .join('')
    ],
  ).outerHTML
const $ = (sel) => document.querySelector(sel),
  on = (sel, fn) => ($(sel).onclick = fn)
const key = 'embervale-v1'
const blank = () => ({
  x: 0,
  z: 97,
  yaw: 0,
  gold: 0,
  xp: 0,
  energy: 100,
  seals: [],
  vaults: [],
  visited: [0],
  gems: [],
  pets: [],
  moves: [],
  wins: 0,
  boots: false,
  goal: 0,
  won: false,
})
let s = blank(),
  loaded = false,
  muted = false,
  storage = true
try {
  const saved = localStorage.getItem(key)
  if (saved) {
    s = { ...s, ...JSON.parse(saved) }
    loaded = true
  }
  muted = localStorage.getItem('vale-sound') === 'off'
} catch {
  storage = false
}
let audio,
  world,
  started = false,
  paused = true,
  view,
  atlas,
  prev = 0,
  clock = 0,
  lastCamp = -1,
  target = null
function save() {
  if (!started) return
  try {
    localStorage.setItem(key, JSON.stringify(s))
    loaded = true
  } catch {
    storage = false
  }
}
function tone(freq, len = 0.19, volume = 0.06) {
  if (muted || !audio) return
  const o = audio.createOscillator(),
    g = audio.createGain()
  o.type = 'sine'
  o.frequency.value = freq
  g.gain.value = volume
  g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + len)
  o.connect(g).connect(audio.destination)
  o.start()
  o.stop(audio.currentTime + len)
}
function sound() {
  if (!audio && window.AudioContext) audio = new AudioContext()
  audio?.resume()
}
function toggleSound() {
  muted = !muted
  try {
    localStorage.setItem('vale-sound', muted ? 'off' : 'on')
  } catch {}
  sound()
  tone(510)
  $('.audio').innerHTML = icon(muted ? 'volume-x' : 'volume2')
}
$('.audio').innerHTML = icon(muted ? 'volume-x' : 'volume2')
on('.audio', toggleSound)
for (let i = 0; i < 48; i++) {
  const p = document.createElement('i')
  p.style.cssText =
    'left:' +
    Math.random() * 99 +
    '%;animation-delay:-' +
    Math.random() * 9 +
    's;animation-duration:' +
    (4 + Math.random() * 6) +
    's'
  $('#embers').append(p)
}
const keys = new Set(),
  motion = { forward: 0, side: 0, turn: 0, run: false, dx: 0, dy: 0, zoom: 0 }
let drag,
  joy,
  sprint = false,
  sx = 0,
  sy = 0
function reset() {
  keys.clear()
  drag = joy = null
  sx = sy = 0
  sprint = false
  $('#stick div').style.translate = ''
  motion.dx = motion.dy = motion.zoom = 0
}
let handlers = {},
  timer,
  dispose
function clear() {
  clearTimeout(timer)
  dispose?.()
  dispose = null
}
function show(title, text, actions = {}, type = '') {
  clear()
  reset()
  paused = true
  save()
  $('#overlay').hidden = false
  const p = $('#panel')
  p.className = type
  p.innerHTML =
    '<button id="close" data-act="close" aria-label="Close">' +
    icon('x') +
    '</button><h2 id="heading">' +
    title +
    '</h2>' +
    text
  handlers = { close, ...actions }
  p.scrollTop = 0
}
function close() {
  clear()
  $('#overlay').hidden = true
  paused = !started
  reset()
  save()
  prev = performance.now()
}
$('#panel').onclick = (e) => {
  const b = e.target.closest('[data-act]')
  if (b && !b.disabled) handlers[b.dataset.act]?.(+b.dataset.index)
}
const btn = (text, act, i = 0, cls = 'choice') =>
  '<button class="' + cls + '" data-act="' + act + '" data-index="' + i + '">' + text + '</button>'
const ui = {
  show,
  close,
  btn,
  icon,
  tone,
  save,
  after(fn, ms) {
    clearTimeout(timer)
    timer = setTimeout(fn, ms)
  },
  cleanup(fn) {
    dispose = fn
  },
}
let toastTimer, locTimer
function toast(msg) {
  $('#toast').textContent = msg
  $('#toast').style.opacity = 1
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => ($('#toast').style.opacity = 0), 3500)
}
function help() {
  show(
    'How to play',
    '<div class="story"><p>After breaking out of jail, Zac finds Nan at every fire in the vale. Earn five seals from the camp keepers, then visit the Temple of Dawn.</p><p><b>Move</b> with WASD or the left thumbstick. Drag the view or turn with ← →. Hold Shift or the footprints to sprint. Scroll to zoom.</p><p><b>Interact</b> with E or tap a nearby name. Look for the golden flame at each camp. Find Chess Nan at the checkered table. Gold diamonds on the map mark optional puzzle vaults.</p><p><b>Map (M)</b> tracks a camp or takes you back to a fire you’ve found. <b>Journal (J)</b> lists rewards. Esc pauses.</p></div>' +
      btn('Got it', 'close', 0, 'gold'),
  )
}
function pause() {
  show(
    'Rest by the fire',
    '<p class="note">' +
      (storage
        ? 'Progress saved on this device.'
        : 'Storage unavailable. Keep this tab open to keep your progress.') +
      '</p>' +
      btn('Resume', 'close', 0, 'gold') +
      btn('How to play', 'help') +
      btn(muted ? 'Sound off' : 'Sound on', 'sound') +
      btn('Return to camp', 'home') +
      btn('Title screen', 'title') +
      btn('Start over', 'reset'),
    {
      help,
      sound: () => {
        toggleSound()
        pause()
      },
      home: () => travel(s.visited.at(-1)),
      title: () => {
        save()
        started = false
        close()
        $('#hud').hidden = true
        $('#title').hidden = false
        $('#play').textContent = 'Continue'
      },
      reset: () =>
        show(
          'Start over?',
          '<p>This clears all progress, including your saved chess game.</p>' +
            btn('Keep playing', 'close') +
            btn('Clear and restart', 'yes'),
          {
            yes: () => {
              s = Object.assign(s, blank())
              lastCamp = -1
              travel(0)
            },
          },
        ),
    },
  )
}
function journal() {
  show(
    'Zac’s journal',
    '<p>' +
      (s.won
        ? 'The temple is lit. You are Keeper of the Vale.'
        : 'Win all five seals and light the Temple of Dawn.') +
      '</p>' +
      camps
        .map(
          (c) =>
            '<div>' +
            ((c.id === 5 ? s.won : s.seals.includes(c.id)) ? '✓' : '◇') +
            ' ' +
            c.name +
            ' · ' +
            Math.round(near(s, c)) +
            ' m</div>',
        )
        .join('') +
      '<p>' +
      s.gold +
      ' gold · ' +
      s.xp +
      ' XP · ' +
      s.wins +
      ' chess wins<br>' +
      s.pets.length +
      ' animals befriended · ' +
      s.gems.length +
      ' shards<br>' +
      s.vaults.length +
      ' / ' +
      vaults.length +
      ' sun vaults opened</p><p class="note">' +
      (s.boots ? 'Trail boots equipped · 35% faster' : 'Spend 45 gold on trail boots at Merchant Nan.') +
      '</p>' +
      btn('Open map', 'map'),
    { map: mapView },
  )
}
function baseMap() {
  atlas = document.createElement('canvas')
  atlas.width = atlas.height = 1024
  const ctx = atlas.getContext('2d'),
    f = 1024 / (size * 2)
  ctx.drawImage(world.terrain, 0, 0)
  ctx.translate(512, 512)
  ctx.scale(f, f)
  ctx.fillStyle = '#17382977'
  ctx.fillRect(-size, -size, 2 * size, 2 * size)
  ctx.beginPath()
  for (let i = -size; i <= size; i++) ctx.lineTo(i, river(i))
  ctx.lineWidth = 14
  ctx.strokeStyle = '#38b4bb'
  ctx.stroke()
  ctx.fillStyle = '#d9aa65'
  for (let x of crossings) ctx.fillRect(x - 3, river(x) - 22, 6, 44)
}
function drawMap(canvas, mini) {
  const w = canvas.width,
    ctx = canvas.getContext('2d'),
    f = mini ? w / 142 : w / (size * 2)
  ctx.save()
  ctx.fillStyle = '#113b42'
  ctx.fillRect(0, 0, w, w)
  ctx.translate(w / 2, w / 2)
  ctx.scale(f, f)
  if (mini) ctx.translate(-s.x, -s.z)
  ctx.drawImage(atlas, -size, -size, 2 * size, 2 * size)
  for (const c of camps) {
    ctx.fillStyle = c.id === s.goal ? '#ffcf4c' : s.visited.includes(c.id) ? '#57f6cd' : '#ffefbb'
    ctx.strokeStyle = '#261f0a'
    ctx.lineWidth = mini ? 1 : 2
    ctx.beginPath()
    ctx.arc(c.x, c.z, mini ? 4.5 : 13, 0, tau)
    ctx.fill()
    ctx.stroke()
    if (!mini) {
      ctx.fillStyle = '#211f0c'
      ctx.textAlign = 'center'
      ctx.font = 'bold 18px sans-serif'
      ctx.fillText(c.id + 1, c.x, c.z + 6)
    }
  }
  for (const v of vaults)
    if (!s.vaults.includes(v.id)) {
      ctx.save()
      ctx.translate(v.x, v.z)
      ctx.rotate(PI / 4)
      ctx.fillStyle = '#ffc049'
      ctx.strokeStyle = '#684223'
      ctx.lineWidth = 1
      const d = mini ? 3 : 5
      ctx.fillRect(-d, -d, 2 * d, 2 * d)
      ctx.strokeRect(-d, -d, 2 * d, 2 * d)
      ctx.restore()
    }
  if (mini)
    for (const g of view?.active || []) {
      ctx.fillStyle = g.kind === 'chess' ? 'white' : g.kind === 'gem' ? 'cyan' : '#ffc438'
      ctx.fillRect(g.x - 1, g.z - 1, 2, 2)
    }
  ctx.translate(s.x, s.z)
  ctx.rotate(s.yaw)
  ctx.scale(mini ? 1 : 1.85, mini ? 1 : 1.85)
  ctx.fillStyle = '#fff'
  ctx.strokeStyle = '#1b2636'
  ctx.lineWidth = 1.2
  ctx.beginPath()
  ctx.moveTo(0, -9)
  ctx.lineTo(-6, 7)
  ctx.lineTo(0, 4)
  ctx.lineTo(6, 7)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()
  ctx.restore()
}
function travel(i) {
  if (!s.visited.includes(i)) return
  const c = camps[i]
  s.x = c.x
  s.z = c.z + 7
  s.yaw = 0
  world.turn(0)
  lastCamp = -1
  close()
}
function mapView() {
  const target = camps[s.goal]
  show(
    'Embervale',
    '<canvas id="atlas" width="688" height="688"></canvas><div class="stack">' +
      camps
        .map((c) =>
          btn(c.id + 1 + ' · ' + c.name, 'track', c.id, c.id === s.goal ? 'choice tracked' : 'choice'),
        )
        .join('') +
      '</div><p class="note">' +
      Math.round(near(s, target)) +
      ' m to ' +
      target.name +
      ' · ' +
      (s.visited.includes(s.goal) ? 'Fire found' : 'Visit to unlock travel') +
      '</p>' +
      btn(
        s.visited.includes(s.goal) ? 'Travel to ' + target.name : 'Track ' + target.name,
        s.visited.includes(s.goal) ? 'travel' : 'close',
        s.goal,
        'gold',
      ),
    {
      track: (i) => {
        s.goal = i
        mapView()
      },
      travel,
    },
    'worldmap',
  )
  drawMap($('#atlas'), false)
}
function reward(amt, xp) {
  s.gold += amt
  s.xp += xp
  tone(658, 0.44)
  setTimeout(() => tone(880, 0.62), 160)
  save()
}
const stories = [
  'I thought I’d escaped, too. Then I met the other twenty-three Nans.',
  'Every crossing puzzle has a safe path. Remember where you fell.',
  'At the stone game, leave a multiple of one more than the most Nan can take.',
  'The glow on the river marks three timber bridges. Or just swim.',
  'Each jade shard is worth eight gold. I keep mine under the chessboard.',
  'The council left one last puzzle in the fire. Only the keeper of five seals can see it.',
]
function interact(o = view?.nearby) {
  if (paused) return
  if (!o) {
    toast('Move closer to a Nan, animal or jade shard.')
    return
  }
  if (near(s, o) > o.range) {
    toast('Get closer to ' + o.name + ' to interact.')
    return
  }
  if (o.kind === 'vault') {
    if (s.vaults.includes(o.id)) return
    const type = ['echo', 'embers', 'stones', 'trail'][Math.floor(Math.random() * 4)]
    return trial(type, ui, () => {
      s.vaults.push(o.id)
      reward(30, 40)
      show('Vault unlocked', '<p>+30 gold · +40 XP</p>' + btn('Continue', 'close', 0, 'gold'))
    })
  }
  if (o.kind === 'gem') {
    if (!s.gems.includes(o.id)) {
      s.gems.push(o.id)
      reward(8, 12)
      toast('Jade shard · +8 gold')
    }
    return
  }
  if (o.kind === 'pet') {
    if (!s.pets.includes(o.id)) {
      s.pets.push(o.id)
      reward(5, 10)
      toast(o.name + ' befriended · +5 gold')
    } else toast('Your ' + o.name.toLowerCase() + ' friend remembers you.')
    return
  }
  if (o.kind === 'chess') return chess(s, ui)
  if (o.kind === 'story')
    return show(o.name, '<p>“' + stories[o.c.id] + '”</p>' + btn('View journal', 'log'), { log: journal })
  if (o.kind === 'shop')
    return show(
      o.name,
      '<p>“That orange suit is easy to spot in the jungle, Zac.”</p><p><b>' +
        s.gold +
        ' gold</b></p><p>Trail boots increase movement speed by 35%.</p>' +
        (s.boots
          ? '<p>Boots equipped</p>'
          : s.gold >= 45
            ? btn('Buy boots · 45 gold', 'buy', 0, 'gold')
            : '<p class="note">You need ' + (45 - s.gold) + ' more gold.</p>') +
        btn('Leave', 'close'),
      {
        buy: () => {
          s.gold -= 45
          s.boots = true
          close()
          toast('Trail boots equipped')
        },
      },
    )
  const c = o.c,
    final = c.id === 5,
    done = final ? s.won : s.seals.includes(c.id)
  if (final && s.seals.length < 5)
    return show(
      'The gate is sealed',
      '<p>“You have ' +
        s.seals.length +
        ' seals, Zac. Return with all five.”</p>' +
        btn('Find the camps', 'map'),
      { map: mapView },
    )
  show(
    o.name,
    '<p class="note">' +
      c.name +
      '</p><p>“' +
      [
        'You got past my jail doors, Zac. Let’s see if you can keep nine fires lit at once.',
        'Listen to the forest and repeat its song.',
        'Last stone wins, Zac. You choose how many to take.',
        'Can you find a way through the mist? Mind the traps.',
        'One more fire, Zac. Make every ember glow.',
        'Five seals. One last flame. Light the old temple, Zac.',
      ][c.id] +
      '”</p>' +
      btn(
        done ? 'Replay · 8 gold' : final ? 'Awaken the temple' : 'Attempt trial · 20 gold',
        'trial',
        0,
        'gold',
      ),
    {
      trial: () =>
        trial(c.trial, ui, () => {
          if (!done) {
            if (final) s.won = true
            else s.seals.push(c.id)
          }
          s.goal = camps.find((k) => !s.seals.includes(k.id)).id
          const coins = done ? 8 : final ? 100 : 20
          reward(coins, done ? 15 : final ? 160 : 50)
          show(
            final ? 'Keeper of the Vale' : done ? 'Trial complete' : 'Seal earned',
            '<p>' +
              (final
                ? 'The temple shines again. The council names Zac Keeper of the Vale. The jungle is still yours to explore.'
                : c.name + ' · ' + s.seals.length + ' of 5 seals') +
              '</p><p><b>+' +
              coins +
              ' gold</b></p>' +
              btn('Continue', 'close', 0, 'gold') +
              btn('Map', 'map'),
            { map: mapView },
          )
        }),
    },
  )
}
const badges = {
  vault: 'crown',
  chess: 'chess-knight',
  trial: 'flame',
  story: 'scroll',
  shop: 'shopping-bag',
  gem: 'gem',
  pet: 'paw-print',
}
const labels = new Map()
function hud() {
  const { camp, active, nearby } = view
  if (near(s, camp) < 12 && camp.id !== lastCamp) {
    lastCamp = camp.id
    if (!s.visited.includes(camp.id)) {
      s.visited.push(camp.id)
      reward(10, 20)
      toast('Fast travel unlocked · +10 gold')
    }
    $('#location').textContent = camp.name
    $('#location').style.opacity = 1
    clearTimeout(locTimer)
    locTimer = setTimeout(() => ($('#location').style.opacity = 0), 2200)
  }
  if (near(s, camp) > 18) lastCamp = -1
  const goal = camps[s.goal]
  const angle = atan2(goal.x - s.x, s.z - goal.z) + s.yaw - PI / 2
  $('#arrow').style.rotate = angle + 'rad'
  $('#aim').textContent =
    near(s, goal) < 12
      ? s.won
        ? 'Keeper of the Vale'
        : goal.nan + ' · ' + s.seals.length + '/5 seals'
      : goal.name + ' · ' + Math.round(near(goal, s)) + ' m'
  $('#gold').textContent = s.gold
  $('#level').textContent = 1 + Math.floor(s.xp / 100)
  $('#energy').style.width = s.energy + '%'
  $('#xp').style.width = (s.xp % 100) + '%'
  $('#verb').textContent = nearby
    ? {
        vault: 'Unlock',
        chess: 'Play chess',
        pet: 'Befriend',
        gem: 'Collect',
        trial: 'Talk',
        shop: 'Trade',
        story: 'Listen',
      }[nearby.kind]
    : 'Interact'
  $('#use').classList.toggle('ready', !!nearby)
  for (const [o, el] of labels)
    if (!active.includes(o)) {
      el.remove()
      labels.delete(o)
    }
  const area = []
  for (const o of active) {
    let el = labels.get(o)
    if (!el) {
      el = document.createElement('button')
      el.innerHTML = icon(badges[o.kind]) + '<span>' + o.name + '</span>'
      $('#markers').append(el)
      el.onclick = () => interact(o)
      labels.set(o, el)
    }
    const p = world.project(o)
    el.hidden = !p || ((o.kind === 'pet' || o.kind === 'story' || o.kind === 'shop') && near(o, s) > 5.3)
    if (el.hidden) continue
    el.classList.toggle('selected', o === nearby)
    let [x, y] = p
    for (const [a, b] of area) if (Math.abs(a - x) < 125 && Math.abs(b - y) < 35) y = b - 36
    area.push([x, y])
    el.style.left = x + 'px'
    el.style.top = y + 'px'
  }
  drawMap($('#mini canvas'), true)
}
const held = (...k) => +k.some((a) => keys.has(a))
function frame(now) {
  requestAnimationFrame(frame)
  if (paused) return
  const dt = clamp((now - prev) / 1000, 0, 0.08)
  prev = now
  clock += dt
  motion.forward = held('w', 'arrowup') - held('s', 'arrowdown') - sy
  motion.side = held('d') - held('a') + sx
  motion.run = held('shift') || sprint
  motion.turn = held('arrowleft') - held('arrowright')
  view = world.update(dt, motion)
  motion.dx = motion.dy = motion.zoom = 0
  hud()
  if (clock > 3) {
    clock = 0
    save()
    tone([220, 293.66, 330, 392, 440][Math.floor(Math.random() * 5)], 2.7, 0.022)
  }
}
window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase()
  if (k === 'escape') {
    if (!$('#overlay').hidden) close()
    else if (started) pause()
    return
  }
  if (paused || e.repeat) return
  keys.add(k)
  if (k === 'e' || k === ' ') {
    e.preventDefault()
    interact()
  }
  if (k === 'm') mapView()
  if (k === 'j') journal()
  if (k === 'p') pause()
})
window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()))
window.addEventListener('blur', () => {
  reset()
  if (!paused) pause()
})
window.addEventListener('pagehide', save)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    save()
    if (!paused) pause()
    audio?.suspend()
  } else if (started) audio?.resume()
})
const game = $('#game'),
  stick = $('#stick')
game.onpointerdown = (e) => {
  if (!paused) {
    drag = e
    game.setPointerCapture(e.pointerId)
  }
}
game.onpointermove = (e) => {
  if (e.pointerId === drag?.pointerId) {
    motion.dx += e.clientX - drag.clientX
    motion.dy += e.clientY - drag.clientY
    drag = e
  }
}
game.onlostpointercapture = () => (drag = null)
game.onwheel = (e) => {
  if (!paused) motion.zoom += e.deltaY * 0.007
}
stick.onpointerdown = (e) => {
  joy = e.pointerId
  stick.setPointerCapture(joy)
  stick.onpointermove(e)
}
stick.onpointermove = (e) => {
  if (joy !== e.pointerId) return
  const r = stick.getBoundingClientRect(),
    dx = e.clientX - r.left - r.width / 2,
    dy = e.clientY - r.top - r.height / 2
  const d = Math.max(32, hypot(dx, dy))
  sx = dx / d
  sy = dy / d
  stick.firstChild.style.translate = sx * 32 + 'px ' + sy * 32 + 'px'
}
stick.onlostpointercapture = () => {
  joy = null
  sx = sy = 0
  stick.firstChild.style.translate = ''
}
$('#run').onpointerdown = (e) => {
  sprint = true
  $('#run').setPointerCapture(e.pointerId)
}
$('#run').onlostpointercapture = () => (sprint = false)
on('#map', mapView)
on('#mini', mapView)
on('#objective', mapView)
on('#journal', journal)
on('#use', () => interact())
on('#pause', pause)
on('#help', help)
const play = $('#play')
if (loaded) play.textContent = 'Continue'
on('#play', async () => {
  sound()
  tone(330, 0.5)
  play.disabled = true
  play.textContent = 'Entering…'
  try {
    if (!world) {
      const [{ world: make }] = await Promise.all([import('./world.js'), preload()])
      world = make(game, s)
      baseMap()
    }
    view = world.update(0.016, motion)
    hud()
    started = true
    $('#title').hidden = true
    $('#hud').hidden = false
    close()
    if (!storage) toast('Saving unavailable on this device.')
    else if (!s.seals.length) toast('Approach Warden Nan by the fire.')
  } catch (err) {
    console.error(err)
    show(
      'Couldn’t enter the vale',
      '<p>Check your connection and WebGL 2 support, then try again.</p>' + btn('Retry', 'retry'),
      {
        retry: () => {
          close()
          play.click()
        },
      },
    )
  } finally {
    play.disabled = false
    play.textContent = 'Continue'
  }
})
requestAnimationFrame(frame)
