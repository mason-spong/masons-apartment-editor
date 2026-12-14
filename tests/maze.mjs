// Verify the same movement routine used by Walk, including the player radius.
// Optional --route writes the shortest path as [x,z] world waypoints to stdout.
import { actor } from './depthChecks.mjs'
import { liminal } from '../src/liminal.js'
import { motion } from '../src/liminalMotion.js'
import assert from 'node:assert/strict'
const noop = () => {}
globalThis.document = {
  createElement: () => ({
    getContext() {
      return {
        canvas: this,
        scale: noop,
        translate: noop,
        fillRect: noop,
        strokeRect: noop,
        fillText: noop,
      }
    },
  }),
}
const world = liminal()
const step = 8
const visited = new Map(),
  queue = [[0, 16]],
  cells = new Set()
const encode = (x, z) => (x + z * 720) / step
const space = (x, z) =>
  x >= 1800 ? (x > 3096 ? 41 : 40) : 5 * Math.floor((360 - z) / 720) + Math.floor((x + 1800) / 720)
let exit
visited.set(encode(...queue[0]), null)
for (let i = 0; i < queue.length; i++) {
  const [x, z] = queue[i]
  const k = encode(x, z)
  if (Math.abs(x) < 13 && z <= -5327 && !exit) exit = queue[i]
  cells.add(space(x, z))
  for (let [dx, dz] of [
    [0, step],
    [0, -step],
    [-step, 0],
    [step, 0],
  ]) {
    const next = encode(x + dx, z + dz)
    if (visited.has(next)) continue
    if (world.atGrade(x + dx, z + dz)) {
      visited.set(next, queue[i])
      queue.push([x + dx, z + dz])
    }
  }
}
for (let i = 0; i < 42; i++) assert(cells.has(i), 'Unreachable room ' + i)
assert(exit, 'Gate unreachable')
const trace = []
for (let p = exit; p; p = visited.get(encode(...p))) trace.push(p)
trace.reverse()
const route = trace.filter(
  (p, i) =>
    !i ||
    i === trace.length - 1 ||
    [0, 1].some((n) => trace[i + 1][n] - p[n] !== p[n] - trace[i - 1][n]),
)
const entered = Array.from(new Set(trace.map((p) => space(...p))))
assert(entered.length >= 20, 'Maze shortcut')
assert(trace.length * step > 14400, 'Maze shorter than expected')
if (process.argv.includes('--route')) console.log(JSON.stringify(route))
else
  console.log(
    '42 rooms, gate reached in ' +
      (trace.length - 1) * step +
      ' inches via ' +
      entered.join(', '),
  )

{
  const { p, walk, to, wait, show } = actor(world, 873, 61, -2471)
  to(873, -2187)
  wait(20)
  assert(Math.abs(p.y - 222) < 0.2, show())
  to(814, -2187)
  walk(0, 30)

  assert(world.sliding)
  wait(315)
  assert(world.swimming)
}
{
  const { p, to, wait, show } = actor(world, 720, 61, -2470)
  to(720, -2150)
  wait()
  assert(world.swimming, show())
  wait(74, { crouch: true })
  assert(world.submerged && p.y < -36)
  wait(110, { jump: true })
  assert(!world.submerged, show())
  to(720, -2470)
  wait()
  assert(world.grounded && Math.abs(p.y - 61) < 0.2, show())
}
{
  const { to } = actor(world, 0, 61, 16)
  for (const [x, z] of route) to(x, z)
}
{
  const { p, to, wait, show } = actor(world, 1750, 61, -1440)
  to(1985, -1440)
  assert.equal(world.space, 40)
  to(1985, -991)
  to(2380, -991)
  wait(30)
  assert(Math.abs(p.y - 205) < 0.3, show())
  to(1985, -991)
  to(1985, -1440)
  to(3530, -1440)
  assert.equal(world.space, 41)
  wait()
  assert(world.grounded)
}

