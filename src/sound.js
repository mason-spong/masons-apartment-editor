import { preloadFoley, takeFoley } from './recordings.js'
import { Vector3 } from 'three'
import { actions } from './kit.js'
import { blocks } from './architecture.js'
import { createFoley, step } from './foley.js'
import { createAmbience } from './ambience.js'

// Short stereo early reflections and a damped diffuse tail. Keep the dry
// transient intact so a latch still locates precisely in the stereo field.
function reflections(ctx, out) {
  const ir = ctx.createBuffer(2, Math.ceil(ctx.sampleRate * 0.46), ctx.sampleRate)
  for (let c = 0; c < 2; c++) {
    const samples = ir.getChannelData(c)
    let low = 0
    for (let i = Math.floor(0.023 * ctx.sampleRate); i < samples.length; i++) {
      const t = i / ctx.sampleRate,
        white = Math.random() * 2 - 1
      low += (white - low) * 0.34
      samples[i] = 0.09 * (low + 0.35 * white * Math.exp(-22 * t)) * Math.exp(-16 * t)
    }
    for (const [i, ms] of [6, 11, 18, 28, 39].entries()) {
      samples[Math.round((ctx.sampleRate * (ms + ((i + c) % 2) * 2.3)) / 1000)] = 0.47 * 0.74 ** i
    }
  }
  const reverb = ctx.createConvolver()
  reverb.normalize = false
  reverb.buffer = ir
  reverb.connect(out)
  return reverb
}

// Use the same partitions and flooring as walking. Trim the ends of the
// segment so a fitting mounted directly on a wall won't muffle itself.
function obstructed(a, b) {
  const dx = b.x - a.x,
    dz = b.z - a.z
  for (const [x, z, X, Z] of blocks) {
    const left = (x - a.x) / (dx || 1e-6),
      right = (X - a.x) / (dx || 1e-6)
    const front = (z - a.z) / (dz || 1e-6),
      back = (Z - a.z) / (dz || 1e-6)
    if (
      Math.max(0.06, Math.min(left, right), Math.min(front, back)) <
      Math.min(0.94, Math.max(left, right), Math.max(front, back))
    )
      return true
  }
  return false
}
const tiled = ({ x, z }) => (x < 161 ? z < 119 : (x < 246 && z < 99) || (x >= 340 && z >= 169))
const pref = 'aster.sound'
const buttons = [...document.querySelectorAll('#sound,#walkSound')]
let enabled = true,
  ctx,
  master,
  room,
  play,
  ambience,
  ambienceLevel,
  camera,
  state,
  sashes,
  fadeTimer,
  updateTimer
let steps = 0,
  lastStep = -1,
  foot = 1,
  lastGroup = -1,
  count = 0,
  nextStride = 13
const voices = new Map()
try {
  enabled = localStorage.getItem(pref) !== 'off'
} catch {}
function status() {
  for (const b of buttons) {
    b.setAttribute('aria-pressed', enabled)
    b.title = (enabled ? 'Mute' : 'Enable') + ' sound (N)'
  }
}
function gain(out, value) {
  const g = ctx.createGain()
  g.gain.value = value
  g.connect(out)
  return g
}
function init() {
  ctx = new AudioContext({ latencyHint: 'interactive' })
  const limiter = ctx.createDynamicsCompressor()
  limiter.threshold.value = -9
  limiter.knee.value = 6
  limiter.ratio.value = 12
  limiter.attack.value = 0.003
  limiter.release.value = 0.15
  limiter.connect(ctx.destination)
  master = gain(limiter, 0)
  room = gain(reflections(ctx, master), 0.16)
  preloadFoley(ctx)
  play = createFoley(ctx)
  sashes = actions
    .filter((a) => a.name.startsWith('Sash '))
    .map((a) => ({ a, ...a.o.getWorldPosition(new Vector3()) }))
  ambienceLevel = gain(master, 0.76)
  ambience = createAmbience(ctx, ambienceLevel)
  update()
}
let transportPaused = false
function wake(e) {
  if (
    !enabled ||
    transportPaused ||
    document.hidden ||
    e?.target?.closest?.('#sound,#walkSound') ||
    e?.key?.toLowerCase() === 'n'
  )
    return
  try {
    if (!ctx) init()
    if (ctx.state !== 'running') ctx.resume().catch(() => {})
    if (fadeTimer || master.gain.value === 0) {
      clearTimeout(fadeTimer)
      fadeTimer = null
      master.gain.setTargetAtTime(1, ctx.currentTime, 0.045)
      update()
    }
  } catch {
    enabled = false
    status()
    for (const b of buttons) {
      b.disabled = true
      b.title = 'Sound unavailable in this browser'
    }
  }
}
function silence() {
  if (!ctx || !master) return
  clearTimeout(fadeTimer)
  clearTimeout(updateTimer)
  updateTimer = null
  master.gain.setTargetAtTime(0, ctx.currentTime, 0.012)
  for (const v of voices.values()) v.gain.setTargetAtTime(0, ctx.currentTime, 0.006)
  voices.clear()
  fadeTimer = setTimeout(() => ctx.suspend().catch(() => {}), 110)
}
function toggle() {
  enabled = !enabled
  status()
  try {
    localStorage.setItem(pref, enabled ? 'on' : 'off')
  } catch {}
  if (enabled) {
    wake()
    cue('finish')
  } else silence()
}
for (const b of buttons) b.onclick = toggle
status()
for (const type of ['pointerdown', 'pointerup', 'keydown', 'click'])
  document.addEventListener(type, wake, true)
