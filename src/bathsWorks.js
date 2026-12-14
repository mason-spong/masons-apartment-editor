import * as T from 'three'
import {
  pi,
  q,
  both,
  elevation,
  porcelain,
  milk,
  nick,
  pewter,
  midnight,
  oxblood,
  bronze,
  vermilion,
  ceramic,
  pipe,
  cord,
  finishPipes,
  fixture,
} from './bathsCraft.js'
const cast = 0x313d3a,
  hose = 0x181d1a,
  zinc = 0x94a39b,
  brass = 0xaa864b,
  mint = 0xa1d1bc,
  felt = 0xb5b2a2,
  ochre = 0xbb7332
const warm = 0xffd79f,
  cold = 0xceffe3

// Solid turned fittings rather than stacks of rings. In profile coordinates
// +y points toward the room, the first number in each pair is a radius.
function prepare(api) {
  const turn = (key, profile, n = 64) =>
    api.custom(
      key,
      new T.LatheGeometry(
        profile.map((a) => new T.Vector2(...a)),
        n,
      ),
    )
  turn(
    'washer-flange',
    [
      [18.65, 0.4],
      [19.3, 0.6],
      [19.56, 1.5],
      [19.52, 1.95],
      [19.34, 2.42],
      [18.9, 2.77],
      [16.6, 2.77],
      [16.18, 2.52],
      [15.85, 2.15],
      [15.85, 1],
      [16.3, 0.5],
      [18.65, 0.4],
    ],
    80,
  )
  turn('washer-seal', [
    [17.73, 1.3],
    [17.1, 2.33],
    [16, 3.1],
    [15.48, 2.68],
    [15.12, 2.44],
    [14.91, 1.54],
    [14.86, 1.02],
    [17.73, 1.3],
  ])
  turn(
    'laundry-spindle',
    [
      [0, 0],
      [2.86, 0],
      [2.96, 0.14],
      [2.96, 0.31],
      [2.84, 0.44],
      [1.47, 0.48],
      [1.45, 5.38],
      [2.87, 5.47],
      [2.92, 5.69],
      [2.8, 5.9],
      [0, 5.9],
    ],
    30,
  )
  // Rounded sight glass. The circular cap UV islands follow the normal of
  // the centre of the lens, even on the 8-foot tunnel washer.
  const glass = new T.SphereGeometry(1, 52, 16, 0, 2 * pi, 0, q)
  const uv = glass.getAttribute('uv'),
    p = glass.getAttribute('position')
  for (let i = 0; i < p.count; i++) uv.setXY(i, 0.5 + 0.5 * p.getX(i), 0.5 - 0.5 * p.getZ(i))
  api.custom('washer-glass', glass)
}