// Both staircases rise beside the exposed marble beam. The player must
// step onto it, stay above it, then drop under gravity into the nave.
for (const side of [-1, 1]) {
  const lane = (z) => -1440 + side * z
  const { p, to, wait, walk, show } = actor(world, 1984, 61, lane(471))
  to(2400, lane(471))
  wait(30)
  assert(world.grounded && Math.abs(p.y - 205) < 0.1, show())
  to(2296, lane(471))
  to(2296, lane(426))
  to(2210, lane(426))
  wait(30)
  assert(world.grounded && Math.abs(p.y - 204.5) < 0.1, show())
  to(2210, lane(414))
  assert(world.grounded, show())
  to(2210, lane(397))
  assert(!world.grounded && p.y > 180, show())
  wait(90)
  assert(world.grounded && Math.abs(p.y - 61) < 0.1, show())
  to(2210, lane(555))
  to(2080, lane(555))
  walk(0, -side * 124)
  assert(Math.abs(p.z + 1440) > 506, 'Walked through low stair underside ' + show())
}
// Long descents in the dark water never land. Coming back up must be
// responsive, even after an extended dive with a low frame rate.
for (const abyssDepth of [780, 920]) {
  const body = motion({ water: () => 0, ground: () => -1e6, abyssDepth })
  const basin = { update: body.update }
  body.bind(basin)
  const { p, c, wait, show } = actor(basin, 0, 2, 0)
  basin.controls = { crouch: true, fast: true }
  for (let i = 0; i < 1200; i++) body.update(c, 1 / 20)
  assert(basin.swimming && !basin.grounded && basin.eyeDepth > abyssDepth - 1, show())
  assert(basin.eyeDepth <= abyssDepth + 0.1, show())
  assert(basin.downCurrent > 60 && basin.downCurrent <= 61, show())
  wait(420, { jump: true })
  assert(basin.submerged && Math.abs(basin.velocityY - 56) < 0.1, show())
  assert(Math.abs(basin.eyeDepth - (abyssDepth - 56 * 7)) < 11, show())
  wait(60, { jump: true, fast: true })
  assert(Math.abs(basin.velocityY - 64) < 0.1, show())
  c.rotation.x = Math.PI / 2
  wait(60, { forward: 1 })
  assert(Math.abs(basin.velocityY - 42) < 0.1, show())
  wait(540, { jump: true })
  assert(basin.swimming && !basin.submerged && p.y > 3, show())
  assert.equal(basin.downCurrent, 0)
}

{
  const { p, wait } = actor(world, 0, 61, 12)
  wait(17, { jump: true })
  assert(p.y > 78 && !world.grounded)
  wait(51)
  assert(world.grounded)
  wait(20, { crouch: true })
  assert(p.y < 39 && world.crouched)
  wait(32)
  assert(p.y > 60.8 && !world.crouched)
}

// The raised hotel connector crosses a heating main. Confirm each
// bearing and that a walking player can return the same way.
{
  const { to, wait, p, show } = actor(world, -1440, 61, -1520)
  for (const [z, y] of [
    [-1648, 85],
    [-1752, 61],
    [-1648, 85],
    [-1520, 61],
  ]) {
    to(-1440, z)
    wait(30)
    assert(world.grounded && Math.abs(p.y - y) < 0.1, show())
  }
}

// Walk through the new carpeted side entrance and emerge in the hotel
// behind the desk. The two stair flights share the same pool vestibule.
{
  const { p, wait, to, show } = actor(world, -1440, 61, -1748)
  const path = [
    [-1440, -1748, 61],
    [-1570, -1748, 85],
    [-1660, -1748, 61],
    [-1771, -1748, 61],
    [-1771, -1674, 61],
    [-1771, -1440, 61],
  ]
  for (const [x, z, y] of [...path, ...path.slice(0, -1).reverse()]) {
    to(x, z)
    wait(35)
    assert(world.grounded && Math.abs(p.y - y) < 0.2, show())
  }
}
