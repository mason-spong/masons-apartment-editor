import assert from 'node:assert/strict'
import { PerspectiveCamera, Vector3 } from 'three'
import { intersects, transfer, distance, lateral } from '../src/threshold.js'
const make = (x, y, z, nx, nz) => ({ x, y, z, nx, nz, w: 30, h: 80 })
const front = make(26.1, 0, 171, 1, 0),
  glass = make(276.81, 8, 47, 1, 0)
const cabin = make(0, 0, 35, 0, -1),
  pool = make(0, 8, 120, 0, -1)
for (const [a, b, flip] of [
  [glass, glass, true],
  [front, cabin, true],
  [pool, front, false],
  [cabin, pool, false],
]) {
  const cam = new PerspectiveCamera()
  for (let i = -13; i <= 13; i++) {
    const pos = new Vector3(a.x + a.nx * 7 + i * a.nz, a.y + 45, a.z + a.nz * 7 - i * a.nx)
    const end = pos.clone().sub(new Vector3(9 * a.nx, 1, 9 * a.nz))
    assert(intersects(pos, end, a))
    assert(!intersects(end, pos, a))
    assert(!intersects(pos.clone().setY(120), end.clone().setY(120), a))
    cam.position.copy(end)
    cam.rotation.set(0.24, 0.52 + i / 11, 0, 'YXZ')
    const yaw = cam.rotation.y
    const velocity = new Vector3(101, 35, -61)
    transfer(cam, a, b, flip, velocity)
    assert(Math.abs(distance(cam.position, b) - 2) < 1e-5)
    assert(Math.abs(lateral(cam.position, b) - i * (flip ? 1 : -1)) < 1e-5)
    transfer(cam, b, a, flip, velocity)
    assert(cam.position.distanceTo(end) < 1e-5)
    assert(Math.abs(cam.rotation.y - yaw) < 1e-5)
    assert(Math.abs(cam.rotation.x - 0.24) < 1e-5)
    assert(velocity.distanceTo(new Vector3(101, 35, -61)) < 1e-5)
  }
}
console.log(
  'Thresholds preserve approach, stride, height, heading and handedness in both directions',
)
