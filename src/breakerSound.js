// A separate, world-anchored sound for each crossing of the interface.
// Feed this before the 22 Hz ambience scheduler: some contacts last one tick.
const rand = (a, b) => a + (b - a) * Math.random()
const sat = (x) => Math.max(0, Math.min(1, x))
const { min, max, hypot, abs, sqrt } = Math

function splash(take, ctx, e, energy, speed, face, under) {
  const tail = e.kind === 'tail',
    body = e.kind === 'body'
  const falls = e.vy < 0
  const tune = rand(0.87, 1.13) * (tail ? 1.06 : body ? 0.77 : 1.22)
  const force = sat(abs(e.vy) / 125)
  const edge = (0.76 + 0.4 * speed + 0.27 * face) * (1 - 0.78 * under)
  if (e.kind === 'drop') {
    // A falling parcel makes a short unvoiced pat, then trapped air rings.
    const { rub, bubble, finish } = take(ctx, 0.125)
    const f = rand(620, 2200) / (1 + 0.36 * energy)
    rub(0, rand(0.005, 0.016), rand(2000, 6200), 0.68, 0.031 * edge, 0.085)
    rub(0.002, 0.045, f * 0.71, 0.89, 0.013, 0.12)
    bubble(rand(0.001, 0.005), f, 0.086)
    if (Math.random() < 0.65) bubble(rand(0.012, 0.041), f * rand(0.62, 1.63), 0.036)
    return finish()
  }
  const hit = e.impact
  const length = (hit ? rand(1.01, 1.34) : rand(0.39, 0.66)) * (0.8 + 0.2 * energy)
  const { rub, bubble, mode, finish } = take(ctx, length)
  if (hit) {
    // A blade landing flat displaces far more water than a lifting edge.
    // Preserve the first pressure lobe beneath the air-side crack.
    // A nearly horizontal sweep cuts an extended hiss rather than
    // punching another identical hole in the water on each tail beat.
    const shear = tail ? sat((hypot(e.vx, e.vz) - 115) / 173) * (1 - 0.94 * force) : 0
    const weight =
      (falls ? 1 : 0.72) *
      (tail ? 1.06 : body ? 1.1 : 0.72) *
      (0.66 + 0.43 * force) *
      (1 - 0.72 * shear)
    const bass = weight * (1 + 0.28 * under)
    mode(0.011, rand(74, 104) * tune, 0.084 * bass, 0.029, -0.22, 0.014)
    rub(0, rand(0.1, 0.19), 132 * tune, 0.77, 0.049 * bass, 0.23)
    rub(0.03, rand(0.33, 0.57), 81 * tune, 0.95, 0.03 * bass, 0.23)
    const crack = (tail ? 1.17 : 0.91) * (falls ? 1 : 0.7) * edge * (1 - 0.71 * shear)
    if (shear > 0.04) {
      const split = rand(0.035, 0.099)
      rub(0, split + 0.11, rand(900, 1870) * tune, 0.91, 0.023 * edge * shear, 0.31)
      rub(split, rand(0.18, 0.34), rand(2850, 5060), 0.76, 0.009 * edge * shear, 0.24)
      rub(split * 0.8, rand(0.1, 0.26), rand(290, 520), 0.84, 0.024 * shear, 0.19)
    }
    rub(0.003, rand(0.046, 0.072), 1220 * tune, 0.71, 0.024 * crack, 0.26)
    rub(0.012, rand(0.021, 0.036), 3550 * tune, 0.62, 0.016 * crack, 0.21)
    // Torn sheets collapse in irregular patches after the slapping edge.
    for (let i = 0; i < 14; i++) {
      const u = Math.random() ** 2
      rub(
        0.009 + u * 0.267,
        rand(0.008, 0.046),
        rand(350, 2680) * tune,
        0.89,
        0.014 * crack * (1 - 0.72 * u),
        0.09,
      )
    }
  }
  // Turbulent aeration follows the edge. Longer decay and more entrained
  // bubbles behind a breach. No loop, sample bank or independent metronome.
  const size = hit ? 1 : 0.46
  const at = hit ? 0.021 : 0
  rub(at, length * 0.88, rand(191, 332) * tune, 0.85, 0.015 * size, 0.23)
  rub(at, length * 0.66, rand(670, 1150) * tune, 0.69, 0.01 * size * edge, 0.26)
  rub(at, length * 0.76, rand(2260, 4060), 0.72, 0.004 * size * edge, 0.32)
  // Air pockets appear in short clusters as each finger folds over.
  // Large cavities at the foot of the jet pitch up first. Fine spray
  // scatters and settles at higher frequencies much later.
  for (let k = 0; k < (hit ? 9 : 3); k++) {
    const u = Math.random()
    const birth = 0.012 + u * u * length * 0.82
    const freq = rand(200, 610) + 1200 * u * u
    for (let j = 0; j < 6; j++) {
      const when = birth + rand(0, 0.073)
      const hz = freq * rand(0.73, 1.53)
      bubble(when, hz, rand(0.023, 0.068) * size * (1 - 0.55 * u))
      rub(when, 0.015, hz * 1.41, 1.19, 0.012 * size, 0.11)
    }
  }
  const count = Math.round((hit ? 72 : 19) * (0.54 + 0.58 * energy))
  for (let i = 0; i < count; i++) {
    const u = Math.random()
    bubble(
      at + length * 0.88 * u ** 1.45,
      rand(193, 1550) * tune,
      rand(0.016, 0.041) * size * (1 - 0.84 * u),
    )
  }
  return finish()
}

