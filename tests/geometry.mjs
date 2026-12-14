import * as T from 'three'
import assert from 'node:assert/strict'
// Geometry-only smoke test. No browser or drawing context is needed.
globalThis.document = {
  createElement() {
    return {
      getContext() {
        return new Proxy(
          {
            getImageData() {
              return { data: new Uint8Array(4 * 1024 * 1024) }
            },
            createLinearGradient() {
              return { addColorStop() {} }
            },
            createRadialGradient() {
              return { addColorStop() {} }
            },
          },
          {
            get(t, k) {
              return t[k] ?? (() => {})
            },
          },
        )
      },
    }
  },
}
const { items, actions, batch, pose, home } = await import('../src/kit.js')
const { build: architecture } = await import('../src/architecture.js')
architecture()
const { wallSwitches } = await import('../src/wallSwitches.js')
const stations = wallSwitches()
assert.equal(stations.length, 7)
assert.equal(stations.filter((s) => s.room === 'Living').length, 2)
assert.equal(new Set(stations.map((s) => s.room)).size, 6)
for (let module of ['wet', 'living', 'bedrooms'])
  (await import('../src/' + module + '.js')).default()
assert.equal(new Set(items.map((i) => i.userData.key)).size, items.length)
assert.equal(new Set(actions.map((a) => a.root.userData.key + '/' + a.name)).size, actions.length)
console.log(
  items.length,
  'assemblies,',
  actions.length,
  'articulations,',
  actions.filter((a) => a.o.userData.tray).length,
  'drawer studies',
)
for (let f of [0, 0.5, 1, 0]) {
  for (let a of actions) pose(a, f)
  home.updateMatrixWorld(true)
  home.traverse((m) => {
    assert.ok(m.matrixWorld.elements.every(Number.isFinite))
    assert.ok(m.matrixWorld.determinant() > 0)
  })
}
// Sample the actual upholstery and frame rather than using a chair AABB.
// A valid tucked seat sits under the desk while its back clears the top.
const swivels = actions.filter((a) => a.name === 'Swivel')
assert.equal(swivels.length, 2)
for (const a of swivels) {
  const { root } = a
  const surface = new T.Box3(new T.Vector3(31.25, 29.31, 205), new T.Vector3(61.25, 30.5, 326))
  const tri = new T.Triangle()
  const caster = new T.Vector3()
  for (let i = 0; i <= 12; i++) {
    pose(a, i / 12)
    home.updateMatrixWorld(true)
    let maxX = -Infinity
    root.traverse((m) => {
      if (!m.isMesh || m.userData.soft) return
      const {
        index,
        attributes: { position },
      } = m.geometry
      for (let j = 0; j < position.count; j++) {
        caster.fromBufferAttribute(position, j).applyMatrix4(m.matrixWorld)
        maxX = Math.max(maxX, caster.x)
      }
      const count = index ? index.count : position.count
      const vertex = (v, j) =>
        v.fromBufferAttribute(position, index ? index.getX(j) : j).applyMatrix4(m.matrixWorld)
      for (let j = 0; j < count; j += 3) {
        vertex(tri.a, j)
        vertex(tri.b, j + 1)
        vertex(tri.c, j + 2)
        assert(!surface.intersectsTriangle(tri), root.name + ' crosses the worktop at ' + a.t)
      }
    })
    assert(maxX < (i === 0 ? 71 : 81), root.name + ' closes the desk aisle')
  }
  pose(a, 0)
}
// Check the complete shared footprint of the folded layers before batching.
// The gap is linear within each pair of overlapping triangles, so the minimum
// is at a vertex of the clipped polygon, including edge crossings.
{
  const bed = items.find((o) => o.name === 'Tatami Platform')
  function triangleData(name) {
    const g = bed.getObjectByName(name).geometry,
      p = g.attributes.position
    const result = []
    for (let i = 0; i < g.index.count; i += 3) {
      const tri = [0, 1, 2].map((k) => {
        let id = g.index.array[i + k]
        return { x: p.getX(id), z: p.getZ(id), y: p.getY(id) }
      })
      const [a, b, c] = tri
      const sub = (a, b) => ({ x: a.x - b.x, z: a.z - b.z, y: a.y - b.y })
      const cross = (a, b) => a.x * b.z - a.z * b.x
      const d = sub(b, a),
        e = sub(c, a),
        area = cross(d, e)
      if (Math.abs(area) < 1e-9) continue
      const X = tri.map((t) => t.x),
        Z = tri.map((t) => t.z)
      result.push({
        tri,
        x0: Math.min(...X),
        x1: Math.max(...X),
        z0: Math.min(...Z),
        z1: Math.max(...Z),
        y: (p) => a.y + (cross(sub(p, a), e) * d.y + cross(d, sub(p, a)) * e.y) / area,
        clip: (poly) => {
          for (let j = 0; j < 3; j++) {
            const a = tri[j],
              seg = sub(tri[(j + 1) % 3], a)
            const out = []
            for (let k = 0; k < poly.length; k++) {
              const L = poly[k],
                R = poly[(k + 1) % poly.length]
              const A = cross(seg, sub(L, a)) * Math.sign(area),
                B = cross(seg, sub(R, a)) * Math.sign(area)
              if (A >= 0) out.push(L)
              if (A * B < 0)
                out.push({
                  x: L.x + ((R.x - L.x) * A) / (A - B),
                  z: L.z + ((R.z - L.z) * A) / (A - B),
                })
            }
            poly = out
          }
          return poly
        },
      })
    }
    return result
  }
  const quilt = triangleData('Quilt')
  for (const name of ['Folded cuff', 'Foot throw']) {
    const layer = triangleData(name)
    let min = Infinity,
      x,
      z,
      count = 0
    for (const a of quilt)
      for (const b of layer) {
        if (a.x1 < b.x0 || b.x1 < a.x0 || a.z1 < b.z0 || b.z1 < a.z0) continue
        for (const p of b.clip(a.tri)) {
          const gap = b.y(p) - a.y(p)
          if (gap < min) {
            min = gap
            x = p.x
            z = p.z
          }
          if (gap < 0) count++
        }
      }
    assert.ok(
      Number.isFinite(min) && min > 0.025,
      name + ' clearance ' + min + ' at ' + x + ', ' + z,
    )
    assert.equal(count, 0)
    console.log(name, 'minimum clearance', min.toFixed(3), 'in')
  }
}
const { recessed, vanities, switchLevel } = await import('../src/fixtures.js')
assert.equal(recessed.length, 20)
assert.equal(new Set(recessed.map((o) => o.x + ',' + o.z)).size, 20)
for (const [room, total, lit] of [
  ['Living', 6, 6],
  ['Kitchen', 6, 6],
  ['Bedroom', 4, 4],
  ['Sewing', 4, 4],
]) {
  const units = recessed.filter((s) => s.room === room)
  assert.equal(units.length, total)
  assert.equal(new Set(units.map(s => s.lens)).size, 1)
  for (const [mode, dusk, count] of [
    ['off', 1, 0],
    ['on', 0, total],
    ['auto', 0, 0],
    ['auto', 1, lit],
    ['video', 0, lit],
  ]) {
    assert.equal(
      units.reduce((n, s) => n + switchLevel(mode, dusk), 0),
      count,
    )
  }
}
assert.deepEqual(vanities.map((v) => v.root.userData.room).sort(), ['Bath', 'En suite'])
for (const { root, lens } of vanities) {
  const p = root.localToWorld(new T.Vector3(0, 82, 3.78))
  assert.ok(p.y > 80 && p.y < 90 && p.x < root.position.x)
  assert.ok(lens.isMeshStandardMaterial)
}
console.log('20 recessed lights, two vanity bars and whole-room switch states passed')
{
  const { lightFrame, level, lightControls, preset } = await import('../src/circuits.js')
  const controls = []
  const ui = {
    querySelector: () => ({
      addEventListener() {},
      querySelector: () => ({ append: (b) => controls.push(b) }),
    }),
    createElement: () => ({
      setAttribute(k, v) {
        this[k] = v
      },
    }),
  }
  const view = {}
  const api = lightControls(
    view,
    () => {},
    () => {},
    ui,
  )
  const update = (dusk = 1) => lightFrame(view.fixtures, dusk)
  assert.equal(controls.length, 10)
  preset('off', view)
  update()
  for (const { root, room } of stations) {
    for (const expected of [1, 0]) {
      api.hit(root, null, null, root).run()
      update()
      assert.equal(level(room), expected)
      assert.equal(controls.filter((b) => b['aria-checked'] === 'true').length, expected)
    }
  }
  for (const button of controls) button.onclick()
  update(0)
  assert(controls.every((b) => b['aria-checked'] === 'true'))
  preset('auto', view)
  update(0)
  assert(controls.every((b) => b['aria-checked'] === 'false'))
  update()
  assert.equal(level('Globe'), 1)
  assert.equal(level('Desk'), 0)
  assert.equal(level('Living'), 0)
  for (const { room } of stations) {
    const original = level(room)
    api.lampAction(room).run()
    update()
    assert.notEqual(level(room) > 0, original > 0)
    api.lampAction(room).run()
    update()
    assert.equal(level(room), original)
  }
  update(0)
  assert(controls.every((b) => b['aria-checked'] === 'false'))
  preset('on', view)
  update(0)
  assert(controls.every((b) => b['aria-checked'] === 'true'))
  const { apartments } = await import('../src/worlds.js')
  const storage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  let saved = { minute: 870, fixtures: 'on' }
  try {
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        getItem: () => JSON.stringify(saved),
        setItem: (_, data) => { saved = JSON.parse(data) },
      },
    })
    const bank = apartments(view)
    view.minute = 870
    bank.preview()()
    view.minute = 1290
    preset('off', view)
    update()
    api.lampAction('Kitchen').run()
    bank.switchTo(true)
    update()
    assert.equal(view.minute, 1290)
    assert.equal(view.fixtures, 'off')
    assert.equal(level('Kitchen'), 1)
    assert.equal(bank.entrance.target, 0)
    const { root, room } = stations[0]
    api.hit(root, null, null, root).run()
    update()
    const switched = level(room)
    assert.equal(switched, room === 'Kitchen' ? 0 : 1)
    view.minute = 12
    bank.switchTo(false)
    update()
    assert.equal(view.minute, 12)
    assert.equal(level(room), switched)
    assert(!('minute' in saved || 'fixtures' in saved))
    assert(Object.keys(saved).length > 0)
    console.log('Mirror clock, shared switches and legacy saves passed')
  } finally {
    if (storage) Object.defineProperty(globalThis, 'localStorage', storage)
    else delete globalThis.localStorage
    preset('on', view)
    update()
  }
  console.log('Seven switches, shared circuit, lamp overrides and preset reset passed')
}
const suite = items.filter((o) => o.userData.room === 'En suite')
const entry = suite.find((i) => i.name === 'En suite door')
const toilet = suite.find((i) => i.name === 'Toilet')
const shower = suite.find((i) => i.name === 'Tiled shower')
assert.ok(toilet.position.z < entry.position.z)
assert.ok(shower.position.z > entry.position.z + 24)
const glass = actions.find((a) => a.name === 'Shower door')
const tip = () => glass.o.localToWorld(new T.Vector3(-30, 30, 0)).z
const closed = tip()
pose(glass, 1)
assert.ok(tip() < closed - 25)
pose(glass, 0)

