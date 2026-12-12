// Run the actual game loop with a fixed clock; keep instrumentation out of production.
import { webkit, chromium } from 'playwright'
import { createServer } from 'vite'
import assert from 'node:assert/strict'
import fs from 'node:fs'
fs.mkdirSync('test-output', { recursive: true })
const server = await createServer({
  server: { hmr: false, watch: null, host: '127.0.0.1', port: 5189 },
})
await server.listen()
const browser = process.env.CHROME
  ? await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
  : await webkit.launch()
try {
  const page = await browser.newPage({ hasTouch: true, viewport: { width: 390, height: 844 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 720))
  })
  await page.route('**/src/game.js*', async (route) => {
    const res = await route.fetch()
    const source = (await res.text())
      .replace('function frame(dt)', 'function frame(dt,render=true)')
      .replace(/\n(\s*)drawScene\(\)/, '\n$1if(!render)return;drawScene()')
      .replace(
        /return\s*\{\s*reset,\s*resize,\s*frame/,
        `window.sim={
          frame,
          lens:()=>[camera.fov,camera.aspect,camera.zoom].join(),
          clearOfGate:()=>!blocked(-2,p.z,playerRadius)&&!blocked(2,p.z,playerRadius),
          state:()=>({p,t,health,ammo,kills,area,yaw,targets:targets().map(e=>e.root.position),ready:yard.gates[area].door.position.y>2.4})
        };return {reset,resize,frame`,
      )
    assert(source.includes('window.sim='))
    await route.fulfill({ response: res, body: source })
  })
  await page.route('**/src/main.js*', async (route) => {
    const res = await route.fetch()
    const source = (await res.text()).replace(
      /else if\s*\(mode\s*===\s*['"]play['"]\)\s*game.frame\(dt\)/,
      "else if(mode==='play'&&!window.sim)game.frame(dt)",
    )
    await route.fulfill({ response: res, body: source })
  })
  await page.goto(server.resolvedUrls.local[0])
  await page.evaluate(() => document.fonts.ready)
  page.setDefaultTimeout(5500)
  const tap = async (s) => page.locator(s).tap()
  const shot = (name) => page.screenshot({ path: 'test-output/' + name + '.jpg', quality: 90 })
  await tap('#prefs')
  await tap('#set-audio')
  await tap('#content .cta')
  await tap('#guide')
  await tap('#content .cta')
  await page.waitForFunction(() => !!window.sim)
  const advance = (n = 1) =>
    page.evaluate((n) => {
      for (let i = 0; i < n && !document.querySelector('#modal').open; i++)
        sim.frame(1 / 30, i === n - 1)
      return sim.state()
    }, n)
  await advance()
  await page.waitForTimeout(400)
  await advance()
  await tap('#shoot')
  assert.equal((await advance()).ammo, 11)
  await tap('#reload')
  assert.equal((await advance(34)).ammo, 12)
  await page.setViewportSize({ width: 844, height: 390 })
  await advance()
  await tap('#pause')
  await tap('#content .cta')
  await page.evaluate(() => {
    for (let i = 0; i < 1300 && !document.querySelector('#modal').open; i++) sim.frame(1 / 30, false)
    // A rapid follow-up tap in the last play gesture must not start a new run.
    const retry = document.querySelector('#content .cta')
    for (const type of ['pointerdown', 'pointerup'])
      retry.dispatchEvent(new PointerEvent(type, { pointerType: 'touch', pointerId: 4, bubbles: true }))
    retry.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }))
  })
  await page.waitForTimeout(400)
  assert.equal(await page.locator('h2:visible').innerText(), 'BUSTED!')
  await shot('loss')
  await page.setViewportSize({ width: 390, height: 844 })
  await page.waitForTimeout(300)
  await shot('lossphone')
  await tap('#content .cta')
  assert.equal((await advance()).health, 100)
  console.log('Tap fire, recharge, rotate, pause, resume, defeat, retry passed')
  // Steer via the same key and look input used by a human player.
  const result = await page.evaluate(() => {
    const hud = document.querySelector('#hud')
    const pointer = (type, x) =>
      hud.dispatchEvent(
        new PointerEvent(type, { pointerType: 'touch', pointerId: 9, clientX: x, clientY: 300 }),
      )
    // Synthetic pointers are not known to the browser's native capture registry.
    hud.setPointerCapture = () => {}
    pointer('pointerdown', 289)
    const touch = (selector, type, id, x, y) =>
      document.querySelector(selector).dispatchEvent(
        new PointerEvent(type, {
          bubbles: true,
          pointerType: 'touch',
          pointerId: id,
          clientX: x,
          clientY: y,
        }),
      )
    touch('#stick', 'pointerdown', 10, 70, 715)
    const lens = sim.lens()
    let x = 289,
      shooting = false
    for (let i = 0; i < 1650; i++) {
      const { p, yaw, area, targets, ready } = sim.state()
      const target = targets.sort((a, b) => a.distanceTo(p) - b.distanceTo(p))[0]
      const dx = (target?.x || 0) - p.x,
        dz = (target?.z ?? -12 - 15 * area) - p.z
      const angle = Math.atan2(dx, -dz) - yaw
      x += Math.atan2(Math.sin(angle), Math.cos(angle)) / 0.0046
      pointer('pointermove', x)
      if (shooting !== !!target) {
        shooting = !!target
        touch('#shoot', shooting ? 'pointerdown' : 'pointerup', 11, 310, 720)
      }
      const forward = target ? Math.hypot(dx, dz) > 8 : ready
      touch('#hud', 'pointermove', 10, 70, forward ? 645 : 715)
      sim.frame(1 / 30, i % 120 === 0)
      if (sim.state().area !== area) {
        if (sim.lens() !== lens) throw Error('Camera changed at gate ' + (area + 1))
        if (!sim.clearOfGate()) throw Error('Player still inside the doorframe at gate ' + (area + 1))
      }
      if (document.querySelector('#modal').open) break
    }
    pointer('pointerup', x)
    return sim.state()
  })
  console.log(result)
  await page.waitForTimeout(400)
  await shot('win')
  assert.equal(result.kills, 7)
  assert.equal(await page.locator('h2:visible').innerText(), 'YOU ESCAPED!')
  await tap('#content .minor')
  await tap('#cast')
  await tap('#viewer .next')
  assert.equal(await page.locator('#name').textContent(), 'Nan')
  for (const role of [
    'The Warden',
    'Yard Patrol',
    'Cell Block Officer',
    'Night Shift',
    'Inmate #73927',
  ]) {
    assert.equal(await page.textContent('#role'), role)
    await tap('#viewer .next')
  }
  await tap('#viewer .prev')
  assert.equal(await page.textContent('#name'), 'Zac')
  await tap('#viewer .close')
  assert.deepEqual(errors, [])
  console.log('All three gates, victory, main menu and characters passed')
} finally {
  await browser.close()
  await server.close()
}
