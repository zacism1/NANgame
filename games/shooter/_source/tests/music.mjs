import { webkit, chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = process.env.CHROME
  ? await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
  : await webkit.launch()
try {
  const p = await browser.newPage({ hasTouch: true, viewport: { width: 390, height: 844 } })
  const errors = []
  p.on('pageerror', (e) => errors.push(String(e)))
  await p.addInitScript(() => {
    const connect = AudioNode.prototype.connect
    AudioNode.prototype.connect = function (dest, ...args) {
      if (dest === this.context.destination) {
        window.meter = this.context.createAnalyser()
        connect.call(this, meter)
      }
      return connect.call(this, dest, ...args)
    }
  })
  await p.goto(process.env.URL || 'http://localhost:4173/')
  const level = async () => {
    await p.waitForTimeout(800)
    return p.evaluate(() => {
      const wave = new Float32Array(meter.fftSize)
      meter.getFloatTimeDomainData(wave)
      return Math.sqrt(wave.reduce((s, v) => s + v * v, 0) / wave.length)
    })
  }
  await p.tap('#prefs')
  const start = await level()
  assert(start > 0.0001, 'Missing menu music')
  await p.fill('#set-music', '0')
  const silent = await level()
  assert(silent < 0.0001, 'Music slider did not silence the score')
  await p.fill('#set-music', '70')
  await p.tap('#content .cta')
  const restored = await level()
  assert(restored > 0.0001)
  await p.tap('#audio')
  assert((await level()) < 0.0001)
  await p.reload()
  await p.tap('#prefs')
  assert.equal(await p.inputValue('#set-music'), '70')
  assert.equal(await p.isChecked('#set-audio'), false)
  await p.tap('#set-audio')
  await p.tap('#content .cta')
  await p.tap('#play')
  await p.waitForSelector('#hud')
  const play = await level()
  assert(play > 0.0001)
  await p.tap('#pause')
  const paused = await level()
  assert(paused < 0.0001, 'Audio continues in pause')
  await p.tap('#content .cta')
  assert((await level()) > 0.0001)
  assert.deepEqual(errors, [])
  console.log('RMS and persistence checks passed', { start, silent, restored, play, paused })
} finally {
  await browser.close()
}
