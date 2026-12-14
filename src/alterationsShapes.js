import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { press } from './alterationsPrint.js'
const pi = Math.PI
// Contiguous indexed ribbons. A closed contour has a single normal at the join.
export function skin(count, rows, point, loop = true) {
  const vertices = [],
    uv = [],
    indices = []
  const stride = loop ? count : count + 1
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i < stride; i++) {
      vertices.push(...point(i / count, j / rows, j))
      uv.push(i / count, j / rows)
      if (j && i < count) {
        const a = i + (j - 1) * stride,
          b = ((i + 1) % stride) + (j - 1) * stride
        indices.push(a, b, a + stride, b, b + stride, a + stride)
      }
    }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}
// Linen sheets have two lit faces. Reverse the topology as well as the normals
// so a player coming around the rail sees the same drape from the other side.
export function fabric(cols, rows, point) {
  const face = skin(cols, rows, point, false)
  const reverse = face.clone()
  const indices = reverse.index.array
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i]
    indices[i] = indices[i + 2]
    indices[i + 2] = a
  }
  reverse.computeVertexNormals()
  return mergeGeometries([face, reverse])
}
// Restrict custom cable meshes to a handful of instanced draw calls per cell.
const tangles = new WeakMap()
export function cord(api, points, radius, color = 0x251e1d, id = 0, segments = 32) {
  const { group } = api
  let batch = tangles.get(group)
  if (!batch) {
    batch = new Map()
    tangles.set(group, batch)
  }
  const key = color + ' ' + id
  if (!batch.has(key)) batch.set(key, { color, id, geos: [] })
  const path = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)))
  batch.get(key).geos.push(new T.TubeGeometry(path, segments, radius, radius < 0.18 ? 4 : 7, false))
}
// Every wall clock in the building is wired to one master pulse. Batches
// move only when the second changes. One dial in the west office runs back.
const clocks = new WeakMap()
export function clockHand({ group }, x, y, z) {
  if (!clocks.has(group)) clocks.set(group, [])
  clocks.get(group).push([x, y, z])
}
function startClocks({ group, row, col, updates }) {
  const times = clocks.get(group)
  if (!times) return
  const batch = new T.InstancedMesh(
    new T.BoxGeometry(0.13, 7.81, 0.093).translate(0, 2.3, 0),
    new T.MeshBasicMaterial({ color: 0x972a1d }),
    times.length,
  )
  batch.name = 'Second hands'
  batch.instanceMatrix.setUsage(T.DynamicDrawUsage)
  const m = new T.Matrix4()
  group.add(batch)
  let previous
  const tick = (t) => {
    const next = Math.floor(t) % 60
    if (next === previous) return
    previous = next
    times.forEach(([x, y, z], i) => {
      const reverse = row === 1 && col === -2 && i === 22
      const a = ((22 + next * (reverse ? -1 : 1)) * pi) / 30
      batch.setMatrixAt(i, m.makeRotationZ(-a).setPosition(x, y, z))
    })
    batch.instanceMatrix.needsUpdate = true
  }
  tick(0)
  updates.push(tick)
  clocks.delete(group)
}
export function finishDetails(api) {
  startClocks(api)
  const batch = tangles.get(api.group)
  let i = 0
  if (batch)
    for (const { geos, color, id } of batch.values()) {
      const k = 'thread' + i++
      api.custom(k, mergeGeometries(geos))
      api.fitting(k, 0, 0, 0, 1, 1, 1, color, id)
    }
  tangles.delete(api.group)
  press(api).bind()
}
// Working dress form with a flattened back, shallow hip and projecting bust.
// Cross sections in inches run from the cast base through a single linen shell.
const profile = [
  [33.5, 0.1, 0.1, 0],
  [33.5, 6.4, 4.83, -0.31],
  [33.62, 6.8, 5, -0.34],
  [34, 6.87, 5, -0.34],
  [35.5, 7.08, 5.08, -0.32],
  [37, 7.21, 5.18, -0.31],
  [38.4, 7.25, 5.19, -0.33],
  [39.8, 7.08, 5.05, -0.32],
  [41.5, 6.7, 4.72, -0.27],
  [43.5, 6.02, 4.21, -0.21],
  [45.4, 5.49, 3.79, -0.1],
  [46.6, 5.23, 3.59, -0.05],
  [47.6, 5.16, 3.56, -0.03],
  [48.6, 5.22, 3.64, -0.01],
  [49.6, 5.46, 3.82, 0],
  [50.9, 5.84, 3.96, 0.02],
  [52.1, 6.14, 4.06, 0.07],
  [53.3, 6.36, 4.13, 0.14],
  [54.2, 6.49, 4.14, 0.17],
  [55.2, 6.51, 4.11, 0.18],
  [56.3, 6.46, 4.02, 0.09],
  [57.2, 6.4, 3.91, -0.04],
  [58.1, 6.38, 3.76, -0.19],
  [59.3, 6.63, 3.63, -0.26],
  [60.1, 7.04, 3.46, -0.3],
  [60.65, 7.39, 3.18, -0.27],
  [61.1, 7.27, 2.94, -0.22],
  [61.48, 6.28, 2.72, -0.17],
  [61.91, 4.62, 2.46, -0.11],
  [62.38, 3.41, 2.29, -0.06],
  [62.9, 2.56, 2.17, -0.01],
  [63.36, 2.33, 2.15, 0],
  [64, 2.25, 2.12, 0],
  [65.75, 2.21, 2.09, 0],
  [65.85, 0.08, 0.08, 0],
]
function shell(a, j, d = 0) {
  const [y, rx, rz, off] = profile[j],
    c = Math.cos(a),
    s = Math.sin(a)
  const x = (rx + d) * s
  const front = Math.max(0, c)
  const dart = Math.exp(-(((Math.abs(x) - 3.25) / 2.9) ** 2) - ((y - 55.1) / 2.38) ** 2)
  const spine = 0.24 * Math.exp(-((x * 0.73) ** 2) - ((y - 53) / 6) ** 2)
  const z = off + (rz + d) * c + front * dart * 1.97 + (c < 0 ? spine : 0)
  return [x, y, z]
}
export function tailor(api, x, z, angle = 0, missing = false, scale = 1, number = 0, cage = false) {
  const { put, shade, block, fitting, custom } = api
  const ca = Math.cos(angle),
    sa = Math.sin(angle)
  const place = ([a, y, b]) => [
    x + scale * (a * ca + b * sa),
    scale * y,
    z + scale * (b * ca - a * sa),
  ]
  const linen = missing ? 0x675849 : number % 4 === 3 ? 0xbfa784 : 0xe1ceac
  const dark = 0x29221e,
    bronze = 0xa27e46
  block(x, z, 16 * scale, 16 * scale)
  shade(x + 2, 0.04, z + 2, 44 * scale, 38 * scale, 0.62)
  shade(x, 0.05, z, 25 * scale, 25 * scale, 0.93)
  custom(
    'linenBust',
    skin(46, profile.length - 1, (u, v, j) => shell(u * 2 * pi, j)),
  )
  fitting('linenBust', x, 0, z, scale, scale, scale, linen, 22, 0, angle)
  const pole = (y, w, h, c, id = 6, d = w) =>
    fitting('barrel', ...place([0, y, 0]), w * scale, h * scale, d * scale, c, id, 0, angle)
  if (cage) {
    // Adjustable skirt gauge. Blackened steel hoops taper to follow the hip.
    // Each wire is crimped to a lower hoop. Four pin casters support the hub.
    custom('skirtWire', new T.TorusGeometry(0.493, 0.007, 5, 36))
    for (let j = 0; j < 5; j++) {
      const t = j / 4
      fitting(
        'skirtWire',
        ...place([0, 13.1 + t * 19.44, -0.3]),
        (12.1 + t * 1.68) * scale,
        (8.71 + t * 1.46) * scale,
        13 * scale,
        dark,
        6,
        pi / 2,
        angle,
      )
    }
    for (let j = 0; j < 14; j++) {
      const a = (j * pi) / 7
      const top = place([6.79 * Math.sin(a), 33.6, 5.01 * Math.cos(a) - 0.3])
      const bottom = place([5.96 * Math.sin(a), 13.1, 4.31 * Math.cos(a) - 0.3])
      api.rod(top, bottom, 0.075 * scale, dark, 6)
    }
    for (let j = 0; j < 4; j++) {
      const a = (j * pi) / 2 + 0.61,
        u = Math.sin(a),
        v = Math.cos(a)
      const anchor = place([6.64 * u, 2.37, 6.64 * v])
      api.rod(place([0, 3.97, 0]), anchor, 0.55 * scale, dark, 6)
      api.rod(anchor, place([6.64 * u, 1, 6.64 * v]), 0.33 * scale, bronze, 6)
      const wheel = place([7 * u, 0.95, 6.87 * v])
      fitting(
        'barrel',
        ...wheel,
        1.86 * scale,
        1.03 * scale,
        1.86 * scale,
        dark,
        6,
        pi / 2,
        angle + a,
      )
      fitting(
        'barrel',
        ...wheel,
        0.68 * scale,
        1.12 * scale,
        0.68 * scale,
        bronze,
        6,
        pi / 2,
        angle + a,
      )
      shade(wheel[0], 0.05, wheel[2], 6, 5, 0.79)
    }
    pole(4.1, 2.69, 2.71, dark)
  } else {
    pole(0.42, 15, 0.8, dark)
    pole(0.93, 14.6, 0.42, bronze)
    pole(1.53, 13.8, 0.82, dark)
    pole(2.32, 5, 1, dark)
    pole(3.15, 4.1, 1.1, bronze)
    pole(4.2, 3.1, 1.2, dark)
  }
  pole(12.73, 1.55, 16, dark)
  pole(20.92, 2.24, 1.9, bronze)
  pole(27.7, 0.91, 13, 0xb5aa99)
  pole(32.76, 4.1, 1.8, dark)
  pole(33.65, 13.58, 0.71, bronze, 6, 9.98)
  pole(34.12, 13.8, 0.34, dark, 6, 10.01)
  pole(65.64, 4.73, 0.48, bronze)
  pole(66.17, 4.91, 0.62, dark, 23)
  pole(66.74, 3.28, 0.48, bronze)
  pole(67.51, 1.22, 1.24, dark)
  put('orb', ...place([0, 68.73, 0]), 2.5 * scale, 2.9 * scale, 2.5 * scale, dark, 23)
  pole(70.18, 1.21, 0.34, bronze)
  const scaleColor = number % 3 === 2 ? 0x9d352a : 0x4a3826
  // Continuous cotton twill tape down each pattern line, with darker piping.
  const stitch = missing ? 0x32251f : 0x907958
  for (const a of [-0.5, 0.5, 0, pi / 2, -pi / 2, pi]) {
    let pts = []
    for (let j = 3; j < profile.length - 2; j++) {
      const y = profile[j][0]
      const as = a + (Math.abs(a) === 0.5 ? 0.062 * Math.sign(a) * Math.cos((y - 43) * 0.19) : 0)
      pts.push(place(shell(as, j, 0.006)))
    }
    cord(api, pts, 0.046 * scale, stitch, 0, 38)
  }
  for (const s of [-1, 1]) {
    const cap = (u, d, w, h, color) =>
      put(
        'barrel',
        ...place([s * u, 58.3, -0.18]),
        h * scale,
        d * scale,
        w * scale,
        color,
        6,
        0,
        angle,
        pi / 2,
      )
    cap(6.48, 0.55, 4.72, 5.59, bronze)
    cap(6.79, 0.16, 4.28, 5.22, dark)
    cap(6.89, 0.09, 3.76, 4.7, bronze)
    cap(6.95, 0.12, 0.56, 0.56, dark)
  }
  const label = press(api)
  const tape = (u, v) =>
    place([
      5.29 * Math.sin((u - 0.5) * pi),
      48.01 - v * 1.04,
      3.69 * Math.cos((u - 0.5) * pi) - 0.03,
    ])
  label.patch('scale', tape, missing ? 0xbda482 : 0xcaba9e, 28, 1)
  put(
    'barrel',
    ...place([0, 47.47, -0.03]),
    10.51 * scale,
    0.94 * scale,
    7.29 * scale,
    scaleColor,
    0,
    0,
    angle,
  )
  if (cage && number === 3) {
    const pts = [
      [0, 64, -2.33],
      [-2.34, 64, 0.12],
      [-3.58, 60.83, 2.61],
      [-3.05, 57.38, 4.65],
      [-2.27, 54.89, 6.11],
      [-1.03, 50.91, 4.74],
      [-1.2, 44, 4.88],
      [-1.82, 39, 5.36],
      [0.83, 37, 5.67],
      [2.82, 41, 5.51],
      [1.2, 50.1, 4.46],
      [2.41, 55.1, 6.13],
      [3.49, 58.1, 4.47],
      [3.62, 61.15, 2.72],
      [2.34, 64, 0.12],
      [0, 64, -2.33],
    ]
    cord(api, pts.map(place), 0.128 * scale, 0x9d231a, 22, 82)
  } else if (number % 3 === 0) {
    const point = (a, y, d) => place([a, y, d])
    cord(
      api,
      [
        point(-3.8, 49.7, 3.34),
        point(-4.11, 46.12, 3.14),
        point(-2.5, 39.6, 5.02),
        point(2.8, 36.62, 5.27),
        point(4.9, 41, 4.73),
        point(4.23, 53.33, 5.18),
      ],
      0.067 * scale,
      0x98251d,
      0,
      54,
    )
    for (const [a, y, d] of [
      [-3.8, 49.7, 3.34],
      [4.23, 53.33, 5.18],
    ]) {
      put('bead', ...point(a, y, d), 0.32, 0.32, 0.32, 0xf5e5cd)
      api.rod(point(a, y, d), point(a - 0.36, y - 0.64, d - 0.78), 0.035, bronze, 6)
    }
  }
}
// Drapery gathered into the upper rail. Pleats relax toward the hem while
// the rail, individual runners, shadow footprint and collision stay joined.
export function drape(api, x, z, w, h, color, yaw = 0, base = 1.5) {
  const { custom, fitting, shade, slab, rod } = api
  const c = Math.cos(yaw),
    s = Math.sin(yaw),
    folds = Math.max(4, Math.round(w / 7.6))
  const p = (a, y, b) => [x + a * c + b * s, y, z + b * c - a * s]
  const point = (u, v) => {
    const t = 2 * pi * u * folds + 0.23 * Math.sin(1.7 + u * 23 + 3 * v)
    return [
      (u - 0.5) * w * (1 - 0.11 * v) + 1.5 * Math.sin(v * 4) * (u - 0.5),
      v * (h - base - 3.51) + base + 0.51 * Math.cos(t) * (1 - v),
      (0.27 + 1.8 * (0.75 + 0.25 * v)) * Math.cos(t) +
        0.34 * Math.sin(2 * t) +
        0.74 * Math.sin(v * 4 + u * 9),
    ]
  }
  const shape = 'pleat' + folds + '_' + w + '_' + h
  custom(shape, fabric(folds * 8, 10, point))
  fitting(shape, x, 0, z, 1, 1, 1, color, 22, 0, yaw)
  slab(x, z, w - 2, 6, base, h, yaw)
  if (h >= api.h - 5) api.reserve?.(x, z, yaw ? 5 : w, yaw ? w : 5)
  rod(p(-w * 0.5, h - 1.45, 0), p(w * 0.5, h - 1.45, 0), 0.72, 0x66432f, 6)
  const fasteners = Math.ceil(w / 48)
  for (let j = 0; j <= fasteners; j++) {
    const a = (w - 8) * (j / fasteners - 0.5)
    rod(p(a, h - 1.45, 0), p(a, h, 0), 0.43, 0x66432f, 6)
    api.cyl(...p(a, h - 0.19, 0), 2.61, 0.38, 0x66432f, 6)
  }
  for (let j = 0; j < folds; j++) {
    const a = point((j + 0.5) / folds, 1)
    rod(p(a[0], h - 1.5, 0), p(a[0], h - 3.61, a[2]), 0.21, 0x997251, 6)
  }
  shade(x, 0.05, z, w * 1.5, 25, 0.68, 0, yaw)
}

