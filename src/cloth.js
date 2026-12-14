import * as T from 'three'

// One repeat is eight inches. The same warp and weft drive fiber color and
// normal relief, with mipmaps filtering the individual threads at room scale.
const repeat = 8
let yarn
function loom() {
  const n = 512
  const tone = new Uint8Array(n * n * 4),
    normal = new Uint8Array(n * n * 4)
  const tweed = new Uint8Array(n * n * 4)
  const relief = new Float32Array(n * n)
  let seed = 18185
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5
  const threads = 96
  const slub = Float32Array.from({ length: threads * 2 }, random)
  const pile = new Float32Array(n * n)
  for (const pitch of [128, 48, 24, 8, 4, 2]) {
    const count = Math.round(n / pitch)
    const field = Float32Array.from({ length: count ** 2 }, random)
    const at = (x, y) => field[(x % count) + (y % count) * count]
    for (let i = 0; i < n * n; i++) {
      const u = ((i % n) * count) / n,
        v = (Math.floor(i / n) * count) / n
      const x = Math.floor(u),
        y = Math.floor(v)
      const a = u - x,
        b = v - y
      pile[i] +=
        (1 - b) * ((1 - a) * at(x, y) + a * at(x + 1, y)) +
        b * ((1 - a) * at(x, y + 1) + a * at(x + 1, y + 1))
    }
  }
  for (let i = 0; i < n * n; i++) {
    const x = i % n,
      y = Math.floor(i / n)
    const u = (x * threads) / n + 0.085 * Math.sin((y * Math.PI) / 32) + 0.04 * pile[i]
    const v = (y * threads) / n + 0.08 * Math.sin((x * Math.PI) / 16) + 0.04 * pile[i]
    const a = Math.floor(u),
      b = Math.floor(v)
    const warp = ((a + b) & 1) === 0
    const cross = warp ? u - a : v - b,
      along = warp ? v - b : u - a
    const puff = Math.sin(Math.PI * cross) * (0.78 + 0.22 * Math.sin(Math.PI * along))
    const fleck = random(),
      fiber = slub[warp ? (a + threads) % threads : threads + ((b + threads) % threads)]
    relief[i] = puff + 0.19 * fleck + 0.22 * fiber
    const c = Math.min(255, Math.max(0, 215 + 30 * puff + 22 * fiber + 58 * fleck + 5 * pile[i]))
    tone.set([c, c, c, 255], 4 * i)
    // Short runs of contrasting fibers break up the base cloth.
    const label = (((a + threads) % threads) * 31 + ((b + threads) % threads) * 113) % slub.length
    const dye = Math.max(
      68,
      Math.min(255, 197 + 38 * puff + 89 * fleck + 59 * fiber + 13 * pile[i] + slub[label] * 74),
    )
    tweed.set([dye, dye * 0.994, dye * 0.986, 255], 4 * i)
  }
  const height = (x, y) => relief[((x + n) % n) + n * ((y + n) % n)]
  for (let i = 0; i < n * n; i++) {
    const x = i % n,
      y = Math.floor(i / n)
    const a = height(x - 1, y) - height(x + 1, y),
      b = height(x, y - 1) - height(x, y + 1)
    const m = 127 / Math.hypot(a, b, 1)
    normal.set([128 + a * m, 128 + b * m, 128 + m, 255], 4 * i)
  }
  const tile = (data) => {
    const tex = new T.DataTexture(data, n, n)
    tex.wrapS = tex.wrapT = T.RepeatWrapping
    tex.magFilter = T.LinearFilter
    tex.minFilter = T.LinearMipmapLinearFilter
    tex.anisotropy = 6
    tex.generateMipmaps = tex.needsUpdate = true
    return tex
  }
  const map = tile(tone)
  map.colorSpace = T.SRGBColorSpace
  const slubMap = tile(tweed)
  slubMap.colorSpace = T.SRGBColorSpace
  return { map, normalMap: tile(normal), slubMap }
}

