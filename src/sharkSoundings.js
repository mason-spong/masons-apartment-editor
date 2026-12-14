// The cisterns are compact compared with a 26 m swimmer. These transects
// pass through openings wide enough for the *trailing* fins, and pitch
// down early to clear the undersides of the catwalks. Inches, Y up.
import * as T from 'three'
import { endlessLane } from './endlessLanes.js'

const threshold = [
  [1740, -1680, -1230],
  [1450, -970, -1220],
  [1030, -635, -1200],
  [805, -388, -1190],
  [553, -135, -1210],
  [401, -98, -1142],
  [298, -205, -942],
  [284, -352, -686],
  [390, -323, -422],
  [404, -135, -155],
  [566, -132, -55],
  [1100, -399, -62],
  [1600, -917, -171],
  [1700, -1780, -370],
]
const passage = [
  [-465, -1850, -2890],
  [-468, -920, -2790],
  [-455, -487, -2665],
  [-419, -198, -2463],
  [-300, -96, -2289],
  [-86, -94, -2210],
  [310, -363, -2204],
  [745, -640, -2193],
  [941, -810, -2090],
  [973, -1750, -1940],
]
const sound = [
  [2010, -1710, -4692],
  [1730, -1090, -4720],
  [1260, -601, -4690],
  [861, -333, -4650],
  [441, -118, -4620],
  [22, -80, -4550],
  [-401, -98, -4450],
  [-734, -233, -4190],
  [-1120, -467, -3965],
  [-1475, -901, -3940],
  [-1560, -1770, -3870],
]
const boom = [
  [765, -1890, -4930],
  [585, -970, -4830],
  [372, -515, -4690],
  [-96, -282, -4655],
  [-519, -155, -4712],
  [-784, -113, -4904],
  [-1063, -98, -5071],
  [-1417, -86, -4985],
  [-1860, -198, -4812],
  [-2332, -470, -4790],
  [-2620, -936, -4865],
  [-2640, -1720, -4905],
]
const bell = [
  [-1900, -1720, -5820],
  [-1828, -873, -5790],
  [-1662, -487, -5750],
  [-1582, -450, -5940],
  [-1589, -396, -6280],
  [-1450, -248, -6471],
  [-1170, -405, -6612],
  [-778, -128, -6695],
  [-510, -422, -6800],
  [-295, -820, -6820],
  [-267, -1810, -6812],
]

