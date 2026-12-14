// Near-field, mono sound sources. The room, listener and any cancellation
// envelope live downstream. One bounded buffer/source per articulated part.
const rate = 24000
const tau = Math.PI * 2
const between = (lo, hi) => lo + Math.random() * (hi - lo)

// Inharmonic body modes in Hz, then low-mode decay time in ms and the
// centre of the contact transient. Shorter decays model softer materials.
const wood = [121, 219, 347, 616, 25, 1230]
const oak = [79, 132, 257, 371, 31, 860]
const metal = [393, 1191, 2231, 3542, 18, 4050]
const rail = [260, 586, 1024, 1722, 14, 2330]
const glass = [335, 871, 2066, 3381, 26, 2830]
const plastic = [284, 448, 733, 1223, 11, 1730]
const rubber = [96, 182, 276, 460, 15, 490]

function voice(ctx, duration, pitch) {
  const buffer = ctx.createBuffer(1, Math.ceil((duration + 0.25) * rate), rate)
  const data = buffer.getChannelData(0)

  // Friction. A damped bandpass driven by fresh noise. Normalise the
  // response to preserve the level as bandwidth changes. Time in seconds.
  function rub(at, length, hz, q, level, attack = 0.35) {
    const first = Math.round(at * rate)
    const n = Math.min(Math.round(length * rate), data.length - first)
    const w = (tau * Math.min(8800, hz * pitch)) / rate
    const alpha = Math.sin(w) / (2 * q)
    const gain = level * Math.sqrt((3 * alpha) / (1 + alpha))
    const a = (2 * Math.cos(w)) / (1 + alpha)
    const b = (1 - alpha) / (1 + alpha)
    const rise = Math.max(1, attack * n)
    let x1 = 0,
      x2 = 0,
      y1 = 0,
      y2 = 0
    for (let i = 0; i < n; i++) {
      const x = Math.random() * 2 - 1
      const y = a * y1 - b * y2 + x - x2
      const env = i < rise ? i / rise : (n - i) / (n - rise)
      data[first + i] += gain * y * env * (2 - env)
      x2 = x1
      x1 = x
      y2 = y1
      y1 = y
    }
  }

  // A contact excites several modes of one surface. A noise transient
  // supplies the strike itself. The plate rings out independently.
  function hit(at, surface, level, tuning = 1) {
    const first = Math.round(at * rate)
    const p = pitch * tuning * between(0.99, 1.01)
    const click = surface[5] * tuning
    rub(at, 0.014, click * between(0.8, 1.2), 0.68, level * 0.22, 0.055)
    rub(at, 0.042, surface[1] * tuning, 1.65, level * 0.15, 0.095)
    for (let k = 0; k < 4; k++) {
      const w = (tau * surface[k] * p) / rate
      const decay = (surface[4] * 0.001 * rate) / (1 + k * 0.37)
      const r = Math.exp(-1 / decay)
      const a = 2 * Math.cos(w) * r,
        b = r * r
      const n = Math.min(Math.ceil(7 * decay), data.length - first)
      let y1 = 0,
        y2 = (-Math.sin(w) * level * between(0.56, 0.82)) / (1 + k * 0.51)
      for (let i = 0; i < n; i++) {
        const y = a * y1 - b * y2
        data[first + i] += y
        y2 = y1
        y1 = y
      }
    }
  }
  function motor(duration, opening) {
    const speed = (opening ? 115 : 96) * pitch * between(0.986, 1.014)
    let phase = 0
    const n = Math.round(rate * duration)
    for (let i = 0; i < n; i++) {
      const t = i / n
      const speedRatio = Math.min(1, t * 5, (1 - t) * 3.8)
      const wobble = Math.sin(t * 23) * 0.008 + Math.sin(t * 73) * 0.012
      phase += (tau * speed * (0.73 + speedRatio * 0.27 + wobble)) / rate
      // Rotor and reduction gear run at different rates, under a
      // lightly pulsing load. Broad noise masks isolated tonal lines.
      const load = 0.83 + Math.sin(phase * 0.37) * 0.11 + Math.sin(phase * 0.6) * 0.06
      data[i] +=
        speedRatio *
        load *
        (0.015 * Math.sin(phase) +
          0.01 * Math.sin(phase * 2) +
          0.005 * Math.sin(phase * 4.93) +
          0.002 * Math.sin(phase * 9.86))
    }
    rub(0, duration, 317, 3, 0.01)
    rub(0, duration, 735, 6.5, 0.006)
    rub(0, duration, 1510, 1.34, 0.003)
  }
  function play(destination, gain = 1) {
    // Smoothly bound the sum of coincident contacts. Keep relative
    // dynamics between heavy and light objects, even in quiet passages.
    for (let i = 0; i < data.length; i++) {
      const x = data[i] * gain
      data[i] = x / Math.sqrt(1 + 8 * x * x)
    }
    const source = ctx.createBufferSource()
    source.buffer = buffer
    source.connect(destination)
    source.start()
  }
  return { rub, hit, motor, play }
}

