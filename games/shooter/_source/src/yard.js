import { touch } from './viewport.js'
import { pine, windowGlass, crateTag, details, fire } from './scenery.js'
import { sound } from './sound.js'
import {
  prepareMaterials,
  asphalt,
  asphaltClock,
  region,
  planks,
  weathered,
  finish,
} from './materials.js'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { box, cylinder, glow, group, loadTex, mesh, oval, put } from './models.js'

export const gatesAt = [-10, -25, -40]
export const gateDepth = 1.02
const iron = 0x1d2d37,
  steel = 0x475764,
  black = 0x0d161e,
  amber = 0xf89437
const rand = Math.random
function surface(width, height, draw) {
  const c = document.createElement('canvas')
  c.width = width
  c.height = height
  draw(c.getContext('2d'), width, height)
  const tex = new T.CanvasTexture(c)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}
// Batch fixed architecture into one draw per material.
const tinted = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 })
export function batch(root) {
  const map = new Map()
  root.updateMatrixWorld(true)
  const inv = root.matrixWorld.clone().invert()
  root.traverse((m) => {
    if (!m.isMesh) return
    const material = m.material
    const simple =
      material.isMeshStandardMaterial &&
      !material.map &&
      material.roughness === 0.75 &&
      material.onBeforeCompile === T.Material.prototype.onBeforeCompile
    const key = simple ? tinted : material
    if (!map.has(key)) map.set(key, [])
    const geo = m.geometry.clone()
    // Preserve the vertex index instead of duplicating vertices in every triangle.
    const count = geo.attributes.position.count
    if (!geo.index)
      geo.setIndex(
        new T.BufferAttribute(
          Uint16Array.from({ length: count }, (_, i) => i),
          1,
        ),
      )
    if (simple) {
      const color = new Float32Array(count * 3)
      for (let i = 0; i < count; i++) material.color.toArray(color, i * 3)
      geo.setAttribute('color', new T.BufferAttribute(color, 3))
    }
    geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, m.matrixWorld))
    map.get(key).push(geo)
  })
  root.clear()
  for (const [mat, geos] of map) mesh(root, mergeGeometries(geos), mat)
}

