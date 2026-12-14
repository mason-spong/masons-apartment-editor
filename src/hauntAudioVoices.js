// One mono waveform per physical event. Synthesize each impact afresh at
// source, then let the acoustic space determine the decay and direction.
const rate = 24000
const rad = (2 * Math.PI) / rate
const r = (a, b) => a + (b - a) * Math.random()

export function take(ctx, seconds) {
  const n = Math.ceil(rate * seconds)
  const buffer = ctx.createBuffer(1, n, rate)
  const pcm = buffer.getChannelData(0)
  function mode(at, f, peak, tau, slide = 0, attack = 0.001) {
    let phase = 0,
      gain = peak,
      delta = f * rad
    const decay = Math.exp(-1 / (tau * rate)),
      drift = (delta * slide) / (tau * rate)
    const start = Math.floor(at * rate),
      len = Math.min(n - start, Math.ceil(rate * tau * 7))
    for (let j = 0; j < len; j++) {
      pcm[start + j] += Math.sin(phase) * gain * Math.min(1, j / (rate * attack))
      phase += delta
      delta += drift
      gain *= decay
    }
  }
  // Filtered noise centered on the substrate resonance. Independent noise
  // per pass avoids combing when different textures overlap.
  function rub(at, len, hz, q, amplitude, attack = 0.28) {
    const a = Math.sin(hz * rad) / (2 * q)
    const k = (2 * Math.cos(hz * rad)) / (1 + a),
      l = (a - 1) / (1 + a)
    const norm = amplitude * Math.sqrt((3 * a) / (1 + a))
    const first = Math.round(at * rate),
      count = Math.min(Math.ceil(len * rate), n - first)
    let u = 0,
      v = 0,
      prev = 0,
      last = 0
    for (let i = 0; i < count; i++) {
      const x = Math.random() * 2 - 1
      const y = k * u + l * v + x - prev
      const env = i < count * attack ? i / (count * attack) : (count - i) / (count * (1 - attack))
      pcm[first + i] += norm * y * env * (2 - env)
      prev = last
      last = x
      v = u
      u = y
    }
  }
  function contact(at, hz, tau, amplitude) {
    mode(at, hz, amplitude, tau, -0.067)
    mode(at, hz * 1.88, amplitude * 0.43, tau * 0.54)
    mode(at, hz * 3.27, amplitude * 0.24, tau * 0.43)
    rub(at, 0.013, hz * 7, 0.83, amplitude * 0.22, 0.09)
    rub(at, 0.069, hz * 1.75, 1, amplitude * 0.22, 0.1)
  }
  function bubble(at, hz, gain) {
    mode(at, hz, gain, Math.min(0.022, 8 / hz), r(0.11, 0.44))
    mode(at, hz * 2.27, gain * 0.23, 0.005, 0.12)
  }
  function finish() {
    const fade = rate * 0.029
    for (let i = n - Math.floor(fade); i < n; i++) pcm[i] *= (n - i) / fade
    return buffer
  }
  return { mode, rub, contact, bubble, finish }
}

// Dry checkerboard tile in the party hall. Keep the short, hard edge
// and weight transfer together. The hall itself supplies the long tail.
function tileContact(ctx, run, foot) {
  const { mode, rub, finish } = take(ctx, 0.22)
  const force = r(0.87, 1.12) * (1 + foot * 0.037)
  const edge = r(0.76, 1.15) * force
  const roll = r(0.034, 0.059) * (run ? 0.68 : 1)
  rub(0, 0.009, r(1960, 3030), 0.95, edge * 0.021, 0.04)
  rub(0.001, 0.022, r(530, 830), 0.96, edge * 0.024, 0.07)
  rub(0.002, 0.068, r(129, 161), 1.25, force * 0.032, 0.12)
  mode(0.001, 176, force * 0.023, 0.016)
  mode(0, 482, edge * 0.013, 0.009)
  rub(roll, 0.027, r(310, 475), 1.03, force * r(0.009, 0.018), 0.14)
  return finish()
}

