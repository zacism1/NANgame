import assert from 'node:assert/strict'
import { simulation, offset } from '../src/sim.js'
import { targets, bounds, home } from '../src/layout.js'
const events = []
const state = simulation(
  [
    [-25, -6, -12, 5, 4],
    [-12, -3.35, -4, -3.25, 1.82],
  ],
  (k) => events.push(k),
)
function step(seconds, inp = {}) {
  for (let i = 0; i < Math.round(seconds * 90); i++) state.update(1 / 90, { x: 0, y: 0, ...inp })
}
step(5.5)
assert.equal(state.mode, 'foot')
assert.ok(state.near())
state.action()
step(0.49)
assert.ok(state.door > 0.9)
step(1)
assert.equal(state.mode, 'car')
assert.equal(state.door, 0)
step(1, { y: 1 })
assert.ok(state.car.x > -9.61 && state.car.x < -9)
assert.equal(state.car.speed, 0)
step(1.75, { y: -1 })
assert.ok(Math.abs(state.car.x) < 2)
state.action()
assert.equal(events.at(-1), 'stop')
step(0.75, { brake: true })
state.action()
step(1.5)
assert.equal(state.mode, 'foot')
assert.ok(state.near())
step(0.9, { x: 1, run: true })
assert.ok(!state.near())
state.action()
assert.equal(events.at(-1), 'closer')
state.reset()
state.action()
step(1.4)
step(1.6, { y: -1 })
step(0.7, { y: -1, x: -1 })
assert.ok(state.car.yaw > -0.7)
step(0.8, { brake: true })
step(3, { y: 1 })
assert.ok(state.car.z < -9)
for (const [x, z] of targets) {
  Object.assign(state.car, { x, z, speed: 0 })
  step(0.03)
}
assert.equal(state.collected.size, 6)
assert.equal(events.at(-1), 'won')
state.reset(true)
state.skip()
assert.equal(state.collected.size, 0)
assert.deepEqual([state.car.x, state.car.z], home)
state.camYaw = 0
step(65, { y: 1, run: true })
assert.ok(state.nan.z > bounds[1])
console.log(
  'Passed intro, entry, steering, garage collision, exit safety, walking, collection, boundaries and reset',
)
