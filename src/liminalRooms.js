import { orrery } from './eclipseOrbits.js'
import { serviceHall } from './bathsWorks.js'
import { join as passage } from './liminalJoins.js'
import { records } from './eclipseRecords.js'
import { ceiling as serviceLights, surveyCeiling } from './alterations.js'
import { press } from './alterationsPrint.js'
import { clockHand } from './alterationsShapes.js'
import { birthday as socialHall } from './eclipseBanquet.js'
import { baths } from './liminalBaths.js'
import { connected } from './liminalPlan.js'
import { dress } from './liminalDress.js'
import * as T from 'three'

const pi = Math.PI,
  both = [-1, 1],
  red = 0xd6261d,
  nickel = 0x98abb0,
  ebony = 0x242222,
  gold = 0xc7964e
const finishes = [
  [0xd9bc6b, 1, 0x9c8044, 2, 0xd2ceb3, 3, 0x876030],
  [0xe4c572, 1, 0xb5974e, 2, 0xd1cbad, 3, 0x88643a],
  [0x934437, 24, 0x7b2024, 2, 0xba915d, 0, 0x4c2014],
  [0xfaf9ed, 4, 0x559fae, 4, 0xcbe2e7, 4, 0x2999a5],
  [0x777577, 9, 0x746e60, 5, 0x51483e, 9, 0x161b20],
  [0xf0c5a1, 0, 0xecd5b6, 7, 0xd4c8b9, 3, 0x753331],
  [0xa5aba2, 9, 0x484849, 5, 0x7b7c80, 9, 0x4a4843],
  [0x713832, 9, 0x584246, 5, 0x251818, 9, 0x28161c],
]

