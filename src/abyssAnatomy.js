// The witness. Inches, local +Z is the nose, +Y the dorsal surface.
// All the soft parts, teeth and lenses share a single skinned mesh.
import * as T from 'three'
const { sin, cos, pow, PI, abs, max, exp } = Math
const gauss = (x) => exp(-x * x)
const step = T.MathUtils.smoothstep
export const tail = 990
export const vertebrae = 31

// Smooth section curves specified by successive lengths down the animal.
// Limiting the slope to the incoming and outgoing tangents prevents e.g.
// the thin trailing edge from inverting as the fin ends.
function loft(table) {
  const slopes = table.map((row, i) =>
    row.map((v, j) => {
      const a = table[i - 1],
        b = table[i + 1]
      const left = a && (v - a[j]) / (row[0] - a[0])
      const right = b && (b[j] - v) / (b[0] - row[0])
      return !b ? left : !a ? right : left * right > 0 ? (2 * left * right) / (left + right) : 0
    }),
  )
  return (x) => {
    let i = 0
    while (i + 2 < table.length && x > table[i + 1][0]) i++
    const a = table[i],
      b = table[i + 1],
      dx = b[0] - a[0]
    const t = T.MathUtils.clamp((x - a[0]) / dx, 0, 1),
      s = 1 - t
    return a
      .slice(1)
      .map(
        (v, k) =>
          v * s * s * (1 + 2 * t) +
          b[k + 1] * t * t * (1 + 2 * s) +
          t * s * dx * (s * slopes[i][k + 1] - t * slopes[i + 1][k + 1]),
      )
  }
}

// Axial station, semi-beam, semi-height and vertical displacement.
// The caudal peduncle narrows abruptly, leaving a low paired keel.
const hull = loft([
  [-116, 0, 0, -9.1],
  [-114, 10, 5.8, -8.8],
  [-105, 24, 12.9, -7.6],
  [-85, 38.2, 20.7, -4.7],
  [-67, 46.4, 28, -1],
  [-34, 56.6, 43.8, 1.4],
  [0, 62, 58, 2],
  [43, 70, 70, 1.3],
  [109, 76, 79, 1],
  [190, 82, 88, 1],
  [297, 81, 91, 0],
  [430, 69, 77, 0],
  [535, 49, 54, 0],
  [655, 30, 32, 0],
  [739, 20, 21, 1],
  [776, 18, 19, 1],
  [815, 17, 22, 0],
  [843, 12, 19, 1],
  [874, 0, 0, 2],
])
const lipStart = -67,
  lipRows = 65,
  hinge = 39
