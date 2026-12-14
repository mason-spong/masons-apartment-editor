import { worktops } from './worktops.js'
import { vanityBar } from './fixtures.js'
// Working kitchen and both baths. Local +Z is the front of each run.
import * as T from 'three'
import { ceilings } from './architecture.js'
import { item, group, box, cyl, ball, rod, motion, shade, mat, batch } from './kit.js'

const half = Math.PI / 2,
  west = -half,
  east = half
const steel = 'steel',
  stainless = 'stainless',
  chrome = 'chrome',
  dark = 'espresso',
  black = 'black',
  white = 'white'
const stone = 'quartz',
  porcelain = 'ceramic',
  glass = 'glass',
  birch = 'ash'
const iron = 0x282829,
  gasket = 0x303033,
  inset = 0x575354,
  enamel = 0xedece6
const kitchen = (name, x, z, yaw = 0, note = '', layer = 'builtins') =>
  item(name, layer, 'Kitchen', x, 0, z, yaw, note)
const appliance = (name, x, z, yaw, note) => kitchen(name, x, z, yaw, note, 'appliances')
const pivot = (target, name, axis, angle) => motion(target, name, 'rotate', axis, angle)
const sides = [-1, 1]
// Preserve small pivots through static batching. Their state belongs to
// the running simulation, independent of the editable cabinet layout.
function actuator(parent, x, y, z) {
  const axis = group(parent, x, y, z)
  axis.userData.keep = true
  return axis
}

// Profiles run up the outside and back down the inside. All radii stay
// positive to avoid collapsed triangles on the axis of revolution.
function turned(parent, x, y, z, profile, finish, elongation = 1) {
  const m = new T.Mesh(
    new T.LatheGeometry(
      profile.map(([r, h]) => new T.Vector2(r, h)),
      40,
    ),
    mat(finish),
  )
  m.position.set(x, y, z)
  m.scale.z = elongation
  parent.add(m)
  return m
}
function faceplate(parent, w, h, r, thickness, finish) {
  const shape = new T.Shape()
  shape.moveTo(-w / 2, -h / 2)
  shape.lineTo(w / 2, -h / 2)
  shape.lineTo(w / 2, h / 2)
  shape.lineTo(-w / 2, h / 2)
  shape.closePath()
  const hole = new T.Path()
  hole.absarc(0, 0, r, 0, Math.PI * 2, true)
  shape.holes.push(hole)
  const m = new T.Mesh(
    new T.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false, curveSegments: 20 }),
    mat(finish),
  )
  parent.add(m)
  return m
}
function standoff(g, x, y, z, reach, finish, r) {
  rod(g, [x, y, z], [x, y, z + reach], r * 0.78, finish)
  if (finish === steel && r === 0.23) rod(g, [x, y, z - 0.015], [x, y, z + 0.088], r * 1.32, finish)
}
function horizontal(g, x, y, z, len = 5, finish = steel, r = 0.23) {
  rod(g, [x - len / 2, y, z + 1.28], [x + len / 2, y, z + 1.28], r, finish)
  for (const s of sides) standoff(g, x + s * len * 0.4, y, z, 1.28, finish, r)
}
function vertical(g, x, y, z, len = 5, finish = steel, r = 0.23) {
  cyl(g, x, y, z + 1.25, r, len, finish, 12)
  for (const s of sides) standoff(g, x, y + s * len * 0.4, z, 1.25, finish, r)
}
function knob(g, x, y, z, r, finish = steel) {
  rod(g, [x, y, z], [x, y, z + 0.22], r, finish === black ? steel : inset)
  for (let j = -3; j <= 3; j++) {
    const a = j * 0.63
    box(
      g,
      x + Math.sin(a) * r * 1.22,
      y + Math.cos(a) * r * 1.22,
      z - 0.035,
      0.06,
      0.22,
      0.09,
      inset,
    ).rotation.z = -a
  }
  rod(g, [x, y, z + 0.2], [x, y, z + 0.84], r * 0.9, finish)
  const dial = actuator(g, x, y, z + 0.86)
  box(dial, 0, r * 0.58, 0, 0.087, r * 0.46, 0.06, finish === black ? enamel : black)
  return dial
}
// Centered over the rectangular footprint. Back panel is at local z=0.
function casework(g, w, h, d, color = dark) {
  for (const s of sides) box(g, s * (w / 2 - 0.34), h / 2, d / 2, 0.68, h, d, color, 0.06)
  for (const y of [0.34, h - 0.34]) box(g, 0, y, d / 2, w - 1.36, 0.68, d, color, 0.05)
  box(g, 0, h / 2, 0.22, w - 1.36, h - 1.36, 0.44, color)
}
function tray(g, w, h, d, name, color = dark, pull = true, travel = d * 0.8) {
  const slide = group(g, 0, 0, d)
  box(slide, 0, h / 2, 0.38, w - 0.16, h - 0.18, 0.76, color, 0.105)
  if (pull) horizontal(slide, 0, h / 2, 0.73)
  const W = w - 2.35,
    H = h - 1.75,
    D = d - 1.5
  box(slide, 0, 1, -D / 2, W, 0.45, D, birch, 0.035)
  for (const s of sides) {
    box(slide, s * (W / 2 - 0.24), 1 + H / 2, -D / 2, 0.48, H, D, birch, 0.05)
    box(slide, s * (W / 2 + 0.13), 1.55, -D / 2, 0.26, 0.8, D - 0.25, steel, 0.05)
  }
  box(slide, 0, 1 + H / 2, -D + 0.22, W - 0.96, H, 0.44, birch, 0.05)
  slide.userData.tray = [W - 0.96, D - 0.44, 1.23, (-D + 0.44) / 2, H - 0.24]
  motion(slide, name, 'slide', 'z', travel)
}
function front(g, w, h, d, name, side, upper = false, limit = 1.57) {
  const hinge = group(g, side * (w / 2 - 0.16), 0, d + 0.37)
  const x = -side * (w / 2 - 0.16)
  box(hinge, x, h / 2, 0, w - 0.17, h - 0.17, 0.76, dark, 0.09)
  vertical(hinge, x - side * (w / 2 - 1.55), upper ? Math.min(4.5, h / 2) : h - 4.5, 0.37)
  for (const y of [2.7, h - 2.7]) {
    box(hinge, -side * 0.87, y, -0.56, 1.55, 1.35, 0.46, steel, 0.05)
    cyl(hinge, -side * 0.37, y, -0.65, 0.24, 1.58, chrome, 10)
    box(hinge, -side * 1.06, y, -0.84, 0.98, 0.64, 0.15, chrome)
  }
  pivot(hinge, name, 'y', side * limit)
}
function cabinet(
  g,
  w,
  h,
  d,
  name,
  { drawer = 0, shelves = 0, upper = false, single = 0, limit = half } = {},
) {
  casework(g, w, h, d)
  for (let i = 1; i <= shelves; i++)
    box(g, 0, ((h - drawer) * i) / (shelves + 1), d / 2, w - 1.38, 0.62, d - 1.2, birch, 0.05)
  if (drawer) {
    tray(group(g, 0, h - drawer, 0), w, drawer, d, name + ' drawer')
    box(g, 0, h - drawer, d / 2, w - 1.36, 0.4, d - 0.2, dark)
  }
  if (single) front(g, w, h - drawer, d, name + ' door', single, upper, limit)
  else
    for (const s of sides)
      front(
        group(g, (s * w) / 4, 0, 0),
        w / 2,
        h - drawer,
        d,
        name + (s < 0 ? ' left' : ' right'),
        s,
        upper,
        limit,
      )
}
function base(g, w, d = 23.25) {
  box(g, 0, 2, d / 2 - 1, w - 0.32, 4, d - 2, 0x372c26)
  shade(g, 0, 0.051, d / 2, w + 5, d + 6, 0.42)
  return group(g, 0, 4, 0)
}
function outlet(g, x, y, z) {
  box(g, x, y, z, 2.8, 4.5, 0.24, white, 0.1)
  for (const dy of [-0.92, 0.92]) {
    box(g, x, y + dy, z + 0.17, 1.32, 1.49, 0.2, enamel, 0.09)
    for (const s of sides) box(g, x + s * 0.26, y + dy + 0.12, z + 0.28, 0.08, 0.42, 0.025, inset)
    box(g, x, y + dy - 0.33, z + 0.28, 0.17, 0.16, 0.025, inset)
  }
}
// Extruded profiles default to one texture repeat per inch. Match the 24"
// quartz texture projection used by adjacent rectangular countertop runs.
function quartzProfile(shape, depth) {
  const geometry = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 20 })
  const uv = geometry.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 24, uv.getY(i) / 24)
  return new T.Mesh(geometry, mat(stone))
}
// Open countertop with actual oval cutout and recessed bowl.
function sinkTop(g, w, d, y, x, z, projecting = false) {
  const edge = new T.Shape()
  edge.moveTo(-w / 2, 0)
  edge.lineTo(w / 2, 0)
  edge.lineTo(w / 2, -d)
  if (projecting) {
    // Project the leading edge beyond the shallow drawer fronts as seen at 1:34.
    const alpha = Math.asin((d - z) / 8.65)
    edge.absellipse(x, -z, 11.4, 8.65, -alpha, -Math.PI + alpha, true)
  }
  edge.lineTo(-w / 2, -d)
  edge.closePath()
  const hole = new T.Path()
  hole.absellipse(x, -z, projecting ? 10.5 : 8.25, projecting ? 7.65 : 6.3, 0, 2 * Math.PI, false)
  edge.holes.push(hole)
  const top = quartzProfile(edge, 1.1)
  top.rotation.x = -half
  top.position.y = y - 1.1
  g.add(top)
  const profile = [
    [0.01, -6],
    [2, -5.94],
    [4.8, -5.4],
    [6.6, -4.5],
    [7.7, -2.8],
    [8.15, -0.35],
    [8.3, 0.06],
    [8.6, 0.08],
    [8.65, -0.06],
    [8.36, -2.8],
    [7, -4.97],
    [5, -5.95],
    [1, -6.55],
    [0.01, -6.55],
  ]
  const b = new T.Mesh(
    new T.LatheGeometry(
      profile.reverse().map(([r, h]) => new T.Vector2(r, h)),
      40,
    ),
    mat(porcelain),
  )
  b.position.set(x, y + (projecting ? 0.27 : 0), z)
  b.scale.x = projecting ? 1.32 : 1
  b.scale.z = (projecting ? 8.15 : 6.3) / 8.25
  g.add(b)
  cyl(g, x, b.position.y - 5.9, z, 0.87, 0.2, chrome)
  cyl(g, x, b.position.y - 5.76, z, 0.63, 0.14, steel)
  // The collar clears the raised lip of both bowls. Keep the aerator
  // over the original impact point by extending the horizontal arm.
  const stem = 3.2
  cyl(g, x, y + 0.14, stem, 1.29, 0.27, steel)
  cyl(g, x, y + 2.35, stem, 1, 4.7, chrome)
  cyl(g, x, y + 3.16, 8.14, 0.57, 0.35, steel)
  cyl(g, x, y + 2.98, 8.14, 0.42, 0.08, inset)
  cyl(g, x, y + 4.7, stem, 0.92, 0.12, inset)
  box(g, x, y + 3.8, 5.9, 1.75, 1.2, 6, chrome, 0.27)
  g.lever = actuator(g, x, y + 5.1, stem)
  box(g.lever, 0, 0, 1, 1.28, 0.42, 3.7, chrome, 0.18).rotation.x = -0.15
  cyl(g, x, y - 10.5, z, 0.79, 8.4, chrome)
  for (const yy of [-7.4, -14.15]) cyl(g, x, y + yy, z, 1.04, 0.66, steel)
  // Continuous trap bend below the basin, including the turn into the wall.
  const curve = new T.CatmullRomCurve3(
    [
      [z, -14.5],
      [z - 0.24, -16.5],
      [z - 2.4, -17.6],
      [z - 4.5, -16.6],
      [z - 5.3, -14.4],
      [z - 6.5, -13.5],
      [0.4, -13.5],
    ].map(([pz, py]) => new T.Vector3(x, y + py, pz)),
  )
  g.add(new T.Mesh(new T.TubeGeometry(curve, 22, 0.79, 10, false), mat(chrome)))
  rod(g, [x, y - 13.5, 0.6], [x, y - 13.5, 0.96], 1.58, steel)
  for (const s of sides) {
    const xx = x + 4 * s
    rod(g, [xx, y - 12, 0.54], [xx, y - 12, 2.85], 0.41, chrome)
    rod(g, [xx, y - 12, 0.63], [xx, y - 12, 0.89], 1.06, steel)
    rod(g, [xx, y - 12, 2.1], [x + s, y - 0.7, 3.4], 0.19, steel)
  }
}

