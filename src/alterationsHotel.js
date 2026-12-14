import * as T from 'three'
import { press } from './alterationsPrint.js'
import { drape, cord, fern, skin, finishDetails } from './alterationsShapes.js'
import { partition } from './alterations.js'
import { ledgerStack, clericalChair } from './alterationsFurniture.js'

const pi = Math.PI,
  both = [-1, 1]
const walnut = 0x71432d,
  chestnut = 0x552c20,
  brass = 0xb48246,
  dark = 0x31201b
// All joinery, lamps and picture faces share the same inward normal.
// Measured from the finished wall, with one-inch tolerance at the rails.
function face(api, x, z, yaw = 0) {
  const c = Math.cos(yaw),
    s = Math.sin(yaw)
  const p = (u, y, d) => [x + u * c + d * s, y, z + d * c - u * s]
  const detail = (u, y, d, w, h, t, col, id = 23) =>
    api.box(...p(u, y, d), w, h, t, col, id, 0, yaw)
  const round = (u, y, d, r, t, col) =>
    api.put('barrel', ...p(u, y, d), r, t, r, col, 6, pi / 2, yaw)
  const sign = (name, u, y, d, w, h, tint) => press(api).print(name, ...p(u, y, d), w, h, yaw, tint)
  return { p, detail, round, sign }
}
function shade(api, x, y, z, yaw = 0) {
  const { p, round } = face(api, x, z, yaw)
  round(0, y - 5, 1.52, 5.3, 1.47, chestnut)
  round(0, y - 5, 2.53, 4.61, 0.79, brass)
  api.rod(p(0, y - 5, 2.7), p(0, y - 5, 9.1), 0.51, brass, 6)
  api.rod(p(0, y - 5, 9), p(0, y, 9), 0.69, brass, 6)
  api.ball(...p(0, y - 5, 9), 2.21, 2.21, 2.21, brass, 6)
  api.cyl(...p(0, y - 1.32, 9), 2.66, 2.94, brass, 6)
  api.fitting('lobbyShade', ...p(0, y, 9), 1, 1, 1, 0xffd592, 12)
  api.fitting('bulbGlass', ...p(0, y + 2.3, 9), 5.24, 6.49, 5.24, 0xffedbd, 12)
  for (const b of [0, 1]) {
    const w = b ? 10.31 : 15.94
    api.fitting('sconceTrim', ...p(0, y + b * 12.38, 9), w, w, 6, 0xb37a43, 6, pi / 2)
  }
  api.light(...p(0, y + 6.2, 10), 0xffbf85, 108, 0.81, 9, 9)
}
function guestDoor(api, x, z, yaw, index, card = false) {
  const { p, detail, sign, round } = face(api, x, z, yaw)
  detail(0, 43, 1, 40.3, 86, 2.6, dark)
  detail(0, 42, 2.41, 36, 83.7, 0.81, 0x78402b)
  for (const s of both) {
    detail(s * 19.87, 43, 2.43, 3.08, 86, 1.49, 0x53271a)
    detail(s * 21.59, 43, 1.53, 0.74, 86, 1.19, chestnut)
    detail(s * 17.96, 42.06, 2.76, 0.51, 84, 1.24, chestnut)
    detail(s * 13.68, 42, 2.98, 0.86, 75, 0.54, chestnut)
  }
  for (const y of [5, 30, 79]) detail(0, y, 2.95, 27.47, 0.69, 0.48, chestnut)
  detail(0, 85.55, 2.22, 43, 3.23, 2.1, chestnut)
  detail(0, 87.53, 2.63, 44.27, 0.76, 2.26, walnut)
  detail(0, 62, 3, 11.27, 4.73, 0.39, brass, 6)
  sign('room' + index, 0, 62, 3.23, 10.77, 4.39, 0xe5b18c)
  round(0, 55, 3.07, 1.01, 0.62, brass)
  round(0, 55, 3.45, 0.45, 0.21, dark)
  detail(11, 38, 3.28, 3.24, 7.28, 1.01, brass, 6)
  round(11, 38.7, 4.11, 1.78, 1.36, brass)
  api.put('orb', ...p(11, 38.7, 5.21), 2.48, 2.48, 2.47, brass, 6)
  round(11, 35.87, 3.86, 0.96, 0.18, dark)
  for (const y of [10, 41, 76]) round(-17.56, y, 3.19, 0.86, 0.46, brass)
  if (card) {
    cord(
      api,
      [p(10.6, 34, 5.42), p(10, 37, 4.4), p(11, 39.62, 4.4), p(12, 37, 4.4), p(11.5, 34, 5.42)],
      0.09,
      0x902820,
      22,
      18,
    )
    detail(11, 31.8, 5.3, 3.2, 4.69, 0.12, 0xeab878, 0)
    sign('form2', 11, 31.8, 5.39, 3.12, 4.54)
  }
  if ((index + api.col) % 3 === 0) {
    detail(0, 0.27, 2.89, 35.52, 0.46, 0.57, 0xe6a25b, 12)
    api.shade(...p(0, 0.033, 19.4), 74, 33, 0.68, 3, yaw)
  }
}
function painting(api, x, z, yaw, index = 0, w = 46, y = 61) {
  const { detail, sign } = face(api, x, z, yaw)
  const h = (w * 9) / 16
  detail(0, y, 1.03, w + 5.6, h + 5.6, 2.12, dark)
  detail(0, y, 2.07, w + 4.32, h + 4.32, 0.56, brass, 6)
  detail(0, y, 2.44, w + 3, h + 3, 0.36, 0xe4c98e, 22)
  sign('aster' + index, 0, y, 2.72, w, h, index ? 0xaf967d : 0xd7a987)
}
function reception(api, x, z, west) {
  const { solid, box, shade, light } = api
  serviceBell(api, x, z)
  // The short return meets the wall beside the clerk. Maintain
  // the clear aisle through the right side to the staff stair.
  const edge = west ? -218 : -124
  const width = x - 33 - edge
  const mid = edge + width / 2
  const back = z - 74
  solid(mid, 18.45, z - 15, width, 36.9, 57, walnut, 23)
  box(mid, 37.54, z - 15, width + 1, 1.36, 58.79, chestnut, 23)
  box(mid, 38.36, z - 15, width + 0.86, 0.41, 58.66, brass, 6)
  box(mid, 6, z + 13.78, width, 2.07, 1.86, chestnut, 23)
  box(edge + 1, 18.45, z + 13.58, 2.11, 36.88, 1.68, chestnut, 23)
  shade(mid, 0.039, z - 15, width * 2.33, 85, 0.68)
  // A guest card and pen on the writing pad.
  box(x + 19, 38.67, z, 17, 0.16, 13, 0x44332b, 18, 0, -0.077)
  box(x + 19, 38.81, z, 16.64, 0.14, 12.56, 0x304136, 18, 0, -0.077)
  press(api).print('form1', x + 18, 38.91, z + 0.23, 7.72, 10.18, -0.127, 0xd1b182, true)
  api.rod([x + 25, 39.03, z - 3], [x + 24.31, 39.03, z + 3.73], 0.161, brass, 6)
  api.rod([x + 25, 39.03, z - 3], [x + 24.73, 39.03, z - 0.2], 0.186, dark, 6)
  const end = x + 32
  const centre = (edge + end) / 2
  const span = end - edge
  solid(centre, 43, back, span, 86, 4, walnut, 23)
  box(centre, 4, back, span + 0.69, 8, 5, dark, 23)
  box(centre, 86, back, span + 1, 2.58, 5.65, chestnut, 23)
  for (const i of both) box(centre + i * (span / 2 - 1.13), 43, back, 2.86, 86, 5.22, chestnut, 23)
  shade(centre, 0.05, back, span * 1.57, 25, 0.72)
  keyCabinet(api, x + 3, back + 5.1)
  box(x + 3, 38.07, back + 6.42, 40, 1.17, 9.4, chestnut, 23)
  for (const side of both) box(x + 3 + side * 13, 75.98, back + 3.52, 1.54, 1.19, 4.31, dark, 6)
  box(x + 3, 75.98, back + 6.88, 33, 1.24, 6.27, brass, 6)
  box(x + 3, 75.17, back + 7.1, 31.72, 0.44, 4.73, 0xffdb97, 12)
  light(x + 3, 71, back + 15, 0xffc97b, 48, 0.72, 31, 9)
  light(x, 75, z, 0xffbf82, 98, 0.66, 29, 16)
}
function serviceBell(api, x, z) {
  const { solid, box, cyl, put, shade } = api
  solid(x, 18.45, z, 66, 36.9, 27, walnut, 23)
  box(x, 37.58, z, 68.72, 1.39, 29, chestnut, 23)
  box(x, 38.38, z, 68, 0.41, 28.79, brass, 6)
  for (const s of both) box(x + s * 31, 18.46, z + 13.54, 2.17, 36.86, 1.71, chestnut, 23)
  box(x, 6, z + 13.63, 65, 2.07, 1.86, chestnut, 23)
  cylinder(39.31, 8, 0.98, dark)
  cylinder(39.97, 7.52, 0.56, brass)
  put('orb', x, 40.25, z + 8, 6.9, 4.9, 6.9, brass, 6)
  cylinder(43, 0.77, 1.77, dark)
  cylinder(44.14, 2, 0.72, brass)
  function cylinder(y, w, h, c) {
    cyl(x, y, z + 8, w, h, c, 6)
  }
  shade(x, 38.61, z + 8, 14, 13, 0.85)
  shade(x, 0.04, z + 2, 91, 59, 0.67)
  ledgerStack(api, x - 18, 38.63, z + 1, 3, 1)
}
// Both ends of the hotel have the same old key cabinet. A blank hook
// corresponds to the repeated number above the doors in the middle hall.
function keyCabinet(api, x, z) {
  const { box, rod, put, shade, light } = api
  const { print } = press(api)
  const base = 38.61
  const part = (a, y, b, w, h, d, col = walnut, id = 23) =>
    box(x + a, base + y, z + b, w, h, d, col, id)
  shade(x, base + 0.025, z, 49, 19, 0.76)
  part(0, 15, -2.56, 36, 30, 1, chestnut)
  for (let j = 0; j < 5; j++) part((j - 2) * 8.8, 15, 0, 0.84, 30, 6.4)
  for (let j = 0; j < 3; j++) part(0, 0.56 + j * 14.36, 0.11, 36.5, 1.12, 6.6)
  part(0, 30.12, 0.1, 38, 0.88, 7.4, dark)
  part(0, 32.93, 1.92, 16, 4.87, 2.41)
  print('desk1', x, base + 32.93, z + 3.16, 15.66, 4.76, 0, 0xebd6be)
  for (let j = 0; j < 8; j++) {
    const u = ((j % 4) - 1.5) * 8.8,
      v = Math.floor(j / 4) * 14.36
    const pos = (a, b, d) => [x + u + a, base + v + b, z + d]
    part(u, v + 11.49, -1.76, 5, 2.11, 0.56, brass, 6)
    print('room' + j, ...pos(0, 11.49, -1.45), 4.79, 1.97, 0, 0xe5bd92)
    rod(pos(0, 8.1, -2.21), pos(0, 8.43, 0.46), 0.15, brass, 6)
    put('bead', ...pos(0, 8.43, 0.46), 0.55, 0.55, 0.55, brass, 6)
    if (j === 3) continue
    // Ring, key stem and cut teeth adjacent to a red fibre tag.
    api.fitting('keyRing', ...pos(0, 7.37, 0.03), 1.65, 1.63, 1.63, brass, 6)
    part(u - 0.32, v + 5.44, 0.17, 0.27, 3.11, 0.29, brass, 6)
    for (let k = 0; k < 3; k++)
      part(u - 0.6, v + 4.08 + k * 0.36, 0.15, k === 1 ? 0.41 : 0.83, 0.23, 0.29, brass, 6)
    part(u + 0.75, v + 4.96, 0.21, 1.58, 3.24, 0.36, 0x912c21, 6)
    put('bead', ...pos(0.74, 6.29, 0.42), 0.31, 0.31, 0.12, brass, 6)
  }
  light(x, 77, z + 16, 0xffc880, 98, 0.68, 26, 11)
}
// A suite is carved out of either side of a through-corridor. The cross hall
// shifts each time so the view alternates from a corridor to a tall foyer.
export function hotel(api, id, cart) {
  const { box, solid, light, h, slab, custom } = api
  const [a, b] = [
    [-354, 105],
    [-76, 80],
    [-219, -41],
    [40, 175],
    [-128, 134],
  ][id - 10]
  custom('bulbGlass', new T.SphereGeometry(0.5, 10, 6))
  custom('keyRing', new T.TorusGeometry(0.46, 0.04, 4, 17))
  custom('sconceTrim', new T.TorusGeometry(0.481, 0.019, 4, 28))
  custom(
    'lobbyShade',
    skin(64, 1, (u, v) => {
      const r = 7.63 - 2.71 * v + (Math.round(u * 64) % 2 ? 0.27 : -0.15)
      return [r * Math.sin(u * 2 * pi), 12.38 * v, r * Math.cos(u * 2 * pi)]
    }),
  )
  const bay = (start, end, s) => {
    const w = end - start
    if (w < 8) return
    const x = (start + end) / 2,
      z = s * 56.5
    const yaw = s < 0 ? 0 : pi
    solid(x, 70, z, w, 140, 7, 0x955848, 24)
    for (const [y, l, d, c] of [
      [18.4, 36.8, 1.6, 0x7e4933],
      [2.58, 5.16, 2.42, dark],
      [36.72, 3.29, 2.16, chestnut],
      [39.41, 1, 2.63, walnut],
      [102, 3.41, 2.61, chestnut],
      [99.52, 1.58, 1.91, walnut],
    ]) {
      box(x, y, s * (53.04 - d / 2), w, l, d, c, 23)
    }
    // Interrupted cornice crosses overhead. A shadow gap separates wood
    // and plaster to keep the corridor lower than the arrival vestibule.
    if (s === 1) {
      box(x, 106.55, 0, w, 5.11, 106, 0x805a42, 0)
      slab(x, 0, w, 106, 104, 108)
    }
    const n = Math.max(1, Math.round(w / 122)),
      step = w / n
    for (let k = 0; k < n; k++) {
      const x0 = start + (k + 0.5) * step
      guestDoor(
        api,
        x0 + 14,
        52.86 * s,
        yaw,
        id === 13 ? 3 : (k + id + (s > 0 ? 2 : 0)) % 8,
        id === 11 && k === 1,
      )
      shade(api, x0 - 26, 68, s * 52.81, yaw)
      if (s === 1) {
        box(x0, 103.47, 0, 14, 1.11, 12, 0x72523d, 23)
        box(x0, 102.94, 0, 11, 0.48, 9, 0x916743, 12)
        light(x0, 101, 0, 0xffbc7c, 122, 0.135, 11, 9)
      }
      if (k > 0) box(x0 - step * 0.5, 18.5, 51.89 * s, 1.2, 32, 0.61, chestnut, 23)
    }
    // The rear of the corridor is another, much quieter return passage.
    const reverse = s === 1 ? 0 : pi
    box(x, 19, s * 60.48, w, 38, 1.13, 0x683628, 23)
    box(x, 38, s * 61.18, w, 2.68, 1.52, chestnut, 23)
    painting(api, x, 60.06 * s, reverse, s > 0 ? 1 : 0, 52)
    light(x, 87, s * 95, 0xffce91, 170, 0.87, 22, 12)
    for (const t of both) shade(api, x + t * 0.33 * w, 68, 60.01 * s, reverse)
  }
  for (const s of both) {
    bay(-354, a, s)
    bay(b, 354, s)
    for (const x of [a, b]) {
      if (x === -354) continue
      const sign = x === a ? 1 : -1
      const length = id === 12 && x === b ? 140 : 127
      const z = s * (51 + length / 2)
      solid(x, 70, z, 6, 140, length, 0x80533b, 23)
      for (let j = 0; j < 4; j++)
        box(x + sign * 3.02, 70, s * (56 + j * 32), 0.38, 140, 0.87, chestnut, 23)
      box(x, 3.32, z, 8, 6.64, length, dark, 23)
      box(x, 129, z, 7.72, 4.47, length, walnut, 23)
      box(x, 105, z, 7.43, 1.63, length, walnut, 23)
      shade(api, x + sign * 3.14, 76, s * 103, (sign * pi) / 2)
    }
    if (id !== 12) {
      const u = id === 13 ? s * 258 : s * 222
      solid(u, 70, s * 256, 175, 140, 9, chestnut, 23)
      for (const t of both) {
        guestDoor(api, u + t * 42, s * 251.43, s === 1 ? pi : 0, 3)
      }
      shade(api, u, s === 1 ? 69 : 65, s * 251.45, s === 1 ? pi : 0)
      light(u, 106, s * 313, 0xffbc74, 166, 0.62)
    }
  }
  for (const x of [a, b]) {
    if (x === -354) continue
    box(x, 121, 0, 6, 38, 103, 0x80523d, 23)
    box(x, 103, 0, 8.42, 4.53, 107, chestnut, 23)
    for (const s of both) box(x, 51, s * 51, 8.41, 102, 3.64, chestnut, 23)
  }
  const mid = (a + b) * 0.5
  for (const s of both) {
    const x = id === 10 ? -96 : mid
    light(x, 125, s * 86, 0xffbc83, 193, 0.57)
    const z = s * 257
    box(x, h - 4, z, 27, 8, 19, walnut, 23)
    box(x, h - 8, z, 23, 1, 15, 0xffda99, 11)
    for (const u of [-251, 209]) {
      if (id === 12 || (u < 0 && id === 10 && s > 0)) {
        painting(api, u, 353 * s, s < 0 ? 0 : pi, u < 0 ? 1 : 0, 69)
        light(u, 99, s * 302, 0xffc68e, 146, 0.6)
      }
    }
  }
  if (id === 10) {
    partition(api, -221, -6, 303, 122, pi / 2, 30)
    reception(api, -174, -71, true)
    fern(api, -180, 106)
    drape(api, -302, -128, 214, h, 0x863f36, pi / 2)
    drape(api, -302, 128, 214, h, 0x863f36, pi / 2)
    light(-261, 106, 0, 0x8abbdb, 208, 1.23)
    cart(api, 57, 91, true)
  }
  if (id === 11) {
    cart(api, -48, 116)
    clericalChair(api, 44, -130, 0, 0.48)
    // A tiny scene out of place. A guest chair doubles as the office in
    // front of a closed, still-lit alterations counter.
    partition(api, 71, -200, 101, 86, 0, 32)
    box(71, 37, -191, 104, 2, 19, walnut, 23)
    slab(71, -191, 104, 19, 36, 38)
    for (const x of [24, 118]) solid(x, 18, -191, 3, 36, 16, chestnut, 23)
    ledgerStack(api, 61, 38.04, -188, 2, 2)
    box(71, 63, -197.61, 36, 12, 0.98, chestnut, 23)
    press(api).print('desk3', 71, 63, -197.08, 34, 10.56)
    light(71, 63, -214, 0xefd198, 103, 0.86, 44, 3)
    drape(api, 144, -317, 74, h, 0xa87b52)
    painting(api, -171, -353.8, 0, 0, 41)
    light(-53, 73, -327, 0xffcf98, 102, 0.61)
    light(0, 104, 0, 0xffbe7e, 155, 0.8)
  }
  if (id === 12) {
    partition(api, -127, -170, 172, 111, 0, 31)
    box(-128, 125.5, -170, 171, 29, 3, walnut, 23)
    for (const x of [-169, -111, -62]) box(x, 56, -167.76, 1.4, 109, 2, chestnut, 23)
    box(-128, 80, -167.66, 167, 1.4, 2, chestnut, 23)
    fern(api, -103, -149)
    cart(api, -70, -114, true)
    light(-66, 65, -122, 0xffc88b, 100, 0.43, 16, 8)
    light(-113, 72, -191, 0xe49b5e, 131, 0.43)
    light(-106, 119, 5, 0xffc68e, 152, 0.29)
    serviceBell(api, -174, 127)
    drape(api, 200, 211, 162, h, 0x7f3d36)
  }
  if (id === 13) {
    box(87, 54, -349, 137, 98, 4, walnut, 23)
    box(87, 54, -346, 133, 93, 2, 0x9ecdda, 12)
    for (let j = -2; j <= 2; j++) box(87 + j * 24, 54, -344, 1.45, 94, 2.2, 0x6d5441, 6)
    for (const y of [27, 63]) box(87, y, -344, 133, 1.55, 2.24, 0x6d5441, 6)
    for (const y of [5, 104]) box(87, y, -346, 144, 4, 5, 0x6d4d32, 23)
    // The one break in the curtains suggests a window. The blue light
    // and the claim checks are the only evidence of an outside.
    drape(api, 38, -339, 95, 111, 0xb9af98)
    drape(api, 149, -339, 74, 111, 0xd0c3ae)
    box(87, 110, -339, 211, 8, 12, walnut, 23)
    light(87, 70, -326, 0x84b7ef, 242, 1.38, 101, 13)
    tailorWindow(api)
    landingLight(api)
    cart(api, 150, 145, true)
  }
  if (id === 14) {
    partition(api, -193, -175, 97, 121)
    reception(api, -61, -120, false)
    cart(api, -104, 126)
    fern(api, 98, 107)
    light(0, 101, 0, 0xffdb9f, 195, 0.7)
  }
  finishDetails(api)
}
function tailorWindow(api) {
  // The same claim check turns up below every room on the return side.
  for (let j = 0; j < 6; j++) {
    const x = -151 + j * 46,
      z = -314 + 26 * Math.sin(j * 1.63)
    api.box(x, 0.14, z, 5, 0.16, 6.63, 0xccb699, 0, 0, j * 0.61)
    press(api).print('form2', x, 0.24, z, 5, 6.6, j * 0.61, 0xc78264, true)
  }
}

