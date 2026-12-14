// Reproduce the submerged orbit from Undertow, including the two passes
// before it. A small adjacent-joint angle can still hide a reversal of
// pitch across the whole forebody, so measure the orientations supplied to the skin shader.
import assert from 'node:assert/strict'
import * as T from 'three'
import { readFileSync } from 'node:fs'
import { abyss } from './obstacleCourse.mjs'
globalThis.document = {
  createElement: () => ({
    getContext() {
      return new Proxy({ canvas: this }, { get: (o, k) => o[k] ?? (() => ({ addColorStop() {} })) })
    },
  }),
}
const w = abyss(),
  camera = new T.PerspectiveCamera(),
  mesh = w.scene.getObjectByName('The witness')
const spine = mesh.material.uniforms.backbone.value,
  dir = new T.Vector3()
const track = JSON.parse(readFileSync(new URL('./undertow.json', import.meta.url))).find(
  (s) => s.name === 'watch',
)
const pitch = (k) =>
  (Math.asin(
    T.MathUtils.clamp(
      dir.setFromMatrixColumn(spine[k], 2).applyQuaternion(mesh.quaternion).y,
      -1,
      1,
    ),
  ) *
    180) /
  Math.PI
for (const hz of [60, 30, 24]) {
  w.enter(camera)
  const [x, y, z, X, Y, Z] = track.from
  camera.position.set(x, y, z)
  camera.lookAt(X, Y, Z)
  camera.updateMatrixWorld()
  w.update(camera, 0)
  let opposing = 0,
    spread = 0,
    slew = 0,
    last,
    n = 0,
    closest = Infinity,
    at,
    peak = 0
  for (let i = 0; i < hz * (track.skip + track.seconds); i++) {
    const t = i / hz - track.skip
    let j = 1
    while (j < track.look.length - 1 && t > track.look[j][0]) j++
    const a = track.look[j - 1],
      b = track.look[j]
    const f = T.MathUtils.smoothstep(t, a[0], b[0])
    const axis = (k) => T.MathUtils.lerp(a[k], b[k], f)
    camera.position.set(x, axis(1), z)
    camera.rotation.set((axis(3) * Math.PI) / 180, (axis(2) * Math.PI) / 180, 0, 'YXZ')
    camera.updateMatrixWorld()
    w.update(camera, 1 / hz)
    const h = pitch(0),
      g = pitch(6),
      s = pitch(10)
    if (t > 0 && w.encounter.gesture === 'double-back' && w.encounter.nearest < 580) {
      n++
      closest = Math.min(closest, w.encounter.nearest)
      // Head vs dorsal when the two pitch in opposite directions, and
      // head vs shoulder regardless of sign. Angles are in degrees.
      if (h * s < 0 && Math.abs(h - s) > opposing) {
        opposing = Math.abs(h - s)
        at = t
      }
      spread = Math.max(spread, Math.abs(h - g))
      slew = Math.max(slew, Math.abs(h - last) * hz)
      peak = Math.max(peak, h)
      if (process.argv.includes('--detail') && hz === 60 && i % 30 === 0)
        console.log(t, ...[h, g, s, w.encounter.nearest].map(Math.round))
    }
    last = h
  }
  console.log({ hz, seconds: n / hz, opposing, at, spread, slew, peak, closest })
  assert(n > hz * 8)
  assert(opposing < 16 && spread < 20 && slew < 26)
}