// On the long walk the structure absorbs the strike. Keep a short, broad
// flex under the sole, with no pitched metal or repeated latch samples.
function deckContact(ctx, run, foot) {
  const { rub, mode, finish } = take(ctx, 0.32)
  const weight = (run ? 1.15 : 0.93) * r(0.83, 1.12) * (1 + foot * 0.043)
  const roll = r(0.056, 0.108) * (run ? 0.67 : 1)
  const support = r(0.74, 1.24)
  const toe = weight * r(0.34, 0.7)
  rub(0, 0.018, r(640, 1090), 0.84, weight * 0.014, 0.07)
  rub(0.002, 0.055, r(177, 296), 1.02, weight * 0.033, 0.1)
  mode(0.002, r(75, 101), 0.034 * weight, 0.025, -0.13, 0.004)
  rub(0.008, r(0.091, 0.159), 94 * support, 1.06, weight * 0.038, 0.13)
  rub(roll, 0.048, r(255, 407), 0.94, toe * 0.034, 0.18)
  rub(roll + 0.007, 0.088, 144 * support, 1.35, toe * 0.026, 0.14)
  if (Math.random() < (run ? 0.07 : 0.11)) {
    const lift = roll + r(0.026, 0.084)
    rub(lift, r(0.033, 0.091), r(490, 843), 0.75, toe * 0.012, 0.27)
    rub(lift + 0.014, 0.033, r(1140, 1740), 1.07, toe * 0.002)
  }
  return finish()
}

