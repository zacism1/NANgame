import { strict as assert } from 'node:assert'
import { chromium, webkit } from 'playwright'
import { mkdirSync, cpSync } from 'node:fs'
import { serve } from './server.mjs'

const dir = 'test-output/local-arcade'
mkdirSync(dir, { recursive: true })
for (const name of ['index.html', 'js', 'styles', 'games/platformer/index.html', 'assets/nan']) {
  cpSync('../../../' + name, dir + '/' + name, { recursive: true })
}
cpSync('dist', dir + '/games/vale', { recursive: true })
const { server, url } = await serve(dir)
const site = process.env.URL || url
async function run(mobile) {
  const browser = await (mobile ? webkit : chromium).launch(
    mobile ? {} : { channel: 'chrome', args: ['--enable-unsafe-swiftshader'] },
  )
  try {
    const errors = []
    const page = await browser.newPage({
      hasTouch: mobile,
      viewport: mobile ? { width: 390, height: 844 } : { width: 1280, height: 800 },
    })
    page.setDefaultTimeout(15000)
    page.on('pageerror', (e) => {
      errors.push(e)
      console.log(e)
    })
    if (!process.env.URL) await page.route('https://fonts.**', (r) => r.abort())
    const click = (sel) => page.locator(sel).click()
    const shot = async (n) => {
      await page.waitForTimeout(250)
      await page.screenshot({
        path: 'test-output/' + (mobile ? 'web' : 'chrome') + '-thai-' + n + '.jpg',
        quality: 90,
      })
    }
    const thai = '[data-lang=th]',
      en = '[data-lang=en]'
    const has = async (sel, word) => {
      try {
        await page
          .locator(sel)
          .filter({ hasText: word })
          .first()
          .waitFor({ state: 'attached', timeout: 5000 })
      } catch (error) {
        console.log(page.url(), await page.locator('body').innerText())
        throw error
      }
    }
    await page.goto(site)
    await has('.hub-section-title', 'Games')
    await click(thai)
    await page.reload()
    await has('.hub-section-title', 'เกมทั้งหมด')
    assert.equal(await page.locator('[lang=th][aria-pressed=true]').count(), 1)
    assert.equal(await page.locator('.game-badge').count(), 4)
    assert.ok((await page.locator('.game-card-desc').allInnerTexts()).every((t) => /[ก-๛]/.test(t)))
    await shot('hub')
    if (mobile) {
      await page.setViewportSize({ width: 320, height: 568 })
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320)
      await page.setViewportSize({ width: 390, height: 844 })
    }
    await click('a.platformer')
    await has('#screen-title', 'วิกฤตอาหาร')
    await click('#screen-actions button')
    await has('#screen-title', 'ทุ่งปิกนิก')
    await page.goto(site)
    await click('a.vale')
    await has('#play', 'เข้าสู่หุบเขา')
    await shot('title')
    await click('#help')
    await has('#panel', 'หมากรุกสากล')
    await shot('help')
    await click('#close')
    await click(en)
    await has('#play', 'Enter the vale')
    await click(thai)
    await click('.back')
    await has('.hub-section-title', 'เกมทั้งหมด')
    await page.evaluate(() =>
      localStorage.setItem('embervale-v1', JSON.stringify({ x: -1.6, z: 93, gold: 24 })),
    )
    await click('a.vale')
    await has('#play', 'เล่นต่อ')
    await click('#play')
    await page.waitForSelector('#hud')
    await has('#aim', 'แนนผู้พิทักษ์')
    await shot('hud')
    await page.keyboard.press('j')
    await has('#panel', '24 ทอง')
    await click('#close')
    await page.evaluate(() =>
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ำ', code: 'KeyE' })),
    )
    await has('#heading', 'แนนผู้พิทักษ์')
    await page.waitForSelector('.cameo')
    await shot('guardian')
    await click('[data-act=trial]')
    await has('#panel', 'ไฟเก้ากอง')
    await shot('puzzle')
    await click('#close')
    if (mobile) await page.setViewportSize({ width: 844, height: 390 })
    await click('#map')
    await has('#panel', 'วิหารรุ่งอรุณ')
    await shot('map')
    await click('[data-act=sites]')
    await has('#panel','บ่อรากไม้')
    await has('#panel','แม่เหล็กหยก')
    await shot('expeditions')
    await click('[data-act=camps]')
    await click('#close')
    await click('#pause')
    await click('[data-act=title]')
    await click(en)
    await has('#play', 'Continue')
    await click('#play')
    await page.waitForSelector('#hud')
    await has('#markers', 'Guardian Nan')
    assert.equal(await page.locator('#gold').textContent(), '24')
    await page.goto(site)
    await has('.hub-section-title', 'Games')
    await click(thai)
    await page.evaluate(() =>
      localStorage.setItem('embervale-v1', JSON.stringify({ x: 4, z: 93.8, gold: 24 })),
    )
    await click('a.vale')
    await click('#play')
    await page.waitForSelector('#hud')
    await click('#use')
    await has('#panel', 'แนนเซียนหมากรุก')
    await click('[aria-label=e2]')
    await click('[aria-label=e4]')
    await page.waitForFunction(() => JSON.parse(localStorage.getItem('embervale-v1')).moves.length === 2)
    await has('#panel', 'ตาคุณเดิน')
    await shot('chess')
    assert.deepEqual(errors, [])
    console.log(
      mobile ? 'WebKit' : 'Chrome',
      'Thai hub, persistence, platformer, menu, saves, puzzle, keyboard, map, chess and English switch passed.',
    )
  } finally {
    await browser.close()
  }
}
try {
  for (const mobile of [true, false]) await run(mobile)
} finally {
  server.close()
}
