// Bedroom and sewing studio. Distances in inches, local +Z faces the user.
// Sources and assumptions for the envelope dimensions are in the model notes.
import * as T from 'three'
import { woven, pad, cover } from './cloth.js'
import { item, group, box, cyl, ball, rod, motion, shade, mat, texture } from './kit.js'

const pi = Math.PI,
  west = -pi / 2,
  north = pi
const cm = (x) => x / 2.54
const mm = (x) => x / 25.4
const bedroom = 'Bedroom',
  studio = 'Sewing'
const put = (parent, geo, material, x = 0, y = 0, z = 0) => {
  const mesh = new T.Mesh(geo, mat(material))
  mesh.position.set(x, y, z)
  parent.add(mesh)
  return mesh
}

// A drawer's interior cavity, slides and fascia are independent of its parent shell.
function drawer(p, name, x, y, z, width, h, depth, finish, travel, cavity = width - 2.6) {
  const g = group(p, x, y, z)
  const back = -0.73 - depth
  const sideHeight = h * 0.63
  const low = -h * 0.4
  // Each oak front has a bevel behind the hand grip and its own grain offset.
  const front = box(g, 0, 0, -0.365, width, h - 0.21, 0.73, finish, 0.055)
  if (finish === 'oak') {
    const { position, uv } = front.geometry.attributes
    for (let i = 0; i < position.count; i++) {
      if (position.getY(i) > 0 && position.getZ(i) < 0) position.setY(i, position.getY(i) - 0.36)
      uv.setXY(i, uv.getX(i) + x * 0.031, uv.getY(i) * 0.48 + y * 0.033)
    }
    front.geometry.computeVertexNormals()
  }
  box(g, 0, low, back + depth / 2, cavity + 0.68, 0.21, depth, 'ash')
  box(g, 0, low + sideHeight / 2, back - 0.15, cavity + 0.68, sideHeight, 0.3, 'white')
  for (const sign of [-1, 1]) {
    box(
      g,
      (sign * (cavity + 0.34)) / 2,
      low + sideHeight / 2,
      back + depth / 2,
      0.34,
      sideHeight,
      depth,
      'white',
    )
    box(g, (sign * (cavity + 0.79)) / 2, low + 0.37, back + depth / 2, 0.11, 0.52, depth - 0.6, 'steel')
  }
  g.userData.tray = [cavity, depth, low + 0.105, -0.73 - depth / 2, sideHeight - 0.12]
  motion(g, name, 'slide', 'z', travel)
}
function chest(p, w, d, h, rows, cols, finish, travel = 12) {
  const panel = 0.71,
    kick = 2.35,
    step = (h - kick - panel) / rows,
    span = (w - 0.36) / cols
  shade(p, 0, 0.055, 0, w + 7, d + 6, 0.35)
  for (const s of [-1, 1])
    box(p, (s * (w - panel)) / 2, (h - panel) / 2, -0.46, panel, h - panel, d - 0.94, finish, 0.04)
  box(p, 0, (h - panel) / 2, -d / 2 + 0.19, w - 1.42, h - panel, 0.3, finish)
  box(p, 0, kick / 2, d / 2 - 1.75, w - 1.42, kick, 0.7, finish)
  box(p, 0, kick - 0.29, 0, w - 1.42, 0.58, d - 2, finish)
  box(p, 0, h - panel / 2, 0, w, panel, d, finish, 0.07)
  if (cols === 2) box(p, 0, (h - panel) / 2, -0.34, panel, h - panel, d - 1.15, finish)
  for (let col = 0; col < cols; col++)
    for (let r = 0; r < rows; r++) {
      const x = (col - (cols - 1) / 2) * span,
        y = h - panel - step * (r + 0.5)
      const name = (cols > 1 ? (col === 0 ? 'Left ' : 'Right ') : '') + 'Drawer ' + (r + 1)
      const cavity = finish === 'oak' ? w / cols - cm(8) : span - 2.65
      box(p, x, y + step / 2 - 0.34, d / 2 - 0.96, span - 1.07, 0.68, 0.35, 0x514238)
      if (finish === 'oak') {
        // Stationary runners remain visible when a drawer is pulled forward.
        for (const edge of [-1, 1]) {
          const trackX = x + edge * (cavity / 2 + 0.6)
          box(p, trackX, y - step * 0.4 + 0.37, -0.29, 0.17, 0.74, d - 2.78, 'white', 0.065)
          rod(
            p,
            [trackX - 0.14, y - step * 0.4 + 0.37, d / 2 - 1.97],
            [trackX + 0.14, y - step * 0.4 + 0.37, d / 2 - 1.97],
            0.28,
            'steel',
          )
        }
      }
      drawer(p, name, x, y, d / 2, span - 0.09, step, Math.min(cm(43), d - 1.8), finish, travel, cavity)
    }
}

