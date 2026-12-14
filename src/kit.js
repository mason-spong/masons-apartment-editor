import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export const home = new T.Group(),
  items = [],
  actions = [],
  extras = []
export const H = 98.5
let seed = 17892
export function rand() {
  seed = (seed * 16807) % 2147483647
  return seed / 2147483647
}
export function texture(w, h, paint) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  paint(c.getContext('2d'), w, h)
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.anisotropy = 4
  return t
}
// Small, seamless noise fields sampled once at construction. Grid counts
// must be powers of two up to 256 for bitmask wrapping at the edges.
const field = Float32Array.from({ length: 256 * 256 }, () => rand() - 0.5)
export function grainNoise(u, v, cols, rows) {
  const x = u * cols,
    y = v * rows,
    i = Math.floor(x),
    j = Math.floor(y)
  const a = x - i,
    b = y - j,
    s = a * a * (3 - 2 * a),
    t = b * b * (3 - 2 * b)
  const l = i & (cols - 1),
    r = (i + 1) & (cols - 1),
    p = (j & (rows - 1)) << 8,
    q = ((j + 1) & (rows - 1)) << 8
  return (
    (1 - t) * ((1 - s) * field[p + l] + s * field[p + r]) +
    t * ((1 - s) * field[q + l] + s * field[q + r])
  )
}

// A power-of-two tile of sRGB reflectance. The sampler also supplies a micro-height and,
// optionally, finish roughness. Use central differences in tangent space so
// the grazing highlights follow the features that produced the color map.
export function surfaceMaps(size, sample, rough = false) {
  const height = new Float32Array(size * size)
  const finish = rough ? new Uint8ClampedArray(size * size) : null
  const rgb = new Float32Array(5)
  const map = texture(size, size, (g) => {
    const image = g.getImageData(0, 0, size, size),
      data = image.data
    for (let y = 0, i = 0; y < size; y++)
      for (let x = 0; x < size; x++, i++) {
        sample((x + 0.5) / size, (y + 0.5) / size, rgb)
        data[4 * i] = rgb[0]
        data[4 * i + 1] = rgb[1]
        data[4 * i + 2] = rgb[2]
        data[4 * i + 3] = 255
        height[i] = rgb[3]
        if (rough) finish[i] = rgb[4] * 255
      }
    g.putImageData(image, 0, 0)
  })
  const normalMap = texture(size, size, (g) => {
    const image = g.getImageData(0, 0, size, size),
      data = image.data
    for (let y = 0, i = 0; y < size; y++)
      for (let x = 0; x < size; x++, i++) {
        const dx = height[y * size + ((x - 1) & (size - 1))] - height[y * size + ((x + 1) & (size - 1))]
        const dy = height[(i + size) & (height.length - 1)] - height[(i - size) & (height.length - 1)]
        const k = 127 / Math.sqrt(1 + dx * dx + dy * dy)
        data[4 * i] = 128 + k * dx
        data[4 * i + 1] = 128 + k * dy
        data[4 * i + 2] = 128 + k
        data[4 * i + 3] = 255
      }
    g.putImageData(image, 0, 0)
  })
  normalMap.colorSpace = T.NoColorSpace
  const maps = { map, normalMap }
  if (rough) {
    maps.roughnessMap = texture(size, size, (g) => {
      const image = g.getImageData(0, 0, size, size),
        data = image.data
      for (let i = 0; i < finish.length; i++) {
        data[4 * i] = data[4 * i + 1] = data[4 * i + 2] = finish[i]
        data[4 * i + 3] = 255
      }
      g.putImageData(image, 0, 0)
    })
    maps.roughnessMap.colorSpace = T.NoColorSpace
  }
  return maps
}

