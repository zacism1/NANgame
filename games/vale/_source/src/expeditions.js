import { text as t } from './language.js'

export const prize = (perk) =>
  ({
    magnet: t(
      'Jade lodestone · Gather shards within 7 m automatically',
      'แม่เหล็กหยก · เก็บเศษหยกในระยะ 7 ม. อัตโนมัติ',
    ),
    bird: t('Scarlet macaw · A companion flies beside Zac', 'มาคอว์สีแดง · เพื่อนร่วมทางที่บินเคียงข้างแซค'),
    fins: t('River fins · Swim faster than you walk', 'ตีนกบวารี · ว่ายน้ำได้เร็วกว่าเดิน'),
    sense: t('Amber lens · See hidden jade on both maps', 'เลนส์อำพัน · เผยตำแหน่งหยกบนแผนที่ทั้งสอง'),
    wind: t('Cloud mantle · Sprint for three times as long', 'ผ้าคลุมเมฆ · วิ่งได้นานขึ้นสามเท่า'),
    crown: t('Moon anklet · Move 18% faster, even with boots', 'กำไลจันทร์ · เร็วขึ้นอีก 18% แม้สวมรองเท้า'),
  })[perk]

export const title = (game) =>
  ({
    pipes: t('Living roots', 'รากไม้แห่งชีวิต'),
    four: t('Four feathers', 'ขนนกสี่สี'),
    slide: t('Tidal tiles', 'กระเบื้องน้ำขึ้น'),
    code: t('Amber cipher', 'รหัสอำพัน'),
    dice: t('Race to 40', 'แข่งสะสม 40 แต้ม'),
    mosaic: t('Moon mosaic', 'โมเสกจันทรา'),
  })[game]

const pick = (a) => a[Math.floor(Math.random() * a.length)]
const range = (n) => Array.from({ length: n }, (_, i) => i)
const grid = (n, html) =>
  '<div class="puzzle expedition" style="grid-template-columns:repeat(' + n + ',1fr)">' + html + '</div>'
const directions = [-4, 1, 4, -1]
const linked = (i, d) =>
  (d !== 1 || i % 4 !== 3) && (d !== 3 || i % 4 !== 0) && i + directions[d] >= 0 && i + directions[d] < 16
