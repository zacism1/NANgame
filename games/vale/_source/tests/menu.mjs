import { strict as assert } from 'node:assert'
import { mkdirSync } from 'node:fs'
import { chromium } from 'playwright'
import { serve } from './server.mjs'

mkdirSync('test-output', { recursive: true })
const { server, url } = await serve()
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const p = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url())
  })
  await p.goto(process.env.URL || url)
  await p.waitForSelector('#play')
  await p.waitForFunction(() => document.querySelector('#embers').width > 300)
  await p.evaluate(async () => {
    await document.fonts.ready
    await Promise.all([...document.querySelectorAll('.title-art img')].map((img) => img.decode()))
    for (const file of ['suncrest.svg', 'portal.svg']) {
      const img = new Image()
      img.src = './assets/' + file
      await img.decode()
    }
  })
  const portrait = async () => {
    const art = await p.locator('.painting').boundingBox()
    const face = await p.locator('.title-face').boundingBox()
    assert.ok(face && art)
    assert.ok(Math.abs((face.x - art.x + face.width / 2) / art.width - 1440 / 1672) < 0.001)
    assert.ok(Math.abs((face.y - art.y + face.height / 2) / art.height - 372 / 941) < 0.001)
    assert.notEqual(
      await p.locator('.title-face').evaluate((el) => getComputedStyle(el).maskImage),
      'none',
    )
  }
  await portrait()
  await p.screenshot({ path: 'test-output/temple-menu.jpg', quality: 96 })
  const sample = () => p.locator('#embers').evaluate((c) => c.toDataURL())
  const first = await sample()
  await p.waitForTimeout(220)
  assert.notEqual(first === (await sample()), true)
  await p.emulateMedia({ reducedMotion: 'reduce' })
  await p.waitForTimeout(200)
  const reduced = await sample()
  await p.waitForTimeout(220)
  assert.ok(reduced === (await sample()))
  await p.evaluate(() => localStorage.setItem('embervale-v1', JSON.stringify({ seals: [0, 2, 4] })))
  await p.reload()
  await p.waitForSelector('#play')
  assert.equal(await p.locator('#play').textContent(), 'Continue')
  assert.deepEqual(
    await p.locator('.seals i').evaluateAll((nodes) => nodes.map((n) => n.classList.contains('earned'))),
    [true, false, true, false, true],
  )
  await p.emulateMedia({ reducedMotion: 'no-preference' })
  await p.setViewportSize({ width: 390, height: 844 })
  await p.waitForTimeout(450)
  await portrait()
  await p.screenshot({ path: 'test-output/temple-phone.jpg', quality: 94 })
  await p.click('#help')
  await p.click('#close')
  await p.click('#play')
  await p.waitForSelector('#hud')
  const stopped = await sample()
  await p.waitForTimeout(350)
  assert.ok(stopped === (await sample()))
  assert.deepEqual(errors, [])
  console.log('Menu art, animation, reduced motion, saved seals, help and game launch passed')
} finally {
  await browser.close()
  server.close()
}