const { clamp, smoothstep: step } = T.MathUtils
const vec = () => new T.Vector3()
const resolution = 8
// Spread the return over the length of the lane. A short down/up
// impulse travels through the skeleton like a wave. Here the animal
// eases out laterally and gains a few degrees of trim on its way back.
// Zero slope at either end keeps the entry and dive tangents unchanged.
function returnSweep(t, span) {
  return (1 - t * t) ** 2 * Math.min(1, (span / 920) ** 2)
}
// Inscribe a crossing in the viewer’s field of view. First reserve a
// *whole* lane for the wings and the tail as the body ascends, intersects
// the sightline, banks away and descends. Prefer longer, shallower sweeps.
function crossing(p, gaze, posts, turn, feint, mood) {
  const watch = turn > 0 && !feint && mood
  const yaw = Math.atan2(gaze.x, gaze.z)
  const far = p.z < -3190,
    w = far ? 2680 : 1650
  const left = far ? -7350 : -2820,
    right = far ? -3560 : 68
  const sign = turn % 2 ? -1 : 1

  const bias = turn ? Math.sin(3.883 * turn) * 0.26 : 0
  const first = feint ? 282 : turn ? 321 + 46 * Math.cos(turn * 2.2) : 320
  const opening = feint ? -0.18 : turn ? 0.25 * Math.cos(turn * 1.34) : 0.22
  for (const group of turn
    ? [
        [first, 320, 405],
        [485, 554, 665],
      ]
    : [[first, 320, 405, 485, 554, 665]])
    for (const sector of watch && !mood.shadow
      ? [
          [bias, 0, 0.34, -0.34, 0.62, -0.62],
          [1, -1, 1.4, -1.4, 2, -2, 3],
        ]
      : [[bias, 0, 0.3, -0.3, 0.64, -0.64, 1, -1, 1.4, -1.4, 2, -2, 3]])
      for (const reach of [1180, 970, 790, 610])
        for (const a of sector) {
          const nx = Math.sin(yaw + a * sign),
            nz = Math.cos(yaw + a * sign)
          for (const d of group) {
            const x = p.x + nx * d,
              z = p.z + nz * d
            for (const cant of [opening, 0.22, -0.19, 0, 0.51, -0.51, 0.8, -0.8]) {
              const b = yaw + sign * (a + Math.PI / 2 + cant)
              const dx = Math.sin(b),
                dz = Math.cos(b)
              if (
                Math.abs(x) + Math.abs(dx) * reach > w ||
                z - Math.abs(dz) * reach < left ||
                z + Math.abs(dz) * reach > right
              )
                continue
              const blocked = posts.some(([X, Z, r]) => {
                const d = clamp((X - x) * dx + (Z - z) * dz, -reach, reach)
                return (X - x - d * dx) ** 2 + (Z - z - d * dz) ** 2 < (r + 257) ** 2
              })
              if (blocked) continue
              const y = Math.min(
                -303,
                p.y + clamp(gaze.y * 275, -152, 175) - 66 * Math.sin(2.11 * turn),
              )
              const knots = []
              const follow =
                watch &&
                mood.shadow &&
                Math.hypot(mood.stroke.x, mood.stroke.z) > 14 &&
                Math.abs(dx * mood.stroke.x + dz * mood.stroke.z) >
                  0.5 * Math.hypot(mood.stroke.x, mood.stroke.z)
              const dip = watch && !feint && !follow && mood.interest > 0.45 && reach >= 790
              for (let i = -5; i <= 5; i++) {
                const t = i / 5
                // A glancing arc rather than a perfect broadside. Keep some
                // travel through both turns even if the corridor is narrow.
                const sweep = dip ? returnSweep(t, reach) : 0
                const bend = (feint ? 43 : 29) * (1 - t * t) - 49 * sweep
                const lower = watch
                  ? (1780 + y) * t ** 4 + sweep * (77 - 80 * t) + (follow ? 179 : 0)
                  : (1620 + y) * t * t
                knots.push([
                  x + t * reach * dx - bend * nx,
                  Math.abs(i) === 5 ? -1980 : y - lower,
                  z + t * reach * dz - bend * nz,
                ])
              }
              if (follow && dx * mood.stroke.x + dz * mood.stroke.z < 0) knots.reverse()
              knots.gesture = follow ? 'shadow' : dip ? 'double-back' : 'inspect'
              return knots
            }
          }
        }
}
// An oblique approach from below. Reserve a second lane to port or
// starboard *before* committing. The nose starts turning a full 14 m
// away, so even the narrowest admissible turn misses the swimmer.
function feintLane(p, gaze, posts, turn) {
  const far = p.z < -3190,
    yaw = Math.atan2(gaze.x, gaze.z)
  const w = far ? 2690 : 1650
  const zMin = far ? -7350 : -2820,
    zMax = far ? -3560 : 68
  const shape = [
    [1310, 0, 1740],
    [1080, 0, 690],
    [800, 2, 248],
    [543, 18, 84],
    [334, 85, 6],
    [225, 242, 11],
    [263, 465, 106],
    [457, 642, 284],
    [725, 733, 600],
    [990, 698, 1740],
  ]
  const sign = turn === 1 || Math.sin(turn * 2.011) > 0 ? 1 : -1
  const preference = turn === 1 ? 0 : 0.21 * Math.sin(1.57 * turn)
  for (const bias of [preference, 0, 0.15, -0.15, 0.31, -0.31, 0.5, -0.5, 0.74, -0.74]) {
    const dx = Math.sin(yaw + bias),
      dz = Math.cos(yaw + bias)
    for (const s of [sign, -sign])
      for (const scale of [1, 0.92, 1.15]) {
        const arc = []
        for (const [f, r, h] of shape) {
          const x = p.x + scale * (dx * f - dz * s * r),
            z = p.z + scale * (dz * f + dx * s * r)
          if (Math.abs(x) > w || z < zMin || z > zMax) break
          const y = Math.min(-314, p.y) - h
          const prev = arc.at(-1)
          if (prev) {
            const u = prev[0] - x,
              v = prev[2] - z
            const blocked = posts.some(([a, b, r]) => {
              const t = clamp(((a - x) * u + (b - z) * v) / (u * u + v * v), 0, 1)
              return (a - x - u * t) ** 2 + (b - z - v * t) ** 2 < (r + 256) ** 2
            })
            if (blocked) break
          }
          arc.push([x, y, z])
        }
        if (arc.length === shape.length) return arc
      }
  }
}