const tri = new T.Triangle(),
  n = new T.Vector3(),
  n2 = new T.Vector3(),
  v = new T.Vector3()
let count = 0,
  deg = 0,
  inv = 0,
  invalid = 0,
  open = 0,
  issues = {}
for (let o of items) batch(o)
home.updateMatrixWorld()
for (let o of items)
  o.traverse((m) => {
    if (!m.isMesh || m.userData.soft) return
    const { position: p, normal: q } = m.geometry.attributes,
      id = m.geometry.index
    const sz = id ? id.count : p.count
    let d = 0,
      r = 0
    for (let i = 0; i < sz; i += 3) {
      count++
      const inds = [i, i + 1, i + 2].map((x) => (id ? id.getX(x) : x))
      tri.a.fromBufferAttribute(p, inds[0])
      tri.b.fromBufferAttribute(p, inds[1])
      tri.c.fromBufferAttribute(p, inds[2])
      const area = tri.getArea()
      if (!Number.isFinite(area)) {
        invalid++
        continue
      }
      if (area < 1e-10) {
        deg++
        d++
        continue
      }
      tri.getNormal(n)
      n2.setScalar(0)
      for (let a of inds) n2.add(v.fromBufferAttribute(q, a))
      if (n2.dot(n) < -0.1) {
        inv++
        r++
      }
    }
    if (d || r) {
      let name = o.name + ' ' + m.material.name
      issues[name] = (issues[name] || [0, 0]).map((x, i) => x + (i ? r : d))
    }
  })