// Keep the resonance of a given object consistent from visit to visit.
function tuning(joint) {
  const id = (joint.root?.userData?.key || '') + joint.name
  let hash = 0
  for (const c of id) hash = (hash * 31 + c.charCodeAt(0)) | 0
  return 1 + (hash % 113) / 900
}
export function createFoley(ctx) {
  return function play(joint, opening, durationSeconds, destination) {
    const { name, kind } = joint
    const d = Math.max(0.1, durationSeconds)
    const { hit, rub, motor, play } = voice(ctx, d, tuning(joint))
    const start = joint.t == null || joint.t < 0.055 || joint.t > 0.945
    const contact = joint.target == null || joint.target < 0.02 || joint.target > 0.98
    const end = d - 0.012

    // Mechanical detent followed by a smaller, slightly delayed return.
    function stop(surface, level, rebound = surface) {
      if (!contact) return
      hit(end, surface, level)
      hit(end + between(0.019, 0.037), rebound, level * 0.28)
    }
    // Uneven running contact. The closer spacing in the middle follows
    // the higher velocity of the model's smoothstep motion.
    function runs(count, surface, level) {
      for (let i = 0; i < count; i++) {
        const u = (i + between(0.17, 0.83)) / count
        const t = Math.acos(1 - 2 * u) / Math.PI
        hit(t * d, surface, level * between(0.25, 1.1), between(0.92, 1.1))
      }
    }

    // Loaded hinges alternate between gripping and slipping. Bursts
    // accelerate briefly as the load changes, then die away.
    function flex(surface, level, offset) {
      const spacing = between(0.011, 0.018)
      for (let i = 0; i < 10; i++) {
        const t = i / 10
        const at = offset * d + (opening ? t * (1.4 - 0.6 * t) : t * (0.4 + 0.6 * t)) * spacing * 10
        if (at < end) hit(at, surface, level * Math.sin(Math.PI * t) * between(0.5, 1.2), 1.19)
      }
    }
    if (name === 'Door') {
      // Lever, spring, retracting latch. Only strike the jamb on closing.
      if (opening && start) {
        hit(0, wood, 0.102)
        hit(0.014, metal, 0.084)
        hit(0.071, rail, 0.119)
        hit(0.078, oak, 0.138)
        hit(0.131, metal, 0.041)
      }
      rub(0, d, 146, 3.4, 0.008)
      rub(d * 0.1, d * 0.67, 624, 5, 0.004)
      flex(wood, 0.032, 0.32)
      if (!opening && contact) {
        hit(end - 0.017, rail, 0.07)
        hit(end, oak, 0.259)
        hit(end + 0.006, wood, 0.084)
        hit(end + 0.041, metal, 0.058)
        hit(end + 0.081, rail, 0.048)
      }
    } else if (name === 'Raise desk') {
      if (start) hit(0, rail, 0.041)
      motor(d, opening)
      rub(d * 0.76, d * 0.24 + 0.1, 168, 3, 0.008, 0.16)
      stop(rubber, 0.058, rail)
      if (contact) hit(d + 0.058, plastic, 0.019)
    } else if (name === 'Raise blinds') {
      // Cascading slats over the cord, with a short settling tail.
      rub(0, d, 2430, 1.6, 0.004)
      rub(0, d, 735, 4, 0.007)
      for (let i = 0; i < 19; i++) {
        const t = (i + between(0.1, 0.91)) / 19
        const force = opening ? t : 1 - t
        hit(t * d, i % 3 ? plastic : metal, (0.014 + force * 0.042) * between(0.6, 1.1), 1.31)
      }
      stop(plastic, 0.074, rail)
      if (contact) hit(d + 0.057, plastic, 0.019)
    } else if (name === 'Swivel') {
      rub(0, d, 144, 2.5, 0.008)
      rub(0, d, 820, 1.9, 0.003)
      flex(rubber, 0.028, 0.15)
    } else if (/^(Refrigerator|Freezer)/.test(name)) {
      // Air escaping the magnetic gasket, then a damped seal on return.
      if (opening && start) {
        hit(0.007, rubber, 0.159)
        rub(0, d * 0.37, 524, 1.85, 0.018, 0.18)
        hit(0.042, plastic, 0.046)
      }
      rub(0, d, 170, 2.6, 0.007)
      if (!opening) stop(rubber, 0.22, plastic)
    } else if (name.startsWith('Sash')) {
      // Release the catch, glide along felt channels, then seat on the sill.
      if (opening && start) {
        hit(0.003, rail, 0.075)
        hit(0.041, metal, 0.033)
        hit(0.066, oak, 0.05)
      }
      rub(0, d, 135, 2.8, 0.011, opening ? 0.46 : 0.73)
      rub(0.032, d * 0.86, opening ? 850 : 634, 4, 0.006)
      rub(0.027, d * 0.94, 2010, 1.35, 0.003)
      if (!opening) stop(oak, 0.16, glass)
      else stop(rubber, 0.045)
      if (contact) {
        rub(d - 0.018, 0.19, 172, 4, 0.007, 0.09)
        hit(d + 0.046, glass, opening ? 0.014 : 0.031)
      }
    } else if (kind === 'slide' || name === 'Fold panels') {
      const rack = /rack|oven shelf/i.test(name)
      const crisper = name.includes('crisper')
      const closet = /panel/i.test(name)
      const surface = closet ? oak : rack ? rail : crisper ? plastic : wood
      if (start) hit(0, surface, opening ? 0.071 : 0.043)
      rub(0, d, closet ? 129 : 197, 2.7, 0.009, opening ? 0.39 : 0.61)
      rub(0, d, rack ? 1870 : 689, 2.2, 0.005)
      rub(0, d, 2440, 0.96, 0.0016)
      runs(rack ? 8 : closet ? 8 : opening ? 5 : 4, rack ? metal : surface, rack ? 0.029 : 0.032)
      if (closet || rack) runs(4, rail, 0.024)
      else {
        runs(6, plastic, 0.011)
        // Small bearing contacts as the two drawer runner segments meet.
        hit(d * (opening ? 0.62 : 0.35), rail, 0.026)
        hit(d * (opening ? 0.62 : 0.35) + 0.021, wood, 0.031)
      }
      stop(surface, opening ? 0.068 : 0.118, crisper ? plastic : rail)
      if (contact) rub(d - 0.015, 0.16, rack ? 455 : 153, 3, opening ? 0.004 : 0.009, 0.1)
    } else {
      const appliance = /oven|microwave|washer|dryer|printer|AMS/i.test(name)
      const glassDoor = /shower/i.test(name)
      const surface = glassDoor ? glass : appliance ? rail : name === 'Lid' ? plastic : wood
      if (start && opening) {
        hit(0, surface, 0.082)
        hit(0.024, appliance ? metal : rail, appliance ? 0.07 : 0.032)
      }
      rub(0, d, appliance ? 336 : 214, 2.4, 0.008)
      rub(0, d, 1030, 4.2, 0.003)
      flex(surface, 0.017, 0.2)
      if (opening) stop(surface, 0.034)
      else {
        stop(surface, glassDoor ? 0.072 : 0.119, appliance ? metal : surface)
        if (appliance && contact) hit(end + 0.005, rubber, 0.139)
      }
    }
    const scale = /dishwasher|rack|oven shelf/i.test(name) ? 0.76 : 1
    play(destination, between(0.94, 1.06) * scale)
  }
}

