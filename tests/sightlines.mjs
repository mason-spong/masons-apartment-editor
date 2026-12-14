// Visibility regression test for The Seam. Run node tests/sightlines.mjs.
import assert from 'node:assert/strict'
import * as T from 'three'
import { liminal } from '../src/liminal.js'
import { section } from '../src/liminalJoins.js'
import { connected } from '../src/liminalPlan.js'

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
const camera = new T.PerspectiveCamera(70, 16 / 9, 0.75, 7100)
world.enter(camera)
world.scene.updateMatrixWorld(true)
const groups = world.scene.children.filter((g) => g.isGroup)
assert.equal(groups.length, 41)

const doors = []
for (let i = 0; i < 40; i++) {
  const row = Math.floor(i / 5),
    col = (i % 5) - 2
  const { x, z } = groups[i].position
  assert.equal(x, col * 720)
  assert.equal(z, -row * 720)
  for (const [dx, dz] of [
    [1, 0],
    [0, -1],
  ]) {
    if (col + dx > 2 || row - dz > 7) continue
    const next = i + dx - dz * 5
    const open = connected(row, col, dx, dz)
    const label = i + ' to ' + next
    assert.equal(open, connected(row - dz, col + dx, -dx, -dz), label + ' one-way')
    assert.equal(world.atGrade(x + dx * 360, z + dz * 360), open, label + ' center collision')
    if (!open) continue
    const [gap, height] = section(row, col, dx || dz, !!dz)
    assert.deepEqual([gap, height], section(row - dz, col + dx, -(dx || dz), !!dz), label)
    assert(gap > 12 && height > 66, label + ' undersized')
    doors.push({ x: x + dx * 360, z: z + dz * 360, dx, dz, gap, label })
  }
}
assert.equal(doors.length, 43)
// The annex has a custom entrance just outside the regular grid.
doors.push({ x: 1800, z: -1440, dx: 1, dz: 0, gap: 40, label: '14 to Court' })

// Cache the static scene in world coordinates. Box tests only reject misses.
// Use Three's mesh raycast for the final distance, including rotated instances,
// irregular fittings, extruded arches and geometry nested in child groups.
const rooms = groups.map((group, id) => {
  const bounds = new T.Box3(),
    parts = []
  group.traverse((mesh) => {
    if (!mesh.isMesh || !mesh.visible || !mesh.material.visible || mesh.material.transparent) return
    const { geometry, material } = mesh
    if (!geometry.boundingBox) geometry.computeBoundingBox()
    for (let i = 0; i < (mesh.isInstancedMesh ? mesh.count : 1); i++) {
      const matrix = new T.Matrix4()
      if (mesh.isInstancedMesh) mesh.getMatrixAt(i, matrix)
      matrix.premultiply(mesh.matrixWorld)
      const box = geometry.boundingBox.clone().applyMatrix4(matrix)
      bounds.union(box)
      parts.push({ matrix, geometry, material, box })
    }
  })
  return { id, group, bounds, parts }
})
const caster = new T.Raycaster(),
  probe = new T.Mesh()
let rays = 0
function check(u, v, minimum = 0) {
  caster.setFromCamera({ x: u, y: v }, camera)
  const { ray } = caster
  const cosine = ray.direction.dot(camera.getWorldDirection(new T.Vector3()))
  caster.near = camera.near / cosine
  caster.far = camera.far / cosine
  let all = Infinity,
    shown = Infinity,
    owner
  const hits = []
  for (const room of rooms) {
    if (!ray.intersectsBox(room.bounds)) continue
    for (const part of room.parts) {
      if (!ray.intersectsBox(part.box)) continue
      probe.matrixWorld = part.matrix
      probe.geometry = part.geometry
      probe.material = part.material
      probe.raycast(caster, hits)
    }
    for (const { distance } of hits) {
      if (distance < all) {
        all = distance
        owner = room.id
      }
      if (room.group.visible) shown = Math.min(shown, distance)
    }
    hits.length = 0
  }
  const pose =
    camera.position.toArray() + ' toward ' + ray.direction.toArray().map((n) => n.toFixed(4))
  assert(Number.isFinite(all), 'Open shell at ' + pose)
  assert(all > minimum, 'Short view at ' + pose + ' hit room ' + owner + ' at ' + all)
  // Coincident faces on a shared wall can belong to either room.
  assert(
    shown <= all + 0.01,
    'Culled room ' + owner + ' at ' + pose + ' depth ' + all + ' -> ' + shown,
  )
  rays++
  return all
}
function look(x, z, dx, dz, pitch = 0, yawOffset = 0) {
  assert(world.atGrade(x, z), 'Blocked observer at ' + [x, z])
  camera.position.set(x, 61, z)
  face(dx, dz, pitch, yawOffset)
}
function face(dx, dz, pitch = 0, yawOffset = 0) {
  camera.rotation.set(pitch, Math.atan2(-dx, -dz) + yawOffset, 0, 'YXZ')
  camera.updateMatrixWorld()
  // Same room selection as update(), with a fixed clock and no animation.
  world.preview(camera)
}

