import * as T from 'three'
import { box, cylinder, mesh, glow, put, group } from './models.js'
import { weathered, finish } from './materials.js'

function texture(w, h, paint) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  paint(canvas.getContext('2d'), w, h)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}

const rand = Math.random
const needles = new T.MeshBasicMaterial({
  map: texture(384, 1024, (g) => {
    g.strokeStyle = '#07161b'
    g.lineCap = 'round'
    function branch(x, y, u, v, r) {
      g.lineWidth = r
      g.beginPath()
      g.moveTo(x, y)
      g.lineTo(u, v)
      g.stroke()
    }
    branch(192, 8, 192, 1024, 8)
    for (let i = 0; i < 215; i++) {
      const h = i * 3.95 + 7,
        span = h ** 0.83 * 0.71
      const x = 192 + (i % 2 ? 1 : -1) * (rand() * 0.84 + 0.25) * span
      const y = h + (0.04 + rand() * 0.32) * span
      branch(192, h, x, y, 3)
      for (let j = 0; j < 32; j++) {
        const t = rand(),
          a = 192 + (x - 192) * t,
          b = h + (y - h) * t + Math.sin(t * Math.PI) * span * 0.092
        const u = a + (rand() - 0.48) * span * 0.28,
          v = b + (rand() - 0.6) * Math.min(91, span * 0.78)
        branch(a, b, u, v, 1.9)
        for (let k = 0; k < 4; k++) {
          const l = rand()
          branch(a + (u - a) * l, b + (v - b) * l, u + (rand() - 0.5) * 16, v + rand() * 14 - 11, 1)
        }
      }
    }
  }),
  side: T.DoubleSide,
  alphaTest: 0.31,
})
export function pine(parent, x, z, h) {
  const g = new T.PlaneGeometry(h * 0.44, h)
  for (const a of [0, Math.PI / 2])
    mesh(parent, g, needles, x, h / 2, z).rotation.y = a + 0.24 * Math.sin(x)
}

const wireMat = new T.MeshBasicMaterial({ color: 0x0b141a })
function cable(parent, pts, radius, segments) {
  const path = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p)))
  mesh(parent, new T.TubeGeometry(path, segments, radius, 4), wireMat)
}
function coil(parent, point, length) {
  const turns = Math.round(length * 2.35)
  const pts = []
  for (let j = 0; j <= turns * 10; j++) {
    const a = (Math.PI * j) / 5
    pts.push(point((j * length) / (10 * turns), 0.245 * Math.cos(a), 0.237 * Math.sin(a)))
  }
  cable(parent, pts, 0.012, pts.length - 1)
}
const glass = new T.MeshBasicMaterial({
  map: texture(384, 192, (g, w, h) => {
    const grad = g.createLinearGradient(0, 0, 0, h)
    grad.addColorStop(0, '#b45c28')
    grad.addColorStop(0.28, '#ffd784')
    grad.addColorStop(0.7, '#ec9b51')
    grad.addColorStop(1, '#85411b')
    g.fillStyle = grad
    g.fillRect(0, 0, w, h)
    for (let i = 0; i < 600; i++) {
      g.fillStyle = 'rgba(53,30,17,' + rand() * 0.075 + ')'
      g.fillRect(rand() * w, rand() * h, rand() * 7, 1 + rand() * 74)
    }
    for (let i = 0; i < 1500; i++) {
      g.fillStyle = '#341e121f'
      g.fillRect(rand() * w, rand() * h, 2, 3)
    }
  }),
})
export const windowGlass = glass
const stamp = new T.MeshBasicMaterial({
  map: texture(256, 152, (g, w, h) => {
    g.fillStyle = '#ede6cd'
    g.fillRect(0, 0, w, h)
    g.fillStyle = '#282222'
    g.fillRect(6, 6, w - 12, 38)
    g.fillStyle = '#f4e8d5'
    g.font = 'bold 29px sans-serif'
    g.fillText('INTAKE   /   07', 18, 36)
    g.fillStyle = '#322929'
    for (let i = 14; i < w - 15; i += rand() * 6 + 2) g.fillRect(i, 55, 1 + rand() * 4, 57)
    g.font = 'bold 21px monospace'
    g.fillText('NJC   73 927   AU', 16, 137)
  }),
  color: 0xb6aa94,
})
export function crateTag(parent) {
  mesh(parent, new T.PlaneGeometry(0.42, 0.236), stamp, 0.349, 0.399, 0.774)
  for (const x of [-0.681, 0.681])
    for (const y of [-0.666, 0.666])
      cylinder(parent, weathered, x, y, 0.845, 0.029, 0.029, 0.026, 6).rotation.x = Math.PI / 2
}

