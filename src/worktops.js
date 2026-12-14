import * as T from 'three'
import { mat } from './kit.js'

// Two slabs separated only by the range. Partition each at the cabinet
// boundary for picking and isolation. The matching ends share positions,
// normals and UVs, with no interior faces in the assembled kitchen.
export function worktops(sink, corner, coffee, bar) {
  // Plan coordinates in inches, followed by the direction to offset each
  // corner as the quarter-round rolls in from the edge to the flat top.
  const west = [0, 25.5, 1, 0],
    elbow = [25.5, 25.5, -1, -1]
  slab(
    sink,
    corner,
    [west, [0, 0, 1, 1], [102, 0, -1, 1], [102, 25.5, -1, -1], elbow],
    [
      [32, 6.5, -1, -1],
      [32, 22.5, -1, 1],
      [58, 22.5, 1, 1],
      [58, 6.5, 1, -1],
    ],
  )
  slab(corner, sink, [elbow, [25.5, 40.5, -1, -1], [0, 40.5, 1, -1], west])

  const north = [25.5, 85.9375, -1, 1],
    south = [25.5, 118, 1, -1]
  slab(coffee, bar, [south, [0, 118, 1, -1], [0, 70.5, 1, 1], [25.5, 70.5, -1, 1], north])
  slab(bar, coffee, [
    north,
    [89, 85.9375, -1, 1],
    [89, 128.0625, -1, -1],
    [25.5, 128.0625, 1, -1],
    south,
  ])
}

const radius = 0.125
const arc = Array.from({ length: 4 }, (_, i) => {
  const angle = (i * Math.PI) / 6
  return {
    inset: radius * (1 - Math.sin(angle)),
    y: 36 - radius * (1 - Math.cos(angle)),
    up: Math.cos(angle),
    out: Math.sin(angle),
    travel: radius * angle,
  }
})
const rings = [
  ...arc,
  ...arc
    .slice()
    .reverse()
    .map((p) => ({
      ...p,
      y: 70.5 - p.y,
      up: -p.up,
      travel: 1.5 - 2 * radius + Math.PI * radius - p.travel,
    })),
]
function slab(owner, neighbor, outline, hole = []) {
  const position = [],
    normal = [],
    uv = []
  function face(a, b, c) {
    for (const v of [a, b, c]) {
      position.push(...v.p)
      normal.push(...v.n)
      uv.push(v.u / 24, -v.v / 24)
    }
  }
  function flush(end = false) {
    const geo = new T.BufferGeometry()
    for (const [name, data, size] of [
      ['position', position, 3],
      ['normal', normal, 3],
      ['uv', uv, 2],
    ]) {
      geo.setAttribute(name, new T.Float32BufferAttribute(data, size))
      data.length = 0
    }
    owner.updateMatrix()
    geo.applyMatrix4(owner.matrix.clone().invert())
    const mesh = new T.Mesh(geo, mat('quartz'))
    mesh.castShadow = mesh.receiveShadow = true
    if (end) {
      // Only expose this cut when isolating an individual assembly.
      mesh.userData.keep = true
      Object.defineProperty(mesh, 'visible', { get: () => !neighbor.visible })
    }
    owner.add(mesh)
  }
  const flat = ([x, z, dx, dz]) => new T.Vector2(x + radius * dx, z + radius * dz)
  const rim = outline.map(flat),
    cut = hole.map(flat)
  const points = rim.concat(cut)
  const cap = (i, up) => {
    const { x: u, y: v } = points[i]
    return { p: [u, up === 1 ? 36 : 34.5, v], n: [0, up, 0], u, v }
  }
  for (const [a, b, c] of T.ShapeUtils.triangulateShape(rim, hole.length ? [cut] : [])) {
    face(cap(a, 1), cap(c, 1), cap(b, 1))
    face(cap(a, -1), cap(b, -1), cap(c, -1))
  }
  function edge(a, b, end = false) {
    const nx = Math.sign(b[1] - a[1]),
      nz = Math.sign(a[0] - b[0])
    function vertex([x, z, dx, dz], r) {
      const { inset, y, out, up, travel } = r
      const px = x + dx * inset,
        pz = z + dz * inset
      // Unfold the lip into the top's UV plane at physical scale.
      // An isolated cut can terminate against a straight wall edge.
      const length = nx * dx || nz * dz ? travel : 36 - y
      return {
        p: [px, y, pz],
        n: end ? [nx, 0, nz] : [nx * out, up, nz * out],
        u: nx ? x + dx * radius + nx * length : px,
        v: nz ? z + dz * radius + nz * length : pz,
      }
    }
    for (let i = 1; i < rings.length; i++) {
      const p = vertex(a, rings[i - 1]),
        q = vertex(b, rings[i - 1])
      const r = vertex(b, rings[i]),
        s = vertex(a, rings[i])
      face(p, q, r)
      face(p, r, s)
    }
  }
  for (let i = 1; i < outline.length; i++) edge(outline[i - 1], outline[i])
  for (let i = 0; i < hole.length; i++) edge(hole[i], hole[(i + 1) % hole.length])
  flush()
  edge(outline.at(-1), outline[0], true)
  flush(true)
}