// A short run of nearly level, low-effort swimming is possible when
// the diver has left enough lateral clearance. Throw away the whole
// maneuver if either turn would thread a post too closely for the fins.
function watchLane(p, gaze, posts, turn, mood, pocket = false) {
  const { stroke, interest, caution, shadow, familiarity } = mood
  const far = p.z < -3190
  const width = far ? 2680 : 1650
  const zMin = far ? -7350 : -2820,
    zMax = far ? -3560 : 68
  const hand = Math.sin(2.31 * turn + interest) > 0 ? 1 : -1
  function safe(x, z) {
    if (Math.abs(x) > width || z < zMin || z > zMax) return false
    for (const [a, b, r] of posts) if ((a - x) ** 2 + (b - z) ** 2 < (r + 270) ** 2) return false
    return true
  }
  const level = Math.min(-338, p.y + clamp(238 * gaze.y, -114, 125) - 38 * caution)
  if (shadow) {
    // Match the horizontal bearing of the swimmer. A deeper parallel
    // track gives room to follow even if they cross over the body.
    const yaw = Math.atan2(stroke.x, stroke.z)
    for (const angle of [0, 0.21, -0.21, 0.47, -0.47])
      for (const d of [366 * hand, -366 * hand, 140, -140, 0])
        for (const span of [1110, 835]) {
          const dx = Math.sin(yaw + angle),
            dz = Math.cos(yaw + angle)
          const points = []
          for (let i = -9; i <= 9; i++) {
            const t = i / 9
            const offset = d * (0.96 + 0.23 * t * t)
            const x = p.x + span * t * dx - dz * offset,
              z = p.z + span * t * dz + dx * offset
            if (!safe(x, z)) break
            const y = Math.min(level, p.y - (Math.abs(d) < 180 ? 394 : 114))
            points.push([x, y - (2000 + y) * t ** 4, z])
          }
          if (points.length === 19) return { gesture: 'shadow', points }
        }
  }
  // In the short bays the only clear arc may be around the swimmer's
  // flank. Try this only after the normal sightline and crossings fail.
  if (pocket) {
    const yaw = Math.atan2(gaze.x, gaze.z)
    for (const angle of [
      0,
      0.18,
      -0.18,
      0.45,
      -0.45,
      0.87,
      -0.87,
      1.25,
      -1.25,
      1.7,
      -1.7,
      2.2,
      -2.2,
      2.65,
      -2.65,
      Math.PI,
    ])
      for (const half of [1.62, 1.4, 1.22])
        for (const r of [366, 398, 431]) {
          if (r * half < 487) continue
          const points = []
          for (let i = -12; i <= 12; i++) {
            const t = i / 12,
              u = yaw + angle + hand * t * half
            const x = p.x + Math.sin(u) * r,
              z = p.z + Math.cos(u) * r
            if (
              Math.abs(x) > 1625 ||
              z > 172 ||
              z < -2770 ||
              posts.some(([X, Z, R]) => (X - x) ** 2 + (Z - z) ** 2 < (R + 274) ** 2)
            )
              break
            points.push([x, level - (2010 + level) * t ** 4, z])
          }
          if (points.length === 25) return { gesture: 'circle', points }
        }
    return
  }
  const yaw = Math.atan2(gaze.x, gaze.z)
  // A circular path often fits a window between columns where a
  // straight crossing does not. Maintain a steady radius at the eye.
  const radius = 410 + 55 * caution - 68 * familiarity
  for (const half of [2.11, 1.65, 1.25, 0.96])
    for (const a of [0, 0.4, -0.4, 0.82, -0.82, 1.44, -1.44])
      for (const r of [radius, 515, 645, 813]) {
        if (r * half < 497) continue
        const points = []
        const fold = interest > 0.45 && half * r > 800 && turn >= 2
        for (let i = -12; i <= 12; i++) {
          const t = i / 12
          const u = yaw + hand * (a + half * t)
          const depth = (2010 + level) * t ** 4
          const sweep = fold ? returnSweep(t, half * r) : 0
          const distance = r + (fold ? 82 * Math.exp(-((t - 0.06) ** 2) / 0.041) : 0)
          const shift = Math.max(0, r - radius) * 0.67
          const x = p.x + distance * Math.sin(u) - shift * Math.sin(yaw + hand * a)
          const z = p.z + distance * Math.cos(u) - shift * Math.cos(yaw + hand * a)
          if (!safe(x, z)) break
          points.push([x, level - depth - sweep * (90 - 86 * t), z])
        }
        if (points.length === 25) return { gesture: fold ? 'double-back' : 'circle', points }
      }
}