function kitchenMillwork() {
  const run = kitchen(
    'Sink & worktop',
    51,
    0,
    0,
    'Estimated 36″ work height. Sink centered beneath the wide window.',
  )
  box(run, 0, 37.12, 0.4, 102, 2.24, 0.7, stone, 0.09)
  shade(run, -6, 26.6, 14.5, 26, 16, 0.24)
  box(run, -6, 26.33, 14.5, 26.55, 0.42, 16.6, steel, 0.18)
  for (const s of sides) {
    box(run, -6 + s * 13.13, 30.4, 14.5, 0.28, 8.5, 16.5, steel, 0.09)
    box(run, -6, 30.4, 14.5 + s * 8.13, 26, 0.28 + 8.2, 0.28, steel, 0.09)
  }
  cyl(run, -6, 26.58, 14.5, 1.9, 0.16, chrome)
  cyl(run, -6, 26.68, 14.5, 1.5, 0.07, inset)
  cyl(run, -6, 26.73, 14.5, 1.26, 0.08, steel)
  for (let j = 0; j < 10; j++) {
    const a = (j * Math.PI) / 5
    box(
      run,
      -6 + Math.sin(a) * 0.86,
      26.78,
      14.5 + Math.cos(a) * 0.86,
      0.15,
      0.03,
      0.52,
      iron,
    ).rotation.y = a
  }
  cyl(run, -6, 18.4, 14.5, 1, 15.8, steel)
  rod(run, [-6, 11, 14.5], [-6, 11, 1], 1, steel)
  cyl(run, -6, 36.35, 3.7, 1.35, 0.74, chrome)
  cyl(run, -6, 40, 3.7, 0.79, 8, chrome)
  const arch = new T.CatmullRomCurve3(
    Array.from({ length: 13 }, (_, i) => {
      const a = (Math.PI * i) / 12
      return new T.Vector3(-6, 44 + 4.4 * Math.sin(a), 8.1 - 4.4 * Math.cos(a))
    }),
  )
  run.add(new T.Mesh(new T.TubeGeometry(arch, 24, 0.52, 12, false), mat(chrome)))
  turned(
    run,
    -6,
    41.2,
    12.5,
    [
      [0.9, 0],
      [0.94, 0.15],
      [0.93, 0.54],
      [0.68, 2.73],
      [0.56, 2.88],
    ],
    chrome,
  )
  cyl(run, -6, 41.23, 12.5, 0.79, 0.14, inset)
  cyl(run, -6, 43.86, 12.5, 0.71, 0.14, inset)
  rod(run, [-6, 39, 3.7], [-3.9, 39, 3.7], 0.48, steel)
  run.lever = actuator(run, -3.9, 39, 3.7)
  cyl(run.lever, 0, 1.6, 0, 0.29, 3.7, chrome)
  // Sink case has no top panel so bowl clears the doors and sides.
  const sink = kitchen(
    'Sink base',
    45,
    0,
    0,
    'Under-sink plumbing and internal clearances are schematic.',
  )
  const low = base(sink, 36)
  for (const s of sides) {
    box(low, s * 17.65, 15.25, 11.63, 0.7, 30.5, 23.25, dark, 0.06)
    front(group(low, 9 * s, 0, 0), 18, 24, 23.25, 'Sink ' + (s < 0 ? 'left' : 'right'), s)
  }
  box(low, 0, 0.34, 11.63, 34.6, 0.68, 23.25, dark)
  box(low, 0, 27.25, 23.63, 35.8, 6.32, 0.76, dark, 0.08)
  box(low, 0, 15.25, 0.32, 34.6, 30.5, 0.6, dark)
  const mix = kitchen('Mixer base', 94.6, 0)
  cabinet(base(mix, 14.8), 14.8, 30.5, 23.25, 'Mixer', { drawer: 6.6, single: 1, shelves: 1 })
  const shelf = kitchen(
    'Window cabinet & shelf',
    83.5,
    0,
    0,
    'Wall shelf and cabinet depths are approximate.',
  )
  cabinet(group(shelf, 0, 57, 0), 30, 30, 12, 'Upper', { upper: true, shelves: 2 })
  box(shelf, 0, 51, 4.75, 30, 1.65, 9.5, dark, 0.12)
  box(shelf, 0, 46, 0.76, 17, 1.27, 1.25, steel, 0.16)
  outlet(shelf, 12.2, 44.25, 0.2)
  const corner = kitchen('Corner return', 0, 0, east)
  box(corner, -12.5, 17.25, 13.18, 25, 34.5, 26.36, dark)
  box(corner, -33, 37.4, 0.4, 15, 2.82, 0.72, stone, 0.09)
  cabinet(base(group(corner, -32.75, 0, 0), 15.5), 15.5, 30.5, 23.25, 'Prep', {
    drawer: 6.5,
    single: -1,
    shelves: 1,
    limit: 1.42,
  })
  const coffee = kitchen('Coffee station', 0, 94.25, east)
  box(coffee, 0, 37.4, 0.4, 47.5, 2.82, 0.72, stone, 0.09)
  cabinet(base(group(coffee, 16.25, 0, 0), 15), 15, 30.5, 23.25, 'Coffee', {
    drawer: 6.5,
    single: 1,
    shelves: 1,
  })
  box(coffee, -7.5, 17.25, 12, 32.5, 34.5, 24, dark)
  outlet(coffee, 9, 44, 0.2)
  for (const [z, w, name] of [
    [22.25, 36.5, 'Corner cupboard'],
    [55.5, 30, 'Hood cupboard'],
    [93, 45, 'Coffee cupboard'],
  ]) {
    const h = z === 55.5 ? 18 : 30
    const upper = kitchen(name, 0, z, east)
    cabinet(group(upper, 0, h === 18 ? 70 : 54, 0), w, h, 12, name, {
      upper: true,
      shelves: h === 18 ? 1 : 2,
      limit: 1.44,
    })
  }
  worktops(run, corner, coffee, peninsula())
}

