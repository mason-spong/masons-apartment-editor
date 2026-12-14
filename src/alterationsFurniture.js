import * as T from 'three'
import { press } from './alterationsPrint.js'
import { skin, cord } from './alterationsShapes.js'

const brass = 0xb98b50,
  iron = 0x373331,
  mica = 0xd5cbaf,
  linen = 0xd3bd91,
  ink = 0x221d1b
const both = [-1, 1],
  pi = Math.PI
export function clericalChair(api, x, z, y = 0, yaw = 0.28, c = 0x5d3732) {
  const { shade, block, put, rod, fitting } = api
  const cos = Math.cos(yaw),
    sin = Math.sin(yaw)
  const p = (u, v, w) => [x + u * cos + w * sin, y + v, z + w * cos - u * sin]
  block(x, z, 21, 21)
  shade(x - 1, y + 0.025, z + 5, 57, 65, 0.41, 2)
  shade(x + 1.3, y + 0.03, z + 1, 35, 32, 0.65)
  put('cushion', ...p(0, 18, 0), 19, 3.1, 17, c, 18, 0.02, yaw)
  put('cushion', ...p(0, 29, -7.7), 18.5, 13, 3.28, c, 18, -0.11, yaw)
  fitting('bevel', ...p(0, 16, 0), 16, 1.1, 14, ink, 6, 0, yaw)
  fitting('bevel', ...p(0, 17, -7.9), 2.42, 3, 4, iron, 6, 0, yaw)
  fitting('bevel', ...p(0, 23, -8.98), 2.43, 12, 1.06, iron, 6, -0.12, yaw)
  fitting('bevel', ...p(0, 28.5, -9.46), 6.1, 5, 0.83, iron, 6, -0.11, yaw)
  for (const s of both) {
    rod(p(s * 8, 16, -6), p(s * 10.33, 18.92, -6), 0.61, 0x8d826b, 6)
    rod(p(s * 10.33, 18.92, -6), p(s * 10.33, 24.58, -6), 0.59, 0x8d826b, 6)
    rod(p(s * 10.33, 18, 6), p(s * 10.33, 24.58, 6), 0.59, 0x8d826b, 6)
    rod(p(s * 8, 16, 6), p(s * 10.33, 18.14, 6), 0.61, 0x8d826b, 6)
    fitting('bevel', ...p(s * 10.33, 24.86, 0), 2.11, 1.6, 15.63, c, 21, 0, yaw)
    put('bead', ...p(s * 2.3, 28.5, -9.93), 0.5, 0.5, 0.24, 0xb0afa3, 6)
    put('bead', ...p(s * 4.9, 30, -6.02), 0.74, 0.74, 0.35, 0x37211b, 6)
  }
  for (const [v, d, h, m] of [
    [6.65, 3.19, 7, ink],
    [10.1, 3.37, 0.46, 0x918271],
    [10.8, 2, 9.5, 0xab9d89],
    [14.5, 6, 1.81, iron],
  ])
    fitting('barrel', ...p(0, v, 0), d, h, d, m, 6)
  rod(p(-2, 14.4, -1), p(-9, 13.7, -3), 0.21, 0x8f7e6e, 6)
  put('bevel', ...p(-9.7, 13.71, -3), 3.27, 0.73, 1.32, ink, 6, 0, yaw - 0.28)
  for (let i = 0; i < 5; i++) {
    const a = (i * 2 * pi) / 5,
      u = Math.sin(a) * 10,
      w = Math.cos(a) * 10
    rod(p(0, 4, 0), p(u, 2.8, w), 0.86, iron, 6)
    put('barrel', ...p(u, 2.45, w), 1.45, 1.13, 1.45, 0x90897c, 6)
    for (const s of both)
      put(
        'barrel',
        ...p(u + 0.62 * s * Math.cos(a), 1.24, w - 0.62 * s * Math.sin(a)),
        2.47,
        0.81,
        2.47,
        ink,
        0,
        0,
        a + yaw,
        pi / 2,
      )
    const [a0, , b0] = p(u, 1, w)
    shade(a0 + 0.4, y + 0.04, b0 + 0.25, 6.6, 5.6, 0.8)
  }
}
export function ledgerStack(api, x, y, z, count = 5, seed = 0) {
  const { box, shade } = api
  const { print } = press(api)
  let top = y
  shade(x, y + 0.02, z, 26, 19, 0.55)
  shade(x + 1.1, y + 0.03, z + 0.68, 21, 14, 0.76)
  for (let j = 0; j < count; j++) {
    const theta = 0.074 * Math.sin(j * 4.1 + seed) + 0.018 * seed,
      s = Math.sin(theta),
      c = Math.cos(theta)
    const sx = x + 0.46 * Math.sin(seed + 2.72 * j),
      sz = z + 0.26 * Math.cos(seed + j * 1.4)
    const buff = [0xb27a4c, 0xafa176, 0xc09658, 0x8d6042, 0xc7755f][(seed + j) % 5]
    const h = 0.48 + 0.17 * ((j * 2 + seed) % 4)
    const panel = (u, v, w, a, b, d, color) =>
      box(sx + c * u + s * w, top + v, sz + c * w - s * u, a, b, d, color, 0, 0, theta)
    panel(0, 0.038, 0, 13, 0.076, 9.8, buff)
    panel(0, h * 0.5 + 0.031, 0, 12.61, h - 0.089, 9.27, 0xe6d7b7)
    for (let k = 1; k <= 3; k++) panel(0.04, (k * h) / 4 + 0.04, 0, 12.64, 0.04, 9.37, 0xbbaa8f)
    panel(-6.43, h * 0.5, 0, 0.15, h, 9.8, buff)
    panel(0, h, 0, 13, 0.078, 9.75, buff)
    panel(5.4 - (j % 3) * 4, h - 0.035, -5.15, 3.2, 0.091, 0.73, buff)
    top += h + 0.054
  }
  const r = -0.1 + seed * 0.06
  box(x + 0.7, top + 0.03, z - 0.1, 6.2, 0.041, 8.24, 0xf0e4c5, 0, 0, r)
  print('form' + (seed % 3), x + 0.7, top + 0.066, z - 0.1, 6.22, 8.26, r, 0xdbcaaf, true)
}
export function cabinet(api, x, z, tall = 53, open = -1, seed = 0, orient = 0) {
  // Cabinet front faces +Z. Rotate the drawer collision, feet shadows,
  // lettering and all the runners into the same perpendicular aisle.
  if (orient) {
    const angle = (orient * pi) / 2
    const map = (u, v) => [x + orient * v, z - orient * u]
    const position = (u, y, v) => [x + orient * v, y, z - orient * u]
    const { print } = press(api)
    return cabinet(
      {
        ...api,
        box: (a, b, c, w, h, d, col, id, rx, ry = 0, rz) =>
          api.box(...position(a, b, c), w, h, d, col, id, rx, angle + ry, rz),
        solid: (a, b, c, w, h, d, ...rest) => api.solid(...position(a, b, c), d, h, w, ...rest),
        fitting: (shape, a, b, c, w, h, d, col, id, rx) =>
          api.fitting(shape, ...position(a, b, c), w, h, d, col, id, rx, angle),
        shade: (a, b, c, w, d, ...rest) => api.shade(...position(a, b, c), d, w, ...rest),
        slab: (a, c, w, d, ...rest) => api.slab(...map(a, c), d, w, ...rest),
        imprint: (key, a, b, c, w, h) => print(key, ...position(a, b, c), w, h, angle),
      },
      0,
      0,
      tall,
      open,
      seed,
    )
  }
  const { box, fitting, shade, solid, slab } = api
  const print = api.imprint ?? press(api).print
  const n = Math.round(tall / 13),
    inc = (tall - 2.06) / n
  const f = [0x9d927d, 0x939386, 0x848975, 0xac9b80][seed % 4]
  solid(x, (tall - 1.9) / 2 + 1.6, z, 17.98, tall - 1.9, 22.5, 0x514c40, 6)
  box(x, 0.8, z, 16.79, 1.6, 21.36, iron, 6)
  for (const s of both)
    fitting('bevel', x + s * 8.83, tall / 2 + 0.68, z, 0.44, tall - 1.42, 23.28, f, 6)
  fitting('bevel', x, tall - 0.35, z, 18.2, 0.7, 23.79, f, 6)
  shade(x, 0.062, z + 5, 34, 46, 0.67)
  for (let j = 0; j < n; j++) {
    const depth = j === open ? 15.1 : 0
    const y = 1.36 + (j + 0.5) * inc,
      d = z + 11.84 + depth
    if (depth) {
      slab(x, z + 18.9, 17, 16, y - inc / 2, y + inc / 2)
      box(x, y - inc / 2 + 0.56, z + 18.9, 15.89, 0.86, 15.12, iron, 6)
      for (const s of both) {
        box(x + s * 7.89, y - 1.5, z + 18.91, 0.26, inc - 3.42, 15.15, f, 6)
        box(x + s * 8.13, y - 2, z + 18.91, 0.25, 0.63, 15.13, 0x504738, 6)
        box(x + s * 7.43, y + inc * 0.25, z + 18.91, 0.32, 0.43, 15.13, 0x978a70, 6)
      }
      const num = (seed + j) % 3 === 0 ? 12 : 8
      for (let k = 0; k < num; k++) {
        const a = z + 12.47 + k * (12.5 / num),
          yt = y + inc * 0.34 - 0.32 * Math.sin(k * 2.31)
        const folder = [0xb58548, 0xa28d63, 0x7b7a54, 0xbf9c5e, 0xa46842][(k + seed) % 5]
        // Rotate the index tab and paper slip with the folder so the
        // stack can sit unevenly in its runners.
        const tilt = 0.043 * Math.sin(k * 4.81 + seed)
        const sheet = (u, v, d, w, h, depth, color) =>
          box(
            x + u * Math.cos(tilt) - v * Math.sin(tilt),
            yt - 4.5 + v * Math.cos(tilt) + u * Math.sin(tilt),
            a + d,
            w,
            h,
            depth,
            color,
            0,
            0,
            0,
            tilt,
          )
        const tab = ((k % 3) - 1) * 4.73
        sheet(0, -0.02, 0, 14.6, 9.02, 0.13, folder)
        sheet(0, -0.2, 0.47, 14.3, 8.57, 0.64, linen)
        sheet(0, -0.21, 0.84, 14.61, 8.79, 0.11, folder)
        sheet(tab, 4.77, 0, 4, 0.68, 0.11, folder)
        sheet(tab, 4.75, 0.074, 3.4, 0.36, 0.07, k === 3 ? 0x8b251b : 0xedd5ab)
        if ((k + seed) % 3 === 0) {
          sheet(0.2, 4.2, 0.58, 13.7, 0.77, 0.039, 0xf1e6cd)
          sheet(0, 4.15, 0.63, 13.7, 0.58, 0.042, 0xd9ceac)
        }
      }
      shade(x, 0.083, z + 23, 27, 25, 0.71)
    }
    fitting('bevel', x, y, d, 17.19, inc - 0.42, 0.97, f, 6)
    fitting('bevel', x, y + 2.15, d + 0.53, 6.4, 2.29, 0.29, brass, 6)
    print('label' + ((n - 1 - j + seed) % 12), x, y + 2.15, d + 0.687, 5.67, 1.69)
    for (const s of both) {
      fitting('bevel', x + s * 2.76, y - 1.58, d + 0.68, 0.93, 1.78, 0.42, iron, 6)
      fitting('bevel', x + s * 2.75, y - 1.54, d + 1.31, 0.62, 0.75, 1.21, 0x776446, 6)
    }
    fitting('bevel', x, y - 1.51, d + 1.94, 6.14, 0.75, 0.71, brass, 6)
    if (j === n - 1) {
      fitting('barrel', x + 6.6, y + 2.86, d + 0.59, 0.98, 0.32, 0.98, 0x49423b, 6, pi / 2)
      box(x + 6.6, y + 2.86, d + 0.77, 0.12, 0.59, 0.08, iron)
    }
  }
}
// The face of the terminal is convex. Reflect a passing strip of fluorescent
// light across the phosphor, with one dim rolling scan and a blinking cursor.
function phosphor(api, curve, seed) {
  const { map, region } = press(api).atlas('terminal' + (seed % 2))
  const live = new T.ShaderMaterial({
    uniforms: {
      plate: { value: map },
      crop: { value: region },
      t: { value: 0 },
      editable: { value: seed % 2 === 0 },
    },
    vertexShader: `
      varying vec2 st;
      varying vec3 p,n;
      void main() {
        st=uv;
        p=(modelMatrix*vec4(position,1.)).xyz;
        n=normalize(mat3(modelMatrix)*normal);
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader: `
      varying vec2 st;
      varying vec3 p,n;
      uniform sampler2D plate;
      uniform vec4 crop;
      uniform float t;
      uniform bool editable;
      void main() {
        vec3 v=normalize(cameraPosition-p);
        vec3 r=reflect(-v,normalize(n));
        vec3 text=texture2D(plate,crop.xy+crop.zw*st).rgb;
        float band=fract(st.y-.21*t)-.5;
        float highlight=exp(-pow(abs(r.y-.32+r.x*.1)*14.,2.));
        float rim=pow(1.-clamp(abs(dot(v,n)),0.,1.),3.);
        vec3 c=text*(1.05+.11*exp(-band*band*215.));
        if(editable && sin(t*5.9)>0. && abs(st.x-.102)<.009 && abs(st.y-.151)<.015)
            c+=vec3(.18,.71,.36);
        c+=vec3(.45,.51,.4)*(.029*highlight+.069*rim);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`,
  })
  const face = new T.Mesh(
    skin(19, 16, (u, v) => curve(u, 1 - v), false),
    live,
  )
  face.name = 'Phosphor'
  api.group.add(face)
  api.updates.push((t) => {
    live.uniforms.t.value = t
  })
}
// Loft rounded mouldings from a series of horizontal sections. The
// mechanical keycaps taper inwards and the mouse has a high palm rest.
function moulding(sections) {
  return skin(20, sections.length - 1, (u, v, j) => {
    const [y, w, d, r, z = 0] = sections[j]
    const k = Math.floor(u * 4 + 1e-6)
    const a = (k * pi) / 2 + (Math.round((u * 4 - k) * 5) * pi) / 8
    return [
      (k < 2 ? 1 : -1) * (w - r) + r * Math.sin(a),
      y,
      z + (k === 0 || k === 3 ? 1 : -1) * (d - r) + r * Math.cos(a),
    ]
  })
}
function terminal(api, x, z, seed) {
  const { box, put, fitting, shade, custom } = api
  const { print } = press(api)
  const abs = (a, y, b) => [x + a, y, z + b]
  const panel = (a, y, b, w, h, d, color, id = 19, shape = 'bevel') =>
    fitting(shape, ...abs(a, y, b), w, h, d, color, id)
  // The CRT body is a succession of rounded rectangles. A full-depth case
  // tapers to the yoke, a reveal at the casting joint, then a curved lens.
  const sections = [
    [-13, 0.13, 0.13, 0.05],
    [-13, 5.62, 5.17, 0.42],
    [-12.78, 5.86, 5.38, 0.53],
    [-2.72, 7.95, 6.79, 0.91],
    [-2.23, 8.13, 6.92, 0.97],
    [1.8, 8.13, 6.92, 0.97],
    [1.94, 8.06, 6.83, 0.93],
    [2, 8.06, 6.83, 0.93],
    [2.1, 8.18, 7, 0.89],
    [3.58, 8.18, 7, 0.89],
    [3.88, 8.09, 6.92, 0.86],
    [4.07, 7.84, 6.65, 0.8],
    [4.09, 6.97, 5.39, 0.64],
    [4.03, 6.82, 5.29, 0.65],
    [3.81, 6.64, 5.02, 0.59],
    [3.58, 6.6, 4.96, 0.59],
  ]
  custom(
    'meridianShell',
    skin(24, sections.length - 1, (u, v, j) => {
      const [a, w, h, r] = sections[j]
      const k = Math.floor(u * 4 + 1e-6),
        angle = (k * pi) / 2 + (Math.round((u * 4 - k) * 6) * pi) / 10
      return [
        (k < 2 ? -1 : 1) * (w - r) - Math.sin(angle) * r,
        (k === 0 || k === 3 ? 1 : -1) * (h - r) + Math.cos(angle) * r,
        a,
      ]
    }),
  )
  panel(0, 32.95, -4.03, 18.65, 3.81, 17.24, 0xbdb39c)
  panel(0, 33.03, 4.36, 18.82, 3.67, 0.86, 0xd6ccaf)
  panel(0, 33.05, 4.84, 18.07, 3.09, 0.16, 0xccbfa1)
  panel(-4.93, 32.86, 4.966, 6.84, 1.06, 0.134, 0xac9c80)
  panel(-2.62, 32.616, 5.131, 0.93, 0.347, 0.275, 0x534a3d)
  panel(-7.52, 32.576, 5.146, 0.47, 0.119, 0.157, 0x723b24)
  panel(-4.93, 33.13, 4.98, 6.24, 0.54, 0.21, iron, 0)
  panel(-4.93, 33.14, 5.1, 5.89, 0.23, 0.1, ink, 0)
  panel(5.83, 33.1, 4.96, 3.67, 1.07, 0.28, 0x685d4b)
  panel(5.32, 33.1, 5.12, 2.36, 0.81, 0.31, 0x554a3d)
  panel(7.13, 33.1, 5.13, 0.33, 0.52, 0.23, 0x93d268, 12)
  for (let k = 0; k < 11; k++)
    panel(-1.08 + k * 0.36, 33.09, 4.93, 0.14, 1.47, 0.15, 0x554738, 0, 'slab')
  panel(0, 35.13, -3.92, 12, 0.55, 11, iron, 0)
  panel(0, 35.52, -3.92, 11.51, 0.53, 10.59, mica, 0)
  panel(0, 42.56, 0, 1, 1, 1, 0xddd2b8, 19, 'meridianShell')
  panel(0, 42.56, 3.46, 13.62, 10.2, 0.32, 0x1a241f, 20)
  // Two moulded lips around the tube and a recessed joint in the shell.
  for (const side of both) {
    panel(side * 6.56, 42.56, 3.731, 0.139, 9.74, 0.28, 0x252724, 6)
    panel(0, 42.56 + side * 4.826, 3.73, 13.14, 0.185, 0.28, 0x252724, 6)
    panel(side * 8.08, 42.56, 1.978, 0.116, 11.86, 0.091, 0x998d74)
  }
  panel(0, 49.429, 1.974, 14.36, 0.088, 0.119, 0x9f937a)
  panel(-4.98, 36.54, 4.103, 3.24, 0.81, 0.076, 0x998d74, 6)
  const curved = (a, b) =>
    abs(
      (a - 0.5) * (12.98 - 0.38 * (b - 0.5) ** 2 * 4),
      42.56 + (0.5 - b) * (9.47 - 0.29 * (a - 0.5) ** 2 * 4),
      3.679 + 0.57 * (1 - (a - 0.5) ** 2 * 4) + 0.26 * (1 - (b - 0.5) ** 2 * 4),
    )
  phosphor(api, curved, seed)
  print('brand', x - 4.98, 36.54, z + 4.15, 3.1, 0.7, 0, 0xc8baa2)
  for (const s of both) {
    for (let k = 0; k < 13; k++)
      panel(s * 8.131, 42.96 + k * 0.29, -0.023, 0.13, 0.16, 2.88, 0x534c40, 0, 'slab')
    for (let k = 0; k < 7; k++)
      panel(s * 9.31, 32.07 + k * 0.27, -6, 0.13, 0.13, 9, 0x524d43, 0, 'slab')
    for (let k = 0; k < 9; k++)
      panel(s * (1.26 + k * 0.58), 49.465, -0.12, 0.26, 0.077, 2.7, 0x847864, 0, 'slab')
    panel(s * 3.8, 41, -13.12, 1.95, 5.97, 0.31, 0x6d6555, 0)
    for (let k = 0; k < 6; k++)
      panel(s * 3.8, 38.98 + k * 0.77, -13.29, 1.69, 0.27, 0.13, iron, 0, 'slab')
  }
  for (let k = 0; k < 3; k++)
    put(
      'barrel',
      ...abs(4.75 + k * 0.84, 36.53, 4.13),
      0.53,
      0.32,
      0.53,
      k === 2 ? 0x69604c : 0xb6a487,
      6,
      pi / 2,
    )
  print('brand', x, 44.11, z - 13.13, 4.02, 0.96, pi, 0xd8c7ab)
  panel(0, 39, -13.27, 2.24, 1.74, 0.83, iron, 0)
  cord(
    api,
    [
      abs(0, 39, -13.34),
      abs(0, 38.8, -14.6),
      abs(-0.5, 35, -15.61),
      abs(1.5, 30, -15.85),
      abs(8.15, 26, -14.62),
      abs(15, 26, -9),
      abs(17.8, 25, -2.4),
    ],
    0.19,
    iron,
  )
  panel(17.8, 26, -2.47, 1.94, 6.6, 1.42, iron, 0)
  panel(17.8, 24.16, -1.67, 1.39, 2.08, 0.56, 0x6e6458, 0)
  cord(
    api,
    [
      abs(17.8, 24.11, -1.52),
      abs(17.57, 22.34, 0.76),
      abs(18.2, 11.13, 0.9),
      abs(18.9, 1.6, 0.19),
      abs(17.93, 0.31, -3.02),
      abs(15.94, 0.31, -7.38),
      abs(13, 1.06, -7.51),
    ],
    0.171,
    iron,
    0,
    28,
  )
  panel(12.12, 0.36, -7.5, 5.06, 0.72, 4.29, 0x887d64, 6)
  panel(12.83, 0.97, -7.5, 2.02, 0.58, 1.61, ink, 0)
  shade(x + 13, 0.04, z - 7.51, 11, 8, 0.57)
  shade(x, 31.022, z - 3, 35, 25, 0.89)
  shade(x - 0.61, 31.039, z - 2, 27, 23, 0.94)
  shade(x + 3.6, 31.028, z - 1, 28, 22, 0.46)
  for (const s of both) {
    shade(x + s * 8.07, 31.071, z - 3.47, 7.72, 27, 0.73)
    shade(x + s * 4.75, 31.058, z + 9.26, 15, 11.21, 0.78)
    shade(x + s * 8.27, 31.057, z + 9.3, 6, 9.44, 0.85)
  }
  // Lettered keycaps. Each row has a different stagger and grouping.
  panel(-0.19, 31.48, 9.06, 17.7, 0.91, 5.67, 0xd8ccb3)
  panel(-0.19, 31.98, 9.02, 16.94, 0.25, 4.97, 0x584f41)
  custom(
    'keyCap',
    moulding([
      [0, 0.49, 0.49, 0.071],
      [0.077, 0.5, 0.5, 0.073],
      [0.33, 0.441, 0.437, 0.067],
      [0.381, 0.412, 0.41, 0.052],
      [0.394, 0.384, 0.384, 0.046],
      [0.394, 0.001, 0.001, 0.001],
    ]),
  )
  const rows = [
    ['ESC', ...'1234567890-=', 'DEL', 'INS', 'HOME'],
    ['TAB', ...'QWERTYUIOP[]', 'END', 'UP'],
    ['CAPS', ...'ASDFGHJKL;', 'RET', '<', 'DN', '>'],
    ['SHIFT', ...'ZXCVBNM,./', 'SHIFT'],
    ['CTRL', 'ALT', '', 'ALT', 'CTRL', 'FN'],
  ]
  for (const [j, keys] of rows.entries()) {
    let a = -8.46
    for (const code of keys) {
      const d =
        ({ SHIFT: 2.23, CAPS: 1.73, RET: 1.73, TAB: 1.52, CTRL: 1.75, ALT: 1.51, '': 7.48 }[code] ||
          1) * 0.986
      const px = a + d * 0.5,
        b = 7.17 + j * 0.921
      panel(px, 32.064, b, d - 0.062, 1, 0.872, code.length > 1 ? 0x938d7b : 0xe6d9be, 19, 'keyCap')
      if (code)
        print(
          'key' + code,
          x + px,
          32.471,
          z + b,
          Math.min(0.89, d - 0.2),
          0.719,
          0,
          0xbca78a,
          true,
        )
      a += d
    }
  }
  cord(
    api,
    [
      abs(-6, 31.52, 6.54),
      abs(-8, 31.24, 5.62),
      abs(-10.17, 31.23, 3.42),
      abs(-10.39, 31.19, -4.18),
      abs(-9.5, 31.84, -6.76),
    ],
    0.118,
    0x9a907c,
  )
  panel(13.15, 31.065, 8.17, 7.14, 0.13, 8.68, 0x3c504c, 22)
  custom(
    'puck',
    moulding([
      [0, 1.17, 1.81, 0.64],
      [0.29, 1.27, 1.96, 0.68],
      [0.54, 1.29, 1.97, 0.67],
      [0.79, 1.26, 1.91, 0.64],
      [0.98, 1.186, 1.77, 0.62],
      [1.14, 1.114, 1.22, 0.65, 0.29],
      [1.32, 0.924, 0.87, 0.56, 0.39],
      [1.38, 0.72, 0.72, 0.54, 0.42],
      [1.404, 0.01, 0.01, 0.01, 0.43],
    ]),
  )
  fitting('puck', ...abs(13.17, 31.23, 8.62), 1, 1, 1, 0xc8b99d, 19, 0, 0.09)
  fitting('cushion', ...abs(13.17, 31.29, 8.62), 2.29, 0.31, 3.61, iron, 0, 0, 0.09)
  fitting('cushion', ...abs(13.04, 32.236, 7.22), 2.06, 0.18, 1.32, 0x705f4e, 19, -0.24, 0.09)
  for (const s of both)
    fitting(
      'cushion',
      ...abs(13.051 + s * 0.509, 32.33, 7.29 - s * 0.046),
      0.973,
      0.18,
      1.29,
      0xe3d6bd,
      19,
      -0.24,
      0.09,
    )
  for (let i = 0; i < 4; i++) panel(12.954, 31.707, 6.67 - i * 0.18, 0.31, 0.29, 0.1, 0x836c57, 0)
  cord(
    api,
    [
      abs(12.957, 31.71, 6.52),
      abs(12.84, 31.32, 4.94),
      abs(14.45, 31.17, 1.24),
      abs(15.11, 31.18, -3.19),
      abs(14.37, 31.14, -5.14),
      abs(11.51, 31.16, -6.19),
      abs(9.37, 31.96, -7.74),
    ],
    0.095,
    0x9a907c,
  )
  shade(x - 0.23, 31.032, z + 9, 26, 11, 0.7)
  shade(x + 13.17, 31.161, z + 8.78, 5.7, 7, 0.81)
  shade(x + 13.59, 31.168, z + 9.19, 4.6, 6.5, 0.83)
  api.light?.(x, 42.8, z + 7, 0x80f1b0, 24, 0.26)
}
export function workstation(api, x, z, seed = 0) {
  const { fitting, shade, block, put, rod } = api
  block(x, z, 61, 30)
  const panel = (a, y, b, w, h, d, c, id = 6) => fitting('bevel', x + a, y, z + b, w, h, d, c, id)
  panel(0, 29.94, 0, 61, 2.12, 30, 0x8c4d36, 23)
  panel(0, 29.46, 0, 61.07, 0.32, 30.04, 0x462e23, 23)
  panel(0, 28.62, 0, 58, 0.88, 26, 0x664c3b, 23)
  shade(x + 1, 0.06, z + 3, 94, 63, 0.53)
  panel(0, 20, -12.42, 55.67, 17, 1.17, 0x634f3d, 23)
  for (const s of both) {
    const a = s * 26
    panel(a, 15, 0, 2.48, 26.4, 26, 0x686558)
    for (const t of both) {
      panel(a, 1.32, 10 * t, 2.31, 2.64, 3.2, iron)
      shade(x + a, 0.069, z + 10 * t, 8, 10, 0.67)
    }
    shade(x + a, 0.047, z, 15, 46, 0.73)
  }
  panel(-17, 17.96, 0, 14.34, 21.3, 25, 0x453933, 23)
  for (let j = 0; j < 3; j++) {
    panel(-17, 11.01 + 6.81 * j, 12.61, 13.57, 6.62, 0.88, 0x836043, 23)
    panel(-17, 12.06 + 6.81 * j, 13.38, 5.63, 1.12, 0.84, brass)
  }
  terminal(api, x, z, seed)
  if (seed !== 1) inbox(api, x - 19.57, z + 5.82, seed)
  else ledgerStack(api, x - 19, 31.03, z + 6.32, 2, seed)
  if (seed === 0) {
    coffee(api, x - 25.61, z - 6.28)
    telephone(api, x + 20.8, z - 7.19)
  } else {
    coffee(api, x + 17.68, z - 6.62)
    diskette(api, x + 23.6, z + 6.17)
  }
  diskette(api, x - 13.86, z - 7.52)
  if (seed % 2 === 0) {
    shade(x + 22, 31.04, z + 6, 10, 10, 0.82)
    shade(x + 22.49, 31.07, z + 6.41, 6.24, 6.33, 0.8)
    put('barrel', x + 22, 33.34, z + 6, 3.38, 4.57, 3.38, 0x6c2d24, 6)
    put('barrel', x + 22, 35.65, z + 6, 2.94, 0.08, 2.94, ink)
    put('bezel', x + 22, 35.66, z + 6, 3.46, 3.46, 4.71, brass, 6, pi / 2)
    for (let j = -2; j <= 2; j++) {
      const a = j * 0.31,
        c = Math.cos(2 * j)
      const p = [x + 22 + a * 2, 38.11 + c, z + 6 + j * c * 0.61]
      rod([x + 22 + a, 35.46, z + 6 + c * 0.4], p, 0.16, j === 1 ? ink : 0xd68839)
      put('bead', ...p, 0.37, 0.58, 0.37, j === 1 ? iron : 0xb46456)
    }
  }
  clericalChair(api, x + 5, z + 28, 0, 2.91 + seed * 0.25, seed % 2 === 0 ? 0x473b33 : 0x48332d)
}
// Coated-wire basket. One open front and raised feet expose the last carbon
// copy from the aisle instead of turning the entire stack into a wood block.
function inbox(api, x, z, seed) {
  const { shade, rod } = api
  const a = seed * 0.012,
    c = Math.cos(a),
    s = Math.sin(a)
  const p = (u, v, b) => [x + u * c + b * s, 31 + v, z + b * c - u * s]
  const link = (v, w, r = 0.052) => rod(p(...v), p(...w), r, 0x493428, 6)
  shade(x + 0.6, 31.039, z + 0.4, 26, 18, 0.82)
  for (const t of both) {
    shade(x + t * 6.84, 31.066, z + 0.32, 6.28, 18, 0.79)
    shade(x, 31.053, z + t * 5.72, 24, 4.32, 0.78)
  }
  for (const side of both) {
    for (const end of both)
      link([side * 7.6, 0.07, end * 5.8], [side * 8.3, 3.82, end * 6.21], 0.081)
    for (const h of [0.21, 0.67, 1.46, 2.26, 3.03, 3.82]) {
      const w = 7.6 + h * 0.18,
        b = 5.8 + h * 0.108
      link([w * side, h, -b], [w * side, h, b], h > 3 ? 0.09 : 0.047)
      if (side === 1) link([-w, h, -b], [w, h, -b])
      if (h <= 0.7 && side === 1) link([-w, h, b], [w, h, b])
    }
    for (let j = -2; j <= 2; j++)
      link([side * 7.6, 0.21, j * 1.86], [side * 8.3, 3.82, j * 2.01], 0.044)
  }
  for (let k = -6; k <= 6; k++) link([k, 0.2, -5.8], [k, 0.2, 5.8])
  for (const s of both) link([s * 8.3, 3.82, 6.21], [s * 5.5, 3.82, 6.21], 0.086)
  for (const s of both) link([s * 5.5, 3.82, 6.21], [s * 4.47, 3, 6.21], 0.086)
  link([-4.47, 3, 6.21], [4.47, 3, 6.21], 0.086)
  ledgerStack(api, x, 31.27, z, 3, seed)
}
function telephone(api, x, z) {
  const { fitting, shade, put } = api
  const ivory = 0xcdbe9b
  shade(x + 0.63, 31.05, z + 0.33, 16, 14, 0.81)
  shade(x, 31.058, z, 12, 11, 0.7)
  for (const s of both) shade(x + s * 3.16, 31.082, z + 0.23, 7.05, 14.7, 0.77)
  fitting('bevel', x, 31.35, z, 8.18, 0.67, 8.48, iron)
  fitting('bevel', x, 32.65, z, 8.44, 2.16, 8.61, ivory, 19)
  fitting('bevel', x, 33.49, z, 8.26, 1.91, 8.48, ivory, 19, 0.24)
  for (const s of both) {
    for (const a of [-1, 1])
      fitting('bevel', x + s * 2.33, 35.3, z - 2.51 + a * 1.04, 1.28, 1.46, 0.49, ivory, 19)
    put('barrel', x + s * 3.53, 35.54, z - 2.55, 3.06, 1.1, 3.06, ivory, 19, 0, 0, s * 0.27)
    put('orb', x + s * 3.455, 35.91, z - 2.55, 3.09, 1.88, 3.06, ivory, 19, 0, 0, s * 0.27)
    put('barrel', x + s * 3.646, 35.12, z - 2.55, 3.09, 0.08, 3.09, 0x7a6a50, 19, 0, 0, s * 0.27)
    put('barrel', x + s * 3.72, 34.784, z - 2.55, 3.14, 0.28, 3.14, ivory, 19, 0, 0, s * 0.27)
    put('barrel', x + s * 3.67, 34.82, z - 2.55, 2.97, 0.69, 2.97, 0xb0a387, 19, 0, 0, s * 0.27)
  }
  cord(
    api,
    [
      [x - 3.72, 35.54, z - 2.55],
      [x - 2.39, 36.33, z - 2.55],
      [x, 36.47, z - 2.55],
      [x + 2.39, 36.33, z - 2.55],
      [x + 3.72, 35.54, z - 2.55],
    ],
    0.77,
    ivory,
    19,
    22,
  )
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 3; i++) {
      const a = 1.32 * (i - 1),
        b = 0.91 * j + 0.08
      press(api).patch(
        'tel' + '123456789*0#'[i + 3 * j],
        (u, v) => [
          x + a + 0.68 * (u - 0.5),
          34.918 - b * 0.25 - 0.15 * (v - 0.5),
          z + b + 0.06 + 0.615 * (v - 0.5),
        ],
        0xc3b89f,
      )
      fitting(
        'bevel',
        x + a,
        34.67 - b * 0.25,
        z + b,
        1.04,
        0.48,
        0.73,
        j === 3 && i === 2 ? 0xab6737 : 0x574c42,
        19,
        0.24,
      )
    }
  for (let i = 0; i < 6; i++)
    api.box(x - 3.1, 34.49 - i * 0.103, z + i * 0.41, 0.95, 0.19, 0.16, 0x746653, 0, 0.24)
  const loop = []
  for (let j = 0; j <= 96; j++) {
    const t = j / 96,
      a = j * 0.94
    loop.push([
      x + 4.44 + 1.74 * Math.sin(t * pi) + 0.24 * Math.sin(a),
      35.44 - 4 * t + 0.23 * Math.cos(a),
      z - 2.53 + 4.99 * t + 0.14 * Math.cos(a),
    ])
  }
  loop.push([x + 3.69, 31.58, z + 2.43])
  cord(api, loop, 0.097, 0x746049, 0, 138)
  cord(
    api,
    [
      [x + 3.73, 31.68, z - 3.88],
      [x + 4.19, 31.24, z - 5.31],
      [x + 1.18, 31.21, z - 6.69],
      [x - 1.07, 31.09, z - 7.74],
      [x - 0.97, 26.65, z - 9.22],
      [x - 4.09, 20.16, z - 9.17],
      [x - 4.11, 22.42, z - 5.42],
      [x - 3, 25, z + 4.1],
    ],
    0.117,
    iron,
    0,
    41,
  )
}
function diskette(api, x, z) {
  const { box, shade } = api
  const a = -0.173
  const part = (u, v, w, b, k, d, c, id = 0) =>
    box(
      x + u * Math.cos(a) + w * Math.sin(a),
      31 + v,
      z + w * Math.cos(a) - u * Math.sin(a),
      b,
      k,
      d,
      c,
      id,
      0,
      a,
    )
  part(0, 0.113, 0, 3.54, 0.2, 3.6, 0x324349)
  part(0.07, 0.227, -1.18, 2.32, 0.036, 1.13, 0xb8bbb0, 6)
  part(0.62, 0.265, -1.23, 0.37, 0.049, 0.8, 0x232627)
  part(0, 0.238, 0.49, 3, 0.034, 1.9, 0xe5d7b8)
  part(0, 0.26, -0.28, 3, 0.019, 0.34, 0xa43521)
  for (let j = 0; j < 3; j++) part(-0.39, 0.26, 0.27 + 0.34 * j, 1.9, 0.023, 0.067, 0x7f876e)
  shade(x + 0.46, 31.052, z + 0.18, 6.67, 5.46, 0.56)
}
function coffee(api, x, z) {
  const glaze = 0xdfcdaa
  api.shade(x, 31.078, z + 0.23, 7.4, 7.16, 0.82)
  api.cyl(x, 33.04, z, 3.24, 4, glaze, 6)
  api.cyl(x, 35.05, z, 2.91, 0.071, 0x301d14)
  api.put('bezel', x, 35.08, z, 3.24, 3.24, 3.02, glaze, 6, pi / 2)
  for (const s of [-1, 1]) api.cyl(x, 33.21 + s * 0.2, z, 3.29, 0.21, 0x5c7259, 6)
  cord(
    api,
    [
      [x + 1.51, 34.34, z],
      [x + 2.34, 34.19, z],
      [x + 2.86, 33.19, z],
      [x + 2.46, 32.21, z],
      [x + 1.48, 32.13, z],
    ],
    0.21,
    glaze,
    6,
    24,
  )
  api.shade(x + 0.46, 31.037, z + 0.22, 8.22, 7.8, 0.81)
}
