// Living room, entry, and craft station. All dimensions in inches.
// Local +Z points out of a cabinet. Drawer bottoms, sides, backs and fronts
// are separate so the interior remains clear through the full motion.
import * as T from 'three'
import {
  item,
  group,
  box,
  cyl,
  ball,
  rod,
  mat,
  motion,
  shade,
  texture,
  surfaceMaps,
  grainNoise,
} from './kit.js'

const R = Math.PI / 2,
  BOTH = [-1, 1]
const furniture = (name, x, z, yaw, note) => item(name, 'furniture', 'Living', x, 0, z, yaw, note)
function gear(parent, x = 0, y = 0, z = 0) {
  const g = group(parent, x, y, z)
  g.userData.equipment = true
  return g
}
function mesh(p, geo, color, x = 0, y = 0, z = 0) {
  const m = new T.Mesh(geo, mat(color))
  m.castShadow = m.receiveShadow = !m.material.transparent
  m.position.set(x, y, z)
  p.add(m)
  return m
}
function pull(p, x, y, z, width, color = 'steel') {
  for (const sign of BOTH)
    rod(
      p,
      [x + sign * (width / 2 - 0.45), y, z],
      [x + sign * (width / 2 - 0.45), y, z + 1],
      0.145,
      color,
    )
  rod(p, [x - width / 2, y, z + 1], [x + width / 2, y, z + 1], 0.205, color)
}
function drawer(p, name, x, y, z, w, h, d, travel, color) {
  const g = group(p, x, y, z)
  g.userData.tray = [w - 0.84, d - 0.42, 0.36, (-d + 0.42) / 2, h]
  motion(g, name, 'slide', 'z', travel)
  box(g, 0, 0.18, -d / 2, w, 0.36, d, color, 0.04)
  for (const sign of BOTH) {
    box(g, sign * (w / 2 - 0.21), h / 2 + 0.36, -d / 2, 0.42, h, d, color, 0.035)
    box(g, sign * (w / 2 + 0.035), 0.8, -d / 2, 0.07, 0.52, d - 0.15, 'steel')
  }
  box(g, 0, h / 2 + 0.36, -d + 0.21, w - 0.84, h, 0.42, color)
  return g
}
function storageCase(p, w, h, d, bottom, levels, color, radius = 0.055) {
  box(p, 0, (bottom + h) / 2, -d / 2 + 0.16, w - 0.05, h - bottom, 0.32, color, radius)
  for (const s of BOTH)
    box(p, s * (w / 2 - 0.33), (bottom + h) / 2, -0.16, 0.66, h - bottom, d - 0.32, color, radius)
  for (const y of [bottom + 0.33, ...levels, h - 0.33])
    box(p, 0, y, 0, w - 1.32, 0.66, d - 0.2, color, radius)
  shade(p, 0, 0.055, 0, w * 1.25, d * 1.42, 0.44)
}
import { woven as consoleFabric } from './cloth.js'
// Perched peacock and tapered shade seen beside the front door at 0:06 and 0:21.
// A fluted feather train follows the pedestal, with eye spots in relief.
function peacockLamp(parent) {
  const g = group(parent, 9, 36.5, 0, 0.085)
  g.userData.keep = true
  g.userData.circuit = 'Entry'
  const gold = new T.MeshStandardMaterial({ color: 0xe6c477, roughness: 0.32, metalness: 0.62 })
  const antique = gold.clone()
  antique.color.set(0x9a7136)
  const highlight = gold.clone()
  highlight.color.set(0xffdf91)
  const ring = (y, r, thickness, c = highlight) => {
    mesh(g, new T.TorusGeometry(r, thickness, 6, 42), c, 0, y, 0).rotation.x = R
  }
  const curve = (points, r, c, segments = 11) => {
    const path = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)))
    mesh(g, new T.TubeGeometry(path, segments, r, 7), c)
  }
  const oval = (x, y, z, w, h, d, c, angle = 0) => {
    const m = mesh(g, new T.SphereGeometry(0.5, 12, 8), c, x, y, z)
    m.scale.set(w, h, d)
    m.rotation.z = angle
    return m
  }
  cyl(g, 0, 0.25, 0, 2.65, 0.5, antique, 44, 2.6)
  const base = [
    [2.6, 0.46],
    [2.51, 0.66],
    [2.18, 0.81],
    [1.92, 1.08],
    [1.74, 1.46],
    [1.42, 2.36],
    [1.22, 3.8],
    [1.09, 4.5],
    [1.17, 4.89],
    [1.44, 5.1],
    [1.51, 5.31],
    [1.29, 5.56],
    [0.76, 5.71],
  ].map(([r, y]) => new T.Vector2(r, y))
  mesh(g, new T.LatheGeometry(base, 40), gold)
  ring(0.49, 2.56, 0.064)
  ring(5.24, 1.48, 0.054)
  cyl(g, 0, 5.68, 0, 0.8, 0.12, gold, 28)
  // The weight of the lamp is carried by a brass stem behind the bird.
  cyl(g, 0, 10.14, -0.25, 0.135, 9.52, gold, 20)
  for (let i = 0; i < 13; i++) {
    const angle = (i * 2 * Math.PI) / 13
    const path = [
      [1.94, 1.08],
      [1.72, 1.59],
      [1.39, 2.75],
      [1.22, 3.98],
      [1.1, 4.65],
    ].map(([r, y]) => [r * Math.cos(angle), y, r * Math.sin(angle)])
    curve(path, 0.067, highlight, 8)
    const plume = group(g, 0, 0, 0, R - angle)
    for (const [z, w, h, c] of [
      [1.62, 0.69, 1.52, highlight],
      [1.73, 0.505, 1.09, antique],
      [1.79, 0.305, 0.62, gold],
    ]) {
      const m = mesh(plume, new T.SphereGeometry(0.5, 10, 6), c, 0, 1.96, z)
      m.scale.set(w, h, 0.235)
      m.rotation.x = -0.34
    }
  }
  for (const z of [-0.305, 0.305]) {
    rod(g, [-0.27, 5.64, z], [0.05, 7.02, z], 0.102, gold, 10)
    oval(-0.38, 5.79, z, 0.78, 0.16, 0.23, gold)
  }
  // Swept wings, a curved neck and a fine splayed crest.
  oval(0.16, 7.66, 0.03, 3.04, 2.11, 1.83, gold, -0.48)
  oval(-0.86, 8.23, 0.05, 1.34, 1.92, 1.29, gold, 0.2)
  curve(
    [
      [-0.86, 8.39, 0.03],
      [-1.01, 9.22, 0.04],
      [-0.76, 10.33, 0.04],
      [-0.96, 10.8, 0.04],
    ],
    0.394,
    gold,
    15,
  )
  oval(-1.11, 10.84, 0.04, 1.31, 0.96, 0.97, gold, -0.16)
  const beak = cyl(g, -1.91, 10.65, 0.06, 0.215, 0.78, highlight, 14, 0.014)
  beak.rotation.z = 1.83
  for (const s of BOTH) {
    oval(-1.37, 10.96, 0.04 + 0.427 * s, 0.185, 0.18, 0.095, antique)
    oval(-1.37, 10.96, 0.04 + 0.456 * s, 0.114, 0.12, 0.096, 0x302b22)
    oval(0.31, 7.64, 0.03 + 0.68 * s, 2.52, 1.38, 0.69, antique, -0.52)
    for (let i = 0; i < 5; i++) {
      oval(
        0.37 + i * 0.118,
        7.26 + i * 0.202,
        0.03 + s * (0.972 - 0.02 * (i - 2) ** 2),
        1.95 - i * 0.18,
        0.274,
        0.197,
        gold,
        -0.62 + i * 0.053,
      )
    }
    for (let i = 0; i < 3; i++) {
      const z = s * (0.23 + i * 0.22)
      curve(
        [
          [0.59, 7.34, z],
          [1.51, 6.46, z],
          [1.78, 5.11, z],
          [1.51, 3.42, z],
          [1.82, 1.59, z],
        ],
        0.142,
        gold,
        16,
      )
    }
  }
  for (let i = -2; i <= 2; i++) {
    const tip = [-0.59 + i * 0.279, 12.11 - 0.08 * i * i, 0.04]
    rod(g, [-0.95, 11.12, 0.04], tip, 0.028, antique, 7)
    oval(...tip, 0.185, 0.31, 0.155, highlight, -0.3 * i)
  }
  // Three repeats around the shade, one from binding to binding. Slubs
  // stay visible when backlit because emission shares the fabric pattern.
  const linen = mat('ivory').clone()
  const weave = surfaceMaps(256, (u, v, out) => {
    const warp = grainNoise(u, v, 128, 8)
    const weft = grainNoise(u, v, 8, 128)
    const coarse = grainNoise(u, v, 32, 4) + 0.32 * grainNoise(u, v, 4, 32)
    const thread =
      Math.cos(2 * Math.PI * (68 * u + 0.18 * weft)) +
      0.68 * Math.cos(2 * Math.PI * (56 * v + 0.13 * warp))
    const edge = Math.min(v, 1 - v)
    const trim = edge < 0.029 ? (edge < 0.02 ? 8 : -36) : 0
    const tint = 224 + 16 * coarse + 33 * warp + 22 * weft + 7 * thread + trim
    out[0] = tint + 5
    out[1] = tint
    out[2] = tint - 9
    out[3] = 0.072 * thread + 0.052 * (warp + weft) + trim * 0.006
  })
  for (const map of Object.values(weave)) map.repeat.set(3, 1)
  Object.assign(linen, weave, { emissiveMap: weave.map, roughness: 0.91 })
  shade(g, 0, 0.018, 0, 6.66, 6.66, 0.55)
  linen.emissive.setHex(0x33220f)
  const lining = gold.clone()
  lining.name = 'Shade lining'
  lining.side = T.BackSide
  lining.emissive.setHex(0x422607)
  lining.metalness = 0.49
  mesh(g, new T.CylinderGeometry(4.52, 5.36, 10.4, 64, 1, true), linen, 0, 18.15, 0)
  mesh(g, new T.CylinderGeometry(4.45, 5.29, 10.4, 64, 1, true), lining, 0, 18.15, 0)
  ring(12.98, 5.327, 0.079, 'ivory')
  ring(23.32, 4.48, 0.079, 'ivory')
  for (const s of BOTH)
    curve(
      [
        [s * 0.48, 13.85, 0],
        [s * 1.81, 16.25, 0],
        [s * 1.82, 19.1, 0],
        [s * 1.13, 20.53, 0],
        [0, 20.81, 0],
      ],
      0.063,
      gold,
    )
  for (let i = 0; i < 3; i++) {
    const theta = i * ((Math.PI * 2) / 3)
    rod(g, [0, 20.88, 0], [4.5 * Math.sin(theta), 23.27, 4.5 * Math.cos(theta)], 0.05, gold, 9)
  }
  cyl(g, 0, 20.98, 0, 0.235, 0.45, gold, 20)
  cyl(g, 0, 14.15, 0, 0.69, 2.04, antique, 24)
  ball(g, 0, 16.51, 0, 2.34, 3.39, 2.34, 'ceramic')
}

