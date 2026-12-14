import assert from 'node:assert/strict'
import { PerspectiveCamera, Scene } from 'three'
import { wetOptics } from '../src/drain.js'

// Repeat the same deposition with a fixed seed so that a head turn,
// ascent speed and immersion time can each be tested independently.
function run({ speed = 52, depth = 60, soak = 105, pitch = 0, turn = 0, seed = 123 } = {}) {
  const scene = new Scene()
  const c = new PerspectiveCamera(60, 16 / 9)
  c.rotation.x = pitch
  const update = wetOptics(
    scene,
    () => ((seed = Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296,
  )
  const lens = scene.userData.lens
  const wet = { submerged: true, eyeDepth: depth, velocityY: speed }
  const dry = { submerged: false, eyeDepth: -0.5, velocityY: speed }
  update(wet, 0, c)
  for (let k = 0; k < soak; k++) update(wet, 1 / 60, c)
  update(dry, 1 / 60, c)
  let first = lens.beads.map((b) => b.clone())
  const load = lens.z
  for (let k = 0; k < 26; k++) {
    c.rotation.y += turn / 26
    update(dry, 1 / 60, c)
  }
  const sum = (fn) => lens.beads.reduce((a, b, i) => a + fn(b, first[i]), 0)
  const fall = sum((b, f) => f.y - b.y),
    drift = sum((b, f) => b.x - f.x)
  for (let k = 0; k < 132; k++) update(dry, 1 / 60, c)
  assert.equal(lens.x, -1)
  return { fall, drift, load }
}
const normal = run()
assert(normal.load > run({ speed: 12 }).load)
assert(normal.load > run({ soak: 18 }).load)
assert(normal.load > run({ depth: 2 }).load)
assert(normal.fall > run({ pitch: 1.5 }).fall)
assert(normal.fall > run({ speed: 9 }).fall)
assert.equal(normal.drift, 0)
assert(run({ turn: 0.62 }).drift > 0)
assert(run({ turn: -0.62 }).drift < 0)
assert.notEqual(normal.fall, run({ seed: 927 }).fall)
console.log(
  'Lens responds to ascent, immersion depth/time, pitch, both turn directions and bead distribution. Drains completely.',
)