// Continue under the footings of the piers. Select a tangent-matched
// cubic and a lateral sweep together. Directly retracing the last route
// would produce a zero-speed cusp when its two ends nearly coincide.
function returnArc(a, dive, b, rise) {
  const across = vec().subVectors(b, a)
  const span = Math.hypot(across.x, across.z)
  const az = Math.atan2(across.x, across.z)
  const lead = clamp(span * 0.46, 1060, 2390)
  const c = a.clone().addScaledVector(dive, lead)
  const d = b.clone().addScaledVector(rise, -lead)
  const curve = new T.CubicBezierCurve3(a, c, d, b)
  const bend = vec(),
    bank = vec(),
    chosenBank = vec()
  function sample(t, out) {
    const lobe = 16 * t * t * (1 - t) * (1 - t)
    return curve
      .getPoint(t, out)
      .addScaledVector(bend, lobe * 4 * (0.5 - t))
      .addScaledVector(bank, lobe)
  }
  const q = vec(),
    prior = vec(),
    axis = vec(),
    oldAxis = vec(),
    selected = vec()
  let best = Infinity
  for (const sweep of [0, 294, 518, 906])
    for (const side of [0, 1, -1]) {
      for (let i = 0; i < (sweep ? 10 : 1); i++) {
        const angle = az + (i * Math.PI) / 5
        bend.set(Math.sin(angle) * sweep, 0, Math.cos(angle) * sweep)
        bank.set(Math.cos(angle) * side * 720, 0, -Math.sin(angle) * side * 720)
        prior.copy(a)
        oldAxis.copy(dive)
        let cost = 0,
          total = 0
        for (let k = 1; k <= 54; k++) {
          sample(k / 54, q)
          axis.subVectors(q, prior)
          const ds = axis.length()
          axis.normalize()
          const curvature = axis.distanceTo(oldAxis) / ds
          const yaw =
            Math.abs(axis.x * oldAxis.z - axis.z * oldAxis.x) /
            (Math.hypot(axis.x, axis.z) * Math.hypot(oldAxis.x, oldAxis.z) * ds)
          cost = Math.max(cost, curvature * 388, yaw * 296)
          if (cost > best) break
          total += ds
          prior.copy(q)
          oldAxis.copy(axis)
        }
        cost += total * 0.00016
        if (cost < best) {
          best = cost
          selected.copy(bend)
          chosenBank.copy(bank)
        }
      }
      if (best < 1) break
    }
  bend.copy(selected)
  bank.copy(chosenBank)
  // Sample the bridge at least as finely as each measured approach.
  const n = Math.ceil((span + lead * 3 + bend.length() * 5 + bank.length() * 3) / resolution)
  const join = []
  for (let i = 1; i < n; i++) join.push(sample(i / n, vec()))
  return join
}

