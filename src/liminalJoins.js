// A shared section through each party wall, drawn in two halves. Local u
// runs along the opening, t back into the room from the building grid.
// Both rooms ask for the same section, even with different ceiling heights.
import * as T from 'three'
const across = [
  [
    [91, 108],
    [124, 108],
    [76, 96],
    [84, 108],
  ],
  [
    [82, 103],
    [121, 103],
    [64, 88],
    [111, 103],
  ],
  [
    [53, 106],
    [53, 106],
    [53, 106],
    [53, 106],
  ],
  [
    [122, 218],
    [127, 216],
    [101, 187],
    [111, 185],
  ],
  [
    [103, 137],
    [71, 114],
    [123, 144],
    [88, 118],
  ],
  [
    [86, 110],
    [111, 141],
    [97, 111],
    [117, 154],
  ],
  [
    [69, 134],
    [92, 133],
    [98, 181],
    [73, 125],
  ],
  [
    [99, 274],
    [74, 329],
    [78, 175],
    [126, 372],
  ],
]
const depth = [
  [
    [61, 103],
    [47, 95],
    [54, 103],
    [62, 98],
    [52, 103],
  ],
  [
    [47, 89],
    [52, 92],
    [50, 92],
    [48, 89],
    [55, 94],
  ],
  [
    [51, 98],
    [45, 98],
    [51, 98],
    [51, 98],
    [51, 98],
  ],
  [
    [70, 100],
    [65, 98],
    [63, 99],
    [63, 99],
    [69, 118],
  ],
  [
    [54, 98],
    [54, 98],
    [54, 98],
    [54, 98],
    [56, 101],
  ],
  [
    [58, 108],
    [57, 108],
    [53, 99],
    [57, 108],
    [56, 112],
  ],
  [
    [57, 124],
    [56, 184],
    [53, 120],
    [62, 256],
    [60, 146],
  ],
]
const oxide = 0x86231c,
  brass = 0xb08a54,
  brown = 0x482219,
  black = 0x191818,
  pine = 0x23443e
const both = [-1, 1]
export function section(row, col, sign, ns) {
  if (ns) return depth[row - (sign > 0 ? 1 : 0)]?.[col + 2] || [47, 91]
  return across[row][col + 2 - (sign < 0 ? 1 : 0)] || [40, 91]
}

