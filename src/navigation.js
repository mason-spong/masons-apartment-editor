import { items } from './kit.js'
import * as T from 'three'
import { blocks, portals } from './architecture.js'

// Use the actual surface under the reticle. Allow a little bend toward
// low objects without extending horizontal reach past four feet.
export function withinReach(eye, point) {
  const dx = point.x - eye.x
  const dz = point.z - eye.z
  const dy = point.y - eye.y
  const vertical = dy < 0 ? Math.min(0, dy + 18) : dy
  return dx * dx + dz * dz + vertical * vertical <= 48 * 48
}

// Inches. Use short steps to slide along jambs even after a slow frame.
// A door may swing into a stationary camera. Always permit moving out of
// that overlap without snapping the camera to the other side of the leaf.
const probe = new T.Vector3()
function penetration(x, z) {
  let depth = 0
  for (const [a, b, c, d] of blocks) {
    depth = Math.max(depth, Math.min(x - a + 3, c - x + 3, z - b + 3, d - z + 3))
  }
  for (const [panel, width, sign] of portals) {
    const p = panel.worldToLocal(probe.set(x, 32, z))
    depth = Math.max(depth, Math.min(p.x * sign + 2, width + 2 - p.x * sign, 3.5 - Math.abs(p.z)))
  }
  for (const o of items) {
    const box = o.collider
    if (!box || !o.visible || o.position.y > 50) continue
    const p = (o.colliderFrame || o).worldToLocal(probe.set(x, 32, z))
    const r = 2.65
    depth = Math.max(
      depth,
      Math.min(p.x - box.min.x + r, box.max.x + r - p.x, p.z - box.min.z + r, box.max.z + r - p.z),
    )
  }
  return depth
}
export function moveCamera(p, dx, dz, state) {
  const x0 = p.x,
    z0 = p.z
  const steps = Math.ceil(Math.max(Math.abs(dx), Math.abs(dz)))
  let overlap = penetration(p.x, p.z)
  function advance(x, z) {
    if (
      x < 3 ||
      z < 3 ||
      x > 393 ||
      z > 325 ||
      (x < 33 &&
        z >= 119 &&
        !((state?.gateReady || (p.x < 33 && x >= p.x)) && z > 156 && z < 186 && x > 19)) ||
      (x > 198 && z > 299)
    )
      return
    // The mirror is walkable only inside the aperture. A panel on its
    // rear track may sit behind the active pane when both are stacked.
    if (state?.journey?.panelBlocks(p, x, z)) return
    const next = penetration(x, z)
    if (next > overlap + 1e-7) return
    overlap = next
    p.x = x
    p.z = z
  }
  for (let i = 0; i < steps; i++) {
    if (dx) advance(p.x + dx / steps, p.z)
    if (dz) advance(p.x, p.z + dz / steps)
  }
  return x0 !== p.x || z0 !== p.z
}
