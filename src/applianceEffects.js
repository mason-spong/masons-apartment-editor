// Camera-independent effects in local inches. Exclude overlays from picking,
// light transport and the dimensioned GLB export, just like contact shadows.
import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

function overlay(parent, geo, material, x, y, z) {
  const mesh = new T.Mesh(geo, material)
  mesh.userData.soft = true
  mesh.position.set(x, y, z)
  mesh.visible = false
  parent.add(mesh)
  return mesh
}
function film(parent, geo, at, body, vertex = '', additive = false, wet = false) {
  const material = new T.ShaderMaterial({
    uniforms: { time: { value: 0 }, power: { value: 0 }, sun: { value: 1 } },
    blending: additive ? T.AdditiveBlending : T.NormalBlending,
    depthWrite: false,
    transparent: true,
    side: T.DoubleSide,
    forceSinglePass: true,
    vertexShader: `
      varying vec2 v; varying vec3 here,eye;
      #ifdef BATH_REFLECTION
        uniform mat4 textureMatrix; varying vec4 reflected;
      #endif
      uniform float time,power;
      ${wet ? 'varying vec3 axis; uniform vec4 flow;' : ''}
      void main(){
        v=uv;
        vec3 p=position;
        ${wet ? 'axis=mat3(modelMatrix)*normal;' : ''}
        ${vertex}
        here=p;
        #ifdef BATH_REFLECTION
          reflected=textureMatrix*vec4(p,1.);
        #endif
        vec4 world=modelMatrix*vec4(p,1.);
        eye=cameraPosition-world.xyz;
        gl_Position=projectionMatrix*viewMatrix*world;
      }`,
    fragmentShader: `
      varying vec2 v; varying vec3 here,eye;
      #ifdef BATH_REFLECTION
        varying vec4 reflected; uniform sampler2D tDiffuse; uniform float planar;
      #endif
      uniform float time,power,sun;
      ${wet ? optics : ''}
      void main(){
        ${body}
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  const mesh = overlay(parent, geo, material, ...at)
  if (wet) {
    const u = material.uniforms
    u.flow = { value: new T.Vector4() }
    u.room = { value: null }
    u.swell = { value: waves() }
    mesh.onBeforeRender = (_, scene) => {
      u.room.value = scene.environment
      u.sun.value = document.body.classList.contains('evening') ? 0.32 : 1
    }
  }
  mesh.light = (time, power) => {
    mesh.visible = power > 0.001
    const u = material.uniforms
    u.time.value = time
    u.power.value = power
    u.sun.value = document.body.classList.contains('evening') ? 0.32 : 1
  }
  return mesh
}

// Blue cone and cyan inner front per cast-iron port. The small outward
// flare at the base gives way to rising, independently fluttering tips.
export function burner(parent, x, z) {
  const at = [x, 35.94, z]
  const ring = film(
    parent,
    new T.CylinderGeometry(3.05, 2.51, 1.44, 192, 8, true),
    at,
    `
    float angle = v.x*201.06193;
    float wind = .11*sin(time*16.+angle*0.375)+.08*sin(time*31.-angle*.1875);
    float y=v.y/(.91+wind);
    float d=abs(fract(v.x*32.+wind*v.y)-.5);
    float cone=1.-smoothstep(.08,.52,d+y*.31);
    float hot=(1.-smoothstep(.47,.99,y))*cone;
    float band=(1.-smoothstep(.04,.31,v.y))*.38;
    vec3 gas=mix(vec3(.06,2.15,4.9),vec3(.25,.29,2.8),smoothstep(.02,.54,y));
    gl_FragColor=vec4(gas,(hot+band)*power);
  `,
    `
    p.y=(p.y+.72)*power+.08*sin(time*23.+uv.x*18.8496)*uv.y;
    p.xz*=1.+.036*sin(4.*uv.y);
  `,
    true,
  )
  const spill = film(
    parent,
    new T.PlaneGeometry(10, 10),
    [x, 35.64, z],
    `
    float d=abs(length(v-.5)-.26);
    gl_FragColor=vec4(.08,.41,1.6,exp(-d*23.)*.54*power);
  `,
    '',
    true,
  )
  spill.rotation.x = -Math.PI / 2
  return (time, power) => {
    ring.light(time, power)
    spill.light(time, power)
  }
}

// The light stays in the cavity. Move it with the appliance, never the hinge.
export function ovenGlow(root) {
  const { lamp, bulb } = root.lamp
  const point = new T.Vector3()
  return power => {
    if (power) root.localToWorld(point.fromArray(bulb))
    lamp.set(point.x, point.y, point.z, power)
  }
}

const segments = [
  'abcdef',
  'bc',
  'abdeg',
  'abcdg',
  'bcfg',
  'acdfg',
  'acdefg',
  'abc',
  'abcdefg',
  'abcdfg',
]
export function display(parent, micro) {
  const canvas = document.createElement('canvas')
  canvas.width = 384
  canvas.height = 128
  const ctx = canvas.getContext('2d')
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  const mesh = overlay(
    parent,
    new T.PlaneGeometry(micro ? 4.18 : 5.1, micro ? 1.39 : 1.7),
    new T.MeshBasicMaterial({ map, toneMapped: false }),
    ...(micro ? [11.94, 66.94, 15.225] : [0, 42.64, 5.76]),
  )
  mesh.visible = true
  let previous
  return (text, hot) => {
    const key = text + hot
    if (previous === key) return false
    previous = key
    ctx.fillStyle = '#101918'
    ctx.fillRect(0, 0, 384, 128)
    const color = hot ? '#ffc374' : '#82ffd4'
    ctx.lineCap = 'round'
    ctx.lineWidth = 8
    ctx.shadowColor = color
    let x = (384 - [...text].reduce((n, c) => n + (c === ':' ? 30 : 76), 0)) / 2
    for (const char of text) {
      if (char === ':') {
        ctx.fillStyle = color
        for (const y of [46, 82]) ctx.fillRect(x + 9, y - 5, 10, 10)
        x += 30
        continue
      }
      let i = 0
      for (const [a, b, c, d] of [
        [11, 19, 61, 19],
        [67, 26, 67, 57],
        [67, 71, 67, 102],
        [11, 109, 61, 109],
        [5, 71, 5, 102],
        [5, 26, 5, 57],
        [11, 64, 61, 64],
      ]) {
        const on = (segments[+char] || '').includes('abcdefg'[i++])
        ctx.strokeStyle = on ? color : '#1c2726'
        ctx.shadowBlur = on ? 8 : 0
        ctx.beginPath()
        ctx.moveTo(x + a, b)
        ctx.lineTo(x + c, d)
        ctx.stroke()
      }
      x += 76
    }
    map.needsUpdate = true
    return true
  }
}

// Two seamless bands of capillary slopes. The mip chain averages fine
// highlights at walking distance. All fixtures share one 128px texture.
let slopes
function waves() {
  if (slopes) return slopes
  const n = 128,
    data = new Float32Array(n * n * 4)
  const sine = Array.from({ length: n }, (_, i) => Math.sin((i * 2 * Math.PI) / n))
  for (let i = 0; i < 42; i++) {
    const k = 3 + ((i * 17) % 21),
      a = i * 2.4
    const x = Math.round(k * Math.cos(a)),
      y = Math.round(k * Math.sin(a))
    for (let j = 0; j < n * n; j++) {
      const d = 4 * j + 2 * (i % 2)
      const s = (sine[(x * (j % n) + y * (j >> 7) + i * i) & 127] * 43) / (k * Math.sqrt(k))
      data[d] += s * x
      data[d + 1] += s * y
    }
  }
  slopes = new T.DataTexture(
    Uint8Array.from(data, (v) => T.MathUtils.clamp(128 + v, 0, 255)),
    n,
    n,
  )
  slopes.wrapS = slopes.wrapT = T.RepeatWrapping
  slopes.generateMipmaps = true
  slopes.minFilter = T.LinearMipmapLinearFilter
  slopes.magFilter = T.LinearFilter
  slopes.needsUpdate = true
  return slopes
}

// Use the same prefiltered room lighting as the chrome. Preserve the
// narrow, bright reflections where a crest turns towards a light.
const optics = /* glsl */ `
  uniform vec4 flow;
  uniform sampler2D swell,room;
  varying vec3 axis;
  #define ENVMAP_TYPE_CUBE_UV
  #define CUBEUV_MAX_MIP (log2(float(textureSize(room,0).y)) - 2.)
  #define CUBEUV_TEXEL_WIDTH (1./float(textureSize(room,0).x))
  #define CUBEUV_TEXEL_HEIGHT (1./float(textureSize(room,0).y))
  #include <cube_uv_reflection_fragment>
  vec3 sky(vec3 r){
    return min(vec3(6.),textureCubeUV(room,r,.074).rgb)*vec3(.83,.95,1.);
  }
  vec2 ripples(vec2 q) {
    vec2 a=texture2D(swell, q*.025 + vec2(.041,.026)*time).rg-.5;
    vec2 b=texture2D(swell, q.yx*.061-vec2(.048,.051)*time+.021*a).ba-.5;
    return a+.52*b;
  }
  float sq(float x){return x*x;}
  float schlick(float c){return .026+.974*pow(1.-clamp(c,0.,1.),5.);}
`

function liquid(parent, geo, at, body, vertex = '') {
  return film(parent, geo, at, body, vertex, false, true)
}

// Ballistic beads bounce from the contact patch. The shower also throws
// a fine mist. All motion is in the vertex shader, one draw per fixture.
function splash(parent, at, shower, bath) {
  const geo = new T.InstancedBufferGeometry()
  const plane = new T.PlaneGeometry()
  geo.index = plane.index
  geo.attributes = plane.attributes
  geo.instanceCount = shower ? 1024 : bath ? 86 : 36
  const drops = liquid(
    parent,
    geo,
    at,
    `
    float d=length(v);
    float mist=smoothstep(.35,.55,axis.z);
    float opacity=mix(.74*(1.-smoothstep(.53,1.,d)),.049*exp(-4.*d*d),mist);
    float pearl=exp(-7.*dot(v-vec2(.13,.45),v-vec2(.13,.45)));
    vec3 c=mix(vec3(.052,.145,.19)+vec3(2.,2.3,2.5)*pearl+smoothstep(.45,.78,d)*.46,
               vec3(.8,.94,1.),mist);
    gl_FragColor=vec4(c*sun,opacity*power*axis.x);
  `,
    `
    float id=float(gl_InstanceID)+1.;
    vec3 rnd=fract(id*vec3(.72161,.3879,.5611));
    float mist=${shower ? 'step(216.,id)' : '0.'};
    float t=fract(time*mix(3.7+rnd.x*2.6,.64+.43*rnd.x,mist)+rnd.z);
    float a=6.283*rnd.y;
    vec2 rad=vec2(cos(a),sin(a));
    float size=mix(.024+.057*rnd.z,2.+rnd.z*4.,mist);
    vec3 c=vec3(0.);
    c.xz=rad*(.22+(1.+rnd.x*2.)*t)*${bath ? '1.59' : '.88'};
    ${shower ? 'c.xz+=rad*vec2(7.3,9.3)*sqrt(rnd.z);' : ''}
    c.y=mix(4.*t*(1.-t)*(.19+1.34*rnd.x*rnd.x),t*(3.+7.*rnd.z),mist);
    vec2 quad=uv*2.-1.;
    vec2 span=quad*size*vec2(1.,1.+.51*abs(t-.5));
    ${
      shower
        ? `
      if(id>256.){
        // Slender beads shear away from the main jets under gravity.
        float j=mod(id,24.);
        float r=j<8.?.72:1.44;
        float angle=j*3.14159/(j<8.?4.:8.);
        vec2 port=vec2(sin(angle),cos(angle))*r;
        t=fract(time*(1.79+.29*rnd.x)+rnd.z);
        mist=0.;
        c.x=port.x*(1.+t*4.35);
        c.y=flow.z*(1.-t*(.315+.685*t))+.764*port.y*(1.-t);
        c.z=port.y*(.645+5.86*t)+25.*(t-1.);
        c.xz+=(rnd.xy-.5)*t*vec2(4.1,5.1);
        vec3 velocity=vec3(port.x*4.35,-flow.z*(.315+1.37*t),25.+port.y*5.86);
        vec2 dir=(mat3(viewMatrix)*mat3(modelMatrix)*velocity).xy;
        dir=dir/max(.01,length(dir));
        span=dir*quad.y*(.16+.71*rnd.z)+vec2(-dir.y,dir.x)*quad.x*(.026+.043*rnd.y);
      }
    `
        : ''
    }
    c+=vec3(span,0.)*mat3(viewMatrix)*mat3(modelMatrix);
    p=c;
    v=quad;
    axis=vec3(sin(t*3.14159),0.,mist);
  `,
  )
  geo.boundingSphere = new T.Sphere(
    new T.Vector3(0, shower ? 31 : 1, shower ? -12 : 0),
    shower ? 51 : 6,
  )
  drops.renderOrder = 4
  return drops
}

// The vanity splash follows the porcelain lathe profile, including the
// offset from spout to waste. A flat decal disappears into the sloped bowl.
function contact(parent, at, shower, bath) {
  const vanity = parent.name === 'Vanity & basin'
  const guest = parent.userData.room === 'Bath'
  const width = shower ? 23 : bath ? 10 : 9
  const geo = new T.PlaneGeometry(width, shower ? 28 : width, vanity ? 28 : 1, vanity ? 28 : 1)
  if (vanity) {
    geo.translate(0, -1.8, 0)
    const pos = geo.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i) / (guest ? 1.32 : 1)
      const z = ((pos.getY(i) + (guest ? 5.21 : 3.16)) * 8.25) / (guest ? 8.15 : 6.3)
      const r = Math.hypot(x, z)
      const h =
        r < 2
          ? 0.03 * r
          : r < 4.8
            ? 0.06 + ((r - 2) * 0.54) / 2.8
            : r < 6.6
              ? 0.6 + (r - 4.8) * 0.5
              : 1.5 + ((r - 6.6) * 1.7) / 1.1
      pos.setZ(i, h + (guest ? 29.37 : 29.1) - at[1])
    }
    geo.computeVertexNormals()
  }
  const patch = liquid(
    parent,
    geo,
    at,
    `
    vec2 p=${vanity ? 'here.xy/4.5' : '(v-.5)*2.'};
    vec2 noise=ripples(here.xy*2.3);
    float r=length(p+.075*noise);
    float edge=1.-smoothstep(.57,1.,r);
    ${
      vanity
        ? `
      // A short splash uphill, a thinning film running down to the drain.
      vec2 run=vec2(p.x*(1.22-.44*p.y),p.y*(p.y>0.?2.52:.74));
      edge=1.-smoothstep(.36,1.,length(run+.086*noise));
    `
        : ''
    }
    float rings=sin(${shower ? '61.' : '28.'}*r-time*15.+noise.x*2.);
    vec2 slope=.52*noise+${shower ? '.018' : '.118'}*rings*p/max(.1,r);
    vec3 n=normalize(axis+vec3(slope.x,0.,-slope.y));
    vec3 ray=reflect(-normalize(eye),n);
    float f=schlick(dot(n,normalize(eye)));
    float froth=exp(-r*r*${shower ? '4.' : '55.'})*(.76+.5*noise.y);
    vec3 wet=vec3(.068,.172,.208)+sky(ray)*(.19+f)+.061*rings;
    gl_FragColor=vec4(mix(wet,vec3(1.,1.2,1.32),froth)*sun,
      power*edge*clamp(.39+.42*froth+.13*rings+noise.x*.29,0.,1.));
  `,
  )
  patch.rotation.x = -Math.PI / 2
  patch.renderOrder = 2
  return patch
}

export function water(parent, at, height, kind = 'sink') {
  const shower = kind === 'shower',
    bath = kind === 'bath'
  const reach = shower ? 25 : bath ? 1.6 : 0
  const width = shower ? 0.067 : bath ? 0.79 : 0.34
  const paths = []
  for (let i = 0; i < (shower ? 24 : 1); i++) {
    // Match both rings of eight and sixteen ports on the tilted shower face.
    const angle = (i * Math.PI) / (i < 8 ? 4 : 8)
    const radius = !shower ? 0 : i < 8 ? 0.72 : 1.44
    const dx = radius * Math.sin(angle),
      dy = radius * Math.cos(angle)
    const points = []
    for (let k = 0; k <= 16; k++) {
      const t = k / 16
      points.push(
        new T.Vector3(
          dx * (1 + t * 4.35),
          0.764 * dy * (1 - t) - height * t * (0.315 + 0.685 * t),
          0.645 * dy + (reach + dy * 5.86) * t,
        ),
      )
    }
    const geo = new T.TubeGeometry(
      new T.CatmullRomCurve3(points),
      shower ? 24 : 48,
      width,
      shower ? 5 : 18,
    )
    const uv = geo.attributes.uv
    // UV.y packs the jet index and azimuth. Keep the duplicate seam
    // vertex in its own jet so both edges receive the same displacement.
    for (let j = 0; j < uv.count; j++) uv.setY(j, i + Math.min(0.9999, uv.getY(j)))
    paths.push(geo)
  }
  const jets = liquid(
    parent,
    mergeGeometries(paths),
    at,
    `
    float travel=(sqrt(.052+v.x)-.228)*1.25;
    float passage=travel*${shower ? '.49' : '.16'};
    float valve=smoothstep(passage,passage+.074,flow.x)*(1.-smoothstep(passage,passage+.089,flow.y));
    float phase=travel*${shower ? '191.' : '75.'}-time*${shower ? '47.' : '31.'};
    float strand=floor(v.y);
    vec2 thread=texture2D(swell,vec2(v.y,phase*.018+strand*.7)).rg-.5;
    float drift=.5+.5*sin(phase+strand*13.+thread.y*2.);
    vec3 n=normalize(axis+vec3(thread.x,.18*thread.y,thread.y)*(.19+.68*v.x));
    vec3 view=normalize(eye);
    float f=schlick(abs(dot(n,view)));
    vec3 mirror=sky(reflect(-view,n));
    float scatter=pow(max(0.,.5+.5*sin(v.y*31.416+thread.x*2.1+drift*.81)),6.);
    float broken=smoothstep(.06,.65,v.x);
    float coverage=${shower ? 'mix(1.,smoothstep(.27,.78,drift),broken)' : '1.'};
    vec3 base=vec3(.02,.045,.065)+vec3(.24,.32,.35)*(.59*drift+thread.x);
    vec3 c=base+mirror*(.29+.61*f)+vec3(.84,.93,1.)*scatter*(.83+thread.y);
    gl_FragColor=vec4(c*sun,coverage*valve*min(1.,.66+.33*f+.17*scatter));
  `,
    `
    float a=sqrt(.092+v.x)*64.-time*27.+floor(v.y);
    float narrow=mix(.64,1.,sqrt(power))*(1.+v.x*.115*sin(a));
    ${
      shower
        ? `
      p.x+=.29*v.x*sin(time*9.+floor(v.y)*2.6+7.*v.x);
      p.z+=.31*v.x*sin(time*7.+floor(v.y)+v.x);
    `
        : `
      // Conservation of flux narrows the stream as gravity accelerates it.
      p-=normal*${width}*(1.-narrow*pow(1.+v.x*7.,-.25));
      p.x+=.033*v.x*sin(a*.67);
    `
    }
  `,
  )
  jets.material.side = T.FrontSide
  jets.renderOrder = 3
  const floor = at[1] - height
  const impact = [at[0], floor, at[2] + reach]
  const patch = contact(parent, impact, shower, bath)
  const drops = splash(parent, impact, shower, bath)
  let started = -10,
    stopped = -10,
    running = false
  const transit = shower ? 0.49 : 0.16
  return (t, power, rise = 0, active = !!power, reset = false) => {
    if (reset) {
      running = active
      started = active ? t - 1 : -10
      stopped = active ? Infinity : -10
    }
    if (active !== running) {
      running = active
      if (active) {
        started = t
        stopped = Infinity
      } else stopped = t
    }
    const elapsed = t - started,
      tail = Math.max(0, t - stopped)
    const arrival =
      T.MathUtils.smoothstep(elapsed, transit, transit + 0.09) *
      (1 - T.MathUtils.smoothstep(tail, transit, transit + 0.14))
    jets.material.uniforms.flow.value.set(elapsed, tail, 0, 0)
    drops.material.uniforms.flow.value.z = height - rise
    jets.scale.y = 1 - rise / height
    jets.light(t, tail < transit + 0.09 ? Math.max(power, 0.45) : 0)
    drops.light(t, arrival)
    patch.light(t, arrival)
    patch.position.y = floor + 0.065 + rise
    drops.position.y = floor + 0.03 + rise
    return tail < transit + 0.15
  }
}

// A single reduced-resolution reflection pass for a filled bath viewed up close.
// Layer zero is also used by other mirrors and previews, so only capture
// for the real walk camera. Reuse the image between small surface changes.
function bathReflection(mesh) {
  const plane = new Reflector(mesh.geometry, { textureWidth: 512, textureHeight: 320, multisample: 0 })
  const u = mesh.material.uniforms
  u.tDiffuse = plane.material.uniforms.tDiffuse
  u.textureMatrix = plane.material.uniforms.textureMatrix
  u.planar = { value: 0 }
  mesh.material.defines.BATH_REFLECTION = 1
  const room = mesh.onBeforeRender,
    previous = new T.Matrix4()
  const center = new T.Vector3()
  let last = -1
  mesh.onBeforeRender = (renderer, scene, camera) => {
    room(renderer, scene)
    u.time.value = performance.now() * 0.001
    center.setFromMatrixPosition(mesh.matrixWorld)
    const distance = camera.position.distanceTo(center)
    u.planar.value = 0
    if (!camera.layers.isEnabled(1) || distance >= 113 || camera.position.y < center.y) return
    if (!camera.matrixWorld.equals(previous) || Math.abs(u.time.value - last) > 0.1) {
      plane.matrixWorld.copy(mesh.matrixWorld)
      mesh.visible = false
      try {
        plane.onBeforeRender(renderer, scene, camera)
      } finally {
        mesh.visible = true
      }
      previous.copy(camera.matrixWorld)
      last = u.time.value
    }
    u.planar.value = 1 - T.MathUtils.smoothstep(distance, 80, 113)
  }
}

// A thin film following the ceramic profile carries the rim jets down
// towards the shrinking ellipse. Fade it away as the tank begins to refill.
function rimWash(parent) {
  const profile = [
    [5.7, 15.41],
    [5.81, 13],
    [4.91, 10.37],
    [3.27, 8.04],
    [2.12, 6.4],
  ]
  const film = liquid(
    parent,
    new T.LatheGeometry(
      profile.map((p) => new T.Vector2(...p)),
      48,
    ),
    [0, 0, 18],
    `
    if(here.y<flow.x)discard;
    float s=here.y*.18+time*2.3;
    vec2 streak=texture2D(swell,vec2(v.x*2.+s*.12,s*.158)).rg-.5;
    float lip=smoothstep(0.,.33,here.y-flow.x);
    vec3 n=normalize(axis+vec3(streak.x,.15*streak.y,streak.y)*.43);
    vec3 env=sky(reflect(-normalize(eye),n));
    gl_FragColor=vec4((vec3(.11,.29,.32)+.23*env+streak.y*.36)*sun,
      power*lip*clamp(.39+streak.x*1.28,.06,.79));
  `,
  )
  film.scale.z = 1.27
  return film
}

export function pool(parent, toilet = false) {
  const wash = toilet ? rimWash(parent) : null
  const mesh = liquid(
    parent,
    toilet ? new T.PlaneGeometry(2, 2, 32, 32) : new T.PlaneGeometry(23.83, 51.58, 44, 88),
    toilet ? [0, 9.73, 18] : [15, 3.9, 30.5],
    `
    // Coordinates on the horizontal surface. flow = agitation, tap or
    // swirl, shower, drain. The faucet, drain and nozzle have distinct foci.
    vec2 q=here.xy;
    float lively=flow.x;
    vec2 grad=vec2(0.);
    float foam=0.;
    float shadow=0.;
    ${
      toilet
        ? `
      float r=length(q);
      if(r>1.) discard;
      vec2 dir=q/max(.01,r);
      vec2 spin=vec2(-dir.y,dir.x);
      float phase=atan(q.y,q.x+.0001)*3.+r*13.-time*8.;
      float surge=sin(phase)+.54*sin(phase*2.+r*9.-time*2.1);
      vec2 swirl=vec2(cos(phase*.3333333),sin(phase*.3333333))*r;
      vec2 chop=ripples(swirl*7.2);
      vec2 fine=ripples(q*11.);
      grad=(.052+lively*.47)*fine+flow.y*(chop*.48+
        (.28*surge-.57*exp(-r*5.))*dir+.18*spin);
      grad+=dir*(.11*exp(-sq((1.-r)*27.))+lively*.093*cos(28.*r+time*12.));
      float bubbles=texture2D(swell,swirl*.88).a;
      foam=flow.y*smoothstep(.55,.91,bubbles)*(.51+.39*surge);
      foam+=lively*.39*smoothstep(.6,.99,r)*(.69+fine.y);
      shadow=.49*exp(-r*r*2.7)+.56*flow.y*exp(-sq(r*5.));
      float edge=(1.-r)*4.7;
      vec2 pos=q*4.9;
    `
        : `
      vec2 fine=ripples(q);
      vec2 impact=q+vec2(0.,23.24);
      float r=length(impact);
      float d=length(q+vec2(0.,20.5));
      vec2 dir=impact/max(.1,r);
      float ring=sin(r*2.58-time*11.+fine.y*1.17)+.43*cos(r*4.7-time*15.+fine.x);
      float showers=exp(-sq(length((q-vec2(0.,2.69))*vec2(.126,.098))));
      vec2 rain=ripples(q*4.);
      grad=(fine*.45+rain*.093)*lively+flow.z*rain*showers*.97;
      grad+=flow.y*dir*ring*.22*exp(-r*.065);
      grad+=flow.w*(q+vec2(0.,20.5))/max(d,.1)*(.24*cos(d*3.4+time*11.)-.34)*exp(-d*.45);
      float edge=min(11.82-abs(q.x),25.69-abs(q.y));
      grad+=sign(q)*exp(-abs(vec2(11.82,25.69)-abs(q))*6.)*.18;
      foam=flow.y*exp(-.18*r*r)*smoothstep(.04,.38,rain.x)+
        flow.z*showers*smoothstep(.28,.55,rain.y);
      shadow=.42*flow.w*exp(-sq(d*.98));
      vec2 pos=q;
    `
    }
    vec3 view=normalize(eye);
    vec3 n=normalize(vec3(-grad.x,1.,grad.y));
    vec3 ray=reflect(-view,n);
    float f=schlick(dot(n,view));
    vec3 env=sky(ray);
    vec3 reflection=env;
    #ifdef BATH_REFLECTION
      if (planar>0.) {
        vec2 shift=(mat3(viewMatrix)*vec3(grad.x,0.,-grad.y)).xy;
        vec2 uv=reflected.xy/reflected.w+vec2(shift.x,shift.y+grad.y)*.17;
        vec3 tile=texture2D(tDiffuse,clamp(uv,.003,.997)).rgb;
        reflection=mix(env,tile,planar*.87);
      }
    #endif
    // Refracted rays concentrate the light in drifting curved filaments.
    vec2 st=pos+1.68*grad;
    vec2 bend=ripples(st*.61+vec2(2.4,1.));
    vec2 lens=abs(sin(st*.96+4.8*bend+sin(st.yx*.81+.93*time)));
    float caustic=pow(max(0.,1.-min(lens.x,lens.y)),5.)*(.7+.56*bend.x);
    float rim=exp(-max(0.,edge)*4.9);
    vec3 water=vec3(.097,.226,.258)*(1.-shadow-.39*rim);
    water+=vec3(.078,.138,.162)*(caustic*(.32+lively)+.56*fine.y);
    water=mix(water,reflection,.104+.84*f);
    water+=env*(.062+.036*lively)+vec3(.068,.126,.154)*rim;
    water+=vec3(.85,1.,1.)*max(0.,foam);
    float opacity=${toilet ? '.72' : '.63'}+.42*f+.13*rim+.19*max(0.,foam);
    ${toilet ? 'opacity*=1.-smoothstep(.973,1.,r);' : ''}
    gl_FragColor=vec4(water*sun,min(1.,opacity)*power);
  `,
    toilet
      ? `
    float r=length(p.xy);
    p.z=flow.x*.043*sin(r*21.+time*11.)-flow.y*.64*exp(-r*r*24.);
  `
      : `
    float r=length(p.xy+vec2(0.,23.24));
    p.z=.063*flow.x*(sin(p.x*.74+p.y*.53-time*2.7)+.56*sin(p.y*.67+time*3.1));
    p.z+=flow.y*.074*sin(r*2.58-time*11.)*exp(-.05*r);
    p.z-=flow.w*.28*exp(-length(p.xy+vec2(0.,20.5)));
  `,
  )
  mesh.rotation.x = -Math.PI / 2
  mesh.renderOrder = 1
  if (toilet) {
    // Keep the original cylinder for model export, without a second
    // opaque cap crossing the animated depression in the renderer.
    parent.bowlWater.layers.disableAll()
    mesh.light(0, 1)
    mesh.scale.set(4.64, 4.64 * 1.27, 1)
  } else bathReflection(mesh)
  return (time, height, radius, agitation, inlet, spray = 0, drain = 0) => {
    mesh.material.uniforms.flow.value.set(agitation, inlet, spray, drain)
    mesh.light(time, toilet ? 1 : Math.min(1, height * 2.6))
    mesh.position.y = height + (toilet ? 0 : 3.9)
    if (toilet) {
      mesh.scale.set(radius, radius * 1.27, 1)
      wash.material.uniforms.flow.value.x = height
      wash.light(time, 0.27 * agitation + 0.73 * inlet)
    }
  }
}

// The fittings are polished enough to resolve the same narrow room lights
// as the water. Keep this finish local to plumbing, away from door hardware.
const fittings = new WeakMap()
export function polish(root) {
  root.traverse((o) => {
    const source = o.material
    if (source?.name !== 'chrome') return
    if (!fittings.has(source)) {
      const chrome = source.clone()
      chrome.metalness = 0.97
      chrome.roughness = 0.105
      chrome.defines = { ...source.defines }
      chrome.onBeforeCompile = (program, renderer) => {
        source.onBeforeCompile(program, renderer)
        program.fragmentShader = program.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
          #ifdef ENVMAP_TYPE_CUBE_UV
            vec3 polished = getIBLRadiance(normalize(vViewPosition), normal, .087);
            outgoingLight = outgoingLight * .36 / (1. + .76*outgoingLight)
              + polished * vec3(2.55,2.67,2.76);
          #endif
          #include <opaque_fragment>`,
        )
      }
      fittings.set(source, chrome)
    }
    o.material = fittings.get(source)
  })
}