const colors = new Map()
export function woven(color) {
  if (colors.has(color)) return colors.get(color)
  yarn ??= loom()
  const m = new T.MeshPhysicalMaterial({
    color,
    map: color === 0x767368 ? yarn.slubMap : yarn.map,
    normalMap: yarn.normalMap,
    roughness: 0.99,
    metalness: 0,
    specularIntensity: 0.12,
    normalScale: new T.Vector2(0.48, 0.48),
    sheen: 0.36,
    sheenColor: new T.Color(color).lerp(new T.Color(0xffffff), 0.13),
    sheenRoughness: 0.91,
  })
  m.name = 'Woven ' + m.color.getHexString()
  if (color === 0x767368) {
    m.color.multiplyScalar(1.25)
    m.normalScale.setScalar(0.61)
  }
  colors.set(color, m)
  return m
}

// Baked-in changes of nap and recessed stitching stay with the cover when
// the furniture moves. Ordinary frames retain their plain, shared material.
const dye = new WeakMap()
function yarnDye(source) {
  if (!dye.has(source)) {
    const panel = source.clone()
    panel.vertexColors = true
    panel.name += ' · shaded panels'
    dye.set(source, panel)
  }
  return dye.get(source)
}

// Quarter-inch repeat. Each stitch leaves a short gap and a puncture at the
// end of the thread. Filtering fades the small stitches into the rolled welt.
const welts = new WeakMap()
let stitches
function piping(source) {
  if (!stitches) {
    const data = new Uint8Array(32 * 16 * 4)
    for (let y = 0; y < 16; y++)
      for (let x = 0; x < 32; x++) {
        const dy = Math.min(y, 16 - y, Math.abs(y - 8))
        const d = Math.hypot(Math.max(0, Math.abs(x - 15) - 9) * 0.33, dy)
        const tone = Math.min(
          255,
          Math.round(
            185 +
              70 * Math.exp(-d * d * 0.55) -
              55 * Math.exp(-((x - 29) ** 2 + dy ** 2) / 5) +
              4 * Math.sin(x * 2 + y),
          ),
        )
        data.set([tone, tone, tone, 255], (y * 32 + x) * 4)
      }
    stitches = new T.DataTexture(data, 32, 16)
    stitches.colorSpace = T.SRGBColorSpace
    stitches.wrapS = stitches.wrapT = T.RepeatWrapping
    stitches.minFilter = T.LinearMipmapLinearFilter
    stitches.magFilter = T.LinearFilter
    stitches.anisotropy = 4
    stitches.generateMipmaps = stitches.needsUpdate = true
  }
  if (!welts.has(source)) {
    const m = new T.MeshStandardMaterial({ color: source.color, map: stitches, roughness: 0.93 })
    m.name = 'Stitched welt ' + source.color.getHexString()
    welts.set(source, m)
  }
  return welts.get(source)
}

