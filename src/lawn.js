import * as T from 'three'

// Same centre lines, widths and divisions as the individual paving slabs.

export const gardenPaths = [
  [
    [
      [-726, -128],
      [-55, -108],
      [70, -108],
      [545, -108],
      [881, -245],
    ],
    42,
  ],
  [
    [
      [70, -108],
      [70, -648],
    ],
    48,
  ],
  [
    [
      [-650, -404],
      [70, -404],
      [810, -404],
    ],
    40,
  ],
]

// One texel per inch around the apartment. The field simultaneously controls
// blade placement and the dark, slightly worn seam along each paving edge.
const size = 1536,
  x0 = -640,
  z0 = -768
function margins() {
  const data = new Uint8Array(size * size).fill(255)
  function slab(x, z, width, depth, yaw = 0, falloff = 6) {
    const c = Math.cos(yaw),
      s = Math.sin(yaw)
    const w = width / 2,
      h = depth / 2
    const rx = Math.abs(c * w) + Math.abs(s * h) + falloff
    const rz = Math.abs(s * w) + Math.abs(c * h) + falloff
    for (let j = Math.max(1, Math.floor(z - z0 - rz)); j < Math.min(size - 1, z - z0 + rz); j++) {
      const b = j + z0 + 0.5 - z
      for (let i = Math.max(1, Math.floor(x - x0 - rx)); i < Math.min(size - 1, x - x0 + rx); i++) {
        const a = i + x0 + 0.5 - x
        const dx = Math.max(0, Math.abs(a * c - b * s) - w)
        const dz = Math.max(0, Math.abs(a * s + b * c) - h)
        const k = j * size + i
        data[k] = Math.min(data[k], (255 * Math.sqrt(dx * dx + dz * dz)) / falloff)
      }
    }
  }
  for (const [points, width] of gardenPaths) {
    const curve = new T.CatmullRomCurve3(points.map(([x, z]) => new T.Vector3(x, 0, z)))
    const samples = curve.getPoints(28)
    for (let i = 1; i < samples.length; i++) {
      const a = samples[i - 1],
        b = samples[i]
      slab(
        (a.x + b.x) / 2,
        (a.z + b.z) / 2,
        width,
        a.distanceTo(b) + 4,
        Math.atan2(b.x - a.x, b.z - a.z),
      )
    }
  }
  slab(-55, -70, 48, 62)
  slab(-28, 475, 64, 178)
  slab(120, 560, 1600, 62)
  slab(120, 670, 1600, 9)
  for (const [x, z, yaw, w, d] of [
    [70, -815, 0, 1188, 348],
    [-871, -342, 1.5708, 1192, 343],
  ]) {
    slab(x, z, w, d, yaw, 22)
    slab(x + Math.sin(yaw) * (d / 2 + 24), z + Math.cos(yaw) * (d / 2 + 24), 80, 48, yaw)
  }
  // Leave the border plantings a softer skirt of slightly taller turf.
  slab(140, 378, 184, 20, 0, 19)
  slab(279, 358, 74, 16, 0, 16)
  slab(430, 264, 32, 84, 0, 17)
  slab(193, -52, 348, 16, 0, 18)
  slab(211, -442, 286, 28, 0, 20)
  // The shaded area at the trunk continues beyond the root flare.
  for (const [x, z] of [
    [174, -284],
    [-292, -221],
    [518, -293],
    [534, 343],
    [48, 499],
    [427, 612],
  ]) {
    slab(x, z, 9, 9, 0, 26)
  }
  return data
}

