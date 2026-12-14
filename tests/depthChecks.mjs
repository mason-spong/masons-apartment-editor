// Exercise the same inch-based controller as Walk. No camera teleports
// inside a route. Sub-steps include both the stride and the fixed-time loop.
import { PerspectiveCamera } from 'three'
import assert from 'node:assert/strict'
export function actor(world, x, y, z) {
  const c = new PerspectiveCamera()
  const p = c.position
  p.set(x, y, z)
  world.controls = {}
  world.update(c, 0)
  function walk(dx = 0, dz = 0, frames = Math.ceil(Math.hypot(dx, dz) / 1.75), controls = {}) {
    world.controls = controls
    for (let i = 0; i < frames; i++) {
      world.move(p, dx / frames, dz / frames)
      world.update(c, 1 / 60)
      assert(Number.isFinite(p.y))
    }
  }
  function to(x, z) {
    walk(x - p.x, z - p.z)
    assert(
      Math.hypot(p.x - x, p.z - z) < 0.001,
      'Blocked reaching ' + [x, z] + ' at ' + p.toArray(),
    )
  }
  const wait = (k = 72, controls) => walk(0, 0, k, controls)
  const show = () => [
    ...p.toArray().map((x) => Math.round(x * 10) * 0.1),
    world.swimming,
    world.sliding,
    world.grounded,
    world.footHeight,
  ]
  return { c, p, walk, to, wait, show }
}