console.log({ count, deg, inv, invalid })
console.log(
  Object.entries(issues)
    .sort((a, b) => b[1][1] - a[1][1] || b[1][0] - a[1][0])
    .slice(0, 25),
)
assert.equal(deg + inv + invalid, 0)

// Approach the bathroom from the hall. A long frame must not skip the door.
const { moveCamera, withinReach } = await import('../src/navigation.js')
{
  const eye = new T.Vector3(0, 61, 0)
  assert(withinReach(eye, new T.Vector3(0, 45, 48)), 'wall switch at reach limit')
  assert(!withinReach(eye, new T.Vector3(0, 45, 48.1)), 'past reach limit')
  assert(!withinReach(eye, new T.Vector3(-36, 54, -36)), 'diagonal reach')
  assert(withinReach(eye, new T.Vector3(12, 4, 10)), 'nearby bottom drawer')
  assert(!withinReach(eye, new T.Vector3(0, 4, 44)), 'distant bottom drawer')
  assert(!withinReach(eye, new T.Vector3(0, 98, 40)), 'high and distant')
  assert(withinReach(eye, new T.Vector3(0, 54, -45.85)), 'wall fixture within reach')
}
const bathDoor = actions.find((a) => a.root.name === 'Bathroom door')
const walker = new T.Vector3(215, 63, 130)
moveCamera(walker, 0, -60)
assert.ok(walker.z > 99 && walker.z < 105)
pose(bathDoor, 1)
moveCamera(walker, 0, -37)
assert.ok(walker.z < 70)
// A leaf that swings over the camera must not trap it there.
walker.set(204.25, 63, 84)
moveCamera(walker, 12, 0)
assert.ok(walker.x > 216)
pose(bathDoor, 0)
walker.set(212, 63, 80)
moveCamera(walker, -50, 30)
assert.ok(walker.x >= 167 && walker.x < 169 && walker.z <= 94 && walker.z > 92)

