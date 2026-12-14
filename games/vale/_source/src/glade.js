import * as T from 'three'
import { places, floor, near, cove } from './land.js'

// Sunlight falls through breaks in the canopy. These tapered translucent
// strips use depth testing against the world and fade near the camera.
function sunbeams(time) {
  const g = new T.BufferGeometry(),
    pos = [],
    uv = [],
    idx = []
  for (const [x, z, width] of [
    [-13, -14, 4.2],
    [-9, -9, 2.3],
    [-6, -6, 1.1],
    [-3, -4, 3.7],
    [2, -11, 5.5],
    [7, 1, 2.7],
    [9, -4, 1.4],
    [11, 6, 4.8],
  ]) {
    const start = pos.length / 3
    for (const t of [0, 1])
      for (const side of [-1, 1]) {
        pos.push(
          x + 9 * t + width * side * (1 - 0.43 * t),
          -0.28 + 15 * t,
          z - 9 * t + side * width * 0.28,
        )
        uv.push((side + 1) * 0.5, t)
      }
    idx.push(start, start + 1, start + 2, start + 1, start + 3, start + 2)
  }
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
    blending: T.AdditiveBlending,
    uniforms: { seconds: time },
    vertexShader: `
    varying vec3 st;
    void main(){
      vec4 p=modelViewMatrix*vec4(position,1.);
      st=vec3(uv,-p.z);
      gl_Position=projectionMatrix*p;
    }`,
    fragmentShader: `
    varying vec3 st;
    uniform float seconds;
    void main(){
      float fade=smoothstep(1.,5.,st.z)*(1.-smoothstep(22.,46.,st.z));
      float u=st.x+.021*sin(1.2*seconds+st.y);
      float bar=1.-smoothstep(.03,.48,abs(u-.46));
      bar+=.47*(1.-smoothstep(.01,.084,abs(u-.76)));
      bar*=.76+.13*sin(u*27.+seconds*.5)+.09*sin(62.*u);
      fade*=smoothstep(0.,.29,st.y)*(1.-smoothstep(.59,1.,st.y));
      gl_FragColor=vec4(1.,.77,.37,.19*bar*fade);
    }`,
  })
  return new T.Mesh(g, mat)
}

// Both lobes of each wing hinge at the body. A single draw covers the
// glade, with different wingbeats and flight paths at each flower bed.
function butterflies(time) {
  const g = new T.BufferGeometry(),
    pos = [],
    tints = [],
    anchors = []
  function tri(anchor, color, ...points) {
    const tint = new T.Color(color)
    for (const pt of points) {
      pos.push(...pt)
      tints.push(tint.r, tint.g, tint.b)
      anchors.push(...anchor)
    }
  }
  const beds = [
    [-6, 1.35, 2],
    [-5, 2, 2.7],
    [5, 1.2, 3],
    [6, 2.1, 1],
    [3.2, 1.1, 6.5],
    [-3.3, 1.3, 7.6],
    [-1.6, 1.7, -6],
    [2.4, 1.8, -6.8],
    [7, 1.17, -4],
    [5, 1.59, 7.1],
  ]
  beds.forEach(([x, y, z], i) => {
    const anchor = [x, y, z, i * 1.27]
    for (const s of [-1, 1])
      for (const half of [-1, 1]) {
        const edge = half === 1 ? 0.139 : 0.105
        const wing = [
          [0.003, 0],
          [edge * 0.67, -0.013],
          [edge, 0.045],
          [edge * 0.94, 0.088],
          [edge * 0.73, 0.102],
          [0.004, 0.043],
        ]
        const middle = [s * edge * 0.53, 0, half * 0.034]
        const color = i % 3 === 1 ? 0xff8b21 : 0x1da8ff
        for (let k = 0; k < wing.length; k++) {
          const [a, b] = wing[k],
            [c, d] = wing[(k + 1) % wing.length]
          const p = [s * a, 0, half * b],
            q = [s * c, 0, half * d]
          const inset = (v) => v.map((n, j) => n * 0.72 + middle[j] * 0.28)
          const l = inset(p),
            r = inset(q)
          tri(anchor, k === 2 ? 0x14233d : 0x121323, p, q, l)
          tri(anchor, k === 3 ? 0xffefbe : 0x101930, l, q, r)
          tri(anchor, k === 1 ? (i % 3 === 1 ? 0xffdc57 : 0x79faff) : color, l, r, middle)
        }
      }
  })
  for (const [name, data, n] of [
    ['position', pos, 3],
    ['color', tints, 3],
    ['anchor', anchors, 4],
  ])
    g.setAttribute(name, new T.Float32BufferAttribute(data, n))
  g.boundingSphere = new T.Sphere(new T.Vector3(), 16)
  const mat = new T.ShaderMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    uniforms: { seconds: time },
    vertexShader: `
  attribute vec4 anchor;
  uniform float seconds;
  varying vec3 shade;
  void main(){
   float t=seconds+anchor.w;
   float f=sin(18.*t+2.*sin(4.*t));
   float angle=.36+f*.9;
   vec3 p=vec3(position.x*cos(angle),abs(position.x)*sin(angle),position.z);
   p.xz=mat2(cos(t),sin(t),-sin(t),cos(t))*p.xz;
   p+=anchor.xyz+vec3(1.21*cos(t),.31*sin(2.27*t)+.083*cos(t*5.),.93*sin(t));
   shade=color*(.93+.26*f);
   gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  }`,
    fragmentShader: `
  varying vec3 shade;
  void main(){
   gl_FragColor=vec4(shade,1.);
   #include <colorspace_fragment>
  }`,
  })
  return new T.Mesh(g, mat)
}

export function glade(scene, time) {
  const rays = sunbeams(time),
    wings = butterflies(time)
  scene.add(rays, wings)
  return (player, tier) => {
    const c = places.find((p) => near(player, p) < 31)
    wings.visible = !!c && tier > 0
    rays.visible = !!c && c !== cove && tier > 1
    if (c) {
      wings.position.set(c.x, floor(c.x, c.z), c.z)
      rays.position.copy(wings.position)
    }
  }
}