// Construct a closed six-panel cover, welding normals but leaving UV panels
// independent. Points on hems use exactly the same pattern as the cover.
export function cover(parent, material, point, [nx, ny, nz], seams = [], thread = material) {
  const geo = new T.BoxGeometry(2, 2, 2, nx, ny, nz)
  const { position: p, uv, normal: n } = geo.attributes
  const border = new Map()
  const tone = new T.BufferAttribute(new Float32Array(p.count * 3), 3)
  geo.setAttribute('color', tone)
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i),
      v = p.getY(i),
      w = p.getZ(i)
    const [x, y, z, value = 1] = point(u, v, w)
    tone.setXYZ(i, value, value, value)
    p.setXYZ(i, x, y, z)
    const s = n.getX(i),
      t = n.getY(i),
      r = n.getZ(i)
    uv.setXY(i, (s ? -s * z : t ? x : r * x) / repeat, (t ? -t * z : y) / repeat)
    if (
      (Math.abs(u) === 1 && (Math.abs(v) === 1 || Math.abs(w) === 1)) ||
      (Math.abs(v) === 1 && Math.abs(w) === 1)
    ) {
      const key = [u, v, w].join()
      if (!border.has(key)) border.set(key, [])
      border.get(key).push(i)
    }
  }
  geo.computeVertexNormals()
  const avg = new T.Vector3(),
    tmp = new T.Vector3()
  for (const list of border.values()) {
    avg.setScalar(0)
    for (const i of list) avg.add(tmp.fromBufferAttribute(n, i))
    avg.normalize()
    for (const i of list) n.setXYZ(i, avg.x, avg.y, avg.z)
  }
  const m = new T.Mesh(geo, yarnDye(material))
  m.castShadow = m.receiveShadow = true
  parent.add(m)
  for (const v of seams) {
    const points = []
    for (let i = 0; i < nx; i++) points.push(new T.Vector3(...point(-1 + (2 * i) / nx, v, -1)))
    for (let i = 0; i < nz; i++) points.push(new T.Vector3(...point(1, v, -1 + (2 * i) / nz)))
    for (let i = 0; i < nx; i++) points.push(new T.Vector3(...point(1 - (2 * i) / nx, v, 1)))
    for (let i = 0; i < nz; i++) points.push(new T.Vector3(...point(-1, v, 1 - (2 * i) / nz)))
    const path = new T.CatmullRomCurve3(points, true)
    // Interpolate each pattern knot exactly, including the tight corners.
    path.getPointAt = path.getPoint
    path.getTangentAt = path.getTangent
    const welt = new T.TubeGeometry(path, points.length, 0.083, 6, true)
    const coords = welt.attributes.uv
    let run = 0
    for (let i = 0; i <= points.length; i++) {
      if (i) run += points[i - 1].distanceTo(points[i % points.length])
      for (let j = 0; j <= 6; j++) coords.setX(i * 7 + j, run * 4)
    }
    const trim = new T.Mesh(welt, piping(thread))
    trim.castShadow = trim.receiveShadow = true
    parent.add(trim)
  }
  return m
}

