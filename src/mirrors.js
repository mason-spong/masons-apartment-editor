import { partitions } from './architecture.js'
import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { items } from './kit.js'

// The walk camera sees reflectors on layer 1. Their virtual cameras see
// only layer 0, so nearby mirrors never recurse or compete for one slot.
export function mirrors(scene, eyes) {
  eyes.layers.enable(1)
  const planes = []
  for (const obj of items) {
    obj.traverse((m) => {
      if (
        !m.isMesh ||
        m.material.name !== 'mirror' ||
        (obj.name === 'Sliding wardrobe' && obj.userData.room === 'Sewing')
      )
        return
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox()
      const b = m.geometry.boundingBox,
        dim = b.getSize(new T.Vector3())
      const geom =
        obj.name === 'Round wall mirror'
          ? new T.CircleGeometry(14.61, 64)
          : new T.PlaneGeometry(dim.x - 0.08, dim.y - 0.08)
      const ref = new Reflector(geom, {
        textureWidth: 1280,
        textureHeight: 800,
        color: 0xafb6b6,
        multisample: 0,
        // A positive bias admits the backing into the reflection at grazing angles.
        clipBias: 0,
      })
      const anchor = b.getCenter(new T.Vector3())
      anchor.z = b.max.z + 0.04
      ref.visible = false
      ref.layers.set(1)
      // Keep the physical glass in the model, GLB and picking layer, but
      // exclude this mirror's own glass from its reflection pass.
      const reflect = ref.onBeforeRender
      ref.onBeforeRender = function (...args) {
        const visible = m.visible
        m.visible = false
        try {
          reflect.apply(this, args)
        } finally {
          m.visible = visible
        }
      }
      scene.add(ref)
      planes.push({ ref, anchor, m, obj, half: dim.x * 0.5 })
    })
  }
  const dir = new T.Vector3(),
    to = new T.Vector3()
  // Clip the horizontal sight interval against the union of visible,
  // full-height walls. A tiny remaining sliver still needs a reflection.
  const left = new T.Vector3(),
    right = new T.Vector3()
  function blocked(eye, ref, half) {
    left.set(-half, 0, 0).applyQuaternion(ref.quaternion).add(ref.position)
    right.set(half, 0, 0).applyQuaternion(ref.quaternion).add(ref.position)
    let spans = [[0, 1]]
    for (const [wall, vertical, pos, a, b] of partitions) {
      if (!wall.visible) continue
      const u = vertical ? 'x' : 'z',
        v = vertical ? 'z' : 'x'
      const s = (pos - eye[u]) / (left[u] - eye[u]),
        t = (pos - eye[u]) / (right[u] - eye[u])
      if (!(s > 0 && s < 1 && t > 0 && t < 1)) continue
      const x = eye[v] + s * (left[v] - eye[v]),
        y = eye[v] + t * (right[v] - eye[v])
      const lo = Math.min(x, y),
        hi = Math.max(x, y)
      if (lo >= a && hi <= b) return true
      if (hi <= a || lo >= b || hi - lo < 0.0001) continue
      // Wall edges project onto parameters along the actual mirror plane.
      const project = (k) => {
        const m = (k - eye[v]) / (pos - eye[u])
        return (
          (eye[v] + m * (left[u] - eye[u]) - left[v]) /
          (right[v] - left[v] - m * (right[u] - left[u]))
        )
      }
      const first = project(Math.max(lo, a)),
        last = project(Math.min(hi, b))
      const l = Math.min(first, last),
        r = Math.max(first, last)
      const next = []
      for (const [start, end] of spans) {
        if (l > start) next.push([start, Math.min(l, end)])
        if (r < end) next.push([Math.max(r, start), end])
      }
      if (!next.length) return true
      spans = next
    }
    return false
  }
  return (camera) => {
    for (const { ref, anchor, m, obj, half } of planes) {
      ref.visible = false
      if (!camera || !obj.visible) continue
      m.updateWorldMatrix(true, false)
      ref.position.copy(anchor).applyMatrix4(m.matrixWorld)
      m.getWorldQuaternion(ref.quaternion)
      to.subVectors(camera.position, ref.position)
      // The renderer culls out-of-frustum planes. A mirror may still fill
      // part of the screen when its center is behind the camera.
      if (to.dot(dir.set(0, 0, 1).applyQuaternion(ref.quaternion)) < 0.4) continue
      if (blocked(camera.position, ref, half)) continue
      ref.visible = true
      for (let p = m; p; p = p.parent) if (!p.visible) ref.visible = false
    }
  }
}
