import { strict as assert } from 'node:assert'
import { mkdirSync } from 'node:fs'
import { chromium, webkit } from 'playwright'
import { serve } from './server.mjs'
mkdirSync('test-output', { recursive: true })
const { server, url } = await serve()
async function run(mobile) {
  const browser = await (mobile ? webkit : chromium).launch(
    mobile ? {} : { channel: 'chrome', args: ['--enable-unsafe-swiftshader'] },
  )
  try {
    const p = await browser.newPage({
      viewport: mobile ? { width: 390, height: 844 } : { width: 1280, height: 800 },
      hasTouch: mobile,
      deviceScaleFactor: mobile ? 2 : 1,
    })
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('console', (m) => {
      if (m.type() === 'error' && /WebGL|THREE|shader/i.test(m.text()))
        errors.push(m.text().slice(0, 500))
    })
    p.setDefaultTimeout(18000)
    const lang = mobile ? 'th' : 'en'
    const act = (a, i = 0) => p.click('[data-act="' + a + '"][data-index="' + i + '"]')
    const shot = (name) =>
      p.screenshot({ path: 'test-output/' + lang + '-gfx-' + name + '.jpg', quality: 92 })
    await p.goto((process.env.URL || url) + '?lang=' + lang)
    await p.evaluate(() =>
      localStorage.setItem(
        'embervale-v1',
        JSON.stringify({ visited: [0, 1, 2, 3, 4, 5], foundCove: true, seals: [0, 1], wins: 2 }),
      ),
    )
    await p.reload()
    const play = async () => {
      await p.click('#play')
      await p.waitForSelector('#hud')
      await p.waitForTimeout(950)
    }
    await play()
    const width = () => p.locator('#game').evaluate((c) => c.width)
    const pixels = []
    for (const i of [0, 2, 1]) {
      await p.click('#pause')
      await act('graphics')
      if (i === 0) await shot('settings')
      await act('mode', i)
      assert.equal(
        await p.evaluate(() => localStorage.getItem('vale-graphics')),
        ['auto', 'quality', 'speed'][i],
      )
      await p.click('#panel .gold')
      await p.waitForTimeout(650)
      pixels.push(await width())
      await shot(['auto', 'high', 'fast'][i])
    }
    console.log(lang, 'auto, speed, quality widths', pixels)
    assert.ok(pixels[1] < pixels[0] && pixels[0] < pixels[2])
    for (const i of [1, 5]) {
      await p.click('#map')
      await act('track', i)
      await act('travel', i)
      await p.waitForTimeout(1000)
      await shot(i === 1 ? 'falls' : 'temple')
    }
    await p.reload()
    await play()
    assert.equal(await width(), pixels[2])
    await p.click('#pause')
    assert.ok(
      (await p.locator('[data-act=graphics]').innerText()).includes(
        mobile ? 'รายละเอียดสูง' : 'High detail',
      ),
    )
    assert.deepEqual(errors, [])
    console.log(lang, 'graphics switching, travel and reload passed')
  } finally {
    await browser.close()
  }
}
try {
  await run(false)
  await run(true)
} finally {
  server.close()
}
