// Use Chrome's phone emulation to force magnification even when the game
// normally suppresses gestures. All measurements here are in CSS pixels.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const b = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const p = await b.newPage({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 844, height: 390 },
    deviceScaleFactor: 2,
  })
  p.setDefaultTimeout(10000)
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  const c = await p.context().newCDPSession(p)
  const url = process.env.URL || 'http://localhost:4173/'
  // Lift the scale limit in this test tab before the browser lays out the page.
  await p.route(url, async (route) => {
    const response = await route.fetch()
    const body = (await response.text()).replace(
      'maximum-scale=1, user-scalable=no',
      'maximum-scale=5, user-scalable=yes',
    )
    await route.fulfill({ response, body })
  })
  await p.goto(url)
  await p.tap('#play')
  await p.waitForSelector('#hud')
  const touch = (type, ...points) =>
    c.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: points.map(([x, y], id) => ({ x, y, id })),
    })
  const frame = () =>
    p.evaluate(
      () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(true)))),
    )
  // Locator taps can scroll a magnified page. Tap the visible button center directly.
  const tap = async (selector) => {
    await frame()
    const point = await p.locator(selector).evaluate((el) => {
      const r = el.getBoundingClientRect()
      return [
        r.x + r.width / 2 - visualViewport.offsetLeft,
        r.y + r.height / 2 - visualViewport.offsetTop,
      ]
    })
    await touch('touchStart', point)
    await touch('touchEnd')
  }
  const check = async () => {
    await frame()
    const bad = await p.evaluate(() => {
      const v = visualViewport
      const inside = (el) => {
        const r = el.getBoundingClientRect()
        return (
          r.left >= v.offsetLeft - 1 &&
          r.top >= v.offsetTop - 1 &&
          r.right <= v.offsetLeft + v.width + 1 &&
          r.bottom <= v.offsetTop + v.height + 1
        )
      }
      const selectors = document.querySelector('dialog').open
        ? ['dialog', 'dialog .cta']
        : ['#world', '#hud', '#shoot', '#stick', '#reload', '#health', '#pause']
      return selectors.filter((s) => !inside(document.querySelector(s)))
    })
    assert.deepEqual(bad, [])
  }
  await frame()
  await touch('touchStart', [90, 315], [765, 321])
  await touch('touchMove', [90, 272], [780, 308])
  await frame()
  assert(
    await p.evaluate(
      () => document.querySelector('#stick div').style.transform !== '' && visualViewport.scale === 1,
    ),
  )
  await touch('touchEnd')
  await p.waitForFunction(() => +document.querySelector('#rounds').textContent < 12)
  await c.send('Emulation.setPageScaleFactor', { pageScaleFactor: 1.8 })
  await p.waitForFunction(() => visualViewport.scale > 1.75)
  await check()
  // Send the same thumb movement using the magnified viewport's coordinate system.
  await touch('touchStart', [90 / 1.8, 315 / 1.8])
  await touch('touchMove', [90 / 1.8, 285 / 1.8])
  await frame()
  const offset = await p.evaluate(
    () => new DOMMatrix(document.querySelector('#stick div').style.transform).f,
  )
  await touch('touchEnd')
  assert(Math.abs(offset + 30) < 1, 'thumb offset ' + offset)
  await tap('#pause')
  await p.waitForSelector('dialog[open]')
  await check()
  await tap('#content .cta')
  await p.waitForSelector('#hud')
  await check()
  await c.send('Emulation.setPageScaleFactor', { pageScaleFactor: 1 })
  await p.setViewportSize({ width: 390, height: 844 })
  await p.tap('#rotate')
  await c.send('Emulation.setPageScaleFactor', { pageScaleFactor: 2 })
  await p.waitForFunction(() => visualViewport.scale > 1.9)
  await check()
  await tap('#pause')
  await p.waitForSelector('dialog[open]')
  await check()
  await tap('#content .cta')
  await p.waitForSelector('#hud')
  await c.send('Emulation.setPageScaleFactor', { pageScaleFactor: 1 })
  await check()
  assert.deepEqual(errors, [])
  console.log('Two-thumb movement, forced zoom, controls, pause and sideways recovery passed')
} finally {
  await b.close()
}