// Each folded bath towel has two overlapping, compressed layers. The edge
// facing the viewer is the open end. Curl it up in places to reveal the
// shadow between the layers. The far edge closes in a single turn.
function towel(seed) {
  const xyz = [],
    uv = [],
    index = []
  const phase = seed * 2.39
  const { cos, sin, abs, sign, exp } = Math
  const tight = seed === 0
  const grid = tight
    ? [0, 0.33, 0.72, 0.945, 1]
    : [0, 0.15, 0.31, 0.46, 0.58, 0.697, 0.827, 0.929, 0.978, 1]
  const n = grid.length - 1
  const square = (a) => a * a
  for (const layer of both) {
    const shell = new T.BoxGeometry(2, 2, 2, n * 2, 2, n * 2)
    const pos = shell.attributes.position
    const vertices = new Map()
    // Collapse duplicate vertices on the box edges. Shared normals give
    // the turned corners one continuous reflection across the hem.
    for (const i of shell.index.array) {
      const a = Math.round(pos.getX(i) * n),
        b = pos.getY(i),
        c = Math.round(pos.getZ(i) * n)
      const key = a * 1000 + b * 100 + c
      if (vertices.has(key)) {
        index.push(vertices.get(key))
        continue
      }
      const id = xyz.length / 3
      vertices.set(key, id)
      index.push(id)
      const u = sign(a) * grid[abs(a)],
        v = sign(c) * grid[abs(c)]
      const open = square(Math.max(0, -u)),
        turn = square(Math.max(0, u))
      const side = square(v)
      // Cloth bunches where the woven border meets the long edge.
      const seam = exp(-square((v - 0.703) * 13))
      const corner = square(side) * square(square(u))
      const pinch = exp(-square((u + 0.58 - 0.12 * cos(phase) + 0.19 * v) * 6.8))
      const fold = exp(-square((v - 0.24 * sin(phase) + 0.34 * u) * 6))
      const roll = cos(7.2 * v + 0.57 * phase + u) + 0.57 * sin(v * 11 + phase + u * 1.7)
      const shift = layer * (0.48 * cos(phase + 1.5 * v) + 0.31 * sin(5 * v + phase)) * open
      const rim = 1 - 0.22 * Math.pow(abs(u), 15) - 0.28 * Math.pow(abs(v), 16)
      const soft = 1 - 0.056 * corner - 0.026 * abs(b) * Math.pow(abs(u), 9)
      const hem = side * (0.22 * cos(u * 9 + phase) + 0.12 * sin(15 * u - phase))
      const x =
        8.51 * u * soft +
        shift +
        0.26 * sin(v * 4 + phase) +
        0.14 * sin(11 * v + phase) * open +
        0.18 * turn * layer
      const z =
        11.63 * v * (1 - 0.033 * corner - 0.015 * abs(b) * square(side)) +
        hem +
        0.29 * layer * sin(u * 2.6 + phase) * side -
        0.12 * pinch
      const ripple = (0.051 + 0.113 * open) * roll + 0.079 * cos(3 * u + 4 * v + phase) + hem * 0.56
      const curl = 0.19 * open * (1.1 + sin(7 * v - phase)) + 0.1 * side
      const crush = 0.09 * seam + 0.05 * pinch + 0.07 * fold
      const y =
        layer * (0.664 + 0.33 * curl) +
        b * (0.753 * rim + 0.11 * turn - 0.39 * curl - crush) +
        ripple -
        0.13 * corner +
        0.047 * sin(7 * u + 8 * v + phase)
      xyz.push(x, y, z)
      // Keep the selvedge fixed to the fabric under deformation.
      uv.push(100.5 + v * 11.6 + 0.17 * layer * sin(2 * u + phase), 0.5 + 8.5 * u + 0.14 * b)
    }
    shell.dispose()
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

function valve(e, u, y, d, r = 1) {
  const [x, , z] = e.point(u, y, d)
  const phase = Math.sin(0.067 * x + 0.111 * z + 1.7 * y)
  const oxide = phase > 0.48 ? 0x8d331c : phase < -0.29 ? 0x9e4732 : 0xb3371c
  e.disc(u, y, d + 1.44 * r, 5 * r, 4 * r, cast)
  e.disc(u, y, d + 3.36 * r, 5.32 * r, 0.89 * r, pewter, 25)
  for (let i = 0; i < 6; i++) {
    const a = (i * pi) / 3
    e.disc(
      u + 4.4 * r * Math.sin(a),
      y + 4.4 * r * Math.cos(a),
      d + 4 * r,
      0.48 * r,
      0.69 * r,
      i === 2 ? brass : bronze,
      25,
    )
  }
  e.disc(u, y, d + 3.3 * r, 3 * r, 3.8 * r, bronze, 25)
  e.disc(u, y, d + 6 * r, 1.18 * r, 7 * r, zinc)
  e.put('valve-grip', u, y, d + 8.7 * r, r, r, r, oxide, 25, 0, phase)
  for (let j = 0; j < 5; j++) {
    const a = (2 * pi * j) / 5 + phase
    e.rod(
      [u, y, d + 7 * r],
      [u + Math.cos(a) * 7.74 * r, y + Math.sin(a) * 7.74 * r, d + 8.7 * r],
      0.61 * r,
      oxide,
      25,
    )
  }
  e.disc(u, y, d + 8.3 * r, 1.93 * r, 3.34 * r, oxblood, 25)
  e.disc(u, y, d + 10.01 * r, 1.58 * r, 0.41 * r, pewter)
  e.put('valve-nut', u, y, d + 10.61 * r, r, r, r, bronze, 25, q)
  e.disc(u, y, d + 11.16 * r, 0.57 * r, 0.16 * r, cast)
}

function drum(e, x, y, d, r, mark) {
  const f = (shape, c, id = 6) => e.put(shape, x, y, d, r, r, r, c, id, q)
  e.disc(x, y, d + 0.88 * r, 20 * r, 1.1 * r, cast)
  f('washer-flange', nick)
  f('washer-seal', hose)
  e.put('washer-glass', x, y, d + r, 15.23 * r, 1.3 * r, 15.23 * r, 0x465354, 26, q)
  for (let i = 0; i < 12; i++) {
    const a = ((i + 0.5) * pi) / 6
    const u = x + Math.cos(a) * 17.95 * r,
      v = y + Math.sin(a) * 17.95 * r
    e.disc(u, v, d + 2.83 * r, 0.38 * r, 0.28 * r, i % 7 ? pewter : bronze)
    e.box(u, v, d + 2.99 * r, 0.46 * r, 0.08 * r, 0.09 * r, hose, 0, 0, a)
  }
  for (const s of both) {
    e.bevel(x - 19.2 * r, y + s * 7.24 * r, d + 1.72 * r, 5.7 * r, 4.87 * r, 3 * r, zinc, 6)
    e.put(
      'barrel',
      x - 21.56 * r,
      y + s * 7.24 * r,
      d + 3.15 * r,
      1.76 * r,
      6.09 * r,
      1.76 * r,
      brass,
      6,
    )
    e.box(x + 18.94 * r, y + s * 6.92 * r, d + 2.63 * r, 4.2 * r, 1.4 * r, 4.6 * r, nick, 6)
  }
  e.put('barrel', x + 20 * r, y, d + 4.89 * r, 1.64 * r, 15.7 * r, 1.64 * r, brass, 6)
  e.put('barrel', x + 20 * r, y, d + 4.89 * r, 1.9 * r, 11.61 * r, 1.9 * r, cast, 6)
  if (mark) {
    e.bevel(x + 15 * r, y + 21.76 * r, d + 0.44 * r, 12 * r, 4.4 * r, 0.58 * r, nick, 6)
    e.sign(x + 15 * r, y + 21.8 * r, d + 0.86 * r, 11.2 * r, String(mark), '', '#152423', '#d4c381')
  }
}

// The supply header, feed tees and hand wheels line up with every machine.
function washerRun(api, x, z, yaw, count) {
  const e = elevation(api, x, z, yaw)
  const length = count * 50
  e.slab(0, -21, length, 51, 0, 76)
  e.box(0, 3.5, -22, length, 7, 45, cast, 25)
  const u = length / 2
  pipe(
    api,
    [
      [-u, 0, -50],
      [-u, 107, -50],
      [-u, 107, -3],
      [u, 107, -3],
      [u, 107, -50],
      [u, 0, -50],
    ].map((p) => e.point(...p)),
    5.84,
    pewter,
    13,
    25,
    11,
  )
  for (const end of both) {
    const a = length * 0.5 * end
    for (const d of [-36, -21]) e.disc(a, 107, d, 7, 2.54, cast, 6)
    for (const y of [9, 57, 85]) e.put('barrel', a, y, -50, 14, 3, 14, bronze, 25)
    e.slab(a, -50, 12, 12, 0, 113)
  }
  for (let j = 0; j < count; j++) {
    const u = (j - (count - 1) / 2) * 50
    const paint = [0x8a9786, 0x7e918a, 0x9a9d85, 0x889585][j % 4]
    // A pronounced kick plate, maintenance seam and rubber isolators.
    e.bevel(u, 39.53, -23, 49.7, 68.66, 46, cast, 25)
    e.bevel(u, 45.6, 0.22, 49.53, 56.6, 1.5, paint, 25)
    e.bevel(u, 11.25, 0.21, 49.44, 11.65, 1.42, paint, 25)
    e.box(u, 74, -22.64, 49.86, 1.5, 47.86, nick, 6)
    e.box(u, 39.56, -45.93, 48.36, 63.94, 1, pewter, 25)
    e.box(u, 12.5, -46.23, 47, 5.3, 1.7, cast, 6)
    for (const a of both) {
      e.screw(u + a * 22, 8.46, 1.09, 0.33, midnight)
      e.screw(u + a * 22, 70.9, 1.11, 0.34, midnight)
      e.box(u + a * 24.6, 41.09, -23, 0.34, 64, 44, paint, 25)
    }
    for (let k = 0; k < 4; k++) e.box(u - 14.2, 7.89 + 2 * k, 1.03, 13, 0.72, 0.26, cast)
    e.box(u + 17.1, 9.34, 1.08, 5.63, 3.57, 0.36, cast)
    e.disc(u + 17.1, 9.34, 1.32, 1.07, 0.46, brass)
    e.bevel(u - 15.27, 66.83, 1.28, 12, 6.34, 0.91, pewter, 6)
    e.disc(u - 17.07, 66.83, 2.18, 2.53, 1.31, cast)
    e.disc(u - 17.07, 66.83, 2.94, 1.84, 0.77, milk)
    e.box(u - 17.07, 66.83, 3.36, 2.6, 0.52, 0.27, midnight, 0, 0, j * 0.33)
    for (const s of both)
      e.disc(
        u - 11.82,
        66.83 + s * 1.36,
        1.98,
        0.76,
        0.52,
        s === 1 && j % 3 !== 0 ? mint : cast,
        s === 1 && j % 3 !== 0 ? 12 : 6,
      )
    drum(e, u, 41.8, 0.9, 1, 1144 + j)
    e.put('barrel', u, 91, -3, 8, 33, 8, pewter, 25)
    e.put('barrel', u, 106, -3, 13.8, 15.3, 13.8, oxblood, 25)
    for (const s of both) {
      const a = u + s * 8
      e.rod([a, 107, -3], [a + s * 2.7, 107, -3], 7.5, oxblood, 25)
      for (let k = 0; k < 6; k++) {
        const A = (k * pi) / 3,
          b = 107 + Math.sin(A) * 6.4,
          c = -3 + Math.cos(A) * 6.4
        e.rod([a, b, c], [a + s * 3.4, b, c], 0.48, bronze)
      }
    }
    for (const y of [76, 83, 97]) e.put('barrel', u, y, -3, 11.2, 2.4, 11.2, bronze, 25)
    valve(e, u, 106.5, 2.3, 0.97)
  }
}

function stack(api, x, y, z, count, ang = 0, close = false) {
  let bottom = y
  for (let i = 0; i < count; i++) {
    const yaw = ang + (close ? 0.168 : 0.078) * Math.sin(i * 5 + z),
      a = x + (close ? 1.21 : 0.59) * Math.cos(i * 17),
      b = z + (close ? 1.04 : 0.57) * Math.sin(i * 4),
      loft = close ? [0.85, 0.91, 1.08, 0.82, 1.27][i % 5] : 1
    api.put(
      close ? 'linen-' + (1 + (i % 5)) : 'laundry-fold',
      a,
      bottom + (close ? 1.28 : 1.39) * loft,
      b,
      1 + 0.05 * Math.cos(i * 4),
      loft,
      1 + 0.055 * Math.sin(i * 7),
      [milk, 0xe3dccc, 0xe3e4d7, 0xe2dcc6, porcelain][i % 5],
      0,
      0,
      q + yaw,
    )
    bottom += (close ? 2.54 : 2.76) * loft
  }
}

function cart(api, x, z, angle, full = true) {
  const e = elevation(api, x, z, angle)
  e.slab(0, 0, 44, 29, 0, 35)
  api.shade(x, 0.043, z, 78, 59, 0.82)
  for (const a of both)
    for (const b of both) {
      const u = 17 * a,
        v = 11 * b
      e.disc(u, 3.65, v, 3.6, 2.14, hose)
      e.disc(u, 3.65, v + 1.12 * b, 2.55, 0.43, nick)
      e.disc(u, 3.65, v + 1.54 * b, 0.86, 0.53, bronze)
      e.box(u, 6, v + b * 1.5, 1.24, 5, 0.55, pewter, 6)
      e.box(u, 8.16, v, 4.38, 1.61, 4.9, nick, 6)
    }
  for (const a of both) {
    for (const y of [9, 14, 26, 34]) {
      e.rod([-21, y, 14 * a], [21, y, 14 * a], y === 34 ? 0.64 : 0.34, nick)
      e.rod([21 * a, y, -14], [21 * a, y, 14], y === 34 ? 0.64 : 0.34, nick)
    }
    for (let k = -7; k <= 7; k++) e.rod([3 * k, 9, 14 * a], [3 * k, 34, 14 * a], 0.17, zinc)
    for (let k = -4; k <= 4; k++) e.rod([21 * a, 9, 2.8 * k], [21 * a, 34, 2.8 * k], 0.17, zinc)
  }
  e.box(0, 9.17, 0, 42, 1, 28, pewter, 6)
  pipe(
    api,
    [
      [21, 27, -13],
      [28, 41, -13],
      [28, 41, 13],
      [21, 27, 13],
    ].map((a) => e.point(...a)),
    0.59,
    nick,
    4,
  )
  e.rod([28, 41, -10], [28, 41, 10], 0.91, cast)
  if (full) {
    stack(api, x, 9.72, z, 8, angle)
    e.put('laundry-fold', 2, 33.16, 1, 1, 1, 1, porcelain, 0, -0.03, 0.05)
  }
}

function table(api, x, z, angle = 0) {
  const e = elevation(api, x, z, angle)
  e.slab(0, 0, 66, 33, 0, 37)
  e.bevel(0, 35, 0, 66, 3, 33, nick, 25)
  e.box(0, 8, 0, 63, 1, 30, pewter, 6)
  for (const a of both)
    for (const b of both) {
      e.put('barrel', a * 29.6, 17.5, 13.3 * b, 2, 35, 2, zinc, 6)
      e.put('barrel', a * 29.6, 0.6, 13.3 * b, 3.2, 1.2, 3.2, cast, 6)
    }
  api.shade(x, 0.028, z, 92, 49, 0.6)
  let [u, , v] = e.point(-13, 0, -1)
  stack(api, u, 36.48, v, 5, angle, true)
  api.shade(...e.point(-13, 36.54, -1), 33, 26, 0.54)
  api.shade(...e.point(9, 36.54, 1), 9, 8, 0.53)
  e.put('laundry-spindle', 9, 36.5, 1, 1, 1, 1, brass, 10)
  e.put('barrel', 9, 39.52, 1, 4.61, 5, 4.61, oxblood, 0)
  // A stamped paper cap around the central bore of the wooden bobbin.
  e.put('barrel', 9, 42.412, 1, 4.38, 0.035, 4.38, 0xdbbb80, 0)
  e.put('tube', 9, 42.453, 1, 3.89, 3.89, 0.97, oxblood, 0, q)
  e.put('barrel', 9, 42.46, 1, 1.29, 0.093, 1.29, bronze, 6)
  e.put('barrel', 9, 42.51, 1, 0.83, 0.044, 0.83, hose)
  for (let i = 0; i < 17; i++) {
    const dia = 4.71 + 0.19 * Math.sin(i * 0.41)
    e.put(
      'barrel',
      9,
      37.26 + i * 0.274,
      1,
      dia,
      0.248,
      dia,
      i % 3 === 1 ? vermilion : 0x9b251b,
      0,
      0.028 * Math.sin(i),
      0.026 * Math.cos(i * 0.62),
    )
  }
  cord(
    api,
    [
      [9, 38, 3.28],
      [11, 36.87, 5],
      [16, 36.64, 6],
      [19, 36.66, 10],
      [17, 36.73, 16.5],
      [17, 31, 17.5],
      [15, 17, 19],
      [15, 12, 20],
    ].map((a) => e.point(...a)),
    0.128,
    oxblood,
    53,
  )
}

function floorDrain(api, x, z, length, yaw = 0) {
  const e = elevation(api, x, z, yaw)
  e.box(0, 0.034, 0, 5.1, 0.084, length, 0x121612)
  for (const s of both) e.box(s * 2.7, 0.089, 0, 0.58, 0.18, length, nick, 6)
  for (let j = 1; j < length / 2; j++)
    e.box(0, 0.093, j * 2 - length / 2, 5.1, 0.135, 0.82, pewter, 6)
}

function supply(api) {
  const { box, cyl, rod, col } = api
  // Carry the old district risers from side to side, across the interstitial
  // structure. The baths feed becomes a red return pipe over the service aisle.
  for (const [z, r, c] of [
    [78, 3.6, oxblood],
    [63, 4.8, zinc],
    [46, 2.3, bronze],
    [-83, 5.4, pewter],
    [-65, 3.9, 0x616658],
  ]) {
    rod([-360, 136, z], [360, 136, z], r, c, 25)
    for (let j = -2; j <= 2; j++) {
      const x = j * 143
      rod([x - 1.66, 136, z], [x + 1.66, 136, z], r + 1.32, cast, 6)
      box(x, 146, z, 1, 20, 2.6, pewter, 6)
    }
  }
  for (const s of both) {
    const z = 271 * s
    box(0, 150, z, 707, 18, 14, 0x858c7b, 9)
    for (const x of [-285, -132, 132, 285]) cyl(x, 147, z, 7, 13, cast, 6)
    if (col !== 0) {
      const x = 281 * s
      pipe(
        api,
        [
          [x, 0, 323],
          [x, 115, 323],
          [x, 115, 78],
          [x, 137, 78],
        ],
        3.1,
        oxblood,
        8,
        25,
      )
      api.slab(x, 323, 7, 7, 0, 115)
      for (const y of [3, 24, 84]) cyl(x, y, 323, 9, 1.39, bronze, 25)
    }
  }
}

function machines(api) {
  const { box, cyl, put, solid, light } = api
  // A single supply header runs from the scullery to the packing table.
  // The washers turn independently along the run.
  washerRun(api, -86, 0, q, 10)
  solid(-152, 76, 0, 17, 152, 532, 0x778b80, 4)
  for (const s of both) {
    box(-141, 77, 244 * s, 12, 154, 37, 0x7b8880, 9)
    solid(129, 78, 210 * s, 21, 156, 165, 0x6c7865, 4)
    for (const y of [5, 68, 108]) box(129, y, 210 * s, 23, 3.1, 166, ceramic, 4)
    // Recessed supply cupboards with louvered vents.
    const e = elevation(api, 118, 220 * s, -q)
    e.box(0, 48, 1, 75, 96, 3, cast, 6)
    for (const a of both) {
      const u = a * 18.3
      e.bevel(u, 48, 3, 36.32, 93, 2.76, 0x5b7b69, 25)
      e.box(5 * a, 49, 4.6, 1.2, 14, 1, cast)
      for (let k = 0; k < 7; k++) e.box(u, 80 + k * 1.53, 4.92, 22, 0.97, 1.21, pewter, 6, 0.52)
    }
    e.slab(0, 3, 75, 6, 0, 96)
    const z = 137 * s
    api.slab(96, z, 9, 9, 0, 117)
    cyl(96, 3, z, 13, 6, cast, 6)
    for (const y of [45, 52, 85, 92]) cyl(96, y, z, 11.6, 2.5, cast, 25)
    for (const y of [46.9, 87.4]) cyl(96, y, z, 10.6, 1.1, brass, 25)
    for (const y of [15, 76]) api.rod([96, y, z], [120, y, z], 1.3, pewter, 6)
    valve(elevation(api, 96, z, -q), 0, 67, 2, 0.75)
    e.bevel(51 * s, 62, 3, 18, 39, 6, cast, 25)
    for (const i of [-1, 0, 1])
      e.disc(51 * s, 62 + i * 8.21, 6.73, 2.4, 1.5, i ? oxblood : brass, 25)
  }
  pipe(
    api,
    [
      [96, 0, 137],
      [96, 117, 137],
      [96, 117, -137],
      [96, 0, -137],
    ],
    4.1,
    pewter,
    13,
    25,
  )
  for (const z of [-102, 0, 102]) {
    put('barrel', 96, 117, z, 10.3, 3.1, 10.3, bronze, 25, q)
    cyl(96, 137, z, 1.2, 42, nick, 6)
  }
  for (let i = -2; i <= 2; i++) fixture(api, 0, 109, i * 122, 68, 0, cold)
  // The service corridor continues behind a wired inspection window.
  // Keep the sill high enough to read as a window from the opposite end.
  const door = elevation(api, 0, -353.83)
  door.box(0, 57, 1.46, 101, 89, 3, cast, 6)
  door.box(0, 57, 3.31, 95, 84, 1.1, 0xffd09c, 12)
  door.box(0, 17, 6, 104, 4, 13, nick, 6)
  door.box(0, 10, 3.77, 99, 17, 4, 0x41554a, 25)
  door.slab(0, 5, 103, 12, 0, 20)
  door.box(0, 84, 4.72, 95, 1.53, 2.75, cast, 25)
  for (const s of both) {
    door.box(s * 31, 58, 4.72, 1.44, 82, 2.41, cast, 25)
    door.box(s * 48.5, 58, 4.07, 2.42, 84, 4, cast, 25)
    for (const y of [23, 46, 69, 94]) door.screw(s * 48.5, y, 6.1)
  }
  light(1, 38, -325, warm, 172, 0.72)
  light(19, 55, -113, 0x89ffdd, 157, 0.44)
  light(-55, 42, 79, 0xc2ffe7, 142, 0.43)
  light(109, 98, 212, 0xb6d187, 135, 0.34)
  light(-48, 90, 247, 0xffd9a8, 135, 0.56)
  floorDrain(api, -50, -7, 517)
  for (let i = -1; i <= 1; i++)
    fixture(api, -243, 101, i * 210, 38, q, i === 0 ? 0xf4c993 : 0x638471)
  // Wiring follows the rear wall into the service box.
  for (const x of [-335, -323, -310]) {
    pipe(
      api,
      [
        [x, 0, 275],
        [x, 119, 275],
        [x, 119, -273],
        [x, 0, -273],
      ],
      3,
      cast,
      9,
      25,
    )
    for (const z of [-273, 275]) api.slab(x, z, 7, 7, 0, 118)
  }
  for (const z of [-198, -110, 119, 213]) {
    const e = elevation(api, -331, z, q)
    e.bevel(0, 58, 0, 58, 92, 35, pewter, 25)
    e.box(0, 63, 18, 52, 69, 2, zinc, 25)
    e.slab(0, 0, 59, 40, 0, 103)
    for (const s of both) e.box(s * 19, 10, 1, 4, 20, 31, cast, 6)
    e.box(0, 79, 19.3, 44, 20, 1, cast)
    for (let i = -3; i <= 3; i++) {
      e.bevel(i * 5.3, 80, 20, 3.9, 13, 3.06, hose)
      e.box(i * 5.3, 79, 22, 3.2, 1.52, 2.41, bronze, 6)
    }
    for (const i of [-1, 0, 1]) e.disc(i * 6, 56, 19.8, 1.71, 1.44, i ? cast : 0xd55d34, i ? 6 : 13)
  }
  cart(api, 27, 113, -0.25)
  table(api, -63, 279, 0.16)
  cart(api, -271, -177, 0.82, false)
}

function centrifugal(api) {
  const { box, solid, cyl } = api
  const face = elevation(api, -250, 0, q)
  // A machine large enough to receive the whole apartment. Its size follows
  // from the wear rings, metal casing and fasteners of the smaller run.
  solid(-299, 77.6, 0, 98, 155.2, 226, 0x778f88, 25)
  face.box(0, 78, 1.4, 223, 153, 3, 0x768677, 25)
  face.box(72, 77, 4.29, 67, 150, 2.92, 0x546962, 25)
  face.box(-23, 77, 4.34, 117, 131, 3.1, 0x829587, 25)
  face.box(-25, 77, 5.91, 148, 143, 1.48, cast)
  drum(face, -25, 77, 6.77, 3.26, null)
  face.slab(-25, 13, 143, 29, 1, 151)
  for (const y of [14, 141])
    for (const u of [-88, 38]) {
      face.screw(u, y, 6.73, 1.22)
      face.box(u, y, 6.94, 1.59, 0.33, 0.14, cast)
    }
  // Two inspection latches and an oil catch tray catch the service light.
  for (const y of [45, 112]) {
    face.bevel(-105, y, 3.34, 7.64, 18, 2.3, cast, 25)
    face.put('barrel', -105, y, 5.62, 2.12, 13.41, 2.12, brass, 25)
  }
  face.box(-25, 3.2, 14, 144, 5.7, 24, cast, 25)
  face.box(-25, 5.8, 25, 144, 1.92, 3.6, nick, 6)
  for (let i = -6; i <= 6; i++) face.box(-25 + i * 10, 6.18, 16, 4, 0.52, 14, pewter, 6)
  for (let i = 0; i < 13; i++) face.box(79, 113 + i * 2, 6.65, 28, 0.84, 0.95, cast)
  face.bevel(76, 74, 7.12, 41, 45, 5, cast, 25)
  face.put('dial', 76, 82, 10, 22, 1, 22, milk, 17, q)
  face.box(77, 82, 10.75, 1.08, 15, 0.57, vermilion, 0, 0, 0.7)
  face.sign(76, 44, 6.22, 37, 'ROTARY  01', 'MAX  1147  LB', '#254943', '#fff0cd')
  for (const i of [-1, 0, 1])
    face.disc(76 + i * 9, 66, 11, 2.53, 3.41, i ? oxblood : 0xe3a922, i ? 25 : 12)
  for (const s of both) {
    // Sack routes are tight behind the gate and broad on the loading side.
    solid(153, 77, 216 * s, 18, 154, 243, 0x969478, 4)
    for (const y of [18, 22, 73]) box(153, y, 216 * s, 19, 1.8, 244, ceramic, 4)
    for (let j = -1; j <= 1; j++) {
      const x = -250 + j * 62,
        z = 260 * s
      cyl(x, 58, z, 52, 108, zinc, 25)
      api.ball(x, 111, z, 52, 23, 52, pewter, 25)
      for (const y of [5, 39, 96]) cyl(x, y, z, 55, 4, cast, 6)
      api.slab(x, z, 54, 54, 0, 123)
      pipe(
        api,
        [
          [x, 111, z],
          [x, 127, z],
          [x, 127, 346 * s],
          [x, 139, 346 * s],
          [x, 139, 360 * s],
        ],
        2.9,
        bronze,
        5,
        25,
      )
    }
    fixture(api, -218, 132, s * 213, 70, 0, 0xe89358)
    fixture(api, 229, 112, s * 202, 52, q, 0xe5cf9a)
    // Split conveyor with reclaimed wood slats.
    for (const a of both) box(11, 32, 132 * s + 21 * a, 185, 5, 3.33, cast, 6)
    for (let i = 0; i < 23; i++) box(-77 + i * 8, 32.65, 132 * s, 7.85, 2, 39, 0x986b46, 10)
    for (const x of [-73, 87])
      for (const a of both) box(x, 15, 132 * s + 21 * a, 4, 31, 3, pewter, 6)
    api.slab(11, 132 * s, 185, 46, 0, 35)
    api.shade(11, 0.05, s * 132, 231, 86, 0.65)
  }
  for (const z of [-97, 25, 137]) fixture(api, -141, 112, z, 51, q, 0xf8d1a4)
  api.light(-132, 82, 36, 0xa4ffeb, 261, 0.66)
  api.light(-202, 52, -151, 0xffd6a2, 160, 0.77)
  fixture(api, 33, 105, 132, 59, 0, warm)
  api.light(43, 65, 113, 0xffc898, 114, 0.49)
  api.light(276, 57, -64, 0x88bea5, 198, 0.33)
  floorDrain(api, -181, 0, 345)
  for (let i = 0; i < 3; i++) cart(api, 273, 214 - i * 144, i * 0.08)
  stack(api, 69, 33.66, 132, 6, -0.15)
  stack(api, 31, 33.66, 128, 4, 0.27)
}

// Hanging fabric is a curved double-sided mesh with a hem, slumped top edge,
// pinch folds at each clip and a displaced lower corner, built from one bolt.
function sheet(api) {
  const g = new T.PlaneGeometry(1, 1, 40, 10)
  const p = g.attributes.position
  const crease = (x, v) =>
    3 * Math.sin(x * 31 + 0.67 * v) +
    1.2 * Math.sin(x * 39 - v * 3) +
    0.43 * Math.cos(x * 77 + v * 7)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      u = 0.5 + x,
      v = 0.5 - y
    const wrinkle = crease(x, v)
    g.attributes.uv.setXY(i, 200.5 + 69 * u, 0.5 + 89 * (1 - v))
    const sag = 2.8 * Math.pow(Math.sin(4 * pi * u), 2)
    p.setXYZ(
      i,
      x * 69 + Math.sin(v * 3 + x * 5) * 1.63 * v,
      y * 89 - sag * (1 - v) + Math.sin(x * 6) * 2.3 * v * v,
      wrinkle * (0.55 + 0.45 * v) + 7 * Math.sin(x * 8) * v * v,
    )
  }
  g.computeVertexNormals()
  api.custom('drying-sheet', g)
  const back = g.clone()
  const idx = back.index.array
  for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]]
  back.computeVertexNormals()
  api.custom('drying-sheet-back', back)
  const { box, rod, cyl } = api
  // Walk between staggered drying partitions to find the cross-aisle.
  const runs = [
    [-270, -85, 5],
    [-165, 92, 5],
    [-56, -164, 4],
    [65, 159, 4],
    [169, -78, 6],
    [275, 122, 5],
  ]
  for (const [x, z, count] of runs) {
    rod([x, 116, -354], [x, 116, 354], 1.2, pewter)
    for (const k of [-1, 0, 1]) cyl(x, 137, 218 * k, 1.23, 43, nick, 6)
    for (let j = 0; j < count; j++) {
      const a = z + 73 * (j - (count - 1) / 2),
        v = (j + x) % 4 === 0
      if (Math.abs(a) > 307) continue
      const stretch = 0.973 + 0.065 * Math.cos(x + j * 3.74)
      const top = v ? 108.5 : 110.5
      const y = top - 44.5 * stretch,
        col = v ? 0x96a8a4 : porcelain
      for (const shape of ['drying-sheet', 'drying-sheet-back'])
        api.put(shape, x, y, a, 1, stretch, 1, col, 0, 0, q)
      api.slab(x, a, 6, 68, y - 44 * stretch, top + 1.5)
      api.shade(x, 0.046, a, 22, 88, 0.28)
      for (const i of [-2, -1, 0, 1, 2]) {
        const u = a + 17.25 * i
        const base = x + 0.55 * crease(-i / 4, 0)
        rod([x, 116, u], [base, top - 0.5, u], 0.57, cast, 6)
        box(base, top - 0.85, u, 2.1, 5.6, 1.25, ochre, 25)
      }
    }
  }
  for (let i = -1; i <= 1; i++) {
    fixture(api, 0, 110, i * 141, 53, 0, cold)
    fixture(api, -216, 118, i * 162, 71, q, warm)
    fixture(api, 220, 118, i * 162, 71, q, warm)
  }
  api.light(-88, 33, -222, 0xffda99, 162, 0.58)
  api.light(89, 38, 222, 0xb0ffe4, 173, 0.49)
  cart(api, -218, 230, 0.03, false)
  cart(api, 115, -179, q, false)
  api.caption(0, 71, -353.73, 41, 'DRYING', 'DO NOT MIX LOTS', '#2d514b', '#e7dfc6')
}

