import * as T from 'three'

// Keep the sharp, nearby streets in the paint reflections. The visible sky
// uses a separate panorama so the silhouette of the hills sits at infinity.
export function daylight(scene, hills, mobile) {
  const sun = new T.DirectionalLight(0xffe2b9, 2.84)
  sun.castShadow = true
  sun.shadow.mapSize.setScalar(mobile ? 1024 : 2048)
  Object.assign(sun.shadow.camera, { left: -21, right: 21, top: 21, bottom: -21, near: 1, far: 106 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.normalBias = 0.022
  sun.shadow.bias = -0.00024
  sun.shadow.radius = 1.6
  const fill = new T.DirectionalLight(0xffecdf, 0.85)
  fill.position.set(-0.45, 0.36, 0.92)
  const ambient = new T.HemisphereLight(0xc8e1ff, 0xffddbe, 1.38)
  scene.add(sun, sun.target, fill, ambient)
  scene.fog = new T.FogExp2(0xd1e4ed, 0.00535)
  const direction = new T.Vector3(32, 25, -17)
  const dome = new T.Mesh(
    new T.SphereGeometry(248, 48, 24),
    new T.ShaderMaterial({
      uniforms: { land: { value: hills }, sunDir: { value: direction.clone().normalize() } },
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `varying vec3 dir;
        void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 dir;
        uniform sampler2D land;
        uniform vec3 sunDir;
        void main(){
          vec3 d=normalize(dir);
          // Blend the two ends over an overlap to hide the panorama seam.
          float x=fract(.41+atan(d.z,d.x)*.318309886);
          float h=asin(clamp(d.y,-1.,1.));
          float v=clamp(.034+h*1.01,.005,.995);
          float u=.075+.921*x;
          vec3 col=texture2D(land,vec2(u,v)).rgb;
          if(x>.919)col=mix(col,texture2D(land,vec2(u-.921,v)).rgb,smoothstep(.919,1.,x));
          col=mix(col,vec3(.014,.085,.314),smoothstep(.79,1.14,h));
          float s=max(dot(d,sunDir),0.);
          col+=vec3(.39,.25,.12)*pow(s,13.)+vec3(1.,.84,.58)*pow(s,340.)+vec3(5.)*smoothstep(.99986,.99997,s);
          gl_FragColor=vec4(col,1.);
          #include <colorspace_fragment>
        }`,
    }),
  )
  scene.add(dome)
  // Anchor the light to whole shadow texels to prevent crawling roof edges
  // while the camera moves at walking speed.
  const forward = direction.clone().normalize()
  const right = new T.Vector3().crossVectors(new T.Vector3(0, 1, 0), forward).normalize()
  const up = new T.Vector3().crossVectors(forward, right)
  const step = 42 / sun.shadow.mapSize.x
  return (camera, x, z) => {
    dome.position.copy(camera.position)
    const p = sun.target.position.set(x, 0, z)
    for (const axis of [right, up]) {
      const a = p.dot(axis)
      p.addScaledVector(axis, Math.round(a / step) * step - a)
    }
    sun.position.copy(p).add(direction)
  }
}

export function water(hills, clock) {
  // Two crossing ripple trains disturb the distant reflection, with a
  // shallower sediment band where the bed meets the reeds.
  return new T.ShaderMaterial({
    uniforms: { land: { value: hills }, clock },
    vertexShader: `varying vec3 point;
      varying vec2 local;
      void main(){
        point=(modelMatrix*vec4(position,1.)).xyz;
        local=position.xy;
        gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
      }`,
    fragmentShader: `varying vec3 point;
      varying vec2 local;
      uniform float clock;
      uniform sampler2D land;
      void main(){
        vec3 dir=normalize(cameraPosition-point);
        vec2 p=point.xz;
        float a=sin(p.x*2.2+p.y*8.2+clock*1.4+cos(p.x*1.53-clock*.71));
        float b=sin(p.x*.87-p.y*14.-clock*2.34+cos(p.y*3.+clock*.68));
        vec3 n=normalize(vec3(.032*a+.023*b,1.,.042*b-.036*a));
        vec3 r=reflect(-dir,n);
        float uv=.5+atan(r.z,r.x)*.158;
        vec3 reflection=texture2D(land,vec2(uv,.052+max(0.,r.y)*.68)).rgb;
        vec3 bed=mix(vec3(.027,.18,.164),vec3(.24,.246,.135),smoothstep(.81,1.,length(local)));
        float f=pow(1.-clamp(dot(n,dir),0.,1.),3.);
        vec3 col=mix(bed,reflection, .23+.49*f);
        col+=vec3(1.,.86,.64)*pow(max(dot(r,normalize(vec3(32.,25.,-17.))),0.),390.);
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`,
  })
}
