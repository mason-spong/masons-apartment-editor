import { ceilingRig } from './fixtures.js'
import * as T from 'three'
import {
  H,
  item,
  group,
  box,
  rod,
  cyl,
  ball,
  motion,
  texture,
  rand,
  grainNoise,
  surfaceMaps,
} from './kit.js'

const R = Math.PI / 2,
  paint = '#e7e2d7',
  trim = '#faf7ef',
  nickel = '#a39f93'
export const cuts = [],
  blocks = [],
  ceilings = [],
  portals = [],
  partitions = []
function above(o, side = 0) {
  o.userData.keep = true
  cuts.push([o, side])
  return o
}
function arch(name, room, x, z, rot = 0, note = '') {
  return item(name, 'shell', room, x, 0, z, rot, note)
}
// Keep a single floor coordinate system across the apartment. Each 90-inch
// repeat contains 40 strips. Stagger the end joints across the texture seam.
function oakFloor() {
  const planks = Array.from({ length: 40 }, () => {
    const start = rand(),
      joint = 0.37 + rand() * 0.23
    return {
      start,
      joint,
      boards: [0, 1].map(() => ({
        value: (rand() - 0.5) * 25,
        warmth: (rand() - 0.5) * 12,
        phase: rand() * 16,
        heart: 0.1 + 0.8 * rand(),
        knot: rand() < 0.19 ? rand() * 0.6 + 0.2 : -1,
      })),
    }
  })
  const maps = surfaceMaps(
    1024,
    (u, v, out) => {
      const strip = u * 40,
        index = Math.floor(strip),
        s = strip - index
      const { start, joint, boards } = planks[index]
      const y = (v + start) % 1,
        first = y < joint,
        offset = first ? y : y - joint,
        length = first ? joint : 1 - joint
      const { phase, value, warmth, heart, knot } = boards[first ? 0 : 1]
      const t = offset / length
      const dx = s - heart,
        dy = t - knot
      const eye = 1 / (1 + dx * dx * 65 + dy * dy * 1800)
      const wave =
        0.22 * grainNoise(t + phase, s * 0.11, 4, 4) + 0.025 * grainNoise(t + phase, s * 0.3, 16, 8)
      const across = s + wave + 0.29 * (t - 0.5) * (t - 0.5) + dx * eye * 2.5
      const arc = (across - heart) ** 2 * 3 + across * 6 + grainNoise(t + phase, across * 0.2, 4, 16)
      const latewood = Math.max(0, Math.cos(arc * 2 * Math.PI)) ** 4
      const fiber = grainNoise(t + phase, across * 0.5, 8, 64)
      const pore = grainNoise(t + phase, across * 0.5, 64, 64)
      const fleck = (rand() - 0.5) * 8
      const along = Math.min(s, 1 - s) * 25.6,
        end = Math.min(offset, length - offset) * 1024
      const groove = Math.max(0, 1 - Math.min(along / 0.8, end / 1.1))
      const tone = value + 15 * fiber + 8 * pore + fleck - 10 * latewood - 52 * eye - 40 * groove
      out[0] = 207 + tone * 1.26 + 0.42 * warmth
      out[1] = 171 + tone * 1.26
      out[2] = 126 + tone * 1.26 - 0.74 * warmth
      out[3] = 0.022 * fiber + 0.011 * pore - 0.011 * latewood - 0.125 * groove
      out[4] = 0.355 + 0.113 * fiber + 0.055 * latewood + 0.0025 * value + 0.23 * groove
    },
    true,
  )
  return new T.MeshStandardMaterial({ name: 'Satin oak strips', ...maps })
}
function tileFloor(kitchen) {
  const tint = Float32Array.from({ length: 64 }, () => rand() * 9 - 4.5)
  const maps = surfaceMaps(
    512,
    (u, v, out) => {
      const x = u * 8,
        y = v * 8,
        i = Math.floor(x),
        j = Math.floor(y)
      const distance = Math.min(x - i, 1 + i - x, y - j, 1 + j - y) * 64
      const seam = Math.max(0, 1 - distance / 1.23)
      const shade = grainNoise(u, v, 16, 16) * 6 + grainNoise(u, v, 64, 64) * 5
      const extra = tint[i + j * 8] + shade + 5 * (rand() - 0.5) - seam * 54
      out[0] = (kitchen ? 216 : 228) + extra
      out[1] = (kitchen ? 204 : 225) + extra
      out[2] = (kitchen ? 187 : 216) + extra
      out[3] = 0.002 * shade - 0.148 * seam
      out[4] = 0.41 + 0.006 * shade + 0.45 * seam
    },
    true,
  )
  return new T.MeshStandardMaterial({ name: kitchen ? 'Sand tile' : 'Pearl tile', ...maps })
}
function floors() {
  const finishes = [oakFloor(), tileFloor(true), tileFloor(false)]
  function slab(room, x, z, X, Z, id = 0) {
    let o = arch(id ? 'Tile' : 'Oak floor', room, (x + X) / 2, (z + Z) / 2)
    o.userData.floor = true
    let p = new T.PlaneGeometry(X - x, Z - z),
      uv = p.attributes.uv
    for (let i = 0; i < 4; i++)
      uv.setXY(
        i,
        (x + (X - x) * uv.getX(i)) / (id ? 96 : 90),
        (-Z + (Z - z) * uv.getY(i)) / (id ? 96 : 90),
      )
    let m = new T.Mesh(p, finishes[id])
    m.rotation.x = -R
    m.receiveShadow = true
    o.add(m)
    box(o, 0, -2.03, 0, X - x, 4, Z - z, '#c1b9a9')
    let top = group(o, 0, H + 0.3, 0)
    top.userData.keep = true
    ceilings.push(top)
    box(top, 0, 0, 0, X - x, 0.6, Z - z, '#fbf7ee').castShadow = false
  }
  slab('Kitchen', -5, -5, 161, 119, 1)
  slab('Bath', 161, -5, 246, 99, 2)
  slab('Sewing', 246, -5, 401, 142)
  slab('Hall', 161, 99, 246, 169)
  slab('Bedroom', 246, 142, 401, 169)
  slab('Living', 25, 119, 199.5, 169)
  slab('Living', 25, 169, 199.5, 333)
  slab('Bedroom', 199.5, 169, 340, 307)
  slab('En suite', 340, 169, 401, 307, 2)
}
function collision(x, z, X, Z) {
  blocks.push([Math.min(x, X), Math.min(z, Z), Math.max(x, X), Math.max(z, Z)])
}
// Segments use their lower plan coordinate and the wall centreline.
function wall(room, vert, pos, a, b, thick, side = 0, openings = []) {
  const o = arch('Wall', room, vert ? pos : a, vert ? a : pos, vert ? -R : 0)
  o.userData.wall = true
  const upper = above(group(o), side)
  const low = side ? 9 : 49
  function rect(A, B, h1, h2, base = false) {
    if (B <= A || h2 <= h1) return
    const mid = (A + B) / 2 - a,
      w = B - A
    if (h1 < low) box(o, mid, (Math.min(low, h2) + h1) / 2, 0, w, Math.min(low, h2) - h1, thick, paint)
    if (h2 > low) {
      const bottom = Math.max(h1, low)
      const panel = box(upper, mid, (bottom + h2) / 2, 0, w, h2 - bottom, thick, paint)
      if (side) {
        upper.sections ??= []
        upper.sections.push([mid, w, thick, bottom, h2, panel.material])
      }
    }
    if (base) {
      partitions.push([o, vert, pos, A, B])
      if (vert) collision(pos - thick / 2, A, pos + thick / 2, B)
      else collision(A, pos - thick / 2, B, pos + thick / 2)
      for (let s of [-1, 1]) {
        if (side && (vert ? -s : s) === side[vert ? 0 : 1]) continue
        box(o, mid, 1.65, s * (thick / 2 + 0.27), w, 3.3, 0.54, trim, 0.09)
      }
    }
  }
  let last = a
  for (const [l, r, sill = 0, top = 80] of openings) {
    rect(last, l, 0, H, true)
    rect(l, r, top, H)
    if (sill) rect(l, r, 0, sill, true)
    last = r
  }
  rect(last, b, 0, H, true)
}
function door(room, name, hingeX, hingeZ, width, yaw, sign, swing, depth = 4, outside = 0) {
  const o = arch(
    name,
    room,
    hingeX,
    hingeZ,
    yaw,
    'Opening estimated from casing and hinge position. Trim is included in the overall size.',
  )
  const frame = above(group(o), outside)
  const mid = (width * sign) / 2
  for (let s of [-1, 1]) {
    for (let a of [-1, 1])
      box(
        frame,
        mid + a * (width / 2 + 1.1),
        40.05,
        s * (depth / 2 + 0.32),
        2.2,
        80.1,
        0.64,
        trim,
        0.085,
      )
    box(frame, mid, 81.1, s * (depth / 2 + 0.32), width + 4.4, 2.2, 0.64, trim, 0.1)
  }
  const pivot = group(o, 0, 0, swing * (depth / 2 + 0.05))
  // Rebate the closed leaf into a three-sided stop. The reveal still reads
  // as a shadow line but no longer leaks bright light along the two jambs.
  const stop = swing * (depth / 2 - 2.13)
  for (const s of [-1, 1])
    box(frame, mid + s * (width / 2 - 0.17), 40, stop, 0.38, 79.2, 1.2, trim, 0.04)
  box(frame, mid, 79.8, stop, width, 0.45, 1.2, trim, 0.04)
  const p = group(pivot, 0, 0, -swing * 0.8)
  const pane = above(group(p), outside)
  portals.push([pane, width, sign])
  // The cut shares an exact edge. Overlapping bevels shimmer at eye level.
  const cut = outside ? 9 : 49
  for (const [g, base, top] of [
    [p, 0.37, cut],
    [pane, cut, 79.77],
  ])
    box(g, mid, (base + top) / 2, 0, width - 0.16, top - base, 1.46, '#f7f4ed')
  for (let y of [9, 40, 71]) {
    cyl(pane, 0, y, swing * 0.78, 0.18, 3.5, 'steel', 10)
    for (let i of [-1, 1]) cyl(pane, 0, y + i * 1.78, swing * 0.78, 0.21, 0.095, 'steel', 10)
  }
  box(pane, sign * (width - 0.074), 36, 0, 0.049, 2.28, 0.99, 'steel')
  for (let k of [-1, 1]) {
    let x = (width - 2.55) * sign
    rod(pane, [x, 36, k * 0.72], [x, 36, k * 1.05], 1.35, 'steel')
    rod(pane, [x, 36, k * 1.04], [x, 36, k * 1.16], 0.66, 'steel')
    rod(pane, [x, 36, k], [x, 36, k * 2.7], 0.45, 'chrome')
    rod(pane, [x, 36, k * 2.7], [x - 3.6 * sign, 36.25, k * 2.7], 0.38, 'steel')
    if (outside) {
      box(pane, x, 40, k * 1.1, 2.9, 5, 0.8, 'steel', 0.35)
      box(pane, x, 40.3, k * 1.6, 2.4, 3.6, 0.3, 'black', 0.15)
      rod(pane, [mid, 58, k * 0.72], [mid, 58, k * 0.86], 0.32, 'steel')
    }
  }
  motion(pivot, 'Door', 'rotate', 'y', -sign * swing * R)
}
function windowUnit(room, x, z, w, sill, yaw, n, side) {
  let o = arch('Double-hung window', room, x, z, yaw)
  let p = above(group(o), side)
  const top = 81,
    h = top - sill
  // Privacy glass belongs to the moving sash, leaving a real opening below it.
  let glazing = 'glass'
  if (room === 'En suite') {
    const maps = surfaceMaps(128, (u, v, out) => {
      const grain = grainNoise(u, v, 128, 128)
      out[0] = out[1] = out[2] = 228 + 35 * grain + 12 * grainNoise(u, v, 8, 4)
      out[3] = grain * 0.19
    })
    glazing = new T.MeshStandardMaterial({
      name: 'Privacy glass', color: 0xc3d6d5, ...maps, roughness: 0.71,
      transparent: true, opacity: 0.85, depthWrite: false,
      emissive: 0xd6e5eb, emissiveMap: maps.map,
    })
  }
  const sky = new T.MeshBasicMaterial({
    map: texture(32, 256, (g) => {
      const a = g.createLinearGradient(0, 0, 0, 256)
      a.addColorStop(0, '#c2d9e3')
      a.addColorStop(0.58, '#fffdf3')
      a.addColorStop(1, '#c3ccaa')
      g.fillStyle = a
      g.fillRect(0, 0, 32, 256)
    }),
  })
  box(p, 0, top - h / 2, -4.5, w, h, 0.15, sky)
  for (let s of [-1, 1]) box(p, s * (w / 2 + 0.85), top - h / 2, 0, 2.3, h + 3, 1.5, trim, 0.08)
  box(p, 0, top + 1, 0, w + 4, 2, 2, trim, 0.12)
  box(p, 0, sill - 0.15, 0.45, w + 5, 1.15, 4, trim, 0.13)
  if (sill < 39) box(p, 0, sill - 1.68, 0.38, w + 3.7, 1.93, 0.84, trim, 0.09)
  for (let j = 0; j < n; j++) {
    let width = w / n,
      k = (j + 0.5 - n / 2) * width
    for (let b = 0; b < 2; b++) {
      let sash = group(p, k, sill + h * (0.25 + b * 0.5), -1 - b * 2)
      for (let f of [-1, 1]) {
        box(sash, f * (width / 2 - 0.79), 0, 0, 1.58, h / 2, 1.5, trim)
        box(sash, 0, f * (h / 4 - 0.83), 0, width - 3.16, 1.66, 1.5, trim)
      }
      box(sash, 0, 0, 0, width - 3, h / 2 - 3, 0.16, glazing)
      if (!b) {
        box(sash, 0, h / 4 - 0.05, 0, 2.46, 0.25, 1.22, trim, 0.08)
        cyl(sash, 0, h / 4 + 0.19, 0, 0.43, 0.29, nickel, 16)
        box(sash, 0.54, h / 4 + 0.36, 0, 1.6, 0.16, 0.36, trim, 0.075)
        for (const s of [-1, 1]) {
          box(sash, s * width * 0.27, -h / 4 + 0.79, 0.95, 2.8, 0.52, 0.5, trim, 0.07)
        }
        motion(sash, 'Sash ' + (j + 1), 'slide', 'y', h * 0.45)
      }
    }
  }
  const blinds = group(p, 0, top, 0)
  motion(blinds, 'Raise blinds', 'scale', 'y', -0.89)
  // Each sash has its own ladder and weighted foot, on one linked control.
  for (let j = 0; j < n; j++) {
    const width = w / n,
      k = (j + 0.5 - n / 2) * width
    const left = j === 0 ? 1 : 0,
      right = j === n - 1 ? 1 : 0
    box(p, k + (right - left) / 2, top - 0.15, 1.5, width + left + right - 0.04, 2.3, 2.5, 'white', 0.17)
    for (let i = 0; i < Math.floor((h - 3) / 2); i++) {
      const b = box(blinds, k, -2.3 - i * 2, 1.4, width - 0.5, 0.11, 1.8, trim)
      b.rotation.x = 0.39
    }
    box(blinds, k, -h + 1.1, 1.38, width - 0.46, 0.61, 1.91, trim, 0.09)
    for (let x of [k - width * 0.37, k + width * 0.37]) {
      for (const z of [0.55, 2.25]) cyl(blinds, x, -h / 2, z, 0.053, h - 2, trim, 6)
    }
  }
  // The tilt wand remains attached to the headrail when the shade is lifted.
  const wand = w / 2 - 2.2
  cyl(p, wand, top - 10.36, 2.74, 0.105, 19.6, trim, 10)
  cyl(p, wand, top - 19.8, 2.74, 0.171, 1.9, trim, 10, 0.12)
}
function wardrobe(room, x, z, w, yaw, mirror) {
  const o = arch(
    'Sliding wardrobe',
    room,
    x,
    z,
    yaw,
    'Bypass panels on separate tracks. Shelf, rail and end pockets are approximated.',
  )
  for (let k of [-1, 1]) {
    const panel = group(o, k * (w / 4 - 0.32), 0, k * 0.91)
    box(panel, 0, 24.65, 0, w / 2 + 0.6, 48.7, 1.34, trim)
    const u = above(group(panel))
    box(u, 0, 64.25, 0, w / 2 + 0.6, 30.5, 1.34, trim)
    if (mirror && k === 1) box(u, 0, 42, 0.76, w / 2 - 4, 68, 0.23, 'mirror', 0.06)
    rod(u, [k * (w / 4 - 1.8), 37, 0.67], [k * (w / 4 - 1.8), 37, 0.85], 0.87, 'steel')
    motion(panel, k === 1 ? 'Right panel' : 'Left panel', 'slide', 'x', -k * (w / 2 - 1.4))
    box(above(group(o)), k * (w / 2 + 1), 40, 2, 2, 80, 0.7, trim)
  }
  box(above(group(o)), 0, 81, 2, w + 4, 2.6, 0.7, trim)
  box(o, 0, 0.12, 0, w, 0.23, 3.8, 'steel')
}
function rail(room, x, z, w, yaw, d) {
  let o = item('Closet fittings', 'builtins', room, x, 0, z, yaw)
  box(o, 0, 69, -d + 7.2, w, 1, 14, 'white', 0.09)
  rod(o, [-w / 2, 65, -d + 12], [w / 2, 65, -d + 12], 0.7, 'chrome')
  for (let i of [-0.44, 0, 0.44]) rod(o, [w * i, 58, -d], [w * i, 68.5, -d + 11], 0.3, 'white')
}
export function build() {
  floors()
  const N = [0, -1],
    S = [0, 1],
    W = [-1, 0],
    E = [1, 0]
  wall('Kitchen', 0, -2.5, -5, 401, 5, N, [
    [24, 66, 39, 81],
    [101, 138, 39, 81],
    [190, 228, 40, 81],
    [256, 329, 30, 81],
  ])
  for (let [room, l, r, h, n] of [
    ['Kitchen', 24, 66, 39, 1],
    ['Kitchen', 101, 138, 39, 1],
    ['Bath', 190, 228, 40, 1],
    ['Sewing', 256, 329, 30, 2],
  ])
    windowUnit(room, (l + r) / 2, 0, r - l, h, 0, n, N)
  wall('Kitchen', 1, -2.5, 0, 118, 5, W)
  wall('Kitchen', 0, 120.5, -5, 30, 5, S)
  wall('Living', 1, 27.5, 123, 328, 5, W, [[153, 189]])
  door('Living', 'Front door', 27.5, 153, 36, -R, 1, -1, 5, W)
  wall('Living', 0, 330.5, 25, 204, 5, S, [[54, 181, 29, 81]])
  windowUnit('Living', 117.5, 328, 127, 29, Math.PI, 3, S)
  wall('Living', 1, 199.5, 169, 307, 3)
  wall('Living', 1, 201, 307, 328, 6, E)
  wall('Bedroom', 0, 304.5, 201, 401, 5, S, [[255, 304, 32, 81]])
  windowUnit('Bedroom', 279.5, 302, 49, 32, Math.PI, 1, S)
  windowUnit('En suite', 396, 198, 42, 39, -R, 1, E)
  wall('Bedroom', 1, 398.5, 0, 302, 5, E, [[177, 219, 39, 81]])
  wall('Kitchen', 1, 161.5, 0, 119, 5)
  wall('Bath', 0, 99, 164, 243, 4, 0, [[203, 227]])
  door('Bath', 'Bathroom door', 203, 99, 24, 0, 1, -1)
  wall('Hall', 0, 117, 164, 197, 4, 0, [[166, 193]])
  wall('Hall', 1, 195, 101, 115, 4)
  door('Hall', 'Linen closet', 193, 117, 27, 0, -1, 1)
  let linen = item('Linen shelves', 'builtins', 'Hall', 178.5, 0, 108)
  for (let y of [20, 38, 53, 69]) box(linen, 0, y, 0, 28.8, 0.8, 13, 'white', 0.1)
  wall('Sewing', 1, 245.5, 0, 139, 5, 0, [[103, 133]])
  door('Sewing', 'Sewing room door', 245.5, 133, 30, -R, -1, -1, 5)
  // At 1:51–1:56 the wardrobe ends before the window. Leave an open
  // 29 x 24 inch storage pocket at its north end, including walking clearance.
  wall('Sewing', 0, 26, 248, 277, 4)
  wall('Sewing', 1, 275, 28, 95, 4, 0, [[32, 91]])
  wall('Sewing', 0, 97, 248, 277, 4)
  wardrobe('Sewing', 275, 61.5, 59, R, true)
  rail('Sewing', 275, 61.5, 66.8, R, 27)
  wall('Sewing', 0, 141, 244, 396, 4, 0, [[367, 391]])
  door('Sewing', 'Corner closet', 391, 141, 24, 0, -1, -1)
  rail('Sewing', 380, 142, 31, Math.PI, 27)
  wall('Bedroom', 1, 246, 143, 169, 4)
  wall('Bedroom', 1, 362, 143, 169, 4)
  wall('Bedroom', 0, 171, 198, 396, 4, 0, [
    [204, 234],
    [252, 329],
  ])
  wardrobe('Bedroom', 290.5, 171, 77, 0, false)
  rail('Bedroom', 304, 171, 111, 0, 28)
  door('Bedroom', 'Bedroom door', 204, 171, 30, 0, 1, 1)
  wall('En suite', 1, 340, 173, 302, 4, 0, [[207, 231]])
  door('En suite', 'En suite door', 340, 207, 24, -R, 1, -1)
  // Dropped headers, soffits, grilles and visible trim
  const back = arch('Refrigerator backing', 'Kitchen', 141.5, 117)
  box(back, 0, 24.5, 0, 35, 49, 4, paint)
  box(above(group(back)), 0, 73.75, 0, 35, 49.5, 4, paint)
  collision(124, 115, 159, 119)
  const head = arch('Pass-through header', 'Kitchen', 77, 119)
  box(above(group(head)), 0, 90.75, 0, 94, 15.5, 5, paint)
  const hall = arch('Hall soffit', 'Hall', 220, 143)
  const cap = above(group(hall))
  box(cap, 0, 93, 0, 48, 11, 52, paint)
  box(cap, 0, 87.2, 0, 23, 0.65, 32, trim)
  for (let i = 0; i < 14; i++) box(cap, 0, 86.82, -13 + i * 2, 19, 0.18, 0.84, '#777971')
  const p = above(group(arch('Air return', 'Hall', 142, 119)))
  box(p, 0, 87, 0.35, 23, 9, 0.72, trim)
  for (let x = -10; x <= 10; x++) box(p, x, 87, 0.76, 0.46, 7, 0.1, '#837f76')
  for (const [room, x, z, yaw, y] of [
    ['Living', 30, 258, R, 13],
    ['Living', 30, 315, R, 13],
    ['Living', 198, 253, -R, 13],
    ['Living', 143, 328, Math.PI, 13],
    ['Sewing', 356, 139, Math.PI, 14],
    ['Bedroom', 201, 244, R, 12],
    ['Bedroom', 313, 302, Math.PI, 14],
    ['Hall', 244, 154, -R, 51],
  ]) {
    let o = arch(y === 51 ? 'Thermostat' : 'Outlet', room, x, z, yaw)
    const p = y > 34 ? above(group(o)) : o
    box(p, 0, y, 0.16, 2.9, 4.55, 0.3, trim, 0.14)
    if (y < 20) {
      for (let d of [-1, 1]) {
        box(p, 0, y + d * 0.92, 0.338, 1.39, 1.5, 0.104, 'white', 0.05)
        for (const k of [-1, 1])
          box(
            p,
            k * 0.266,
            y + d * 0.92 + 0.18,
            0.395,
            0.088,
            k < 0 ? 0.39 : 0.31,
            0.045,
            '#625e57',
            0.015,
          )
        rod(p, [0, y + d * 0.92 - 0.33, 0.38], [0, y + d * 0.92 - 0.33, 0.414], 0.106, '#625e57', 12)
      }
      rod(p, [0, y, 0.31], [0, y, 0.343], 0.09, nickel, 12)
    } else {
      box(p, 0, y, 0.356, 1.67, 2.68, 0.16, '#a29e95', 0.08)
      box(p, 0, y, 0.445, 1.5, 2.45, 0.18, 'screen', 0.08)
      for (const d of [-1, 1])
        rod(p, [0, y + d * 1.75, 0.311], [0, y + d * 1.75, 0.342], 0.079, nickel, 12)
    }
  }
  ceilings.push(ceilingRig())
}
