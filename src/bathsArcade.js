import * as T from 'three'
import {
  both,
  pi,
  q,
  porcelain,
  milk,
  bronze,
  nick,
  pewter,
  vermilion,
  oxblood,
  ceramic,
  midnight,
  steam,
  elevation,
  pipe,
  cord,
  finishPipes,
  arch,
  fixture,
} from './bathsCraft.js'
const aqua = 0x86c5bd,
  lapis = 0x174d66

// Opaque bronze trim captures a lens, gasket and lamp guard. The companion
// probe sits outside the casing so the surrounding underwater wall is lit.
function basinLight(api, x, y, z, yaw, scale = 1, c = 0xaffbff) {
  const e = elevation(api, x, z, yaw),
    s = scale
  e.disc(0, y, 0.53 * s, 7.92 * s, 1.13 * s, pewter)
  e.disc(0, y, 1.12 * s, 7.27 * s, 0.64 * s, bronze)
  e.disc(0, y, 1.46 * s, 5.76 * s, 0.42 * s, midnight)
  e.put('orb', 0, y, 1.31 * s, 10.8 * s, 10.8 * s, 2.81 * s, c, 12)
  for (let i = 0; i < 6; i++) {
    const a = (i * pi) / 3
    e.screw(6.48 * s * Math.cos(a), y + 6.48 * s * Math.sin(a), 1.52 * s, 0.34 * s)
  }
  for (const u of [-3, 0, 3]) {
    const h = Math.sqrt(36 - u * u) * s
    e.box(u * s, y, 2.83 * s, 0.43 * s, 2 * h, 0.4 * s, pewter, 6)
    for (const dir of both)
      e.box(u * s, y + h * dir, 2.04 * s, 0.45 * s, 0.58 * s, 1.86 * s, bronze, 6)
  }
  api.light(...e.point(0, y, 12 * s), c, 96 * s, 1.08 * s)
}

// Across the water the brass drain reads as a floor lantern. Below the
// bridge its four inset baskets and crossing return lines echo the buttons
// sewn in the front office. The pipe elbows terminate inside the baskets.
function roseDrain(api) {
  const { box, cyl, put } = api
  api.slab(0, 0, 212, 212, -145, -141, 0, 1).round = true
  put('dial', 0, -144.59, 0, 212, 0.82, 212, midnight, 6)
  put('dial', 0, -143.62, 0, 204, 1.2, 204, bronze, 6)
  put('dial', 0, -143.04, 0, 181, 0.39, 181, ceramic, 6)
  put('tube', 0, -142.67, 0, 182, 182, 52, nick, 6, q)
  for (let i = 0; i < 20; i++) {
    const a = (i * pi) / 10
    const x = 96 * Math.cos(a),
      z = 96 * Math.sin(a)
    cyl(x, -142.47, z, 3.21, 1.2, pewter, 6)
    box(x, -141.81, z, 2, 0.22, 0.36, midnight, 0, 0, a)
  }
  for (const s of both)
    for (const k of both) {
      const x = s * 32,
        z = k * 32
      put('dial', x, -142.7, z, 45.6, 0.73, 45.6, bronze, 6)
      put('dial', x, -142.06, z, 39.8, 0.61, 39.8, 0x081a1e)
      for (let j = -4; j <= 4; j++) {
        box(x + 4 * j, -141.5, z, 1.46, 0.6, 2 * Math.sqrt(19 * 19 - 16 * j * j), pewter, 6)
      }
    }
  for (const s of both) {
    const y = s > 0 ? -136 : -130
    api.slab(0, 0, 91, 4, -142, y + 2.1, (s * pi) / 4, 2)
    pipe(
      api,
      [
        [-32, -142, -32 * s],
        [-32, y, -32 * s],
        [32, y, 32 * s],
        [32, -142, 32 * s],
      ],
      2.06,
      vermilion,
      5,
    )
  }
  // A pale band behind the service plate catches the rippled highlights.
  for (const x of [-112, 112]) api.light(x, -103, 0, 0xffd999, 162, 1)
}