// A floating observer needs a cut through the surface, even with dry eyes.
// Find the distance to the first obstruction along each side of a broadside.
// The blind end of a narrow bay often needs a shorter dive than the approach.
function surfaceLane(p, gaze, posts, turn, overDeck, mood) {
  const far = p.z < -3190
  const xLimit = far ? 2700 : 1660,
    zMin = far ? -7350 : -2850,
    zMax = far ? -3550 : 145
  const yaw = Math.atan2(gaze.x, gaze.z)
  const hand = turn % 2 ? 1 : -1
  const local = posts.filter(([x, z]) => Math.abs(p.x - x) < 3300 && Math.abs(p.z - z) < 3300)
  let best = Infinity,
    lane
  const preferred = 370 + 55 * Math.cos(turn * 2.1)
  for (const angle of [
    0, 0.24, -0.24, 0.48, -0.48, 0.74, -0.74, 0.98, -0.98, 1.26, -1.26, 1.58, -1.58, 2, -2, 2.65,
    -2.65,
  ]) {
    if (Math.abs(angle) * 920 > best) break
    const u = Math.sin(yaw + hand * angle),
      v = Math.cos(yaw + hand * angle)
    for (const d of [preferred, 352, 422, 510, 600, 705, 842, 980, 1110, 1250, 1390, 1540, 1680]) {
      const x = p.x + d * u,
        z = p.z + d * v
      if (Math.abs(x) > xLimit || z < zMin || z > zMax) continue
      const score = Math.abs(angle) * 920 + Math.abs(preferred - d) * 0.82
      if (score >= best) continue
      for (const cant of [
        0, 0.27, -0.27, 0.53, -0.53, 0.78, -0.78, 1.04, -1.04, 1.29, -1.29, 1.54,
      ]) {
        const a = yaw + hand * (angle + Math.PI * 0.5 + cant)
        const dx = Math.sin(a),
          dz = Math.cos(a)
        let lo = -1020,
          hi = 1020
        if (Math.abs(dx) > 0.0001) {
          const left = (-xLimit - x) / dx,
            right = (xLimit - x) / dx
          lo = Math.max(lo, Math.min(left, right))
          hi = Math.min(hi, Math.max(left, right))
        }
        if (Math.abs(dz) > 0.0001) {
          const left = (zMin - z) / dz,
            right = (zMax - z) / dz
          lo = Math.max(lo, Math.min(left, right))
          hi = Math.min(hi, Math.max(left, right))
        }
        if (lo > -374 || hi < 374) continue
        for (const [X, Z, r] of local) {
          const off = (Z - z) * dx - (X - x) * dz
          const disc = (r + 292) ** 2 - off * off
          if (disc <= 0) continue
          const along = (X - x) * dx + (Z - z) * dz
          if (along < 0) lo = Math.max(lo, along + Math.sqrt(disc))
          else hi = Math.min(hi, along - Math.sqrt(disc))
          if (lo > -374 || hi < 374) break
        }
        if (lo > -374 || hi < 374 || hi - lo < 940) continue
        const cost = score + Math.abs(cant) * 56 + (2040 - hi + lo) * 0.105
        if (cost >= best) continue
        let valid = true
        for (let k = -10; k <= 10; k++) {
          const t = k / 10,
            s = t * (k < 0 ? -lo : hi)
          const X = x + dx * s,
            Z = z + dz * s
          const down = 1850 * t ** 4
          if (
            (down < 400 && overDeck?.(X, Z, 155)) ||
            Math.hypot(X - p.x, Z - p.z) < 295 - 0.44 * down
          ) {
            valid = false
            break
          }
        }
        if (valid) {
          lane = { x, z, dx, dz, lo, hi }
          best = cost
        }
      }
    }
  }
  // The service bridge divides the entry bay into pockets too short
  // for a full turn. Keep the long, surveyed transect across the open
  // water on the other side when the local lane is behind the swimmer.
  if (
    !far &&
    p.z > -800 &&
    gaze.z < -0.48 &&
    (!lane ||
      (lane.x - p.x) * gaze.x + (lane.z - p.z) * gaze.z <
        0.48 * Math.hypot(lane.x - p.x, lane.z - p.z))
  ) {
    // The centre of the east crosswalk has a suspended spur. Rise in
    // the opening and be well below the deck before passing under it.
    if (p.x < 570) return
    const shift = 16 * Math.sin(2.45 * turn)
    const transect = [
      [330, -2010, -1200],
      [481, -1150, -1195],
      [745, -740, -1195],
      [933, -470, -1195],
      [1090, -217, -1205],
      [1210, -76 + shift, -1200],
      [1290, -105, -1195],
      [1365, -225, -1195],
      [1505, -475, -1195],
      [1700, -1090, -1195],
      [1810, -1990, -1195],
    ]
    if (turn % 2) transect.reverse()
    transect.gesture = 'skim'
    return transect
  }
  if (!lane) return
  const { x, z, dx, dz, lo, hi } = lane
  const points = []
  const depth = 95 + 23 * (1 + Math.sin(turn * 2.7)) + 18 * mood.caution
  for (let i = -10; i <= 10; i++) {
    const t = i / 10,
      s = t * (i < 0 ? -lo : hi)
    points.push([x + dx * s, -depth - 1850 * t ** 4 - 21 * Math.sin(t * 5 + turn), z + dz * s])
  }
  points.gesture = 'skim'
  return points
}

