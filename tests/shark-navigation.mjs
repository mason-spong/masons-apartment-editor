// Long visits. The visitor follows actual swimming inputs in the rendered
// world. Look at the physical stations even when they are optically black.
import assert from 'node:assert/strict'
import * as T from 'three'
import { abyss } from './obstacleCourse.mjs'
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
const w = abyss(),
  c = new T.PerspectiveCamera()
const mesh = w.scene.getObjectByName('The witness'),
  joints = mesh.material.uniforms.backbone.value
const p = c.position,
  V = () => new T.Vector3(),
  last = V(),
  tail = V(),
  lastTail = V(),
  dir = V(),
  old = V()
const degrees = 180 / Math.PI
function visit(name, pose, rate, travel) {
  w.enter(c)
  p.set(...pose.slice(0, 3))
  c.lookAt(...pose.slice(3))
  c.updateMatrixWorld()
  w.controls = { forward: 1, reduced: true }
  w.update(c, 0)
  let closest = Infinity,
    fast = 0,
    slow = Infinity,
    turn = 0,
    maxCaudal = 0,
    minSkin = Infinity,
    dark = 0,
    peakFeint = 0,
    slowPass = Infinity,
    peakHeading = 0,
    previous = 0,
    first = Infinity,
    peakPlayer = 0
  const passes = [],
    dt = 1 / rate,
    modes = new Set()
  for (let i = 0; i < rate * 115; i++) {
    const t = i * dt,
      prevX = p.x,
      prevZ = p.z
    if (travel) travel(t, dt)
    else p.copy({ x: pose[0], y: pose[1], z: pose[2] })
    w.update(c, dt)
    const { speed, head, pass, nearest, mode, phase, tangent } = w.encounter
    assert(mesh.visible && phase !== 'quiet')
    if (!passes[pass]) passes[pass] = { start: Math.round(t * 10) / 10, nearest: Infinity }
    modes.add(mode)
    const q = passes[pass]
    if (q.nearest > nearest) {
      q.nearest = nearest
      q.t = t
      q.mode = mode
    }
    peakPlayer = Math.max(peakPlayer, Math.hypot(p.x - prevX, p.z - prevZ) / dt)
    if (nearest < 710) {
      if (mode === 'feint') {
        peakFeint = Math.max(peakFeint, speed)
        peakHeading = Math.max(peakHeading, dir.subVectors(p, head).normalize().dot(tangent))
      }
      if (mode === 'inspect') slowPass = Math.min(slowPass, speed)
      first = Math.min(first, t)
    }
    if (head.y < -1812) dark += dt
    closest = Math.min(closest, nearest)
    tail.set(0, 0, -990).applyMatrix4(joints.at(-1)).applyMatrix4(mesh.matrixWorld)
    if (i) {
      const forward = last.distanceTo(head) / dt
      fast = Math.max(fast, forward)
      slow = Math.min(slow, forward)
      turn = Math.max(turn, (old.angleTo(tangent) * degrees) / dt)
      maxCaudal = Math.max(maxCaudal, tail.distanceTo(lastTail) / dt)
      assert(pass === previous || pass === previous + 1)
    }
    for (let k = 0; k < joints.length; k += 2) {
      const station = k * 33
      const radius = station < 460 ? 92 : station < 620 ? 61 : 28
      dir.set(0, 0, -station).applyMatrix4(joints[k]).applyMatrix4(mesh.matrixWorld)
      minSkin = Math.min(minSkin, dir.distanceTo(p) - radius * 0.91)
    }
    last.copy(head)
    old.copy(tangent)
    lastTail.copy(tail)
    previous = pass
  }
  const summary = {
    name,
    rate,
    passes,
    peakPlayer,
    closest,
    first,
    minSkin,
    peakFeint,
    slowPass,
    peakHeading,
    slow,
    fast,
    turn,
    maxCaudal,
    dark,
    modes: [...modes],
  }
  const detail = JSON.stringify(summary, (k, v) => (typeof v === 'number' ? +v.toFixed(2) : v))
  assert(previous >= 4 && dark > 15 && modes.has('transit'), detail)
  assert(slow >= 82 && fast <= 343 && turn < 112, detail)
  assert(maxCaudal < 990 && minSkin > 60 && closest > 194, detail)
  assert(passes.filter((q) => q.nearest < 650).length >= 2, detail)
  if (name === 'rest' || name === 'late') {
    assert(peakHeading > 0.88 && peakFeint > 286 && slowPass < 118, detail)
    assert(passes[2].mode === 'feint' && passes[3].mode === 'inspect', detail)
    if (name === 'late') assert(passes[2].start < 21 && passes[2].t > 30, detail)
  } else assert(modes.has('evade') && peakPlayer > 58, detail)
  if (process.argv.includes('--detail')) console.log(detail)
  else
    console.log(
      name,
      rate + ' Hz',
      previous +
        ' passes, closest ' +
        Math.round(closest) +
        ' in, peak turn ' +
        Math.round(turn) +
        '°/s',
    )
}
for (const rate of [24, 60]) {
  visit('late', [-820, 61, -3590, -825, -12, -4430], rate, (t, dt) => {
    w.controls = { forward: 1, fast: true, crouch: t > 22 && t < 30 }
    if (t > 21 && t < 25) w.move(p, 0, -60 * dt)
  })
  visit('rest', [-825, -475, -3800, -825, -425, -4430], rate)
  visit('wade', [0, 61, -226, 290, -100, -264], rate, (t, dt) => {
    w.controls = {
      fast: true,
      forward: 1,
      crouch: (t > 3 && t < 11) || (t > 56 && t < 65),
      jump: t > 38 && t < 41,
    }
    w.move(
      p,
      (t > 2 && t < 4.3 ? 77 : t > 13 ? 38 * Math.cos(t * 0.215) : 0) * dt,
      (t > 7 ? -30 : 0) * dt,
    )
  })
  visit('swim', [-1080, -458, -3920, -940, -458, -4500], rate, (t, dt) => {
    w.controls = {
      forward: 1,
      fast: true,
      crouch: (t > 7 && t < 10) || (t > 61 && t < 65),
      jump: t > 48 && t < 50,
    }
    w.move(p, dt * 69 * Math.cos(t * 0.123), dt * 42 * Math.sin(t * 0.145 - 1.99))
  })
}
