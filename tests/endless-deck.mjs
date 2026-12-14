import assert from 'node:assert/strict'
import { Euler, Vector3 } from 'three'
import { endlessDeck } from '../src/endlessDeck.js'
import { landing, overDeck, segments, walkable } from '../src/endlessRoute.js'
import { motion } from '../src/liminalMotion.js'

const near = (a, b) => assert(Math.abs(a - b) < 0.00001, a + ' != ' + b)
const edge = (d) => {
  const t = Math.min(1, Math.max(0, (d - 8448) / 1920))
  return 28 - 6 * t * t * (3 - 2 * t)
}
const units = {}
const noop = () => {}
let profiles = 0,
  floats = 0,
  bars = 0
// Inspect the actual vertices after applying the production instance rotation.
const deck = endlessDeck({
  landing,
  segments,
  units,
  halo: noop,
  pool: noop,
  tube: noop,
  rng: () => 0.5,
  put(shape, x, y, z, w, h, depth, color, id, rx, ry, rz) {
    if (units[shape]) {
      profiles++
      const positions = units[shape].attributes.position
      const stations = new Set()
      const rotation = new Euler(rx, ry, rz, 'YXZ')
      const vertex = new Vector3()
      for (let i = 0; i < positions.count; i++) {
        vertex.fromBufferAttribute(positions, i).applyEuler(rotation)
        const d = -z - vertex.z
        stations.add(d)
        const offset = edge(d) - Math.abs(vertex.x + x)
        if (id === 3) near(offset, 4.5)
        else if (y === -0.44) near(Math.min(Math.abs(offset), Math.abs(offset - 4.5)), 0)
        else assert(offset > 0 && offset < 5)
      }
      assert(stations.size >= 41 && stations.has(8448) && stations.has(10368))
    }
    if (shape === 'cyl' && h === 107 && -z > 8448 && -z < 10368) {
      floats++
      for (const end of [-53.5, 53.5])
        near(Math.abs(x + end * Math.sin(ry)), edge(-z - end * Math.cos(ry)) - 10)
    }
  },
  box(x, y, z, width) {
    if (y === 0.095 && -z >= 8448 && -z <= 10368) {
      bars++
      near(width, 2 * edge(-z) - 9.96)
    }
  },
})
for (const _ of deck) {
}
assert.equal(profiles, 9)
assert.equal(bars, 41)
assert.equal(floats, 16)

// One inch of footing tolerance is preserved even where the old shelves ended.
const body = motion({ ground: () => -1e6 })
const world = {}
body.bind(world)
walkable(body)
for (let d = 8400; d <= 10416; d += 3) {
  for (const delta of [-0.01, 0.01]) {
    const x = edge(d) + delta
    assert.equal(overDeck(x, -d), delta < 0)
    assert.equal(overDeck(-x, -d), delta < 0)
    assert.equal(overDeck(x + 360, -d - 360, 360), delta < 0)
    body.update({ position: { x: x + 1, y: 61, z: -d } }, 0)
    assert.equal(world.grounded && world.footHeight === 0, delta < 0)
  }
}
console.log('Continuous deck profiles, couplings, floats and footing passed')
