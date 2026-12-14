// Inspect the socket on the near side, in the same frame as the skin shader.
// These are opportunities to make eye contact, before any pier occlusion.
import * as T from 'three'
import assert from 'node:assert/strict'
import { abyss } from './obstacleCourse.mjs'
globalThis.document = {
  createElement: () => ({
    getContext() {
      return new Proxy({ canvas: this }, { get: (o, k) => o[k] ?? (() => ({ addColorStop() {} })) })
    },
  }),
}
const w = abyss(),
  c = new T.PerspectiveCamera(),
  m = w.scene.getObjectByName('The witness')
const axis = new T.Vector3(),
  eye = new T.Vector3(),
  sight = new T.Vector3(),
  forward = new T.Vector3(),
  skull = new T.Matrix4()
const dt = 1 / 30
let sum = 0,
  front = 0
for (const [name, x, z, dx, dz] of [
  ['entry', 177, -234, 1, 0],
  ['basin', 933, -234, 0, -1],
  ['arch', -825, -3800, 0, -1],
  ['deep', -844, -4100, 0, -1],
])
  for (const y of [-105, -205, -317, -520]) {
    w.enter(c)
    c.position.set(x, y, z)
    c.lookAt(x + dx, y, z + dz)
    c.getWorldDirection(forward)
    c.updateMatrixWorld()
    w.controls = { forward: 1 }
    w.update(c, 0)
    let time = 0,
      view = 0,
      near = 0,
      passes = new Set(),
      mid = 0,
      bank = 0
    for (let i = 0; i < 120 / dt; i++) {
      c.position.set(x, y, z)
      w.update(c, dt)
      const e = w.encounter
      if (e.nearest > 540) continue
      near += dt
      skull.multiplyMatrices(m.matrixWorld, m.material.uniforms.backbone.value[0])
      for (const side of [-1, 1]) {
        eye.set(60.5 * side, 3, 0).applyMatrix4(skull)
        sight.subVectors(c.position, eye)
        const range = sight.length()
        sight.normalize()
        axis.set(0.96 * side, 0, 0.28).transformDirection(skull)
        if (range > 450 || axis.dot(sight) < 0.55 || Math.abs(sight.y) > 0.27) continue
        time += dt
        passes.add(e.pass)
        if (forward.dot(sight) < -0.72) view += dt
        if (Math.abs(sight.y) < 0.15) mid += dt
        if (axis.y > 0.06) bank += dt
      }
    }
    assert(time > 1, name + ' has no sustained near-eye pass at ' + y)
    if (name === 'arch') assert(view > 6 && bank > 3, name + ' missed a banked broadside at ' + y)
    sum += time
    front += view
    console.log(
      name,
      y,
      ...[near, time, view, mid, bank].map((v) => +v.toFixed(1)),
      [...passes].join(','),
    )
  }
console.log('Eye line', sum.toFixed(1), 'ahead', front.toFixed(1))

assert(front > 50 && sum > 94)
