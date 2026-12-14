import * as T from 'three'
import {
  pi,
  both,
  black,
  ivory,
  oxblood,
  nickel,
  brass,
  local,
  groundedThread,
  lamps,
  moulds,
} from './eclipseCraft.js'

const iron = 0x4c5552,
  steel = 0x535956,
  paper = 0xbf9b72,
  blue = 0x90c8f2,
  warm = 0xffce9f
function fluorescent(api, lights, x, y, z, tone = warm, length = 48) {
  const { box, put, cyl, h } = api
  for (const s of both) {
    cyl(x, y + (h - y) * 0.5, z + s * length * 0.37, 0.56, h - y, iron, 6)
    box(x, y - 1.22, z + s * length * 0.5, 13, 4.4, 1.2, 0x82786b, 6)
  }
  box(x, y + 0.22, z, 13, 2.1, length, steel, 6)
  for (const d of [-4, 0, 4]) put('rush', x + d, y - 2.19, z, 1.62, length, 1.62, tone, 12, pi / 2)
  box(x, y - 0.93, z, 11.89, 0.21, length, tone, 11)
  lights.point(x, y - 3, z, 95, tone, 0.34)
}
// The close range lids are stamped from four worn dies. A corner lifts,
// a crushed rim sags and a crease continues across the thin box top.
function bentLids(api) {
  for (let j = 0; j < 4; j++) {
    const geo = new T.BoxGeometry(1, 1, 1, 5, 1, 1)
    const p = geo.attributes.position
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i)
      const side = j % 2 ? -1 : 1
      const fold = Math.exp(-Math.abs(x * side - 0.31 + 0.24 * z) * 17)
      const curl = Math.pow(Math.max(0, x * side + 0.5), 3) * (0.82 + 0.35 * z)
      const wave = 0.063 * Math.sin(11 * x + j) + 0.071 * Math.sin(5 * z + j * 3)
      p.setY(i, y + curl * (j < 2 ? 0.38 : -0.25) + wave + 0.113 * fold + 0.15 * side * x)
      p.setZ(i, z - (0.003 + 0.006 * fold) * Math.sin(6 * x + 2 * j) * (y > 0 ? 0.64 : 1))
    }
    geo.computeVertexNormals()
    api.custom('bentLid' + j, geo)
  }
}
function banker(f, x, y, z, w = 1, yaw = 0, color = paper, bound = false, lid = 'slab') {
  if (w < 10) f.box(x, y + 7.4 * w, z, 17.46 * w, 14.8 * w, 24 * w, color, 31, 0, yaw)
  f.put(lid, x, y + 14.55 * w, z, 18 * w, 1.89 * w, 24.51 * w, color, 28, 0, yaw)
  if (bound) {
    const u = x + 4.59 * w
    f.box(u, y + 15.56 * w, z, 0.18 * w, 0.17 * w, 24.66 * w, oxblood)
    f.box(u, y + 7.62 * w, z + 12.05 * w, 0.18 * w, 15.2 * w, 0.2 * w, oxblood)
    f.box(u, y + 14.56 * w, z + 12.28 * w, 0.18 * w, 2 * w, 0.17 * w, oxblood)
    f.path(
      [
        [u, y + 14.56 * w, z + 12.28 * w],
        [u - 0.56 * w, y + 7 * w, z + 12.45 * w],
        [u - 0.34 * w, y + 5.6 * w, z + 12.66 * w],
        [u + 1.4 * w, y + 1.37 * w, z + 15.2 * w],
      ],
      0.079 * w,
      oxblood,
      28,
      9,
    )
  }
}
// Each bay has its own deterministic packing slip. Reserve the turned
// footprint of each lid before distributing the spare inches between
// files. This also keeps the end cartons off the angle-iron posts.
function packingSlip(bay, tier, seed) {
  let state = (bay + 1) * 4113 + (tier + 1) * 0.741 + seed * 7.3
  const draw = () => {
    const f = Math.sin((state += 13.147)) * 4437.857
    return f - Math.floor(f)
  }
  const cartons = []
  let total = 0,
    weight = 0
  for (let i = 0; i < 4; i++) {
    const wobble = draw() < 0.18 ? 0.74 + draw() * 0.14 : 0.941 + draw() * 0.107
    const skew = (draw() - 0.5) * 0.158
    const span = wobble * (18 * Math.cos(skew) + 24.51 * Math.abs(Math.sin(skew)))
    const gap = 0.087 + Math.pow(draw(), 2.1)
    const offset = -0.16 + draw() * 2.95
    const state = draw()
    const batch = draw()
    const index = draw() * 813.71
    cartons.push({ span, wobble, skew, gap, offset, state, batch, index })
    total += span
    weight += gap
  }
  weight += 0.12 + draw()
  const scale = Math.min(1, 74.9 / total)
  const space = (75.6 - total * scale) / weight
  let lead = 1.55
  for (const slip of cartons) {
    slip.wobble *= scale
    slip.span *= scale
    slip.offset = Math.min(
      slip.offset,
      14.77 - slip.wobble * (12.255 * Math.cos(slip.skew) + 9 * Math.abs(Math.sin(slip.skew))),
    )
    lead += space * slip.gap + 0.06
    slip.center = lead + slip.span * 0.5
    lead += slip.span
  }
  return cartons
}

function looseReturns(f, x, y, z, span, seed) {
  // Old paper bundles, tied and set in the space left by a missing carton.
  const leaves = 3 + Math.floor(seed * 4)
  for (let i = 0; i < leaves; i++) {
    const turn = 0.05 * Math.sin(i * 3.4 + seed * 6)
    const w = span * 0.82 - 0.49 * Math.cos(i * 17)
    f.box(x, y + 1.06 + i * 2.12, z, w, 2.08, 18, i % 2 ? 0x986b40 : 0xb3926d, 0, 0, turn)
    f.box(x, y + 1.05 + i * 2.12, z, w - 0.19, 1.59, 18.1, 0xdfc397, 0, 0, turn)
  }
  for (const u of [-1, 1]) {
    f.box(x + u * 3.4, y + leaves * 2.12, z, 0.37, 0.16, 19, u > 0 ? oxblood : iron)
    f.box(
      x + u * 3.4,
      y + leaves * 1.06,
      z + 9.36,
      0.37,
      leaves * 2.12,
      0.17,
      u > 0 ? oxblood : iron,
    )
  }
}