// The main transects can be a whole bay away. Cast a chord through each
// candidate point near the diver, clipping both ends to the expanded
// foundations. The ascent and dive need not use equal amounts of room.
function localLane(p, gaze, posts, turn) {
  const far = p.z < -3190
  const width = far ? 2710 : 1670
  const north = far ? -7330 : -2840,
    south = far ? -3550 : 127
  const nearby = posts.filter(([x, z]) => Math.abs(x - p.x) < 2140 && Math.abs(z - p.z) < 2140)
  const yaw = Math.atan2(gaze.x, gaze.z) + 0.087 * Math.sin(turn * 2.14)
  const hand = turn % 2 ? 1 : -1
  let best = Infinity,
    lane
  const preferred = 355 + 47 * Math.sin(turn * 2.18)
  const margin = 255 // room for the swept pectorals and tail
  const legMin = 312
  for (let i = 0; i <= 36; i++) {
    const angle = ((i % 2 ? -1 : 1) * Math.ceil(i / 2) * Math.PI) / 18
    const penalty = Math.abs(angle) * 230
    if (penalty > best) break
    const nx = Math.sin(yaw + angle * hand),
      nz = Math.cos(yaw + angle * hand)
    for (const d of [preferred, 310, 375, 418, 458, 503, 552, 608, 680, 785, 890]) {
      const x = p.x + nx * d,
        z = p.z + nz * d
      const cost = penalty + Math.abs(d - preferred) * 1.12
      if (cost >= best || Math.abs(x) > width || z < north || z > south) continue
      let blocked = false,
        behind = false
      for (const [a, b, r] of nearby) {
        if ((a - x) ** 2 + (b - z) ** 2 < (r + margin) ** 2) {
          blocked = true
          break
        }
        const s = clamp((a - p.x) * nx + (b - p.z) * nz, 0, d)
        if ((p.x + nx * s - a) ** 2 + (p.z + nz * s - b) ** 2 < (r + 6) ** 2) behind = true
      }
      if (blocked) continue
      for (let j = -7; j <= 7; j++) {
        const u = yaw + angle * hand + hand * (Math.PI * 0.5 + j * 0.135)
        const dx = Math.sin(u),
          dz = Math.cos(u)
        const side = Math.abs(nx * dx + nz * dz)
        if (d * Math.sqrt(1 - side * side) < 282) continue
        let lo = -945,
          hi = 945
        if (Math.abs(dx) > 0.00001) {
          const a = (-width - x) / dx,
            b = (width - x) / dx
          lo = Math.max(lo, Math.min(a, b))
          hi = Math.min(hi, Math.max(a, b))
        }
        if (Math.abs(dz) > 0.00001) {
          const a = (north - z) / dz,
            b = (south - z) / dz
          lo = Math.max(lo, Math.min(a, b))
          hi = Math.min(hi, Math.max(a, b))
        }
        for (const [a, b, r] of nearby) {
          const k = (a - x) * dx + (b - z) * dz
          const disc = (r + margin) ** 2 - ((a - x) * dz - (b - z) * dx) ** 2
          if (disc <= 0) continue
          if (k < 0) lo = Math.max(lo, k + Math.sqrt(disc))
          else hi = Math.min(hi, k - Math.sqrt(disc))
          if (lo > -legMin || hi < legMin) break
        }
        if (lo > -legMin || hi < legMin) continue
        const score = cost + side * 75 + (behind ? 85 : 0) + (1890 - hi + lo) * 0.083
        if (score < best) {
          best = score
          lane = { x, z, dx, dz, lo, hi }
        }
      }
    }
  }
  if (!lane) return
  const { x, z, dx, dz, lo, hi } = lane
  const level = Math.min(-366, p.y + clamp(gaze.y * 200, -91, 81))
  const points = []
  // A rounded shoulder carries the long spine through the opening.
  // Gradually steepen each leg, continuing below the pier footings.
  for (const side of [-1, 1]) {
    const span = side < 0 ? -lo : hi
    const reach = span - 44
    const leg = []
    for (let i = side < 0 ? 0 : 1; i <= 10; i++) {
      const u = i * 0.152
      const s = side * reach * Math.sin(u)
      leg.push([x + s * dx, level - reach * (1 - Math.cos(u)), z + s * dz])
    }
    leg.push([x + span * side * dx, -2050, z + span * side * dz])
    points.push(...(side < 0 ? leg.reverse() : leg))
  }
  points.slot = true
  points.gesture = 'inspect'
  return points
}

