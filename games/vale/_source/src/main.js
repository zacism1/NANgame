import { graphicsMenu, graphicsLabel } from './graphics.js'
import { gamesJournal } from './festival.js'
import { beachGame } from './beach.js'
import { journalCards, openCards, unlockBanner } from './cards.js'
import { games, title as gameTitle, prize } from './expeditions.js'
import { initLanguage, tr, text } from './language.js'
import '@fontsource/cinzel/latin-700.css'
import '@fontsource/cinzel/latin-800.css'
import '@fontsource/alegreya-sans/latin-700.css'
import './style.css'
import { menuEffects } from './menu.js'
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
  Share2,
  Copy,
  Download,
} from 'lucide'
import { preload } from './assets.js'
import {
  sites,
  cove,
  places,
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
  Share2,
  Copy,
  Download,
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
  beachWins: {},
  foundCove: false,
  boots: false,
  relics: [],
  site: null,
  gear: [],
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
initLanguage(() => loaded, menuEffects($('#title'), s))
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
    '<button id="close" data-act="close" aria-label="' +
    tr('Close') +
    '">' +
    icon('x') +
    '</button><h2 id="heading">' +
    tr(title) +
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
  '<button class="' + cls + '" data-act="' + act + '" data-index="' + i + '">' + tr(text) + '</button>'
const ui = {
  festival: (percent) => openCards(s, ui, percent, true),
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
  $('#toast').textContent = tr(msg)
  $('#toast').style.opacity = 1
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => ($('#toast').style.opacity = 0), 3500)
}
function help() {
  show(
    'How to play',
    text(
      '<div class="story"><p>After breaking out of jail, Zac finds Nan at every fire in the vale. Earn five seals from the camp keepers, then visit the Temple of Dawn.</p><p><b>Move</b> with WASD or the left thumbstick. Drag the view or turn with ← →. Hold Shift or the footprints to sprint. Scroll to zoom.</p><p><b>Interact</b> with E or tap a nearby name. Look for the golden flame at each camp. Find Chess Nan at the checkered table. Gold diamonds on the map mark optional puzzle vaults.</p><p><b>Map (M)</b> tracks a camp or takes you back to a fire you’ve found. <b>Journal (J)</b> lists rewards. Esc pauses.</p></div>',
      '<div class="story"><p>พอแหกคุกออกมาได้ แซคก็เจอแนนอยู่ข้างกองไฟทุกกองในหุบเขา สะสมตราจากผู้ดูแลค่ายทั้งห้า แล้วไปที่วิหารรุ่งอรุณ</p><p><b>เดิน</b> ด้วยปุ่ม WASD หรือจอยซ้าย ลากหน้าจอหรือกด ← → เพื่อหันมอง กด Shift หรือปุ่มรอยเท้าค้างเพื่อวิ่งเร็ว หมุนล้อเมาส์เพื่อซูม</p><p><b>โต้ตอบ</b> ด้วยปุ่ม E หรือแตะชื่อที่อยู่ใกล้ มองหาเปลวไฟสีทองในแต่ละค่าย แนนเซียนหมากรุกนั่งรออยู่ที่โต๊ะหมากรุกสากล สัญลักษณ์ข้าวหลามตัดสีทองบนแผนที่คือห้องสมบัติที่มีปริศนาพิเศษ</p><p><b>แผนที่ (M)</b> ใช้นำทางไปค่ายหรือเดินทางกลับกองไฟที่เคยพบ ดูรางวัลใน<b>บันทึก (J)</b> กด Esc เพื่อพักเกม</p></div>',
    ) +
      '<p>' +
      text(
        'Choose Expeditions on the map to track a relic. Win at its shrine to unlock the power and fast travel.',
        'เลือกการสำรวจบนแผนที่เพื่อตามหาของวิเศษ ชนะเกมที่ศาลเจ้าเพื่อปลดล็อกพลังและการเดินทางด่วน',
      ) +
      '</p>' +
      btn('Got it', 'close', 0, 'gold'),
  )
}
function pause() {
  show(
    'Rest by the fire',
    '<p class="note">' +
      (storage
        ? text('Progress saved on this device.', 'บันทึกเกมไว้ในอุปกรณ์นี้แล้ว')
        : text(
            'Storage unavailable. Keep this tab open to keep your progress.',
            'บันทึกเกมไม่ได้ โปรดเปิดแท็บนี้ไว้เพื่อเล่นต่อ',
          )) +
      '</p>' +
      btn('Resume', 'close', 0, 'gold') +
      btn(text('Graphics', 'กราฟิก') + ' · ' + graphicsLabel(world.graphics.mode), 'graphics') +
      btn('View journal', 'log') +
      btn('How to play', 'help') +
      btn(muted ? 'Sound off' : 'Sound on', 'sound') +
      btn('Return to camp', 'home') +
      btn('Title screen', 'title') +
      btn('Start over', 'reset'),
    {
      help,
      graphics: () => graphicsMenu(world, ui),
      log: journal,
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
        // Recreate translated world labels if the player changes language here.
        $('#markers').replaceChildren()
        labels.clear()
        lastCamp = -1
        $('#location').style.opacity = 0
        $('#toast').style.opacity = 0
        $('#title').hidden = false
        $('#play').textContent = tr('Continue')
      },
      reset: () =>
        show(
          'Start over?',
          text(
            '<p>This clears all progress, including your saved chess game.</p>',
            '<p>ความคืบหน้าทั้งหมดจะถูกลบ รวมถึงเกมหมากรุกที่บันทึกไว้</p>',
          ) +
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
const cards = (percent) => openCards(s, ui, percent)
function journal() {
  show(
    'Zac’s journal',
    journalCards(s, ui) +
      gamesJournal(s, ui) +
      '<p>' +
      (s.won
        ? text('The temple is lit. You are Keeper of the Vale.', 'วิหารสว่างไสวแล้ว คุณคือผู้พิทักษ์หุบเขา')
        : text('Win all five seals and light the Temple of Dawn.', 'สะสมตราทั้งห้าแล้วจุดไฟที่วิหารรุ่งอรุณ')) +
      '</p>' +
      camps
        .map(
          (c) =>
            '<div>' +
            ((c.id === 5 ? s.won : s.seals.includes(c.id)) ? '✓' : '◇') +
            ' ' +
            tr(c.name) +
            ' · ' +
            Math.round(near(s, c)) +
            text(' m</div>', ' ม.</div>'),
        )
        .join('') +
      '<p>' +
      text(
        `${s.gold} gold · ${s.xp} XP · ${s.wins} chess wins<br>${s.pets.length} animals befriended · ${s.gems.length} shards<br>${s.vaults.length} / ${vaults.length} sun vaults opened`,
        `${s.gold} ทอง · ${s.xp} XP · ชนะหมากรุก ${s.wins} ครั้ง<br>ผูกมิตรกับสัตว์ ${s.pets.length} ตัว · เศษหยก ${s.gems.length} ชิ้น<br>เปิดห้องสมบัติแล้ว ${s.vaults.length} จาก ${vaults.length} ห้อง`,
      ) +
      '</p><p class="note">' +
      (s.boots
        ? text('Trail boots equipped · 35% faster', 'สวมรองเท้าเดินป่าแล้ว · เร็วขึ้น 35%')
        : text(
            'Spend 45 gold on trail boots at Merchant Nan.',
            'ซื้อรองเท้าเดินป่าจากแม่ค้าแนนได้ในราคา 45 ทอง',
          )) +
      '</p>' +
      '<p><b>' +
      text('Expeditions', 'การสำรวจ') +
      ' · ' +
      s.relics.length +
      ' / 6</b></p>' +
      sites
        .map(
          (c) =>
            '<div class="story">' +
            (s.relics.includes(c.perk) ? '✓ ' : '◇ ') +
            tr(c.name) +
            ' · ' +
            gameTitle(c.game) +
            '<p class="note">' +
            prize(c.perk) +
            '</p></div>',
        )
        .join('') +
      btn('Open map', 'map'),
    { map: mapView, cards, festival: ui.festival, cove: showCove },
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
  ctx.beginPath()
  ctx.ellipse(93, 60, 25 / 0.7, 25, 0, 0, tau)
  ctx.fillStyle = '#32c8cc'
  ctx.lineWidth = 6
  ctx.strokeStyle = '#edc682'
  ctx.stroke()
  ctx.fill()
  ctx.fillStyle = '#d9aa65'
  for (let x of crossings) ctx.fillRect(x - 3, river(x) - 22, 6, 44)
}
const destination = () => (s.site === cove.id ? cove : sites[s.site] || camps[s.goal])
function showCove() {
  s.site = cove.id
  mapView()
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
  if (s.relics.includes('sense')) {
    ctx.fillStyle = '#5bffe7'
    for (const g of world.gems)
      if (!s.gems.includes(g.id) && (!mini || near(g, s) < 90)) {
        const r = mini ? 2 : 3
        ctx.fillRect(g.x - r, g.z - r, r * 2, r * 2)
      }
  }
  for (const c of places) {
    ctx.fillStyle =
      c === destination()
        ? '#ffcf4c'
        : c === cove
          ? '#ff9974'
          : c.game
            ? s.relics.includes(c.perk)
              ? '#57f6cd'
              : '#edc4ff'
            : s.visited.includes(c.id)
              ? '#57f6cd'
              : '#ffefbb'
    ctx.strokeStyle = '#261f0a'
    ctx.lineWidth = mini ? 1 : 2
    ctx.beginPath()
    ctx.arc(c.x, c.z, mini ? 4.5 : 17, 0, tau)
    ctx.fill()
    ctx.stroke()
    if (!mini) {
      ctx.fillStyle = '#211f0c'
      ctx.textAlign = 'center'
      ctx.font = 'bold 24px sans-serif'
      ctx.fillText(c.letter || c.id + 1, c.x, c.z + 8)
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
function travel(i, expedition = false) {
  const c = expedition ? sites[i] : camps[i]
  if (expedition ? !s.relics.includes(c.perk) : !s.visited.includes(i)) return
  s.x = c.x
  s.z = c.z + (expedition ? 3 : 7)
  s.yaw = 0
  world.turn(0)
  lastCamp = -1
  close()
}
function mapView() {
  const site = sites[s.site],
    target = destination(),
    beach = target === cove,
    unlocked = beach ? s.foundCove : site ? s.relics.includes(site.perk) : s.visited.includes(s.goal)
  function track(i) {
    if (site) s.site = i
    else s.goal = i
    mapView()
  }
  show(
    'Embervale',
    '<canvas id="atlas" width="688" height="688"></canvas><div class="stack">' +
      (beach
        ? '<b class="bay-title">' +
          tr(cove.name) +
          '</b><span class="bay-title">' +
          text('Tic-tac-toe · Lagoon 21 · Reef Pairs', 'โอเอกซ์ · ไพ่ 21 ริมอ่าว · จับคู่ไพ่ปะการัง') +
          '</span>'
        : (site ? sites : camps)
            .map((c) =>
              btn(
                (c.letter || c.id + 1) +
                  ' · ' +
                  tr(c.name) +
                  (c.game && s.relics.includes(c.perk) ? ' ✓' : ''),
                'track',
                c.id,
                c === target ? 'choice tracked' : 'choice',
              ),
            )
            .join('')) +
      '</div><p class="note">' +
      Math.round(near(s, target)) +
      text(' m · ', ' ม. · ') +
      (beach
        ? unlocked
          ? text('Fast travel unlocked', 'ปลดล็อกการเดินทางด่วนแล้ว')
          : text(
              'East of Cinder Hollow · Visit to unlock travel',
              'ทางตะวันออกของค่ายแรก · ไปที่อ่าวเพื่อปลดล็อกการเดินทางด่วน',
            )
        : site
          ? gameTitle(site.game) + '<br>' + prize(site.perk)
          : tr(target.name) +
            ' · ' +
            (unlocked
              ? text('Fire found', 'พบกองไฟแล้ว')
              : text('Visit to unlock travel', 'ไปที่ค่ายเพื่อปลดล็อกการเดินทางด่วน'))) +
      '</p>' +
      btn(
        (unlocked ? text('Travel to ', 'เดินทางไป') : text('Track ', 'นำทางไป')) + tr(target.name),
        unlocked ? 'travel' : 'close',
        beach ? 0 : target.id,
        'gold',
      ),
    {
      track,
      cove: showCove,
      travel: (i) => {
        if (!beach) return travel(i, !!site)
        if (!s.foundCove) return
        s.x = cove.x
        s.z = cove.z
        s.yaw = 0
        world.turn(0)
        lastCamp = -1
        close()
      },
      camps: () => {
        s.site = null
        mapView()
      },
      sites: () => {
        s.site = sites.find((c) => !s.relics.includes(c.perk))?.id ?? 0
        mapView()
      },
    },
    'worldmap',
  )
  $('#heading').innerHTML =
    btn(text('Camps', 'ค่าย'), 'camps', 0, site || beach ? 'tab' : 'tab active') +
    btn(text('Expeditions', 'การสำรวจ'), 'sites', 0, site ? 'tab active' : 'tab') +
    btn(text('Cove', 'อ่าว'), 'cove', 0, beach ? 'tab active' : 'tab')
  const canvas = $('#atlas')
  drawMap(canvas, false)
  canvas.onclick = (e) => {
    const r = canvas.getBoundingClientRect(),
      p = {
        x: ((e.clientX - r.left) / r.width - 0.5) * size * 2,
        z: ((e.clientY - r.top) / r.height - 0.5) * size * 2,
      }
    const c = places.reduce((a, b) => (near(p, a) < near(p, b) ? a : b))
    if (near(c, p) > 34) return
    if (c === cove) return showCove()
    s.site = c.game ? c.id : null
    if (!c.game) s.goal = c.id
    mapView()
  }
}
function expedition(o) {
  const done = s.relics.includes(o.perk),
    gold = done ? 15 : 65,
    xp = done ? 15 : 85
  const loot = '+' + gold + text(' gold', ' ทอง') + ' · +' + xp + ' XP'
  const details = '<p><b>' + prize(o.perk) + '</b></p><p>' + loot + '</p>'
  show(
    o.name,
    '<p>' +
      gameTitle(o.game) +
      '</p>' +
      details +
      btn(
        done ? text('Play again', 'เล่นอีกครั้ง') : text('Begin expedition', 'เริ่มสำรวจ'),
        'begin',
        0,
        'gold',
      ),
    {
      begin: () =>
        games[o.game](ui, () => {
          if (!done) s.relics.push(o.perk)
          reward(gold, xp)
          show(
            done ? text('Victory', 'ชนะแล้ว') : text('Relic earned', 'ได้รับของวิเศษ'),
            details +
              (done
                ? ''
                : text(
                    '<p>Fast travel unlocked. Your relic is active.</p>',
                    '<p>ปลดล็อกการเดินทางด่วนและเปิดใช้ของวิเศษแล้ว</p>',
                  )) +
              unlockBanner(s, ui, done) +
              btn('Continue', 'close', 0, 'gold') +
              btn('Map', 'map'),
            { map: mapView, cards },
          )
        }),
    },
  )
}
function reward(amt, xp) {
  s.gold += amt
  s.xp += xp
  tone(658, 0.44)
  setTimeout(() => tone(880, 0.62), 160)
  save()
}
const stories = () => [
  text(
    'I thought I’d escaped, too. Then I met the other twenty-three Nans.',
    'ฉันก็นึกว่าหนีพ้นแล้วเหมือนกัน จนมาเจอแนนอีกยี่สิบสามคน',
  ),
  text(
    'Every crossing puzzle has a safe path. Remember where you fell.',
    'ปริศนาข้ามทางมีทางปลอดภัยเสมอ จำไว้ให้ดีว่าพลาดตรงไหน',
  ),
  text(
    'At the stone game, leave a multiple of one more than the most Nan can take.',
    'เวลาเล่นเกมหยิบหิน ให้เหลือหินเป็นจำนวนเท่าของจำนวนสูงสุดที่หยิบได้บวกหนึ่ง เช่น ถ้าหยิบได้มากสุด 3 ก้อน ให้เหลือ 4 หรือ 8 ก้อน',
  ),
  text(
    'The glow on the river marks five timber bridges. Or just swim.',
    'แสงบนแม่น้ำบอกตำแหน่งสะพานไม้ทั้งห้าแห่ง หรือจะว่ายข้ามไปเลยก็ได้',
  ),
  text(
    'A jade purse doubles the gold from each shard. I keep mine under the chessboard.',
    'ถุงหยกทำให้ได้ทองจากเศษหยกสองเท่า ฉันซ่อนของฉันไว้ใต้กระดานหมากรุก',
  ),
  text(
    'The council left one last puzzle in the fire. Only the keeper of five seals can see it.',
    'สภาซ่อนปริศนาสุดท้ายไว้ในกองไฟ มีเพียงผู้ที่ครองตราทั้งห้าเท่านั้นที่จะมองเห็น',
  ),
]
// Use the same face and outfit as the nearby character, without a second WebGL view.
function speak(o, body, actions, title = o.name) {
  show(title, body, actions, 'dialogue')
  const tile = o.kind === 'shop' ? 4 : o.kind === 'story' ? 5 : o.c.id % 4
  const frame = document.createElement('div')
  frame.className = 'cameo'
  frame.setAttribute('aria-hidden', 'true')
  frame.style.setProperty('--face', tile * 20 + '%')
  frame.style.setProperty(
    '--glow',
    ['#2f9580', '#2f9580', '#2f9580', '#2f9580', '#b66632', '#8568b6'][tile],
  )
  $('#heading').before(frame)
}
function interact(o = view?.nearby) {
  if (paused) return
  if (!o) {
    toast('Move closer to a Nan, animal or jade shard.')
    return
  }
  if (near(s, o) > o.range && !(o.kind === 'gem' && s.relics.includes('magnet') && near(s, o) <= 7)) {
    toast(text('Get closer to ' + o.name + ' to interact.', 'เข้าไปใกล้' + tr(o.name) + 'อีกหน่อย'))
    return
  }
  if (o.kind === 'beach') return beachGame(o.c.id, s, ui)
  if (o.kind === 'site') return expedition(o)
  if (o.kind === 'vault') {
    if (s.vaults.includes(o.id)) return
    const type = ['echo', 'embers', 'stones', 'trail'][Math.floor(Math.random() * 4)]
    const play =
      o.id >= 14 ? games[sites[Math.floor(Math.random() * 6)].game] : (u, win) => trial(type, u, win)
    return play(ui, () => {
      s.vaults.push(o.id)
      reward(30, 40)
      show(
        'Vault unlocked',
        text('<p>+30 gold · +40 XP</p>', '<p>+30 ทอง · +40 XP</p>') + btn('Continue', 'close', 0, 'gold'),
      )
    })
  }
  if (o.kind === 'gem') {
    if (!s.gems.includes(o.id)) {
      s.gems.push(o.id)
      const rich = s.gear.includes('pouch')
      reward(rich ? 16 : 8, 12)
      toast(rich ? text('Jade shard · +16 gold', 'เศษหยก · +16 ทอง') : 'Jade shard · +8 gold')
    }
    return
  }
  if (o.kind === 'pet') {
    if (!s.pets.includes(o.id)) {
      s.pets.push(o.id)
      reward(5, 10)
      toast(text(o.name + ' befriended · +5 gold', 'ผูกมิตรกับ' + tr(o.name) + 'แล้ว · +5 ทอง'))
    } else
      toast(text('Your ' + o.name.toLowerCase() + ' friend remembers you.', tr(o.name) + 'จำคุณได้ด้วย'))
    return
  }
  if (o.kind === 'chess') return chess(s, ui)
  if (o.kind === 'story')
    return speak(o, '<p>“' + stories()[o.c.id] + '”</p>' + btn('View journal', 'log'), {
      log: journal,
    })
  if (o.kind === 'shop') {
    const goods = [
      ['canteen', 95, text('Spring flask · Recover energy twice as fast', 'ขวดน้ำพุ · ฟื้นพลังเร็วขึ้นสองเท่า')],
      ['pouch', 145, text('Jade purse · Double shard gold', 'ถุงหยก · ได้ทองจากหยกสองเท่า')],
      ['halo', 300, text('Solar crown · Wear a floating golden halo', 'มงกุฎสุริยะ · สวมรัศมีทองลอยได้')],
    ]
    return speak(
      o,
      text(
        '<p>“That pack has room for one more treasure, Zac.”</p><p><b>',
        '<p>“แซค ในเป้ยังมีที่ว่างให้สมบัติอีกชิ้นนะ”</p><p><b>',
      ) +
        s.gold +
        text(
          ' gold</b></p><p>Trail boots increase movement speed by 35%.</p>',
          ' ทอง</b></p><p>รองเท้าเดินป่าช่วยให้เคลื่อนที่เร็วขึ้น 35%</p>',
        ) +
        (s.boots
          ? text('<p>Boots equipped</p>', '<p>สวมรองเท้าแล้ว</p>')
          : s.gold >= 45
            ? btn('Buy boots · 45 gold', 'buy', 0, 'gold')
            : text('<p class="note">You need ', '<p class="note">ยังขาดอีก ') +
              (45 - s.gold) +
              text(' more gold.</p>', ' ทอง</p>')) +
        goods
          .map(([key, cost, label], i) =>
            s.gear.includes(key)
              ? '<p class="note">✓ ' + label + '</p>'
              : btn(label + ' · ' + cost + text(' gold', ' ทอง'), 'gear', i),
          )
          .join('') +
        btn('Leave', 'close'),
      {
        gear: (i) => {
          const [key, cost, label] = goods[i]
          if (s.gear.includes(key)) return
          if (s.gold < cost) {
            speak(
              o,
              '<p>' +
                text('You need ', 'ยังขาดอีก ') +
                (cost - s.gold) +
                text(' more gold.', ' ทอง') +
                '</p>' +
                btn('Continue', 'close'),
            )
            return
          }
          s.gold -= cost
          s.gear.push(key)
          close()
          toast(label)
        },
        buy: () => {
          s.gold -= 45
          s.boots = true
          close()
          toast('Trail boots equipped')
        },
      },
    )
  }
  const c = o.c,
    final = c.id === 5,
    done = final ? s.won : s.seals.includes(c.id)
  if (final && s.seals.length < 5)
    return speak(
      o,
      text('<p>“You have ', '<p>“แซค ตอนนี้เธอมีตรา ') +
        s.seals.length +
        text(' seals, Zac. Return with all five.”</p>', ' ดวง กลับมาเมื่อได้ครบห้าดวงนะ”</p>') +
        btn('Find the camps', 'map'),
      { map: mapView },
      'The gate is sealed',
    )
  speak(
    o,
    '<p class="note">' +
      tr(c.name) +
      '</p><p>“' +
      [
        text(
          'Nine fires guard this trail, Zac. Can you light them all at once?',
          'แซค เส้นทางนี้มีไฟเก้ากองคอยคุ้มครอง เธอจุดให้ติดพร้อมกันทั้งหมดได้ไหม',
        ),
        text('Listen to the forest and repeat its song.', 'ฟังเสียงป่าแล้วเล่นทำนองตามให้ถูก'),
        text(
          'Last stone wins, Zac. You choose how many to take.',
          'ใครหยิบหินก้อนสุดท้ายชนะ แซค เธอเลือกได้เลยว่าจะหยิบกี่ก้อน',
        ),
        text('Can you find a way through the mist? Mind the traps.', 'หาทางฝ่าหมอกไปได้ไหม ระวังกับดักด้วยล่ะ'),
        text('One more fire, Zac. Make every ember glow.', 'อีกกองเดียวแซค จุดไฟให้ลุกครบทุกกองเลย'),
        text(
          'Five seals. One last flame. Light the old temple, Zac.',
          'ตราทั้งห้ากับเปลวไฟสุดท้าย แซค จุดไฟให้วิหารโบราณสว่างอีกครั้งเถอะ',
        ),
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
          s.site = null
          s.goal = camps.find((k) => !s.seals.includes(k.id)).id
          const coins = done ? 8 : final ? 100 : 20
          reward(coins, done ? 15 : final ? 160 : 50)
          show(
            final ? tr('Keeper of the Vale') : done ? 'Trial complete' : 'Seal earned',
            '<p>' +
              (final
                ? text(
                    'The temple shines again. The council names Zac Keeper of the Vale. The jungle is still yours to explore.',
                    'วิหารส่องแสงอีกครั้ง สภาแต่งตั้งแซคเป็นผู้พิทักษ์หุบเขาแล้ว ออกสำรวจป่าต่อได้เลย',
                  )
                : tr(c.name) + ' · ' + s.seals.length + text(' of 5 seals', ' จาก 5 ตรา')) +
              '</p><p><b>+' +
              coins +
              text(' gold</b></p>', ' ทอง</b></p>') +
              unlockBanner(s, ui, done) +
              btn('Continue', 'close', 0, 'gold') +
              btn('Map', 'map'),
            { map: mapView, cards },
          )
        }),
    },
  )
}
const badges = {
  beach: 'crown',
  site: 'crown',
  vault: 'crown',
  chess: 'chess-knight',
  trial: 'flame',
  story: 'scroll',
  shop: 'shopping-bag',
  gem: 'gem',
  pet: 'paw-print',
}
let lastMap = -100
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
    $('#location').textContent = tr(camp.name)
    $('#location').style.opacity = 1
    clearTimeout(locTimer)
    locTimer = setTimeout(() => ($('#location').style.opacity = 0), 2200)
  }
  if (near(s, camp) > 18) lastCamp = -1
  if (s.relics.includes('magnet')) {
    const jade = active.find((o) => o.kind === 'gem' && near(s, o) <= 7 && !s.gems.includes(o.id))
    if (jade) interact(jade)
  }
  if (!s.foundCove && near(s, cove) < 12) {
    s.foundCove = true
    save()
    toast(text('Coral Cove · Fast travel unlocked', 'อ่าวปะการัง · ปลดล็อกการเดินทางด่วนแล้ว'))
  }
  const goal = destination()
  const angle = atan2(goal.x - s.x, s.z - goal.z) + s.yaw - PI / 2
  $('#arrow').style.rotate = angle + 'rad'
  $('#aim').textContent =
    near(s, goal) < 12 && goal.nan
      ? s.won
        ? tr('Keeper of the Vale')
        : tr(goal.nan) + ' · ' + s.seals.length + text('/5 seals', '/5 ตรา')
      : tr(goal.name) + ' · ' + Math.round(near(goal, s)) + text(' m', ' ม.')
  $('#gold').textContent = s.gold
  $('#level').textContent = 1 + Math.floor(s.xp / 100)
  $('#energy').style.width = s.energy + '%'
  $('#xp').style.width = (s.xp % 100) + '%'
  $('#verb').textContent = tr(
    nearby
      ? {
          beach: text('Play', 'เล่น'),
          site: text('Play', 'เล่น'),
          vault: 'Unlock',
          chess: 'Play chess',
          pet: 'Befriend',
          gem: 'Collect',
          trial: 'Talk',
          shop: 'Trade',
          story: 'Listen',
        }[nearby.kind]
      : 'Interact',
  )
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
      el.innerHTML = icon(badges[o.kind]) + '<span>' + tr(o.name) + '</span>'
      $('#markers').append(el)
      el.onclick = () => interact(o)
      labels.set(o, el)
    }
    const p = world.project(o)
    el.hidden = !p || ((o.kind === 'pet' || o.kind === 'story' || o.kind === 'shop') && near(o, s) > 5.3)
    if (el.hidden) continue
    el.classList.toggle('selected', o === nearby)
    let [x, y] = p
    if (o.kind === 'beach') x = clamp(x, 72, innerWidth - 72)
    for (const [a, b] of area) if (Math.abs(a - x) < 125 && Math.abs(b - y) < 35) y = b - 36
    area.push([x, y])
    el.style.left = x + 'px'
    el.style.top = y + 'px'
  }
  if (performance.now() - lastMap > 70) {
    drawMap($('#mini canvas'), true)
    lastMap = performance.now()
  }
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
// Keep the physical shortcuts usable while a Thai keyboard layout is active.
const controlKey = (e) =>
  /^Key[A-Z]$/.test(e.code) && /[ก-๛]/.test(e.key) ? e.code.slice(3).toLowerCase() : e.key.toLowerCase()
window.addEventListener('keydown', (e) => {
  const k = controlKey(e)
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
window.addEventListener('keyup', (e) => keys.delete(controlKey(e)))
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

on('#play', async () => {
  sound()
  tone(330, 0.5)
  play.disabled = true
  play.textContent = tr('Entering…')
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
    else if (!s.foundCove && s.site === null)
      toast(text('Map → Cove · Three games on the beach', 'แผนที่ → อ่าว · สามเกมริมหาด'))
    else if (!s.relics.length && s.site === null)
      toast(text('Map → Expeditions · Find six relics', 'แผนที่ → การสำรวจ · ตามหาของวิเศษหกชิ้น'))
    else if (!s.seals.length && s.site === null) toast('Approach Guardian Nan by the fire.')
  } catch (err) {
    console.error(err)
    show(
      'Couldn’t enter the vale',
      text(
        '<p>Check your connection and WebGL 2 support, then try again.</p>',
        '<p>ตรวจสอบการเชื่อมต่ออินเทอร์เน็ตและการรองรับ WebGL 2 แล้วลองอีกครั้ง</p>',
      ) + btn('Retry', 'retry'),
      {
        retry: () => {
          close()
          play.click()
        },
      },
    )
  } finally {
    play.disabled = false
    play.textContent = tr('Continue')
  }
})
requestAnimationFrame(frame)
