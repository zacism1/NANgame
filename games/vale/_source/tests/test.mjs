import { serve } from './server.mjs'
import { webkit, chromium } from 'playwright'
import { strict as assert } from 'node:assert'
import { mkdirSync } from 'node:fs'
import { toggle, scramble } from '../src/trials.js'
import { Chess, reply } from '../src/chess.js'
import { camps } from '../src/land.js'
mkdirSync('test-output', { recursive: true })
const solve = (mask) => {
  for (let j = 0; j < 512; j++) {
    let a = mask,
      steps = []
    for (let k = 0; k < 9; k++)
      if (j & (1 << k)) {
        steps.push(k)
        a = toggle(a, k)
      }
    if (a === 511) return steps
  }
}
for (let i = 0; i < 150; i++) assert.ok(solve(scramble()).length)
const bot = new Chess()
for (let i = 0; i < 14 && !bot.isGameOver(); i++) bot.move(reply(bot.fen()))
const { server, url } = await serve()
async function check(web) {
  const browser = await (web ? webkit : chromium).launch(
    web ? {} : { channel: 'chrome', args: ['--enable-unsafe-swiftshader'] },
  )
  try {
    const errors = []
    const p = await browser.newPage({
      hasTouch: web,
      viewport: web ? { width: 390, height: 844 } : { width: 1160, height: 740 },
    })
    p.setDefaultTimeout(12000)
    p.on('pageerror', (e) => {
      errors.push(e)
      console.log(e)
    })
    p.on('console', (m) => {
      if (m.type() === 'error') console.error(m.text().slice(0, 420))
    })
    const click = (sel) => p.locator(sel).click()
    const shot = (name) =>
      p.screenshot({ path: 'test-output/' + (web ? 'ios' : 'chrome') + name + '.jpg', quality: 90 })
    const data = () => p.evaluate(() => JSON.parse(localStorage.getItem('embervale-v1')))
    const load = async (info = {}) => {
      await p.goto('about:blank')
      await p.goto(process.env.URL || url)
      await p.evaluate((info) => localStorage.setItem('embervale-v1', JSON.stringify(info)), info)
      await p.reload()
      await click('#play')
      await p.waitForSelector('#hud')
    }
    const act = (a, i = 0) => click('[data-act="' + a + '"][data-index="' + i + '"]')
    const enter = async () => {
      await p.keyboard.press('e')
      await p.waitForSelector('#heading')
      console.log(await p.locator('#heading').innerText())
    }
    const lights = async () => {
      const mask = await p
        .locator('.tile')
        .evaluateAll((els) =>
          els.reduce((v, el, i) => v + (el.classList.contains('lit') ? 1 << i : 0), 0),
        )
      for (const i of solve(mask)) await act('tile', i)
    }
    await p.goto(process.env.URL || url)
    await p.waitForTimeout(500)
    await shot('title')
    if (web) await p.tap('#play')
    else await click('#play')
    await p.waitForSelector('#hud')
    await p.waitForTimeout(1200)
    await shot('world')
    if (web) {
      const r = await p.locator('#stick').boundingBox()
      await p.mouse.move(r.x + 53, r.y + 53)
      await p.mouse.down()
      await p.mouse.move(r.x + 53, r.y + 7)
      await p.waitForTimeout(620)
      await p.mouse.up()
    } else {
      await p.keyboard.down('w')
      await p.waitForTimeout(680)
      await p.keyboard.up('w')
    }
    await click('#pause')
    console.log('moved to', (await data()).z)
    assert.ok((await data()).z < 96)
    await click('#close')
    await load({ x: -1.65, z: 93 })
    await enter()
    await act('trial')
    await shot('embers')
    await lights()
    assert.deepEqual((await data()).seals, [0])
    assert.equal((await data()).gold, 20)
    await load({ ...(await data()), x: 4, z: 93.8 })
    await enter()
    await shot('board')
    await click('[aria-label=e2]')
    await click('[aria-label=e4]')
    await p.waitForFunction(() => JSON.parse(localStorage.getItem('embervale-v1')).moves.length === 2)
    const state = await data()
    console.log(state.moves)
    if (web) {
      await p.setViewportSize({ width: 844, height: 390 })
      await shot('landscape')
    }
    await p.reload()
    await click('#play')
    await p.waitForSelector('#hud')
    await enter()
    assert.deepEqual((await data()).moves, state.moves)
    await load({ ...state, moves: ['e4', 'e5', 'Qh5', 'Nc6', 'Bc4', 'Nf6'] })
    await enter()
    await click('[aria-label=h5]')
    await click('[aria-label=f7]')
    assert.equal((await data()).gold, 80)
    assert.equal((await data()).wins, 1)
    if (web) {
      await click('#close')
      await click('#map')
      await shot('map')
      const scroll = await p.locator('#panel').evaluate((el) => el.scrollHeight - el.clientHeight)
      assert.ok(scroll < 3, 'The landscape map needs ' + scroll + 'px of scrolling')
    } else {
      for (const c of camps.slice(1)) {
        await load({ ...(await data()), x: c.x - 1.65, z: c.z + 3 })
        await enter()
        await act('trial')
        if (c.trial === 'stones') {
          const limit = Number((await p.locator('#panel p').first().textContent()).match(/to (\d)/)[1])
          while (await p.locator('[data-act=take]').count()) {
            const n = parseInt(await p.locator('#panel h2').last().textContent())
            await act('take', n % (limit + 1))
          }
        } else if (c.trial === 'trail') {
          const seen = new Set()
          for (let tries = 0; tries < 18; tries++) {
            const route = [0]
            function search(i) {
              if (i === 15) return true
              for (const j of [i + 1, i + 4]) {
                if (j > 15 || (j === i + 1 && i % 4 === 3) || seen.has(j)) continue
                route.push(j)
                if (search(j)) return true
                route.pop()
              }
            }
            assert.ok(search(0))
            for (const j of route.slice(1)) {
              await act('tile', j)
              if (j === 15) break
              if ((await p.locator('.tile').nth(j).innerText()) === '×') {
                seen.add(j)
                break
              }
            }
            if ((await data()).seals.includes(c.id)) break
          }
        } else if (c.trial === 'echo') {
          await p.evaluate(() => {
            window.notes = []
            const observer = new MutationObserver(() => {
              const el = document.querySelector('.tile.lit')
              if (el) window.notes.push(+el.dataset.index)
              if (window.notes.length === 5) observer.disconnect()
            })
            observer.observe(document.querySelector('#panel'), { childList: true })
          })
          await p.waitForFunction(() => document.body.innerText.includes('Repeat the sequence'))
          assert.equal(await p.evaluate(() => window.notes.length), 5)
          for (const i of await p.evaluate(() => window.notes)) await act('tile', i)
        } else await lights()
        console.log('seals', (await data()).seals)
      }
      assert.equal((await data()).won, true)
      await shot('victory')
      await load({ ...(await data()), x: -51, z: 49.5 })
      await enter()
      assert.ok(
        ['Nine embers', 'Mistwood crossing', 'The last stone', 'Forest echoes'].includes(
          await p.locator('#heading').innerText(),
        ),
      )
      await click('#close')
      await click('#map')
      await act('track', 1)
      await act('travel', 1)
      await p.waitForTimeout(500)
      await shot('falls')
      await p.keyboard.press('j')
      assert.equal((await data()).x, -114)
    }
    assert.deepEqual(errors, [])
    console.log(web ? 'WebKit OK' : 'Chrome OK')
  } finally {
    await browser.close()
  }
}
try {
  for (const web of [true, false]) await check(web)
} finally {
  server.close()
}
