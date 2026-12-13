import { strict as assert } from 'node:assert'
import { chromium, webkit } from 'playwright'
import { serve } from './server.mjs'
import { sites, random } from '../src/land.js'
const { server, url } = await serve()
const mobile = !!process.env.WEBKIT
const browser = await (mobile ? webkit : chromium).launch(
  mobile ? {} : { channel: 'chrome', args: ['--enable-unsafe-swiftshader'] },
)
try {
  const errors = []
  const page = await browser.newPage({
    hasTouch: mobile,
    viewport: mobile ? { width: 390, height: 844 } : { width: 1280, height: 800 },
  })
  page.setDefaultTimeout(8000)
  page.on('pageerror', (err) => errors.push(err.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 400))
  })
  const shot = (name) =>
    page.screenshot({ path: 'test-output/' + (mobile ? 'mobile-' : '') + name + '.jpg' })
  const click = (sel) => page.locator(sel).first().click()
  const act = (name, i = 0) => click('[data-act="' + name + '"][data-index="' + i + '"]')
  const save = () => page.evaluate(() => JSON.parse(localStorage.getItem('embervale-v1')))
  await page.goto(process.env.URL || url)
  let state = { gold: 32, seals: [0], moves: ['e4', 'e5'], site: 0 }
  for (const site of sites) {
    await page.goto('about:blank')
    await page.goto(process.env.URL || url)
    await page.evaluate((s) => localStorage.setItem('embervale-v1', JSON.stringify(s)), {
      ...state,
      x: site.x,
      z: site.z + 3,
      site: site.id,
    })
    await page.reload()
    await click('#play')
    await page.waitForSelector('#hud')
    await page.waitForTimeout(760)
    await shot(site.game + '-place')
    await click('#use')
    assert.ok(
      (await page.locator('#heading').innerText()).toLowerCase().includes(site.name.toLowerCase()),
    )
    // Seed only the puzzle generator to exercise repeatable winning inputs.
    await page.evaluate(() => {
      const rng = Math.random
      let seed = 941
      Math.random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
      document.querySelector('[data-act=begin]').click()
      Math.random = rng
    })
    await shot(site.game)
    const rng = random(941)
    if (site.game === 'pipes') {
      const seen = [0]
      while (seen.length < 16) {
        const i = seen[Math.floor(rng() * seen.length)],
          d = Math.floor(rng() * 4),
          j = i + [-4, 1, 4, -1][d]
        if (j >= 0 && j < 16 && Math.abs((i % 4) - (j % 4)) <= 1 && !seen.includes(j)) seen.push(j)
      }
      for (let i = 0; i < 16; i++) {
        for (let n = (4 - Math.floor(rng() * 4)) % 4; n && (await page.locator('.root').count()); n--)
          await act('turn', i)
      }
    } else if (site.game === 'four') {
      await page.evaluate(() => {
        Math.random = () => 0.99
      })
      for (const c of [1, 2, 3, 4, 0]) {
        await act('drop', c)
        await page.waitForTimeout(450)
        if (!(await page.locator('.token').count())) break
      }
    } else if (site.game === 'slide') {
      const path = []
      let space = 8,
        prev = -1
      for (let k = 0; k < 24; k++) {
        const opts = Array.from({ length: 9 }, (_, i) => i).filter(
          (i) =>
            i !== prev &&
            Math.abs((space % 3) - (i % 3)) + Math.abs(Math.floor(space / 3) - Math.floor(i / 3)) === 1,
        )
        prev = space
        path.unshift(space)
        space = opts[Math.floor(rng() * opts.length)]
      }
      for (const i of path) if (await page.locator('[data-act=slide]').count()) await act('slide', i)
    } else if (site.game === 'code') {
      const a = [1, 2, 3, 4, 5, 6]
      for (let k = 0; k < 3; k++) await act('digit', a.splice(Math.floor(rng() * a.length), 1)[0])
    } else if (site.game === 'dice') {
      await page.evaluate(() => {
        const rng = Math.random
        Math.random = () => 0.94
        for (let i = 0; i < 7; i++) document.querySelector('[data-act=roll]').click()
        Math.random = rng
      })
      await act('bank')
    } else for (let i = 0; i < 25; i++) if (rng() < 0.57) await act('fill', i)
    await page.waitForSelector('[data-act=map]')
    const next = await save()
    assert.ok(next.relics.includes(site.perk))
    assert.ok(next.gold >= state.gold + 65)
    assert.deepEqual(next.moves, state.moves)
    assert.deepEqual(next.seals, state.seals)
    state = next
    console.log(site.game, next.gold, next.relics)
    await act('map')
    await act('travel', site.id)
    await page.waitForTimeout(220)
    assert.equal((await save()).x, site.x)
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  server.close()
}