// Probe both directions through each opening, including the flanks where
// mouldings narrow the nominal section. Check collision every two inches.
for (const { x, z, dx, dz, gap, label } of doors) {
  for (const s of [-1, 1]) {
    const offset = s * (gap + 2)
    assert(!world.atGrade(x + offset * dz, z + offset * dx), label + ' missing jamb')
  }
  for (const k of [-0.55, 0, 0.55]) {
    const a = x + k * gap * dz,
      b = z + k * gap * dx
    for (let t = -32; t <= 32; t += 2)
      assert(world.atGrade(a + t * dx, b + t * dz), label + ' obstruction at ' + [k, t])
    for (const s of [-1, 1]) {
      look(a - s * 32 * dx, b - s * 32 * dz, s * dx, s * dz)
      check(0, 0, 48)
      for (const edge of [-0.98, 0.98]) {
        check(edge, 0)
        check(0, edge)
      }
    }
  }
  // Face each jamb immediately before, on and after the room switch.
  // Both sides of the screen still see through the opening.
  for (const t of [-2, 0, 2])
    for (const s of [-1, 1]) {
      look(x + t * dx, z + t * dz, s * dz, s * dx)
      for (const edge of [-0.98, 0.98]) {
        check(edge, 0)
        check(edge, 0.9)
        check(edge, -0.9)
      }
    }
}

// The old radius limit dropped rooms 13 and 10 in the middle of a stride.
// Put each long view at the center and near both edges of the screen.
const corridors = [
  [-1520, -1440, 1, 0, 2200],
  [-1441, -1440, 1, 0, 2200],
  [-1440, -1440, 1, 0, 2200],
  [720, -1440, -1, 0, 2450],
  [722, -1440, -1, 0, 2450],
  [864, -1440, 1, 0, 2700],
  [3500, -1440, -1, 0, 2550],
  [720, 0, 0, -1, 1000],
  [0, -1800, 0, -1, 1300],
  [-1440, -3168, 0, 1, 2600],
  [1440, -1872, 0, -1, 3000],
  [1008, -3600, -1, 0, 2600],
  [-1728, -5040, 1, 0, 1900],
]
for (const [x, z, dx, dz, min] of corridors) {
  for (const u of [0, -0.97, 0.97]) {
    const yaw = Math.atan(u * camera.aspect * Math.tan((camera.fov * Math.PI) / 360))
    look(x, z, dx, dz, 0, yaw)
    const depth = check(u, 0, min)
    if (!u && process.argv.includes('--report')) console.log([x, z], [dx, dz], Math.round(depth))
  }
}

// At the foot of the service stair, two perpendicular corridors must
// remain visible in one frame with the tiled return between them.
look(-1440, -1748, -1, -1)
const diagonal = 1 / (camera.aspect * Math.tan((camera.fov * Math.PI) / 360))
check(-diagonal, 0, 330)
assert(check(0, 0, 40) < 100)
check(diagonal, 0, 1400)

// Check the actual heights on the two raised landings. The walk to each
// of them is covered by maze.mjs. Look out over both flights from each.
for (const [x, z, dx, dz, forward, back] of [
  [-1440, -1648, 0, -1, 1500, 1100],
  [-1570, -1748, 1, 0, 160, 210],
]) {
  camera.position.set(x, 85, z)
  face(dx, dz, -Math.PI / 2)
  assert(Math.abs(check(0, 0) - 61) < 0.1, 'Missing landing at ' + [x, z])
  face(dx, dz, Math.PI / 2)
  check(0, 0, 8)
  face(dx, dz)
  check(0, 0, forward)
  face(-dx, -dz)
  check(0, 0, back)
}

// The transparent water plane has its own visibility flag. Prove that
// these rays reach the pool before a solid, on both sides of the old cutoff.
const water = world.scene.children.find((m) => m.isReflector && m.material.uniforms.wake)
assert(water)
for (const [x, z, target] of [
  [-1440, -1099, -2270],
  [-1440, -1101, -2270],
  [1440, -3221, -2160],
  [1440, -3219, -2160],
]) {
  look(x, z, 0, target - z, Math.atan2(water.position.y - 61, Math.abs(target - z)))
  const solid = check(0, 0)
  const hit = caster.intersectObject(water)[0]
  assert(hit && hit.distance < solid, 'Blocked pool view at ' + [x, z])
  assert(water.visible, 'Missing pool surface at ' + [x, z])
}

console.log(
  doors.length +
    ' openings, ' +
    corridors.length +
    ' long views, four pool views and ' +
    rays +
    ' rays',
)
