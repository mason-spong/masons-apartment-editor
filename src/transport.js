import * as T from 'three'
import TransportWorker from './transport.worker.js?worker&inline'
import { items, home, actions, pose } from './kit.js'

function volume(w, h, d, mips) {
  const t = new T.Data3DTexture(new Uint8Array(w * h * d * (mips ? 1 : 4)), w, h, d)
  t.format = mips ? T.RedFormat : T.RGBAFormat
  t.minFilter = mips ? T.LinearMipMapLinearFilter : T.LinearFilter
  t.magFilter = T.LinearFilter
  t.generateMipmaps = mips
  t.needsUpdate = true
  return t
}
export function transport(redraw, windows, lamps, banks) {
  const grid = volume(208, 54, 172, true),
    field = volume(104, 27, 172, false)
  const uniforms = {
    occupancy: { value: grid },
    transportMap: { value: field },
    priorGrid: { value: volume(208, 54, 172, true) },
    priorField: { value: volume(104, 27, 172, false) },
    fieldBlend: { value: 1 },
    indirectReady: { value: 0 },
  }
  let known = new Set(),
    ready = 0,
    settled = 0,
    pending = null,
    fade = 0,
    duration = 0,
    firstBake = true,
    revision = 0,
    busy = false,
    timer,
    signature = '',
    dirty = true
  let worker
  try {
    worker = new TransportWorker()
  } catch (e) {
    console.warn('Analytic lighting fallback', e)
    return { uniforms, geometry: 0, version: 'fallback', check() {} }
  }
  function launch() {
    if (busy || !worker) return
    dirty = false
    // Bake the destination while the real articulated meshes are still
    // travelling. Structured cloning snapshots the matrices synchronously.
    const moving = actions.filter((a) => a.t !== a.target)
    const current = moving.map((a) => a.t)
    moving.forEach((a) => pose(a, a.target))
    try {
      home.updateMatrixWorld(true)
      const rows = [],
        next = new Set()
      for (const root of items) {
        if (!root.visible || root.userData.floor || root.name === 'Double-hung window') continue
        root.traverse((m) => {
          if (
            !m.isMesh ||
            m.userData.soft ||
            m.userData.transient ||
            m.material?.transparent ||
            !m.geometry.attributes.position
          )
            return
          for (let a = m; a !== root; a = a.parent) if (a.userData.equipment && !a.visible) return
          const geo = m.geometry
          const fresh = !known.has(geo.id) && !next.has(geo.id)
          rows.push([
            geo.id,
            m.matrixWorld.elements,
            fresh ? geo.attributes.position.array : null,
            fresh ? geo.index?.array : null,
          ])
          next.add(geo.id)
        })
      }
      known = next
      const coord = (v) => [(v.x + 8) / 2, (v.y + 4) / 2, (v.z + 8) / 2]
      busy = true
      worker.postMessage({
        rows,
        revision,
        banks: banks.map((group) => group.map((l) => coord({ x: l.x, y: 96, z: l.z }))),
        portals: windows.map((w) => [...coord(w), w.span * 0.5, w.x > 380]),
        lamps: lamps.map((l) => coord(l.light)),
      })
    } finally {
      moving.forEach((a, i) => pose(a, current[i]))
      if (moving.length) home.updateMatrixWorld(true)
    }
  }
  worker.onmessage = ({ data }) => {
    busy = false
    if (data.revision === revision) {
      pending = data
      if (import.meta.env.DEV) console.debug('Light field', Math.round(data.ms), 'ms')
      redraw()
    }
    if (dirty) {
      clearTimeout(timer)
      timer = setTimeout(launch, 80)
    }
  }
  worker.onerror = (e) => {
    console.warn('Light field unavailable', e.message)
    worker.terminate()
    worker = null
  }
  function interpolate() {
    const now = performance.now()
    if (fade) {
      const w = T.MathUtils.smoothstep(now, fade, fade + duration)
      uniforms.fieldBlend.value = w
      if (firstBake) uniforms.indirectReady.value = w
      if (w === 1) {
        fade = 0
        firstBake = false
      } else redraw()
    }
    // Never overwrite the visible pair mid-fade, even on rapid reversals.
    if (!fade && pending) {
      if (pending.revision !== revision) {
        pending = null
        return
      }
      for (const [next, old, pixels] of [
        [uniforms.occupancy, uniforms.priorGrid, pending.voxels],
        [uniforms.transportMap, uniforms.priorField, pending.light],
      ]) {
        const spare = old.value
        old.value = next.value
        next.value = spare
        spare.image.data = pixels
        spare.needsUpdate = true
      }
      ready = pending.revision
      pending = null
      fade = now
      duration = firstBake
        ? 215
        : Math.max(
            285,
            ...actions.map((a) => (a.name === 'Raise desk' ? Math.abs(a.target - a.t) * 850 : 0)),
          )
      uniforms.fieldBlend.value = 0
      redraw()
    }
  }
  // Only a different destination invalidates the light field. During
  // animation, pose changes alone don't enqueue another worker job.
  function check(state, changed) {
    interpolate()
    if (!worker || state.solo || !state.layers.shell || (!changed && signature)) return
    const moving = actions.some((a) => a.t !== a.target)
    const key =
      actions.map((a) => a.target).join(',') +
      items
        .filter((o) => o.visible)
        .map((o) => o.id + '/' + o.position.toArray().join('/') + '/' + o.rotation.y)
        .join('|') +
      state.layers.equipment
    if (signature === key) {
      if (!moving) settled = revision
      return
    }
    const first = !signature
    signature = key
    revision++
    dirty = true
    clearTimeout(timer)
    if (!moving) settled = revision
    if (first || moving) launch()
    else timer = setTimeout(launch, 64)
  }
  return {
    uniforms,
    check,
    get geometry() {
      return settled
    },
    get version() {
      return settled + '-' + (fade ? 0 : ready)
    },
  }
}