function gauge(e, u, y, d, reading) {
  e.disc(u, y, d, 9.41, 5.72, cast)
  e.disc(u, y, d + 2.92, 8.67, 1.24, brass)
  e.put('dial', u, y, d + 3.56, 15.3, 0.86, 15.3, milk, 17, q)
  for (let i = 0; i <= 24; i++) {
    const a = ((i - 12) * pi) / 16,
      r = i % 4 ? 6.8 : 6.38
    const x = u + r * Math.sin(a),
      v = y + r * Math.cos(a)
    e.box(x, v, d + 4.02, 0.24, i % 4 ? 0.68 : 1.36, 0.08, i >= 20 ? vermilion : cast, 0, 0, -a)
  }
  e.box(
    u + 1.75 * Math.sin(reading),
    y + 1.75 * Math.cos(reading),
    d + 4.15,
    0.39,
    8.6,
    0.16,
    oxblood,
    0,
    0,
    -reading,
  )
  e.disc(u, y, d + 4.26, 0.84, 0.36, brass)
  e.box(u, y - 4.4, d + 4.07, 3.32, 0.44, 0.19, pewter)
}

function exchange(api) {
  const { box, cyl, ball, rod, put, solid } = api
  // Walk beneath twin supply trunks. The pump bodies have matching pressed
  // heads, an individual dial and a red hand wheel on each service branch.
  for (const s of both) {
    for (let i = 0; i < 5; i++) {
      const x = (i - 2) * 131,
        z = 216 * s
      const e = elevation(api, x, z, s > 0 ? pi : 0)
      cyl(x, 66, z, 86, 111, i % 3 === 0 ? 0x66857d : 0x9c9277, 25)
      ball(x, 121, z, 86, 35, 86, 0x646d64, 25)
      ball(x, 11, z, 86, 21, 86, cast, 25)
      cyl(x, 2, z, 79, 4, cast, 25)
      for (const y of [11, 24, 103, 120]) cyl(x, y, z, 89, 3, pewter, 6)
      for (const y of [10, 121]) {
        cyl(x, y, z, 90.4, 1.15, bronze, 25)
        for (let j = -4; j <= 4; j++) {
          const a = j * 0.364
          e.rod(
            [43.5 * Math.sin(a), y, 43.5 * Math.cos(a)],
            [46 * Math.sin(a), y, 46 * Math.cos(a)],
            0.85,
            cast,
            25,
          )
        }
      }
      for (const a of both) for (const b of both) box(x + a * 26, 7, z + b * 26, 6, 14, 7, cast, 6)
      api.slab(x, z, 86, 86, 0, 138).round = true
      api.shade(x, 0.048, z, 174, 172, 0.81)
      e.disc(0, 56, 51, 6.8, 22, nick)
      valve(e, 0, 56, 62, 1.31)
      e.slab(0, 57, 21, 37, 37, 67, 3.3)
      gauge(e, 0, 87, 44, (i - 2) * 0.54 + s * 0.18)
      for (const h of [31, 89]) {
        e.disc(19, h, 41, 3.2, 8, brass)
        e.disc(19, h, 45, 2.37, 4, cast)
      }
      e.put('barrel', 19, 60, 45, 2.2, 58, 2.2, pewter, 6)
      for (const h of [38, 83]) e.put('barrel', 19, h, 45, 3.6, 13, 3.6, brass, 25)
      e.put('barrel', 19, 54, 45, 2.7, 21, 2.7, 0xa7550c, 25)
      for (let k = 0; k < 7; k++) e.box(19, 49 + k * 3.8, 46.42, 2.31, 0.32, 0.25, milk)
      e.disc(0, 56, 43, 10.21, 3.3, cast)
      for (let k = 0; k < 6; k++)
        e.screw(8.56 * Math.cos((k * pi) / 3), 56 + 8.56 * Math.sin((k * pi) / 3), 44.67, 0.73)
      for (const d of [48, 56]) e.disc(0, 56, d, 7.72, 2.2, bronze)
      // Reflected light climbs the near edges of the riveted tanks.
      if (i % 2 === 0) api.light(x + 31 * s, 78, z - s * 86, s > 0 ? 0x89ffdf : 0xffd49a, 146, 0.94)
      pipe(
        api,
        [
          [x, 115, z],
          [x, 143, z],
          [x, 143, s * 304],
          [x, 96, s * 304],
          [x, 96, 356 * s],
        ],
        3.3,
        oxblood,
        9,
        25,
      )
    }
    for (const z of [61, 102]) {
      rod([-353, 111, s * z], [353, 111, s * z], 4.6, nick, 25)
      for (let j = -3; j <= 3; j++) {
        const x = 109 * j
        rod([x - 1, 111, s * z], [x + 1, 111, s * z], 6, bronze, 25)
        box(x, 134, s * z, 2, 46, 3.4, cast, 6)
      }
    }
    // A partial baffle hides the pressure hall from the next bay.
    solid(218 * s, 47, 80 * s, 14, 94, 155, 0x555c49, 9)
    box(218 * s, 95, 80 * s, 16, 2, 157, cast, 6)
    for (const y of [29, 33]) box(218 * s, y, 80 * s, 14.82, 1.72, 155, oxblood)
    floorDrain(api, 0, s * 103, 626, q)
    for (const yaw of [-1, 1]) {
      const control = elevation(api, 218 * s, 80 * s, yaw * q)
      control.slab(0, 14, 36, 18, 29, 87, 3)
      control.bevel(0, 58, 11, 36, 58, 12, pewter, 25)
      control.bevel(0, 57, 17, 32, 52, 2, cast, 6)
      gauge(control, 0, 68, 19, 0.34 * s)
      for (const u of [-8, 0, 8]) {
        control.disc(u, 46, 18, 3.16, 2, pewter)
        control.disc(u, 46, 20, 2.28, 2, u ? oxblood : 0xffbc6a, u ? 25 : 12)
      }
      for (let i = 0; i < 5; i++) control.box(0, 34 + i * 1.13, 18.58, 23, 0.63, 0.36, hose)
      for (const u of [-8, 8]) control.rod([u, 86, 10], [u, 111, 10], 2.1, nick, 6)
    }
  }
  for (let i = -2; i <= 2; i++)
    fixture(api, 132 * i, 103, 0, 53, q, i % 2 === 0 ? 0xffb476 : 0x78b69d)
  for (const s of both) {
    for (let i = -2; i <= 2; i++) {
      const x = i * 125,
        z = 345 * s
      box(x, 91, z, 9, 30, 19, cast, 6)
      put('orb', x, 91, z - 11 * s, 7, 17, 7, 0xff8c3e, 12)
      for (const h of [81, 87, 94, 101])
        cyl(x, h, z - 11 * s, 9, h === 81 || h === 101 ? 2 : 0.51, pewter, 6)
      for (const u of [-1, 1]) cyl(x + 2.3 * u, 91, z - 14.56 * s, 0.38, 19, pewter, 6)
      api.light(x, 89, z - s * 9, 0xff722d, 126, 0.49)
    }
  }
}

