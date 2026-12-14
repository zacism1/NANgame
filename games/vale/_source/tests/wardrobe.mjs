import { createServer } from 'vite'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
mkdirSync('test-output', { recursive: true })
const server = await createServer({
  server: { hmr: false, host: '127.0.0.1', port: 0 },
  logLevel: 'error',
})
await server.listen()
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ viewport: { width: 1550, height: 605 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(server.resolvedUrls.local[0])
  await page.evaluate(async () => {
    const T = await import('/node_modules/three/build/three.module.js')
    const { preload } = await import('/src/assets.js')
    const { character } = await import('/src/wardrobe.js')
    const { batch } = await import('/src/batch.js')
    const { explorer } = await import('/src/creatures.js')
    await preload()
    const r = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true })
    r.setSize(1550, 605)
    document.body.replaceChildren(r.domElement)
    document.body.style.background = 'radial-gradient(ellipse at 50% 73%,#69877c,#193637 72%,#0b222b)'
    const scene = new T.Scene(),
      cam = new T.OrthographicCamera(-3.4, 3.4, 2.66, 0, 0.1, 100)
    cam.position.set(0, 0, 8)
    const light = new T.DirectionalLight(0xffead0, 2.35)
    light.position.set(4, 6, 5)
    const rim = new T.DirectionalLight(0xffe398, 2.1)
    rim.position.set(-2, 4, -4)
    scene.add(light, rim, new T.HemisphereLight(0xfffbea, 0xbbe1ed, 1.65))
    const figures = ['explorer', 'trial', 'shop', 'story', 'chess', 'beach'].map((role, i) => {
      const seat = i >= 2 && i < 5
      const m = i ? character([0, 1, 2, 4, 3, 2][i], role, seat) : explorer()
      batch(m, role)
      m.root.position.set(1.12 * (i - 2.5), 0.15, 0)
      scene.add(m.root)
      return m
    })
    window.pose = (angle) => {
      for (const f of figures) f.root.rotation.y = angle
      r.render(scene, cam)
    }
    window.portraits = () => {
      scene.remove(...figures.map((m) => m.root))
      const size = 248
      const atlas = document.createElement('canvas')
      atlas.width = size * 6
      atlas.height = size
      const ctx = atlas.getContext('2d')
      const lens = new T.OrthographicCamera(-0.681, 0.681, 2.345, 0.983, 0.1, 30)
      lens.position.set(0, 0, 6)
      r.setSize(size, size)
      for (let i = 0; i < 6; i++) {
        const role = i < 4 ? 'trial' : i === 4 ? 'shop' : 'story'
        const m = character([1, 2, 3, 4, 2, 4][i], role, i >= 4)
        batch(m, 'cameo' + i)
        m.root.rotation.y = i % 2 ? 0.219 : -0.22
        m.head.rotation.y = -m.root.rotation.y * 0.55
        m.root.position.y = i >= 4 ? 0.17 : 0
        scene.add(m.root)
        r.render(scene, lens)
        ctx.drawImage(r.domElement, i * size, 0)
        scene.remove(m.root)
      }
      return atlas.toDataURL('image/webp', 0.92).split(',')[1]
    }
    window.pose(0)
  })
  for (const [name, angle] of [
    ['front', 0],
    ['side', 1.44],
    ['back', 3.14],
  ]) {
    await page.evaluate((a) => window.pose(a), angle)
    await page.screenshot({ path: 'test-output/outfits-' + name + '.jpg', quality: 96 })
  }
  if (process.env.PORTRAITS) {
    const file = await page.evaluate(() => window.portraits())
    writeFileSync('public/assets/cameos.webp', Buffer.from(file, 'base64'))
  }
  assert.deepEqual(errors, [])
  console.log('Six character outfits rendered from three angles')
} finally {
  await browser.close()
  await server.close()
}
