import * as T from 'three'

// A small, repeatable lattice. Mipmaps soften the finest strands as their
// projected size falls below a pixel, especially in the reflection probes.
function cloudNoise() {
  const data = new Uint8Array(128 * 128)
  let seed = 178271
  for (let i = 0; i < data.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    data[i] = seed >>> 24
  }
  const tex = new T.DataTexture(data, 128, 128, T.RedFormat)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.magFilter = T.LinearFilter
  tex.minFilter = T.LinearMipmapLinearFilter
  tex.generateMipmaps = true
  tex.needsUpdate = true
  return tex
}

export function skyDome(scene) {
  const horizon = new T.Color(),
    sun = new T.Vector3()
  const uniforms = {
    horizon: { value: horizon },
    solar: { value: sun },
    warmth: { value: 0 },
    daylight: { value: 1 },
    field: { value: cloudNoise() },
  }
  const material = new T.ShaderMaterial({
    uniforms,
    side: T.BackSide,
    depthWrite: false,
    vertexShader: `
      varying vec3 direction;
      void main(){
        // No translational parallax. Put the sky at the far depth of each
        // camera, including the shorter range of the room's cube camera.
        direction=position;
        gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*position,1.)).xyww;
      }
    `,
    fragmentShader: `
      uniform vec3 horizon,solar;
      uniform float warmth,daylight;
      uniform sampler2D field;
      varying vec3 direction;
      float grain(vec2 p){
        return texture2D(field,p/128.).r-.5;
      }
      // Rotate between octaves to break up the lattice axes.
      const mat2 spin=mat2(1.62,1.25,-1.25,1.62);
      float density(vec2 p){
        float n=grain(p);
        p=spin*p; n+=.65*grain(p);
        p=spin*p; n+=.42*grain(p);
        p=spin*p; n+=.27*grain(p);
        p=spin*p; n+=.17*grain(p);
        p=spin*p; n+=.11*grain(p);
        p=spin*p; n+=.07*grain(p);
        return n;
      }
      void main(){
        vec3 ray=normalize(direction);
        float h=max(0.,ray.y);
        float facing=max(0.,dot(ray,solar));
        float sunward=pow(facing,5.);
        float glow=warmth*(.22+.78*sunward);
        vec3 high=mix(vec3(.005,.012,.04),vec3(.033,.167,.54),daylight);
        vec3 low=mix(vec3(.019,.032,.078),vec3(.14,.555,1.36),daylight);
        low=mix(low,vec3(.68,.30,.21),glow*.72);
        vec3 sky=mix(high,low,exp(-2.1*h));
        sky=mix(sky,horizon,exp(-16.*h));
        sky+=vec3(1.,.39,.095)*glow*exp(-6.*h);
        sky+=vec3(.135,.157,.16)*sunward*daylight;

        // Intersect two wind-stretched layers. A finite distance cap near
        // the ocean horizon keeps the lower layer from collapsing to lines.
        vec2 p=ray.xz/(h+.105);
        vec2 q=p*vec2(2.35,2.65)+vec2(7.6,21.4);
        vec2 warp=vec2(grain(q*.6),grain(q*.6+8.));
        q+=.65*warp;
        float cloud=density(q);
        float cover=smoothstep(.125,.55,cloud)*smoothstep(.013,.14,h);
        float veil=density(p*vec2(1.04,2.93)+vec2(29.,4.)+warp*.48);
        float silk=.28*smoothstep(.12,.78,veil)*smoothstep(.035,.19,h);

        // Sample toward the light for illuminated edges and cooler bases.
        float shade=density(q+.22*solar.xz);
        float lit=smoothstep(-.37,.48,cloud-shade+.33*solar.y);
        vec3 base=mix(vec3(.047,.061,.102),vec3(.665,.875,1.16),daylight);
        vec3 rim=mix(vec3(.08,.096,.145),vec3(2.32,2.23,2.09),daylight);
        base=mix(base,vec3(.43,.245,.28),warmth*.77);
        rim+=vec3(1.8,.58,.08)*warmth*(.36+.64*sunward);
        sky=mix(sky,rim,silk);
        sky=mix(sky,mix(base,rim,lit),cover*.95);

        float visible=smoothstep(-.018,.006,solar.y)*(1.-.82*cover);
        vec3 direct=mix(vec3(1.,.92,.79),vec3(1.,.415,.108),warmth);
        float halo=.52*pow(facing,55.)+1.9*pow(facing,1250.);
        float disk=smoothstep(.999981,.999995,facing);
        sky+=direct*visible*(halo+disk*14.);
        gl_FragColor=vec4(sky,1.);
        #include <colorspace_fragment>
      }
    `,
  })
  const mesh = new T.Mesh(new T.SphereGeometry(1, 16, 8), material)
  mesh.frustumCulled = false
  // Only shade the gaps left by opaque geometry, before drawing glass.
  mesh.renderOrder = 100
  scene.add(mesh)
  const mist = new T.Fog(0xd5e2e7, 900, 4000)
  const blue = new T.Color(0x293655),
    day = new T.Color(0xe6f1f5),
    warm = new T.Color(0xfbb884)
  return function update(pos, dusk, gold, walk, site) {
    mesh.visible = walk
    sun.set(pos.x, pos.y, pos.z)
    if (walk) {
      const light = 1 - dusk
      const sunset = gold * T.MathUtils.smoothstep(pos.y, -0.17, -0.015)
      uniforms.daylight.value = light * light
      uniforms.warmth.value = sunset
      horizon.lerpColors(blue, day, light).lerp(warm, sunset * 0.69)
    } else horizon.lerpColors(day, blue, dusk).lerp(warm, gold * 0.57)
    mist.color.copy(horizon)
    // Keep the material program identical across modes. Push the haze
    // past the far clip plane in the apartment overview.
    mist.near = site ? 5700 : walk ? 1230 : 12000
    mist.far = site ? 9450 : walk ? 4440 : 15000
    scene.fog = mist
    if (site) scene.background.copy(mist.color)
  }
}