export function breakerSound(ctx, mix, distant, take) {
  const live = new Set()
  const gates = new Map()
  let lastMove = -1
  function place(v, eye, t, initial) {
    // Localize the first pressure pulse at the cut. As the edge opens,
    // the audible centre of the spray travels with the widening fan.
    const age = max(0, t - v.at - 0.016)
    const travel = min(0.47, age) * 0.56
    const dx = v.x + v.flowX * travel - eye.position.x,
      dy = v.y - eye.position.y,
      dz = v.z + v.flowZ * travel - eye.position.z
    const d = hypot(dx, dy, dz),
      yaw = eye.rotation.y
    const c = Math.cos(yaw),
      s = Math.sin(yaw)
    const right = (dx * c - dz * s) / max(d, 55)
    const back = sat((dx * s + dz * c) / max(d, 1))
    const set = (param, value) => {
      if (initial) param.value = value
      else param.setTargetAtTime(value, t, 0.032)
    }
    const strength = sat((v.limit - d) / (v.limit * 0.38))
    const direct = strength / (1 + max(0, d - 150) / 410)
    set(v.pan.pan, right * v.width)
    set(v.dry.gain, v.volume * direct)
    set(v.send.gain, v.volume * v.reflect * sqrt(direct * strength))
    set(v.low.frequency, min(ctx.sampleRate * 0.46, 13900 / (1 + d / 520 + 2.1 * back)))
  }
  function emit(e, eye, t, under, energy, attack = 1) {
    const drop = e.kind === 'drop'
    const dx = eye.position.x - e.x,
      dy = eye.position.y - e.y,
      dz = eye.position.z - e.z
    const d = hypot(dx, dy, dz)
    const limit = drop ? 1030 : e.impact ? 2850 : 1780
    if (d >= limit || energy < 0.014) return
    const speed = hypot(e.vx, e.vy, e.vz)
    const radial = (dx * e.vx + dy * e.vy + dz * e.vz) / max(d, 1)
    const normal = ((e.nx ?? 0) * dx + (e.nz ?? 0) * dz) / max(d, 1)
    const face = (0.7 * radial) / max(40, speed) + 0.3 * normal
    const fast = sat(speed / 237)
    const gain = energy ** 0.71 * (0.66 + 0.45 * fast) * (1 + 0.09 * face)
    const volume = drop ? 0.78 * gain * (1 - 0.63 * under) : e.impact ? attack * gain : gain * 0.82
    const src = ctx.createBufferSource()
    src.buffer = splash(take, ctx, e, energy, fast, face, under)
    const soundSpeed = 13504 + 44700 * under
    const at = t + d / soundSpeed
    const rate = 1 + min(410, max(-410, radial)) / soundSpeed
    src.playbackRate.value = rate
    // Use the same initial transverse flow and entrainment as sharkSplash.
    const span = e.kind === 'tail' ? 106 : e.kind === 'fin' ? 67 : 53
    const sheet = drop ? 0 : span * sqrt(energy) * (e.impact ? 1.18 : 0.87)
    const drift = min(0.29, 118 / max(1, hypot(e.vx, e.vz)))
    const v = {
      at,
      flowX: e.vx * drift + (e.nx ?? 0) * sheet,
      flowZ: e.vz * drift + (e.nz ?? 0) * sheet,
      x: e.x,
      y: e.y,
      z: e.z,
      limit,
      volume,
      reflect: drop ? 0.12 : e.impact ? 0.45 : 0.29,
      width: (drop ? 0.96 : e.impact ? 0.87 : 0.78) * (1 - 0.25 * under),
      pan: ctx.createStereoPanner(),
      low: ctx.createBiquadFilter(),
      dry: ctx.createGain(),
      send: ctx.createGain(),
      until: at + src.buffer.duration / rate,
    }
    v.low.Q.value = -3
    src.connect(v.low).connect(v.pan)
    v.pan.connect(v.dry).connect(mix)
    v.pan.connect(v.send).connect(distant)
    place(v, eye, t, true)
    src.start(at)
    live.add(v)
  }
  return function update(t, eye, world) {
    if (!world?.breakers || world.paused) {
      if (!live.size && (!gates.size || world?.paused)) return
      for (const v of live) {
        v.dry.gain.setTargetAtTime(0, t, 0.044)
        v.send.gain.setTargetAtTime(0, t, 0.044)
      }
      live.clear()
      // Never retrigger the held simulation snapshot on resume.
      if (!world?.paused) gates.clear()
      return
    }
    if (t - lastMove > 0.027) {
      lastMove = t
      for (const v of live) {
        if (t > v.until) live.delete(v)
        else place(v, eye, t, false)
      }
    }
    const under = sat(world.immersion ?? (world.submerged ? 1 : 0))
    for (const e of world.breakers) {
      let g = gates.get(e.kind)
      if (!g) {
        g = { seen: -Infinity, lastStrike: -Infinity, next: 0, amount: 0, span: 0 }
        gates.set(e.kind, g)
      }
      if (g.seen === e.time) continue
      if (e.time < g.seen) g.lastStrike = -Infinity
      if (e.time < g.seen || e.time - g.seen > 0.22) g.next = g.amount = g.span = 0
      g.seen = e.time
      const power = max(0, min(1.5, e.energy))
      if (e.impact && e.kind !== 'drop') {
        // A second blade crossing churned water has less of a sharp attack.
        // Leave the streams and falling drops audible between strokes.
        const recovered = sat((e.time - g.lastStrike - 0.38) / 1.42)
        const blade = e.kind === 'fin' ? 0.6 : 1.02
        emit(e, eye, t, under, power, blade * (0.35 + 0.65 * recovered))
        g.lastStrike = e.time
        g.next = t + 0.17
        g.amount = g.span = 0
      } else if (e.kind === 'drop') {
        // Hear actual returns even after the animal has gone underwater.
        if (t >= g.next && power > 0.014) {
          emit(e, eye, t, under, power)
          g.next = t + rand(0.037, 0.094)
        }
      } else {
        // Integrate the spray flow in seconds. High refresh rates produce
        // the same acoustic power, not more simultaneous sound sources.
        g.amount += power * power * e.dt
        g.span += e.dt
        if (t >= g.next && g.span >= 0.045) {
          emit(e, eye, t, under, sqrt(g.amount / g.span))
          g.next = t + rand(0.137, 0.219)
          g.amount = g.span = 0
        }
      }
    }
  }
}
