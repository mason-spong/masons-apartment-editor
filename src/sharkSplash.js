// Cistern spray. Each blade gives up one or more thin sheets of water.
// Their broken crests and the droplets issuing from them share the same
// launch profile and travel independently of the fin after separation.
import * as T from 'three'
import { entrainment } from './sharkWash.js'
const { sin, cos, min, max, exp, sqrt, hypot, floor } = Math
const { clamp } = T.MathUtils
const g = 386 // inches / s²
const dynamic = (n, size) =>
  new T.BufferAttribute(new Float32Array(n * size), size).setUsage(T.DynamicDrawUsage)
const sheetLimit = 20,
  across = 33,
  rows = 9
const gravityTime = (v, height) => (v + sqrt(v * v + 2 * g * height)) / g
const distance = (age, drag) => (1 - exp(-age * drag)) / drag

const light = /* glsl */ `
  uniform float immersion;
  float exposure(vec3 p) {
    vec2 beam=mod(p.xz+vec2(360.,0.),720.)-360.;
    float d=length(beam)/365.;
    float tube=.5+.5*sin(.021*p.x+.013*p.z+.3);
    return .51+.17*tube+.45*exp(-1.61*d*d);
  }
  float visibleInAir(float d) {
    return smoothstep(9.,43.,d)*(1.-smoothstep(1020.,2460.,d))
      *(immersion<0.?.5:1.-smoothstep(.04,.55,immersion));
  }
`

function films(scene, uniforms) {
  const geo = new T.BufferGeometry()
  const size = sheetLimit * across * rows
  const position = dynamic(size, 3),
    film = dynamic(size, 4)
  geo.setAttribute('position', position)
  geo.setAttribute('film', film)
  const indices = []
  for (let i = 0; i < size; i++) {
    if (i % across === across - 1 || floor(i / across) % rows === rows - 1) continue
    indices.push(i, i + 1, i + across, i + across, i + 1, i + across + 1)
  }
  geo.setIndex(indices)
  const mesh = new T.Mesh(
    geo,
    new T.ShaderMaterial({
      transparent: true,
      forceSinglePass: true,
      depthWrite: false,
      side: T.DoubleSide,
      uniforms,
      vertexShader:
        light +
        /* glsl */ `
      attribute vec4 film;
      varying vec4 wet;

      varying vec2 key;
      void main(){
        vec3 world=position;
        wet=film;
        float d=length(cameraPosition-world);
        key=vec2(visibleInAir(d),exposure(world));
        gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
      }`,
      fragmentShader: /* glsl */ `
      varying vec4 wet;

      varying vec2 key;
      uniform sampler2D grain;
      void main(){
        vec2 uv=wet.xy;
        float f=wet.z,seed=wet.w;
        // Stretch small holes into runnels. Erosion runs in from
        // the tallest tips, leaving separate liquid threads in flight.
        vec2 a=uv*vec2(.079,.025)+vec2(seed,-f*.017);
        vec3 w=texture2D(grain,a).xyz-.5;
        vec3 micro=texture2D(grain,a*3.4+.012*w.xy).xyz-.5;
        vec3 fleck=texture2D(grain,a*vec2(6.7,10.9)+.015*micro.xz).xyz-.5;
        float ridge=uv.y+.39*w.z+.31*micro.y+.2*fleck.r;
        float cap=(1.-smoothstep(.59,1.,ridge))*(1.-smoothstep(.86,1.,uv.y));
        float strand=.53+1.08*w.x+.73*micro.z+.54*fleck.g;
        float lace=smoothstep(.01,.46,strand+.27-1.66*f);
        float edge=smoothstep(.0,.18,min(uv.x,1.-uv.x));
        float veil=key.x*edge*cap*lace*(1.-smoothstep(.29,.76,f));
        float foam=smoothstep(.27,.79,ridge)*(.51+.79*micro.r);
        float tubes=smoothstep(.18,.55,.73*w.z+micro.g+.52*fleck.b);
        vec3 c=vec3(.11,.23,.26)+vec3(.32,.46,.49)*(.59*tubes+foam);
        float alpha=veil*(.23+.52*foam+.15*tubes+.23*fleck.r);
        gl_FragColor=vec4(c*key.y,alpha);
        #include <colorspace_fragment>
      }`,
    }),
  )
  mesh.name = 'Spindrift · sheets'
  mesh.visible = mesh.frustumCulled = false
  mesh.renderOrder = 2
  scene.add(mesh)
  const pool = Array.from({ length: sheetLimit }, () => ({
    life: 0,
    jets: Array.from({ length: across }, () => ({})),
  }))
  let index = 0
  function start(t, seed, speed) {
    const s = pool[index]
    index = (index + 1) % pool.length
    s.life = (2 * speed) / g
    s.t = t
    s.seed = seed
    return s.jets
  }
  function update(t) {
    let i = 0
    for (const s of pool) {
      const age = t - s.t
      if (!s.life || age < 0 || age >= s.life * 0.84) continue
      for (let j = 0; j < rows; j++) {
        const v = j / (rows - 1)
        // The trailing water leaves later and falls back first. Each
        // column of the sheet has a distinct ballistic crest.
        const time = max(0, age - (1 - v) * 0.12 * s.life)
        const spread = distance(time, 0.9) * (0.25 + 0.75 * Math.sin(v * 1.56))
        for (let k = 0; k < across; k++) {
          const p = s.jets[k]
          const y = p.y - (1 - v) * 6 + time * (p.vy * (0.24 + 0.76 * v) - 0.5 * g * time)
          const fray = sin(v * 5.2 + age * 2 + p.vy * 0.037) * sin(v * 3.14) * 3.9
          position.setXYZ(i, p.x + p.vx * spread + fray, y, p.z + p.vz * spread - 0.6 * fray)
          film.setXYZW(i++, k / (across - 1), v, age / s.life, s.seed)
        }
      }
    }
    mesh.visible = i > 0
    if (!i) return
    position.needsUpdate = film.needsUpdate = true
    geo.setDrawRange(0, (i / (across * rows)) * (across - 1) * (rows - 1) * 6)
  }
  function reset() {
    index = 0
    mesh.visible = false
    for (const s of pool) s.life = 0
  }
  return { start, update, reset }
}

