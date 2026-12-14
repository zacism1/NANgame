import * as T from 'three'
import { loadTex } from './models.js'

// Mirror inside each quadrant, with an inset for linear filtering at the edges.
// Explicit derivatives keep mip selection stable over the folds.
const grain = `
uniform sampler2D surfaces;
uniform sampler2D canopy;
varying vec3 worldPt;
vec3 sampleTile(vec2 p, vec2 offset) {
 vec2 uv = .012 + .476 * abs(fract(.5*p)*2.-1.);
 return textureGrad(surfaces,offset+uv,dFdx(p)*.476,dFdy(p)*.476).rgb;
}
`
let canopy
function detail(material, atlas, body) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.surfaces = { value: atlas }
    shader.uniforms.canopy = { value: canopy }
    shader.vertexShader =
      'varying vec3 worldPt;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
  worldPt=(modelMatrix*vec4(transformed,1.)).xyz;`,
      )
    shader.fragmentShader =
      grain +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `#include <map_fragment>
  ` + body,
      )
  }
  material.customProgramCacheKey = () => body
  return material
}
export function surfaces(tex, props) {
  canopy = loadTex('botany')
  const atlas = loadTex('forest')
  atlas.colorSpace = T.NoColorSpace
  atlas.anisotropy = 2
  const ground = detail(
    new T.MeshLambertMaterial({ map: tex }),
    atlas,
    `
 vec2 at=mat2(.8,.6,-.6,.8)*worldPt.xz;
 at+=.18*sin(at.yx*1.42+sin(at*.66));

 vec3 grass=sampleTile(at*.36,vec2(0.,.5));
 vec2 soilUV=at*.29;
 vec2 fold=abs(fract(soilUV)-.5);
 float blend=smoothstep(.32,.49,max(fold.x,fold.y));
 vec3 soil=mix(sampleTile(soilUV,vec2(.5,.5)),sampleTile(mat2(.7,-.8,.8,.7)*soilUV+.45,vec2(.5,.5)),blend);
 float lightPatch=sin(.52*at.x+cos(.44*at.y))*cos(.61*at.y+sin(.82*at.x));
 float path=smoothstep(.13,.56,diffuseColor.r+.35*(soil.g-.42)+.07*lightPatch);
 vec3 jungle=pow(grass,vec3(1.65))*vec3(.89,1.,.78)*(.5+diffuseColor.g*1.75);
 vec3 dust=pow(soil,vec3(1.8))*vec3(1.36,1.55,1.64);
 diffuseColor.rgb=mix(jungle,dust,path) * (.93+.11*lightPatch);
 vec2 coast=worldPt.xz-vec2(93.,60.);
 float bank=length(coast*vec2(.7,1.))-25.;
 float beach=1.-smoothstep(7.,14.,min(bank,length(worldPt.xz-vec2(80.,97.))-8.)+soil.g*2.);
 vec3 sand=vec3(1.,.73,.38)*(.52+.57*soil.r+.045*lightPatch);
 sand*=mix(vec3(.57,.69,.69),vec3(1.),smoothstep(.1,1.,worldPt.y));
 diffuseColor.rgb=mix(diffuseColor.rgb,sand,beach);
 vec2 leaves=.515+.46*abs(fract(at*.043)*2.-1.);
 float shade=texture2D(canopy,leaves,1.4).a;
 diffuseColor.rgb*=mix(vec3(1.05,1.015,.95),vec3(.58,.72,.81),shade*(.58+.23*lightPatch)*(1.-.78*beach));
 diffuseColor.rgb*=mix(vec3(.42,.61,.55),vec3(1.),smoothstep(-.3,1.1,worldPt.y));
 `,
  )
  detail(
    props,
    atlas,
    `
 vec2 uv=vec2(worldPt.x+worldPt.z*.82,worldPt.y+.35*worldPt.z-.4*worldPt.x);
 float bark=step(diffuseColor.g*1.5,diffuseColor.r);
 vec3 grit=sampleTile(uv*mix(.37,.68,bark),vec2(.5*(1.-bark),0.));
 float luma=dot(grit,vec3(.28,.6,.12));
 diffuseColor.rgb*=clamp(vec3(.28)+1.42*luma+.36*grit,.24,1.52);
 `,
  )
  const time = { value: 0 }
  const water = new T.MeshPhongMaterial({ color: 0x157f82, shininess: 62, specular: 0xc2fafa })
  water.onBeforeCompile = (shader) => {
    shader.uniforms.seconds = time
    shader.fragmentShader =
      'uniform float seconds;\n' +
      shader.fragmentShader.replace(
        '#include <normal_fragment_maps>',
        `
 vec2 pos=(cameraPosition - vViewPosition * mat3(viewMatrix)).xz;
 float a=sin(4.*pos.x+2.4*pos.y+seconds+sin(3.*pos.y+seconds));
 float b=cos(8.*pos.y-2.*seconds+.8*a+sin(3.*pos.x));
 normal=normalize(normal+mat3(viewMatrix)*vec3(.09*a,0.,.13*b));
 float sheen=pow(1.-max(0.,dot(normal,normalize(vViewPosition))),3.);
 diffuseColor.rgb=mix(vec3(.012,.19,.22),vec3(.45,.86,.79),sheen)+.032*(a+b)+.38*smoothstep(1.92,2.,a+b);
 float depth=25.-length((pos-vec2(93.,60.))*vec2(.7,1.));
 if(depth>-.4){
  float line=depth+.18*a+.1*b+.38*sin(seconds*1.75+pos.x*.5);
  float wave=1.-smoothstep(.05,.44,abs(line-1.4-.65*sin(seconds*1.5)));
  diffuseColor.rgb=mix(vec3(.009,.29,.29),vec3(.003,.078,.19),smoothstep(0.,17.,depth))+.015*(a+b)+.76*(1.-smoothstep(.1,.7,line))+.43*wave+.22*sheen;
  diffuseColor.rgb+=.16*pow(max(0.,.5+.5*a*b),9.);
 }
 `,
      )
  }
  return { ground, water, time }
}

// A camera-facing field of rising eddies replaces the solid flame meshes.
export function campfire(time) {
  return new T.ShaderMaterial({
    uniforms: { time },
    transparent: true,
    depthWrite: false,
    vertexShader: `
  varying vec2 st;
  void main(){
   st=uv;
   vec4 center=modelViewMatrix*vec4(0.,0.,0.,1.);
   gl_Position=projectionMatrix*(center+vec4(position.xy,0.,0.));
  }`,
    fragmentShader: `
  uniform float time;
  varying vec2 st;
  float hash(vec2 p){
   vec3 q=fract(p.xyx*.1031);
   q+=dot(q,q.yzx+33.33);
   return fract((q.x+q.y)*q.z);
  }
  float noise(vec2 p){
   vec2 i=floor(p),f=fract(p);
   f=f*f*(3.-2.*f);
   return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
  }
  void main(){
   vec2 p=vec2(st.x*2.-1.,st.y);
   float y=p.y;
   p.x+=.08*sin(10.*y-time*4.)*y;
   vec2 u=vec2(6.*p.x,4.*y-time*3.);
   float turbulence=.54*noise(u)+.31*noise(2.1*u)+.15*noise(4.25*u);
   float hot=1.-length(vec2(p.x*(1.16+y),y*1.41))+.96*(turbulence-.52);
   vec3 col=mix(vec3(1.,.08,.002),vec3(1.,.6,.025),smoothstep(.03,.43,hot));
   col=mix(col,vec3(1.,1.,.59),smoothstep(.42,.85,hot));
   gl_FragColor=vec4(col,smoothstep(.0,.24,hot)*smoothstep(.0,.18,y)*(1.-smoothstep(.81,1.,y)));
   #include <colorspace_fragment>
  }`,
  })
}
