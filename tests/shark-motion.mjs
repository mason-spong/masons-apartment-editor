// Inspect the pose issued to the production shader. Navigation successes
// alone cannot detect a stalled head or a rigid body sliding sideways.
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
  c = new T.PerspectiveCamera(),
  skin = w.scene.getObjectByName('The witness')
const b = skin.material.uniforms.backbone.value
const vec = () => new T.Vector3(),
  toDegrees = 180 / Math.PI
const prev = vec(),
  last = vec(),
  v = vec(),
  fwd = vec(),
  joint = vec(),
  next = vec(),
  tmp = vec()
const percentile = (xs, q = 1) =>
  +xs.sort((a, b) => a - b)[Math.floor((xs.length - 1) * q)].toFixed(3)
function sample(label, x, y, z, X, Y, Z, seconds, hz) {
  w.enter(c)
  c.position.set(x, y, z)
  c.lookAt(X, Y, Z)
  c.updateMatrixWorld()
  w.update(c, 0)
  w.controls.forward = 1
  const speeds = [],
    slips = [],
    turn = [],
    bend = [],
    strain = [],
    fin = [],
    rates = []
  const passes = new Set()
  const modes = new Set()
  let visible = false,
    time = 0,
    closest = Infinity,
    miss = 0,
    at = 0,
    age = 0
  const dt = 1 / hz
  for (let i = 0; i < hz * seconds; i++) {
    c.position.set(x, y, z)
    w.update(c, dt)
    time += dt
    assert(skin.visible, label + ' lost physical rig')
    if (w.encounter.nearest < 470) {
      passes.add(w.encounter.pass)
      modes.add(w.encounter.mode)
    }

    const scale = skin.scale.x
    const p = skin.position
    fwd.setFromMatrixColumn(b[0], 2).applyQuaternion(skin.quaternion)
    closest = Math.min(closest, c.position.distanceTo(p))
    if (visible) {
      const observed = prev.distanceTo(p) * hz
      assert(observed > 65 && observed < 370, label + ' stalled or jumped at ' + time)
    }
    if (visible && c.position.distanceTo(p) < 1600) {
      v.subVectors(p, prev)
      speeds.push(v.length() * hz)
      const slip = fwd.angleTo(v) * toDegrees
      slips.push(slip)
      if (slip > miss) {
        miss = slip
        at = time
      }
      turn.push(fwd.angleTo(last) * toDegrees * hz)
    }
    prev.copy(p)
    last.copy(fwd)
    visible = true
    if (c.position.distanceTo(p) < 1200) {
      for (let k = 0; k < b.length; k++) {
        joint.set(0, 0, -33 * k).applyMatrix4(b[k])
        if (k) {
          strain.push(Math.abs(next.distanceTo(joint) / 33 - 1))
          tmp.setFromMatrixColumn(b[k - 1], 2)
          bend.push(tmp.angleTo(v.setFromMatrixColumn(b[k], 2)) * toDegrees)
        }
        next.copy(joint)
      }
      fin.push(joint.x * scale)
      rates.push(skin.material.uniforms.opening.value)
      age += dt
    }
  }
  assert(speeds.length && fin.length, label + ' never approached')
  const stats = {
    label,
    passes: Array.from(passes),
    modes: Array.from(modes),
    hz,
    near: +age.toFixed(2),
    minHead: Math.round(closest),
    minSpeed: percentile(speeds, 0),
    medianSpeed: percentile(speeds, 0.5),
    maxSpeed: percentile(speeds),
    maxYaw: percentile(turn),
    p95Slip: percentile(slips, 0.95),
    maxSlip: percentile(slips),
    maxSlipAt: +at.toFixed(2),
    tailTravel: Math.round(percentile(fin) - percentile(fin, 0)),
    maxJointAngle: percentile(bend),
    lengthError: percentile(strain),
    jawRad: percentile(rates),
  }
  console.log(JSON.stringify(stats))
  if (label === 'return') {
    assert(passes.size >= 3 && modes.has('feint') && modes.has('inspect'), 'missed return')
  }
  assert(stats.minSpeed > 70, 'stalled head')
  assert(stats.maxSpeed < 370, 'speed discontinuity')
  assert(stats.maxYaw < 80, 'snap turn')
  assert(stats.maxJointAngle < 18, 'local spine fold')
  assert(stats.tailTravel > 90, 'stationary tail')
  assert(stats.maxSlip < 8, 'head slipping sideways')
  assert(stats.lengthError < 0.02, 'compressed segment')
  assert(stats.jawRad <= 0.14, 'jaw stroke')
}
for (const hz of [30, 60]) {
  sample('return', -825, -317, -3800, -825, -267, -4430, 80, hz)
  sample('catwalk', 0, 61, -226, 290, -100, -264, 22, hz)
  sample('swimmer', 163, -244, -273, 353, -244, -273, 20, hz)
  sample('surface', -820, -5.5, -3595, -273, 97, -4597, 22, hz)
}