function peninsula() {
  const g = kitchen(
    'Breakfast bar',
    59.25,
    107,
    0,
    '42⅛″ deep. Length, support offset and 36″ height estimated.',
  )
  for (const z of [-16, 16]) box(g, -3, 33.5, z, 61, 2, 1.55, steel, 0.1)
  box(g, 26.5, 33.5, 0, 1.6, 2, 30.45, steel, 0.1)
  cyl(g, 0, 16.25, 0, 1.7, 32.5, steel, 28)
  for (const y of [0.36, 32.16]) cyl(g, 0, y, 0, 5.25, 0.7, steel, 32)
  box(g, 0, 33.6, 0, 15, 1.84, 34, steel, 0.08)
  shade(g, 0, 0.05, 0, 18, 18, 0.25)
  for (const s of sides)
    for (const i of sides) {
      const chair = item(
        'Bar stool ' + (s === 1 ? 'south ' : 'north ') + (i === 1 ? '2' : '1'),
        'furniture',
        'Kitchen',
        59.5 + 12.35 * i,
        0,
        107 + s * 21.5,
        s === 1 ? Math.PI : 0,
      )
      for (const a of sides) {
        for (const b of sides) box(chair, 9.1 * a, 11, 6.5 * b, 0.78, 22, 0.78, 'brass', 0.095)
        for (const y of [0.4, 21.65]) {
          box(chair, 9.1 * a, y, 0, 0.77, 0.77, 12.26, 'brass', 0.08)
          box(chair, 0, y, 6.5 * a, 17.5, 0.77, 0.77, 'brass', 0.08)
        }
      }
      box(chair, 0, 7, 6.5, 17.6, 0.85, 0.85, 'brass', 0.1)
      box(chair, 0, 22.34, 0, 19.3, 1, 14.4, black, 0.42)
      box(chair, 0, 23.52, 0, 19.85, 2.84, 14.8, 'slate', 0.95)
      shade(chair, 0, 0.055, 0, 25, 19, 0.36)
    }
  return g
}

// The aperture stays open through the entire thickness of the door.
// Two separate faces give the seal and screen real parallax as it swings.
function glazing(door, micro) {
  const [x,y,w,h,front,back] = micro
    ? [11.35, .05, 20.58, 12, .71, -.59]
    : [0, 10.87, 24.18, 15.1, 1.23, -.82]
  const depth = front - back, mid = (front + back) / 2
  for (const sign of sides) {
    box(door, x + sign * (w / 2 - .34), y, mid, .71, h, depth, black, .065)
    box(door, x, y + sign * (h / 2 - .31), mid, w - 1.36, .65, depth, black, .06)
  }
  for (const outer of [false, true]) {
    const material = new T.MeshStandardMaterial({
      name: 'Appliance glass',
      color: outer ? 0x1c242a : 0x090e11,
      roughness: outer ? .095 : .21,
      metalness: .12, transparent: true, depthWrite: false,
      side: T.DoubleSide, opacity: outer ? .23 : micro ? .43 : .32,
    })
    material.forceSinglePass = true
    material.defines = { USE_UV: 1, ROOM_GLOSS: 1, DOOR_GLASS: 1 }
    if (!outer && micro) material.defines.SAFETY_MESH = 1
    const pane = new T.Mesh(new T.PlaneGeometry(w - 1.28, h - 1.16), material)
    pane.position.set(x, y, outer ? front : back)
    pane.renderOrder = outer ? 4 : 3
    door.add(pane)
  }
}

