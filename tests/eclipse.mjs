// Validate a continuous route through the late departments, including
// optional rooms. Run node tests/eclipse.mjs --poses for scenes.cjs.
// The first fifteen views are indexed by room number minus 25.
import assert from 'node:assert/strict'
import * as T from 'three'
import { liminal } from '../src/liminal.js'
import { television } from '../src/eclipseCraft.js'
import { actor } from './depthChecks.mjs'

const stops = [
  [25, -1266, -3604, -1490, 91, -3550, 'Second cake'],
  [26, -553, -3558, -800, 77, -3730, 'Shutters'],
  [27, -85, -3771, -125, 51, -3987, 'Broadcast'],
  [28, 437, -3600, 905, 74, -3613, 'Audience'],
  [29, 1382, -3375, 1436, 60, -3880, 'Birthday'],
  [30, -1513, -4068, -1458, 76, -4556, 'Records'],
  [31, -732, -4581, -707, 81, -4310, 'Delivery'],
  [32, 13, -4401, 8, 65, -3988, 'Service'],
  [33, 692, -4611, 816, 102, -4268, 'Crating'],
  [34, 1440, -4005, 1466, 97, -4302, 'Replacements'],
  [35, -1440, -4752, -1448, 88, -5267, 'Diaphragms'],
  [36, -989, -5044, -650, 117, -5028, 'Meridian'],
  [37, -267, -4954, 0, 148, -5040, 'Rotunda'],
  [38, 771, -4866, 720, 101, -5221, 'Phase comparator'],
  [39, 1435, -4738, 1462, 111, -5086, 'Lift'],
  [29, 1384, -3460, 1317, 41, -3462, 'Seven candles'],
  [29, 1544, -3750, 1750, 32, -3624, 'Hot water'],
  [27, -113, -3865, -150, 44, -3930, 'Return signal'],
  [30, -1412, -4450, -1392, 83, -3966, 'Looking back'],
  [32, 21, -3998, 8, 61, -4334, 'Pipework'],
  [34, 1328, -4234, 1606, 77, -4337, 'Freight aisle'],
  [37, 0, -5217, 0, 59, -5338, 'Curtain'],
  [26, -641, -3703, -730, 45, -3866, 'Soda fountain'],
  [33, 578, -4397, 842, 76, -4276, 'Straps'],
  [29, 1342, -3377, 1324, 23, -3424, 'Tablecloth'],
  [30, -1507, -4240, -1560, 53, -4255, 'File stamps'],
  [26, -730, -3877, -746, 48, -3927, 'Through the shutter'],
  [38, 704, -5192, 720, 42, -5224, 'Seven channels'],
  [31, -753, -4491, -703, 123, -4370, 'Die-cut handle'],
  [27, -60, -3789, -104, 55, -3968, 'Signal and trolley'],
  [32, 0, -4427, 0, 164, -4220, 'Service riser'],
  [29, 1316, -3376, 1328, 23, -3410, 'Rolled linen'],
]
const poses = stops.map(([, x, z, u, v, w]) => [x, 61, z, u, v, w])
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
const rooms = new Map()
for (let id = 25; id <= 39; id++) {
  const g = world.scene.children.find(
    (c) =>
      c.isGroup &&
      c.position.x === ((id % 5) - 2) * 720 &&
      c.position.z === -Math.floor(id / 5) * 720,
  )
  assert(g, 'missing room ' + id)
  rooms.set(id, g)
}

// Detect accidental doubled placements as well as invalid transforms.
// Transparent shadows and additive light cards do not represent solids.
const m = new T.Matrix4()
let count = 0
for (const [id, g] of rooms) {
  g.traverse((mesh) => {
    if (!mesh.isMesh) return
    for (const a of Object.values(mesh.geometry.attributes))
      assert(a.array.every(Number.isFinite), 'Invalid surface attribute in room ' + id)
    if (!mesh.isInstancedMesh || mesh.material.transparent) return
    const seen = new Set()
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, m)
      assert(
        m.elements.every(Number.isFinite) && m.determinant() > 0,
        'Invalid transform in room ' + id,
      )
      const key = m.elements.map((n) => Math.round(n * 1000)).join(',')
      assert(
        !seen.has(key),
        'Coincident ' + mesh.geometry.type + ' in room ' + id + ' at ' + m.elements.slice(12, 15),
      )
      seen.add(key)
      count++
    }
  })
}

