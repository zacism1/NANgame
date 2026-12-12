// Verify navigation against a production build, including Safari-like focus and resize sequences.
import assert from 'node:assert/strict'
import { webkit, chromium } from 'playwright'
const browser = process.env.CHROME
  ? await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
  : await webkit.launch()
try {
  const page = await browser.newPage({
    isMobile: true,
    hasTouch: true,
    viewport: { width: 390, height: 844 },
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.setDefaultTimeout(12000)
  const tap = (selector) => page.locator(selector).tap()
  const button = (name) => page.getByRole('button', { name, exact: true }).tap()
  const playing = () => page.waitForSelector('#hud')
  const panel = (name) => page.waitForSelector('dialog[open][data-panel="' + name + '"]')
  async function checkLayout(name) {
    await page.waitForTimeout(220)
    const fits = await page.locator('dialog').evaluate((d) => {
      const r = d.getBoundingClientRect()
      return (
        d.scrollHeight <= d.clientHeight + 1 &&
        r.x >= 0 &&
        r.y >= 0 &&
        r.right <= innerWidth &&
        r.bottom <= innerHeight
      )
    })
    assert(fits, name)
    if (process.env.SHOTS) await page.screenshot({ path: 'test-output/' + name + '.jpg', quality: 86 })
  }
  await page.goto(process.env.URL || 'http://localhost:4173/')
  await tap('#play')
  await playing()
  await tap('#shoot')
  await page.waitForFunction(() => document.querySelector('#rounds').textContent === '11')
  const held = await page.evaluate(async () => {
    const hud = document.querySelector('#hud')
    const native = hud.setPointerCapture
    hud.setPointerCapture = () => {}
    const pointer = (type, y) =>
      hud.dispatchEvent(
        new PointerEvent(type, { pointerType: 'touch', pointerId: 19, clientX: 86, clientY: y }),
      )
    pointer('pointerdown', 680)
    pointer('pointermove', 650)
    const offset = () => document.querySelector('#stick div').style.transform
    const before = offset()
    window.dispatchEvent(new Event('blur'))
    visualViewport.dispatchEvent(new Event('resize'))
    window.dispatchEvent(new Event('focus'))
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
    const after = offset()
    pointer('pointerup', 650)
    hud.setPointerCapture = native
    return before && before === after
  })
  assert(held, 'Transient browser UI interrupted movement')
  for (const id of ['#pause', '#rotate']) {
    // Emulate a browser synthesizing click after a swipe that ends over the same button.
    await page.locator(id).evaluate((el) => {
      for (const [type, x] of [
        ['pointerdown', 1],
        ['pointermove', 26],
        ['pointerup', 1],
      ])
        el.dispatchEvent(
          new PointerEvent(type, { pointerType: 'touch', pointerId: 8, clientX: x, bubbles: true }),
        )
      el.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }))
    })
    assert(await page.isVisible('#hud'))
    assert.equal(await page.locator('body').evaluate((b) => b.classList.contains('turned')), false)
  }
  await tap('#pause')
  await panel('pause')
  await checkLayout('paused-portrait')
  await button('Restart')
  await panel('confirm')
  await button('Cancel')
  await panel('pause')
  await page.setViewportSize({ width: 844, height: 298 })
  await page.waitForFunction(
    () => document.querySelector('#world').width / document.querySelector('#world').height > 2.75,
  )
  await checkLayout('paused-short')
  await button('Main menu')
  await panel('confirm')
  await checkLayout('confirm-short')
  await tap('#modal .close')
  await panel('pause')
  await button('Resume')
  await playing()
  assert.equal(await page.textContent('#rounds'), '11')
  console.log('Focus, resize, swipe protection, confirmation and landscape pause passed')
  await page.setViewportSize({ width: 390, height: 844 })
  await tap('#rotate')
  await page.waitForSelector('.turned #hud')
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: true })
    document.dispatchEvent(new Event('visibilitychange'))
    window.dispatchEvent(new Event('pagehide'))
    delete document.hidden
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await panel('pause')
  await checkLayout('paused-sideways')
  await button('Resume')
  await playing()
  await page.keyboard.down('p')
  await page.keyboard.down('p')
  await page.keyboard.up('p')
  await panel('pause')
  await page.keyboard.press('Escape')
  await playing()
  await tap('#pause')
  await button('Restart')
  await panel('confirm')
  await button('Restart')
  await playing()
  assert.equal(await page.textContent('#rounds'), '12')
  await tap('#pause')
  await button('Main menu')
  await panel('confirm')
  await button('Main menu')
  await page.waitForSelector('#menu')
  assert.deepEqual(errors, [])
  console.log('App hide, sideways pause, keyboard, restart and menu passed')
} finally {
  await browser.close()
}