// The promenades share a municipal spec. Only the diving hall has regulation
// lanes. The inspection gallery and submerged loggia are unmarked.
export function basin(api) {
  const { box, slab, put, cyl, col } = api
  const surface = (x, z, w, d, y = 0, c = porcelain, depth = 145 + y) => {
    box(x, y - depth * 0.5, z, w, depth, d, c, 4)
    slab(x, z, w, d, y - depth, y, 0, 2)
  }
  const hasSteps = (s) => col !== 0 && (s === -1 || col === -2 || col === 2)
  for (const s of both) {
    surface(0, s * 323, 718, 72)
    surface(s * 323, 0, 72, 574)
    box(0, -14, s * 286.56, 573, 5.4, 0.88, ceramic, 4)
    box(s * 286.56, -14, 0, 0.88, 5.4, 573, ceramic, 4)
    box(0, -66, s * 286.8, 573, 0.84, 0.44, lapis, 4)
    box(s * 286.8, -66, 0, 0.44, 0.84, 573, lapis, 4)
    // Rounded coping edges step back at the entry stairs.
    put('bevel', s * 288.75, -0.41, 0, 4.6, 1.28, 574, ceramic, 6)
    for (const k of both) {
      const half = hasSteps(s) ? 39 : 0
      put('bevel', k * (286 + half) * 0.5, -0.41, s * 288.75, 285.9 - half, 1.28, 4.6, ceramic, 6)
      const z = k * (col === -1 ? 184 : 201)
      if (col !== 2 && !(col === 1 && s < 0) && s !== k) {
        const x = s * 281
        for (const dz of both) {
          const v = z + dz * 11
          pipe(
            api,
            [
              [x + s * 24, 0, v],
              [x + s * 24, 27, v],
              [x, 27, v],
              [x, -66, v],
              [x + s * 6, -66, v],
            ],
            1.11,
            nick,
            11,
          )
          cyl(x + s * 24, 0.44, v, 4.4, 0.97, pewter, 6)
          cyl(x + s * 24, 1.1, v, 3, 0.85, nick, 6)
          slab(x, v, 2, 2, -70, 21)
        }
        for (let y = -57; y <= 0; y += 9.5) {
          box(x, y, z, 4, 1.14, 22, nick, 6)
          box(x, y + 0.61, z, 2.7, 0.19, 20, midnight, 6)
        }
      }
      if (col !== 1 || s !== -1) basinLight(api, s * 287, -46, k * 164, -s * q, 0.88)
      if (col !== 1) {
        const u = k * 224
        // Recessed skimmer in each long return.
        box(u, -6.71, s * 286.57, 15, 8.5, 1.08, nick, 6)
        box(u, -6.71, s * 285.97, 13, 7, 0.24, midnight)
      }
    }
    if (hasSteps(s)) {
      for (let j = 0; j < 10; j++) {
        const y = -(j + 1) * 6.7,
          z = s * (287 - (j + 0.5) * 11)
        surface(0, z, 78, 11, y)
        box(0, y + 0.12, z - s * 4.76, 77, 0.26, 1.34, lapis, 4)
      }
      for (const k of both) {
        const x = k * 38
        pipe(
          api,
          [
            [x, 0, s * 302],
            [x, 29, s * 302],
            [x, 29, s * 288],
            [x, -35, s * 182],
            [x, -68, s * 182],
          ],
          1.1,
          nick,
          9,
        )
        cyl(x, 0.41, s * 302, 4, 0.9, nick, 6)
        slab(x, s * 242, 1, 119, -65, 28, 0, 1.4)
      }
    }
    // One run of narrow transverse drain gratings; slots are inset into the
    // channel. The broad tile field outside these strips stays clear.
    const axis = elevation(api, s * 296.4, 0, q)
    axis.box(0, 0.018, 0, 572, 0.048, 4.4, pewter, 6)
    for (const v of both) axis.box(0, 0.091, v * 2.31, 572, 0.23, 0.42, nick, 6)
    for (let j = 0; j < 220; j++) axis.box((j - 109.5) * 2.6, 0.082, 0, 1.59, 0.145, 4.1, milk, 0)
  }
  return surface
}

function column(api, x, z, w = 24, tall = 270) {
  api.solid(x, (tall - 145) / 2, z, w, tall + 145, w, porcelain, 4)
  for (const [y, h, add, c] of [
    [-12, 6, 0.5, ceramic],
    [27, 5.7, 0.8, ceramic],
    [32, 1, 1, lapis],
    [81, 3, 1.5, porcelain],
    [85, 4, 3, porcelain],
  ]) {
    api.box(x, y, z, w + add, h, w + add, c, 4)
  }
}

// Repeated openings are cut from the tiled wall, instead of being attached
// arches. Matching string courses return around the free-standing piers.
function arcade(api, x0, z0, n, pitch, yaw = 0, rise = 86, H = 270, size = 24) {
  const radius = (pitch - size) / 2
  const key = 'bath-arc' + [radius, rise, H, size].join('-')
  arch(api, key, rise, radius, H, size - 0.06)
  const e = elevation(api, x0, z0, yaw)
  for (let j = 0; j <= n; j++) {
    const u = (j - n / 2) * pitch
    const [x, , z] = e.point(u, 0, 0)
    column(api, x, z, size, H)
    if (j === n) break
    e.put(key, u + pitch / 2, 0, 0, 1, 1, 1, porcelain, 4)
    e.slab(u + pitch / 2, 0, 2 * radius, size, rise + radius, H, 1)
  }
  for (const s of both)
    for (const [y, h, d] of [
      [H - 7, 9, 4],
      [H - 14, 3, 2.2],
    ]) {
      e.box(0, y, s * (size * 0.5 + d * 0.5 - 0.2), n * pitch + size, h, d, porcelain, 4)
    }
}

// Side lights project through opal glass and deep plaster reveals. An iron
// transom sits on the room side of each light, casting the secondary bars.
function sash(api, x, y, z, w, h, yaw = 0, color = steam, n = 4, m = 3) {
  const e = elevation(api, x, z, yaw)
  e.slab(0, 10, w + 18, 20, y - h / 2 - 8, y + h / 2 + 8, 2.25)
  e.box(0, y, 4, w + 16, h + 15, 8, aqua, 4)
  e.box(0, y, 8, w, h, 1.3, color, 11)
  for (const s of both) {
    e.box((w / 2 + 2.8) * s, y, 11, 5.6, h + 12, 10, porcelain, 4)
    e.box(0, y + (h / 2 + 3.2) * s, 12, w + 13, 6.4, 12, porcelain, 4)
    e.box(0, y + (h / 2) * s, 9, w, 2, 2.5, pewter, 6)
    e.box((w * s) / 2, y, 9, 2, h, 2.5, pewter, 6)
  }
  for (let i = 1; i < n; i++) e.box(w * (i / n - 0.5), y, 10, i % 3 ? 1.45 : 2.8, h, 3, pewter, 6)
  for (let i = 1; i < m; i++) e.box(0, y + (i / m - 0.5) * h, 10.6, w, 1.68, 3, pewter, 6)
  e.box(0, y - h / 2 - 6.6, 14, w + 19, 2.5, 16, nick, 4)
}
function floatLine(api, x, z, start, end, red) {
  api.rod([x, -3.86, z + start], [x, -3.86, z + end], 0.38, midnight, 6)
  const count = Math.floor((end - start) / 8)
  for (let i = 0; i < count; i++) {
    const d = (end - start) / count
    const c = Math.floor(i / 4) % 2 ? milk : red
    const a = z + start + d * (i + 0.5)
    api.put('barrel', x, -3.93, a, 3.63, d - 0.78, 3.63, c, 0, q)
    api.put('barrel', x, -3.93, a, 4.18, 1.16, 4.18, c, 0, q)
  }
}

