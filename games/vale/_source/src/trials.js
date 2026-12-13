import { recordWin, trophy, prizeLine } from './festival.js'
import { text } from './language.js'
import { Chess } from './chess.js'

export function toggle(v, i) {
  for (const d of [0, -3, 3, ...(i % 3 ? [-1] : []), ...(i % 3 < 2 ? [1] : [])])
    if (i + d >= 0 && i + d < 9) v ^= 1 << (i + d)
  return v
}
export function scramble() {
  let mask = 511
  while (mask === 511) for (let i = 0; i < 9; i++) if (Math.random() < 0.46) mask = toggle(mask, i)
  return mask
}
const pick = (n) => Math.floor(Math.random() * n)
const tiles = (list, cols = 3) =>
  '<div class="puzzle" style="grid-template-columns:repeat(' + cols + ',1fr)">' + list.join('') + '</div>'
const tile = (label, i, lit = false) =>
  text('<button aria-label="Tile ', '<button aria-label="ช่องที่ ') +
  (i + 1) +
  '" class="tile ' +
  (lit ? 'lit' : '') +
  '" data-act="tile" data-index="' +
  i +
  '">' +
  label +
  '</button>'
const grid = (n, f) => Array.from({ length: n }, (_, i) => f(i))
export function trial(type, ui, win) {
  const { show, btn, icon, tone, after } = ui
  if (type === 'embers' || type === 'gate') {
    let start = scramble(),
      mask = start,
      count = 0
    function draw() {
      show(
        type === 'gate' ? 'The last flame' : 'Nine embers',
        text(
          '<p>Light all nine fires. Each tap flips that fire and its neighbours above, below and to either side.</p>',
          '<p>จุดไฟให้ครบทั้ง 9 กอง แตะหนึ่งครั้งเพื่อสลับสถานะไฟกองนั้นและกองที่ติดกันด้านบน ล่าง ซ้าย และขวา</p>',
        ) +
          tiles(grid(9, (i) => tile(icon('flame'), i, mask & (1 << i)))) +
          '<div class="note">' +
          count +
          text(' moves</div><div class="stack">', ' ครั้ง</div><div class="stack">') +
          btn('Reset', 'reset') +
          btn('New puzzle', 'new') +
          '</div>',
        {
          tile: (i) => {
            tone(240 + i * 40)
            mask = toggle(mask, i)
            count++
            if (mask === 511) win()
            else draw()
          },
          reset: () => {
            mask = start
            count = 0
            draw()
          },
          new: () => trial(type, ui, win),
        },
      )
    }
    draw()
  } else if (type === 'stones') {
    const limit = 2 + pick(3)
    let n = 11 + pick(10)
    if (n % (limit + 1) === 0) n++
    let msg = text('You go first.', 'คุณเริ่มก่อน')
    function draw() {
      show(
        'The last stone',
        text('<p>Take 1 to ', '<p>หยิบหินตาละ 1 ถึง ') +
          limit +
          text(
            ' stones each turn. Whoever takes the last one wins.</p><h2>',
            ' ก้อน ใครหยิบก้อนสุดท้ายชนะ</p><h2>เหลือ ',
          ) +
          n +
          text(
            ' left</h2><p style="color:#86eacf;letter-spacing:5px;overflow-wrap:anywhere">',
            ' ก้อน</h2><p style="color:#86eacf;letter-spacing:5px;overflow-wrap:anywhere">',
          ) +
          '◆'.repeat(n) +
          '</p><p>' +
          msg +
          '</p>' +
          (n
            ? '<div class="stack">' +
              grid(Math.min(n, limit), (i) => btn(text('Take ', 'หยิบ ') + (i + 1), 'take', i + 1)).join(
                '',
              ) +
              '</div>'
            : btn('Rematch', 'again')),
        {
          take: (i) => {
            n -= i
            if (!n) return win()
            const k = n % (limit + 1) || 1 + pick(Math.min(n, limit))
            n -= k
            msg = text(
              'Nan took ' + k + '. ' + (n ? 'Your move.' : 'Nan wins this round.'),
              'แนนหยิบไป ' + k + ' ก้อน ' + (n ? 'ตาคุณแล้ว' : 'รอบนี้แนนชนะ'),
            )
            tone(225)
            draw()
          },
          again: () => trial(type, ui, win),
        },
      )
    }
    draw()
  } else if (type === 'echo') {
    const pattern = grid(5, () => pick(4))
    let pos = 0,
      locked = true
    function draw(lit = -1, msg = text('Watch the sequence', 'จำลำดับที่สว่างขึ้น')) {
      show(
        'Forest echoes',
        '<p>' +
          msg +
          '</p>' +
          tiles(
            ['flame', 'gem', 'paw-print', 'crown'].map((name, i) => tile(icon(name), i, i === lit)),
            2,
          ) +
          '<p>' +
          pos +
          ' / 5</p>' +
          btn('Replay', 'replay'),
        {
          tile: (i) => {
            if (locked) return
            if (pattern[pos] !== i) {
              tone(130)
              pos = 0
              draw(-1, text('Try again from the start.', 'ลองใหม่ตั้งแต่ต้น'))
              return
            }
            tone(290 + i * 105)
            pos++
            if (pos === 5) return win()
            draw(i, text('Repeat the sequence', 'แตะตามลำดับที่เห็น'))
            after(() => draw(-1, text('Repeat the sequence', 'แตะตามลำดับที่เห็น')), 200)
          },
          replay: play,
        },
      )
    }
    function play() {
      locked = true
      pos = 0
      draw()
      after(() => flash(0), 550)
    }
    function flash(i) {
      if (i === 5) {
        locked = false
        draw(-1, text('Repeat the sequence', 'แตะตามลำดับที่เห็น'))
        return
      }
      tone(290 + pattern[i] * 105)
      draw(pattern[i])
      after(() => {
        draw()
        after(() => flash(i + 1), 180)
      }, 530)
    }
    play()
  } else {
    // Only reveal a board with at least one guaranteed safe route.
    const safe = [0],
      off = [1, 1, 1, 4, 4, 4]
    while (off.length) safe.push(safe.at(-1) + off.splice(pick(off.length), 1)[0])
    const cells = grid(16, (i) => safe.includes(i) || Math.random() > 0.55)
    let path = [0],
      seen = new Set(),
      message = text(
        'Reach the crown by moving one square at a time. Hidden traps return you to the start.',
        'เดินทีละช่องไปให้ถึงมงกุฎ ห้ามเดินทแยง ถ้าเหยียบกับดักจะต้องกลับไปเริ่มใหม่',
      )
    function draw() {
      show(
        'Mistwood crossing',
        '<p>' +
          message +
          '</p>' +
          tiles(
            grid(16, (i) =>
              tile(
                i === 15
                  ? icon('crown')
                  : i === path.at(-1)
                    ? icon('footprints')
                    : seen.has(i)
                      ? '×'
                      : path.includes(i)
                        ? '•'
                        : '?',
                i,
                path.includes(i),
              ),
            ),
            4,
          ),
        {
          tile: (i) => {
            const p = path.at(-1)
            if (Math.abs((i % 4) - (p % 4)) + Math.abs(Math.floor(i / 4) - Math.floor(p / 4)) !== 1)
              return
            if (i === 15) return win()
            if (cells[i]) {
              tone(440)
              path.push(i)
              message = text('Safe footing. Keep going.', 'ช่องนี้ปลอดภัย เดินต่อเลย')
            } else {
              tone(140)
              seen.add(i)
              path = [0]
              message = text(
                'A trap! The cross marks it for your next attempt.',
                'เจอกับดักแล้ว! ครั้งหน้าอย่าเหยียบช่องที่มีกากบาทนะ',
              )
            }
            draw()
          },
        },
      )
    }
    draw()
  }
}

