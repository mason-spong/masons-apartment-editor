import { streetDetails } from './streetDetails.js'
import { trees } from './trees.js'
import { plantings } from './plantings.js'
import { lawnSurface, gardenPaths } from './lawn.js'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

// Surroundings are illustrative. All model dimensions are in inches.
// Exterior meshes are never part of the editable home or exported GLB.
export function exterior(onLoad) {
  const build = buildExterior(onLoad)
  let part
  do part = build.next()
  while (!part.done)
  return part.value
}

export function* buildExterior(onLoad) {
  const root = new T.Group(),
    upper = new T.Group()
  root.name = 'Aster Row and garden court'
  upper.name = 'Upper apartment and covered passage'
  root.upper = upper
  root.add(upper)
  const pi = Math.PI,
    rad = pi / 2,
    ground = -21

  let seed = 793881
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const pick = (arr) => arr[Math.floor(random() * arr.length)]
  const V = (...a) => new T.Vector3(...a)
  const solid = new T.MeshStandardMaterial({ roughness: 0.89 })
  const glass = new T.MeshStandardMaterial({ roughness: 0.29, metalness: 0.2 })
  const warm = new T.MeshStandardMaterial({
    roughness: 0.5,
    emissive: 0xffc684,
    emissiveIntensity: 0,
  })
  const lights = new T.MeshStandardMaterial({ emissive: 0xffdfa7, emissiveIntensity: 0.25 })
  const plain = new T.BoxGeometry()
  const softBox = new RoundedBoxGeometry(1, 1, 1, 1, 0.15)
  const tube = new T.CylinderGeometry(0.5, 0.5, 1, 9)
  const branch = new T.CylinderGeometry(0.32, 0.5, 1, 7)
  const leafPatch = new T.PlaneGeometry()
  const contact = new T.MeshBasicMaterial({ transparent: true, opacity: 0.44, depthWrite: false })
  function canvas(size, paint) {
    const c = document.createElement('canvas')
    c.width = c.height = size
    paint(c.getContext('2d'), size)
    const t = new T.CanvasTexture(c)
    t.colorSpace = T.SRGBColorSpace
    t.anisotropy = 4
    return t
  }
  // Preserve the established layout seed independently of texture resolution.
  const layoutSeed = seed
  const barkSurface = new T.MeshStandardMaterial({
    roughness: 0.96,
    map: canvas(512, (g, n) => {
      g.fillStyle = '#d4d2c8'
      g.fillRect(0, 0, n, n)
      g.lineCap = 'round'
      for (let i = 0; i < 2400; i++) {
        const x = random() * n,
          y = random() * n
        const w = 0.4 + random() ** 3 * 11,
          h = 5 + 12 * w * random()
        const drift = (random() - 0.5) * 12,
          twist = (random() - 0.5) * 17
        g.strokeStyle = pick(['#31292145', '#fffce952', '#634f3942', '#53443544', '#fffde048'])
        g.lineWidth = w
        // Continue the same strokes across both seams of the bark map.
        for (const dx of x < 24 ? [0, n] : x > n - 24 ? [0, -n] : [0]) {
          for (const v of y < w ? [y, y + n] : y + h + w > n ? [y, y - n] : [y]) {
            g.beginPath()
            g.moveTo(x + dx, v)
            g.bezierCurveTo(
              x + dx + twist,
              v + 0.35 * h,
              x + dx - twist,
              v + 0.55 * h,
              x + dx + drift,
              v + h,
            )
            g.stroke()
          }
        }
      }
    }),
  })
  barkSurface.bumpMap = barkSurface.map
  barkSurface.bumpScale = 0.21
  seed = layoutSeed
  contact.map = canvas(128, (g) => {
    const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64)
    grad.addColorStop(0, 'rgba(18,27,12,.92)')
    grad.addColorStop(0.53, 'rgba(18,27,12,.65)')
    grad.addColorStop(1, 'rgba(18,27,12,0)')
    g.fillStyle = grad
    g.fillRect(0, 0, 128, 128)
  })
  // Instance by geometry and finish, including repeated architecture details.
  let parent = root,
    transform = new T.Matrix4()
  const cache = new Map(),
    colors = new Map(),
    temp = new T.Object3D()
  function at(x, z, yaw, build) {
    const prev = transform
    transform = prev.clone().multiply(new T.Matrix4().makeRotationY(yaw).setPosition(x, 0, z))
    build()
    transform = prev
  }
  function put(geo, x, y, z, w, h, d, tint, mat = solid, rotation) {
    const key = [parent.id, geo.id, mat.id].join('/')
    if (!cache.has(key)) cache.set(key, { parent, geo, mat, instances: [] })
    temp.position.set(x, y, z)
    temp.scale.set(w, h, d)
    if (rotation?.isQuaternion) temp.quaternion.copy(rotation)
    else temp.rotation.set(...(rotation || [0, 0, 0]), 'YXZ')
    temp.updateMatrix()
    if (!colors.has(tint)) colors.set(tint, new T.Color(tint))
    cache.get(key).instances.push([transform.clone().multiply(temp.matrix), colors.get(tint)])
  }
  const box = (...args) => put(plain, ...args)
  const round = (...args) => put(softBox, ...args)
  const post = (x, y, z, w, h, c) => put(tube, x, y, z, w, h, w, c)
  function rod(a, b, d, c, taper = false, wood = null) {
    const dir = V(...b).sub(V(...a))
    const p = V(...a).lerp(V(...b), 0.5)
    put(
      wood || (taper ? branch : tube),
      p.x,
      p.y,
      p.z,
      d,
      dir.length(),
      d,
      c,
      wood ? barkSurface : solid,
      new T.Quaternion().setFromUnitVectors(V(0, 1, 0), dir.normalize()),
    )
  }
  function shade(x, z, w, d, y = ground + 0.4) {
    put(leafPatch, x, y, z, w, d, 1, 0xffffff, contact, [-rad, 0, 0])
  }
  const plaster = 0xe3dac8,
    trim = 0xf1ebdc,
    fascia = 0xe1ddce,
    slate = 0x6b6c63,
    tread = 0x797671,
    paving = 0xd0c8b8
  // Distant walls sit beyond the apartment shadow map. Bake the soffit and
  // foundation falloff into the plaster so both remain visible in Walk.
  const facadeSeed = seed
  const stucco = new T.MeshStandardMaterial({
    roughness: 0.96,
    map: canvas(512, (g, n) => {
      const image = g.getImageData(0, 0, n, n)
      for (let j = 0; j < n; j++) {
        const v = j / n
        const value = 209 - 148 * Math.exp(-v * 16) - 113 * Math.exp((v - 1) * 9)
        for (let i = 0; i < n; i++) {
          const k = (j * n + i) * 4
          const grain = 34 * (random() - 0.5) + 2 * Math.sin(i * 0.6 + v)
          image.data[k] = image.data[k + 1] = image.data[k + 2] = value + grain
          image.data[k + 3] = 255
        }
      }
      g.putImageData(image, 0, 0)
    }),
  })
  // A muted sky and broken treeline reflected over the interior shade.
  const reflection = canvas(256, (g, n) => {
    const sky = g.createLinearGradient(0, 0, 0, n)
    sky.addColorStop(0, '#71848c')
    sky.addColorStop(0.13, '#daedfa')
    sky.addColorStop(0.56, '#8e9a9d')
    sky.addColorStop(1, '#434e50')
    g.fillStyle = sky
    g.fillRect(0, 0, n, n)
    for (let i = 0; i < 1200; i++) {
      const x = random() * n
      const y = 93 + 42 * Math.sin(x * 0.022 - 1) + 93 * random()
      g.fillStyle = pick(['#192b2b52', '#2b332649', '#90968144'])
      g.beginPath()
      g.ellipse(x, y, 1 + random() * 8, 1 + random() * 4, random() * pi, 0, 2 * pi)
      g.fill()
    }
    for (let i = 0; i < n; i += 10) {
      g.fillStyle = '#fff2da28'
      g.fillRect(0, i, n, 7)
    }
  })
  const panes = new T.MeshStandardMaterial({ map: reflection, roughness: 0.32, metalness: 0.28 })
  warm.map = warm.emissiveMap = reflection
  seed = facadeSeed
  function windowPane(x, y, z, w, h, div = 2, lit = false) {
    const tint = pick([0x3a5365, 0xaeafb0, 0x556775, 0xc3b899, 0xd1dfe5])
    const sash = 0xd7d4c8
    // Shadow under each projecting sill and recessed trim.
    box(x, y - h / 2 - 4.15, z + 0.53, w + 4, 2.2, 0.88, 0x82776c)
    box(x + 1.2, y + 0.4, z + 0.47, w + 5.8, h + 5, 0.7, 0x6d665a)
    box(x, y - 1.8, z + 0.25, w + 6, h + 8, 0.8, 0x81735f)
    box(x, y, z + 0.7, w + 3, h + 3, 0.9, 0x464841)
    box(x, y, z + 1.4, w - 2, h - 2, 0.62, tint, lit ? warm : panes)
    for (const s of [-1, 1]) {
      box(x + (s * w) / 2, y, z + 2.8, 2.6, h + 3, 4.6, sash)
      box(x, y + (s * h) / 2, z + 2.8, w, 2.5, 4.6, sash)
    }
    for (let j = 1; j < div; j++) box(x + w * (j / div - 0.5), y, z + 3.1, 1.65, h, 2.5, sash)
    box(x, y - 1, z + 3, w, 1.5, 2.4, sash)
    box(x, y - h / 2 - 2, z + 3.4, w + 7, 2.6, 7, 0xb6ad9c)
    if (random() > 0.3) {
      const count = y === 160 ? 3 + Math.floor(3 * random()) : 1 + Math.floor(5 * random())
      const drop = (h - 4) * (count / 5) ** 2 * 0.94
      box(x, y + (h - drop) / 2 - 1.5, z + 1.87, w - 2.5, drop, 0.22, w > 80 ? 0xd7cdbc : 0xc0c8bf)
      for (let j = 0; j < count; j++)
        box(x, y + h / 2 - 1.5 - (drop * (j + 1)) / count, z + 2.1, w - 2.5, 0.9, 0.24, 0x646967)
    }
  }
  const roofGeo = new T.BufferGeometry()
  const A = [-0.5, 0, 0.5],
    B = [0.5, 0, 0.5],
    C = [0.5, 0, -0.5],
    D = [-0.5, 0, -0.5],
    E = [-0.29, 1, 0],
    F = [0.29, 1, 0]
  roofGeo.setAttribute(
    'position',
    new T.Float32BufferAttribute([A, B, F, A, F, E, B, C, F, C, D, E, C, E, F, D, A, E].flat(), 3),
  )
  roofGeo.computeVertexNormals()
  function roof(x, z, w, d) {
    box(x, 203, z, w + 26, 3, d + 26, 0x776f60)
    box(x, 207, z, w + 27, 6, d + 27, 0xbab2a1)
    box(x, 211, z, w + 30, 2.4, d + 30, 0x454640)
    put(roofGeo, x, 212, z, w + 30, 29, d + 30, slate)
    for (let i = -1; i <= 1; i += 2) post(x + i * w * 0.22, 236, z + 69, 6, 23, 0x8f8c7c)
  }
  function steps(x, z, count = 3) {
    for (let i = 0; i < count; i++) {
      box(x, -10.5 - i * 3.5, z + 6 + 12 * i, 52, 21 - i * 7, 12, tread)
      box(x, -0.55 - i * 7, z + 11.7 + i * 12, 52, 1.15, 1.5, 0x535651)
    }
    for (const s of [-1, 1]) {
      const u = x + s * 25
      rod([u, 35, z], [u, 35 - 7 * count, z + 12 * count], 1.65, trim)
      post(u, 16.5, z + 1, 1.4, 36, trim)
      post(u, ground + 18, z + 12 * count - 1, 1.4, 36, trim)
    }
  }
  function portal(z) {
    for (const s of [-1, 1]) {
      box(36 * s, 32, z + 18, 8, 106, 37, 0xb4ad9e)
      box(31.8 * s, 28, z + 17, 1, 97, 33, 0x6c675f)
      box(20 * s, 21, z + 6, 3, 84, 4, 0x938d7f)
    }
    box(0, 81, z + 18, 80, 14, 37, 0xaba497)
    box(0, 88, z + 19, 88, 4, 43, 0xdad0bb)
    box(0, 91, z + 19, 89, 2, 44, 0x666457)
    box(0, 27, z + 2, 65, 96, 5, 0x383834)
    box(0, 20, z + 5, 39, 82, 4, 0x52564d)
    box(0, 41, z + 7.6, 26, 27, 1, 0x768082, warm)
    box(14, 15, z + 9, 2, 8, 4, 0xad9672)
    box(0, 76, z + 36, 12, 3, 6, 0xffffff, lights)
    box(0, ground + 0.3, z + 24, 69, 2, 48, paving)
    post(-39, ground + 11, z + 57, 3, 22, 0x414444)
    box(-39, ground + 24, z + 57, 5, 4, 5, 0xffe5b1, lights)
    box(-39, ground + 26.5, z + 57, 6, 1.1, 6, 0x343330)
    // Enamel post boxes and a brass intercom inset beneath the canopy.
    for (let i = 0; i < 3; i++) {
      box(27, 21 + i * 8, z + 8, 9, 7.2, 4, 0x5a655f)
      box(27, 22 + i * 8, z + 10.3, 6.6, 1, 0.9, 0x282d2e)
      box(27, 20 + i * 8, z + 10.3, 3, 1, 0.8, 0xe2d9cb)
    }
    box(-35, 34, z + 37.4, 5, 8, 1.7, 0x9d8961)
  }
  function block(x, z, yaw, w = 880, d = 308, base = plaster, entry = true) {
    at(x, z, yaw, () => {
      box(0, 92, 0, w, 226, d, base, stucco)
      box(0, -14, 0, w + 1, 14, d + 1, 0x857e6f)
      roof(0, 0, w, d)
      for (const r of [0, pi])
        at(0, 0, r, () => {
          for (const s of [-1, 1]) {
            const n = Math.floor(w / 227)
            for (let i = 0; i < n; i++) {
              const xc = s * (70 + ((w / 2 - 88) * (i + 0.5)) / n)
              const width = i === 0 ? 88 : i === 1 ? 43 : 55
              for (const y of [52, 160])
                windowPane(xc, y, d / 2, width, i === 0 ? 53 : 47, i === 0 ? 3 : 2, random() < 0.21)
            }
            post(s * (w / 2 - 9), 92, d / 2 + 2, 3.1, 219, 0xada495)
          }
          if (entry) {
            portal(d / 2)
            windowPane(0, 149, d / 2, 48, 57, 3, true)
          }
        })
      for (const s of [-1, 1])
        at(0, 0, s * rad, () => {
          if (x === -262 && s === 1) return
          for (const y of [53, 161]) windowPane(0, y, w / 2, 44, 42, 2, random() < 0.21)
        })
      shade(0, 0, w * 1.4, d * 1.45)
    })
  }
  // Shared hall on the apartment's -X side. The stair rises toward the
  // decorative front window. A parallel passage leads to the garden exit.
  const mat = 0x55554d
  box(-43.5, -10.5, 59, 77, 21, 128, tread)
  box(-28.5, -10.5, 218, 107, 21, 190, tread)
  box(-54, -10.5, 323, 56, 21, 20, tread)
  box(197, -11.75, 151, 406, 15.5, 312, 0xb4ad9b)
  box(114, -11.75, 320, 180, 15.5, 26, 0xb4ad9b)
  box(-28, -20, 360, 103, 2, 54, tread)
  box(-81, 48, 189, 5, 98, 341, plaster)
  box(-27, 48, 272, 5, 98, 142, plaster)
  box(-28, 42, 340, 6, 85, 5, 0x8a8175)
  box(-54, 41, 321, 47, 83, 5, plaster)
  box(-55, 48, 325, 22, 29, 2, trim)
  box(-55, 49, 326, 17, 22, 2, 0xb2b7b2)
  box(-77, 43, 181, 5, 86, 41, trim)
  box(-74, 41, 181, 2, 81, 35, 0xf7f4e9)
  box(-72.7, 36, 167, 1.3, 4, 2.5, slate)
  rod([-71, 36, 167], [-71, 36, 171], 0.92, slate)
  rod([-73, 58, 181], [-72.6, 58, 181], 0.6, slate)
  box(-78.2, 2, 110, 1, 4, 225, mat)
  box(-78.2, 2, 269, 1, 4, 102, mat)
  box(-3, 0.4, 175, 24, 0.75, 35, mat)
  box(-60, 0.4, 181, 23, 0.75, 32, 0xaa805e)
  box(22, 45, 359, 6, 129, 53, plaster)
  box(-80, 45, 359, 6, 129, 53, plaster)
  for (let i = 0; i < 3; i++) box(-2, -10.5 - 3.5 * i, 319 + i * 12, 45, 21 - 7 * i, 12, tread)
  for (let i = 0; i < 15; i++) box(-54, 3.6 * (i + 1), 216 + i * 9, 44, 7.2 * (i + 1), 9, tread)
  rod([-32, 31, 211], [-32, 136, 346], 1.5, trim)
  rod([21, 15, 353], [21, 39, 311], 1.5, slate)
  // Rear opening, steps, white rails and garden path
  box(-30, 42, -2, 6, 85, 6, plaster)
  box(-16, 42, -2, 23, 85, 6, plaster)
  at(-55, -5, pi, () => steps(0, 0))
  parent = upper
  // Span both the passage and apartment with one upstairs volume. A separate
  // hallway strip at 98½ inches would cut into the projecting kitchen ceiling.
  box(159, 152.5, 151, 484, 106, 312, plaster)
  // At the front the lower stair landing stops at the living room wall (X=25).
  box(114.5, 152.5, 320, 179, 106, 26, plaster)
  box(-29, 150, 320, 108, 111, 26, plaster)
  box(-28, 95, 359, 106, 11, 63, plaster)
  box(-28, 102, 359, 118, 4, 76, fascia)
  box(-27, 89, 379, 15, 2, 7, trim, lights)
  box(-42.5, 95, 59, 75, 7, 128, trim)
  box(-28, 95, 214, 105, 7, 182, trim)
  for (const z of [60, 149, 275]) box(z === 60 ? -51 : -5, 91, z, 12, 2, 12, trim, lights)
  windowPane(-29, 157, 333, 74, 61, 3, true)
  for (const s of [-1, 1]) rod([-29, 145, 336], [-29 + 23 * s, 170, 336], 2.2, trim)
  windowPane(117, 163, 333, 124, 49, 3)
  windowPane(280, 163, 307, 48, 49, 2)
  at(401, 198, rad, () => windowPane(0, 164, 0, 42, 43, 2))
  at(0, -5, pi, () => {
    for (const [x, w] of [
      [45, 42],
      [119, 37],
      [209, 38],
      [292, 73],
    ])
      windowPane(-x, 165, 0, w, 43, 2, x === 119)
    box(56, 95, 1, 52, 12, 5, trim)
    box(20, 80, 4, 6, 13, 6, trim, lights)
  })
  roof(160, 151, 482, 312)
  roof(61, 267, 289, 133)
  yield
  parent = root
  block(-262, 164, 0, 360, 338, plaster, false)
  {
    // A walled square around a long common green, with striped cantilever
    // awnings over the windows.
    // Leave a planted side court beyond the en suite window (east wall at 401).
    block(1205, 126, 0, 1008, 330, 0xc6cebc)
    block(1270, -603, rad, 977, 350, 0xe6c49d)
    block(70, -815, 0, 1188, 348, 0xe8bf98)
    block(-871, -342, rad, 1192, 343, 0xd8d5bb)
    for (const side of [-1, 1])
      for (const y of [81, 189])
        for (const [dx, w] of [
          [132, 96],
          [234, 54],
          [335, 64],
          [437, 64],
          [538, 64],
        ]) {
          const x = 70 + side * dx
          for (let j = 0; j < 9; j++) {
            const tint = j % 2 ? 0x58766e : 0xffebc6
            box(x + (w * (j - 4)) / 9, y, -627, w / 9, 1, 30, tint, solid, [0.3, 0, 0])
            box(x + (w * (j - 4)) / 9, y - 7, -613, w / 9, 5, 1, tint)
          }
        }
    for (const x of [-363, 430]) {
      box(x, -3, -465, 158, 5, 26, 0x95664c)
      for (const d of [-60, 60]) box(x + d, -11, -465, 8, 20, 21, 0x313b38)
    }
  }
  yield
  const {
    tree,
    palm,
    finishTrees,
    materials: crowns,
  } = trees({
    put,
    rod,
    shade,
    canvas,
    ground,
    barkSurface,
  })
  const {
    hedge,
    rosette,
    materials: beds,
  } = plantings({ put, rod, shade, canvas, ground, box, at })
  yield
  const { materials: turf } = yield* lawnSurface({ put, rod, shade, canvas, ground, box, onLoad })
  const finishes = [glass, solid, stucco, panes, barkSurface, ...crowns, ...beds, ...turf]
  function path(points, w) {
    const path = new T.CatmullRomCurve3(points.map(([x, z]) => V(x, ground, z)))
    let start = path.getPoint(0)
    for (let i = 1; i <= 28; i++) {
      const p = path.getPoint(i / 28),
        mid = p.clone().lerp(start, 0.5)
      box(
        mid.x,
        ground - 0.32 + (i % 2) * 0.03,
        mid.z,
        w,
        1.8,
        p.distanceTo(start) + 4,
        paving,
        solid,
        [0, Math.atan2(p.x - start.x, p.z - start.z), 0],
      )
      start = p
    }
  }
  for (const [points, width] of gardenPaths) path(points, width)
  box(-55, ground, -70, 48, 1.5, 62, paving)
  yield
  hedge(190, -32, 396, 32, true)
  hedge(-251, -31, 297, 35, true)
  hedge(212, -447, 295, 37)
  hedge(457, -335, 150, 38)
  yield
  {
    hedge(553, 62, 214, 41, true)
    at(672, 181, rad, () => hedge(0, 0, 200, 44))
    // A low path light stays visible from the bathroom after dark.
    post(638, ground + 24, 232, 4, 48, 0x414444)
    box(638, ground + 52, 232, 7, 9, 7, 0xffe5b1, lights)
    box(638, ground + 57, 232, 9, 1.4, 9, 0x343330)
    hedge(803, 322, 190, 32, true)
  }
  hedge(1046, 322, 350, 32)
  hedge(-265, 366, 340, 41, true)
  hedge(133, 357, 192, 26, true)
  hedge(315, 334, 154, 32, true)
  for (const [x, z] of [
    [-95, -56],
    [11, -60],
    [90, -63],
    [349, -61],
    [404, -65],
    [47, 398],
    [115, 395],
    [226, 376],
    [294, 368],
    [429, 270],
    [445, 317],
    [-130, 399],
  ])
    rosette(x, z, 14 + random() * 13)
  yield
  tree(322, -284, 309)
  yield
  tree(-292, -221, 263)
  yield
  tree(518, -293, 264, false)
  yield
  tree(534, 343, 286)
  {
    yield
    tree(568, 154, 178, false)
  }
  yield
  palm(123, 432, 364)
  yield
  tree(-206, 499, 339)
  yield
  tree(427, 612, 245)
  yield
  tree(1117, 615, 337, false)
  yield
  tree(-524, 508, 249, false)
  yield
  palm(828, 368, 421)
  // Aster Row. A two-lane road with a raised curb.
  box(0, ground - 0.5, 891, 7000, 2, 438, 0x63686a)
  for (const z of [670, 1112]) {
    const sign = z === 670 ? -1 : 1
    box(0, ground + 1, z, 7000, 5, 9, 0xc4bcac)
    box(0, ground + 0.49, z - sign * 13, 7000, 0.5, 19, 0x8b8c85)
    for (let i = -35; i <= 35; i++) box(i * 79, ground + 0.25, z + sign * 110, 78.6, 3, 62, paving)
  }
  for (let i = -25; i < 26; i++) box(i * 210, ground + 0.64, 891, 88, 0.25, 4, 0xddc786)
  for (let i = 0; i < 4; i++) box(-28, ground + 0.34, 410 + i * 44, 64, 2.35, 43.6, paving)
  // Cross street and corner
  at(2160, 150, 0, () => {
    box(0, ground - 0.9, -859, 388, 2.4, 2680, 0x63686a)
    for (const side of [-1, 1]) box(230 * side, ground + 0.5, -859, 72, 2, 2680, paving)
  })
  // Loft the rocker, beltline, glasshouse and roof from shared transverse
  // sections. Each profile remains a single instanced draw for all eight cars.
  function loft(sections, contour) {
    const positions = [],
      indices = [],
      sides = contour.length
    for (const [x, low, high, width] of sections) {
      const base = positions.length / 3
      for (const [y, z] of contour) positions.push(x, low + (high - low) * y, width * z)
      if (!base) continue
      for (let j = 0; j < sides; j++) {
        const a = base + j,
          b = base + ((j + 1) % sides)
        indices.push(a - sides, a, b - sides, b - sides, a, b)
      }
    }
    for (const end of [0, sections.length - 1]) {
      const base = end * sides,
        [x, low, high] = sections[end],
        center = positions.length / 3
      positions.push(x, (low + high) / 2, 0)
      for (let j = 0; j < sides; j++) {
        const a = base + j,
          b = base + ((j + 1) % sides)
        if (end) indices.push(center, b, a)
        else indices.push(center, a, b)
      }
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    geo.setIndex(indices)
    geo.computeVertexNormals()
    return geo
  }
  const body = loft(
    [
      [-89, 15, 29, 27],
      [-86, 11, 33.5, 33],
      [-79, 9, 35, 35],
      [-61, 8, 35, 36],
      [-30, 8, 34.5, 36],
      [11, 8, 34, 36],
      [50, 8, 33.5, 36],
      [71, 9, 31, 35.5],
      [83, 11, 28, 33],
      [89, 14, 24, 27],
    ],
    [
      [0, 0.86],
      [0.14, 0.964],
      [0.68, 1],
      [0.81, 0.987],
      [0.95, 0.926],
      [1, 0.68],
      [1, -0.68],
      [0.95, -0.926],
      [0.81, -0.987],
      [0.68, -1],
      [0.14, -0.964],
      [0, -0.86],
    ],
  )
  const cabin = loft(
    [
      [-68, 31, 35.5, 30],
      [-59, 31, 40, 32],
      [-44, 31, 49.5, 33],
      [-34, 31, 53, 34],
      [-18, 31, 54.5, 34],
      [5, 31, 54, 34],
      [14, 31, 52, 34],
      [27, 31, 46, 34],
      [48, 31, 34, 32],
    ],
    [
      [0, 0.998],
      [0.12, 1],
      [0.88, 0.84],
      [1, 0.74],
      [1, -0.74],
      [0.88, -0.84],
      [0.12, -1],
      [0, -0.998],
    ],
  )
  const roofline = loft(
    [
      [-48, 48, 49, 24],
      [-36, 50, 54, 27],
      [-19, 51, 55.5, 27],
      [5, 51, 55, 27],
      [15, 49.8, 53, 27],
      [22, 48, 49, 24],
    ],
    [
      [0, 0.975],
      [0.16, 1],
      [0.58, 0.96],
      [1, 0.57],
      [1, -0.57],
      [0.58, -0.96],
      [0.16, -1],
      [0, -0.975],
    ],
  )
  // The sidewalls, inset hub and alloy spokes share one small wheel tile.
  const wheel = new T.CylinderGeometry(0.5, 0.5, 1, 22)
  const treadCount = wheel.groups[0].count
  for (let i = 0; i < treadCount; i++) wheel.attributes.uv.setXY(wheel.index.getX(i), 0.01, 0.01)
  const tire = new T.MeshStandardMaterial({
    roughness: 0.62,
    map: canvas(128, (g) => {
      g.fillStyle = '#232629'
      g.fillRect(0, 0, 128, 128)
      for (const [r, color] of [
        [58, '#303338'],
        [47, '#22252a'],
        [42, '#bbc0c3'],
        [37, '#404549'],
      ]) {
        g.beginPath()
        g.arc(64, 64, r, 0, 2 * pi)
        g.fillStyle = color
        g.fill()
      }
      g.strokeStyle = '#c5c7c5'
      g.lineWidth = 7
      for (let i = 0; i < 10; i++) {
        const a = (i * pi) / 5
        g.beginPath()
        g.moveTo(64, 64)
        g.lineTo(64 + Math.cos(a) * 39, 64 + Math.sin(a) * 39)
        g.stroke()
      }
      g.beginPath()
      g.arc(64, 64, 11, 0, 2 * pi)
      g.fillStyle = '#828689'
      g.fill()
    }),
  })
  function car(x, z, yaw, c) {
    at(x, z, yaw, () => {
      const y = ground + 1
      const estate = x === -158 || x === -336 || x === 872
      const finish = estate ? 0x24343a : x === 342 ? 0x41515b : 0x344147
      const height = estate ? 1.11 : x === 342 ? 0.954 : 1
      transform
        .multiply(new T.Matrix4().makeTranslation(0, ground, 0))
        .multiply(new T.Matrix4().makeScale(x === 342 ? 0.928 : 1, height, 1))
        .multiply(new T.Matrix4().makeTranslation(0, -ground, 0))
      if (estate) {
        // Extend the cabin to the rear axle, then wrap the cargo windows
        // and roof rack around the same belt line as the saloon body.
        round(-50, y + 42, 0, 57, 21.3, 59, finish, glass)
        round(-48, y + 52, 0, 64, 3.5, 56, c)
        for (const side of [-1, 1]) {
          rod([-78, y + 32, side * 30], [-76, y + 52, side * 27], 5, c)
          rod([-72, y + 56, side * 21], [9, y + 56, side * 21], 1.7, 0x3a4041)
          for (const support of [-68, -8]) box(support, y + 54, side * 21, 5, 4, 2.3, 0x293230)
        }
      }
      shade(0, 0, 248, 104, y + 0.05)
      put(body, 0, y, 0, 1, 1, 1, c)
      put(cabin, 0, y, 0, 1, 1, 1, finish, glass)
      put(roofline, 0, y, 0, 1, 1, 1, c)
      box(0, y + 8, 0, 154, 3, 64, 0x262828)
      for (const s of [-1, 1]) {
        rod([-8, y + 32, s * 34], [-8, y + 53, s * 28], 3.5, 0x1e2526)
        rod([-62, y + 34, s * 31], [-38, y + 51, s * 27], 6, c)
        rod([44, y + 33, s * 32], [14, y + 51, s * 27], 3.5, c)
        rod([-60, y + 33.6, s * 33], [44, y + 32.6, s * 33], 1.35, 0xb1b5b3)
        rod([-8, y + 10, s * 34.8], [-8, y + 32, s * 36], 0.46, 0x343739)
        round(32, y + 35.6, s * 36.5, 8, 4, 7.6, c)
        for (const dx of [-37, -2]) box(dx, y + 28, s * 35.9, 7.3, 1.32, 1.45, 0xb3b6b5)
        for (const end of [-1, 1]) {
          put(wheel, end * 54, y + 12.8, s * 33.5, 25.6, 8, 25.6, 0xffffff, tire, [rad, 0, 0])
          round(
            end * 85.5,
            y + (end > 0 ? 24 : 27),
            s * 25,
            6.8,
            5.5,
            16,
            end > 0 ? 0xf6f7ed : 0xb2332b,
            glass,
            [0, -s * end * 0.48, 0],
          )
        }
        box(s * 89, y + 18, 0, 1.25, 6, 27, 0x34363a)
        box(s * 89.8, y + 18, 0, 0.72, 4.75, 11.5, 0xd5d4c8)
      }
    })
  }
  for (const [x, z, yaw, c] of [
    [-992, 721, 0, 0x8e463a],
    [-623, 724, 0, 0xb7b9b6],
    [-158, 725, 0, 0x354c61],
    [589, 726, 0, 0xdcded9],
    [872, 726, 0, 0x536361],
    [-336, 1061, pi, 0xdee4e0],
    [342, 1060, pi, 0x715a56],
    [1008, 1058, pi, 0x4e5d6c],
  ])
    car(-x + 88, z, yaw, c)
  function cottage(x, z, height, paint, roofColor) {
    at(x, z, pi, () => {
      const w = 400,
        d = 464,
        top = ground + height
      const bay = Math.cos(x * 0.004) > 0 ? 1 : -1
      const projection = 26 + 24 * Math.sin(x * 0.005)
      const pitch = 65 + 20 * Math.cos(x * 0.005)
      const door = roofColor === 0x57605f ? 0x734332 : 0x3b534c
      function wing(center, front, width, depth, rise) {
        const mid = front - depth / 2
        box(center, ground + height / 2, mid, width, height, depth, paint, stucco)
        box(center, top - 4, mid, width + 24, 5, depth + 24, 0x655f54)
        box(center, top, mid, width + 25, 6, depth + 25, 0xc2b8a6)
        box(center, top + 4, mid, width + 28, 2, depth + 29, 0x423d36)
        put(roofGeo, center, top + 5, mid, width + 28, rise, depth + 29, roofColor)
      }
      wing(0, d / 2, w, d, pitch)
      if (projection > 12) wing(121 * bay, d / 2 + projection, 151, 143, 39)
      box(-136 * bay, top + 23, 67, 36, 111, 28, 0x966d56)
      box(-136 * bay, top + 79, 67, 40, 5, 32, 0x6b5546)
      const beforeWindows = seed
      for (const a of [-1, 1])
        at(0, 0, a * rad, () => {
          for (const y of height > 160 ? [43, 143] : [43])
            for (const u of [-134, 0, 134]) windowPane(u, y, w / 2, 44, 43)
        })
      seed = beforeWindows
      for (const y of height > 160 ? [43, 143] : [43]) {
        for (const a of [-1, 1]) {
          const face = d / 2 + (a === bay && projection > 12 ? projection : 0)
          const broad = a === bay && projection > 12
          windowPane(119 * a, y, face, broad ? 98 : 69, 51, broad ? 3 : 2, random() < 0.33)
          if (!broad && x % 3)
            for (const s of [-1, 1]) box(119 * a + 44 * s, y, face + 3, 13, 54, 2, roofColor)
        }
      }
      box(0, 25, 233, 76, 90, 3, 0x60594f)
      box(0, 21, 236, 45, 84, 6, 0xa39a8b)
      box(0, 21, 239, 37, 81, 3, door)
      box(0, 45, 241, 27, 22, 1.5, 0x7d8b8c, panes)
      box(14, 17, 243, 3, 5, 5, 0xc0a377)
      for (const s of [-1, 1]) {
        box(29 * s, 40, 238, 6, 12, 4, 0x49403a)
        box(29 * s, 40, 241, 4, 8, 4, 0xffe5bf, lights)
        box(29 * s, 46, 241, 7, 2, 7, 0x49403a)
      }
      box(0, ground + 4, 247, 32, 1, 15, 0x584632)
      box(0, 71, 262, 91, 7, 69, 0xa0998a)
      put(roofGeo, 0, 74, 262, 98, 19, 76, roofColor)
      box(0, ground + 1.5, 263, 87, 4, 66, 0x978f7f)
      for (const s of [-1, 1]) {
        post(38 * s, 25, 285, 6, 88, 0xc5beac)
        box(38 * s, -8, 285, 10, 20, 10, 0x928675)
      }
      box(0, ground + 0.5, 295, 51, 2, 127, paving)
      box(251, ground + 0.41, 71, 104, 2, 597, paving)
      hedge(119, 271, 140, 33)
      hedge(-119, 271, 140, 28)
      shade(0, 0, 571, 662)
    })
  }
  yield
  for (let i = -4; i <= 4; i++) {
    if (i >= -1 && i <= 1) {
      if (i === 0) {
        block(0, 1595, pi, 1430, 394, 0xc8c1ad)
        for (const dx of [-590, -320, -85, 210, 500]) {
          tree(dx, 1270, 310 + random() * 133, false)
          hedge(dx, 1374, 203, 32)
        }
      }
      continue
    }
    const x = 548 * i + 105
    cottage(
      x,
      1582 + random() * 52,
      i % 3 === 1 ? 199 : 115,
      pick([0xe3dfd6, 0xbdc3b7, 0xd3bfa5, 0xd4dee0]),
      pick([0x906353, 0x57605f, 0x80746c]),
    )
    if (i % 2) palm(x + 129, 1302, 376 + random() * 200)
    tree(x - 110, 1296, 236 + random() * 138, Math.abs(i) < 2)
  }
  for (let i = -5; i <= 5; i++) {
    yield
    tree(394 * i, -1590, 346 + random() * 100, false)
    tree(-2197, 335 * i, 294 + random() * 141, false)
    tree(2210, 335 * i, 290 + random() * 150, false)
  }
  // Layer the view through the gaps between cottages. Keep the background
  // planting well behind driveways and vary the distant roof silhouettes.
  for (let i = -5; i <= 5; i++) {
    yield
    tree(548 * i + 349, 1910 + random() * 210, 295 + random() * 174, false)
    if (i % 3 !== 0) tree(548 * i + 191, 2150 + random() * 118, 330 + random() * 226, false)
    if (i === -2 || i === 1 || i === 3) palm(548 * i + 292, 2090, 545 + random() * 120)
  }
  // The far hedges flank the garden path.
  // Leave the portal and the path on either side of the lawn clear.
  {
    for (const x of [-370, 510]) {
      hedge(x, -574, 336, 32, true)
      palm(x, -524, 354)
      for (let i = -3; i <= 3; i++) rosette(x + i * 43, -551, 21)
    }
  }
  yield
  finishTrees()
  yield
  streetDetails({ put, box, round, rod, post, ground, canvas, shade, finishes, at })
  // Convert transforms and tints to compact GPU buffers once. The two floor
  // groups share resources but retain independent visibility.
  yield
  for (const { parent, geo, mat, instances } of cache.values()) {
    const mesh = new T.InstancedMesh(geo, mat, instances.length)
    for (let i = 0; i < instances.length; i++) {
      mesh.setMatrixAt(i, instances[i][0])
      mesh.setColorAt(i, instances[i][1])
    }
    mesh.castShadow = mat !== contact && !turf.includes(mat) && mat !== lights
    mesh.receiveShadow = mat !== contact && mat !== lights
    parent.add(mesh)
  }
  cache.clear()
  const day = new T.Color(0xffffff),
    night = new T.Color(0x76869b)
  root.setDusk = (t) => {
    warm.emissiveIntensity = 0.015 + t * 1.05
    lights.emissiveIntensity = 0.26 + t * 2.5
    for (const m of [...finishes, tire]) m.color.lerpColors(day, night, t)
  }
  return root
}
