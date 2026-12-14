import assert from 'node:assert/strict'
import * as T from 'three'
import { abyss } from './obstacleCourse.mjs'
globalThis.document = {
  createElement: () => ({
    getContext() {
      return new Proxy({ canvas: this }, { get: (o, k) => o[k] ?? (() => ({ addColorStop() {} })) })
    },
  }),
}
const w = abyss(),
  camera = new T.PerspectiveCamera(),
  p = camera.position
const v = new T.Vector3(),
  g = new T.Vector3(),
  last = new T.Vector3()
const seconds = 120,
  rate = 30
// The camera cone is an opportunity to see the moving animal, not a
// pixel visibility guarantee. Occlusion and extinction belong to the
// rendered-frame review. Reuse the same two-minute intervals and
// camera headings when comparing before/after arrival times.
const shots = [
  ['deck', 0, 61, -226, 290, -100, -264],
  ['walk', 0, 61, -429, 540, 50, -1220],
  ['grand', -820, 61, -3595, -370, 182, -4487],
  ['ledge', -2430, 61, -4580, -1220, 120, -4870],
  ['hatch', -1120, 61, -6580, -390, 60, -6450],
  ['jamb', 163, -244, -273, 353, -244, -273],
  ['bowl', -825, -317, -3800, -825, -267, -4430],
  ['deep', -1284, -853, -4315, -1208, -514, -4945],
  ['abyss', -780, -524, -5800, -780, -480, -6600],
  ['float', -1495, -485, -5244, -1850, -465, -5226],
  ['guest', -844, -455, -4100, -844, -455, -4700],
  ['swim', -844, -455, -4100, -844, -455, -4700],
  ['charge', -844, -455, -4100, -844, -455, -4700],
]
const data = []
for (const [name, x, y, z, X, Y, Z] of shots) {
  w.enter(camera)
  p.set(x, y, z)
  camera.lookAt(X, Y, Z)
  camera.updateMatrixWorld()
  camera.getWorldDirection(g)
  w.update(camera, 0)
  const cuts = w.swimmerRig.cuts
  const s = {
    name,
    near: 0,
    front: 0,
    seen: 0,
    eye: 0,
    tail: 0,
    peak: 0,
    passes: [],
    mode: new Set(),
  }
  for (let i = 0; i < rate * seconds; i++) {
    let t = i / rate
    p.set(x, y, z)
    if (name === 'swim') p.z = z - 980 * (1 - Math.cos(t * 0.054))
    if (name === 'charge') p.z = z - 330 * (1 - Math.cos(t * 0.257))
    w.update(camera, 1 / rate)
    const e = w.encounter
    assert(e.phase !== 'quiet' && Number.isFinite(e.nearest))
    assert(e.kick >= 0 && e.kick <= 1)
    for (const value of Object.values(e.temperament)) assert(value >= 0 && value <= 1)
    if (!i) assert(e.temperament.familiarity < 0.01)
    let dist = Infinity,
      front = Infinity
    for (const q of cuts) {
      const d = v.subVectors(q, p).length()
      dist = Math.min(dist, d)
      if (v.dot(g) > d * 0.72) front = Math.min(front, d)
    }
    s.near += +(dist < 780) / rate
    s.front += +(front < 780) / rate
    s.seen += +(front < 1160) / rate
    s.eye += +(e.nearest < 580) / rate
    s.mode.add(e.gesture ?? e.mode)
    if (!s.passes[e.pass - 1])
      s.passes[e.pass - 1] = { pass: e.pass, t, closest: Infinity, maxY: -999, maxSpeed: 0 }
    const q = s.passes[e.pass - 1]
    if (q.closest > e.nearest) {
      q.closest = e.nearest
      q.at = t
      q.style = e.gesture ?? e.mode
    }
    const tail = cuts[7],
      velocity = v.subVectors(tail, last).multiplyScalar(rate)
    if (tail.y > q.maxY) {
      q.maxY = tail.y
      q.point = tail.toArray()
      q.crest = t
    }
    if (tail.y > -12) {
      s.tail += 1 / rate
      s.peak = Math.max(s.peak, velocity.length())
      if (velocity.length() > q.maxSpeed) {
        q.maxSpeed = velocity.length()
        q.flick = t
        q.where = tail.toArray()
      }
    }
    if (process.argv.includes('--tail') && e.pass === 1 && tail.y > -110 && i % 6 === 0)
      console.log(
        name,
        ...[
          t,
          ...tail.toArray(),
          ...velocity.toArray(),
          e.head.y,
          e.tangent.y,
          e.speed,
          e.kick ?? 0,
        ].map((x) => +x.toFixed(1)),
      )
    last.copy(tail)
  }
  s.mode = [...s.mode]
  s.state = { ...w.encounter.temperament }
  if (process.argv.includes('--detail'))
    console.log(JSON.stringify(s, (k, v) => (typeof v === 'number' ? +v.toFixed(2) : v)))
  data.push(s)
}

const byName = Object.fromEntries(data.map((s) => [s.name, s]))
const { deck, bowl, swim, charge, guest } = byName
assert(deck.passes[0].maxSpeed > 550 && deck.passes[0].maxY > 50)
assert(bowl.eye > 34 && bowl.front > 40 && bowl.near > 60)
assert(guest.state.familiarity > 0.65 && guest.state.caution < charge.state.caution)
assert(swim.mode.includes('shadow') && swim.near > 30)
assert(
  data.some((s) => s.mode.includes('double-back')) && data.some((s) => s.mode.includes('circle')),
)
console.log(
  'Stationary diver, seconds near the head and front-facing samples in 120 s',
  bowl.eye.toFixed(1),
  bowl.front.toFixed(1),
)
console.log(
  'First breach under the catwalk, blade peak speed',
  Math.round(deck.passes[0].maxSpeed),
  'in/s',
)
// Chase the snout and then the retreating shoulder. Even a short
// intercept should matter to the next encounter.
let contact = false
for (const wait of [0, 2.2, 3.8, 6.3]) {
  w.enter(camera)
  p.set(163, -244, -273)
  camera.lookAt(353, -244, -273)
  camera.updateMatrixWorld()
  w.update(camera, 0)
  let shock = 0,
    escape = 0,
    drop = 0,
    recoil = 0
  const e = w.encounter
  for (let i = 0; i < 30 * 10; i++) {
    if (i / 30 <= wait) p.set(163, -244, -273)
    else {
      v.subVectors(wait > 5 ? w.swimmerRig.cuts[2] : e.head, p)
        .normalize()
        .multiplyScalar(77 / 30)
      w.move(p, v.x, v.z)
      p.y = T.MathUtils.clamp(p.y + v.y, -923, -24)
    }
    w.update(camera, 1 / 30)
    if (e.mode === 'evade') {
      shock = Math.max(shock, e.temperament.agitation)
      escape = Math.max(escape, e.speed)
      drop = Math.min(drop, e.tangent.y)
      recoil = Math.max(recoil, e.kick)
    }
  }
  if (process.argv.includes('--detail')) console.log('intercept', wait, shock, escape, drop, recoil)
  assert(shock > 0.6 && escape > 235 && drop < -0.43)
  if (shock > 0.95 && recoil > 0.75) contact = true
}
assert(contact)
console.log('Intercept response, fast powered dive and tail loading confirmed')
