// A tiny score sequencer. The six four-second cues follow the six story beats,
// even if a channel is left playing off screen or tuned back in mid-scene.
const pitch = (n) => 440 * 2 ** ((n - 69) / 12)
const jingles = [
  [0, 7, 12, 14, 16, 14, 12, 7, 0, 4, 7, 12, 11, 9, 7, 4],
  [12, 16, 19, 21, 24, 21, 19, 16, 12, 19, 16, 14, 12, 9, 7, 4],
  [0, 7, 14, 15, 19, 15, 14, 7, 3, 7, 10, 14, 15, 19, 24, 19],
  [0, 7, 12, 10, 7, 3, 0, -5, 0, 3, 7, 10, 12, 14, 15, 19],
  [4, 7, 11, 9, 7, 4, 2, 7, 5, 9, 12, 11, 9, 7, 4, 0],
  [12, 7, 3, 7, 14, 10, 7, 10, 15, 19, 22, 17, 15, 12, 7, 10],
  [4, 7, 11, 14, 16, 19, 14, 11, 7, 4, 2, -1, 7, 4, 0, -5],
  [12, 7, 10, 12, 14, 19, 15, 14, 7, 3, 10, 0, 3, 5, 7, 10],
  [12, 15, 22, 19, 14, 7, 12, 15, 17, 19, 15, 10, 12, 7, 10, 12],
]
const bass = [
  [48, 53, 55, 48, 53, 55],
  [40, 45, 47, 45, 42, 47],
  [46, 43, 39, 41, 43, 46],
  [38, 38, 43, 45, 38, 38],
  [48, 43, 41, 43, 45, 43],
  [43, 39, 41, 43, 41, 39],
  [41, 46, 48, 41, 46, 48],
  [45, 43, 38, 40, 45, 38],
  [38, 34, 41, 36, 38, 34],
]
export function score(sound) {
  let ctx,
    mixer,
    echo,
    staticBuffer,
    station,
    current = -1,
    lastGain = -1,
    crackle = false
  function stop() {
    if (mixer) {
      const was = mixer
      was.gain.setTargetAtTime(0, ctx.currentTime, 0.008)
      setTimeout(() => was.disconnect(), 90)
      mixer = null
    }
    lastGain = current = -1
  }
  function tune(ch) {
    stop()
    station = ch
    crackle = true
  }
  function bus(out) {
    ctx = out.ctx
    mixer = ctx.createGain()
    mixer.gain.value = 0
    const eq = ctx.createBiquadFilter()
    eq.frequency.value = 5600
    eq.Q.value = -3
    eq.connect(out.master)
    mixer.connect(eq)
    // Short slapback through the set’s speaker grille.
    const delay = ctx.createDelay(0.4)
    delay.delayTime.value = [0.12, 0.083, 0.375, 0.17, 0.21, 0.125, 0.31, 0.097, 0.375, 0.33][
      station
    ]
    echo = ctx.createGain()
    echo.gain.value = station === 2 || station === 8 || station === 9 ? 0.26 : 0.13
    echo.connect(delay)
    delay.connect(mixer)
    if (!staticBuffer) {
      staticBuffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
      const d = staticBuffer.getChannelData(0)
      for (let i = 0; i < d.length; i++) d[i] = 2 * Math.random() - 1
    }
  }
  function voice(at, from, to, len, vol, type = 'sine', rise = 0.007, send = true) {
    const g = ctx.createGain()
    g.gain.setValueAtTime(0, at)
    g.gain.linearRampToValueAtTime(vol, at + rise)
    g.gain.exponentialRampToValueAtTime(0.00001, at + len)
    g.connect(mixer)
    if (send) g.connect(echo)
    let source
    if (type === 'noise') {
      source = ctx.createBufferSource()
      source.buffer = staticBuffer
      const f = ctx.createBiquadFilter()
      f.type = 'bandpass'
      f.Q.value = 0.85
      f.frequency.setValueAtTime(from, at)
      f.frequency.exponentialRampToValueAtTime(to, at + len)
      source.connect(f)
      f.connect(g)
    } else {
      source = ctx.createOscillator()
      source.type = type
      source.frequency.setValueAtTime(from, at)
      source.frequency.exponentialRampToValueAtTime(to, at + len)
      source.connect(g)
    }
    source.start(at)
    source.stop(at + len + 0.01)
  }
  function beat(at, i, local, ad) {
    const k = i % 32,
      b = Math.floor(i / 32)
    const tone = (n, len, vol, type = 'sine', rise, detune = 1) =>
      voice(at, pitch(n) * detune, pitch(n), len, vol, type, rise)
    const fx = (...a) => voice(at, ...a)
    const kick = () => fx(165, 58, 0.28, 0.077)
    const snare = () => fx(3300, 1600, 0.19, 0.055, 'noise')
    const hat = () => fx(8800, 7100, 0.092, 0.028, 'noise')
    if (station === 9) {
      if (!k) fx(1140, 990, 4.4, 0.007, 'noise', 0.4)
      return
    }
    const root = bass[station][b],
      n = jingles[station][Math.floor(k / 2)]
    switch (station) {
      case 0: // Newsroom ident and time pips.
        if (k % 8 === 0) {
          tone(root, 0.68, 0.04, 'triangle')
          kick()
        }
        if (k % 8 === 4) snare()
        if (k % 4 === 2) hat()
        if (b === 0 || k < 8) {
          if (k % 2 === 0) tone(root + n + 12, 0.46, 0.039, 'triangle', 0.026)
        }
        break
      case 1: // Track-side samba with rubbery bounce sounds.
        if (k % 8 === 0 || k % 8 === 5) kick()
        if (k % 8 === 4) snare()
        if (k % 2 === 0) hat()
        if (k % 4 === 0) tone(root, 0.48, 0.065)
        if (k % 4 === 2 || k % 8 === 7) tone(root + 12 + n, 0.26, 0.048, 'triangle')
        if (k === 14 || k === 24) fx(790, 139, 0.18, 0.031)
        if (b === 5 && k < 8 && k % 2 === 0) fx(1240, 812, 0.19, 0.021)
        break
      case 2: // Felt celesta and a distant choir.
        if (!k)
          for (const interval of [0, 7, 15]) tone(root + interval, 4.7, 0.038, 'sine', 0.71, 1.008)
        if (k % 6 === 0) {
          tone(root + 12 + n, 2.22, 0.031)
          tone(root + 24 + n, 0.77, 0.01)
        }
        if (k % 4 === 0) fx(430, 240, 0.12, 0.021, 'noise')
        break
      case 3:
        if (k % 8 === 0) tone(root, 0.83, 0.064, 'triangle', 0.019)
        if (k % 8 === 3 || k % 8 === 5) tone(root + n + 12, 0.41, 0.041, 'triangle')
        if (!ad && local >= 16.3 && local < 16.425) {
          fx(305, 146, 0.15, 0.081)
          fx(1220, 840, 0.108, 0.058, 'noise')
        }
        if (k === 18) fx(427, 296, 0.66, 0.035, 'sine', 0.055)
        break
      case 4: // Three-note department store stabs.
        if (k % 2 === 0) hat()
        if (k % 8 === 4) snare()
        if (k % 8 === 0) {
          tone(root, 0.71, 0.046)
          kick()
        }
        if (k % 8 === 2 || k % 8 === 5)
          for (let j of [4, 7, 11]) tone(root + 12 + j, 0.52, 0.019, 'triangle')
        if (k % 4 === 0) tone(root + n + 12, 0.71, 0.034)
        if (!k && b > 2) fx(1805, 1804, 0.99, 0.014)
        break
      case 5:
        if (k % 4 === 0) tone(root, 0.27, 0.019, 'square')
        if (k % 2 === 0) tone(root + n + 12, 0.22, 0.013, 'square')
        if (k % 8 === 4) snare()
        if (k % 8 === 7) fx(970, 110, 0.16, 0.014, 'square')
        if (b === 5 && k === 0) {
          fx(3000, 173, 0.85, 0.068, 'noise')
          fx(118, 46, 0.93, 0.073, 'triangle')
        }
        break
      case 6:
        if (k % 4 === 0) tone(root + (k % 8 ? 7 : 0), 0.72, 0.046, 'triangle')
        if (k % 8 === 4) snare()
        if (k % 4 === 2) for (const h of [4, 11]) tone(root + 12 + h, 0.56, 0.031, 'sine')
        if (k % 2 === 0 && (k < 10 || k > 18)) tone(root + n + 24, 1.42, 0.022, 'sine')
        break
      case 7:
        if (k % 4 === 0) tone(root + (k % 8 ? 7 : 0), 0.4, 0.065)
        if (k % 8 === 4) snare()
        if (k % 4 === 2) hat()
        if (k % 4 === 2 || k % 8 === 7) tone(root + n + 12, 0.42, 0.044, 'triangle', 0.022, 1.17)
        if (k % 7 === 2) fx(423, 1400, 0.175, 0.022)
        break
      case 8:
        if (k % 4 === 0) kick()
        if (k % 8 === 4) snare()
        if (k % 4 === 2) {
          hat()
          tone(root, 0.43, 0.063, 'triangle')
        }
        if (k % 2 === 0) tone(root + 12 + n, 0.41, 0.024, 'triangle')
        if (!k)
          for (const j of [0, 7, 15, 22]) tone(root + 12 + j, 4.83, 0.026, 'triangle', 0.43, 1.012)
        if (k % 8 === 0 || k % 8 === 6) tone(root + 24 + n, 1.08, 0.019, 'sine', 0.06, 0.971)
    }
  }
  function update(elapsed, volume, air) {
    const out = sound.bus()
    if (!out) {
      if (mixer) stop()
      crackle = false
      return
    }
    if (!mixer) bus(out)
    const now = ctx.currentTime
    volume *= [1, 0.87, 0.73, 1, 1, 1.38, 0.96, 1, 0.73, 0.62][station]
    if (lastGain !== volume) {
      mixer.gain.setTargetAtTime(volume, now, 0.035)
      lastGain = volume
    }
    if (crackle) {
      voice(now, 3900, 270, 0.21, 0.061, 'noise', 0.011, false)
      crackle = false
    }
    const i = Math.floor(elapsed * 8)
    if (current < 0 || i < current - 2 || current < i - 2) current = i - 1
    if (!volume) {
      current = i - 1
      return
    }
    // Keep one eighth-second tick ahead. During long stalls skip missed beats
    // rather than scheduling a burst of stacked voices on the next frame.
    while (current < i + 1) {
      current++
      beat(
        now + Math.max(0.002, current / 8 - elapsed),
        current % 192,
        air.t + current / 8 - elapsed,
        air.ad,
      )
    }
  }
  return { update, tune, stop }
}
