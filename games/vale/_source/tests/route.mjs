import { chromium } from 'playwright'
import { strict as assert } from 'node:assert'
import { serve } from './server.mjs'

const { server, url } = await serve()
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  await page.goto(process.env.URL || url)
  await page.locator('#play').click()
  await page.locator('#hud').waitFor()
  await page.locator('#map').click()
  await page.locator('[data-act=sites]').click()
  await page.locator('[data-act=track][data-index="1"]').click()
  await page.locator('.gold[data-act=close]').click()
  await page.keyboard.down('s')
  await page.keyboard.down('Shift')
  await page.waitForFunction(() => document.querySelector('#verb').textContent === 'Play', null, {
    timeout: 13000,
  })
  await page.keyboard.up('s')
  await page.keyboard.up('Shift')
  await page.keyboard.press('e')
  await page.locator('[data-act=begin]').click()
  assert.equal(await page.locator('.token').count(), 42)
  console.log('Walked from camp into Parrot Court and started Four Feathers')
} finally {
  await browser.close()
  server.close()
}
