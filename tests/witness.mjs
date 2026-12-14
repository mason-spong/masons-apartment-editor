import * as T from 'three'
import assert from 'node:assert/strict'
import { actor } from './depthChecks.mjs'
import { abyss } from './obstacleCourse.mjs'
import { encounter } from '../src/abyssEncounter.js'
import { animal } from '../src/abyssAnimal.js'
import { vertebrae, tail } from '../src/abyssAnatomy.js'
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
// Exercise the actual deep swimmer with compression, then a paced ascent
// and reboarding from an unguarded length of the first catwalk.
const w = abyss()
const swimmer = actor(w, 0, 61, -234)
swimmer.to(176, -234)
swimmer.wait(60)
assert(w.swimming)
swimmer.wait(2800, { crouch: true })
assert(w.submerged && w.swimming && !w.grounded)
assert(swimmer.p.y < -900 && swimmer.p.y > -964, swimmer.show())
const depth = swimmer.p.y
swimmer.wait(460, { jump: true })
assert(w.submerged && swimmer.p.y < -460, swimmer.show())
swimmer.wait(580, { jump: true })
assert(!w.submerged && w.swimming, swimmer.show())
swimmer.walk(-200, 0, 110, { jump: true })
swimmer.wait(60)
assert(w.grounded && !w.swimming, swimmer.show())
console.log('Deep swim compressed at', Math.round(depth), 'inches. Resurfaced, reboarded.')

// Instantiate the production skeleton and its actual mesh and materials.
const scene = new T.Scene()
const build = animal(scene, { uniforms: {} }, () => 0.5)
let next
do next = build.next()
while (!next.done)
const animalRig = next.value
const mesh = scene.getObjectByName('The witness')
const wake = new T.Vector4(),
  eyes = new T.Vector4()
const surf = new T.Vector4(),
  caudal = new T.Vector4(),
  dorsal = new T.Vector4()
const cam = new T.PerspectiveCamera(),
  p = cam.position
const V = () => new T.Vector3()
const delta = V(),
  anchor = V()
// Sample the production shark in addition to the spine. Match the joint
// interpolation and small changes to the swept fins in the vertex shader.
const samples = []
const { position, tissue, attachment } = mesh.geometry.attributes
for (let i = 0; i < position.count; i++) {
  const part = tissue.getX(i)
  if (![0, 1, 2, 5].includes(part) || i % (part === 0 ? 97 : part === 5 ? 23 : 11)) continue
  const u = tissue.getY(i),
    chord = tissue.getW(i)
  const x = position.getX(i),
    y = position.getY(i),
    z = position.getZ(i)
  let d = -z
  const free = attachment.getX(i)
  const fin = part === 1 || part === 2
  if (fin)
    d = T.MathUtils.lerp(d, part === 1 ? 168 : 534, free * T.MathUtils.smoothstep(u, 0.03, 0.97))
  if (part === 5 && tissue.getZ(i) === 0)
    d = T.MathUtils.lerp(d, 803, T.MathUtils.smoothstep(d, 753, 923))
  const j = T.MathUtils.clamp(d / tail, 0, 1) * (vertebrae - 1)
  const index = Math.min(vertebrae - 2, Math.floor(j))
  samples.push({
    x,
    y,
    z,
    index,
    f: j - index,
    free,
    span: fin ? u * (part === 1 ? 147 : 48) : 0,
    u,
    chord,
    part,
  })
}
for (const kind of [0, 1, 2, 5]) assert(samples.some((s) => s.part === kind))
const point = V(),
  local = V(),
  other = V()