export function construct(api) {
  if (api.row < 2) api = surveyCeiling(api)
  const {
    row,
    col,
    h,
    random,
    group,
    solid,
    shade,
    box,
    block,
    ball,
    put,
    fitting,
    rod,
    path,
    caption,
    cyl,
    updates,
    items,
  } = api
  const [paint, wallId, carpet, floorId, ceiling, topId, skirt] = finishes[row]
  const center = col === 0
  const pool = row === 3
  function wall(x, z, w, d, c = paint) {
    solid(x, h / 2, z, w, h, d, c, wallId)
    box(x, 2.7, z, w + 0.47, 5.4, d + 0.47, skirt, 0)
    box(x, 5.54, z, w + 0.7, 0.44, d + 0.7, skirt, 0)
    if (row === 2) {
      box(x, 18, z, w + 0.32, 30, d + 0.32, 0x552114, 10)
      for (const y of [29, 33, h - 6, h - 2]) box(x, y, z, w + 0.92, 2, d + 0.92, gold, 6)
    }
    if (row === 4 || pool) {
      for (const y of [29, 33])
        box(x, y, z, w + 0.38, 1.72, d + 0.38, pool ? 0x288391 : 0xac3421, pool ? 4 : 0)
    }
  }
  const boundary = (s, ns, closed) => passage(api, wall, s, ns, closed, paint, wallId, skirt)
  box(0, pool ? -147 : -2, 0, 720, 4, 720, carpet, floorId)
  box(0, h + 2, 0, 720, 4, 720, ceiling, topId)
  for (const s of both) {
    boundary(s, false, !(row === 2 && col === 2 && s === 1) && !connected(row, col, s, 0))
    boundary(s, true, !connected(row, col, 0, s))
  }

  function tubeLight(x, y, z, w = 23, d = 47, c = 0xfff4c9) {
    box(x, y - 0.6, z, w + 1.8, 1.4, d + 1.8, 0x988f7c)
    box(x, y - 1.4, z, w, 0.51, d, c, 11)
    box(x, y - 1.68, z, 0.68, 0.3, d, 0xaaa592)
  }

  const bevel = (...args) => put('bevel', ...args)

  function door(x, z, number, yaw = 0, y = 0, white = false) {
    const front = (a, b, f, w, l, d, c, id = 0) => {
      const u = yaw ? a * Math.cos(yaw) + f * Math.sin(yaw) : a,
        v = yaw ? f * Math.cos(yaw) - a * Math.sin(yaw) : f
      box(x + u, y + b, z + v, w, l, d, c, id, 0, yaw)
    }
    const wood = white ? 0xe1d5a9 : 0x62382c
    front(0, 41, 1, 38, 82, 1.8, wood, 10)
    for (const s of both) {
      front(s * 19.4, 41, 1.9, 2.8, 82, 2.1, white ? 0xf9eeda : 0x3f1b19)
      front(s * 14, 39.5, 2.3, 1.2, 70, 0.92, wood)
    }
    for (const b of [5, 31, 75]) front(0, b, 2.3, 29, 1.2, 0.93, wood)
    front(0, 82, 1.95, 41.6, 3.4, 2, wood)
    front(13.8, 37, 3, 3, 5, 0.8, gold, 6)
    front(11.5, 37, 4.1, 5, 1, 1.8, gold, 6)
    front(0, 59, 2.4, 12, 4.6, 1, ebony)
    caption(
      x + Math.sin(yaw) * 3.03,
      y + 59,
      z + Math.cos(yaw) * 3.03,
      11,
      number,
      '',
      '#35201e',
      '#ffcf7c',
      yaw,
    )
    const leak = 0.5 + 0.5 * Math.sin(z * 0.259 + x * 0.069 + y + col * 2)
    const lit = !white || leak > 0.44
    const sill = white && y > 0 ? 1.5 : 0
    front(0, sill + 0.47, 2, 34, 0.65 + 0.66 * leak, 0.5, lit ? 0xffb450 : ebony, lit ? 12 : 0)
    if (lit) {
      const depth = 22 + 22 * leak
      const offset = depth / 2 + 1.94
      shade(
        x + Math.sin(yaw) * offset,
        y + sill + 0.03,
        z + Math.cos(yaw) * offset,
        74,
        depth,
        0.33 + 0.4 * leak,
        3,
        yaw,
      )
    }
  }

  let clockReady = false
  function clockFace(x, y, z, rotation, wallZ = -354) {
    if (!clockReady) {
      api.custom('officeDial', new T.CylinderGeometry(0.5, 0.5, 1, 48))
      api.custom('officeRim', new T.TorusGeometry(0.481, 0.019, 6, 48))
      clockReady = true
    }
    shade(x + 0.9, y - 1.45, wallZ + 0.035, 23, 23.7, 0.59, 1)
    shade(x + 0.2, y - 0.4, wallZ + 0.04, 19.4, 19.4, 0.62, 1)
    const back = wallZ - 0.05
    put('officeDial', x, y, (back + z + 1.34) / 2, 16, z + 1.34 - back, 16, 0x262321, 6, pi / 2)
    put('officeDial', x, y, z + 1.19, 14.8, 0.35, 14.8, 0xfaf3cb, 17, pi / 2)
    press(api).print('clock', x, y, z + 1.387, 13.55, 13.55)
    fitting('officeRim', x, y, z + 1.48, 16, 16, 17, 0xab8a5b, 6)
    fitting('bead', x, y, z + 1.85, 1, 1, 0.5, gold, 6)
    for (const [a, length, radius] of [
      [rotation, 4.12, 0.24],
      [2.35, 5.74, 0.16],
    ]) {
      rod(
        [x, y, z + 1.57],
        [x + length * Math.sin(a), y + length * Math.cos(a), z + 1.57],
        radius,
        ebony,
      )
    }
    clockHand(api, x, y, z + 1.85)
  }

  function lostStudio() {
    // The apartment leads into a disused fittings cubicle. Its threshold
    // stands clear on both sides, including when viewed through the link.
    for (const side of [1]) {
      const x = side * 51
      solid(x, 19, -27, 19, 38, 75, 0x755039, 10)
      bevel(x, 39, -27, 20, 2, 77, 0xd8c39a, 6)
      for (let i = 0; i < 5; i++) {
        box(x - side * 9.65, 18, -55 + i * 14, 1, 32, 13.82, 0xd6c491, 10)
        box(x - side * 10.46, 30, -55 + i * 14, 1, 1, 6, 0x7b6642, 6)
      }
      for (let j = 0; j < 3; j++) {
        const y = 47 + j * 15
        solid(x, y, -38, 27, 1.5, 49, 0x686459, 6)
        for (let i = 0; i < 3; i++) {
          const z = -53 + i * 15
          bevel(x - side, y + 4.75, z, 20, 8, 14, 0xcb9a62, 16)
          box(x - side, y + 8.2, z, 20.39, 1.4, 14.32, 0x9e7955, 23)
          shade(x - side, y + 0.781, z, 31, 23, 0.62)
        }
      }
    }
    // Hardwood and clerestory.
    box(6, 0.07, -23, 139, 0.14, 119, 0xd4ab77, 10)
    box(6, 103, -23, 138, 9, 118, 0xf5ded0)
    solid(-42, 49, 37, 48, 99, 4, 0xe9daca)
    solid(48, 49, 37, 60, 99, 4, 0xe9daca)
    solid(76, 49, -23, 4, 99, 118, 0xf4e8db)
    solid(-64, 49, -63, 4, 99, 40, 0xe3d6be)
    solid(-64, 49, 30, 4, 99, 12, 0xe3d6be)
    solid(-64, 14, -9.5, 4, 28, 67, 0xe3d6be)
    box(-64, 92, -9.5, 4, 15, 67, 0xe3d6be)
    for (const y of [28, 55, 84]) box(-64, y, -9.5, 6, 2, 69, 0xfff0da)
    for (const z of [-42, -9, 23]) box(-64, 56, z, 5.7, 55, 1.6, 0xfce8ce)
    for (let i = 0; i < 8; i++) box(-60, 84 - i * 1.74, -9.5, 2, 0.26, 65, 0xf2e2c3, 0, 0, 0, 0.48)
    for (const s of both) solid(6 + s * 47, 49, -84, 45, 99, 4, 0xe9dfcc)
    for (const s of both) box(6 + s * 25, 43, -84, 2.3, 86, 6, 0xfcf1e6)
    box(6, 92, -84, 49, 13, 4, 0xe9dfcc)
    box(6, 85, -84, 53, 2, 6, 0xfcf1e6)
    tubeLight(0, 98, -32, 14, 28)
    for (let i = -1; i <= 1; i++) clockFace(49, 57 + i * 18, -81, 1.28 + 0.5 * i, -82)
    for (const s of both) box(s * 19.3, 43, 34.5, 2.6, 86, 2, gold, 6)
    box(0, 82, 34.5, 36, 4, 2, gold, 6)
    box(0, 91.5, 37, 36, 15, 4, 0xe9daca)
    // Sealed rear of the service recess. Only the front is a threshold.
    solid(6, 49, 56, 138, 98, 5, 0xe0cfae)
    for (const s of both) solid(6 + s * 68, 49, 46, 4, 98, 20, 0xe0cfae)
    // A window into the next corridors instead of the expected exterior.
    wall(-202, -18, 13, 238)
    wall(-272, -133, 125, 8)
    wall(186, 87, 15, 266)
    wall(54, 220, 127, 10)
    wall(174, -207, 232, 11)
    wall(-173, 201, 10, 145)
    wall(-263, 277, 171, 9)
    for (const x of [-137, 114]) {
      solid(x, 54, -117, 19, 108, 19, paint, wallId)
      box(x, 2.6, -117, 20, 5.2, 20, skirt)
    }
    caption(-137, 66, -107.1, 16, '01', 'DUPLICATES')
  }

  function laundry() {
    serviceHall(api)
  }

  function birthday() {
    socialHall(api)
  }

  function storage() {
    records(api, door)
  }

  function eclipse() {
    orrery(api)
  }

  if (!row && center) lostStudio()
  if (row === 3) baths(api)
  if (row === 4) laundry()
  if (row === 5) birthday()
  if (row === 6) storage()
  if (row === 7) eclipse()
  dress({
    ...api,
    wall,
    tubeLight,
    clockFace,
    door,
    paint,
    skirt,
    wallId,
  })
  if (row < 2) serviceLights(api, row * 5 + col + 2)
}