const veneer = surfaceMaps(512, (u, v, out) => {
  const across = v + 0.061 * grainNoise(u, v, 4, 4) + 0.012 * grainNoise(u, v, 8, 8)
  const fiber = grainNoise(u, across, 4, 128)
  const line = Math.max(0, Math.cos(2 * Math.PI * (across * 36 + 0.5 * grainNoise(u, v, 4, 16))))
  const pores = line ** 6 * (0.5 + grainNoise(u, across, 64, 64))
  const shade = 237 + 20 * grainNoise(u, across, 2, 16) + 14 * fiber - 30 * pores + 10 * (rand() - 0.5)
  out[0] = shade + 4
  out[1] = shade
  out[2] = shade - 5 - pores * 9
  out[3] = 0.025 * fiber - 0.045 * pores
})
// Engineered quartz. Soft clouds sit below fine, semi-transparent chips.
// Most of the contrast is in the stone, with only a trace of surface relief.
const quartz = surfaceMaps(512, (u, v, out) => {
  const x = u + 0.026 * grainNoise(u, v, 16, 16)
  const y = v + 0.028 * grainNoise(v, u, 16, 16)
  const cloud = grainNoise(x, y, 4, 4) + 0.62 * grainNoise(x, y, 16, 16)
  const grit = grainNoise(u, v, 256, 256)
  const chips = grainNoise(u, v, 128, 128) + 0.65 * grit
  const smoky = T.MathUtils.smoothstep(chips, 0.21, 0.64)
  const clear = T.MathUtils.smoothstep(-chips, 0.17, 0.55)
  const fleck = T.MathUtils.smoothstep(rand(), 0.983, 1)
  const shade = 240 + 11 * cloud + 7 * grit + 6 * (rand() - 0.5)
  out[0] = shade + 3 + 12 * clear - 26 * smoky - 56 * fleck
  out[1] = shade + 13 * clear - 25 * smoky - 55 * fleck
  out[2] = shade - 6 + 16 * clear - 22 * smoky - 53 * fleck
  out[3] = 0.004 * grit + 0.003 * clear - 0.005 * smoky
})
// A shallow pressed bow catches the light differently across large appliance
// fronts. Fine, horizontal brush marks remain in the roughness as well.
const brushed = surfaceMaps(
  512,
  (u, v, out) => {
    const line = grainNoise(u, v, 4, 256) + 0.25 * grainNoise(u, v, 128, 256)
    const roll = grainNoise(u, v, 4, 2)
    const shade = 242 + 19 * line + 7 * roll
    out[0] = shade
    out[1] = shade + 0.5
    out[2] = shade + 1
    out[3] = 0.97 * roll + 0.027 * line
    out[4] = 0.277 + 0.07 * line + 0.035 * roll
  },
  true,
)
const fabric = texture(512, 512, (g, w, h) => {
  const image = g.getImageData(0, 0, w, h)
  const d = image.data
  for (let i = 0; i < w * h; i++) {
    const c = 251 - 38 * rand()
    d[4 * i] = c
    d[4 * i + 1] = c - 2
    d[4 * i + 2] = c - 5
    d[4 * i + 3] = 255
  }
  g.putImageData(image, 0, 0)
})
const palette = {
  oak: ['#dfbf95', veneer.map, 0.47],
  ash: ['#ecd4b2', veneer.map, 0.51],
  walnut: ['#90634e', veneer.map, 0.4],
  espresso: ['#64463b', veneer.map, 0.39],
  linen: ['#e8d8bf', fabric],
  slate: ['#645f5a', fabric],
  ivory: ['#fffaf4', fabric],
  navy: ['#394959', fabric],
  steel: ['#b2b4b2', null, 0.32, 0.63],
  stainless: ['#c7c7c4', brushed.map, 1, 0.695],
  brass: ['#d1a35f', null, 0.275, 0.71],
  chrome: ['#dadcdb', null, 0.175, 0.82],
  black: ['#28282a', null, 0.52],
  white: ['#faf9f4', null, 0.55],
  ceramic: ['#faf9f4', null, 0.2],
  quartz: ['#ffffff', quartz.map, 0.265],
  mirror: ['#bbcfce', null, 0.16, 0.43],
  screen: ['#20252c', null, 0.23, 0.15],
  glass: ['#adcfcb', null, 0.16, 0.1],
}
const mats = new Map()
export function mat(color) {
  if (color?.isMaterial) return color
  if (!mats.has(color)) {
    const [tint, map = null, roughness = 0.75, metalness = 0] = palette[color] || [color]
    const m = new T.MeshStandardMaterial({ color: tint, map, roughness, metalness })
    if (map === veneer.map) m.normalMap = veneer.normalMap
    if (map === quartz.map) m.normalMap = quartz.normalMap
    if (map === brushed.map) Object.assign(m, brushed)
    if (color === 'glass')
      Object.assign(m, { transparent: true, opacity: 0.27, depthWrite: false, side: T.DoubleSide })
    m.name = String(color)
    mats.set(color, m)
  }
  return mats.get(color)
}
export function group(p, x = 0, y = 0, z = 0, yaw = 0) {
  let o = new T.Group()
  o.position.set(x, y, z)
  o.rotation.y = yaw
  p.add(o)
  return o
}
export function item(name, layer, room, x, y, z, yaw = 0, note = '') {
  let o = group(home, x, y, z, yaw)
  o.name = name
  const key = room + ' / ' + name
  o.userData = {
    key: key + ' #' + items.filter((i) => i.userData.key.startsWith(key + ' #')).length,
    layer,
    room,
    note,
  }
  items.push(o)
  return o
}
export function motion(o, name, kind, axis, delta, onChange) {
  const v = kind === 'rotate' ? o.rotation : kind === 'scale' ? o.scale : o.position
  const a = { o, name, kind, axis, delta, v, base: v[axis], t: 0, target: 0, onChange }
  let root = o
  while (root.parent && root.parent !== home) root = root.parent
  a.root = root
  actions.push(a)
  o.userData.joint = actions.length - 1
  o.name = name
  return a
}
export function pose(a, f) {
  a.t = f
  a.v[a.axis] = a.base + f * a.delta
  a.onChange?.(a.v[a.axis])
}
const cube = new T.BoxGeometry(),
  sphere = new T.SphereGeometry(0.5, 20, 12)
