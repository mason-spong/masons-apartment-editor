import { levelAt } from '../src/reservoirShore.js'
// Drive the production motion, path planner and skinning rig together.
// Distances are in inches. These are geometric opportunities to see the
// shark, not claims about pixel visibility after reflection or fog.
import assert from 'node:assert/strict'
import * as T from 'three'
import { encounter } from '../src/abyssEncounter.js'
import { animal } from '../src/abyssAnimal.js'
import { overDeck, walkable, landing } from '../src/endlessRoute.js'
import { motion } from '../src/liminalMotion.js'

const scene = new T.Scene(),
  gen = animal(scene, { uniforms: {} }, () => 0.5)
let fish
do fish = gen.next()
while (!fish.done)
const mesh = scene.getObjectByName('The witness')
const bones = mesh.material.uniforms.backbone.value
const world = { controls: { forward: 1 } }
let time = 0
const body = motion({
  ground: () => -1e6,
  abyssDepth: 920,
  water: (x, z) => levelAt(x, z, time),
})
walkable(body)
body.bind(world)
const run = encounter(
  fish.value,
  new T.Vector4(),
  new T.Vector4(),
  [],
  overDeck,
  undefined,
  undefined,
  undefined,
  (p, x, z) => world.swimming && world.move(p, x, z),
  { endless: true },
)
const c = new T.PerspectiveCamera()
const v = new T.Vector3(),
  prev = v.clone(),
  facing = v.clone(),
  eye = v.clone(),
  axis = v.clone(),
  skull = new T.Matrix4()