// Heel, roll and toe pressure are separate events. The softer step on
// timber carries a low board resonance; tile returns more sole friction.
export function step(ctx, destination, tile, fast) {
  const { hit, rub, play } = voice(ctx, 0.28, between(0.94, 1.06))
  const toe = between(0.07, 0.132) * (fast ? 0.79 : 1)
  const pressure = between(0.76, 1.06)
  const scuff = Math.random() ** 2
  rub(0, between(0.026, 0.059), tile ? 1730 : 860, 0.85, 0.001 + 0.004 * scuff, 0.74)
  hit(0.029, rubber, between(0.04, 0.066) * pressure)
  hit(0.036, tile ? plastic : oak, (tile ? 0.018 : 0.042) * pressure)
  rub(0.015, between(0.09, 0.16), tile ? 425 : 198, 1.6, between(0.005, 0.009), 0.16)
  rub(0.012, toe + 0.065, tile ? 1630 : 900, 0.85, 0.001 + 0.004 * scuff)
  hit(toe + 0.029, rubber, between(0.017, 0.04), 1.17)
  if (scuff > 0.16)
    rub(toe + 0.024, between(0.042, 0.11), tile ? 2770 : 1550, 1.3, (tile ? 0.007 : 0.004) * scuff, 0.22)
  play(destination, between(0.81, 1.04) * (fast ? 1.08 : 0.86))
}
