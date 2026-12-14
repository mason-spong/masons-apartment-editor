import * as T from 'three'

// All distances are inches. Keep the garden layout independent of the street,
// and texture detail independent of the placement of individual plants.
export function plantings({ put, rod, shade, canvas, ground, box }) {
  let seed = 705091
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const between = (a, b) => a + (b - a) * random()
  const pick = (a) => a[Math.floor(random() * a.length)]
  const turn = Math.PI * 2

  // A slightly asymmetric blade with the two faces of the fold catching
  // different amounts of sky light. Young leaves are lighter and more yellow.
  function blade(g, x, y, angle, length, light) {
    g.save()
    g.translate(x, y)
    g.rotate(angle)
    g.scale(length, length * between(0.31, 0.66))
    g.beginPath()
    g.moveTo(0, 0)
    g.bezierCurveTo(0.32, -0.66, 0.84, -0.51, 1, -0.11)
    g.bezierCurveTo(0.75, 0.53, 0.38, 0.67, 0, 0)
    const sheen = g.createLinearGradient(0, -0.46, 0.08, 0.46)
    const value = Math.min(245, light * between(0.63, 1.19))
    function tone(t) {
      const v = value * t
      return 'rgb(' + v * 0.92 + ',' + v + ',' + v * 0.81 + ')'
    }
    sheen.addColorStop(0, tone(0.74))
    sheen.addColorStop(0.49, tone(1.06))
    sheen.addColorStop(0.51, tone(0.72))
    sheen.addColorStop(1, tone(0.94))
    g.fillStyle = sheen
    g.fill()
    g.beginPath()
    g.moveTo(0, 0)
    g.quadraticCurveTo(0.42, -0.08, 0.82, -0.07)
    g.strokeStyle = '#fffdc859'
    g.lineWidth = 0.031
    g.stroke()
    g.restore()
  }

  // Four independent sprigs. Pairs of leaves grow from each node, turning
  // from broad side growth to short upright tips near the end of the twig.
  const sprigs = canvas(1024, (g, n) => {
    g.scale(n / 2, n / 2)
    g.lineCap = 'round'
    for (let i = 0; i < 4; i++) {
      g.save()
      g.translate(i % 2, Math.floor(i / 2))
      const buds = []
      for (let j = -3; j <= 3; j++) {
        const x = 0.5 + between(-0.07, 0.07)
        const dx = j * 0.107 + between(-0.042, 0.042)
        const rise = 0.77 - dx * dx * 2.3 - random() * 0.11
        const angle = Math.atan2(-rise, dx)
        g.beginPath()
        g.moveTo(x, 0.96)
        g.lineTo(x + dx, 0.96 - rise)
        g.lineWidth = between(0.005, 0.01)
        g.strokeStyle = pick(['#928067', '#7f743f', '#77603f'])
        g.stroke()
        for (let k = 1; k <= 6; k++) {
          const t = (k + random() * 0.4) / 6.4
          const u = x + dx * t,
            v = 0.96 - rise * t
          for (const side of [-1, 1]) {
            const dir = angle + side * between(0.51, 1.46)
            const margin = Math.min(u, v, 1 - u, 1 - v)
            const length = Math.min(between(0.105, 0.205), margin - 0.022)
            buds.push([u, v, dir, length, 118 + 125 * t])
          }
        }
      }
      buds.sort((a, b) => b[1] - a[1])
      for (const bud of buds) blade(g, ...bud)
      g.restore()
    }
  })
  const leaves = new T.MeshLambertMaterial({
    map: sprigs,
    side: T.DoubleSide,
    alphaTest: 0.34,
    alphaToCoverage: true,
  })
  const sprays = Array.from({ length: 4 }, (_, i) => {
    const geo = new T.PlaneGeometry(1, 1, 2, 1)
    const { position, uv } = geo.attributes
    for (let j = 0; j < position.count; j++) {
      uv.setXY(j, (uv.getX(j) + (i % 2)) / 2, (uv.getY(j) + Math.floor(i / 2)) / 2)
      position.setZ(j, j === 1 ? 0.13 : j === 4 ? 0.03 : -0.05)
    }
    geo.computeVertexNormals()
    return geo
  })

  // The deeper foliage closes gaps in the outer shoots. A continuous leaf
  // pattern wraps each crown, so gaps retain detail even at grazing angles.
  const inner = canvas(512, (g, n) => {
    g.fillStyle = '#454d3c'
    g.fillRect(0, 0, n, n)
    for (let i = 0; i < 800; i++) {
      const x = random() * n,
        y = random() * n
      const angle = random() * turn,
        length = between(19, 55)
      const state = seed
      for (const dx of [0, x > n / 2 ? -n : n])
        for (const dy of [0, y > n / 2 ? -n : n]) {
          if (Math.abs(x + dx - n / 2) > n / 2 + length || Math.abs(y + dy - n / 2) > n / 2 + length)
            continue
          seed = state
          blade(g, x + dx, y + dy, angle, length, between(100, 210))
        }
    }
  })
  inner.wrapS = inner.wrapT = T.RepeatWrapping
  inner.repeat.set(3, 1.55)
  const heart = new T.MeshLambertMaterial({ map: inner, vertexColors: true })
  const crown = new T.SphereGeometry(0.5, 10, 6)
  const p = crown.attributes.position
  const shades = []
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i) * 2
    const a = Math.atan2(p.getX(i), p.getZ(i))
    const r = Math.pow(Math.max(0, 1 - y * y), 0.29) * (0.49 + 0.037 * Math.sin(4 * a + y * 6))
    p.setXYZ(i, r * Math.sin(a), y * 0.5, r * Math.cos(a))
    const light = 0.59 + y * 0.39
    shades.push(light, light, light)
  }
  crown.setAttribute('color', new T.Float32BufferAttribute(shades, 3))
  crown.computeVertexNormals()

  const mulch = new T.MeshLambertMaterial({
    map: canvas(256, (g, n) => {
      g.fillStyle = '#877360'
      g.fillRect(0, 0, n, n)
      for (let i = 0; i < 4000; i++) {
        g.save()
        g.translate(random() * n, random() * n)
        g.rotate(random() * turn)
        g.fillStyle = pick(['#403428a8', '#ceb08385', '#584735c0', '#2b221aab'])
        g.fillRect(0, 0, between(2, 16), between(0.6, 4))
        g.restore()
      }
    }),
  })

  const shadow = [0x3b583b, 0x4d673c, 0x395437, 0x466746]
  const mature = [0x63834d, 0x547747, 0x68844e, 0x568251, 0x597345]
  const fresh = [0x799e55, 0x95ab5a, 0x749652, 0x699356, 0x8caa61]
  seed = 274180
  function hedge(x, z, w, h, detail = false) {
    const count = Math.ceil(w / (detail ? 22 : 29)),
      step = w / count
    const start = x - w / 2
    for (let i = 0; i < count; i++) {
      const u = start + (i + 0.5) * step,
        v = z + between(-1.4, 1.4)
      box(u, ground + 0.39, z, step, 0.78, 38, 0x977c61, mulch)
      const a = h * between(0.95, 1.01)
      const foot = [u, ground, v]
      if (detail) {
        const fork = [u + between(-2, 2), ground + 5, v + between(-2, 2)]
        rod(foot, fork, 2.2, 0x55402c, true)
        for (const side of [-1, 1])
          rod(fork, [u + side * 5, ground + 13, v + side * 7], 1.15, 0x68513b, true)
      }
      put(crown, u, ground + a * 0.51, v, step * 1.42, a * 0.79, 29, pick(mature), heart, [
        0,
        between(-0.27, 0.27),
        0,
      ])
      shade(u, v, step * 2.6, 65, ground + 0.88)
    }
    function shoot(u, v, height, yaw, pitch, palette) {
      const size = detail ? between(11, 15) : between(15, 20)
      const spray = pick(sprays),
        rise = size * between(0.82, 1.05)
      const color = pick(palette),
        roll = between(-0.57, 0.57)
      // Project the corners and the raised midrib onto world Y before clipping
      // the hedge. Keep the tips below the specified trim height at the sill.
      const half = Math.abs(Math.cos(pitch)) * 0.5
      const center = half * rise * Math.cos(roll)
      const side = half * size * Math.abs(Math.sin(roll))
      const bend = size * Math.abs(Math.sin(pitch))
      const extent = center + Math.max(side + bend * 0.05, bend * 0.13)
      put(
        spray,
        u,
        ground + T.MathUtils.clamp(height, extent, h - extent),
        v,
        size,
        rise,
        size,
        color,
        leaves,
        [pitch, yaw, roll],
      )
    }
    // Jitter each row separately and tilt the side shoots into the top layer.
    const rows = Math.ceil(w / (detail ? 5.7 : 10))
    const stride = w / rows
    for (let i = 0; i < rows; i++) {
      const u = () => start + (i + between(0.18, 0.82)) * stride
      const top = h * 0.87 + Math.sin(i * 0.8) * 0.7
      const lanes = detail ? 4 : 3
      for (let k = 0; k < lanes; k++) {
        const dz = (k / (lanes - 1) - 0.5) * 22 + between(-1.6, 1.6)
        shoot(
          u(),
          z + dz,
          top + between(-1.2, 1.2) - Math.abs(dz) * 0.09,
          random() * turn,
          between(-1.67, -0.78),
          random() > 0.5 ? mature : fresh,
        )
      }
      for (const side of [-1, 1]) {
        const yaw = side < 0 ? Math.PI : 0
        for (const level of detail ? [0.28, 0.49, 0.72] : [0.32, 0.67]) {
          shoot(
            u(),
            z + side * between(13.25, 16),
            level * h + between(-1.4, 1.4),
            yaw + between(-0.64, 0.64),
            between(-0.65, 0.08),
            level < 0.4 ? shadow : mature,
          )
        }
      }
    }
    for (const side of [-1, 1])
      for (let j = 0; j < 10; j++)
        shoot(
          x + side * (w / 2 - random() * 2),
          z + between(-12, 12),
          h * between(0.26, 0.74),
          (side * Math.PI) / 2,
          between(-0.55, 0.1),
          pick([mature, shadow]),
        )
  }

  // Glaucous agave leaves, cupped across the midrib and recurved at the tip.
  const wax = new T.MeshStandardMaterial({
    roughness: 0.57,
    vertexColors: true,
    side: T.DoubleSide,
  })
  const spear = new T.BufferGeometry()
  const positions = [],
    colors = [],
    indices = []
  for (const [z, y, width, light] of [
    [0, 0, 0.22, 0.13],
    [0.12, 0.27, 0.41, 0.33],
    [0.32, 0.55, 0.5, 0.74],
    [0.59, 0.77, 0.4, 0.91],
    [0.86, 0.86, 0.17, 1],
    [1, 0.84, 0.009, 0.73],
  ]) {
    const a = positions.length / 3
    for (const s of [-1, 0, 1]) {
      positions.push(s * width + 0.11 * z * z, y + Math.abs(s) * width * 0.14, z)
      const v = s ? light : light * 0.62
      colors.push(v * (s ? 1.16 : 1), v, v * 0.96)
    }
    if (a) indices.push(a - 3, a, a - 2, a - 2, a, a + 1, a - 2, a + 1, a - 1, a - 1, a + 1, a + 2)
  }
  spear.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  spear.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  spear.setIndex(indices)
  spear.computeVertexNormals()
  function rosette(x, z, w) {
    shade(x, z, w * 2.3, w * 2.3)
    const yaw = random() * turn
    for (let i = 0; i < 27; i++) {
      const t = i / 26
      const length = w * between(0.78, 1.03) * (1 - 0.45 * t ** 4)
      put(
        spear,
        x,
        ground - 0.28,
        z,
        length * between(0.24, 0.34),
        length,
        length,
        pick([0x54806b, 0x83a38b, 0x679180, 0x50846d, 0x789b78]),
        wax,
        [0.55 - t * 1.17, yaw + i * 2.4, between(-0.22, 0.22)],
      )
    }
  }
  return { hedge, rosette, materials: [heart, leaves, mulch, wax] }
}