// A false window divides the landing in the guest hall. Passing either
// side reveals another bank of rooms where the sky should have been.
function landingLight(api) {
  const { box, solid, light, slab } = api
  const x = 108
  const pale = 0xead4b6
  solid(x, 70, 0, 9, 140, 137, chestnut, 23)
  box(x, 5, 0, 12, 10, 139, dark, 23)
  for (const s of both) {
    const xx = x + s * 4.76
    const panel = (z, y, u, w, h, d, c = walnut, id = 23) => box(xx + u * s, y, z, d, h, w, c, id)
    for (const z of [-66, 66]) panel(z, 70, 1.21, 5, 140, 4.4)
    for (const y of [5, 37, 102, 129]) panel(0, y, 0.6, 136, 3.4, 2.62)
    // The return side is the wall of a quiet gallery. The lifting of the
    // brass rail there is continuous with the moulding around the corner.
    if (s > 0) {
      painting(api, xx + 1.23, 0, pi / 2, 0, 64, 62)
      for (const t of both) shade(api, xx + 1.14, 69, t * 52, pi / 2)
      continue
    }
    panel(0, 58.7, 1, 103, 77, 2.4, 0x73bedf, 12)
    for (const z of [-52, -19, 19, 52]) panel(z, 58.6, 2.6, 1.92, 77.4, 1.93, 0x997c59)
    for (const y of [20, 56, 97]) panel(0, y, 2.6, 105, 2.16, 1.94, 0x997c59)
    panel(0, 19, 4.05, 106, 2.38, 8.38, pale)
    // Two translucent continuous surfaces. Actual timber muntins cast
    // broad soft shadows in the cloth and stay visible through its weave.
    const gauze = new T.ShaderMaterial({
      transparent: true,
      side: T.DoubleSide,
      forceSinglePass: true,
      depthWrite: false,
      vertexShader: `
        varying vec3 q;
        varying vec3 positionWorld;
        void main(){
          q=position;
          vec4 p=modelMatrix*vec4(position,1.);
          positionWorld=p.xyz;
          gl_Position=projectionMatrix*viewMatrix*p;
        }`,
      fragmentShader: `
        varying vec3 q;
        varying vec3 positionWorld;
        void main(){
          float d=length(positionWorld-cameraPosition);
          float rib=sin(q.z*.91+.16*sin(q.y*.23+q.z*.21));
          float shadow=.66*exp(-pow(abs(q.y-56.)/2.8,2.))
                     +.55*exp(-pow(abs(abs(q.z)-19.)/3.3,2.));
          float field=smoothstep(14.,35.,q.y)*(1.-smoothstep(84.,104.,q.y));
          field*=1.-smoothstep(37.,58.,abs(q.z));
          float grain=sin(q.z*19.)*sin(q.y*14.)*(1.-smoothstep(.12,3.,fwidth(q.z)*14.));
          float hem=smoothstep(5.,6.,q.y);
          vec3 fabric=vec3(.041,.055,.084)+vec3(.195,.58,1.03)*field;
          fabric*=.72+.21*rib+.13*grain;
          fabric*=1.-.26*shadow;
          fabric*=.60+.40*hem;
          fabric*=mix(1.,.54,smoothstep(310.,1220.,d));
          gl_FragColor=vec4(fabric,.73);
          #include <colorspace_fragment>
        }`,
    })
    for (const t of both) {
      const sheer = skin(
        94,
        20,
        (u, v) => {
          const z = t * (u * 58.8 + (1 - v) * 1.22)
          const a = z * 0.91 + 0.16 * Math.sin(v * 23 + z * 0.21)
          return [
            Math.cos(a) * 1.14 + 0.48 * Math.sin(7 * u + 6 * v),
            1.87 + 100.44 * v + 0.45 * Math.sin(a) * (1 - v),
            z,
          ]
        },
        false,
      )
      const mesh = new T.Mesh(sheer, gauze)
      mesh.name = 'Landing voile'
      mesh.position.x = xx - 10.5
      api.group.add(mesh)
      drape(api, xx - 15, t * 51.2, 27.5, 106, 0x6c4432, -pi / 2)
    }
    slab(xx - 10, 0, 7, 118, 0, 103)
    panel(0, 104, 9, 135, 7, 20)
    panel(0, 101, 19, 135, 1.15, 1.2, brass, 6)
    light(xx - 15, 63, 0, 0x73cdfb, 216, 1.76, 8, 84)
    light(xx - 55, 39, 0, 0x83ceff, 145, 0.84, 24, 92)
  }
}