// The console itself is pale. A narrow runner hangs over the two ends
// while the working doors, front lip and lower side panels remain exposed.
function consoleRunner(parent) {
  const fabric = consoleFabric(0x424c60).clone()
  fabric.side = T.DoubleSide
  const rows = []
  // Ordered cross-section along the long axis with a rolled bend at each edge.
  for (let i = 0; i <= 24; i++) rows.push([(14.49 * i) / 24, 32.17, 0])
  for (let i = 1; i <= 10; i++) {
    const a = (i * R) / 10
    rows.push([14.49 + 0.41 * Math.sin(a), 31.76 + 0.41 * Math.cos(a), 0])
  }
  for (let i = 1; i <= 18; i++) rows.push([14.9, 31.76 - (7.69 * i) / 18, i / 18])
  const profile = [
    ...rows
      .slice(1)
      .reverse()
      .map(([x, y, f]) => [-x, y, f]),
    ...rows,
  ]
  const verts = [],
    uv = [],
    index = [],
    edge = []
  const divisions = 32,
    stride = divisions + 1
  let u = 0
  for (let i = 0; i < profile.length; i++) {
    const [x, y, fall] = profile[i]
    if (i) u += Math.hypot(x - profile[i - 1][0], y - profile[i - 1][1])
    edge[i] = []
    for (let j = 0; j <= divisions; j++) {
      const v = j / divisions,
        z = -5.29 + v * 9.32
      const swell = 0.19 + 0.09 * Math.sin(z * 1.25 + x * 0.42) + 0.058 * Math.sin(z * 2.62 + x * 0.33)
      const q = new T.Vector3(
        x + Math.sign(x) * fall * swell,
        y +
          (1 - fall) * (0.04 * Math.sin(x * 0.64 + z * 0.36) + 0.023 * Math.cos(z * 2.1 - x * 0.23)) +
          fall * (0.16 * Math.sin(z * 1.06) + 0.018 * z),
        z + 0.03 * Math.cos(0.7 * x) + fall * 0.049 * Math.sin(z * 1.19),
      )
      edge[i].push(q)
      verts.push(q.x, q.y, q.z)
      uv.push(u / 8, (9.32 * v) / 8)
      const n = i * stride + j
      if (i && j) index.push(n - stride - 1, n - stride, n, n - stride - 1, n, n - 1)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(index)
  geo.computeVertexNormals()
  mesh(parent, geo, fabric)
  const binding = new T.MeshStandardMaterial({ color: 0x445066, roughness: 0.94 })
  for (const path of [edge[0], edge.at(-1), edge.map((row) => row[0]), edge.map((row) => row.at(-1))]) {
    mesh(parent, new T.TubeGeometry(new T.CatmullRomCurve3(path), path.length - 1, 0.047, 5), binding)
  }
}

function entryCabinets() {
  const rail = furniture(
    'Coat hooks',
    30,
    140.6,
    R,
    'Short black wall rail between the kitchen and the front door.',
  )
  box(rail, 0, 62, 0.38, 19, 3.4, 0.76, 'black', 0.16)
  for (let i = -2; i <= 2; i++) {
    const x = 4 * i
    rod(rail, [x, 62, 0.72], [x, 61.5, 2.4], 0.21, 'black')
    rod(rail, [x, 61.5, 2.4], [x, 62.85, 3], 0.21, 'black')
    ball(rail, x, 62.85, 3, 0.57, 0.57, 0.57, 'black')
  }
  const p = furniture(
    'Entry cabinet',
    46,
    198.5,
    Math.PI,
    'Oak-front shoe cabinet with a brass peacock lamp and gold-lined shade. Lamp silhouette and shelf heights estimated.',
  )
  storageCase(p, 30, 36.5, 11.8, 3, [8.7, 15.6, 22.5, 29.3], 'white', 0.135)
  for (const s of BOTH) {
    box(p, s * 14.67, 37.55, 0, 0.66, 2.1, 11.8, 'white', 0.145)
    const door = group(p, s * 14.93, 9.12, 6.16)
    box(door, -s * 7.43, 13.3, 0, 14.86, 26.6, 0.58, 'ash', 0.165)
    const handle = group(door, -s * 14.56, 13.3, 0.62)
    const geom = new T.Shape()
    geom.absarc(0, 0, 1.603, -R, R, false)
    geom.closePath()
    mesh(
      handle,
      new T.ExtrudeGeometry(geom, {
        depth: 0.105,
        bevelSegments: 2,
        bevelSize: 0.047,
        bevelThickness: 0.039,
      }),
      'brass',
    ).rotation.z = s === 1 ? 0 : Math.PI
    box(handle, 0.55 * s, 0, -0.15, 0.45, 1.55, 0.42, 'brass', 0.08)
    motion(door, s === 1 ? 'Right shoe door' : 'Left shoe door', 'rotate', 'y', s * R)
    for (const t of BOTH) {
      cyl(p, s * 14, 1.5, t * 4.8, 0.45, 3, 'brass')
      shade(p, s * 14, 0.043, t * 4.8, 2.63, 2.63, 0.67)
    }
  }
  box(p, 0, 37.55, -5.6, 28.68, 2.1, 0.6, 'white', 0.12)
  peacockLamp(p)
  const c = furniture(
    'Sunburst console',
    147.75,
    125.7,
    0,
    'Sunburst doors with a navy woven runner draped eight inches down each end. Shelf spacing estimated.',
  )
  storageCase(c, 29.5, 32, 11.6, 4.5, [18.5], 0xbabcb7)
  box(c, 0, 31.97, 0, 29.5, 0.15, 11.62, 0xbabcb7, 0.067)
  consoleRunner(c)
  for (const s of BOTH) {
    for (const t of BOTH) cyl(c, s * 13, 2.25, t * 4.7, 0.47, 4.5, 'brass', 16, 0.65)
    const d = group(c, s * 14.68, 18.27, 6.05)
    box(d, -s * 7.31, 0, 0, 14.6, 27.2, 0.58, 0xbabcb7, 0.09)
    for (let i = -6; i <= 6; i++) {
      const a = i * 0.233
      rod(
        d,
        [-s * 14.6 + 1.5 * s * Math.cos(a), 1.5 * Math.sin(a), 0.47],
        [-s * 14.6 + 5 * s * Math.cos(a), 5 * Math.sin(a), 0.47],
        0.115,
        'brass',
      )
    }
    ball(d, -s * 13.86, 0, 0.8, 1.32, 2.9, 0.96, 'brass')
    motion(d, s === 1 ? 'Right console door' : 'Left console door', 'rotate', 'y', s * R)
  }
  const mirror = furniture('Round wall mirror', 147.5, 119.57, 0, 'Estimated 30-inch diameter.')
  cyl(mirror, 0, 59, 0, 15, 0.8, 'brass', 72).rotation.x = R
  cyl(mirror, 0, 59, 0.42, 14.65, 0.08, 'mirror', 72).rotation.x = R
  const floor = furniture('Globe floor lamp', 126.95, 127.65, 0, 'Four opal globes on a brass stem.')
  shade(floor, 0, 0.045, 0, 15, 15)
  cyl(floor, 0, 0.44, 0, 5.7, 0.88, 'brass', 48)
  cyl(floor, 0, 34.5, 0, 0.54, 68, 'brass')
  cyl(floor, 0, 1, 0, 4.98, 0.38, 'brass', 42, 1.18)
  cyl(floor, 0, 1.36, 0, 0.81, 0.62, 'brass')
  floor.userData.circuit = 'Globe'
  floor.globes = []
  const opal = mat('ceramic').clone()
  opal.emissive.setHex(0x493419)
  for (let i = 0; i < 4; i++) {
    const a = 1.11 + i * R,
      x = 4.9 * Math.sin(a),
      z = 4.9 * Math.cos(a),
      y = 37 + i * 9
    rod(floor, [0, y, 0], [x, y, z], 0.37, 'brass')
    rod(floor, [x * 0.22, y, z * 0.22], [x * 0.39, y, z * 0.39], 1.06, 'brass')
    floor.globes.push(new T.Vector3(x, y, z))
    ball(floor, x, y, z, 6.5, 6.5, 6.5, opal)
  }
}
function cuttingMat(parent) {
  // Print the inch ruler directly on the upper face. Mipmaps keep the lines
  // readable at the desk and suppress moiré in the overview.
  const ink = mat('white').clone()
  ink.map = texture(46 * 32, 24 * 32, (ctx, w, h) => {
    ctx.fillStyle = '#eae8db'
    ctx.fillRect(0, 0, w, h)
    ctx.textAlign = 'center'
    ctx.font = 'bold 10px sans-serif'
    for (let i = 0; i <= 44 * 4; i++) {
      let x = 32 + i * 8
      const tick = i % 4 === 0 ? 10 : i % 2 === 0 ? 7 : 4
      const color = i % 20 === 0 ? '#9e9c90' : '#bfbbaf'
      if (i % 4 === 0) {
        ctx.fillStyle = color
        ctx.fillRect(x, 32, 1.2, h - 64)
        if (i <= 22 * 4) ctx.fillRect(32, x, w - 64, 1.2)
      }
      ctx.fillStyle = '#89867d'
      ctx.fillRect(x, 32 - tick, 1.2, tick)
      ctx.fillRect(x, h - 32, 1.2, tick)
      if (i <= 22 * 4) {
        ctx.fillRect(32 - tick, x, tick, 1.2)
        ctx.fillRect(w - 32, x, tick, 1.2)
      }
      if (i % 4 === 0) {
        ctx.fillText?.(i / 4, x, h - 9)
        ctx.fillText?.(i / 4, x, 18)
        if (i <= 22 * 4) {
          ctx.fillText?.(i / 4, 13, x + 3)
          ctx.fillText?.(i / 4, w - 13, x + 3)
        }
      }
    }
  })
  const matGeo = new T.BoxGeometry(46, 0.1, 24)
  const { normal, uv } = matGeo.attributes
  for (let i = 0; i < uv.count; i++) if (normal.getY(i) < 0.9) uv.setXY(i, 0, 0)
  mesh(parent, matGeo, ink, 0, 0.05, 0)
}
function rimforsa() {
  const p = furniture(
    'RIMFORSA workbench',
    142,
    185.2,
    Math.PI,
    'Likely IKEA RIMFORSA 603.994.12 · 47¼ × 25⅝ × 36¼ in. Drawer interiors estimated.',
  )
  shade(p, 0, 0.06, 0, 58, 32, 0.38)
  for (const s of BOTH) {
    for (const t of BOTH) {
      box(p, 22 * s, 17.35, 11.15 * t, 1.45, 34.3, 1.45, 'steel', 0.09)
      cyl(p, 22 * s, 0.185, 11.15 * t, 0.81, 0.37, 'black')
      shade(p, 22 * s, 0.055, 11.15 * t, 4, 4)
    }
    box(p, 22 * s, 31.6, 0, 1.45, 5.65, 21, 'steel', 0.06)
    for (const y of [4, 16.65]) {
      box(p, 22 * s, y, 0, 1.45, 1.16, 21, 'steel', 0.06)
      box(p, 0, y, 11.15 * s, 42.65, 1.16, 1.45, 'steel', 0.06)
    }
    const d = drawer(
      p,
      s === 1 ? 'Right drawer' : 'Left drawer',
      10.61 * s,
      29.33,
      11.13,
      20.22,
      4.18,
      20.5,
      16,
      'steel',
    )
    box(d, 0, 2.32, 0.335, 21.07, 5.42, 0.67, 'steel', 0.085)
    pull(d, 0, 2.34, 0.67, 11)
  }
  for (let i = -20; i <= 20; i++) rod(p, [i, 4.28, -10.6], [i, 4.28, 10.6], 0.115, 'steel')
  box(p, 0, 16.9, 0, 42.55, 0.8, 20.85, 'steel', 0.09)
  box(p, 0, 31.6, -11.15, 42.65, 5.65, 1.45, 'steel')
  box(p, 0, 35.35, 0, 47.25, 1.8, 25.625, 'oak', 0.105)
  for (const s of BOTH) box(p, 0, 35.38, s * 12.817, 46.99, 0.08, 0.02, 0x9d7945)
  for (const side of BOTH) {
    for (let i = -12; i <= 12; i++)
      box(
        p,
        side * 23.63,
        35.35,
        i * 0.98,
        0.015,
        1.53,
        0.94,
        [0xd1a165, 0xe0b273, 0xc9995b][(i + 12) % 3],
      )
  }
  const g = gear(p, 0, 36.25, 0)
  cuttingMat(g)
  const c = furniture(
    'Tall white cabinet',
    182.2,
    180.6,
    Math.PI,
    'Five full-width pullouts with Sinistra-style proportions. Estimated 31 × 17½ × 49 in. Check drawer interiors before fitting parts.',
  )
  // A separate vertical chrome pull on each drawer lines up when closed.
  const lacquer = mat('white').clone()
  lacquer.roughness = 0.23
  const width = 31,
    depth = 17.5,
    height = 49,
    base = 3.5
  const pitch = (height - base - 0.8) / 5
  storageCase(c, width, height, depth, base, [], lacquer)
  for (const s of BOTH) {
    for (const t of BOTH) {
      const foot = group(c, s * 14.32, 0, t * 7.42)
      box(foot, 0, 1.85, 0, 0.26, 3.3, 1.35, 'chrome', 0.06)
      for (const y of [0.14, 3.4]) box(foot, -0.79 * s, y, 0, 1.84, 0.2, 1.35, 'chrome', 0.06)
    }
  }
  for (let i = 0; i < 5; i++) {
    const lower = height - 0.75 - (i + 1) * pitch
    const tray = drawer(
      c,
      'Drawer ' + (i + 1),
      0,
      lower + 0.92,
      8.69,
      28.97,
      pitch - 2,
      15.98,
      13.75,
      'white',
    )
    const center = pitch / 2 - 0.92
    box(tray, 0, center, 0.34, width - 0.18, pitch - 0.12, 0.68, lacquer, 0.065)
    box(tray, 0, center, 1.36, 0.69, pitch - 0.24, 0.32, 'chrome', 0.065)
    for (const s of BOTH) {
      box(tray, 0, center + s * (pitch / 2 - 0.5), 0.94, 0.63, 0.47, 0.62, 'chrome', 0.06)
      box(c, s * 14.76, lower + 1.72, -0.1, 0.15, 0.83, 15.7, 'steel')
    }
  }
}
function media() {
  const shelf = furniture(
    'HEMNES bookcase',
    189.76,
    210.1,
    -R,
    'Likely IKEA HEMNES 604.135.02 · 35⅜ × 14⅝ × 77½ in. Shelf positions inferred.',
  )
  shade(shelf, 0, 0.06, 0, 44, 23, 0.46)
  box(shelf, 0, 41, -6.83, 33, 71.6, 0.3, 0xe8dfce)
  for (const s of BOTH) {
    for (const t of BOTH) box(shelf, 16.12 * s, 38.35, 6 * t, 1.88, 76.7, 1.84, 'white', 0.075)
    box(shelf, s * 16.58, 40.42, 0, 0.85, 71.4, 10.23, 'white', 0.075)
  }
  for (const s of BOTH)
    for (const t of BOTH) {
      for (let i = 0; i < 22; i++)
        rod(
          shelf,
          [s * 16.16, 9 + i * 3.04, t * 4.2],
          [s * 16.13, 9 + i * 3.04, t * 4.2],
          0.093,
          0xc7bead,
        )
      for (const y of [20.82, 32.82, 44.4, 55.85, 67.05])
        box(shelf, s * 15.85, y - 0.47, t * 4.2, 0.61, 0.2, 0.48, 'steel')
    }
  for (const h of [5.2, 75.85]) box(shelf, 0, h, 0, 30.56, 1.66, 13.7, 'white', 0.06)
  for (const y of [6.12, 20.82, 32.82, 44.4, 55.85, 67.05])
    box(shelf, 0, y, 0, 31.72, 0.72, 12.1, 'oak', 0.07)
  box(shelf, 0, 77.1, 0, 35.375, 0.8, 14.625, 'ash', 0.065)
  const p = furniture(
    'BRIMNES TV bench',
    189.1,
    266.9,
    -R,
    'Likely IKEA BRIMNES 405.694.86 · 70⅞ × 16⅛ × 20⅞ in. Three glazed drawers.',
  )
  const c = 0x282625
  shade(p, 0, 0.045, 0, 80, 25, 0.5)
  box(p, 0, 1, 0, 69.25, 2, 14, c, 0.065)
  box(p, 0, 20.435, 0, 70.875, 0.88, 16.125, c, 0.06)
  box(p, 0, 12.2, 0, 69.55, 0.73, 15.76, c, 0.06)
  box(p, 0, 2.05, 0, 69.55, 0.6, 15.68, c, 0.06)
  for (let i = 0; i < 4; i++) box(p, (i - 1.5) * 23.05, 10.98, -0.29, 0.78, 18.04, 15.22, c, 0.05)
  const frost = mat('ceramic').clone()
  frost.color.setHex(0xa8a9a1)
  frost.roughness = 0.42
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 23.05
    box(p, x, 8.35, -7.58, 22.28, 12.5, 0.46, c)
    const g = drawer(
      p,
      ['Left drawer', 'Middle drawer', 'Right drawer'][i],
      x,
      2.78,
      7.25,
      21.73,
      7.66,
      13.96,
      11.85,
      c,
    )
    box(g, 0, 4.32, 0.21, 19.26, 6.74, 0.3, frost)
    for (const s of BOTH) {
      box(g, s * 10.423, 4.32, 0.36, 1.75, 9.17, 0.73, c, 0.04)
      box(g, 0, 4.32 + s * 3.83, 0.36, 19.1, 1.51, 0.73, c, 0.04)
    }
    box(g, 0, 8.3, 1.1, 5.5, 0.52, 0.93, 'steel', 0.08)
  }
  const audio = gear(p)
  box(audio, 0, 22.1, -3.65, 34, 2.45, 3.8, 'black', 0.55)
  box(audio, 0, 22.07, -1.75, 33, 1.65, 0.08, 0x353636, 0.04)
  const tv = item(
    'Wall-mounted TV',
    'equipment',
    'Living',
    196,
    51.2,
    265,
    -R,
    'Estimated 65-inch diagonal from TV-to-bench ratio.',
  )
  box(tv, 0, 0, -1.36, 16, 12, 1.24, 'black')
  box(tv, 0, 0, 0, 57.2, 32.45, 1.54, 'black', 0.34)
  box(tv, 0, 0.115, 0.8, 56.68, 31.86, 0.13, 'screen', 0.05)
  box(tv, 0, -16.27, 0.65, 1.9, 0.24, 0.3, 0x272728)
  const art = furniture(
    'Paired brass prints',
    197.29,
    306.6,
    -R,
    'Narrow framed patterns to the right of the TV.',
  )
  for (const y of [44, 71]) {
    box(art, 0, y, 0, 13.75, 19.2, 0.88, 'brass', 0.1)
    box(art, 0, y, 0.46, 12.93, 18.38, 0.12, 'ivory')
    box(art, 0, y, 0.55, 6.66, 11.8, 0.08, 0xccbfa8)
    for (let i = -2; i <= 2; i++)
      for (let j = -1; j <= 1; j++) {
        const m = ball(
          art,
          j * 1.94,
          y + i * 2.26,
          0.64,
          1.26,
          2.05,
          0.12,
          (i + j) % 2 === 0 ? 'brass' : 0x85684d,
        )
        m.rotation.z = 0.49 * Math.sign(Math.sin(i + j + y))
      }
  }
  const vac = item(
    'Robot vacuum & dock',
    'equipment',
    'Living',
    186.3,
    0,
    316.5,
    -R,
    'Approximate docked envelope.',
  )
  box(vac, 0, 0.37, 0, 16, 0.74, 20, 'black', 0.28)
  box(vac, 0, 9.5, -6, 15.62, 18, 8, 0x282829, 0.62)
  box(vac, 0, 13, -0.58, 15.62, 10.5, 3.52, 0x282829, 0.48)
  cyl(vac, 0, 2.53, 2.82, 6.85, 3.5, 0x242526, 48)
  cyl(vac, 0, 4.68, 1.28, 2.1, 0.92, 'black')
  for (const s of BOTH) {
    box(vac, s * 3.79, 18.44, -4.8, 7.44, 0.23, 9.64, 0x37383a, 0.1)
    box(vac, s * 3.79, 18.56, -0.55, 3.2, 0.14, 0.37, 'black', 0.065)
  }
  cyl(vac, 0, 4.31, 2.82, 6.58, 0.18, 0x323337, 48)
  cyl(vac, 0, 5.17, 1.28, 1.94, 0.11, 0x37383b, 32)
  box(vac, 0, 11.14, 1.219, 2.16, 0.12, 0.1, 0x747775, 0.05)
  shade(vac, 0, 0.04, 0, 20, 25)
}

import { pad as upholsteredPad, woven as fabricCover } from './cloth.js'

// Recover the physical thread scale on the frame and armrest panels.
function casing(parent, x, y, z, w, h, d, material, r) {
  const m = box(parent, x, y, z, w, h, d, material, r)
  const { uv } = m.geometry.attributes
  // RoundedBox keeps the six BoxGeometry face groups even around the bevels.
  for (const { start, count, materialIndex } of m.geometry.groups) {
    const width = materialIndex < 2 ? d : w
    const height = materialIndex === 2 || materialIndex === 3 ? d : h
    for (let i = start; i < start + count; i++) {
      uv.setXY(i, (uv.getX(i) * width) / 8, (uv.getY(i) * height) / 8)
    }
  }
  return m
}
function cushion(parent, x, y, z, w, h, d, fabric) {
  const g = group(parent, x, y, z)
  if (h > d) g.rotation.x = R
  return upholsteredPad(
    g,
    fabricCover(mat(fabric).color.getHex()),
    w,
    Math.min(h, d),
    Math.max(h, d),
    0.43,
    true,
  )
}
function sofa() {
  const rug = furniture(
    'Woven area rug',
    138.6,
    262.2,
    0,
    'Estimated 8 × 10 ft, ivory with a faded woven pattern.',
  )
  // Rolled binding encloses the tufted field. Its top stays below the pile
  // so the two fabrics read separately even from a grazing camera.
  casing(rug, 0, 0.13, 0, 96, 0.26, 120, fabricCover(0xd2c5af), 0.12)
  const weave = new T.MeshStandardMaterial({ color: 0xfffcf7, roughness: 0.98 })
  weave.name = 'Ivory low pile'
  // Eight samples per inch. Keep broader changes in pile direction in the
  // relief rather than painting fixed highlights into the base color.
  const w = 768,
    h = 960
  const data = new Uint8Array(w * h * 4),
    normal = new Uint8Array(w * h * 4)
  let seed = 71923
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5
  const cloud = new Float32Array(w * h)
  for (const size of [96, 48, 24, 12, 6, 3]) {
    const stride = w / size + 1
    const field = Float32Array.from({ length: stride * (h / size + 1) }, random)
    for (let i = 0; i < w * h; i++) {
      const x = (i % w) / size,
        y = Math.floor(i / w) / size,
        a = x % 1,
        b = y % 1,
        j = Math.floor(y) * stride + Math.floor(x)
      cloud[i] +=
        (1 - b) * ((1 - a) * field[j] + a * field[j + 1]) +
        b * ((1 - a) * field[j + stride] + a * field[j + stride + 1])
    }
  }
  const tuft = new Float32Array(w * h)
  const yarn = Float32Array.from({ length: w }, random)
  for (let i = 0; i < w * h; i++) {
    const x = i % w,
      y = Math.floor(i / w),
      edge = Math.min(x, w - 1 - x, y, h - 1 - y)
    const stripe = (edge >= 15 && edge < 21) || (edge >= 25 && edge < 27) || (edge >= 40 && edge < 42)
    const wear = Math.abs(cloud[i])
    const fibre = random()
    const value = Math.min(251, 224 + fibre * 31 + 6 * yarn[x] - 17 * wear - (stripe ? 14 : 0))
    const j = i * 4
    data[j] = value
    data[j + 1] = value - 4 - wear * 1.5
    data[j + 2] = value - 11 - wear * 3.5
    data[j + 3] = 255
    tuft[i] = 0.58 * cloud[i] + 0.34 * yarn[x] + 0.82 * fibre - (stripe ? 0.27 : 0)
  }
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = x + w * y
      const dx = tuft[x ? i - 1 : i] - tuft[x === w - 1 ? i : i + 1]
      const dy = tuft[y ? i - w : i] - tuft[y === h - 1 ? i : i + w]
      const m = 127 / Math.sqrt(1 + dx * dx + dy * dy)
      normal[i * 4] = 128 + m * dx
      normal[i * 4 + 1] = 128 + m * dy
      normal[i * 4 + 2] = 128 + m
      normal[i * 4 + 3] = 255
    }
  weave.map = new T.DataTexture(data, w, h)
  weave.map.colorSpace = T.SRGBColorSpace
  weave.normalMap = new T.DataTexture(normal, w, h)
  weave.normalScale.set(0.53, 0.53)
  for (const map of [weave.map, weave.normalMap]) {
    map.magFilter = T.LinearFilter
    map.minFilter = T.LinearMipmapLinearFilter
    map.anisotropy = 6
    map.generateMipmaps = map.needsUpdate = true
  }
  box(rug, 0, 0.239, 0, 95.36, 0.162, 119.36, weave, 0.074)
  const p = furniture(
    'Lovesac Sactionals',
    109.25,
    260.5,
    R,
    'Three 29 × 35 in deep seats, 28½ in arms and two small side pillows. Fill and side pillow sizes estimated.',
  )
  const textile = fabricCover(0x767368)
  for (const x of [-29, 0, 29]) {
    shade(p, x, 0.36, 0, 44, 54, 0.54)
    for (const s of BOTH)
      for (const t of BOTH) cyl(p, x + s * 12.5, 0.88, 3 + t * 15, 1.37, 1.76, 0x36302a)
    casing(p, x, 6.53, 3, 28.93, 9.6, 34.93, textile, 0.83)
    const seat = group(p, x, 14.65, 3)
    upholsteredPad(seat, textile, 28.94, 6.94, 34.98, x * 0.064, true, true)
    const pillow = group(p, x, 26.52, -7.99)
    pillow.rotation.x = R - 0.242 + x * 0.00078
    pillow.rotation.y = x * 0.00092
    upholsteredPad(pillow, textile, 28.8, 10.94, 18.9, 2 + x * 0.078, false, true)
    casing(p, x ? Math.sign(x) * 32 : 0, 15.04, -17.5, x ? 34.95 : 28.94, 26.94, 5.94, textile, 1.03)
  }
  for (const s of BOTH) {
    casing(p, s * 46.5, 15.04, 3, 5.98, 26.94, 34.94, textile, 0.96)
    // Small side pillows run along the inner arms and rest on the seat.
    const bolster = group(p, s * 38.94, 23.77, 8.67, -s * R)
    const tilt = group(bolster)
    tilt.rotation.x = R - 0.207 + s * 0.029
    upholsteredPad(tilt, textile, 19.68, 7.56, 12.81, s * 1.88)
    const tray = group(p, s * 46.5, 28.52, 5)
    for (const end of BOTH) {
      box(tray, end * 3.22, -2.2, 0, 0.55, 4.9, 7.5, 'walnut', 0.12)
      box(tray, end * 3.12, -2.05, 8.2, 0.48, 4.73, 7.88, 'walnut', 0.12)
    }
    box(tray, 0, 0.33, 0, 6.98, 0.68, 7.5, 'walnut', 0.15)
    box(tray, 0, 0.7, 0, 5.6, 0.1, 6.48, 0x393633, 0.047)
    box(tray, 0, 0.32, 8.2, 6.72, 0.64, 7.88, 'walnut', 0.1)
    cyl(tray, 0, 0.66, 8.2, 2.26, 0.22, 'espresso', 40)
    cyl(tray, 0, 0.79, 8.2, 1.99, 0.06, 0x2b2927, 40)
  }
}
// Monitor curvature is modeled on both the front glass and the rear housing.
// All three curved panels share the same estimated enclosure and stand.

