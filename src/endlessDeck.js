// The walk, seen from above and below. Distances along the walk increase
// towards -Z. All running surfaces come from the same survey as the collider.
import { BoxGeometry } from 'three'
import { floats, railEnd, widthAt } from './endlessRoute.js'

const R = Math.PI / 2
const sides = [-1, 1]
const brass = 0xe7af32,
  lead = 0x4d5351,
  dark = 0x282d2d,
  tar = 0x13191a
const zinc = 0x949b94,
  tread = 0x818783,
  faded = 0xb89142
const moduleLength = 96

export function* endlessDeck({ box, put, tube, halo, pool, rng, segments, landing, units }) {
  // Work in inches along the incline. The near and far edges of the tread
  // land exactly on the section endpoints even on the short recovery ramp.
  function section(piece) {
    const { a, b, width, y0, y1 } = piece
    const slope = Math.atan2(y1 - y0, b - a),
      c = Math.cos(slope),
      s = Math.sin(slope)
    const length = Math.hypot(b - a, y1 - y0)
    const pos = (x, u, h) => [x, y0 + u * s + h * c, -a - u * c + h * s]
    const plate = (x, u, h, w, d, t, col, id = 1) => box(...pos(x, u, h), w, t, d, col, id, slope)
    const pin = (x, u, h, diam, t, col = zinc, id = 2) =>
      tube(...pos(x, u, h), diam, t, col, id, slope)
    // Bend a single continuous profile per member, sharing the same
    // stations across the grate and all four parts of each edge channel.
    // Only the grate changes width. Rotate the opposite channel 180°.
    function curved(x, u, h, w, d, t, col, id = 1) {
      const shape = 'taper-' + a + '-' + w
      if (!units[shape]) {
        const geo = new BoxGeometry(w, 1, d, 1, 1, Math.ceil(d / 24))
        const p = geo.attributes.position
        for (let i = 0; i < p.count; i++) {
          const shift = (widthAt(piece, a + u - p.getZ(i)) - width) / 2
          const px = p.getX(i)
          p.setX(i, px + (x ? shift : Math.sign(px) * shift))
        }
        geo.computeVertexNormals()
        units[shape] = geo
      }
      put(shape, ...pos(x, u, h), 1, t, 1, col, id, slope, 0, x < 0 ? Math.PI : 0)
    }
    return { plate, pin, pos, length, width, member: piece.endWidth === undefined ? plate : curved }
  }

  function frame({ member: plate, length, width }, ramp = false) {
    const u = length / 2
    // Grating sits between rolled channels. Flange, web and lower lip
    // make the thin dark line visible just above the surface at water level.
    plate(0, u, -0.68, width - 9, length, 1.36, tread, 3)
    for (const sign of sides) {
      const edge = sign * (width / 2 - 2.25)
      plate(edge, u, -0.44, 4.5, length, 1.02, 0x716d60)
      plate(edge, u, -3.75, 0.62, length, 6, lead)
      plate(edge, u, -7, 4.28, length, 0.96, dark)
      plate(sign * (width / 2 - 4.7), u, -0.08, 0.45, length, 0.49, lead, 2)
      if (ramp) plate(edge, u, 0.18, 2.25, length, 0.34, faded)
    }
  }

  function* deck() {
    let markers = 0
    for (const piece of segments) {
      const sec = section(piece)
      const { plate, pin, length } = sec
      frame(sec)
      // All straight couplings use the same 4 ft plate rhythm even when the
      // walkway changes pitch. Keep the transverse fasteners proud of the
      // grating and use a separate cross member on the underside.
      // A flat joint owns its first crossbar. Leave clearance for pitch changes.
      const clearance = piece.y0 === 0 && piece.y1 === 0 ? 0 : 2
      const from = 48 * Math.ceil((piece.a + clearance) / 48)
      for (let d = from; d < piece.b - 2; d += 48) {
        const u = ((d - piece.a) * length) / (piece.b - piece.a)
        const width = widthAt(piece, d)
        plate(0, u, 0.095, width - 9.96, 2.8, 0.29, 0x676861)
        pin(0, u, 0.33, 1.65, 0.24, dark)
        pin(0, u, 0.55, 1.05, 0.35, zinc)
        if (d % moduleLength === 0) {
          plate(0, u, -3.8, width - 5.25, 3.4, 4.94, dark)
          for (const sign of sides) pin(sign * (width / 2 - 5.89), u, 0.38, 0.83, 0.32, lead)
        }
        // Empty shoes remain where the missing rail used to be. Fewer
        // survive on the narrower walk. Submerged inspection lenses
        // pick out the edges in the long wade without drawing a dotted line.
        if (d % moduleLength === 0 && d > railEnd[1]) {
          const depth = sec.pos(0, u, 0)[1]
          for (const sign of sides) {
            if (d <= railEnd[sign > 0 ? 1 : 0]) continue
            const x = sign * (width / 2 - 2.25)
            if (depth < -11) {
              if (d % 480 !== 0) continue
              plate(x, u, 0.23, 3.25, 8, 0.53, dark)
              plate(x, u, 0.56, 1.66, 4, 0.25, 0x82bfaf, 12)
              for (const offset of [-2.92, 2.92]) pin(x, u + offset, 0.52, 0.66, 0.12, zinc)
            } else if (width >= 52 || d % 288 === 0) {
              plate(x, u, 0.35, 3.9, 5, 0.72, lead)
              pin(x, u, 0.96, 2.42, 0.64, dark, 1)
              pin(x, u, 1.35, 1.76, 0.2, tar)
              for (const k of sides) pin(x + k * 1.17, u - k * 1.65, 0.82, 0.61, 0.36, zinc)
              if (d === railEnd[1] + 144 || d === railEnd[0] + 96) {
                const h = sign > 0 ? 13 : 6.75
                pin(x, u, h * 0.5 + 0.54, 1.87, h, faded, 1)
                pin(x, u, h + 0.52, 2.03, 0.55, lead, 1)
                pin(x, u, h + 0.84, 1.56, 0.22, tar)
              }
            }
          }
        }
        if (++markers % 30 === 0) yield
      }

      // Shallow flotation beneath the dry spans. Steel bands bind the
      // capsule ends to the web instead of extending columns into the water.
      for (const { x, z, yaw } of floats(piece)) {
        const at = (offset, y = -13.55) => [
          x + offset * Math.sin(yaw),
          y,
          z + offset * Math.cos(yaw),
        ]
        put('cyl', ...at(0), 13, 107, 13, dark, 1, R, yaw)
        for (const end of sides) {
          put('cyl', ...at(end * 53.34), 11.1, 1.5, 11.1, lead, 1, R, yaw)
          put('cyl', ...at(end * 39), 13.67, 2.15, 13.67, 0x69675b, 1, R, yaw)
          box(...at(end * 39, -6.7), 16, 2.4, 2.49, lead, 1, 0, yaw)
        }
      }
      yield
    }
  }
  yield* deck()

  // Socketed pipework. Lengths run continuously through each socket and
  // terminate in cast elbows. A sleeve overlaps each cut end so the pipe
  // doesn't show an open seam when viewed along the rail.
  for (const sign of sides) {
    const x = sign * 26,
      end = railEnd[sign > 0 ? 1 : 0],
      start = -110
    const colour = () => [0xe3b339, 0xd5a32d, brass, 0xd6a435][Math.floor(rng() * 4)]
    for (let d = start; d < end;) {
      const next = d === start ? 0 : Math.min(end, d + moduleLength)
      const span = next - d,
        z = -(d + next) / 2
      tube(x, 39, z, 2.28, span, colour(), 1, R)
      tube(x, 19.5, z, 1.52, span, colour(), 1, R)
      // A compression sleeve with separate rolled ends. The top catches a
      // quick highlight as you pass the light, even looking straight ahead.
      if (span > 64) {
        tube(x, 39, z, 2.5, 3.65, faded, 1, R)
        for (const side of sides) tube(x, 39, z + side * 1.7, 2.65, 0.37, 0x78643c, 2, R)
      }
      d = next
    }
    for (let d = -moduleLength; d < end; d += moduleLength) {
      const z = -d
      tube(x, 19.55, z, 1.95, 38.72, colour(), 1)
      box(x - sign * 0.21, 0.49, z, 4.03, 0.93, 5.46, 0x5f5950, 1)
      for (const a of sides)
        for (const b of sides)
          tube(x - sign * 0.21 + a * 1.43, 1.09, z + b * 2, 0.64, 0.57, zinc, 2)
      tube(x, 1.81, z, 2.64, 2.06, lead, 1)
      tube(x, 36.98, z, 2.62, 2.23, faded, 1)
      tube(x, 39, z, 2.86, 2.93, colour(), 1, R)
      tube(x, 39, z - 1.52, 2.92, 0.34, 0x8c793e, 2, R)
      tube(x, 36.67, z + 1.2, 0.68, 0.55, dark, 1, R)
      tube(x, 19.5, z, 2.42, 2.39, colour(), 1)
      tube(x, 19.5, z, 2.12, 3.48, faded, 1, R)
      if (d % 1536 === 0) yield
    }
    // Downturned last socket. Its exposed end plug and bare collar catch
    // the passing light as the player leaves the last guard section.
    tube(x, 19.78, -end, 2.05, 38.54, brass)
    box(x - sign * 0.21, 0.51, -end, 4.03, 0.95, 5.46, lead, 1)
    tube(x, 1.8, -end, 2.82, 2.04, dark)
    tube(x, 19.5, -end, 2.55, 2.92, lead)
    tube(x, 37.02, -end, 2.65, 2.96, faded)
    put('world', x, 39, -end, 2.74, 2.74, 2.74, brass, 1)
    tube(x, 39, -end + 2, 2.72, 2.48, faded, 1, R)
    tube(x, 39, -end + 3.3, 2.63, 0.52, zinc, 2, R)
  }
  yield

  const last = segments[segments.length - 1]
  const stop = section(last)
  stop.plate(0, stop.length - 3.5, 0.11, last.width, 6.5, 0.34, faded, 5)
  stop.plate(0, stop.length - 1, -3.67, last.width, 1.8, 6.59, lead)
  for (const sign of sides) {
    const x = sign * (last.width / 2 - 4)
    stop.plate(x, stop.length - 3.5, 0.35, 3, 4, 0.23, 0xffbf6e, 12)
  }

  // Rescue apron. The sloped tread starts below the surface, so a swimmer
  // can keep moving straight toward the warm light above the door.
  const ramp = section({ a: landing - 96, b: landing, y0: -47, y1: 0, width: 96 })
  frame(ramp, true)
  for (let u = 3; u < ramp.length - 2; u += 8) {
    ramp.plate(0, u, 0.17, 86, 1, 0.46, 0x8c8d80, 2)
    for (const k of sides) ramp.pin(k * 40, u, 0.48, 0.84, 0.27, lead)
  }
  for (const sign of sides) {
    ramp.plate(sign * 45.55, 7, 0.42, 2.1, 12, 0.27, 0x9ad6cb, 12)
    ramp.plate(sign * 45.55, ramp.length - 7, 0.42, 2.1, 12, 0.27, 0xffdb91, 12)
    const x = sign * 54
    box(x, -0.86, -landing - 2.34, 6, 4, 5.73, lead, 1)
    box(x, -0.18, -landing + 0.59, 3.92, 1.12, 2, 0xffdd9c, 4)
    halo(x, 0.46, -landing + 1.33, 44, 0xffd488, 0.76)
    pool(x, -landing, 49, 0xffca82, 0.36)
  }
  yield
  const centre = -landing - 144
  // Low, jointed floating caisson. Black rubber fenders and banded tanks
  // make the landing identifiable from the water, even viewed from behind.
  box(0, -10.8, centre, 284, 16, 284, lead, 1)
  for (let i = -2; i <= 2; i++) {
    const x = i * 54
    tube(x, -23, centre, 27, 271, dark, 1, R)
    for (const sign of sides) {
      tube(x, -23, centre + sign * 135.42, 24, 1.72, lead, 1, R)
      for (const n of [45, 108]) tube(x, -23, centre + sign * n, 28, 4, lead, 1, R)
    }
  }
  for (let i = 0; i < 6; i++) {
    const x = 48 * i - 120
    box(x, -1.5, centre, 47.8, 3, 287.9, 0x98968b, 3)
    for (let j = -132; j < 141; j += 48)
      for (const sign of sides) tube(x + sign * 21, 0.11, centre + j, 0.9, 0.31, zinc, 2)
  }
  for (const sign of sides) {
    box(sign * 141, -8, centre, 6, 14, 288, lead, 1)
    box(sign * 141, 0.1, centre, 5, 0.29, 288, faded, 1)
    box(0, -8, centre + sign * 141, 275.91, 14, 6, dark, 1)
    for (const x of [-98, 98]) {
      box(x, 0.1, centre + sign * 141, 77, 0.31, 5.5, faded, 1)
      box(x, -8, centre + sign * 144, 61, 9, 1.85, tar, 1)
      for (const k of sides) box(x + k * 22, -8, centre + sign * 145, 3, 10, 1.86, lead, 1)
    }
  }
}
