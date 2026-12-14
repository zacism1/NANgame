import { strict as assert } from 'node:assert'
import { graphics } from '../src/graphics.js'

// Test sustained load and recovery independently of the machine's actual GPU.
Object.assign(globalThis, {
  innerWidth: 1920,
  innerHeight: 1080,
  devicePixelRatio: 2,
  window: { addEventListener() {} },
})
for (const touch of [false, true]) {
  let pixels
  const cam = { updateProjectionMatrix() {} }
  const renderer = {
    shadowMap: {},
    setPixelRatio(ratio) {
      pixels = innerWidth * innerHeight * ratio * ratio
    },
    setSize() {},
  }
  const light = {
    shadow: {
      mapSize: {
        set(x) {
          this.x = x
        },
      },
    },
  }
  const config = graphics(renderer, cam, touch, light, {})
  function frames(n, fps) {
    for (let i = 0; i < n; i++) config.sample(1 / fps)
  }
  assert.equal(config.mode, 'auto')
  assert.equal(config.tier, 2)
  assert.equal(renderer.shadowMap.enabled, !touch)
  frames(10, 20)
  assert.equal(config.tier, 2)
  frames(100, 20)
  assert.equal(config.tier, 0)
  assert.ok(pixels < 851000)
  assert.equal(renderer.shadowMap.enabled, false)
  frames(900, 60)
  assert.equal(config.tier, 2)
  config.set('quality')
  frames(180, 20)
  assert.equal(config.tier, 3)
  assert.ok(pixels < 3401000)
  assert.equal(renderer.shadowMap.enabled, true)
  config.set('speed')
  frames(900, 60)
  assert.equal(config.tier, 0)
  config.set('invalid')
  assert.equal(config.mode, 'auto')
}
console.log('Automatic reduction, recovery, pixel budgets and fixed modes passed')