// The banquet table and seats are distinct collision and render meshes.
// Inspect the actual moulded seat extents, including the skewed chair.
// All seven candle shafts must emerge from the small upper tier.
const banquet = rooms.get(29),
  bounds = [],
  drapes = []
let chairs = 0,
  candles = 0
banquet.traverse((mesh) => {
  if (!mesh.isInstancedMesh || !mesh.geometry.attributes.kind) return
  const geo = mesh.geometry
  if (['Banquet skirt', 'Banquet hem'].includes(geo.name)) drapes.push(mesh)
  const seats = geo.name === 'Moulded party seat'
  const wax = geo.name === 'Wax candle shaft'
  if (!seats && !wax) return
  geo.computeBoundingBox()
  for (let i = 0; i < mesh.count; i++) {
    mesh.getMatrixAt(i, m)
    const b = geo.boundingBox.clone().applyMatrix4(m)
    if (seats) {
      assert(b.max.x < -117 - 24.5 || b.min.x > -117 + 24.5, 'Chair intersects table skirt')
      bounds.push(b.expandByScalar(0.18))
      chairs++
    } else {
      const base = new T.Vector3().setFromMatrixPosition(m)
      assert(
        Math.hypot(base.x + 117, base.z - 137) < 4 && Math.abs(base.y - 41.43) < 0.12,
        'Floating candle',
      )
      candles++
    }
  }
})
assert.equal(chairs, 14)
assert.equal(candles, 7)
// Include the rolled lip in each chair envelope. Even the lowest
// corners of the hanging cloth must remain clear of all fourteen.
assert.equal(drapes.length, 2)
const tri = new T.Triangle()
for (const mesh of drapes) {
  const { index, attributes } = mesh.geometry
  for (let i = 0; i < mesh.count; i++) {
    mesh.getMatrixAt(i, m)
    for (let j = 0; j < index.count; j += 3) {
      tri.setFromAttributeAndIndices(
        attributes.position,
        index.getX(j),
        index.getX(j + 1),
        index.getX(j + 2),
      )
      tri.a.applyMatrix4(m)
      tri.b.applyMatrix4(m)
      tri.c.applyMatrix4(m)
      assert(!bounds.some((b) => b.intersectsTriangle(tri)), 'Seat intersects pleated cloth')
    }
  }
}

