import { imageFor } from './assets.js'
import * as T from 'three'

// Unpack the four quadrants once, so each can wrap and mip independently.
const tiles = []
function tile(n) {
  if (tiles[n]) return tiles[n]
  const c = document.createElement('canvas')
  c.width = c.height = 620
  const g = c.getContext('2d')
  g.fillStyle = ['#707782', '#323947', '#785332', '#434750'][n]
  g.fillRect(0, 0, 620, 620)
  const tex = new T.CanvasTexture(c)
  tex.colorSpace = T.SRGBColorSpace
  tex.wrapS = tex.wrapT = T.MirroredRepeatWrapping
  tex.anisotropy = 4
  tiles[n] = tex
  return tex
}
let ready = false
export function prepareMaterials() {
  if (ready) return
  const source = imageFor('materials')
  const side = source.width / 2
  for (let n = 0; n < 4; n++) {
    const tex = tile(n)
    tex.image
      .getContext('2d')
      .drawImage(
        source,
        side * (n % 2) + 3,
        side * Math.floor(n / 2) + 3,
        side - 6,
        side - 6,
        0,
        0,
        620,
        620,
      )
    tex.needsUpdate = true
  }
  ready = true
}

export function finish(n, tint = 0xffffff, roughness = 0.74, metalness = 0.04, bump = 0.03) {
  const map = tile(n)
  return new T.MeshStandardMaterial({
    map,
    color: tint,
    bumpMap: map,
    bumpScale: bump,
    metalness,
    roughness,
  })
}
export const weathered = finish(3, 0xafa69e, 0.51, 0.29)
export const planks = finish(2, 0xe5e4e2)
export const asphaltClock = { value: 0 }
export const region = { value: 0 }
export function asphalt() {
  const m = finish(1, 0xcbd2da, 0.42, 0.24, 0.019)
  m.map.repeat.set(5.25, 16.8)
  m.onBeforeCompile = (shader) => {
    shader.uniforms.rainTime = asphaltClock
    shader.uniforms.zone = region
    shader.vertexShader =
      'varying vec3 vYard;\n' +
      shader.vertexShader.replace(
        '#include <worldpos_vertex>',
        '#include <worldpos_vertex>\n vYard=(modelMatrix*vec4(position,1.)).xyz;',
      )
    shader.fragmentShader =
      `
    varying vec3 vYard;
    uniform float rainTime,zone;
    float reflection(vec3 lamp,vec3 ray,float spread) {
      vec3 lightRay=normalize(lamp-vYard);
      return exp(-length((ray-lightRay)*vec3(2.,.47,2.))*spread);
    }
    ` +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      vec2 uv=vMapUv;
      vec3 v=normalize(cameraPosition-vYard);
      vec2 uneven=texture2D(map,uv*.41).rg;
      float rough=texture2D(map,uv*1.14).g;
      float wet=smoothstep(.068,.135,texture2D(map,uv*.174).g+.35*uneven.r);
      float inside=step(-25.,vYard.z)*step(vYard.z,-10.);
      vec2 ripples=texture2D(map,uv*1.9+vec2(rainTime*.012,0.)).rg;
      vec2 bumps=(uneven-.057)*.68+(ripples-.057)*.45;
      vec3 ray=reflect(-v, normalize(vec3(bumps.x,1.,bumps.y)));
      float fresnel=pow(1.-max(v.y,0.),3.);
      float z=-10.-zone*15.;
      vec3 reflections=vec3(.09,.29,.48)*fresnel*(1.-inside*.66);
      reflections+=vec3(.97,.44,.11)*(reflection(vec3(3.,3.,z+.6),ray,13.)+reflection(vec3(-3.,3.,z+.6),ray,13.));
      reflections+=vec3(1.,.32,.044)*reflection(vec3(mix(3.55,-3.8,inside),1.4,z+8.4),ray,6.)*(1.+.18*sin(13.*rainTime));
      vec3 cellLight=vec3(sign(vYard.x)*2.71,3.8,-17.55);
      reflections+=vec3(.21,.67,.87)*inside*reflection(cellLight,ray,8.);
      reflections+=vec3(1.,.38,.075)*reflection(vec3(sign(vYard.x)*6.85,2.52,5.*floor((vYard.z-3.)/5.)),ray,6.);
      outgoingLight=outgoingLight*(1.-wet*.4)+reflections*(.18+wet*.82)*(.43+min(.42,rough*3.));
      #include <opaque_fragment>
    `,
      )
  }
  return m
}