function radial() {
  return surface(128, 128, (g) => {
    const q = g.createRadialGradient(64, 64, 1, 64, 64, 64)
    ;['#ffffffff', '#ffffff92', '#ffffff39', '#ffffff0f', '#ffffff00'].forEach((v, i) =>
      q.addColorStop([0, 0.13, 0.33, 0.7, 1][i], v),
    )
    g.fillStyle = q
    g.fillRect(0, 0, 128, 128)
  })
}
const soft = radial()
export function halo(parent, x, y, z, color, size) {
  const s = put(
    parent,
    new T.Sprite(
      new T.SpriteMaterial({
        map: soft,
        color,
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    ),
    x,
    y,
    z,
  )
  s.scale.setScalar(size)
  return s
}
export function shadow(parent, x, z, w, d) {
  const plane = mesh(
    parent,
    new T.PlaneGeometry(w, d),
    new T.MeshBasicMaterial({
      map: soft,
      transparent: true,
      depthWrite: false,
      color: 0x00030a,
      opacity: 0.99,
    }),
    x,
    0.012,
    z,
  )
  plane.rotation.x = -Math.PI / 2
  return plane
}
function label(txt, color = 0xffdaa1) {
  const tex = surface(512, 96, (g, w, h) => {
    g.fillStyle = '#0a131b'
    g.fillRect(0, 0, w, h)
    g.strokeStyle = '#bf9a6c'
    g.lineWidth = 4
    g.strokeRect(6, 6, w - 12, h - 12)
    g.fillStyle = '#fff'
    g.font = '62px Anton, sans-serif'
    g.textAlign = 'center'
    g.fillText(txt, 256, 75, 464)
  })
  return new T.MeshBasicMaterial({ map: tex, color })
}
function beam(parent, x, y, z) {
  const pivot = group(parent, x, y, z)
  const cone = new T.ConeGeometry(2.6, 13, 24, 1, true)
  const attr = cone.attributes.position,
    colors = []
  for (let i = 0; i < attr.count; i++) colors.push(1, 1, 1, attr.getY(i) > 0 ? 0.23 : 0)
  cone.setAttribute('color', new T.Float32BufferAttribute(colors, 4))
  const shaft = mesh(
    pivot,
    cone,
    new T.MeshBasicMaterial({
      color: 0xffe2ac,
      transparent: true,
      vertexColors: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
    0,
    -6.5,
    0,
  )
  shaft.geometry.translate(0, -6.5, 0)
  shaft.position.y = 0
  shaft.rotation.x = -0.91
  halo(parent, x, y, z, 0xffd893, 2.7)
  return pivot
}

export function buildYard(scene) {
  prepareMaterials()
  const fixed = group(scene),
    blocks = [],
    gates = [],
    beams = [],
    flames = []
  const wall = finish(0, 0xc1c6ce, 0.85, 0.02, 0.055)
  const obstacle = (x, z, w, d) => blocks.push({ x, z, w, d })
  scene.fog = new T.FogExp2(0x245171, 0.035)
  const skyTex = loadTex('sky')
  skyTex.wrapS = T.RepeatWrapping
  skyTex.repeat.x = 2
  skyTex.offset.x = 0.5
  const sky = mesh(
    scene,
    new T.CylinderGeometry(80, 80, 110, 90, 1, true),
    new T.MeshBasicMaterial({ map: skyTex, fog: false, side: T.BackSide }),
    0,
    18,
    0,
  )
  sky.scale.x = -1
  scene.background = new T.Color(0x051b2d)
  scene.add(new T.HemisphereLight(0xa8d7ff, 0x595679, 1.58))
  const moon = put(scene, new T.DirectionalLight(0x83d4ff, 2.95), 3, 7, -6)
  scene.add(moon.target)
  moon.castShadow = true
  moon.shadow.mapSize.setScalar(touch ? 512 : 1024)
  moon.shadow.autoUpdate = !touch
  let shadowTime = -1,
    shadowArea = -1
  Object.assign(moon.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 0.1, far: 35 })
  moon.shadow.normalBias = 0.024
  moon.shadow.bias = -0.0003
  put(scene, new T.DirectionalLight(0xffdbb8, 1.47), -4, 5, 6)
  const lamp = put(scene, new T.PointLight(0xff8c39, 29, 7, 1.65))
  const lamp2 = put(scene, new T.PointLight(0xff943d, 20, 8, 1.66))
  const moonColors = [0x83d4ff, 0x52eafa, 0x97b8ff].map((c) => new T.Color(c))
  const fogColors = [0x184567, 0x164957, 0x332e52].map((c) => new T.Color(c))
  const lampColors = [0xff943d, 0x54efff, 0xff2c0c].map((c) => new T.Color(c))
  const floor = mesh(scene, new T.PlaneGeometry(16, 52), asphalt(), 0, 0, -17)
  floor.rotation.x = -Math.PI / 2
  floor.receiveShadow = true
  const windowLight = windowGlass
  const wire = (x, y, z, w, d) => box(fixed, black, x, y, z, w, 0.022, d)
  for (const s of [-1, 1]) {
    for (let j = 0; j < 10; j++) {
      const z = 5 - j * 5
      box(fixed, wall, s * 7.26, 2.1, z, 0.52, 4.2, 5)
      box(fixed, weathered, s * 7, 2.08, z - 2.42, 0.42, 4.3, 0.33)
      box(fixed, iron, s * 7, 4.22, z, 0.77, 0.18, 5)
      box(fixed, iron, s * 7, 4.69, z, 0.067, 0.97, 0.054)
      for (let i = 0; i < 3; i++) wire(s * 7, 4.49 + i * 0.28, z, 0.021, 5)
      box(fixed, black, s * 6.98, 2.52, z, 0.16, 1.45, 2.53)
      box(
        fixed,
        (j + (s > 0 ? 1 : 0)) % 3 === 0 ? 0x26404e : windowLight,
        s * 6.88,
        2.53,
        z,
        0.07,
        1.31,
        2.4,
      )
      for (let i = -4; i <= 4; i++) box(fixed, iron, s * 6.81, 2.53, z + i * 0.26, 0.08, 1.38, 0.06)
      box(fixed, iron, s * 6.78, 2.51, z, 0.11, 0.076, 2.52)
      box(fixed, steel, s * 6.86, 1.78, z, 0.42, 0.12, 2.67)
      box(fixed, iron, s * 6.92, 0.31, z, 0.3, 0.23, 5)
      for (let k = 0; k < 3; k++) pine(fixed, s * (9 + rand() * 15), z + rand() * 6, 7 + rand() * 11)
    }
    for (let j = 0; j < 36; j++) box(fixed, 0xbca367, s * 1.86, 0.007, 4 - j * 1.25, 0.072, 0.008, 0.79)
    for (let j = 0; j < 3; j++) {
      const x = s * 7.98,
        z = gatesAt[j] - 2
      box(fixed, wall, x, 4.3, z, 2.45, 8.6, 2.45)
      box(fixed, iron, x, 8.21, z, 4, 0.4, 4)
      box(fixed, windowLight, x, 9.11, z, 3.2, 1.51, 3.2)
      for (let k = -2; k <= 2; k++) {
        box(fixed, iron, x + k * 0.8, 9.11, z + 1.62, 0.12, 1.6, 0.13)
        box(fixed, iron, x - s * 1.62, 9.11, z + k * 0.8, 0.13, 1.6, 0.12)
      }
      box(fixed, iron, x, 9.94, z, 3.9, 0.23, 3.9)
      cylinder(fixed, iron, x, 11.13, z, 0.026, 0.06, 2.38)
      oval(fixed, glow(0xff4534), x, 12.32, z, 0.091, 0.091, 0.091)
      beams.push(beam(scene, x - s * 1.88, 8.37, z + 1.88))
    }
  }
  box(fixed, wall, 0, 2.12, 7.5, 14, 4.24, 0.55)
  for (let j = 0; j < 3; j++) {
    const z = gatesAt[j]
    for (const s of [-1, 1]) {
      box(fixed, wall, s * 4.42, 1.83, z, 5.23, 3.66, 0.64)
      box(fixed, iron, s * 4.42, 3.67, z, 5.23, 0.19, 0.87)
      box(fixed, iron, s * 1.83, 2.07, z, 0.44, 4.14, gateDepth)
      box(fixed, steel, s * 1.83, 2.03, z + 0.55, 0.33, 3.97, 0.05)
      for (let i = 0; i < 9; i++)
        box(fixed, amber, s * 1.83, i * 0.38 + 0.25, z + 0.59, 0.33, 0.143, 0.016).rotation.z = s * 0.36
      box(fixed, iron, s * 3, 3, z + 0.48, 0.74, 0.37, 0.37)
      box(fixed, glow(0xffdc80), s * 3, 2.96, z + 0.69, 0.55, 0.19, 0.1)
      halo(scene, s * 3, 2.9, z + 0.9, 0xff932c, 2.96)
      obstacle(s * 4.29, z, 5.4, gateDepth)
    }
    const door = group(scene, 0, 0, z)
    for (let i = -6; i <= 6; i++) box(door, iron, i * 0.26, 1.69, 0, 0.085, 3.38, 0.095)
    for (let i = 0; i < 4; i++) box(door, steel, 0, 0.16 + i * 0.97, 0, 3.42, 0.121, 0.147)
    batch(door)
    box(fixed, iron, 0, 3.65, z, 4.35, 0.87, 1)
    const sign = label(['01   •   YARD', '02   •   BLOCK B', '03   •   EXIT'][j])
    mesh(fixed, new T.PlaneGeometry(3.68, 0.69), sign, 0, 3.63, z + 0.51)
    const indicator = new T.MeshBasicMaterial({ color: 0xff3a21 })
    box(fixed, indicator, 0, 3.18, z + 0.52, 3.32, 0.058, 0.09)
    gates.push({ door, indicator, sign, z })
  }
  const props = group(scene)
  function crate(x, z, h) {
    obstacle(x, z, 1.67, 1.67)
    shadow(scene, x, z, 4, 4)
    for (let i = 0; i < h; i++) {
      const c = group(props, x, 0.755 + i * 1.5, z)
      crateTag(c)
      box(c, 0x735139, 0, 0, 0, 1.47, 1.46, 1.47)
      for (let s = 0; s < 4; s++) {
        const side = group(c)
        side.rotation.y = (s * Math.PI) / 2
        for (let k = 0; k < 5; k++) box(side, planks, k * 0.284 - 0.568, 0, 0.743, 0.274, 1.386, 0.04)
        for (const q of [-1, 1]) {
          box(side, weathered, q * 0.681, 0, 0.787, 0.114, 1.43, 0.075)
          box(side, weathered, 0, q * 0.664, 0.793, 1.55, 0.127, 0.082)
        }
        box(side, planks, 0, 0, 0.787, 0.15, 1.66, 0.057).rotation.z = 0.785
      }
    }
  }
  ;[
    [-3.5, -2, 2],
    [4, -6, 1],
    [-4.8, -8, 1],
    [3.8, -15, 2],
    [-3.6, -20, 1],
    [4.5, -22, 1],
    [-3.6, -30, 2],
    [3.9, -34, 2],
    [-4.5, -38, 1],
  ].forEach((v) => crate(...v))
  for (const [x, z] of [
    [3.55, -1.7],
    [-3.8, -15.5],
    [3.8, -30],
  ]) {
    obstacle(x, z, 0.82, 0.82)
    cylinder(props, finish(3, 0xff7752, 0.55, 0.18), x, 0.534, z, 0.43, 0.43, 1.068)
    for (let i = 0; i < 4; i++) cylinder(fixed, iron, x, 0.07 + i * 0.32, z, 0.45, 0.45, 0.064)
    const flame = group(scene, x, 1.02, z)
    flame.userData.burn = fire(flame)
    halo(flame, 0, 0.35, 0, 0xff6a12, 3.6)
    flames.push(flame)
  }
  for (let i = 0; i < 24; i++) pine(fixed, rand() * 43 - 21, -47 - rand() * 10, 7 + rand() * 9)
  // Roofed cell wing, exposed utility pipes and fluorescent lights.
  box(fixed, iron, 0, 4.41, -17.6, 14, 0.35, 14.8)
  for (const side of [-1, 1]) {
    obstacle(side * 6.5, -17.56, 1.58, 14.6)
    for (let j = 0; j < 3; j++) {
      const z = -12.55 - j * 5
      for (let k = -9; k <= 9; k++)
        cylinder(fixed, steel, side * 5.81, 1.95, z + k * 0.249, 0.036, 0.036, 3.9, 6)
      for (const h of [0.21, 1.08, 3.3]) box(fixed, iron, side * 5.81, h, z, 0.19, 0.13, 5)
      box(fixed, steel, side * 5.77, 3.79, z, 0.24, 0.8, 5)
      box(fixed, black, side * 5.77, 2, z + 2.35, 0.23, 4, 0.23)
      box(fixed, iron, 0, 4.12, z, 14, 0.27, 0.26)
      box(fixed, black, side * 2.71, 3.92, z, 0.53, 0.19, 2.46)
      box(fixed, glow(0x97faff), side * 2.71, 3.82, z, 0.36, 0.07, 2.28)
      halo(scene, side * 2.71, 3.72, z, 0x4edaff, 2.58)
      const number = label('B – 0' + (j * 2 + (side === 1 ? 1 : 2)), 0x98fffa)
      mesh(fixed, new T.PlaneGeometry(1.91, 0.39), number, side * 5.64, 3.74, z).rotation.y =
        (-side * Math.PI) / 2
    }
    for (let j = 0; j < 3; j++)
      cylinder(
        fixed,
        j === 1 ? 0x973721 : steel,
        side * (4.16 + j * 0.29),
        3.72,
        -17.5,
        0.105,
        0.105,
        15,
      ).rotation.x = Math.PI / 2
    // Warning lamps at the outer wall.
    for (let j = 0; j < 4; j++) {
      const z = -27.5 - 3 * j
      box(fixed, black, side * 6.73, 3.38, z, 0.54, 0.22, 0.44)
      cylinder(fixed, glow(0xff4531), side * 6.5, 3.13, z, 0.147, 0.147, 0.37)
      halo(scene, side * 6.33, 3.13, z, 0xff2100, 2.42)
    }
  }
  details(fixed, gatesAt)
  batch(props)
  props.children.forEach((obj) => {
    obj.castShadow = true
    obj.receiveShadow = true
  })
  batch(fixed)
  const rain = new Float32Array(420 * 6)
  for (let i = 0; i < rain.length; i += 6) {
    rain[i] = rand() * 18 - 9
    rain[i + 1] = rand() * 11
    rain[i + 2] = rand() * 22 - 11
    rain[i + 3] = rain[i] + 0.019
    rain[i + 4] = rain[i + 1] - 0.21
    rain[i + 5] = rain[i + 2]
  }
  const drops = new T.BufferGeometry()
  drops.setAttribute('position', new T.BufferAttribute(rain, 3))
  const shower = put(
    scene,
    new T.LineSegments(
      drops,
      new T.LineBasicMaterial({ transparent: true, opacity: 0.2, color: 0xafdfff, depthWrite: false }),
    ),
  )
  // Translucent effects behind solid gates would still incur draw calls.
  const localEffects = scene.children.filter((o) => o.isSprite || (o.isMesh && o.material.map === soft))
  for (const effect of localEffects)
    effect.userData.zone = effect.position.z < -25 ? 2 : effect.position.z < -10 ? 1 : 0
  let nextStorm = 8.1,
    thunder = Infinity,
    lastTime = 0
  function animate(p, t, dt, area) {
    if (touch && (t < shadowTime || t - shadowTime > 0.06 || shadowArea !== area)) {
      moon.shadow.needsUpdate = true
      shadowTime = t
      shadowArea = area
    }
    asphaltClock.value = t
    region.value = area
    for (const effect of localEffects)
      effect.visible =
        effect.userData.zone === area || (gates[area].open && effect.userData.zone === area + 1)
    shower.visible = area !== 1
    if (t < lastTime) {
      nextStorm = 8.1
      thunder = Infinity
    }
    lastTime = t
    moon.intensity = 2.95
    if (t >= nextStorm) {
      if (area !== 1) {
        const x = t - nextStorm
        moon.intensity += 6 * Math.exp(-x * 9)
        if (x > 0.52) {
          thunder = t + 0.35
          nextStorm = t + 13 + rand() * 11
        }
      } else nextStorm = t + 6
    }
    if (t > thunder) {
      sound('thunder')
      thunder = Infinity
    }
    moon.target.position.set(0, 0, gatesAt[area] + 7.5)
    moon.position.set(7, 13, moon.target.position.z - 8)
    // Blend the lighting across gates while keeping the player in control.
    const blend = area === 0 ? 1 : 1 - Math.exp(-dt * 9)
    moon.color.lerp(moonColors[area], blend)
    scene.fog.color.lerp(fogColors[area], blend)
    lamp2.color.lerp(lampColors[area], blend)
    sky.position.z = shower.position.z = p.z
    sky.position.x = p.x
    for (let i = 1; i < rain.length; i += 6) {
      rain[i] = (rain[i] + 11 - dt * 7) % 11
      rain[i + 3] = rain[i] - 0.21
    }
    drops.attributes.position.needsUpdate = true
    beams.forEach((b, i) => (b.rotation.y = (i % 2 ? -1 : 1) * (0.82 + 0.46 * Math.sin(t * 0.61 + i))))
    flames.forEach((f, i) => {
      f.visible = i === area
      if (f.visible) f.userData.burn(t)
    })
    lamp.position.copy(flames[area].position)
    lamp.position.y = 1.58
    lamp.intensity = 31 + Math.sin(t * 13) * 3
    lamp2.position.set(0, 3.17, gatesAt[area] + (area === 1 ? 6 : 1.42))
    lamp2.intensity = area === 2 ? 34 + Math.sin(t * 4) * 15 : area === 1 ? 55 : 20
    gates.forEach((g, i) => {
      const open = g.open
      g.door.position.y = Math.min(3.52, g.door.position.y + (open ? dt * 3.7 : 0))
      g.indicator.color.setHex(open ? 0x2affba : 0xff4323)
      g.sign.color.setHex(open ? 0x67ffbf : 0xffdba1)
    })
  }
  return { blocks, gates, animate }
}