export function fern(api, x, z, base = 0) {
  const { cyl, put, rod, block, shade } = api
  api.custom('leaflet', new T.SphereGeometry(0.5, 5, 3))
  if (!base) block(x, z, 16, 16)
  const both = [-1, 1]
  put('cone', x, base + 7, z, 16, 14, 16, 0x7a4330, 23, pi)
  cyl(x, base + 13.44, z, 16.78, 2.42, 0x9b6448, 23)
  cyl(x, base + 14.57, z, 15.78, 0.52, 0x211a16)
  shade(x, base + 0.047, z, 46, 40, 0.73)
  for (let j = 0; j < (base ? 21 : 13); j++) {
    const t = j * 2.394,
      u = Math.sin(t),
      v = Math.cos(t)
    const reach = 8 + (j % 5) * 3.48
    const h = base + (base ? 47 : 37) - 1.13 * (j % 4)
    const pt = (a, k = 0, dx = 0) => [
      x + u * a * reach + v * k,
      h - (h - base - 14) * (1 - a) ** 2 - (14 * a ** 3 * (j % 5)) / 4 + dx,
      z + v * a * reach - u * k,
    ]
    rod(pt(0), pt(0.35), 0.128, 0x596333)
    rod(pt(0.35), pt(0.7), 0.109, 0x70703d)
    rod(pt(0.7), pt(1), 0.091, 0x828145)
    for (let k = 0; k < 9; k++) {
      const a = 0.31 + k * 0.076
      for (const s of both) {
        const end = pt(a + 0.123, s * (1.08 + 2.68 * Math.sin((pi * k) / 9)), -1.51)
        const start = pt(a)
        const mid = end.map((p, i) => (p + start[i]) * 0.5)
        put(
          'leaflet',
          ...mid,
          base ? 2.32 : 1.72,
          0.37,
          Math.hypot(...end.map((q, i) => q - start[i])) * 1.15,
          k % 2 ? 0x47542f : 0x34462d,
          0,
          0.49,
          t + s * 0.93,
          0.26,
        )
      }
    }
  }
}
