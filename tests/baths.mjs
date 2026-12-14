// Walk the departments using the shipped standing and swimming controller.
// The shortest path in maze.mjs leaves several of these routes untested.
import assert from 'node:assert/strict'
import { actor } from './depthChecks.mjs'
import { liminal } from '../src/liminal.js'
import { connected } from '../src/liminalPlan.js'

// For tests/scenes.cjs. The first three positions are checked below.
const poses = [
  [721, 61, -1852, 651, 68, -2159],
  [1123, 36, -2230, 1530, 25, -2077],
  [-26, 61, -2561, -51, 59, -2882],
  [-1440, 61, -1766, -1440, 52, -2222],
  [-720, 61, -1766, -720, 52, -2222],
  [0, 61, -1766, 0, 52, -2222],
  [0, -60, -2056, 0, -142, -2160],
  [1287, -62, -2160, 1233, -32, -2258],
  [1717, 173, -2151, 1540, 186, -2160],
  [-1124, 61, -2880, -1676, 70, -2880],
  [-723, 61, -2548, -730, 60, -2990],
  [-30, 61, -2684, -143, 52, -2803],
  [729, 61, -2919, 775, 66, -3112],
  [1131, 61, -2876, 1560, 61, -2876],
  [1515, 61, -2882, 1618, 61, -2880],
  [706, 36, -1820, 660, 63, -2127],
  [1100, 61, -2189, 1542, 22, -2167],
  [-36, 61, -2552, -50, 52, -2830],
]
// Material review pass. 0–9 are normal standing positions in rooms 15–24.
// 10 and 11 use crouch, 20–21 require a dive and 22–23 a stair climb.
const curated = [
  [-1440, 61, -1837, -1440, 52, -2222],
  [-720, 61, -1837, -720, 52, -2222],
  [0, 61, -1837, 0, 52, -2222],
  poses[0],
  [1106, 61, -2134, 1482, 27, -2204],
  poses[9],
  poses[10],
  poses[2],
  [575, 61, -2836, 711, 71, -2921],
  poses[13],
  [1104, 36, -2156, 1500, 23, -2259],
  poses[1],
  [622, 61, -1850, 681, 80, -2210],
  [-55, 61, -2568, -70, 44, -2600],
  [-36, 61, -2644, -83, 99, -2670],
  [880, 61, -2488, 875, 147, -2290],
  [-1363, 61, -2581, -1473, 58, -2898],
  [-614, 61, -3030, -973, 66, -3024],
  poses[12],
  [1506, 61, -2922, 1641, 50, -2922],
  poses[6],
  poses[7],
  poses[8],
  [814, 222, -2187, 804, 140, -2034],
  poses[3],
  poses[4],
  poses[5],
  [-1740, 61, -2288, -1340, 70, -2042],
  [-414, 61, -2155, -702, 39, -2260],
  [0, 61, -2253, 117, 65, -2090],
  [-666, 61, -2902, -837, 48, -2720],
  [1427, 61, -2578, 1500, 66, -2888],
  [-21, 61, -2556, -87, 56, -2815],
  [-27, 61, -2644, -86, 48, -2655],
  [7, 61, -3153, -32, 50, -3235],
  [-17, 61, -2554, -72, 54, -2815],
  [-15, 61, -2558, -54, 56, -2815],
]
if (process.argv.includes('--poses') || process.argv.includes('--curated')) {
  console.log(JSON.stringify(process.argv.includes('--curated') ? curated : poses))
  process.exit(0)
}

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
const baths = -2160
const offsets = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
]
// Sample every inch as well as the actual five substeps of actor.to().
// Slender rails and corners of angled carts can fall between grid points.
const probes = [...Array.from({ length: 8 }, (_, i) => i + 1), 1.6, 3.2, 4.8, 6.4]
let feetWalked = 0,
  passCount = 0,
  dryViews = 0,
  instances = 0

