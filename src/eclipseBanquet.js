import * as T from 'three'
import {
  pi,
  both,
  black,
  ivory,
  oxblood,
  nickel,
  brass,
  colors,
  local,
  groundedThread,
  lathe,
  surface,
  lamps,
  moulds,
  television,
} from './eclipseCraft.js'

function partyTools(api) {
  moulds(api)
  api.custom(
    'barrelLink',
    surface(
      1,
      20,
      (u, v) => [0.5 * Math.cos(2 * pi * u), 0.5 * Math.sin(2 * pi * u), (v - 0.5) * 0.34],
      true,
    ),
  )
  // A one-piece moulded shell. Each row is a cross section from the
  // turned-under lip to the rounded shoulders. The return profile closes
  // the underside; the perimeter is rolled rather than a paper-thin cut.
  const rows = [
    [7.3, 15.77, 8.8, 0.22, 0],
    [8.48, 16.18, 8, 0.56, 0],
    [8.6, 16.9, 5.5, 0.87, 0],
    [8.62, 17.28, 1.3, 1.41, 0],
    [8.25, 17.46, -4, 1.68, 0.49],
    [7.95, 17.66, -5.97, 1.48, 0.98],
    [7.61, 18.3, -7.29, 1.35, 1.2],
    [7.2, 19.6, -7.69, 1, 1.48],
    [7.09, 22, -7.6, 0.22, 1.45],
    [7.24, 24, -7.57, 0, 1.17],
    [8.12, 27, -8.14, 0, 1.25],
    [8.66, 30.2, -9.34, -0.19, 1.39],
    [8.64, 31.7, -9.82, -0.4, 1.31],
    [8.22, 32.49, -10.14, -0.56, 1.15],
    [7.13, 33.04, -10.31, -0.68, 0.95],
  ]
  const shell = rows.concat(
    rows
      .map(([w, y, z, a, b], i) => [
        w,
        y - (i <= 6 ? 0.45 : i === 7 ? 0.24 : 0.1),
        z - (i >= 7 ? 0.47 : i === 6 ? 0.31 : 0.1),
        a,
        b,
      ])
      .reverse(),
  )
  shell.push(rows[0])
  const stamped = surface(shell.length - 1, 12, (u, v) => {
    const [w, y, z, a, b] = shell[Math.round(v * (shell.length - 1))]
    const q = 2 * u - 1
    return [w * q, y + a * q * q, z + b * q * q]
  })
  stamped.name = 'Moulded party seat'
  api.custom('stamped', stamped)
  for (const side of both)
    api.custom(
      'rolled' + side,
      surface(rows.length - 1, 3, (u, v) => {
        const j = Math.round(v * (rows.length - 1)),
          i = side === 1 ? 1 - u : u
        const [w, y, z, a, b] = rows[j],
          [, dy, dz] = shell[rows.length * 2 - 1 - j]
        return [
          (w + 0.14 * Math.sin(i * pi)) * side,
          y * (1 - i) + i * dy + a,
          z * (1 - i) + i * dz + b,
        ]
      }),
    )
  api.custom(
    'trumpet',
    lathe(
      [
        [0, 0],
        [0.28, 0],
        [0.31, 0.019],
        [0.38, 0.898],
        [0.41, 0.945],
        [0.405, 0.984],
        [0.378, 1],
        [0.359, 0.972],
        [0.36, 0.91],
        [0.271, 0.064],
        [0, 0.064],
      ],
      20,
    ),
  )
  api.custom(
    'dish',
    lathe(
      [
        [0, 0],
        [0.33, 0],
        [0.37, 0.008],
        [0.46, 0.054],
        [0.485, 0.066],
        [0.5, 0.068],
        [0.5, 0.081],
        [0.47, 0.083],
        [0.437, 0.071],
        [0.36, 0.035],
        [0.28, 0.021],
        [0, 0.021],
      ],
      28,
    ),
  )
  api.custom(
    'goblet',
    lathe(
      [
        [0, -0.5],
        [0.4, -0.5],
        [0.468, -0.45],
        [0.5, 0.42],
        [0.49, 0.47],
        [0.45, 0.5],
        [0, 0.5],
      ],
      40,
    ),
  )
  api.custom(
    'latex',
    lathe(
      [
        [0, -0.55],
        [0.033, -0.55],
        [0.057, -0.48],
        [0.21, -0.34],
        [0.36, -0.21],
        [0.438, -0.07],
        [0.459, 0.07],
        [0.431, 0.21],
        [0.357, 0.303],
        [0.268, 0.375],
        [0.156, 0.42],
        [0.074, 0.432],
        [0, 0.437],
      ],
      40,
    ),
  )
  const wax = lathe(
    [
      [0, 0],
      [0.48, 0],
      [0.48, 0.982],
      [0.4, 1],
      [0.19, 0.953],
      [0, 0.951],
    ],
    12,
  )
  wax.name = 'Wax candle shaft'
  api.custom('wax', wax)
  api.custom(
    'flame',
    lathe(
      [
        [0, 0],
        [0.25, 0.084],
        [0.31, 0.3],
        [0.23, 0.57],
        [0, 1],
      ],
      12,
    ),
  )
  api.custom(
    'pennant',
    surface(
      4,
      5,
      (u, v) => [(u - 0.5) * (1 - v), -v, 0.043 * Math.sin(7 * u) * v + 0.091 * v * v],
      true,
    ),
  )
  api.custom(
    'velvet',
    surface(18, 130, (u, v) => {
      const t = u * 2 * pi * 11 + 0.47 * Math.sin(13 * u + 4 * v) + 0.24 * Math.cos(41 * u - 3 * v)
      return [
        u - 0.5,
        v - 0.5 + 0.007 * Math.cos(t) * (1 - v),
        0.54 * Math.sin(t) + 0.18 * Math.sin(2 * t + 1.2) + 0.28 * Math.sin(v * 3 + pi * u),
      ]
    }),
  )
  api.custom(
    'pleat',
    surface(
      6,
      144,
      (u, v) => {
        const t = u * 2 * pi * 18 + 0.29 * Math.sin(37 * u + 3 * v)
        return [
          u - 0.5,
          v - 0.5 + 0.026 * Math.sin(16 * u) * Math.pow(1 - v, 6),
          (0.71 * Math.sin(t) + 0.22 * Math.sin(2 * t + 1.2)) * (1 - v * v),
        ]
      },
      true,
    ),
  )
}
function seat(api, x, z, yaw, color, s = 1) {
  const f = local(api, x, z, yaw, s)
  f.put('stamped', 0, 0, 0, 1, 1, 1, color, 29)
  for (const a of both) {
    f.put('rolled' + a, 0, 0, 0, 1, 1, 1, color, 29)
    f.rod([a * 5.5, 16.45, -5.3], [a * 5.5, 16.13, 5.97], 0.5, nickel, 6)
    for (const b of both) {
      f.rod([a * 7.42, 0.42, b * 7.7], [a * 5.51, 15.78, b * 4.81], 0.54, nickel, 6)
      f.cyl(a * 7.41, 0.42, b * 7.66, 1.4, 0.84, black)
      f.cyl(a * 5.52, 15.79, b * 4.81, 1.35, 1.46, nickel, 6)
      f.shade(a * 7.42, 0.05, b * 7.7, 4.96, 5.54, 0.84)
      f.dot(a * 5.45, b < 0 ? 18.24 : 17.39, b * 4.9, 0.45, 0.28, 0.45, black, 6)
    }
    f.rod([-5.61, 15.8, a * 4.95], [5.61, 15.8, a * 4.95], 0.38, nickel, 6)
    f.rod([-6.6, 8.8, a * 5.81], [6.6, 8.8, a * 5.81], 0.23, nickel, 6)
  }
  f.shade(1, 0.035, 1, 38, 37, 0.72)
  f.shade(3, 0.031, 4, 52, 42, 0.25)
  f.slab(0, -0.67, 16, 17.5, 15.7, 18)
  f.slab(0, -8.7, 15.8, 3.36, 18, 33)
  for (const a of both) for (const b of both) f.slab(a * 6.55, b * 6.55, 2.5, 2.5, 0, 16)
}
function drape(api, x, z, yaw, width, base = 7, top = 196, color = 0xa62f34) {
  const f = local(api, x, z, yaw)
  f.put('velvet', 0, (top + base) / 2, 0, width, top - base, 6.7, color, 28)
  f.box(0, (top + base) / 2, -6.2, width, top - base, 1.1, 0x682326, 28)
  f.rod([-width / 2, top, -2], [width / 2, top, -2], 1.7, brass, 6)
  f.soft(0, top + 2, 1.5, width + 1.7, 7.5, 12, 0x753638)
  if (base < 24) f.slab(0, 0, width, 9, 0, top)
}
function hanging(api, lights, x, y, z, width = 16) {
  const { cyl, h } = api
  cyl(x, h - 1.55, z, 7, 2.76, black, 6)
  cyl(x, (h + y) / 2, z, 0.53, h - y, 0x533b2e)
  const height = width * 1.81
  cyl(x, y, z, width, height, 0xffe4b1, 11)
  for (const side of both) cyl(x, y + height * 0.49 * side, z, width * 1.06, 1.33, brass, 6)
  cyl(x, y - height * 0.52, z, width * 0.93, 1.09, 0xfff2cd, 12)
  cyl(x, y + height * 0.55, z, width * 0.42, 3.33, 0x6d4631, 6)
  lights.point(x, y - 5, z, width * 7.2, 0xffbc78, 0.44)
}
function flags(api, x, z, yaw, width, y, sag, colorOffset = 0) {
  const f = local(api, x, z, yaw)
  const n = 2 * Math.floor(width / 55) + 1
  const span = width / (n + 1)
  const a = (t) => [width * t, y + sag * (4 * t * t - 1), 0]
  for (let i = 0; i <= n; ++i) {
    const t = i / (n + 1) - 0.5
    f.rod(a(t), a(t + 1 / (n + 1)), 0.27, oxblood)
    if (i === 0) continue
    f.put(
      'pennant',
      ...a(t),
      span * 0.83,
      span,
      span,
      colors[(i + colorOffset) % 6],
      28,
      0,
      Math.cos(i) * 0.14,
      Math.atan((8 * t * sag) / width),
    )
  }
}
// Anchors, knots and ribbons are co-located with the bulb profile.
function bouquet(api, x, z, y = 118, count = 5, size = 1, solo = false) {
  const { put, path, cyl, shade } = api
  cyl(x, 1.83, z, 7, 3.66, oxblood, 29)
  shade(x, 0.06, z, 18, 14, 0.7)
  for (let j = 0; j < count; j++) {
    const t = j * 2.4,
      radius = j === 0 ? 0 : 13.9 * size
    const u = x + Math.sin(t) * radius,
      v = z + Math.cos(t) * radius
    const w = size * (16.5 + Math.sin(t)),
      b = y + (j === 0 ? 18 : j % 2 ? 0 : -19) * size
    const color = solo ? 0xc52a26 : colors[j % 6]
    put('latex', u, b, v, w, w * 1.24, w, color, 27, 0)
    const knot = b - 0.682 * w
    put('cone', u, knot - 0.51, v, 1.1, 1.85, 1.1, color, 27)
    path(
      [
        [x, 3.2, z],
        [x + 3 + 0.36 * (u - x), knot * 0.49, z - 2 + (v - z) * 0.29],
        [u, knot, v],
      ],
      0.083 * size,
      ivory,
      0,
      8,
    )
  }
  groundedThread(
    api,
    [
      [x, 3.4, z],
      [x + 3, 2, z + 2],
      [x + 5, 0.27, z + 7],
      [x + 14, 0.21, z + 9],
      [x + 21, 0.24, z + 6],
      [x + 25, 0.3, z + 8],
    ],
    0.145,
    19,
  )
}
function cloth(api, x, z, len) {
  const { put, box, cyl, shade, slab } = api
  // Cover the hard board with an inch of rolled linen. The turned
  // edge is part of the skirt so its normal follows the curve to level.
  const roll = 1.14
  put('slab', x, 30.19, z, 49.11 - 2 * roll, 0.02, len + 0.11 - 2 * roll, ivory, 28)
  slab(x, z, 49, len, 0, 30.2)
  box(x, 28.63, z, 47.3, 0.83, len - 1.7, oxblood)
  // Cut a full rectangular cloth. As it wraps the apron each corner
  // has twenty-four extra inches of hem to gather below a single point.
  // Four quarter fans carry this surplus out and down. Give each fan a
  // different bias and tuck so that it drops under its own weight.
  const surplus = 24,
    perimeter = 2 * (49 + len) + 4 * surplus
  const ends = [
    [1, 1],
    [1, -1],
    [-1, -1],
    [-1, 1],
  ]
  function fold(u, v, bend) {
    const inset = roll * (1 - Math.cos(bend))
    let walk = u * perimeter
    const drop = 1 - v,
      hang = Math.pow(drop, 0.81)
    for (let k = 0; k < 4; k++) {
      const [sx, sz] = ends[k]
      const short = k % 2 === 0
      const side = short ? 49 : len
      if (walk > side + surplus && k < 3) {
        walk -= side + surplus
        continue
      }
      const half = len * 0.5
      let x, z
      const y = 30.2 - roll * v * (1 - Math.sin(bend))
      if (walk > side) {
        const cut = Math.min(1, (walk - side) / surplus)
        const fan = short ? cut : 1 - cut
        const wave = Math.sin(fan * pi)
        const bias = [-0.34, 0.24, -0.25, 0.32][k]
        const angle = fan * pi * 0.5 + bias * wave * hang
        const turn = fan * pi * (5.44 + 0.18 * k) + k * 1.27 + 0.27 * drop
        const tuck = 2.8 * Math.sin(turn) + 1.27 * Math.cos(1.79 * turn + 0.74)
        const radius = 0.21 + hang * Math.pow(wave, 0.83) * (5.36 + tuck)
        const h = y - drop * (19.54 + wave * (6.57 - 0.31 * tuck))
        x = sx * (24.345 - inset + Math.sin(angle) * radius)
        z = sz * (half - 0.155 - inset + Math.cos(angle) * radius)
        return [x, h, z]
      }
      const along = Math.min(walk, side - walk)
      const drift = walk / side
      const cross = walk + k * 59
      const free = 1 - Math.exp(-along * 0.24)
      const corner = Math.exp(-along * 0.27)
      const loose =
        0.61 * Math.sin(cross * 0.42 + 0.74 * Math.sin(0.71 * cross) + drop * 0.27) +
        0.34 * Math.cos(0.82 * cross - 0.47 * drop) +
        0.19 * Math.sin(1.49 * cross + drop)
      // At the chairs the cloth lies against the table, opening into
      // deep folds only at the short ends and near the unoccupied corners.
      const pinch = short ? 1.37 : Math.min(1.25, corner * 4 + 0.38)
      const spread = 0.055 - inset + free * hang * (loose * pinch + 0.11)
      const stretch = (2 * drift - 1) * (side * 0.5 - 0.155 - inset)
      const h =
        y -
        drop *
          (19.54 +
            free * (loose * 0.49 + 1.35 * Math.sin(0.081 * cross) + 0.73 * Math.cos(0.21 * cross)))
      x = sx * (short ? stretch : 24.5 + spread)
      z = sz * (short ? half + spread : stretch)
      return [x, h, z]
    }
  }
  // Use the same fold field for the stitched hem and its carrier.
  const skirt = surface(
    16,
    perimeter,
    (u, v) => {
      const row = v * 16
      return fold(u, Math.min(1, row / 11), (Math.max(0, row - 11) * pi) / 10)
    },
    true,
  )
  // Preserve the length of the printed figures down each fold.
  const uv = skirt.attributes.uv
  for (let i = 0; i < uv.count; i++) {
    const row = uv.getY(i) * 16
    uv.setY(i, row <= 11 ? row / 12 : 11 / 12 + (row - 11) / 60)
  }
  skirt.name = 'Banquet skirt'
  api.custom('banquetSkirt', skirt)
  const hem = surface(
    1,
    perimeter,
    (u, v) => {
      // Thorny folds at the corners need an offset perpendicular to
      // the sewn surface. Interpolate the actual mesh along each rib.
      const i = Math.round(u * perimeter),
        j = i + perimeter + 1
      const t = (0.065 + 0.014 * v) * 11
      const along = (attr) =>
        new T.Vector3()
          .fromBufferAttribute(attr, i)
          .lerp(new T.Vector3().fromBufferAttribute(attr, j), t)
      const { position, normal } = skirt.attributes
      return along(position).addScaledVector(along(normal).normalize(), 0.041).toArray()
    },
    true,
  )
  hem.name = 'Banquet hem'
  api.custom('banquetHem', hem)
  put('banquetSkirt', x, 0, z, 1, 1, 1, ivory, 28)
  put('banquetHem', x, 0, z, 1, 1, 1, 0x9b553c, 28)
  for (const s of both) {
    for (const b of both) {
      cyl(x + 18 * s, 14, z + b * (len * 0.5 - 7), 2.25, 28, greyMetal, 6)
      shade(x + 18 * s, 0.035, z + b * (len * 0.5 - 7), 10.4, 11.8, 0.94)
    }
  }
  shade(x, 0.036, z, 124, len * 1.44, 0.83)
  shade(x, 0.032, z, 94, len * 1.36, 0.65)
}
const greyMetal = 0x797570
function place(api, x, z, dir, index) {
  const tint = colors[index % 6]
  const f = local(
    api,
    x + 0.54 * Math.cos(index * 8),
    z + 0.84 * Math.sin(index * 5),
    (-dir * pi) / 2 + 0.06 * Math.cos(index * 3),
    1,
    30.24,
  )
  f.shade(0, 0.014, 0, 16.6, 14, 0.81)
  f.shade(-4, 0.017, 7, 8, 9, 0.73)
  f.shade(-7, 0.012, 0.23, 2.1, 9.32, 0.66)
  if (index % 3 === 1) f.shade(-1.6, 0.012, 6, 7.68, 7.96, 0.37, 2)
  f.put('dish', 0, 0, 0, 9.84, 9.84, 9.84, 0xfff1ca, 29)
  f.put('rim', 0, 0.789, 0, 8.99, 8.99, 8.99, tint, 29, pi / 2)
  f.box(7.41, 0.041, 0, 3.72, 0.08, 7.19, tint, 28, 0, 0.091)
  f.box(7.38, 0.114, 0.68, 3.92, 0.16, 4.9, tint, 28, 0, 0.091)
  f.rod([-7, 0.17, -3.4], [-7, 0.42, 1.42], 0.165, nickel, 6, true)
  for (let i = -1; i < 3; i++)
    f.rod([-7 + 0.22 * i, 0.39, 1.1], [-7 + 0.22 * i, 0.44, 2.9], 0.082, nickel, 6, true)
  f.box(-6.89, 0.42, 1.22, 1, 0.174, 0.72, nickel, 6)
  f.put('trumpet', -4, 0, 7, 4.11, 4.5, 4.11, tint, 29)
  for (const h of [2.8, 3.21, 4.3])
    f.put('trim', -4, h, 7, h > 4 ? 3.29 : 3.04, h > 4 ? 3.29 : 3.04, 2.7, ivory, 0, pi / 2)
  f.cyl(-4, 2.39, 7, 2.78, 0.12, 0x572b1e, 29)
  f.rod([-3.8, 2.4, 6.31], [-4.66, 6.2, 7.41], 0.119, ivory)
  f.rod([-4.66, 6.2, 7.41], [-5.54, 6.51, 7.31], 0.117, oxblood)
}
function cake(api, lights, x, z, y = 30.22, s = 1) {
  const f = local(api, x, z, 0, s, y)
  f.shade(0, 0.028, 0, 25, 27, 0.81)
  f.put('drum', 0, 0.36, 0, 19.45, 0.72, 19.45, brass, 6)
  f.put('trim', 0, 0.54, 0, 19.32, 19.32, 19.32, ivory, 29, pi / 2)
  f.put('goblet', 0, 4, 0, 17.4, 6.5, 17.4, 0xf4a6a1, 28)
  f.put('goblet', 0, 7.21, 0, 17.47, 0.46, 17.47, 0xffedd1)
  f.put('goblet', 0, 9.33, 0, 10.7, 3.75, 10.7, 0xfbdfab)
  for (let i = 0; i < 40; i++) {
    const a = (pi * i) / 20,
      u = Math.sin(a),
      v = Math.cos(a)
    f.dot(u * 7.37, 1.28, v * 7.37, 1.72, 1.16, 1.7, ivory)
    f.dot(u * 8.21, 7.33, v * 8.21, 1.62, 1.14, 1.62, ivory)
    const drop = 1.28 + 0.57 * Math.cos(5 * a) + 0.61 * Math.sin(11 * a)
    f.dot(u * 8.47, 7.08 - drop * 0.46, v * 8.47, 1.02, drop + 0.41, 1.06, ivory)
    f.dot(u * 4.82, 11.28, v * 4.82, 0.84, 0.75, 0.84, ivory)
    if (i % 4 === 0) {
      f.put('orb', u * 6.62, 8.11, v * 6.62, 1.68, 1.67, 1.68, 0xd62922, 29)
      f.rod([u * 6.62, 8.81, v * 6.62], [u * 6.96 + 0.31, 9.6, v * 6.73], 0.053, 0x72301a)
    }
  }
  for (let j = 0; j < 7; j++) {
    const a = (pi * j) / 3,
      u = j === 6 ? 0 : 3.22 * Math.sin(a),
      v = j === 6 ? 0 : 3.22 * Math.cos(a)
    const l = j === 6 ? 5.5 : 4.2,
      b = 11.21 + l
    f.put('wax', u, 11.21, v, 0.53, l, 0.53, colors[j % 6], 29)
    for (let k = 0; k < 5; k++) f.cyl(u, 11.72 + k * 0.64, v, 0.533, 0.18, ivory)
    f.cyl(u, b + 0.08, v, 0.082, 0.39, black)
    f.put('flame', u, b + 0.15, v, 0.87, 1.39, 0.87, 0xff9a26, 13, 0, 0, Math.sin(j) * 0.12)
    f.put('flame', u, b + 0.13, v, 0.92, 0.96, 0.92, 0xffe99e, 12)
    lights.point(...f.at(u, b + 0.65, v), 10 * s, 0xff9a2d, 0.47)
  }
  f.light(0, 18, 0, 0xff9b39, 50, 1.22)
}

