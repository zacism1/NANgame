import { chromium, webkit } from 'playwright'
import fs from 'node:fs'
fs.mkdirSync('test-output', { recursive: true })
const safari = process.env.WEBKIT
const browser = await (safari ? webkit : chromium).launch(
  safari ? {} : { channel: 'chrome', args: ['--enable-unsafe-swiftshader'] },
)
const page = await browser.newPage({ hasTouch: !!safari })
page.on('console', (m) => {
  if (['error', 'warning'].includes(m.type())) console.log(m.text().slice(0, 1100))
})
page.on('pageerror', (e) => console.log(e))
await page.goto(process.env.URL || 'http://localhost:5173/')
await page.evaluate(() => document.fonts.ready)
for (const cmd of process.argv.slice(2)) {
  if (cmd.startsWith('#') || cmd.startsWith('.')) await page.locator(cmd).click({ timeout: 3000 })
  else if (cmd.startsWith('~')) {
    await page.mouse.move(300, 240)
    await page.mouse.down()
    await page.mouse.move(300 + Number(cmd.slice(1)), 240, { steps: 10 })
    await page.mouse.up()
    await page.waitForTimeout(200)
  } else if (cmd.startsWith('@')) await page.waitForTimeout(+cmd.slice(1))
  else if (cmd.startsWith('!')) await page.keyboard.press(cmd.slice(1))
  else if (cmd.includes('x')) {
    const [width, height] = cmd.split('x').map(Number)
    await page.setViewportSize({ width, height })
  } else await page.screenshot({ path: 'test-output/' + cmd + '.jpg', quality: 88 })
}
await browser.close()
