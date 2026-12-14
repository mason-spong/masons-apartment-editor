import assert from 'node:assert/strict'
import { waveGrid, reserveBoundary } from '../src/reservoirWaves.js'

// Read the simulation itself, independently of illumination and post FX.
const boundaries = reserveBoundary([[0, -700, 60]])
assert(boundaries.solid(-420, -3180))
assert(!boundaries.solid(-818, -3180))
assert(boundaries.solid(2200, -685))
assert(!boundaries.solid(2200, -4530))
for (const hz of [24, 60, 120]) {
  const w = waveGrid(false, boundaries)
  function hit(x, z, side = 1) {
    w.push(x, z, 62, 4, 0.1, 0.62, 41 * side)
  }
  hit(-168, -696)
  hit(-818, -3024)
  hit(-435, -3024)
  let around = 0,
    inside = 0,
    passed = 0,
    blocked = 0,
    crest = 0,
    rebound = 0
  for (let i = 0; i < hz * 9; i++) {
    w.advance(1 / hz)
    const read = (x, z) => Math.abs(w.read(x, z))
    around = Math.max(around, read(120, -696))
    inside = Math.max(inside, read(-22, -680))
    passed = Math.max(passed, read(-818, -3312))
    if (i < hz * 6) blocked = Math.max(blocked, read(-435, -3312))
    crest = Math.max(crest, read(-435, -3110 + 16))
    if (i > 2 * hz) rebound = Math.max(rebound, read(-435, -3024))
  }
  console.log(hz, { around, inside, passed, blocked, crest, rebound })
  assert(inside === 0 && around > 0.003, 'no propagation through solid, but wrap around it')
  assert(passed > 0.007 && blocked < 0.0001, 'open sluice, closed wall')
  assert(crest > 0.18 && rebound > 0.03, 'wall return')
  for (let i = 0; i < hz * 20; i++) w.advance(1 / hz)
  assert(Math.abs(w.read(-435, -3024)) < 0.01)
}
const grid = waveGrid(true, boundaries)
grid.follow(600, -1260)
grid.push(606, -1254, 20, 3, 0.73, 1)
grid.push(566, -1254, 16, -2, 0, 1)
const a = grid.read(606, -1254),
  b = grid.read(566, -1254)
assert(a > 1 && b < 0)
for (const [x, z] of [
  [446, -1110],
  [560, -1400],
  [690, -1410],
  [528, -1300],
]) {
  grid.follow(x, z)
  assert.equal(grid.read(606, -1254), a)
  assert.equal(grid.read(566, -1254), b)
  assert(grid.upload())
}
grid.follow(-1200, -1744)
assert.equal(grid.read(-1200, -1744), 0)
assert(!grid.upload())
grid.follow(600, -1260)
assert.equal(grid.read(606, -1254), 0)
console.log('Pressure, suction and whole-cell re-centering passed')
