import { Chess } from 'chess.js'
export { Chess }
const points = { p: 100, n: 310, b: 320, r: 500, q: 900, k: 0 }
function score(m) {
  const centre = (s) => 3.5 - Math.abs(s.charCodeAt(0) - 100.5) - Math.abs(Number(s[1]) - 4.5)
  return (
    (points[m.captured] || 0) +
    (m.promotion ? points[m.promotion] - 100 : 0) +
    (m.san.includes('+') ? 35 : 0) +
    (m.san.startsWith('O') ? 60 : 0) +
    (centre(m.to) - centre(m.from)) * (m.piece === 'k' ? -5 : 9)
  )
}
// Shallow tactical search with occasional oversights and varied opening choices.
// The beginner target is approximate. It is not a rated or calibrated engine.
export function reply(fen, rng = Math.random) {
  const game = new Chess(fen)
  const moves = game.moves({ verbose: true })
  if (!moves.length) return
  const mate = moves.find((m) => m.san.endsWith('#'))
  if (mate) return mate.lan
  const slip = rng() < 0.16
  let best = -Infinity,
    choice
  for (const m of moves) {
    let s = score(m) + rng() * (slip ? 305 : 53)
    if (!slip) {
      game.move(m)
      const answers = game.moves({ verbose: true })
      const cost = Math.max(0, ...answers.map((r) => (r.san.endsWith('#') ? 9000 : score(r))))
      s -= cost * (0.69 + rng() * 0.35)
      game.undo()
    }
    if (s > best) {
      best = s
      choice = m.lan
    }
  }
  return choice
}