// Attack is the outside of the heel, weight travels to the ball of the
// foot, then the tread releases in patches. Each surface has its own flex,
// high-frequency loss and release pattern. Floor resonances stay in tune
// across steps even as the gait and pressure distribution change.
export function tread(ctx, zone, run, foot) {
  if (zone === 8) return deckContact(ctx, run, foot)
  if (zone === 5) return tileContact(ctx, run, foot)
  const { mode, rub, bubble, finish } = take(ctx, 0.58)
  const pile = zone === 1 || zone === 2
  const wet = zone === 3
  const boards = zone === 0
  const steel = zone === 4 || zone === 6
  const force = (run ? 1.18 : 0.93) * (1 + foot * 0.078) * r(0.76, 1.15)
  const roll = r(0.063, 0.151) * (run ? 0.65 : 1) - foot * 0.009
  const heel = r(0.004, 0.037)
  const ball = heel + roll
  const settle = ball + r(0.036, run ? 0.084 : 0.158)
  const drag = Math.random() < (run ? 0.09 : 0.16)
  const bite = r(0.28, 0.98)
  const pad = pile ? 0.32 : boards ? 0.72 : 1
  const front = run ? r(0.69, 1.18) : r(0.32, 0.79)
  for (const [t, weight, frequency] of [
    [heel, run ? 0.7 : 1, 97],
    [ball, front, 158],
  ]) {
    const pressure = weight * force * (pile ? 0.49 : 1)
    // Footfall energy is largely aperiodic, with only a short low pulse.
    rub(t, r(0.042, 0.09), frequency * r(0.8, 1.26), 1.42, pressure * 0.034, pile ? 0.32 : 0.16)
    rub(t + r(0.001, 0.01), r(0.02, 0.041), r(290, 460), 0.86, pressure * 0.013 * pad, 0.16)
    mode(t, frequency * r(0.86, 1.13), pressure * 0.025, pile ? 0.013 : 0.021, -0.124, 0.004)
    if (!pile) {
      const tip = pressure * bite
      rub(t, r(0.007, 0.016), r(1010, 1740), 1.16, tip * 0.012 * pad, 0.07)
      for (let i = 0; i < 5; i++) {
        const dt = r(0.003, 0.03)
        rub(t + dt, r(0.003, 0.009), r(820, 4140), 1.65, tip * r(0.001, 0.005), 0.12)
      }
    }
    if (boards) {
      mode(t, 114, pressure * 0.018, 0.049, 0.001)
      mode(t, 237, pressure * 0.006, 0.031)
      mode(t, 398, pressure * 0.003, 0.045)
    }
    if (steel) {
      // Vary where the shoe hits relative to the supports.
      const ring = pressure * r(0.34, 1)
      mode(t, 125, ring * 0.023, 0.065)
      mode(t + 0.006, 318, ring * 0.005, 0.043)
      mode(t + 0.004, 526, ring * 0.0013, 0.052)
    }
  }
  if (pile) {
    // Layers of crushed felt. After the foot rolls off, individual fibres
    // spring back, especially on the shorter hotel carpet.
    const density = zone === 1 ? 1 : 0.65
    const brush = force * (drag ? 0.017 : 0.008) * r(0.47, 1.15)
    rub(ball - 0.026, r(0.07, 0.156), r(690, 1150), 0.81, brush, 0.35)
    rub(settle, r(0.05, 0.113), r(1200, 2140), 1.15, brush * 0.43, 0.31)
    rub(heel, roll + 0.06, r(233, 433), 0.81, force * 0.006, 0.21)
    for (let j = 0; j < 19 * density; j++) {
      const u = Math.random()
      rub(
        heel + u * (roll + 0.102),
        r(0.004, 0.027),
        r(610, 2650),
        1.33,
        force * r(0.0004, 0.0027),
        0.23,
      )
    }
  }
  if (wet) {
    // Occasional dry contact on tile, small droplets cast forward by the toe.
    const depth = force * Math.random() ** 2.1
    for (const [t, scale] of [
      [heel, 0.56],
      [ball, 1],
      [settle, 0.52],
    ]) {
      const spray = depth * scale
      for (let i = 0; i < 8 * spray; i++) {
        const at = t + Math.random() ** 2 * 0.097
        bubble(at, r(522, 3220), r(0.002, 0.008) * spray)
        rub(at, r(0.006, 0.035), r(1546, 4350), 1.3, 0.0032 * spray, 0.09)
      }
    }
    if (depth > 0.81) mode(settle, 518 + r(0, 432), 0.0018 * depth, 0.012, 0.21)
  }
  if (drag) {
    const length = r(0.042, 0.142),
      start = Math.random() < 0.38 ? 0 : settle
    const hz = pile ? 940 : r(1320, 2210)
    for (let i = 0; i < 6; i++)
      rub(
        start + (length * i) / 7,
        length * r(0.21, 0.45),
        hz * (1 + i * 0.09),
        0.81,
        force * r(0.001, 0.004),
        0.33,
      )
  }
  return finish()
}

export function splash(ctx, size) {
  const { rub, bubble, contact, finish } = take(ctx, 0.35 + size * 1.64)
  const tune = r(0.84, 1.14)
  if (!size) {
    const base = r(440, 1040)
    rub(0, 0.019, 3140, 0.68, 0.009, 0.07)
    bubble(0.004, base, 0.048)
    bubble(0.037, base * 1.73, 0.019)
    rub(0.008, 0.088, 730, 1.3, 0.008)
  } else {
    rub(0, 0.35 + size * 0.71, 185 * tune, 0.8, 0.027 * size, 0.19)
    rub(0.01, 0.16 + size * 0.58, 913 * tune, 0.86, 0.018, 0.25)
    rub(0.025, 0.25 + size * 0.52, 3850 * tune, 0.83, 0.006, 0.18)
    if (size > 0.73) contact(0.03, 70 * tune, 0.092, 0.065)
    for (let i = 0; i < Math.ceil(size * 86); i++) {
      const phase = Math.random()
      bubble(
        0.036 + phase ** 1.83 * size * 1.32,
        r(240, 1880) * tune,
        r(0.01, 0.022) * (1 - 0.9 * phase),
      )
    }
  }
  return finish()
}

