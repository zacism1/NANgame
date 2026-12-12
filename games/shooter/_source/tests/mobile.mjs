// Exercise the distribution as a phone with unreliable networking.
import assert from 'node:assert/strict'
import { webkit, chromium } from 'playwright'
const browser = process.env.CHROME
  ? await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
  : await webkit.launch()
try {
  const page = await browser.newPage({
    hasTouch: true,
    isMobile: true,
    deviceScaleFactor: 3,
    viewport: { width: 390, height: 844 },
  })
  const url = process.env.URL || 'http://localhost:4173/'
  const problems = []
  page.on('pageerror', (err) => problems.push(err.message))
  page.setDefaultTimeout(15000)
  const tap = (selector) => page.locator(selector).tap()
  const aspect = () => page.locator('#world').evaluate((c) => c.width / c.height)
  let calls = 0,
    fail = false
  let unblock
  const waiting = new Promise((r) => (unblock = r))
  await page.route('**/assets/warden.webp*', async (route) => {
    ++calls
    if (calls === 1 || fail) return route.abort()
    if (calls === 2) await waiting
    return route.continue()
  })
  await page.goto(url, { waitUntil: 'domcontentloaded' })
  await tap('#play')
  await page.locator('#loading').waitFor()
  await page.waitForTimeout(480)
  assert(await page.isHidden('#hud'), 'Game started before the Warden loaded')
  unblock()
  await page.waitForSelector('#hud')
  assert.equal(calls, 2)
  assert((await aspect()) < 1)
  await tap('#rotate')
  assert((await aspect()) > 2)
  await tap('#shoot')
  await page.waitForFunction(() => document.querySelector('#rounds').textContent === '11')
  const offset = await page.evaluate(() => {
    const stick = document.getElementById('stick')
    const rect = stick.getBoundingClientRect()
    const hud = document.getElementById('hud')
    const capture = hud.setPointerCapture
    hud.setPointerCapture = () => {}
    function event(type, x) {
      hud.dispatchEvent(
        new PointerEvent(type, {
          pointerType: 'touch',
          pointerId: 35,
          clientX: x,
          clientY: rect.y + rect.height / 2,
        }),
      )
    }
    event('pointerdown', rect.left + 45)
    event('pointermove', rect.left + 80)
    const { e: dx, f: dy } = new DOMMatrix(stick.firstElementChild.style.transform)
    event('pointerup', rect.left + 80)
    hud.setPointerCapture = capture
    return { dx, dy }
  })
  assert(Math.abs(offset.dx) < 1 && Math.abs(offset.dy + 35) < 1, JSON.stringify(offset))
  await tap('#pause')
  await tap('#content .cta')
  await page.setViewportSize({ width: 844, height: 298 })
  await page.waitForFunction(
    () =>
      !document.body.classList.contains('turned') &&
      document.getElementById('world').width / document.getElementById('world').height > 2.75,
  )
  for (const id of ['#shoot', '#pause', '#reload', '#stick', '#goal', '#health']) {
    const rect = await page.locator(id).boundingBox()
    assert(rect.x >= 0 && rect.y >= 0 && rect.x + rect.width <= 844 && rect.y + rect.height <= 298, id)
  }
  await page.setViewportSize({ width: 390, height: 844 })
  await page.waitForSelector('.turned #rotate')
  await tap('#rotate')
  assert((await aspect()) < 1)
  console.log('Delayed face, automatic retry, sideways touch and rotation passed')
  fail = true
  await page.reload({ waitUntil: 'domcontentloaded' })
  await tap('#cast')
  await page.getByText('Download interrupted').waitFor()
  assert(await page.isHidden('#viewer'))
  fail = false
  await tap('#content .cta')
  await page.waitForSelector('#viewer')
  await tap('#viewer .next')
  assert.equal(await page.textContent('#role'), 'The Warden')
  assert.deepEqual(problems, [])
  console.log('Outage recovery and character viewer passed')
} finally {
  await browser.close()
}
