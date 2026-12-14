import { levelAt as level } from './reservoirShore.js'
import * as T from 'three'
import { reserveBoundary, waveGrid } from './reservoirWaves.js'
import { landing as pier } from './endlessRoute.js'
import { createSplash } from './sharkSplash.js'
const { min, max, abs, exp, sin, hypot, sqrt } = Math
const { smoothstep: step, clamp, lerp: mix } = T.MathUtils

export const wakeShader = /*glsl*/ `
  uniform sampler2D contactField,detailField;
  uniform float wakeBusy,detailBusy;
  uniform vec4 detailBox, contactBox;
  vec4 decodeWake(vec4 field){
    return (field*255.-vec4(128.,128.,0.,128.))*vec4(.0078125,.0078125,.003921569,.125);
  }
  vec4 breakersAt(vec2 p){
    vec4 waveData=vec4(0.);
    if(wakeBusy>.5)
      waveData=decodeWake(textureLod(contactField,(p-contactBox.xy)*contactBox.zw,0.));
    if(detailBusy>.5){
      vec2 uv=(p-detailBox.xy)*detailBox.zw;
      vec2 edge=min(uv,1.-uv);
      float fade=smoothstep(.01,.17,min(edge.x,edge.y));
      if(fade>0.){
        vec4 fine=decodeWake(textureLod(detailField,uv,0.));
        waveData.xyz+=fade*fine.xyz;
        // The short capillaries live in the normals. Keep the long
        // carrier in geometry to avoid aliasing on the coarser mesh.
        waveData.w+=fade*fine.w*.32;
      }
    }
    return waveData;
  }
`
export function createWake(scene, water, animal, piers = []) {
  const uniforms = water.material.uniforms
  // Waves pass under open spans of the walkway, around the pontoon
  // pairs and back off the lip of the landing at the end of the swim.
  const boundary = piers.length
    ? reserveBoundary(piers)
    : {
        posts: [],
        scroll: true,
        solid: (x, z) =>
          (abs(x) < 144 && z <= -pier && z >= -pier - 288) ||
          (abs(x) < 48 && z < 25 - pier && z > -pier) ||
          (abs(x) < 66 && z > 50 && z < 138) ||
          (abs(x) < 27 &&
            abs(x) > 9 &&
            z < -125 &&
            z > -12800 &&
            abs(z - 240 * Math.round(z / 240)) < 54),
      }
  const sea = waveGrid(false, boundary),
    fine = waveGrid(true, boundary)
  uniforms.contactField.value = sea.field
  uniforms.contactBox.value = sea.box
  uniforms.detailField.value = fine.field
  uniforms.detailBox.value = fine.box
  const events = []
  let time = 0,
    dt = 0,
    scale = 1,
    dx = 0,
    dz = 0,
    speed = 0,
    kick = 0,
    ready = false
  const prev = Array.from({ length: 8 }, () => new T.Vector3())
  const channels = ['fin', 'tail', 'body'].map((kind) => ({
    kind,
    wet: false,
    last: -10,
    latched: false,
  }))
  let landing
  function land(x, z, energy, radius) {
    if (boundary.solid(x, z)) return
    fine.push(x, z, max(8, radius), 0, energy * 0.41, 0, -min(38, energy * 87))
    if (!landing || energy > landing.energy)
      landing = {
        kind: 'drop',
        x,
        z,
        y: level(x, z, time),
        vx: 0,
        vy: -120,
        vz: 0,
        energy,
        impact: false,
        side: 0,
        dt,
        time,
      }
  }
  const splash = createSplash(scene, water, animal, land)
  function reset() {
    events.length = 0
    ready = false
    sea.reset()
    fine.reset()
    splash.reset()
    uniforms.detailBusy.value = uniforms.wakeBusy.value = 0
    for (const c of channels) {
      c.side = 0
      c.last = -10
      c.wet = c.latched = false
    }
  }
  // A brief surface crossing excavates a hollow and throws up a collar.
  // Both kernels have the same profile, so doubling the outer radius
  // requires a quarter of the impulse to displace the same water.
  function plunge(x, z, radius, strength) {
    sea.push(x, z, 2 * radius, 0, 0, 0, strength * 0.25)
    sea.push(x, z, radius, 0, 0.19, 0, -strength)
  }
  // Material velocity at the cut is interpolated between moving bones.
  // Differencing successive waterline intersections instead would launch
  // spray sideways at arbitrary speeds when the fin lies almost flat.
  function blade(k, root, tip, stern) {
    const c = channels[k],
      tail = k === 1,
      p = animal.cuts
    const a = p[root],
      b = p[tip]
    const lift = b.y - level(b.x, b.z, time)
    const u = clamp(lift / max(1, b.y - a.y), 0, 1)
    const x = mix(b.x, a.x, u),
      z = mix(b.z, a.z, u)
    const v = (axis) =>
      ready
        ? clamp(mix(b[axis] - prev[tip][axis], a[axis] - prev[root][axis], u) / dt, -540, 540)
        : 0
    const vx = v('x'),
      vy = v('y'),
      vz = v('z')
    const fx = a.x - p[stern].x,
      fz = a.z - p[stern].z,
      d = hypot(fx, fz)
    const tx = d > 2 ? fx / d : dx,
      tz = d > 2 ? fz / d : dz
    const lateral = tail ? -dz * vx + dx * vz : -tz * vx + tx * vz
    if (abs(lateral) > 24 || !c.side) c.side = lateral < 0 ? -1 : 1
    const side = c.side
    const nx = -(tail ? dz : tz) * side,
      nz = (tail ? dx : tx) * side
    const crossing = (lift > 1 && !c.wet) || (lift < -1 && c.wet)
    if (crossing) c.wet = !c.wet
    const flick = tail && lift > 9 && abs(lateral) > 235 && kick > 0.28
    if (abs(lateral) < 130 || lift < 0) c.latched = false
    const slap = flick && !c.latched
    if (flick) c.latched = true
    if (lift < -54 && !crossing) return
    const power = step(lift / scale, -54, 23)
    const drive = step(speed, 28, 220)
    const effort = tail
      ? max(kick, step(abs(lateral), 44, 286))
      : step(abs(lateral), 44, 215) * 0.42
    const rise = step(abs(vy), 18, 225)
    const impact =
      ready && time - c.last > 0.38 && (slap || (crossing && (rise > 0.018 || effort > 0.16)))
    const energy = impact
      ? min(1.48, (tail ? 0.46 : 0.28) + 0.51 * rise + 0.59 * effort + 0.17 * drive)
      : step(lift, -1, 22) * (0.08 + 0.18 * drive + 0.22 * rise + (tail ? 0.49 : 0.14) * effort)
    if (impact) c.last = time
    const y = level(x, z, time) + clamp(sea.read(x, z), -3, 5)
    if (energy > 0.012) {
      const e = {
        kind: c.kind,
        x,
        y,
        z,
        nx,
        nz,
        vx,
        vy,
        vz,
        side,
        dt,
        time,
        impact,
        energy,
      }
      events.push(e)
      splash.emit(e)
    }
    const load = power * (0.6 + 0.52 * drive + 0.43 * effort)
    // Displaced shoulders, a lower pressure channel, then a closing hollow.
    const force = 1 - exp(-dt * 11)
    for (const s of [-1, 1]) {
      const amount = load * (1 + (s === side ? 0.44 : -0.34) * effort)
      const offset = s * scale * (11 + 12 * power)
      const px = x - tz * offset,
        pz = z + tx * offset
      // The immersed blade sends a pressure wave out past the narrow
      // whitewater. The sculling side takes most of the lateral load.
      const reach = s * scale * (21 + 28 * power)
      sea.push(x - tz * reach, z + tx * reach, 68 * scale, 8.4 * amount, 0.1 * energy, force)
      fine.push(px, pz, 21, 3.4 * amount, 0.71 * energy, force)
    }
    sea.push(x - 56 * tx, z - 56 * tz, 61, -6.2 * load, 0, force * 0.87)
    fine.push(x - 23 * tx, z - 23 * tz, 17, -2.2 * load, 0.13 * energy, force)
    if (impact) {
      // An asymmetric pressure pair. Entry excavates a trough, while
      // the side that caught the blade carries a crest away from it.
      plunge(x, z, 74 * scale, 93 * energy)
      sea.push(x + nx * 63, z + nz * 63, 72, 0, 0.2 * energy, 0, 46 * energy)
      sea.push(x - nx * 21, z - nz * 21, 72, 0, 0, 0, -46 * energy)
      fine.push(x + nx * 19, z + nz * 19, 33, 0, 0.88 * energy, 0, 72 * energy)
      fine.push(x, z, 26, 0, 0.69 * energy, 0, -68 * energy)
    }
  }
  function body() {
    let strongest = 0,
      centerX,
      centerZ,
      site
    const p = animal.cuts
    const force = 1 - exp(-dt * 4.2)
    for (let i = 0; i <= 10; i++) {
      const a = i < 5 ? 0 : 1,
        b = a + 1,
        u = i / 5 - a
      const x = mix(p[a].x, p[b].x, u),
        z = mix(p[a].z, p[b].z, u)
      const h = mix(p[a].y, p[b].y, u) - level(x, z, time)
      if (h < -110) continue
      const vy = ready ? mix(p[a].y - prev[a].y, p[b].y - prev[b].y, u) / dt : 0
      const radius = scale * (48 + min(i, 5) * 6.5)
      const width = sqrt(max(0, radius * radius - max(0, radius - h) ** 2))
      const load = step(h, -110, 15) * (0.32 + 0.68 * step(speed, 0, 155))
      // A bow wave builds ahead of the submerged shoulders. As the
      // trunk reaches the surface the two crests move farther apart.
      const reach = width + 19 + 26 * step(h, -105, 0)
      const bow = 1 - step(i, 0, 4)
      const strength =
        step(h, -5, 19) * (0.14 + 0.21 * step(speed, 0, 210) + 0.28 * step(abs(vy), 16, 185))
      for (const side of [-1, 1]) {
        const px = x - dz * (width + 14) * side,
          pz = z + dx * (width + 14) * side
        sea.push(
          x + dx * bow * 42 - dz * reach * side,
          z + dz * bow * 42 + dx * reach * side,
          92,
          (8.8 + 4 * bow) * load,
          0.11 * strength,
          force,
        )
        if (width > 0) fine.push(px, pz, 22, 2.1 * load, 0.38 * strength, force)
        if (i === 10) sea.push(px - dx * 54, pz - dz * 54, 86, -7.8 * load, 0, force)
        if (strength > strongest) {
          strongest = strength
          centerX = x
          centerZ = z
          site = {
            kind: 'body',
            x: px,
            z: pz,
            y: level(px, pz, time),
            vx: dx * speed,
            vy,
            vz: dz * speed,
            nx: -dz * side,
            nz: dx * side,
            side,
            energy: strength,
            impact: false,
            dt,
            time,
          }
        }
      }
    }
    if (strongest > 0.02) {
      const c = channels[2]
      if (!c.wet && abs(site.vy) > 55 && time - c.last > 0.5) {
        site.impact = true
        site.energy += 0.38
        plunge(centerX, centerZ, 102 * scale, 115 * site.energy)
        c.last = time
      }
      events.push(site)
      splash.emit(site)
    }
    channels[2].wet = strongest > 0.02
  }
  function update(seconds, state) {
    events.length = 0
    if (!(seconds > 0)) return
    time = uniforms.time.value
    dt = min(0.1, seconds)
    sea.advance(dt)
    fine.advance(dt)
    landing = null
    const p = animal.cuts
    const focus = uniforms.closePass.value
    focus.w = 0
    if (p && state.phase !== 'quiet' && animal.visible !== false) {
      const h = state.head
      const clarity = step(h.y, -191, -103) * (1 - step(state.nearest, 445, 653))
      focus.set(h.x, h.y + 23, h.z, clarity)
      scale = state.scale
      speed = animal.speed
      kick = state.kick || 0
      dx = p[0].x - p[2].x
      dz = p[0].z - p[2].z
      const span = max(0.01, hypot(dx, dz))
      dx /= span
      dz /= span
      // Focus shifts to the tail as the dorsal sinks. Fine wakes have
      // a short lifetime. The wide grid follows only when a new source
      // approaches its outskirts, retaining overlapping world history.
      sea.follow(p[2].x, p[2].z)
      const fin = p[4],
        tail = p[7]
      if (max(fin.y, tail.y) > -42) {
        // Never chase the sinking fin into the depths. Let the fine
        // field finish the splash cycle at the last surface cut.
        const blend = fin.y < -42 ? 1 : step(tail.y, -42, 12) * (1 - step(fin.y, -42, 35) * 0.48)
        const focus = (axis) => mix(fin[axis], tail[axis], blend)
        fine.follow(focus('x'), focus('z'))
      }
      body()
      blade(0, 3, 4, 5)
      blade(1, 6, 7, 7)
      for (let i = 0; i < 8; i++) prev[i].copy(p[i])
      ready = true
    } else ready = false
    splash.update(dt)
    if (landing) events.push(landing)
    uniforms.wakeBusy.value = +sea.upload()
    uniforms.detailBusy.value = +fine.upload()
  }
  return { update, reset, events }
}