function surface(shark, callback) {
  const { cycle, effort, backbone, steering } = shark.material.uniforms
  for (const { x, y, z, index, f, free, span, u, chord, part } of samples) {
    local.set(x, y, z)
    if (span) {
      const a = steering.value,
        side = Math.sign(x),
        hinge = free * T.MathUtils.smoothstep(u, 0, 0.24),
        pelvic = part === 2
      const lift = T.MathUtils.clamp(
        0.36 +
          0.14 * effort.value -
          0.36 * side * a.x -
          0.15 * a.y +
          0.032 * Math.sin(0.71 * cycle.value - 0.74 * u + side * 0.4) -
          0.078 * a.z,
        0.21,
        0.69,
      )
      const dihedral = -side * hinge * (pelvic ? 0.061 : lift),
        px = side * (pelvic ? 33 : 61),
        py = pelvic ? -45 : -40
      local.x = px + (x - px) * Math.cos(dihedral) - (y - py) * Math.sin(dihedral)
      local.y = py + (x - px) * Math.sin(dihedral) + (y - py) * Math.cos(dihedral)
      const flex = 1 - 0.68 * a.z
      const rake = pelvic ? 0 : hinge * (0.2 * a.y + 0.043 * flex * Math.sin(cycle.value - 1.8 * u))
      local.y +=
        (chord - 0.4) * 65 * rake +
        free * u * u * flex * (4 + 6 * effort.value) * Math.sin(cycle.value - 1.9 * u)
    }
    anchor
      .copy(local)
      .applyMatrix4(backbone.value[index])
      .lerp(other.copy(local).applyMatrix4(backbone.value[index + 1]), f)
      .applyMatrix4(shark.matrixWorld)
    callback(anchor, part)
  }
}
// Recover the actual cylinder and overhead walkway positions from the
// built hall. Test against these independently of the controller's plan.
const posts = [],
  caps = [],
  deck = []
const matrix = new T.Matrix4(),
  size = V()
w.scene.traverse((o) => {
  if (!o.isInstancedMesh) return
  const cylinder = o.geometry.type === 'CylinderGeometry' && o.geometry.parameters.radiusTop === 0.5
  if (!cylinder && o.geometry.type !== 'BoxGeometry') return
  for (let i = 0; i < o.count; i++) {
    o.getMatrixAt(i, matrix)
    size.setFromMatrixScale(matrix)
    const [x, y, z] = matrix.elements.slice(12, 15)
    if (cylinder && y === -20 && size.y === 22 && size.x === 52)
      caps.push({ x, z, r: 27, bottom: -34 })
    if (cylinder && y - size.y / 2 < -1000 && size.y > 985)
      posts.push({ x, z, r: size.x / 2, bottom: y - size.y / 2 })
    if (!cylinder && y < 0 && y > -10 && Math.max(size.x, size.z) > 60)
      deck.push({ x, z, w: size.x / 2, d: size.z / 2 })
  }
})
assert(posts.length > 60 && deck.length > 50 && caps.length > 0)
// Approach the skin, snout and tail during eight different beats of a
// pass. Near the shoulder, sample every frame including the response of
// the pressure field. Use the clipping volumes from the game itself.
let chased = 0,
  minHead = Infinity,
  minSkin = Infinity,
  minDot = 1,
  slow = Infinity,
  high = 0,
  peakPush = 0
let bad
const pursuit = encounter(
  animalRig,
  wake,
  eyes,
  posts.map(({ x, z, r }) => [x, z, r]),
  () => false,
  surf,
  caudal,
  dorsal,
  (p, dx, dz) => {
    w.move(p, dx, dz)
    peakPush = Math.max(peakPush, Math.hypot(dx, dz))
  },
)
const last = V(),
  dir = V()
