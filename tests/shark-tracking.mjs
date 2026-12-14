// Isolate the production rig from route planning to test both eyes and
// the lag between acquiring a diver and turning the head toward them.
import * as T from 'three'
import { spine } from '../src/sharkSpine.js'
import { vertebrae } from '../src/abyssAnatomy.js'
import assert from 'node:assert/strict'
const vector = () => new T.Vector3()
const deg = 180 / Math.PI
function trial(hz, side) {
  const mesh = new T.Object3D()
  mesh.visible = false
  const uniforms = Object.fromEntries(
    ['effort', 'cycle', 'breath', 'opening', 'scull'].map((k) => [k, { value: 0 }]),
  )
  uniforms.attending = { value: vector() }
  uniforms.steering = { value: vector() }
  const joints = Array.from({ length: vertebrae }, () => new T.Matrix4())
  uniforms.backbone = { value: joints }
  const rig = spine(mesh, uniforms)
  const head = vector(),
    rotation = new T.Quaternion(),
    target = new T.Vector3(0, 0, 300)
  const route = { tangent: new T.Vector3(0, 0, 1), pass: 1, mode: 'inspect', speed: 92 }
  const dir = vector(),
    gaze = vector()
  const result = { hz, side }
  let previous = 0
  const advance = () => {
    rig.pose(
      head,
      rotation,
      1,
      target,
      T.MathUtils.smoothstep(route.speed, 80, 286),
      1,
      0,
      1 / hz,
      0,
      null,
      route,
    )
    dir.setFromMatrixColumn(joints[0], 2)
    gaze
      .copy(uniforms.attending.value)
      .applyQuaternion(new T.Quaternion().setFromRotationMatrix(joints[0]))
    const velocity = (uniforms.cycle.value - previous) * hz
    previous = uniforms.cycle.value
    return velocity
  }
  for (let i = 0; i < 2 * hz; i++) advance()
  target.set(side * 300, 45, 70)
  for (let i = 0; i < hz / 10; i++) advance()
  result.eyeDelayError = gaze.angleTo(target) * deg
  result.skullDelayError = dir.angleTo(target) * deg
  for (let i = 0; i < 2 * hz; i++) result.cruiseRate = advance()
  result.headYaw = Math.atan2(dir.x, dir.z) * deg
  result.roll = uniforms.steering.value.x * deg
  result.coasting = uniforms.steering.value.z
  result.eyeError = gaze.angleTo(target) * deg
  route.mode = 'evade'
  route.speed = 330
  result.peakRate = 0
  for (let i = 0; i < hz; i++) result.peakRate = Math.max(result.peakRate, advance())
  assert(result.eyeDelayError < 20 && result.skullDelayError > 60)
  assert(result.headYaw * side > 3 && result.headYaw * side < 6)
  assert(result.roll * side > 4)
  assert(result.coasting > 0.9 && uniforms.steering.value.z < 0.05)
  assert(result.eyeError < 0.05)
  assert(result.peakRate > 3 * result.cruiseRate)
  console.log(JSON.stringify(result, (k, v) => (typeof v === 'number' ? +v.toFixed(3) : v)))
}
for (const hz of [30, 60, 120]) for (const side of [-1, 1]) trial(hz, side)