// Small footprints, in the same local frame as each stand. These stay
// attached during the lift, even while the diffuse light cache is changing.
let footprint
function standShadow(p, w, d) {
  footprint ??= new T.MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
    map: texture(128, 128, (g) => {
      const pixels = g.getImageData(0, 0, 128, 128)
      for (let j = 0; j < 128; j++)
        for (let i = 0; i < 128; i++) {
          const a = Math.max(0, Math.abs(i - 64) - 43),
            b = Math.max(0, Math.abs(j - 64) - 40)
          pixels.data[4 * (128 * j + i) + 3] = Math.round(152 * Math.exp(-0.013 * (a * a + b * b)))
        }
      g.putImageData(pixels, 0, 0)
    }),
  })
  const shadow = mesh(p, new T.PlaneGeometry(w * 1.44, d * 1.57), footprint, 0, 0.026, 0.07)
  shadow.rotation.x = -R
  shadow.userData.soft = true
}
function legends(parent, rows, dx, dz, x, y, z, light = false) {
  const map = texture(1024, 512, (g, w, h) => {
    const dw = w / rows[0].length,
      dh = h / rows.length
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    rows.forEach((row, j) =>
      [...row].forEach((key, i) => {
        g.fillStyle = light && j > 0 && i < 14 ? '#36383d' : '#f3f3ed'
        g.font = 'bold ' + (j === 0 ? 17 : 22) + 'px Arial'
        g.fillText(key, (i + 0.5) * dw, (j + 0.5) * dh)
      }),
    )
  })
  const ink = new T.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: 0.87 })
  const face = mesh(parent, new T.PlaneGeometry(rows[0].length * dx, rows.length * dz), ink, x, y, z)
  face.rotation.x = -R
  face.userData.soft = true
}
function display(p, x, z, yaw) {
  const width = 30.7,
    height = 16.95,
    curve = 1.62,
    center = 12.5,
    trim = 0x97989a
  const a = group(p, x, 0, z, yaw)
  standShadow(a, 10.5, 7.6)
  box(a, 0, 0.2, 0, 10.5, 0.4, 7.6, trim, 0.18)
  box(a, 0, center / 2, -1.4, 2.22, center, 1.42, trim, 0.2)
  box(a, 0, center, -0.43, 5.2, 5, 2.1, trim, 0.25)
  function bent(w, h, d, off, c) {
    const geo = new T.BoxGeometry(w, h, d, 22, 1, 1)
    const pos = geo.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const u = pos.getX(i),
        v = pos.getZ(i) + off
      pos.setZ(i, v + curve * (u / (width / 2)) ** 2)
    }
    geo.computeVertexNormals()
    mesh(a, geo, c, 0, center, 1.2)
  }
  bent(width, height, 1.42, 0, trim)
  bent(width - 0.095, height - 0.095, 0.066, 0.741, 0x161719)
  bent(width - 0.48, height - 0.55, 0.032, 0.8, 'screen')
  box(a, 0, center - height / 2 + 0.12, 1.991, 1.9, 0.095, 0.035, 0x545659)
  box(a, width * 0.43, center - height / 2 - 0.08, 2.69, 0.36, 0.16, 0.2, trim)
  for (let i = -6; i <= 6; i++) {
    const x = i * 0.68
    box(a, x, center + height * 0.36, 0.47 + curve * (x / (width / 2)) ** 2, 0.22, 0.68, 0.09, 0x232225)
  }
}
// Open MacBook Pro on the rising half of the desk. The hinge and sliding
// stand have separate origins so lid angle can be calibrated independently.
function laptop(p) {
  const g = group(p, 17.8, 0, -3.2, -0.33)
  const aluminum = new T.MeshStandardMaterial({ color: 0x9ea1a5, roughness: 0.35, metalness: 0.54 })
  const trim = 0x19191d
  const frame = 0x505153
  standShadow(g, 9.5, 8.9)
  box(g, 0, 0.12, 0, 9.5, 0.24, 8.9, frame, 0.105)
  for (const s of BOTH) {
    const x = s * 3.62
    const arm = box(g, x, 2.67, -0.15, 0.34, 5.73, 1.37, frame, 0.145)
    arm.rotation.x = -0.48
    for (const [y, z] of [
      [0.49, 0.99],
      [4.98, -1.35],
    ]) {
      rod(g, [x - 0.26, y, z], [x + 0.26, y, z], 0.57, frame, 20)
      rod(g, [x - 0.275, y, z], [x + 0.275, y, z], 0.32, aluminum, 20)
    }
  }
  const tray = group(g, 0, 5.04, 0)
  tray.rotation.x = 0.151
  for (const s of BOTH) {
    box(tray, s * 3.62, 0, 0, 2.76, 0.25, 9.8, frame, 0.11)
    box(tray, s * 3.62, 0.26, 4.83, 2.76, 0.68, 0.15, frame, 0.069)
  }
  box(tray, 0, 0.405, 0, 14.05, 0.56, 9.66, aluminum, 0.27)
  box(tray, 0, 0.7, -1.66, 11.85, 0.055, 5.33, trim, 0.025)
  legends(
    tray,
    [
      '×••••••••••••●',
      '·1234567890-=←',
      '⇥QWERTYUIOP[]|',
      '⇪ASDFGHJKL;’ ↵',
      '⇧ZXCVBNM,./  ⇧',
      '◎⌃⌥⌘      ⌘←↓→',
    ],
    0.823,
    0.871,
    0,
    0.789,
    -1.7125,
  )
  // Top rows, speaker perforations, glass trackpad and notch.
  for (let j = 0; j < 6; j++) {
    for (let k = 0; k < 14; k++) {
      if (j === 5 && k >= 5 && k <= 9) continue
      const space = j === 5 && k === 4
      box(
        tray,
        (k - 6.5 + (space ? 2.5 : 0)) * 0.823,
        0.747,
        -3.89 + j * 0.871,
        space ? 4.82 : 0.71,
        0.065,
        j === 0 ? 0.56 : 0.68,
        0x414247,
        0.028,
      )
    }
  }
  for (const s of BOTH) {
    box(tray, s * 6.41, 0.687, -1.63, 0.58, 0.018, 5, 0x777a7d)
    for (let i = -2; i <= 2; i++)
      box(tray, s * 6.41 + i * 0.104, 0.701, -1.63, 0.049, 0.012, 4.94, frame)
    for (const z of [-3.69, -3.08]) box(tray, s * 7.021, 0.41, z, 0.035, 0.146, 0.39, trim, 0.014)
  }
  box(tray, 0, 0.689, 2.83, 6.4, 0.02, 3.82, frame)
  box(tray, 0, 0.707, 2.83, 6.31, 0.027, 3.73, aluminum)
  box(tray, 0, 0.486, 4.837, 3.88, 0.19, 0.044, frame, 0.018)
  rod(tray, [-5.74, 0.628, -4.71], [5.74, 0.628, -4.71], 0.158, trim)
  const lid = group(tray, 0, 0.66, -4.715)
  lid.rotation.x = -0.405
  box(lid, 0, 4.67, 0, 14.05, 9.33, 0.24, aluminum, 0.106)
  box(lid, 0, 4.67, 0.126, 13.96, 9.22, 0.068, trim, 0.03)
  box(lid, 0, 4.782, 0.169, 13.61, 8.653, 0.036, 'screen')
  box(lid, 0, 8.998, 0.197, 1.31, 0.274, 0.032, trim)
  rod(lid, [0, 9.02, 0.205], [0, 9.02, 0.228], 0.057, 0x444856, 12)
}