for (const [x, y, z, X, Y, Z] of [
  [163, -244, -273, 343, -244, -273],
  [163, -506, -273, 343, -506, -273],
  [-825, -475, -3800, -825, -425, -4430],
  [-1304, -588, -4345, -1208, -496, -4945],
  [163, -855, -273, 375, -811, -273],
]) {
  for (const dt of [0.05, 1 / 60])
    for (const lead of [0, 1.5, 2.9, 3.6, 4.4, 5.2, 6.1, 7.3]) {
      let active = false,
        evaded = false
      pursuit.reset()
      w.enter(cam)
      p.set(x, y, z)
      cam.lookAt(X, Y, Z)
      cam.updateMatrixWorld()
      w.update(cam, 0)
      point.set(X, Y, Z)
      const target = lead === 0 ? pursuit.result.head : lead === 7.3 ? animalRig.caudal : point
      for (let i = 0; i * dt < 34; i++) {
        const t = i * dt
        if (t >= lead && active) {
          delta
            .subVectors(target, p)
            .normalize()
            .multiplyScalar(77 * dt)
          w.move(p, delta.x, delta.z)
          p.y = T.MathUtils.clamp(p.y + delta.y, -927, -21)
        }
        pursuit.update(cam, dt, true, t)
        assert(mesh.visible)
        if (pursuit.result.pass > 1) break
        const { head, nearest, scale, phase } = pursuit.result
        assert.equal(scale, 0.91)
        if (phase === 'evade') evaded = true
        if (active) {
          delta.subVectors(head, last)
          slow = Math.min(slow, delta.length() / dt)
          high = Math.max(high, delta.length() / dt)
          minDot = Math.min(minDot, delta.normalize().dot(mesh.getWorldDirection(dir)))
        }
        minHead = Math.min(minHead, nearest)
        last.copy(head)
        active = true
        if (nearest > 1430) continue
        let near = Infinity
        surface(mesh, (q, kind) => {
          const gap = q.distanceTo(p)
          if (gap < near) {
            near = gap
            point.copy(q)
          }
          if (gap < minSkin) {
            minSkin = gap
            bad = {
              x,
              y,
              z,
              t,
              lead,
              kind,
              p: p.toArray(),
              q: q.toArray(),
              phase,
            }
          }
        })
      }
      assert(
        evaded && mesh.visible && pursuit.result.pass > 1,
        JSON.stringify({ x, y, z, dt, lead, evaded }),
      )
      chased++
    }
}
assert(chased === 80 && minHead > 164 && minSkin > 36, JSON.stringify(bad))
assert(slow > 87 && high <= 343 && minDot > 0.98 && peakPush <= 5)
console.log(
  chased +
    ' pursuits, nearest eye station ' +
    Math.floor(minHead) +
    ' in, sampled skin clearance ' +
    Math.floor(minSkin) +
    ' in, speed ' +
    Math.floor(slow) +
    '–' +
    Math.ceil(high) +
    ' in/s, max heading error ' +
    ((Math.acos(minDot) * 180) / Math.PI).toFixed(2) +
    '°',
)

const shark = w.scene.getObjectByName('The witness')
let minGap = Infinity,
  views = 0
const cameras = [
  [0, 61, -429, 540, 50, -1220],
  [-760, 61, -1150, -760, 20, -2000],
  [-1340, 61, -1980, -1100, 20, -2300],
  [-820, 61, -3595, -370, 182, -4487],
  [-2430, 61, -4580, -1220, 120, -4870],
  [-1940, 61, -5500, 400, 20, -5480],
  [-1120, 61, -6580, -390, 60, -6450],
  [0, 61, -226, 290, -100, -264],
  [163, -244, -273, 353, -244, -273],
  [163, -72, -273, 353, -90, -273],
  [163, -506, -273, 353, -506, -273],
  [-825, -475, -3830, -825, -468, -4530],
  [-936, -93, -6202, -706, -225, -6600],
]
// These three stationary waits used to stay completely empty. Exercise
// the second approach too, when the animal returns on the opposite hand.
cameras.push(
  [-676.75, -133, -1125, -760, -133, -1310],
  [-1256.75, -133, -1125, -1340, -133, -1310],
  [-856, -133, -1524, -760, -133, -1310],
)
const fixed = cameras.length
// Surface swimmers need room for a full ascent and descent, including the tail.
cameras.push(
  [177, -5, -234, 177, -29, -700],
  [933, -5, -234, 933, -26, -700],
  [933, -5, -234, 1500, -26, -234],
  [177, -5, -234, 650, -26, -234],
  [-820, -5, -3764, -820, -15, -4700],
)
// Add swimmers away from the paths in both tanks. Reject positions in a
// pier or the dividing wall. Use --sweep for a wider deterministic sample.
let seed = 46774,
  closePasses = 0
