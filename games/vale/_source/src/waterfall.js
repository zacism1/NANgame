import * as T from 'three'

// Each cascade is a single bowed sheet with two moving layers of spray.
export function waterfall(scene, time, x, y, z, w, h) {
  const geo = new T.PlaneGeometry(w, h, 10, 12)
  const { position, uv } = geo.attributes
  for (let i = 0; i < position.count; i++) {
    const v = uv.getY(i),
      u = uv.getX(i)
    position.setZ(i, 0.2 * Math.sin(u * 11) + 0.52 * (1 - v * v * v))
  }
  const mat = new T.ShaderMaterial({
    uniforms: { seconds: time },
    transparent: true,
    side: T.DoubleSide,
    depthWrite: false,
    vertexShader: `
    varying vec2 st;
    void main(){
     st=uv;
     gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader: `
   varying vec2 st;
   uniform float seconds;
   float hash(vec2 p){return fract(sin(dot(p,vec2(38.59,57.25)))*4892.03);}
   float noise(vec2 p){
    vec2 f=fract(p),i=floor(p);
    f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
   }
   void main(){
     float v=st.y;
     float u=st.x+.008*sin(19.*v+seconds*8.)+.015*cos(26.*st.x+seconds*2.);
     float t=v+seconds*.87;
     float a=noise(vec2(u*37.,t*4.));
     float b=noise(vec2(u*122.,(t+.18*seconds)*13.));
     float c=noise(vec2(u*19.,seconds*.77));
     float foam=smoothstep(.37,.87,.37*a+.31*b+.32*c)+1.-smoothstep(.01,.23,v);
     float edge=smoothstep(.012,.095,min(u,1.-u));
     vec3 water=mix(vec3(.016,.31,.35),vec3(.18,.75,.79),a);
     gl_FragColor=vec4(mix(water,vec3(.89,1.,.99),min(foam,1.)),edge*min(1.,.31+.65*c+foam));
     #include <colorspace_fragment>
   }`,
  })
  const mesh = new T.Mesh(geo, mat)
  mesh.position.set(x, y + h / 2, z)
  scene.add(mesh)
  return mesh
}
