// In the open hall the shark can take the whole length of a run to
// inspect a single swimmer. Plan in a frame aligned with the observer's
// course, then swim the resulting world-space track. No part of the
// animal or the already-swum track is attached to the camera.
import { MathUtils } from 'three'
import { landing, segments } from './endlessRoute.js'
const { clamp } = MathUtils
const { sin, cos, hypot, abs } = Math
const deckEnd = segments.at(-1).b

export function endlessLane(p, submerged, turn, gaze, mood, leave, overDeck, feint) {
  const { stroke, floating, caution, familiarity } = mood
  const afloat = floating || submerged
  const speed = hypot(stroke.x, stroke.z)
  const moving = speed > 19 && turn > 0
  const bearing = hypot(gaze.x, gaze.z)
  const nearDeck = overDeck?.(p.x, p.z, 360)
  // Stationary on a walkway, a glance to the side changes which
  // flank to offer, not the axis of the route.
  const axial = nearDeck && !moving && !afloat
  const ux = axial ? 0 : moving ? stroke.x / speed : bearing > 0.04 ? gaze.x / bearing : 0
  const uz = axial
    ? gaze.z > 0
      ? 1
      : -1
    : moving
      ? stroke.z / speed
      : bearing > 0.04
        ? gaze.z / bearing
        : -1
  const rightX = -uz,
    rightZ = ux
  const side =
    axial && abs(gaze.x) > 0.33
      ? Math.sign(gaze.x * rightX)
      : Math.abs(p.x) > 65 && Math.abs(p.x) < 650 && abs(uz) > 0.65
        ? Math.sign(p.x * rightX)
        : turn && sin(turn * 2.39) > 0
          ? -1
          : 1
  const first = !turn && !afloat && p.z > -190
  const distant = !afloat && turn && turn % 4 === 1 && p.y > 25
  const companion =
    moving && !distant && (turn % 3 === 2 || (p.y < 36 && p.z < -17750)) && !submerged
  // Reserve an open broadside across the gap while the swimmer
  // is committing to the water. Leave room to dive before the dock.
  const crossing =
    moving &&
    !submerged &&
    abs(p.x) < 90 &&
    uz < -0.85 &&
    -p.z > deckEnd - 1850 &&
    -p.z < landing - 1090
  // Occasionally rise from below a stationary diver, turn across the
  // forward cone, and glide past. Reject the entire maneuver if there
  // is no clear exit for the long trailing fins.
  if (submerged && feint && !moving) {
    const seaLevel = Math.min(-230, p.y - 8)
    for (const hand of [side, -side]) {
      const points = [
        [1950, -1590, 221],
        [1450, -840, 94],
        [955, -348, 26],
        [644, -102, 18],
        [426, -20, 88],
        [318, 0, 244],
        [329, -12, 480],
        [490, -140, 774],
        [780, -482, 1000],
        [1200, -1260, 1210],
      ].map(([ahead, rise, lateral]) => [
        p.x + ux * ahead + rightX * hand * lateral,
        seaLevel + rise,
        p.z + uz * ahead + rightZ * hand * lateral,
      ])
      if (open(points)) {
        points.gesture = 'feint'
        return points
      }
    }
  }
  // The return curve has room for the tail below the haze. Include
  // its two turning shoulders when estimating time to intercept.
  const level = submerged ? Math.min(-137, p.y + gaze.y * 155) : distant ? -142 : -95
  const transit = (x, z) => (leave ? (hypot(leave.x - x, leave.z - z) + 1350) / 321 : 0)

  // Start close enough for a clean eye line. Check the whole upper
  // approach, including the root of the pectoral and the caudal blade.
  function open(points) {
    return !points.some(
      ([x, y, z]) => y > -490 && overDeck?.(x, z, Math.max(115, 235 + Math.min(0, y + 240) * 0.5)),
    )
  }
  // Swimming clear of the deck gives enough room for a crossing directly
  // in the forward cone. On alternate submerged visits bank around the
  // swimmer for a moment with the near eye at a steady distance.
  if (crossing || (afloat && (!moving || !nearDeck || submerged) && (!companion || !nearDeck))) {
    const inlet = crossing && leave ? Math.sign(-leave.x * rightX) || side : side
    for (const hand of [inlet, -inlet]) {
      const bank = submerged && turn % 2 === 0
      let fx = p.x,
        fz = p.z
      if (moving)
        for (let j = 0; j < 4; j++) {
          const lead = transit(fx - rightX * hand * 1410, fz - rightZ * hand * 1410) + 15.1
          fx = p.x + stroke.x * lead
          fz = crossing
            ? clamp(p.z + stroke.z * (lead + 5), 890 - landing, -deckEnd - 10)
            : p.z + stroke.z * lead
        }
      const hurry = crossing && speed > 59 && p.z < -23125
      const points = []
      for (let i = -16; i <= 16; i++) {
        const t = i / 16,
          lateral =
            hand * (bank ? 447 * sin(t * 1.95) + 825 * t ** 3 : (hurry && t < 0 ? 1470 : 2070) * t)
        const reach = hurry
          ? 493 - 100 * t - 200 * t * t
          : bank
            ? 412 * cos(t * 1.95)
            : 408 + 558 * t * t + 48 * sin(turn * 2.2) - t * 343 * cos(turn * 3.1)
        const down =
          (Math.max(hurry ? 870 : 1180, -level + 695) + level) * (0.29 * t * t + 0.71 * t ** 4)
        points.push([
          fx + ux * reach + rightX * lateral,
          level - down,
          fz + uz * reach + rightZ * lateral,
        ])
      }
      if (open(points)) {
        points.gesture = bank ? 'circle' : 'inspect'
        return points
      }
    }
  }

  if (submerged && nearDeck && !moving && p.y < -250) {
    // A transverse glance below the last stringer. Keep the tip of
    // the dorsal fully clear even when the body pitches out of the turn.
    const points = []
    for (let i = -16; i <= 16; i++) {
      const t = i / 16,
        s = t * 1540,
        reach = 351 + 210 * t * t - 180 * t
      points.push([
        p.x + rightX * s * side + ux * reach,
        Math.min(-407, level) - 1010 * (0.36 * t * t + 0.64 * t ** 4),
        p.z + rightZ * s * side + uz * reach,
      ])
    }
    points.gesture = 'inspect'
    return points
  }
  const direction = companion ? 1 : -1
  // Offsets along the direction of travel, outboard from the near eye,
  // and depth below the crest. A long, low entry brings up the back
  // before the face is abeam. The outbound half-turn leaves space for
  // the tail to scull across the wake well after the nose has rolled away.
  // Keep the lines distinct on a first sighting, close overtake, and
  // distant silhouetted run across the reflections.
  const run = companion
    ? [
        [-2610, 1190, 1190],
        [-2260, 840, 690],
        [-1900, 573, 361],
        [-1480, 518, 198],
        [-975, 481, 85],
        [-571, 306, 35],
        [-239, 106, 27],
        [59, 2, 2],
        [365, 25, 18],
        [691, 161, 75],
        [960, 457, 174],
        [1088, 849, 273],
        [1092, 1230, 380],
        [984, 1645, 611],
        [715, 2020, 956],
        [415, 2310, 1518],
      ]
    : distant
      ? [
          [-2114, 1291, 1118],
          [-1879, 977, 581],
          [-1610, 573, 247],
          [-1280, 280, 119],
          [-886, 125, 35],
          [-375, 112, 5],
          [110, 247, 18],
          [526, 300, 36],
          [940, 220, 67],
          [1352, 37, 143],
          [1700, 0, 304],
          [2075, 215, 640],
          [2230, 635, 1090],
        ]
      : [
          [-2730, 1420, 1420],
          [-2310, 971, 808],
          [-1930, 553, 404],
          [-1480, 351, 193],
          [-991, 286, 89],
          [-535, 198, 31],
          [-179, 68, 2],
          [99, 6, 4],
          [361, 28, 40],
          [590, 157, 96],
          [759, 387, 173],
          [821, 700, 246],
          [770, 1096, 379],
          [621, 1492, 588],
          [383, 1885, 920],
          [105, 2165, 1412],
        ]
  // Estimate intercept using the length of the return through deep
  // water. Only plan the pass here. The swimmer can escape its course.
  if (companion && p.z < -17750 && speed > 75)
    run.splice(-4, 4, [1160, 1240, 735], [1230, 1480, 1150])
  let lead = first ? 972 : 0
  if (moving) {
    for (let j = 0; j < 5; j++) {
      const x = p.x + ux * (lead + run[0][0] * direction) + side * rightX * (run[0][1] + 300)
      const z = p.z + uz * (lead + run[0][0] * direction) + side * rightZ * (run[0][1] + 300)
      lead = (transit(x, z) + (companion ? 19 : 16.2)) * speed
    }
  }
  const closest = distant ? 412 : 265 + 36 * caution - 12 * familiarity
  const sweep = first ? 1 : 0.96 + 0.16 * sin(2.567 * turn)
  const stretch = first ? 1 : 1 + 0.13 * cos(3.889 * turn)
  for (const hand of [side, -side]) {
    for (const clearance of [closest, 434, 630]) {
      const points = run.map(([along, offset, down]) => {
        const s = along * direction * stretch + lead
        const reach = hand * (clearance + offset * sweep)
        const height = level - down + 9 * sin(turn + along * 0.0034)
        return [p.x + s * ux + reach * rightX, height, p.z + s * uz + reach * rightZ]
      })
      if (open(points)) {
        points.gesture = distant ? 'skim' : companion ? 'shadow' : 'inspect'
        return points
      }
    }
  }
  // A swimmer directly under the dock can look across several overlapping
  // spans. Reserve a lane below all of them, across the viewing direction.
  const points = []
  for (let i = -16; i <= 16; i++) {
    const t = i / 16,
      s = t * 1140
    points.push([
      p.x + rightX * s + ux * 314,
      Math.min(-426, level) - 1640 * t ** 4,
      p.z + rightZ * s + uz * 314,
    ])
  }
  points.gesture = 'inspect'
  return points
}
