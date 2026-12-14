export const { sin, cos, abs, min, max, hypot, PI, atan2 } = Math,
  tau = 2 * PI
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
export function random(seed) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
}
export const camps = [
  [0, 90, 'Cinder Hollow', 'Guardian Nan', 'embers'],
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
// Keep IDs stable across releases. The six camps still own the main quest.
export const sites = [
  [-36, 65, 'Rootwell', 'pipes', 'magnet'],
  [0, 148, 'Parrot Court', 'four', 'bird'],
  [317, 230, 'Tide Garden', 'slide', 'fins'],
  [-311, 257, 'Amber Spire', 'code', 'sense'],
  [-322, -294, 'Cloud Market', 'dice', 'wind'],
  [312, -297, 'Moon Archive', 'mosaic', 'crown'],
].map(([x, z, name, game, perk], id) => ({ x, z, name, game, perk, id, letter: 'ABCDEF'[id] }))
export const cove = { x: 80, z: 97, name: 'Coral Cove', letter: '★', id: 'cove' }
export const beachTables = [
  { id: 'sand', name: 'Tic-tac-toe', x: 73, z: 94 },
  { id: 'twenty', name: 'Lagoon 21', x: 80, z: 94 },
  { id: 'pairs', name: 'Reef Pairs', x: 87, z: 94 },
]
export const places = [...camps, ...sites, cove]
// Distance in metres from the elliptical lagoon shoreline.
export const shore = (x, z) => Math.sqrt(((x - 93) * 0.7) ** 2 + (z - 60) ** 2) - 25
edges.push([7, 12])
edges.push([0, 6], [0, 7], [7, 8], [7, 9], [2, 8], [1, 9], [3, 10], [4, 11], [9, 10], [8, 11], [10, 11])
export const size = 440
export const river = (x) => -79 + 18 * sin(x * 0.035) + 8 * sin(x * 0.076)
export const crossings = [-317, -116, 0, 120, 315]
export function heights(x, z) {
  let riverDist = abs(z - river(x)),
    bridge = 1000
  for (const b of crossings) bridge = min(bridge, abs(x - b))
  let d = 1000
  for (const c of places) d = min(d, (x - c.x) ** 2 + (z - c.z) ** 2)
  d = Math.sqrt(d)
  const hills =
    5 * sin(x * 0.034) * cos(z * 0.044) + 1.6 * cos(x * 0.082 + z * 0.03) + 1.2 * sin(z * 0.09)
  const h =
    3.5 + clamp((d - 15) / 28, 0, 1) * hills * 0.57 + max(0, max(abs(x), abs(z)) - (size - 38)) * 0.29
  if (x > 33 && x < 153 && z > 18 && z < 120) {
    const beach = shore(x, z)
    const sand = clamp(beach * 0.23, -1.2, 1.35)
    const fade = clamp(Math.min(beach - 7, Math.hypot(x - cove.x, z - cove.z) - 12) / 9, 0, 1)
    if (fade < 1) return sand + (max(0.85, h) - sand) * fade
  }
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
  let a = places[i],
    b = places[j]
  return { a, b, len: near(a, b) }
})
routes.push({ a: { x: 0, z: 97 }, b: cove, len: 80 })
export function trail(x, z) {
  let d = 250000
  for (const { a, b, len } of routes) {
    const t = clamp(((x - a.x) * (b.x - a.x) + (z - a.z) * (b.z - a.z)) / (len * len), 0, 1)
    d = min(d, (x - a.x - (b.x - a.x) * t) ** 2 + (z - a.z - (b.z - a.z) * t) ** 2)
  }
  return Math.sqrt(d)
}
export function atlas() {
  const map = document.createElement('canvas'),
    n = 1024
  map.width = map.height = n
  const ctx = map.getContext('2d')
  ctx.translate(n / 2, n / 2)
  ctx.scale(n / (size * 2), n / (size * 2))
  ctx.fillStyle = '#548739'
  ctx.fillRect(-size, -size, size * 2, size * 2)
  const rng = random(704)
  for (let i = 0; i < 2300; i++) {
    const x = rng() * size * 2 - size,
      z = rng() * size * 2 - size,
      r = 12 + rng() * 45
    const g = ctx.createRadialGradient(x, z, 0, x, z, r)
    g.addColorStop(
      0,
      rng() < 0.5 ? '#123a344f' : z < -175 ? '#58b5ad50' : x < -180 ? '#eca93660' : '#b9d94050',
    )
    g.addColorStop(1, 'transparent')
    ctx.fillStyle = g
    ctx.fillRect(x - r, z - r, 2 * r, 2 * r)
  }
  ctx.lineCap = 'round'
  for (const [w, col] of [
    [8, '#908941'],
    [6, '#be974f'],
    [4, '#f2bf78'],
  ]) {
    ctx.strokeStyle = ctx.fillStyle = col
    ctx.lineWidth = w
    ctx.beginPath()
    for (const { a, b } of routes) {
      ctx.moveTo(a.x, a.z)
      ctx.lineTo(b.x, b.z)
    }
    ctx.stroke()
    for (const c of places) {
      ctx.beginPath()
      ctx.arc(c.x, c.z, 5 + w * 0.55, 0, tau)
      ctx.fill()
    }
  }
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
  [-164, 204],
  [171, 192],
  [-299, 91],
  [314, 90],
  [294, -172],
  [-307, -181],
  [236, -242],
  [-224, -224],
  [0, -295],
  [182, 341],
  [-186, 346],
  [8, 359],
  [-383, -364],
  [381, 349],
  [-375, 355],
  [374, -351],
].map(([x, z], id) => ({ x, z, id }))
