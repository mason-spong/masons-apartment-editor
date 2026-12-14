import * as T from 'three'
import { press } from './alterationsPrint.js'
import { cabinet, workstation, ledgerStack, clericalChair } from './alterationsFurniture.js'
import { cuttings } from './alterationsTable.js'
import { cord, drape, fern, tailor, finishDetails } from './alterationsShapes.js'

const walnut = 0x6c4131,
  brass = 0xb29065,
  thread = 0x92231f,
  iron = 0x302723,
  linen = 0xe0cca4
const pi = Math.PI,
  both = [-1, 1]
const glass = new T.ShaderMaterial({
  transparent: true,
  side: T.DoubleSide,
  depthWrite: false,
  forceSinglePass: true,
  vertexShader: `
    varying vec3 wp,n;
    varying vec2 q;
    void main(){
      wp=(modelMatrix*vec4(position,1.)).xyz;
      n=normalize(mat3(modelMatrix)*normal);
      q=uv;
      gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
    }`,
  fragmentShader: `
    varying vec3 wp,n;
    varying vec2 q;
    void main(){
      vec3 v=normalize(cameraPosition-wp);
      vec2 p=vec2(wp.x+wp.z,wp.y);
      float flute=p.x*5.+.038*sin(p.y*.74);
      float alive=1.-smoothstep(1.,4.,fwidth(flute));
      vec3 face=normalize(n+vec3(n.z,0.,-n.x)*.37*sin(flute)*alive);
      vec3 bounce=reflect(-v,face);
      float fine=fract(sin(dot(floor(p*7.),vec2(12.98,78.233)))*9428.146);
      float glint=pow(abs(sin(flute)),6.)*alive;
      float window=exp(-pow(abs(bounce.y-.19+.08*bounce.x)*6.,2.));
      float fres=pow(1.-abs(dot(v,face)),3.);
      vec2 uv=abs(q-.5);
      float edge=(1.-.61*smoothstep(.413,.5,max(uv.x,uv.y)))*(.81+.19*cos(wp.x*.1+wp.z*.1));
      vec3 col=vec3(.097,.068,.038)+vec3(1.,.81,.54)*(.17*window+.056*glint+fine*.036+.09*fres);
      // The long twin-tube pendant is visible behind the viewer in
      // the cutting room glass. The ribs spread it into vertical streaks.
      if(abs(wp.z+55.)<1. && abs(wp.x+748.)<69. && cameraPosition.z>wp.z){
        vec3 lamp=vec3(-792.,83.,80.);
        vec3 delta=wp-lamp+bounce*(lamp.z-wp.z)/max(bounce.z,.07);
        float strip=exp(-.18*pow(max(abs(delta.y)-1.8,0.),2.)-.0011*pow(max(abs(delta.x)-23.,0.),2.));
        float halo=exp(-dot(delta.xy*vec2(.018,.061),delta.xy*vec2(.018,.061)));
        col+=vec3(1.,.72,.38)*(.32*strip+.17*halo)*(.5+glint*.75);
      }
      gl_FragColor=vec4(col*edge,.72+.15*glint+.10*fres);
      #include <colorspace_fragment>
    }`,
})
const plane = new T.PlaneGeometry()
export function partition(api, x, z, w, h = 86, yaw = 0, low = 32, panel = walnut) {
  const { group, box, slab, shade } = api
  const c = Math.cos(yaw),
    s = Math.sin(yaw)
  const p = (u, v, b) => [x + u * c + b * s, v, z + b * c - u * s]
  const frame = (u, v, b, a, l, d, color = walnut, id = 23) =>
    box(...p(u, v, b), a, l, d, color, id, 0, yaw)
  slab(x, z, w, 4, 0, h, yaw)
  if (h >= api.h - 5) api.reserve?.(x, z, yaw ? 4 : w, yaw ? w : 4)
  shade(x, 0.039, z, w * 1.6, 26, 0.6, 0, yaw)
  frame(0, low / 2, 0, w, low, 3.38, panel, panel === walnut ? 23 : 22)
  frame(0, 2.43, 0, w, 4.86, 4, iron)
  frame(0, low, 0, w, 1.6, 4.2)
  frame(0, h - 1.2, 0, w, 2.4, 4.32)
  const count = Math.max(1, Math.round(w / 38))
  for (let j = 0; j <= count; j++) {
    frame(-w / 2 + 0.95 + (j * (w - 1.9)) / count, h / 2, 0, 1.87, h, 3.95)
  }
  // Projecting stop moulding and sill around each run of reeded panes.
  // Leave small glints of bare oak beneath the dark stained surround.
  for (const side of both) {
    frame(0, low + 0.81, side * 1.12, w - 0.44, 0.64, 1.29, 0x8b5635)
    frame(0, h - 2.44, side * 0.62, w - 1, 0.86, 0.99, 0x432a20)
    frame(0, low - 0.06, side * 2.23, w + 0.47, 1.07, 0.79, 0x59362a)
  }
  for (let j = 1; j < count; j++) {
    const a = -w / 2 + 0.95 + (j * (w - 1.9)) / count
    frame(a, (h + low - 1.64) / 2, 0, 2.59, h - low - 2.63, 1.19, 0x583227)
  }
  const pane = new T.Mesh(plane, glass)
  pane.position.set(x, (low + h - 1.8) / 2, z)
  pane.scale.set(w - 2, h - low - 2, 1)
  pane.rotation.y = yaw
  group.add(pane)
}
function spool(api, x, y, z, color = thread, r = 1) {
  const { cyl, shade } = api
  shade(x, y + 0.028, z, 6 * r, 5 * r, 0.69)
  cyl(x, y + 1.88 * r, z, 2.26 * r, 3.3 * r, color, 22)
  for (const t of [0.19, 3.74]) cyl(x, y + t * r, z, 2.94 * r, 0.33 * r, 0xbb9365, 23)
  cyl(x, y + 3.95 * r, z, 1.34 * r, 0.28 * r, 0xceaf7d, 23)
  cyl(x, y + 4.1 * r, z, 0.66 * r, 0.035 * r, iron)
}
function dressTable(api, x, z) {
  const { block, shade, box, fitting, rod, put, h } = api
  block(x, z, 77, 36)
  fitting('bevel', x, 33, z, 76, 2.08, 36, 0x916247, 23)
  for (const s of both) {
    box(x, 30.16, z + s * 14, 66, 5.4, 1.58, walnut, 23)
    box(x + s * 32, 30.16, z, 1.54, 5.4, 28, walnut, 23)
    for (const t of both) {
      fitting('bevel', x + s * 32, 16, z + t * 14, 3.24, 32, 3.24, walnut, 23)
      shade(x + s * 32, 0.05, z + t * 14, 14, 13, 0.69)
    }
  }
  shade(x, 0.042, z, 109, 66, 0.58)
  cuttings(api, x, z, spool)
  api.reserve(x, z, 48, 12)
  const y = h - 21
  for (const s of both) {
    rod([x + s * 17, h, z], [x + s * 17, y, z], 0.22, iron, 6)
    api.cyl(x + s * 17, h - 0.6, z, 4, 1.2, iron, 6)
    rod([x + s * 17, y + 3, z], [x + s * 17, y, z + s * 4], 0.21, iron, 6)
    rod([x + s * 17, y + 3, z], [x + s * 17, y, z - s * 4], 0.21, iron, 6)
    box(x + s * 24, y - 2.35, z, 0.86, 4.4, 11.63, 0x897860, 6)
    box(x, y - 2.14, z + s * 5.61, 48, 4.32, 0.6, 0x897860, 6, s * 0.24)
    put('barrel', x, y - 3.3, z + s * 2.48, 1.69, 47, 1.69, 0xffefc6, 12, 0, 0, pi / 2)
  }
  box(x, y - 0.76, z, 48, 1.5, 10.44, 0xae9471, 6)
  box(x, y - 1.56, z, 47.71, 0.31, 10.2, 0xffdeb2, 11)
  for (const s of both)
    for (const t of both) {
      put(
        'barrel',
        x + t * 22.93,
        y - 3.3,
        z + s * 2.48,
        2.31,
        1.02,
        2.31,
        0x483626,
        6,
        0,
        0,
        pi / 2,
      )
      for (let j = 0; j < 6; j++)
        box(
          x + t * (21 - j * 0.96),
          y - 2.07,
          z + s * 5.98,
          0.45,
          1.84,
          0.14,
          0x2c2825,
          6,
          s * 0.24,
        )
    }
  for (let j = 0; j < 2; j++) {
    const a = x - 9 + j * 8
    cord(
      api,
      [
        [a - 2, y - 5, z - 6.01],
        [a - 3, y - 1, z - 6.57],
        [a - 3, y + 0.76, z - 4.1],
        [a - 3, y + 0.67, z + 4.91],
        [a - 3, y - 0.23, z + 6.44],
        [a - 3, y - 14, z + 7.8],
        [a + 4, y - 22 + j * 4, z + 8.91],
        [a + 11, y - 14, z + 7.08],
        [a + 10, y - 0.63, z + 6.16],
        [a + 9, y + 0.55, z + 4.38],
        [a + 9, y + 0.31, z - 4],
        [a + 9, y - 3, z - 5.1],
      ],
      0.113,
      thread,
      22,
      56,
    )
  }
}
function notions(api, x, z) {
  const { solid, box, shade, fitting } = api
  solid(x, 33, z - 6.86, 73, 66, 1.81, walnut, 23)
  for (const s of both) solid(x + s * 36, 33, z, 1.6, 66, 15, walnut, 23)
  for (let row = 0; row < 4; row++) {
    const y = 17 + row * 12.2
    solid(x, y, z, 72, 1.12, 15, 0x79533b, 23)
    if (row % 2 === 0)
      for (let k = 0; k < 4; k++)
        fitting(
          'cushion',
          x + 22 + 0.87 * Math.sin(3.13 * k + 1.4 * row),
          y + 1.4 + k * 1.48,
          z + 1 + 0.41 * k,
          18.96,
          1.53,
          12,
          [0xc0a585, 0xba9c73, 0x937f67, 0xe2c491][k],
          22,
        )
    for (let j = 0; j < (row % 2 ? 7 : 5); j++)
      spool(
        api,
        x - 29 + j * 7.8,
        y + 0.59,
        z + 0.83,
        [thread, iron, 0xa86b3e, 0xc7b089, 0x78755c][(j + row) % 5],
        1.14 + 0.53 * Math.abs(Math.cos(j * 2)),
      )
  }
  // The oldest bolts have been unpinned and left on the top shelf.
  const wool = [0x856848, 0xb8a587, 0xaf8e69, 0xe5ccab]
  for (let i = 0; i < 4; i++) {
    const a = x + 9.13 + 0.87 * Math.sin(i * 7.38),
      b = z + 1 - 0.39 * i
    const l = 66.86 + i * 1.72
    fitting('cushion', a, l, b, 24.62, 1.82, 12.31, wool[i], 22, 0, 0.064 * Math.sin(i * 1.46))
    fitting(
      'cushion',
      a,
      l,
      b + 5.99,
      23.76,
      0.21,
      0.7,
      0x694f34,
      22,
      0,
      0.064 * Math.sin(i * 1.46),
    )
  }
  for (let j = 0; j < 3; j++) {
    const a = x - 31 + j * 8.26
    spool(api, a, 65.98, z + 0.98, [iron, thread, 0xa67335][j], j === 1 ? 2.13 : 1.66)
  }
  box(x, 65.4, z, 72, 1.15, 15, walnut, 23)
  shade(x, 0.05, z, 114, 41, 0.71)
}
function lines(api, x, z, bays = 3) {
  const { block, put, cyl, shade } = api
  for (let j = 0; j < bays; j++) {
    const a = x + j * 54
    for (let k = 0; k < 3; k++) {
      const b = z - 40 * k
      cyl(a, 0.77, b, 12, 1.52, iron, 6)
      put('cone', a, 2.08, b, 11, 1.14, 11, brass, 6)
      cyl(a, 20.1, b, 1.84, 36.42, brass, 6)
      cyl(a, 36.2, b, 3.2, 1.82, brass, 6)
      put('orb', a, 39, b, 4.27, 4.27, 4.27, brass, 6)
      shade(a, 0.053, b, 22, 26, 0.63)
      block(a, b, 10, 10)
      if (k)
        cord(
          api,
          [
            [a, 36, b + 1.3],
            [a, 30, b + 20],
            [a, 36, b + 38.7],
          ],
          0.84,
          thread,
          22,
          24,
        )
    }
  }
}
function service(api, x, z, w, h = 90) {
  const { box, solid, shade } = api
  if (h >= api.h - 5) api.reserve(x, z + 8, w, 3)
  solid(x, 18, z, w, 36, 29, walnut, 23)
  box(x, 37, z, w + 2, 2, 32, 0xc69968, 23)
  shade(x, 0.049, z, w + 28, 69, 0.53)
  for (let j = 0; j <= 4; j++)
    box(x + (j / 4 - 0.5) * (w - 3), 18, z + 14.63, 1.71, 34, 0.65, 0x4b3327, 23)
  for (let j = 0; j <= 3; j++) {
    const a = x + (j / 3 - 0.5) * (w - 3)
    box(a, (38 + h) / 2, z + 8, 2, h - 38, 2, walnut, 23)
    if (j < 3) {
      const pane = new T.Mesh(plane, glass)
      pane.position.set(a + (w - 3) / 6, (h + 46) / 2, z + 8)
      pane.scale.set((w - 3) / 3 - 1.5, h - 46, 1)
      api.group.add(pane)
      box(a + (w - 3) / 6, 46, z + 8, (w - 3) / 3, 1, 2, brass, 6)
      box(a + (w - 3) / 6, h - 2, z + 8, (w - 3) / 3, 4, 3, walnut, 23)
    }
  }
  ledgerStack(api, x - w * 0.28, 38, z + 1, 2, 2)
  spool(api, x + w * 0.31, 38, z + 11)
}
// Survey the plan before setting out the suspended ceiling. Reserve each
// occupied area once in local inches. A light can move one or two whole
// tile pitches to clear a new full-height wall, never through a divider.
export function surveyCeiling(api) {
  const spans = []
  const reserve = (x, z, w, d) => spans.push({ x, z, w, d })
  const clear = (x, z, w, d) =>
    Math.abs(x) + w / 2 < 351 &&
    Math.abs(z) + d / 2 < 351 &&
    !spans.some(
      (rect) =>
        Math.abs(x - rect.x) < (rect.w + w) / 2 + 2 && Math.abs(z - rect.z) < (rect.d + d) / 2 + 2,
    )
  function solid(x, y, z, w, l, d, ...rest) {
    if (y + l / 2 > api.h - 5 && l > 10) reserve(x, z, w, d)
    return api.solid(x, y, z, w, l, d, ...rest)
  }
  return { ...api, reserve, clear, solid }
}
export function ceiling(api, id) {
  const { h, box, clear, reserve } = api
  const search = [
    [0, 0],
    [24, 0],
    [-24, 0],
    [0, 24],
    [0, -24],
    [0, 48],
    [0, -48],
    [48, 0],
    [-48, 0],
    [24, 24],
    [-24, 24],
    [24, -24],
    [-24, -24],
  ]
  for (const s of both) {
    const u = 300 * s,
      v = 228 * s
    const offset = search.find(([dx, dz]) => clear(u + dx, v + dz, 24, 24))
    if (!offset) continue
    const a = u + offset[0],
      b = v + offset[1]
    reserve(a, b, 24, 24)
    box(a, h - 0.75, b, 22.98, 1.2, 22.98, 0x8a816d, 6)
    for (let i = 0; i < 10; i++) box(a, h - 1.42, b - 9 + 2 * i, 20, 0.44, 1.08, 0x352c21)
  }
  for (let i = -2; i <= 2; i++)
    for (let j = -2; j <= 2; j++) {
      if (
        (id === 2 && i === 0 && j === 0) ||
        (id === 1 && i === 0 && j >= 0) ||
        ((i * 7 + j * 3 + id * 5) % 13 === 0 && id !== 8)
      )
        continue
      if (id === 1 && i === -1 && j >= -1 && j <= 1) continue
      if (id === 8 && (i === -2 || (i === -1 && j === 0) || (i === 2 && j === 2))) continue
      const u = (id === 8 ? -1 : 1) * (i * 144 + (i === 2 ? -12 : 12)),
        v = (id === 8 ? -1 : 1) * j * 144
      const offset = search.find(([dx, dz]) => clear(u + dx, v + dz, 24, 48))
      if (!offset) continue
      const x = u + offset[0],
        z = v + offset[1]
      reserve(x, z, 24, 48)
      const c =
        id === 8
          ? i === 2
            ? 0xc2e2ff
            : i === 0
              ? j % 2
                ? j === 1
                  ? 0xdfae6b
                  : 0x827552
                : j === 0
                  ? 0xffcc77
                  : 0xffedc5
              : (i + j) % 2
                ? 0xffddb1
                : 0x89775c
          : id === 1 || id === 2
            ? 0xffebbc
            : (j === 1 && i === 1) || (i === -1 && j === -1)
              ? 0xd5edf9
              : (i + j) % 2 === 0
                ? 0xf6e6c3
                : 0xfff7df
      box(x, h - 0.56, z, 23.82, 1.11, 47.82, 0x7d715c, 6)
      box(x, h - 1.18, z, 22.44, 0.28, 46.36, c, 11)
      box(x, h - 1.34, z, 22.56, 0.27, 0.55, 0xb4a787)
      // Good ballasts alternate with tired tubes. A pool of reflected
      // light catches the carpet beneath each working pair.
      if (id === 8 && i === 0 && !(j % 2))
        api.light(
          x,
          39,
          z - (j === 2 ? 46 : 0),
          j === 0 ? 0xffce83 : 0xffe3b0,
          109,
          j === 2 ? 0.93 : 1.56,
          42,
          31,
        )
    }
  // Unmatched replacement tiles, aged independently of the surrounding grid.
  for (let j = 0; j < (id === 8 ? 24 : 9); j++) {
    const x = (((id * 3 + j * 11) % 28) - 14) * 24 + 12,
      z = (((j * 13 + id) % 28) - 14) * 24 + 12
    if (clear(x, z, 23, 23))
      box(x, h - 0.063, z, 23.62, 0.12, 23.67, j % 2 ? 0xcabe9d : 0x998c6c, 3)
  }
}
function slack(api, x, z) {
  const { box, h, put, rod } = api
  api.reserve(x, z, 24, 48)
  box(x, h - 0.68, z, 24, 1.11, 48, 0x1b1a18)
  for (const t of both) box(x + t * 12, h - 1.4, z, 0.46, 1.37, 48, brass, 6)
  // The dislodged panel is hinged at the back of the opening. Its front
  // edge clears the two conductors and the loose emergency fixture.
  const angle = 0.82
  box(
    x,
    h - 1.53 - 15 * Math.sin(angle),
    z - 23.45 + 15 * Math.cos(angle),
    22,
    0.79,
    30,
    0xb7a982,
    3,
    angle,
  )
  rod([x - 11.96, h - 1.53, z - 23.45], [x + 11.96, h - 1.53, z - 23.45], 0.47, brass, 6)
  for (const t of both) box(x + t * 8.94, h - 1.59, z - 23.45, 2.74, 1.48, 1.72, iron, 6)
  for (let i = 0; i < 3; i++) {
    const a = x - 9 + i * 5
    cord(
      api,
      [
        [a, h - 1, z + 18],
        [a - 3, h - 19, z + 16],
        [x + 1, h - 23 - i * 5, z + 11],
        [x + 7, h - 21 - i * 5, z + 4],
        [x + 9, h - 1.19, z - 1.81],
      ],
      0.28,
      i % 2 ? thread : iron,
      0,
      54,
    )
  }
  for (const [a, b] of [
    [-9, 18],
    [-4, 18],
    [1, 18],
    [9, -1.81],
    [-8, 7],
    [8, 6],
  ]) {
    api.cyl(x + a, h - 1.32, z + b, 1.47, 0.54, 0x685843, 6)
    api.cyl(x + a, h - 1.59, z + b, 0.94, 0.56, iron, 6)
  }
  const anchor = [x - 12.7, h - 29.6, z + 3]
  const mount = [x - 6.89, h - 23.7, z + 3]
  cord(
    api,
    [[x - 8, h - 0.86, z + 7], [x - 8, h - 9, z + 5], [x - 7.25, h - 18, z + 4.82], mount],
    0.24,
    iron,
    0,
    22,
  )
  cord(
    api,
    [[x + 8, h - 0.9, z + 6], [x + 8, h - 23, z + 9], [x - 1, h - 39, z + 11], anchor],
    0.22,
    thread,
    0,
    38,
  )
  api.cyl(...mount, 0.81, 1.28, brass, 6)
  put('bead', ...anchor, 1.12, 1.14, 1.24, iron)
  box(x - 9, h - 26, z + 3, 11, 2, 4, brass, 6, 0, 0, 0.79)
  // Frosted diffuser with a guard across both ends.
  box(x - 8.22, h - 26.78, z + 3, 10, 1.14, 3, 0xffce95, 12, 0, 0, 0.79)
  for (const side of both) {
    box(
      x - 8.5 + side * 3.49,
      h - 26.5 + side * 3.54,
      z + 3,
      0.64,
      3.07,
      4.07,
      0x615445,
      6,
      0,
      0,
      0.79,
    )
    box(x - 8.39, h - 26.6, z + 3 + side * 1.83, 9.54, 1.42, 0.41, 0x6c5b46, 6, 0, 0, 0.79)
    box(x - 8.12, h - 26.88, z + 3 + side * 0.79, 9.31, 0.46, 0.18, 0xffe0a4, 12, 0, 0, 0.79)
  }
  api.light(x - 9, h - 29, z + 4, 0xffd79d, 74, 0.29)
  for (let j = 0; j < 10; j++) {
    const a = x + 22 * Math.cos(j * 7.8),
      b = z + 35 * Math.sin(j * 4.1),
      r = j * 0.66
    box(a, 0.045 + j * 0.006, b, 8.45, 0.065, 10.92, linen, 0, 0, r)
    press(api).print('form' + (j % 3), a, 0.09 + j * 0.006, b, 8.45, 10.92, r, 0xc2ad86, true)
  }
}
function clerestory(api, x, z, w, cool = true) {
  const { box, light } = api
  const s = Math.sign(x)
  box(x, 56, z, 6.1, 76, w, 0x452c20, 23)
  box(x - 3.12 * s, 56, z, 0.46, 71, w - 4, cool ? 0x94bed0 : 0xf2c885, 12)
  for (let j = -1; j <= 1; j++) box(x - 3.63 * s, 56, z + (j * w) / 4, 1, 72, 1.2, walnut, 23)
  const count = Math.floor((w - 4) / 3.2)
  for (let j = 0; j < count; j++) {
    const at = z + (w - 4) * ((j + 0.5) / count - 0.5)
    const tilt = s * (cool ? 0.2 + 0.11 * Math.sin(j * 0.63 + z) : 0.68 + 0.057 * Math.sin(j * 11))
    box(x - 5.43 * s, 56, at, 3.51, 71, 0.44, cool ? 0x8c9fab : 0xe9cba4, 22, 0, tilt)
    box(x - 5.43 * s, 21.21, at, 3.54, 1.15, 0.48, cool ? 0x7c8f91 : 0xb9a789, 22, 0, tilt)
  }
  for (const v of [19, 93]) box(x - 4.47 * s, v, z, 4.13, 3.4, w, walnut, 23)
  light(x - 14 * s, 58, z, cool ? 0x92d5ff : 0xf6c280, 233, cool ? 0.93 : 1.36, 7, w * 0.89)
}
// Open the main claims aisle toward the shared aperture with room 3.
// The office furniture faces down +Z. The room shell never rotates.
// Keep its utility sources, collision shapes and print in the same frame.
function southFacing(api) {
  const turn = new T.Matrix4().makeRotationY(pi)
  const point = ([x, y, z]) => [-x, y, -z]
  const at =
    (fn) =>
    (x, y, z, ...rest) =>
      fn(-x, y, -z, ...rest)
  const ground =
    (fn) =>
    (x, z, ...rest) =>
      fn(-x, -z, ...rest)
  const object =
    (fn) =>
    (name, x, y, z, w, h, d, color, id, rx, ry = 0, rz) =>
      fn(name, -x, y, -z, w, h, d, color, id, rx, ry + pi, rz)
  return {
    ...api,
    group: {
      add: (mesh) => {
        mesh.applyMatrix4(turn)
        api.group.add(mesh)
      },
    },
    box: (x, y, z, w, h, d, c, id, rx, ry = 0, rz) =>
      api.box(-x, y, -z, w, h, d, c, id, rx, rx || rz ? ry + pi : ry, rz),
    solid: at(api.solid),
    cyl: at(api.cyl),
    ball: at(api.ball),
    light: at(api.light),
    shade: (x, y, z, w, d, strength, style = 0, yaw = 0) =>
      api.shade(-x, y, -z, w, d, strength, style, yaw + pi),
    put: object(api.put),
    fitting: object(api.fitting),
    rod: (a, b, ...rest) => api.rod(point(a), point(b), ...rest),
    slab: ground(api.slab),
    reserve: ground(api.reserve),
    block: ground(api.block),
  }
}
export function alterations(api, id) {
  if (id === 8) api = southFacing(api)
  if (id === 1) {
    // Contacts follow the original quarry tile, which sits above the carpet.
    const floorShade = api.shade
    api = {
      ...api,
      shade: (x, y, z, ...rest) =>
        floorShade(
          x,
          y < 0.19 && x > -206 && x < 114 && z > -322 && z < 230 ? y + 0.19 : y,
          z,
          ...rest,
        ),
    }
  }
  const { box, solid, wall, shade, clockFace, h, light } = api
  const { print } = press(api)
  const post = (x, z, w = 16) => {
    solid(x, h / 2, z, w, h, w, walnut, 23)
    box(x, 2.7, z, w + 1, 5.4, w + 1, iron)
    shade(x, 0.07, z, w * 2.6, w * 2.6, 0.67)
  }
  for (const x of [-303, 292]) {
    box(x, 13, -353.58, 3.3, 4.5, 0.51, linen)
    for (const y of [12, 14]) {
      for (const a of [-0.38, 0.38]) box(x + a, y, -353.24, 0.18, 0.53, 0.19, iron)
      api.ball(x, y - 0.46, -353.2, 0.29, 0.29, 0.18, iron)
    }
  }
  // Each plan has a different silhouette. A fitting salon, the workshop,
  // service cubicle, empty cubicles and return shelves lead to the hotel.
  if (id === 0) {
    // A dead end seen through layers of open changing curtains.
    for (let j = -1; j <= 1; j++) {
      const z = j * 174
      drape(api, -207, z, 116, h, 0x925746, pi / 2)
      partition(api, -114, z - 65, 198, 91)
      tailor(api, -102, z + 17, 0.95, j === 0, j ? 1 : 1.43, j + 2, j === 0)
      if (j === 0) for (const s of both) tailor(api, -131, s * 27, 0.86, false, 0.92, s + 3)
      clerestory(api, -350, z, 119, false)
    }
    wall(176, -179, 11, 270)
    wall(182, 171, 98, 11)
    notions(api, 124, -344)
    drape(api, 141, 219, 92, h, 0xceac81, pi / 2)
    slack(api, -50, -283)
  }
  if (id === 1) {
    // A pocket of stone floor surrounds the cutting table. The service
    // corridor continues around its corner, visible behind the wired glass.
    box(-46, 0.095, -46, 320, 0.19, 552, 0xac987d, 5)
    wall(-170, 12, 8, 300, 0xa87146)
    wall(-66, -142, 203, 8, 0xba834a)
    partition(api, -28, -55, 137, 104)
    box(-28, 106, -55, 137, 4, 4, walnut, 23)
    fittingWing(api)
    dressTable(api, -72, 80)
    notions(api, -129, -34)
    // One size at the workbench. The smaller pair have been rolled away
    // from the yarn shelves. Keep the tall red loop clear of the door.
    tailor(api, -123, 67, 1.41, false, 1.12, 0)
    tailor(api, -85, -23, 0.98, false, 0.99, 2)
    tailor(api, -67, -8, -0.64, false, 0.9, 1, true)
    tailor(api, 5, 18, -0.51, false, 1.1, 3, true)
    tailor(api, -16, -10, 0.95, false, 1, 4, true)
    tailor(api, -58, -116, -0.03, true, 1, 5)
    drape(api, 75, 78, 79, h, 0xc5a47c, pi / 2)
    drape(api, 164, 221, 149, h, 0x94564c)
    wall(-14, 216, 162, 11)
    wall(-210, 208, 76, 11)
    wall(-241, 81, 11, 251)
    wall(-189, -236, 276, 9)
    wall(291, -230, 9, 188)
    light(-129, 73, -19, 0xffcd92, 98, 0.51)
    light(-79, 77, 71, 0xffc688, 96, 0.62, 41, 13)
    light(-3, 82, 19, 0xffc289, 104, 0.58)
  }
  if (id === 2) {
    wall(-137, -58, 102, 6)
    wall(0, -314, 116, 8)
    for (const [j, [x, z, a]] of [
      [-168, -36, 1.36],
      [-139, -16, 1.22],
      [-114, 19, 1.63],
      [-92, 55, 2.09],
    ].entries())
      tailor(api, x, z, a, j === 3, 1 - j * 0.018, j)
    for (const x of [-37, -15, 15, 37]) {
      const tall = Math.abs(x) === 37
      cabinet(api, x, -289, tall ? 57 : 30, x < 0 ? 1 : -1, x < 0 ? 0 : 5)
      if (!tall) ledgerStack(api, x, 30.04, -289, 5, x < 0 ? 0 : 1)
    }
    for (const x of [53, -41]) {
      box(x, 4, -81.3, 42, 6, 1.81, 0xf0e3c7)
      box(x, 96.5, -81.3, 42, 4, 1.81, 0xf0e3c7)
    }
    box(6, 96.5, -81.3, 51.98, 4, 1.81, 0xf0e3c7)
    box(6, 93.96, -81.23, 139, 1.04, 2.14, 0xd8c4a9)
    for (const z of [-39, -38]) api.rod([-59, 82, z], [-58, 37, z], 0.11, linen)
    api.ball(-58, 37, -38.5, 0.6, 2.6, 0.72, linen)
    box(-61, 26, -9, 7, 1.2, 69, linen)
    api.fitting('bevel', 51, 40.44, -38, 28.96, 0.91, 50.2, walnut, 23)
    // Two open chrome standards with slotted cross bracing at the back.
    for (const side of both) {
      for (const x of [38.2, 63.5]) box(x, 60.85, -38 + side * 23.93, 1.12, 41.7, 1.24, 0x736453, 6)
      api.rod([63.6, 42, -38 + side * 23.82], [63.6, 80, -38 - side * 23.82], 0.3, 0x6d6156, 6)
    }
    for (let j = 0; j < 4; j++) spool(api, 45 + j * 4.76, 40.1, 3, j % 2 ? iron : thread)
    // Genuine sag to the exposed conductor, with porcelain anchors.
    for (const x of [13, 62]) api.cyl(x, h - 2.4, -149, 3, 4.8, linen)
    cord(
      api,
      [
        [13, h - 3, -149],
        [18, h - 16, -150],
        [38, h - 23, -148],
        [55, h - 17, -149],
        [62, h - 3, -149],
      ],
      0.27,
      thread,
      22,
    )
    wall(103, 52, 7, 136)
    for (const s of both) {
      const u = 279 * s
      wall(u, 153, 7, 112)
      wall(u - s * 47, 100, 88, 7)
      wall(u - s * 35, -251, 82, 7)
    }
    drape(api, -187, -21, 67, h, 0xc7ad80, pi / 2)
    slack(api, 96, -268)
    light(-139, 76, -17, 0xffdfa7, 110, 0.63)
  }
  if (id === 3) {
    wall(-73, -172, 11, 287)
    wall(-213, -151, 210, 9)
    wall(166, 111, 278, 10)
    wall(-103, 200, 8, 174)
    wall(102, -130, 132, 9)
    for (let j = 0; j < 3; j++) {
      const x = j * 64
      post(x, 27, 11)
      if (j < 2) partition(api, x + 32, 27, 53, 77)
    }
    workstation(api, 119, -98, 1)
    clerestory(api, 350, -215, 174)
    box(117, 62, -125, 18, 5.5, 0.62, walnut, 23)
    print('desk2', 117, 62, -124.64, 17.52, 5.26)
    for (let j = 0; j < 5; j++)
      tailor(api, 65 + j * 42, 159, pi + 0.08 * Math.sin(j * 13), j === 0, 0.97, j)
    cabinet(api, -56, -206, 53, 2, 3, 1)
    // The stragglers of the archive row are just visible from Claims.
    for (const x of [-64, 69]) post(x, -286)
    for (let j = 0; j < 3; j++) cabinet(api, 58, -244 + j * 20, 53, j === 1 ? 1 : -1, j, -1)
    light(4, 39, -273, 0xffda89, 115, 1.11, 37, 54)
  }
  if (id === 4) {
    for (let k = 0; k < 3; k++) {
      const x = -228 + k * 211
      wall(x, 0, 9, 278)
      for (let j = 0; j < 5; j++)
        cabinet(api, x + 17, -89 + j * 28, 53, j === k ? k : -1, k * 2 + j, 1)
      drape(api, x + 34, -143, 72, h, 0xb79e78)
    }
    wall(-171, 251, 244, 9)
    wall(182, -245, 295, 9)
    slack(api, 70, 209)
    for (let j = 0; j < 5; j++) clockFace(-191 + j * 28, 68, -352, 0.27 + j * 0.66)
  }
  if (id === 5) {
    // Thirty-six ticking dials face the same, solitary typist.
    partition(api, -174, 128, 252, 81)
    wall(197, -152, 265, 8)
    wall(-80, -135, 9, 262)
    wall(141, 193, 9, 205)
    wall(-35, 259, 227, 11)
    for (let j = 0; j < 12; j++)
      for (let k = 0; k < 3; k++)
        clockFace(88 + j * 22, 32 + k * 22, -353.45, 0.46 + j * 0.88 + k * 0.2)
    workstation(api, 151, -116, 0)
    drape(api, -109, -189, 134, h, 0x8a493b, pi / 2)
    cabinet(api, -113, -331, 53, 2, 2)
    cabinet(api, -132, -331, 53, -1, 4)
    tailor(api, -194, -213, 1.61, true, 0.94, 2)
  }
  if (id === 6) {
    wall(-203, -157, 221, 8)
    wall(205, 178, 275, 8)
    wall(-107, 31, 12, 250)
    wall(231, -110, 13, 201)
    service(api, -3, 56, 189, h)
    lines(api, -52, 178)
    for (const x of [-146, 164]) post(x, 69, 17)
    box(0, 84, 65.43, 44, 15, 2, walnut, 23)
    print('desk0', 0, 84, 66.47, 42, 13.1)
    for (let j = 0; j < 3; j++) tailor(api, 105 + j * 39, 260, -pi + 0.21 * j, j === 1, 0.93, j)
    for (let j = 0; j < 4; j++) cabinet(api, -204 + j * 19, -133, 53, j === 1 ? 2 : -1, j + 1)
    drape(api, 97, -128, 132, h, 0xc7b792, pi / 2)
  }
  if (id === 7) {
    wall(-94, 224, 252, 9)
    wall(194, 222, 9, 152)
    wall(151, 46, 288, 9)
    wall(-202, 45, 11, 242)
    wall(-121, -156, 306, 10)
    wall(196, -211, 10, 168)
    wall(-256, -268, 191, 10)
    wall(-283, 118, 144, 11)
    cabinet(api, -159, 243, 53, -1, 0)
    cabinet(api, -140, 243, 53, 2, 4)
    ledgerStack(api, -159, 53.04, 243, 5, 1)
    workstation(api, 75, 68, 0)
    workstation(api, -59, -131, 1)
    box(-70, 63, 229, 51, 17, 1.02, walnut, 23)
    print('desk0', -70, 63, 229.56, 49, 15.36)
    for (let i = 0; i < 6; i++) clockFace(43 + 36 * i, 68, 51, (Math.PI / 7) * i, 50.5)
    lines(api, -105, 323)
    drape(api, 232, -158, 107, h, 0x9b805f, pi / 2)
  }
  if (id === 8) {
    // The low partitions leave an uninterrupted view from the terminal
    // through the end of the office and into the next room.
    for (const x of [-78, 100, 249])
      for (const z of [148, -21, -197]) post(x === 100 && z === 148 ? 159 : x, z, 18)
    for (let j = 0; j < 5; j++)
      cabinet(api, -41, 174 + j * 20, 54, j === 1 ? 2 : j === 3 ? 0 : -1, j + 1, 1)
    for (let j = 0; j < 3; j++) cabinet(api, -112, -70 - j * 20, 54, j === 0 ? 3 : -1, j + 2, 1)
    // The closed west wall takes a continuous run of clerestory blinds.
    // The opposite wall stays clear for the opening to the wiring room.
    for (const z of [-285, -171, -57, 57, 171, 285]) clerestory(api, 351, z, 112)
    // Window light above the divider tops picks out the far side of the aisle.
    for (const z of [-154, -12]) light(225, 83, z, 0x94cbf9, 204, 0.74, 96, 74)
    light(63, 55, 154, 0xfed2a0, 69, 0.6, 33, 17)
    for (const z of [-160, 15]) {
      for (const x of [-176, 148]) {
        partition(api, x, z, 135, 53, 0, 41, 0xa7815c)
        partition(api, x - 67, z - 66, 126, 53, pi / 2, 41, 0xa7815c)
        clericalChair(api, x + 23, z - 42, 0, z * 0.012)
        box(x + 2, 29, z - 86, 112, 2.4, 25, walnut, 23)
        for (const side of both) solid(x + side * 49, 14, z - 86, 3, 28, 22, 0x8a785e, 6)
        api.slab(x + 2, z - 86, 112, 25, 28, 31)
        shade(x, 0.045, z - 86, 142, 55, 0.55)
      }
    }
    // A surviving Boston fern sits on the last unattended typing desk.
    fern(api, 195, -67, 30.2)
    workstation(api, 54, 185, 0)
    light(43, 81, 203, 0xffe0ac, 134, 0.74, 29, 41)
    spool(api, 37, 31.1, 178)
    cord(
      api,
      [
        [37, 32, 179],
        [34, 31.21, 181],
        [28, 31.26, 181.5],
        [23, 31.26, 181],
        [22, 30.1, 181],
        [22, 17, 183],
        [23, 1, 187],
        [22, 0.18, 191],
        [20, 0.15, 194],
        [18, 0.14, 194],
      ],
      0.098,
      thread,
      22,
    )
    service(api, -137, -306, 116, h)
    box(-137, 77, -297.42, 33, 11, 0.76, walnut, 23)
    print('desk3', -137, 77, -297.01, 32, 10.1)
    for (const x of [-68, 86]) post(x, -308)
    for (let j = 0; j < 4; j++) cabinet(api, 110 + 19 * j, -317, 53, j === 2 ? 1 : -1, j)
    ledgerStack(api, 129, 53.04, -317, 4, 0)
  }
  if (id === 9) {
    for (const s of both) {
      wall(s * 100, s * 143, 9, 282)
      partition(api, -s * 100, s * 101, 146, 89)
      wall(s * 284, -s * 139, 7, 186)
      drape(api, s * 168, -s * 192, 78, h, 0x855042)
    }
    for (let j = 0; j < 5; j++) clockFace(118 + j * 44, 67, -353, 0)
    cabinet(api, 24, 106, 53, 1, 6)
    cabinet(api, 43, 106, 53, -1, 7)
    cabinet(api, 62, 106, 53, 2, 8)
    ledgerStack(api, 43, 53.04, 106, 6, 1)
    post(-31, -165)
    slack(api, -141, -87)
  }
  finishDetails(api)
}