function random() {
  seed = (seed * 1664525 + 1013904223) >>> 0
  return seed / 4294967296
}
for (let i = 0; i < (process.argv.includes('--sweep') ? 350 : 21); i++) {
  const z = -142 - random() * 7370,
    x = (random() - 0.5) * (z < -3200 ? 5080 : 3200)
  if (
    Math.abs(z + 3180) < 130 ||
    posts.some((post) => Math.hypot(post.x - x, post.z - z) < post.r + 55)
  )
    continue
  const y = -random() * 800 - 89
  cameras.push([
    x,
    y,
    z,
    x + random() * 500 - 250,
    y + random() * 200 - 100,
    z + random() * 500 - 250,
  ])
}
for (const [x, y, z, X, Y, Z] of cameras) {
  w.enter(cam)
  p.set(x, y, z)
  cam.lookAt(X, Y, Z)
  cam.updateMatrixWorld()
  w.update(cam, 0)
  w.controls.forward = 1
  let gap = Infinity,
    where,
    attentive = false,
    exposed = false,
    collision
  for (let i = 0; i < (y === -5 ? 120 : views < fixed ? 80 : 32) * 20; i++) {
    p.y = y
    w.update(cam, 0.05)
    assert(shark.visible)
    if (views >= fixed && y !== -5 && w.encounter.pass > 1) break
    if (i % 2) continue
    if (w.encounter.phase === 'watch') attentive = true
    if (w.visitor.z > 0.22) exposed = true
    const { head } = w.encounter
    const near = posts
      .concat(caps)
      .filter((post) => Math.abs(post.x - head.x) < 1550 && Math.abs(post.z - head.z) < 1550)
    surface(shark, (q, kind) => {
      for (const post of near) {
        if (q.y < post.bottom) continue
        const dx = q.x - post.x,
          dz = q.z - post.z
        if (Math.abs(dx) > post.r + 64 || Math.abs(dz) > post.r + 64) continue
        const g = Math.hypot(dx, dz) - post.r
        if (g < gap) {
          gap = g
          where = { post, xyz: q.toArray().map(Math.round), kind, t: i / 20 }
        }
      }
      if (q.y >= -10 && q.y <= 4)
        for (const tile of deck) {
          if (Math.abs(q.x - tile.x) <= tile.w && Math.abs(q.z - tile.z) <= tile.d)
            collision ??= { tile, kind, t: i / 20 }
        }
    })
  }
  const label = JSON.stringify({
    x,
    y,
    z,
    gap,
    where,
    attentive,
    exposed,
    collision,
  })
  assert(gap > 12, label)
  assert(!collision, label)
  if (y === 61 && z !== -226) assert(exposed, label)
  if (views < fixed && (y < 0 || z === -226)) assert(attentive, label)
  if (views >= fixed && attentive) closePasses++
  minGap = Math.min(minGap, gap)
  views++
}
assert(closePasses > (views - fixed) * 0.4)
console.log(
  views +
    ' encounters cleared the catwalks and piers, minimum post clearance ' +
    Math.floor(minGap) +
    ' inches.',
)

// Follow the serviced route in real time at both walking speeds. Check that
// the leading dorsal and audio trigger overlap the forward view in both halls.
for (const speed of [66, 129]) {
  const visible = [0, 0]
  const cues = [0, 0]
  const dt = 1 / 30
  w.enter(cam)
  w.controls = {}
  let left = false,
    previous = 0
  for (const [x, z] of [
    [0, -460],
    [-760, -460],
    [-760, -1310],
    [-1340, -1310],
    [-1340, -2200],
    [-820, -2200],
    [-820, -3560],
    [-1820, -3560],
    [-1820, -4340],
    [-2430, -4340],
    [-2430, -5410],
    [-1940, -5410],
    [-1940, -6300],
    [-1120, -6300],
    [-1120, -7140],
    [-570, -7140],
    [-570, -7360],
    [-209, -7360],
  ]) {
    cam.lookAt(x, 61, z)
    cam.updateMatrixWorld()
    const fwd = cam.getWorldDirection(V())
    const count = Math.ceil(Math.hypot(x - p.x, z - p.z) / (speed * dt))
    const dx = (x - p.x) / count,
      dz = (z - p.z) / count
    for (let i = 0; i < count; i++) {
      w.move(p, dx, dz)
      left = w.update(cam, dt)
      if (w.visitor.z > 0.22) {
        const tank = Number(p.z < -3200)
        if (previous <= 0.22) cues[tank]++
        if (
          delta
            .set(w.visitor.x - p.x, 0, w.visitor.y - p.z)
            .normalize()
            .dot(fwd) > 0.62
        )
          visible[tank] += dt
      }
      previous = w.visitor.z
    }
    assert(Math.hypot(x - p.x, z - p.z) < 0.01)
  }
  assert(left)
  console.log(
    speed +
      ' in/s, surface cues ' +
      cues.join('/') +
      ', in view ' +
      visible.map((v) => v.toFixed(1)).join('/') +
      's',
  )
  assert(cues.every((n) => n >= 2) && visible.every((s) => s > 1))
}