const rotate = (v) => ((v << 1) & 15) | (v >> 3)
function flow(tiles) {
  const wet = new Set([0])
  for (const i of wet)
    for (let d = 0; d < 4; d++) {
      const j = i + directions[d]
      if (linked(i, d) && tiles[i] & (1 << d) && tiles[j] & (1 << ((d + 2) % 4))) wet.add(j)
    }
  return wet
}
function roots({ show, btn, tone }, win) {
  const tiles = range(16).map(() => 0)
  const seen = [0]
  while (seen.length < 16) {
    const i = pick(seen),
      d = pick(range(4)),
      j = i + directions[d]
    if (!linked(i, d) || seen.includes(j)) continue
    tiles[i] |= 1 << d
    tiles[j] |= 1 << ((d + 2) % 4)
    seen.push(j)
  }
  do {
    tiles.forEach((v, i) => {
      for (let n = pick(range(4)); n; n--) tiles[i] = rotate(tiles[i])
    })
  } while (flow(tiles).size === 16)
  function draw() {
    const wet = flow(tiles)
    if (wet.size === 16) return win()
    const body = tiles
      .map((v, i) =>
        btn(
          '<svg viewBox="0 0 40 40"><path d="' +
            ['M20 20V0', 'M20 20H40', 'M20 20V40', 'M20 20H0'].filter((_, d) => v & (1 << d)).join(' ') +
            '" stroke="currentColor" stroke-width="6" fill="none"/><circle cx="20" cy="20" r="' +
            (i === 0 ? 9 : 4) +
            '" fill="currentColor"/></svg>',
          'turn',
          i,
          'tile root ' + (wet.has(i) ? 'flow ' : '') + (i === 0 ? 'spring' : ''),
        ),
      )
      .join('')
    show(
      title('pipes'),
      '<p>' +
        t(
          'Tap to rotate. Connect all roots to the gold spring at top left.',
          'แตะเพื่อหมุน เชื่อมรากทั้งหมดกับตาน้ำสีทองมุมซ้ายบน',
        ) +
        '</p>' +
        grid(4, body) +
        '<b>' +
        wet.size +
        ' / 16</b>',
      {
        turn: (i) => {
          tiles[i] = rotate(tiles[i])
          tone(270 + wet.size * 18)
          draw()
        },
      },
    )
  }
  draw()
}
function slide({ show, btn, tone }, win) {
  const tiles = [1, 2, 3, 4, 5, 6, 7, 8, 0]
  const solved = () => tiles.every((v, i) => v === (i + 1) % 9)
  const legal = () => {
    const i = tiles.indexOf(0)
    return range(9).filter(
      (j) => Math.abs((i % 3) - (j % 3)) + Math.abs(Math.floor(i / 3) - Math.floor(j / 3)) === 1,
    )
  }
  function swap(i) {
    const j = tiles.indexOf(0)
    tiles[j] = tiles[i]
    tiles[i] = 0
    return j
  }
  let prev = -1
  do {
    for (let i = 0; i < 24; i++) prev = swap(pick(legal().filter((j) => j !== prev)))
  } while (solved())
  function draw() {
    if (solved()) return win()
    show(
      title('slide'),
      '<p>' +
        t(
          'Slide a neighbour into the gap. Arrange 1–8 in reading order with the gap last.',
          'เลื่อนตัวเลขข้างช่องว่าง เรียง 1–8 จากซ้ายไปขวา เว้นช่องสุดท้ายไว้ว่าง',
        ) +
        '</p>' +
        grid(
          3,
          tiles
            .map((v, i) => btn(v || '', 'slide', i, 'tile ' + (v === i + 1 ? 'flow' : v ? 'number' : '')))
            .join(''),
        ),
      {
        slide: (i) => {
          if (legal().includes(i)) {
            swap(i)
            tone(370)
            draw()
          }
        },
      },
    )
  }
  draw()
}
function four({ show, btn, tone, after }, win) {
  const cells = Array(42).fill(0)
  const drop = (c) => {
    for (let i = 35 + c; i >= 0; i -= 7) if (!cells[i]) return i
    return -1
  }
  function won(i, who) {
    return [
      [1, 0],
      [0, 1],
      [1, 1],
      [1, -1],
    ].some(([dx, dy]) => {
      let n = 1
      for (const sign of [-1, 1])
        for (let k = 1; k < 4; k++) {
          const x = (i % 7) + k * dx * sign,
            y = Math.floor(i / 7) + k * dy * sign
          if (x < 0 || x > 6 || cells[7 * y + x] !== who) break
          n++
        }
      return n >= 4
    })
  }
  function draw(wait = false, end = '') {
    const board = cells.map((v, i) => btn(['·', '●', '◆'][v], 'drop', i % 7, 'tile token p' + v)).join('')
    show(
      title('four'),
      '<p>' +
        t(
          'Tap a column. Line up four gold circles in any direction before Nan does.',
          'แตะคอลัมน์ เรียงวงกลมทองสี่วงติดกันแนวใดก็ได้ก่อนแนน',
        ) +
        '</p>' +
        grid(7, board) +
        (end
          ? '<b>' + end + '</b>' + btn(t('Try again', 'ลองอีกครั้ง'), 'retry')
          : wait
            ? t('Nan is thinking…', 'แนนกำลังคิด…')
            : t('Your turn', 'ตาคุณ')),
      {
        retry: () => {
          cells.fill(0)
          draw()
        },
        drop: (c) => {
          if (wait || end || drop(c) < 0) return
          const i = drop(c)
          cells[i] = 1
          tone(510)
          if (won(i, 1)) return win()
          draw(true)
          after(() => {
            const open = range(7)
              .map(drop)
              .filter((j) => j >= 0)
            const j = open.find((j) => won(j, 2)) ?? open.find((j) => won(j, 1)) ?? pick(open)
            cells[j] = 2
            tone(290)
            draw(false, won(j, 2) ? t('Nan wins', 'แนนชนะ') : cells.includes(0) ? '' : t('Draw', 'เสมอ'))
          }, 390)
        },
      },
    )
  }
  draw()
}
function code({ show, btn, tone }, win) {
  const digits = [1, 2, 3, 4, 5, 6],
    key = []
  while (key.length < 3) key.push(pick(digits.filter((d) => !key.includes(d))))
  const history = []
  let guess = []
  function draw() {
    show(
      title('code'),
      '<p>' +
        t(
          'Find three different digits. ✓ means right place. ↔ means right digit, wrong place.',
          'หาตัวเลขสามตัวที่ไม่ซ้ำกัน ✓ ถูกตำแหน่ง ↔ ถูกตัวแต่ผิดตำแหน่ง',
        ) +
        '</p><div class="guesses">' +
        history.slice(-6).join('<br>') +
        '</div><p><b>' +
        guess.concat(Array(3 - guess.length).fill('–')).join('　') +
        '</b></p>' +
        grid(
          3,
          digits
            .map((d) => btn(d, 'digit', d, 'tile ' + (guess.includes(d) ? 'lit' : 'number')))
            .join(''),
        ) +
        btn(t('Undo digit', 'ลบตัวล่าสุด'), 'undo'),
      {
        undo: () => {
          guess.pop()
          draw()
        },
        digit: (d) => {
          if (guess.includes(d)) return
          guess.push(d)
          tone(300 + d * 40)
          if (guess.length === 3) {
            const hits = guess.filter((v, i) => key[i] === v).length
            if (hits === 3) return win()
            history.push(
              guess.join(' ') +
                '　 ✓ ' +
                hits +
                '　 ↔ ' +
                (guess.filter((v) => key.includes(v)).length - hits),
            )
            guess = []
          }
          draw()
        },
      },
    )
  }
  draw()
}
function dice(ui, win) {
  const { show, btn, tone, after } = ui
  let me = 0,
    nan = 0,
    bank = 0,
    last = '–'
  const roll = () => 1 + Math.floor(Math.random() * 6)
  function draw(ai = false) {
    if (me >= 40) return win()
    const end = nan >= 40
    show(
      title('dice'),
      '<p>' +
        t(
          'Bank points to end your turn. Roll a 1 and lose this turn’s unbanked points. First to 40 wins.',
          'เก็บแต้มเพื่อจบตา ถ้าทอยได้ 1 จะเสียแต้มที่ยังไม่เก็บในตานี้ ใครถึง 40 ก่อนชนะ',
        ) +
        '</p><b>' +
        t('Zac ', 'แซค ') +
        me +
        '　·　' +
        t('Nan ', 'แนน ') +
        nan +
        '</b><div class="die">' +
        last +
        '</div>' +
        (end
          ? t('Nan wins', 'แนนชนะ') + btn(t('Try again', 'ลองอีกครั้ง'), 'retry')
          : '<p>' +
            (ai ? t('Nan’s turn', 'ตาแนน') : t('Your turn', 'ตาคุณ')) +
            '　+' +
            bank +
            '</p>' +
            (ai
              ? ''
              : btn(t('Roll', 'ทอยลูกเต๋า'), 'roll', 0, 'gold') +
                (bank ? btn(t('Bank ', 'เก็บแต้ม ') + bank, 'bank') : ''))),
      {
        roll: () => {
          last = roll()
          tone(460)
          bank = last === 1 ? 0 : bank + last
          draw(last === 1)
        },
        bank: () => {
          me += bank
          bank = 0
          draw(true)
        },
        retry: () => dice(ui, win),
      },
    )
    if (ai && !end)
      after(() => {
        if (bank >= 13 || nan + bank >= 40) {
          nan += bank
          bank = 0
          draw()
          return
        }
        last = roll()
        tone(310)
        bank = last === 1 ? 0 : bank + last
        draw(last !== 1)
      }, 510)
  }
  draw()
}
function mosaic({ show, btn, tone }, win) {
  const cells = Array(25).fill(0)
  const clue = (line) =>
    line
      .join('')
      .split('0')
      .filter(Boolean)
      .map((r) => r.length)
      .join(' ') || '0'
  const hints = (a) =>
    range(10).map((i) => clue(range(5).map((j) => a[i < 5 ? i + 5 * j : (i - 5) * 5 + j])))
  const goal = hints(range(25).map(() => Number(Math.random() < 0.57)))
  function draw() {
    const now = hints(cells)
    if (now.every((v, i) => v === goal[i])) return win()
    const hint = (i) =>
      '<span class="hint ' +
      (goal[i] === now[i] ? 'correct' : '') +
      '">' +
      (i < 5 ? goal[i].replaceAll(' ', '<br>') : goal[i]) +
      '</span>'
    const board =
      '<span></span>' +
      range(5).map(hint).join('') +
      cells
        .map(
          (v, i) =>
            (i % 5 === 0 ? hint(5 + i / 5) : '') +
            btn(v ? '◆' : '', 'fill', i, 'tile ' + (v ? 'lit' : '')),
        )
        .join('')
    show(
      title('mosaic'),
      '<p>' +
        t(
          'Tap to light tiles. Clues count consecutive lights in each row and column. Leave a gap between groups.',
          'แตะเพื่อจุดไฟ ตัวเลขบอกจำนวนไฟที่ติดกันในแต่ละแถวและคอลัมน์ เว้นช่องว่างระหว่างกลุ่ม',
        ) +
        '</p>' +
        grid(6, board),
      {
        fill: (i) => {
          cells[i] ^= 1
          tone(cells[i] ? 470 : 320)
          draw()
        },
      },
    )
  }
  draw()
}
export const games = { pipes: roots, slide, four, dice, code, mosaic }
