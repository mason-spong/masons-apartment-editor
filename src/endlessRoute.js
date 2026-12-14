// Distances increase along -Z, in inches. One source of truth for the steel,
// the walkable surface, the swim-out shelf and the animal's overhead clearance.
export const landing = 25680,
  exitZ = -(landing + 168)
export const railEnd = [8448, 4752]
export const segments = [
  [-126, railEnd[0], 0, 0, 56],
  [railEnd[0], 10368, 0, 0, 56, 44],
  [10368, 12816, 0, 0, 44],
  [12816, 13200, 0, -12, 44],
  [13200, 15264, -12, -30, 44],
  [15264, 19080, -30, -30, 44],
  [19080, 21456, -30, -54, 44],
  [21456, 23520, -54, -54, 44],
].map(([a, b, y0, y1, width, endWidth]) => ({ a, b, y0, y1, width, endWidth }))
const spans = [
  ...segments,
  { a: landing - 96, b: landing, y0: -47, y1: 0, width: 96 },
  { a: landing, b: landing + 288, y0: 0, y1: 0, width: 288 },
]
// Start and finish tangent to the straight channels on either side.
export function widthAt({ a, b, width, endWidth }, d) {
  if (endWidth === undefined) return width
  const t = Math.max(0, Math.min(1, (d - a) / (b - a)))
  return width + (endWidth - width) * t * t * (3 - 2 * t)
}

// Each rigid float follows the chord between its ends. Its bands, end caps
// and collision box all use this same centre and heading.
export function* floats(piece) {
  const { a, b, y0, y1 } = piece
  if (y0 !== 0 || y1 !== 0 || a >= landing) return
  // The flat run is continuous through the taper. A float may span a join.
  for (let d = Math.ceil(a / 240) * 240; d < b; d += 240) {
    const near = widthAt(piece, d - 53.5) / 2 - 10
    const far = widthAt(piece, d + 53.5) / 2 - 10
    for (const side of [-1, 1])
      yield { x: (side * (near + far)) / 2, z: -d, yaw: side * Math.atan2(near - far, 107) }
  }
}

export function overDeck(x, z, margin = 0) {
  // The near side of the clearance area is the widest point of the taper.
  return spans.some(
    (piece) =>
      -z >= piece.a - margin &&
      -z <= piece.b + margin &&
      Math.abs(x) <= widthAt(piece, -z - margin) / 2 + margin,
  )
}
export function walkable(body) {
  for (const piece of spans) {
    const { a, b, y0, y1, width, endWidth } = piece
    const h = (y0 + y1) / 2
    const deck = body.slab(0, -(a + b) / 2, width, b - a, a === landing ? -36 : h - 7.5, h, 0, 1)
    deck.grade = (y0 - y1) / (b - a)
    deck.run = b - a
    if (endWidth !== undefined) deck.halfWidthAt = (z) => widthAt(piece, -z) / 2 + 1
    for (const { x, z, yaw } of floats(piece)) body.slab(x, z, 13, 107, -20, -7.5, yaw)
  }
  for (const s of [-1, 1]) {
    const end = railEnd[s > 0 ? 1 : 0]
    body.slab(26 * s, (110 - end) / 2, 2, 110 + end, 0, 40)
  }
  // Leave space behind each active plane for an entire frame of sprint.
  for (const [z, n] of [
    [95, -1],
    [exitZ, 1],
  ]) {
    for (const sign of [-1, 1]) body.slab(21.5 * sign, z, 7, 9, 0, 94)
    body.slab(0, z, 50, 9, 84, 102)
    body.slab(0, z - n * 19, 50, 2, 0, 102)
  }
}
