// A fictional street grid. Custom builds can replace this data at build time.
const layout = import.meta.env?.VITE_DISTRICT
  ? JSON.parse(import.meta.env?.VITE_DISTRICT)
  : {
      avenues: [
        [-147, 'Barton St'],
        [-77, 'Darwell Way'],
        [0, 'Wattlebird Way'],
        [78, 'Pitsford Chase'],
      ],
      streets: [
        [-145, 'Hollingworth Dr'],
        [72, 'Buttermere Grange'],
        [140, 'Langsett St'],
      ],
      start: 0,
    }
export const { avenues, streets, start } = layout
export const [west, inner, east, outer] = avenues.map((a) => a[0])
export const [north, south, end] = streets.map((a) => a[0])
export const roads = [
  ...avenues.map(([x, name], i) => [x, north, x, i === 0 || i === 3 ? end : south, name]),
  ...streets.map(([z, name]) => [west, z, outer, z, name]),
]
export const bounds = [west - 10, north - 41, outer + 10, end + 10]
export const targets = [
  [east, north + 47],
  [inner - 4, north],
  [west, south - 45],
  [inner + 20, end],
  [outer, south - 22],
  [inner, south],
]
export const home = [-9, start]
export function streetAt(x, z) {
  let best = 'Aveley',
    distance = 19
  for (const [a, b, c, d, name] of roads) {
    const r = Math.hypot(Math.max(a - x, 0, x - c), Math.max(b - z, 0, z - d))
    if (r < distance) {
      best = name
      distance = r
    }
  }
  return best
}
