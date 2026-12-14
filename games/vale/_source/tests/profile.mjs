import { mkdirSync } from 'node:fs'
import { serve } from './server.mjs'
import { chromium } from 'playwright'
mkdirSync('test-output', { recursive: true })
const { server, url } = await serve(process.env.ROOT || 'dist')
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
  await page.goto(process.env.URL || url)
  if (process.env.MODE)
    await page.evaluate((m) => localStorage.setItem('vale-graphics', m), process.env.MODE)
  await page.evaluate(() => {
    window.start = performance.now()
    document.querySelector('#play').click()
  })
  await page.waitForFunction(() => samples.length > 6)
  const measure = async (label) => {
    console.log(
      label,
      await page.evaluate(() => {
        const s = samples.splice(0).slice(5)
        const sorted = s.map((f) => f[2]).sort((a, b) => a - b)
        return {
          calls: Math.round(s.reduce((n, f) => n + f[0], 0) / s.length),
          tris: Math.round(s.reduce((n, f) => n + f[1], 0) / s.length),
          fps: +((1000 * s.length) / s.reduce((n, f) => n + f[2], 0)).toFixed(1),
          p95: sorted[Math.floor(s.length * 0.95)].toFixed(1),
          over33: sorted.filter((t) => t > 34).length,
          resolution: document.querySelector('#game').width,
        }
      }),
    )
    if (process.env.SHOTS)
      await page.screenshot({ path: 'test-output/' + process.env.SHOTS + label + '.jpg', quality: 94 })
  }
  await page.waitForTimeout(3250)
  await measure('camp')
  await page.keyboard.down('Shift')
  await page.keyboard.down('d')
  await page.waitForTimeout(6840)
  await page.keyboard.up('d')
  await page.keyboard.up('Shift')
  await measure('sprint')
  await page.waitForTimeout(2500)
  await measure('shore')
  await page.keyboard.down('ArrowLeft')
  await page.waitForTimeout(3000)
  await page.keyboard.up('ArrowLeft')
  await measure('turn')
} finally {
  await browser.close()
  server.close()
}