// The duvet, folded cuff and blue throw share one surface in inches.
// Build each as an offset from that surface, including the rolled edges.
function bedding(bed) {
  const ivory = woven(0xfffaf2),
    midnight = woven(0x36495c),
    indigo = woven(0x587185)
  const ease = T.MathUtils.smoothstep,
    sin = Math.sin,
    cos = Math.cos
  // Offset the channels where the quilt bends so the stitching stays with
  // the fill. Downward pressure at each crossing forms a shallow depression.
  const seam = (n, span) => Math.exp(-((sin((n * pi) / span) * 3.9) ** 2))
  const quilting = (x, z) => {
    const a = seam(x + 0.76 * sin(0.16 * z) + 0.59 * cos(0.24 * x - 0.09 * z), 10.2)
    const b = seam(z + 1 + 0.84 * cos(x * 0.13) + 0.36 * sin(z * 0.22 + 0.13 * x), 10.35)
    return a + b + 0.24 * a * b
  }
  function surface(x, z) {
    const flank = ease(Math.abs(x), 33.2, 40.8)
    const foot = ease(z, 35.6, 43)
    const tuck = 1 - (1 - flank) * (1 - foot)
    const waves =
      0.29 * sin(0.29 * x + 0.12 * z) +
      0.21 * cos(0.43 * z - 0.21 * x) +
      0.085 * sin(0.81 * x + 0.24 * z)
    const folds = 0.36 * cos(0.64 * z + 0.33 * x) * flank + 0.29 * sin(0.63 * x - 0.41 * z) * foot
    const channel = quilting(x, z)
    const upturn = 1 - ease(z, -9, 0)
    // A few long, tapered creases from the folded end and two draped sides.
    const pinch = (p) => Math.exp(-p * p)
    const pleat =
      0.69 * pinch(0.56 * (x + 19 - 0.37 * z)) * pinch((z + 3) / 16) +
      0.53 * pinch(0.48 * (x - 9 + 0.52 * z)) * pinch((z + 7) / 20) +
      0.46 * pinch(0.49 * (z - 19 - 0.37 * x)) * pinch((x + 25) / 11) +
      0.28 * upturn * pinch(1.9 * sin(x * 0.31 + z * 0.18))
    // Smooth the underlying quilt where the turned cuff and throw sit.
    const exposed = ease(z, -9, -5) * (1 - ease(z, 15.5, 18))
    return 19.27 + waves + folds - 4.86 * tuck - (0.16 + 0.23 * exposed) * channel - pleat
  }
  const duvet = (u, v, t) => {
    const corner = (u * t) ** 6
    const x = u * (39.26 - 1.05 * corner - 0.51 * v ** 2) + 0.2 * sin(7 * t) * u * u
    const z = 10.45 + t * (31.2 - 0.97 * corner - 0.59 * v ** 2) + 0.25 * cos(6 * u) * t * t
    const puff = 3.78 * (1 - 0.66 * u ** 10) * (1 - 0.69 * t ** 10)
    const hem = 0.36 * (u ** 12 + t ** 12)
    const y = surface(x, z) - hem - (1 - v) * puff * 0.5
    const dim = 0.086 * quilting(x, z) + 0.13 * (u ** 14 + t ** 14) + 0.14 * (1 - v)
    return [x, y, z, 1 - dim]
  }
  cover(bed, ivory, duvet, [96, 6, 74], [0]).name = 'Quilt'
  const layer = (center, depth, thickness, material, skew, span, drop) => {
    const shape = (u, v, t) => {
      const corner = (u * t) ** 8
      const x = u * (span - 0.64 * corner - 0.1 * v * v) + 0.12 * cos(t * 5) * u * u
      const z = center + t * (depth * 0.5 - 0.62 * corner - 0.16 * v * v) + 0.22 * cos(7 * u) + skew * u
      const bound = Math.exp(-((14 * (Math.abs(t) - 0.89)) ** 2))
      const gathered = Math.pow(0.5 + 0.5 * cos(22 * u + 2 * t + sin(9 * u)), 5)
      const folds =
        0.13 * cos(10 * u + 2 * t) + 0.1 * sin(18 * u - 1.5 * t) + 0.23 * gathered - 0.15 * bound
      const lift = thickness * (1 - 0.31 * t ** 8) * (1 - 0.36 * u ** 8)
      return [
        x,
        surface(x, z) + 0.13 + (0.5 + 0.5 * v) * (lift + folds) - drop * ease(Math.abs(x), 39, 40.4),
        z,
        1 - 0.2 * bound - 0.042 * gathered - 0.16 * (1 - v),
      ]
    }
    return cover(bed, material, shape, [96, 4, 22], [0])
  }
  layer(-14.15, 13.2, 1.25, ivory, 0.24, 38.98, 0).name = 'Folded cuff'
  layer(28.78, 17.26, 0.98, indigo, 0.76, 40.24, 1.46).name = 'Foot throw'
  for (const sign of [-1, 1]) {
    const pillow = group(bed, 17.74 * sign, 18.52, -30.54, sign * 0.04)
    pillow.rotation.x = 0.11
    pad(pillow, midnight, 33.12, 6.85, 17.52, sign * 1.72)
  }
}

