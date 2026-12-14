// Two exterior sound fields enter through the real sash locations. Room air
// stays diffuse and quiet. Source levels are linear, dimensions are inches.
const between = (lo, hi) => lo + Math.random() * (hi - lo)
const clamp = (x) => Math.max(0, Math.min(x, 1))
const rate = 24000

export function createAmbience(ctx, destination) {
  const noise = ctx.createBuffer(1, rate * 12, rate)
  const data = noise.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = between(-1, 1)
  const gain = (out, value = 0) => {
    const n = ctx.createGain()
    n.gain.value = value
    n.connect(out)
    return n
  }
  const pan = (out, value = 0) => {
    const n = ctx.createStereoPanner()
    n.pan.value = value
    n.connect(out)
    return n
  }
  const filter = (out, type, hz, q) => {
    const n = ctx.createBiquadFilter()
    n.type = type
    n.frequency.value = hz
    n.Q.value = q
    n.connect(out)
    return n
  }
  const source = (out, buffer, speed = 1) => {
    const n = ctx.createBufferSource()
    n.buffer = buffer
    n.playbackRate.value = speed
    n.connect(out)
    return n
  }

  // Uncorrelated grains of filtered air. Each has a long, smooth irregular
  // amplitude contour on a different period from its underlying noise.
  function air(out, hz, q, level, variation, period) {
    const band = filter(out, 'bandpass', hz, q)
    const amp = gain(band, level)
    const bed = source(amp, noise, between(0.84, 1.13))
    bed.loop = true
    bed.loopEnd = between(9, 12)
    bed.start(0, between(0, 9))

    const curve = ctx.createBuffer(1, 8000 * 3, 8000)
    const samples = curve.getChannelData(0)
    const steps = Math.round(90 / period)
    const values = Array.from({ length: steps }, () => between(-1, 1))
    for (let i = 0; i < samples.length; i++) {
      const p = (i * steps) / samples.length
      const j = Math.floor(p),
        t = p - j
      const w = t * t * (3 - 2 * t)
      samples[i] = level * variation * ((1 - w) * values[j] + w * values[(j + 1) % steps])
    }
    const swell = source(amp.gain, curve, between(0.027, 0.038))
    swell.loop = true
    swell.start()
  }

  const room = gain(destination)
  for (const side of [-0.52, 0.52]) {
    const direction = pan(room, side)
    air(direction, 134, 1.7, 0.017, 0.18, 5.2)
    air(direction, 420, 0.95, 0.0038, 0.22, 3.8)
  }
  function facade() {
    const level = gain(destination)
    const direction = pan(level)
    const inlet = filter(direction, 'lowpass', 1200, -2)
    return { level, direction, inlet }
  }
  const street = facade(),
    court = facade()
  air(street.inlet, 168, 1.27, 0.032, 0.41, 4)
  air(street.inlet, 690, 0.82, 0.005, 0.67, 2.3)
  air(court.inlet, 258, 1.17, 0.018, 0.49, 3.1)
  air(court.inlet, 1350, 1.32, 0.004, 0.81, 1.4)
  air(court.inlet, 3100, 1.7, 0.0025, 0.88, 0.45)
  const song = gain(court.inlet)

  // Use the audio clock so tab suspension also pauses the spacing of events.
  // Only schedule one cue at a time; no timers running on a muted page.
  const tick = ctx.createBuffer(1, 1, rate)
  function after(seconds, cue) {
    const timer = source(destination, tick)
    timer.onended = () => {
      if (ctx.state !== 'closed') cue()
    }
    timer.start(ctx.currentTime + seconds)
  }
  let day = 1,
    chorus = 0,
    leftToRight = 1
  function pass() {
    const now = ctx.currentTime + 0.03
    const span = between(5, 8)
    const t = now + span * 0.46
    const path = pan(street.inlet)
    const from = (Math.random() < 0.5 ? -1 : 1) * 0.39 * leftToRight
    path.pan.setValueAtTime(from, now)
    path.pan.linearRampToValueAtTime(from * 0.72, t - 1)
    path.pan.linearRampToValueAtTime(-from, t + 1.8)
    // Rolling tread and the shorter, brighter swish of tires on pavement.
    const strength = between(0.8, 1.18)
    for (const [hz, q, level, width] of [
      [102, 7, 0.18, 1.15],
      [208, 1.65, 0.09, 1],
      [910, 1.35, 0.05, 0.75],
    ]) {
      const body = filter(path, 'bandpass', hz, q)
      const volume = gain(body)
      const n = source(volume, noise, between(0.91, 1.06))
      const freq = hz * between(0.86, 1.2)
      body.frequency.setValueAtTime(freq * 1.05, t - 0.75)
      body.frequency.exponentialRampToValueAtTime(freq * 0.94, t + 0.75)
      const peak = level * strength
      volume.gain.setValueAtTime(0, now)
      volume.gain.linearRampToValueAtTime(0.25 * peak, t - width * 1.6)
      volume.gain.exponentialRampToValueAtTime(peak, t - width * 0.35)
      volume.gain.exponentialRampToValueAtTime(0.18 * peak, t + width * 1.7)
      volume.gain.linearRampToValueAtTime(0, now + span)
      n.start(now, between(0, 2))
      n.stop(now + span)
    }
    after(span + between(13, 32) * (2.4 - day * 1.4), pass)
  }

  // Tiny irregular phrases, each with its own pitch contour, flutter and
  // reflected copy. Synthesis at cue time keeps setup light on mobile.
  function birds() {
    if (day < 0.14) return after(5, birds)
    const phrase = ctx.createBuffer(1, rate * 2, rate)
    const y = phrase.getChannelData(0)
    const base = between(2550, 3530)
    const count = Math.round(between(2, 5))
    const distance = between(0.008, 0.016)
    let start = 0
    for (let j = 0; j < count; j++) {
      const length = between(0.063, 0.14)
      const pitch = base * between(0.92, 1.09)
      const slope = between(-0.46, 0.25)
      const peak = between(0.1, 0.38)
      const level = between(0.55, 1) * distance
      let phase = 0
      for (let i = 0; i < rate * length; i++) {
        const t = i / rate,
          p = t / length
        const flutter = Math.sin(t * 246)
        const frequency = pitch * (1 + slope * p + peak * Math.sin(4.2 * p) + 0.022 * flutter)
        phase += ((2 * Math.PI) / rate) * frequency + between(-0.055, 0.055)
        const envelope = Math.sin(Math.PI * p) * (1 - p * 0.45) * (1 + 0.27 * flutter)
        const v = level * envelope * (Math.sin(phase) + 0.12 * Math.sin(phase * 2))
        y[start + i] += v
        y[start + i + 937] += v * 0.31
        y[start + i + 1653] += v * 0.13
      }
      start += Math.floor(rate * (length + between(0.027, 0.16)))
    }
    source(pan(song, between(-0.5, 0.5)), phrase).start()
    after(between(9, 26) / (1 + chorus), birds)
  }
  after(between(2.2, 5), birds)
  after(between(7, 12), pass)

  return function update({ x, z, yaw, minute, walk, windows, rise = 375, set = 1125 }) {
    day = clamp(Math.min(minute - rise + 28, set + 24 - minute) / 58)
    chorus = clamp(1 - Math.abs(minute - rise - 22) / 90)
    leftToRight = walk ? Math.cos(yaw) : 0.8
    const smooth = (param, value) => param.setTargetAtTime(value, ctx.currentTime, 0.17)
    smooth(room.gain, walk ? 1 : 0.45)
    smooth(song.gain, day)
    for (const side of [street, court]) {
      let weight = 0,
        direction = 0,
        near = 0,
        opening = 0
      for (const w of windows) {
        // Both street-facing window groups have z >= 302. The east sash faces the garden.
        const facesStreet = w.z > 250
        if ((side === street) !== facesStreet) continue
        const dx = w.x - x,
          dz = w.z - z
        const d = Math.hypot(dx, dz, 30)
        const proximity = 1 / (1 + (d / 125) ** 2)
        const amount = proximity * proximity * (1 + w.open * 4)
        near = Math.max(near, proximity)
        opening = Math.max(opening, proximity * Math.sqrt(clamp(w.open)))
        direction += (amount * (dx * Math.cos(yaw) - dz * Math.sin(yaw))) / d
        weight += amount
      }
      const level = walk ? 0.23 + near * 0.34 + opening * 0.91 : 0.16
      smooth(side.level.gain, level * (side === street ? 0.63 + 0.37 * day : 0.88 + 0.12 * day))
      smooth(side.inlet.frequency, walk ? 620 + near * 910 + opening * 6700 : 960)
      smooth(side.direction.pan, walk && weight ? (direction / weight) * 0.52 : 0)
    }
  }
}
