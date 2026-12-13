import { serve } from './server.mjs'
const { server, url } = await serve()
import { chromium, webkit } from 'playwright'
import fs from 'node:fs'
fs.mkdirSync('test-output', { recursive: true })
const web = process.env.WEBKIT,
  browser = await (web ? webkit : chromium).launch(
    web ? {} : { channel: 'chrome', args: ['--enable-unsafe-swiftshader'] },
  )
const page = await browser.newPage({ hasTouch: !!web, viewport: { width: 1280, height: 800 } })
page.on('console', (m) => {
  if (['error', 'warning'].includes(m.type())) console.log(m.text().slice(0, 500))
})
page.on('pageerror', (e) => console.error(e))
page.on('response', (r) => {
  if (r.status() >= 400) console.log('response', r.status(), r.url())
})
await page.goto(process.env.URL || url)
await page.waitForTimeout(600)
for (const arg of process.argv.slice(2)) {
  if (arg.startsWith('#')) await page.locator(arg).click({ timeout: 7000 })
  else if (arg.startsWith('!')) await page.keyboard.press(arg.slice(1))
  else if (arg.startsWith('@')) await page.waitForTimeout(+arg.slice(1))
  else if (arg.startsWith('+')) await page.keyboard.down(arg.slice(1))
  else if (arg.startsWith('-')) await page.keyboard.up(arg.slice(1))
  else if (/^\d+x/.test(arg)) {
    const [width, height] = arg.split('x').map(Number)
    await page.setViewportSize({ width, height })
    await page.waitForTimeout(240)
  } else await page.screenshot({ path: 'test-output/' + arg + '.jpg', quality: 90 })
}
console.log(await page.locator('body').innerText())
await browser.close()
server.close()