// Four bankers' boxes per bay on folded 15-gauge angle. Only the
// foreground uprights carry fasteners and punched holes.
function range(api, x, z, yaw, bays, tiers, seed = 0, height = 0) {
  const f = local(api, x, z, yaw)
  const length = bays * 79
  f.slab(0, 0, length + 3, 31, height, height + tiers * 20 + 4)
  for (let j = 0; j <= bays; j++) {
    const a = j * 79 - length / 2
    for (const s of both) {
      f.box(a, height + tiers * 10 + 2, 14.7 * s, 2.12, tiers * 20 + 4, 2.12, iron, 6)
      f.box(a, height + 1.33, 14.7 * s, 3, 2.66, 3, black)
      f.box(a, height + tiers * 10 + 2, 13 * s, 2.6, tiers * 20 + 4, 1.19, iron)
    }
    if (height < 15)
      for (let n = 0; n < Math.min(tiers * 4, 26); n++) {
        f.box(a, 6 + n * 5, 15.81, 0.61, 1.53, 0.17, black)
        if (n % 4 === 0) f.dot(a, 3 + n * 5, 15.86, 0.79, 0.79, 0.53, nickel, 6)
      }
    if (!j || j === bays)
      for (let i = 0; i < Math.floor(tiers / 4); i++)
        for (const s of both)
          f.rod(
            [a, height + 4 + i * 80, 13 * s],
            [a, height + 84 + i * 80, -13 * s],
            0.79,
            iron,
            6,
            true,
          )
  }
  for (let i = 0; i <= tiers; i++) {
    const y = height + 3 + i * 20
    f.box(0, y, 0, length, 1.72, 28, iron, 6)
    f.put(height < 2 && i < 6 ? 'bevel' : 'slab', 0, y - 0.5, 14.17, length, 2.7, 0.87, steel, 6)
    if (i === tiers) continue
    for (let j = 0; j < bays; j++)
      for (const slip of packingSlip(j, i, seed)) {
        const { index, wobble, skew, offset, center, state, batch, span } = slip
        const a = j * 79 + center - length * 0.5
        if (state < 0.043) continue
        if (height < 1 && i < 6 && state < 0.105) {
          looseReturns(f, a, y + 0.86, offset + 2, span, batch)
          continue
        }
        const tone = [0xc6a886, 0xcea77e, 0xb08e71, 0xc7af8d, 0xb8956c, 0xcfbc99, 0xad9069][
          Math.floor(7 * batch)
        ]
        // Taped closures restrain the bowed lid tightly against the box.
        const free =
          height < 2 && i < 6 && Math.sin(index * 7) <= 0.87 && Math.sin(index * 9) >= -0.93
        const lid = free ? 'bentLid' + (Math.floor(index) % 4) : 'slab'
        banker(f, a, y + 0.86, offset, wobble, skew, tone, false, lid)
        // Cloth tabs, folded closure tape and the occasional tied batch.
        // Only the first yards of shelving carry physical loose fittings.
        if (height < 2 && i < 6) {
          // Rotate the closure with the carton. Tape spans the lid and
          // folds over its scored lip. The torn tip is a second layer.
          const top = y + 0.86 + 15.495 * wobble
          const ca = Math.cos(skew),
            sa = Math.sin(skew)
          const tab = (u, v, d, width, height, depth, tint, id = 0) => {
            f.box(
              a + u * ca + d * sa,
              top - v,
              offset + d * ca - u * sa,
              width,
              height,
              depth,
              tint,
              id,
              0,
              skew,
            )
          }
          if (Math.sin(index * 7) > 0.87) {
            const dx = Math.sign(Math.cos(index)) * (5.55 + 0.84 * Math.sin(index))
            const width = 2.16 + 0.53 * Math.cos(2 * index),
              drop = 5.95 + 1.8 * Math.cos(index)
            const front = 12.255 * wobble
            const tone = Math.cos(1.58 * index) < 0 ? 0xa47c4d : 0xc49d61
            tab(dx, -0.041, front - 2.05, width, 0.09, 4.26, tone)
            tab(dx, drop * 0.5, front + 0.06, width, drop, 0.12, tone)
            tab(
              dx - 0.21,
              drop,
              front + 0.122,
              width * 0.39,
              1 + 0.31 * Math.sin(index),
              0.065,
              0xd9b679,
            )
          } else if (Math.sin(index * 9) < -0.93) {
            const dx = 5.45 * Math.sign(Math.sin(index))
            tab(dx, 1.28, 12.37 * wobble, 2.92, 2.66, 0.29, i % 3 ? 0x96372a : 0x3f7168, 28)
            tab(dx, 1.28, 12.52 * wobble, 2.31, 0.28, 0.13, ivory)
          }
        }
      }
  }
  if (height < 2) {
    f.shade(0, 0.032, 0, length * 1.2, 96, 0.65)
    f.box(0, 1.85, 0, length, 3.7, 25, black)
  }
}
// The load hangs between two canvas straps. Hold the stitched join at
// 17 inches and both strap lines still as the rest of each panel bows.
function canvasSling() {
  const sack = new T.BoxGeometry(33.8, 28.3, 21.86, 38, 26, 1)
  const p = sack.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      h = p.getY(i) + 20.76,
      z = p.getZ(i)
    const seam = Math.min(Math.abs(h - 17), h - 6.61, 32.1 - h)
    const free =
      T.MathUtils.smoothstep(seam, 0, 3.3) * T.MathUtils.smoothstep(13 - Math.abs(x), 0, 4.6)
    const pull = Math.abs(x + 0.85 * Math.sin(h * 0.3)) + (h - 17) * 0.27
    const fold = 0.34 * Math.sin(1.22 * pull) + 0.17 * Math.sin(2.45 * x - 0.61 * h)
    const sag = 0.52 * Math.sin(0.34 * h + 0.79 * Math.sin(x * 0.37))
    p.setZ(i, z * (1 + (free * (fold + sag + 0.4)) / 10.93))
  }
  sack.computeVertexNormals()
  sack.name = 'Canvas linen sling'
  return sack
}

