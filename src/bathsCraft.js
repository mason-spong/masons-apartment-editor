import * as T from 'three'

// Local inches. Two service departments share enamel, screen printed station
// numbers and bent pipework. Capped joins and cast collars protect the corners.
export const porcelain = 0xf4efdf,
  milk = 0xecebd9,
  bronze = 0x976635,
  nick = 0xaab6b2,
  pewter = 0x546b6a,
  vermilion = 0xb12f1b,
  oxblood = 0x812716,
  ceramic = 0x216f75,
  midnight = 0x113846,
  steam = 0xf2fbff,
  both = [-1, 1],
  pi = Math.PI,
  q = pi / 2

// Planar vocabulary for the four elevations. Local positive z is the outward face.
export function elevation(api, x, z, yaw = 0) {
  const c = Math.cos(yaw),
    s = Math.sin(yaw)
  const point = (u, y, d) => [x + c * u + s * d, y, z - s * u + c * d]
  const put = (shape, u, y, d, w, H, t, col, id = 0, rx = 0, rz = 0) =>
    api.put(shape, ...point(u, y, d), w, H, t, col, id, rx, yaw, rz)
  const box = (...args) => put('slab', ...args)
  const bevel = (...args) => put('bevel', ...args)
  const disc = (u, y, d, r, t, col, id = 6) => put('barrel', u, y, d, r * 2, t, r * 2, col, id, q)
  const screw = (u, y, d, r = 0.24, col = nick) =>
    put('pin', u, y, d, r * 2, 0.32, r * 2, col, 6, q)
  const ring = (u, y, d, diameter, col, id = 6) =>
    put('tube', u, y, d, diameter, diameter, diameter, col, id)
  const rod = (a, b, r, col, id = 6, square = false) =>
    api.rod(point(...a), point(...b), r, col, id, square)
  const slab = (u, d, w, t, lo, hi, r) => {
    const [a, , b] = point(u, 0, d)
    return api.slab(a, b, w, t, lo, hi, yaw, r)
  }
  const sign = (u, y, d, w, text, sub, paper, ink) =>
    api.caption(...point(u, y, d), w, text, sub, paper, ink, yaw)
  return { point, put, box, bevel, disc, screw, ring, rod, slab, sign }
}

// Parallel transport keeps a welded tube circular as the centre line bends
// through the corner. Sample densely at elbows but use only two rings along
// any straight, no matter how long. Batch by finish for the whole room.
const runs = new WeakMap()
export function pipe(api, points, radius, col, fillet = 7, id = 6, sides = 8) {
  if (!runs.has(api.group)) runs.set(api.group, new Map())
  const batches = runs.get(api.group),
    key = 'bath-bend-' + id + '-' + col
  if (!batches.has(key)) batches.set(key, { position: [], normal: [], uv: [], index: [], col, id })
  const { position, normal, uv, index } = batches.get(key)
  const pts = points.map((p) => new T.Vector3(...p))
  const slices = radius > 2 ? 14 : 10
  const tangent = pts[1].clone().sub(pts[0]).normalize()
  const axis = Math.abs(tangent.y) < 0.9 ? new T.Vector3(0, 1, 0) : new T.Vector3(1, 0, 0)
  const radial = new T.Vector3().crossVectors(tangent, axis).normalize()
  const binormal = new T.Vector3(),
    turn = new T.Quaternion(),
    v = new T.Vector3()
  let prev = -1
  function sweep(p, t) {
    radial.applyQuaternion(turn.setFromUnitVectors(tangent, t)).normalize()
    tangent.copy(t)
    binormal.crossVectors(tangent, radial)
    const base = position.length / 3
    for (let j = 0; j < slices; j++) {
      const a = (2 * pi * j) / slices
      v.copy(radial).multiplyScalar(Math.cos(a)).addScaledVector(binormal, Math.sin(a))
      normal.push(v.x, v.y, v.z)
      position.push(p.x + v.x * radius, p.y + v.y * radius, p.z + v.z * radius)
      uv.push(j / slices, 0.5)
      if (prev !== -1) {
        const k = (j + 1) % slices
        index.push(prev + j, prev + k, base + j, prev + k, base + k, base + j)
      }
    }
    prev = base
  }
  sweep(pts[0], tangent)
  for (let j = 1; j < pts.length - 1; j++) {
    const start = pts[j].clone().sub(pts[j - 1]),
      finish = pts[j + 1].clone().sub(pts[j])
    const r = Math.min(fillet, start.length() * 0.485, finish.length() * 0.485)
    start.normalize()
    finish.normalize()
    if (start.dot(finish) > 0.99999) continue
    const a = pts[j].clone().addScaledVector(start, -r),
      b = pts[j].clone().addScaledVector(finish, r)
    const elbow = new T.QuadraticBezierCurve3(a, pts[j], b)
    sweep(a, start)
    for (let k = 1; k <= sides; k++) {
      const u = k / sides
      sweep(elbow.getPoint(u), start.clone().lerp(finish, u).normalize())
    }
  }
  sweep(pts.at(-1), tangent)
}

// One continuous strand in the rooms with a loose end of cotton.
export function cord(api, points, radius, col, samples) {
  const curve = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)))
  api.custom('bath-cord', new T.TubeGeometry(curve, samples, radius, 8, false))
  api.put('bath-cord', 0, 0, 0, 1, 1, 1, col)
}

export function finishPipes(api) {
  for (const [key, batch] of runs.get(api.group) || []) {
    const g = new T.BufferGeometry()
    for (const name of ['position', 'normal', 'uv'])
      g.setAttribute(name, new T.Float32BufferAttribute(batch[name], name === 'uv' ? 2 : 3))
    g.setIndex(batch.index)
    api.custom(key, g)
    api.put(key, 0, 0, 0, 1, 1, 1, batch.col, batch.id)
  }
  runs.delete(api.group)
}

export function arch(api, key, rise, radius, top, thick) {
  // Matching column faces meet the *same* circle that cuts out the impost.
  const profile = new T.Shape()
  profile.moveTo(-radius, top)
  profile.lineTo(-radius, rise)
  profile.absarc(0, rise, radius, pi, 0, true)
  profile.lineTo(radius, top)
  profile.closePath()
  api.custom(
    key,
    new T.ExtrudeGeometry(profile, {
      depth: thick,
      bevelEnabled: false,
      curveSegments: 32,
    }).translate(0, 0, -thick * 0.5),
  )
}

// Cable-suspended steel louvers with porcelain end caps, fluorescent tubes and
// pitched reflectors. Each shade has a dark side when viewed from above.
export function fixture(api, x, y, z, w, yaw = 0, lit = 0xf9efd6) {
  const e = elevation(api, x, z, yaw)
  e.box(0, y + 3.15, 0, w, 1.6, 9, pewter, 6)
  for (const s of both) {
    const a = s * (w * 0.5 - 2)
    e.box(a, y + 1.3, 0, 1.7, 3.7, 10, milk, 6)
    e.rod([a, y + 4, 0], [a, api.h, 0], 0.23, pewter)
    e.box(a, api.h - 0.65, 0, 3, 1.3, 4, pewter, 6)
    e.box(0, y + 1.5, s * 4.74, w, 3.7, 0.48, nick, 6, -s * 0.39)
    e.rod([-w * 0.5 + 2, y + 0.92, s * 2], [w * 0.5 - 2, y + 0.92, s * 2], 0.92, lit, lit ? 12 : 6)
  }
  if (lit) {
    e.box(0, y + 0.42, 0, w - 5.6, 0.61, 5.6, lit, 11)
  }
}
