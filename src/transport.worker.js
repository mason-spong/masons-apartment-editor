// Low frequency light transport for the furnished apartment. All distances
// within this worker are in 2" voxels. No camera data enters the cache.
const X = 208,
  Y = 54,
  Z = 172,
  D = X * Y,
  N = X * Y * Z
const grid = new Uint8Array(N)
const P = X / 2,
  Q = Y / 2,
  S = P * Q,
  K = N / 8
// Two stacked slabs share one sampler. The lower half holds window/lamp
// visibility. The upper half stores soft visibility for four ceiling banks.
const field = new Float32Array(8 * K)
const geometry = new Map()

// Rasterize triangles onto the plane perpendicular to their dominant axis.
// Mark subvoxel triangles too (bevels, thin table tops, folded cloth).
function mark(x, y, z) {
  if (x >= 0 && x < X && y >= 0 && y < Y && z >= 0 && z < Z)
    grid[(x | 0) + (y | 0) * X + (z | 0) * D] = 1
}
function surface(ax, ay, az, bx, by, bz, cx, cy, cz) {
  const lx = Math.max(0, Math.min(ax, bx, cx) | 0),
    rx = Math.min(X - 1, Math.max(ax, bx, cx) | 0)
  const ly = Math.max(0, Math.min(ay, by, cy) | 0),
    ry = Math.min(Y - 1, Math.max(ay, by, cy) | 0)
  if (rx - lx < 2 && ry - ly < 2) {
    mark((ax + bx + cx) / 3, (ay + by + cy) / 3, (az + bz + cz) / 3)
    if (Math.max(az, bz, cz) - Math.min(az, bz, cz) < 2) return
  }
  const u = bx - ax,
    v = by - ay,
    w = bz - az,
    l = cx - ax,
    m = cy - ay,
    n = cz - az
  const A = Math.abs(v * n - w * m),
    B = Math.abs(w * l - u * n),
    C = Math.abs(u * m - v * l)
  if (A > B && A > C) raster(ay, az, ax, v, w, u, m, n, l, X, D, 1, Y, Z)
  else if (B > C) raster(az, ax, ay, w, u, v, n, l, m, D, 1, X, Z, X)
  else raster(ax, ay, az, u, v, w, l, m, n, 1, X, D, X, Y)
}
function raster(x, y, z, u, v, w, l, m, n, a, b, c, dx, dy) {
  const det = u * m - v * l
  if (Math.abs(det) < 0.00001) return
  const lo = Math.max(0, Math.min(x, x + u, x + l) | 0),
    hi = Math.min(dx - 1, Math.max(x, x + u, x + l) | 0)
  const start = Math.max(0, Math.min(y, y + v, y + m) | 0),
    end = Math.min(dy - 1, Math.max(y, y + v, y + m) | 0)
  for (let j = start; j <= end; j++)
    for (let i = lo; i <= hi; i++) {
      const s = ((i + 0.5 - x) * m - (j + 0.5 - y) * l) / det
      const t = ((j + 0.5 - y) * u - (i + 0.5 - x) * v) / det
      if (s < -0.001 || t < -0.001 || s + t > 1.001) continue
      const k = Math.floor(z + w * s + n * t),
        id = a * i + b * j + c * k
      if (k >= 0 && id < N && k < (c === 1 ? X : c === D ? Z : Y)) grid[id] = 1
    }
}
function voxelize(row) {
  const [id, mat, pos, index] = row
  if (pos) geometry.set(id, { pos, index, world: new Float32Array(pos.length) })
  const { pos: r, index: indices, world: p } = geometry.get(id)
  for (let i = 0; i < r.length; i += 3) {
    const x = r[i],
      y = r[i + 1],
      z = r[i + 2]
    p[i] = (mat[0] * x + mat[4] * y + mat[8] * z + mat[12] + 8) * 0.5
    p[i + 1] = (mat[1] * x + mat[5] * y + mat[9] * z + mat[13] + 4) * 0.5
    p[i + 2] = (mat[2] * x + mat[6] * y + mat[10] * z + mat[14] + 8) * 0.5
  }
  const count = indices ? indices.length : p.length / 3
  for (let i = 0; i < count; i += 3) {
    const a = indices ? 3 * indices[i] : 3 * i,
      b = indices ? 3 * indices[i + 1] : a + 3,
      c = indices ? 3 * indices[i + 2] : a + 6
    surface(p[a], p[a + 1], p[a + 2], p[b], p[b + 1], p[b + 2], p[c], p[c + 1], p[c + 2])
  }
}
function visibility(x, y, z, dx, dy, dz, end) {
  const steps = Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz))
  if (steps <= end + 1) return 1
  dx /= steps
  dy /= steps
  dz /= steps
  x += dx
  y += dy
  z += dz
  for (let t = 1; t < steps - end; t++, x += dx, y += dy, z += dz) {
    if (grid[(x | 0) + (y | 0) * X + (z | 0) * D]) return 0
  }
  return 1
}
function trace(portals, lamps, banks) {
  field.fill(0)
  for (let z = 1, i = 0; z < Z; z += 2)
    for (let y = 1; y < Y; y += 2)
      for (let x = 1; x < X; x += 2, i += 4) {
        if (y < 2 || y > 51 || x < 4 || x > 202 || z < 4 || z > 168) continue
        // The closest fixtures dominate. A closed door cuts the paths
        // through it, while an open doorway admits a broad pool of spill.
        for (let bank = 0; bank < banks.length; bank++) {
          let energy = 0,
            litPower = 0
          for (const light of banks[bank]) {
            const dx = light[0] - x,
              dz = light[2] - z
            const r2 = dx * dx + dz * dz
            if (r2 >= 2916) continue
            const w = (1 - r2 / 2916) ** 2
            energy += w
            litPower += w * visibility(x, y, z, dx, light[1] - y, dz, 1.8)
          }
          field[4 * K + i + bank] = energy > 0 ? litPower / energy : 0
        }
        let total = 0,
          lit = 0
        for (const [px, py, pz, w, side] of portals) {
          const u = px - x,
            v = py - y,
            b = pz - z
          const d2 = u * u + v * v + b * b
          if (d2 > 12800) continue
          const energy = w / (d2 + 750)
          total += energy
          let hits = 0
          for (let j = 0; j < 8; j++) {
            const h = (j - 3.5) * w * 0.115
            hits += visibility(
              x,
              y,
              z,
              u + (side ? 0 : h),
              v + (((j * 3) % 8) - 3.5) * 2.75,
              b + (side ? h : 0),
              1.2,
            )
          }
          lit += energy * hits * 0.125
        }
        field[i] = total > 0 ? lit / total : 0
        // Trace a finite source rather than a single ray to the lamp axis.
        for (let j = 0; j < 3; j++) {
          const [px, py, pz] = lamps[j],
            u = px - x,
            v = py - y,
            b = pz - z
          if (u * u + v * v + b * b > 9800) continue
          let hits = 0
          for (let n = 0; n < 4; n++)
            hits += visibility(
              x,
              y,
              z,
              u + ((n % 2) - 0.5) * 2,
              v + (n - 1.5) * (j === 1 ? 4.2 : 1.15),
              b + (n < 2 ? 1 : -1),
              3.5,
            )
          field[i + j + 1] = hits * 0.25
        }
      }
  const tmp = new Float32Array(field.length)
  // Separable tent filter removes probe-grid noise while keeping penumbrae.
  for (let pass = 0; pass < 2; pass++)
    for (const step of [4, 4 * P, 4 * S]) {
      for (let offset = 0; offset < field.length; offset += 4 * K)
        for (let i = offset + step; i < offset + 4 * K - step; i++)
          tmp[i] = 0.25 * (field[i - step] + 2 * field[i] + field[i + step])
      field.set(tmp)
    }
  const out = new Uint8Array(field.length)
  for (let i = 0; i < out.length; i++) out[i] = 255 * field[i] + 0.5
  return out
}
self.onmessage = ({ data: { rows, portals, lamps, banks, revision } }) => {
  const start = performance.now()
  const live = new Set(rows.map((row) => row[0]))
  for (const id of geometry.keys()) if (!live.has(id)) geometry.delete(id)
  grid.fill(0)
  rows.forEach(voxelize)
  const voxels = grid.slice()
  for (let i = 0; i < N; i++) voxels[i] *= 255
  const light = trace(portals, lamps, banks)
  self.postMessage({ light, voxels, revision, ms: performance.now() - start }, [
    light.buffer,
    voxels.buffer,
  ])
}
