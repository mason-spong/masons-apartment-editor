// A portal origin is the midpoint of the threshold at the finished floor.
// Normals point into the space, so walking out reduces signed distance.
export function threshold(x, y, z, nx, nz) {
  return { x, y, z, nx, nz, w: 36, h: 84 }
}
export function through(p, t) {
  const dx = p.x - t.x,
    dz = p.z - t.z
  return (
    dx * t.nx + dz * t.nz <= 0 &&
    Math.abs(dx * t.nz - dz * t.nx) < t.w / 2 &&
    (!Number.isFinite(p.y) || (p.y > t.y && p.y < t.y + t.h))
  )
}
