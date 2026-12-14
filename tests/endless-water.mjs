import assert from 'node:assert/strict'
import * as T from 'three'
import { createWake } from '../src/abyssWake.js'
import { waveGrid } from '../src/reservoirWaves.js'
import { landing } from '../src/endlessRoute.js'

// Sweep both lattices past the extent of the former fixed tank. World-cell
// amplitudes must survive scrolling and upload at the same world positions.
for (const fine of [false, true]) {
  const size = fine ? 4 : 16
  const field = waveGrid(fine, { posts: [], scroll: true, solid: () => false })
  const stride = fine ? 96 : 1040
  let patches = 0
  for (let z = 0; z >= -landing - 9600; z -= stride) {
    const x = Math.round(Math.sin(z * 0.0006) * 408) + 8
    field.follow(x, z)
    field.push(x, z, 66, 3.8, 0.15, 0.96)
    field.advance(1 / 60)
    const height = field.read(x, z)
    assert.ok(height > 1)
    field.follow(x + stride, z - stride)
    assert.equal(field.read(x, z), height)
    assert.ok(field.upload())
    const u = Math.floor((x - field.box.x) / size)
    const v = Math.floor((z - field.box.y) / size)
    const { width, data } = field.field.image
    assert.ok(Math.abs((data[4 * (v * width + u) + 3] - 128) / 8 - height) <= 0.063)
    patches++
  }
  field.follow(11680, 520)
  assert.equal(field.upload(), false)
  console.log(fine ? 'Capillaries' : 'Swells', patches, 'world-space translations passed')
}

// Sweep just the dorsal through open water, clear of the pontoon line.
// Read the uploaded heights on both sides even after the cut disappears.
for (const hz of [24, 60, 120]) {
  const uniforms = {
    time: {},
    immersion: { value: 0 },
    grain: {},
    closePass: { value: new T.Vector4() },
    contactBox: {},
    contactField: {},
    wakeBusy: {},
    detailBox: {},
    detailField: {},
    detailBusy: {},
  }
  const cuts = [395, 235, 65, 152, 0, -28, -385, -595].map(
    (z) => new T.Vector3(1208, -280, -2008 + z),
  )
  const rig = { visible: true, speed: 180, cuts }
  const wake = createWake(new T.Scene(), { material: { uniforms } }, rig)
  const state = { phase: 'inspect', scale: 1, head: cuts[0], nearest: 500 }
  const probes = [-480, -240, 240, 480].map((offset) => ({
    offset,
    high: 0,
    low: 0,
    arrival: 0,
    late: 0,
  }))
  const { width, data } = uniforms.contactField.value.image
  const box = uniforms.contactBox.value
  for (let i = 0; i <= hz * 13; i++) {
    const t = i / hz
    uniforms.time.value = t
    if (i) for (const cut of cuts) cut.z += rig.speed / hz
    cuts[4].y = -12 + 75 - 140 * Math.abs(t - 1)
    if (t > 2) rig.visible = false
    wake.update(1 / hz, state)
    for (const p of probes) {
      const x = Math.floor((1208 + p.offset - box.x) / 16),
        z = Math.floor((-1828 - box.y) / 16)
      const h = uniforms.wakeBusy.value ? (data[(z * width + x) * 4 + 3] - 128) / 8 : 0
      p.high = Math.max(p.high, h)
      if (p.high > 1) p.low = Math.min(p.low, h)
      if (!p.arrival && Math.abs(h) > 0.25) p.arrival = t
      if (t > 11) p.late = Math.max(p.late, Math.abs(h))
    }
  }
  for (const p of probes) {
    const far = Math.abs(p.offset) === 480
    assert.ok(p.high > (far ? 1 : 2), 'wake reaches both sides of the track')
    assert.ok(
      Math.abs(p.arrival - (far ? 3.75 : 1.7)) < 0.25,
      'crest travels out from the moving blade',
    )
    if (!far) assert.ok(p.low < -0.25, 'a trough follows the crest')
    assert.ok(p.late <= 0.25, 'the abandoned wake decays')
  }
  wake.reset()
  assert.equal(uniforms.wakeBusy.value, 0)
  console.log(
    hz,
    'Hz dorsal pass, crest heights in inches',
    probes.map((p) => p.high),
  )
}