// Cut 1.15 inch strips and twist alternate links. The total sag is in
// inches, rather than a texture running across the ceiling.
function swags(api, z, sag, yaw = 0, chain = false, width = 680, high = 201) {
  const f = local(api, 0, z, yaw)
  const n = Math.round(width / 6)
  const point = (u) => [width * (u - 0.5), high - 4 * sag * u * (1 - u), 0]
  if (chain) {
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n
      const slope = (4 * sag * (2 * u - 1)) / width
      f.put(
        'barrelLink',
        ...point(u),
        8.57 * Math.hypot(1, slope),
        4.3,
        4.3,
        i % 2 ? oxblood : ivory,
        28,
        i % 2 ? 0.31 : 1.43,
        0,
        Math.atan(slope),
      )
    }
  } else {
    const name = 'streamer' + z
    api.custom(
      name,
      surface(
        1,
        112,
        (u, v) => {
          const a = u * 7 * pi,
            z = 8 * (v - 0.5),
            p = point(u)
          return [p[0], p[1] + z * Math.cos(a), p[2] + z * Math.sin(a)]
        },
        true,
      ),
    )
    f.put(name, 0, 0, 0, 1, 1, 1, oxblood, 28)
    f.put(name, 0, 8.18, 0, 1, 1, 1, ivory, 28)
  }
  for (const s of both) f.rod([s * width * 0.5, high, -1], [s * width * 0.5, 222, -1], 0.22, black)
}
function clerestory(api, z, daylight) {
  const { box, put } = api
  const x = -347
  box(x, 165, z, 5, 108, 171, 0x6a4533)
  box(x + 2.84, 165, z, 1.31, 103, 164, daylight ? 0x82a5b9 : 0x41627c, 12)
  for (const a of [-1, 0, 1]) box(x + 4, 165, z + a * 54, 2, 104, 2.1, ivory)
  box(x + 4, 148, z, 2, 1.7, 162, ivory)
  put('velvet', x + 10, 165, z, 164, 107, 4.7, daylight ? 0xb2cdde : 0x7995a7, 30, 0, pi / 2)
  put('velvet', x + 16, 122, z, 166, 27, 3.9, ivory, 28, 0, pi / 2)
  for (const s of both) box(x + 17, 166, z + s * 84, 26.5, 112, 4.1, 0xaa854c)
  api.light?.(x + 29, 155, z, 0x80bcff, 216, 0.85, 16, 128)
}
function urn(api, x, z, y) {
  const { put, cyl, box } = api
  cyl(x, y + 1.42, z, 12.5, 2.84, black)
  cyl(x, y + 11, z, 12, 17, 0x978572, 6)
  for (const p of [3.1, 5.7, 17.3]) {
    put('trim', x, y + p, z, 12.14, 12.14, 8, 0xcab89f, 6, pi / 2)
  }
  box(x - 6, y + 12, z, 1.21, 6.63, 1.86, black)
  box(x - 6.51, y + 12.3, z, 0.55, 5.89, 0.84, 0x947655, 6)
  box(x - 6.1, y + 2.2, z, 0.8, 0.61, 0.92, 0xf76436, 12)
  api.shade(x, y + 0.037, z, 18, 17, 0.77)
  cyl(x, y + 19, z, 13, 1.1, 0xcdc8af, 6)
  put('orb', x, y + 20.11, z, 4, 2.37, 4, black)
  for (const s of both) {
    box(x, y + 14.76, z + s * 6.39, 1.63, 2.18, 2.1, black)
    box(x, y + 16, z + s * 7.54, 1.81, 1.6, 4.5, black)
  }
  box(x - 7, y + 5, z, 2.96, 1.41, 1.61, nickel, 6)
  cyl(x - 8, y + 4, z, 1.51, 2.87, nickel, 6)
  box(x - 8, y + 6.13, z, 1.2, 2.77, 2.35, black)
}
function banquet(api, lights) {
  const { put, box, cyl, path, slab, shade } = api
  for (const z of [-255, -85, 85, 255]) clerestory(api, z, true)
  for (const x of [-131, 130]) for (const z of [-218, 0, 218]) hanging(api, lights, x, 155, z)
  swags(api, 120, 99, 0, true)
  swags(api, -77, 69, 0.1)
  swags(api, -238, 82, 0.08, true)
  const x = -117,
    z = 81
  cloth(api, x, z, 205)
  // Deliberately break the row at the cake, leaving one chair pulled back.
  for (const s of both)
    for (let j = 0; j < 7; j++) {
      const pos = z - 84 + j * 28
      const skew = j === 5 && s === 1 ? 0.21 : Math.sin(j * 7 + s) * 0.04
      seat(api, x + s * (34.5 + (j === 5 && s === 1 ? 8 : 0)), pos, (-s * pi) / 2 + skew, 0xd15a2c)
      if (j !== 5 && (j % 2 === 0 || s < 0)) place(api, x + s * 15.3, pos, s, j)
    }
  cake(api, lights, x, z + 56)
  groundedThread(
    api,
    [
      [x - 5, 30.48, z + 64],
      [x - 4.7, 30.48, z + 80],
      [x + 1, 30.48, z + 97],
      [x + 0.4, 30.48, z + 101],
      [x, 30.15, z + 103],
      [x, 23, z + 103.4],
      [x - 2, 6, z + 104],
      [x + 0.2, 0.35, z + 106],
      [x + 14, 0.16, z + 111],
    ],
    0.192,
  )
  bouquet(api, -179, 52, 81, 2, 1.19, true)
  bouquet(api, 227, -279, 104, 2, 1, true)
  bouquet(api, -258, -197, 126, 1, 1, true)
  // Hot water service along the far wall.
  box(312, 16, -44, 39, 32, 185, 0x79253b, 28)
  slab(312, -44, 39, 185, 0, 32)
  box(312, 32.61, -44, 41, 1.22, 187, ivory, 28)
  put('pleat', 290.8, 16.67, -44, 186, 31.64, 2.09, 0xb8273b, 28, 0, -pi / 2)
  for (const s of both)
    put('pleat', 312, 16.67, -44 + s * 93.33, 41, 31.64, 1.52, oxblood, 28, 0, s < 0 ? pi : 0)
  shade(307, 0.039, -44, 88, 281, 0.88)
  box(353.52, 22, -72, 1.16, 5, 3.2, ivory)
  for (const h of [21, 23]) box(352.52, h, -72, 1.83, 1.24, 1.17, black)
  for (const a of [-83, -49]) {
    urn(api, 308, a, 33.22)
    path(
      [
        [312, 34.4, a],
        [317, 33.67, a + 2],
        [323, 33.62, a],
        [330, 33.75, a],
        [336, 27, a],
        [339, 12, a],
        [345, 9, -70],
        [351.9, a === -83 ? 23 : 21, -72],
      ],
      0.29,
      black,
      0,
      32,
    )
  }
  box(353, 69, -56, 2, 28, 52, 0x69372b, 10)
  box(351.4, 69, -56, 1.63, 24, 48, 0x8a452e, 10)
  for (let j = -4; j <= 4; j++) box(350.38, 69 + j * 2.36, -56, 1, 0.18, 47, brass, 6)
  for (const s of both) {
    const a = -56 + s * 51
    box(353, 74, a, 4, 19, 8, 0x573128, 10)
    cyl(348, 72, a, 7.5, 18, 0xffbb74, 12)
    for (const i of both) cyl(348, 72 + i * 9, a, 8.12, 1.29, brass, 6)
    api.light?.(331, 71, a, 0xffc986, 151, 1.24)
    lights.point(345, 72, a, 44, 0xffbd66, 0.42)
  }
  for (let j = 0; j < 8; j++) {
    const pos = -20 + 7.7 * j
    for (let i = 0; i < (j === 6 ? 1 : 3); i++)
      put('trumpet', 305, 33.22 + i * 0.69, pos, 5.33, 4.6, 5.33, ivory, 29)
    shade(305, 33.26, pos, 8, 8, 0.53)
  }
}

