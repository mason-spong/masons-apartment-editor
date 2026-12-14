import { relayTimes as trips } from './reservoirPower.js'
import { breakerSound } from './breakerSound.js'
import { pressureSound } from './pressureSound.js'
import { takeFoley } from './recordings.js'
import { sound } from './sound.js'
import { take, tread, splash, knock, mechanism, contactor } from './hauntAudioVoices.js'

const rnd = (a, b) => a + (b - a) * Math.random()
const choose = (arr) => arr[Math.floor(Math.random() * arr.length)]
const clamp = (x) => Math.min(1, Math.max(0, x))
const names = [
  'Alterations',
  'The claims office',
  'Vacancy',
  'Municipal baths',
  'Laundry service',
  'Tomorrow’s birthday',
  'Deep storage',
  'The other side',
]
// The mix moves from close, muffled interiors to long concrete and water
// reflections. Long decay belongs to the space, not to the source samples.
const acoustics = [
  // Air ducts / transformers. Frequency, hum level, wetness and hall send.
  [191, 0.0032, 0.23, 0.015],
  [258, 0.0053, 0.19, 0.022],
  [125, 0.0012, 0.28, 0.18],
  [423, 0.0007, 0.31, 0.64],
  [146, 0.0048, 0.34, 0.51],
  [206, 0.0013, 0.3, 0.25],
  [142, 0.0011, 0.28, 0.66],
  [83, 0.0004, 0.16, 0.91],
  [69, 0.0001, 0.09, 0.84],
]
// Local fixture offsets in the 720-inch rooms, then time and gain of
// the first lateral reflection. The open reservoir has no room grid.
const fixtures = [
  [84, 120, 0.012, 0.14],
  [145, 154, 0.022, 0.19],
  [69, 203, 0.036, 0.16],
  [284, 112, 0.071, 0.42],
  [103, 123, 0.029, 0.33],
  [152, 193, 0.049, 0.24],
  [156, 163, 0.093, 0.34],
  [131, 123, 0.141, 0.38],
  [0, 0, 0.274, 0.32],
]

function response(ctx, main, deep) {
  const fs = ctx.sampleRate
  const ir = ctx.createBuffer(2, Math.floor(fs * (deep ? 3.93 : 0.67)), fs)
  for (let c = 0; c < 2; c++) {
    const data = ir.getChannelData(c)
    const predelay = deep ? 0.051 : 0.009
    const taps = deep
      ? [0.068, 0.091, 0.128, 0.153, 0.23, 0.29, 0.33, 0.433]
      : [0.01, 0.018, 0.022, 0.033, 0.047, 0.069]
    // Hard early returns diverge before energy builds in the diffuse tail.
    taps.forEach((t, i) => {
      data[Math.floor((t + ((i + c) % 2) * (deep ? 0.009 : 0.003)) * fs)] =
        (deep ? 0.4 : 0.51) * 0.81 ** i * (i % 3 === 1 ? -1 : 1)
    })
    let filtered = 0,
      dark = 0,
      gain = (deep ? 0.0108 : 0.03) * Math.sqrt(48000 / fs)
    const decay = Math.exp(-1 / (fs * (deep ? 0.62 : 0.112)))
    for (let i = Math.floor(predelay * fs); i < data.length; i++) {
      const white = Math.random() * 2 - 1
      filtered += (white - filtered) * (deep ? 0.32 : 0.58)
      dark += (filtered - dark) * 0.17
      const t = i / fs - predelay
      data[i] += gain * (dark + filtered * 0.64 + white * 0.15) * Math.min(1, t * (deep ? 12 : 67))
      gain *= decay
    }
  }
  const conv = ctx.createConvolver()
  conv.normalize = false
  conv.buffer = ir
  const low = ctx.createBiquadFilter()
  low.type = 'highpass'
  low.frequency.value = deep ? 129 : 90
  low.Q.value = 0.56
  conv.connect(low).connect(main)
  return conv
}