function platform() {
  const bed = item(
    'Tatami Platform',
    'furniture',
    bedroom,
    259.8,
    0,
    257.8,
    north,
    'King-size futon inferred from the wall clearances. Pale joinery, woven mat, midnight sheets and ivory quilt.',
  )
  shade(bed, 0, 0.05, 0, 88, 93, 0.35)
  for (const s of [-1, 1]) {
    box(bed, 0, 6.75, s * 40.75, 80.5, 2.5, 3, 'ash', 0.12)
    box(bed, s * 38.78, 6.75, 0, 2.94, 2.5, 78.5, 'ash', 0.12)
    for (const end of [-1, 1]) {
      box(bed, s * 38.45, 3.92, end * 40.65, 3.6, 7.84, 3.2, 'ash', 0.09)
      shade(bed, s * 38.45, 0.055, end * 40.65, 8, 8, 0.35)
    }
    box(bed, s * 18.65, 7.72, 0, 37.25, 1.3, 78.4, 0xd3c69e, 0.14)
    for (const edge of [-1, 1]) box(bed, s * 18.65 + edge * 18.1, 8.4, 0, 1, 0.12, 78.4, 'black')
  }
  box(bed, 0, 5.8, 0, 76, 2.5, 80, 'ash')
  box(bed, 0, 9.53, 0, 76.35, 2.15, 79.9, 0xb1c6bf, 0.98)
  const mattress = box(bed, 0, 12.96, 0, 74.42, 5, 79, woven(0x36495c), 2.12)
  const uv = mattress.geometry.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 9.3, uv.getY(i) * 9.87)
  bedding(bed)
  // The bedside chest and task lamp move together.
  const side = item(
    'Bedside Drawer',
    'furniture',
    bedroom,
    210.28,
    0,
    291.75,
    north,
    'IKEA MALM-style two-drawer chest, 40 × 48 × 55 cm. The displayed height includes the reading lamp. Catalog drawer depth 43 cm. Interior width and travel are estimates.',
  )
  chest(side, cm(40), cm(48), cm(55), 2, 1, 'oak', 12.25)
  const lamp = group(side, 4.28, cm(55), -5.4)
  lamp.userData.equipment = true
  lamp.userData.circuit = 'Bedside'
  side.headTarget = lamp
  lamp.focus = new T.Vector3(-4.82, 17.05, 2.95)
  cyl(lamp, 0, 0.13, 0, 2.78, 0.26, 'white', 48)
  cyl(lamp, 0, 0.37, 0, 2.77, 0.23, 'ceramic', 48, 2.46)
  cyl(lamp, 0, 0.69, 0, 0.48, 0.44, 'white')
  cyl(lamp, 0, 4.72, 0, 0.16, 8.68, 'white')
  const arc = new T.CatmullRomCurve3(
    [
      [0, 8.92, 0],
      [-0.28, 10.34, 0.16],
      [-1.32, 11.9, 0.72],
      [-2.56, 13.78, 1.56],
      [-3.23, 15.2, 2],
    ].map((v) => new T.Vector3(...v)),
  )
  put(lamp, new T.TubeGeometry(arc, 18, 0.132, 8, false), 'white')
  rod(lamp, [-3.23, 15.2, 2], [-3.8, 16.56, 2.32], 0.18, 'white')
  const head = group(lamp, -3.8, 16.56, 2.32, -1.03)
  head.rotation.x = -0.39
  rod(head, [0, 0, -0.58], [0, 0, 1.37], 0.57, 'ceramic')
  rod(
    head,
    [0, 0, 1.35],
    [0, 0, 1.43],
    0.45,
    new T.MeshStandardMaterial({ color: 0xfff3da, emissive: 0xffdeb5, emissiveIntensity: 0.64 }),
  )
  cyl(lamp, 1.56, 0.52, 0.68, 0.22, 0.1, 'steel')
}

function bedroomStorage() {
  const drawers = item(
    'Oak Double Dresser',
    'furniture',
    bedroom,
    327.54,
    0,
    268.35,
    west,
    'IKEA MALM-style six-drawer chest, 160 × 48 × 78 cm. The 72 × 43 cm cavity is a catalog proxy. Verify before printing.',
  )
  chest(drawers, cm(160), cm(48), cm(78), 3, 2, 'oak', 12.25)
  const painting = item(
    'Night Blossoms',
    'furniture',
    bedroom,
    337.19,
    58.8,
    268.35,
    west,
    'A botanical study in navy and ivory.',
  )
  box(painting, 0, 0, 0, 44.6, 29.8, 1.3, 'black', 0.06)

  // The blossom print is a seeded canvas so each flower does not cost a mesh.
  const art = texture(768, 512, (g) => {
    let seed = 2418
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    g.fillStyle = '#31394f'
    g.fillRect(0, 0, 768, 512)
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = rand() > 0.52 ? '#50506b48' : '#10182a42'
      g.fillRect(rand() * 768, rand() * 512, rand() * 14 + 1, rand() * 9 + 1)
    }
    const stem = (ax, ay, bx, by, w) => {
      g.strokeStyle = w > 2 ? '#a18a76' : '#cbb8a2'
      g.lineWidth = w
      g.beginPath()
      g.moveTo(ax, ay)
      g.lineTo(bx, by)
      g.stroke()
    }
    for (let branch = 0; branch < 9; branch++) {
      let x = rand() * 730 - 34,
        y = 522
      let slope = rand() * 70 - 18
      for (let j = 0; j < 10; j++) {
        const a = x,
          b = y
        x = x + slope + rand() * 48 - 25
        y -= 31 + rand() * 26
        stem(a, b, x, y, 4 - j * 0.35)
        const hx = x + rand() * 58 - 29,
          hy = y - rand() * 34
        stem(x, y, hx, hy, 1.4)
        if (rand() < 0.21) continue
        const k = 0.6 + rand() * 0.92
        for (let l = 0; l < 5; l++) {
          const angle = (l * pi * 2) / 5 + j
          g.fillStyle = rand() > 0.45 ? '#f3ede4de' : '#e9dcd5dd'
          g.beginPath()
          g.ellipse(
            hx + Math.cos(angle) * 10 * k,
            hy + Math.sin(angle) * 10 * k,
            11.7 * k,
            6.7 * k,
            angle,
            0,
            2 * pi,
          )
          g.fill()
        }
        g.fillStyle = '#d6ae72'
        g.beginPath()
        g.arc(hx, hy, 3.1 * k, 0, 2 * pi)
        g.fill()
      }
    }
  })
  put(painting, new T.PlaneGeometry(44.08, 29.24), new T.MeshStandardMaterial({ map: art }), 0, 0, 0.7)
  const mirror = item('Dressing Mirror', 'furniture', bedroom, 337.28, 49, 189, west)
  box(mirror, 0, 0, 0, 16.1, 47.4, 0.75, 'black', 0.1)
  box(mirror, 0, 0, 0.45, 15.47, 46.74, 0.22, 'mirror', 0.04)

  const fan = item(
    'Filter Box Fan',
    'equipment',
    bedroom,
    322.85,
    0,
    189,
    west,
    'Approximate 20-inch filter panels with an upward exhaust fan.',
  )
  box(fan, 0, 0.58, 0, 20.62, 1.16, 20.62, 0x77736d)
  shade(fan, 0, 0.06, 0, 27, 27, 0.38)
  for (let i = 0; i < 4; i++) {
    const face = group(fan, 0, 0, 0, (i * pi) / 2)
    box(face, 0, 10.36, 9.67, 20, 19.25, 0.71, 0x898d8f)
    for (let rib = -15; rib <= 15; rib++)
      box(face, rib * 0.59, 10.37, 10.024, 0.16, 18.26, 0.062, 0xb2b5b5)
    for (const s of [-1, 1]) {
      box(face, s * 9.91, 10.39, 9.96, 0.76, 19.4, 0.74, 'white')
      for (let d = -14; d <= 14; d += 7) {
        const lo = Math.max(-9, d - 9),
          hi = Math.min(9, d + 9)
        rod(face, [s * lo, 10.4 + lo - d, 10.19], [s * hi, 10.4 + hi - d, 10.19], 0.164, 'ceramic')
      }
    }
    box(face, 0, 19.84, 10, 20.56, 0.8, 0.84, 'white')
  }
  box(fan, 0, 21.42, 0, 20.4, 2.56, 20.4, 'steel', 0.6)
  box(fan, 0, 22.83, 0, 20.41, 0.31, 20.41, 'ash', 0.15)
  cyl(fan, 0, 23.02, 0, 8.76, 0.14, 'black', 40)
  cyl(fan, 0, 23.23, 0, 1.7, 0.32, 'slate')
  for (let i = 0; i < 7; i++) {
    const ring = put(fan, new T.TorusGeometry(2.29 + i * 1.04, 0.069, 5, 40), 0x66696a, 0, 23.25, 0)
    ring.rotation.x = pi / 2
  }
  cyl(fan, 8, 23.2, -8, 0.77, 0.48, 'black', 28)
  box(fan, 8, 23.45, -7.6, 0.11, 0.067, 0.44, 'white')
  for (let i = 0; i < 12; i++) {
    const a = (i * pi) / 6
    rod(
      fan,
      [1.7 * Math.cos(a), 23.19, 1.7 * Math.sin(a)],
      [8.7 * Math.cos(a), 23.19, 8.7 * Math.sin(a)],
      0.065,
      0x52565c,
    )
  }
}

