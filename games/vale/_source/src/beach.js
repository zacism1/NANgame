import { text as t, tr } from './language.js'
import { contests, recordWin, trophy, prizeLine, wins } from './festival.js'

const pick = (a) => a[Math.floor(Math.random() * a.length)]
function shuffle(cards) {
  for (let i = cards.length - 1; i > 0; i--) {
    const k = Math.floor(Math.random() * (i + 1)),
      tmp = cards[i]
    cards[i] = cards[k]
    cards[k] = tmp
  }
  return cards
}

const lines = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
]
const winning = (cells, mark) => lines.find((row) => row.every((i) => cells[i] === mark))
export function nanMove(cells) {
  const free = cells.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0)
  const finish = (mark) =>
    free.find((i) => {
      const copy = cells.slice()
      copy[i] = mark
      return winning(copy, mark)
    })
  return finish('O') ?? finish('X') ?? (free.includes(4) && Math.random() < 0.65 ? 4 : pick(free))
}

export const cardTotal = (hand) => {
  let total = 0,
    aces = 0
  for (const card of hand) {
    const rank = (card % 13) + 1
    total += Math.min(rank, 10)
    if (rank === 1) aces++
  }
  return aces && total <= 11 ? total + 10 : total
}
const suits = ['♠', '♥', '♣', '♦']
function face(card) {
  const suit = Math.floor(card / 13)
  const rank = ['A', 2, 3, 4, 5, 6, 7, 8, 9, 10, 'J', 'Q', 'K'][card % 13]
  return (
    '<span class="paper ' +
    (suit % 2 ? 'coral' : '') +
    '"><small>' +
    rank +
    '</small>' +
    suits[suit] +
    '︎</span>'
  )
}
const back = '<span class="paper reverse">✦</span>'