// Retained workshop wing set at a slight angle to the street grid.
// Its folding-room doors, terrazzo strip and ceiling trough turn together.
function fittingWing(api) {
  const { box, ball, slab, wall, h, light, reserve } = api
  const { print } = press(api)
  const yaw = -0.49,
    c = Math.cos(yaw),
    s = Math.sin(yaw)
  const pt = (u, y, v) => [76 + u * c + v * s, y, -55 + v * c - u * s]
  const piece = (u, y, v, w, l, d, color, id = 23) =>
    box(...pt(u, y, v), w, l, d, color, id, 0, yaw)
  const divider = (u, v, w, d) => {
    const [x, , z] = pt(u, 0, v)
    piece(u, h / 2, v, w, h, d, v < -250 ? 0x6a6b60 : 0xa09e8a, 0)
    slab(x, z, w, d, 0, h, yaw)
    piece(u, 2.53, v, w + 0.65, 5.06, d + 0.64, iron)
    piece(u, 103.91, v, w + 0.63, 2.31, d + 0.64, walnut)
  }
  wall(185, -37, 146, 9)
  divider(0, -289, 84, 8)
  // The join from straight partition to angled wall is a slim timber pier.
  api.solid(41.5, h / 2, -64, 5, h, 20, walnut, 23)
  piece(0, 0.101, -144, 76, 0.202, 288, 0xa9aaa5, 5)
  piece(0, 106.8, -142, 69.48, 2.4, 285, 0xb8b8a9, 3)
  for (let j = 0; j < 14; j++) {
    const [x, , z] = pt(0, 0, -11 - 21 * j)
    reserve(x, z, 89, 24)
  }
  for (const side of both) {
    const u = side * 38
    divider(u, -121, 7, 242)
    for (const [j, v] of [-45, -118, -193].entries()) {
      piece(u - side * 4.14, 41, v, 1.41, 82, 34, walnut)
      for (const t of both) piece(u - side * 4.65, 41, v + t * 17.5, 1.34, 82, 1.61, 0x492b20)
      piece(u - side * 4.68, 82.42, v, 1.38, 2.07, 37, 0x492b20)
      piece(u - side * 4.95, 37, v + 12.71, 0.97, 6.11, 2.43, brass, 6)
      ball(...pt(u - side * 6.1, 38, v + 12.71), 2.81, 2.66, 2.71, brass, 6)
      piece(u - side * 4.64, 59, v, 0.42, 5, 9, iron, 6)
      print(
        'room' + (side === 1 ? 3 + j : 2 - j),
        ...pt(u - side * 4.89, 59, v),
        8.79,
        4.44,
        yaw - (side * pi) / 2,
      )
    }
  }
  // A continuous ceiling rail and tile inlay lead past the last
  // pair of open returns. The lights fade from warm to blue-green.
  for (const side of both) {
    piece(side * 31, 105.48, -142, 0.94, 0.69, 284, iron, 6)
    piece(side * 28, 0.213, -142, 1.19, 0.022, 284, 0x69695c, 5)
    piece(side * 34.1, 52, -0.98, 2.04, 104, 3.5, walnut)
    piece(side * 34.19, 53, -241, 1.82, 106, 3, walnut)
  }
  piece(0, 104.43, -0.98, 71, 2.34, 3.51, walnut)
  piece(0, 0.19, -0.98, 68, 0.31, 2.6, iron, 6)
  piece(0, 0.35, -0.51, 67.9, 0.06, 0.32, 0x927451, 6)
  for (const [j, v] of [-23, -79, -132, -182, -227, -270].entries()) {
    const w = 31 - j * 1.52
    piece(0, 105.44, v, w, 1.21, 17, iron, 6)
    const c = [0xfff4d7, 0xf3f1de, 0xe9f8ef, 0xd1e5da, 0xb9d0bf, 0x5d635d][j]
    piece(0, 104.8, v, w - 2, 0.31, 15, c, j === 5 ? 6 : 11)
    piece(0, 104.6, v, w - 1, 0.33, 0.6, brass, 6)
  }
  light(...pt(0, 68, -109), 0xb0d9ee, 104, 0.24, 35, 27)
  light(...pt(0, 55, -266), 0xa7c5a1, 85, 0.27, 21, 14)
  piece(0, 41, -284, 40, 82, 2, walnut)
  piece(0, 81, -283, 43, 3, 2, iron)
  piece(0, 59, -282.87, 26, 24, 0.45, 0x44413a, 6)
  piece(0, 59, -282.52, 24, 22, 0.46, 0x878d74, 12)
  const lite = new T.Mesh(plane, glass)
  lite.position.set(...pt(0, 59, -282.26))
  lite.rotation.y = yaw
  lite.scale.set(24, 22, 1)
  api.group.add(lite)
  for (const x of [-20, 20]) piece(x, 41, -283, 2, 82, 2, iron)
  ball(...pt(14, 38, -281), 2.81, 2.66, 2.71, brass, 6)
}