// Only surfaces inside the metal liner receive the bulb's light.
function interior(root, micro) {
  const bulb = micro ? [8.54, 65.55, 9.1] : [10, 26.3, 1.15]
  const lamp = new T.Vector4()
  root.lamp = { bulb, lamp }
  function finish(name, color, strength, metalness) {
    const material = new T.MeshStandardMaterial({
      name, color, metalness, roughness: metalness > .4 ? .28 : .48,
      emissive: 0xffb76a, emissiveIntensity: strength,
    })
    material.cavityLamp = lamp
    material.defines = { CAVITY: 1 }
    return material
  }
  const enamel = finish('Cavity enamel', micro ? 0xabb2b4 : 0x242930, micro ? .86 : .32, .16)
  const wire = finish('Rack wire', 0xb6b8ba, .84, .64)
  const diffuser = finish('Cavity bulb', 0xffe8be, 4, .06)
  if (micro) {
    box(root,-2.64,61.76,.55,23.31,15.1,.19,enamel)
    for (const s of sides) {
      box(root,-2.64+s*11.52,61.76,7.28,.22,15.17,13.48,enamel)
      box(root,-2.64,61.76+s*7.37,7.28,23.17,.24,13.48,enamel)
    }
    box(root,...bulb,.38,2.12,3.18,diffuser,.17)
    for(let i=-4;i<=4;i++) {
      box(root,8.64,65.55+i*.21,9.1,.06,.061,3.21,wire)
      for(const s of sides) box(root,-3+i*.69,62.3+s*3.1,.67,.26,1.91,.045,0x3c4246,.02)
    }
    const plate = actuator(root,-2.8,54.92,7.25)
    root.platter = plate
    cyl(root,-2.8,54.69,7.25,1.15,.27,wire,24)
    const frost = finish('Frosted turntable', 0xbacace, .72, .14)
    cyl(plate,0,0,0,6.11,.24,frost,64)
    for (const radius of [5.7,6.02]) {
      const rim = new T.Mesh(new T.TorusGeometry(radius,.078,8,64),wire)
      rim.rotation.x = Math.PI/2
      rim.position.y = .145
      plate.add(rim)
    }
    // A small registration mark in the rim makes the rotation legible.
    for(let i=0;i<3;i++) box(plate,i*.18,.129,5.42,.082,.025,.31,0x626966)
  } else {
    box(root,0,18.38,.59,28.33,22.34,.28,enamel)
    for (const s of sides) {
      box(root,s*14.06,18.38,12,.24,22.33,23.11,enamel)
      box(root,0,18.38+s*11,12,28.26,.22,23.11,enamel)
    }
    ball(root,...bulb,3.1,2.4,1.29,diffuser)
    for(let i=0;i<2;i++) {
      const ring = new T.Mesh(new T.TorusGeometry(4.7+i*.46,.12,8,48),wire)
      ring.position.set(0,18.56,.91)
      root.add(ring)
    }
    for(let i=0;i<11;i++) {
      const a = i*2*Math.PI/11
      box(root,Math.cos(a)*3.32,18.56+Math.sin(a)*3.32,.78,2.26,.54,.09,black,.04).rotation.z=a+.41
    }
  }
  return wire
}