function longBath(api) {
  const { box, put } = api
  for (const s of both) {
    for (const k of both) {
      const e = elevation(api, 81 * s, 287 * k, k > 0 ? pi : 0)
      e.disc(0, -4, 0.52, 3.8, 1.1, bronze)
      e.ring(0, -4, 1.44, 4.65, nick)
      e.rod([0, -4, 1], [0, -4, 5], 0.71, nick)
    }
    arcade(api, s * 161, 0, 4, 128, q, 100)
    for (const k of [-1.5, -0.5, 0.5, 1.5])
      sash(api, 353.6 * s, 145, k * 150, 124, 146, -s * q, s > 0 ? 0xfff0c8 : 0xc1e9ff, 4, 5)
    floatLine(api, 81 * s, 0, -286, 286, vermilion)
    // Interlocking triangular fins truss the ceiling of the hall.
    for (let i = -2; i <= 2; i++) {
      box(245 * s, 204, 128 * i, 193, 12, 14, milk, 4)
      box(245 * s, 233, 128 * i, 196, 12, 20, milk, 4)
    }
  }
  for (let i = -2; i <= 2; i++) {
    const z = 128 * i
    box(0, 240, z, 299, 8, 8, ceramic, 6)
    for (const s of both) {
      api.rod([s * 147, 240, z], [s * 82, 267, z], 2.3, ceramic, 6, true)
      api.rod([s * 82, 267, z], [s * 42, 240, z], 1.8, ceramic, 6, true)
    }
  }
  for (let i = -2; i <= 2; i++) {
    box(i * 82, -144.65, 0, 3, 0.22, 514, lapis, 4)
    for (const s of both) box(i * 82, -144.5, s * 257, 30, 0.24, 3, lapis, 4)
  }
  for (let j = -1; j <= 1; j++) {
    const x = -118 + j * 42
    // Three original vitreous-enamel starting blocks at one end only.
    box(x, 8, 317, 15, 16, 16, milk, 4)
    put('bevel', x, 17.6, 317, 22, 3.4, 21, lapis, 6, 0.09)
    box(x, 19.24, 317, 20, 0.23, 19, 0x8ec1bf, 0, 0.09)
    api.slab(x, 317, 21, 23, 0, 20)
    api.shade(x, 0.053, 317, 39, 39, 0.72)
    api.caption(x, 9, 325.16, 13, '0' + (2 + j), '', '#ece7cb', '#123848')
  }
  // Lay the timing beam below the surface. Rope marks give swimmers bearings.
  for (const s of both) box(0, -81, s * 286.76, 325, 2.5, 0.76, ceramic, 4)
}

function grotto(api, surface) {
  const { box, put, h, slab } = api
  // A pump test gallery. A low, amber-lit wading basin interrupted by circular
  // portholes. Their lower chords vanish below the water so one can swim
  // through instead of meeting an artificial wall at the waterline.
  const panel = new T.Shape()
  panel.moveTo(-274, -145)
  panel.lineTo(274, -145)
  panel.lineTo(274, 146)
  panel.lineTo(-274, 146)
  panel.closePath()
  const centres = [-172, 36, 201],
    radii = [70, 88, 64]
  for (let i = 0; i < 3; i++) {
    const b = new T.Path()
    b.absarc(centres[i], 4, radii[i], 0, 2 * pi, false)
    panel.holes.push(b)
  }
  api.custom(
    'bath-weir',
    new T.ExtrudeGeometry(panel, {
      depth: 17.94,
      bevelEnabled: false,
      curveSegments: 50,
    }).translate(0, 0, -8.97),
  )
  api.custom('bath-throat', new T.TorusGeometry(0.473, 0.027, 10, 84))
  for (const s of both) {
    const z = 113 * s
    put('bath-weir', 0, 0, z, 1, 1, 1, porcelain, 4, 0, s === 1 ? pi : 0)
    // Bound the circular passages at swimmable resolution on both axes.
    for (let u = -271; u < 274; u += 6) {
      let span = 0
      for (let k = 0; k < 3; k++)
        span = Math.max(span, (0.943 * radii[k] - 3) ** 2 - (u - centres[k]) ** 2)
      if (span === 0) slab(-s * u, z, 6, 18, -145, 146, 0, 2)
      else {
        const dh = Math.sqrt(span)
        slab(-s * u, z, 6, 18, -145, 4 - dh, 0, 2)
        slab(-s * u, z, 6, 18, 4 + dh, 146, 0, 2)
      }
    }
    for (let i = 0; i < 3; i++) {
      const r = radii[i]
      put('bath-throat', -s * centres[i], 4, z, 2.1 * r, 2.1 * r, 425, ceramic, 6)
    }
    for (const x of [-201, -88, 81, 211]) {
      basinLight(api, x, -106, z + 9 * s, s > 0 ? 0 : pi, 0.85, 0xffdeab)
    }
    box(0, (h + 146) / 2, z, 548, h - 146, 18, porcelain, 4)
    slab(0, z, 548, 18, 146, h)
    // A recess above each basin catches the last of the hotel light.
    for (const k of both) {
      box(167 * k, 158, 201 * s, 212, 23, 154, aqua, 4)
      for (const edge of both) {
        api.rod(
          [167 * k + edge * 84, 168, 251 * s],
          [167 * k + edge * 84, h, 251 * s],
          1.86,
          nick,
          6,
        )
      }
      box(167 * k, 146, 201 * s, 182, 2, 130, 0xffdb98, 11)
      for (let j = -2; j <= 2; j++) box(167 * k + j * 32, 144, 201 * s, 2.4, 3, 130, ceramic, 6)
    }
  }
  box(0, 140, 0, 702, 29, 207, 0x76afab, 4)
  slab(0, 0, 702, 207, 125, 156)
  sash(api, -353.86, 59, 0, 169, 74, q, 0xffcf8f, 6, 3)
  for (const x of [-223, -121, -19, 83, 185]) {
    fixture(api, x, 114, 0, 58, q, 0xc5e3dc)
  }
  // A glazed landing descends 42 inches beneath the middle lintel.
  for (let j = 0; j < 7; j++) {
    surface(281.5 - j * 11, 0, 11, 138, -6 * (j + 1))
    box(276.87 - j * 11, -6 * (j + 1) + 0.11, 0, 1.36, 0.25, 137, lapis, 4)
  }
  surface(156, 0, 108, 140, -42)
  for (let i = -1; i <= 1; i++) box(105 + i * 2, -41.82, 0, 1, 0.25, 139, ceramic, 4)
}