const insulator = 0x262c34
const rust = finish(3, 0xffa183, 0.6, 0.25)
export function details(fixed, gates) {
  const rail = 0x17242f
  const amber = glow(0xffc57c)
  for (const side of [-1, 1]) {
    const x = side * 6.64
    for (const z of [-40, -10]) {
      coil(fixed, (l, y, d) => [x + d, 4.68 + y, z + l], 17)
      const span = side * 7.98,
        tower = z - 2
      for (const h of [8.61, 9.014, 10.31]) {
        box(fixed, rail, span, h, tower + 2.21, 4.49, 0.051, 0.055)
        box(fixed, rail, span - 2.22 * side, h, tower, 0.05, 0.05, 4.47)
      }
      for (let i = 0; i < 7; i++) {
        box(fixed, rail, span + i * 0.74 - 2.22, 8.78, tower + 2.21, 0.046, 0.81, 0.046)
        box(fixed, rail, span - 2.22 * side, 8.78, tower + i * 0.74 - 2.22, 0.046, 0.81, 0.046)
      }
      box(fixed, rail, span, 8.31, tower, 4.56, 0.18, 4.56)
      for (let k = 0; k < 5; k++) {
        box(fixed, rail, span, 11 + k * 0.19, tower, 1.51 - k * 0.162, 0.035, 0.035)
      }
      for (const dx of [-0.88, 0.88])
        box(fixed, weathered, span + dx, 6.03, tower + 1.274, 0.055, 4.41, 0.08)
      for (let i = 0; i < 14; i++)
        box(fixed, weathered, span, 4 + i * 0.3, tower + 1.286, 1.78, 0.042, 0.07)
      const lamp = group(fixed, span - side * 1.88, 8.39, tower + 1.87)
      lamp.rotation.y = -side * 0.71
      cylinder(lamp, weathered, 0, 0, 0, 0.291, 0.258, 0.56).rotation.x = Math.PI / 2
      cylinder(lamp, amber, 0, 0, 0.29, 0.224, 0.224, 0.024).rotation.x = Math.PI / 2
      for (const k of [0, 0.26]) {
        cable(
          fixed,
          [
            [span, 8.24 + k, tower],
            [side * 7.32, 6.25 + k, z + 3],
            [side * 6.82, 5.03 + k, z + 8],
            [side * 7, 5.62 + k, z + 14],
          ],
          0.022,
          25,
        )
      }
      box(fixed, rail, x, 4.68, z + 14, 0.09, 2.6, 0.087)
      for (const gap of [0, 1]) {
        const pipe = side * (6.59 - gap * 0.19)
        cylinder(fixed, rust, pipe, 2.12, z + 7.34, 0.069, 0.069, 4.26, 9)
        for (const h of [0.65, 1.84, 3.21])
          cylinder(fixed, insulator, pipe, h, z + 7.34, 0.097, 0.097, 0.092, 8)
      }
    }
    for (let j = 0; j < 8; j++) {
      const z = 5 - j * 6
      box(fixed, insulator, side * 5.82, 0.008, z, 0.51, 0.016, 0.97)
      for (let k = 0; k < 11; k++)
        box(fixed, weathered, side * 5.82, 0.021, z - 0.43 + k * 0.086, 0.494, 0.015, 0.039)
    }
  }
  for (const [i, z] of gates.entries()) {
    if (i !== 1) {
      coil(fixed, (l, y, d) => [l - 7, 4.62 + y, z + d], 14)
      for (let j = -3; j <= 3; j++) box(fixed, rail, j * 2.27, 4.24, z, 0.05, 1.36, 0.057)
      for (const h of [4.37, 4.74]) box(fixed, rail, 0, h, z, 14, 0.023, 0.024)
    }
    for (const s of [-1, 1]) {
      const mark = new T.MeshBasicMaterial({
        transparent: true,
        opacity: 0.66,
        depthWrite: false,
        map: texture(400, 330, (g, w, h) => {
          g.fillStyle = '#ded5bc'
          g.textAlign = 'center'
          g.font = '245px Anton,sans-serif'
          g.fillText('0' + (i + 1), 200, 232)
          g.font = 'bold 32px monospace'
          g.fillText(['INTAKE', 'CELL BLOCK', 'PERIMETER'][i], 200, 289)
          for (let k = 0; k < 6600; k++) g.clearRect(rand() * w, rand() * h, rand() * 5, rand() * 4)
        }),
      })
      mesh(fixed, new T.PlaneGeometry(1.98, 1.58), mark, s * 4.48, 2.34, z + 0.33)
      box(fixed, weathered, s * 2.44, 1.48, z + 0.446, 0.362, 0.613, 0.235)
      box(fixed, insulator, s * 2.44, 1.5, z + 0.58, 0.294, 0.476, 0.06)
      box(fixed, amber, s * 2.44, 1.62, z + 0.622, 0.187, 0.058, 0.03)
      for (let k = 0; k < 4; k++)
        box(fixed, weathered, s * 2.44, 1.37 + k * 0.039, z + 0.625, 0.19, 0.018, 0.03)
      cylinder(fixed, weathered, s * 2.44, 2.62, z + 0.44, 0.024, 0.024, 1.75, 8)
    }
  }
  // Small ground debris is part of the same static batch.
  for (let i = 0; i < 380; i++) {
    const s = rand() > 0.5 ? 1 : -1
    const piece = box(
      fixed,
      i % 6 ? 0x61452a : 0x8f8e87,
      s * (2.1 + rand() * 4.6),
      0.023,
      rand() * 46 - 40,
      0.035 + rand() * 0.12,
      0.008,
      0.058 + rand() * 0.124,
    )
    piece.rotation.set(rand() * 0.39, rand() * 6, rand() * 0.31)
  }
}