export function knock(ctx, heavy = false) {
  const { contact, rub, mode, finish } = take(ctx, heavy ? 1.84 : 0.84)
  const hz = heavy ? r(42, 61) : r(115, 212)
  contact(0.03, hz, 0.062, heavy ? 0.17 : 0.11)
  rub(0, 0.31, hz * 2.1, 1, 0.029, 0.17)
  contact(r(0.06, 0.09), hz * 1.32, 0.031, 0.04)
  for (const [k, ratio] of [1, 2.08, 4.82, 7.7, 11.18].entries())
    mode(0.031, ratio * hz, 0.045 / (1 + k), (0.12 + (heavy ? 0.25 : 0)) / (1 + 0.52 * k), -0.001)
  if (heavy) {
    rub(0.09, 0.99, 124, 0.87, 0.013)
    for (let i = 0; i < 17; i++)
      contact(0.06 + i * 0.02 + r(0, 0.04), r(350, 854), 0.024, 0.012 / (1 + i * 0.18))
  }
  return finish()
}

// Spring release, armature slam, then the loose steel cover bouncing on
// its stops. The last contactor carries the load of the entire bank.
export function contactor(ctx, main) {
  const { contact, mode, rub, finish } = take(ctx, main ? 1.85 : 1.12)
  const pitch = r(0.94, 1.06) * (main ? 0.81 : 1)
  const hit = main ? 0.047 : r(0.015, 0.031)
  contact(0, 697 * pitch, 0.009, 0.095)
  rub(0, hit, 3130, 0.79, 0.029, 0.04)
  contact(hit, 147 * pitch, 0.036, 0.21)
  rub(hit, 0.026, 1740 * pitch, 0.83, 0.062, 0.04)
  rub(hit, 0.12, 320 * pitch, 1.3, 0.037, 0.06)
  mode(hit, 76 * pitch, 0.19, 0.107, -0.08, 0.005)
  mode(hit, 412 * pitch, 0.044, 0.084)
  mode(hit, 1137 * pitch, 0.031, 0.052)
  rub(hit, main ? 0.92 : 0.51, 88 * pitch, 0.86, 0.038, 0.09)
  if (main) mode(hit, 45, 0.104, 0.246, -0.022, 0.033)
  const bounce = hit + r(0.044, 0.065)
  contact(bounce, 267 * pitch, 0.021, 0.097)
  contact(bounce + 0.027, 518 * pitch, 0.013, 0.047)
  return finish()
}

