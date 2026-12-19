import { roads, targets, home, bounds, streetAt, north } from './layout.js'
import { sin, cos, PI } from './math.js'
const [x0, z0, x1, z1] = bounds,
  scale = 342 / Math.hypot((x1 - x0) * 0.87, (z1 - z0) * 0.87)
const X = (x) => 200 + (x - (x0 + x1) * 0.5) * scale,
  Z = (z) => 200 + (z - (z0 + z1) * 0.5) * scale
export function map(canvas, street) {
  const ctx = canvas.getContext('2d')
  const base = document.createElement('canvas')
  base.width = base.height = 400
  const c = base.getContext('2d')
  c.fillStyle = '#101d29e3'
  c.fillRect(0, 0, 400, 400)
  c.fillStyle = '#39634e'
  c.fillRect(0, 0, 400, Z(north))
  c.fillStyle = '#5197ad'
  c.beginPath()
  c.ellipse(X(-34), Z(north - 33), 62, 11, 0, 0, PI * 2)
  c.fill()
  c.strokeStyle = '#6c7e8b'
  c.lineWidth = 12
  c.lineCap = 'round'
  c.beginPath()
  for (const [x, z, a, b] of roads) {
    c.moveTo(X(x), Z(z))
    c.lineTo(X(a), Z(b))
  }
  c.stroke()
  c.strokeStyle = '#ffffffb0'
  c.lineWidth = 6
  c.beginPath()
  c.arc(200, 200, 197, 0, 2 * PI)
  c.stroke()
  c.font = 'bold 28px Arial'
  c.fillStyle = 'white'
  c.fillText('N', 190, 33)
  function dot(x, z, color, r) {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.arc(X(x), Z(z), r, 0, PI * 2)
    ctx.fill()
    ctx.stroke()
  }
  return (s) => {
    ctx.clearRect(0, 0, 400, 400)
    ctx.drawImage(base, 0, 0)
    ctx.lineWidth = 3
    ctx.strokeStyle = '#10131d'
    const player = s.mode === 'car' ? s.car : s.nan
    const name = streetAt(player.x, player.z)
    if (street.textContent !== name) street.textContent = name
    dot(...home, '#fff', 7)
    if (player !== s.car) dot(s.car.x, s.car.z, '#58caff', 10)
    targets.forEach(([x, z], i) => {
      if (s.collected.has(i)) return
      ctx.beginPath()
      for (let j = 0; j < 10; j++) {
        const r = j % 2 ? 6.6 : 14.6
        ctx.lineTo(X(x) + r * sin((j * PI) / 5), Z(z) - r * cos((j * PI) / 5))
      }
      ctx.closePath()
      ctx.fillStyle = '#ffda04'
      ctx.fill()
      ctx.stroke()
    })
    ctx.save()
    ctx.translate(X(player.x), Z(player.z))
    ctx.rotate(s.camYaw)
    ctx.beginPath()
    ctx.moveTo(0, -19)
    ctx.lineTo(14, 14)
    ctx.lineTo(0, 8)
    ctx.lineTo(-14, 14)
    ctx.closePath()
    ctx.fillStyle = player === s.car ? '#53cfff' : 'white'
    ctx.fill()
    ctx.stroke()
    ctx.restore()
  }
}
