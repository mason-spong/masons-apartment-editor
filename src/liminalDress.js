import { alterations } from './alterations.js'
import * as T from 'three'
import { signal } from './liminalSignal.js'
const steel = 0x9c9b8b,
  black = 0x202322,
  red = 0xbc1b17,
  ivory = 0xf5e6c9,
  brass = 0xb48c50
const both = [-1, 1],
  pi = Math.PI
export function dress(api) {
  const { row, col } = api
  const id = row * 5 + col + 2
  if (row < 2) alterations(api, id)
  if (row === 2) guestFloor(api, id, bellCart)
  if (row === 3) pools(api, id)
  if (row === 4) laundry(api, id)
  if (id === 5) ledger(api, -204, 54, -354, 0)
  if (id === 24) ledger(api, -117, 56, -354, 1)
  if (id === 29) ledger(api, -116, 55, -354, 2)
  if (id === 27) signal(api)
  if (id === 34) ledger(api, 99, 66, -354, 3)
}
import { ledger } from './lostProperty.js'
function bellCart(api, x, z, empty = false) {
  if (api.col === -2) {
    const points = Array.from({ length: 17 }, (_, i) => {
      const angle = (i * pi) / 32
      return new T.Vector3(Math.hypot(16, 8) * Math.cos(angle), 22 * Math.sin(angle), 0)
    })
    api.custom('cartBend', new T.TubeGeometry(new T.CatmullRomCurve3(points), 24, 0.85, 12))
  }
  api.shade(x, 0.036, z, 62, 44, 0.76)
  const { put, box, cyl, block, ball, rod } = api
  block(x, z, 37, 18)
  for (const a of both) {
    for (const b of both) {
      put('barrel', x + a * 14, 2.51, z + b * 7, 5, 2.1, 5, black, 6, pi / 2)
      cyl(x + a * 14, 4.81, z + b * 7, 1.6, 4.6, steel, 6)
      cyl(x + a * 16, 27, z + b * 8, 1.7, 41, brass, 6)
      const ax = x + a * 16,
        az = z + b * 8
      for (const y of [10.6, 44, 47]) api.fitting('barrel', ax, y, az, 2.43, 1.1, 2.43, brass, 6)
      // Four bent tubular uprights meet under the crown.
      api.fitting('cartBend', x, 47, z, 1, 1, 1, brass, 6, 0, Math.atan2(-b, 2 * a))
      ball(ax, 47, az, 2.65, 2.65, 2.65, brass, 6)
      api.fitting('barrel', x + a * 14, 2.51, z + b * 8.04, 2.7, 0.35, 2.7, brass, 6, pi / 2)
    }
  }
  box(x, 6.8, z, 36, 4, 19, brass, 6)
  box(x, 9, z, 34, 1, 17, 0x872621, 22)
  for (const side of both) {
    rod([x + 16 * side, 31, z - 8], [x + 16 * side, 31, z + 8], 0.63, brass, 6)
    for (const t of both) api.shade(x + 14 * side, 0.039, z + 7 * t, 11, 8, 0.89)
  }
  api.fitting('barrel', x, 69, z, 5.7, 2.5, 5.7, brass, 6)
  api.fitting('barrel', x, 70.6, z, 4, 0.85, 4, brass, 6)
  ball(x, 72.7, z, 4, 4, 4, brass, 6)
  if (empty) return
  for (let k = 0; k < 3; k++) {
    const y = 14 + 9 * k,
      w = 30 - 4 * k
    put('bevel', x, y, z, w, 8.82, 16, [0x935132, 0x415349, 0x923930][k], 21)
    for (const a of both) {
      api.fitting('bevel', x + a * w * 0.32, y + 1, z + 8.26, 1.9, 1.5, 0.39, brass, 6)
      api.fitting('bevel', x + a * w * 0.32, y + 1, z + 8.46, 1.31, 0.65, 0.1, 0x392116, 21)
      for (const b of both) {
        api.fitting(
          'bevel',
          x + a * (w * 0.5 - 0.97),
          y + 3.73 * b,
          z + 7.23,
          2.21,
          1.48,
          1.68,
          brass,
          6,
        )
      }
    }
    for (const s of both) box(x + s * w * 0.32, y, z, 1.43, 9, 16.32, 0x4c2817, 10)
    for (const s of both) {
      box(x + s * 2, y, z + 8.3, 0.85, 1.45, 0.83, brass, 6)
      box(x + s * 2, y, z + 9.2, 0.65, 1, 1.4, black)
    }
    box(x, y, z + 9.88, 4.67, 1, 0.92, black)
    box(x + 4.4, y + 1, z + 8.52, 2.42, 3.45, 0.2, ivory, 0, 0, 0, 0.38)
    for (let n = 0; n < 4; n++)
      api.fitting(
        'slab',
        x + 4.4 + 0.16 * n,
        y + 1 - 0.4 * n,
        z + 8.64,
        1.77,
        n === 0 ? 0.46 : 0.12,
        0.032,
        n ? black : red,
        0,
        0,
        0,
        0.38,
      )
  }
}
import { hotel as guestFloor } from './alterationsHotel.js'
import { fittings as pools } from './bathsArcade.js'

import { serviceDress as laundry } from './bathsWorks.js'
