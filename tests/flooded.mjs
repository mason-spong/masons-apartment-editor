import { actor } from './depthChecks.mjs'
import assert from 'node:assert/strict'
import { PerspectiveCamera } from 'three'
import { gallery } from '../src/gallery.js'
import { abyss } from '../src/abyss.js'

// Room construction bakes light maps. Collision and triggers are independent
// of the texture pixels, so they can be tested without a GPU.
globalThis.document = {
  createElement() {
    return {
      getContext() {
        return new Proxy(
          { canvas: this },
          { get: (o, k) => o[k] ?? (() => ({ addColorStop() {} })) },
        )
      },
    }
  },
}
// The walkable floor slopes below a fixed datum. Two solid wings
// separate the ramps, including below water. No teleport between turns.
const causeway = [
  [0, 44],
  [0, -80],
  [0, -340],
  [0, -610],
  [134, -665],
  [134, -894],
  [-154, -975],
  [-154, -1205],
  [-64, -1334],
  [0, -1385],
  [0, -1480],
  [0, -1696],
  [0, -1965],
  [-152, -1965],
]
const hall = gallery()
const walker = actor(hall, 0, 69, 44)
let bridge = 0
for (const direction of [1, -1]) {
  for (const [x, z] of direction === 1 ? causeway.slice(1) : causeway.slice(0, -1).reverse()) {
    bridge += 0.5 * Math.hypot(x - walker.p.x, z - walker.p.z)
    walker.to(x, z)
    walker.wait(24)
    assert(Math.abs(hall.waterHeight) < 0.5, walker.show())
    if (z <= -610 && z >= -1480) assert(hall.swimming && !hall.grounded, walker.show())
    else assert(hall.grounded && !hall.swimming, walker.show())
    if (z === -340 || z === -1696) assert(hall.wading > 0.36 && hall.wading < 0.68, walker.show())
    if (z === -80 || z === -1965) assert.equal(hall.wading, 0, walker.show())
  }
}
walker.walk(0, -977, 620)
assert(walker.p.z > -755 && walker.p.z < -730 && hall.swimming, walker.show())
walker.c.rotation.x = -1.04
walker.walk(0, 0, 90, { forward: 1 })
assert(hall.submerged && walker.p.y < -34, walker.show())
walker.c.rotation.x = 0
walker.wait(90, { forward: 1 })
assert(hall.submerged && walker.p.y < -34, walker.show())
walker.wait(100, { jump: true })
assert(!hall.submerged && hall.swimming, walker.show())
// Cross the entire hall continuously. Verify all three changes of locomotion
// and the last hundred feet of recovery without placing the player by hand.
for (const fast of [false, true]) {
  const w = abyss(),
    camera = new PerspectiveCamera(),
    p = camera.position
  w.enter(camera)
  const dt = 1 / 30
  let finished = false,
    elapsed = 0,
    bank = 0,
    sight = 0,
    swim = 0
  const sampled = new Set()
  for (; elapsed < 475 && !finished; elapsed += dt) {
    const speed = w.swimming ? (fast ? 65 : 40) : (fast ? 129 : 66) * (1 - 0.32 * w.wading)
    w.controls = { forward: 1, fast }
    // Steer back toward the lamp after lateral displacement by a wake.
    const steer = Math.max(-0.2, Math.min(0.2, -p.x / 100))
    w.move(p, speed * dt * steer, -speed * dt * Math.sqrt(1 - steer ** 2))
    finished = w.update(camera, dt)
    const distance = -p.z
    assert(Number.isFinite(p.y))
    if (distance < 12700) assert(w.grounded && !w.swimming)
    if (distance > 15500 && distance < 18800) {
      assert(w.grounded && !w.swimming && Math.abs(w.footHeight + 30) < 0.02)
      sampled.add('knee')
    }
    if (distance > 21800 && distance < 23490) {
      assert(w.grounded && !w.swimming && Math.abs(w.footHeight + 54) < 0.02)
      sampled.add('chest')
    }
    if (distance > 23650 && distance < 25550) {
      assert(w.swimming && !w.grounded)
      swim += dt
    }
    if (w.visitor.z > 0.15 && w.visitor.y < p.z) sight += dt
    if (w.encounter.nearest < 420) bank += dt
  }
  console.log('Endless', { fast, elapsed, swim, sight, bank, position: p.toArray() })
  assert(finished && w.grounded && !w.swimming && p.z <= -25848)
  assert(sampled.size === 2 && swim > 26 && sight > 1 && bank > 3)
}
for (const [z, side, blocked] of [
  [-450, 1, true],
  [-4800, -1, true],
  [-4800, 1, false],
  [-8600, -1, false],
]) {
  const w = abyss()
  const a = actor(w, 0, 61, z)
  a.walk(100 * side, 0)
  a.wait()
  assert.equal(w.swimming, !blocked, a.show().toString())
  if (blocked) assert(Math.abs(a.p.x) < 21)
}
for (const [site, entry, z, y] of [
  [gallery(), 8, -40, 8],
  [abyss(), 0, -11000, 0],
]) {
  const { p, to, wait, walk, show } = actor(site, 0, 61 + entry, z)
  to(97, z)
  wait(125)
  assert(site.swimming && !site.submerged, show())
  wait(90, { crouch: true })
  assert(site.submerged && p.y < -32, show())
  wait(110, { jump: true })
  assert(!site.submerged && site.swimming, show())
  walk(-108, 0, 64, { jump: true })
  wait()
  assert(site.grounded, show())
  assert(Math.abs(p.y - y - 61) < 0.2, show())
}
