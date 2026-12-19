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

// Run a driveway manoeuvre against the same generated collision geometry
// as the web game. Stub only canvas drawing, which needs a browser.
const noop = () => {}
const ctx = new Proxy(
  {
    getImageData: () => ({ data: [] }),
    createRadialGradient: () => ({ addColorStop: noop }),
  },
  { get: (o, n) => o[n] || noop },
)
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
const T = await import('three')
const { mustang } = await import('../src/mustang.js')
const { character } = await import('../src/nan.js')
const { buildWorld } = await import('../src/world.js')
const texture = new T.Texture(),
  scene = new T.Scene()
const auto = mustang(texture, texture),
  person = character(texture, texture, texture)
assert.equal(auto.left.children.length, 3)
assert.equal(auto.door.children.length, 3)
auto.update(1, 0.5, true, 0.02)
person.pose(0, 0, 0, 0)
const world = buildWorld(scene, texture, texture, texture, { value: 0 })
scene.add(auto.root, person.root)
const { daylight } = await import('../src/atmosphere.js')
const { north } = await import('../src/layout.js')
const light = daylight(scene, texture, false)
const camera = new T.PerspectiveCamera()
const smile = person.root.getObjectByName('Expression')
assert.ok(smile.geometry.morphAttributes.position.every((a) => a.array.every(Number.isFinite)))
person.pose(1.29, 0.017, 0, 0)
assert.ok(smile.morphTargetInfluences[1] > 0.96)
person.pose(2, 0.017, 0, 0)
assert.equal(smile.morphTargetInfluences[1], 0)
world.wildlife(4, -34, north - 20)
light(camera, 0, 0)
scene.updateMatrixWorld()
scene.traverse((o) => assert.ok(o.matrixWorld.elements.every(Number.isFinite)))
console.log('Passed expression, daylight and animated lakeside geometry')
scene.traverse((o) => {
  if (o.isMesh) {
    for (const name of ['position', 'normal', 'uv']) {
      const attr = o.geometry.attributes[name]
      if (attr) assert.ok(attr.array.every(Number.isFinite), name)
    }
  }
})
const roadTest = simulation(world.obstacles, noop)
roadTest.skip()
roadTest.action()
function advance(t, x = 0, y = 0) {
  for (let i = 0; i < t * 90; i++) roadTest.update(1 / 90, { x, y })
}
advance(1.5)
assert.equal(roadTest.mode, 'car')
advance(1.75, 0, -1)
advance(1)
assert.ok(Math.abs(roadTest.car.x) < 2)
assert.equal(roadTest.car.speed, 0)
roadTest.action()
advance(1.5)
assert.equal(roadTest.mode, 'foot')
Object.assign(roadTest.nan, offset(roadTest.car, -1.75, 0))
roadTest.action()
assert.equal(roadTest.side, -1)
advance(1.5)
assert.equal(roadTest.mode, 'car')
console.log('Passed geometry, both doors, reversing onto the road and coasting to a stop')

for (const [speed, sit] of [
  [0, 0],
  [3, 0],
  [6, 0],
  [0, 0.5],
  [0, 1],
]) {
  person.pose(1.2, 0.073, speed, sit)
  person.root.traverse((o) => {
    if (o.isMesh) assert.ok(o.geometry.attributes.position.array.every(Number.isFinite))
  })
}
console.log('Passed standing, walking, running and seated dress geometry')

const plates = []
auto.root.traverse((o) => {
  if (o.name === 'SAYSUDA') plates.push(o)
})
assert.equal(plates.length, 2)
assert.ok(plates.every((p) => p.material.map.isCanvasTexture))
assert.ok(plates[0].parent.position.z * plates[1].parent.position.z < 0)

const hits = []
const crash = simulation(world.obstacles, (k) => hits.push(k), world.damage)
const { car } = crash
function run(t, y = 0) {
  for (let i = 0; i < Math.round(t * 90); i++) {
    crash.update(1 / 90, { x: 0, y })
    if (i % 3 === 0) world.damage.flush()
  }
  world.damage.flush()
}
const byOwner = (kind) => [...new Set(world.obstacles.map((r) => r.owner).filter((o) => o?.kind === kind))]
const house = byOwner('house').find(
  (o) => Math.abs(o.x + 19.8) < 0.01 && Math.abs(o.z - home[1] - 2.95) < 0.01,
)
const tree = byOwner('tree').find((o) => Math.abs(o.x + 8.1) < 0.01 && Math.abs(o.z - home[1] - 7.92) < 0.01)
assert.ok(tree && house)
const matrix = (part) => {
  const m = new T.Matrix4()
  part.batch.getMatrixAt(part.slot, m)
  return m.elements
}
const snapshot = (o) => o.parts.map(matrix)
const originalHouse = snapshot(house),
  originalTree = snapshot(tree)
crash.skip()
crash.action()
run(1.5)
run(1, 1)
assert.equal(car.speed, 0)
assert.ok(!house.broken)
assert.deepEqual(snapshot(house), originalHouse)
run(2, -1)
run(0.75)
run(2.75, 1)
assert.ok(house.broken && car.x < -12.6)
assert.equal(hits.filter((x) => x === 'house').length, 1)
run(3)
assert.ok(house.done)
assert.ok(house.parts.every((p) => matrix(p)[13] < 0.7))
assert.ok(!tree.broken)
crash.reset()
assert.deepEqual(snapshot(house), originalHouse)
assert.equal(house.broken, false)
for (const reverse of [false, true]) {
  crash.mode = 'car'
  Object.assign(car, { x: 0, z: tree.z, yaw: reverse ? Math.PI / 2 : -Math.PI / 2 })
  run(1.55, reverse ? -1 : 1)
  assert.ok(tree.broken)
  run(3)
  assert.ok(tree.done)
  assert.ok(matrix(tree.parts[0])[12] < tree.x - 1.8)
  assert.ok(matrix(tree.parts[0])[13] < 0.4)
  assert.notDeepEqual(matrix(tree.parts.at(-1)), originalTree.at(-1))
  assert.ok(!house.broken)
  crash.reset()
  assert.deepEqual(snapshot(tree), originalTree)
  assert.equal(tree.broken, false)
}
assert.equal(hits.filter((x) => x === 'tree').length, 2)
console.log(
  'Passed front and rear plates, low-speed bump, high-speed collapse, forward and reverse tree falls, reset',
)
