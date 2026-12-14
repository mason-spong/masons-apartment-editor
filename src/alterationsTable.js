import * as T from 'three'
import { cord, fabric, skin } from './alterationsShapes.js'
import { press } from './alterationsPrint.js'

const { PI: pi, sin, cos, exp } = Math
const iron = 0x382c28,
  brass = 0xb69761,
  thread = 0x90221e
const ridge = (t, w = 1) => exp(-((t / w) ** 2))
const ramp = (t) => Math.min(1, Math.max(0, t))
// Round the spine of a pressed fold while keeping the flanks almost
// straight. Loose cotton creases more sharply than it bulges.
const crease = (t, w) => exp(0.12 - Math.hypot(t / w, 0.12))
// Arc-length curve around a table edge. Use a separate radius for every
// gathered pleat, then let each hanging length fall straight down.
function roll(t, lip, r) {
  const bend = Math.max(0, (t - lip) / r)
  const a = Math.min(pi / 2, bend)
  return [Math.min(lip, t) + r * sin(a), r * (1 - cos(a) + bend - a), sin(a)]
}
function hems(api, x, z, name, cloth, cols, rows, tint) {
  api.custom(name, fabric(cols, rows, cloth))
  api.fitting(name, x, 0, z, 1, 1, 1, tint, 22)
  for (const e of [0, 0.012]) {
    const points = []
    function add(i, j) {
      const [a, y, b] = cloth(e + ((1 - 2 * e) * i) / cols, e * 2 + ((1 - 4 * e) * j) / rows)
      points.push([x + a, y, z + b])
    }
    for (let i = 0; i < cols; i++) add(i, 0)
    for (let j = 0; j < rows; j++) add(cols, j)
    for (let i = cols; i > 0; i--) add(i, rows)
    for (let j = rows; j >= 0; j--) add(0, j)
    cord(api, points, e ? 0.044 : 0.119, e ? 0xc2a375 : 0xe8d0ad, 22, points.length)
  }
}
function muslin(api, x, z) {
  // A short strip pinned by the broadcloth. The tuck at its left edge
  // follows the grain over the board, opening up again near the hem.
  const bias = (u, v) => {
    const b = 2 + v * (31 + 7.6 * u + 1.42 * sin(7.6 * u) + 0.36 * cos(17 * u))
    const d = ramp((b - 17) / 22)
    const gather = ramp((b - 14.63) / 2.96)
    const a = 6.5 + 18 * u + 1.2 * sin(4.8 * v) - 1.5 * d + 0.67 * v * cos(9.2 * u)
    const t = 18 * u + 0.2 * sin(4 * v) - 1.64 * d - 1.82 * (1 - gather)
    const p = crease(t - 2.86 + 0.27 * d, 1.18 + d * 0.67)
    const q = crease(t - 6.73 - 0.37 * d, 0.74 + d * 0.61)
    const r = crease(t - 14.31 + 0.48 * d, 1.12 + d * 0.62)
    const fold = 3.2 * p + 1.93 * q + 2.49 * r + 1.01 * ridge(t - 10, 0.92)
    const [tz, drop, hang] = roll(b + 0.41 * d * fold, 17.59, 0.86 + fold)
    return [
      a - gather * (1.22 * p - 0.82 * q + 1.24 * r) - d * (2.85 * u + 0.47 * sin(13 * u)),
      34.17 + gather * (1 - hang) * fold * 0.91 - drop,
      tz + d * (2.06 * p + 0.95 * q + 0.68 * r + 0.61 * sin(11 * u + 2 * v)),
    ]
  }
  hems(api, x, z, 'bias', bias, 66, 68, 0xf2dcba)
  const lower = (u, v) => {
    const a = 28 + u * (39 + 2.47 * cos(3.6 * v) + 1.08 * sin(16 * v))
    const [tx, drop, hang] = roll(a, 37.83, 0.83 + 0.21 * sin(v * 11.48 + u))
    const ripple = (0.22 + 0.31 * u) * cos(18.9 * v - 1.6 * u)
    return [tx + hang * ripple, 34.159 - drop, -12 + v * 15 + hang * 0.9 * sin(u * 5)]
  }
  hems(api, x, z, 'selvage', lower, 49, 36, 0xdabc8f)
  const sheet = (u, v) => {
    const a = -31 + u * (90 + 4.8 * sin(4.7 * v) + 3.31 * v) + 1.47 * cos(v * 9.1)
    const b =
      -15 +
      sin(0.21 * a) +
      v * (21.75 + 2.3 * sin(0.15 * a) + 5.27 * Math.tanh(0.11 * (a - 3))) +
      1.01 * sin(v * 4.68 + a * 0.19)
    // Several pulls instead of one central peak. The heaviest ridges
    // meet at an angle, each pushing cotton over the next valley.
    const throat = b + 0.31 * a - 5.1 + 0.92 * sin(0.21 * a)
    const elbow = b - 0.35 * a + 4.31 + 1.26 * cos(a * 0.26)
    const pull = b + 0.09 * a + 3.21 + 0.9 * sin(0.19 * a)
    const crush =
      0.147 * (1 + cos(0.47 * a + 1.02 * b + 0.74 * sin(0.64 * a))) ** 2 * ridge(b + 2, 10) +
      0.65 * ridge(b - 0.58 * a + 4.2 + 0.43 * sin(0.69 * a), 0.56) * ridge(a - 3, 8) +
      0.73 * ridge(b + 0.07 * a + 0.086 * a * a - 1.84, 1.03) * ridge(a + 5, 10) +
      0.056 * (1 + cos(0.83 * a + 1.56 * b + 1.93 * sin(0.42 * a))) ** 2 * ridge(a - 12, 19)
    const pinch = crease(throat, 1.36) * ridge(a - 13, 10)
    const tuck = crease(b + 1.34 * a - 23.6 + 0.47 * sin(0.68 * b), 1.46) * ridge(b - 6, 5.5)
    const buckle = crease(elbow, 1.92) * ridge(a + 6, 14)
    // The uncut corner has been pushed back across the pile. The edge
    // curls inward as the crease fades into little compression wrinkles.
    const curl = ridge(u, 0.038) * ridge(v - 0.62, 0.17)
    const dart = crease(b + 0.83 * a - 27.6, 1.28) * ridge(a - 24, 10)
    const flare = crease(b + 0.37 * a + 15.21, 1.08) * ridge(a + 16, 10)
    const lift =
      2.88 * pinch +
      3.29 * tuck +
      2.81 * buckle +
      1.87 * dart +
      2.03 * flare +
      1.4 * crease(throat + 3.32, 1.07) * ridge(a - 16, 11) +
      1.19 * crease(elbow - 3.33, 0.91) * ridge(a + 4, 13) +
      (1.92 * crease(pull, 1.39) + 0.78 * crease(pull + 3, 0.79)) * ridge(a - 26, 14) +
      1.98 * crease(b - 0.53 * a - 5.14, 1.29) * ridge(a + 19, 9) +
      1.32 * crease(b + 0.29 * a + 8.1, 0.92) * ridge(a + 22, 9) +
      1.12 * crush
    // Gather the last few inches before the turn. Carry each rib over
    // the edge as a distinct bend, then let the valleys hang vertically.
    const d = ramp((a - 38) / 25)
    const t = b + 0.51 * sin(a * 0.19 + 0.16 * b) + 0.13 * Math.max(37 - a, 0)
    const p = crease(t - 4.3 + d, 1.11 + 0.57 * d)
    const q = crease(t + 3.46 - d, 1.57 + 0.48 * d)
    const r = crease(t + 9.92, 0.93 + 0.81 * d)
    const fold = 3.47 * p + 2.25 * q + 1.62 * r + 1.57 * crease(t - 9.14, 0.92)
    const [tx, drop, hang] = roll(a + 0.42 * d * fold, 37.56, 1.97 + fold)
    const gather = ridge(a - 37.56, 7.16)
    const ease = 0.57 + 0.43 * ramp(5 * Math.min(v, 1 - v))
    const rise = (1 - hang) * (ease * lift + 0.94 * gather * fold)
    return [
      tx + 2.07 * curl + 0.68 * tuck + d * (1.73 * p + 1.08 * q + 0.58 * r + 0.31 * sin(b + d)),
      34.42 + rise + 1.77 * curl - drop,
      b +
        0.94 * pinch -
        1.27 * tuck -
        0.79 * buckle +
        0.83 * dart +
        0.91 * flare +
        (gather + hang) * (1.48 * p - 0.73 * q) -
        d * (3 * v - 1),
    ]
  }
  hems(api, x, z, 'muslin', sheet, 176, 76, 0xf8e7c8)
  api.shade(x + 3, 34.067, z - 2, 92, 34, 0.73)
  for (let k = 0; k < 17; k++) {
    const [a, y, b] = sheet(k / 23, 1)
    api.shade(x + a, 34.09, z + b, 8 + y - 34, 3 + 1.2 * (y - 34), 0.48)
  }
  api.shade(x + 18, 34.063, z + 9, 37, 18, 0.65)
  api.shade(x + 38, 0.046, z - 2, 24, 48, 0.31)
}
function shears(api, x, z) {
  const theta = 0.198,
    c = cos(theta),
    s = sin(theta)
  const p = (a, b, y = 0.29) => [x + c * a + s * b, 34.04 + y, z + c * b - s * a]
  api.shade(x - 0.25, 34.066, z, 20, 4.7, 0.66, 0, theta)
  for (const side of [-1, 1]) {
    const [a, , b] = p(3.6, side * 0.36)
    api.shade(a, 34.082, b, 10, 1.62, 0.84, 0, theta - side * 0.085)
  }
  api.shade(x - 4, 34.072, z + 0.85, 8.2, 6.7, 0.56, 0, theta)
  // Bent shanks and asymmetrical finger bows with a worn nickel edge.
  for (const side of [-1, 1]) {
    const upper = side < 0,
      cx = upper ? -4.08 : -5.1,
      dz = upper ? 1.03 : 1.25
    const bow = (a, y) =>
      p(
        cx + (upper ? 1.38 : 2.37) * cos(a),
        side * dz + sin(a) * (upper ? 0.81 : 0.93) + 0.12 * cos(a),
        y + 0.07 * cos(a),
      )
    const pts = (y) => Array.from({ length: 33 }, (_, i) => bow((i * pi) / 16, y))
    for (let i = 0; i < 12; i++) {
      const [a, , b] = bow((i * pi) / 6, 0)
      api.shade(a, 34.08, b, 1.87, 1.4, 0.78)
    }
    cord(api, pts(0.31), 0.222, iron, 6)
    cord(api, pts(0.523), 0.054, 0xc1aea0, 6)
    cord(
      api,
      [
        bow(0.13, 0.31),
        p(-2.31, side * dz * 0.81, 0.38),
        p(-1.12, side * 0.49, 0.31),
        p(0, 0, upper ? 0.35 : 0.18),
      ],
      0.21,
      iron,
      6,
      16,
    )
    // A honed facet runs up to the point, narrower than the spine.
    const tip = upper ? 7.47 : 7.83
    const blade = new T.Shape()
    blade.moveTo(-1, 0.28 * side)
    blade.lineTo(0, 0.47 * side)
    blade.lineTo(tip - 0.61, -side * 0.05)
    blade.lineTo(tip, -side * 0.13)
    blade.lineTo(0.51, -0.26 * side)
    blade.lineTo(-0.72, -0.18 * side)
    blade.closePath()
    const key = upper ? 'shearUpper' : 'shearLower'
    api.custom(
      key,
      new T.ExtrudeGeometry(blade, {
        depth: 0.107,
        bevelEnabled: true,
        bevelThickness: 0.03,
        bevelSize: 0.035,
        bevelSegments: 1,
      }).rotateX(-pi / 2),
    )
    api.fitting(
      key,
      ...p(0, 0, upper ? 0.29 : 0.093),
      1,
      1,
      1,
      upper ? 0xbdbbb1 : 0x7b7367,
      6,
      0,
      theta + side * 0.098,
    )
    api.rod(
      p(0.54, -side * 0.2, upper ? 0.399 : 0.202),
      p(tip - 0.16, -side * (0.098 * tip - 0.105), upper ? 0.399 : 0.202),
      0.047,
      0xede6cf,
      6,
    )
  }
  api.cyl(x, 34.53, z, 0.85, 0.18, iron, 6)
  api.cyl(x, 34.64, z, 0.65, 0.16, brass, 6)
  api.box(x, 34.723, z, 0.49, 0.012, 0.067, iron, 6, 0, 0.59)
}
function tomato(api, x, z) {
  api.shade(x, 34.078, z, 10, 8, 0.83)
  api.shade(x + 0.44, 34.096, z + 0.21, 7, 7, 0.68)
  const fruit = (u, v) => {
    const a = 2 * pi * u,
      t = pi * (v - 0.5)
    const r = (2.71 - 0.29 * ridge(sin(a * 3), 0.38)) * cos(t)
    return [r * sin(a), 35.73 + 1.63 * sin(t) - 0.38 * ridge(t - 1.57, 0.299), r * cos(a)]
  }
  api.custom('tomatoFruit', skin(72, 24, fruit))
  api.fitting('tomatoFruit', x, 0, z, 1, 1, 1, 0xaa352b, 22)
  api.cyl(x, 34.22, z, 3.49, 0.31, 0x602219, 22)
  for (let k = 0; k < 6; k++) {
    const seam = Array.from({ length: 17 }, (_, j) => {
      const [a, y, b] = fruit(k / 6, 0.15 + (0.85 * j) / 16)
      return [x + a * 1.033, y + 0.044, z + b * 1.033]
    })
    cord(api, seam, 0.059, 0x69552d, 22, 20)
    const a = (pi * (k + 0.5)) / 3
    api.put(
      'orb',
      x + 0.53 * sin(a),
      37.25,
      z + 0.53 * cos(a),
      0.53,
      0.22,
      1.32,
      0x706b38,
      22,
      0,
      a,
    )
  }
  for (let j = 0; j < 23; j++) {
    const t = j * 2.4,
      r = 1.1 + 0.051 * j,
      a = sin(t) * r,
      b = cos(t) * r
    const tip = [x + a, 38.7 + 0.49 * sin(15.12 * j) - 0.25 * r, z + b]
    api.rod([x + 0.61 * a, 36.41, z + 0.61 * b], tip, 0.031, 0xe1d9c4, 6)
    api.put('bead', ...tip, 0.174, 0.174, 0.174, [0xf6e5bb, brass, 0xb45842, 0xb3bfaa][j % 4], 6)
  }
}
export function cuttings(api, x, z, spool) {
  muslin(api, x, z)
  tomato(api, x - 25, z + 6.61)
  shears(api, x - 18, z + 13.43)
  spool(api, x - 12, 34.04, z + 6.47, thread, 1.34)
  api.shade(x - 11.58, 34.097, z + 6.6, 7, 7, 0.8)
  // The front edge shows some wear below the work area.
  for (let i = 0; i < 27; i++) {
    const a = -33 + 35 * ((i * 5.317) % 1),
      b = 15.37 + 1.47 * sin(3.14 * i * 0.23)
    api.box(
      x + a,
      34.056,
      z + b,
      0.61 + 0.24 * cos(i),
      0.023,
      0.024,
      i % 3 ? 0x744b34 : 0xb4825b,
      23,
      0,
      -0.16 + 0.46 * sin(13 * i),
    )
  }
  for (let k = 0; k < 13; k++)
    api.cyl(x - 12, 34.77 + k * 0.294, z + 6.47, 3.054, 0.064, 0x681d14, 22)
  cord(
    api,
    [
      [-11, 35.4, 7.52],
      [-10, 34.23, 8.95],
      [-6.5, 34.15, 10],
      [-6.5, 34.14, 13],
      [-9, 34.16, 12],
      [-6.5, 34.28, 10],
      [-2.2, 34.23, 12.6],
      [0.46, 34.15, 17.71],
      [0.72, 33.54, 18.7],
      [0.87, 24, 19.12],
      [-0.64, 10.12, 18.28],
    ].map(([a, y, b]) => [x + a, y, z + b]),
    0.079,
    thread,
    22,
    88,
  )
  // A cloth measuring tape, crooked on the top and curling over the lip.
  const tape = (u, v) => {
    const [b, drop, hang] = roll(5 + 32 * u, 17.52, 1.73)
    return [
      x - 32 + 0.75 * cos(7 * u) + 1.13 * (0.5 - v),
      34.164 - drop,
      z + b + hang * 0.32 * sin(13 * u),
    ]
  }
  for (let j = 0; j < 2; j++)
    press(api).patch(j ? 'scaleTail' : 'scale', (u, v) => tape((u + j) / 2, v), 0xdbc39a, 24)
  for (const v of [0, 1])
    cord(
      api,
      Array.from({ length: 49 }, (_, i) => tape(i / 48, v)),
      0.069,
      0xc29f64,
      22,
      48,
    )
  api.box(x - 31.25, 34.18, z + 4.84, 1.24, 0.18, 0.54, brass, 6)
}