// The TV still receives the wall sets' common feed. Its rest position is
// shared with the instanced phosphor glass in liminalSignal.
function tvCart(api, lights) {
  const { x, z, scale, notch } = television
  const base = local(api, x, z, 0, scale)
  const f = local(api, x, z, 0, scale, -scale * notch)
  for (const a of both)
    for (const b of both) {
      base.put('barrel', a * 14, 1.88, b * 9, 3.75, 1.91, 3.75, black, 0, 0, 0, pi / 2)
      base.cyl(a * 14, 3.2, b * 9, 1.32, 3.21, nickel, 6)
      base.soft(a * 14, 19 - notch * 0.5, b * 9, 2.12, 29 - notch, 2.14, black, 6)
      base.shade(a * 14, 0.037, b * 9, 9, 8, 0.71)
    }
  base.shade(0, 0.04, 0, 66, 53, 0.81)
  base.slab(0, 0, 32, 23, 0, 57 - notch)
  base.soft(0, 6, 0, 32, 2.07, 22.4, 0x25242b, 6)
  f.soft(0, 31.7, 0, 32, 2.07, 22.4, 0x25242b, 6)
  base.soft(0, 9.1, 1, 24, 4.12, 14, 0x433e3b, 6)
  base.box(-3, 9.16, 8.2, 13, 1.75, 0.8, black)
  base.box(8, 9.8, 8.12, 2.7, 0.72, 0.7, 0x74998a, 12)
  for (let j = 0; j < 4; j++) base.box(4 + j, 8.37, 8.12, 0.51, 0.34, 0.64, 0x75706e, 6)
  f.soft(0, 34, 0, 27, 2.43, 18.7, black)
  f.soft(0, 45.28, 6, 29.3, 22.5, 10, 0x403e41, 29)
  f.soft(0, 45, -2, 25.5, 19.6, 9, 0x32302e)
  f.soft(0, 45, -7, 18.2, 12.2, 6, black)
  for (const s of both) {
    for (let i = 0; i < 18; i++) f.box(s * 12.88, 40.7 + i * 0.61, -2, 0.38, 0.31, 6.22, black)
    for (let i = 0; i < 4; i++) f.box(s * 11.6, 35.75 + i * 0.34, 11.17, 3.27, 0.16, 0.46, black)
  }
  f.soft(0, 46.55, 11, 27.3, 18.79, 1.83, 0x18171b)
  f.soft(0, 46.55, 11.96, 25, 17.69, 0.76, 0x12151a, 20)
  f.box(7, 36.2, 11.18, 1.32, 0.54, 0.56, 0x9f1d18, 13)
  f.box(0, 36.32, 11.22, 4.66, 0.86, 0.41, 0x80735c, 6)
  api.box(-191, 14, -353.2, 3.34, 5.12, 1, ivory)
  api.box(-191, 14, -352.3, 1.48, 1.98, 1.5, black)
  api.path(
    [
      f.at(0, 41, -10),
      [-155, 15, -332],
      [-169, 1, -331],
      [-186, 0.44, -337],
      [-191, 4, -348],
      [-191, 14, -352],
    ],
    0.35,
    black,
    0,
    27,
  )
  f.light(0, 47, 16, 0x699ffe, 70, 1.65)
  lights.point(...f.at(0, 46.55, 14), 88, 0x679ef9, 0.38)
}
function folding(api, x, z, yaw, count) {
  const f = local(api, x, z, yaw)
  for (let i = 0; i < count; i++) {
    const u = i * 3.2
    const foyer = api.col === 0
    if (foyer) f.put('chairFrame', 0, 0, u, 1, 1, 1, nickel, 6)
    for (const a of both) {
      if (!foyer)
        f.path(
          [
            [a * 8.6, 0.44, u + 6.2],
            [a * 8.6, 35.6, u + 1],
            [a * 7.6, 37.1, u],
            [0, 37.8, u],
          ],
          0.59,
          nickel,
          6,
          22,
        )
      f.rod([a * 7.11, 2, u + 5.8], [a * 7.11, 28, u + 2.2], 0.48, nickel, 6)
      f.cyl(a * 8.6, 0.81, u + 6.2, 1.6, 1.6, black)
      f.shade(a * 8.6, 0.038, u + 6.2, 5, 9, 0.6)
      if (!foyer) continue
      f.cyl(a * 7.11, 1.54, u + 5.86, 1.42, 2.94, black)
      f.soft(a * 7.88, 12.72, u + 4.27, 1.8, 5.1, 0.66, 0x6c5540, 6, -0.14)
      for (const h of [11.2, 14.22])
        f.dot(a * 7.88, h, u + 4.77 - 0.14 * (h - 12.72), 0.71, 0.71, 0.53, nickel, 6)
    }
    f.rod([-8.6, 6, u + 5.6], [8.6, 6, u + 5.6], 0.44, nickel, 6)
    if (foyer) f.rod([-7.11, 9.7, u + 4.75], [7.11, 9.7, u + 4.75], 0.39, nickel, 6)
    f.put(
      'cushion',
      0,
      31.8,
      u + 0.81,
      16.2,
      7.9,
      1.5,
      foyer ? 0x9c7956 : 0x916744,
      foyer ? 29 : 18,
      -0.14,
    )
    f.put(
      'cushion',
      0,
      19.1,
      u + 2.82,
      14.1,
      15.6,
      1.65,
      foyer ? 0xc39468 : 0xa06948,
      foyer ? 29 : 18,
      -0.14,
    )
  }
  f.shade(0, 0.034, 6, 37, 25, 0.58)
  f.slab(0, 6, 18, count * 3.2 + 5.6, 0, 38)
}
function screening(api, lights) {
  const { box, solid, shade } = api
  // A shallow second chamber, with a wired-glass view into the upper
  // social hall. This low ceiling compresses the service entrance.
  for (const s of both) {
    const x = s * 208
    solid(x, 59, 118, 292, 118, 7, 0xb1503b)
    box(x, 3, 118, 292.3, 6, 8.72, 0x713328)
    box(x, 149, 118, 292, 62, 7, 0xe1ae61)
  }
  box(0, 149, 118, 125, 62, 7, 0xe1ae61)
  box(0, 118.7, -121, 707, 5.4, 471, 0xc2ac99, 3)
  api.slab(0, -121, 707, 471, 116, 122)
  box(0, 201, 118, 708, 42, 7, 0xd59852)
  hanging(api, lights, 0, 166, 236)
  swags(api, 293, 72, 0, true)
  swags(api, 171, 52, 0, false)
  // Tangled ribbon and reel, on a round table just out of the draft.
  const x = -158,
    z = -232
  for (const r of [9, 10, 11]) api.cyl(x, (11 - r) * 0.65 + 0.33, z, r * 2, 0.66, nickel, 6)
  api.cyl(x, 16, z, 4.28, 29, brass, 6)
  api.custom(
    'reelTable',
    lathe(
      [
        [0, -2.21],
        [22.55, -2.21],
        [23.08, -2.09],
        [23.48, -1.86],
        [23.62, -1.54],
        [23.62, -0.81],
        [23.55, -0.53],
        [23.26, -0.24],
        [22.97, -0.07],
        [22.53, 0],
        [0, 0],
      ],
      84,
    ),
  )
  api.put('reelTable', x, 31.145, z, 1, 1, 1, 0x885439, 29)
  api.put('rim', x, 30.13, z, 47.12, 47.12, 39.7, brass, 6, pi / 2)
  api.slab(x, z, 47, 47, 0, 31)
  api.cyl(x + 12, 33.61, z, 3.1, 4.94, oxblood, 28)
  for (let j = 0; j < 11; j++) api.cyl(x + 12, 31.8 + j * 0.38, z, 3.16, 0.16, 0xd1423e, 28)
  shade(x + 12, 31.19, z, 9, 9, 0.82)
  api.cyl(x + 12, 36.39, z, 0.94, 0.26, black, 6)
  for (const y of [31.42, 36.1]) api.cyl(x + 12, y, z, 3.52, 0.55, 0x695136, 10)
  api.path(
    [
      [x + 11, 32, z],
      [x + 14, 31.25, z + 3],
      [x + 12, 31.22, z + 6],
      [x + 7, 31.26, z + 6],
      [x + 4, 31.26, z + 14],
      [x + 7, 31.24, z + 21.4],
      [x + 7.1, 30.61, z + 22.7],
      [x + 7.41, 18, z + 23.38],
      [x + 6, 0.2, z + 24],
    ],
    0.163,
    oxblood,
    0,
    42,
  )
  shade(x, 0.035, z, 75, 75, 0.76)
  seat(api, x, z + 33, pi - 0.096, 0xb9552c)
  tvCart(api, lights)
  // Bend each back from one tube. Keep its specular stripe continuous
  // across the crown and around the corners.
  const bend = [
    [8.6, 0.44, 6.2],
    [8.6, 32.8, 1.42],
    [8.6, 35.6, 1],
    [7.6, 37.1, 0],
    [5.1, 37.67, 0],
  ]
  const rail = new T.CatmullRomCurve3(
    [...bend, [0, 37.8, 0], ...bend.map(([a, b, d]) => [-a, b, d]).reverse()].map(
      ([a, b, d]) => new T.Vector3(a, b, d),
    ),
  )
  api.custom('chairFrame', new T.TubeGeometry(rail, 48, 0.59, 8))
  folding(api, -103, -348, 0.31, 3)
  folding(api, -78, -346, -0.13, 4)
  bouquet(api, -120, -342, 72, 1, 0.84, true)
  api.light?.(-172, 79, -199, 0xffca89, 141, 0.78)
  api.light?.(-71, 55, -308, 0xffc989, 86, 0.41)
  api.shade(-92, 0.052, -337, 69, 47, 0.96)
  api.shade(-93, 17, -353.66, 88, 74, 0.73, 1)
  api.shade(-151, 31, -353.7, 74, 104, 0.77, 1)
  // Propped swing leaf, kickplate and half spindle on the service side.
  for (const s of both) {
    // The inactive leaf folds completely into the left reveal.
    const jamb = s < 0 ? -7 : 0
    box(jamb + s * 48.7, 49, -354, 8.2, 98, 11, 0x583021, 23)
    api.slab(jamb + s * 48.7, -354, 8.2, 11, 0, 98)
    box(jamb + s * 43.97, 49, -354, 1.31, 98, 9.8, 0x261918, 23)
    box(jamb + s * 44.32, 3, -354, 2, 6, 11.7, 0x311e18, 6)
  }
  const door = local(api, 43.18, -331, -0.051)
  door.soft(0, 49, 0, 2.72, 98, 44, 0x7e4d2e, 23)
  door.slab(0, 0, 3.01, 44, 0, 98)
  door.box(-1.49, 8.5, 0, 0.24, 16, 43, 0x847e71, 6)
  door.box(-1.46, 39, 16, 0.242, 12, 2.92, 0x896e47, 6)
  door.rod([-1.5, 39, 16], [-4.1, 39, 16], 0.53, brass, 6)
  door.dot(-4.2, 39, 16, 2.62, 3.23, 3.29, brass, 6)
  door.box(-1.47, 68, 0, 0.25, 33, 21, 0x302522, 6)
  door.box(-1.62, 68, 0, 0.11, 30, 18, 0x33454a, 20)
  api.light?.(0, 76, -343, 0x70b9ed, 147, 0.76)
  api.box(0, 113, -11, 42, 1.13, 10, 0xffd193, 11)
  // Recessed observation booth. The party beyond the safety glass has
  // its own lights, folded seats, backdrop and interlocking paper chain.
  const pane = local(api, -278, -282)
  pane.slab(0, 0, 152, 7, 0, 116)
  pane.box(0, 18, 0, 152, 36, 7, 0xaf5447)
  pane.box(0, 105, 0, 152, 22, 7, 0xaf5447)
  pane.box(0, 3, 0, 152, 6, 8.6, 0x682d22, 10)
  for (const side of both) {
    pane.box(68 * side, 65, 0, 16, 58, 7, 0xaf5447)
    pane.box(60 * side, 65, 0, 4, 58, 11, 0x462724, 10)
    pane.box(0, 65 + 29 * side, 0, 124, 4, 11.2, 0x462724, 10)
    pane.box(57.86 * side, 65, 0, 0.45, 54, 4.11, brass, 6)
    pane.box(0, 65 + 26.89 * side, 0, 116, 0.45, 4.11, brass, 6)
  }
  pane.box(72, 58, -37, 8, 116, 68, 0xc57261)
  pane.slab(72, -37, 8, 68, 0, 116)
  pane.box(0, 34, -71, 143, 68, 2, 0xa34a3e)
  pane.box(0, 91, -71, 143, 46, 2, 0xe3aa61)
  pane.box(0, 66, -69, 142, 2, 3, 0x875636, 10)
  pane.box(0, 34, -69, 80, 67, 3, 0x592d24, 10)
  pane.box(0, 31, -66, 73, 62, 3, 0x54291e, 10)
  pane.box(0, 31, -63, 68, 61, 3, 0xc1896a, 28)
  // Physical wire lattice at 45 degrees, clipped to the reveal.
  for (let i = -17; i <= 17; i++)
    for (const side of both) {
      const a = i * 4.88,
        lo = Math.max(-27, -58 - a),
        hi = Math.min(27, 58 - a)
      pane.rod([a + lo, 65 + lo * side, 0], [a + hi, 65 + hi * side, 0], 0.052, 0x765c4a, 6, true)
    }
  for (const s of both) hanging(api, lights, -277 + 39 * s, 86, -336, 7.4)
  for (let i = 0; i < 28; i++) {
    const u = (i - 13.5) / 28
    pane.put(
      'barrelLink',
      134 * u,
      73 + 62 * u * u,
      -30 + 21 * u,
      7.23,
      3.9,
      3.8,
      i % 2 ? oxblood : ivory,
      28,
      i % 2 ? 0.26 : 1.46,
      -0.16,
      Math.atan(0.92 * u),
    )
  }
  flags(api, -278, -322, 0, 141, 108, 21)
  for (const s of both) seat(api, -279 + 25 * s, -310, s * -0.14, 0xcd5a36)
  const glass = new T.Mesh(
    new T.PlaneGeometry(116, 54),
    new T.MeshBasicMaterial({
      color: 0x9eb4c2,
      transparent: true,
      opacity: 0.105,
      depthWrite: false,
    }),
  )
  glass.position.set(-278, 65, -281.87)
  api.group.add(glass)
}
// Through the soda hatch the next room appears again in miniature.
// The little curtains, red cake table, single balloons and pendant lights
// align with their full-scale counterparts beyond the west opening.
function confectionery(api, lights, x) {
  const f = local(api, x, -331, 0, 1, 30.65)
  f.put('velvet', 0, 18, -9.3, 126, 36, 2.37, 0x2e364e, 28)
  for (const s of both) {
    f.put('velvet', s * 55, 17, -1, 22, 34, 4, 0x932235, 28)
    f.rod([s * 55, 11, -2], [s * 55, 11, 3.4], 0.59, brass, 6)
    f.box(s * 55, 11, 3.46, 22, 0.73, 1.12, brass, 6)
    f.cyl(s * 17, 30, 0, 0.21, 13, black)
    f.cyl(s * 17, 24, 0, 3, 4.75, 0xffe3b1, 12)
    f.cyl(s * 17, 26.5, 0, 3.1, 0.52, brass, 6)
    f.cyl(s * 17, 21.5, 0, 3.1, 0.52, brass, 6)
    for (let j = 0; j < 3; j++) {
      const dx = s * (24.7 + 7.54 * j),
        h = 16 + 6 * Math.cos(j * 3.99 + s * 1.17)
      f.cyl(dx, 0.42, 4, 2.01, 0.84, oxblood, 29)
      f.shade(dx, 0.048, 4, 5, 4, 0.68)
      f.rod([dx, 0.6, 4], [dx + s, h - 3.5, 5], 0.068, ivory)
      f.put('latex', dx + s, h, 5, 5.8, 7.14, 5.8, 0xd12829, 27)
    }
    lights.point(...f.at(s * 17, 24, 0), 21, 0xffbe8b, 0.41)
  }
  f.put('pleat', 0, 29, 3.6, 93, 6, 1.9, oxblood, 28)
  f.rod([-46, 26, 4.93], [46, 26, 4.93], 0.37, brass, 6)
  f.put('drum', 0, 3, 4, 21, 6, 21, 0xa42238, 28)
  f.put('drum', 0, 6.27, 4, 21.6, 0.54, 21.6, ivory, 29)
  f.shade(0, 0.043, 4, 38, 29, 0.88)
  cake(api, lights, x, -327, 37.2, 0.69)
  f.light(0, 22, 4, 0xff9f40, 45, 1.31)
  f.light(0, 17, -2, 0x7aafff, 89, 0.87)
}
function hall(api, lights) {
  const { box, cyl, put, slab, shade } = api
  // Soda fountain, east to west. The repeated service windows gradually
  // recede until only the chrome pedestals remain.
  box(-25, 19, -226, 502, 38, 46, 0x774233, 10)
  slab(-25, -226, 502, 46, 0, 38)
  put('bevel', -25, 38, -226, 508, 2.41, 52, 0xd8b77f, 29)
  for (const y of [4, 34, 37.6]) box(-25, y, -201, 503, 2.41, 2.7, nickel, 6)
  for (let j = -5; j <= 5; j++) {
    const x = -26 + 43 * j
    cyl(x, 1.1, -177, 15, 2.23, black)
    cyl(x, 13, -177, 4.38, 24, nickel, 6)
    cyl(x, 2.84, -177, 9.5, 1.6, nickel, 6)
    cyl(x, 4.55, -177, 6.14, 1.86, 0x372b26, 6)
    cyl(x, 23.3, -177, 13.49, 1.83, 0x5e5247, 6)
    for (const s of both) api.rod([x, 9, -177], [x + 7 * s, 9, -177], 0.32, nickel, 6)
    put('rim', x, 26.76, -177, 16.87, 16.87, 16.87, 0xce7e54, 6, pi / 2)
    put('trim', x, 9, -177, 14, 14, 14, nickel, 6, pi / 2)
    cyl(x, 24, -177, 11, 3.7, nickel, 6)
    put('goblet', x, 26, -177, 16.7, 4.61, 16.7, oxblood, 29)
    shade(x, 0.034, -177, 42, 38, 0.67)
    slab(x, -177, 16.5, 16.5, 0, 28)
    if (j % 2 === 0) {
      put('trumpet', x, 39.23, -219, 5, 5.4, 5, ivory)
      cyl(x, 44.55, -219, 4.17, 0.53, colors[(j + 6) % 6])
      api.rod([x, 44.5, -219], [x - 0.86, 47.3, -218], 0.131, oxblood)
      shade(x, 39.25, -219, 8, 8, 0.62)
    }
    // Fluted panelling and a brass toe rail return into the wall.
    for (let k = -2; k <= 2; k++)
      box(x + k * 8, 19, -202, 1.2, 30, 2.9, k === 0 ? 0x936147 : 0x5f342b, 10)
    if (j % 2 === 0) api.rod([x, 8, -202], [x, 8, -195], 0.65, brass, 6)
  }
  api.rod([-274, 8, -195], [224, 8, -195], 0.83, brass, 6)
  for (const j of [-1, 0, 1]) {
    const x = j * 161 - 25
    hanging(api, lights, x, 103, -192, 13)
    box(x, 66, -348, 142, 83, 10, 0x592724, 10)
    const opening = j === 0 ? 34 : 0
    box(x, 66 + opening * 0.5, -339, 132, 74 - opening, 9, 0xb7af96, 8)
    box(x, 29, -331, 151, 3.3, 28, nickel, 6)
    put('bevel', x, 29, -315.7, 151, 3.3, 3, 0x895a3a, 6)
    for (const s of both) {
      api.rod([x + s * 55, 27, -317], [x + s * 55, 8, -352], 1.44, brass, 6, true)
      box(x + s * 55, 17, -352, 4.65, 21, 4, 0x553124, 6)
    }
    slab(x, -336, 151, 38, 0, 107)
    box(x, 113, -333, 151, 11, 34, oxblood, 29)
    if (j) box(x, 107, -326, 104, 0.88, 11, 0xffcc98, 11)
    else box(x, 107, -326, 104, 0.88, 11, 0x796548, 6)
    box(x, 33 + opening, -333, 130, 5.4, 4, 0x5b4939, 6)
    for (const s of both) {
      box(x + 67 * s, 67, -335, 3.5, 75, 16, 0x3f3028, 6)
      box(x + 41 * s, 33 + opening, -330, 7.2, 2.3, 4, 0xb69971, 6)
    }
    if (j) {
      urn(api, x + 32 * j, -325, 30.64)
      const tilt = j === 1 ? -0.13 : 0.017
      put('bevel', x, 62, -332, 43, 15, 2, 0x572c21, 10, 0, 0, tilt)
      const tag = api.caption(x, 62, -330.81, 40, 'C L O S E D', '', '#9b251d', '#f7ebc8')
      tag.rotation.z = tilt
      for (const s of both)
        api.rod([x + s * 16, 69 + 16 * s * tilt, -331.9], [x, 82, -334.5], 0.15, oxblood)
      cyl(x, 82, -334, 1, 1, brass, 6)
    } else confectionery(api, lights, x)
    // Porcelain and Bakelite soda draft tower, with a grated drip tray.
    const f = local(api, x + 12, -237)
    f.soft(0, 39.9, 3, 26, 1.57, 13, 0x2c2421, 6)
    f.soft(0, 48, -4, 16, 17, 6, 0xb0765f, 29)
    f.soft(0, 54, 0, 19, 7, 13, 0x8c3124, 29)
    for (let k = -7; k <= 7; k++) f.box(1.58 * k, 40.76, 4, 1, 0.27, 8, 0xaa8d6c, 6)
    for (let k = -1; k <= 1; k++) {
      f.cyl(k * 6, 50, 4, 2, 5, black, 6)
      f.cyl(k * 6, 47.6, 4, 1.53, 1.2, nickel, 6)
      f.rod([k * 6, 54, 5], [k * 6, 60, 8], 0.4, nickel, 6)
      f.dot(k * 6, 60, 8, 2.43, 3.94, 2.43, ivory, 29)
      f.dot(k * 6, 60, 9, 1.39, 1.72, 0.73, colors[k + 1], 29)
      f.put('trim', k * 6, 54, 6.54, 3.76, 3.76, 3.76, brass, 6)
      f.put('barrel', k * 6, 54, 6.58, 3.51, 0.13, 3.51, colors[k + 1], 29, pi / 2)
      for (let t = 0; t < 3; t++)
        f.box(k * 6, 54.47 - t * 0.47, 6.65, 1.63 - 0.35 * t, 0.204, 0.08, ivory)
      f.path(
        [
          [k * 6, 48.44, 4],
          [k * 6, 48, 6.13],
          [k * 6, 44, 6.25],
          [k * 6, 44, 4.7],
        ],
        0.18,
        nickel,
        6,
        6,
      )
    }
    f.shade(0, 39.25, 3, 37, 23, 0.72)
    f.slab(0, 2, 26, 15, 39, 61)
    f.light(0, 83, 0, 0xffcd92, 119, 0.77)
    const stack =
      j === 0 ? [1, 1, 0, 0, 0, 1, 0] : j < 0 ? [1, 1, 1, 2, 1, 1, 0] : [2, 2, 2, 2, 2, 1, 1]
    stack.forEach((n, k) => {
      const x = -47 + k * 3.13,
        z = 10 + Math.cos(k * 0.9) * 0.72
      if (n) f.shade(x, 0.031 + 39.2, z, 6, 6, 0.63)
      for (let i = 0; i < n; i++) {
        const y = 39.21 + 6.8 * i
        f.put('goblet', x, y + 3.4, z, 2.61, 6.8, 2.61, k % 2 ? 0xb53e38 : 0xdfbc6d, 29)
        f.cyl(x, y + 0.21, z, 2.64, 0.39, nickel, 6)
        f.cyl(x, y + 6.59, z, 2.64, 0.39, nickel, 6)
        f.cyl(x, y + 4.14, z, 2.64, 0.28, ivory)
        if (i === n - 1) f.put('trim', x, y + 6.82, z, 0.63, 0.97, 0.82, black, 6, pi / 2)
      }
    })
    if (!j) {
      f.put('goblet', -21, 40.54, 19, 2.61, 6.8, 2.61, 0xb53e38, 29, 0, 0.23, pi / 2)
      for (const s of both)
        f.put(
          'barrel',
          -21 + 3.13 * s,
          40.54,
          19 - 0.73 * s,
          2.65,
          0.44,
          2.65,
          nickel,
          6,
          0,
          0.23,
          pi / 2,
        )
      f.shade(-21, 39.232, 19, 13, 5, 0.8, 0, 0.23)
    }
    drape(api, j * 232, 342, pi, 229, 3, 192, 0x992632)
  }
  for (const x of [-231, 0, 231]) hanging(api, lights, x, 139, 133, 17)
  flags(api, 0, 61, 0, 700, 194, 77)
}
function solitary(api, lights) {
  for (const a of [-1, 0, 1]) {
    drape(api, 342, a * 232, -pi / 2, 228, 6, 212)
    hanging(api, lights, -84, 141, a * 240, 13)
  }
  for (const s of both) {
    bouquet(api, 202, 147 * s, 101, 1, 2.12, true)
    // Pairs of theatre wings parallel the giant seat. Each pair peels
    // back to reveal another, narrower curtain in an impossible alcove.
    for (let j = 0; j < 3; j++) {
      const x = 56 + j * 91,
        z = s * (304 - j * 37)
      drape(api, x, z, -pi / 2, 97, 1.1, 210, j % 2 === 0 ? 0x972333 : 0xac3439)
      api.box(x - 2, 16, z - 39 * s, 9, 32, 9, 0x723220, 10)
      api.light?.(x - 16, 37, z, 0xff793d, 144, 1.46)
      api.shade(x, 0.04, z, 29, 124, 0.73)
    }
    api.box(-112, 108, 352 * s, 461, 2.8, 5, brass, 6)
    flags(api, -117, 342 * s, 0, 464, 210, 58, s === 1 ? 1 : 3)
  }
  seat(api, 166, 0, -pi / 2, 0xcd592b, 5.39)
  // A very short normal seat underscores the scale jump.
  seat(api, -104, 92, pi / 2 + 0.18, 0x9b362b)
  swags(api, 0, 45, pi / 2, true)
  api.light?.(88, 123, 1, 0xffaa71, 245, 1.73)
  api.shade(164, 0.03, 16, 286, 289, 0.62)
}
function lastDance(api, lights) {
  const { put, shade, slab } = api
  for (const j of [-1, 0, 1]) drape(api, -342, j * 232, pi / 2, 228, 3, 213)
  for (const s of both) hanging(api, lights, 164, 171, s * 153)
  for (let j = -2; j <= 2; j++) folding(api, -308, 42 * j, pi / 2, 3)
  const x = -37,
    z = 50
  put('drum', x, 16, z, 112, 32, 112, 0x782433, 28)
  // Circular knife pleats with the same dropped velvet hem as the buffet.
  api.custom(
    'skirt',
    surface(8, 416, (u, v) => {
      const a = u * pi * 2
      const r =
        56.16 + (0.42 + 0.83 * (1 - v)) * (1 + 0.59 * Math.cos(72 * a) + 0.25 * Math.sin(144 * a))
      return [r * Math.sin(a), 0.96 + v * 31 + 0.36 * Math.sin(17 * a) * (1 - v), r * Math.cos(a)]
    }),
  )
  put('skirt', x, 0, z, 1, 1, 1, 0xa42238, 28)
  put('drum', x, 33, z, 115, 2, 115, 0xfadbb5, 29)
  put('rim', x, 31.46, z, 115, 115, 113, brass, 6, pi / 2)
  for (const s of both) flags(api, 0, 346 * s, 0, 698, 213, 82)
  shade(x, 0.035, z, 192, 196, 0.79)
  slab(x, z, 114, 114, 0, 34)
  cake(api, lights, x, z, 34.14, 3.49)
  for (let j = 0; j < 11; j++) {
    const t = (j * 2 * pi) / 11
    bouquet(
      api,
      x + 144 * Math.sin(t),
      z + 144 * Math.cos(t),
      151 + Math.sin(5 * t) * 21,
      1,
      1.17,
      true,
    )
  }
  hanging(api, lights, x, 152, z, 27)
  hanging(api, lights, -257, 154, 95, 14)
  swags(api, 0, 12, pi / 2, true)
}
export function birthday(api) {
  partyTools(api)
  const lights = lamps(api)
  ;[lastDance, hall, screening, solitary, banquet][api.col + 2](api, lights)
  lights.finish()
}