function ringHall(api, surface) {
  const { box, put, cyl, rod, h, slab, caption } = api
  surface(0, 0, 56, 574, 0, porcelain, 10)
  for (const s of both) {
    // Paired transverse galleries create framed, repeating vistas from the
    // low central tactile strip and from the water underneath.
    for (const k of [1, 2]) arcade(api, 0, k * 111 * s, 3, 155, 0, 86, h, 22)
    box(25 * s, 0.115, 0, 3, 0.25, 572, ceramic, 4)
    for (const t of both) {
      const x = s * 28.6
      slab(x, t * 171, 2, 228, 0, 39)
      pipe(
        api,
        [
          [x, 0, t * 283],
          [x, 37, t * 283],
          [x, 37, t * 57],
          [x, 0, t * 57],
        ],
        1.03,
        nick,
        11,
      )
      for (let j = 0; j <= 4; j++) {
        const z = t * (57 + j * 56.5)
        cyl(x, 0.57, z, 4, 1.18, pewter, 6)
        if (j === 0 || j === 4) continue
        cyl(x, 19, z, 2, 36, nick, 6)
      }
      // Dim blue floor tiles draw the low narrow strips away from the bridge.
      box(s * 165, -144.59, t * 150, 95, 0.65, 218, ceramic, 4)
    }
    for (const j of [-1, 1]) sash(api, 353.7 * s, 101, j * 197, 105, 165, -s * q, 0xc0ecff, 3, 6)
  }
  // A circular borrowed-light well. The framing and fan share the same
  // intervals as the soft cast shadow on the bridge below.
  cyl(0, 254, 0, 216, 31, porcelain, 4)
  cyl(0, 238, 0, 202, 5, pewter, 6)
  cyl(0, 235, 0, 196, 2, steam, 11)
  for (let j = 0; j < 12; j++) {
    const a = (pi * j) / 6
    rod([0, 232, 0], [Math.cos(a) * 99, 232, Math.sin(a) * 99], 1.24, ceramic, 6, true)
  }
  for (const d of [54, 108, 160, 201]) put('tube', 0, 230, 0, d, d, 116, ceramic, 6, q)
  cyl(0, 227, 0, 16, 18, pewter, 6)
  roseDrain(api)
  caption(0, 178, -353.85, 97, 'NO DIVING', 'SHALLOW END', '#116582', '#fffedd')
}