export function* lawnSurface({ put, box, ground, onLoad }) {
  const distances = margins()
  const edge = new T.DataTexture(distances, size, size, T.RedFormat)
  edge.generateMipmaps = true
  edge.minFilter = T.LinearMipmapLinearFilter
  edge.magFilter = T.LinearFilter
  edge.needsUpdate = true

  // lawn.webp is the 2K diffuse map of Grass Ground by Charlotte Baglioni,
  // https://polyhaven.com/a/grass_ground, resized to 1536² in WebP. CC0 1.0
  // https://creativecommons.org/publicdomain/zero/1.0/
  // A green base keeps a slow or failed texture request from leaving black turf.
  const map = new T.Texture()
  if (typeof Image !== 'undefined') {
    const base = document.createElement('canvas')
    base.width = base.height = 1
    const brush = base.getContext('2d')
    brush.fillStyle = '#70754c'
    brush.fillRect(0, 0, 1, 1)
    map.image = base
    map.needsUpdate = true
    new T.ImageLoader().load(new URL('./lawn.webp', import.meta.url).href, (image) => {
      map.image = image
      map.needsUpdate = true
      onLoad?.()
    })
  }
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.anisotropy = 8
  map.colorSpace = T.SRGBColorSpace
  const grass = new T.MeshStandardMaterial({ roughness: 1, map })
  function tintFromGround(shader) {
    shader.uniforms.turfMargin = { value: edge }
    // Retain the scan's fine texture as well as the dry patches. Rotate the
    // larger sample so that matching details do not repeat in rows.
    shader.fragmentShader =
      'uniform sampler2D turfMargin;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
      vec2 site = (vMapUv - 0.5) * vec2(7200., -6100.);
      float border = texture2D(turfMargin,(site - vec2(${x0}., ${z0}.)) / ${size}.).r;
      vec3 closeUp = texture2D(map,site / 119.).rgb;
      vec3 broad = texture2D(map,mat2(.8,.6,-.6,.8) * site / 393.).rgb;
      vec3 turf = mix(closeUp,broad,.37) * vec3(.88,1.77,.79);
      float wear = 1. - smoothstep(.0,.91,border);
      turf *= mix(vec3(1.),vec3(.66,.42,.54),wear);
      diffuseColor.rgb *= turf;
    `,
      )
  }
  grass.onBeforeCompile = tintFromGround
  box(0, ground - 6, 0, 7200, 12, 6100, 0xffffff, grass)

  // Just the lawns visible close to the windows need actual blades. Merge
  // small fans of tapered leaves into one draw and light them like the turf.
  let seed = 81538
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const position = [],
    uv = [],
    colors = [],
    normals = []
  function* patch(left, top, right, bottom) {
    for (let j = top; j < bottom; j++) {
      if (j % 64 === 0) yield
      for (let i = left; i < right; i++) {
        const d = distances[(j - z0) * size + i - x0] / 255
        const edge = 1 - d
        if (d < 0.09 || random() > 0.033 + 0.94 * edge ** 2) continue
        const x = i + random(),
          z = j + random()
        const scale = (0.63 + random() * 0.84) * (1 + 0.67 * edge)
        const count = 3 + Math.floor(3 * random() + 3 * edge)
        const phase = random() * Math.PI * 2
        for (let k = 0; k < count; k++) {
          const yaw = phase + k * 2.4 + random() * 0.48
          const a = Math.sin(yaw),
            b = Math.cos(yaw)
          const w = 0.044 + random() * 0.058,
            lean = scale * (0.18 + random() * 0.69)
          const u = x + 0.35 * b,
            v = z - 0.35 * a
          const h = scale * (0.53 + random() * 0.85)
          position.push(
            u - a * w,
            -0.04,
            v - b * w,
            u + a * w,
            -0.04,
            v + b * w,
            u + b * lean,
            h,
            v - a * lean,
          )
          normals.push(0, 1, 0, 0, 1, 0, 0, 1, 0)
          // Reuse the ground shader, including its worn edges. Project each
          // triangle onto the turf at its root, allowing some texture at the tip.
          for (let m = position.length - 9; m < position.length; m += 3)
            uv.push(0.5 + position[m] / 7200, 0.5 - position[m + 2] / 6100)
          const root = 0.7 + random() * 0.23
          const light = 1.07 + random() * 0.81
          colors.push(root, root, root, root, root, root, light * 1.1, light, light * 0.92)
        }
      }
    }
  }
  yield* patch(-160, -448, 416, -52)
  yield* patch(5, 380, 420, 665)
  yield* patch(233, 354, 411, 380)
  yield* patch(405, 224, 593, 354)
  const blades = new T.BufferGeometry()
  for (const [key, array] of [
    ['position', position],
    ['color', colors],
    ['normal', normals],
  ])
    blades.setAttribute(key, new T.Float32BufferAttribute(array, 3))
  blades.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  const tips = new T.MeshStandardMaterial({
    map,
    side: T.DoubleSide,
    vertexColors: true,
  })
  tips.onBeforeCompile = (shader) => {
    tintFromGround(shader)
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\n normal *= faceDirection;',
    )
  }
  put(blades, 0, ground, 0, 1, 1, 1, 0xffffff, tips)
  return { grass, materials: [grass, tips] }
}
