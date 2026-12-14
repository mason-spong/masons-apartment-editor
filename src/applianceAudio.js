import { Vector3 } from 'three'
import { sound } from './sound.js'

// All voices run through the apartment master, including mute and suspension.
// One shared bed of noise, each outlet gets a different resonance and perspective.
let hiss
const pos = new Vector3()
function noise(ctx) {
  if (hiss) return hiss
  hiss = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
  const channel = hiss.getChannelData(0)
  for (let i = 0; i < channel.length; i++) channel[i] = Math.random() * 2 - 1
  return hiss
}
function position(root, camera, state) {
  pos.set(0, 22, 10).applyMatrix4(root.matrixWorld)
  if (state.beyond) return [0, 0]
  if (state.mode !== 'walk') return [0.36, 0]
  pos.sub(camera.position)
  const d = pos.length()
  const x = pos.x * Math.cos(camera.rotation.y) - pos.z * Math.sin(camera.rotation.y)
  return [1 / (1 + (d / 62) ** 2), ((state.reflected ? -0.82 : 0.82) * x) / Math.max(1, d)]
}
function tone(ctx, to, pitch, duration, delay, amplitude, rise) {
  const start = ctx.currentTime + delay
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.frequency.setValueAtTime(pitch, start)
  osc.frequency.exponentialRampToValueAtTime(pitch * rise, start + duration)
  gain.gain.setValueAtTime(0, start)
  gain.gain.linearRampToValueAtTime(amplitude, start + 0.006)
  gain.gain.exponentialRampToValueAtTime(0.00001, start + duration)
  osc.connect(gain).connect(to)
  osc.start(start)
  osc.stop(start + duration + 0.01)
}
export function chime(done = false, volume = 1) {
  const bus = sound.bus()
  if (!bus) return
  const { ctx, master } = bus
  for (let i = 0; i < (done ? 3 : 1); i++) {
    const hz = done ? 1108 : 1479
    tone(ctx, master, hz, done ? 0.44 : 0.14, i * 0.216, 0.055 * volume, 1)
    tone(ctx, master, hz * 2.01, 0.095, i * 0.216, 0.012 * volume, 1)
  }
}
export function voice(root, kind) {
  let gain,
    src,
    filter,
    pan,
    motor,
    last = -1,
    bubble = 0
  const water = ['tap', 'tub', 'flush', 'shower'].includes(kind)
  const freq = { tap: 1890, tub: 980, shower: 3780, flush: 340, range: 570, micro: 280 }[kind]
  const level = { tap: 0.128, tub: 0.17, shower: 0.085, flush: 0.41, range: 0.08, micro: 0.141 }[
    kind
  ]
  return (power, camera, state, t) => {
    const bus = power > 0 && !state.beyond && root.visible && sound.bus()
    if (!bus) {
      if (src) {
        const now = src.context.currentTime
        gain.gain.setTargetAtTime(0, now, 0.024)
        src.stop(now + 0.19)
        motor?.stop(now + 0.19)
        src = motor = null
      }
      return
    }
    const { ctx, master } = bus
    const now = ctx.currentTime
    if (src && now - last < 0.04) return
    last = now
    if (!src) {
      gain = ctx.createGain()
      gain.gain.value = 0
      src = ctx.createBufferSource()
      src.buffer = noise(ctx)
      src.loop = true
      filter = ctx.createBiquadFilter()
      filter.type = 'bandpass'
      filter.frequency.value = freq
      filter.Q.value = kind === 'flush' ? 1.45 : 0.79
      pan = ctx.createStereoPanner()
      src.connect(filter).connect(gain).connect(pan).connect(master)
      src.start(now, Math.random() * 1.9)
      if (kind === 'micro') {
        motor = ctx.createOscillator()
        motor.frequency.value = 120
        const hum = ctx.createGain()
        hum.gain.value = 0.19
        motor.connect(hum).connect(gain)
        motor.start()
      }
    }
    const [attenuation, x] = position(root, camera, state)
    pan.pan.setTargetAtTime(x, now, 0.03)
    const lfo = Math.sin(t * 4.5) * 0.048 + Math.sin(t * 8.3) * 0.038 + Math.sin(t * 13.6) * 0.018
    gain.gain.setTargetAtTime(level * power * attenuation * (1 + lfo), now, 0.038)
    filter.frequency.setTargetAtTime(
      freq * (1 + lfo * 1.8) * (kind === 'flush' ? 2.1 - power * 1.49 : 1),
      now,
      0.035,
    )
    if (water && kind !== 'shower' && now > bubble) {
      bubble = now + 0.04 + Math.random() * 0.12
      const flush = kind === 'flush'
      tone(
        ctx,
        gain,
        (flush ? 89 : 396) * (1 + Math.random()),
        flush ? 0.18 : 0.065,
        0,
        flush ? 0.12 : 0.06,
        1.62,
      )
    }
  }
}