// Boxed seat cushions have a defined gusset. Loose pillows have a narrow
// perimeter seam, gently pinched corners and a fuller center.
export function pad(parent, material, w, h, d, phase = 0, seat = false, paired = false) {
  const deep = seat && paired
  const shape = (u, v, t) => {
    const tucked = seat ? Math.abs(Math.abs(v) - 2 / 3) < 0.01 : Math.abs(v) < 0.01
    // Concentrate samples at the return of each upholstered corner. The
    // seat cord lies just inside the turn from the face to the gusset.
    if (deep) {
      u += 0.21 * u * (1 - u * u)
      t += 0.21 * t * (1 - t * t)
      v += 0.31 * v * (1 - v * v)
    }
    const a = Math.abs(u),
      b = Math.abs(t)
    const line = (p) => Math.exp(-(p * p))
    const loose = seat ? 0.38 : 1
    const ripples =
      (line((t + 0.52 - 0.25 * u + 0.05 * phase) / 0.13) + line((t - 0.45 + 0.16 * u) / 0.11)) * a ** 4 +
      (line((u + 0.52 + 0.16 * t) / 0.1) + line((u - 0.37 - 0.12 * t + 0.04 * phase) / 0.09)) * b ** 4
    // Folds fan inward from short pulled sections of the seam. The paired
    // raised lip keeps the crease legible in light from either direction.
    const pinch = (s, q, r) => {
      const a = 14 * s + 3.1 * Math.sin(4.9 * s + q) + q + r * (4.2 + 2 * Math.cos(3 * s + q))
      const peak = Math.sin(a)
      return (
        (0.68 + 0.32 * Math.sin(8.65 * s + q)) *
        Math.exp(-r * 4.6) *
        (Math.pow(0.5 + 0.5 * peak, 6) - 0.48 * Math.pow(0.5 + 0.5 * Math.sin(a - 1.4), 4))
      )
    }
    const pull = pinch(t, phase + u, 1 - a) + pinch(u, phase + t * 3, 1 - b)
    // Vary the take-up along each hem and angle the gathers inward.
    const crimp = (s, r, c) => {
      const x =
        38 * s +
        2.6 * Math.sin(5.4 * s + c) +
        1.1 * Math.sin(13 * s + c) +
        c +
        r * (6 + 5 * Math.cos(c + 4 * s))
      return (
        Math.exp(-5 * r) *
        (0.67 + 0.33 * Math.cos(9 * s - c)) *
        ((0.5 + 0.5 * Math.cos(x)) ** 4 - 0.33 * Math.sin(x))
      )
    }
    const gather = paired ? crimp(u, 1 - b, phase + 2 * t) + crimp(t, 1 - a, phase + u) : 0
    const edge = seat ? 0.28 : 0.68
    const corner = deep ? 0.0205 * (a * b) ** 10 : (seat ? 0.028 : 0.04) * (a * b) ** 3
    const wave = Math.sin(5 * u + phase + 2 * t) * Math.cos(6 * t - 3 * u - phase)
    const crease =
      loose * (0.136 * wave + 0.065 * Math.sin(10 * t + 9 * u + phase) - 0.68 * ripples) -
      (seat ? 0.26 : 0.52) * pull -
      (deep ? 0.154 : 0.212) * gather
    const x =
      u *
        (0.5 * w -
          corner * (deep ? w : Math.min(w, d)) -
          Math.min(w * 0.052, seat ? 0.77 : 1.22) * v ** 2) +
      loose * 0.13 * a * a * Math.sin(t * 8 + phase)
    // Where the back pillow bears on a seat, compress both covers. Keep
    // the movement off the unsupported corners and the lower seat panel.
    const load = paired ? 1 - a ** 5 : 0
    const squash = seat ? 0 : 0.24 * load * Math.max(0, t) ** 4
    const sink = deep ? 0.29 * load * line((t + 0.5) / 0.23) * Math.max(0, v) : 0
    const z =
      t *
        (0.5 * d -
          corner * (deep ? d : Math.min(w, d)) -
          Math.min(d * 0.052, seat ? 0.77 : 0.96) * v ** 2) +
      loose * 0.26 * b * b * Math.cos(u * 7 + phase) -
      squash -
      (deep ? 0.16 : 0.21) * t * gather * v * v
    const fill =
      (1 - edge * ((2 * Math.abs(x)) / w) ** (seat ? 6 : 3.3)) *
      (1 - edge * ((2 * Math.abs(z)) / d) ** (seat ? 6 : 3.3))
    const y =
      v * Math.max(0.2, (h / 2) * fill + crease) +
      loose * (0.39 * Math.sin(3.6 * u + phase) * t * t + 0.31 * Math.cos(4 * t - phase) * a * a) -
      sink
    const compression = (seat ? 0.33 : 0.2) * Math.max(a, b) ** 13
    const dim = (tucked ? 0.16 : 0) + compression + Math.max(0, pull) * 0.13 + 0.105 * ripples
    // Slightly darken where the cushion meets its neighbors and frame.
    const contact = seat
      ? 0.24 * (1 - v) * 0.5 + (deep ? 0.32 * (1 - T.MathUtils.smoothstep(t, -0.42, -0.065)) : 0)
      : 0.2 * T.MathUtils.smoothstep(t, 0.52, 1)
    const value = Math.max(0.29, 1 - dim + 0.012 * wave - contact - 0.215 * gather)
    return [x, y, z, value]
  }
  return cover(
    parent,
    material,
    shape,
    paired ? [64, 6, seat ? 50 : 38] : w > 24 ? [34, 6, seat ? 32 : 22] : [22, 6, 16],
    seat ? [-2 / 3, 2 / 3] : [0],
  )
}