// Bake a smooth, distance-indexed track once per pass. A time-indexed
// spline would stretch the vertebrae on every change of speed.
export function soundings(piers, overDeck, endless = false) {
  const posts = [...piers, [103, -308, 12], [-485, -5050, 12]]
  // Shallow bearings still obstruct the breach routes at the surface.
  const slots = posts.filter(([, , , suspended]) => !suspended)
  const points = [],
    lengths = []
  const start = vec(),
    end = vec()
  let length
  function measure() {
    lengths[0] = 0
    for (let i = 1; i < points.length; i++)
      lengths[i] = lengths[i - 1] + points[i].distanceTo(points[i - 1])
    length = lengths[points.length - 1]
    start.subVectors(points[1], points[0]).normalize()
    end.subVectors(points.at(-1), points.at(-2)).normalize()
  }
  function at(s, out) {
    if (s <= 0) return out.copy(points[0]).addScaledVector(start, s)
    if (s >= length) return out.copy(points.at(-1)).addScaledVector(end, s - length)
    let a = 0,
      b = points.length - 1
    while (b - a > 1) {
      const c = (a + b) >>> 1
      if (lengths[c] < s) a = c
      else b = c
    }
    return out.lerpVectors(points[a], points[b], (s - lengths[a]) / (lengths[b] - lengths[a]))
  }
  function choose(p) {
    if (p.z > -1640) return 0
    if (p.z > -3135) return 1
    if (p.z > -4250) return 2
    if (p.z > -5550) return 3
    return 4
  }
  let approach = 0,
    gesture
  function begin(
    p,
    submerged,
    turn,
    gaze,
    previous,
    sectorHint = p,
    feint = false,
    splice = false,
    mood,
  ) {
    // Keep over a full body length of the exact history, including all
    // previous evasions. Trim only arc length already behind the tail.
    let history, carry
    if (turn) {
      const first = lengths.findIndex((s) => s > previous - 1380)
      const stop = splice ? lengths.findIndex((s) => s > previous + 292) : points.length
      history = points.slice(first, stop)
      carry = previous - lengths[first]
    }

    const sector = choose(sectorHint)
    const watch =
      !endless &&
      submerged &&
      turn &&
      mood &&
      !feint &&
      watchLane(sectorHint, gaze, posts, turn, mood)
    gesture = watch?.gesture || (submerged ? (feint ? 'feint' : 'inspect') : 'patrol')
    let plan = endless
      ? endlessLane(p, submerged, turn, gaze, mood, history?.at(-1), overDeck, feint)
      : (mood?.floating && surfaceLane(sectorHint, gaze, posts, turn, overDeck, mood)) ||
        watch?.points ||
        (submerged &&
          (turn || Math.abs(p.x) > 290 || p.z < -517) &&
          ((feint && feintLane(sectorHint, gaze, posts, turn)) ||
            crossing(sectorHint, gaze, posts, turn, feint, mood)))
    if (!plan && turn && submerged && sector === 0 && mood && !mood.shadow && !feint) {
      const pocket = watchLane(sectorHint, gaze, posts, turn, mood, true)
      if (pocket) {
        plan = pocket.points
        gesture = pocket.gesture
      }
    }
    // Keep the signature entry and open-water encounters. Look for a
    // shorter route when the regional fallback would be invisible, or
    // when a whole pass has gone by on the far side of the swimmer.
    const patrol = [threshold, passage, sound, boom, bell][sector]
    const missed = mood?.outOfView > 15
    const remote = !plan && !patrol.some(([x, , z]) => Math.hypot(p.x - x, p.z - z) < 565)
    if (
      !endless &&
      (missed || remote) &&
      submerged &&
      !mood?.shadow &&
      (!plan ||
        !plan.some(([x, y, z]) => {
          const dx = x - p.x,
            dz = z - p.z,
            d = Math.hypot(dx, dz)
          return d < 510 && Math.abs(y - p.y) < 305 && dx * gaze.x + dz * gaze.z > d * 0.68
        }))
    ) {
      const local = localLane(p, gaze, slots, turn)
      // Avoid replacing a close patrol with an off-screen dive when
      // the swimmer is looking into a wall at the edge of a basin.
      if (
        local &&
        (remote ||
          local.some(([x, y, z]) => {
            const dx = x - p.x,
              dz = z - p.z
            return y > p.y - 275 && dx * gaze.x + dz * gaze.z > 0.59 * Math.hypot(dx, dz)
          }))
      ) {
        plan = local
        gesture = 'inspect'
      }
    }
    if (plan?.gesture && (!feint || endless)) gesture = plan.gesture
    const source = plan || patrol
    const reversed = (sector === 0 && submerged) !== Boolean(turn % 2)
    const drift = turn && !mood?.floating ? 40 + 38 * Math.sin(turn * 2.411) : 0
    const sink = submerged ? Math.max(0, -p.y - 135) : 0
    const controls = source.map(([x, y, z]) => new T.Vector3(x, plan ? y : y - sink - drift, z))
    // A moving visitor sees one long cut through the first basin.
    // Present a shallower pass if someone stops to study the water.
    if (source === threshold && !submerged && gaze.y > -0.36) {
      controls[8].x += 9
      controls[9].x += 40
      controls[9].y -= 212
      controls[10].y -= 243
      controls[11].y -= 128
    }
    if (turn > 0 && source === threshold && submerged) {
      // The leeward pectoral swings out past the marked round
      // pier when this transect is reversed. Widen its berth.
      controls[7].x -= 13
      controls[8].x += 7
      controls[9].x += 21
    }
    if (turn > 0 && sector === 3 && !plan && !submerged) {
      controls[4].y = -341
      controls[3].y = -223
      controls[2].y = -113
    }
    if (!plan) {
      const backwards =
        turn > 0 && sector >= 1 && sector < 4
          ? points.at(-1).distanceTo(controls.at(-1)) < points.at(-1).distanceTo(controls[0])
          : reversed
      if (backwards || (turn > 0 && sector === 3 && p.z > -4140)) controls.reverse()
    }
    const raw = new T.CatmullRomCurve3(controls)
    raw.arcLengthDivisions = 600
    const n = Math.ceil(raw.getLength() / resolution)
    const sample = raw.getSpacedPoints(n)
    points.length = 0
    // A symmetric spatial filter fairing the bends, independent of FPS.
    for (let i = 0; i <= n; i++) {
      const width = Math.min(i, n - i, 15)
      const q = vec()
      for (let j = -width; j <= width; j++)
        q.addScaledVector(sample[i + j], width + 1 - Math.abs(j))
      points.push(q.divideScalar((width + 1) ** 2))
    }
    measure()
    let offset = 0
    if (!turn) {
      const entrance = sector === 0 && !submerged && p.z > -114
      const encounter = plan ? 2 : entrance ? 4.45 : [3, 2.4, 3.35, 3, 3][sector]
      offset = raw.getLengths()[Math.round((600 * encounter) / (controls.length - 1))]
      const probe = vec()
      // Backtrack until all stations are in the haze. The distant entrance
      // cue is already underway in the first open view of the water.
      const spawnRadius = submerged ? 883 : 775
      while (offset > -660) {
        let safe = true
        for (let d = 0; d < 1030; d += 64) {
          at(offset - d, probe)
          if (
            probe.distanceTo(p) < spawnRadius ||
            (probe.y > -335 && d >= 160 && d < 970 && !entrance)
          ) {
            safe = false
            break
          }
        }
        if (safe) break
        offset -= 40
      }
      if (entrance) offset -= 118
    }
    // A slow inspection should bring the near eye alongside the diver.
    // Lift the entire arc together, preserving the spine's curvature,
    // its length and the incoming/outgoing tangents. Keep the crest and
    // trailing blade below any bridge spanning the route.
    if (!endless && submerged && plan && (!feint || plan.slot) && !mood?.shadow) {
      let high = -Infinity,
        clearance = Infinity
      for (const q of points) {
        high = Math.max(high, q.y)
        if (q.y > -740 && overDeck?.(q.x, q.z, 190))
          clearance = Math.min(clearance, (plan.slot ? -306 : -328) - q.y)
      }
      const target = Math.min(-139, p.y + 16)
      const lift = Math.max(0, Math.min(target - high, clearance, 240))
      if (lift > 0) for (const q of points) q.y += lift
    }
    let lower = 0
    for (const q of points) {
      const xz = Math.hypot(q.x - p.x, q.z - p.z)
      if (xz < 315) lower = Math.max(lower, (q.y - p.y + 386) * (1 - step(xz, 92, 223)))
    }
    // A uniform vertical translation preserves the measured arc lengths.
    if (lower > 0) for (const q of points) q.y -= lower
    approach = 0
    if (!turn) return offset
    // Continue on both endpoint tangents into the same dark volume
    // below the optical limit. Re-indexing only subtracts the discarded
    // prefix. Every joint keeps its world-space station across the join.
    const a = history.at(-1)
    const dive = vec().subVectors(a, history.at(-2)).normalize()
    const b = points[0]
    const depart =
      splice || endless
        ? a.clone()
        : a.clone().addScaledVector(dive, Math.max(0, (-2060 - a.y) / dive.y))
    const arrive = endless
      ? b
      : b.clone().addScaledVector(start, Math.min(0, (-2060 - b.y) / start.y))
    if (depart.distanceTo(a) > 1) history.push(depart)
    const arc = returnArc(depart, dive, arrive, start)
    if (arrive.distanceTo(b) > 1) arc.push(arrive)
    points.unshift(...history, ...arc)
    measure()
    approach = lengths[history.length + arc.length]
    return carry
  }
  function avoid(from, amount, span = 990) {
    // Only bend the water ahead. Already crossed stations cannot change,
    // so every fin follows the same flight path as the snout.
    for (let i = 0; i < points.length; i++) {
      const s = lengths[i] - from
      if (s > 0) points[i].y -= amount * step(s, 0, span)
    }
    measure()
  }
  return {
    begin,
    get gesture() {
      return gesture
    },
    get approach() {
      return approach
    },
    at,
    avoid,
    get length() {
      return length
    },
  }
}
