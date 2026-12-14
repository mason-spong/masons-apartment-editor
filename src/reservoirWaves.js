import * as T from 'three'

// Inches, with cell centres on a fixed world lattice. The detailed patch
// moves by whole cells and keeps the overlapping history in world space.
const { abs, min, max, exp, sqrt, floor, ceil, round } = Math
const { clamp } = T.MathUtils
export function reserveBoundary(piers) {
  // At water level the large piers have a 21.5 inch collar.
  const posts = piers.map(([x, z, r]) => [x, z, r + (r > 26 ? 21.5 : 0)])
  function solid(x, z) {
    if (z > 360 || z < -7638 || abs(x) > (z < -3190 ? 2990 : 1950)) return true
    if (abs(z + 3190) < 86.5 && (x < -912 || x > -724)) return true
    return false
  }
  return { posts, solid }
}

export function waveGrid(local, boundary) {
  const nx = local ? 192 : 384,
    nz = local ? 192 : 512,
    cell = local ? 4 : 16
  const n = nx * nz,
    height = new Float32Array(n),
    velocity = new Float32Array(n)
  const foam = new Float32Array(n),
    wall = new Uint8Array(n)
  const bytes = new Uint8ClampedArray(n * 4)
  const packed = new Uint32Array(bytes.buffer)
  bytes.set([128, 128, 0, 128])
  const still = packed[0]
  const field = new T.DataTexture(new Uint8Array(bytes.buffer), nx, nz)
  field.magFilter = field.minFilter = T.LinearFilter
  const box = new T.Vector4(-3072, -7680, 1 / (cell * nx), 1 / (cell * nz))
  let x0 = box.x,
    z0 = box.y,
    left,
    top,
    right,
    bottom
  // The open reservoir carries longer gravity waves than the short
  // ripples in the spray patch. Keep the confined tank's wall returns.
  const ocean = !local && boundary.scroll
  const speed = local ? 47 : ocean ? 118 : 76
  // Taper the outer cells of a moving field without a repeated
  // distance calculation at each integration step.
  const absorbEdge = local || boundary.scroll
  const edge = new Float32Array(n)
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++)
      edge[j * nx + i] = absorbEdge ? min(1, min(i, j, nx - 1 - i, nz - 1 - j) * 0.085 + 0.06) : 1
  function mask() {
    for (let j = 0; j < nz; j++)
      for (let i = 0; i < nx; i++)
        wall[j * nx + i] = boundary.solid(x0 + (i + 0.5) * cell, z0 + (j + 0.5) * cell)
    for (const [x, z, r] of boundary.posts) {
      const a = (x - x0) / cell - 0.5,
        b = (z - z0) / cell - 0.5,
        s = r / cell
      for (let j = max(0, ceil(b - s)); j <= min(nz - 1, b + s); j++)
        for (let i = max(0, ceil(a - s)); i <= min(nx - 1, a + s); i++)
          if ((i - a) ** 2 + (j - b) ** 2 <= s * s) wall[j * nx + i] = 1
    }
  }
  // Long-lived fronts cover a small part of their bounding rectangle.
  // Track each row independently, including one neighbour for the stencil.
  const first = new Uint16Array(nz),
    last = new Uint16Array(nz)
  const lo = new Uint16Array(nz),
    hi = new Uint16Array(nz)
  function expand(t, b) {
    for (let j = t; j <= b; j++) {
      lo[j] = max(1, min(first[j] - 1, first[j - 1], first[j + 1]))
      hi[j] = min(nx - 2, max(last[j] + 1, last[j - 1], last[j + 1]))
    }
  }
  function empty() {
    first.fill(nx)
    last.fill(0)
    left = nx
    top = nz
    right = bottom = 0
  }
  function reset() {
    empty()
    height.fill(0)
    velocity.fill(0)
    foam.fill(0)
    packed.fill(still)
    field.needsUpdate = true
  }
  reset()
  mask()
  function follow(x, z) {
    if (!local && !boundary.scroll) return
    const dx = round((x - x0) / cell) - nx / 2,
      dz = round((z - z0) / cell) - nz / 2
    const border = local ? 22 : 62
    if (abs(dx) < border && abs(dz) < border) return
    if (abs(dx) >= nx || abs(dz) >= nz) reset()
    else if (left <= right) {
      for (const layer of [height, velocity, foam]) {
        const start = max(0, dz) * nx,
          end = min(nz, nz + dz) * nx
        layer.copyWithin(max(0, -dz) * nx, start, end)
        if (dz > 0) layer.fill(0, n - dz * nx)
        if (dz < 0) layer.fill(0, 0, -dz * nx)
        if (dx)
          for (let k = 0; k < n; k += nx) {
            if (dx > 0) {
              layer.copyWithin(k, k + dx, k + nx)
              layer.fill(0, k + nx - dx, k + nx)
            } else {
              layer.copyWithin(k - dx, k, k + nx + dx)
              layer.fill(0, k, k - dx)
            }
          }
      }
      left = max(1, left - dx)
      top = max(1, top - dz)
      right = min(nx - 2, right - dx)
      bottom = min(nz - 2, bottom - dz)
      if (left > right || top > bottom) reset()
      else {
        // Also clear the outer stencil. It must not become a fixed
        // nonzero boundary when a crest scrolls off the patch.
        for (const layer of [height, velocity, foam]) {
          layer.fill(0, 0, nx)
          layer.fill(0, n - nx)
          for (let i = nx; i < n - nx; i += nx) layer[i] = layer[i + nx - 1] = 0
        }
        // Recompute the row limits from the shifted data on the next step.
        first.fill(nx)
        last.fill(0)
        first.fill(left, top, bottom + 1)
        last.fill(right, top, bottom + 1)
        packed.fill(still)
      }
    }
    x0 += dx * cell
    z0 += dz * cell
    box.x = x0
    box.y = z0
    mask()
  }
  // A contact can drive positive pressure, suction, or a brief impulse.
  // The mirrored samples at solid neighbours enforce zero normal flow.
  function push(x, z, radius, goal, air, force, impulse = 0) {
    const a = (x - x0) / cell - 0.5,
      b = (z - z0) / cell - 0.5,
      r = radius / cell
    const l = max(1, ceil(a - r)),
      h = min(nx - 2, floor(a + r)),
      t = max(1, ceil(b - r)),
      d = min(nz - 2, floor(b + r))
    if (l > h || t > d) return
    const inv = 1 / (r * r)
    left = min(l, left)
    top = min(t, top)
    right = max(h, right)
    bottom = max(d, bottom)
    for (let j = t; j <= d; j++) {
      first[j] = min(first[j], l)
      last[j] = max(last[j], h)
      for (let i = l; i <= h; i++) {
        const k = j * nx + i
        const w = 1 - ((i - a) * (i - a) + (j - b) * (j - b)) * inv
        if (w <= 0 || wall[k]) continue
        const weight = w * w
        const change = force * weight * (goal - height[k])
        height[k] += change
        velocity[k] = clamp(
          velocity[k] * (1 - 0.73 * force * weight) + change * 1.2 + impulse * weight,
          -155,
          155,
        )
        foam[k] = max(foam[k], air * weight)
      }
    }
  }
  function step(dt) {
    if (left > right || !(dt > 0)) return
    const c = (dt * speed * speed) / (cell * cell)
    const damp = exp(-dt * (local ? 1.48 : ocean ? 0.28 : 0.53)),
      loss = exp(-dt * (local ? 0.41 : ocean ? 0.08 : 0.15)),
      fade = exp(-dt * (local ? 2.55 : 1.6))
    // A fast display takes more, smaller steps to seed a neighbouring
    // cell. Retiring at a fixed threshold would starve the wavefront.
    const threshold = ocean ? 0.075 * dt : 0.002
    const t = max(1, top - 1),
      b = min(nz - 2, bottom + 1)
    expand(t, b)
    for (let j = t; j <= b; j++)
      for (let k = j * nx + lo[j], end = j * nx + hi[j]; k <= end; k++) {
        if (wall[k]) continue
        const h = height[k]
        const lap =
          (wall[k - 1] ? h : height[k - 1]) +
          (wall[k + 1] ? h : height[k + 1]) +
          (wall[k - nx] ? h : height[k - nx]) +
          (wall[k + nx] ? h : height[k + nx]) -
          4 * h
        velocity[k] = velocity[k] * damp + c * lap
      }
    empty()
    for (let j = t; j <= b; j++) {
      let a = nx,
        end = 0
      for (let i = lo[j], k = j * nx + i, r = hi[j]; i <= r; i++, k++) {
        if (wall[k]) continue
        const absorb = edge[k]
        const v = velocity[k] * absorb
        const h = clamp((height[k] * loss + v * dt) * absorb, -14, 14)
        const f = min(1, (foam[k] + dt * max(0, abs(v) - 24) * 0.009) * fade) * absorb
        if (abs(h) + 0.1 * abs(v) + f < threshold) {
          height[k] = velocity[k] = foam[k] = 0
          continue
        }
        height[k] = h
        velocity[k] = v
        foam[k] = f
        a = min(i, a)
        end = i
      }
      if (end) {
        first[j] = a
        last[j] = end
        left = min(left, a)
        right = max(right, end)
        top = min(top, j)
        bottom = j
      }
    }
  }
  function advance(dt) {
    // CFL below .60 even if a tab misses frames.
    const steps = max(1, ceil((dt * speed) / (cell * 0.59)))
    for (let i = 0; i < steps; i++) step(dt / steps)
  }
  function upload() {
    if (left > right) return false
    // Zero retired texels so a second pass has no ghost.
    packed.fill(still)
    const slope = 128 / (2 * cell)
    const t = max(1, top - 1),
      b = min(nz - 2, bottom + 1)
    expand(t, b)
    for (let j = t; j <= b; j++)
      for (let k = j * nx + lo[j], end = j * nx + hi[j]; k <= end; k++) {
        if (wall[k]) continue
        const h = height[k],
          p = 4 * k
        bytes[p] =
          128 + slope * ((wall[k + 1] ? h : height[k + 1]) - (wall[k - 1] ? h : height[k - 1]))
        bytes[p + 1] =
          128 + slope * ((wall[k + nx] ? h : height[k + nx]) - (wall[k - nx] ? h : height[k - nx]))
        bytes[p + 2] = 255 * foam[k]
        bytes[p + 3] = 128 + 8 * h
      }
    field.needsUpdate = true
    return true
  }
  function read(x, z) {
    const i = floor((x - x0) / cell),
      j = floor((z - z0) / cell)
    return i < 0 || i >= nx || j < 0 || j >= nz ? 0 : height[j * nx + i]
  }
  return { field, box, reset, follow, push, advance, upload, read }
}