// A pair of brass gongs, alternating escapement, then the cradle latch.
export function mechanism(ctx, zone) {
  const { mode, contact, rub, bubble, finish } = take(ctx, zone >= 7 ? 3.6 : 1.85)
  if (zone === 0) {
    // A treadle that catches, accelerates and jams.
    let t = 0.01
    const stitches = Math.floor(r(8, 14))
    for (let i = 0; i < stitches; i++) {
      contact(t, r(247, 271), 0.013, r(0.03, 0.059))
      // Needle plate and the return of the bobbin hook.
      rub(t, 0.017, 3800, 1.2, 0.014)
      mode(t, 2481, 0.026, 0.008)
      mode(t + 0.032, 3252, 0.016, 0.009)
      mode(t + 0.023, 1168, 0.012, 0.026)
      rub(t + 0.018, 0.053, 2900, 1, 0.006)
      contact(t + 0.033, 503, 0.008, 0.03)
      t += r(0.069, 0.096) + 0.064 * Math.exp(-i * 0.55) + (i === 4 ? r(0.035, 0.16) : 0)
    }
    // Belt spin-up locks to the treadle speed and coasts after cut-off.
    rub(0, t + 0.06, 488, 7, 0.012, 0.51)
    rub(0.04, t, 1147, 5, 0.006, 0.61)
    mode(0.01, 147, 0.025, t * 0.72, 0.44, t * 0.33)
    mode(0.01, 293, 0.012, t * 0.71, 0.44, t * 0.33)
    mode(t, 585, 0.011, 0.063, -0.26)
    contact(t, 105, 0.029, 0.08)
  } else if (zone === 4) {
    // Objects loose in a rotating drum.
    for (let i = 0; i < 5; i++) {
      const t = i * 0.318
      contact(t, r(101, 120), 0.042, 0.069)
      rub(t, 0.27, 338, 1.33, 0.01, 0.65)
      for (let j = 0; j < 4; j++) contact(t + r(0.013, 0.183), r(382, 1e3), 0.009, r(0.009, 0.021))
    }
  } else if (zone === 1) {
    rub(0, 0.35, 245, 1.9, 0.024)
    for (let i = 0; i < 10; i++) contact(0.02 + 0.032 * i, r(390, 471), 0.018, 0.025)
    contact(0.364, 147, 0.052, 0.093)
    for (let i = 0; i < 3; i++) contact(0.45 + 0.052 * i, 436, 0.029, 0.039 / (1 + i))
    mode(0.36, 872, 0.011, 0.186)
  } else if (zone === 2) {
    // Someone tests the handle. A short chain arrests the door.
    contact(0.012, 304, 0.018, 0.047)
    rub(0.04, 0.29, 460, 3, 0.006)
    const stop = r(0.43, 0.93)
    contact(stop, 116, 0.049, 0.084)
    for (let i = 0; i < 7; i++) {
      const at = stop + i ** 1.43 * 0.024
      const pitch = r(1480, 2210)
      mode(at, pitch, 0.018 / (1 + i), 0.054)
      mode(at, pitch * 2.67, 0.009 / (1 + i), 0.023)
    }
  } else if (zone === 3) {
    // A pocket of air works its way through a ceramic drain.
    for (const t of [0.01, 0.15, 0.61, 0.72, 0.77]) {
      const at = t + r(0, 0.035)
      bubble(at, r(191, 430), 0.045)
      mode(at, 618, 0.008, 0.078)
      rub(at, 0.058, 1174, 1.3, 0.004)
    }
  } else if (zone === 5) {
    // A teaspoon rocks to rest on a china plate.
    for (let i = 0, at = 0.03; i < 6; i++, at += 0.47 * 0.66 ** i) {
      const vol = 0.022 * 0.71 ** i
      contact(at, 521, 0.011, vol)
      mode(at, 1193, vol, 0.12)
      mode(at, 3036, vol * 0.49, 0.095)
      mode(at, 3341, vol * 0.27, 0.074)
    }
  } else if (zone === 7) {
    // A stitch at the scale of the pillars. Steel, then taut wire.
    rub(0, 0.46, 396, 7, 0.006, 0.89)
    contact(0.44, 71, 0.089, 0.094)
    for (const f of [182, 184, 365, 744, 941]) mode(0.462, f, 2.7 / f, 0.5, -0.008)
  } else if (zone === 8) {
    // A distant load shifting below the supports, then water settling.
    const lag = r(0.12, 0.36)
    rub(0, 0.35, r(62, 94), 1.2, 0.027, 0.24)
    rub(lag, 0.54, r(105, 158), 1.02, 0.012, 0.17)
    rub(lag + 0.031, 0.86, r(278, 434), 0.75, 0.005, 0.36)
  } else {
    // A wheeled load rolls past a joint in the concrete.
    rub(0.005, 1.73, 127, 1, 0.023)
    rub(0.099, 1.3, 612, 2.16, 0.011)
    const p = r(0.16, 0.29)
    for (let i = 0; i < 6; i++) {
      contact(0.08 + i * p, 186, 0.024, 0.044)
      contact(0.12 + i * p, 126, 0.023, 0.036)
    }
  }
  return finish()
}
