import { festivalScore, festivalTitle } from './festival.js'
import { sites, camps } from './land.js'
import { text } from './language.js'

// Derive unlocks from unique objectives, including saves made before cards existed.
export const milestones = [25, 50, 75, 100]
const keepers = camps.filter((c) => c.trial !== 'gate')
const total = keepers.length + 1 + sites.length
export function progress(s) {
  const count =
    keepers.filter((c) => s.seals.includes(c.id)).length +
    Number(!!s.won) +
    sites.filter((c) => s.relics.includes(c.perk)).length
  const percent = Math.floor((count * 100) / total)
  return { count, percent, unlocked: milestones.filter((m) => percent >= m) }
}

export function journalCards(s, ui) {
  const { count, percent, unlocked } = progress(s)
  const next = milestones[unlocked.length]
  return (
    '<div class="card-progress"><b>' +
    text('Adventure', 'การผจญภัย') +
    ' · ' +
    percent +
    '%</b>' +
    '<progress value="' +
    count +
    '" max="' +
    total +
    '"></progress>' +
    '<div class="note">' +
    text('Five seals, the temple and six relics', 'ตราห้าดวง วิหาร และของวิเศษหกชิ้น') +
    ' · ' +
    count +
    ' / ' +
    total +
    '</div>' +
    (unlocked.length
      ? ui.btn(ui.icon('share-2') + text('Milestone cards', 'การ์ดความสำเร็จ'), 'cards', unlocked.at(-1))
      : '') +
    (next ? '<div class="note">' + text('Next card at ', 'การ์ดใบถัดไปเมื่อถึง ') + next + '%</div>' : '') +
    '</div>'
  )
}
export function unlockBanner(s, ui, replay) {
  const { percent } = progress(s)
  if (replay || !milestones.includes(percent)) return ''
  return ui.btn(
    ui.icon('share-2') + text('Share your ' + percent + '% card', 'แชร์การ์ดความสำเร็จ ' + percent + '%'),
    'cards',
    percent,
    'choice milestone',
  )
}