const heat = { value: 0 }
const burn = new T.ShaderMaterial({
  uniforms: { time: heat },
  transparent: true,
  depthWrite: false,
  side: T.DoubleSide,
  blending: T.AdditiveBlending,
  vertexShader: `varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `
  varying vec2 v;uniform float time;
  float hash(vec2 p){return fract(sin(dot(p,vec2(17.071,59.73)))*4375.21);}
  float noise2(vec2 p){
    vec2 i=floor(p), f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
  }
  void main(){
    vec2 q=vec2(v.x*5.,v.y*3.-time*2.3);
    float flame=.58*noise2(q)+.28*noise2(q*2.12)+.14*noise2(q*4.);
    float dx=abs(v.x-.5+v.y*(noise2(q*.66)-.55)*.25);
    float fuel=(flame-.16)*1.16+(.45-v.y)*.84-dx*1.26;
    float intensity=smoothstep(.025,.36,fuel)*(1.-smoothstep(.22,.5,dx))*(1.-smoothstep(.63,1.,v.y));
    vec3 rgb=mix(vec3(1.,.21,.025),vec3(1.,.89,.46),smoothstep(.29,.74,fuel));
    gl_FragColor=vec4(rgb,intensity);
  }`,
})
export function fire(parent) {
  const plates = new T.PlaneGeometry(1.16, 1.44)
  for (let i = 0; i < 3; i++) mesh(parent, plates, burn, 0, 0.675, 0).rotation.y = (i * Math.PI) / 3
  const geom = new T.BufferGeometry()
  const xyz = new Float32Array(105)
  geom.setAttribute('position', new T.BufferAttribute(xyz, 3))
  const sparks = put(
    parent,
    new T.Points(
      geom,
      new T.PointsMaterial({ size: 0.026, color: 0xff9b38, transparent: true, opacity: 0.83 }),
    ),
  )
  sparks.frustumCulled = false
  return (t) => {
    heat.value = t
    for (let j = 0; j < xyz.length; j += 3) {
      const h = (t * (0.44 + 0.14 * Math.sin(j)) + j * 0.37) % 1
      xyz[j] = Math.sin(j * 6.1 + h * 7) * (0.24 + 0.18 * h) + h * h * 0.56
      xyz[j + 1] = 0.08 + h * (1.4 + Math.cos(j) * 0.83)
      xyz[j + 2] = Math.cos(j + h) * 0.35
    }
    geom.attributes.position.needsUpdate = true
  }
}