// Rolled couplings sit outside the two flume skins and the original
// straps. Turn the profile around the chute axis. The paired shoulders
// and the recessed rubber gasket continue underneath the flume.
function flumeTrim(api) {
  const profile = [
    [20.42, -1.48],
    [21.96, -1.48],
    [22.48, -1.24],
    [22.74, -0.81],
    [22.74, -0.34],
    [22.51, -0.19],
    [22.51, 0.19],
    [22.74, 0.34],
    [22.74, 0.81],
    [22.48, 1.24],
    [21.96, 1.48],
    [20.42, 1.48],
  ]
  const joint = new T.LatheGeometry(
    profile.map(([r, w]) => new T.Vector2(r, w)),
    32,
    -q,
    pi,
  )
  joint.rotateX(q)
  const { uv, position } = joint.attributes
  for (let i = 0; i < position.count; i++) {
    uv.setXY(i, 500.5 + position.getZ(i), 0.5 + uv.getX(i) * 66)
  }
  api.custom('flume-joint', joint)
  const aged = 0x957554
  for (let i = 0; i < 157; i += 8) {
    const t = ((i + 0.5) * 8.74) / 157
    const x = 94 * Math.cos(t),
      y = 179 - (153 * t) / 8.74,
      z = 94 * Math.sin(t)
    const e = elevation(api, x, z, -t)
    e.put('flume-joint', 0, y, 0, 1, 0.965, 1, aged, 25)
    for (const s of both) {
      e.bevel(21.67 * s, y, 0, 2.63, 1.24, 3.62, aged, 25)
      e.put('barrel', s * 21.69, y + 0.71, 0, 1.35, 0.65, 1.35, pewter, 6)
      e.put('barrel', s * 21.69, y + 1.07, 0, 0.83, 0.24, 0.83, nick, 6)
    }
  }

  // Formed channel stringers protect the tile noses of the existing
  // open flight. The lower return of each rail is anchored into the deck.
  const rise = 7,
    run = 10.3,
    start = -286,
    finish = start + run * 23
  for (const s of both) {
    const side = 153 + s * 24
    const trim = side + s * 3.45
    const slope = Math.atan2(161, finish - start)
    const span = Math.hypot(161, finish - start)
    const center = (finish + start) * 0.5
    api.box(trim, 79, center, 1.7, 10.14, span, ceramic, 6, -slope)
    for (const y of [-5.17, 5.17])
      api.box(
        trim,
        79 + y * Math.cos(slope),
        center - y * Math.sin(slope),
        2.67,
        1.02,
        span,
        pewter,
        6,
        -slope,
      )
    for (let i = 0; i < 23; i++) {
      const z = start + (i + 0.5) * run
      const y = i * rise + 3.5
      api.rod([trim + s * 0.7, y, z], [trim + s * 1.47, y, z], 0.84, nick, 6)
      api.rod([trim + s * 1.35, y, z], [trim + s * 1.61, y, z], 0.47, bronze, 6)
    }
    // The lower return stays tight against the existing rail post.
    pipe(
      api,
      [
        [side, 0.6, start - 3],
        [side, 34, start - 3],
        [side, 37, start],
        [side, 44, start + run],
      ],
      1.39,
      nick,
      4,
    )
    api.cyl(side, 0.65, start - 3, 5.1, 1.3, pewter, 6)
    api.cyl(side, 2.3, start - 3, 3.75, 2.34, ceramic, 6)
    api.put('bevel', side, 157, finish - 2, 9.43, 9.5, 6.8, ceramic, 6)
  }
  for (let i = 0; i < 23; i++) {
    const z = start + i * run
    const y = (i + 1) * rise
    api.put('bevel', 153, y - 1.38, z - 0.35, 50.67, 2.81, 1.08, ceramic, 6)
    for (const v of [1.07, 2.14]) api.box(153, y + 0.028, z + v, 43.77, 0.086, 0.41, pewter, 6)
  }
  api.put('bevel', 126, 157, -0.82, 109, 8.53, 2.5, ceramic, 6)
  api.put('bevel', 179, 156, -24, 2.83, 10.35, 51, ceramic, 6)
  api.box(126, 153, -0.69, 109, 1.2, 3.31, pewter, 6)
  for (let j = -3; j <= 3; j++)
    api.rod([126 + 15 * j, 156, -0.7], [126 + 15 * j, 156, 1.2], 1, nick, 6)
}