const thaiFont = '"Thonburi","Leelawadee UI","Noto Sans Thai",system-ui,sans-serif'
function paint(canvas, art, crest, percent, thai, player, festival) {
  const ctx = canvas.getContext('2d')
  const w = canvas.width,
    h = canvas.height,
    x = 382
  ctx.fillStyle = '#061e20'
  ctx.fillRect(0, 0, w, h)
  if (art.naturalWidth) {
    const width = (h * art.naturalWidth) / art.naturalHeight
    ctx.drawImage(art, w - width, 0, width, h)
  }
  const wash = ctx.createLinearGradient(0, 0, w, 0)
  wash.addColorStop(0, '#001819b8')
  wash.addColorStop(0.38, '#00181aed')
  wash.addColorStop(0.64, '#00161800')
  ctx.fillStyle = wash
  ctx.fillRect(0, 0, w, h)
  const vignette = ctx.createLinearGradient(0, 0, 0, h)
  vignette.addColorStop(0, '#03151a66')
  vignette.addColorStop(0.24, '#05202300')
  vignette.addColorStop(0.72, '#05202300')
  vignette.addColorStop(1, '#011519be')
  ctx.fillStyle = vignette
  ctx.fillRect(0, 0, w, h)
  ctx.strokeStyle = '#f1c371'
  ctx.lineWidth = 3
  ctx.strokeRect(20, 20, w - 40, h - 40)
  ctx.strokeStyle = '#f1c371aa'
  ctx.lineWidth = 1.5
  ctx.strokeRect(29, 29, w - 58, h - 58)
  for (const sx of [-1, 1])
    for (const sy of [-1, 1]) {
      ctx.save()
      ctx.translate(sx === 1 ? 20 : w - 20, sy === 1 ? 20 : h - 20)
      ctx.scale(sx, sy)
      ctx.beginPath()
      ctx.moveTo(0, 82)
      ctx.lineTo(20, 47)
      ctx.lineTo(20, 20)
      ctx.lineTo(47, 20)
      ctx.lineTo(82, 0)
      ctx.strokeStyle = '#ffdd8e'
      ctx.lineWidth = 4
      ctx.stroke()
      ctx.restore()
    }
  if (crest.naturalWidth) ctx.drawImage(crest, x - 198, 55, 396, 118)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.shadowColor = '#001315'
  ctx.shadowBlur = 12
  ctx.shadowOffsetY = 5
  function line(str, font, y, color, max = 632) {
    ctx.font = font
    ctx.fillStyle = color
    ctx.fillText(str, x, y, max)
  }
  function gold(y, height) {
    const grad = ctx.createLinearGradient(0, y - height / 2, 0, y + height / 2)
    for (const [stop, color] of [
      [0, '#ffd175'],
      [0.3, '#fff7c6'],
      [0.61, '#ffc15d'],
      [0.91, '#ffe99d'],
      [1, '#ab6327'],
    ])
      grad.addColorStop(stop, color)
    return grad
  }
  line('EMBERVALE', '800 91px Cinzel,serif', 233, gold(233, 78))
  line(percent + '%', '800 206px Cinzel,serif', 418, gold(418, 175))
  line(
    festival ? (thai ? 'เกมชาวเกาะ' : 'ISLAND GAMES') : thai ? 'สำเร็จแล้ว' : 'COMPLETE',
    thai ? '700 66px ' + thaiFont : '800 62px Cinzel,serif',
    544,
    '#fff1be',
  )
  ctx.shadowOffsetY = 0
  ctx.strokeStyle = '#e5b763'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(x - 239, 622)
  ctx.lineTo(x + 239, 622)
  ctx.stroke()
  milestones.forEach((m, i) => {
    ctx.save()
    ctx.translate(x + (i - 1.5) * 113, 622)
    ctx.rotate(Math.PI / 4)
    const lit = m <= percent
    ctx.shadowColor = lit ? '#00ffcb' : '#001818'
    ctx.shadowBlur = lit ? 22 : 0
    ctx.fillStyle = lit ? '#42f8cf' : '#071c21'
    ctx.fillRect(-15, -15, 30, 30)
    ctx.strokeStyle = '#ffdc8b'
    ctx.strokeRect(-15, -15, 30, 30)
    ctx.restore()
  })
  const rank = thai
    ? ['นักสำรวจ', 'นักผจญภัย', 'ผู้พิทักษ์ป่า', 'ผู้พิทักษ์หุบเขา']
    : ['Explorer', 'Adventurer', 'Forest guardian', 'Keeper of the Vale']
  const caption =
    player || (festival ? (thai ? 'สำเร็จแล้ว' : 'Complete') : rank[milestones.indexOf(percent)])
  const useThai = /[ก-๛]/.test(caption)
  line(
    caption,
    useThai ? '700 58px ' + thaiFont : '700 64px "Alegreya Sans",sans-serif',
    711,
    '#cefff1',
    608,
  )
  line('N A N   A R C A D E', '700 30px Cinzel,serif', 788, '#ffdd8e')
}