// Sweep the padded-shoulder section into an uneven, pinched hem. The two
// suspended covers follow their own wire hangers, each with a claim ticket.
function cover(api) {
  const points = [],
    coords = [],
    index = [],
    n = 40
  const rows = [
    [-59, 0.01, 0.01],
    [-58.8, 10.6, 0.93],
    [-58.1, 11.42, 2.3],
    [-56, 11.27, 2.47],
    [-43, 11.04, 2.74],
    [-31, 11.3, 3.07],
    [-18, 11.19, 3.41],
    [-7, 11.64, 3.34],
    [-5.4, 11.58, 3.1],
    [-4.8, 10.83, 3],
    [-2, 5.34, 2.5],
    [0, 2.18, 2],
    [0.34, 0.01, 0.01],
  ]
  for (let i = 0; i < rows.length; i++) {
    const [y, w, t] = rows[i]
    for (let j = 0; j <= n; j++) {
      const angle = (2 * pi * j) / n,
        x = Math.cos(angle) * w
      const wave = 0.24 * Math.sin(x * 0.81 + y * 0.17) + 0.12 * Math.sin(2.1 * x - y * 0.29)
      const z = Math.sin(angle) * (t + wave) + 0.49 * Math.sin(x * 0.41) * (-y / 59)
      const height = y + Math.cos(x * 0.73 + z * 0.13) * 0.64 * Math.pow(-y / 59, 6)
      points.push(x, height, z)
      coords.push(300.5 + x, 0.5 + y)
      const k = i * (n + 1) + j
      if (i && j) index.push(k - n - 2, k - 1, k, k - n - 2, k, k - n - 1)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(coords, 2))
  g.setIndex(index)
  g.computeVertexNormals()
  api.custom('laundry-cover', g)
}

// The older service counter survives where the laundrette meets the hall.
// A loop of empty wire hangers leaves the counter and disappears into the
// dividing wall. Two unclaimed garments retain their numbered tickets.
function dispatch(api) {
  const { box, cyl, solid } = api
  const e = elevation(api, 104, 0, -q)
  e.slab(0, 0, 414, 30, 0, 43)
  solid(104, 20, 0, 29, 40, 414, 0x416457, 25)
  e.bevel(0, 41, 0, 424, 2.84, 35, 0x9f7143, 23)
  e.box(0, 40.97, 17.46, 423, 0.7, 0.31, brass, 6)
  for (let j = -8; j <= 8; j++) e.box(j * 24, 21, 14.95, 1, 37, 1.16, brass, 6)
  for (const u of [-205, 205]) {
    e.box(u, 99, 0, 6, 116, 9, 0x426358, 25)
    e.slab(u, 0, 6, 9, 42, 159)
    e.box(u, 46, 0, 8, 8, 11, brass, 6)
  }
  for (const u of [-195, -104, 104, 195]) e.box(u, 80, 0, 2, 79, 3, cast, 6)
  e.box(0, 136, 0, 414, 48, 10, hose, 6)
  e.box(0, 127, 4.8, 411, 24, 2.5, 0x19453a, 25)
  e.sign(0, 127, 6.23, 72, 'CLAIMS', '8:00 AM   •   8:00 PM', '#183d34', '#f1d49d')
  for (let i = -2; i <= 2; i++) {
    e.box(i * 78, 108, 0, 75, 5, 16, cast, 6)
    e.box(i * 78, 105, 0, 68, 2, 11, warm, 11)
  }
  e.bevel(0, 43.52, 8, 8.7, 1.57, 8.7, cast, 6)
  e.put('orb', 0, 45, 8, 7, 4.73, 7, brass, 6)
  e.put('barrel', 0, 47.74, 8, 1.3, 1.31, 1.3, cast, 6)
  e.put('barrel', 0, 48.65, 8, 2.68, 0.66, 2.68, brass, 6)
  for (const z of [-158, -123, 123]) stack(api, 103, 42.44, z, 7, q + 0.02 * z)
  cover(api)
  const guide = [
    [208, 92, -354],
    [208, 92, 173],
    [208, 92, 238],
    [303, 92, 238],
    [303, 92, -354],
  ]
  pipe(api, guide, 1.5, nick, 39)
  for (const x of [208, 303]) {
    for (let i = -2; i <= 2; i++) cyl(x, 125, 126 * i - 38, 1.6, 67, cast, 6)
    for (let i = -12; i <= 9; i++) {
      if ((i * 5 + x) % 7 === 0 && Math.abs(i) !== 2) continue
      const z = i * 24 + 0.8 * Math.sin(i)
      const covered = (x === 208 && i === -2) || (x === 303 && i === 2)
      const hook = elevation(
        api,
        x,
        z,
        covered ? -q + (i === 2 ? 0.3 : -0.18) : 0.38 * Math.cos(i * 5 + x),
      )
      if (covered) {
        hook.put('laundry-cover', 0, 83, 0, 1, 1, 1, i === 2 ? felt : porcelain)
        hook.slab(0, 0, 23, 5, 24, 84, 1)
        hook.rod([0, 83, 2.44], [4, 70, 3.89], 0.15, oxblood, 0)
        hook.box(4, 67, 4.11, 4.4, 7, 0.38, 0xd4af6b)
        hook.disc(4, 69.46, 4.35, 0.61, 0.2, brass)
        hook.sign(4, 66.75, 4.36, 3.96, i === 2 ? '1148' : '1147', '', '#dfc593', '#242019')
        hook.box(0, 77, 3.48, 0.61, 1.48, 0.34, brass, 6)
        api.light(x - 42, 53, z, 0xffd49c, 95, 0.28)
      }
      const p = [
        [3, 89, 0],
        [1.8, 94, 0],
        [-2, 94, 0],
        [-3, 90, 0],
        [0, 85, 0],
        [0, 83, 0],
        [-11, 78, 0],
        [11, 78, 0],
        [1, 83, 0],
      ]
      pipe(
        api,
        p.map((v) => hook.point(...v)),
        0.249,
        zinc,
        1.27,
        6,
        3,
      )
    }
  }
  for (const s of both) {
    solid(-159, 68, 196 * s, 18, 136, 269, 0x7d826c, 9)
    box(-159, 44, 196 * s, 19, 1.2, 270, oxblood, 25)
    box(-159, 18, 196 * s, 19, 36, 270, ceramic, 4)
    fixture(api, -214, 113, 199 * s, 50, 0, s > 0 ? cold : 0xffb97b)
    fixture(api, -31, 113, 288 * s, 54, 0, s > 0 ? cold : 0xffcf98)
  }
  fixture(api, 243, 108, -27, 55, 0, warm)
  table(api, -210, -149, q)
  cart(api, -223, 277, q + 0.33)
  cart(api, -96, 151, 0.44, false)
  // A painted PA speaker with acoustic slots.
  const c = elevation(api, 0, 353.76, pi)
  c.bevel(106, 87, 4, 24, 24, 8, oxblood, 25)
  for (let k = -6; k <= 6; k++)
    c.box(106, 87 + 1.34 * k, 8.11, Math.sqrt(53 - k * k) * 2.52, 0.67, 0.28, hose)
}

export function serviceHall(api) {
  prepare(api)
  if (api.col === 0 || api.col === 1) {
    // Sand-cast lobes on the inside of the rim give each wheel a grip.
    const g = new T.TorusGeometry(7.83, 0.81, 8, 48)
    const pos = g.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i),
        y = pos.getY(i)
      const a = Math.atan2(y, x)
      const pinch = Math.max(0, 8.1 - Math.hypot(x, y))
      const ridge = 0.023 * pinch * (1 + Math.cos(a * 16))
      pos.setXY(i, x * (1 - ridge), y * (1 - ridge))
    }
    g.computeVertexNormals()
    api.custom('valve-grip', g)
    api.custom('valve-nut', new T.CylinderGeometry(1.04, 1.13, 1.14, 6))
  }
  if (api.col === -2 || api.col === 0 || api.col === 2) api.custom('laundry-fold', towel(0))
  if (api.col === 0 || api.col === 2)
    for (const i of [1, 2, 3, 4, 5]) api.custom('linen-' + i, towel(i))
  supply(api)
  const build = [centrifugal, sheet, machines, exchange, dispatch][api.col + 2]
  build(api)
}

export function serviceDress(api, id) {
  // One slowly running amber beacon picks out the staff-only bays.
  const { light } = api
  const u = id === 24 ? 196 : id === 22 ? 88 : -229
  const e = elevation(api, u, -353.82)
  e.box(0, 109, 1, 7, 12, 2, cast, 6)
  e.box(0, 104, 6, 7, 2, 11, pewter, 6)
  e.put('barrel', 0, 106, 8, 6, 2, 6, bronze, 6)
  e.put('barrel', 0, 110, 8, 5, 6, 5, 0xff7c2b, 13)
  e.put('orb', 0, 113, 8, 5, 3, 5, 0xff7c2b, 13)
  light(u, 112, -345, 0xff6d2e, 91, 0.63)
  finishPipes(api)
}
