import assert from 'node:assert/strict'
import { levelAt } from '../src/reservoirShore.js'
import { segments } from '../src/endlessRoute.js'
import { relayTimes, emergency } from '../src/reservoirPower.js'

const [toe, wade] = segments.filter((s) => s.y0 === -12 || s.y1 === -12)
const tread = (d) => {
  const { a, b, y0, y1 } = d < toe.b ? toe : wade
  return y0 + ((d - a) * (y1 - y0)) / (b - a)
}
// Sample the actual lattice, including the vertices outside the channels.
// Each transverse position must have exactly one moving wet/dry boundary.
let min = Infinity,
  max = -Infinity,
  count = 0
for (let x = -24; x <= 24; x += 8) {
  for (let tick = 0; tick < 2400; tick++) {
    const t = tick / 12
    let wet = false
    for (let d = toe.a; d <= wade.b; d += 8) {
      const depth = levelAt(x, -d, t) - tread(d)
      if (depth >= 0 && !wet) {
        min = Math.min(min, d)
        max = Math.max(max, d)
        wet = true
      }
      if (wet && depth < 0) assert.fail(`dry gap at ${x}, ${d} after ${t}s`)
    }
    assert.ok(wet)
    count++
  }
}
assert.ok(max - min > 130)
assert.ok(min > toe.a && max < wade.b)
assert.equal(relayTimes.at(-1), 5.2)
assert.ok(relayTimes.every((t, i) => !i || t > relayTimes[i - 1]))
let lights = 0
for (let row = -20; row <= 55; row++)
  for (let col = -20; col <= 20; col++) if (emergency(col, row)) lights++
assert.equal(lights, 7)
console.log(
  count,
  'continuous flood profiles, travel',
  max - min,
  'inches,',
  lights,
  'emergency fixtures',
)
