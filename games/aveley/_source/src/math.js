export function random(seed) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
}
export const { sin, cos, PI, atan2, abs, min, max, hypot } = Math
export const clamp = (x, a, b) => min(max(x, a), b)
export const lerp = (a, b, t) => a + (b - a) * t
export const angle = (a, b) => atan2(sin(b - a), cos(b - a))
export const ease = (t) => ((t = clamp(t, 0, 1)), t * t * (3 - 2 * t))
export function sample(rows, x) {
  const j = clamp(
    rows.findIndex((r) => r[0] >= x),
    1,
    rows.length - 1,
  )
  if (x >= rows.at(-1)[0]) return rows.at(-1)
  const a = rows[j - 1],
    b = rows[j]
  return a.map((v, i) => lerp(v, b[i], clamp((x - a[0]) / (b[0] - a[0]), 0, 1)))
}
