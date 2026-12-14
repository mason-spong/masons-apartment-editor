import * as T from 'three'

// A spray grows from the bottom of its texture. Both halves of a blade
// share the same midrib, but catch different amounts of sky.
function blade(g, x, y, angle, length, width, light) {
  g.save()
  g.translate(x, y)
  g.rotate(angle)
  const tip = width * 0.26
  for (const side of [-1, 1]) {
    const v = Math.min(255, Math.round(light * (1 + side * 0.105)))
    g.fillStyle = 'rgb(' + v + ',' + v + ',' + Math.round(v * 0.91) + ')'
    g.beginPath()
    g.moveTo(0, 0)
    g.bezierCurveTo(length * 0.2, width * side, length * 0.64, width * side, length, tip)
    g.quadraticCurveTo(length * 0.4, -tip * 0.4, 0, 0)
    g.fill()
  }
  g.restore()
}

function stem(g, x, y, u, v, w) {
  g.strokeStyle = '#ba9763'
  g.lineCap = 'round'
  g.lineWidth = w
  g.beginPath()
  g.moveTo(x, y)
  g.lineTo(u, v)
  g.stroke()
}

function broadleaf(g, n, random) {
  g.scale(n / 512, n / 512)
  // Side shoots alternate along each fork. Keep a few openings right
  // through the silhouette so that separate layers read against the sky.
  for (let i = 0; i < 10; i++) {
    const side = i % 2 ? 1 : -1
    const t = (i + random() * 0.4) / 10
    const x = 256 + side * (55 + 83 * random()) * t,
      y = 510 - 295 * t
    stem(g, 256, 512, x, y, 4.5 - 2 * t)
    const a = side * (1.24 - t + 0.32 * (random() - 0.5))
    const u = 256 + side * Math.min(192, Math.abs(x - 256) + Math.abs(Math.sin(a)) * 178),
      v = Math.max(49, y - (145 + 48 * random()) * Math.cos(a) - 54)
    stem(g, x, y, u, v, 3.6)
    for (let j = 0; j < 8; j++) {
      const k = 0.17 + j * 0.112
      const sx = x + k * (u - x),
        sy = y + k * (v - y)
      const dir = a + (j % 2 ? 1 : -1) * (0.53 + random() * 0.72)
      const len = Math.min(85, (1 - k) * 96) * (0.55 + 0.48 * random())
      const dx = Math.sin(dir) * len,
        dy = -Math.cos(dir) * len
      stem(g, sx, sy, sx + dx, sy + dy, 1.8)
      const light = 123 + 58 * k + random() * 40
      for (let b = 0; b < 5; b++) {
        const angle = dir - Math.PI * 0.5 + (b % 2 ? 1 : -1) * (0.98 - b * 0.2 + 0.38 * random())
        const l = 20 + random() * 21
        blade(
          g,
          sx + (dx * b) / 4,
          sy + (dy * b) / 4,
          angle,
          l,
          l * (0.16 + random() * 0.25),
          light + random() * 58 - 29,
        )
      }
    }
  }
}

function feather(g, n, random) {
  g.scale(n / 512, n / 512)
  stem(g, 256, 512, 256, 24, 11)
  for (const side of [-1, 1]) {
    for (let i = 0; i < 54; i++) {
      const t = (i + random()) / 54
      const y = 441 - 405 * t
      const span = (152 + 82 * random()) * Math.pow(Math.sin(Math.PI * t), 0.62)
      const d = (29 + random() * 39) * (1 - t) + 28
      g.save()
      g.translate(256, y)
      g.scale(side, 1)
      const v = Math.round(114 + 78 * random() + 56 * t)
      g.fillStyle = 'rgb(' + v + ',' + v + ',' + Math.round(v * 0.87) + ')'
      g.beginPath()
      g.moveTo(0, 0)
      g.quadraticCurveTo(span * 0.53, -0.27 * d, span, -d)
      g.quadraticCurveTo(span * 0.42, -0.27 * d - 17, 0, -10)
      g.fill()
      g.restore()
    }
  }
}

