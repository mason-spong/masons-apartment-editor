import * as T from 'three'
import { createSplash } from '../src/sharkSplash.js'
import assert from 'node:assert/strict'
function run(hz, side, kind) {
  const scene = new T.Scene()
  const time = { value: 0 }
  const water = {
    material: { uniforms: { time, immersion: { value: 0 }, grain: { value: null } } },
  }
  const animal = { visible: true, cuts: Array.from({ length: 8 }, () => new T.Vector3(0, -12, 0)) }
  const returns = []
  const spray = createSplash(scene, water, animal, (x, z, p, r) =>
    returns.push([x, z, p, r, time.value]),
  )
  const drops = scene.getObjectByName('Spindrift · drops')
  const sheets = scene.getObjectByName('Spindrift · sheets')
  const air = scene.getObjectByName('Air entrained in wake')
  const energy = kind === 'tail' ? 1.38 : kind === 'fin' ? 0.19 : 0.33
  const dt = 1 / hz
  const e = {
    kind,
    x: 0,
    y: -12,
    z: 0,
    nx: 0,
    nz: side,
    vx: 100,
    vy: kind === 'tail' ? 220 : 15,
    vz: side * 118,
    side,
    impact: kind === 'tail',
    dt,
    energy,
  }
  let peak = 0,
    points = 0,
    used = 0,
    charged = 0
  for (let i = 0; i < 7 * hz; i++) {
    time.value = i / hz
    if (i === 0 || (kind !== 'tail' && i < hz)) spray.emit(e)
    spray.update(dt)
    if (drops.visible) {
      points = Math.max(points, drops.geometry.instanceCount)
      used++
      const p = drops.geometry.attributes.centerSize
      for (let j = 0; j < drops.geometry.instanceCount; j++) {
        if (p.getW(j) < 0) continue
        const y = p.getY(j)
        assert(Number.isFinite(y))
        peak = Math.max(peak, y + 12)
      }
    }
    if (sheets.visible) charged++
    if (i === Math.floor(hz * 0.5)) assert(air.visible)
  }
  assert.equal(scene.children.filter((m) => m.visible).length, 0)
  if (kind === 'tail') {
    assert(charged > 0)
    assert(returns.length > 10)
    assert(peak < 76 && peak > 16)
    assert(
      returns.every(
        ([x, z, p, r, t]) =>
          Number.isFinite(x + z + p + r + t) && p > 0 && p <= 1 && r > 0 && t > 0,
      ),
    )
    assert(returns.filter(([x, z]) => z * side > 0).length > returns.length * 0.7)
  }
  spray.reset()
  spray.update(0)
  assert.equal(scene.children.filter((m) => m.visible).length, 0)
  console.log({
    hz,
    side,
    kind,
    peak: +peak.toFixed(1),
    points,
    life: +(used * dt).toFixed(2),
    sheets: +(charged * dt).toFixed(2),
    lands: returns.length,
  })
}
for (const hz of [30, 60, 120]) {
  run(hz, 1, 'tail')
  run(hz, -1, 'tail')
  run(hz, 1, 'fin')
  run(hz, 1, 'body')
}
