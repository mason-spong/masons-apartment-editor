import * as T from 'three'
import { items, H } from './kit.js'
import { cuts } from './architecture.js'

// Keep cut heights in the viewer. Layouts and full-height exports stay intact.
export function cutaway(scene) {
  const faces = new Map(),
    caps = [],
    upperCasters = []
  const westDecor = ['Metal wall sculpture', 'Coat hooks']
  const decor = items.filter((o) =>
    [...westDecor, 'Paired brass prints', 'Round wall mirror'].includes(o.name),
  )
  function face(side) {
    const key = side.join(',')
    if (!faces.has(key))
      faces.set(key, {
        side,
        plane: new T.Plane(new T.Vector3(0, -1, 0), H + 1),
        materials: new Map(),
      })
    return faces.get(key)
  }
  function register(obj, side) {
    const f = face(side)
    obj.traverse((m) => {
      if (!m.isMesh) return
      // Sky cards behind the glass must never occlude the sun in Walk.
      if (m.material.isMeshBasicMaterial && m.material.map) m.castShadow = false
      if (m.castShadow) upperCasters.push(m)
      const source = m.material
      if (!f.materials.has(source)) {
        const material = source.clone()
        material.clippingPlanes = [f.plane]
        f.materials.set(source, material)
      }
      m.material = f.materials.get(source)
    })
    // Cover the exposed cross sections while a wall is partially lowered.
    for (const [x, w, d, bottom, top, material] of obj.sections || []) {
      const cap = new T.Mesh(new T.PlaneGeometry(w, d), material)
      cap.rotation.x = -Math.PI / 2
      cap.rotateZ(obj.parent.rotation.y)
      cap.position.copy(obj.localToWorld(new T.Vector3(x, 0, 0)))
      cap.visible = false
      cap.owner = obj.parent
      scene.add(cap)
      caps.push({ cap, plane: f.plane, bottom, top })
    }
  }
  for (const [obj, side] of cuts) if (side) register(obj, side)
  for (const o of decor) if (westDecor.includes(o.name)) register(o, [-1, 0])
  let fullShadow
  function update(state, az) {
    const full = state.mode === 'walk' || state.wall === 2 || !!state.solo
    const auto = state.mode === 'orbit' && state.wall === 0
    const shadowChanged = fullShadow !== full
    if (shadowChanged) {
      fullShadow = full
      for (const m of upperCasters) m.castShadow = full
    }
    for (const { side, plane } of faces.values()) {
      const facing = -Math.sin(az) * side[0] - Math.cos(az) * side[1]
      const fraction = full ? 1 : auto ? T.MathUtils.smoothstep(facing, 0, 0.21) : 0
      plane.constant = fraction === 1 ? 1e4 : 9 + (H - 9) * fraction
    }
    for (const [obj, side] of cuts) obj.visible = full || !!(side && face(side).plane.constant > 9)
    for (const { cap, plane, bottom, top } of caps) {
      cap.visible = cap.owner.visible && plane.constant > bottom && plane.constant < top
      if (cap.visible) cap.position.y = plane.constant
    }
    for (const o of decor) {
      const u = o.userData
      o.visible =
        (!state.solo || o === state.solo) &&
        state.layers.furniture &&
        !u.hidden &&
        !u.removed &&
        (full || (westDecor.includes(o.name) && face([-1, 0]).plane.constant > 9))
    }
    return shadowChanged
  }
  return { update, caps }
}