// Fold across the central vein and bow along it. The palm has a longer,
// more pronounced arc that continues all the way to the drooping tip.
function sprayGeometry(palm) {
  const geo = new T.PlaneGeometry(1, 1, 2, palm ? 8 : 2)
  const { position: p, uv } = geo.attributes
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      t = uv.getY(i)
    if (palm) p.setXYZ(i, x, 0.32 * Math.sin(Math.PI * t) - 0.18 * Math.abs(x), t)
    else p.setXYZ(i, x, t, 0.17 * Math.sin(Math.PI * t) - 0.22 * Math.abs(x))
  }
  geo.computeVertexNormals()
  return geo
}

export function trees({ put, rod, shade, canvas, ground, barkSurface }) {
  let seed = 6042
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const range = (a, b) => a + (b - a) * random()
  const pick = (options) => options[Math.floor(random() * options.length)]
  function foliage(paint) {
    const mat = new T.MeshLambertMaterial({
      map: canvas(512, (g, n) => paint(g, n, random)),
      side: T.DoubleSide,
      alphaTest: 0.29,
      alphaToCoverage: true,
    })
    // Let some sunlight pass through the leaves. Correct dark fringes
    // from averaging transparent black into the coarser texture levels.
    mat.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          '#include <map_fragment>\n diffuseColor.rgb /= max(0.55, diffuseColor.a);',
        )
        .replace(
          '#include <lights_lambert_pars_fragment>',
          T.ShaderChunk.lights_lambert_pars_fragment.replace(
            'saturate( dot( geometryNormal, directLight.direction ) )',
            '0.13 + 0.61 * abs(dot(geometryNormal, directLight.direction)) + 0.23 * dot(geometryNormal, directLight.direction)',
          ),
        )
    }
    return mat
  }
  const leaves = foliage(broadleaf),
    pinnae = foliage(feather)
  const spray = sprayGeometry(false),
    fan = sprayGeometry(true)
  const branch = new T.CylinderGeometry(0.24, 0.5, 1, 6, 1, true)
  // Sweep the visible trees along smooth centre lines, including the fork
  // in each main leader. All close bark shares one indexed mesh and draw.
  const wood = barkSurface.clone()
  wood.vertexColors = true
  wood.map.wrapS = wood.map.wrapT = T.RepeatWrapping
  const positions = [],
    uv = [],
    colors = [],
    faces = [],
    seams = []
  function sweep(path, radii, bark, sides = 10, steps = 6, rooted = false) {
    const curve = new T.CatmullRomCurve3(path.map((p) => new T.Vector3(...p)))
    const color = new T.Color(bark)
    const n = (path.length - 1) * steps
    const frames = curve.computeFrenetFrames(n, false)
    const length = curve.getLength()
    for (let j = 0; j <= n; j++) {
      const t = j / n
      const center = curve.getPointAt(t)
      const f = curve.getUtoTmapping(t) * (path.length - 1)
      const i = Math.min(path.length - 2, Math.floor(f))
      const width = T.MathUtils.lerp(radii[i], radii[i + 1], f - i)
      const first = positions.length / 3
      seams.push([first, first + sides])
      for (let k = 0; k <= sides; k++) {
        const angle = (k / sides) * 2 * Math.PI
        const a = angle + 1.7 * t
        const ridge = 0.064 * Math.sin(5 * a) + 0.037 * Math.cos(3 * angle - 4 * t)
        const root = rooted
          ? Math.exp(-24 * t) * (0.64 + 0.41 * Math.cos(5 * angle) + 0.23 * Math.sin(3 * angle))
          : 0
        const radius = width * (1 + ridge + root)
        const point = center
          .clone()
          .addScaledVector(frames.normals[j], radius * Math.cos(angle))
          .addScaledVector(frames.binormals[j], radius * Math.sin(angle))
        positions.push(point.x, point.y, point.z)
        uv.push(k / sides, (t * length) / 76)
        const value = (1 + ridge * 1.4) * (1 - 0.31 * Math.exp(-18 * t))
        colors.push(color.r * value, color.g * value, color.b * value)
        if (j && k) {
          const b = first + k,
            a = b - sides - 1
          faces.push(a - 1, a, b, b, b - 1, a - 1)
        }
      }
    }
  }
  function finishTrees() {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    geo.setIndex(faces)
    geo.computeVertexNormals()
    const normal = geo.attributes.normal
    for (const [a, b] of seams) {
      const v = new T.Vector3()
        .fromBufferAttribute(normal, a)
        .add(new T.Vector3().fromBufferAttribute(normal, b))
        .normalize()
      normal.setXYZ(a, v.x, v.y, v.z)
      normal.setXYZ(b, v.x, v.y, v.z)
    }
    put(geo, 0, 0, 0, 1, 1, 1, 0xffffff, wood)
  }

  function tree(x, z, h, full = true) {
    // Position determines growth, independently of other plants or the
    // number of strokes used to paint a leaf.
    seed = Math.imul(x, 73856093) ^ Math.imul(z, 19349663)
    const bark = pick([0x877359, 0x77614e, 0x917f6b, 0x756555])
    const green = new T.Color(pick([0x799f69, 0x88a960, 0x71a065, 0x809f65]))
    const phase = random() * 2 * Math.PI,
      breadth = range(0.83, 1.12)
    const offset = ([u, y, v], angle, radius, lift) => [
      u + h * breadth * Math.sin(angle) * radius,
      y + h * lift,
      v + h * breadth * Math.cos(angle) * radius,
    ]
    function limb(a, b, diameter) {
      const from = a.map((v, i) => v - (b[i] - v) * 0.045)
      rod(from, b, diameter * h, bark, true, branch)
    }
    function tuft(end, yaw, size, count) {
      const exposure = (end[1] - ground) / h
      for (let j = 0; j < count; j++) {
        const a = yaw + j * 2.4 + range(-0.3, 0.3)
        const angle = range(0.29, 2.24)
        const d = size * h * range(0.78, 1.07)
        const tint = green.clone().multiplyScalar(range(0.55, 1.25) * (exposure + 0.22))
        if (j % 3 === 0) tint.r *= 1.21
        const width = d * range(0.98, 1.36)
        const rotation = new T.Quaternion().setFromEuler(new T.Euler(angle, a, 0, 'YXZ'))
        rotation.multiply(
          new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), range(-1.42, 1.42)),
        )
        put(spray, ...end, width, d, d, tint.getHex(), leaves, rotation)
      }
    }

    shade(x, z, 1.14 * h, 1.06 * h)
    shade(x, z, h * 0.31, h * 0.28, ground + 0.46)
    const base = [x, ground, z]
    const neck = offset(base, phase, range(0.008, 0.04), range(0.254, 0.317))
    const foot = [x, ground - 4, z]
    if (!full) rod(foot, neck, h * 0.07, bark, true, branch)
    const mix = (a, b, t) => a.map((v, j) => v + (b[j] - v) * t)
    const lower = offset(mix(base, neck, 0.34), phase + 1.2, 0.009, 0)
    const upper = offset(mix(base, neck, 0.74), phase - 1.4, 0.008, 0)
    // Multiple leaders share the crotch. Each forks outwards at a
    // different height, leaving a tall, less spreading central leader.
    for (let i = 0; i < 5; i++) {
      const high = i === 4
      const a = phase + i * 2.4 + range(-0.23, 0.23)
      const fork = offset(
        neck,
        a,
        high ? 0.028 : range(0.05, 0.129),
        high ? 0.259 : range(0.107, 0.211),
      )
      const start = mix(upper, neck, 0.29 + i * 0.14)
      const diameter = high ? 0.037 : range(0.025, 0.035)
      if (!full) limb(start, fork, diameter)
      const shoulder = offset(mix(start, fork, 0.45), a + 1.22, 0.009, 0.005)
      for (const side of [-1, 1]) {
        const heading = a + side * range(0.24, 1.02)
        const elbow = offset(
          fork,
          heading,
          high ? 0.057 : range(0.064, 0.151),
          high ? 0.137 : range(0.056, 0.178),
        )
        const radius = range(0.013, 0.022) * h * 0.5
        if (!full) limb(fork, elbow, (2 * radius) / h)
        else if (side < 0) {
          // The main stem runs continuously up through the crown. Each
          // lateral starts inside it and bends outward at a different height.
          const path = high
            ? [foot, lower, upper, neck, shoulder, fork, elbow]
            : [start, shoulder, fork, elbow]
          const widths = high
            ? [0.043, 0.032, 0.024, 0.022, 0.016]
            : [diameter * 0.55, diameter * 0.41]
          sweep(
            path,
            [...widths.map((w) => w * h), radius * 1.18, radius * 0.39],
            bark,
            high ? 22 : 12,
            8,
            high,
          )
        } else {
          const join = mix(shoulder, fork, 0.8)
          const mid = offset(mix(join, elbow, 0.46), heading + 1.18, 0.008, 0.006)
          sweep([join, mid, elbow], [radius * 0.94, radius * 0.67, radius * 0.32], bark)
        }
        if (!full) {
          tuft(elbow, heading, 0.274, 8)
          continue
        }
        tuft(elbow, heading, 0.153, 4)
        for (const sign of [-1, 1]) {
          const az = heading + sign * range(0.42, 1.54)
          const tip = offset(
            elbow,
            az,
            range(0.049, 0.125),
            sign === 1 ? range(0.084, 0.148) : range(-0.042, 0.092),
          )
          limb(elbow, tip, range(0.006, 0.01))
          tuft(tip, az, range(0.164, 0.211), 9)
        }
      }
    }
  }

  // Ring scars and a curved, gently tapering stem for the street palms.
  const scars = new T.MeshLambertMaterial({
    map: canvas(512, (g, n) => {
      g.fillStyle = '#d3c6ae'
      g.fillRect(0, 0, n, n)
      for (let y = 0; y < n; y += 8) {
        g.fillStyle = pick(['#877866', '#b09c82', '#988671'])
        g.fillRect(0, y, n, range(1, 3))
        for (let j = 0; j < 60; j++) {
          g.fillStyle = pick(['#fff9da55', '#47321b46'])
          g.fillRect(random() * n, y + 2, range(2, 24), range(1, 6))
        }
      }
    }),
  })
  const shaft = new T.CylinderGeometry(0.34, 0.5, 1, 9, 12)
  const q = shaft.attributes.position
  for (let i = 0; i < q.count; i++) {
    const t = q.getY(i) + 0.5
    const width = 1 + 0.46 * Math.exp(-28 * t) + 0.34 * Math.exp(-28 * (1 - t))
    q.setXYZ(i, q.getX(i) * width + 0.79 * Math.sin(t * Math.PI), t - 0.5, q.getZ(i) * width)
  }
  shaft.computeVertexNormals()
  function palm(x, z, h) {
    seed = Math.imul(x, 73856093) ^ Math.imul(z, 19349663)
    const w = range(13, 18)
    put(shaft, x, (h + ground) / 2, z, w, h - ground, w, 0xb19a83, scars, [0, 6.28 * random(), 0])
    for (let i = 0; i < 32; i++) {
      const angle = i * 2.4 + range(-0.19, 0.19)
      const pitch = 1.08 - i * 0.065 + range(-0.11, 0.11)
      const d = range(73, 100)
      const tint = i < 4 ? 0x94804b : pick([0x749254, 0x627d47, 0x97a855, 0x7b9343])
      put(fan, x, h - 8 + 0.45 * i, z, d * 0.34, d, d, tint, pinnae, [
        pitch,
        angle,
        range(-0.42, 0.42),
      ])
    }
    shade(x, z, 116, 116)
  }
  return { tree, palm, finishTrees, materials: [leaves, pinnae, scars, wood] }
}
