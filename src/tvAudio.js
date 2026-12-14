import * as T from 'three'
import { sound } from './sound.js'
import { blocks } from './architecture.js'

// Virtual speakers remain attached to the furniture, including a desk in motion.
// Give each device its own input so apps can keep playing after losing focus.
export function speaker() {
  const position = new T.Vector3(),
    delta = new T.Vector3(),
    right = new T.Vector3()
  let ctx,
    master,
    pan,
    eq,
    trim,
    focused = false
  function bus() {
    const sink = sound.bus()
    if (!sink) return null
    if (ctx !== sink.ctx) {
      ctx = sink.ctx
      master = ctx.createGain()
      eq = ctx.createBiquadFilter()
      eq.Q.value = -2
      pan = ctx.createStereoPanner()
      trim = ctx.createGain()
      trim.gain.value = 0
      master.connect(eq).connect(pan).connect(trim).connect(sink.master)
    }
    return { ctx, master }
  }
  function update(root, camera, state, near, enabled, leak = 0) {
    focused = near
    if (!enabled && !ctx) return
    if (!bus()) return
    if (leak) position.set(276.81, 56, 61.5)
    else root.getWorldPosition(position)
    delta.subVectors(position, camera.position)
    const d = delta.length()
    const walking = state.mode === 'walk' && !near
    const blocked =
      walking &&
      state.beyond == null &&
      blocks.some(([x, z, X, Z]) => {
        const a = (x - camera.position.x) / (delta.x || 1e-6),
          b = (X - camera.position.x) / (delta.x || 1e-6)
        const c = (z - camera.position.z) / (delta.z || 1e-6),
          e = (Z - camera.position.z) / (delta.z || 1e-6)
        return (
          Math.max(0.025, Math.min(a, b), Math.min(c, e)) <
          Math.min(0.955, Math.max(a, b), Math.max(c, e))
        )
      })
    const now = ctx.currentTime
    const gain = leak
      ? 0.042 * leak
      : near
        ? 1
        : walking
          ? (blocked ? 0.38 : 0.83) / (1 + (d / 134) ** 2)
          : 0.19
    const azimuth = walking
      ? delta.dot(right.setFromMatrixColumn(camera.matrixWorld, 0)) / Math.max(1, d)
      : 0
    trim.gain.setTargetAtTime(enabled && !document.hidden && !state.beyond ? gain : 0, now, 0.065)
    eq.frequency.setTargetAtTime(
      leak ? 720 : near ? 15200 : blocked ? 1070 : Math.max(2850, 10800 - 24 * d),
      now,
      0.081,
    )
    pan.pan.setTargetAtTime(azimuth * 0.82 * (state.reflected ? -1 : 1), now, 0.044)
  }
  function destroy() {
    trim?.disconnect()
    ctx = undefined
  }
  return {
    bus,
    update,
    destroy,
    cue: (...args) => {
      if (focused) sound.cue(...args)
    },
  }
}

// The archive and remote share a small decoded pool. The site loads only the
// selected takes. The offline bundle contains those same files as local URLs.
const clips = import.meta.glob('./tvTakes/*.mp3', { eager: true, query: '?url', import: 'default' })
const pool = new Map()
function audioBuffer(id, ctx) {
  const get = clips['./tvTakes/' + id + '.mp3']
  if (!get) return
  if (!pool.has(id)) {
    if (pool.size >= 4) pool.delete(pool.keys().next().value)
    pool.set(
      id,
      Promise.resolve(typeof get === 'function' ? get() : get)
        .then(async (url) => {
          const data = url.startsWith('data:')
            ? Uint8Array.from(atob(url.slice(url.indexOf(',') + 1)), (a) => a.charCodeAt(0)).buffer
            : await (await fetch(url)).arrayBuffer()
          return ctx.decodeAudioData(data)
        })
        .catch(() => {
          pool.delete(id)
          return null
        }),
    )
  }
  return pool.get(id)
}
export function voiceDeck(output) {
  let id,
    src,
    gain,
    stamp = 0,
    offset = 0,
    since = 0,
    revision = 0
  function stop() {
    if (src) {
      const old = src
      const time = src.context.currentTime
      gain.gain.setTargetAtTime(0, time, 0.006)
      old.stop(time + 0.043)
      old.onended = null
      src = null
    }
    revision++
    id = null
  }
  function cue(name, sec, enabled = true) {
    const bus = output.bus()
    if (!bus || !enabled || !name || document.hidden) {
      if (id) stop()
      return
    }
    const { ctx, master } = bus
    if (id === name && Math.abs(ctx.currentTime - stamp - sec) < 0.15) return
    stop()
    id = name
    stamp = ctx.currentTime - sec
    const generation = revision
    const media = audioBuffer(name, ctx)
    if (!media) return
    media.then((buffer) => {
      if (generation !== revision) return
      if (!buffer) {
        // Remain captioned on a failed connection and retry on a later tune.
        return
      }
      const t = ctx.currentTime - stamp
      if (t > buffer.duration - 0.01) return
      src = ctx.createBufferSource()
      src.buffer = buffer
      gain = ctx.createGain()
      since = ctx.currentTime + Math.max(0.003, -t)
      offset = Math.max(0, t)
      gain.gain.setValueAtTime(0.00001, since)
      gain.gain.linearRampToValueAtTime(0.94, since + 0.011)
      // Talkback, then the shopper’s phone call. Automate only the far end so the
      // host stays full-band in the same recorded take, including mid-line seeks.
      const remote = {
        'pier-live': [[2, 4.95]],
        'pier-end': [
          [0, 1.6],
          [3.28, 4.72],
        ],
        'brick-two': [
          [3.8, 6.64],
          [9.5, 16],
        ],
      }[name]
      if (!remote) src.connect(gain)
      else {
        const hp = ctx.createBiquadFilter(),
          lp = ctx.createBiquadFilter()
        hp.type = 'highpass'
        lp.type = 'lowpass'
        hp.Q.value = lp.Q.value = -2
        const filtered = remote.some(([a, b]) => offset >= a && offset < b)
        hp.frequency.value = filtered ? 340 : 18
        lp.frequency.value = filtered ? 3400 : 19700
        for (const [a, b] of remote)
          for (const [at, lo, hi] of [
            [a, 340, 3400],
            [b, 18, 19700],
          ]) {
            if (at <= offset) continue
            hp.frequency.setTargetAtTime(lo, since + at - offset, 0.012)
            lp.frequency.setTargetAtTime(hi, since + at - offset, 0.012)
          }
        src.connect(hp).connect(lp).connect(gain)
      }
      gain.connect(master)
      src.start(since, offset)
      src.onended = () => {
        if (generation === revision) src = null
      }
    })
  }
  return { cue, stop }
}
