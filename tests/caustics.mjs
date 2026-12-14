import assert from 'node:assert/strict'
import { lightPool } from '../src/liminalCaustics.js'
const job = lightPool()
let result = job.next(),
  yields = 0
while (!result.done) {
  yields++
  result = job.next()
}
const { data, width, height, depth } = result.value.image
const size = width * height
assert.equal(depth, yields)
assert.equal(data.length, size * depth)
const frames = []
for (let j = 0; j < depth; j++) {
  let sum = 0,
    bright = 0,
    diff = 0
  for (let k = 0; k < size; k++) {
    const v = data[j * size + k]
    sum += v
    if (v > 120) bright++
    diff += Math.abs(v - data[((j + 1) % depth) * size + k])
  }
  frames.push({ mean: sum / size, high: bright / size, change: diff / size })
}
const avg = frames.reduce((n, f) => n + f.change, 0) / depth
for (const { mean, high, change } of frames) {
  assert(mean > 12 && mean < 42 && high > 0.002 && high < 0.13, 'density outside expected range')
  assert(
    change > avg * 0.6 && change < avg * 1.46 && change > 1,
    'frozen frame or jump including wrap',
  )
}
console.log(
  'Refracted light passes ' +
    depth +
    ' slices including loop. Mean adjacent change ' +
    avg.toFixed(2) +
    '/255, wrap ' +
    frames.at(-1).change.toFixed(2) +
    '/255.',
)