// Camera-facing droplets stretch along the projected velocity. A soft
// broad highlight and dark core keep the larger ones translucent.
function droplets(scene, uniforms, land) {
  const count = 2688
  const geo = new T.InstancedBufferGeometry()
  geo.setIndex([0, 1, 2, 0, 2, 3])
  geo.setAttribute(
    'position',
    new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3),
  )
  const buffer = () =>
    new T.InstancedBufferAttribute(new Float32Array(4 * count), 4).setUsage(T.DynamicDrawUsage)
  const center = buffer(),
    motion = buffer()
  geo.setAttribute('centerSize', center)
  geo.setAttribute('speedOpacity', motion)
  const mesh = new T.Mesh(
    geo,
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader:
        light +
        /* glsl */ `
      attribute vec4 centerSize,speedOpacity;
      varying vec2 uvv;
      varying vec3 info;
      void main(){
        vec4 eye=viewMatrix*vec4(centerSize.xyz,1.);
        vec3 speed=mat3(viewMatrix)*speedOpacity.xyz;
        vec2 vel=speed.xy+speed.z*eye.xy/max(1.,-eye.z);
        float d=length(eye.xyz);
        vec2 axis=length(vel)>.001?normalize(vel):vec2(0.,1.);
        float mist=step(centerSize.w,0.);
        float r=abs(centerSize.w);
        float radius=max(r,.00145*d);
        float stretch=(1.-mist)*min(2.8*radius,length(vel)*.0038);
        eye.xy+=position.x*radius*vec2(axis.y,-axis.x)+position.y*(radius+stretch)*axis;
        float alpha=visibleInAir(d)*speedOpacity.w*min(1.,r/radius);
        info=vec3(alpha,exposure(centerSize.xyz),mist);
        uvv=position.xy;
        gl_Position=projectionMatrix*eye;
      }`,
      fragmentShader: /* glsl */ `
      uniform sampler2D grain;
      varying vec2 uvv;
      varying vec3 info;
      void main(){
        float rr=dot(uvv,uvv);
        float mask=1.-smoothstep(.08,1.,rr);
        float glint=exp(-5.*dot(uvv-vec2(.18,.36),uvv-vec2(.18,.36)));
        float rim=exp(-4.*abs(rr-.47));
        vec3 c=vec3(.24,.41,.46)+vec3(.28,.38,.37)*(glint+.27*rim);
        float density=mix(.68+.32*glint,exp(-3.1*rr),info.z);
        if(info.z>.5){
          vec3 w=texture2D(grain,uvv*.009+vec2(info.y*.7,info.x*.33)).rgb;
          float spume=texture2D(grain,uvv*.049+.017*w.xy).b;
          density*=smoothstep(.17,.92,w.r+.45*spume);
        }
        gl_FragColor=vec4(c*info.y,info.x*mask*density);
        #include <colorspace_fragment>
      }`,
    }),
  )
  mesh.name = 'Spindrift · drops'
  mesh.visible = mesh.frustumCulled = false
  mesh.renderOrder = 3
  scene.add(mesh)
  const pool = Array.from({ length: count }, () => ({}))
  let used = 0
  function start(t, x, y, z, vx, vy, vz, size, alpha, returning) {
    if (used >= count) return
    const p = pool[used++]
    p.t = t
    p.x = x
    p.y = y
    p.z = z
    p.vx = vx
    p.vy = vy
    p.vz = vz
    p.r = size
    p.a = alpha
    p.land = returning
    p.life = size < 0 ? 0.62 + size * -0.016 : gravityTime(vy, 3)
  }
  function update(t) {
    let n = 0
    for (let i = 0; i < used;) {
      const p = pool[i],
        age = t - p.t,
        mist = p.r < 0
      const drag = mist ? 3.5 : 0.54
      if (age >= p.life) {
        if (p.land) {
          const dx = distance(p.life, drag)
          land(p.x + p.vx * dx, p.z + p.vz * dx, p.land, 6 + 3 * p.r)
        }
        pool[i] = pool[--used]
        pool[used] = p
        continue
      }
      i++
      if (age < 0) continue
      const f = age / p.life,
        dx = distance(age, drag),
        vy = mist ? p.vy * dx - 13 * age : age * (p.vy - 0.5 * g * age)
      const r = mist ? p.r * (0.48 + f) : p.r * (1 - 0.28 * f)
      center.setXYZW(n, p.x + p.vx * dx, p.y + vy, p.z + p.vz * dx, r)
      const alpha = p.a * min(1, age * 52) * min(1, (1 - f) * (mist ? 1.8 : 7))
      motion.setXYZW(
        n++,
        p.vx * (1 - drag * dx),
        mist ? 0 : p.vy - g * age,
        p.vz * (1 - drag * dx),
        alpha,
      )
    }
    mesh.visible = n > 0
    geo.instanceCount = n
    if (n) center.needsUpdate = motion.needsUpdate = true
  }
  function reset() {
    mesh.visible = false
    used = 0
  }
  return { start, update, reset }
}