// Construct one walking itinerary. Each path starts at the last real
// standing position, and the final step crosses the service threshold.
const step = 8
const key = (x, z) => x + z * 4096
function line(x, z, a, b) {
  const n = Math.max(1, Math.ceil(Math.hypot(a - x, b - z) / 2))
  for (let i = 1; i <= n; i++)
    if (!world.atGrade(x + ((a - x) * i) / n, z + ((b - z) * i) / n)) return false
  return true
}
const { c, p, to, wait } = actor(world, 1440, 61, -3232)
const start = [1440, -3232]
let distance = 0
function stride(x, z) {
  distance += Math.hypot(p.x - x, p.z - z)
  to(x, z)
  assert(world.grounded && !world.swimming)
}
function reach(x, z, label) {
  assert(world.atGrade(x, z), label + ' camera intersects furniture')
  // Return to the verified grid cell before heading to the next review pose.
  stride(...start)
  const queue = [start],
    seen = new Map([[key(...start), null]])
  for (let i = 0; i < queue.length; i++) {
    const here = queue[i],
      [a, b] = here
    if (Math.abs(a - x) <= step && Math.abs(b - z) <= step && line(a, b, x, z)) {
      const path = []
      for (let point = here; point; point = seen.get(key(...point))) path.push(point)
      for (const point of path.reverse()) stride(...point)
      stride(x, z)
      start[0] = a
      start[1] = b
      return
    }
    for (const [u, v] of [
      [a + step, b],
      [a - step, b],
      [a, b + step],
      [a, b - step],
    ]) {
      const k = key(u, v)
      if (v > -3232 || seen.has(k) || !line(a, b, u, v)) continue
      seen.set(k, here)
      queue.push([u, v])
    }
  }
  assert.fail('No standing route to ' + label)
}
const ray = new T.Raycaster()
function firstOpaque(u, v, w) {
  const visible = [...rooms.values()].filter((r) => r.visible)
  for (const room of visible) room.updateWorldMatrix(true, true)
  ray.set(p, new T.Vector3(u, v, w).sub(p).normalize())
  return ray.intersectObjects(visible, true).find((h) => !h.object.material.transparent)
}
function sightline(u, v, w) {
  return firstOpaque(u, v, w)?.distance ?? Infinity
}
const order = [
  4, 24, 31, 15, 16, 9, 20, 14, 13, 27, 8, 23, 7, 30, 19, 2, 29, 17, 3, 1, 22, 26, 0, 5, 25, 18, 10,
  11, 6, 28, 12, 21,
]
assert.equal(new Set(order).size, stops.length)
for (const i of order) {
  const [id, x, z, u, v, w, name] = stops[i]
  reach(x, z, name)
  c.lookAt(u, v, w)
  wait(9)
  assert.equal(world.space, id)
  assert(Math.abs(p.y - 61) < 0.05 && rooms.get(id).visible, name + ' is not a standing view')
  const span = sightline(u, v, w)
  assert(Number.isFinite(span) && span > 17, name + ' obstructed by nearby geometry')
  if ([4, 5, 7, 18].includes(i)) assert(span > 900, name + ' sightline too short')
  if (process.argv.includes('--report')) console.log(i, name, Math.round(span))
  if (i === 2 || i === 29) {
    // The headless world has the monitor housing without the live
    // station shader. Aim at its glass mounting plane at five points.
    // These rays reject any accidental intruder between eye and face.
    const { x, z, scale, notch } = television
    const probe = new T.PerspectiveCamera(70, 16 / 9, 0.75, 7100)
    probe.position.copy(p)
    probe.lookAt(u, v, w)
    probe.updateMatrixWorld()
    let left = 1,
      right = -1
    for (const [dx, dy] of [
      [-11, -7],
      [11, -7],
      [-11, 7],
      [11, 7],
      [0, 0],
    ]) {
      const target = new T.Vector3(
        x + scale * dx,
        scale * (46.55 - notch + dy),
        z - 3600 + 12.34 * scale,
      )
      const range = sightline(...target.toArray())
      assert(Math.abs(target.distanceTo(p) - range) < 1.6, 'Screen obstructed')
      const screen = target.project(probe)
      assert(Math.max(Math.abs(screen.x), Math.abs(screen.y)) < 1)
      left = Math.min(left, screen.x)
      right = Math.max(right, screen.x)
    }
    const pixels = Math.round((right - left) * 640)
    assert(pixels >= 84, 'Screen too small at 720p')
    // The cart's canvas bag must be visible through the actual jamb.
    const linen = new T.Vector3(45, 22, -4026)
    const sling = firstOpaque(...linen.toArray())
    assert.equal(sling?.object.geometry.name, 'Canvas linen sling', 'Bag obscured')
    const depth = linen.distanceTo(p) - sling.distance
    assert(depth > 6 && depth < 20, 'Cart hidden')
    const bag = linen.project(probe)
    assert(Math.max(Math.abs(bag.x), Math.abs(bag.y)) < 1, 'Cart out of frame')
    // A low, wide view of the floor must also reach the crossing past
    // the cart. This catches both a blocked jamb and a trolley in the lane.
    for (const side of [18, 47]) {
      const beyond = new T.Vector3(side, 8, -4254)
      const hit = firstOpaque(...beyond.toArray())
      assert(hit && hit.distance > beyond.distanceTo(p), 'Cold aisle hidden')
      const view = beyond.project(probe)
      assert(Math.max(Math.abs(view.x), Math.abs(view.y)) < 1, 'Cold aisle out of frame')
    }
    if (process.argv.includes('--report'))
      console.log('CRT sample width at 720p', pixels, 'px, linen and service passage visible')
  }
  if (id === 37 && i === 12) {
    // Check both the actual sphere and the orbit drive, never a still imposter.
    const core = rooms.get(id).getObjectByName('Orrery globe')
    assert(core && core.children[0].geometry.type === 'SphereGeometry')
    const tracks = core.children.filter((m) => m.isGroup)
    assert.equal(tracks.length, 3)
    const before = tracks.map((track) => track.children[1].rotation.z)
    wait(30)
    assert(tracks.every((track, j) => Math.abs(track.children[1].rotation.z - before[j]) > 0.01))
  }
}
stride(0, -5340)
assert(world.update(c, 0), 'Exit did not trigger')
if (process.argv.includes('--poses')) console.log(JSON.stringify(poses))
else
  console.log(
    rooms.size +
      ' rooms, ' +
      order.length +
      ' standing views on one ' +
      Math.round(distance / 12) +
      ' ft walk, ' +
      count +
      ' opaque instances checked, 14 clear seats, 7 seated candles, 3 moving orbits and a working exit',
  )
