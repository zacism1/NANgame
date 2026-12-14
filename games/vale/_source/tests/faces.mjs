import { createServer } from 'vite'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
mkdirSync('test-output', { recursive: true })
const server = await createServer({
  server: { hmr: false, host: '127.0.0.1', port: 0 },
  logLevel: 'error',
})
await server.listen()
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 444 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 180))
  })
  await page.goto(server.resolvedUrls.local[0])
  await page.evaluate(async () => {
    const T = await import('/node_modules/three/build/three.module.js')
    const { preload } = await import('/src/assets.js')
    const { character } = await import('/src/wardrobe.js')
    const { batch } = await import('/src/batch.js')
    await preload()
    const r = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true })
    r.setSize(1440, 444)
    document.body.replaceChildren(r.domElement)
    document.body.style.background = 'radial-gradient(ellipse at 50% 73%,#618379,#123632 82%,#0b222b)'
    const scene = new T.Scene(),
      cam = new T.OrthographicCamera(-1.84, 1.84, 0.567, -0.567, 0.1, 100)
    cam.position.set(0, 1.748, 6)
    const light = new T.DirectionalLight(0xffede3, 1.67)
    light.position.set(4, 6, 5)
    const rim = new T.DirectionalLight(0xffe3ae, 2.14)
    rim.position.set(-2, 4, -4)
    scene.add(light, rim, new T.HemisphereLight(0xfffbf7, 0xc2e2ef, 1.84))
    const figures = ['trial', 'shop', 'chess', 'story'].map((role, i) => {
      const m = character(i + 1, role, i !== 0)
      batch(m, role)
      m.root.position.set(0.92 * (i - 1.5), i ? 0.17 : 0, 0)
      scene.add(m.root)
      return m
    })
    window.pose = (a) => {
      for (const f of figures) f.root.rotation.y = a
      r.render(scene, cam)
    }
  })
  for (const [name, angle] of [
    ['front', 0],
    ['three', -0.74],
    ['profile', 1.57],
    ['rear', 2.92],
  ]) {
    await page.evaluate((a) => window.pose(a), angle)
    await page.screenshot({
      path: 'test-output/' + (process.env.SHOTS || 'faces') + '-' + name + '.jpg',
      quality: 96,
    })
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await server.close()
}