function cooking() {
  const g = appliance(
    'Gas range',
    0,
    55.5,
    east,
    '30″ freestanding gas range. Model and interior dimensions inferred.',
  )
  shade(g, 0, 0.053, 13, 38, 33, 0.4)
  casework(g, 29.84, 35, 24, iron)
  tray(group(g, 0, 0.4, 0), 29.7, 5.72, 24, 'Storage drawer', stainless, false, 15)
  box(g, 0, 7, 12, 29, 0.6, 23, black)
  box(g, 0, 6.62, 23.29, 28.45, 1, 0.76, black)
  const rack = interior(g, false)
  for (const y of [13, 22]) {
    const shelf = group(g, 0, y, 11.6)
    for (const s of sides) {
      box(g, s * 13.62, y - 0.46, 11.6, 1.14, 0.51, 19, iron, 0.1)
      rod(shelf, [-13.37, 0, 9.4 * s], [13.37, 0, 9.4 * s], 0.2, rack)
      rod(shelf, [s * 13.37, 0, -9.4], [s * 13.37, 0, 9.4], 0.2, rack)
    }
    for (let x = -12; x <= 12; x += 1.5) rod(shelf, [x, 0.04, -9.4], [x, 0.04, 9.4], 0.095, rack)
    motion(shelf, y > 17 ? 'Upper oven shelf' : 'Lower oven shelf', 'slide', 'z', 12.5)
  }
  const oven = group(g, 0, 7.32, 24.58)
  for (const s of sides) {
    box(oven, s * 13.45, 10.87, 0.16, 2.74, 21.76, 2.04, stainless, 0.11)
    box(oven, 0, 10.87 + s * 9.17, 0.16, 24.16, 3.41, 2.04, stainless, 0.12)
  }
  glazing(oven, false)
  for (const s of sides) {
    box(oven, s * 11.98, 10.87, -1.01, 0.48, 17.75, 0.42, gasket, 0.13)
    box(oven, 0, 10.87 + s * 8.8, -1.01, 24.1, 0.48, 0.42, gasket, 0.13)
    for (let j = 0; j < 3; j++) box(oven, s * (2.34 + j * 4.3), 21.1, 1.22, 3.99, 0.39, 0.1, iron, 0.04)
  }
  horizontal(oven, 0, 19.66, 1.2, 26, chrome, 0.58)
  pivot(oven, 'Oven door', 'x', half)
  box(g, 0, 32.12, 24.8, 29.8, 5.52, 2.47, stainless, 0.32)
  g.dials = [-11.5, -7, 7, 11.5].map((x) => knob(g, x, 32.22, 26.1, 1.22, black))
  box(g, 0, 35.25, 13, 29.94, 0.73, 26, black, 0.17)
  box(g, 0, 40.65, 2.7, 29.92, 11.18, 5.26, stainless, 0.67)
  box(g, 0, 41.8, 5.4, 13.5, 5, 0.58, black, 0.28)
  box(g, 0, 42.64, 5.72, 5.2, 1.85, 0.06, 0x1c302a)
  for (const x of [-4.53, 4.53])
    for (let i = -1; i <= 1; i++) box(g, x, 41.9 + i, 5.74, 2, 0.43, 0.1, inset, 0.03)
  for (const x of [-7.3, 7.3])
    for (const z of [10.8, 20.86]) {
      cyl(g, x, 35.8, z, 2.56, 0.51, steel)
      cyl(g, x, 36.18, z, 2.27, 0.36, iron)
      for (let j = 0; j < 6; j++) {
        const a = (Math.PI * j) / 3
        box(
          g,
          x + Math.sin(a) * 3.2,
          36.8,
          z + Math.cos(a) * 3.2,
          0.41,
          0.76,
          3.82,
          iron,
          0.11,
        ).rotation.y = a
      }
    }
  for (const x of [-14, 14]) box(g, x, 36.35, 15.6, 0.5, 1.43, 20, iron, 0.13)
  for (const x of [-7.3, 7.3]) {
    box(g, x - Math.sign(x) * 5.53, 36.35, 15.6, 0.41, 1.43, 20, iron, 0.11)
    for (const z of [5.85, 15.95, 25.36])
      box(g, x + Math.sign(x) * 0.55, 36.35, z, 12.5, 1.43, 0.5, iron, 0.14)
  }
  const m = appliance(
    'Over-range microwave',
    0,
    55.5,
    east,
    'Estimated 29⅞″ wide using a GE over-range envelope.',
  )
  casework(group(m, 0, 53.55, 0), 29.88, 16.41, 14, steel)
  interior(m, true)
  box(m, 11.95, 61.76, 7.55, 5.53, 16.33, 15.05, black, 0.11)
  box(m, 11.94, 66.94, 15.13, 4.3, 1.47, 0.17, 0x162823)
  for (let j = 0; j < 7; j++)
    for (const x of [-1.21, 0, 1.21])
      box(m, x + 11.96, 57.4 + 1.1 * j, 15.15, 0.86, 0.56, 0.11, inset, 0.07)
  const door = group(m, -14.79, 61.76, 14.76)
  box(door, .535, 0, 0, 1.07, 16.18, 1.28, stainless, .09)
  box(door, 22.755, 0, 0, 2.25, 16.18, 1.28, stainless, .09)
  box(door, 11.35, 7.06, 0, 20.58, 2.06, 1.28, stainless, .09)
  box(door, 11.35, -7.01, 0, 20.58, 2.16, 1.28, stainless, .09)
  glazing(door, true)
  vertical(door, 22.34, 0, 0.66, 13.44, chrome, 0.5)
  for (const s of sides) {
    box(m, s * 6.8, 53.46, 7, 10.74, 0.18, 8.75, inset, 0.08)
    for (let j = -5; j <= 5; j++) box(m, s * 6.8 + j * 0.87, 53.34, 7, 0.13, 0.12, 8.41, steel)
  }
  box(m, 0, 53.41, 12.66, 9, 0.23, 1.76, enamel, 0.11)
  pivot(door, 'Microwave door', 'y', -half)
}
function dishwasher() {
  const g = appliance('Dishwasher', 75, 0, 0, 'Nominal 24″ opening. Rack clearances estimated.')
  casework(g, 23.84, 34.39, 22.8, steel)
  box(g, 0, 2, 22, 23.6, 4, 2, iron, 0.15)
  for (const y of [7.75, 21.6]) {
    const rack = group(g)
    motion(rack, y > 10 ? 'Upper rack' : 'Lower rack', 'slide', 'z', 16)
    for (let z = 1; z <= 21; z += 2) box(rack, 0, y, z, 21.6, 0.3, 0.29, enamel)
    for (let x = -10; x <= 10; x += 2) box(rack, x, y, 10.75, 0.28, 0.29, 20.33, enamel)
    for (const s of sides) {
      for (const dy of [0.42, 4.93]) box(rack, s * 10.74, y + dy, 10.75, 0.27, 0.28, 20.1, enamel)
      for (let z = 1; z <= 21; z += 2) box(rack, s * 10.74, y + 2.5, z, 0.24, 4.98, 0.25, enamel)
      for (const z of [3.4, 17.8])
        rod(rack, [s * 10.49, y + 0.74, z], [s * 11.07, y + 0.74, z], 0.78, inset)
      box(g, s * 11.04, y - 0.16, 11.3, 0.42, 0.31, 21.45, steel)
      box(rack, 0, y + 4.93, 10.75 + s * 9.91, 21.7, 0.34, 0.35, enamel)
    }
    for (let x = -10; x <= 10; x += 2) {
      box(rack, x, y + 2.54, 20.65, 0.26, 5, 0.26, enamel)
      for (const z of [6, 14]) box(rack, x, y + 2.54, z, 0.27, 5, 0.27, enamel).rotation.x = 0.12
    }
  }
  cyl(g, 0, 1.07, 10.8, 3.63, 0.75, inset)
  cyl(g, 0, 1.64, 10.8, 2.32, 0.6, steel)
  box(g, 0, 2.48, 10.8, 18.53, 0.96, 1.7, enamel, 0.34).rotation.y = 0.42
  const d = group(g, 0, 4.4, 23.44)
  box(d, 0, 14.9, 0.2, 23.72, 29.91, 1.76, stainless, 0.24)
  box(d, 0, 27.23, 1.08, 23.23, 3.24, 0.12, black, 0.08)
  box(d, 0, 15, -0.65, 21.84, 27.1, 0.47, 0x9b9b9a, 0.24)
  box(d, 3, 18, -1.12, 7, 4, 0.7, inset, 0.13)
  box(d, 4.38, 18, -1.54, 3.62, 3.28, 0.26, 0x757b81, 0.1)
  rod(d, [1.25, 18, -1.45], [1.25, 18, -1.65], 1.12, 0x80868a)
  box(d, 1.25, 18, -1.7, 0.36, 1.64, 0.17, gasket, 0.07)
  horizontal(d, 0, 23.82, 1.12, 19.88, steel, 0.45)
  for (let i = 0; i < 6; i++) box(d, 1 + i * 1.7, 27.3, 1.17, 1.06, 0.68, 0.12, inset, 0.05)
  pivot(d, 'Dishwasher door', 'x', half)
}
function refrigerator() {
  const g = appliance(
    'Top-freezer refrigerator',
    153.1,
    99,
    west,
    'GE top-freezer style. Approx. 29½ × 32⅛ × 66⅝ inches. Verify model plate.',
  )
  shade(g, 0, 0.05, 15, 36, 36, 0.49)
  casework(g, 29.5, 66.625, 28.62, steel)
  box(g, 0, 47, 14.33, 28.14, 2, 28.55, white)
  for (const s of sides) {
    box(g, s * 13.99, 33.23, 14.12, 0.19, 65.03, 26.9, white)
    for (const y of [13, 23, 33, 55.45]) box(g, s * 13.58, y - 0.43, 12, 0.74, 0.56, 22.2, enamel, 0.09)
  }
  box(g, 0, 60.45, 1.66, 15, 5.25, 1.69, enamel, 0.62)
  for (let i = -6; i <= 6; i++) box(g, i * 0.89, 60.5, 2.53, 0.29, 2.13, 0.12, inset, 0.05)
  box(g, 0, 2.21, 12, 27.33, 1.18, 22.95, white, 0.26)
  box(g, 0, 43.37, 4.84, 5.35, 4.95, 8.21, enamel, 0.68)
  rod(g, [0, 43.2, 8.88], [0, 43.2, 9.51], 1.22, steel)
  box(g, 0, 33.33, 0.72, 28.08, 65.23, 0.33, white)
  for (const y of [13, 23, 33, 55.45]) {
    box(g, 0, y, 12, 28, 0.31, 22, glass, 0.06)
    box(g, 0, y, 23.36, 28, 0.68, 0.61, white, 0.12)
  }
  for (const side of sides) {
    const drawer = group(g, side * 5.55 - 2.46, 7.57, 11.85)
    box(drawer, 0, -4.47, 0, 10.95, 0.48, 21.6, enamel, 0.15)
    for (const s of sides) {
      box(drawer, s * 5.26, 0, 0, 0.39, 9.43, 21.53, enamel, 0.14)
      box(drawer, 0, 0, s * 10.56, 10.36, 9.43, 0.38, enamel, 0.14)
    }
    box(drawer, 0, 4.41, 11.05, 10.68, 0.59, 0.74, white, 0.12)
    motion(drawer, side < 0 ? 'Left crisper' : 'Right crisper', 'slide', 'z', 16)
  }
  for (const [y, h, title] of [
    [23.63, 45.31, 'Refrigerator'],
    [56.98, 18.93, 'Freezer'],
  ]) {
    const door = group(g, 14.52, y, 30.06)
    box(door, -14.52, 0, -1.09, 29.21, h, 0.57, gasket, 0.13)
    box(door, -14.52, 0, 0.26, 29.48, h, 2.27, stainless, 0.49)
    vertical(door, -27.29, h > 20 ? 10.8 : -0.13, 1.39, h > 20 ? 20 : 15, black, 0.58)
    for (let i = 0; i < (h > 20 ? 3 : 1); i++) {
      const py = -h / 2 + 4 + i * 14
      box(door, -14.52, py, -3.55, 25.3, 0.45, 4.71, white, 0.18)
      for (const s of sides)
        box(door, -14.52 + s * 12.44, py + 1.54, -3.51, 0.4, 3.12, 4.56, white, 0.09)
      box(door, -14.52, py + 1.63, -5.82, 25.28, 3.31, 0.41, enamel, 0.14)
    }
    pivot(door, title + ' door', 'y', 1.585)
    if (h < 20) rod(door, [-3.1, 6.62, 1.4], [-3.1, 6.62, 1.57], 0.9, chrome)
  }
}
function laundry() {
  const frame = kitchen(
    'Laundry recess',
    0,
    0,
    0,
    'Vent, end panels and upper trim.',
    'shell',
  )
  for (const z of [42, 82]) box(frame, 141.5, 49.25, z, 35, 98.5, 4, 0xe1dcd0)
  box(frame, 141.5, 89.3, 79.5, 35, 18.4, 71, 0xe1dcd0)
  box(frame, 123.91, 89.1, 62, 0.37, 10.7, 20, white, 0.15)
  box(frame, 123.61, 89.1, 62, 0.3, 8.89, 18, inset)
  for (let j = -8; j <= 8; j++) box(frame, 123.36, 89.1, 62 + j, 0.3, 8.97, 0.26, white)
  const door = kitchen(
    'Louvered laundry door',
    124.34,
    62,
    west,
    'Folding pair. Open before using dryer.',
    'shell',
  )
  for (const s of sides) box(door, s * 18.65, 40, 0, 1.6, 80, 2, white, 0.13)
  box(door, 0, 80.84, 0, 38.9, 1.7, 2, white, 0.12)
  const halfWidth = 17.34
  const axis = group(door, halfWidth, 0, 0),
    end = group(axis, -halfWidth, 0, 0)
  end.userData.keep = true
  for (const section of [axis, end]) {
    for (const dx of [1, halfWidth - 1]) box(section, -dx, 40, 0, 1.9, 79, 1.32, white, 0.08)
    for (const y of [2, 40, 78]) box(section, -halfWidth / 2, y, 0, 13.7, 3, 1.32, white, 0.1)
    for (let j = 0; j < 22; j++)
      for (const y of [4.38, 42.3])
        box(section, -halfWidth / 2, y + j * 1.58, 0, 13.62, 1.91, 0.28, enamel).rotation.x = 0.5
  }
  ball(end, -1, 40, 1.33, 1.37, 1.37, 1.7, steel)
  batch(end)
  motion(axis, 'Fold panels', 'rotate', 'y', 1.5, (a) => {
    end.rotation.y = -2 * a
  })
  const pantry = kitchen('Tall pantry', 158.7, 21, west)
  base(pantry, 36, 24)
  for (const [y, h, n] of [
    [4, 37, 'Lower'],
    [41, 43, 'Upper'],
  ]) {
    cabinet(group(pantry, 0, y, 0), 36, h, 24, n, { shelves: 2, upper: y > 4, limit: 1.45 })
  }
  const g = appliance(
    'Laundry center',
    157,
    60.85,
    west,
    'GE Spacemaker reference. 26.8″ wide × 30.85″ deep × 75.5″ high. Model unconfirmed.',
  )
  shade(g, 0, 0.05, 15, 32, 36, 0.44)
  // Open cavities keep sightlines through the washer lid and the dryer
  // door at oblique angles. Their inner surfaces come from revolved profiles.
  const washer = group(g, 0, 0, 0)
  for (const s of sides) box(washer, s * 13.06, 15.9, 15, 0.68, 31.8, 29.8, white, 0.19)
  box(washer, 0, 15.9, 29.58, 26.8, 31.8, 0.84, white, 0.27)
  box(g, 0, 53.42, 4.75, 26.8, 43.96, 9.5, white, 0.24)
  box(washer, 0, 32.2, 4.61, 26.8, 1.1, 9.22, enamel, 0.21)
  const deck = faceplate(washer, 26.8, 20.78, 9.48, 1.1, enamel)
  deck.rotation.x = -half
  deck.position.set(0, 31.65, 19.61)
  turned(
    washer,
    0,
    0,
    19.61,
    [
      [10.15, 31.7],
      [10.11, 32.75],
      [9.96, 32.97],
      [9.24, 33],
      [9.01, 32.78],
      [8.96, 31.2],
    ],
    white,
  )
  turned(
    washer,
    0,
    0,
    19.61,
    [
      [9.43, 31.6],
      [9.38, 12.5],
      [8.57, 11],
      [0.1, 10.9],
    ],
    inset,
  )
  for (let j = 0; j < 5; j++)
    turned(
      washer,
      0,
      13 + 3.6 * j,
      19.61,
      [
        [9.45, 0.56],
        [9.25, 0.33],
        [9.25, 0.1],
        [9.42, 0],
      ],
      steel,
    )
  turned(
    washer,
    0,
    0,
    19.61,
    [
      [5.08, 10.72],
      [4.95, 12.17],
      [2.84, 13.9],
      [2.27, 25.8],
      [2.36, 26.74],
      [2.1, 27.08],
      [0.02, 27.1],
    ],
    white,
  )
  const lid = group(g, 0, 33.15, 9.58)
  box(lid, 0, 0.49, 9.75, 23.66, 0.94, 19.75, white, 0.35)
  box(lid, 0, 0.59, 18.76, 6.5, 0.99, 1.25, enamel, 0.23)
  box(lid, 0, -0.11, 9.75, 20.2, 0.33, 16.23, enamel, 0.16)
  pivot(lid, 'Washer lid', 'x', -0.665)
  box(g, 0, 48.9, 18.74, 26.8, 5.32, 18.81, enamel, 0.27)
  for (const x of [-10, -2.4, 0.74, 9.3]) knob(g, x, 49.05, 28.16, Math.abs(x) > 8 ? 1.41 : 0.97, white)
  for (const x of [-7.12, 3.3, 6.04]) rod(g, [x, 48.3, 28.1], [x, 48.3, 28.24], 0.21, inset)
  for (const s of sides) box(g, s * 13.04, 63.45, 18.32, 0.72, 23.98, 17.79, white, 0.17)
  box(g, 0, 75.14, 18.31, 26.75, 0.72, 17.78, white, 0.16)
  const fascia = faceplate(g, 26.8, 24, 10.56, 1, white)
  fascia.position.set(0, 63.5, 27.16)
  const drum = group(g, 0, 63.5, 9.58)
  drum.rotation.x = half
  turned(
    drum,
    0,
    0,
    0,
    [
      [10.73, 18.62],
      [10.44, 18.78],
      [10.21, 18.55],
      [10.21, 17.58],
      [10.84, 17.1],
      [10.91, 1.48],
      [10.53, 0.54],
      [0.02, 0.53],
    ],
    steel,
  )
  cyl(drum, 0, 0.65, 0, 7.72, 0.17, inset, 40)
  for (let j = -8; j <= 8; j++)
    box(drum, j * 0.83, 0.82, 0, 0.22, 0.14, 2 * Math.sqrt(56 - j * j * 0.69), steel)
  cyl(drum, 0, 1, 0, 1.53, 0.56, chrome)
  for (let j = 0; j < 3; j++) {
    const vane = group(drum, 0, 0, 0, (j * Math.PI * 2) / 3)
    box(vane, 0, 9.3, 10.1, 1.16, 14.21, 1.64, inset, 0.42)
  }
  const dryer = group(g, 11.75, 63, 29.64)
  box(dryer, -11.75, 0, 0, 23.63, 23.7, 1.8, white, 0.8)
  vertical(dryer, -22.58, 0, 0.86, 6.78, enamel, 0.42)
  const inner = group(dryer, -11.75, 0.5, -0.89)
  inner.rotation.x = -half
  turned(
    inner,
    0,
    0,
    0,
    [
      [9.85, 0],
      [9.96, 0.78],
      [9.61, 1.13],
      [9, 1.13],
      [8.73, 0.28],
      [0.03, 0.27],
    ],
    enamel,
  )
  pivot(dryer, 'Dryer door', 'y', 1.52)
}

