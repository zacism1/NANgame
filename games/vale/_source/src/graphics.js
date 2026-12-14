import { text } from './language.js'
export const profiles = ['auto', 'quality', 'speed']
const key = 'vale-graphics'
export function graphicsLabel(mode) {
  return {
    auto: text('Auto', 'อัตโนมัติ'),
    quality: text('High detail', 'รายละเอียดสูง'),
    speed: text('Performance', 'เน้นความลื่นไหล'),
  }[mode]
}
export function graphicsMenu(world, ui) {
  const { btn, show } = ui
  const descriptions = [
    text(
      'Adjusts resolution and drawing distance as you play.',
      'ปรับความละเอียดและระยะการแสดงผลตามความเร็วของเกม',
    ),
    text('Sharper image, full scenery and detailed shadows.', 'ภาพคมชัด ฉากเต็มระยะ และเงาละเอียด'),
    text(
      'Shorter view and lighter shadows for slower devices.',
      'ลดระยะการแสดงผลและเงาสำหรับอุปกรณ์ที่ทำงานช้า',
    ),
  ]
  show(
    text('Graphics', 'กราฟิก'),
    profiles
      .map(
        (m, i) =>
          btn(
            (world.graphics.mode === m ? '✓ ' : '') + graphicsLabel(m),
            'mode',
            i,
            m === world.graphics.mode ? 'choice tracked' : 'choice',
          ) +
          '<p class="note">' +
          descriptions[i] +
          '</p>',
      )
      .join('') + btn('Resume', 'close', 0, 'gold'),
    {
      mode: (i) => {
        world.graphics.set(profiles[i])
        world.redraw()
        graphicsMenu(world, ui)
      },
    },
  )
}
// Keep costly resizes out of the frame loop except for sustained changes in pace.
export function graphics(renderer, cam, touch, light, lastLight) {
  const api = { mode: 'auto', tier: 2, set, resize, sample }
  let frames = 0,
    seconds = 0,
    good = 0
  function resize() {
    cam.aspect = innerWidth / innerHeight
    cam.fov = cam.aspect < 0.9 ? 69 : 54
    cam.updateProjectionMatrix()
    const limit = [0.85, 1.15, 1.75, 3.4][api.tier] * 1e6
    const ratio = Math.min(
      api.tier === 3 ? Math.max(devicePixelRatio, 1.25) : devicePixelRatio,
      [0.83, 1, 1.35, 1.8][api.tier],
      Math.sqrt(limit / (innerWidth * innerHeight)),
    )
    renderer.setPixelRatio(ratio)
    renderer.setSize(innerWidth, innerHeight, false)
  }
  function tier(n) {
    api.tier = n
    const shadows = n === 3 || (!touch && n >= 2)
    renderer.shadowMap.enabled = shadows
    const px = n === 3 ? 1536 : 1024
    if (light.shadow.mapSize.x !== px) {
      light.shadow.map?.dispose()
      light.shadow.map = null
      light.shadow.mapSize.set(px, px)
    }
    lastLight.y = -100
    renderer.shadowMap.needsUpdate = true
    resize()
  }
  function set(mode) {
    api.mode = profiles.includes(mode) ? mode : 'auto'
    frames = seconds = good = 0
    tier({ auto: 2, speed: 0, quality: 3 }[api.mode])
    try {
      localStorage.setItem(key, api.mode)
    } catch {}
  }
  function sample(dt) {
    if (api.mode !== 'auto' || dt <= 0) return
    frames++
    seconds += dt
    if (seconds < 2.25) return
    const fps = frames / seconds
    frames = seconds = 0
    good = fps > 54 ? good + 1 : 0
    if (fps < 40 && api.tier > 0) tier(api.tier - 1)
    else if (good >= 3 && api.tier < 2) {
      tier(api.tier + 1)
      good = 0
    }
  }
  let mode
  try {
    mode = localStorage.getItem(key)
  } catch {}
  set(mode)
  window.addEventListener('resize', resize)
  return api
}