function cabinet(parent, y, w, h, d) {
  const body = group(parent, 0, y, 0)
  box(body, 0, h / 2, -d / 2 + 0.16, w, h, 0.32, 'white')
  for (const s of [-1, 1]) {
    box(body, (s * (w - 0.64)) / 2, h / 2, -0.36, 0.64, h, d - 0.74, 'white')
    box(body, 0, h / 2 + (s * (h - 0.62)) / 2, -0.36, w - 1.24, 0.62, d - 0.74, 'white')
    const hinge = group(body, s * (w / 2 - 0.08), h / 2, d / 2 - 0.31)
    const width = w / 2 - 0.12
    box(hinge, (-s * width) / 2, 0, 0, width, h - 0.22, 0.61, 'white', 0.06)
    const x = -s * (width - 1.04)
    for (const n of [-1, 1]) rod(hinge, [x, n * 2.5, 0.26], [x, n * 2.5, 1.21], 0.12, 'steel')
    rod(hinge, [x, -2.5, 1.21], [x, 2.5, 1.21], 0.125, 'steel')
    motion(hinge, s > 0 ? 'Right Cabinet Door' : 'Left Cabinet Door', 'rotate', 'y', s * 1.55)
  }
  for (let i = 1; i < 4; i++) box(body, 0, (h * i) / 4, -0.42, w - 1.29, 0.63, d - 1.17, 'white')
}
function storage() {
  const pine = item(
    'Oak Chest & Cupboard',
    'furniture',
    studio,
    385.3,
    0,
    19.65,
    west,
    'IKEA MALM-style four-drawer chest, 80 × 48 × 100 cm. Approximate size for the white cupboard above.',
  )
  chest(pine, cm(80), cm(48), cm(100), 4, 1, 'oak', 12.2)
  cabinet(pine, cm(100), 30.35, 34.4, 15)
  const white = item(
    'White Drawer Chest',
    'furniture',
    studio,
    295.7,
    0,
    128.65,
    north,
    'Proportions estimated from the white chest and sewing table. The five drawers are approximate.',
  )
  chest(white, 29.2, 18.45, 45, 5, 1, 'white', 11.8)
  // Two matched, six-tier by three-bay cubby towers.
  for (const [name, z, color] of [
    ['Charcoal', 54.3, 0x343333],
    ['White', 90.4, 'white'],
  ]) {
    const p = item(
      name + ' Cubby Tower',
      'furniture',
      studio,
      387.6,
      0,
      z,
      west,
      'Three bays and six tiers. The approximate envelope is 35 × 14 × 71 inches.',
    )
    if (name === 'White') {
      // The compact office printer sits on the white tower above the desk.
      const office = group(p, 0, 71, 0)
      office.userData.equipment = true
      box(office, 0, 5.99, 0, 16.18, 6.22, 14.63, 0x55595b, 0.42)
      box(office, 0, 0.25, 0, 16.18, 0.5, 14.63, 0x55595b, 0.11)
      for (const sign of [-1, 1]) box(office, sign * 7.89, 1.63, 0, 0.4, 2.31, 14.63, 0x55595b)
      box(office, 0, 8.15, 2.7, 12.11, 1.66, 9.55, 'screen', 0.16)
      box(office, 0, 9.8, 0, 16.2, 1.51, 14.8, 0x474a4b, 0.23)
      box(office, 0, 10.87, -0.32, 15.98, 0.76, 13.35, 0x5c6264, 0.19)
      box(office, -4.9, 9.81, 7.52, 4.54, 0.88, 0.31, 'black', 0.13)
      box(office, -5.72, 9.81, 7.7, 1.95, 0.48, 0.09, 0x76acb2, 0.04)
      box(office, 0, 1.75, -7.18, 15.34, 2.56, 0.18, 'black', 0.06)
      const tray = group(office, 0, 0.64, 7.42)
      box(tray, 0, 0.99, 0.08, 15, 2.14, 0.26, 0x515658, 0.11)
      box(tray, 0, 1.57, 0.238, 4.34, 0.69, 0.12, 0x22282a, 0.052)
      box(tray, 0, 0.11, -5.89, 14.4, 0.23, 11.6, 0x464a4c)
      for (const sign of [-1, 1]) box(tray, sign * 7.1, 0.64, -5.89, 0.2, 1.23, 11.6, 0x464a4c)
      motion(tray, 'Office Paper Tray', 'slide', 'z', 9)
    }
    shade(p, 0, 0.06, 0, 40, 21, 0.31)
    box(p, 0, 35.5, -6.85, 35, 71, 0.24, color)
    // Stop the shelf edges just behind the dividers, avoiding coplanar seams.
    for (let i = 0; i < 4; i++) box(p, (i - 1.5) * 11.51, 35.5, 0, 0.46, 71, 14, color, 0.055)
    for (let i = 0; i < 7; i++)
      for (const col of [-1, 0, 1])
        box(p, col * 11.51, 0.25 + i * 11.75, 0.05, 11.05, 0.5, 13.72, color, 0.047)
  }
  const rack = item(
    'Steel Storage Racks',
    'furniture',
    studio,
    317,
    0,
    19.2,
    0,
    'Two steel bays with a shared center upright, about 48 × 28 × 76 inches. The gap on the left opens to the storage recess behind the wardrobe.',
  )
  shade(rack, 0, 0.06, 0, 55, 35, 0.3)
  const iron = new T.MeshStandardMaterial({ color: 0x393735, roughness: 0.47, metalness: 0.46 })
  const slot = new T.MeshStandardMaterial({ color: 0x181818, roughness: 0.7 })
  for (const x of [-23.12, 0, 23.12])
    for (const sign of [-1, 1]) {
      const z = 13.25 * sign
      box(rack, x, 38, z, 1.43, 76, 1.24, iron, 0.05)
      box(rack, x, 0.24, z, 1.76, 0.48, 1.47, 'black', 0.085)
      // Paired keyhole rows and shelf clips on the powder-coated uprights.
      for (let k = 0; k < 24; k++)
        for (const side of [-1, 1]) {
          const px = x + 0.32 * side,
            y = 4.35 + k * 3.05
          box(rack, px, y, z + sign * 0.63, 0.2, 0.71, 0.032, slot)
          box(rack, px, y + 0.33, z + sign * 0.63, 0.32, 0.28, 0.032, slot)
        }
    }
  for (let j = 0; j <= 4; j++) {
    const y = 2.9 + 17.94 * j
    for (const side of [-1, 1]) {
      box(rack, side * 11.56, y, 0, 23.05, 0.56, 25.18, 0x756959, 0.052)
      for (const s of [-1, 1]) {
        box(rack, side * 11.56, y - 0.41, s * 13.25, 21.68, 1.52, 0.57, iron, 0.065)
        box(rack, side * 11.56, y - 0.15, s * 12.82, 21.68, 0.45, 0.34, iron)
        box(rack, side * 11.56, y - 0.59, s * 6.5, 22.51, 0.64, 0.71, iron)
      }
    }
    for (const x of [-23.12, 0, 23.12]) box(rack, x, y - 0.41, 0, 0.67, 1.5, 25.22, iron, 0.055)
  }
  const pad = item(
    'Pattern Mat',
    'furniture',
    studio,
    319,
    0,
    60.5,
    pi / 2,
    '40 × 70 inch sewing mat. Owner-provided dimensions, long edge parallel to the steel shelves.',
  )
  // Rasterize the rulers to prevent sub-pixel lines flickering in overhead views.
  const grid = texture(960, 1680, (g, w, h) => {
    g.fillStyle = '#efd5c8'
    g.fillRect(0, 0, w, h)
    for (const axis of [0, 1]) {
      const total = axis ? 70 : 40
      const long = axis ? w : h
      const mark = (a, b, c, d) => (axis ? g.fillRect(b, a, d, c) : g.fillRect(a, b, c, d))
      for (let i = 1; i < total; i++) {
        g.fillStyle = i % 6 ? '#be8079' : '#b5706a'
        mark(i * 24, 24, i % 6 ? 0.9 : 1.7, long - 48)
        for (let k = 0; k < 4 && i < total - 1; k++) {
          const length = k === 0 ? 9 : k === 2 ? 6 : 3
          mark(i * 24 + 6 * k, 24 - length, 1, length)
          mark(i * 24 + 6 * k, long - 24, 1, length)
        }
        if (i % 3 === 0) {
          g.font = '12px sans-serif'
          g.textAlign = 'center'
          g.fillText?.(String(i), axis ? 11 : i * 24, axis ? i * 24 : 12)
        }
      }
    }
  })
  box(pad, 0, 0.045, 0, 40, 0.09, 70, new T.MeshStandardMaterial({ map: grid, roughness: 0.91 }))
}