function trolley(api, x, z, yaw = 0, linen = false) {
  const f = local(api, x, z, yaw)
  f.slab(0, 0, 37, 24, 0, 41)
  for (const a of both) {
    for (const s of both) {
      f.put('rush', 15.52 * a, 2.19, 9 * s, 4.33, 1.23, 4.33, black, 0, 0, 0, pi / 2)
      f.put('rush', 15.52 * a, 2.19, 9 * s, 2.38, 1.42, 2.38, nickel, 6, 0, 0, pi / 2)
      f.cyl(15.52 * a, 4.88, 9 * s, 1.2, 4.31, nickel, 6)
      f.shade(15.52 * a, 0.06, 9 * s, 6.4, 8, 0.81)
    }
    f.path(
      [
        [-17, 5, 11 * a],
        [-17, 34, 11 * a],
        [-15, 37, 11 * a],
        [15, 37, 11 * a],
        [17, 34, 11 * a],
        [17, 5, 11 * a],
      ],
      0.71,
      nickel,
      6,
      24,
    )
    f.rod([17 * a, 37, -11], [17 * a, 37, 11], 0.61, nickel, 6)
  }
  f.soft(0, 6, 0, 36, 1.71, 24, iron, 6)
  if (linen) {
    api.custom('linenSling', canvasSling())
    f.put('linenSling', 0, 20.76, 0, 1, 1, 1, 0xc3c5b3, 28)
    f.soft(0, 33.61, 0, 34.74, 3.32, 22.67, 0xb4b3a4, 28)
    // A seam down the canvas body, a tapered return tie across the
    // padded lip and a high push handle on the end facing the hall.
    for (const s of both) {
      f.box(0, 17, 11 * s, 32, 0.52, 0.23, 0x7e8582, 28)
      f.box(0, 7.7, 11 * s, 32, 1.62, 0.29, 0x76857e, 28)
      for (const u of [-13.1, 12.9]) {
        f.box(u, 20.5, 11.05 * s, 1.36, 26.8, 0.29, 0x979786, 28)
        f.box(u, 34, 11.42 * s, 1.51, 2.9, 0.28, oxblood, 28)
        f.dot(u, 33.7, 11.65 * s, 0.56, 0.56, 0.26, nickel, 6)
      }
    }
    const pushBar = new T.CatmullRomCurve3(
      [
        [-15, 34],
        [-14, 44],
        [-11, 46],
        [0, 46],
        [11, 46],
        [14, 44],
        [15, 34],
      ].map(([u, h]) => new T.Vector3(u, h, 11)),
    )
    api.custom('pushBar', new T.TubeGeometry(pushBar, 36, 0.65, 10))
    f.put('pushBar', 0, 0, 0, 1, 1, 1, nickel, 6)
    f.rod([-8, 46.16, 11], [8, 46.16, 11], 0.95, black, 6)
    for (const s of both) f.rod([7.9 * s, 46.16, 11], [8.48 * s, 46.16, 11], 1, nickel, 6)
    for (let i = 0; i < 4; i++)
      f.put(
        'cushion',
        0,
        34.5 + i * 2.11,
        0.51 * Math.cos(i),
        26 - Math.sin(i * 4.4),
        2.12,
        18,
        i % 2 ? ivory : 0xb7d8d5,
        22,
        0,
        0.042 * Math.sin(i),
      )
  } else {
    f.soft(0, 26, 0, 36, 1.71, 24, iron, 6)
    for (const y of [7, 27])
      for (const a of both) banker(f, 8 * a, y, 0, 0.82, -0.02, 0xc3a988, y === 27 && a > 0)
  }
  f.shade(0, 0.028, 0, 74, 56, 0.81)
}
function ladder(api, x, z, yaw = 0) {
  const f = local(api, x, z, yaw)
  f.slab(0, 1, 29, 83, 0, 134)
  f.shade(0, 0.026, 0, 69, 127, 0.67)
  for (const s of both) {
    f.rod([s * 13, 5, -33], [s * 13, 148, -33], 1.05, steel, 6, true)
    f.rod([s * 13, 5, 36], [s * 13, 116, -19], 1.35, iron, 6, true)
    f.rod([s * 13, 5, 36], [s * 13, 5, -33], 1.1, iron, 6, true)
    f.rod([s * 13, 38, 36], [s * 13, 148, -19], 0.89, brass, 6)
    f.rod([s * 13, 148, -19], [s * 13, 148, -33], 0.89, brass, 6)
    for (let n = 0; n < 4; n++)
      f.rod([s * 13, 9 + n * 34, 34 - n * 17], [s * 13, 42 + n * 34, 34 - n * 17], 0.71, brass, 6)
    for (const d of [-33, 36]) {
      f.put('barrel', s * 13, 3, d, 6, 2, 6, black, 0, 0, 0, pi / 2)
      f.put('barrel', s * 13, 3, d, 3.5, 2.3, 3.5, nickel, 6, 0, 0, pi / 2)
      f.shade(s * 13, 0.05, d, 13, 9, 0.68)
    }
  }
  for (let j = 0; j < 14; j++) {
    f.box(0, 11 + j * 8, 33 - j * 4, 26, 1.5, 7.7, steel, 6)
    f.box(0, 11 + j * 8, 36.9 - j * 4, 26, 1.55, 0.37, brass)
  }
  f.box(0, 116, -25, 27, 2, 17, iron, 6)
  f.rod([-13, 148, -33], [13, 148, -33], 0.91, nickel, 6)
}
function archive(api, lights) {
  const { solid, box } = api
  for (const s of both) {
    range(api, 123 * s, 152, (-s * pi) / 2, 4, 13, s + 1)
    range(api, 151 * s, -196, (-s * pi) / 2, 3, 15, s + 2)
    range(api, 271 * s, -46, (-s * pi) / 2, 7, 14, s + 4)
    solid(s * 131, 172, -54, 37, 344, 28, 0x827768, 9)
    solid(s * 111, 172, 328, 28, 344, 34, 0x8f8271, 9)
    for (const z of [-139, 179]) fluorescent(api, lights, 69 * s, 136, z)
    // The overhead shelf is carried by the ends of the same riveted
    // shelving visible along the floor instead of floating above the gate.
    for (const i of [75, 245]) {
      const u = s * i
      solid(u, 89, -336, 6, 178, 28, iron, 6)
      box(u, 89, -321, 8, 178, 2, 0x695948, 6)
      box(u, 6, -336, 12, 12, 31, steel, 6)
    }
    for (const z of [-221, 86, 229]) fluorescent(api, lights, 201 * s, 134, z, 0xffce86, 32)
    api.light?.(s * 58, 72, 232, 0xffc981, 149, 0.57)
  }
  fluorescent(api, lights, 0, 210, -8, 0xffecc4, 58)
  fluorescent(api, lights, 0, 118, -278, 0xffd4a9, 39)
  range(api, 0, -336, 0, 7, 8, 2, 180)
  for (let i = 0; i < 3; i++) box(0, 178 + i * 77, -336, 571, 4, 34, iron, 6)
  trolley(api, -78, 149, 0.35)
  ladder(api, 71, 18, -pi / 2)
  groundedThread(
    api,
    [
      [-116, 80, 111],
      [-110, 79, 111],
      [-104, 70, 111],
      [-106, 54, 113],
      [-105, 41, 115],
      [-103, 20, 111],
      [-102, 2, 109],
      [-100, 0.18, 105],
      [-95, 0.17, 96],
    ],
    0.22,
    24,
  )
}
function service(api, lights) {
  const { solid, box, cyl, rod } = api
  const high = 113
  // Full-height concrete riser housing. The lintel carries two courses
  // of bolted duct elbows above, each rising up the service chase.
  box(0, 227, 226, 163, 236, 254, 0x516468, 9)
  api.slab(0, 226, 163, 254, 109, 345)
  box(0, 122, 78, 173, 13, 44, 0x3d5055, 9)
  for (const h of [116, 128]) {
    box(0, h, 57, 176, 1.4, 5, steel, 6)
    for (let i = -6; i <= 6; i++) box(i * 13, h, 54.41, 1.54, 1.3, 0.47, iron, 6)
  }
  for (const s of both) {
    const x = s * 73
    solid(x, api.h * 0.5, 79, 17, api.h, 37, 0x506267, 9)
    box(s * 65, api.h * 0.5, 67, 4, api.h, 15, 0x334042, 9)
    box(x, 5, 81, 22, 10, 41, 0x394341, 6)
    for (const h of [136, 214, 302]) {
      box(x, h, 80, 19, 5.8, 44, steel, 6)
      box(x, h, 57, 11, 3.5, 3, 0x646058, 6)
    }
    const y = 159 + (s > 0 ? 22 : 0)
    // Two vertical seams turn over the top of the cold aisle. A ribbon
    // of seams at each coupling catches light from the side bays.
    box(s * 21, (api.h + y) * 0.5, 73, 37, api.h - y, 27, 0x455455, 6)
    box(s * 21, y - 9, 79, 37, 24, 39, 0x576362, 6)
    for (let i = 0; i < 4; i++) {
      const h = y + 7 + i * 43
      box(s * 21, h, 73, 39, 2.3, 29, 0x6c7a79, 6)
      box(s * 20, h - 16, 59.23, 1.09, 30, 1.1, 0x3a4340, 6)
    }
    box(s * 21, y - 8, 59, 31, 15, 1.6, black)
    for (let j = -2; j <= 2; j++) box(s * 21, y - 8 + j * 2.8, 57.37, 31, 1.45, 2.15, 0x46534f, 6)
    api.light?.(s * 49, 168, 15, 0x6e9fbc, 170, 0.98)
  }
  // One lowered tiled run, then the ceiling lifts to the full twenty-nine
  // feet over the freight crossing.
  for (const s of both) {
    for (const [a, b] of s < 0
      ? [[60.5, 353.5]]
      : [
          [60.5, 228],
          [326, 353.5],
        ]) {
      const z = (a + b) / 2
      solid(s * 58, high * 0.5, z, 10, high, b - a, 0x99aba9, 4)
      box(s * 52, 5, z, 2, 10, b - a, 0x34494c)
      box(s * 52, 36, z, 2, 1.6, b - a, 0x627d77)
    }
    rod([s * 39, 101, 56], [s * 39, 101, 355], 2, s > 0 ? oxblood : steel, 6)
    for (let j = 0; j < 6; j++) {
      const z = 82 + 50 * j
      rod([s * 39, 99, z], [s * 39, 110, z], 0.41, steel, 6)
      rod([s * 39, 99, z], [s * 53, 99, z], 0.46, steel, 6)
    }
    solid(s * 43, high * 0.5, -144, 24, high, 132, 0x74858a, 9)
    range(api, s * 201, 203, pi, 3, 8, 2)
    range(api, s * 206, -303, 0, 3, 9, 3)
    if (s < 0) range(api, s * 306, 12, (-s * pi) / 2, 2, 8, 5)
    fluorescent(api, lights, 191 * s, 154, -139, blue)
    fluorescent(api, lights, 201 * s, 133, 119, blue)
  }
  // Recessed freight doors. The right-hand trolley waits partly inside
  // this bay, leaving the line down the cold passage clear at eye level.
  solid(77, 55, 277, 8, 110, 112, 0x343d3e, 6)
  solid(63, 100, 277, 20, 24, 98, 0x99aba9, 4)
  for (const side of both) {
    solid(68, 44, 277 + 54 * side, 10, 88, 10, 0x506267, 9)
    const panel = 277 + 19.5 * side
    box(72, 42, panel, 1.8, 84, 38.38, 0x839392, 6)
    box(70.8, 8, panel, 0.52, 15, 38.2, 0x475558, 6)
    box(70.66, 40, panel, 0.81, 2.6, 37.7, 0x465153, 6)
    box(69, 44, 277 + 43.5 * side, 8, 88, 9, 0x425257, 6)
    box(64.75, 44, 277 + 39.5 * side, 0.66, 88, 0.83, nickel, 6)
  }
  box(69, 86, 277, 8, 4, 78, steel, 6)
  box(64.7, 55, 234, 1.37, 10, 4.78, 0x728485, 6)
  for (const y of [53, 57])
    api.put(
      'barrel',
      63.8,
      y,
      234,
      1.68,
      1.4,
      1.68,
      y > 55 ? black : 0xff9b54,
      y > 55 ? 6 : 12,
      0,
      0,
      pi / 2,
    )
  box(0, 113.6, 207, 147, 4.4, 294, 0x6f858b, 9)
  // The ductwork goes up the service block and feeds the cold aisle.
  // Its exposed end has no architrave. Only the tiled wall, pipe boots
  // and conduit cabinet turn the corner beside the corridor.
  for (const s of both) {
    const x = 39 * s,
      c = s === 1 ? oxblood : steel
    api.path(
      [
        [x, 101, 58],
        [x, 101, 48],
        [x, 102, 43],
        [x, 106, 40],
        [x, 117, 39],
        [x, 142, 39],
      ],
      2,
      c,
      6,
      15,
    )
    rod([x, 142, 39], [x, api.h, 39], 2, c, 6)
    for (const y of [115, 163, 272, 341]) cyl(x, y, 39, 5.23, 3, iron, 6)
    box(57 * s, 5, 60, 12, 10, 5, 0x34494c)
    box(57 * s, 36, 60, 11, 1.6, 5, 0x627d77)
  }
  for (const h of [142, 248]) {
    box(0, h, 42, 108, 3.71, 4, 0x353636, 6)
    for (const s of both) {
      box(39 * s, h, 38, 5.7, 4.12, 4.12, steel, 6)
      rod([39 * s, h + 1, 43], [73 * s, h + 48, 77], 1.19, iron, 6)
    }
  }
  solid(96, 51, 74, 33, 102, 32, 0x515959, 6)
  box(96, 55, 57, 31, 88, 2, 0x476063, 6)
  for (let j = 0; j < 8; j++) box(96, 82 - j * 1.73, 55, 22, 0.8, 2, 0x29282a, 6)
  box(85, 54, 55, 1.4, 11, 3, black, 6)
  box(96, 65, 55, 7, 3, 1, brass, 6)
  for (let j = -2; j <= 2; j++) cyl(96 + 4 * j, 223, 78, 1.8, 242, 0x595959, 6)
  box(96, 9, 57, 34, 18, 5, 0x333537, 6)
  box(-79, 63, 58, 11, 26, 4, 0x4e5555, 6)
  cyl(-79, 209, 58, 1.74, 272, iron, 6)
  box(-79, 66, 55, 5, 9, 3, 0x6d2e23, 6)
  api.slab(0, 207, 147, 294, 112, 116)
  for (const z of [301, 177, 67]) fluorescent(api, lights, 22, 100, z, 0xa5e6ff, 32)
  // Inset baffles in the low ceiling and the cradle for the supply line.
  for (let j = 0; j < 7; j++) {
    const z = 72 + j * 44
    box(0, 110, z, 138, 4, 5, 0x6e8586, 6)
    box(0, 108, z, 138, 1, 6, 0x6a757a, 6)
  }
  for (const x of [-46, 46]) {
    box(x, 106, 207, 4, 6, 291, iron, 6)
    box(x, 103, 207, 6, 1, 291, 0x809495, 6)
  }
  for (let j = -3; j <= 3; j++) box(j * 2.32, 104, 233, 1.24, 2.12, 28, iron, 6)
  box(0, 106, 233, 19, 1, 31, 0x303437)
  fluorescent(api, lights, 0, 102, -256, 0x9fdde8, 47)
  api.light?.(0, 61, 216, 0x638ecc, 207, 1.3)
  api.light?.(0, 61, 325, 0x588dd7, 172, 1.34)
  api.light?.(0, 98, 7, 0x95d0ed, 244, 1.34)
  api.light?.(33, 50, -23, 0x55b7f3, 173, 1.36)
  trolley(api, 45, 294, -0.25, true)
  ladder(api, -139, -231, pi)
  // Steel utility cover, conduit, and the faded arcs of vanished wheels.
  box(-51, 55, 178, 4, 42, 26, 0x56666d, 6)
  box(-48, 51, 172, 2, 5, 1, black, 6)
  for (const z of [171, 186]) box(-48, 42, z, 1.14, 3, 4, brass, 6)
  box(-48.65, 55, 178, 1, 39, 23, 0x788589)
  cyl(-50, 92, 178, 1.1, 35, iron, 6)
  for (let j = 0; j < 7; j++) box(-48, 63 + j, 179, 0.3, 0.55, 14, black)
  for (let i = 0; i < 8; i++) api.shade(-20 + 9 * i, 0.036, 46 - 23 * i, 44, 52, 0.37, 2, i * 0.4)
}
// The giant box has a real die-cut handle. A second run of the same
// doors fits behind it in miniature, visible only at a distance.
function dieCut(api, f) {
  const blank = new T.Shape()
  blank.moveTo(-0.5, -0.5).lineTo(-0.5, 0.5).lineTo(0.5, 0.5).lineTo(0.5, -0.5).closePath()
  const slit = new T.Path()
  slit
    .moveTo(-0.11, 0.288)
    .lineTo(0.11, 0.288)
    .quadraticCurveTo(0.129, 0.288, 0.129, 0.309)
    .lineTo(0.129, 0.36)
    .quadraticCurveTo(0.129, 0.38, 0.11, 0.38)
    .lineTo(-0.11, 0.38)
    .quadraticCurveTo(-0.129, 0.38, -0.129, 0.36)
    .lineTo(-0.129, 0.309)
    .quadraticCurveTo(-0.129, 0.288, -0.11, 0.288)
    .closePath()
  blank.holes.push(slit)
  const front = new T.ExtrudeGeometry(blank, {
    depth: 0.035,
    bevelEnabled: false,
    curveSegments: 6,
  })
  const uv = front.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) + 0.5, uv.getY(i) + 0.5)
  front.name = 'Parcel handle'
  api.custom('cartonCut', front)
  f.put('cartonCut', 0, 74, 116.5, 174.6, 148, 100, 0xcfad78, 31)
  f.box(0, 74, -118.25, 174.6, 148, 3.5, 0xcfad78, 31)
  for (const side of both) f.box(side * 85.55, 74, 0, 3.5, 148, 233, 0xb89a6b)
  f.box(0, 126, 95, 98, 27, 2, 0xc0a170, 1)
  f.box(0, 136.37, 106, 98, 1.02, 23, 0xa79378)
  f.box(0, 119, 106, 98, 1.02, 23, 0x46281f)
  for (let j = -3; j <= 3; j++) {
    const a = j * 13.6
    f.box(a, 127.5, 96.24, 8.4, 15, 0.54, 0x41281e)
    f.box(a, 127, 96.63, 7.2, 14, 0.33, j === 0 ? 0x382124 : 0xb9936e, 10)
    f.box(a, 130, 96.89, 2.92, 0.98, 0.24, j === 0 ? 0xffdbaa : black, j === 0 ? 12 : 0)
    f.dot(a + 2.32, 126, 97, 0.72, 0.72, 0.6, brass, 6)
    f.box(a + 6.4, 131, 97.21, 1.05, 2.7, 1.77, 0xffd18c, 12)
    f.box(a, 119.86, 96.87, 7.2, 0.39, 0.24, 0xffca8b, j === 0 ? 12 : 0)
  }
  f.light(0, 133, 103, 0xffce7e, 30, 1.5)
}

