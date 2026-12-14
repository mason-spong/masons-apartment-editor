// Limestone head of a bearded man, Cyprus, early 6th century BCE.
// The Metropolitan Museum of Art, The Cesnola Collection, 74.51.2857.
// https://www.metmuseum.org/art/collection/search/242408
// Public domain (CC0) under https://www.metmuseum.org/policies/image-resources
// Remeshed, reduced, mounted on a new socle and shaded with baked occlusion.
import { BufferAttribute, BufferGeometry, Mesh } from 'three'
import packed from './marble-data.js'

function decodeHead() {
  const bytes = Uint8Array.from(atob(packed), (c) => c.charCodeAt(0))
  const data = new DataView(bytes.buffer)
  const count = data.getUint16(0, true)
  const index = new Uint16Array(data.getUint16(2, true) * 3)
  const position = new Float32Array(count * 3)
  const normal = new Float32Array(count * 3)
  const color = new Uint8Array(count * 3)
  const uv = new Float32Array(count * 2)

  // 10 bytes per vertex. Fixed-point positions, signed normals, and occlusion.
  let offset = 4
  for (let i = 0; i < count; i++, offset += 10) {
    const k = 3 * i
    position[k] = data.getInt16(offset, true) / 32768
    position[k + 1] = data.getUint16(offset + 2, true) / 32768
    position[k + 2] = data.getInt16(offset + 4, true) / 32768
    for (let j = 0; j < 3; j++) normal[k + j] = data.getInt8(offset + 6 + j) / 127
    color.fill(bytes[offset + 9], k, k + 3)
    uv[2 * i] = position[k] + 0.5
    uv[2 * i + 1] = position[k + 1]
  }

  // Faces sorted by first vertex. Each delta occupies one or two bytes.
  function delta() {
    const first = bytes[offset++]
    return first < 128 ? first : (first & 127) + 128 * bytes[offset++]
  }
  let start = 0
  for (let i = 0; i < index.length; i += 3) {
    start += delta()
    index[i] = start
    index[i + 1] = start + delta()
    index[i + 2] = start + delta()
  }
  const geometry = new BufferGeometry()
  geometry.setIndex(new BufferAttribute(index, 1))
  geometry.setAttribute('position', new BufferAttribute(position, 3))
  geometry.setAttribute('normal', new BufferAttribute(normal, 3))
  geometry.setAttribute('color', new BufferAttribute(color, 3, true))
  geometry.setAttribute('uv', new BufferAttribute(uv, 2))
  geometry.normalizeNormals()
  return geometry
}

let head

// Unit height with the foot at the origin. Enable vertexColors for baked shade.
export function marble(material) {
  head ??= decodeHead()
  return new Mesh(head, material)
}