export function join(api, wall, sign, ns, closed, paint, wallId, skirt) {
  const { row, col, h, custom, put, box, slab, light, rod } = api
  const offset = sign * 357,
    a = ns ? 354 : 360
  const piece = (v, l) => (ns ? wall(v, offset, l, 6) : wall(offset, v, 6, l))
  if (closed) {
    piece(0, 2 * a)
    return
  }
  const [gap, pass] = section(row, col, sign, ns)
  const band = ns ? row - (sign > 0 ? 1 : 0) : row
  const local = (u, y, t) => (ns ? [u, y, sign * (360 - t)] : [sign * (360 - t), y, u])
  function panel(u, y, t, w, l, d, c, id = 0, shape = 'slab', collider = false) {
    const [x, _, z] = local(u, y, t)
    put(shape, x, y, z, ns ? w : d, l, ns ? d : w, c, id)
    if (collider) slab(x, z, ns ? w : d, ns ? d : w, y - l / 2, y + l / 2)
  }
  function pipe(u, y, t, U, Y, F, r, color = oxide) {
    rod(local(u, y, t), local(U, Y, F), r, color, 6)
  }
  for (const s of both) piece(s * (a + gap) * 0.5, a - gap)
  if (h > pass) panel(0, (pass + h) * 0.5, 3, gap * 2, h - pass, 6, paint, wallId, 'slab', true)

  // Drop ceiling continuations through the offices. Several entire wall
  // bays are absent. The skirting returns into the opening instead of
  // framing it in an unexplained strip of bright metal.
  if (band < 1 || (!ns && row === 1)) {
    for (const s of both) {
      panel(s * gap, 2.72, 3, 0.64, 5.44, 6, skirt)
      panel(s * gap, 5.48, 3, 0.76, 0.35, 6, skirt)
    }
    if (pass < h) panel(0, pass - 0.54, 3, 2 * gap, 1.08, 5.99, 0xc6bc9e, 3)
    return
  }
  // Hotel corridors use a wide, deep walnut casing with brass inlay.
  if ((!ns && row === 2) || (ns && band === 1)) {
    for (const s of both) {
      panel(s * (gap + 2.4), pass * 0.5, 4, 9, pass, 8, brown, 23)
      panel(s * (gap + 5), pass * 0.5, 8, 2, pass, 1.1, 0x6f3a27, 23, 'bevel')
      panel(s * (gap + 1), pass * 0.5, 8, 0.38, pass, 0.45, brass, 6)
      panel(s * (gap + 2.4), 6, 5, 10, 12, 9, 0x351a11, 23)
    }
    panel(0, pass + 3, 4, 2 * gap + 16, 9, 8, brown, 23)
    panel(0, pass + 1, 8, 2 * gap + 2, 0.48, 0.45, brass, 6)
    if (ns) {
      panel(0, 0.08, 3, 2 * gap, 0.16, 5.99, 0x97764e, 6)
      if (row === 1) {
        panel(0, pass - 1.75, 3, 2 * gap, 0.51, 5.99, black)
        light(0, 77, sign * 338, 0xffb767, 110, 0.72)
      }
    }
    return
  }
  // The changing-room side is glazed all the way through the reveal.
  // A single return line bends above the service opening and continues
  // back through the wall. No matching exit signs or trim kits.
  if (ns && band === 2) {
    if (row === 2) for (const y of [h - 6, h - 2]) panel(0, y, 6, gap * 2, 2, 0.93, 0xad8451, 6)
    if (col === -2 && row === 2) {
      changingRoom(api, panel, pipe, local, gap)
      return
    }
    const run = row === 2 ? 32 : 14
    for (const s of both) {
      const colr = row === 2 ? [0xaea888, 0xccc1a6, 0xbccfc4][col + 2] : 0xd9ded1
      panel(s * (gap + 2.1), pass * 0.5, run * 0.5, 9, pass, run, colr, 4, 'slab', true)
      for (const y of [5, 31, 34])
        panel(
          s * (gap - 2.47),
          y,
          run * 0.5,
          0.3,
          y === 5 ? 9 : 1.9,
          run,
          [0x603125, 0x28565d, 0x25503e][col + 2],
          4,
        )
      panel(s * (gap - 3), 47, 7, 1.4, 94, 1.4, pine, 6)
      for (const y of [13, 74]) panel(s * (gap - 4.2), y, 7, 1, 4.2, 1.6, brass, 6)
    }
    panel(0, pass + 2, run * 0.5, gap * 2 + 13, 7, run, 0xd6d8bf, 4)
    if (row === 2) {
      // The tiled lining stops inside the lobby millwork. A slatted
      // oak hood and reeded side panels carry the hotel skirting and
      // dado into the changing-room reveal.
      for (const s of both) {
        panel(s * (gap + 2.1), pass * 0.5, run, 11, pass, 2, 0x4e241a, 23)
        for (let j = 0; j < 6; j++)
          panel(
            s * (gap - 2 + j * 1.61),
            pass * 0.5,
            run + 1.2,
            0.96,
            pass,
            0.79,
            0x763f23,
            23,
            'bevel',
          )
        panel(s * (gap + 2.1), 5, run - 1, 12, 10, 5, brown, 23, 'bevel')
        for (const y of [29, 33]) {
          panel(s * (gap + 2.1), y, run + 1.76, 11.4, 1.16, 0.67, brass, 6)
          panel(s * (gap + 6.84), y, 19, 0.55, 1.16, 26, brass, 6)
        }
        panel(s * (gap + 7), pass * 0.5, 19, 0.86, pass, 27, brown, 23)
        panel(s * (gap + 2), pass - 1, run, 15, 3, 6, 0x723f2a, 23)
      }
      panel(0, pass + 5.5, run - 1, 2 * gap + 20, 12, 6, brown, 23)
      panel(0, pass + 11.4, run - 1, 2 * gap + 23, 2, 8, 0x6d3e28, 23, 'bevel')
      panel(0, pass + 0.89, run + 2.22, 2 * gap + 20, 0.43, 0.45, brass, 6)
      panel(0, pass + 5.68, run + 2.54, 31, 8.3, 0.82, black, 6, 'bevel')
      api.caption(
        0,
        pass + 5.68,
        -360 + run + 3.04,
        24,
        ['STEAM', 'BATHS', 'PLUNGE'][col + 2] || 'BATHS',
        '',
        '#191d18',
        '#e3ba76',
      )
      panel(0, 0.12, run * 0.5, gap * 2, 0.24, run, 0xb2b4a4, 4)
      panel(0, 0.22, run, 2 * gap, 0.44, 3, 0x61381e, 23)
      if (col === -2) {
        for (const s of both) panel(s * 20, pass - 2.2, 15, 14, 3.2, 11, 0xffdba7, 11, 'cushion')
      } else {
        panel(0, pass - 1.6, 16, col === 0 ? 36 : 52, 0.52, 6, col === 0 ? 0xd7ffef : 0xffe2c0, 11)
        if (col === -1) for (const s of both) panel(s * 24, pass - 2, 16, 0.88, 1.54, 7, brass, 6)
      }
      light(0, 78, -338, [0xffce97, 0xffe8cd, 0x97d5eb][col + 2], 110, 0.74)
    } else {
      const s = col % 2 ? -1 : 1
      const x = s * (gap + 14)
      pipe(x, 0, 12, x, 103, 12, 2.6)
      for (const y of [6, 46, 50, 96]) pipe(x, y - 1, 12, x, y + 1, 12, 3.41)
      for (let i = 0; i < 8; i++) {
        const turn = (a) => [x + s * 6 * (Math.cos(a) - 1), 103 + 6 * Math.sin(a), 12]
        rod(
          local(...turn((i * Math.PI) / 16)),
          local(...turn(((i + 1) * Math.PI) / 16)),
          2.61,
          oxide,
          6,
        )
      }
      pipe(x - s * 6, 109, 12, -s * (gap + 23), 109, 12, 2.6)
      pipe(-s * (gap + 23), 109, 12, -s * (gap + 23), 109, 0, 2.6)
      for (const u of [-35, 22]) pipe(u, 109, 12, u + 2.8, 109, 12, 3.64)
      panel(0, 110, 6.2, gap * 2 + 57, 28, 0.52, 0xdedfcf, 4)
    }
    return
  }
  if (!ns && row === 3) {
    // An extruded, elliptical masonry vault, continued into both bays.
    const rise = pass - gap * 0.72
    const shape = new T.Shape()
    shape.moveTo(-gap, pass + 0.3)
    shape.lineTo(-gap, rise)
    for (let i = 1; i <= 48; i++) {
      const theta = (i * Math.PI) / 48
      shape.lineTo(-gap * Math.cos(theta), rise + gap * 0.72 * Math.sin(theta))
    }
    shape.lineTo(gap, pass + 0.3)
    shape.closePath()
    const key = 'vault' + gap
    const g = new T.ExtrudeGeometry(shape, { depth: 11, bevelEnabled: false })
    g.translate(0, 0, -5.5)
    custom(key, g)
    put(key, ...local(0, 0, 5.5), 1, 1, 1, paint, 4, 0, Math.PI * 0.5)
    for (const s of both) {
      panel(s * (gap + 5), rise * 0.5, 6, 11, rise, 12, paint, 4)
      panel(s * (gap + 5), rise, 7, 16, 5, 14, 0xb1cdc0, 4)
      panel(s * (gap + 5), 31, 7, 13, 5, 14, 0x28616b, 4)
    }
    return
  }
  if ((!ns && row === 4) || (ns && band === 3)) {
    // Fireproof opening, iron lintel, parallel pipes and drain on wet side.
    for (const s of both) {
      panel(
        s * (gap + 4),
        pass * 0.5,
        5,
        10,
        pass,
        10,
        row === 3 ? 0xeee7d0 : 0x364741,
        row === 3 ? 4 : 6,
      )
      if (row === 4)
        for (const y of [6, 30, 54, 78]) panel(s * (gap + 4), y, 10, 1, 1, 1, brass, 6, 'bead')
    }
    panel(0, pass + 3.7, 5, 2 * gap + 20, 8, 10, 0x303c39, 6)
    if (ns) {
      panel(0, 0.12, 6, 2 * gap - 3, 0.24, 11.97, 0x354343, 6)
      for (let i = 2 - gap; i < gap - 2; i += 1.58) panel(i, 0.28, 6, 0.77, 0.2, 11.8, 0x9d9c89, 6)
    }
    if (row === 4)
      for (const u of [gap * 0.4, gap * 0.4 + 9]) {
        pipe(u, pass - 4, 0, u, pass - 4, 17, 2.15)
        pipe(u, pass - 4, 17, u, pass + 13, 17, 2.15)
        pipe(u, pass + 13, 17, u, pass + 13, 1, 2.15)
        pipe(u, pass + 8, 17, u, pass + 10, 17, 3.15)
      }
    return
  }
  if (ns && (band === 4 || band === 5)) {
    // The event hall is entered through its service corridor. Hinged
    // leaves fold flat against the returns, the kickplates still scuffed.
    const party = row === 5
    const run = party ? 9 : band === 4 ? 20 : col === 0 ? 31 : col === -2 ? 44 : 55
    const color = col === 0 ? 0x42616a : col === 2 ? 0x65513e : 0x74745e
    for (const s of both) {
      panel(
        s * (gap + 3),
        pass * 0.5,
        run * 0.5,
        9,
        pass,
        run,
        party ? brown : color,
        party ? 23 : 9,
        'slab',
        true,
      )
      panel(s * (gap + 6), pass * 0.5, 7, 2, pass, 2, party ? brown : pine, 6)
      if (!party && run > 40) {
        panel(s * (gap - 2.8), pass * 0.5, 29, 2.45, pass - 1, 49, color, 0, 'bevel', true)
        panel(s * (gap - 4.12), 9, 29, 0.51, 15, 47, 0x7e7b6a, 6)
        panel(s * (gap - 4.12), 65, 29, 0.6, 31, 18, black)
        panel(s * (gap - 4.48), 65, 29, 0.4, 29, 16, 0x46504b, 6)
        pipe(s * (gap - 5), 36, 41, s * (gap - 5), 50, 41, 0.89, brass)
        for (const y of [36, 50]) pipe(s * (gap - 3), y, 41, s * (gap - 5), y, 41, 0.83, brass)
      }
    }
    panel(0, pass + 2, run * 0.5, gap * 2 + 16, 8, run, party ? brown : color, party ? 23 : 9)
    panel(
      0,
      0.098,
      run * 0.5,
      2 * gap - 4,
      0.19,
      run - 0.06,
      party ? 0x84654b : 0x625f56,
      party ? 6 : 5,
    )
    if (!party) {
      const hue = col === 0 ? 0xa4dbff : col === 2 ? 0xffd191 : 0xebdeae
      panel(0, pass - 2.6, run * 0.59, 38, 1.2, 10, black)
      for (const t of [-2, 2]) panel(0, pass - 3.4, run * 0.59 + t, 36, 1.2, 1.63, hue, 11, 'bevel')
      light(...local(0, 66, run * 0.71), hue, 140, 1.26)
    }
    return
  }
  if (row === 5) {
    // A wall-sized moveable acoustic partition. Each jamb has a different
    // count of concertina leaves, gathering at the track.
    panel(0, pass + 2, 4, 2 * gap + 21, 6, 8, 0x663333, 23)
    panel(0, pass - 0.94, 3, 2 * gap, 1.98, 5.99, black)
    for (const s of both) {
      const leaves = s === sign ? 9 : 4
      for (let i = 0; i < leaves; i++)
        panel(
          s * (gap + 4 - i * 2.2),
          pass * 0.5,
          5,
          2.16,
          pass - 2,
          i % 2 ? 8 : 9.98,
          i % 2 ? 0x592726 : 0x853d32,
          28,
          'bevel',
          true,
        )
    }
    return
  }
  if (!ns && row === 6) {
    for (const s of both) {
      panel(s * (gap + 4), pass * 0.5, 4, 9, pass, 8, 0x544e3d, 6)
      for (const y of [9, 22, 38]) panel(s * (gap + 4), y, 9, 8, 7, 3, 0xf3ad34)
    }
    panel(0, pass + 11, 6, 2 * gap + 21, 25, 12, 0x654d3d, 8)
    return
  }
  // The brass lines of the orrery are set in dark fluted colonnades.
  // Narrowed returns interrupt the light before the planet comes into view.
  for (const s of both) {
    panel(s * (gap + 5), pass * 0.5, 7, 15, pass, 14, 0x311d1a, 23, 'slab', true)
    for (let j = 0; j < 5; j++)
      panel(s * (gap - 1 + j * 3), pass * 0.5, 14, 1.5, pass, 1.5, 0x663629, 6, 'bevel')
    panel(s * (gap - 2.3), pass * 0.5, 13, 0.5, pass, 2.6, brass, 6)
    light(...local(s * (gap + 3), 8, 19), 0xee3510, 89, 1.42)
  }
  panel(0, pass + 4, 6, 2 * gap + 25, 11, 12, 0x2a1b19, 23)
  for (const t of [2, 5]) panel(0, 0.058, t, 2 * gap, 0.11, 0.45, brass, 6)
}