function slideHouse(api, surface) {
  flumeTrim(api)
  const { box, put, h } = api
  // Blue enamel in front of the clerestory. The observation chair looks
  // crosswise toward the open water.
  for (const j of [-1, 0, 1]) {
    sash(api, -353.72, 202, j * 208, 176, 75, q, 0xffe7ca, 6, 3)
    if (j !== 0) sash(api, 353.72, 216, j * 208, 177, 63, -q, 0x96b4c3, 6, 2)
  }
  for (const j of [-2, -1, 0, 1, 2]) {
    const z = j * 147
    box(0, h - 11, z, 708, 22, 11, porcelain, 4)
    box(0, h - 22.3, z, 686, 2, 14, ceramic, 6)
    for (const s of both) {
      box(s * 319, 225, z, 70, 47, 11, porcelain, 4)
      api.rod([s * 268, h - 22, z], [s * 328, h - 85, z], 5, porcelain, 4, true)
    }
  }
  // Deep staging apron hides the intake manifold, with a tiled return
  // high enough to frame the water from the passage behind it.
  surface(-213.5, 0, 147, 572)
  box(-142, -0.21, 0, 4, 0.73, 572, ceramic, 4)
  box(-139.7, -13, 0, 0.82, 6, 570, ceramic, 4)
  for (const z of [-179, 159]) {
    basinLight(api, -140, -52, z, q, 1.24)
  }
  // A smaller four-branch return runs along the submerged west apron.
  pipe(
    api,
    [
      [-140, -106, -242],
      [-130, -106, -242],
      [-130, -106, 229],
      [-140, -106, 229],
    ],
    3.82,
    oxblood,
    8,
  )
  api.slab(-130, -6, 8, 472, -110, -102, 0, 3)
  for (const z of [-136, -53, 38, 142]) {
    const e = elevation(api, -140, z, q)
    e.disc(0, -106, 0.84, 9, 2, pewter)
    e.disc(0, -106, 5, 5, 8, nick)
    e.rod([0, -106, 10], [0, -132, 10], 2.74, bronze)
    e.rod([0, -132, 10], [0, -132, 0], 2.74, pewter)
    e.disc(0, -132, 1, 5.38, 2, pewter)
  }
  for (const z of [-217, 214]) {
    api.solid(-148, 62.5, z, 31, 415, 30, porcelain, 4)
    box(-148, -126, z, 35, 38, 35, ceramic, 4)
    api.box(-148, 12, z, 31.9, 24, 31, 0xafc3b0, 4)
  }
  for (const s of both) {
    const z = 54 + s * 12
    pipe(
      api,
      [
        [-161, 0, z],
        [-161, 27, z],
        [-133, 27, z],
        [-133, -66, z],
        [-140, -66, z],
      ],
      1.11,
      nick,
      12,
    )
    api.cyl(-161, 0.42, z, 5, 0.86, nick, 6)
    api.slab(-133, z, 2, 2, -67, 23)
  }
  for (let y = -57; y <= 0; y += 9.5) {
    box(-133, y, 54, 4, 1.14, 24, nick, 6)
    box(-133, y + 0.61, 54, 2.7, 0.19, 22, midnight)
  }
  // The high west apron folds into a low, backlit service passage.
  api.solid(-234, 61, -61, 156, 122, 16, milk, 4)
  api.box(-253, 126, -196, 193, 19, 271, milk, 4)
  api.slab(-253, -196, 193, 271, 116.5, 135.5)
  api.box(-252, 112, -68, 201, 9, 16, milk, 4)
  fixture(api, -217, 98, -235, 45, q, 0xfde4b7)
  for (let i = 0; i <= 6; i++) {
    const z = -286.5 + i * 23
    put('bevel', -210, -0.36, z, 136, 1.2, 1.24, aqua)
  }
  // One slack length of dark spun cord is hooked to a porcelain post.
  const hook = elevation(api, -141, 229)
  hook.disc(0, 48, 0.63, 3.45, 1.26, pewter)
  hook.ring(0, 48, 2.46, 5, nick)
  hook.screw(0, 48, 1.86, 0.94)
  cord(
    api,
    [
      [-141, 46, 231],
      [-143, 15, 232],
      [-137, 13, 233],
      [-140, 46, 231],
      [-130, 23, 249],
      [-114, 8, 266],
      [-87, 0.55, 289],
      [-64, 0.51, 301],
      [-32, 0.46, 309],
      [-18, 0.35, 317],
      [-9, 0.38, 328],
    ],
    0.45,
    oxblood,
    85,
  )
  // No exposed pendant below the height of the launch gantry.
  for (const j of [-1, 1]) fixture(api, -123, 215, j * 190, 71, 0, 0xd5eeff)
  // Swimmer's depth gauge in black enamel with inlaid ceramic numerals.
  for (const s of both) {
    const e = elevation(api, 152 * s, -353.84)
    e.box(0, 65, 0.47, 13, 106, 0.81, midnight, 6)
    for (let i = 0; i <= 48; i++)
      e.box(-2.5 + (i % 6 ? 0.5 : 2), 16 + 2 * i, 0.98, i % 6 ? 4 : 8.8, 0.45, 0.23, milk)
    for (let i = 0; i < 5; i++)
      e.sign(3, 19 + i * 22, 1.07, 6.6, String(i * 2), '', '#113846', '#f2edcc')
  }
  // Slender pennants on a slack line; each triangular flag hangs from two
  // reinforced corners. A shallow fold disrupts the repeated highlight.
  const flag = new T.BufferGeometry()
  flag.setAttribute(
    'position',
    new T.Float32BufferAttribute([-0.5, 0, 0, 0, -1, 0, 0.5, 0, 0, 0, 0, 0.07], 3),
  )
  flag.setAttribute(
    'uv',
    new T.Float32BufferAttribute([400.5, 1.5, 401, 0.5, 401.5, 1.5, 401, 1.5], 2),
  )
  flag.setIndex([0, 1, 3, 3, 1, 2, 0, 3, 1, 3, 2, 1])
  flag.computeVertexNormals()
  // Front and back share positions with opposing winding.
  flag.setAttribute(
    'normal',
    new T.Float32BufferAttribute([-0.2, 0, 1, 0, 0, 1, 0.2, 0, 1, 0, -0.09, 1], 3),
  )
  api.custom('bath-flag', flag)
  const line = (x) => 154 + x * x * 0.00048
  for (let i = -18; i < 18; i++)
    api.rod(
      [i * 19.66, line(i * 19.66), 231],
      [(i + 1) * 19.66, line((i + 1) * 19.66), 231],
      0.32,
      pewter,
      6,
    )
  for (let i = -17; i <= 17; i++) {
    if (i === -7 || i === 4 || i === 11) continue
    const x = i * 19.66
    put(
      'bath-flag',
      x,
      line(x),
      231,
      15.26,
      21 + Math.cos(i * 4) * 1.5,
      16,
      i % 3 === 0 ? vermilion : Math.abs(i) % 3 === 1 ? milk : ceramic,
      0,
      Math.sin(i * 4) * 0.29,
      0,
      0.00096 * x,
    )
  }
  api.light(-97, 157, 42, 0xffd9a9, 160, 1.32)
  api.light(-175, 107, 192, 0xffe8c4, 228, 0.72)
  // A broken lane pattern continues underneath the slide.
  for (let i = -1; i <= 2; i++) box(i * 89, -144.74, 0, 4, 0.32, 515, lapis, 4)
}

