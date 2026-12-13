export const { sin, cos, abs, min, max, hypot, PI, atan2 } = Math,
  tau = 2 * PI
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
export function random(seed) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
}
export const camps = [
  [0, 90, 'Cinder Hollow', 'Warden Nan', 'embers'],
  [-114, 8, 'Orchid Falls', 'Keeper Nan', 'echo'],
  [115, -8, 'Sunbird Ridge', 'Ranger Nan', 'stones'],
  [-118, -148, 'Mistwood', 'Sage Nan', 'trail'],
  [128, -160, 'Jaguar Bluff', 'Scout Nan', 'embers'],
  [0, -215, 'Temple of Dawn', 'Elder Nan', 'gate'],
].map(([x, z, name, nan, trial], id) => ({ x, z, name, nan, trial, id }))
export const edges = [
  [0, 1],
  [0, 2],
  [1, 2],
  [1, 3],
  [2, 4],
  [3, 4],
  [3, 5],
  [4, 5],
]
export const size = 268
export const river = (x) => -79 + 18 * sin(x * 0.035) + 8 * sin(x * 0.076)
export const crossings = [-116, 0, 120]
export function heights(x, z) {
  let riverDist = abs(z - river(x)),
    bridge = min(...crossings.map((b) => abs(x - b)))
  let d = 1000
  for (const c of camps) d = min(d, hypot(x - c.x, z - c.z))
  const hills =
    5 * sin(x * 0.034) * cos(z * 0.044) + 1.6 * cos(x * 0.082 + z * 0.03) + 1.2 * sin(z * 0.09)
  const h = 3.5 + clamp((d - 15) / 28, 0, 1) * hills * 0.57 + max(0, max(abs(x), abs(z)) - 230) * 0.29
  return max(
    -1.2,
    min(max(0.85, h), (riverDist - 7) * 0.46, min(12, bridge * 0.38 + 1.9) + max(0, riverDist - 27)),
  )
}
export function floor(x, z) {
  return crossings.some((b) => abs(x - b) < 2.7 && abs(z - river(b)) < 29)
    ? max(2.12, heights(x, z))
    : max(-0.86, heights(x, z))
}
export const near = (a, b) => hypot(a.x - b.x, a.z - b.z)
export const routes = edges.map(([i, j]) => {
  let a = camps[i],
    b = camps[j]
  return { a, b, len: near(a, b) }
})
export function trail(x, z) {
  let d = 500
  for (const { a, b, len } of routes) {
    const t = clamp(((x - a.x) * (b.x - a.x) + (z - a.z) * (b.z - a.z)) / (len * len), 0, 1)
    d = min(d, hypot(x - a.x - (b.x - a.x) * t, z - a.z - (b.z - a.z) * t))
  }
  return d
}
export function atlas() {
  const map = document.createElement('canvas'),
    n = 1024
  map.width = map.height = n
  const ctx = map.getContext('2d'),
    data = ctx.createImageData(n, n),
    rng = random(101)
  for (let i = 0; i < n * n; i++) {
    const x = ((i % n) / n - 0.5) * size * 2,
      z = (Math.floor(i / n) / n - 0.5) * size * 2
    const h = heights(x, z),
      t = trail(x, z)
    let d = 500
    for (const c of camps) d = min(d, hypot(x - c.x, z - c.z))
    const w = sin(x * 0.24 + z * 0.32) * 0.36 + cos(x * 0.59 - z * 0.42) * 0.32 + rng() * 0.4
    const mix = clamp(max(2.9 - t, 9 - d, 1.55 - h * 1.5) + w, 0, 1)
    const v = sin(x * 0.15) * cos(z * 0.21) * 14 + sin(x * 0.076 + z * 0.094) * 11 + 10 * w + 12 * rng()
    const gravel = rng() < 0.03 ? -25 : 0
    data.data.set(
      [
        78 + v * 1.4 + mix * (129 + gravel),
        137 + v + mix * (27 + gravel),
        58 + v * 0.55 + mix * (41 + gravel),
        255,
      ],
      4 * i,
    )
  }
  ctx.putImageData(data, 0, 0)
  return map
}

// Optional encounters mark the farther corners as well as the main routes.
export const vaults = [
  [-51, 47],
  [54, 50],
  [-45, 4],
  [56, -6],
  [-113, -36],
  [120, -47],
  [-63, -151],
  [72, -151],
  [-201, 137],
  [185, 161],
  [0, 198],
  [202, -205],
  [-196, -196],
  [1, -45],
].map(([x, z], id) => ({ x, z, id }))
