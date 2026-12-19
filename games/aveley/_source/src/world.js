import { swans } from './wildlife.js'
import { water } from './atmosphere.js'
import { damageSystem } from './damage.js'
import * as T from 'three'
import { mesh } from './mesh.js'
import { sin, cos, PI, min, max, random } from './math.js'
import { avenues, streets, roads, bounds, west, outer, north, south, end, start, targets } from './layout.js'

function pattern(base, strength, draw) {
  const c = document.createElement('canvas')
  c.width = c.height = 512
  const ctx = c.getContext('2d'),
    rnd = random(305)
  ctx.fillStyle = base
  ctx.fillRect(0, 0, 512, 512)
  draw?.(ctx, rnd)
  const data = ctx.getImageData(0, 0, 512, 512)
  for (let i = 0; i < data.data.length; i += 4) {
    const n = (rnd() + rnd() - 1) * strength
    for (let j = 0; j < 3; j++) data.data[i + j] += n
  }
  ctx.putImageData(data, 0, 0)
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.anisotropy = 4
  return t
}
function brick(ctx, rnd) {
  for (let y = 0; y < 512; y += 32)
    for (let x = -((y / 32) % 2) * 32; x < 512; x += 64) {
      const a = 162 + Math.floor(rnd() * 39)
      ctx.fillStyle = 'rgb(' + a + ',' + a + ',' + (a - 3) + ')'
      ctx.fillRect(x, y, 63, 31)
      ctx.fillStyle = '#eee5'
      ctx.fillRect(x, y, 62, 1)
    }
}
const baseCube = new T.BoxGeometry(),
  cyl = new T.CylinderGeometry(0.5, 0.5, 1, 8)
