// Walkable staging positions. Run "node tests/alterations.mjs --poses" to
// provide the input file for scenes.cjs. First 15 views share their room ID.
// These checks use the finished world. No view-specific walls or lighting.
import assert from 'node:assert/strict'
import { liminal } from '../src/liminal.js'
import * as T from 'three'
import { OBB } from 'three/addons/math/OBB.js'
import { actor } from './depthChecks.mjs'

const stops = [
  [0, 84, 127, -190, 46, -24, 'Changing bays'],
  [1, -44, 152, -24, 50, -47, 'Cutting room'],
  [2, 0, 16, 12, 54, -60, 'Receiving'],
  [3, 59, -10, 101, 40, -100, 'Backlog'],
  [4, -127, 99, -185, 42, -56, 'Files'],
  [5, 203, -180, 213, 55, -353, 'Local time'],
  [6, 0, 257, 0, 55, 57, 'Intake'],
  [7, -42, 165, 58, 52, 60, 'Night shift'],
  [8, -15, -248, -24, 42, -67, 'Claims'],
  [9, -146, -178, -146, 71, -62, 'Loose wiring'],
  [10, -56, 9, -189, 50, -35, 'Service bell'],
  [11, 278, 1, -109, 46, -18, 'Hotel rooms'],
  [12, -180, -5, 40, 53, -36, 'Vacancy'],
  [13, 87, -116, 87, 55, -322, 'Unclaimed'],
  [14, 94, 42, -83, 57, -118, 'Night desk'],
  [1, 6, 65, 7, 60, 16, 'Linen and tape'],
  [1, 67, -36, 204, 52, -295, 'Fitting rooms'],
  [2, 0, -187, 65, 85, -277, 'Loose tile'],
  [2, -39, 1, -135, 53, -10, 'Through the window'],
  [2, 13, -255, 3, 31, -302, 'Order slips'],
  [8, -12, -211, -50, 38, -184, 'Index terminal'],
  [8, -3, -227, 40, 35, -195, 'Open drawer'],
  [12, 48, 0, 190, 57, 0, 'Guest suites'],
  [5, 118, -288, 169, 59, -355, 'West dials'],
  [10, -163, -22, -171, 52, -84, 'Missing key'],
  [11, -96, -235, -77, 46, -342, 'Baths threshold'],
  [8, -17, -263, -9, 51, -18, 'Intake aisle'],
  [8, -56, -257, -45, 38, -186, 'Operator seat'],
  [1, -74, 139, -72, 30, 47, 'Muslin'],
  [0, -5, -19, -167, 53, -7, 'One size up'],
  [8, -77, -212, -54, 41, -185, 'Terminal close-up'],
  [2, -7, -242, -16, 33, -287, 'Filing close-up'],
  [13, -10, 0, -228, 61, 0, 'West suites'],
  [13, -75, 1, 105, 54, 0, 'Landing sheers'],
  [3, 142, -71, 119, 41, -98, 'Service computer'],
  [1, -91, 112, -87, 33, 84, 'Sewing kit'],
  [1, -22, 106, -60, 28, 79, 'Cut edges'],
  [10, -171, -108, -171, 54, -141, 'Key wall'],
  [14, -65, -157, -58, 53, -191, 'Night clerk'],
]
const poses = stops.map(([id, x, z, a, b, c]) => {
  const dx = ((id % 5) - 2) * 720,
    dz = -Math.floor(id / 5) * 720
  return [x + dx, 61, z + dz, a + dx, b, c + dz]
})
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
const groups = world.scene.children.filter((c) => c.isGroup).slice(0, 15)
assert.equal(groups.length, 15)
// Validate repeated meshes and their per-instance geometry at each camera.
// The clock and stationery labels use an atlas. Out-of-range texture
// coordinates on a small card can otherwise quietly bleed into its neighbor.
let checked = 0
for (const g of groups) {
  const walls = [],
    lamps = []
  const local = new T.Matrix4()
  const label = g.getObjectByName('House stationery')
  assert(label, g.name + ' missing signs and print')
  assert(
    label.geometry.attributes.uv.array.every((t) => t >= 0 && t <= 1),
    g.name + ' invalid label UVs',
  )
  for (const mesh of g.children) {
    if (!mesh.isMesh) continue
    assert(
      mesh.geometry.attributes.position.array.every(Number.isFinite),
      g.name + ' invalid surface',
    )
    if (mesh.isInstancedMesh)
      assert(mesh.instanceMatrix.array.every(Number.isFinite), g.name + ' invalid transforms')
    if (!mesh.isInstancedMesh || mesh.geometry.type !== 'BoxGeometry') continue
    const { kind } = mesh.geometry.attributes
    if (!kind) continue
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, local)
      const box = new T.Box3(
        new T.Vector3(-0.5, -0.5, -0.5),
        new T.Vector3(0.5, 0.5, 0.5),
      ).applyMatrix4(local)
      const span = box.getSize(new T.Vector3())
      // Keep the actual yaw of the workshop walls. Their axis-aligned
      // bounds alone would fill most of the fitting-room corridor.
      const oriented = () =>
        new OBB(new T.Vector3(), new T.Vector3(0.5, 0.5, 0.5)).applyMatrix4(local)
      if (kind.getX(i) === 11 && box.min.y > 90) lamps.push(oriented())
      if (span.y >= 80 && span.x >= 3 && span.z >= 3) walls.push(oriented())
    }
  }
  assert(lamps.length, g.name + ' has no overhead lights')
  for (const light of lamps) {
    assert(!walls.some((wall) => wall.intersectsOBB(light)), g.name + ' light intersects a wall')
    checked++
  }
}
const camera = new T.PerspectiveCamera(70, 16 / 9, 0.75, 7100)
world.enter(camera)
const hands = groups[5].getObjectByName('Second hands')
const lens = groups[8].getObjectByName('Phosphor')
assert(hands.count === 36)
const before = hands.instanceMatrix.array.slice()
for (let i = 0; i < 12; i++) world.update(camera, 0.1)
assert(lens.material.uniforms.t.value >= 1, 'Index terminal stopped refreshing')
for (let i = 0; i < hands.count; i++) {
  const offset = i * 16
  // The clock in the middle of the service run is wired backwards.
  const backwards = hands.instanceMatrix.array[offset] > before[offset]
  assert.notEqual(hands.instanceMatrix.array[offset], before[offset])
  assert.equal(backwards, i === 22)
}
// Reach the same player's footprint from the studio with ordinary movement.
// We forbid leaving these three floors, so a camera cannot pass by crossing
// the water or taking a shortcut outside the playable building.
const step = 8
const key = (x, z) => x + z * 4096
const queue = [[0, 16]],
  visited = new Set([key(0, 16)])
