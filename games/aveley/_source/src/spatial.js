// Pre-expand the rectangles once. A point query then visits just one bucket
// even where a collision circle or camera boom reaches into another cell.
export function nearby(rects, margin) {
  const buckets = new Map(),
    empty = []
  const cell = (x) => Math.floor(x / 16)
  const key = (i, j) => i * 1024 + j
  for (const rect of rects) {
    const [a, b, c, d] = rect
    for (let i = cell(a - margin); i <= cell(c + margin); i++)
      for (let j = cell(b - margin); j <= cell(d + margin); j++) {
        const k = key(i, j)
        if (!buckets.has(k)) buckets.set(k, [])
        buckets.get(k).push(rect)
      }
  }
  return (x, z) => buckets.get(key(cell(x), cell(z))) || empty
}