function hipped() {
  const a = [-0.5, 0, -0.5],
    b = [0.5, 0, -0.5],
    c = [0.5, 0, 0.5],
    d = [-0.5, 0, 0.5],
    e = [-0.18, 1, 0],
    f = [0.18, 1, 0]
  return [
    [a, e, d],
    [a, b, e, b, f, e],
    [b, c, f],
    [c, d, f, d, e, f],
  ].map((points, i) => {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(points.flat(), 3))
    g.setAttribute(
      'uv',
      new T.Float32BufferAttribute(
        points.flatMap((p) => [(i % 2 ? p[0] : p[2]) * 6, p[1]]),
        2,
      ),
    )
    g.computeVertexNormals()
    return g
  })
}
export function buildWorld(scene, botany, fronts, hills, clock) {
  const rng = random(9517),
    choose = (a) => a[Math.floor(rng() * a.length)]
  const obstacles = [],
    blocks = [],
    batches = new Map(),
    temp = new T.Object3D(),
    hip = hipped(),
    masonry = baseCube.clone(),
    stone = new T.IcosahedronGeometry(1, 0),
    stem = new T.CylinderGeometry(0.29, 0.63, 1, 9)
  let owner = null
  const damage = damageSystem(scene)
  const roofing = pattern('#fafafa', 6, (c) => {
    for (let n = 0; n < 512; n += 32) {
      c.fillStyle = '#d5d6d9'
      c.fillRect(n, 0, 6, 512)
      c.fillStyle = '#a9adb1'
      c.fillRect(n + 6, 0, 3, 512)
      c.fillStyle = '#ffffff'
      c.fillRect(n + 10, 0, 4, 512)
    }
  })
  const facing = pattern('#afa499', 12, (c, r) => {
    for (let j = 0; j < 32; j++)
      for (let i = -1; i < 11; i++) {
        const v = 232 + Math.floor(r() * 23)
        c.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')'
        c.fillRect(i * 51.2 + (j % 2) * 25.6, j * 16, 49.55, 14.6)
      }
  })
  facing.repeat.set(5, 1)
  const decor = random(69127)
  const wallMat = new T.MeshLambertMaterial({ map: facing })
  wallMat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `
      #include <map_fragment>
      float base=smoothstep(0.,.18,vMapUv.y);
      float eaves=smoothstep(.7,1.,vMapUv.y);
      diffuseColor.rgb*=.69+.31*base-.42*eaves;
    `,
    )
  }
  // Four UV bands share one texture. Keep the sills, doors, mullions and
  // canopy separate for real depth and to let the structure break apart.
  const finish = new T.MeshPhongMaterial({ map: fronts, specular: 0x242631, shininess: 29 })
  const panels = Array.from({ length: 4 }, (_, tile) => {
    const g = baseCube.clone(),
      uv = g.attributes.uv
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, 0.01 + uv.getX(i) * 0.98, 0.757 - 0.25 * tile + uv.getY(i) * 0.236)
    return g
  })
  const paving = baseCube.clone()
  const brickDrive = pattern('#85817c', 13, brick)
  brickDrive.repeat.set(1.85, 2.5)
  const pavingMat = new T.MeshLambertMaterial({ map: brickDrive })
  // Local soft contact shadows under garden beds, trunks and porches.
  // Single instanced pass, no extra framebuffer on mobile.
  const gradient = document.createElement('canvas')
  gradient.width = gradient.height = 96
  const pen = gradient.getContext('2d')
  const falloff = pen.createRadialGradient(48, 48, 2, 48, 48, 48)
  falloff.addColorStop(0, 'rgba(27,18,12,.62)')
  falloff.addColorStop(0.48, 'rgba(32,22,21,.32)')
  falloff.addColorStop(1, 'rgba(32,22,21,0)')
  pen.fillStyle = falloff
  pen.fillRect(0, 0, 96, 96)
  const soft = new T.MeshBasicMaterial({
    map: new T.CanvasTexture(gradient),
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  })
  const shadowPlane = new T.PlaneGeometry().rotateX(-PI / 2)
  const contact = (x, z, w, d, rot = 0, y = -0.028) =>
    instance(shadowPlane, soft, 0xffffff, x, y, z, w, 1, d, rot)
  const flat = new T.MeshLambertMaterial(),
    roofMat = new T.MeshLambertMaterial({ side: T.DoubleSide, map: roofing })
  const canopy = new T.MeshLambertMaterial({
    map: botany,
    alphaTest: 0.49,
    side: T.DoubleSide,
    emissive: 0x253417,
    emissiveIntensity: 0.36,
  })
  canopy.onBeforeCompile = (shader) => {
    shader.uniforms.clock = clock
    shader.vertexShader =
      'uniform float clock;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      vec3 base=instanceMatrix[3].xyz;
      float wind=sin(dot(base.xz,vec2(.53,.28))+clock*1.65)+.38*sin(clock*3.83+base.z);
      transformed.x+=wind*(position.y+.5)*.033;
    `,
      )
  }
  const cards = [0, 1, 2].map((type) => {
    const g = new T.BufferGeometry()
    g.setAttribute(
      'position',
      new T.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.415, 0.5, 0, -0.415, 0.5, 0], 3),
    )
    g.setAttribute(
      'uv',
      new T.Float32BufferAttribute(
        type === 2
          ? [0.515, 0.007, 0.991, 0.007, 0.991, 0.492, 0.515, 0.492]
          : type
            ? [0.01, 0.015, 0.49, 0.015, 0.49, 0.49, 0.01, 0.49]
            : [0.504, 0.54, 0.996, 0.54, 0.996, 0.985, 0.504, 0.985],
        2,
      ),
    )
    g.setIndex([0, 1, 2, 0, 2, 3])
    g.computeVertexNormals()
    return g
  })
  function instance(geo, mat, color, x, y, z, w, h, d, ry = 0, rz = 0, rx = 0) {
    // Cull the largest batches in spatial groups. Group the smaller sets
    // (roof panels, poles) by geometry to keep draw calls low.
    const sector = geo === baseCube || mat === canopy ? Math.floor(x / 84) * 64 + Math.floor(z / 84) : 0
    const key = geo.id * 1024 + sector
    if (!batches.has(key)) batches.set(key, { geo, mat, items: [] })
    temp.position.set(x, y, z)
    temp.scale.set(w, h, d)
    temp.rotation.set(rx, ry, rz, 'YXZ')
    temp.updateMatrix()
    const part = { matrix: temp.matrix.clone(), color }
    batches.get(key).items.push(part)
    if (owner && y > 0.05) {
      part.role =
        mat === roofMat
          ? 'roof'
          : geo === masonry
            ? 'wall'
            : max(w, d) > 2.5 && min(w, d) < 0.48
              ? 'beam'
              : 'piece'
      owner.parts.push(part)
    }
  }
  function block(color, ...params) {
    instance(baseCube, flat, color, ...params)
  }
  function pole(x, z, h, r = 0.08, color = 0x7c8185) {
    instance(cyl, flat, color, x, h / 2, z, r, h, r)
  }
  function obstacle(x, z, w, d, h = 1.8) {
    const rect = [x - w / 2, z - d / 2, x + w / 2, z + d / 2, h]
    if (owner) rect.owner = owner
    obstacles.push(rect)
    if (h >= 1.65) blocks.push(rect)
  }
  function ground(tex, x, z, w, d, y, scale = 5, rotation = 0) {
    const m = new T.MeshLambertMaterial({ map: tex })
    const g = new T.PlaneGeometry(w, d)
    const uv = g.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * w) / scale, (uv.getY(i) * d) / scale)
    const plane = mesh(scene, g, m, x, y, z)
    plane.rotation.x = -PI / 2
    plane.rotation.z = rotation
    plane.receiveShadow = true
    return plane
  }
  const grass = pattern('#839559', 48, (c, r) => {
    for (let i = 0; i < 240; i++) {
      c.fillStyle = i % 2 ? '#e9c7610d' : '#1043290f'
      c.beginPath()
      c.ellipse(r() * 512, r() * 512, 17 + r() * 28, 12 + r() * 31, r() * PI, 0, 2 * PI)
      c.fill()
    }
    for (let i = 0; i < 12000; i++) {
      c.fillStyle = r() < 0.5 ? '#e9d67e39' : '#23472224'
      c.fillRect(r() * 512, r() * 512, 2, 5)
    }
  })
  const road = pattern('#55565b', 45, (c, r) => {
      // Fine aggregate and faded tyre paths in a ten metre wide road tile.
      for (let i = 0; i < 8700; i++) {
        c.fillStyle = i % 3 ? '#d4c2b821' : '#14172033'
        c.fillRect(r() * 512, r() * 512, r() * 1.55 + 1, r() * 1.13 + 1)
      }
      for (const start of [38, 168, 344, 474]) {
        for (let i = 0; i < 16; i++) {
          c.fillStyle = '#1a141506'
          c.fillRect(start - 2 * i, 0, 4 * i, 512)
        }
      }
      for (let j = 0; j < 13; j++) {
        let x = r() * 512,
          y = r() * 512
        c.beginPath()
        c.moveTo(x, y)
        for (let i = 0; i < 14; i++) c.lineTo((x += r() * 14 - 5), (y += r() * 10 - 4))
        c.lineWidth = 0.5 + r()
        c.strokeStyle = '#13161a51'
        c.stroke()
      }
    }),
    pavers = pattern('#706d6d', 18, brick)
  ground(grass, -35, -10, 560, 610, -0.04, 7)
  for (const [x, z, a, b] of roads) {
    const X = (x + a) / 2,
      Z = (z + b) / 2,
      w = a - x,
      d = b - z
    ground(road, X, Z, 10, w + d + 10, w ? 0.001 : 0.002, 10, w ? PI / 2 : 0)
    for (const s of [-1, 1]) {
      const len = w + d
      for (let v = 0; v < len; v += 2) {
        const px = x + (w ? v : s * 5.8),
          pz = z + (d ? v : s * 5.8)
        if (
          roads.some(
            ([i, j, k, l]) => (i === k) !== (x === a) && px > i - 6 && px < k + 6 && pz > j - 6 && pz < l + 6,
          )
        )
          continue
        if (v % 38 === 12 && v < len - 6) {
          const gx = px - (w ? 0 : s * 1.14),
            gz = pz - (w ? s * 1.14 : 0)
          block(0x393839, gx, 0.011, gz, w ? 0.775 : 0.35, 0.018, w ? 0.35 : 0.775)
          for (let i = -4; i <= 4; i++)
            block(
              0x797670,
              gx + (w ? i * 0.082 : 0),
              0.022,
              gz + (w ? 0 : i * 0.082),
              w ? 0.035 : 0.33,
              0.01,
              w ? 0.33 : 0.035,
            )
        }
        block(0xcac4b8, px, -0.046, pz, w ? 1.99 : 1.62, 0.139, w ? 1.62 : 1.99)
        block(
          0xb2afa4,
          px - (w ? 0 : s * 0.83),
          -0.03,
          pz - (w ? s * 0.83 : 0),
          w ? 2 : 0.22,
          0.117,
          w ? 0.22 : 2,
        )
      }
    }
    if (w) for (let v = x + 7; v < a - 5; v += 9) block(0xeae7d6, v, 0.004, z, 3, 0.005, 0.09)
  }
  const barkMap = pattern('#cfc5b9', 26, (c, r) => {
    for (let j = 0; j < 600; j++) {
      const x = r() * 512,
        y = r() * 512
      c.beginPath()
      c.moveTo(x, y)
      c.bezierCurveTo(x + 8, y + 22, x - 14, y + 40, x + 1, y + 83 * r())
      c.lineWidth = r() * 6
      c.strokeStyle = r() < 0.5 ? '#6854474f' : '#ffecc750'
      c.stroke()
    }
  })
  barkMap.repeat.set(1, 2)
  const wood = new T.MeshLambertMaterial({ map: barkMap })
  const botanical = random(2971)
  function leaves(x, y, z, size, type = 0) {
    const count = type ? 3 : 4,
      base = rng() * PI
    const tint =
      type === 2
        ? 0xffecd8
        : type
          ? decor() < 0.45
            ? 0x9cb576
            : 0xc7db9e
          : botanical() < 0.5
            ? 0xb4c897
            : 0x97b581
    for (let j = 0; j < count; j++) {
      const a = base + (j * PI) / count
      instance(
        cards[type],
        canopy,
        tint,
        x,
        y + size * (type ? 0.38 : 0.005),
        z,
        size,
        size * (type ? 0.86 : 0.81),
        1,
        -a,
        0,
        (botanical() - 0.5) * 0.46,
      )
    }
  }
  function tree(x, z, h) {
    const parent = owner
    contact(x, z, h * 0.54, h * 0.49)
    owner = { kind: 'tree', x, z, h, parts: [] }
    const a0 = botanical() * PI * 2
    const bark = botanical() > 0.5 ? 0x877467 : 0xa39983
    instance(stem, wood, bark, x, h * 0.38, z, h * 0.052, h * 0.76, h * 0.052, a0, 0.037)
    obstacle(x, z, h * 0.054, h * 0.054, h * 0.75)
    for (let i = 0; i < 4; i++) {
      const a = i * 2.4 + a0,
        xx = cos(a) * h * 0.159,
        zz = sin(a) * h * 0.159
      const height = h * (0.68 + rng() * 0.16)
      instance(
        stem,
        wood,
        bark,
        x + xx * 0.51,
        height - h * 0.155,
        z + zz * 0.51,
        h * 0.028,
        h * 0.39,
        h * 0.028,
        -a,
        -0.46,
      )
      instance(
        stem,
        wood,
        0xa08f79,
        x + xx * 0.65,
        height - h * 0.078,
        z + zz * 0.65,
        h * 0.014,
        h * 0.19,
        h * 0.014,
        -a - 0.78,
        -0.66,
      )
      leaves(x + xx, height, z + zz, h * (0.49 + rng() * 0.21))
    }
    owner = parent
  }
  function house(x, z, side, width, home = false, turn = false) {
    const rot = turn ? (side > 0 ? PI / 2 : -PI / 2) : side > 0 ? 0 : PI,
      cs = cos(rot),
      sn = sin(rot)
    // Local +X points away from the street into each lot.
    const coords = (u, v) => [x + cs * u + sn * v, z - sn * u + cs * v]
    function part(col, u, h, v, w, H, d, geo = baseCube) {
      const [a, b] = coords(u, v)
      if (geo === hip) {
        for (const slope of hip) instance(slope, roofMat, col, a, h, b, w, H, d, rot)
      } else
        instance(
          geo,
          geo === masonry ? wallMat : panels.includes(geo) ? finish : geo === paving ? pavingMat : flat,
          col,
          a,
          h,
          b,
          w,
          H,
          d,
          rot,
        )
    }
    function rect(u, v, w, d, h) {
      const [a, b] = coords(u, v)
      obstacle(a, b, turn ? d : w, turn ? w : d, h)
    }
    const walls = home ? 0xe1ded4 : choose([0xcdc3b4, 0xeee8da, 0xd7c3ab, 0xb2947d, 0xb4b4b0, 0xddc9b2])
    const roof = home ? 0xb2b8be : choose([0x525863, 0x9da9ae, 0x41474c, 0xbfc1be, 0x747777, 0x424a54])
    const w = width - 0.7,
      drive = home ? 2.95 : (w / 2 - 3.36) * (rng() < 0.5 ? 1 : -1),
      entry = drive > 0 ? -1 : 1
    const wall = home ? 13 : 12.6 + rng() * 2.5,
      garage = wall - 0.32
    const [cx, cz] = coords(wall + 6.8, 0)
    const building = { kind: 'house', x: cx, z: cz, rot, parts: [] }
    owner = building
    // The concrete slab, driveway and garden survive a collapse.
    part(0xbcb6a9, wall + 6.8, -0.016, 0, 13.84, 0.095, w + 0.15)
    part(walls, wall + 6.8, 1.41, 0, 13.6, 2.87, w, masonry)
    rect(wall + 6.8, 0, 13.65, w, 4.5)
    part(0xf6f4eb, wall + 6.65, 2.874, 0, 14.74, 0.15, w + 0.88)
    const rise = home || walls === 0xeee8da ? 1.95 : 1.47 + decor() * 0.83
    part(roof, wall + 6.65, 2.95, 0, 14.8, rise, w + 0.98, hip)
    part(roof, wall + 6.65, 2.95 + rise, 0, 5.41, 0.095, 0.176)
    part(roof, wall - 0.756, 2.946, 0, 0.096, 0.119, w + 0.86)
    part(roof, wall - 1.2, 2.923, drive, 0.113, 0.129, 6.56)
    // Roof fixtures and television aerials vary by lot.
    if (decor() < 0.4) {
      const v = drive > 0 ? -1.21 : 1.21
      part(0x62656a, wall + 6.54, rise + 3.15, v, 0.041, 1.9, 0.041)
      part(0x67676b, wall + 6.54, rise + 4.08, v, 1.31, 0.031, 0.03)
      for (let j = -2; j < 3; j++)
        part(0x8b8d8e, wall + 6.54 + j * 0.246, rise + 4.106, v, 0.022, 0.024, 0.81 - j * 0.13)
    }
    part(roof, wall + 1.87, 2.93, drive, 6.14, 1.27, 6.52, hip)
    part(0xeae5dc, wall + 1.87, 2.84, drive, 6.17, 0.19, 6.55)
    part(walls, wall - 0.15, 1.38, drive, 0.64, 2.8, 6.12)
    rect(wall - 0.15, drive, 0.7, 6.1, 2.8)
    const shade = choose([0x444b52, 0x9a9c99, 0xa29d96, 0xbdb9b3])
    const openGarage = home || decor() < 0.096
    part(0x362f27, wall - 0.489, 1.214, drive, 0.072, 2.45, 5.64)
    part(
      openGarage ? 0xffffff : shade,
      wall - 0.542,
      1.199,
      drive,
      0.075,
      2.398,
      5.52,
      panels[openGarage ? 0 : 1],
    )
    for (const e of [-1, 1]) part(walls, wall - 0.543, 1.282, drive + 2.922 * e, 0.27, 2.576, 0.295)
    part(shade, wall - 0.62, 2.51, drive, 0.17, 0.152, 5.87)
    part(0x2d2f30, wall - 0.59, 2.399, drive, 0.14, 0.046, 5.53)
    if (home) {
      const [a, b] = coords(8.99, drive)
      ground(pavers, a, b, 8.6, 5.94, 0.034, 3.2, rot)
      const [fx, fz] = coords(10.1, drive + 3.3)
      owner = { kind: 'fence', x: fx, z: fz, rot, parts: [] }
      part(0x474d52, 10.1, 0.91, drive + 3.3, 5.9, 1.82, 0.096)
      for (let i = 0; i < 34; i++) part(0x535a60, 7.24 + i * 0.17, 0.91, drive + 3.229, 0.074, 1.8, 0.053)
      rect(10.1, drive + 3.3, 5.9, 0.1, 1.83)
      owner = building
    } else {
      const paved = decor() < 0.66
      part(
        paved ? 0xfffaf2 : 0xbfb7ae,
        (garage + 4.8) / 2,
        -0.032,
        drive,
        garage - 4.75,
        0.13,
        5.63,
        paved ? paving : baseCube,
      )
    }
    const door = drive + entry * 3.82,
      win = drive + entry * 6.62
    part(0x514b42, wall - 0.04, 1.12, door, 0.16, 2.28, 1.18)
    part(0xb2c2c2, wall - 0.18, 1.1, door + 0.4, 0.055, 0.42, 0.05)
    const glass = panels[home || decor() < 0.54 ? 2 : 3]
    part(0x273743, wall - 0.058, 1.42, win, 0.137, 1.91, 3.57)
    part(0xb3c4cc, wall - 0.135, 1.42, win, 0.025, 1.855, 3.44, glass)
    // Stained entry wood and a full-height frosted sidelight.
    part(0x85939b, wall - 0.134, 1.14, door - entry * 0.392, 0.037, 1.92, 0.21, panels[3])
    part(0x55483e, wall - 0.153, 1.1, door - entry * 0.4, 0.034, 0.095, 0.241)
    part(0xece5d8, wall - 0.19, 0.43, win, 0.24, 0.108, 3.62)
    if (home || walls === 0xeee8da) {
      // Sloped photovoltaic panels
      const side = drive > 0 ? 1 : -1

      for (let row = -1; row <= 1; row++)
        for (let col = 0; col < 5; col++) {
          const [x, z] = coords(wall + 4.55 + col * 1.15, side * (4.6 + row * 0.85))
          instance(
            baseCube,
            flat,
            0x293951,
            x,
            3.715 - row * 0.236,
            z,
            1.112,
            0.075,
            0.846,
            rot,
            0,
            side * 0.267,
          )
        }
    }
    for (const dz of [-1.7, -0.56, 0.56, 1.7]) part(0xeae5da, wall - 0.15, 1.42, win + dz, 0.084, 1.92, 0.055)
    for (const h of [0.48, 1.87, 2.36]) part(0xcacbc8, wall - 0.16, h, win, 0.09, 0.068, 3.51)
    // Recessed entry canopy with a timber screen, porch light and guttering.
    part(0xede8dd, wall - 0.65, 2.55, door, 1.38, 0.15, 1.96)
    part(shade, wall - 1.19, 1.26, door + entry * 0.83, 0.17, 2.53, 0.17)
    part(0xffe4a5, wall - 0.16, 1.87, door - entry * 0.73, 0.1, 0.26, 0.14)
    part(0x928b82, wall - 0.95, 0.037, door, 2, 0.09, 1.71)
    part(0xbcb6a8, (wall + 6.3) / 2, 0.007, door, wall - 6.3, 0.027, 1.35)
    for (let i = 0; i < 4; i++)
      part(0x966944, wall - 0.14, 1.25, door - entry * (0.79 + i * 0.12), 0.1, 2.51, 0.076)
    for (const side of [-1, 1]) {
      part(roof, wall + 6.65, 2.975, side * (w * 0.5 + 0.48), 14.82, 0.13, 0.13)
      part(shade, wall - 0.095, 1.418, side * (w * 0.5 - 0.17), 0.14, 2.86, 0.118)
      part(shade, wall - 0.32, 2.78, side * (w * 0.5 - 0.17), 0.52, 0.12, 0.118)
      part(0x70695d, wall + 7, 1.45, side * (w * 0.5 + 0.02), 2.85, 1.41, 0.075)
      part(0x526c7b, wall + 7, 1.46, side * (w * 0.5 + 0.065), 2.7, 1.29, 0.05)
    }
    if (!openGarage) part(0x303539, wall - 0.61, 0.77, drive, 0.087, 0.064, 0.37)
    owner = null
    contact(...coords(wall - 0.42, drive), 2.65, 7.56, rot, 0.042)
    contact(...coords(wall - 0.59, door), 2.95, 2.73, rot, 0.088)
    contact(...coords(10.51, win), 3.12, 5.44, rot, 0.031)
    part(0x66523e, 10.54, -0.012, win, 1.8, 0.072, 4.1)
    part(0xc1b2a2, 9.64, 0.035, win, 0.1, 0.14, 4.18)
    part(0x444542, 7, 0.59, win, 0.185, 0.12, 0.47)
    part(0xe4e1ce, 6.9, 0.63, win, 0.02, 0.032, 0.34)
    part(0x52575b, 7, 0.29, win, 0.092, 0.59, 0.1)
    const bloom = home || decor() < 0.51
    for (let k = 0; k < 5; k++) {
      const flowers = bloom && k % 2 === 0
      leaves(
        ...plantCoords(10 + rng(), win - 1.6 + k * 0.73),
        0.76 + rng() * 0.41 + (flowers ? 0.32 : 0),
        flowers ? 2 : 1,
      )
    }
    for (let k = 0; k < 8; k++) {
      const [a, b] = coords(9.92 + decor() * 0.27, win - 1.76 + decor() * 3.51)
      const r = 0.067 + decor() * 0.125
      instance(stone, flat, k % 2 ? 0xa8937a : 0x827369, a, 0.04, b, r, r * 0.59, r * 0.79, decor() * 3)
    }
    if (decor() < 0.34) {
      // Wheelie bins beside the kerb.
      const v = drive + entry * 3.12
      part(0x29423c, 7.31, 0.445, v, 0.62, 0.93, 0.531)
      part(decor() < 0.44 ? 0xe6ac28 : 0x215c4a, 7.31, 0.958, v, 0.68, 0.1, 0.59)
      part(0x19302e, 7.63, 0.866, v, 0.1, 0.079, 0.49)
      for (const e of [-1, 1]) part(0x222222, 7.54, 0.112, v + e * 0.227, 0.21, 0.21, 0.08)
      contact(...coords(7.31, v), 1.42, 1.44, rot)
    }
    function plantCoords(u, v) {
      const [a, b] = coords(u, v)
      return [a, 0.01, b]
    }
    if (home || rng() < 0.52) tree(...coords(8.1, win + entry * 1.3), home ? 5.6 : 4 + rng() * 3)
    if (home) {
      for (let k = 0; k < 16; k++) leaves(...plantCoords(5 + k * 0.55, -w * 0.5), 1.83, 1)
      for (let k = 0; k < 12; k++) leaves(...plantCoords(5 + k * 0.6, drive - 3.25), 0.33, 1)
    }
  }
  for (const [x] of avenues)
    for (const side of [-1, 1]) {
      const local = x === 0 && side === -1
      const first = local ? start + 2.95 : north + 16
      for (let i = -18; i <= 18; i++) {
        const z = first + i * 14
        if (z < north + 12 || z > south - 12) continue
        house(x, z, side, 14, local && i === 0)
      }
    }
  for (let x = west + 16; x < outer - 11; x += 15) {
    house(x, south, -1, 15, false, true)
    house(x, end, 1, 15, false, true)
    house(x, end, -1, 15, false, true)
  }
  for (const s of [west, outer])
    for (let i = 0; i < 3; i++) house(s, south + 16 + i * 15, s === west ? -1 : 1, 14)
  for (let i = 0; i < 55; i++)
    tree(west - 16 + rng() * (outer - west + 36), north - 44 - rng() * 21, 6 + rng() * 7)
  for (let i = 0; i < 21; i++) tree(west - 5 + i * 12, north - 10 - rng() * 6, 5 + rng() * 5)
  const pond = mesh(scene, new T.CircleGeometry(1, 72), water(hills, clock), -34, -0.018, north - 34)
  pond.scale.set(71, 12, 1)
  pond.rotation.x = -PI / 2
  for (let x = -69; x < 70; x += 4) obstacle(x - 34, north - 34, 4, 24 * Math.sqrt(1 - (x / 71) ** 2), 0.1)
  block(0xc7b396, -26, -0.032, north - 19, 286, 0.028, 2.4)
  function sign(x, z, name, rot) {
    pole(x, z, 2.64, 0.074)
    const c = document.createElement('canvas')
    c.width = 512
    c.height = 96
    const ctx = c.getContext('2d')
    ctx.fillStyle = '#1a655b'
    ctx.fillRect(0, 0, 512, 96)
    ctx.strokeStyle = '#fff'
    ctx.lineWidth = 6
    ctx.strokeRect(6, 6, 500, 84)
    ctx.font = 'bold 53px Arial'
    ctx.fillStyle = 'white'
    ctx.textAlign = 'center'
    ctx.fillText(name, 256, 66, 468)
    const tex = new T.CanvasTexture(c)
    tex.colorSpace = T.SRGBColorSpace
    const m = new T.MeshLambertMaterial({ map: tex }),
      g = new T.PlaneGeometry(1.68, 0.315)
    for (const s of [-1, 1]) {
      const o = mesh(scene, g, m, x, 2.45, z)
      o.rotation.y = rot + (s > 0 ? 0 : PI)
      o.translateZ(0.047)
    }
  }
  for (const [x, label] of avenues) {
    for (const [z, name] of streets.slice(0, 2)) {
      const s = z === north ? 1 : -1
      // Mark the stopping line on the left side of each approach.
      block(0xeee9d5, x - s * 2.36, 0.008, z + s * 5.52, 4.16, 0.006, 0.235)
      for (const side of [-1, 1]) block(0xd5d1c0, x + side * 0.051, 0.008, z + s * 10.25, 0.071, 0.006, 9.61)
      sign(x - 5.4, z + s * 5.5, label, PI / 2)
      sign(x + 5.4, z + s * 5.5, name, 0)
    }
    for (let z = north + 25; z < south - 10; z += 48) {
      pole(x + 5.44, z, 6.2, 0.12)
      block(0x555b60, x + 4.91, 6.18, z, 1.18, 0.088, 0.09)
      block(0xe2d8b3, x + 4.35, 6.12, z, 0.61, 0.13, 0.22)
    }
  }
  // Set the path among limestone boulders and native plantings.
  for (let i = 0; i < 95; i++) {
    const t = PI * decor(),
      x = -34 + cos(t) * 71,
      z = north - 34 + sin(t) * 12
    const r = 0.12 + decor() * 0.49
    instance(stone, flat, i % 2 ? 0xb6a586 : 0x938574, x, 0.02, z, r * 1.53, r * 0.74, r, PI * decor())
  }
  // Reeds around the waterline, and timber seats along the shared path.
  for (let i = 0; i < 76; i++) {
    const a = botanical() * PI * 2
    leaves(-34 + cos(a) * 71, -0.04, north - 34 + sin(a) * 12, 0.65 + botanical() * 0.65, 1)
  }
  for (let x = -106; x <= 49; x += 31) {
    for (const v of [-0.78, 0.78]) block(0x3f504d, x + v, 0.19, north - 20.8, 0.085, 0.49, 0.47)
    for (let j = -1; j <= 1; j++) block(0x9b6941, x, 0.455, north - 20.8 + j * 0.17, 2.16, 0.076, 0.152)
    for (let j = 0; j < 2; j++) block(0x845d39, x, 0.676 + 0.176 * j, north - 21.05, 2.16, 0.146, 0.07)
  }
  // Boundary fences enclose the playable neighbourhood behind the roadside verges.
  for (const x of [bounds[0], bounds[2]])
    for (const z of [north, south, end]) block(0xf2e2c4, x, 0.46, z, 0.19, 0.92, 10)
  const tint = new T.Color()
  for (const { geo, mat, items } of batches.values()) {
    const o = new T.InstancedMesh(geo, mat, items.length)
    items.forEach((p, i) => {
      o.setMatrixAt(i, p.matrix)
      o.setColorAt(i, tint.setHex(p.color))
      if (p.role) {
        p.batch = o
        p.slot = i
      }
    })
    // Reserve space for leaning crowns and displaced debris without
    // rescanning every instance after a single collision.
    o.computeBoundingSphere()
    o.boundingSphere.radius += 14
    o.castShadow = o.receiveShadow = mat !== soft
    scene.add(o)
  }
  const shape = new T.Shape()
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 0.287 : 0.585,
      a = (i * PI) / 5
    shape[i ? 'lineTo' : 'moveTo'](r * sin(a), r * cos(a))
  }
  const star = new T.ExtrudeGeometry(shape, {
    depth: 0.09,
    bevelEnabled: true,
    bevelThickness: 0.043,
    bevelSize: 0.036,
    bevelSegments: 3,
  })
  const starMat = new T.MeshStandardMaterial({
    color: 0xffcc13,
    emissive: 0xca7200,
    emissiveIntensity: 0.68,
    metalness: 0.3,
  })
  const stars = targets.map(([x, z]) => mesh(scene, star, starMat, x, 1.24, z))
  return { stars, obstacles, blocks, damage, wildlife: swans(scene, north - 34) }
}
