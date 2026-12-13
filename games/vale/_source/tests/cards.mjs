import { strict as assert } from 'node:assert'
import { readFileSync, mkdirSync } from 'node:fs'
import { chromium, webkit } from 'playwright'
import { serve } from './server.mjs'
import { progress } from '../src/cards.js'
import { sites } from '../src/land.js'
import { toggle } from '../src/trials.js'
mkdirSync('test-output', { recursive: true })
const full = { seals: [0, 1, 2, 3, 4], won: true, relics: sites.map((c) => c.perk) }
assert.deepEqual(progress(full).unlocked, [25, 50, 75, 100])
assert.deepEqual(progress({ ...full, won: false }).unlocked, [25, 50, 75])
assert.deepEqual(progress({ seals: [0, 0, 1], relics: [], won: false }).unlocked, [])
const { server, url } = await serve()
async function run(mobile) {
  const browser = await (mobile ? webkit : chromium).launch(
    mobile ? {} : { channel: 'chrome', args: ['--enable-unsafe-swiftshader'] },
  )
  const tag = mobile ? 'webkit' : 'chrome'
  const page = await browser.newPage({
    hasTouch: mobile,
    viewport: mobile ? { width: 390, height: 844 } : { width: 1280, height: 800 },
  })
  page.setDefaultTimeout(12000)
  const errors = []
  page.on('pageerror', (e) => {
    errors.push(e)
    console.error(e)
  })
  try {
    const click = (sel) => page.locator(sel).click()
    const action = (a, i = 0) => click('[data-act="' + a + '"][data-index="' + i + '"]')
    const shot = (n) =>
      page.screenshot({ path: 'test-output/' + tag + '-card-' + n + '.jpg', quality: 94 })
    const open = async (state) => {
      await page.goto('about:blank')
      const site = (process.env.URL || url) + '?lang=' + (mobile ? 'th' : 'en')
      await page.goto(site)
      await page.evaluate((data) => localStorage.setItem('embervale-v1', JSON.stringify(data)), state)
      await page.reload()
      await click('#play')
      await page.waitForSelector('#hud')
    }
    await open({ ...full, seals: [1, 2, 3, 4], won: false, relics: ['bird'], x: -1.65, z: 93 })
    await click('#use')
    await action('trial')
    const mask = await page
      .locator('.tile')
      .evaluateAll((a) => a.reduce((m, t, i) => m + (t.classList.contains('lit') ? 1 << i : 0), 0))
    for (let v = 1; v < 512; v++) {
      let m = mask
      const moves = []
      for (let i = 0; i < 9; i++)
        if (v & (1 << i)) {
          m = toggle(m, i)
          moves.push(i)
        }
      if (m === 511) {
        for (const i of moves) await action('tile', i)
        break
      }
    }
    await shot('unlock')
    await action('cards', 50)
    const ready = () => page.waitForSelector('[data-act=download]:enabled')
    await ready()
    assert.equal(await page.locator('.card-levels button').count(), 2)
    await shot('50')
    await click('#close')
    await open(full)
    // Stub the OS dialog. Verify actual bytes and caption without sending a message.
    await page.evaluate(() => {
      Object.defineProperty(navigator, 'canShare', {
        configurable: true,
        value: ({ files }) => files[0].type === 'image/png',
      })
      Object.defineProperty(navigator, 'share', {
        configurable: true,
        value: ({ files, text }) => {
          window.payload = [files[0].name, files[0].size, text]
          return Promise.reject(new DOMException('cancel', 'AbortError'))
        },
      })
    })
    await click('#journal')
    await action('cards', 100)
    await ready()
    await shot('100')
    await action('language', 0)
    await ready()
    const [sample] = await Promise.all([page.waitForEvent('download'), action('download')])
    await sample.saveAs('test-output/' + tag + '-100-en.png')
    await action('level', 50)
    await action('language', 0)
    await page.fill('#card-player', 'Mali')
    await ready()
    await action('share')
    const data = await page.evaluate(() => window.payload)
    assert.equal(data[0], 'Embervale-50-en.png')
    assert.ok(data[1] > 100000)
    assert.equal(data[2], 'Mali · Embervale · 50% complete')
    await action('level', 100)
    await action('language', 1)
    await page.fill('#card-player', 'มะลิ')
    await ready()
    await action('share')
    assert.deepEqual(await page.evaluate(() => [window.payload[0], window.payload[2]]), [
      'Embervale-100-th.png',
      'มะลิ · Embervale · สำเร็จแล้ว 100%',
    ])
    await shot('thai')
    const [download] = await Promise.all([page.waitForEvent('download'), action('download')])
    assert.equal(download.suggestedFilename(), 'Embervale-100-th.png')
    const file = 'test-output/' + tag + '-100-th.png'
    await download.saveAs(file)
    const bytes = readFileSync(file)
    assert.equal(bytes.readUInt32BE(16), 1440)
    assert.equal(bytes.readUInt32BE(20), 864)
    await page.setViewportSize({ width: 844, height: 390 })
    await shot('landscape')
    await page.evaluate(() =>
      Object.defineProperty(navigator, 'share', { configurable: true, value: undefined }),
    )
    await action('level', 25)
    await ready()
    assert.equal(await page.locator('[data-act=share]').isVisible(), false)
    assert.equal(await page.locator('[data-act=download]').isVisible(), true)
    assert.equal(await page.evaluate(() => document.documentElement.lang), mobile ? 'th' : 'en')
    await click('#close')
    assert.deepEqual(errors, [])
    console.log(
      tag,
      'milestone reward, journal, language switch, PNG export, simulated share and fallback passed',
    )
  } finally {
    await browser.close()
  }
}
try {
  for (const m of [false, true]) await run(m)
} finally {
  server.close()
}