// Bake a dry itinerary restricted to this room. Replay each route and
// actually cross the wall into the adjacent environment. Using an 8-inch
// grid and the full body diameter avoids paths along inaccessible coping.
function promenade(row, col) {
  const room = 5 * row + 2 + col,
    x = col * 720,
    z = -row * 720
  const gates = offsets.filter(([dx, dz]) => connected(row, col, dx, dz))
  const [sx, sz] = gates[0]
  const key = (a, b) => a + 1024 * b
  const queue = [[sx * 336, sz * 336]]
  const seen = new Map([[key(...queue[0]), null]])
  for (let i = 0; i < queue.length; i++) {
    const [a, b] = queue[i]
    for (const [di, dj] of offsets) {
      const u = a + 8 * di,
        v = b + 8 * dj
      if (Math.max(Math.abs(u), Math.abs(v)) > 344 || seen.has(key(u, v))) continue
      if (!probes.every((k) => world.atGrade(x + a + k * di, z + b + k * dj))) continue
      queue.push([u, v])
      seen.set(key(u, v), queue[i])
    }
  }
  const traceTo = (end) => {
    assert(seen.has(key(...end)), 'Dry route blocked in ' + room + ' toward ' + end)
    const trace = []
    for (let point = end; point; point = seen.get(key(...point))) trace.push(point)
    return trace.reverse()
  }
  for (const [dx, dz] of gates) {
    const trace = traceTo([dx * 336, dz * 336])
    trace.push([dx * 392, dz * 392])
    const { to, wait, show, p } = actor(world, x + sx * 392, 61, z + sz * 392)
    for (const [u, v] of trace) {
      feetWalked += Math.hypot(x + u - p.x, z + v - p.z) / 12
      to(x + u, z + v)
      assert(!world.swimming && world.grounded, show())
    }
    wait(12)
    assert.equal(world.space, room + dx - 5 * dz)
    passCount++
  }
  // A beautiful still is of limited value from a position which requires a
  // free camera. Follow the same walkable footprint from across the threshold
  // to each floor-level camera. Finish with a short step off the grid.
  for (const [i, [a, b, c]] of curated.entries()) {
    if (![61, 36].includes(b) || Math.max(Math.abs(x - a), Math.abs(z - c)) >= 360) continue
    const distance = ([u, v]) => Math.hypot(x + u - a, z + v - c)
    const nearest = queue.reduce((best, q) => (distance(q) < distance(best) ? q : best))
    assert(distance(nearest) < 13, 'No walkable approach to camera ' + i)
    const { to, wait, p, show } = actor(world, x + sx * 392, 61, z + sz * 392)
    for (const [u, v] of traceTo(nearest)) to(x + u, z + v)
    to(a, c)
    wait(62, { crouch: b === 36 })
    assert(
      world.grounded && !world.swimming && Math.abs(p.y - b) < 0.1,
      'Camera ' + i + ' at ' + show(),
    )
    dryViews++
  }
  const group = world.scene.children.find(
    (c) => c.isGroup && c.position.x === x && c.position.z === z,
  )
  assert(group)
  group.traverse((obj) => {
    if (!obj.isInstancedMesh) return
    assert(obj.instanceMatrix.array.every(Number.isFinite))
    assert(obj.geometry.attributes.position.array.every(Number.isFinite))
    assert(obj.geometry.attributes.normal.array.every(Number.isFinite))
    instances += obj.count
  })
}
for (const row of [3, 4]) for (let col = -2; col <= 2; col++) promenade(row, col)
assert.equal(dryViews, 30)
console.log('Reached ' + dryViews + ' standing and crouching review positions from adjoining rooms')
console.log(
  '10 rooms, ' +
    passCount +
    ' doorway crossings, ' +
    Math.round(feetWalked) +
    ' ft dry, ' +
    instances +
    ' finite transforms',
)

// Walk straight out of the three different hotel bays. The first two
// permit a full-length swim and the third a shallow walk above the drain.
function checkView(index, p, tolerance = 0.2) {
  const [x, y, z] = curated[index]
  assert(
    Math.hypot(x - p.x, y - p.y, z - p.z) < tolerance,
    'Camera ' + index + ' instead reached ' + p.toArray(),
  )
}
for (const x of [-1440, -720, 0]) {
  const { to, p, wait, show } = actor(world, x, 61, baths + 424)
  to(x, baths + 394)
  checkView(26 + x / 720, p)
  to(x, baths + 318)
  wait()
  assert(world.grounded && !world.swimming, show())
  if (x) {
    to(x, baths + 155)
    wait()
    assert(world.swimming, show())
    to(x, baths)
    wait(50, { crouch: true })
    assert(world.submerged && p.y < -24, show())
    wait(82, { jump: true })
    assert(world.swimming && !world.submerged, show())
  }
  to(x, baths - 321)
  wait()
  assert(world.grounded && !world.swimming && Math.abs(p.y - 61) < 0.2, show())
  to(x, baths - 392)
  assert.equal(world.space, x / 720 + 22)
}

// Each circular opening admits a swimmer at the surface and has a real
// submerged sill. Probe the offset apertures in both directions.
for (const s of [-1, 1]) {
  for (const center of [-172, 36, 201]) {
    const x = -720 - s * center
    const { to, wait, show } = actor(world, x, 2, baths + 161 * s)
    wait()
    to(x, baths + 88 * s)
    assert(world.swimming, show())
    to(x, baths + 158 * s)
    assert(world.swimming, show())
  }
}