function oversize(api, lights) {
  const { box } = api
  const f = local(api, 12, 70, pi)
  dieCut(api, f)
  banker(f, 0, 0, 0, 10, 0, 0xcfad78, true)
  f.slab(0, 0, 180, 245, 0, 155)
  f.shade(0, 0.047, 0, 364, 414, 0.83)
  // A ticket hangs from the parcel binding. The hole, its washer and
  // the folded bottom edge all stay in the plane of the tilted card.
  const tag = -0.108
  const at = (u, v, z) => [
    46 + u * Math.cos(tag) - v * Math.sin(tag),
    71 + v * Math.cos(tag) + u * Math.sin(tag),
    z,
  ]
  f.box(...at(0, 0, 130.1), 38, 22, 0.54, 0xc19f6f, 0, 0, 0, tag)
  f.box(...at(0, -10.5, 130.42), 38, 1, 0.24, 0xaa8b65, 0, 0, 0, tag)
  f.box(...at(0, 8, 130.42), 6.62, 5.72, 0.18, 0x937951, 0, 0, 0, tag)
  f.put('trim', ...at(0, 8, 130.62), 3.9, 3.9, 10, brass, 6)
  f.dot(...at(0, 8, 130.55), 3.6, 3.6, 0.17, black)
  f.path(
    [
      [45.9, 110, 121],
      [45.1, 105, 125],
      at(-1, 8, 129),
      at(0, 8, 132),
      [47.3, 91, 132.7],
      [45.9, 110, 121],
    ],
    0.48,
    oxblood,
    28,
    28,
  )
  f.path(
    [
      [45.9, 110, 121],
      [38, 114, 125],
      [34, 110, 125],
      [40, 108, 123],
      [45.9, 110, 121],
      [55, 117, 123],
      [56, 113, 124],
      [45.9, 110, 121],
    ],
    0.65,
    oxblood,
    28,
    29,
  )
  const label = f.caption(...at(0, -2, 130.51), 32, '1147', 'LOCAL DELIVERY', '#ab9166', '#4c311d')
  label.rotation.z = tag
  // A narrow discarded tie still holds a paper trail to the ordinary files.
  groundedThread(
    api,
    [
      [-34, 16, -53],
      [-45, 4, -62],
      [-54, 0.21, -92],
      [-42, 0.21, -127],
      [75, 0.21, -95],
      [119, 0.21, -136],
      [146, 0.21, -192],
      [152, 0.21, -217],
      [159, 0.21, -226],
    ],
    0.5,
    74,
  )
  for (const s of both) {
    range(api, s * 299, -12, (-s * pi) / 2, 7, 14, 2)
    fluorescent(api, lights, s * 125, 201, 105, warm)
    fluorescent(api, lights, s * 188, 168, -162, warm)
    for (const z of [-300, 305]) {
      box(s * 191, 171, z, 19, 342, 27, 0xa69989, 9)
      api.slab(s * 191, z, 19, 27, 0, 342)
    }
  }
  range(api, 0, 320, pi, 4, 11, 3)
  trolley(api, 178, -217, 0.56)
  fluorescent(api, lights, -6, 171, -254, warm)
  api.light?.(49, 75, -189, 0xffbd8b, 183, 0.72)
}
function crating(api, lights) {
  const { box, rod, put, shade, slab } = api
  // A timber crate carries the first miniature model of the moon.
  const x = 93,
    z = 44
  for (const side of both) {
    for (const a of both) {
      box(x + side * 96, 115, z + a * 96, 8, 230, 8, 0x856345, 10)
      for (const n of [14, 210]) {
        box(x + side * 96, n, z + a * 96, 8.7, 20, 8.7, steel, 6)
        for (const t of both)
          put('bead', x + side * 96, n + t * 6, z + a * 100.5, 2.36, 2.36, 2.36, brass, 6)
      }
    }
    for (const y of [14, 206]) {
      box(x + side * 96, y, z, 7, 18, 184, 0x936d4b, 10)
      box(x, y, z + side * 96, 184, 18, 7, 0x936d4b, 10)
    }
    for (const y of [46, 89, 131, 174]) box(x, y, z + side * 96, 187, 12, 5, 0xa78354, 10)
    rod([x + side * 96, 25, z - 93], [x + side * 96, 194, z + 93], 4.58, 0x936d4b, 10, true)
    rod([x + side * 96, 25, z + 93], [x + side * 96, 194, z - 93], 3.5, 0x936d4b, 10, true)
  }
  for (const a of both) {
    for (const v of both) {
      const u = x + 81 * a,
        w = z + 81 * v
      box(u, 10, w, 9, 19, 9, steel, 6)
      rod([u, 13, w], [u, 194, w], 1.22, oxblood, 28)
      rod([u, 194, w], [u, 221, w - 40 * v], 1.22, oxblood, 28)
      box(u, 195, w, 6, 11, 8, 0xa66a3b, 6)
      put('bead', u, 195, w + v * 4.1, 2, 2, 1.22, nickel, 6)
    }
    rod([x + a * 81, 221, z - 41], [x + a * 81, 221, z + 41], 1.21, oxblood, 28)
    box(x + a * 81, 218, z, 11, 4, 179, 0xb38d5d, 10)
    box(x, 218, z + a * 96, 200, 4, 14, 0xb28a5c, 10)
    box(x, 4, z + a * 81, 196, 8, 12, 0xb38754, 10)
    for (let n = -2; n <= 2; n++) {
      const d = x + n * 34
      box(d, 47, z + a * 100, 7, 7, 2, steel, 6)
      put('bead', d, 47, z + a * 101.21, 3.1, 3.1, 2.3, brass, 6)
    }
    box(x, 132, z + a * 99, 34, 11, 2, 0x66442d, 10)
    api.caption(
      x,
      132,
      z + a * 100.09,
      32,
      '1147',
      'SPECIAL HANDLING',
      '#b67d42',
      '#392019',
      a < 0 ? pi : 0,
    )
    box(x, 24, z + a * 89, 126, 4, 6, 0xff5d29, 12)
    api.light?.(x, 46, z + a * 90, 0xff532f, 134, 1.94)
    lights.point(x, 26, z + a * 91, 136, 0xff4b23, 0.41)
  }
  api.cyl(x, 12, z, 94, 24, black, 6)
  api.cyl(x, 27, z, 142, 12, brass, 6)
  put('pearl', x, 114, z, 164, 164, 164, 0x903c2f, 28)
  // A hairline of the same crescent as the suspended moon shows through.
  put('rim', x, 114, z, 163, 163, 163, 0xff5c28, 13, 0, 0.16)
  put('rim', x, 114, z, 165, 165, 165, 0xdd4724, 13, 0, -pi * 0.5)
  for (const angle of [-0.64, -0.17, 0.54])
    put('rim', x, 114, z, 167, 167, 167, 0xb74836, 6, 0, angle)
  shade(x, 0.034, z, 401, 392, 0.74)
  slab(x, z, 208, 207, 0, 231)
  range(api, 0, 312, pi, 7, 12, 5)
  range(api, 306, -102, -pi / 2, 5, 11, 8)
  range(api, -204, -292, 0, 3, 11, 7)
  for (const a of both)
    for (const b of both) fluorescent(api, lights, 82 + a * 164, 160, b * 194, blue)
  fluorescent(api, lights, -236, 169, 0, 0xc1e9fe)
  api.light?.(58, 88, -155, 0xff7142, 199, 1)
  api.light?.(18, 102, -56, 0xff6b32, 211, 1.24)
  trolley(api, 203, -189, -0.22)
}
// Each apartment door in this bay has a replacement. The empty slots
// are genuine, deep reveals with unpainted hinges left on the stops.
function recess(api, s, z, y, lit) {
  const f = local(api, s * 156, z, (-s * pi) / 2, 1, y)
  f.box(0, 41, 0.94, 39, 82, 1.7, 0x121316)
  f.box(0, 80, 7, 42, 3, 14, 0x98866c, 10)
  f.box(0, 2, 7, 40, 2, 14, 0x6e685d, 6)
  if (lit) {
    f.box(0, 79, 7, 25, 0.75, 4, 0xefd295, 12)
    f.light(0, 69, 11, 0xffc281, 83, 0.75)
  }
  for (const a of both) {
    f.box(a * 19.1, 41, 7, 3.1, 82, 14, 0x6f6356, 10)
    f.box(a * 19.6, 41, 14.36, 2.89, 82, 1.91, 0xafa18c, 10)
    f.box(a * 17.54, 41, 9, 1.2, 78, 2.37, 0x453d39)
  }
  for (const h of [13, 40, 70]) {
    f.cyl(-17.24, h, 13, 0.92, 4.7, nickel, 6)
    f.box(-16, h, 12, 2.1, 4.6, 0.79, 0x8c7353, 6)
  }
  f.box(17, 38, 12, 2.36, 7, 1.3, brass, 6)
  f.box(16.68, 38, 12.75, 1.03, 2.9, 0.33, black, 6)
  if (y === 0) f.slab(0, 7, 40, 14, 0, 82)
}
function gantry(api) {
  const { box, cyl, put } = api
  for (const s of both) {
    const x = s * 91
    for (const t of both) box(x, 279 + 13 * t, 0, 10, 2, 704, black, 6)
    box(x, 279, 0, 2, 25, 704, steel, 6)
    for (let i = -2; i <= 2; i++) {
      const z = i * 139
      box(x, 320, z, 4, 55, 4, steel, 6)
      box(x, 263, z, 6, 8, 19, 0xffac28, 13)
      if (i) box(x, 0.13, z, 2.6, 0.23, 108, 0xbfa160)
    }
    for (const t of both) {
      for (let i = 1; i < 5; i++)
        for (let j = 1; j < 4; j++) {
          box(s * 110, j * 85, i * 70 * t, 1.2, 2, 48, 0xd19648)
          box(s * 110, j * 85 + 4, i * 70 * t + 5, 1.2, 6, 4, 0xa53424, 13)
        }
      const z = t * 56
      for (let k = 0; k < 10; k++)
        box(s * 154, 5 + k * 8, z, 14, 3.3, 2.4, k % 2 ? black : 0xd59a34)
    }
    // Two fully reeved blocks on the same runway. The near block is
    // empty and the far one holds a misrouted door just off the floor.
    const z = s * 210,
      u = s * 66,
      high = s < 0 ? 108 : 122
    box(0, 262, z, 192, 9, 10, 0xc8913f, 6)
    box(0, 258, z, 191, 2, 14, 0x76634a, 6)
    box(u, 252, z, 26, 12, 18, black, 6)
    for (const t of both) {
      const w = z + 6 * t
      for (const h of [high, 247]) {
        put('rush', u, h, w, 15, 4, 15, 0x855636, 6, pi / 2)
        put('barrel', u, h, w + t * 2, 8, 1.9, 8, nickel, 6, pi / 2)
        put('barrel', u, h, w + t * 3, 3, 1.13, 3, black, 6, pi / 2)
      }
      for (const a of both) cyl(u + 6 * a, (247 + high) / 2, w, 0.91, 247 - high, steel, 6)
      box(u, high, w, 21, 12, 3, 0xc8913f, 6)
    }
    box(u, high - 6, z, 20, 5, 16, 0x805128, 6)
    for (const a of both)
      for (const b of both) {
        put('rush', u + a * 7.96, high - 3.4, z + 7.58 * b, 1.71, 1, 1.71, 0x473932, 6, pi / 2)
        box(u + a * 8, high + 1, z + b * 7.59, 3.52, 0.97, 0.48, 0x573a21, 6)
      }
    cyl(u, high - 10, z, 5, 7, nickel, 6)
    const bend = [
      [u, high - 12, z],
      [u - 5, high - 18, z],
      [u, high - 24, z],
      [u + 6, high - 22, z],
      [u + 7, high - 18, z],
    ]
    api.path(bend, 1.62, nickel, 6, 18)
    put('orb', u + 7, high - 18, z, 3.24, 3.24, 3.24, nickel, 6)
    cyl(u, high - 11, z, 5.67, 3, 0x524537, 6)
    if (s < 0) continue
    const f = local(api, u, z, -0.56, 1, 10)
    f.slab(0, 0, 36, 6, 10, 93)
    f.box(0, 41, 0, 36, 82, 2.4, 0xdfc293, 10)
    for (const t of both) {
      f.rod([t * 16, 82, 0], [0, 88, 0], 0.9, oxblood, 28)
      f.box(t * 15, 41, 0, 3.25, 84, 3.41, 0xbba27e, 10)
      for (const h of [5, 31, 76]) f.box(0, h, t * 1.58, 29, 1.2, 0.93, 0xa88e6a, 10)
      f.box(13, 37, t * 1.61, 3, 5, 0.81, brass, 6)
      f.box(11.37, 37, t * 2.39, 5, 1, 1.8, nickel, 6)
      f.box(0, 59, t * 1.69, 13, 4.8, 1, black)
      f.caption(0, 59, t * 2.37, 12, '1147', '', '#35201e', '#ffcf7c', t < 0 ? pi : 0)
    }
    f.box(-11, 41, 0, 1.31, 83, 4, oxblood, 28)
    f.box(0, 18, 0, 36.4, 1.21, 4, oxblood, 28)
    groundedThread(
      api,
      [
        [-11, 18, 1],
        [-12, 12, 3],
        [-11, 4, 5],
        [-7, -9, 12],
        [-14, -9.78, 20],
        [-23, -9.81, 31],
      ].map((p) => f.at(...p)),
      0.31,
      28,
    )
    f.shade(0, -9.96, 0, 65, 37, 0.72)
    f.light(0, 76, 29, 0xffc57e, 108, 0.98)
    f.light(0, 21, -27, 0xff9b5e, 117, 0.87)
  }
}
function replacements(api, lights, door) {
  const { box, put, solid, slab, shade } = api
  gantry(api)
  for (const s of both)
    for (const t of both) {
      const z = t * 202
      solid(s * 163, 169, z, 13, 338, 294, 0x4b5853, 9)
      for (let i = 0; i < 4; i++) {
        const y = i * 85
        for (let j = -2; j <= 2; j++) {
          const v = z + j * 55
          if ((i + j) % 3 !== 0) {
            door(s * 156, v, '1147', (-s * pi) / 2, y, true)
            if (i === 0) slab(s * 154, v, 6, 41, 0, 82)
          } else recess(api, s, v, y, i === 0 && s === t)
        }
        if (!i) continue
        box(s * 132, y, z, 47, 3, 302, 0x46413c, 6)
        box(s * 111, y - 2.7, z, 2.8, 3.2, 302, 0x494740, 6)
        for (let j = -4; j <= 4; j++) {
          const cross = z + j * 37
          put('rush', s * 111, y + 2.25, cross, 3.4, 1.7, 3.4, 0x4a504c, 6)
          box(s * 133, y - 3, cross, 42, 3.5, 1.9, 0x32312f, 6)
          box(s * 133, y - 4.7, cross, 42, 0.6, 3.2, 0x645c50, 6)
          put('rush', s * 111, y + 15, cross, 1.7, 30, 1.7, 0x767368, 6)
        }
        put('barrel', s * 111, y + 30, z, 2.35, 302, 2.35, 0x958a79, 6, pi / 2)
      }
      // Pallets continue behind the balcony. The stacked cartons are
      // supported by stringers instead of growing from the concrete.
      for (let j = 0; j < 6; j++) {
        const u = s * 249,
          v = z - 122 + j * 48
        const stack = (j % 3) + 2
        for (let b = 0; b < stack; b++) {
          const shift = Math.sin(j * 12 + s + b * 7 + t * 0.6)
          box(u + shift * 1.2, b * 28 + 19, v, 51, 27.95, 36, 0xc0976e, 16, 0, 0.059 * shift)
        }
        for (const a of [-1, 0, 1]) box(u + a * 21, 2, v, 6, 4, 40, 0x916844, 10)
        for (let k = -2; k <= 2; k++) box(u, 4.5, v + k * 8, 53, 1, 7, 0xb08e61, 10)
        shade(u, 0.03, v, 84, 63, 0.84)
        slab(u, v, 53, 40, 0, 5 + 28 * stack)
      }
      fluorescent(api, lights, s * 204, 142, z, 0xffc789, 37)
      fluorescent(api, lights, s * 310, 119, z, 0x84a9af, 29)
      api.light?.(s * 112, 155, z, 0xffce8a, 180, 0.85)
    }
  for (let i = -2; i <= 2; i++)
    fluorescent(api, lights, 0, 168, 144 * i, i % 2 ? 0xa2d8d5 : 0xd2dac0, 46)
  for (const s of both) {
    const f = local(api, s * 344, 0, (-s * pi) / 2)
    f.box(0, 94, 0, 182, 188, 8, 0x665f52, 9)
    f.box(0, 63, 5, 150, 126, 6, 0x404850, 8)
    f.box(0, 124, 9, 154, 16, 12, 0x3d4542, 6)
    f.box(0, 106, 13, 43, 4, 7, 0xffaa54, 12)
    for (const t of both) f.box(t * 74, 59, 9, 6, 118, 8, 0x514d48, 6)
    f.light(0, 86, 30, 0xff9b52, 153, 1.71)
    f.slab(0, 8, 180, 18, 0, 188)
    for (let j = -2; j <= 2; j++) f.box(24 * j, 0.12, 16, 18, 0.21, 16, 0xbe9538)
  }
}
export function records(api, door) {
  moulds(api)
  bentLids(api)
  const lights = lamps(api)
  ;[archive, oversize, service, crating, replacements][api.col + 2](api, lights, door)
  lights.finish()
}