function desk(windowSide) {
  const p = furniture(
    windowSide ? 'UPLIFT · Window' : 'UPLIFT · Entry',
    46.25,
    windowSide ? 295.65 : 235.15,
    R,
    (windowSide
      ? 'One curved monitor and a MacBook Pro on a raised stand.'
      : 'Two matching curved monitors on a shared riser.') +
      ' UPLIFT top estimated at 60 × 30 in. Lift 30½–46 in. Monitor sizes estimated.',
  )
  const lift = group(p)
  motion(lift, 'Raise desk', 'slide', 'y', 15.5)
  for (const s of BOTH) {
    const x = s * 26.88
    shade(p, x, 0.052, 0, 6, 32, 0.42)
    for (const t of BOTH) cyl(p, x, 0.34, t * 11.35, 0.83, 0.68, 'black')
    box(p, x, 1.16, 0, 3.48, 1, 26.5, 0x303133, 0.33)
    box(p, x, 10.65, -3.75, 3.34, 18, 2.64, 0x343336, 0.165)
    box(p, x, 19.53, -3.75, 3.49, 0.54, 2.79, 'black', 0.09)
    box(lift, x, 15.5, -3.75, 2.91, 25.64, 2.21, 0x262529, 0.115)
    box(lift, x, 28.6, -1.55, 3.98, 1.59, 21.18, 'black', 0.11)
  }
  box(lift, 0, 28.52, -3.75, 52.56, 1.76, 3.37, 'black', 0.085)
  box(lift, 0, 29.90625, 0, 60, 1.1875, 30, 'walnut', 0.18)
  box(lift, 8, 28.78, 14.2, 4.6, 1.05, 1.67, 'black', 0.12)
  for (let i = 0; i < 6; i++) box(lift, 6.58 + i * 0.54, 28.81, 15.06, 0.19, 0.11, 0.08, 0xd4d4cd)
  for (const x of [-21.6, 21.6]) {
    cyl(lift, x, 30.52, -11.25, 1.42, 0.08, 0x393733, 32)
    cyl(lift, x, 30.57, -11.25, 1.21, 0.07, 0x242426, 32)
    box(lift, x, 30.61, -11.25, 1.68, 0.04, 0.31, 0x131314)
  }
  box(lift, 0, 26.88, -12.18, 36, 0.2, 4.14, 'black')
  for (const s of BOTH) {
    box(lift, 0, 27.58, -12.18 + s * 2.01, 36, 1.36, 0.14, 'black')
    box(lift, s * 14, 28.06, -12.18, 1.56, 2.55, 0.23, 'black')
  }
  const g = gear(lift, 0, 30.5, 0)
  if (windowSide) {
    display(g, -8.5, -6.5, 0.17)
    laptop(g)
    const lamp = group(g, -26, 0, 4, -0.34)
    lamp.userData.keep = true
    lamp.userData.circuit = 'Desk'
    p.headTarget = lamp
    lamp.focus = new T.Vector3(9.4,12.45,0)
    cyl(lamp, 0, 0.26, 0, 2.9, 0.52, 'white')
    const points = [
      [-0.3, 0.5, 0],
      [0, 12, 0],
      [0.5, 14, 0],
      [1.5, 14.98, 0],
      [3, 15.7, 0],
      [6, 15.7, 0],
      [7, 15.33, 0],
      [8, 14.6, 0],
      [9, 13.3, 0],
    ]
    for (let i = 1; i < points.length; i++) rod(lamp, points[i - 1], points[i], 0.245, 'white')
    const head = group(lamp, 9.4, 12.45, 0)
    head.rotation.z = 0.44
    cyl(head, 0, 0, 0, 0.99, 2.31, 'white', 32, 0.54)
    const lens = new T.MeshStandardMaterial({
      name: 'Task diffuser', color: 0xfff9ee, emissive: 0xffd093, emissiveIntensity: 0,
    })
    cyl(head, 0, -1.17, 0, 0.47, 0.05, lens, 32)
  } else {
    box(g, 0, 1.92, -6.2, 51, 0.53, 11.44, 'black', 0.18)
    for (let x of [-23, 0, 23]) box(g, x, 0.83, -6.2, 1, 1.66, 9.86, 'black')
    const plinth = group(g, 0, 2.185, 0)
    for (const sign of BOTH) display(plinth, sign * 15.84, -6.6, -sign * 0.28)
  }
  box(g, 0, 0.07, 9, 32, 0.14, 11, windowSide ? 0x313234 : 0xac8381, 0.06)
  const key = group(g, -2, 0.16, 8.84)
  box(key, 0, 0.29, 0, 14.72, 0.58, 5.58, windowSide ? 'black' : 0xd6b3ac, 0.27)
  for (let j = 0; j < 5; j++)
    for (let k = 0; k < 15; k++) {
      const space = j === 4 && k >= 3 && k < 10
      if (space && k !== 6) continue
      const keycap = windowSide
        ? j === 0 && k === 0
          ? 0xb05f4e
          : 0x414141
        : k === 14 || j === 0
          ? 0x4e6574
          : 0xf5eee6
      box(key, (k - 7) * 0.947, 0.7, (j - 2) * 1.03, space ? 6.56 : 0.85, 0.28, 0.88, keycap)
    }
  legends(
    key,
    ['×1234567890-=←○', '⇥QWERTYUIOP[]|↑', '⇪ASDFGHJKL;’ ↵↓', '⇧ZXCVBNM,./ ⇧↑↟', '⌃⌥⌘       ⌘⌥←↓→'],
    0.947,
    1.03,
    0,
    0.851,
    0,
    !windowSide,
  )
  ball(g, 10, 0.72, 8.5, 2.55, 1.42, 4.48, windowSide ? 'black' : 'white')
  cyl(g, 10, 1.34, 7.8, 0.34, 0.22, 0x464649, 16).rotation.z = R
  box(g, 10, 1.24, 7.19, 0.055, 0.05, 0.84, 0x464649).rotation.x = -0.26
}
// One transparent draw per chair for all five caster pairs, spoke shadows
// and the hub. Paint in local inches so the footprints follow layout edits.
let casterMaterial
function casterContacts(parent) {
  const size = 34
  casterMaterial ??= new T.MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
    map: texture(512, 512, (g) => {
      g.translate(256, 256)
      g.scale(512 / size, 512 / size)
      const falloff = (x, z, rx, rz, alpha) => {
        g.save()
        g.translate(x, z)
        g.scale(rx, rz)
        const gradient = g.createRadialGradient(0, 0, 0, 0, 0, 1)
        gradient.addColorStop(0, '#170e09')
        gradient.addColorStop(0.43, '#170e0970')
        gradient.addColorStop(1, '#170e0900')
        g.globalAlpha = alpha
        g.fillStyle = gradient
        g.fillRect(-1, -1, 2, 2)
        g.restore()
      }
      falloff(0, 0, 16.5, 16.5, 0.35)
      for (let i = 0; i < 5; i++) {
        falloff(0, 7.4, 3.5, 7, 0.28)
        falloff(0, 12.44, 3.25, 3.18, 0.73)
        for (const s of BOTH) falloff(0.5 * s, 12.44, 1.15, 1.14, 0.96)
        g.rotate((2 * Math.PI) / 5)
      }
    }),
  })
  const m = mesh(parent, new T.PlaneGeometry(size, size), casterMaterial, 0, 0.038, 0)
  m.rotation.x = -R
  m.userData.soft = true
}
function chair(high) {
  const root = furniture(
    high ? 'MARKUS · Armless' : 'Ivory swivel chair',
    high ? 54.5 : 56,
    high ? 299.2 : 242.35,
    -R,
    high
      ? 'Likely IKEA MARKUS without armrests. Seat 20⅞ × 18½ in.'
      : 'Upholstered swivel chair with a chrome five-star base. Dimensions estimated.',
  )
  // Keep the seat under the desk but the lumbar pad outside its edge.
  // Roll the casters back a little as the chair turns, independently of
  // the editable transform. The walking collision follows the casters.
  const p = group(root)
  p.userData.keep = true
  root.colliderFrame = p
  const base = high ? 'black' : 'chrome',
    cloth = high ? 0x333337 : 'ivory'
  casterContacts(p)
  cyl(p, 0, 9.1, 0, 1.24, 9, base)
  cyl(p, 0, 13, 0, 0.79, 6, 'chrome')
  for (let i = 0; i < 5; i++) {
    const spoke = group(p, 0, 0, 0, (i * 2 * Math.PI) / 5)
    box(spoke, 0, 4.4, 6, 1.54, 1.03, 12.67, base, 0.31).rotation.x = 0.173
    cyl(spoke, 0, 2.7, 12, 0.39, 1.86, base)
    cyl(spoke, 0, 1.22, 12.44, 0.81, 1.15, base, 16).rotation.z = R
    for (const s of BOTH) {
      cyl(spoke, 0.5 * s, 1.22, 12.44, 1.22, 0.68, 'black', 20).rotation.z = R
      cyl(spoke, 0.854 * s, 1.22, 12.44, 0.7, 0.08, high ? 0x888889 : 'steel', 16).rotation.z = R
      cyl(spoke, 0.903 * s, 1.22, 12.44, 0.48, 0.05, 'black', 16).rotation.z = R
    }
  }
  const turn = group(p)
  motion(turn, 'Swivel', 'rotate', 'y', high ? 0.77 : -0.77, (angle) => {
    p.position.z = -(9.8 * Math.abs(Math.sin(angle)) + 8.66 * (1 - Math.cos(angle)))
  })
  box(turn, 0, 16.09, 0, 10, 1.42, 11, 'black', 0.46)
  cushion(turn, 0, 18.32, 0, high ? 20.875 : 18.4, 3.66, 18.5, cloth, 6)
  rod(turn, [3, 15.7, 1], [7.2, 14.57, 1], 0.2, 'black')
  box(turn, 7.62, 14.6, 1, 1.9, 0.49, 1.52, 'black', 0.19)
  const back = group(turn, 0, 17, -8.66)
  back.rotation.x = -0.11
  if (high) {
    const webbing = mat('black').clone()
    webbing.transparent = true
    webbing.opacity = 0.72
    webbing.depthWrite = false
    box(back, 0, 17.9, 0, 17.45, 31, 0.42, webbing, 0.21)
    for (let j = -11; j <= 11; j++) rod(back, [j * 0.74, 3, 0], [j * 0.74, 29, 0], 0.05, 0x313235)
    for (const s of BOTH) {
      rod(back, [s * 5, 0, 4], [s * 8.75, 4, 0], 0.8, 'black')
      rod(back, [s * 8.75, 4, 0], [s * 8.75, 30, 0], 0.58, 'black')
    }
    box(back, 0, 10, -0.44, 16, 6.45, 2.78, 'black', 1.19)
    cushion(back, 0, 31.6, 0, 18.61, 7.83, 4.44, cloth, 6)
  } else {
    box(back, 0, 9.27, 0, 18.98, 19, 3.03, cloth, 1.46)
    cushion(back, 0, 9.57, 1.72, 17.2, 15.96, 1.77, cloth, 6)
  }
}
function deskStorage() {
  const a = furniture(
    'ALEX drawer unit',
    47.65,
    217.65,
    R,
    'Likely IKEA ALEX · 14⅛ × 22⅞ × 27½ in. Five drawers. Internal clearances estimated.',
  )
  const w = 14.125,
    d = 22.875,
    h = 27.5
  shade(a, 0, 0.045, 0, 19, 31, 0.37)
  for (const s of BOTH) box(a, s * (w / 2 - 0.32), h / 2, 0, 0.64, h, d, 'ash', 0.054)
  for (const y of [0.32, h - 0.32]) box(a, 0, y, 0, w - 1.28, 0.64, d, 'ash', 0.04)
  box(a, 0, 13.75, -11.23, 12.84, 26.22, 0.38, 'ash')
  let top = h - 0.74
  for (let i = 0; i < 5; i++) {
    const height = i < 2 ? 3.89 : 6.08
    const tray = drawer(
      a,
      'Drawer ' + (i + 1),
      0,
      top - height + 0.16,
      10.84,
      12.14,
      height - 1.02,
      20.86,
      15,
      'ivory',
    )
    const face = new T.Shape(),
      y = height - 0.31
    face.moveTo(-6.34, -0.16)
    face.lineTo(6.34, -0.16)
    face.lineTo(6.34, y)
    face.lineTo(3.44, y)
    face.bezierCurveTo(2.91, y, 2.62, y - 0.87, 2.01, y - 0.87)
    face.lineTo(-2.01, y - 0.87)
    face.bezierCurveTo(-2.62, y - 0.87, -2.91, y, -3.44, y)
    face.lineTo(-6.34, y)
    face.closePath()
    mesh(
      tray,
      new T.ExtrudeGeometry(face, {
        depth: 0.55,
        bevelEnabled: true,
        bevelSegments: 1,
        bevelThickness: 0.024,
        bevelSize: 0.029,
        curveSegments: 8,
      }),
      'ash',
    )
    top -= height
  }
  const cubby = furniture(
    'Under-desk cubby',
    50,
    275.8,
    R,
    'Narrow open shelves at the inside edge of the window workstation.',
  )
  storageCase(cubby, 9.8, 21, 18, 0, [10.5], 'black')
  const art = furniture(
    'Metal wall sculpture',
    32.4,
    265.3,
    R,
    'Interlocking brass and bronze trays above the desks.',
  )
  // Satin bronze sits a little duller than the raised brass accents.
  const bronze = mat('brass').clone()
  bronze.name = 'Satin bronze'
  bronze.color.setHex(0x9a795b)
  bronze.metalness = 0.55
  bronze.roughness = 0.42
  // Elliptical trays have distinct shallow domes, metallic rims and standoffs.
  for (const [x, y, r, z, gold] of [
    [-23, 75, 3.42, 0, 1],
    [-20, 72, 4.05, 0.53, 0],
    [-16, 70, 2.92, 1, 1],
    [-12, 76, 5.56, 0.16, 0],
    [-7.1, 74.5, 3.81, 1.5, 1],
    [-3.25, 69, 4.9, 0.16, 0],
    [2.4, 76.5, 6.32, 0, 0],
    [7.7, 73, 3.34, 1.44, 1],
    [13.38, 73.3, 5.78, 0.21, 0],
    [19.2, 79.45, 3.72, 1.2, 1],
  ]) {
    const tint = gold ? 'brass' : bronze
    rod(art, [x, y, -2.4], [x, y, z], 0.14, 'black')
    ball(art, x, y, z, r * 2, r * 2, 0.76, tint)
    mesh(art, new T.TorusGeometry(r - 0.16, 0.16, 6, 28), tint, x, y, z + 0.18)
  }
}
export default function build() {
  entryCabinets()
  rimforsa()
  media()
  sofa()
  for (const w of [false, true]) {
    desk(w)
    chair(w)
  }
  deskStorage()
}