function mesh(p, x, y, z, g, c) {
  const m = new T.Mesh(g, mat(c))
  m.position.set(x, y, z)
  p.add(m)
  m.castShadow = m.receiveShadow = !m.material.transparent
  return m
}
// Preserve physical grain size on narrow edges and large fronts. Each box
// face occupies one sixth of the UV buffer in both Three box variants.
let board = 0
function surfaceUV(geo, w, h, d, wood) {
  const uv = geo.attributes.uv,
    n = uv.count / 6
  const off = (++board * 0.618033989) % 1
  for (let axis = 0; axis < 3; axis++) {
    const width = axis === 0 ? d : w,
      height = axis === 1 ? d : h
    const vertical = wood && height > width
    for (let i = axis * 2 * n; i < (axis + 1) * 2 * n; i++) {
      const across = uv.getX(i) * width,
        up = uv.getY(i) * height
      if (wood)
        uv.setXY(i, (vertical ? up : across) / 54 + off, (vertical ? across : up) / 24 + off * 0.73)
      else uv.setXY(i, across / 24 + off, up / 24 + off)
    }
  }
}
export function box(p, x, y, z, w, h, d, c, r = 0) {
  const material = mat(c)
  const mapped =
    material.map === veneer.map || material.map === quartz.map || material.map === brushed.map
  const geo =
    r > 0
      ? new RoundedBoxGeometry(w, h, d, 1, Math.min(w * 0.48, h * 0.48, d * 0.48, r))
      : mapped
        ? cube.clone()
        : cube
  if (mapped) surfaceUV(geo, w, h, d, material.map === veneer.map)
  const o = mesh(p, x, y, z, geo, material)
  if (r <= 0) o.scale.set(w, h, d)
  return o
}
export function cyl(p, x, y, z, r, h, c, s = 24, t = r) {
  return mesh(p, x, y, z, new T.CylinderGeometry(t, r, h, s), c)
}
export function ball(p, x, y, z, w, h, d, c) {
  const o = mesh(p, x, y, z, sphere, c)
  o.scale.set(w, h, d)
  return o
}
export function rod(p, a, b, r, c) {
  const v = new T.Vector3(...a),
    dir = new T.Vector3(...b).sub(v),
    o = cyl(p, ...v.addScaledVector(dir, 0.5).toArray(), r, dir.length(), c, 12)
  o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize())
  return o
}
const grad = texture(128, 128, (g) => {
  let fill = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  fill.addColorStop(0, '#180e04')
  fill.addColorStop(0.54, '#180e0499')
  fill.addColorStop(1, '#180e0400')
  g.fillStyle = fill
  g.fillRect(0, 0, 128, 128)
})
const shades = new Map()
export function shade(p, x, y, z, w, d, opacity = 0.3) {
  if (!shades.has(opacity))
    shades.set(
      opacity,
      new T.MeshBasicMaterial({ map: grad, transparent: true, opacity, depthWrite: false }),
    )
  const o = mesh(p, x, y, z, new T.PlaneGeometry(w * 1.45, d * 1.45), shades.get(opacity))
  o.rotation.x = -Math.PI / 2
  o.userData.soft = true
  return o
}
// Batch only rigid siblings. Each hinge keeps its own local origin.
export function batch(root) {
  const sets = new Map(),
    dead = []
  root.updateWorldMatrix(true, true)
  const inv = root.matrixWorld.clone().invert()
  function visit(o) {
    if (o !== root && (o.userData.joint != null || o.userData.equipment || o.userData.keep)) {
      if (o.userData.equipment) extras.push(o)
      if (!o.isMesh) batch(o)
      return
    }
    if (
      o.isMesh &&
      !o.userData.soft &&
      !Array.isArray(o.material) &&
      !o.material.transparent &&
      o.geometry.attributes.uv
    ) {
      const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()
      g.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, o.matrixWorld))
      if (!sets.has(o.material)) sets.set(o.material, [])
      sets.get(o.material).push(g)
      dead.push(o)
    }
    for (let child of o.children) visit(child)
  }
  visit(root)
  for (let m of dead) m.removeFromParent()
  for (let [m, gs] of sets) {
    let merged = gs.length === 1 ? gs[0] : mergeGeometries(gs)
    if (merged) mesh(root, 0, 0, 0, merged, m)
    else for (let g of gs) mesh(root, 0, 0, 0, g, m)
  }
}
