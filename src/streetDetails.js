import * as T from 'three'

// Flower borders, leaf fall and street furniture in the actual window
// sightlines. Fixed seed so terrain work never moves a car or window.
export function streetDetails({ put, box, round, rod, post, ground, canvas, shade, finishes, at }) {
  let seed = 4714
  const rnd = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  const tau = 2 * Math.PI
  const hue = (arr) => arr[Math.floor(arr.length * rnd())]
  const foliage = new T.MeshStandardMaterial({
    side: T.DoubleSide,
    roughness: 0.88,
  })
  finishes.push(foliage)
  // Agapanthus flowers, strap leaves arching out from dense low crowns.
  const strap = new T.PlaneGeometry(1, 1, 2, 8)
  const a = strap.attributes.position
  for (let i = 0; i < a.count; i++) {
    const v = a.getY(i) + 0.5,
      u = a.getX(i)
    const width = (1 - v ** 5) * (1 - 0.78 * (1 - v) ** 3)
    a.setXYZ(i, u * width, Math.sin(v * 2.22) + v * 0.13, 0.93 * v * v + 0.028 * Math.abs(u))
  }
  strap.computeVertexNormals()

  // Six flared petals on a narrow tube. The inner fold is more saturated
  // than the lip. Stretch individual flowers from closed buds to full bells.
  const petals = new T.BufferGeometry()
  const points = [],
    tints = [],
    faces = []
  for (let k = 0; k < 6; k++) {
    const angle = (k * tau) / 6
    for (const [z, radius, halfWidth, value] of [
      [0, 0.041, 0.025, 0.38],
      [0.53, 0.088, 0.052, 0.51],
      [0.76, 0.21, 0.145, 0.84],
      [0.93, 0.45, 0.157, 1.18],
      [1, 0.59, 0.012, 1.42],
    ]) {
      const n = points.length / 3
      for (const side of [-1, 0, 1]) {
        const r = radius - Math.abs(side) * halfWidth * 0.35
        const u = side * halfWidth
        points.push(
          r * Math.cos(angle) - u * Math.sin(angle),
          r * Math.sin(angle) + u * Math.cos(angle) + z ** 3 * 0.13,
          z + u * 0.18,
        )
        const tone = value * (side ? 1.05 : 0.81)
        tints.push(tone, tone, tone + 0.12)
      }
      if (z) faces.push(n - 3, n, n - 2, n - 2, n, n + 1, n - 2, n + 1, n - 1, n - 1, n + 1, n + 2)
    }
  }
  petals.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  petals.setAttribute('color', new T.Float32BufferAttribute(tints, 3))
  petals.setIndex(faces)
  petals.computeVertexNormals()
  const bell = new T.MeshLambertMaterial({
    vertexColors: true,
    side: T.DoubleSide,
  })
  finishes.push(bell)

  function lilies(x, z, r) {
    shade(x, z, 29 * r, 30 * r)
    for (let j = 0; j < 32; j++) {
      const phi = j * 2.39996
      const size = (9 + 8 * rnd()) * r
      put(
        strap,
        x,
        ground,
        z,
        1 + 1.2 * rnd(),
        size * (0.76 + 0.14 * Math.sin(phi)),
        size * 1.13,
        hue([0x365635, 0x466038, 0x537244, 0x798e4e]),
        foliage,
        [rnd() * 0.51, phi, 0.09],
      )
    }
    for (let j = 0; j < 4; j++) {
      const X = x + (rnd() - 0.5) * 15 * r,
        Y = ground + (20 + 13 * rnd()) * r,
        Z = z + (rnd() - 0.5) * 15 * r
      rod([x, ground, z], [X, Y, Z], 0.22, 0x60813c)
      const tone = new T.Color(hue([0x8386d0, 0xb1aff1, 0xede5f8, 0x99a5eb]))
      const count = 19 + Math.floor(rnd() * 11)
      const phase = rnd() * tau
      for (let k = 0; k < count; k++) {
        const phi = phase + k * 2.39996 + 0.34 * rnd()
        const v = ((k + rnd()) / count) * 1.68 - 0.68
        const length = r * (2.54 + rnd() * 0.96)
        const width = r * (rnd() < 0.16 ? 0.51 : 0.98 + 0.62 * rnd())
        const tint = tone.clone().multiplyScalar(0.81 + rnd() * 0.37)
        put(petals, X, Y, Z, width, width, length, tint.getHex(), bell, [
          -Math.asin(v),
          phi,
          rnd() * tau,
        ])
      }
    }
  }
  for (const [x, z] of [
    [73, 392],
    [168, 388],
    [204, 393],
    [268, 363],
    [-61, -62],
    [66, -64],
    [113, -59],
    [313, -64],
    [403, 260],
    [32, -411],
    [431, 235],
    [-174, -423],
    [-213, -393],
  ]) {
    for (let k = 0; k < 3; k++) lilies(x + k * 11, z + rnd() * 7, 0.57 + 0.45 * rnd())
  }
  // Curling leaves tend to gather at the edge of the footpath and under
  // the drip line. Flatten the same folded blades into low curled leaves.
  for (const [x, z] of [
    [48, 499],
    [427, 612],
    [174, -284],
    [-292, -221],
    [518, -293],
  ]) {
    for (let k = 0; k < 113; k++) {
      const t = tau * rnd(),
        r = 17 + 95 * rnd() ** 1.4
      const X = x + r * Math.cos(t),
        Z = z + r * Math.sin(t),
        Y = ground + (Z >= 529 && Z <= 591 ? 1.8 : 0.31)
      const l = 1.5 + 2.9 * rnd()
      put(
        strap,
        X,
        Y,
        Z,
        l * 0.47,
        0.18,
        l,
        hue([0x936545, 0x9e8547, 0xc8ae65, 0x776343, 0x6e6c3f]),
        foliage,
        [0.041, t + 0.8 * rnd(), 0],
      )
    }
  }
  // Ground-level property lines, driveway fences and layered alleys stop the
  // sky from peeking through below the neighbour's eaves.
  for (let i = -3; i <= 3; i++) {
    const x = 105 + 548 * i - 274
    box(x, 15, 1830, 158, 72, 4, 0x877965)
    for (let k = 0; k <= 6; k++) post(x + k * 24 - 72, 17, 1828, 4, 76, 0x71624d)
    box(x + 53, 14, 1590, 4, 70, 422, 0x887762)
    box(x + 53, 50, 1590, 6, 3, 422, 0xac9574)
    const u = x + 103
    post(u, ground + 19, 1251, 3, 39, 0x3c4542)
    round(u, ground + 43, 1251, 10, 10, 21, i % 2 ? 0x434847 : 0x693e35)
    box(u, ground + 42, 1240, 8, 1.1, 0.7, 0xfceec3)
    box(u - 5.4, ground + 47, 1251, 0.78, 8, 1.1, 0xbd503c)
    box(u - 5.4, ground + 50, 1249, 0.8, 3.5, 5, 0xd7614a)
    shade(u, 1251, 24, 30)
  }
  // A couple of neighborhood light standards with tapered, curved arms.
  for (const [x, z, sign] of [
    [-59, 635, 1],
    [897, 637, 1],
    [713, 1157, -1],
    [-487, 1161, -1],
  ]) {
    post(x, ground + 110, z, 4.7, 220, 0x656d6c)
    post(x, ground + 16, z, 8.1, 32, 0x5a625f)
    post(x, ground + 33, z, 9, 2, 0x4d5852)
    for (let i = 1; i < 8; i++) {
      const f = (k) => [
        x,
        ground + 215 + 34 * Math.sin(k * 0.222),
        z + sign * 62 * (1 - Math.cos(k * 0.222)),
      ]
      rod(f(i - 1), f(i), 4.1, 0x656d6c)
    }
    round(x, ground + 249, z + sign * 67, 15, 5, 30, 0x535e5c)
    round(x, ground + 246, z + sign * 68, 13, 3, 25, 0xefe4c8)
  }
  const enamel = new T.MeshStandardMaterial({
    map: canvas(256, (g, n) => {
      g.fillStyle = '#e8e4d8'
      g.fillRect(0, 0, n, n)
      g.fillStyle = '#a1392d'
      g.fillRect(10, 10, 236, 90)
      g.textAlign = 'center'
      g.font = 'bold 43px Arial'
      g.fillStyle = '#fff5e0'
      g.fillText('PARKING', 128, 68)
      g.fillStyle = '#334c44'
      g.font = 'bold 83px Arial'
      g.fillText('2 H', 128, 183)
      g.font = 'bold 25px Arial'
      g.fillText('8 AM – 6 PM', 128, 224)
    }),
  })
  finishes.push(enamel)
  const face = new T.PlaneGeometry()
  for (let [x, z, yaw] of [
    [-84, 641, 2.8],
    [311, 1131, 3.22],
  ]) {
    at(x, z, yaw, () => {
      post(0, ground + 49, 0, 1.75, 98, 0x555b58)
      box(0, ground + 87, 1, 13, 19, 0.6, 0x747769)
      put(face, 0, ground + 87, 1.36, 12, 18, 1, 0xffffff, enamel)
    })
  }
}