export function beachGame(id, s, ui) {
  const { btn, show, after, tone } = ui
  const { name, gold, xp } = contests[id]
  let result = null
  function finish(outcome) {
    if (result) return
    result = { outcome, win: outcome === 'win' ? recordWin(s, id) : null }
    ui.save()
    tone(result.win ? 760 : 240)
  }
  function display(rules, board, status, actions, buttons = '') {
    const end = result?.win
    let message = status
    if (result)
      message = end
        ? t('You win! ', 'คุณชนะ! ') + prizeLine(gold, xp)
        : result.outcome === 'draw'
          ? t('Draw · No reward', 'เสมอ · ไม่มีรางวัล')
          : t('Round lost · Try again', 'แพ้รอบนี้ · ลองใหม่')
    show(
      tr(name),
      '<div class="note">' +
        (result ? '' : rules) +
        '</div>' +
        board +
        '<b role="status">' +
        message +
        '</b>' +
        (end ? trophy(end, ui) : '') +
        (result
          ? '<div class="stack">' +
            btn('Play again', 'again', 0, 'gold') +
            btn(t('Back to beach', 'กลับชายหาด'), 'close') +
            '</div>'
          : buttons +
            '<div class="note payout">' +
            t('Win ', 'ชนะรับ ') +
            prizeLine(gold, xp) +
            (wins(s, id) ? '' : t(' · First win +25% Island Games', ' · ชนะครั้งแรก +25% เกมชาวเกาะ')) +
            '</div>'),
      { ...actions, again: () => beachGame(id, s, ui), festival: ui.festival },
      'beach-game ' + id,
    )
  }
  if (id === 'sand') {
    const cells = Array(9).fill('')
    let row,
      waiting = false
    function turn(i, mark) {
      cells[i] = mark
      tone(mark === 'X' ? 515 : 330)
      row = winning(cells, mark)
      if (row) finish(mark === 'X' ? 'win' : 'lose')
      else if (!cells.includes('')) finish('draw')
    }
    function draw() {
      const board =
        '<div class="sand-grid">' +
        cells
          .map(
            (m, i) =>
              '<button data-act="mark" data-index="' +
              i +
              '" class="mark ' +
              m +
              (row?.includes(i) ? ' streak' : '') +
              '" aria-label="' +
              (i + 1) +
              ' ' +
              m +
              '" ' +
              (result || waiting || m ? 'disabled' : '') +
              '>' +
              m +
              '</button>',
          )
          .join('') +
        '</div>'
      display(
        t('Line up three Xs across, down or diagonally.', 'เรียง X สามตัวในแนวนอน แนวตั้ง หรือแนวทแยง'),
        board,
        waiting ? t('Nan’s turn · O', 'ตาแนน · O') : t('Your turn · X', 'ตาคุณ · X'),
        {
          mark: (i) => {
            if (result || waiting || cells[i]) return
            turn(i, 'X')
            waiting = !result
            draw()
            if (waiting)
              after(() => {
                turn(nanMove(cells), 'O')
                waiting = false
                draw()
              }, 360)
          },
        },
      )
    }
    draw()
  } else if (id === 'twenty') {
    const deck = shuffle(Array.from({ length: 52 }, (_, i) => i))
    const player = [deck.pop(), deck.pop()],
      nan = [deck.pop(), deck.pop()]
    function settle() {
      if (result) return
      const p = cardTotal(player)
      if (p <= 21) while (cardTotal(nan) < 17) nan.push(deck.pop())
      const n = cardTotal(nan)
      finish(p > 21 ? 'lose' : n > 21 || p > n ? 'win' : p === n ? 'draw' : 'lose')
      draw()
    }
    function hand(cards, hidden, label) {
      return (
        '<div class="hand"><span>' +
        label +
        ' · ' +
        (hidden ? '?' : cardTotal(cards)) +
        '</span><div>' +
        cards.map((c, i) => (hidden && i ? back : face(c))).join('') +
        '</div></div>'
      )
    }
    function draw() {
      display(
        t(
          'Beat Nan without going over 21. Aces count as 1 or 11. Face cards count as 10. Nan stands on 17.',
          'แต้มต้องมากกว่าแนนแต่ไม่เกิน 21 เอซนับ 1 หรือ 11 ไพ่หน้าคนนับ 10 แนนหยุดจั่วเมื่อถึง 17',
        ),
        '<div class="felt">' +
          hand(nan, !result, t('Nan', 'แนน')) +
          hand(player, false, t('You', 'คุณ')) +
          '</div>',
        cardTotal(player) === 21
          ? t('21! Stand to reveal Nan’s hand.', '21! กดพอเพื่อดูไพ่ของแนน')
          : t('Draw a card or keep your total.', 'จั่วไพ่เพิ่มหรือหยุดที่แต้มปัจจุบัน'),
        {
          hit: () => {
            if (result || cardTotal(player) >= 21) return
            player.push(deck.pop())
            tone(410)
            if (cardTotal(player) >= 21) settle()
            else draw()
          },
          stand: settle,
        },
        (cardTotal(player) < 21 ? '<div class="stack">' : '<div>') +
          (cardTotal(player) < 21 ? btn(t('Hit', 'จั่วไพ่'), 'hit') : '') +
          btn(t('Stand', 'พอ'), 'stand', 0, 'gold') +
          '</div>',
      )
    }
    draw()
  } else if (id === 'pairs') {
    const ranks = [0, 3, 6, 9, 11, 12]
    const cards = shuffle(ranks.flatMap((r) => [r, r + 13]))
    const matched = new Set()
    let first = -1,
      second = -1,
      tries = 10
    function draw() {
      const board =
        '<div class="reef-grid">' +
        cards
          .map((c, i) => {
            const visible = matched.has(i) || first === i || second === i || !!result
            return (
              '<button class="' +
              (matched.has(i) ? 'found' : '') +
              '" data-act="flip" data-index="' +
              i +
              '" ' +
              (visible || second >= 0 ? 'disabled' : '') +
              ' aria-label="' +
              (i + 1) +
              (visible ? ' ' + ((c % 13) + 1) : '') +
              '">' +
              (visible ? face(c) : back) +
              '</button>'
            )
          })
          .join('') +
        '</div>'
      display(
        t(
          'Match six pairs by rank in ten turns. Ignore the suit.',
          'จับคู่ไพ่ที่มีแต้มเดียวกันให้ครบ 6 คู่ใน 10 ตา ไม่ต้องสนใจดอกไพ่',
        ),
        board,
        t('Turns left · ', 'เหลืออีก · ') + tries + '　' + matched.size / 2 + ' / 6',
        {
          flip: (i) => {
            if (result || matched.has(i) || i === first || second >= 0) return
            tone(430)
            if (first === -1) {
              first = i
              draw()
              return
            }
            second = i
            tries--
            const match = cards[first] % 13 === cards[second] % 13
            if (match) {
              matched.add(first)
              matched.add(second)
              tone(650)
            }
            draw()
            after(
              () => {
                first = second = -1
                if (matched.size === 12) finish('win')
                else if (!tries) finish('lose')
                draw()
              },
              match ? 300 : 850,
            )
          },
        },
      )
    }
    draw()
  }
}
