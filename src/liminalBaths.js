import { architecture } from './bathsArcade.js'
import * as T from 'three'
const white = 0xf5f6ee,
  turquoise = 0x176484,
  cobalt = 0x0b3a63,
  nickel = 0xaccad2,
  both = [-1, 1],
  pi = Math.PI

// Extruded half-shell with continuous UVs and rolled lip. Collision strips
// and the acceleration track are evaluated from this exact same centreline.
export function chute(w = 94, h = 161, arc = 8.74) {
  const geo = new T.BufferGeometry(),
    positions = [],
    faces = [],
    uvs = []
  const steps = 184,
    profile = []
  for (let i = 0; i <= 20; i++) {
    const theta = pi * (i / 20 - 0.5)
    profile.push([19 * Math.sin(theta), 18 * (1 - Math.cos(theta))])
  }
  profile.push([19.8, 19], [20.7, 18])
  for (let i = 20; i >= 0; i--) {
    const theta = pi * (i / 20 - 0.5)
    profile.push([20.7 * Math.sin(theta), 17.8 - 19.8 * Math.cos(theta)])
  }
  profile.push([-20.7, 18], [-19.8, 19], [-19, 18])
  const n = profile.length
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * arc
    for (let j = 0; j < n; j++) {
      const [offset, y] = profile[j]
      positions.push(
        (w + offset) * Math.cos(t),
        h + ((8 - h) * t) / arc + y,
        (w + offset) * Math.sin(t),
      )
      uvs.push(j / n, i / steps)
      if (i && j) {
        const k = i * n + j
        faces.push(k - n - 1, k - 1, k, k, k - n, k - n - 1)
      }
    }
    if (i === 0 || i === steps) {
      const k = i * n
      for (let j = 0; j < 20; j++) {
        const a = k + j,
          b = k + 43 - j
        if (!i) faces.push(a, a + 1, b, b, a + 1, b - 1)
        else faces.push(a, b, a + 1, b, b - 1, a + 1)
      }
    }
  }
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
  geo.setIndex(faces)
  geo.computeVertexNormals()
  return geo
}
function flume(api) {
  const { box, slab, put, cyl, rod, caption, tracks, col } = api
  const h = 161,
    r = 94,
    end = 8.74
  const at = (t) => ({ x: r * Math.cos(t), z: r * Math.sin(t), y: h + ((8 - h) * t) / end })
  const channel = (t, offset, up) => [
    (r + offset) * Math.cos(t),
    at(t).y + up,
    (r + offset) * Math.sin(t),
  ]
  api.custom('chute', chute())
  put('chute', 0, 0, 0, 1, 1, 1, 0x1588ab, 21)
  tracks.push({
    radius: r,
    end,
    at(t) {
      const p = at(t)
      return { ...p, x: p.x + col * 720, z: p.z - 2160 }
    },
  })
  // One central mast carries the sweep of the slide. Short triangular
  // outriggers replace a thicket of independent legs along the outside lip.
  const mast = 32
  cyl(mast, 8, 0, 13.5, 306, nickel, 6)
  slab(mast, 0, 13.5, 13.5, -145, 161, 0, 1.4).round = true
  for (const y of [-141, -4, 3, 159]) {
    cyl(mast, y, 0, y === -141 ? 28 : 16.8, 4.1, turquoise, 6)
  }
  for (let i = 0; i < 157; i++) {
    const t = ((i + 0.5) * end) / 157,
      p = at(t)
    slab(p.x, p.z, 40, 5.6, p.y - 2, p.y + 5, -t, 2.8)
    for (const s of both) {
      const [x, , z] = channel(t, s * 19, 0)
      slab(x, z, 2.1, 6.5, p.y + 4, p.y + 18.8, -t, 4)
    }
    if (i % 8 === 0) {
      for (const v of both)
        rod(channel(t, 19.8 * v, 19), channel(t + 0.003, 19.8 * v, 19), 0.56, nickel, 6)
      // Clamp bands follow the outside curvature, clear of the chute.
      for (let k = -6; k < 6; k++) {
        const on = (v) =>
          channel(t, 21.7 * Math.sin((v * pi) / 12), 18 - 20.98 * Math.cos((v * pi) / 12))
        rod(on(k), on(k + 1), 0.68, 0xb67327, 6)
      }
    }
    if (i % 21 === 4 || i === 156) {
      const start = p.y - 8
      cyl(mast, start, 0, 17, 7, turquoise, 6)
      rod([mast, start, 0], channel(t, 0, -8), 3.6, nickel, 6)
      rod(
        [mast, start - 19, 0],
        [mast + 0.65 * (p.x - mast), start, p.z * 0.65],
        2.35,
        turquoise,
        6,
      )
      cyl(p.x, p.y - 5, p.z, 8.5, 6, nickel, 6)
      cyl(p.x, p.y - 2.8, p.z, 11, 2, 0x986335, 6)
      // Swimmers can pass around the anchored struts, or dive under them.
      const angle = -Math.atan2(p.z, p.x - mast)
      const len = Math.hypot(p.x - mast, p.z)
      slab((p.x + mast) * 0.5, p.z * 0.5, len, 6, start - 3.6, start + 3.6, angle, 3)
      slab(mast + 0.325 * (p.x - mast), p.z * 0.325, len * 0.65, 4.7, start - 20, start, angle, 2.5)
    }
  }
  // Flight to the lip. Open risers, drain grooves, rail posts and flanged
  // escutcheons. Clearance under the flight is physically traversable.
  const x = 153
  const steps = 23,
    run = 10.3,
    rise = h / steps,
    start = -286
  for (let i = 0; i < steps; i++) {
    const y = (1 + i) * rise,
      z = start + (i + 0.5) * run
    box(x, y - 1.65, z, 50, 3.3, run - 0.035, white, 4)
    slab(x, z, 50, run, y - 3.3, y, 0, 2)
    box(x, y - 0.35, z - run * 0.5, 50.3, 0.85, 1.23, turquoise, 6)
    if (i % 5 === 1 || i === 22)
      for (const s of both) {
        cyl(x + s * 24, y + 16, z, 1.45, 34, nickel, 6)
        cyl(x + s * 24, y + 0.36, z, 3, 0.71, turquoise, 6)
        slab(x + s * 24, z, 1.4, 1.5, y - 2, y + 34)
      }
  }
  const finish = start + steps * run
  for (const s of both) {
    const x0 = x + 24 * s
    rod([x0, -2, start], [x0, h - 2, finish], 3.8, turquoise, 6, true)
    rod([x0, 20, start], [x0, h + 20, finish], 0.92, nickel, 6)
    for (let j = 0; j <= steps; j += 2) {
      cyl(x0, j * rise + 18.4, start + j * run, 1.3, 37, nickel, 6)
    }
    rod([x0, 37, start], [x0, h + 37, finish], 1.2, nickel, 6)
    for (let i = 0; i < steps; i++)
      slab(x0, start + run * (i + 0.5), 2, run, i * rise - 3, i * rise + 38)
  }
  box(126, h - 2.45, finish / 2, 108, 4.9, -finish, turquoise, 4)
  slab(126, finish / 2, 108, -finish, h - 4.9, h, 0, 1.4)
  const rails = [
    [73, finish, 129, finish],
    [73, finish, 73, 0],
    [177, finish, 177, 0],
    [116, 0, 177, 0],
  ]
  for (const [a, b, c, d] of rails) {
    const n = Math.ceil(Math.hypot(c - a, d - b) / 11)
    for (let i = 1; i < n; i++)
      cyl(a + (i * (c - a)) / n, h + 18.6, b + (i * (d - b)) / n, 1.11, 37, nickel, 6)
    for (const y of [18, 37]) rod([a, h + y, b], [c, h + y, d], 1.2, nickel, 6)
    cyl(a, h + 18, b, 2.33, 38, nickel, 6)
    slab((a + c) / 2, (b + d) / 2, Math.abs(a - c) + 2, Math.abs(b - d) + 2, h, h + 38)
  }
  // Keep the inner pier inside the spiral. A vertical support straight
  // below the edge of the top landing would pierce the second turn.
  for (const x0 of [49, 177]) {
    cyl(x0, 5, -47, 8, h + 149, nickel, 6)
    for (const y of [0, 151]) cyl(x0, y, -47, 11, 4, turquoise, 6)
    slab(x0, -47, 8, 8, -145, h - 2, 0, 4)
    if (x0 === 49) {
      box(66, h - 5, -47, 39, 5, 6, turquoise, 6)
      rod([49, h - 35, -47], [81, h - 5, -47], 2.3, nickel, 6)
      slab(66, -47, 39, 6, h - 7.5, h - 2.5)
    }
  }
  for (const s of both) {
    rod([94 + s * 21, h, -9], [94 + s * 21, h + 44, -9], 1.7, nickel, 6)
    slab(94 + s * 21, -9, 3, 3, h, h + 44)
  }
  box(94, h + 79, -8, 44, 12, 2, cobalt, 6)
  caption(94, h + 79, -9.1, 35, '01', 'FEET FIRST', '#114d74', '#ffffdf', pi)
  caption(94, h + 79, -6.93, 38, 'FLUME   01', '', '#16405a', '#efe7cf')
  for (const s of both) rod([94 + s * 20, h + 42, -8], [94 + s * 20, h + 79, -8], 1.14, nickel, 6)
}
export function baths(api) {
  architecture(api)
  if (api.col === 1) flume(api)
}