// The timekeepers' route combines underwater circulation, a short wade,
// dry steps and an elevated landing. The return runs beneath the gallery.
{
  const { p, to, wait, show } = actor(world, 1051, 61, baths)
  to(1287, baths)
  wait(103, { crouch: true })
  for (let k = 0; p.y < curated[21][1] && k < 60; k++) wait(1, { jump: true })
  checkView(21, p, 1.2)
  assert(world.submerged, show())
  wait(86, { jump: true })
  to(1460, baths)
  wait()
  assert(world.swimming, show())
  to(1642, baths)
  wait()
  assert(world.grounded && Math.abs(p.y - 61) < 0.2, show())
  to(1642, baths - 281)
  wait()
  assert(world.grounded && Math.abs(p.y - 173) < 0.2, show())
  to(1733, baths - 281)
  to(1717, baths + 9)
  checkView(22, p)
  to(1733, baths + 268)
  to(1733, baths - 281)
  to(1642, baths - 281)
  to(1642, baths)
  to(1753, baths)
  to(1753, baths - 294)
  wait()
  assert(world.grounded && Math.abs(p.y - 61) < 0.2, show())
}
console.log(
  'Hotel approaches, two through-swims, bridge, six circular passages and 112-inch observation gallery passed',
)

// Dive under the central span to the inspection rose, then surface on
// the opposite side. A real pull-out at the unrailed centre gets home.
{
  const { p, to, wait, walk, show } = actor(world, 0, 61, baths + 394)
  to(0, baths)
  to(-115, baths)
  wait(125, { crouch: true })
  walk(115, 104, 98, { forward: 1 })
  for (let k = 0; p.y < curated[20][1] && k < 86; k++) wait(1, { jump: true })
  checkView(20, p, 1.2)
  assert(world.submerged, show())
}
{
  const { p, to, wait, walk, show } = actor(world, -124, 2, baths)
  wait(97, { crouch: true })
  assert(world.submerged && p.y < -61, show())
  walk(251, 0, 150, { forward: 1 })
  assert(p.x > 120 && world.submerged, show())
  wait(140, { jump: true })
  assert(world.swimming && !world.submerged, show())
  to(35, baths)
  walk(-19, 0, 18, { jump: true })
  wait(72)
  assert(world.grounded && Math.abs(p.y - 61) < 0.2 && Math.abs(p.x) < 28, show())
}

// Find the flume from the far corridor. Riding the published track must
// release the swimmer on the clear side of its braces, with room to dive.
{
  const { p, to, walk, wait, show } = actor(world, 1110, 61, baths)
  to(1040, baths)
  to(1040, baths - 318)
  to(873, baths - 318)
  to(873, baths - 27)
  wait(24)
  assert(world.grounded && Math.abs(p.y - 222) < 0.2, show())
  to(814, baths - 27)
  checkView(23, p)
  walk(0, 29)
  assert(world.sliding, show())
  wait(315)
  assert(world.swimming && !world.sliding, show())
  wait(73, { crouch: true })
  assert(world.submerged, show())
  walk(0, 136, 90, { forward: 1 })
  wait(115, { jump: true })
  assert(world.swimming && !world.submerged, show())
  to(p.x, baths + 278)
  walk(0, 26, 19, { jump: true })
  wait()
  assert(world.grounded && Math.abs(p.y - 61) < 0.2, show())
}
console.log('Submerged bridge crossing, flume journey and both unassisted pull-outs passed')
console.log(
  'All 37 material review camera positions reached, including both dives and both upper landings',
)

// The three main reference-board comparisons use ordinary eye heights
// reachable in play. Approach each one from the preceding room.
const views = [
  [
    [1110, -2160],
    [1037, -2160],
    [1037, -1842],
    [721, -1842],
    [721, -1852],
  ],
  [
    [1051, -2160],
    [1123, -2160],
    [1123, -2230],
  ],
  [
    [0, -2445],
    [0, -2561],
    [-26, -2561],
  ],
]
for (const [index, path] of views.entries()) {
  const [x, z] = path[0]
  const { p, to, wait, show } = actor(world, x, 61, z)
  for (const [u, v] of path.slice(1)) to(u, v)
  const crouch = index === 1
  wait(62, { crouch })
  const [a, b, c] = poses[index]
  assert(world.grounded && Math.hypot(p.x - a, p.y - b, p.z - c) < 0.1, show())
}
console.log('Slide, low gallery and wash aisle camera positions reached on foot')