for (let i = 0; i < queue.length; i++) {
  const [x, z] = queue[i]
  for (const [u, v] of [
    [x + step, z],
    [x - step, z],
    [x, z + step],
    [x, z - step],
  ]) {
    if (v <= -1800 || visited.has(key(u, v)) || !world.atGrade(u, v)) continue
    visited.add(key(u, v))
    queue.push([u, v])
  }
}
world.scene.updateMatrixWorld(true)
const ray = new T.Raycaster()
// The cutting table must show three independent layers. Sample through
// both overlaps in plan to catch a lower flap breaking the top surface.
const station = groups[1]
const broadcloth = station.getObjectByName('muslin')
let overlaps = 0
for (const [name, range] of [
  ['bias', [11, 17, 23]],
  ['selvage', [30, 33, 36]],
]) {
  const panel = station.getObjectByName(name)
  assert(panel)
  for (const x of range)
    for (const z of name === 'bias' ? [4, 6, 8] : [-8, -4, 0]) {
      ray.set(new T.Vector3(-792 + x, 61, 80 + z), new T.Vector3(0, -1, 0))
      const first = ray.intersectObject(broadcloth)[0]
      const second = ray.intersectObject(panel)[0]
      if (first && second) {
        assert(second.distance - first.distance > 0.1, 'Crossed hem at ' + x + ',' + z)
        overlaps++
      }
    }
}
assert(overlaps >= 13)
for (const name of ['tomatoFruit', 'shearUpper', 'shearLower']) {
  const shape = station.getObjectByName(name)
  assert(shape?.isInstancedMesh && shape.count === 1, name + ' missing')
}
const hit = (room, pose) => {
  const [x, y, z, u, v, w] = pose
  const eye = new T.Vector3(x, y, z)
  ray.set(eye, new T.Vector3(u, v, w).sub(eye).normalize())
  return (
    (
      ray.intersectObject(room, true)[0] ||
      ray.intersectObjects(
        world.scene.children.filter((group) => group.isGroup),
        true,
      )[0]
    )?.distance ?? Infinity
  )
}
// Minimum uninterrupted depth in inches for the cutting table, intake aisle,
// changing room and suite wings. Rays originate at player eye level.
const sightlines = new Map([
  [1, 180],
  [8, 450],
  [11, 950],
  [12, 260],
  [16, 276],
  [22, 740],
  [32, 1800],
  [26, 900],
])
for (const [i, pose] of poses.entries()) {
  const [id, , , , , , name] = stops[i]
  const [x, , z] = pose
  const g = groups[id]
  assert(Math.abs(g.position.x - x) < 360 && Math.abs(g.position.z - z) < 360, name + ' wrong room')
  assert(world.atGrade(x, z), name + ' camera intersects an obstacle')
  // Last few inches from a reachable grid point to the exact camera.
  assert(
    queue.some(
      ([a, b]) =>
        Math.abs(x - a) < step &&
        Math.abs(z - b) < step &&
        [0.2, 0.4, 0.6, 0.8].every((t) => world.atGrade(a + (x - a) * t, b + (z - b) * t)),
    ),
    name + ' unreachable',
  )
  const front = hit(g, pose)
  assert(Number.isFinite(front) && front > 16, name + ' blocked by geometry at ' + front.toFixed(1))
  if (sightlines.has(i))
    assert(front > sightlines.get(i), name + ' lost the long sightline at ' + front.toFixed(1))
  if (process.argv.includes('--report')) console.log(i, name, Math.round(front))
}
// The lighting and sightline changes must remain usable at walking speed.
// Check the angled fitting wing, the long claims aisle and both routes
// around the new window with the ordinary player controller.
function walkThrough(path) {
  const [[x, z], ...rest] = path
  assert(world.atGrade(x, z))
  const { to, wait, p } = actor(world, x, 61, z)
  for (const [a, b] of rest) to(a, b)
  wait(20)
  assert(world.grounded && Math.abs(p.y - 61) < 0.1)
}
walkThrough([
  [-653, -36],
  [-516, -295],
  [-653, -36],
])
walkThrough([
  [720, -937],
  [720, -70],
])
for (const s of [-1, 1]) {
  const z = -1440 + s * 99
  walkThrough([
    [710, -1440],
    [784, -1440],
    [784, z],
    [874, z],
    [874, -1440],
    [932, -1440],
  ])
}
walkThrough([
  [-1540, -1548],
  [-1611, -1548],
  [-1540, -1548],
])
walkThrough([
  [1450, -1597],
  [1375, -1597],
  [1450, -1597],
])
if (process.argv.includes('--poses')) console.log(JSON.stringify(poses))
else
  console.log(
    '15 rooms, ' +
      poses.length +
      ' reachable player views, ' +
      sightlines.size +
      ' long sightlines, ' +
      checked +
      ' clear ceiling fixtures, ' +
      overlaps +
      ' cloth overlap checks, live CRT, 36 moving clocks and six walked routes',
  )
