import { text, tr } from './language.js'

export const contests = {
  chess: { name: 'Chess', gold: 60, xp: 80 },
  sand: { name: 'Tic-tac-toe', gold: 10, xp: 15 },
  twenty: { name: 'Lagoon 21', gold: 15, xp: 20 },
  pairs: { name: 'Reef Pairs', gold: 20, xp: 25 },
}
export const wins = (s, id) => (id === 'chess' ? s.wins : s.beachWins?.[id] || 0)
export const festivalScore = (s) => Object.keys(contests).filter((id) => wins(s, id) > 0).length * 25
export const festivalTitle = () => text('Island Games', 'เกมชาวเกาะ')
export function prizeLine(gold, xp) {
  return '+' + gold + text(' gold', ' ทอง') + ' · +' + xp + ' XP'
}
export function recordWin(s, id) {
  const { gold, xp } = contests[id],
    first = !wins(s, id)
  if (id === 'chess') s.wins++
  else {
    s.beachWins ??= {}
    s.beachWins[id] = wins(s, id) + 1
  }
  const score = festivalScore(s)
  const bonus = first && score === 100 ? 100 : 0
  s.gold += gold + bonus
  s.xp += xp
  return { first, gold, xp, score, bonus }
}
export function trophy(result, ui) {
  const { score, first, bonus } = result
  return (
    '<div class="trophy">' +
    festivalTitle() +
    ' · ' +
    score +
    '%' +
    (bonus ? text(' · +100 gold bonus', ' · โบนัส 100 ทอง') : '') +
    (first
      ? ui.btn(ui.icon('share-2') + text('Share card', 'แชร์การ์ด'), 'festival', score, 'choice milestone')
      : '') +
    '</div>'
  )
}
export function gamesJournal(s, ui) {
  const score = festivalScore(s)
  return (
    '<div class="card-progress festival-log"><b>' +
    festivalTitle() +
    ' · ' +
    score +
    '%</b>' +
    '<progress max="100" value="' +
    score +
    '"></progress>' +
    '<div class="note">' +
    text(
      'Each first win adds 25%. Win all four for a 100 gold bonus. Replays still earn gold and XP.',
      'ชนะครั้งแรกแต่ละเกมเพิ่ม 25% ครบสี่เกมรับโบนัส 100 ทอง เล่นซ้ำชนะยังได้ทองและ XP',
    ) +
    '</div>' +
    Object.entries(contests)
      .map(
        ([id, g]) =>
          '<div class="result-row"><span>' +
          (wins(s, id) ? '✓' : '◇') +
          ' ' +
          tr(g.name) +
          '</span><span>' +
          text('Wins · ', 'ชนะ · ') +
          wins(s, id) +
          '</span></div>',
      )
      .join('') +
    '<div class="note">' +
    text(
      'Play chess at camp. Find the other three games at Coral Cove.',
      'เล่นหมากรุกที่ค่าย อีกสามเกมอยู่ที่อ่าวปะการัง',
    ) +
    '</div>' +
    (score
      ? ui.btn(ui.icon('share-2') + text('Island Games cards', 'การ์ดเกมชาวเกาะ'), 'festival', score)
      : '') +
    ui.btn(tr('Coral Cove'), 'cove') +
    '</div>'
  )
}
