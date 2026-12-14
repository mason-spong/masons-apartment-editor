import { sound } from './sound.js'
// A bowed, beating interval followed by a descending wire sound. Mix into
// the viewer's existing limiter, including its mute and background policies.
export function undertone() {
  let bed
  function tone(f, end, duration, level, delay = 0, pan = 0, kind = 'sine') {
    const bus = sound.bus()
    if (!bus) return
    const { ctx, master } = bus,
      start = ctx.currentTime + delay
    const src = ctx.createOscillator(),
      env = ctx.createGain(),
      stereo = ctx.createStereoPanner()
    src.type = kind
    src.frequency.setValueAtTime(f, start)
    src.frequency.exponentialRampToValueAtTime(end, start + duration)
    env.gain.setValueAtTime(0, start)
    env.gain.linearRampToValueAtTime(level, start + Math.min(0.045, duration * 0.12))
    env.gain.exponentialRampToValueAtTime(0.00001, start + duration)
    stereo.pan.value = pan
    src.connect(env).connect(stereo).connect(master)
    src.start(start)
    src.stop(start + duration)
  }
  return {
    pass() {
      tone(240, 41, 2.9, 0.065)
      tone(383, 50, 2, 0.046, 0, 0.4)
      tone(42, 203, 0.65, 0.031, 0, -0.5)
    },
    tick(strength) {
      const bus = sound.bus()
      if (!bus) return
      const { ctx, master } = bus
      if (!bed && strength > 0.002) {
        bed = ctx.createGain()
        bed.gain.value = 0
        bed.connect(master)
        for (const hz of [51.9, 52.34, 78.1, 104.6, 207.1]) {
          const o = ctx.createOscillator()
          o.frequency.value = hz
          o.connect(bed)
          o.start()
        }
      }
      if (!bed) return
      bed.gain.setTargetAtTime(strength * 0.009, ctx.currentTime, 0.5)
    },
  }
}
