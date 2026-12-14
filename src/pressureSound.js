// Water conducts the approach well before the swimmer can see it.
// The broad pressure at the head, closer turbulence on the skin and
// trailing caudal wash have separate positions and release times.
const clamp = (x) => Math.min(1, Math.max(0, x))
const ramp = (x, a, b) => {
  const s = clamp((x - a) / (b - a))
  return s * s * (3 - 2 * s)
}
const rate = 16000
const stations = [0, 1, 3, 2, 5, 6, 7]
export function pressureSound(ctx, mix, distant) {
  let previous = 0,
    range = 0,
    closing = 0,
    energy = 0,
    lastPass = -1,
    voices,
    next = 0
  let rumble = 0,
    flutter = 0
  const create = (q, send) => {
    const band = ctx.createBiquadFilter()
    band.type = 'bandpass'
    band.Q.value = q
    const level = ctx.createGain(),
      image = ctx.createStereoPanner(),
      wet = ctx.createGain()
    wet.gain.value = send
    level.gain.value = 0
    band.connect(level).connect(image).connect(mix)
    image.connect(wet).connect(distant)
    return { band, level, image, q }
  }
  // Crossfade fresh, uncorrelated turbulence. No loop or pitched carrier.
  function feed(t) {
    const length = 4.1,
      overlap = 0.88
    const noise = ctx.createBuffer(1, Math.floor(rate * length), rate)
    const data = noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) {
      const at = i / rate
      const gain = Math.sqrt(
        clamp(Math.min(at / (next > 0 ? overlap : 0.11), (length - at) / overlap)),
      )
      data[i] = (Math.random() * 2 - 1) * gain
    }
    const src = ctx.createBufferSource()
    src.buffer = noise
    for (const v of voices) src.connect(v.band)
    src.start(t)
    next = t + length - overlap
  }
  function update(t, eye, world) {
    const rig = world?.swimmerRig,
      path = world?.encounter
    if (
      !world?.swimming ||
      !rig?.visible ||
      !path ||
      path.phase === 'quiet' ||
      !Number.isFinite(path.nearest)
    ) {
      if (lastPass !== -1 && voices)
        for (const v of voices) v.level.gain.setTargetAtTime(0, t, 0.12)
      previous = 0
      closing = energy = range = 0
      lastPass = -1
      return
    }
    const dt = previous ? Math.min(0.18, Math.max(0.001, t - previous)) : 0.05
    const p = eye.position,
      h = path.head,
      dir = path.tangent
    const dist = Math.max(1, path.nearest)
    const dy = h.y - p.y,
      dx = h.x - p.x,
      dz = h.z - p.z
    const heading = -(dx * dir.x + dy * dir.y + dz * dir.z) / dist
    const pass = lastPass !== path.pass
    // A camera can close the distance too. Use relative motion after
    // the first reading and never take a derivative across route joins.
    const radial = pass || t - previous > 0.25 ? heading * path.speed : (range - dist) / dt
    closing +=
      (Math.max(-410, Math.min(410, radial)) - closing) * (pass ? 1 : 1 - Math.exp(-dt * 6))
    range = dist
    lastPass = path.pass
    previous = t
    const yaw = eye.rotation.y,
      rx = Math.cos(yaw),
      rz = -Math.sin(yaw)
    const aim = (v) =>
      ((v.x - p.x) * rx + (v.z - p.z) * rz) /
      Math.max(32, Math.hypot(v.x - p.x, v.z - p.z, v.y - p.y))
    const headPan = aim(h)
    // Crossfade neighboring positions rather than teleporting the stereo
    // image as the closest point moves over the arch of the back.
    let nearest = Infinity,
      pan = 0,
      weights = 0
    for (const i of stations) {
      const cut = rig.cuts[i]
      const d = Math.hypot(cut.x - p.x, cut.y - p.y, cut.z - p.z)
      const w = (120 / (120 + d)) ** 4
      weights += w
      pan += w * aim(cut)
      nearest = Math.min(nearest, d)
    }
    pan /= weights
    const surge = ramp(closing, 0, 211),
      speed = clamp(path.speed / 313)
    const advance = surge * ramp(heading, -0.1, 0.83)
    const reach = 1 - ramp(dist, 294, 1380 + 240 * advance)
    const close = 1 - ramp(nearest, 138, 705)
    const cutting = 1 - ramp(nearest, 104, 376)
    const pressure = 1 - ramp(dist - Math.max(0, closing) * 0.29, 195, 576)
    const approach = path.mode === 'feint' ? 1.15 : path.mode === 'inspect' ? 1.06 : 1
    const turn = path.mode === 'evade' ? 1.23 : 1
    // Fast closure loads a pressure front. The low mass recedes sooner
    // than the shearing water of a passing or suddenly turning flank.
    const push = pressure * (0.3 + 0.44 * advance + 0.26 * surge) * approach
    const level = reach * (0.12 + 0.28 * advance) + push + 0.18 * close
    energy += (level - energy) * (1 - Math.exp(-dt * (level > energy ? 7 : 2.6)))
    const tail = rig.cuts[6]
    const after = 1 - ramp(Math.hypot(tail.x - p.x, tail.y - p.y, tail.z - p.z), 169, 657)
    if (!voices && energy + close + after < 0.001) return
    voices ??= [create(1.08, 0.25), create(0.88, 0.33), create(0.79, 0.49)]
    if (t >= next && energy + close + after > 0.002) {
      if (t - next > 0.33) next = 0
      feed(t)
    }
    // Incoherent fluctuations at two time scales, advanced on the audio clock.
    rumble += (Math.random() - 0.5 - rumble) * (1 - Math.exp(-dt * 4))
    flutter += (Math.random() - 0.5 - flutter) * (1 - Math.exp(-dt * 16))
    const wet = world.submerged ? 1 : 0.76
    const wake = close * (0.22 + 0.78 * speed) * turn
    const tune = (v, hz, amp, pan, lag) => {
      const gain = amp * wet * Math.sqrt((3 * rate * v.q) / (Math.PI * hz))
      v.level.gain.setTargetAtTime(gain, t, lag)
      v.band.frequency.setTargetAtTime(hz, t, 0.105)
      v.image.pan.setTargetAtTime(pan, t, 0.076)
    }
    tune(
      voices[0],
      58 + 29 * advance + 18 * rumble,
      0.047 * energy * (1 + 0.43 * rumble),
      0.32 * headPan,
      0.082,
    )
    tune(
      voices[1],
      141 + 80 * surge + 46 * speed + 48 * rumble,
      (0.014 * energy + 0.024 * wake + 0.012 * cutting) * (1 + 0.53 * flutter),
      0.69 * pan,
      0.058,
    )
    tune(
      voices[2],
      292 + 226 * speed + 93 * flutter,
      (0.009 * wake + 0.012 * after * turn + 0.003 * push) * (1 + 0.62 * flutter),
      0.78 * (after * aim(tail) + (1 - after) * pan),
      0.16,
    )
  }
  return update
}