const pieces = { p: '♟', r: '♜', n: '♞', b: '♝', q: '♛', k: '♚' }
export function chess(s, ui) {
  const { show, btn, save, tone, after, cleanup } = ui
  let game = new Chess(),
    selected = '',
    moves = [],
    worker,
    victory,
    over = false,
    promo = null
  for (const m of s.moves) game.move(m)
  function select(sq) {
    if (over || promo || game.turn() !== 'w') return
    const opts = moves.filter((m) => m.to === sq)
    if (opts.length > 1) {
      promo = opts
      draw()
      return
    }
    if (opts.length) return apply(opts[0].lan)
    selected = game.get(sq)?.color === 'w' ? sq : ''
    moves = selected ? game.moves({ square: selected, verbose: true }) : []
    draw()
  }
  function apply(m) {
    game.move(m)
    tone(game.inCheck() ? 480 : 320, 0.09)
    selected = ''
    moves = []
    promo = null
    s.moves = game.history()
    if (game.isGameOver()) {
      over = true
      s.moves = []
      if (game.isCheckmate() && game.turn() === 'b') {
        victory = recordWin(s, 'chess')
      } else if (game.isDraw()) {
        s.gold += 5
        s.xp += 10
      }
    }
    save()
    draw()
    if (!over && game.turn() === 'b') think()
  }
  function think() {
    after(() => {
      worker = new Worker(new URL('./bot.js', import.meta.url), { type: 'module' })
      cleanup(() => worker.terminate())
      worker.onmessage = (e) => {
        worker.terminate()
        apply(e.data)
      }
      worker.postMessage(game.fen())
    }, 380)
  }
  function draw() {
    const last = game.history({ verbose: true }).at(-1)
    const board = game
      .board()
      .flat()
      .map((p, i) => {
        const sq = 'abcdefgh'[i % 8] + (8 - Math.floor(i / 8)),
          target = moves.some((m) => m.to === sq)
        const cls = [
          ((i % 8) + Math.floor(i / 8)) % 2 ? 'dark' : '',
          p?.color === 'w' ? 'white' : '',
          selected === sq ? 'from' : [last?.from, last?.to].includes(sq) ? 'last' : '',
          target ? (p ? 'capture' : 'target') : '',
        ].join(' ')
        return (
          '<button data-act="square" aria-label="' +
          sq +
          '" data-index="' +
          i +
          '" class="' +
          cls +
          '">' +
          (p ? pieces[p.type] + '︎' : '') +
          '<small>' +
          (i % 8 === 0 ? sq[1] : '') +
          (i > 55 ? sq[0] : '') +
          '</small></button>'
        )
      })
      .join('')
    const msg = over
      ? game.isDraw()
        ? text('Draw · +5 gold · +10 XP', 'เสมอ · +5 ทอง · +10 XP')
        : game.turn() === 'w'
          ? text('Checkmate. Nan wins.', 'รุกจน แนนชนะ')
          : text('Checkmate! ', 'รุกจน! คุณชนะ · ') + prizeLine(victory.gold, victory.xp)
      : (game.turn() === 'w'
          ? text('Your move · White', 'ตาคุณเดิน · ฝ่ายขาว')
          : text('Nan is thinking…', 'แนนกำลังคิด…')) + (game.inCheck() ? text(' · Check', ' · รุก') : '')
    show(
      'Chess Nan',
      text(
        '<div class="note">~800 Elo · Win 60 gold + 80 XP' +
          (s.wins ? '' : '<br>First win · +25% Island Games') +
          '</div><div id="board">',
        '<div class="note">ประมาณ 800 Elo · ชนะรับ 60 ทอง + 80 XP' +
          (s.wins ? '' : '<br>ชนะครั้งแรก · +25% เกมชาวเกาะ') +
          '</div><div id="board">',
      ) +
        board +
        '</div><b>' +
        msg +
        '</b>' +
        (promo
          ? '<div class="stack">' +
            promo
              .map((m, i) =>
                btn(
                  text('Promote to ', 'เปลี่ยนเบี้ยเป็น') +
                    {
                      q: text('queen', 'ควีน'),
                      r: text('rook', 'เรือ'),
                      b: text('bishop', 'บิชอป'),
                      n: text('knight', 'ม้า'),
                    }[m.promotion],
                  'promote',
                  i,
                ),
              )
              .join('') +
            '</div>'
          : over
            ? '<div>' + (victory ? trophy(victory, ui) : '') + btn('Play again', 'again') + '</div>'
            : '<div class="stack">' + btn('Leave & save', 'close') + btn('Resign', 'resign') + '</div>'),
      {
        square: (i) => select('abcdefgh'[i % 8] + (8 - Math.floor(i / 8))),
        promote: (i) => apply(promo[i].lan),
        festival: ui.festival,
        again: () => chess(s, ui),
        resign: () =>
          show(
            'Resign this game?',
            '<p>' +
              text(
                'This clears the current board and gives no points. Your earlier wins are safe.',
                'ล้างกระดานนี้โดยไม่ได้แต้ม ชัยชนะที่ผ่านมายังคงอยู่',
              ) +
              '</p>' +
              btn('Keep playing', 'keep') +
              btn(text('Resign & restart', 'ยอมแพ้แล้วเริ่มใหม่'), 'yes'),
            {
              keep: () => chess(s, ui),
              yes: () => {
                s.moves = []
                save()
                chess(s, ui)
              },
            },
          ),
      },
      'chess',
    )
  }
  draw()
  if (game.turn() === 'b') think()
}