function test(name, position, seconds, hz, walk = false, fast = false, drive) {
  const dt = 1 / hz
  const p = c.position.set(...position)
  time = 0
  run.reset()
  body.update(c, 0)
  let previous = 0,
    longest = 0,
    held = 0,
    next = 0,
    missed = 0,
    gap = 0,
    closest = Infinity
  const passes = [],
    view = [0, 0, 0]
  let pass
  const relative = v.clone(),
    lastRelative = v.clone(),
    tail = v.clone(),
    shoulder = v.clone(),
    lastTail = v.clone(),
    lastShoulder = v.clone()
  const inverse = new T.Quaternion()
  const rig = mesh.material.uniforms
  let phase = rig.cycle.value,
    heldStill = 0,
    locked = 0,
    muscle = 0,
    blade = 0,
    samples = 0,
    glance = 0,
    released = false,
    finLead = 0,
    slow = 999,
    fastest = 0,
    bank = 0
  for (let i = 0; i < seconds * hz; i++) {
    time += dt
    if (drive) drive(time, p, dt)
    else if (walk) {
      const pace = world.swimming ? (fast ? 65 : 40) : (fast ? 129 : 66) * (1 - 0.32 * world.wading)
      world.move(p, 0, -pace * dt)
    } else p.set(...position)
    body.update(c, dt)
    c.rotation.set(-0.075, name === 'turn back' && time > 37 ? Math.PI : 0, 0, 'YXZ')
    c.getWorldDirection(facing)
    run.update(c, dt, world.submerged, time, world.swimming && world.eyeDepth > -15)
    const e = run.result,
      h = e.head
    assert(mesh.visible && Number.isFinite(e.nearest))
    if (i) {
      const speed = h.distanceTo(prev) / dt
      assert(speed > 44 && speed < 365, 'stalled or teleported at ' + time)
    }
    // Continuous actuation in the shark's own frame. Measure both
    // pitched shoulder and sculling tail independently of translation.
    // Match the caudal blade's hinge in the shader and water rig.
    tail
      .copy(fish.value.caudal)
      .sub(h)
      .applyQuaternion(inverse.copy(mesh.quaternion).invert())
      .divideScalar(e.scale)
    shoulder.set(73, 12, -297).applyMatrix4(bones[9])
    relative.subVectors(h, p)
    if (i) {
      // A moving world-space root alone misses the old overtake bug.
      // It matched the viewer closely enough to appear frozen for
      // nearly six seconds at walking pace and nine when sprinting.
      assert(rig.cycle.value - phase > 0.68 * dt, 'stopped stroke')
      if (e.nearest < 560) {
        heldStill = relative.distanceTo(lastRelative) < 26 * dt ? heldStill + dt : 0
        locked = Math.max(locked, heldStill)
        muscle += shoulder.distanceTo(lastShoulder)
        blade += tail.distanceTo(lastTail)
        samples += dt
      } else heldStill = 0
    }
    phase = rig.cycle.value
    lastRelative.copy(relative)
    lastTail.copy(tail)
    lastShoulder.copy(shoulder)
    if (time < 23) {
      // Verify the close look and release on the two-rail approach
      // independently of both the tail beat and head translation.
      const load = Math.abs(rig.scull.value)
      glance = Math.max(glance, load)
      if (glance > 0.42 && load < 0.08) released = true
      if (time < 13 && fish.value.dorsal.y > -12) finLead += dt
      slow = Math.min(slow, e.speed)
      if (time > 16) fastest = Math.max(fastest, e.speed)
      bank = Math.max(bank, Math.abs(rig.steering.value.x))
    }
    prev.copy(h)
    if (e.pass !== previous) {
      previous = e.pass
      pass = { n: previous, style: e.gesture, near: Infinity, peak: 0, front: 0, bank: 0 }
      passes.push(pass)
    }
    if (e.nearest < pass.near) {
      pass.near = Math.round(e.nearest)
      pass.peak = time
    }
    const zone = p.z < -23520 ? 2 : p.z < -13200 ? 1 : 0
    let front = false
    for (const q of fish.value.cuts) {
      if (q.y > -61) assert(!overDeck(q.x, q.z, 15), 'fin intersected bridge')
      const range = q.distanceTo(p)
      closest = Math.min(closest, range)
      if (v.subVectors(q, p).dot(facing) > range * 0.66 && range < (q.y > -32 ? 1270 : 550))
        front = true
    }
    if (front) {
      view[zone] += dt
      pass.front += dt
      missed = 0
    } else gap = Math.max(gap, (missed += dt))
    // The actual posed socket, rather than the location of the root.
    skull.multiplyMatrices(mesh.matrixWorld, bones[0])
    let watching = false
    for (const side of [-1, 1]) {
      eye.set(side * 60.5, 3, 0).applyMatrix4(skull)
      axis.set(side * 0.96, 0, 0.28).transformDirection(skull)
      const range = eye.distanceTo(p)
      if (range < 415 && axis.dot(v.subVectors(p, eye).normalize()) > 0.56 && axis.y > 0.045)
        watching = true
    }
    if (watching) {
      pass.bank += dt
      held += dt
      longest = Math.max(held, longest)
      if (zone === 1) next = Math.max(next, held)
    } else held = 0
    if (walk && p.z <= -landing) break
  }
  console.log(
    name,
    'seconds',
    Math.round(time),
    'longest bank',
    longest.toFixed(1),
    'wading bank',
    next.toFixed(1),
    'forward views',
    view.map(Math.round),
    'max gap',
    Math.round(gap),
    'closest',
    Math.round(closest),
  )
  if (process.argv.includes('--detail'))
    for (const m of passes)
      console.log(m.n, m.style, m.near, m.peak.toFixed(1), m.bank.toFixed(1), m.front.toFixed(1))
  assert(locked < 0.3, 'locked to camera')
  assert(
    samples > 1 && muscle / samples > 9 && blade / samples > 60,
    'insufficient body motion in close-up',
  )
  if (walk) {
    if (!fast) assert(released, 'first inspection held the same fin pose')
    assert(finLead > 5, 'fin not visible before close approach')
    assert(
      slow < 107 && fastest > 221 && bank > 0.31,
      'flat approach or no acceleration out of turn',
    )
    assert(
      passes.some((p) => p.style === 'shadow' && p.bank > 3),
      'missed moving broadside',
    )
  }
  if (process.argv.includes('--detail'))
    console.log(
      'close shoulder and tail speed in/s',
      Math.round(muscle / samples),
      Math.round(blade / samples),
      'locked seconds',
      locked,
    )
  return { z: p.z, view, passes, next, longest, gap, closest }
}
for (const [fast, hz] of [
  [false, 24],
  [false, 60],
  [true, 30],
]) {
  const result = test(fast ? 'running' : 'walking', [0, 61, 31], 480, hz, true, fast)
  assert(result.z <= -landing, 'failed to swim to exit')
  assert(result.passes[0].peak < 15 && result.passes[0].bank > 1, 'missed opening bank')
  assert(result.next > 3, 'no sustained eye inspection while wading')
  assert(
    result.view.every((s) => s > 4),
    'no forward sighting during a stage',
  )
  assert(result.gap < 75 && result.closest > 100)
}
for (const [name, pos] of [
  ['still', [0, 61, 31]],
  ['chest', [0, 7, -22450]],
  ['swimmer', [0, -7, -24140]],
  ['diver', [-2000, -370, -10000]],
  ['under bridge', [0, -306, -19000]],
]) {
  const result = test(name, pos, 180, 30)
  assert(result.gap < 50, 'long absence at rest')
  assert(result.longest > 4 && result.closest > 110, 'failed stationary pass')
  if (name === 'diver')
    assert(
      result.passes.some((p) => p.style === 'feint') &&
        result.passes.some((p) => p.style === 'circle'),
    )
}

// Walk, reverse direction while the animal is diving, then wait. Jump
// into the water off the side of the path, head away, and tread water.
for (const [name, pos, drive] of [
  [
    'turn back',
    [0, 61, -6100],
    (t, p, dt) => world.move(p, 0, dt * (t < 37 ? -66 : t < 76 ? 129 : 0)),
  ],
  ['off route', [0, 61, -11110], (t, p, dt) => world.move(p, dt * (t < 60 ? 40 : 0), 0)],
  [
    'deep dive',
    [490, -5, -16800],
    (t, p, dt) => {
      world.controls.crouch = t > 4 && t < 40
      world.move(p, 0, -dt * (t < 78 ? 40 : 0))
    },
  ],
]) {
  const result = test(name, pos, 210, 30, false, false, drive)
  assert(result.closest > 92 && result.longest > 1.6)
}
