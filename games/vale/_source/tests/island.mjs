import { strict as assert } from 'node:assert'
import { mkdirSync } from 'node:fs'
import { chromium, webkit } from 'playwright'
import { serve } from './server.mjs'
import { cardTotal, nanMove } from '../src/beach.js'
import { festivalScore, recordWin } from '../src/festival.js'
import { progress } from '../src/cards.js'
assert.equal(cardTotal([0, 13, 8]), 21)
assert.equal(cardTotal([0, 13, 10]), 12)
assert.equal(cardTotal([0, 10]), 21)
assert.equal(nanMove(['O', 'O', '', 'X', 'X', '', '', '', '']), 2)
assert.equal(nanMove(['X', 'X', '', '', 'O', '', '', '', '']), 2)
const past = { wins: 4, gold: 0, xp: 0, seals: [], relics: [] }
assert.equal(festivalScore(past), 25)
assert.equal(recordWin(past, 'chess').first, false)
assert.equal(progress(past).percent, 0)
mkdirSync('test-output', { recursive: true })
const { server, url } = await serve()
async function run(mobile) {
  const browser = await (mobile ? webkit : chromium).launch(
    mobile ? {} : { channel: 'chrome', args: ['--enable-unsafe-swiftshader'] },
  )
  const p = await browser.newPage({
    hasTouch: mobile,
    viewport: mobile ? { width: 390, height: 844 } : { width: 1280, height: 800 },
  })
  p.setDefaultTimeout(16000)
  const errors = []
  p.on('pageerror', (err) => {
    console.error(err)
    errors.push(err)
  })
  p.on('console', (m) => {
    if (m.type() === 'error') console.error(m.text().slice(0, 300))
  })
  const click = (sel) => p.locator(sel).click()
  const act = (a, i = 0) => click('[data-act="' + a + '"][data-index="' + i + '"]')
  const shot = (n) =>
    p.screenshot({ path: 'test-output/' + (mobile ? 'th-' : 'en-') + n + '.jpg', quality: 90 })
  const data = () => p.evaluate(() => JSON.parse(localStorage.getItem('embervale-v1')))
  const site = (process.env.URL || url) + '?lang=' + (mobile ? 'th' : 'en')
  async function load(state) {
    await p.goto('about:blank')
    await p.goto(site)
    if (state) {
      await p.evaluate((s) => localStorage.setItem('embervale-v1', JSON.stringify(s)), state)
      await p.reload()
    }
    await click('#play')
    await p.waitForSelector('#hud')
  }
  try {
    await load()
    await click('#map')
    await act('cove')
    await shot('cove-map')
    await click('.worldmap .gold')
    await p.keyboard.down('d')
    await p.keyboard.down('Shift')
    await p.waitForFunction(
      () =>
        document.querySelector('#use.ready') &&
        document.querySelector('#aim').textContent.includes('· 1 '),
    )
    await p.keyboard.up('d')
    await p.keyboard.up('Shift')
    await click('#map')
    await act('travel')
    await p.waitForTimeout(500)
    await shot('cove-arrival')
    assert.ok((await data()).foundCove)
    const moves = ['e4', 'e5', 'Qh5', 'Nc6', 'Bc4', 'Nf6']
    await load({ ...(await data()), x: 4, z: 93.8, moves })
    await click('#use')
    await click('[aria-label=h5]')
    await click('[aria-label=f7]')
    assert.equal((await data()).wins, 1)
    await shot('chesswin')
    await act('again')
    await click('[aria-label=e2]')
    await click('[aria-label=e4]')
    await act('resign')
    await act('yes')
    assert.equal(await p.locator('#board button').count(), 64)
    assert.deepEqual((await data()).moves, [])
    assert.equal((await data()).gold, 60)
    await load({ ...(await data()), moves })
    await click('#use')
    await click('[aria-label=h5]')
    await click('[aria-label=f7]')
    assert.equal((await data()).gold, 120)
    assert.equal(festivalScore(await data()), 25)
    assert.equal(await p.locator('.milestone').count(), 0)
    for (const [id, x] of [
      ['sand', 73],
      ['twenty', 80],
      ['pairs', 87],
    ]) {
      await load({ ...(await data()), x, z: 97 })
      await p.evaluate(() => {
        Math.random = () => 0.1
      })
      await p.waitForTimeout(370)
      await shot(id + '-shore')
      await click('#use')
      await shot(id + '-play')
      if (id === 'sand') {
        for (const i of [4, 8, 2, 6]) await act('mark', i)
      } else if (id === 'twenty') await act('stand')
      else {
        const cards = Array.from({ length: 12 }, (_, i) => Math.floor(i / 2))
        for (let i = 11; i > 0; i--) {
          const j = Math.floor(0.1 * (i + 1))
          ;[cards[i], cards[j]] = [cards[j], cards[i]]
        }
        for (let k = 0; k < 6; k++) {
          await act('flip', cards.indexOf(k))
          await act('flip', cards.lastIndexOf(k))
        }
      }
      await p.waitForSelector('.trophy')
      const state = await data()
      console.log({ mobile, id, score: festivalScore(state), gold: state.gold })
      assert.equal(state.beachWins[id], 1)
      assert.equal(state.gold, { sand: 130, twenty: 145, pairs: 280 }[id])
      assert.equal(progress(state).percent, 0)
      await shot(id + '-win')
      if (id === 'twenty') {
        await act('again')
        await act('stand')
        assert.equal((await data()).gold, 160)
        assert.equal(festivalScore(await data()), 75)
      }
    }
    await act('festival', 100)
    await p.waitForSelector('[data-act=download]:enabled')
    await shot('island-card')
    const [download] = await Promise.all([p.waitForEvent('download'), act('download')])
    assert.equal(download.suggestedFilename(), 'Embervale-Games-100-' + (mobile ? 'th' : 'en') + '.png')
    await click('#close')
    await click('#journal')
    await shot('games-log')
    await act('festival', 100)
    assert.deepEqual(errors, [])
    console.log('PASS', mobile ? 'WebKit Thai' : 'Chrome English')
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
