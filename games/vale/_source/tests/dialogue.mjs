import { strict as assert } from 'node:assert'
import { mkdirSync } from 'node:fs'
import { webkit, chromium } from 'playwright'
import { serve } from './server.mjs'
mkdirSync('test-output', { recursive: true })
const { server, url } = await serve()
async function run(mobile) {
  const browser = await (mobile ? webkit : chromium).launch(
    mobile ? {} : { channel: 'chrome', args: ['--enable-unsafe-swiftshader'] },
  )
  try {
    const p = await browser.newPage({
      hasTouch: mobile,
      viewport: mobile ? { width: 390, height: 844 } : { width: 1280, height: 800 },
    })
    const lang = mobile ? 'th' : 'en'
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    const loaded = new Set()
    p.on('response', (r) => {
      if (r.ok()) loaded.add(new URL(r.url()).pathname.split('/').at(-1))
    })
    const site = (process.env.URL || url) + '?lang=' + lang
    for (const [name, x, z, face] of [
      ['guardian', -2.64, 93.55, 0],
      ['bard', -1.78, 89.62, 100],
      ['merchant', 1.84, 89.62, 80],
    ]) {
      // Let pagehide persist the outgoing visit before staging a new one.
      await p.goto('about:blank')
      await p.goto(site)
      await p.evaluate((save) => localStorage.setItem('embervale-v1', JSON.stringify(save)), {
        x,
        z,
        gold: 101,
      })
      await p.reload()
      await p.click('#play')
      await p.waitForSelector('#hud')
      await p.waitForSelector('#use.ready')
      await p.click('#use')
      const cameo = p.locator('#panel .cameo')
      await cameo.waitFor()
      assert.equal(await cameo.evaluate((el) => el.style.getPropertyValue('--face')), face + '%')
      await p.evaluate(async () => {
        const img = new Image()
        img.src = getComputedStyle(document.querySelector('.cameo')).backgroundImage.match(
          /url\("([^"]+)"\)/,
        )[1]
        await img.decode()
        if (img.naturalHeight !== 304 || img.naturalWidth !== 6 * img.naturalHeight)
          throw new Error('Invalid portrait atlas')
      })
      assert.ok(await p.locator('#panel').evaluate((el) => el.scrollWidth <= el.clientWidth + 1))
      await p.screenshot({ path: 'test-output/' + lang + '-dialogue-' + name + '.jpg', quality: 94 })
      await p.click('#close')
    }
    assert.ok(loaded.has('silk.webp') && loaded.has('cameos.webp'))
    assert.deepEqual(errors, [])
    console.log(lang, 'guardian, bard and merchant portraits passed')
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