// Auto cutaway progresses continuously and leaves full walls available.
const { cutaway } = await import('../src/cutaway.js')
const { cuts } = await import('../src/architecture.js')
const section = cutaway(new T.Scene())
const wall = cuts.find(([obj, side]) => obj.sections && side[0] === -1)[0]
const state = { mode: 'orbit', wall: 0, layers: { furniture: true } }
section.update(state, 0)
assert.equal(wall.visible, false)
section.update(state, 0.1)
assert.ok(
  wall.visible &&
    section.caps.some(({ cap }) => cap.visible && cap.position.y > 20 && cap.position.y < 80),
)
section.update(state, 0.4)
assert.ok(wall.visible && section.caps.every(({ cap }) => !cap.visible))
section.update({ ...state, mode: 'walk' }, 0)
assert.ok(cuts.every(([obj]) => obj.visible))
console.log('Door clearance, wall sliding and cutaway tests passed')

const pocket = new T.Vector3(285, 63, 55)
moveCamera(pocket, 0, -43)
assert.equal(pocket.z, 12)
moveCamera(pocket, -31, 0)
assert.equal(pocket.x, 254)
moveCamera(pocket, 0, 24)
assert.equal(pocket.z, 21)
moveCamera(pocket, 31, 0)
moveCamera(pocket, 0, 40)
assert.equal(pocket.z, 61)
for (const [name, n] of [
  ['Tall white cabinet', 5],
  ['Bedside Drawer', 2],
]) {
  const drawers = actions.filter((a) => a.root.name === name)
  assert.equal(drawers.length, n)
  assert.ok(
    drawers.every((a) => a.kind === 'slide' && a.axis === 'z' && a.delta > 10 && a.o.userData.tray),
  )
}
assert.ok(!items.some((o) => o.name === 'File Pedestal'))
assert.equal(items.filter((o) => o.name.includes('Cubby Tower')).length, 2)
const { connectParts, articulate, articulateAll, advanceParts } = await import('../src/motion.js')
connectParts()
for (const [doorName, childName] of [
  ['Oven door', 'Upper oven shelf'],
  ['Dishwasher door', 'Lower rack'],
  ['Refrigerator door', 'Left crisper'],
  ['Fold panels', 'Dryer door'],
]) {
  const door = actions.find((a) => a.name === doorName),
    child = actions.find((a) => a.name === childName)
  articulate(child, 1)
  for (let i = 0; i < 60; i++) {
    advanceParts(1 / 60, false)
    assert.ok(child.t === 0 || door.t >= 0.96)
  }
  assert.equal(child.t, 1)
  articulate(door, 0)
  for (let i = 0; i < 60; i++) {
    advanceParts(1 / 60, false)
    assert.ok(child.t <= 0.01 || door.t === 1)
  }
  assert.equal(door.t, 0)
}
const bank = actions.filter((a) => a.o.userData.tray && a.root.name.includes('ALEX drawer unit'))
assert(bank.length > 1)
for (const a of bank) {
  a.target = 0
  pose(a, 0)
}
articulateAll(bank, 1)
const starts = []
for (let frame = 0; frame < 80; frame++)
  advanceParts(1 / 60, false, (a) => {
    if (bank.includes(a)) starts.push(frame)
  })
