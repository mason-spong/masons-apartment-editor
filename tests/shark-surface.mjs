import { anatomy } from '../src/abyssAnatomy.js'
let g = anatomy(),
  r
do r = g.next()
while (!r.done)
const mesh = r.value
const { position: p, tissue: t, jawWeight: w } = mesh.attributes
let key = [],
  edges = new Map()
for (let i = 0; i < p.count; i++) {
  const part = t.getX(i)
  if (part !== 0 && part !== 6 && part !== 7) continue
  key[i] = [p.getX(i), p.getY(i), p.getZ(i), w.getX(i), part === 0 ? t.getW(i) : 0]
    .map((v) => Math.round(v * 1e3))
    .join(' ')
}
for (let i = 0; i < mesh.index.count; i += 3) {
  const tri = [0, 1, 2].map((j) => mesh.index.getX(i + j))
  if (!key[tri[0]]) continue
  for (let j = 0; j < 3; j++) {
    const a = tri[j],
      b = tri[(j + 1) % 3]
    if (key[a] === key[b]) continue
    const s = [key[a], key[b]].sort().join(' | ')
    if (edges.has(s)) edges.delete(s)
    else edges.set(s, [a, b])
  }
}
let e = Array.from(edges).filter(
  ([s, [a, b]]) => p.getY(a) < -17 || Math.abs(p.getX(a)) < 35 || Math.abs(p.getZ(a)) > 20,
)
console.log(p.count, mesh.index.count / 3, edges.size, e.length, e.slice(0, 10))
import assert from 'node:assert/strict'
assert.deepEqual(e, [])
assert.equal(mesh.index.array.constructor.name, 'Uint16Array')
for (const attrib of Object.values(mesh.attributes)) assert(attrib.array.every(Number.isFinite))
const n = mesh.attributes.normal
for (let i = 0; i < n.count; i++)
  assert(Math.abs(Math.hypot(n.getX(i), n.getY(i), n.getZ(i)) - 1) < 0.0001)
console.log(
  'No unmatched edges in skin, lips, gum or palate at 0.001 inch resolution. Edge pairing includes jaw weight and gill deformation. Excludes the separate surface patches around the eyes, fin roots, enamel and pores.',
)
console.log('All attributes finite. Unit normals. Uint16 index buffer.')

// Every fin includes a trunk-bound base and a region of smoothly varying
// weights between the fixed attachment and the free blade.
const groups = new Map()
for (let i = 0; i < p.count; i++) {
  const kind = t.getX(i)
  if (![1, 2, 5].includes(kind)) continue
  const label =
    kind === 5
      ? p.getZ(i) > -500
        ? 'dorsal'
        : p.getZ(i) > -740
          ? p.getY(i) > 0
            ? 'second'
            : 'anal'
          : 'caudal'
      : kind + '-' + Math.sign(p.getX(i))
  const binding = mesh.attributes.attachment.getX(i)
  assert(binding >= 0 && binding <= 1)
  if (!groups.has(label)) groups.set(label, [0, 0, 0])
  groups.get(label)[binding === 0 ? 0 : binding === 1 ? 2 : 1]++
}
assert.equal(groups.size, 8)
for (const [label, counts] of groups)
  assert(
    counts.every((v) => v >= 5),
    label + ' ' + counts,
  )
console.log('All eight fin groups have anchored, transitional and free vertices.')