export function createSplash(scene, water, animal, land = () => {}) {
  const { time, immersion, grain } = water.material.uniforms
  const sheets = films(scene, { immersion, grain })
  const drops = droplets(scene, { immersion, grain }, land)
  const air = entrainment(scene, water, animal)
  let seed
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  const recent = new Float64Array(6)
  function reset() {
    seed = 339245
    recent.fill(-100)
    sheets.reset()
    drops.reset()
    air.reset()
  }
  reset()
  function emit(e) {
    const power = clamp(e.energy, 0, 1.5)
    if (power < 0.015) return
    const t = e.time ?? time.value,
      dt = e.dt ?? 1 / 60
    const tail = e.kind === 'tail',
      fin = e.kind === 'fin'
    const channel = (tail ? 0 : fin ? 2 : 4) + (e.side > 0 ? 1 : 0)
    const speed = max(0.01, hypot(e.vx, e.vz))
    const nx = e.nx ?? (-e.vz * e.side) / speed,
      nz = e.nz ?? (e.vx * e.side) / speed
    const impulse = e.impact && t - recent[channel] > 0.09
    if (impulse) recent[channel] = t
    const force = clamp(sqrt(power), 0.16, 1.22)
    // A dorsal crossing cleaves water down both flanks despite its low
    // vertical speed. The fore edge throws a low bow with a fine fringe.
    const cleave = fin ? clamp(speed / 130, 0, 1.2) * (1 - force * 0.68) : 0
    // The rounded back can lift the fin root right out of the water.
    // Locate the wet edges on either side of its elliptical section.
    const exposed = fin ? clamp((animal?.cuts?.[3]?.y ?? e.y) - e.y, 0, 84) : 0
    const shoulder = 68 * sqrt(1 - (1 - exposed / 84) ** 2)
    const width = (tail ? 58 : fin ? 27 : 32) * force + 19 * cleave
    const lift =
      (tail ? 94 : fin ? 78 : 64) * force * (impulse ? 1.12 : 0.88) +
      min(23, 0.102 * Math.abs(e.vy)) +
      116 * cleave
    const out = (tail ? 101 : fin ? 64 : 53) * force * (impulse ? 1.09 : 0.87) + 60 * cleave
    const drift = clamp(0.26 * speed, 9, 72) / speed
    const ax = drift * e.vx,
      az = drift * e.vz
    const cloud = impulse ? 1 : 0
    const fill = power * dt
    air.emit(e, shoulder)
    if (impulse || rand() < fill * (tail ? 7.9 : fin ? 24 : 2.6)) {
      // A ribbon opens out into a fan. Coherent fingers at its rim
      // split into beads launched from those exact columns.
      const phase = 6.28 * rand(),
        birth = t - dt * rand()
      const side = fin && rand() < 0.44 ? -1 : 1
      const jets = sheets.start(birth, rand(), lift)
      for (let k = 0; k < across; k++) {
        const u = (2 * k) / (across - 1) - 1
        const v =
          0.91 -
          0.28 * u * u +
          0.105 * sin(8 * u + phase) +
          0.084 * cos(16 * u - phase) +
          0.1 * rand()
        const p = jets[k]
        const projection = side * (shoulder + 6 * (1 - u * u) + 3 * rand())
        p.x = e.x + nx * projection - nz * u * width
        p.z = e.z + nz * projection + nx * u * width
        p.y = e.y + 2.5
        const transverse = side * out * (0.97 + 0.15 * sin(5 * u + phase) + rand() * 0.11)
        p.vx = ax + nx * transverse - nz * u * out * 0.66
        p.vz = az + nz * transverse + nx * u * out * 0.66
        p.vy = v * lift
        if (rand() < 0.47 + cloud * 0.35) {
          const r = 0.23 + 0.84 * rand()
          drops.start(
            birth,
            p.x,
            p.y,
            p.z,
            p.vx,
            p.vy * (1 + 0.21 * rand()),
            p.vz,
            r,
            0.87,
            r > 0.94 ? min(1, power * r * 0.29) : 0,
          )
        }
      }
    }
    const count = floor(
      rand() +
        fill * (tail ? 645 : fin ? 1380 : 84) +
        cloud * (tail ? 381 : fin ? 195 : 98) * force,
    )
    for (let j = 0; j < count; j++) {
      const a = rand() - 0.5
      const along = width * 1.94 * a
      const side = fin && rand() < 0.41 ? -1 : 1
      const lateral = side * out * (0.23 + 1.03 * rand())
      const spread = out * (0.79 * a + 0.82 * (rand() - 0.5))
      const up = lift * (0.29 + rand() ** 1.35 * 1.05)
      const vx = ax + nx * lateral - nz * spread,
        vz = az + nz * lateral + nx * spread
      const x = e.x - nz * along + nx * (shoulder + rand() * 9) * side,
        z = e.z + nx * along + nz * (shoulder + rand() * 9) * side
      const mist = rand() < 0.092
      const radius = mist
        ? -(6 + rand() * 13)
        : fin
          ? 0.39 + rand() ** 2.35 * 0.72 * (force + cleave)
          : 0.18 + rand() ** 3.7 * 0.85 * force
      const strength = radius > 1.02 ? min(1, power * up * 0.00265 * radius) : 0
      drops.start(
        t - rand() * dt + cloud * rand() ** 2 * 0.167,
        x,
        e.y + 3,
        z,
        vx,
        mist ? up * 0.85 : up,
        vz,
        radius,
        mist ? 0.046 : 0.83,
        strength,
      )
    }
  }
  function update(dt) {
    sheets.update(time.value)
    drops.update(time.value)
    air.update(dt)
  }
  return { emit, update, reset }
}