export function openCards(s, ui, percent, festival = false) {
  const unlocked = festival ? milestones.filter((m) => m <= festivalScore(s)) : progress(s).unlocked
  if (!unlocked.includes(percent)) return
  let thai = document.documentElement.lang === 'th'
  const { btn, icon } = ui
  ui.show(
    festival ? festivalTitle() : text('Milestone cards', 'การ์ดความสำเร็จ'),
    '<div class="card-levels">' +
      unlocked.map((m) => btn(m + '%', 'level', m, 'card-tab')).join('') +
      '</div>' +
      '<canvas id="card-art" width="1440" height="864" role="img"></canvas>' +
      '<div class="card-tools"><div>' +
      btn('English', 'language', 0, 'card-tab') +
      btn('ไทย', 'language', 1, 'card-tab') +
      '</div>' +
      '<input type="text" maxlength="22" autocomplete="off" id="card-player" placeholder="' +
      text('Name (optional)', 'ชื่อ (ไม่บังคับ)') +
      '" aria-label="' +
      text('Name on card', 'ชื่อบนการ์ด') +
      '"></div>' +
      '<div class="card-send">' +
      btn(icon('share-2') + text('Share card', 'แชร์การ์ด'), 'share', 0, 'gold') +
      btn(icon('copy') + text('Copy image', 'คัดลอกรูป'), 'copy') +
      btn(icon('download') + text('Save image', 'บันทึกรูป'), 'download') +
      '</div><div class="note" role="status"></div>',
    {
      level: (m) => {
        if (unlocked.includes(m)) {
          percent = m
          render()
        }
      },
      language: (i) => {
        thai = !!i
        render()
      },
      share,
      copy,
      download,
    },
    'card-view',
  )
  const panel = document.querySelector('#panel'),
    canvas = panel.querySelector('#card-art')
  const name = panel.querySelector('input'),
    status = panel.querySelector('[role=status]')
  const actions = panel.querySelector('.card-send')
  const shareButton = actions.querySelector('[data-act=share]')
  const copyButton = actions.querySelector('[data-act=copy]')
  shareButton.hidden = true
  copyButton.hidden = !(navigator.clipboard?.write && window.ClipboardItem)
  const art = document.querySelector('.painting'),
    crest = new Image()
  crest.src = './assets/suncrest.svg'
  let version = 0,
    ready = false,
    blob,
    file,
    description
  ui.cleanup(() => {
    version++
    ready = false
  })
  name.oninput = render
  render()
  Promise.allSettled([art.decode(), crest.decode(), document.fonts.ready]).then(() => {
    if (!canvas.isConnected) return
    ready = true
    render()
  })
  function render() {
    const id = ++version
    for (const b of panel.querySelectorAll('.card-tab')) {
      const lang = b.dataset.act === 'language'
      b.setAttribute('aria-pressed', String(+b.dataset.index === (lang ? Number(thai) : percent)))
    }
    for (const b of actions.children) b.disabled = true
    status.textContent = text('Preparing image…', 'กำลังเตรียมรูป…')
    if (!ready) return
    const player = name.value.trim()
    description =
      (player ? player + ' · ' : '') +
      'Embervale · ' +
      (festival ? (thai ? 'เกมชาวเกาะ · ' : 'Island Games · ') : '') +
      (thai ? 'สำเร็จแล้ว ' + percent + '%' : percent + '% complete')
    canvas.setAttribute('aria-label', description)
    canvas.lang = thai ? 'th' : 'en'
    paint(canvas, art, crest, percent, thai, player, festival)
    // Encode ahead of the button tap so the native share keeps user activation.
    canvas.toBlob((result) => {
      if (id !== version) return
      if (!result) {
        status.textContent = text(
          'Could not prepare the image. Please reopen the card.',
          'สร้างรูปไม่ได้ โปรดเปิดการ์ดอีกครั้ง',
        )
        return
      }
      blob = result
      file = new File(
        [blob],
        (festival ? 'Embervale-Games-' : 'Embervale-') + percent + '-' + (thai ? 'th' : 'en') + '.png',
        {
          type: 'image/png',
        },
      )
      shareButton.hidden = !(navigator.share && navigator.canShare?.({ files: [file] }))
      for (const b of actions.children) b.disabled = false
      status.textContent = shareButton.hidden
        ? text('Save the image and attach it in your chat.', 'บันทึกรูปแล้วแนบในแชตของคุณ')
        : text('Choose a chat or contact when you share.', 'เลือกแชตหรือผู้รับเมื่อแชร์การ์ด')
    }, 'image/png')
  }
  async function share() {
    try {
      await navigator.share({ files: [file], title: 'Embervale', text: description })
    } catch (error) {
      if (error.name !== 'AbortError')
        status.textContent = text(
          'Sharing unavailable. Save the image and send it in your chat.',
          'แชร์ไม่ได้ โปรดบันทึกรูปแล้วส่งในแชต',
        )
    }
  }
  async function copy() {
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
      status.textContent = text('Image copied. Paste it into your chat.', 'คัดลอกรูปแล้ว วางในแชตได้เลย')
    } catch {
      status.textContent = text('Could not copy. Save the image instead.', 'คัดลอกไม่ได้ โปรดบันทึกรูป')
    }
  }
  function download() {
    const a = document.createElement('a')
    const url = URL.createObjectURL(blob)
    a.href = url
    a.download = file.name
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 60000)
  }
}