function divingWell(api, surface) {
  const { box, rod, slab, cyl } = api
  // Silent pool below the timekeepers' gallery. A sidelong stair in the one
  // bright recess leads out of the water. The deck stays dry around its edge.
  box(-101, 191.5, 0, 514, 157, 712, 0x788481, 9)
  slab(-101, 0, 514, 712, 113, 270)
  for (const x of [-204, -69, 66])
    for (const z of [-242, -92, 92, 242]) {
      api.solid(x, -16, z, 32, 258, 32, porcelain, 4)
      box(x, -6.6, z, 32.43, 5.3, 32.43, 0x96a295, 4)
      box(x, 110.86, z, 33.4, 4.2, 33.4, 0xc6d5ca, 4)
      box(x, -137, z, 36, 16, 36, 0x729a97, 4)
      box(x, -128.5, z, 36.7, 1.12, 36.7, bronze, 6)
      if (Math.abs(z) === 92) {
        const dir = Math.sign(z)
        basinLight(api, x, -31, z - dir * 16, dir > 0 ? pi : 0, 1.21, 0xb5fff3)
        api.light(x, -46, z - dir * 54, 0x70eacd, 186, 1.24)
        api.light(x, -84, z - dir * 74, 0x6be5e8, 162, 0.93)
      }
    }
  for (const s of both) {
    // A narrow silver handrail against the lone warm shaft.
    pipe(
      api,
      [
        [-307, 0, 49 * s],
        [-307, 34, 49 * s],
        [-285, 34, 49 * s],
        [-198, -17, 49 * s],
        [-198, -72, 49 * s],
      ],
      1.18,
      nick,
      9,
    )
    cyl(-307, 0.65, 49 * s, 4.55, 1.33, nick, 6)
    slab(-250, 49 * s, 104, 1.6, -60, 31, 0, 1.6)
    api.solid(144, -16, 210 * s, 24, 258, 277, porcelain, 4)
  }
  // Three full turns around the straight part of the rail, with one
  // short end above the water and a longer tail dipping under it.
  const wrap = Array.from({ length: 49 }, (_, i) => {
    const a = (i * pi) / 8
    return [-300.2 + i * 0.048, 34 - 1.38 * Math.sin(a), -50.38 + 1.38 * (1 - Math.cos(a))]
  })
  cord(
    api,
    [
      [-302, 25, -51],
      [-301, 27, -50.6],
      [-301, 31, -51.6],
      [-300, 33, -51.7],
      [-300.2, 34.75, -51.05],
      ...wrap,
      [-297.8, 31, -50.64],
      [-298.2, 27, -50.8],
      [-297, 18, -49.2],
      [-298, 3, -49],
      [-296, 1, -48],
      [-290, 0.56, -47],
      [-285, -1, -44],
      [-282, -6, -43],
    ],
    0.24,
    vermilion,
    206,
  )
  for (let j = 0; j < 11; j++) {
    surface(-281.5 + j * 11, 0, 11, 110, -6 * (j + 1))
    box(-276.8 + j * 11, -6 * (j + 1) + 0.1, 0, 1.3, 0.25, 110, 0x6d9893, 4)
  }
  // The far bath is reached from the low openings below the scoreboard.
  // The inspection stair has a broad dry landing at both ends, so swimmers
  // and non-swimmers can both gain the upper level.
  surface(221.5, 0, 133, 140, 0, milk, 145)
  // Return from the water to the dry landing via a second short flight.
  for (let i = 0; i < 8; i++) {
    const x = 149.5 - 11 * i
    surface(x, 11, 11, 90, -6.5 * (i + 1))
    box(x - 4.5, -6.5 * (i + 1) + 0.11, 11, 1.84, 0.26, 89, lapis, 4)
  }
  for (const z of [-34, 56]) {
    pipe(
      api,
      [
        [184, 0, z],
        [184, 33, z],
        [154, 33, z],
        [80, -11, z],
        [80, -46, z],
      ],
      1.14,
      nick,
      10,
    )
    cyl(184, 0.69, z, 4.8, 1.4, pewter, 6)
    slab(132, z, 103, 2, -46, 32, 0, 1.86)
  }
  api.light(104, 39, 21, 0xffcf8a, 169, 0.72)
  api.light(82, -38, 17, 0x8af7ff, 118, 0.85)
  for (let j = 0; j < 16; j++) {
    const z = -75.5 - j * 11,
      y = 7 * (j + 1)
    surface(202, z, 76, 11, y, milk, 8)
    box(202, y + 0.06, z + 4.75, 76, 0.18, 1.2, ceramic, 4)
    for (const s of both) slab(202 + 37.5 * s, z, 2, 11, y - 5, y + 36, 0, 2)
  }
  for (const s of both) {
    const x = 202 + 37.5 * s
    rod([x, -2, -70], [x, 110, -246], 3, ceramic, 6, true)
    rod([x, 40, -70], [x, 152, -246], 1.2, nick)
    for (let i = 0; i <= 4; i++) {
      const z = -70 - i * 44
      rod([x, 28 * i, z], [x, 40 + 28 * i, z], 0.96, nick)
    }
  }
  surface(248, -286, 183, 80, 112, porcelain, 14)
  surface(292, 24, 94, 540, 112, porcelain, 14)
  for (const [x, z, w, d] of [
    [245, 24, 1, 540],
    [336, -16, 1, 620],
    [248, -324, 182, 1],
    [292, 294, 94, 1],
    [161, -286, 1, 80],
  ]) {
    const steps = Math.ceil(Math.max(w, d) / 50)
    for (let i = 0; i <= steps; i++)
      cyl(x + (w - 1) * (i / steps - 0.5), 131, z + (d - 1) * (i / steps - 0.5), 1.92, 40, nick, 6)
    for (const y of [132, 151])
      rod([x - (w - 1) / 2, y, z - (d - 1) / 2], [x + (w - 1) / 2, y, z + (d - 1) / 2], 1.05, nick)
    slab(x, z, w, d, 112, 152)
  }
  for (const z of [-258, -127, 144, 281]) {
    box(302, 95, z, 104, 7, 8, ceramic, 6)
    rod([352, 62, z], [260, 95, z], 2.5, ceramic, 6, true)
    slab(343, z, 20, 9, 58, 99)
    const face = elevation(api, 353.8, z, -q)
    face.box(0, 75, 1, 11, 46, 2, ceramic, 6)
    for (const dir of both) for (const y of [56, 88]) face.screw(dir * 3.3, y, 2.29, 0.66)
  }
  // A single timekeeper's window throws the service stair into silhouette.
  sash(api, 353.8, 54, 0, 137, 79, -q, 0xffeac4, 5, 3)
  sash(api, 353.8, 198, -172, 165, 76, -q, 0xffdeab, 6, 3)
  sash(api, 353.8, 198, 172, 165, 76, -q, 0xffdeab, 6, 3)
  api.light(182, 78, -47, 0xffdca6, 168, 1.3)
  api.light(244, 108, -192, 0xffe1b6, 206, 0.79)
  api.light(-198, 29, -61, 0xbfede1, 130, 0.44)
  api.light(-61, -76, 21, 0x82f3ef, 171, 0.71)
  api.light(-318, 54, -76, 0xf2c693, 121, 0.79)
  // A brassy pace clock mounted high on the judges' wall ticks independently.
  const e = elevation(api, 157, 0, q)
  e.put('dial', 0, 187, 5, 119.25, 10, 119.25, ceramic, 6, q)
  e.put('dial', 0, 187, 11, 111, 4, 111, midnight, 6, q)
  e.put('dial', 0, 187, 13.3, 107, 0.9, 107, 0xffeed2, 17, q)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1024
  const g = canvas.getContext('2d')
  if (g.beginPath) {
    // Screen-print the ink only. The worn vitreous casing, ticks and the
    // reflection sweeping across the dial are all rendered by the game.
    g.translate(512, 512)
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    for (let k = 0; k < 60; k++) {
      const a = (k * pi) / 30
      if (k % 5 !== 0) continue
      g.save()
      g.rotate(a)
      g.fillStyle = k ? '#1d302b' : '#982a21'
      g.fillRect(-6, -494, 12, 36)
      g.restore()
      g.fillStyle = k % 15 === 0 ? '#982a21' : '#1d302b'
      g.font = 'bold 95px Arial'
      g.fillText(String(k || 60), Math.sin(a) * 382, -Math.cos(a) * 382)
    }
    g.fillStyle = '#284b46'
    g.font = 'italic bold 56px Georgia'
    g.fillText('Aster Row', 0, -164)
    g.font = 'bold 22px Arial'
    g.fillText('M U N I C I P A L    B A T H S', 0, -111)
    g.font = '28px Arial'
    g.fillText('Nº  1147', 0, 146)
    const tex = new T.CanvasTexture(canvas)
    tex.colorSpace = T.SRGBColorSpace
    const ink = new T.Mesh(
      new T.PlaneGeometry(107, 107),
      new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }),
    )
    ink.position.set(...e.point(0, 187, 13.82))
    ink.rotation.y = q
    api.group.add(ink)
  }
  e.disc(0, 187, 16, 3.7, 3, vermilion)
  const hand = new T.Group()
  hand.position.set(...e.point(0, 187, 15))
  hand.rotation.order = 'YXZ'
  hand.rotation.y = q
  const pointer = new T.Mesh(
    new T.BoxGeometry(1.06, 62, 0.56),
    new T.MeshBasicMaterial({ color: vermilion }),
  )
  pointer.position.set(0, 19, 0)
  hand.add(pointer)
  api.group.add(hand)
  api.updates.push((t) => {
    hand.rotation.z = (-(31 + Math.floor(t)) * pi) / 30
  })
}