// Station L open rolling frame, H3C and AMS 3H. Both station trays clear
// the vertical posts. The front glass and hood have separate pivots.
function printStation() {
  const root = item(
    'Bambu H3C & Station L',
    'equipment',
    studio,
    352.25,
    0,
    20.4,
    0,
    'Bambu H3C, AMS 3H and open Station L. Catalog envelope in millimeters. Tray clearances and internal parts are approximate.',
  )
  const w = mm(494),
    d = mm(600),
    h = mm(570)
  shade(root, 0, 0.055, 0, w + 8, d + 8, 0.34)
  for (const side of [-1, 1])
    for (const end of [-1, 1]) {
      const x = side * (w / 2 - 0.51),
        z = end * (d / 2 - 0.63)
      box(root, x, h / 2 + 0.8, z, 0.95, h - 2, 1.18, 'steel', 0.09)
      rod(root, [x - 0.47, 0.94, z], [x + 0.47, 0.94, z], 0.94, 'black')
      box(root, x, 1.9, z, 1.2, 0.51, 1.98, 'steel', 0.12)
    }
  for (const sign of [-1, 1]) {
    box(root, sign * (w / 2 - 0.42), 2.42, 0, 0.67, 1.3, d, 'steel')
    box(root, 0, 2.42, sign * (d / 2 - 0.41), w, 1.3, 0.59, 'steel')
  }
  box(root, 0, h - 0.43, 0, w, 0.86, d, 'steel', 0.16)
  for (let i = 0; i < 2; i++) {
    const tray = group(root, 0, 3.27 + 9.1 * i, 0)
    box(tray, 0, 0.08, 0, w - 2.51, 0.16, d - 0.82, 'steel')
    for (const s of [-1, 1]) {
      box(tray, (s * (w - 2.69)) / 2, 1.34, 0, 0.17, 2.6, d - 0.82, 'steel')
      box(tray, 0, 1.34, (s * (d - 1)) / 2, w - 2.51, 2.6, 0.18, 'steel', 0.075)
      box(root, (s * (w - 2.19)) / 2, 4.2 + 9.1 * i, 0, 0.18, 0.65, d - 1.3, 'black')
    }
    motion(tray, i ? 'Top Tray' : 'Bottom Tray', 'slide', 'z', 17.25)
  }
  const printer = group(root, 0, h, 0)
  const pw = mm(493),
    pd = mm(571),
    ph = mm(587)
  const dark = 0x272e34,
    alloy = 0xc5c8c7
  box(printer, 0, 0.64, 0, pw, 1.28, pd, 'black', 0.26)
  box(printer, 0, ph - 0.6, 0, pw, 1.2, pd, dark, 0.36)
  box(printer, 0, ph / 2, -pd / 2 + 0.62, pw - 1.4, ph - 2, 1.23, dark)
  for (const s of [-1, 1]) {
    box(printer, s * (pw / 2 - 0.42), ph / 2, -0.38, 0.84, ph - 1.5, pd - 0.77, dark, 0.16)
    box(printer, s * (pw / 2 - 0.56), ph / 2, pd / 2 - 0.44, 1.12, ph - 1.5, 0.83, alloy, 0.12)
    cyl(printer, s * 7.33, 10, -7.55, 0.24, 18.9, 'chrome')
  }
  box(printer, 0, 1.09, pd / 2 - 0.4, pw, 0.77, 0.78, alloy, 0.12)
  box(printer, 0, ph - 1.56, pd / 2 - 0.47, pw, 3.08, 0.92, alloy, 0.14)
  box(printer, 0, 10.3, -1, 14.9, 0.78, 15.72, 'steel', 0.23)
  box(printer, 0, 10.72, -1, 13.1, 0.11, 12.64, 0x847056)
  for (let i = 0; i < 8; i++) {
    box(printer, (i - 3.5) * 1.9, 17.4, 6.32, 1.55, 2.95, 2.34, 'screen', 0.19)
    cyl(printer, (i - 3.5) * 1.9, 15.58, 6.32, 0.12, 0.74, 'brass', 10, 0.36)
  }
  const smoke = new T.MeshStandardMaterial({
    color: 0x364354,
    roughness: 0.19,
    metalness: 0.26,
    opacity: 0.38,
    transparent: true,
    depthWrite: false,
  })
  // Guide bars, carriage, Z screws and toolhead cooling slots behind the smoked front.
  for (const x of [-7.94, 7.94]) {
    cyl(printer, x, 10.4, 7.9, 0.167, 18.1, 'chrome', 12)
    cyl(printer, x, 10.2, 7.9, 0.342, 1.16, 'black', 12)
    box(printer, x, 10.3, -0.34, 0.83, 0.57, 17.5, 'steel', 0.095)
  }
  for (const y of [16.55, 18.53]) rod(printer, [-8.8, y, 5.1], [8.8, y, 5.1], 0.185, 'steel')
  for (let i = 0; i < 8; i++)
    for (let row = 0; row < 4; row++)
      box(printer, (i - 3.5) * 1.9, 17 + row * 0.31, 7.51, 1, 0.113, 0.095, 0x566068)
  box(printer, 0, 9.96, 6.77, 13.84, 0.52, 0.31, 'black', 0.074)
  const door = group(printer, -pw / 2 + 1.11, 10.68, pd / 2 - 0.09)
  box(door, (pw - 2.25) / 2, 0, 0, pw - 2.25, 18.21, 0.15, smoke)
  for (const s of [-1, 1]) box(door, (pw - 2.25) / 2, s * 8.87, 0.04, pw - 2.25, 0.43, 0.19, dark)
  box(door, pw - 2.67, 0, 0.21, 0.59, 3.72, 0.51, 'black', 0.11)
  motion(door, 'Printer Door', 'rotate', 'y', -1.54)
  const control = group(printer, -5.2, ph - 1.6, pd / 2 + 0.26)
  control.rotation.x = -0.52
  box(control, 0, 0, 0, 5.3, 2.89, 0.57, 'black', 0.2)
  box(control, 0, 0, 0.305, 4.89, 2.47, 0.06, 'screen', 0.03)
  box(control, -1.73, 0.66, 0.35, 1.02, 0.18, 0.03, 0x61d1aa)
  for (let i = 0; i < 3; i++) {
    box(control, -1.34, -0.03 - i * 0.34, 0.35, 1.78, 0.072, 0.03, 0x918f89)
    box(control, 1.97, 0.71 - i * 0.68, 0.35, 0.26, 0.32, 0.03, 'steel', 0.013)
  }
  // Double latch and narrow lip around the glass front.
  for (const y of [3, 17]) cyl(printer, -pw / 2 + 1.08, y, pd / 2, 0.22, 1.42, dark, 12)
  const ams = group(printer, 0, ph, 0)
  const aw = mm(480),
    ad = mm(562),
    ah = mm(1016) - ph
  box(ams, 0, 0.44, 0, aw, 0.88, ad, dark, 0.19)
  box(ams, 0, 7.65, 0, aw, 1.25, ad, dark, 0.33)
  box(ams, 0, 3.96, ad / 2 - 0.16, aw, 6.45, 0.3, smoke)
  box(ams, 0, 7.8, -ad / 2 + 0.73, aw, 14, 1.36, dark)
  for (const s of [-1, 1]) box(ams, s * (aw / 2 - 0.31), 4, 0, 0.62, 7.3, ad - 0.74, dark, 0.18)
  for (const s of [-1, 1])
    for (let i = 0; i < 5; i++) {
      box(ams, (i - 2) * 3.36, 3.89, s * 5.28, 3, 5.34, 7.2, 0x343d48, 0.48)
    }
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 3.94
    rod(
      ams,
      [x - 1.22, 12.38, 4],
      [x + 1.22, 12.38, 4],
      3.76,
      [0xebdec9, 0x3f6798, 0xf0bc3d, 0x373738][i],
    )
    for (const s of [-1, 1]) rod(ams, [x + 1.24 * s, 12.38, 4], [x + 1.39 * s, 12.38, 4], 3.98, 0x5f686d)
  }
  const hood = group(ams, 0, 8.24, -ad / 2)
  box(hood, 0, (ah - 8.26) / 2, ad / 2, aw, ah - 8.26, ad, smoke, 2.86)
  box(hood, 0, 0.21, ad - 0.3, aw - 0.62, 0.46, 0.53, dark, 0.13)
  for (const side of [-1, 1]) box(hood, side * 6.48, 0.32, ad + 0.11, 1.43, 0.66, 0.41, 'black', 0.11)
  motion(hood, 'AMS Lid', 'rotate', 'x', -1.05)
}

