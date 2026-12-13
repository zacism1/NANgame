import { serve } from './server.mjs'
import { chromium } from 'playwright'
const { server, url } = await serve()
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  page.on('pageerror', console.error)
  page.on('console', (m) => {
    if (m.type() === 'error') console.error(m.text().slice(0, 800))
  })
  await page.addInitScript(() => {
    const gl = WebGL2RenderingContext.prototype
    let calls = 0,
      tris = 0,
      last = 0
    window.samples = []
    for (const key of ['drawArrays', 'drawElements', 'drawElementsInstanced', 'drawArraysInstanced']) {
      const raw = gl[key]
      gl[key] = function (...args) {
        calls++
        if (args[0] === 4)
          tris +=
            (args[key.includes('Arrays') ? 2 : 1] / 3) * (key.endsWith('Instanced') ? args.at(-1) : 1)
        return raw.apply(this, args)
      }
    }
    function step(t) {
      if (calls) {
        window.samples.push([calls, tris, t - last, t - window.start])
        last = t
        calls = tris = 0
      }
      requestAnimationFrame(step)
    }
    requestAnimationFrame(step)
  })
  await page.goto(url)
  await page.evaluate(() => {
    window.start = performance.now()
    document.querySelector('#play').click()
  })
  await page.waitForFunction(() => samples.length > 6)
  await page.waitForTimeout(3600)
  console.log(
    await page.evaluate(() => {
      let s = samples.slice(5)
      return {
        first: samples[0],
        calls: s.reduce((n, f) => n + f[0], 0) / s.length,
        tris: s.reduce((n, f) => n + f[1], 0) / s.length,
        fps: (1000 * s.length) / s.reduce((n, f) => n + f[2], 0),
      }
    }),
  )
} finally {
  await browser.close()
  server.close()
}