// All sounds are scheduled against the audio clock. A slow animation frame
// never queues a backlog of Foley or restarts all layers at the same instant.
function engine({ ctx, master }) {
  const gain = (out, value) => {
    const g = ctx.createGain()
    g.gain.value = value
    g.connect(out)
    return g
  }
  const cutoff = ctx.createBiquadFilter()
  cutoff.frequency.value = 17600
  cutoff.Q.value = -2
  cutoff.connect(master)
  const main = gain(cutoff, 0.94)
  const wall = response(ctx, main, false),
    vault = response(ctx, main, true)
  // A high-pass return keeps the direct foot and pressure transients solid
  // without building subsonic energy in the long tail.
  const dry = ctx.createBiquadFilter()
  dry.type = 'highpass'
  dry.frequency.value = 32
  dry.Q.value = 0.63
  dry.connect(main)
  const mix = gain(dry, 1),
    close = gain(wall, 0.22),
    distant = gain(vault, 0.22)
  const pressure = pressureSound(ctx, mix, distant)
  const breakers = breakerSound(ctx, mix, distant, take)
  const air = gain(mix, 1)
  const roomSend = gain(close, 1)
  roomSend.connect(distant)
  const noise = ctx.createBuffer(1, 24000 * 10, 24000)
  const white = noise.getChannelData(0)
  for (let i = 0; i < white.length; i++) white[i] = Math.random() * 2 - 1
  const live = new Set()
  let eye,
    world,
    zone = -1,
    nextIsFixture = true,
    irisOpen = false,
    focused = false,
    foot = 1
  let lastBed = -12,
    nextBed = 0,
    nextEvent = 0,
    nextWater = 0,
    nextPresence = 0
  let lastUpdate = -1,
    turn = 0,
    breath = 0,
    lastThreat = 0
  let lastGlimpse = -30,
    cycle = 0,
    paused = false
  let lastMove = 0,
    echoed = false
  const now = () => ctx.currentTime

  function place(o, first) {
    const p = eye.position
    const x = o.x - p.x,
      z = o.z - p.z
    const d = Math.hypot(x, z)
    const yaw = eye.rotation.y
    const pan = (x * Math.cos(yaw) - z * Math.sin(yaw)) / Math.max(d, 33)
    const back = (x * Math.sin(yaw) + z * Math.cos(yaw)) / Math.max(d, 33)
    const target = (param, value) => {
      if (first) param.value = value
      else param.setTargetAtTime(value, now(), 0.055)
    }
    target(o.dir.pan, 0.89 * pan)
    target(
      o.filter.frequency,
      Math.max(600, 17800 / (1 + Math.max(0, d - 42) * 0.009 + Math.max(0, back) * 3.2)),
    )
    target(o.near.gain, 1 / (1 + Math.max(0, d - 40) / 168))
  }
  // A group of transients from one source shares an image in world space.
  // Dry level and treble fall with distance, while reflections persist.
  function field(position, volume = 1, wet = 1, duration = 4, bed = false) {
    const p = ctx.createStereoPanner()
    const out = bed ? air : mix
    const near = gain(out, 1)
    p.connect(near)
    if (wet && bed) {
      p.connect(gain(roomSend, wet))
    } else if (wet) {
      const send = gain(close, wet)
      send.connect(distant)
      p.connect(send)
    }
    const filter = ctx.createBiquadFilter()
    filter.Q.value = -4
    filter.frequency.value = 15500
    filter.connect(p)
    if (typeof position === 'number') p.pan.value = position
    else {
      const o = { dir: p, near, filter, x: position.x, z: position.z, until: now() + duration }
      live.add(o)
      place(o, true)
    }
    return gain(filter, volume)
  }
  function around(distance = 240) {
    const a = rnd(-Math.PI, Math.PI)
    return {
      x: eye.position.x + Math.cos(a) * distance,
      z: eye.position.z + Math.sin(a) * distance,
    }
  }
  function sample(output, buffer, volume = 1, delay = 0, pitch = 1) {
    const source = ctx.createBufferSource()
    source.buffer = buffer
    source.playbackRate.value = pitch
    source.connect(gain(output, volume))
    source.start(now() + delay)
  }
  function shape(output, at, len, amp, attack, sustain) {
    const env = gain(output, 0)
    const t = at + Math.min(len * 0.83, attack)
    env.gain.setValueAtTime(0, at)
    env.gain.linearRampToValueAtTime(amp, t)
    if (sustain) {
      env.gain.linearRampToValueAtTime(amp * 0.69, t + (at + len - t) * 0.56)
      env.gain.linearRampToValueAtTime(0, at + len)
    } else {
      env.gain.exponentialRampToValueAtTime(0.000003, at + len)
    }
    return env
  }
  function tone(output, delay, f, end, len, amp, attack = 0.01, drift = 0, held = false) {
    const t = now() + delay
    const src = ctx.createOscillator()
    src.frequency.setValueAtTime(f, t)
    src.frequency.exponentialRampToValueAtTime(end, t + len)
    src.connect(shape(output, t, len, amp, attack, held))
    if (drift) {
      const w = ctx.createOscillator()
      w.frequency.value = rnd(0.34, 1.79)
      w.connect(gain(src.detune, drift))
      w.start(t)
      w.stop(t + len + 0.004)
    }
    src.start(t)
    src.stop(t + len + 0.005)
  }
  // White noise through a moving resonant band. Normalize energy for both
  // centre and bandwidth, so a rising wash does not suddenly turn abrasive.
  function wash(output, delay, f, end, len, amp, q, attack, held = true) {
    const t = now() + delay
    const n = ctx.createBufferSource()
    n.buffer = noise
    n.loop = true
    n.playbackRate.value = rnd(0.89, 1.16)
    const band = ctx.createBiquadFilter()
    band.type = 'bandpass'
    band.frequency.setValueAtTime(f, t)
    band.frequency.exponentialRampToValueAtTime(end, t + len)
    band.Q.value = q
    const norm = Math.sqrt((24000 * q) / (Math.PI * Math.sqrt(f * end)))
    n.connect(band).connect(shape(output, t, len, amp * norm, attack, held))
    n.start(t, rnd(0, 8))
    n.stop(t + len + 0.015)
  }
  function spaceBed(t) {
    lastBed = t
    const [hz, hum] = world.gallery ? [242, 0.0024] : acoustics[zone]
    const cavern = zone >= 7
    const span = rnd(5.3, 8.7)
    const quiet = zone === 2 || zone === 5
    // Fresh swells with mismatched envelopes, including broad holes in the
    // spectrum where a nearby, specific sound can cut through.
    const level = (quiet || cavern ? 0.0021 : 0.0035) * rnd(0.49, 1.09)
    for (const side of [-1, 1]) {
      const dir = field(rnd(0.33, 0.89) * side, 1, 0.075, span, true)
      const band = hz * rnd(0.8, 1.12)
      wash(dir, 0, band, band * 0.94, span, level, rnd(2.1, 5.8), span * 0.37)
    }
    const anchor = {
      x: 144 * Math.round(eye.position.x / 144),
      z: 144 * Math.round(eye.position.z / 144),
    }
    const duct = field(anchor, 1, 0.55, span + 1, true)
    const speed = zone === 4 ? 44.22 : 60
    for (const [i, ratio] of [1, 2, 4.004, 6.02].entries())
      tone(
        duct,
        i * 0.052,
        speed * ratio,
        speed * ratio * 0.999,
        span,
        hum * [0.8, 1, 0.31, 0.18][i],
        1.19,
        0.85,
        true,
      )
    wash(duct, 0.32, 235, 213, span * 0.88, hum * 0.78, 10, 2.14)
    if (zone === 1 || zone === 0) wash(duct, 0, 1706, 1717, span * 0.72, hum * 0.14, 27, 0.66)
    if (zone === 8 || zone === 3) {
      // Reflected distant water persists between individual ripples. Keep
      // its perspective below the catwalk and behind the listener in the pool.
      const lap = field(around(zone === 8 ? 320 : 174), 0.43, 1.24, span + 2, true)
      wash(lap, 0, 336, 166, span, 0.012, 0.85, 1.6)
      wash(lap, 0.13, 920, 1530, span * 0.91, 0.004, 0.66, 2.1)
      const swell = takeFoley('paddle')
      if (swell) sample(lap, swell, 0.19, rnd(0.3, 1.4), rnd(0.42, 0.58))
    }
    if (cavern || zone === 3) {
      const sub = field(rnd(-0.16, 0.16), 0.54, 0.22, span + 1, true)
      const hz = zone === 8 ? 38.8 : 55
      tone(sub, 0, hz, hz * 0.987, span, 0.011, span * 0.27, 5, true)
      tone(sub, 0.41, hz * 2.016, hz * 2, span * 0.89, 0.006, span * 0.42, 6, true)
      wash(sub, 0, 75, 49, span, 0.008, 2.8, 1.83)
    }
    nextBed = t + span * rnd(0.71, 0.98)
  }
  // A slowly buckling girder. The fundamental moves but the enclosure
  // rings in fixed bands. Far away it can also read as something alive.
  function strain(pos, strength = 1, large = false) {
    const out = field(pos, strength, 1.1, 6)
    const f = large ? rnd(49, 68) : rnd(97, 157)
    const ratio = large ? rnd(0.51, 0.78) : rnd(0.72, 1.2)
    const len = large ? rnd(3.66, 5.5) : rnd(1.14, 2.5)
    const rise = len * rnd(0.24, 0.51)
    const throat = ctx.createBiquadFilter()
    throat.type = 'peaking'
    throat.frequency.setValueAtTime(f * 3.1, now())
    throat.frequency.exponentialRampToValueAtTime(f * 5.9, now() + len)
    throat.Q.value = 2.9
    throat.gain.value = 5
    throat.connect(out)
    for (const [i, m] of [1, 2.006, 3.002, 4.093, 5.004, 7.03, 11.76].entries()) {
      const start = f * m
      tone(
        throat,
        i * 0.039,
        start,
        start * ratio,
        len * (1 - i * 0.059),
        0.0165 / (1 + i * 0.64),
        rise * 0.79,
        rnd(16, 41),
        true,
      )
    }
    wash(out, 0.04, f * 2, f * ratio * 2, len, 0.009, 3.2, rise)
    wash(out, 0.15, 967, 352, len * 0.69, 0.0028, 8, rise * 0.6)
    for (let i = 0; i < 6; i++) {
      const s = f * rnd(1.96, 2.23)
      tone(out, rise + i * 0.041, s, s * 0.93, 0.26, 0.009, 0.018, 70)
    }
  }
  // A short starter knock travels down the fluorescent banks. A quieter
  // second pass restores the ballast buzz in the same order as the lights.
  function officeRelay() {
    for (let i = 0; i < 6; i++) {
      const panel = field({ x: 192, z: -576 - i * 96 }, 0.64, 0.45, 6)
      for (const delay of [i * 0.26, i * 0.26 + 2.92]) {
        wash(panel, delay, 1280, 610, 0.104, 0.026, 1.68, 0.002, false)
        tone(panel, delay + 0.006, 205, 111, 0.23, 0.025, 0.004)
        wash(panel, delay + 0.037, 3600, 1770, 0.075, 0.009, 3.8, 0.003, false)
      }
      tone(panel, i * 0.26 + 2.99, 121.3, 119.9, 1.02, 0.008, 0.072, 0.49)
      wash(panel, i * 0.26 + 2.95, 1780, 1440, 0.36, 0.004, 5.5, 0.046)
    }
    const wake = field({ x: 405, z: -768 }, 0.57, 1.03, 6)
    wash(wake, 0.36, 114, 52, 4.8, 0.038, 2.25, 1.17)
    sample(wake, splash(ctx, 0.21), 0.63, 0.64, 0.63)
  }
  // Drive the breakers from the visible rows, never from a sequence of
  // delayed samples. A pause or a muted crossing can't queue a second wave.
  let bank = -1,
    ballast
  function outage(t, mutedThrough) {
    if (paused || (!world?.abyss && !ballast && bank < 0)) return
    const age = world?.outageAge ?? -1
    const row = trips.findLastIndex((at) => at <= age)
    const last = row === trips.length - 1
    const powered = !!world?.abyss && !last
    if (row === bank && powered === !!ballast) return
    const advancing = row > bank
    bank = row
    const near = (row + 1) / trips.length
    const starting = !ballast
    if (powered && !ballast) {
      const src = ctx.createOscillator()
      src.frequency.value = 60
      const hum = new Float32Array([0, 0.35, 1, 0, 0.36, 0, 0.23, 0, 0.12])
      src.setPeriodicWave(ctx.createPeriodicWave(new Float32Array(hum.length), hum))
      const level = field(0, 0, 0.38, 0, true)
      src.connect(level)
      src.start(t)
      ballast = { src, level }
    }
    if (ballast && !powered) {
      ballast.level.gain.setTargetAtTime(0, t, last ? 0.012 : 0.05)
      ballast.src.stop(t + 0.25)
      ballast = null
    }
    ballast?.level.gain.setTargetAtTime(0.009 * (1 - 0.6 * near), t, starting ? 0.33 : 0.036)
    if (!advancing || mutedThrough >= trips[row] || age - trips[row] > 0.13) return
    // Across the water the diffuse return dominates. The nearer banks
    // resolve into individual steel impacts, then a dry overhead snap.
    const side = (row % 2 ? 1 : -1) * (last ? 0.09 : 0.31)
    const pan = side * Math.cos(eye.rotation.y) + (1 - near) * 0.52 * Math.sin(eye.rotation.y)
    const out = field(pan, last ? 1.04 : 0.23 + 0.57 * near ** 2, 1.57 - near)
    const low = ctx.createBiquadFilter()
    low.frequency.value = 590 + 9150 * near ** 3
    low.Q.value = -3
    low.connect(out)
    sample(low, contactor(ctx, last))
    nextEvent = Math.max(nextEvent, t + 3.6)
  }
  function water(t) {
    const deep = zone === 8
    const side = turn++ % 2 ? 1 : -1
    const pos = around(rnd(73, 331))
    const out = field(pos, rnd(0.46, 0.74), 0.82, 4, true)
    const strong = Math.random() < (deep ? 0.24 : 0.1)
    if (strong) {
      sample(out, splash(ctx, deep ? rnd(0.46, 0.8) : rnd(0.16, 0.46)), 0.59, 0, deep ? 0.8 : 1)
      const lap = field(side * 0.76, 0.54, 0.43, 3, true)
      wash(lap, 0.01, 150, 260, 2.3, 0.008, 1.86, 0.91)
    } else {
      sample(out, splash(ctx, 0), 1)
      if (Math.random() < 0.47) sample(out, splash(ctx, 0), 0.54, rnd(0.113, 0.47), 1.08)
    }
    nextWater = t + (strong ? rnd(4.1, 7.2) : rnd(1.47, 4.3))
  }
  function fixture() {
    const [dx, dz, delay, reflection] = fixtures[zone]
    const { x, z } = eye.position
    const cx = 720 * Math.round(x / 720)
    const cz = 720 * Math.round(z / 720)
    const pos =
      zone === 8
        ? around(354)
        : {
            x: cx + choose([-dx, dx]),
            z: cz + (z > cz ? dz : -dz) + (zone === 4 ? 30 : 0),
          }
    const hit = mechanism(ctx, zone)
    const speed = rnd(0.91, 1.07)
    sample(field(pos, 0.68, 0.92, 4, true), hit, 1, 0, speed)
    const bounce = { x: 2 * x - pos.x, z: pos.z }
    sample(field(bounce, 0.68, 0, 4.5, true), hit, reflection, delay, speed)
  }
  function event(t) {
    nextEvent = t + rnd(7.2, 14.1)
    nextWater = Math.max(nextWater, t + 3.6)
    if (nextIsFixture) {
      nextIsFixture = false
      return fixture()
    }
    nextIsFixture = true
    const position = around(rnd(137, 407))
    const out = field(position, 0.69, 1.34, 6, true)
    const roll = Math.random()
    if (roll < 0.33 || (zone === 8 && roll < 0.61)) strain(position, 0.55, zone >= 6)
    else if (roll < 0.44 && zone !== 8) {
      // Sometimes, after the player stops, another pair takes a few steps.
      for (let i = 0; i < 3; i++)
        sample(
          out,
          tread(ctx, zone, false, i % 2 ? 1 : -1),
          0.68 + rnd(-0.12, 0.12),
          i * rnd(0.47, 0.65),
          0.88,
        )
    } else {
      const heavy = zone >= 6 || roll > 0.91
      sample(out, knock(ctx, heavy), 0.74)
      if (roll > 0.83) sample(out, knock(ctx, false), 0.35, rnd(0.24, 0.54), 0.82)
    }
  }
  // The surface breaks at the player's leg. The wake stays where it was
  // made, so the softer return rolls behind you as you continue forward.
  function wade(pos, fast, depth, starting) {
    const yaw = eye.rotation.y
    const side = foot * rnd(10, 17)
    const point = {
      x: pos.x + side * Math.cos(yaw),
      z: pos.z - side * Math.sin(yaw),
    }
    const power = (starting ? 0.6 : 1) * Math.sqrt(depth) * rnd(0.76, 0.99) * (fast ? 1.12 : 1)
    const wake = field(point, power, 0.72, 2)
    const size = (0.17 + depth * 0.49) * rnd(0.81, 1.08)
    const rate = rnd(0.91, 1.09) - 0.18 * depth
    const clip = takeFoley('wade')
    if (clip) {
      const pull = takeFoley('paddle')
      const roll = Math.random()
      const level = roll < 0.24 ? 0.33 : fast ? 0.5 : 0.69
      sample(wake, clip, level * rnd(0.77, 1.13), rnd(0.003, 0.083), rate + rnd(0.026, 0.22))
      if (pull && roll < 0.24) sample(wake, pull, 0.35, rnd(0.046, 0.18), rate * 1.15)
    }
    sample(wake, splash(ctx, size), clip ? 0.087 : 0.52, 0, rate)
    // A sheet of displaced water folds back in, then beads fall from it.
    const delay = rnd(0.14, 0.25) * (fast ? 0.71 : 1)
    wash(
      wake,
      delay,
      rnd(310, 450),
      rnd(610, 870),
      0.32 + size * 0.58,
      clip ? 0.002 : 0.01,
      1.3,
      0.11,
    )
    sample(wake, splash(ctx, size * 0.36), clip ? 0.14 : 0.42, delay, rate * 1.27)
    const drops = fast ? 3 : choose([1, 2, 3])
    for (let i = 0; i < drops; i++) {
      const drop = splash(ctx, 0)
      const level = rnd(0.16, 0.34) / (1 + i)
      sample(wake, drop, level, delay + rnd(0.1, 0.27) + i * 0.19, rnd(0.84, 1.52))
    }
  }
  function step(pos, fast) {
    if (paused || !world) return
    foot = -foot
    const starting = now() - lastMove > 1.25
    lastMove = now()
    echoed = false

    if (world.swimming) {
      if (now() < nextPull) return
      nextPull = now() + (fast ? 0.38 : 0.54)
      const hand = field(0.33 * foot, 0.88, 0.43)
      const blade = takeFoley('paddle')
      if (blade) sample(hand, blade, 0.73, 0, rnd(0.83, 1.18))
      sample(hand, splash(ctx, 0.67), blade ? 0.26 : 0.72, 0.09, 0.91)
      wash(hand, 0.04, 420, 148, 0.69, 0.029, 1.3, 0.14)
      return
    }
    if (world.grounded === false || world.climbing || world.sliding) return
    const out = field(0.119 * foot, fast ? 0.82 : 0.66, 0.81)
    const depth = clamp(world.wading || 0)
    const ground = [
      'wood',
      'carpet',
      'carpet',
      'tile',
      'concrete',
      'tile',
      'concrete',
      'tile',
      'concrete',
    ][zone]
    const muffled = ground === 'carpet'
    const ceramic = zone === 3
    // Shift pressure between the heel and ball. A light landing leaves
    // no heel click, while a planted foot excites the support below.
    const plant = Math.random()
    const shoe = takeFoley(ceramic && plant < 0.48 ? 'concrete' : ground)
    const weight = (fast ? 0.82 : 1) * (1 - depth * 0.97) * rnd(0.82, 1.09)
    const banquet = zone === 5
    if (shoe && banquet) {
      // Keep the natural tile strike. Taper the separate toe clicks in
      // some takes so a single stride never becomes two audible steps.
      const strike = gain(out, 1)
      const t = now()
      strike.gain.setValueAtTime(1, t + 0.028)
      strike.gain.exponentialRampToValueAtTime(0.17, t + 0.106)
      strike.gain.exponentialRampToValueAtTime(0.0001, t + 0.2)
      sample(strike, shoe, weight * 0.65, 0, (fast ? 1.07 : 0.98) + rnd(-0.05, 0.05))
    } else if (shoe) {
      let sole = out
      if (muffled || ceramic || zone === 8) {
        sole = ctx.createBiquadFilter()
        sole.frequency.value = muffled
          ? rnd(1350, 2350)
          : ceramic
            ? rnd(1290, 5480)
            : rnd(1050, 1850)
        sole.Q.value = -3
        sole.connect(out)
        if (muffled) {
          // Felt absorbs the heel strike. Let the brush of the toe carry.
          const felt = ctx.createBiquadFilter()
          felt.type = 'lowshelf'
          felt.frequency.value = 360
          felt.gain.value = -6
          felt.connect(sole)
          sole = felt
        }
      }
      sample(
        sole,
        shoe,
        weight * (muffled ? rnd(0.26, 0.46) : zone === 8 ? 0.31 : ceramic ? rnd(0.48, 0.69) : 0.82),
        rnd(0.001, 0.024),
        (fast ? 1.11 : 0.96) + foot * 0.025 + rnd(-0.09, 0.07),
      )
    }
    if (ceramic && depth > 0 && !world.gallery && plant < 0.7) {
      // Shallow tile gives a short spray, distinct from a fully submerged leg.
      const drops = takeFoley('wade')
      if (drops) {
        const tail = gain(out, 0)
        const start = now() + rnd(0.036, 0.129)
        tail.gain.setValueAtTime(0, start)
        tail.gain.linearRampToValueAtTime(weight * rnd(0.11, 0.25), start + 0.029)
        tail.gain.exponentialRampToValueAtTime(0.00001, start + rnd(0.16, 0.35))
        sample(tail, drops, 1, start - now(), rnd(1.16, 1.42))
      }
    }
    const flex = banquet
      ? 0.39
      : zone === 8
        ? 0.56
        : zone === 6
          ? 0.24
          : ceramic || muffled
            ? 0.23
            : 0.117
    sample(out, tread(ctx, zone, fast, foot), weight * (shoe ? flex : banquet ? 0.83 : 0.63))
    if (depth) wade(pos, fast, depth, starting)
    breath = Math.min(1, breath + (fast ? 0.073 : 0.012))
  }
  function presence(t) {
    if (zone === 3 && !echoed && t - lastMove > 1.02 && t - lastMove < 1.21) {
      echoed = true
      if (world.gallery) {
        if (world.wading > 0) {
          const trail = field(around(61), 0.47 * world.wading, 0.93, 4.7)
          const drift = takeFoley('paddle')
          if (drift) sample(trail, drift, 0.6, 0, 0.68)
          const ripple = takeFoley('wade')
          if (ripple) sample(trail, ripple, 0.21, 1.17, 0.67)
          wash(trail, 0, 567, 192, 2.93, 0.008, 0.75, 0.32)
          sample(trail, splash(ctx, 0.21), 0.72, 0, 0.74)
          sample(trail, splash(ctx, 0), 0.24, rnd(0.6, 1.1), 1.26)
        }
      } else {
        const trail = field(around(106), 0.67, 1.16)
        sample(trail, splash(ctx, 0.27), 0.64)
        sample(trail, splash(ctx, 0.11), 0.41, 0.48)
      }
    }
    const iris = world.iris
    const opening = iris?.z > (irisOpen ? 0.015 : 0.12)
    const inReservoir = world.abyss && world.swimming
    if (inReservoir) irisOpen = opening
    else if (iris && opening !== irisOpen) {
      irisOpen = opening
      const lens = field({ x: iris.x, z: iris.y }, 0.81, 0.76, 5)
      if (opening) {
        // Two resonances converge as the pupil becomes visible.
        tone(lens, 0, 52, 39, 4, 0.031, 1.36, 4, true)
        tone(lens, 0.14, 149, 113, 3.6, 0.014, 1.52, 6, true)
        tone(lens, 0.35, 92, 112, 3.3, 0.012, 1.34, 2, true)
      } else {
        tone(lens, 0, 109, 32, 1.63, 0.035, 0.13)
      }
    }
    const pulse = clamp(world.visitor?.z ?? world.pulse ?? 0),
      sight = clamp(world.sight || 0)
    const threat = Math.max(sight, pulse)
    const fear = Math.max(threat, (iris?.z || 0) * 0.84)
    const focus = fear > 0.09 || opening
    if (focused !== !!focus) {
      focused = !!focus
      for (const bus of [air, roomSend])
        bus.gain.setTargetAtTime(focused ? 0.34 : 1, t, focused ? 0.26 : 1.2)
    }
    if (focused) {
      nextEvent = Math.max(nextEvent, t + 2.3)
      nextWater = Math.max(nextWater, t + 1.6)
    }
    if (!inReservoir && threat > 0.22 && lastThreat <= 0.22 && t - lastGlimpse > 5 && !opening) {
      lastGlimpse = t
      const near = world.visitor ? { x: world.visitor.x, z: world.visitor.y } : around(99)
      if (world.gallery) officeRelay()
      else if (world.abyss) {
        strain(near, 0.89, true)
        const press = field(near, 0.74, 1.23)
        tone(press, 0.07, 72, 37, 2.22, 0.046, 0.51, 8, true)
      } else {
        strain(near, 0.64, false)
        if (zone === 2 || zone === 6) sample(field(near, 0.74, 0.84), mechanism(ctx, zone))
        else sample(field(near, 0.52, 0.83), knock(ctx, zone > 3))
      }
    }
    lastThreat = threat
    breath = Math.max(0, breath - 0.0037)
    if (inReservoir || t < nextPresence) return
    const tension = Math.max(fear, breath * 0.5)
    if (tension < 0.21) return
    const out = field(-0.19, 0.61 * tension, 0.19)
    tone(out, 0, 97, 48, 0.38, 0.052, 0.038)
    tone(out, 0.194, 80, 44, 0.42, 0.029, 0.042)
    wash(out, 0, 143, 76, 0.36, 0.014, 1.1, 0.119)
    if (cycle++ % 3 === 1) {
      wash(out, 0.18, 1040, 410, 1.07, 0.006, 0.96, 0.35)
      wash(out, 0.32, 410, 350, 1.08, 0.004, 4, 0.27)
    }
    nextPresence = t + 1.03 - 0.43 * tension
  }
  // Low-frequency pressure and the high-frequency loss of the interface
  // follow the exact eye/water intersection used by the rendering pass.
  let under = false,
    swimming = false,
    sliding = false,
    pulling = false,
    landing = 0,
    nextAir = 0,
    nextPull = 0,
    nextSlide = 0,
    lastMix = -1
  let beat = -1
  function movement(t) {
    if (world.space >= 40 && world.clock != null) {
      const i = Math.floor((world.clock * 1.17) / Math.PI + 0.5)
      if (beat !== i) {
        const clock = field({ x: 2520, z: -1440 }, 0.73, 1.23, 3)
        const freq = i % 2 ? 491 : 387
        tone(clock, 0, freq, freq * 0.988, 0.56, 0.016, 0.003)
        tone(clock, 0.025, 148, 145, 0.85, 0.021, 0.003)
        tone(clock, 0.027, freq * 2.3, freq * 2.22, 0.74, 0.006, 0.006)
        wash(clock, 0.002, 1967, 720, 0.19, 0.029, 1.17, 0.004, false)
        wash(clock, 0.048, 1320, 280, 0.33, 0.012, 1.47, 0.004, false)
        beat = i
      }
    }
    const d = clamp(world.immersion || 0)
    if (d !== lastMix) {
      cutoff.frequency.setTargetAtTime(17600 * Math.pow(0.036, d), t, 0.049)
      lastMix = d
    }
    if (world.swimming && !swimming) {
      const force = clamp(Math.abs(landing) / 192)
      const surge = field(0, 0.73 + force * 0.41, 1)
      sample(surge, splash(ctx, 0.97), 0.63, 0, 0.7)
      const pull = takeFoley('paddle')
      if (pull) sample(surge, pull, 0.75, 0.08, 0.82)
      wash(surge, 0.01, 115, 480, 1.15, 0.037 + 0.036 * force, 1.1, 0.039, false)
      tone(surge, 0, 137, 44, 0.71, 0.049, 0.02)
    }
    landing = world.velocityY || 0
    swimming = world.swimming
    if (under !== world.submerged) {
      under = world.submerged
      const surface = field(0.04, 1, 0.29)
      wash(surface, 0, under ? 860 : 240, under ? 114 : 1740, 0.76, 0.027, 0.87, 0.088, false)
      if (!under) {
        wash(surface, 0.094, 598, 1265, 0.71, 0.019, 1.86, 0.19)
        for (let i = 0; i < 4; i++)
          sample(surface, splash(ctx, 0), 0.24 / (1 + i), 0.1 + i * 0.104, rnd(0.9, 1.57))
      } else nextAir = 0
    }
    if (under && t >= nextAir) {
      const lung = field(rnd(-0.19, 0.19), 1, 0.12)
      wash(lung, 0, 130, 310, 1.5, 0.014, 0.67, 0.27)
      for (let i = 0; i < 9; i++) {
        const f = rnd(136, 640)
        tone(
          lung,
          rnd(0.08, 0.87),
          f,
          f * rnd(1.3, 2.14),
          rnd(0.069, 0.175),
          rnd(0.007, 0.023),
          0.006,
        )
      }
      nextAir = t + rnd(2.4, 5.8)
    }
    if (world.sliding && t >= nextSlide) {
      const flume = field(0, 1, 0.77)
      wash(flume, 0, 440, 1240, 0.82, 0.034, 1.2, 0.2)
      wash(flume, 0, 64, 164, 0.68, 0.023, 1.72, 0.24)
      nextSlide = t + 0.39
    }
    if (world.climbing && !pulling) {
      const lip = field(0.18, 0.76, 0.6)
      sample(lip, tread(ctx, zone, false, 1), 0.7)
      sample(lip, splash(ctx, 0.38), 0.49, 0.14, 1.16)
      wash(lip, 0.05, 780, 214, 0.74, 0.03, 1.25, 0.16)
    }
    pulling = world.climbing
    sliding = world.sliding
  }
  function update(_delta, camera, s, mutedThrough = -1) {
    eye = camera
    world = s
    const t = now()
    if (paused !== !!world?.paused) {
      paused = !!world?.paused
      main.gain.setTargetAtTime(paused ? 0.025 : 0.94, t, 0.09)
      if (!paused) lastUpdate = -1
    }
    // A transient can fit between the slower ambience updates.
    breakers(t, camera, world)
    outage(t, mutedThrough)
    if (paused || !world) pressure(t, camera, null)
    if (paused || (t - lastUpdate < 0.044 && (!world || zone >= 0))) return
    lastUpdate = t
    for (const source of live) {
      if (t > source.until || !world) live.delete(source)
      else place(source, false)
    }
    if (!world) {
      if (zone !== -1) {
        cutoff.frequency.setTargetAtTime(17600, t, 0.09)
        lastMix = -1
        zone = -1
        focused = false
        irisOpen = false
        air.gain.setTargetAtTime(0, t, 0.21)
        roomSend.gain.setTargetAtTime(0, t, 0.16)
        close.gain.setTargetAtTime(0.22, t, 0.37)
        distant.gain.setTargetAtTime(0.22, t, 0.37)
      }
      return
    }
    const id = s.abyss ? 8 : s.gallery ? 3 : s.space >= 40 ? 6 : Math.max(0, names.indexOf(s.zone))
    if (id !== zone) {
      const fresh = zone === -1
      zone = id
      const [, , a, b] = acoustics[zone]
      close.gain.setTargetAtTime(a, t, 0.57)
      distant.gain.setTargetAtTime(b, t, 0.86)
      if (fresh) {
        air.gain.setTargetAtTime(1, t, 0.33)
        roomSend.gain.setTargetAtTime(1, t, 0.33)
        breath = 0
        lastThreat = 0
        lastMove = t - 2
        echoed = true
      }
      // Straddling a doorway should never stack multiple six-second layers.
      nextBed = Math.max(lastBed + 2.45, t)
      nextIsFixture = true
      nextEvent = world.gallery ? Infinity : t + rnd(1.82, 4.1)
      if (zone === 3 || zone === 8) nextWater = t + rnd(0.72, 1.43)
    }
    pressure(t, camera, world)
    movement(t)
    presence(t)
    if (t >= nextBed) spaceBed(t)
    if (t >= nextEvent) event(t)
    if ((zone === 3 || zone === 8) && t >= nextWater) water(t)
  }
  return { step, update }
}

export function hauntAudio() {
  let fx,
    mutedThrough = -1
  function wake() {
    const bus = sound.bus()
    if (!bus) return
    return (fx ??= engine(bus))
  }
  return {
    update(dt, eye, world) {
      if (!fx && !world) return
      const bus = wake()
      if (!bus) {
        mutedThrough = world?.outageAge ?? -1
        return
      }
      bus.update(dt, eye, world, mutedThrough)
      mutedThrough = -1
    },
    step: (pos, fast) => wake()?.step(pos, fast),
  }
}