// The lane pool is the oldest wing. A short set of steps carries the
// approach over a heating main between the two finished floor levels.
function changingRoom(api, panel, pipe, local, gap) {
  const { rod, slab, box, light, shade, caption, put } = api
  const celadon = 0x949784,
    indigo = 0x203c42
  for (const s of both) {
    panel(s * (gap + 6), 57, 9, 16, 114, 18, celadon, 4, 'slab', true)
    panel(s * (gap + 6), 13, 9, 16.12, 26, 18.15, indigo, 4)
    panel(s * (gap + 6), 30, 9, 16.18, 2, 18.17, indigo, 4)
    const span = s > 0 ? 210 : 124,
      mid = 216 - span / 2
    panel(s * 60, 55, mid, 11, 110, span, celadon, 4, 'slab', true)
    panel(s * 60, 124, mid, 11, 28, span, 0xbcb59c)
    panel(s * 60, 109, mid, 12, 2, span, 0xdcd9c5)
    panel(s * 60, 30, mid, 11.22, 3, span + 0.2, indigo, 4)
    panel(s * 60, 8, mid, 11.23, 16, span + 0.2, indigo, 4)
    panel(s * 60, 70, 217.32, 13.3, 140, 3.2, brown, 23)
    panel(s * 60, 36, 219, 13.8, 2, 0.64, brass, 6)
    for (const y of [6, 11]) panel(s * 60, y, 219, 13.8, 4, 1, 0x3f281c, 23)
    const line = [
      [s * 37, 30, 229],
      [s * 37, 30, 219],
      [s * 37, 53, 174],
      [s * 37, 53, 131],
      [s * 37, 30, 86],
      [s * 37, 30, 75],
    ]
    for (let i = 1; i < line.length; i++) {
      rod(local(...line[i - 1]), local(...line[i]), 1.08, 0x96a19a, 6)
      put('orb', ...local(...line[i]), 2.16, 2.16, 2.16, 0x96a19a, 6)
    }
    for (const [t, b] of [
      [222, 0],
      [170, 24],
      [137, 24],
      [80, 0],
    ]) {
      pipe(s * 37, b, t, s * 37, b + 30, t, 1.02, 0x96a19a)
      pipe(s * 37, b, t, s * 37, b + 0.82, t, 2.4, 0x6f766b)
    }
    slab(s * 37, -208, 2.5, 151, 0, 53)
    shade(s * 37, 0.094, -137, 12, 38, 0.6)
    for (let i = 0; i <= 6; i++) {
      const stepHeight = Math.min(i + 1, 7 - i, 4) * 6 + 0.16
      for (const t of i === 3 ? [152] : i < 3 ? [212 - 12 * i] : [92 + 12 * (6 - i)])
        shade(s * 38, stepHeight, t - 360, 11, i === 3 ? 78 : 15, 0.56)
    }
  }
  panel(0, 111, 9, 2 * gap, 26, 18, celadon, 4)
  panel(0, 105, 114.7, 110, 6, 215.6, 0x989680, 3, 'slab', true)
  panel(0, 122, 217, 109, 40, 3, 0x653123, 23)
  panel(0, 103, 218, 131, 6.7, 5, brown, 23)
  panel(0, 115, 219, 53, 13, 2, indigo, 6)
  caption(0, 115, -139.8, 43, 'SWIMMING', 'RESIDENTS ONLY', '#19302e', '#ffdaa0')
  // Each nosing has an independent bearing surface. Low strips of
  // brass and a coarse insert catch the cold light from the pool.
  const stair = (t, d, y, s) => {
    panel(0, y / 2, t, 109, y, d, 0x8a8272, 5)
    slab(0, t - 360, 109, d, 0, y, 0, 1.8)
    if (s) {
      panel(0, y + 0.055, t + s * (d * 0.5 - 1.55), 108, 0.11, 2.8, 0x494234, 6)
      panel(0, y + 0.119, t + s * (d * 0.5 - 0.49), 108, 0.128, 0.59, brass, 6, 'bevel')
    }
  }
  for (const s of both) for (let i = 0; i < 3; i++) stair(152 + s * (60 - 12 * i), 12, 6 + 6 * i, s)
  stair(152, 60, 24, 0)
  for (const t of [123, 181]) panel(0, 24.1, t, 108, 0.22, 2.75, 0x736450, 6)
  // A seized timber leaf, held against the tiled wall. The inner
  // opening faces the light coming through the high panes of the pool.
  for (const s of [1]) {
    const x = s * 48
    for (const a of [-1, 1]) panel(x, 44, 35 + a * 16.5, 2.7, 88, 5, brown, 23)
    panel(x, 22, 35, 2.7, 44, 28, brown, 23)
    panel(x, 84, 35, 2.7, 8, 28, brown, 23)
    panel(x, 62, 35, 1.53, 36, 28, 0x829d8a, 6)
    for (let i = -2; i <= 2; i++) panel(x, 62, 35 + i * 5, 1.97, 36, 0.54, 0x334e44, 6)
    panel(x - s * 1.43, 8, 35, 0.34, 13, 35, 0x755f3d, 6)
    panel(x - s * 1.7, 38, 49, 0.78, 11, 3.8, brass, 6)
    pipe(x - s * 1.5, 38, 49, x - s * 4.5, 38, 49, 1.2, brass)
    pipe(x - s * 4.5, 38, 49, x - s * 4.5, 38, 42, 0.86, brass)
    slab(x, -325, 3, 38, 0, 88)
  }
  panel(0, 93, 16, 107, 10, 4, 0x3b342b, 23)
  for (const t of [152, 54]) {
    panel(0, 100.7, t, 32, 3.46, 15, 0x5a615c, 6)
    panel(0, 98.73, t, 30, 0.86, 13, t === 152 ? 0xffddb8 : 0xbcf6ff, 11)
    for (let j = -2; j <= 2; j++) panel(j * 5, 98.1, t, 0.54, 0.63, 13, 0x625644, 6)
  }
  // Conduit bends against the tiled return and drops below the landing.
  const run = [
    [51, 0, 76],
    [51, 82, 76],
    [51, 85, 77],
    [51, 87, 80],
    [51, 87, 147],
    [51, 88, 150],
    [51, 91, 152],
    [51, 106, 152],
  ]
  for (let i = 1; i < run.length; i++) {
    rod(local(...run[i - 1]), local(...run[i]), 2.34, oxide, 6)
    put('orb', ...local(...run[i]), 4.7, 4.7, 4.7, oxide, 6)
  }
  for (const y of [6, 44, 78]) pipe(51, y, 76, 51, y + 2.5, 76, 3.2)
  for (const t of [89, 138]) pipe(51, 87, t, 51, 87, t + 3, 3.15)
  panel(0, 0.18, 46, 109, 0.36, 80, 0x898478, 5)
  // An elevated hotel side passage meets the wet vestibule at right
  // angles. Both routes are walkable and meet again by the front desk.
  const tile = 0xbcbba6,
    oak = 0x653924
  panel(-78, 56, 11, 58, 112, 9.6, tile, 4, 'slab', true)
  panel(-79, 106, 49, 51, 8, 86, 0xb2ac97, 3, 'slab', true)
  panel(-79, 0.18, 53.93, 50, 0.36, 76, 0x898478, 5)
  panel(-80, 51, 92, 51, 102, 8, tile, 4, 'slab', true)
  panel(-85, 121, 93, 54, 38, 6, oak, 23)
  panel(-77, 119, 10, 57, 24, 10, tile, 4)
  for (const t of [16, 88]) {
    panel(-80, 4, t, 52, 8, 0.92, indigo, 4)
    panel(-80, 33, t, 53, 1.9, 0.86, indigo, 4)
  }
  for (const t of [21, 83]) {
    panel(-101, 69, t, 9, 96, 9, 0x4b392a, 23, 'bevel', true)
    panel(-96, 66, t, 1.5, 97, 9.8, 0x815741, 23)
  }
  panel(-101, 114, 52, 9, 14, 70, oak, 23)
  // Carpet runs up and over the return landing, then gives way to stone.
  const step = (x, w, y, dir) => {
    panel(x, y * 0.5, 52, w, y, 69, dir === 1 ? 0x968e77 : 0x713027, dir === 1 ? 5 : 2)
    slab(x, -308, w, 69, 0, y, 0, 1.55)
    if (dir) {
      panel(x + dir * (0.5 * w - 1.1), y + 0.1, 52, 2.1, 0.21, 68, 0x554431, 6)
      for (let k = 0; k < 3; k++)
        panel(x + dir * (0.5 * w - 0.46 - k * 0.6), y + 0.22, 52, 0.19, 0.08, 68, 0xbc9b63, 6)
    }
  }
  for (let k = 0; k < 3; k++) {
    step(-62 - 11 * k, 11, 6 + 6 * k, 1)
    step(-199 + 11 * k, 11, 6 + 6 * k, -1)
  }
  step(-130.5, 82, 24, 0)
  for (const t of [23, 81]) {
    const rail = [
      [-49, 33, t],
      [-55, 33, t],
      [-100, 57, t],
      [-165, 57, t],
      [-207, 33, t],
      [-213, 33, t],
    ]
    for (let i = 1; i < rail.length; i++) {
      // The raised run serves an actual guest door. Return the rail
      // into the wall on its latch side rather than spanning the leaf.
      if (t === 23 && i === 3) {
        pipe(-100, 57, t, -119, 57, t, 1.25, 0x8e9585)
        for (const x of [-119, -165]) {
          pipe(x, 57, t, x, 57, 16.8, 1.25, 0x8e9585)
          put('orb', ...local(x, 57, t), 2.5, 2.5, 2.5, 0x8e9585, 6)
        }
        continue
      }
      rod(local(...rail[i - 1]), local(...rail[i]), 1.25, 0x8e9585, 6)
      put('orb', ...local(...rail[i]), 2.5, 2.5, 2.5, 0x8e9585, 6)
    }
    for (const x of [-54, -94, -165, -210]) {
      const y = x < -170 || x > -60 ? 0.36 : 24
      pipe(x, y, t, x, y + 31, t, 1, 0x808570)
      pipe(x, y, t, x, y + 1, t, 2.65, 0x554f3d)
      shade(x, y + 0.029, t - 360, 16, 12, 0.62)
    }
    if (t === 23) {
      slab(-84, t - 360, 70, 3, 0, 58)
      slab(-189, t - 360, 48, 3, 0, 58)
    } else slab(-132, t - 360, 164, 3, 0, 58)
    // Backs of the raised passage, lit by one shaded incandescent.
    const z = t > 50 ? 90 : 14
    panel(-194, 67, z, 181, 134, 6, 0x964135, 24, 'slab', true)
    panel(-194, 20, z, 181, 40, 6.7, oak, 23)
    for (const y of [10, 39, 110]) panel(-194, y, z, 181, 2, 7.3, 0x4a231b, 23)
    panel(-194, 40, z, 181, 0.65, 7.5, brass, 6)
  }
  panel(-194, 118, 52, 181, 7, 74, 0x73432d, 23, 'slab', true)
  for (const x of [-114, -239]) {
    pipe(x, 64, 17, x, 64, 25, 1.17, brass)
    pipe(x, 64, 24, x, 71, 24, 1.14, brass)
    put('lobbyShade', ...local(x, 69, 24), 0.91, 1, 0.91, 0xffcd8b, 12)
    for (const y of [70, 82]) pipe(x, y, 24, x, y + 0.4, 24, y === 70 ? 6.55 : 3.38, 0x97653c)
    light(...local(x, 74, 26), 0xffb25e, 98, 1.17, 10, 10)
  }
  // A door on the raised run keeps a sliver of light under it.
  panel(-144, 65, 17.65, 41, 82, 2, brown, 23)
  panel(-144, 64, 18.8, 36, 80, 0.82, 0x794131, 23)
  panel(-144, 24.5, 19.3, 36, 0.65, 0.4, 0xffc36a, 12)
  for (const s of both) panel(-144 + s * 18.7, 65, 18.3, 2.8, 82, 2.3, 0x4e2a1c, 23)
  panel(-144, 105, 19, 41, 3.8, 2.4, brown, 23)
  panel(-144, 83, 19.5, 11, 5, 1, brass, 6)
  caption(-144, 83, -339.9, 10, '1147', '', '#301d16', '#eed9a2')
  put('orb', ...local(-131, 62, 20), 2.7, 2.7, 2.7, brass, 6)
  // Exposed, bracketed feed to the deep end drops through the tile.
  const feed = [
    [-102, 113, 19],
    [-102, 90, 19],
  ]
  for (let i = 0; i <= 14; i++) {
    const a = (i * Math.PI) / 28
    feed.push([-94 - 8 * Math.cos(a), 88 - 8 * Math.sin(a), 19])
  }
  for (let i = 0; i <= 14; i++) {
    const a = (i * Math.PI) / 28
    feed.push([-70 + 8 * Math.sin(a), 72 + 8 * Math.cos(a), 19])
  }
  feed.push([-62, 0, 19])
  for (let i = 1; i < feed.length; i++) {
    rod(local(...feed[i - 1]), local(...feed[i]), 2.35, oxide, 6)
    put('orb', ...local(...feed[i]), 4.7, 4.7, 4.7, oxide, 6)
  }
  for (const x of [-90, -76]) pipe(x, 80, 19, x + 2.1, 80, 19, 3.18)
  for (const y of [4, 28, 68]) pipe(-62, y, 19, -62, y + 2.4, 19, 3.16)
  for (const y of [17, 53]) {
    pipe(-62, y, 15, -62, y, 19, 1.4, 0x34332a)
    pipe(-62, y, 19, -62, y + 1.5, 19, 2.68, 0x69523a)
  }
  // The lower rail turns down into the first post.
  for (const t of [23, 81]) {
    pipe(-54, 30, t, -54, 33, t, 1, 0x808570)
    pipe(-210, 30, t, -210, 33, t, 1, 0x808570)
    pipe(-165, 53, t, -165, 57, t, 1, 0x808570)
  }
  panel(-47, 47, 14, 3, 94, 6, indigo, 6)
  panel(-46, 47, 17, 1.6, 94, 1.3, brass, 6)
  light(...local(-81, 65, 44), 0xffce8c, 85, 0.57, 18, 18)
  shade(-63, 39, -343.92, 12, 80, 0.61, 1, 0)
  shade(-64, 0.39, -337, 27, 12, 0.64)
  for (const s of both) {
    panel(s * 48, 18, 154, 13, 36, 132, 0x233d37, 4)
    panel(s * 48, 36.55, 154, 13.3, 1.1, 133, 0x41554a, 4, 'bevel')
    for (const t of [134, 174]) shade(s * 37, 24.36, t - 360, 15, 18, 0.63)
    for (const t of [77, 130, 176]) {
      shade(s * 54.41, 56, t - 360, 9, 70, 0.38, 1, (-s * Math.PI) / 2)
    }
  }
  // Hooks and a missing guest's check tag. The enamel numbers repeat
  // the floor ticket at the front desk.
  panel(-54, 72, 151, 1, 6, 56, 0x565346, 6)
  for (let i = 0; i < 4; i++) {
    const t = 130 + i * 14
    pipe(-53.5, 71, t, -49.7, 71, t, 0.47, brass)
    pipe(-49.7, 71, t, -49.7, 73, t, 0.47, brass)
    put('orb', ...local(-49.7, 73, t), 1.3, 1.3, 1.3, brass, 6)
    if (i === 1) {
      for (const s of both) pipe(-51, 71, t + s * 0.6, -51, 62, t + s * 1.6, 0.142, oxide)
      panel(-51, 59, t, 0.38, 7, 5, 0xffefd2)
      caption(-50.75, 59, t - 360, 4.8, '1147', '', '#f8e5c1', '#961911', Math.PI / 2)
    }
  }
  shade(54.4, 63, -283, 10, 61, 0.59, 1, -Math.PI / 2)
  shade(54.4, 84, -245, 98, 12, 0.51, 1, -Math.PI / 2)
  for (const t of [90, 140]) {
    pipe(51, 87, t, 54.5, 87, t, 1.26, 0x534538)
  }
  light(0, 74, -168, 0xffb55f, 110, 0.58, 20, 40)
  light(0, 64, -317, 0x76dff2, 165, 1.08, 40, 37)
}