function vanity(room, x, z, w, hand) {
  // hand identifies drawer stack and lets the two bathrooms share joinery.
  const d = room === 'Bath' ? 16 : 20.25
  const g = item(
    'Vanity & basin',
    'builtins',
    room,
    x,
    0,
    z,
    west,
    'Estimated cabinet width ' +
      w +
      '″. Check each drawer interior before fitting organizers.' +
      (room === 'En suite' ? ' Close the room door to access the drawer bank fully.' : ''),
  )
  const frame = base(g, w, d),
    guest = room === 'Bath',
    width = w - (guest ? 28 : 14)
  const shelf = group(frame, guest ? 0 : -7 * hand, 0, 0)
  box(shelf, 0, 15, 0.33, width, 30, 0.66, dark)
  box(shelf, 0, 0.33, d / 2, width, 0.66, d, dark)
  for (const s of sides) {
    box(shelf, s * (width / 2 - 0.32), 15, d / 2, 0.64, 30, d, dark)
    front(
      group(shelf, (s * width) / 4, 0, 0),
      width / 2,
      22.66,
      d,
      s < 0 ? 'Left door' : 'Right door',
      s,
      false,
      1.48,
    )
  }
  if (guest) {
    // The front apron meets the outside of the porcelain bowl. Trace the
    // intersection so there is no flat board cutting across the sink.
    const apron = new T.Shape()
    apron.moveTo(-w / 2, 26.76)
    apron.lineTo(w / 2, 26.76)
    apron.lineTo(w / 2, 34)
    for (let i = 0; i <= 36; i++) {
      const a = (Math.PI * i) / 36
      apron.lineTo(9.68 * Math.cos(a), 34.0 - 4.48 * Math.sin(a))
    }
    apron.lineTo(-w / 2, 34)
    apron.closePath()
    const skirt = quartzProfile(apron, 0.46)
    skirt.position.z = d + 1.44
    g.add(skirt)
    for (const s of sides) {
      box(g, s * (w / 2 - 0.36), 30.38, (d + 1.44) / 2, 0.72, 7.24, d + 1.44, stone, 0.05)
    }
  } else box(shelf, 0, 26.33, d + 0.38, width - 0.15, 7.18, 0.76, dark, 0.07)
  for (const s of guest ? sides : [hand]) {
    const side = group(frame, (s * (w - 14)) / 2, 0, 0)
    casework(side, 14, guest ? 22.5 : 30, d)
    const levels = guest
      ? [
          [0, 7.5, 'Bottom'],
          [7.5, 7.5, 'Middle'],
          [15, 7.5, 'Top'],
        ]
      : [
          [0, 12, 'Bottom'],
          [12, 10.5, 'Middle'],
          [22.5, 7.5, 'Top'],
        ]
    for (const [y, h, n] of levels)
      tray(group(side, 0, y, 0), 14, h, d, (guest && s < 0 ? 'Left ' + n.toLowerCase() : n) + ' drawer')
  }
  sinkTop(g, w, d + 1.9, 35.1, guest ? 0 : hand * -5.2, guest ? 13.35 : 11.3, guest)
  box(g, 0, 36.85, 0.4, w, 3.5, 0.78, stone, 0.1)
  box(g, 0, 64.35, 0.29, w - 0.35, 51.2, 0.57, steel, 0.16)
  box(g, 0, 64.35, 0.66, w - 0.64, 50.92, 0.24, 'mirror', 0.11)
  vanityBar(g, guest ? 31 : 35)
  if (room === 'Bath') {
    const rack = item('Linen shelf', 'furniture', room, 236.14, 0, 84.36, west)
    for (const s of sides)
      for (const b of sides) box(rack, s * 10, 30, b * 5.96, 0.64, 60, 0.65, white, 0.09)
    for (const y of [3, 16, 29, 42, 55]) {
      box(rack, 0, y, 0, 20.7, 0.69, 12.55, white, 0.1)
      box(rack, 0, y + 0.8, -5.88, 19.5, 1.44, 0.52, white, 0.08)
    }
    shade(rack, 0, 0.06, 0, 26, 18, 0.22)
  }
}
function toilet(room, x, z, yaw) {
  const g = item('Toilet', 'builtins', room, x, 0, z, yaw)
  box(g, 0, 7.74, 5.73, 10.42, 15.48, 7.86, porcelain, 1.4)
  box(g, 0, 22.33, 5.6, 18.58, 14.67, 8.31, porcelain, 1.64)
  box(g, 0, 30, 5.6, 18.92, 1.55, 8.82, porcelain, 0.72)
  g.lever = actuator(g, -5.45, 27.5, 10)
  box(g.lever, -1.05, 0, 0, 2.91, 0.71, 0.73, chrome, 0.34)
  const bowl = group(g, 0, 0, 18)
  turned(
    bowl,
    0,
    0,
    0,
    [
      [5.15, 0.04],
      [5.46, 0.38],
      [5.46, 1.58],
      [4.75, 3.58],
      [4.42, 6.31],
      [4.76, 7.76],
      [6.84, 10.39],
      [7.51, 12.4],
      [7.73, 15.11],
      [7.61, 15.71],
      [7.29, 15.87],
      [6.01, 15.9],
      [5.75, 15.58],
      [5.87, 13],
      [4.97, 10.37],
      [3.33, 8.04],
      [2.18, 6.4],
      [0.01, 6.3],
    ],
    porcelain,
    1.27,
  )
  g.bowlWater = cyl(bowl, 0, 9.73, 0, 4.64, 0.14, 0xa7bec1, 40)
  g.bowlWater.scale.z = 1.27
  g.bowlWater.userData.keep = true
  turned(
    bowl,
    0,
    0,
    0.63,
    [
      [6.74, 16.19],
      [6.99, 16.41],
      [6.98, 16.83],
      [6.69, 17.1],
      [5.45, 17.13],
      [5.13, 16.92],
      [5.11, 16.36],
      [5.36, 16.18],
      [6.74, 16.19],
    ],
    white,
    1.28,
  )
  for (const s of sides) {
    box(bowl, s * 2.93, 16.67, -7.54, 1.62, 1.57, 2.12, white, 0.27)
    cyl(bowl, s * 5.65, 16, 2, 0.46, 0.51, enamel)
    rod(bowl, [s * 2.93 - 0.9, 17.46, -7.77], [s * 2.93 + 0.9, 17.46, -7.77], 0.33, chrome)
  }
  const lid = group(bowl, 0, 17.57, -7.77)
  cyl(lid, 0, 0.18, 8.34, 7.1, 0.96, porcelain, 32, 6.88).scale.z = 1.28
  pivot(lid, 'Lid', 'x', -1.48)
  shade(g, 0, 0.05, 13, 23, 34, 0.38)
}
function roll(g) {
  for (const s of sides) rod(g, [s * 2.99, 0, 0], [s * 2.99, 0, 3.4], 0.41, chrome)
  rod(g, [-3.2, 0, 3.4], [3.2, 0, 3.4], 0.52, chrome)
  rod(g, [-2.2, 0, 3.4], [2.2, 0, 3.4], 2.37, white)
}
// Grout lines and mosaic courses wrap the three walls.
function tile(g, w, bottom, top, accent = false) {
  const h = top - bottom
  box(g, 0, bottom + h / 2, 0.28, w, h, 0.53, porcelain)
  for (let x = 6; x < w - 0.01; x += 6)
    box(g, x - w / 2, bottom + h / 2, 0.555, 0.075, h, 0.04, 0xd4d5cf)
  for (let y = bottom + 6; y < top - 0.01; y += 6) box(g, 0, y, 0.56, w, 0.077, 0.04, 0xd4d5cf)
  if (accent) {
    const colors = [0x587989, 0x648999, 0x7497a9, 0x57758a, 0x84a1ab]
    box(g, 0, 65.1, 0.63, w, 4.35, 0.14, 0x8aa3aa)
    for (let j = 0; j < 4; j++) {
      const count = Math.round(w / 1.5),
        step = w / count
      for (let i = 0; i < count; i++)
        box(
          g,
          (i + 0.5) * step - w / 2,
          63.54 + j * 1.05,
          0.72,
          step - 0.08,
          0.96,
          0.09,
          colors[(3 * i + 2 * j + i * j) % 5],
        )
    }
  }
}
function mixer(g, bath = false) {
  const y = bath ? 35 : 44
  rod(g, [0, y, 0.65], [0, y, 1.19], 3.23, chrome)
  rod(g, [0, y, 1.13], [0, y, 2.69], 1.28, steel)
  g.parent.lever = actuator(g, 0, y, 2.6)
  rod(g.parent.lever, [0, 0, 0], [0, -3, 0.4], 0.47, chrome)
  if (bath) {
    box(g, 0, 22.4, 3.53, 2.5, 2.3, 6, chrome, 0.61)
    g.parent.diverter = actuator(g, 0, 23.94, 5.7)
    cyl(g.parent.diverter, 0, 0, 0, 0.42, 0.89, chrome)
  }
  rod(g, [0, 75, 0.57], [0, 75, 1.11], 1.26, chrome)
  rod(g, [0, 75, 1.09], [0, 75, 5.09], 0.45, chrome)
  rod(g, [0, 75, 5], [0, 73.2, 6.6], 0.43, chrome)
  rod(g, [0, 73.5, 6.4], [0, 72, 7.71], 1.59, chrome)
  rod(g, [0, 72.13, 7.6], [0, 71.83, 7.97], 2.18, steel)
  rod(g, [0, 71.8, 8], [0, 71.69, 8.13], 1.88, inset)
  const spray = group(g, 0, 71.69, 8.13)
  spray.rotation.x = 0.702
  for (const n of [8, 16])
    for (let i = 0; i < n; i++) {
      const x = 0.09 * n * Math.sin((i * 2 * Math.PI) / n),
        y = 0.09 * n * Math.cos((i * 2 * Math.PI) / n)
      rod(spray, [x, y, -0.18], [x, y, 0.14], 0.085, chrome)
    }
}
function hallBath() {
  const g = item(
    'Alcove tub',
    'builtins',
    'Bath',
    164,
    0,
    36,
    0,
    '60″ tub with estimated 30″ apron depth.',
  )
  const divider = item('Tub partition', 'shell', 'Bath', 164, 0, 36)
  box(divider, 15, 49.25, -1.74, 30, 98.5, 3.48, 0xe5e1d8)
  tile(group(g, 0, 0, 30.5, east), 61, 15.75, 81)
  tile(group(g, 15, 0, 60.93, Math.PI), 30, 15.75, 81)
  tile(group(g, 15, 0, 0), 30, 15.75, 81)
  // Apron, inner skirt, ledges and lower bowl.
  box(g, 15, 1.95, 30.5, 29.8, 3.82, 60.87, porcelain, 0.41)
  for (const s of sides) {
    box(g, 15 + s * 13.4, 9.3, 30.5, 3.16, 12.8, 60, porcelain, 0.68)
    box(g, 15, 9.75, 30.5 + s * 27.86, 24.5, 12.1, 4.34, porcelain, 0.83)
  }
  mixer(group(g, 15, 0, 61, Math.PI), true)
  cyl(g, 15, 3.91, 51, 1.83, 0.16, steel)
  cyl(g, 15, 4.04, 51, 1, 0.22, chrome)
  rod(g, [15, 14, 56.1], [15, 14, 56.62], 1.45, steel)
  rod(g, [28.66, 80, 0.54], [28.66, 80, 60.5], 0.56, chrome)
  const rail = group(g, 0, 44, -18, east)
  horizontal(rail, 0, 0, 1.83, 21.56, chrome, 0.44)
  for (const s of sides) rod(rail, [s * 8.62, 0, 0], [s * 8.62, 0, 2.91], 0.8, chrome)
  roll(group(g, 30.87, 26.75, -36))
  vanity('Bath', 243, 40, 64, 1)
  toilet('Bath', 164, 16, east)
}
function suite() {
  const g = item(
    'Tiled shower',
    'builtins',
    'En suite',
    396,
    0,
    302,
    Math.PI,
    'Blue mosaic band and glass door from 2:29. Curb and enclosure sizes inferred.',
  )
  tile(group(g, 27, 0, 0), 54, 2, 82, true)
  tile(group(g, 0, 0, 16, east), 32, 2, 82, true)
  tile(group(g, 54, 0, 16, west), 32, 2, 82, true)
  box(g, 27, 1.23, 15.9, 53.9, 2.45, 31.78, porcelain, 0.15)
  for (let x = 2; x < 54; x += 2) box(g, x, 2.46, 15, 0.066, 0.04, 30, 0xc9cdc6)
  for (let z = 2; z < 32; z += 2) box(g, 27, 2.46, z, 54, 0.04, 0.066, 0xc9cdc6)
  box(g, 27, 3, 30, 53.9, 5.8, 3.91, porcelain, 0.14)
  cyl(g, 25, 2.58, 15.5, 2.55, 0.13, inset)
  for (let j = -2; j <= 2; j++) box(g, 25 + j * 0.7, 2.66, 15.5, 0.26, 0.1, 3.61, steel)
  mixer(group(g, 54, 0, 15.6, west))
  box(g, 11, 40.69, 30, 21.9, 69.51, 0.46, glass)
  box(g, 11, 6.29, 30, 21.9, 0.58, 0.71, chrome, 0.08)
  horizontal(g, 11, 43, 30.25, 16.1, chrome, 0.36)
  for (const x of [4.56, 17.44]) rod(g, [x, 43, 29.64], [x, 43, 30.53], 0.69, chrome)
  for (const x of [0.6, 21.6]) box(g, x, 40.7, 30, 0.55, 69.62, 0.55, chrome)
  const panel = group(g, 53.13, 5.98, 30)
  box(panel, -15.36, 34.68, 0, 30.95, 69.2, 0.47, glass)
  for (const y of [7.5, 61.84]) box(panel, -0.84, y, 0, 2.86, 3.78, 1.01, chrome, 0.2)
  for (const s of sides)
    vertical(group(panel, -28, 35, 0, s === 1 ? 0 : Math.PI), 0, 0, 0.24, 8, chrome, 0.41)
  pivot(panel, 'Shower door', 'y', 1.47)
  vanity('En suite', 396, 244.75, 48.5, -1)
  toilet('En suite', 396, 190.8, west)
  const holder = item('Paper holder', 'builtins', 'En suite', 365, 26.8, 173)
  roll(holder)
  // Attach exhaust to the ceiling so it disappears with the walk-only layer.
  const top = ceilings.find((o) => o.parent.userData.room === 'En suite' && o.parent.userData.floor)
  if (!top) return
  const exhaust = group(top, 368 - top.parent.position.x, -0.36, 191 - top.parent.position.z)
  box(exhaust, 0, -0.34, 0, 12.5, 0.69, 12.5, white, 0.25)
  box(exhaust, 0, -0.69, 0, 11, 0.13, 10.9, inset)
  for (let i = -8; i <= 8; i++) box(exhaust, 0, -0.83, i * 0.62, 11.2, 0.19, 0.26, white)
  box(exhaust, 0, -1, 0, 5.1, 0.56, 5.1, enamel, 0.19)
}
export default function build() {
  kitchenMillwork()
  cooking()
  dishwasher()
  refrigerator()
  laundry()
  hallBath()
  suite()
}