assert.equal(starts.length, bank.length)
assert(starts.every((v, i) => !i || v > starts[i - 1]))
assert(bank.every((a) => a.t === 1))
articulateAll(bank, 0)
advanceParts(1 / 60, true)
assert(bank.every((a) => a.t === 0))
console.log('Drawer starts and reduced motion passed')
console.log(
  'Storage pocket access, drawer slides, pedestal removal and appliance sequencing passed',
)

const pad = items.find((o) => o.name === 'Pattern Mat')
const matSize = new T.Box3().setFromObject(pad).getSize(new T.Vector3())
assert.ok(Math.abs(matSize.x - 70) < 0.001 && Math.abs(matSize.z - 40) < 0.001)
const stools = items.filter((o) => o.name.startsWith('Bar stool '))
assert.equal(stools.length, 4)
for (const stool of stools) assert.ok((107 - stool.position.z) * Math.cos(stool.rotation.y) > 0)
const { solarDay, localClock, clockLabel } = await import('../src/solar.js')
const June = solarDay('2026-06-21'),
  Dec = solarDay('2026-12-11')
assert.equal(June.zone, 'PDT')
assert.equal(Dec.zone, 'PST')
assert.deepEqual(localClock(new Date('2026-06-21T05:15:00Z')), { date: '2026-06-20', minute: 1335 })
assert.equal(clockLabel(720), '12:00 PM')
assert.equal(clockLabel(0), '12:00 AM')
for (const [day, rise, noon, set, high] of [
  [June, 348, 789, 1231, 76.45],
  [Dec, 431, 721, 1012, 30.07],
]) {
  assert.ok(
    Math.abs(day.rise - rise) < 3 && Math.abs(day.noon - noon) < 3 && Math.abs(day.set - set) < 3,
  )
  assert.ok(Math.abs(day.position(day.noon).elevation - high) < 0.4)
  assert.ok(Math.abs(day.position(day.noon).azimuth - 180) < 1.5)
  assert.ok(day.position(480).z < 0 && day.position(day.set - 30).z > 0)
  for (let i = 0; i < 1440; i += 15) {
    const { x, y, z } = day.position(i)
    assert.ok(Math.abs(Math.hypot(x, y, z) - 1) < 1e-6)
  }
}
const { exterior } = await import('../src/exterior.js')
const site = exterior()
let draws = 0
site.traverse((o) => {
  if (!o.isMesh) return
  draws++
  assert.ok(o.isInstancedMesh && o.instanceMatrix.array.every(Number.isFinite))
})
assert.ok(draws > 0 && draws < 40)
assert.ok(!home.children.includes(site))
// In Walk, the upstairs and shared passage meshes render alongside the
// apartment ceilings. Test each instance, since batches span several rooms.
const { ceilings } = await import('../src/architecture.js')
const panels = ceilings
  .filter((o) => o.parent.userData.floor)
  .map((o) => ({ room: o.parent.userData.room, bounds: new T.Box3().setFromObject(o) }))
assert.ok(panels.some(({ room }) => room === 'Kitchen'))
site.updateMatrixWorld(true)
// The neighboring building must leave space beyond the lower bathroom sash.
const bathWindow = suite.find((o) => o.name === 'Double-hung window')
const outward = new T.Vector3(0, 0, -1).applyQuaternion(bathWindow.quaternion)
for (const offset of [-12, 0, 12]) {
  const from = bathWindow.localToWorld(new T.Vector3(offset, 49, -5))
  const view = new T.Raycaster(from, outward, 0, 96)
  assert.equal(view.intersectObject(site, true).length, 0, 'Bathroom window blocked')
}
const conflicts = []
site.upper.traverse((mesh) => {
  if (!mesh.isInstancedMesh) return
  mesh.geometry.computeBoundingBox()
  const matrix = new T.Matrix4()
  for (let i = 0; i < mesh.count; i++) {
    mesh.getMatrixAt(i, matrix)
    const box = mesh.geometry.boundingBox.clone().applyMatrix4(matrix.premultiply(mesh.matrixWorld))
    for (const { room, bounds } of panels) {
      const overlap = bounds.clone().intersect(box)
      if (overlap.isEmpty()) continue
      const size = overlap.getSize(new T.Vector3())
      if (size.x > 0.001 && size.z > 0.001) conflicts.push({ room, overlap })
    }
  }
})
assert.deepEqual(conflicts, [])
site.setDusk(1)
site.setDusk(0)
console.log('Sewing mat, footrests, model sun path and exterior passed')