export function architecture(api) {
  const surface = basin(api)
  ;[longBath, grotto, ringHall, slideHouse, divingWell][api.col + 2](api, surface)
}

export function fittings(api, id) {
  const { col } = api
  // One lifesaving ring by the water, enamel shoes and four cloth bindings.
  const e = elevation(api, 0, 353.85, pi)
  const u = id % 2 ? 218 : -208
  e.slab(u, 5, 33, 10, 36, 70, 2.25)
  e.box(u, 52, 0.98, 19, 34, 1.9, midnight, 6)
  e.box(u, 63, 3, 6, 3, 4, nick, 6)
  e.put('hoop', u, 52, 5, 28, 28, 28, vermilion)
  e.ring(u, 52, 5.5, 31, milk, 0)
  for (const s of both) {
    e.bevel(u, 52 + s * 12.3, 5, 4.52, 5.1, 4.24, milk)
    e.bevel(u + s * 12.3, 52, 5, 5.1, 4.52, 4.24, milk)
  }
  // The wall riser belongs to both the boiler room and these baths. The
  // terracotta feed follows the available headroom back to the service hall.
  const x = col === 0 ? -272 : col === 2 ? 277 : 264,
    z = col === 2 ? -338 : -252
  const y = col === 1 ? 195 : 139
  pipe(
    api,
    [
      [x, -145, z],
      [x, y, z],
      [x, y, -346],
      [x - 85, y, -346],
      [x - 85, y, -360],
    ],
    2.5,
    oxblood,
    14,
  )
  api.slab(x, z, 5, 5, -145, y)
  for (const h of [-120, -51, 1, 81]) api.cyl(x, h, z, 7, 2.4, bronze, 6)
  if (col === 1) {
    // Original varnished timber chair on a steel lifeguard tower.
    const a = elevation(api, -239, 131, 1.33)
    for (const s of both) {
      a.rod([s * 20, 0, -22], [s * 14, 79, -11], 1.32, nick)
      a.rod([s * 20, 0, 29], [s * 14, 79, 12], 1.32, nick)
      a.rod([s * 14, 79, -11], [s * 14, 79, 12], 1.32, nick)
      pipe(
        api,
        [
          [s * 14, 79, -9],
          [s * 14, 98, -9],
          [s * 14, 98, 10],
          [s * 14, 79, 10],
        ].map((p) => a.point(...p)),
        0.9,
        nick,
        7,
      )
    }
    for (let i = 0; i < 7; i++) a.box(0, 5 + i * 10, 25.9 - 1.85 * i, 31, 1.3, 5, lapis, 4)
    for (let i = 0; i < 6; i++) {
      a.bevel(0, 79.9, -9 + 3.68 * i, 29, 1.32, 3.37, milk)
      a.bevel(0, 83.8 + i * 3.67, -10 - i * 0.58, 28, 3.41, 1.35, vermilion, 0, -0.16)
    }
    a.slab(0, 4, 38, 48, 0, 103)
    a.sign(0, 94, -9.49, 22, 'VACANT', '', '#a72f1b', '#f9efdc')
  }
  finishPipes(api)
}