function machine(parent, x, z, serger = false) {
  const unit = group(parent, x, 0, z)
  const width = serger ? 12 : 19,
    depth = serger ? 11.2 : 8.33
  box(unit, 0, 1.04, 0, width, 2.08, depth, 'white', 0.61)
  const shaft = serger ? 3.5 : 6.24
  box(unit, shaft, 6.9, -0.41, 5.12, 12.4, depth - 0.83, 'ceramic', 0.91)
  box(unit, 0, 11.49, -0.64, width - 1.43, 4.44, depth - 1.74, 'white', 0.8)
  const n = serger ? -3 : -6.65
  box(unit, n, 9.2, -0.6, 3.35, 6.41, 4.46, 'white', 0.44)
  box(unit, n, 2.13, 0.49, 3, 0.11, 3.8, 'steel')
  cyl(unit, n, 4.78, 0.65, 0.124, 2.73, 'chrome', 10)
  cyl(unit, n, 2.95, 0.65, 0.036, 1.09, 'chrome', 8)
  rod(unit, [n, 3.58, 0.65], [n + 0.47, 3.58, 0.65], 0.126, 'steel')
  for (const s of [-1, 1]) {
    box(unit, n + s * 0.18, 2.51, 0.91, 0.19, 0.16, 1.12, 'chrome', 0.046)
    for (let i = 0; i < 6; i++)
      box(unit, n + s * 1.02, 2.19, -0.48 + i * 0.35, i % 2 ? 0.22 : 0.44, 0.036, 0.052, 0x525b60)
  }
  for (let i = 0; i < 8; i++)
    box(unit, shaft + 2.56, 6.15 + i * 0.27, -0.72, 0.09, 0.079, 2.82, 0x9b9e9f)
  box(unit, n, 8.26, 1.65, 0.45, 1.78, 0.16, 'steel', 0.043)
  box(unit, n, 2.32, 0.55, 0.88, 0.22, 1.78, 'steel')
  rod(unit, [width / 2 - 0.86, 10.6, -1], [width / 2 + 0.27, 10.6, -1], 1.34, 'white')
  rod(unit, [width / 2 + 0.29, 10.6, -1], [width / 2 + 0.42, 10.6, -1], 0.72, 0x829cae)
  if (serger) {
    for (let i = 0; i < 4; i++) {
      const px = i * 2.25 - 3.48
      rod(unit, [px, 11.52, 3.87], [px, 11.52, 4.39], 0.68, [0x83aa9d, 0x638bba, 0xd0a044, 0xb87678][i])
      cyl(unit, px, 15.07, -3.49, 0.069, 3, 'steel')
    }
    cyl(unit, 0, 17.8, -4, 0.105, 8.9, 'chrome')
    box(unit, 0, 22.1, -4, 10.58, 0.28, 0.56, 'white', 0.13)
    for (let i = 0; i < 4; i++) {
      const loop = put(
        unit,
        new T.TorusGeometry(0.33, 0.061, 5, 15),
        'chrome',
        i * 2.25 - 3.48,
        22.53,
        -4,
      )
      loop.rotation.x = 0.24
    }
  } else {
    box(unit, shaft, 9.5, 3.62, 3.13, 4.39, 0.14, 'screen', 0.06)
    for (let i = 0; i < 4; i++)
      box(unit, shaft - 1.12 + i * 0.75, 6.43, 3.56, 0.51, 0.39, 0.22, 0xa0b4be, 0.085)
    for (let i = 0; i < 4; i++) {
      box(unit, shaft - 0.42, 10.78 - i * 0.56, 3.7, 1.43, 0.16, 0.046, i === 0 ? 0x89c5bc : 0x6c7881)
      box(unit, shaft + 0.91, 10.78 - i * 0.56, 3.7, 0.36, 0.26, 0.046, 0xc4cdd1)
    }
    rod(unit, [-0.7, 14.9, -0.2], [1.41, 14.9, -0.2], 0.39, 'ceramic')
    box(unit, 0.5, 14.24, -2.2, 6, 0.99, 1.22, 'ceramic', 0.43)
  }
}
function sewing() {
  const desk = item(
    'Sewing Workstation',
    'furniture',
    studio,
    337.2,
    0,
    127.15,
    north,
    'A dark worktop with an overlocker and domestic sewing machine. Footprint and travel estimated.',
  )
  const width = 49,
    depth = 21.4
  shade(desk, 0, 0.055, 0, width + 6, depth + 7, 0.24)
  box(desk, 0, 29.22, 0, width, 1.36, depth, 0x56504a, 0.12)
  box(desk, 0, 26.82, -1.96, width - 4, 3.24, 2.1, 'black', 0.14)
  for (const s of [-1, 1]) {
    const x = s * (width / 2 - 4.3)
    box(desk, x, 0.88, 0, 2.78, 1.13, 20.3, 'black', 0.19)
    box(desk, x, 10.9, -0.62, 2.68, 19.6, 3.15, 'black', 0.09)
    box(desk, x, 23, -0.62, 2.42, 10.8, 2.88, 'steel', 0.07)
    box(desk, x, 28.03, -0.62, 3.35, 1.09, 17.3, 'black', 0.15)
    for (const t of [-1, 1]) cyl(desk, x, 0.25, t * 8.9, 0.72, 0.5, 'black')
  }
  const pair = group(desk, 0, 29.9, 0)
  pair.userData.equipment = true
  machine(pair, -10, 0.52)
  machine(pair, 12.2, 1, true)
  const chair = item(
    'Studio Chair',
    'furniture',
    studio,
    337.3,
    0,
    102.6,
    0.09,
    'Simplified upholstered working chair, without the draped fabric.',
  )
  shade(chair, 0, 0.055, 0, 29, 28, 0.32)
  cyl(chair, 0, 8.2, 0, 1.35, 11.6, 'black')
  cyl(chair, 0, 15, 0, 0.98, 5.77, 'chrome')
  for (let i = 0; i < 5; i++) {
    const branch = group(chair, 0, 0, 0, (i * 2 * pi) / 5)
    rod(branch, [0, 4, 0], [0, 2.49, 11.79], 0.71, 'black')
    cyl(branch, 0, 2.09, 11.79, 0.41, 1.8, 'steel', 12)
    for (const s of [-1, 1]) {
      rod(branch, [s * 0.21, 1.31, 11.79], [s * 0.88, 1.31, 11.79], 1.28, 'black')
      rod(branch, [s * 0.88, 1.31, 11.79], [s * 0.93, 1.31, 11.79], 0.55, 0x454748)
    }
  }
  box(chair, 0, 16.5, -0.9, 9.5, 1.76, 9.9, 'black', 0.55)
  rod(chair, [3, 16.36, -1], [9.43, 15.07, 0.42], 0.213, 'steel')
  box(chair, 9.31, 15.04, 0.64, 1.63, 0.56, 3.29, 'black', 0.26)
  const upholstery = woven(0x645f5a)
  pad(group(chair, 0, 18.22, 0), upholstery, 19.83, 3.68, 19, 0.32, true)
  const rest = group(chair, 0, 17.58, -8.02)
  rest.rotation.x = -0.134
  box(rest, 0, 7, -0.3, 4.24, 14.2, 1.7, 'black', 0.7)
  const bolster = group(rest, 0, 13.3, 0)
  bolster.rotation.x = pi / 2
  pad(bolster, upholstery, 18.4, 3.31, 21, 0.5, true)
  for (const s of [-1, 1]) cyl(rest, s * 2.17, 23, -0.85, 0.19, 4, 'steel', 12)
  const headrest = group(rest, 0, 25.66, 0.65)
  headrest.rotation.x = pi / 2
  pad(headrest, upholstery, 12.21, 3.38, 5.73, 0.73, true)
  // One pegboard and one circular black-and-gold print seen above the units.
  const board = item('Studio Pegboard', 'furniture', studio, 295.7, 63, 137.94, north)
  box(board, 0, 0, 0, 28.75, 22.12, 0.5, 'white', 0.2)
  for (let j = 0; j < 10; j++)
    for (let i = 0; i < 16; i++) {
      box(board, (i - 7.5) * 1.68, (j - 4.5) * 2.08, 0.264, 0.213, 0.84, 0.04, 0xb5b3ae)
    }
  for (const x of [-11, -7.7, 5.7, 11.1]) {
    rod(board, [x, 1.3, 0.31], [x, 0.07, 2.6], 0.105, 'steel')
    rod(board, [x, 0.07, 2.6], [x, 0.49, 2.6], 0.105, 'steel')
  }
  const picture = item('Gold Disc Print', 'furniture', studio, 337, 65.1, 137.98, north)
  box(picture, 0, 0, 0, 24.4, 24.4, 1.15, 'black', 0.11)
  box(picture, 0, 0, 0.58, 23.43, 23.43, 0.09, 'white')
  rod(picture, [0, 0, 0.63], [0, 0, 0.74], 9.3, 0x3e372d)
  for (let i = 0; i < 54; i++) {
    const a = i * 2.4,
      r = 8.27 * Math.sqrt(i / 53)
    const circ = put(
      picture,
      new T.TorusGeometry(0.75 + (i % 4) * 0.09, 0.074, 4, 12),
      'brass',
      r * Math.cos(a),
      r * Math.sin(a),
      0.81,
    )
    circ.rotation.set(0.16 * (i % 2), 0.14 * (i % 3), a)
  }
}

export default function build() {
  platform()
  bedroomStorage()
  storage()
  printStation()
  sewing()
}