document.addEventListener('visibilitychange', () => (document.hidden ? silence() : ctx && wake()))
window.addEventListener('pagehide', silence)
window.addEventListener('pageshow', () => {
  if (ctx) wake()
})
const live = () => enabled && ctx && master && !document.hidden
function update() {
  if (!live() || !state || !ambience) return
  ambienceLevel.gain.setTargetAtTime(state.beyond ? 0 : 0.76, ctx.currentTime, 0.24)
  if (state.beyond) {
    room.gain.setTargetAtTime(0.53, ctx.currentTime, 0.16)
    return
  }
  const walk = state.mode === 'walk'
  const { x, z } = camera.position
  const yaw = walk ? camera.rotation.y : 0
  for (const w of sashes) w.open = w.a.t
  room.gain.setTargetAtTime(
    walk ? (tiled(camera.position) ? 0.35 : 0.24) : 0.18,
    ctx.currentTime,
    0.08,
  )
  ambience({
    x,
    z,
    yaw: state.reflected ? yaw + Math.PI : yaw,
    walk,
    minute: state.minute,
    rise: state.day.rise,
    set: state.day.set,
    windows: sashes,
  })
}
function listen(cam, s) {
  camera = cam
  state = s
  if (!live() || updateTimer) return
  updateTimer = setTimeout(() => {
    updateTimer = null
    update()
  }, 90)
}
function spatial(a) {
  const pt = a.o.getWorldPosition(new Vector3())
  let pan,
    level = 1,
    hz = 15300
  if (state.mode === 'walk') {
    const eye = camera.position,
      d = pt.distanceTo(eye),
      yaw = camera.rotation.y
    pan = ((pt.x - eye.x) * Math.cos(yaw) - (pt.z - eye.z) * Math.sin(yaw)) / Math.max(24, d)
    level = 1 / (1 + Math.max(0, d - 50) / 155)
    if (obstructed(eye, pt)) {
      hz = 1650
      level *= 0.57
    } else hz = Math.max(5400, hz - d * 28)
  } else pan = pt.project(camera).x
  const p = ctx.createStereoPanner()
  p.pan.value = Math.max(-0.78, Math.min(0.78, pan * (state.reflected ? -0.86 : 0.86)))
  p.connect(master)
  p.connect(room)
  const f = ctx.createBiquadFilter()
  f.frequency.value = hz
  f.Q.value = -3
  f.connect(p)
  return gain(f, level)
}
function motion(a, duration, target = a.target) {
  if (!live() || !a.root.visible || !camera) return
  const now = ctx.currentTime
  voices.get(a)?.gain.setTargetAtTime(0, now, 0.009)
  // Whole cabinets and all-window commands share one restrained group cue.
  if (now - lastGroup > 0.06) {
    lastGroup = now
    count = 0
  }
  if (++count > 3) return
  const node = spatial(a)
  node.gain.value /= count ** 1.65
  if (a.o.userData.tray && count === 1) {
    const neighbors = [...voices.keys()].filter((v) => v !== a && v.root === a.root).length
    node.gain.value /= Math.sqrt(1 + Math.min(3, neighbors) * 0.52)
  }
  voices.set(a, node)
  play({ ...a, target }, target > a.t, duration, node)
  setTimeout(
    () => {
      node.disconnect()
      if (voices.get(a) === node) voices.delete(a)
    },
    (duration + 1.35) * 1000,
  )
}
let scrubTime = -1
function scrub(a, value) {
  if (!live() || value === a.t) return
  if (value !== 0 && value !== 1 && ctx.currentTime - scrubTime < 0.18) return
  scrubTime = ctx.currentTime
  motion(a, 0.115, value)
}
function travel(pos, inches, fast) {
  // Stride timing also drives surface physics when the mix is off.
  if(!live()&&!state?.beyond)return
  const clock=performance.now()*.001
  if (clock - lastStep > 0.45) {
    steps = 0
    nextStride = 13
  }
  lastStep = clock
  steps += inches
  if (steps < nextStride) return
  steps -= nextStride
  nextStride = (fast ? 33 : 26) * (0.93 + Math.random() * 0.14)
  if (state?.beyond) {
    state.beyond.step(pos, fast)
    return
  }
  if (state?.mode === 'walk' && pos.y > 62) return
  const p = ctx.createStereoPanner()
  foot *= -1
  p.pan.value = 0.12 * foot
  p.connect(master)
  p.connect(room)
  const tile = tiled(pos)
  const surface = takeFoley(tile ? 'tile' : 'wood')
  if (surface) {
    const src = ctx.createBufferSource()
    src.buffer = surface
    src.playbackRate.value = (fast ? 1.09 : 0.97) + foot * 0.027 + (Math.random() - 0.5) * 0.115
    src.connect(gain(p, (fast ? 0.89 : 0.67) * (0.83 + Math.random() * 0.25)))
    src.start()
  }
  step(ctx, gain(p, surface ? 0.15 : 0.7), tile, fast)
}
// Small, dry mechanical ticks for deliberate tool actions only.
function cue(type) {
  if (!live()) return
  const hz = { mark: 810, finish: 1170, place: 171, switch: 540 }[type]
  const n = ctx.createBuffer(1, 2400, 24000),
    y = n.getChannelData(0)
  for (let i = 0; i < y.length; i++) {
    const t = i / 24000,
      phase = t * hz * 2 * Math.PI
    y[i] =
      Math.min(1, t * 1600) *
      (0.055 * Math.sin(phase) +
        0.024 * Math.sin(phase * 2.43) +
        0.04 * (Math.random() - 0.5) * Math.exp(-t * 200)) *
      Math.exp(-t * (type === 'place' ? 68 : 124))
  }
  const src = ctx.createBufferSource()
  src.buffer = n
  src.connect(master)
  src.start()
}
document.addEventListener('click', (e) => {
  if (e.target.closest('[data-layer],[data-tool],#walls,#grounds,#undo,#redo,#play')) cue('switch')
})
export const sound = {
  bus: () => (live() ? { ctx, master } : null),
  pause(value) {
    transportPaused = value
    if (value) silence()
    else if (ctx) wake()
  },
  listen,
  motion,
  scrub,
  travel,
  toggle,
  cue,
  rocker(on) {
    if (!live()) return
    // Two closely spaced contacts, with a short plastic housing resonance.
    const buffer = ctx.createBuffer(1, 1680, 24000)
    const y = buffer.getChannelData(0)
    const snap = on ? 0.009 : 0.012
    for (let i = 0; i < y.length; i++) {
      const t = i / 24000, a = t - snap
      const noise = Math.random() - .5
      y[i] = .18 * noise * Math.exp(-480*t)
      if (a >= 0) y[i] += .32 * noise * Math.exp(-360*a) +
        (.058*Math.sin(a*(on ? 4200 : 3500)) + .027*Math.sin(a*11100))*Math.exp(-160*a)
    }
    const source = ctx.createBufferSource()
    source.buffer = buffer
    source.playbackRate.value = .97 + Math.random()*.06
    source.connect(master)
    source.start()
  },
}