// Upper and lower skin terminate on two sides of a U-shaped cut.
// At its posterior end both join the original uninterrupted section.
function mouth(d, section) {
  const [, h, b] = section
  const u = step(d, lipStart, hinge),
    s = Math.sqrt(u)
  // A low preoral shelf leads into a long descending jaw crease.
  const y = -29 - 3.5 * s - 12.0 * step(d, -35, hinge) + 1.45 * gauss((d + 30) / 17) * s
  const edge = d <= lipStart ? -1 : d >= hinge ? -0.67 : max(-1, (y - b) / h)
  const upper = b + h * edge
  const open = 8.5 * (1 - step(s, 0.52, 1)) * (1 + 0.055 * sin(s * PI))
  const shift = 4.5 * (1 - step(d, lipStart, hinge))
  return { upper, lower: upper - open, edge, shift }
}
export function* anatomy() {
  const data = [],
    tags = [],
    mandible = [],
    indices = []
  function* grid(m, n, fn, close = false, reverse = false) {
    const start = data.length / 3
    const stride = close ? n : n + 1
    for (let i = 0; i <= m; i++) {
      if (i && i % 10 === 0) yield
      for (let j = 0; j < stride; j++) {
        const [x, y, z, kind = 0, q = 0, t = 0, a = 0, jawWeight = 0] = fn(i / m, j / n)
        // The snout and cheek broaden below the level of the orbit.
        const breadth = step(z, -18, 46) * (1 - step(z, 89, 116))
        const breadthFactor = 0.38 * step(z, 12, 42) + 0.62 * step(-y, 9, 38)
        const rostrum = step(z, 27, 99)
        // The adductor sits just behind the angle of the jaw. In a
        // head-on view it fills the gap between cheek and lower jaw.
        const adductor = gauss((y + 40) / 18.7) * gauss((z + 13) / 36) * step(abs(x), 10, 47)
        const tuck = gauss((y + 40) / 16) * gauss((z + 7) / 37) * step(abs(x), 17, 49)
        const temple = gauss((z - 68) / 20) * step(y, 1, 27)
        const side = Math.sign(x)
        // Raise the centre of the dental arch while the two corners
        // descend into the cheeks, including their tooth sockets.
        const jaw = (1 - step(y, -24, -6)) * step(z, -65, -8)
        const arch =
          5.9 * gauss(x / 33) * step(z, 16, 59) - 5.2 * step(abs(x), 30, 55) * (1 - step(z, 21, 63))
        const compression = gauss((z - 88) / 20) * step(y, -5, 19)
        data.push(
          x * (1 + 0.082 * breadth * breadthFactor + 0.029 * rostrum) + side * adductor * 7.3,
          y * (1 + 0.017 * rostrum) - 0.7 * temple + 0.83 * compression - 2.1 * tuck + jaw * arch,
          z -
            17 * step(z, 9, 124) +
            (5.4 - 4.1 * step(y, -16, 14)) * step(z, 16, 60) * (1 - step(z, 62, 108)),
        )
        mandible.push(jawWeight * step(z, -33, 10))
        tags.push(kind, q, t, a)
        if (i < m && j < n) {
          const l = start + i * stride + j,
            r = start + i * stride + ((j + 1) % stride)
          if (reverse) indices.push(r, l, l + stride, r, l + stride, r + stride)
          else indices.push(l, r, l + stride, l + stride, r, r + stride)
        }
      }
    }
  }
  let section, lip
  const midline = new Map(),
    weld = []
  const chin = loft([
    [lipStart, mouth(lipStart, hull(lipStart)).lower],
    [-65, -42.1],
    [-58, -48.4],
    [-45, -54.8],
    [-18, -62.5],
    [20, -67.4],
    [hinge, hull(hinge)[2] - hull(hinge)[1]],
  ])

  // Concentrate the surface samples around the sockets and the gill slits.
  const stations = [],
    cheeks = new Map()
  for (const [a, b, n] of [
    [-116, lipStart, 18],
    [lipStart, hinge, lipRows],
    [hinge, 165, 87],
    [165, 874, 86],
  ])
    for (let i = 0; i < n; i++) stations.push(a + (b - a) * (a === lipStart ? (i / n) ** 2 : i / n))
  stations.push(874)
  for (const side of [-1, 1]) {
    for (const lower of [false, true]) {
      const rim = []
      cheeks.set(side + (lower ? 'low' : 'high'), rim)
      const offset = lower ? 18 : 0,
        rows = stations.length - offset - 1
      yield* grid(
        rows,
        lower ? 19 : 45,
        (u, v) => {
          const row = Math.round(u * rows) + offset
          if (!v || (v === 1 && (row >= 18 + lipRows || row < 18))) {
            const key =
              v === 0
                ? (lower ? 'chin' : 'crown') + row
                : (row < 18 ? 'rostrum' : side + 'flank') + row
            if (midline.has(key)) weld.push([midline.get(key), data.length])
            else midline.set(key, data.length)
          }
          const d = stations[row]
          if (v === 0) {
            section = hull(d)
            lip = mouth(d, section)
          }
          const [w, h, b] = section
          const { upper, lower: floor, edge, shift } = lip
          const angle = Math.acos(edge)
          const a = lower ? PI - (PI - angle) * v : angle * v
          const s = sin(a),
            c = cos(a)
          let x = s * w,
            y = b + h * c,
            z = -d
          const shadeLip = step(v, 0.89, 1) * (1 - step(d, 10, hinge)) * step(d, lipStart, -55)
          if (lower) {
            if (d < hinge) {
              const [bottom] = chin(d)
              y += floor - upper + (bottom - (b - h + floor - upper)) * (1 - v * v)
            }
            z -= shift
            // The labial shelf wraps forward under the tooth roots.
            const muscle = step(d, lipStart, -58) * (1 - step(d, -10, hinge))
            z += 1.26 * muscle * (1 - v * v)
            x += 4.2 * muscle * sin(v * PI)
            // A little tissue rolls around the mandible.
            x -= shadeLip * 0.68 * step(x, 0, 11)
            y -= shadeLip * 0.17
          } else {
            y += shadeLip * 0.27
            x += shadeLip * 0.65 * step(x, 0, 11)
          }
          // Lateral, unhooded, inset eyes. Slightly raised cartilaginous
          // ring around the socket, with no expressive muscles above it.
          const r = Math.hypot(d * 0.86, y - 3 + 0.12 * d)
          const socket = gauss(r / 9.4),
            orbit = gauss((r - 10) / 4.85)
          x += (-3.1 * socket + (0.35 + 0.85 * step(y, 3, 14)) * orbit) * step(s, 0.48, 0.9)
          // Short supraorbital ridge merges back into the mass of the skull.
          x += 2.2 * gauss((y - 14 + d * 0.18) / 7) * gauss((d - 2) / 25) * step(s, 0.49, 0.83)
          const ala = gauss((d + 75) / 18) * gauss((y + 3) / 9)
          x += 1.1 * ala * step(s, 0.04, 0.36)
          // Five long gill cuts, with a raised lamella ahead of each.
          let shadow = 0,
            flex = 0
          if (d > 28 && d < 173)
            for (let j = 0; j < 5; j++) {
              const bend = y / 51
              const slit = (d - 63 - 17.8 * j - bend * (1 + j * 2.46) - 6 * bend * bend) / 2.52
              const mask = 1 - step(abs(y + 5), 42 - 1.2 * j, 55 - 1.65 * j)
              const notch = gauss(slit) * mask,
                fold = gauss((slit + 1.75) / 1.62) * mask
              x += fold * 3.6 - notch * 5.4
              shadow += notch
              flex += fold
            }
          if (d >= lipStart && d <= hinge) {
            // The wedge tapers into a soft fold at the jaw joint.
            const band = gauss((d - 3) / 19) * step(x, 3, 36) * (1 - step(d, 17, hinge))
            const fold = gauss((v - 0.92 - 0.026 * sin(0.1 * d)) / 0.046)
            x += band * (2.09 * fold - 0.88 * step(v, 0.9, 1))
            const bias = side * step(x, 1, 39) * step(v, 0.47, 1) * (1 - step(d, 7, hinge))
            y += bias * (0.44 * sin(0.11 * d + 0.17) + 0.54)
            const t = (row - 18) / lipRows
            // Broad preoral arch with a soft, inward-turning corner.
            const slip = step(t, 0, 0.46) * (1 - step(t, 0.7, 1))
            const flare = gauss((t - 0.8) / 0.187) * step(t, 0.5, 0.77) * (1 - step(t, 0.79, 1))
            if (lower) {
              // The branchial floor curves out below the hinge.
              x += step(v, 0, 0.84) * (-0.21 * slip + 3.16 * flare)
              y -= step(v, 0.3, 1) * slip * 0.4
            } else {
              x += step(v, 0.68, 1) * (flare * 3.64 + 0.95 * slip)
            }
            if (v === 1) rim.push([t, x, y, z])
          }
          const keel = gauss(c / 0.16) * step(d, 534, 759) * (1 - step(d, 794, 874))
          x += keel * 7.3
          const ridge = gauss(s * 4.5) * max(0, c) * step(d, -26, 88) * (1 - step(d, 483, 700))
          y += ridge * 2.6
          const groove = gauss((c - 0.09) * 29) * step(d, 157, 316) * (1 - step(d, 706, 790))
          x -= groove * 0.59
          return [
            side * x,
            y,
            z,
            0,
            max(
              0.035,
              1 - shadow * 0.96 - socket * 0.87 - orbit * 0.25 - shadeLip * 0.33 - groove * 0.27,
            ),
            lower ? c : c + 0.11 * step(s, 0.49, 0.91) * step(z, -45, 27),
            flex,
            lower ? 1 : 0,
          ]
        },
        false,
        lower ? side === 1 : side === -1,
      )
    }
    yield
  }
  // Rim points come straight from the skin. A cross section starts on
  // the cheek, turns over the labial cartilage and tucks in under the
  // gums. The line of the mouth follows the muscle all the way back to
  // the commissure. Tangent space keeps its thickness around the bend.
  const upperFold = loft([
    // u, inset, extension into opening, shade
    [0, 0, 0, 1],
    [0.1, 0.32, 0.87, 1],
    [0.24, 0.49, 1.9, 0.92],
    [0.4, 1.37, 3.37, 0.74],
    [0.53, 2.74, 4.17, 0.63],
    [0.69, 4.56, 3.79, 0.46],
    [0.82, 5.8, 2.45, 0.34],
    [1, 6.22, 1.78, 0.2],
  ])
  const lowerFold = loft([
    [0, 0, 0, 0.94],
    [0.12, 0.06, 0.42, 0.78],
    [0.28, 0.43, 0.93, 0.67],
    [0.43, 1.23, 1.41, 0.61],
    [0.6, 2.73, 1.8, 0.48],
    [0.76, 3.93, 1.74, 0.33],
    [1, 6.29, 0.7, 0.21],
  ])
  for (const side of [-1, 1]) {
    const palate = []
    for (const lower of [false, true]) {
      const skin = loft(cheeks.get(side + (lower ? 'low' : 'high')))
      const fold = lower ? lowerFold : upperFold
      // Upper teeth sit just outside the lower row. Their bases remain
      // concealed behind the overhanging lip when the mouth is shut.
      function surface(t) {
        const [x, y, z] = skin(t)
        const [x0, , z0] = skin(t - 0.007)
        const [x1, , z1] = skin(t + 0.007)
        const a = Math.atan2(z1 - z0, x1 - x0)
        const nx = -sin(a) * step(t, 0, 0.06),
          nz = cos(a)
        const arc = 1 - step(t, 0.48, 1)
        const wrinkles =
          0.26 * sin(51 * t + 1.7 * side) + 0.16 * sin(85 * t + 0.8 * side) + 0.09 * cos(143 * t)
        const sign = lower ? 1 : -1
        const press = step(t, 0, 0.14) * (1 - step(t, 0.54, 0.93))
        const offset = 0.51 * sin(8.17 * t + side * 0.65) * press + wrinkles * step(t, 0, 0.19)
        function point(inset, extension, along = 0) {
          return [
            side * (x + along * nz - inset * nx),
            y + sign * extension,
            z - along * nx - inset * nz,
          ]
        }
        function edge(u) {
          const [i, e, c] = fold(u)
          const inset =
            arc *
            (i +
              0.19 * offset * sin(PI * u) +
              (lower ? -0.46 : 1.3 * (1 - step(t, 0, 0.37))) * sin(PI * u))
          const extension =
            arc *
            (e + offset * step(u, 0, 0.45) * (lower ? 0.66 : 1)) *
            (lower ? 1.15 : 0.89 + 0.29 * step(t, 0, 0.31))
          return [...point(inset, extension), c]
        }
        return { arc, offset, edge, point }
      }
      let frame
      yield* grid(
        lipRows,
        14,
        (t, u) => {
          if (!u) frame = surface(t)
          const [x, y, z, c] = frame.edge(u)
          // A few dark striations let the folds read through turbid water.
          const crease = 0.23 * gauss((u - 0.74 - frame.offset * 0.13) / 0.087)
          const wet = c * (1 - crease) * (lower ? 0.67 : 0.95)
          return [x, y, z, 0, wet, -0.84, 0, lower ? 1 : 0]
        },
        false,
        lower ? side === 1 : side === -1,
      )
      const end = []
      yield* grid(lipRows, 11, (t, u) => {
        if (!u) frame = surface(t)
        const { arc, point, edge, offset } = frame
        const lip = edge(1)
        const d = lower ? 12.49 : 8.66
        const pitch = lower ? 31.3 : 26
        const scallop = 0.33 + 0.62 * cos(PI * (pitch * t + 0.5)) + 0.55 * offset
        const root = point(arc * (d + 5.4), -3 * arc)
        const mid = point(arc * (d + 0.75), arc * (1.47 + scallop))
        const a = (1 - u) * (1 - u),
          b = 2 * u * (1 - u),
          c = u * u
        const p = mid.map((v, j) => lip[j] * a + v * b + root[j] * c)
        if (u === 1) end.push(p)
        return [...p, 7, 0.2 + 0.54 * sin(PI * u), 0, 0, lower ? 1 : 0]
      })
      palate.push(end)
      // Blunt root, flattened triangular crown and swept, chipped tip.
      // The small replacement row reclines farther into the mouth.
      for (const future of [false, true]) {
        const count = (lower ? 11 : 10) + (future ? 1 : 0)
        for (let j = 0; j < count; j++) {
          if (future && (j * 7 + 3 * side + 37) % 4 === 1) continue
          const seed = 51.296 * j + 10.82 * side + (lower ? 9 : 0)
          const t = ((j + 0.48 + 0.086 * sin(seed)) / (count + 0.51)) * 0.793
          const { arc, point, offset } = surface(t)
          const root = lower ? 11.35 : 7.87
          const depth = (root + (future ? 4 : 0)) * arc
          const length =
            (lower ? 4.87 : 8.51) *
            (1 + 0.13 * sin(seed + 0.7) + 0.14 * sin(j * 0.94)) *
            (1 - 0.31 * t) *
            (future ? 0.61 : 1) *
            arc
          const width =
            (lower ? 3.39 : 4.65) * (1 - 0.12 * cos(seed + 0.59) + 0.08 * t) * (future ? 0.72 : 1)
          const slant = 1.74 * sin(seed * 0.87) + t * 1.91
          const chip = j === (lower ? 5 : 2) + (side > 0 ? 1 : 0)
          yield* grid(
            5,
            8,
            (h, v) => {
              const u = h * (chip ? 0.76 : 1),
                a = v * 2 * PI
              const radius = (1 - u) * (chip && h === 1 ? 0 : 1 + 0.15 * sin(PI * u))
              const bruise = 0.1 * sin(seed + 24.5 * u)
              const along = cos(a) * radius * width * (1 + bruise) + slant * u * u
              const inset = depth + 0.92 * sin(a) * radius + (future ? 2.19 : 1.17) * u * u
              const extension = (length + 0.86) * u - 0.86 + offset * 0.37
              const translucence = (0.17 + 0.78 * step(u, 0, 0.89)) * (future ? 0.49 : 1)
              return [
                ...point(inset, extension, along),
                8,
                translucence * (0.92 + 0.08 * sin(seed)),
                u,
                0,
                lower ? 1 : 0,
              ]
            },
            true,
          )
        }
      }
    }
    // Both gum margins are stitched into the same vaulted cavity.
    // Jaw weights interpolate through the elastic lining at the back.
    yield* grid(lipRows, 12, (t, v) => {
      const i = Math.round(t * lipRows),
        p = palate[0][i],
        q = palate[1][i]
      const recess = sin(PI * v) ** 0.65 * (1 - step(t, 0.59, 1))
      return [
        (p[0] * (1 - v) + q[0] * v) * (1 - 0.47 * recess),
        p[1] * (1 - v) + q[1] * v + recess * 3 * sin(PI * v * 2),
        p[2] * (1 - v) + q[2] * v - 27 * recess,
        6,
        0.36,
        0,
        0,
        v,
      ]
    })
    // Cold spherical lens on each side. The skin itself forms the rim.
    yield* grid(
      20,
      29,
      (u, v) => {
        const a = 2 * PI * v,
          b = u * PI
        return [
          60.5 * side + 5.95 * sin(b) * cos(a),
          3 + 5.95 * sin(b) * sin(a),
          5.95 * cos(b),
          3,
          side,
        ]
      },
      true,
    )
    // A low, folded cartilaginous socket wraps around most of the eye.
    // The upper edge projects slightly to break the circle in profile.
    yield* grid(
      12,
      39,
      (u, v) => {
        const a = 2 * PI * v,
          l = cos(a),
          k = sin(a),
          roof = max(0, k)
        const z = l * (5.56 + 10.7 * u)
        const y = 3 + k * (4.7 - 1.13 * roof + 10.9 * u) - l * 0.93
        const [w, h, b] = hull(-z)
        const roll = sin(u * 19) * exp(-u * 3.22)
        const skin = w * Math.sqrt(max(0, 1 - ((y - b) / h) ** 2)) - 1
        const x = (64.4 + 1.32 * roof - z * 0.14 + 0.6 * roll) * (1 - u) + skin * u
        return [side * x, y, z, 0, 0.49 + 0.52 * step(u, 0.01, 0.56) + 0.18 * roll, (y - b) / h, 0]
      },
      true,
    )
    // Slitted nares, followed by tiny ampullary pores scattered in a
    // loose arc across the lower half of each side of the rostrum.
    for (let i = -1; i < 57; i++) {
      const nares = i < 0
      const d = nares ? -76 : -109 + ((i * 15.47 + sin(i * 13.32) * 4) % 53)
      const [w, h, b] = hull(d)
      const c = nares ? -0.56 : -0.01 - 0.8 * (0.5 + 0.5 * sin(i * 22.471 + side * 2.91))
      const y = b + h * c
      const x = w * Math.sqrt(1 - c * c) + 1.1 * gauss((d + 75) / 18) * gauss((y + 3) / 9)
      const size = nares ? 0.53 : 0.13 + 0.26 * (0.5 + 0.5 * cos(i * 234.1))
      yield* grid(
        nares ? 9 : 3,
        nares ? 16 : 5,
        (u, v) => {
          const r = sin(PI * u) * size,
            a = v * 2 * PI
          const dz = r * cos(a) * (nares ? 3.3 : 1),
            dy = r * sin(a) * (nares ? 5.7 : 1)
          return [
            side * (x - 0.46 * dz - c * 0.96 * dy + cos(PI * u) * size * (nares ? 1.9 : 0.88)),
            y + dy,
            -d + dz + (nares ? 0.35 : 0) * dy,
            9,
            nares ? 0.23 : 0.48,
          ]
        },
        true,
      )
    }
    yield
  }
  // Rigid swept pectorals and smaller paired pelvic fins. Cambered
  // sections have round noses, knifelike trailing edges and raked tips.
  for (const side of [-1, 1])
    for (const pelvic of [false, true]) {
      const foil = loft(
        pelvic
          ? [
              [0, 18, 451, 526, 9, -34],
              [0.33, 48, 472, 518, 5, -57],
              [0.7, 73, 511, 533, 3, -67],
              [1, 94, 553, 553, 0, -75],
            ]
          : [
              [0, 41, 134, 286, 18, -32],
              [0.12, 76, 146, 267, 16, -42],
              [0.32, 119, 169, 253, 13, -55],
              [0.6, 171, 216, 265, 9, -69],
              [0.86, 221, 277, 294, 4, -88],
              [1, 246, 320, 320, 0, -94],
            ],
      )
      yield* grid(
        pelvic ? 22 : 48,
        pelvic ? 20 : 40,
        (u, v) => {
          if (v === 0) section = foil(u)
          const [x, start, end, thick, mid] = section
          const a = 2 * PI * v,
            f = (1 - cos(a)) * 0.5
          const d = start + (end - start) * f
          // Spread the shoulder over the barrel before it tapers into a foil.
          const collar = 1 + 0.57 * (1 - step(u, 0.05, pelvic ? 0.34 : 0.235))
          const y = mid + sin(a) * thick * collar * (1.22 - 0.88 * f) + sin(f * PI) * thick * 0.29
          return [side * x, y, -d, pelvic ? 2 : 1, u, sin(a), f]
        },
        true,
      )
    }
  // A swept first dorsal, second dorsal, anal and vertical lunate
  // caudal blades. Each back edge has its own history of missing tissue.
  const planes = [
    [
      1,
      1,
      [
        [0, 209, 452, 17, 62],
        [0.12, 243, 423, 16, 92],
        [0.23, 265, 393, 14, 109],
        [0.45, 299, 374, 11, 159],
        [0.68, 338, 371, 7, 209],
        [0.87, 369, 381, 3.4, 248],
        [1, 395, 395, 0, 266],
      ],
      [
        [0.24, 0.012, 11],
        [0.359, 0.017, 16],
        [0.53, 0.038, 15],
        [0.58, 0.012, 5],
        [0.74, 0.017, 8],
        [0.88, 0.012, 4],
      ],
    ],
    [
      1,
      1,
      [
        [0, 605, 685, 11, 19],
        [0.36, 628, 673, 7, 39],
        [0.76, 655, 670, 4, 54],
        [1, 678, 678, 0, 66],
      ],
      [],
    ],
    [
      -1,
      -1,
      [
        [0, 617, 702, 9, 17],
        [0.36, 644, 688, 6, 33],
        [0.77, 673, 685, 4, 49],
        [1, 691, 691, 0, 61],
      ],
      [],
    ],
    [
      1,
      0,
      [
        [0, 765, 886, 17, -6],
        [0.14, 786, 878, 18, 26],
        [0.33, 827, 882, 15, 71],
        [0.58, 871, 902, 10, 134],
        [0.8, 922, 939, 6, 186],
        [1, 990, 990, 0, 220],
      ],
      [
        [0.129, 0.013, 7],
        [0.36, 0.014, 6],
        [0.71, 0.031, 7],
        [0.81, 0.016, 5],
      ],
    ],
    [
      -1,
      0,
      [
        [0, 764, 886, 17, -6],
        [0.18, 790, 878, 18, 23],
        [0.44, 836, 886, 13, 68],
        [0.75, 893, 910, 7, 123],
        [1, 953, 953, 0, 156],
      ],
      [
        [0.25, 0.014, 6],
        [0.36, 0.017, 7],
        [0.59, 0.019, 5],
      ],
    ],
  ]
  let lowerBlade
  for (const [side, zone, profile, notches] of planes) {
    if (!zone && side < 0) lowerBlade = data.length / 3
    const foil = loft(profile)
    const rows = notches.length ? 105 : 20
    yield* grid(
      rows,
      notches.length ? 21 : 12,
      (u, v) => {
        if (v === 0) section = foil(u)
        const [start, end, thick, y] = section
        let damage = 0
        for (const [p, w, d] of notches) damage += d * max(0, 1 - abs((u - p) / w))
        damage += (0.5 + 0.46 * sin(167 * u)) * step(u, 0.1, 0.22) * (1 - step(u, 0.86, 1))
        const a = 2 * PI * v,
          f = (1 - cos(a)) * 0.5
        const station = start + (end - start) * f - damage * f ** 4
        const cuff =
          zone === 0 ? 1 : 1 + 0.53 * (1 - step(u, 0.04, profile.length > 4 ? 0.238 : 0.47))
        const x = sin(a) * thick * cuff * (1.19 - 0.95 * f)
        return [x, y * side, -station, 5, 1, zone, f]
      },
      true,
    )
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(data, 3))
  geometry.setAttribute('jawWeight', new T.Float32BufferAttribute(mandible, 1))
  geometry.setAttribute('tissue', new T.Float32BufferAttribute(tags, 4))
  geometry.setIndex(indices)
  // Generate smooth area-weighted skin normals in bounded slices. A
  // monolithic computeVertexNormals() could block the portal approach.
  const normals = new Float32Array(data.length)
  const normal = new T.BufferAttribute(normals, 3)
  const a = new T.Vector3(),
    b = new T.Vector3(),
    c = new T.Vector3()
  for (let i = 0; i < indices.length; i += 3) {
    if (i % 12000 === 0) yield
    const l = indices[i] * 3,
      m = indices[i + 1] * 3,
      n = indices[i + 2] * 3
    a.fromArray(data, l)
    b.fromArray(data, m).sub(a)
    c.fromArray(data, n).sub(a)
    b.cross(c)
    for (let j = i; j < i + 3; j++) {
      const offset = indices[j] * 3
      normals[offset] += b.x
      normals[offset + 1] += b.y
      normals[offset + 2] += b.z
    }
  }
  // The paired patches share the same normal along the forehead and chin.
  for (const [l, r] of weld)
    for (let i = 0; i < 3; i++) {
      normals[l + i] = normals[r + i] = normals[l + i] + normals[r + i]
    }
  // Distance to the same loft used by the trunk. Keep a short cuff
  // fixed to it, then smoothly release the moving blade. Its underlying
  // pigmentation and normal are sampled before any swimming deformation.
  const root = new T.BufferAttribute(new Float32Array(normal.count * 2), 2)
  const skinNormal = new T.Vector3()
  for (let i = 0; i < normal.count; i++) {
    if (i % 8000 === 0) yield
    a.fromArray(normals, i * 3)
    // Collapsed end rings can leave a pole with no finite-area neighbour.
    if (a.lengthSq() < 1e-24) a.set(0, 0, data[i * 3 + 2] < -800 ? -1 : 1)
    a.normalize()
    const part = tags[i * 4]
    if (part === 1 || part === 2 || part === 5) {
      const x = data[i * 3],
        y = data[i * 3 + 1],
        d = -data[i * 3 + 2]
      const [w, h, bias] = hull(d)
      // Mirrored strips have opposite windings.
      if (
        (part < 3 && x > 0) ||
        (part === 5 && (tags[4 * i + 2] < 0 || (tags[4 * i + 2] === 0 && i >= lowerBlade)))
      )
        a.negate()
      let free = 1,
        pigment = 0
      if (w > 2 && h > 2) {
        const nx = x / w,
          ny = (y - bias) / h
        const depth = (Math.hypot(nx, ny) - 1) * Math.min(w, h)
        const width = part === 1 ? 33 : part === 2 ? 18 : d < 460 ? 29 : 18
        free = step(depth, 2, width)
        pigment = ny
        if (free < 1) {
          const [w1, h1, b1] = hull(d + 1),
            [w0, h0, b0] = hull(d - 1)
          const dz = ((nx * nx * (w1 - w0)) / w + (ny * (ny * (h1 - h0) + b1 - b0)) / h) * 0.5
          skinNormal.set(nx / w, ny / h, dz).normalize()
          a.lerp(skinNormal, 1 - free).normalize()
        }
      }
      root.setXY(i, free, pigment)
    }
    a.toArray(normals, i * 3)
  }
  geometry.setAttribute('normal', normal)
  geometry.setAttribute('attachment', root)
  return geometry
}
