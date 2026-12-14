// Archived two-basin obstacle course for the recorded shark regression tracks.
// Only the scenery is frozen. Uses the live motion, skeleton, encounter and water systems.
import { rig, condensate } from '../src/abyssRig.js'
import { immersionFx, attenuation } from '../src/liminalWater.js'
import { motion } from '../src/liminalMotion.js'
import { threshold, through } from '../src/liminalDoors.js'
// Cistern 01. Inches, +Y up. Navigation uses exactly the same piers and
// junctions as rendering. Off the deck there is no walkable floor.
import * as T from 'three'
import { createWake } from '../src/abyssWake.js'
import { encounter } from '../src/abyssEncounter.js'
import { animal } from '../src/abyssAnimal.js'
import { constructDepths } from '../src/abyssSurface.js'

const pi = Math.PI,
  R = pi / 2,
  F = pi * 2,
  signs = [-1, 1]
const cement = 0x8e9996,
  dark = 0x25303a,
  metal = 0x474f53,
  teal = 0x2b6863,
  brass = 0xc58d46,
  orange = 0xf98428,
  ice = 0xc3f4ff,
  red = 0xf64319,
  stone = 0x67716b
const V = (...v) => new T.Vector3(...v)
const paths = [
  [
    [0, 80],
    [0, -460],
    [-760, -460],
    [-760, -1310],
    [-1340, -1310],
    [-1340, -2200],
    [-820, -2200],
    [-820, -3560],
  ],
  [
    [0, -460],
    [860, -460],
    [860, -920],
    [1580, -920],
    [1580, -1630],
    [1410, -1630],
  ],
  [
    [-760, -460],
    [-1450, -460],
    [-1450, -960],
    [-760, -960],
  ],
  [
    [-760, -1310],
    [-420, -1310],
    [-420, -1950],
    [380, -1950],
    [380, -2480],
    [1470, -2480],
    [1470, -2130],
  ],
  [
    [-420, -1310],
    [-420, -1050],
    [10, -1050],
  ],
  [
    [380, -2480],
    [20, -2480],
    [20, -2860],
  ],
  [
    [860, -920],
    [860, -1470],
  ],
  [
    [-1340, -2200],
    [-1580, -2200],
    [-1580, -2660],
  ],
  [
    [-820, -3560],
    [-1820, -3560],
    [-1820, -4340],
    [-2430, -4340],
    [-2430, -5410],
    [-1940, -5410],
    [-1940, -6300],
    [-1120, -6300],
    [-1120, -7140],
  ],
  [
    [-820, -3560],
    [-120, -3560],
    [-120, -3920],
    [960, -3920],
    [960, -5110],
    [1450, -5110],
    [1450, -5770],
    [2310, -5770],
    [2310, -4910],
  ],
  [
    [960, -3920],
    [2070, -3920],
    [2070, -4360],
    [960, -4360],
  ],
  [
    [1450, -5770],
    [620, -5770],
    [620, -6620],
    [2100, -6620],
    [2100, -7080],
    [1700, -7080],
  ],
  [
    [620, -6620],
    [-10, -6620],
    [-10, -6280],
    [-510, -6280],
  ],
  [
    [-1820, -4340],
    [-1240, -4340],
    [-1240, -4730],
  ],
  [
    [-1940, -5410],
    [-780, -5410],
    [-780, -5700],
    [-1210, -5700],
  ],
  [
    [-1120, -6300],
    [-1120, -6000],
    [-1250, -6000],
  ],
  [
    [-1120, -7140],
    [-570, -7140],
    [-570, -7360],
    [-240, -7360],
  ],
  [
    [-1120, -7140],
    [-2160, -7140],
    [-2160, -6570],
    [-1940, -6570],
  ],
]
function walkways() {
  const nodes = new Map(),
    strips = [],
    rects = []
  const key = ([x, z]) => x + ' ' + z
  for (const path of paths)
    for (const p of path) {
      if (!nodes.has(key(p))) nodes.set(key(p), { p, edges: new Set() })
    }
  for (const path of paths)
    for (let j = 1; j < path.length; j++) {
      const a = path[j - 1],
        b = path[j],
        u = a[0] === b[0] ? 1 : 0
      const between = [...nodes.values()]
        .filter(({ p }) => p[1 - u] === a[1 - u] && (p[u] - a[u]) * (p[u] - b[u]) <= 0)
        .sort((i, j) => i.p[u] - j.p[u])
      for (let i = 1; i < between.length; i++) {
        const prev = between[i - 1],
          next = between[i]
        const l = next.p[u] - prev.p[u]
        strips.push({ x: (prev.p[0] + next.p[0]) / 2, z: (prev.p[1] + next.p[1]) / 2, l, u })
        rects.push([prev.p[0] - 25, prev.p[1] - 25, next.p[0] + 25, next.p[1] + 25])
        prev.edges.add(u ? 'S' : 'E')
        next.edges.add(u ? 'N' : 'W')
      }
    }
  return { nodes: [...nodes.values()], strips, rects }
}

function texture(w, h, draw) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d'), w, h)
  const tex = new T.CanvasTexture(c)
  tex.generateMipmaps = true
  tex.anisotropy = 4
  tex.colorSpace = T.SRGBColorSpace
  return tex
}

export function abyss() {
  const b = constructAbyss()
  let r
  do r = b.next()
  while (!r.done)
  return r.value
}

export function* constructAbyss() {
  const piers = []
  let seed = 49203
  const rng = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const scene = new T.Scene()
  scene.background = new T.Color('#101f27')
  const map = document.createElement('canvas')
  map.width = 1536
  map.height = 2048
  const paint = map.getContext('2d')
  paint.fillStyle = '#000'
  paint.fillRect(0, 0, map.width, map.height)
  paint.globalCompositeOperation = 'lighter'
  const atlas = new T.CanvasTexture(map)
  atlas.flipY = false
  const { architecture, water, time, visitor, eye, surf, caudal, dorsal } = yield* constructDepths(
    atlas,
    rng,
  )
  yield
  scene.add(water)
  // The line of sight through the sluice exceeds the main camera's
  // far plane. Fill uncovered pixels at the depth limit with the same
  // scattering as a fully extinguished pier. Keep both air views clear.
  const horizon = new T.Mesh(
    new T.BoxGeometry(2, 2, 2),
    new T.ShaderMaterial({
      uniforms: architecture.uniforms,
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `
      varying vec3 direction;
      void main(){
        direction = position;
        vec4 clip = projectionMatrix * vec4(mat3(viewMatrix) * direction,1.);
        gl_Position = clip.xyww;
      }
    `,
      fragmentShader:
        attenuation +
        `
      uniform float time;
      varying vec3 direction;
      void main(){
        if(immersion<.5) discard;
        vec3 endPoint=cameraPosition+normalize(direction)*840.;
        gl_FragColor=vec4(attenuate(endPoint,vec3(0.),-12.,1.68,time),1.);
        #include <colorspace_fragment>
      }
    `,
    }),
  )
  horizon.name = 'Submerged horizon'
  horizon.frustumCulled = false
  horizon.renderOrder = 990
  scene.add(horizon)
  const viewWater = immersionFx(scene, water, architecture.uniforms, time)
  const body = motion({
    ground: () => -1e6,
    abyssDepth: 920,
    inside: (x, z) =>
      z < 346 &&
      z > -7624 &&
      Math.abs(x) < (z < -3280 ? 2965 : 1929) &&
      (Math.abs(z + 3190) > 95 || Math.abs(x + 818) < 77),
    water: (x, z) =>
      -12 +
      1.12 * Math.sin(0.012 * x + 0.023 * z - time.value * 0.83) +
      0.71 * Math.sin(-0.028 * x + 0.001 * z - time.value * 1.17) +
      1.65 * Math.sin(0.0071 * x - 0.012 * z + time.value * 0.68),
  })
  function pool(x, z, r, col, intensity = 0.9) {
    const c = new T.Color(col),
      color = 'rgb(' + [c.r, c.g, c.b].map((a) => Math.round(255 * a)).join(',') + ')'
    x = (x + 3072) / 4
    z = (z + 7680) / 4
    r /= 4
    const falloff = paint.createRadialGradient(x, z, 0, x, z, r)
    falloff.addColorStop(0, color)
    falloff.addColorStop(0.39, color.replace('rgb', 'rgba').replace(')', ',.26)'))
    falloff.addColorStop(1, color.replace('rgb', 'rgba').replace(')', ',0)'))
    paint.fillStyle = falloff
    paint.globalAlpha = intensity
    paint.fillRect(x - r, z - r, 2 * r, 2 * r)
  }
  const units = {
    slab: new T.BoxGeometry(),
    cyl: new T.CylinderGeometry(0.5, 0.5, 1, 12),
    pier: new T.CylinderGeometry(0.5, 0.5, 1, 40),
    world: new T.SphereGeometry(0.5, 16, 10),
    rim: new T.TorusGeometry(0.465, 0.035, 7, 36),
    tire: new T.TorusGeometry(0.413, 0.087, 10, 36),
    hd: new T.TorusGeometry(0.492, 0.008, 6, 96),
    cone: new T.CylinderGeometry(0.01, 0.5, 1, 10),
  }
  const batches = new Map()
  const matrix = new T.Matrix4(),
    rot = new T.Quaternion(),
    axis = V(0, 1, 0)
  function put(shape, x, y, z, w, h, d, color, id = 0, rx = 0, ry = 0, rz = 0) {
    const tag = shape + '-' + (z < -3100 ? 1 : 0)
    if (!batches.has(tag)) batches.set(tag, { shape, list: [] })
    rot.setFromEuler(new T.Euler(rx, ry, rz, 'YXZ'))
    matrix.compose(V(x, y, z), rot, V(w, h, d))
    batches.get(tag).list.push([matrix.clone(), new T.Color(color), id, rng() * 6])
  }
  function box(...args) {
    put('slab', ...args)
  }
  function tube(x, y, z, d, h, c, id = 1, rx = 0, rz = 0) {
    put(d > 65 ? 'pier' : 'cyl', x, y, z, d, h, d, c, id, rx, 0, rz)
  }
  function line(a, b, r, c = metal, id = 1, square = false) {
    const p = V(...a),
      dir = V(...b).sub(p),
      len = dir.length()
    if (len < 0.01) return
    p.addScaledVector(dir, 0.5)
    const e = new T.Euler().setFromQuaternion(rot.setFromUnitVectors(axis, dir.normalize()), 'YXZ')
    put(square ? 'slab' : 'cyl', p.x, p.y, p.z, r * 2, len, r * 2, c, id, e.x, e.y, e.z)
  }
  function cable(a, b, depth = 103, r = 1.2, c = dark, id = 1, n = 16) {
    let prev = a
    for (let i = 1; i <= n; i++) {
      const f = i / n,
        next = a.map((m, j) => m + (b[j] - m) * f)
      next[1] -= depth * 4 * f * (1 - f)
      line(prev, next, r, c, id)
      prev = next
    }
  }
  const glowData = []
  function halo(x, y, z, size, col, power = 1, pulse = 0) {
    glowData.push([[x, y, z], new T.Color(col), size, power, pulse])
  }
  // One batch of soft world-size additive glows, also visible underwater.
  function flares() {
    const geometry = new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1, 1))
    const centers = [],
      colors = [],
      data = []
    for (const [p, c, s, v, d] of glowData) {
      centers.push(...p)
      colors.push(c.r, c.g, c.b)
      data.push(s, v, d)
    }
    for (const [n, a] of [
      ['centerWS', centers],
      ['glowColor', colors],
      ['amount', data],
    ])
      geometry.setAttribute(n, new T.InstancedBufferAttribute(new Float32Array(a), 3))
    geometry.instanceCount = glowData.length
    const lights = new T.Mesh(
      geometry,
      new T.ShaderMaterial({
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
        uniforms: { time },
        vertexShader: `
        attribute vec3 centerWS,glowColor,amount;
        varying vec2 lens; varying vec3 light;
        uniform float time;
        void main(){
          vec4 p=viewMatrix*vec4(centerWS,1.);
          lens=uv-.5;
          float a=max(1.,.022*length(p.xyz)/amount.x);
          float scale=amount.x*a;
          p.xy+=lens*scale;
          light=glowColor*amount.y*exp(-length(p.xyz)/2400.)*(1.-amount.z*.66*step(.39,sin(time*2.83+centerWS.x)));
          gl_Position=projectionMatrix*p;
        }
      `,
        fragmentShader: `
        varying vec2 lens;varying vec3 light;
        void main(){
          float r=length(lens);
          float ring=(.056*exp(-11.*r)+.21*exp(-36.*r)+.18*exp(-63.*length(lens*vec2(.34,5.))))*(1.-smoothstep(.36,.5,r));
          gl_FragColor=vec4(light*ring,1.);
        }
      `,
      }),
    )
    lights.frustumCulled = false
    scene.add(lights)
  }
  function* flush(parent = scene) {
    for (const { shape, list } of batches.values()) {
      const geo = units[shape].clone(),
        m = new T.InstancedMesh(geo, architecture, list.length)
      const attr = new T.InstancedBufferAttribute(new Float32Array(list.length * 2), 2)
      // Accumulate bounds as we upload rather than rescan an entire
      // room in InstancedMesh.computeBoundingSphere on a single frame.
      geo.computeBoundingSphere()
      m.boundingSphere = new T.Sphere()
      const sphere = new T.Sphere()
      for (let i = 0; i < list.length; i++) {
        if (i % 1024 === 0) yield
        const [mat, col, id, phase] = list[i]
        m.boundingSphere.union(sphere.copy(geo.boundingSphere).applyMatrix4(mat))

        m.setMatrixAt(i, mat)
        m.setColorAt(i, col)
        attr.setXY(i, id, phase)
      }
      geo.setAttribute('tag', attr)
      parent.add(m)
    }
    batches.clear()
  }

  const labels = new Map()
  function plaque(x, y, z, w, title, caption, yaw = 0, paper = '#13292e', ink = '#d8e0d4') {
    const key = title + caption + paper + ink
    if (!labels.has(key)) {
      const map = texture(768, 300, (g, W, H) => {
        g.fillStyle = paper
        g.fillRect(0, 0, W, H)
        g.strokeStyle = g.fillStyle = ink
        g.lineWidth = 6
        g.strokeRect(10, 10, W - 20, H - 20)
        g.textAlign = 'center'
        g.textBaseline = 'middle'
        g.font = '900 ' + (caption ? 118 : 218) + 'px Helvetica, Arial, sans-serif'
        g.fillText(title, W / 2, caption ? 107 : 150, W - 58)
        if (caption) {
          g.fillRect(34, 180, W - 68, 3)
          g.font = '700 49px monospace'
          g.fillText(caption, W / 2, 235, W - 96)
        }
        g.fillStyle = 'rgb(16,18,12)'
        for (let i = 0; i < 2900; i++) {
          g.globalAlpha = rng() * 0.21
          g.fillRect(rng() * W, rng() * H, rng() * 3, rng() * 4)
        }
      })
      labels.set(
        key,
        new T.ShaderMaterial({
          uniforms: { ...architecture.uniforms, label: { value: map } },
          vertexShader: `
          varying vec3 world,normalWS,pigment;
          varying vec2 id,st,face;
          void main(){
            world=(modelMatrix*vec4(position,1.)).xyz;
            normalWS=mat3(modelMatrix)*normal;
            face=position.xy;st=uv;id=vec2(0.);pigment=vec3(.15);
            gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
          }
        `,
          fragmentShader:
            'uniform sampler2D label;varying vec2 st;' +
            architecture.fragmentShader.replace(
              'gl_FragColor=vec4(volume',
              `
          base=texture2D(label,st).rgb*(.19+daylight+.41*localY*hue);
          gl_FragColor=vec4(volume`,
            ),
        }),
      )
    }
    const sign = new T.Mesh(new T.PlaneGeometry(w, (w * 300) / 768), labels.get(key))
    sign.rotation.y = yaw
    sign.position.set(x, y, z)
    scene.add(sign)
  }
  scene.fog = new T.FogExp2(0x162c37, 0.00057)
  // Single rounded vault over a maintenance train of cast-in-place ribs.
  function dome(x, y, z, w, h, scale = 1) {
    const shape = new T.Shape()
    shape.moveTo(-w, 0)
    shape.lineTo(-w, h)
    shape.lineTo(w, h)
    shape.lineTo(w, 0)
    shape.absellipse(0, 0, w, h * 0.84, 0, pi, false, 0)
    shape.closePath()
    const id = 'arch' + w + 'x' + h
    if (!units[id])
      units[id] = new T.ExtrudeGeometry(shape, {
        depth: 1,
        steps: 1,
        curveSegments: 21,
        bevelEnabled: false,
      })
    put(id, x, y, z - scale / 2, 1, 1, scale, cement, 0)
  }
  function rail(a, b, h = 39, c = brass) {
    const x = b[0] - a[0],
      z = b[1] - a[1],
      d = Math.hypot(x, z)
    body.slab((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.abs(x) + 1.7, Math.abs(z) + 1.7, 0, h)
    const n = Math.ceil(d / 86)
    for (let i = 0; i <= n; i++) {
      const xx = a[0] + (x * i) / n,
        zz = a[1] + (z * i) / n
      tube(xx, h / 2, zz, 1.66, h, c, 1)
      box(xx, 0.72, zz, 3.8, 1.45, 3.8, metal, 2)
      tube(xx, 6.5, zz, 2.1, 2, dark, 1)
      if (i !== n && d > 32) {
        const next = [xx + x / n, h, zz + z / n]
        line([xx, h, zz], next, 1, c)
        line([xx, h * 0.51, zz], [next[0], h * 0.51, next[2]], 0.71, c)
      }
    }
    line([a[0], 2, a[1]], [b[0], 2, b[1]], 1.5, metal, 1, true)
  }
  function lantern(x, z, col = orange, height = 57) {
    tube(x, height / 2, z, 2.2, height, metal)
    tube(x, height - 2, z, 5, 1.3, dark)
    tube(x, height + 1.5, z, 3.6, 6.4, col, 4)
    tube(x, height + 5, z, 5, 0.91, metal)
    for (const s of signs) tube(x + 2.11 * s, height + 1.46, z, 0.38, 6.56, metal)
    halo(x, height + 1, z, 96, col, 1.48)
    pool(x, z, 142, col)
  }
  function rescue(x, z, axis) {
    const rx = axis === 0 ? R : 0
    put('tire', x, 26, z, 27, 27, 27, 0xe24613, 1, 0, rx)
    for (let i = 0; i < 4; i++) {
      const p = i * R
      box(
        x + Math.cos(rx) * 10.97 * Math.cos(p),
        26 + 10.97 * Math.sin(p),
        z - Math.sin(rx) * 10.97 * Math.cos(p),
        5.4,
        4.4,
        5.55,
        0xe6e1cd,
        1,
        0,
        rx,
        p,
      )
    }
    cable(
      [x - 12 * Math.cos(rx), 32, z + 12 * Math.sin(rx)],
      [x + 12 * Math.cos(rx), 32, z - 12 * Math.sin(rx)],
      24,
      0.38,
      0xd5c395,
    )
  }
  function grate(x, z, w, d) {
    box(x, -4.5, z, w, 8, d, dark, 1)
    box(x, -0.25, z, w, 0.5, d, metal, 3)
    for (const s of signs) {
      if (w >= d) {
        box(x, 0.045, z + s * (d / 2 - 4.3), w, 0.09, 1.8, 0xdea243, 1)
        box(x, -4, z + (s * d) / 2, w, 9, 1.6, metal, 1)
      } else {
        box(x + s * (w / 2 - 4.3), 0.045, z, 1.8, 0.09, d, 0xdea243, 1)
        box(x + (s * w) / 2, -4, z, 1.6, 9, d, metal, 1)
      }
    }
  }

  // These junctions span the swimming gaps between deep piles.
  // Keep a shallow steel bearing and a suspended tie at the outer edge.
  const spans = [
    [-1340, -2200],
    [-780, -5410],
    [1470, -2130],
    [-760, -960],
    [-1340, -1310],
    [-1580, -2200],
    [-1580, -2660],
    [-420, -1310],
    [860, -920],
    [1580, -1630],
    [1410, -1630],
    [1470, -2480],
    [-2160, -7140],
    [2100, -7080],
    [2100, -6620],
    [2070, -3920],
    [1450, -5110],
    [-120, -3560],
    [-1120, -6000],
    [-2430, -5410],
    [-1940, -6570],
  ]
  const { nodes, strips, rects } = walkways()
  const endcaps = []
  let fixtures = 0
  yield
  for (const [a, b, c, d] of rects)
    body.slab((a + c) / 2, (b + d) / 2, c - a + 16, d - b + 16, -9, 0, 0, 1.1)
  for (const {
    p: [x, z],
    edges,
  } of nodes) {
    if (++fixtures % 9 === 0) yield
    const n = edges.size
    box(x, -4.5, z, 66, 8, 66, metal, 1)
    box(x, -0.25, z, 66, 0.5, 66, stone, 3)
    const suspended = spans.some(([a, b]) => x === a && z === b)
    piers.push([x, z, 26, suspended])
    if (suspended) {
      tube(x, -20, z, 52, 22, metal, 1)
      tube(x, -32, z, 54, 3, brass, 1)
      body.slab(x, z, 54, 54, -34, -9, 0, 6, true)
      const h = z < -3200 ? 2020 : 1080
      const dx = edges.has('W') ? -1 : 1,
        dz = edges.has('N') ? 1 : -1
      tube(x + dx * 31, h / 2, z + dz * 31, 2, h, metal, 1)
      tube(x + dx * 31, h - 4, z + dz * 31, 9, 9, metal, 1)
      body.slab(x + dx * 31, z + dz * 31, 2, 2, 0, h, 0, 4, true)
      tube(x + dx * 31, 8, z + dz * 31, 4, 16, brass, 1)
    } else {
      tube(x, -906, z, 52, 1792, cement, 0)
      body.slab(x, z, 52, 52, -1212, -9, 0, 6, true)
    }
    if (x === -240 && z === -7360) continue
    for (const [key, dx, dz] of [
      ['N', 0, -1],
      ['S', 0, 1],
      ['W', -1, 0],
      ['E', 1, 0],
    ])
      if (!edges.has(key)) {
        const length = n === 1 ? 64 : 57
        rail(
          [x + dx * 32 - (dz * length) / 2, z + dz * 32 - (dx * length) / 2],
          [x + dx * 32 + (dz * length) / 2, z + dz * 32 + (dx * length) / 2],
          39,
          n === 1 ? 0xbb4e25 : brass,
        )
        if (n === 1 && edges.has({ N: 'S', S: 'N', E: 'W', W: 'E' }[key])) {
          endcaps.push([x, z, dx, dz])
        }
      }
    const sx = edges.has('W') ? 1 : -1,
      sz = edges.has('N') ? 1 : -1
    lantern(
      x + sx * 31,
      z + sz * 31,
      n === 1 ? red : rng() > 0.73 ? ice : orange,
      x === 0 && z === -460 ? 22 : 57,
    )
    if (n > 1) {
      const count = 3
      for (let i = -count; i <= count; i++) box(x + i * 6, 0.041, z, 0.91, 0.082, 31, 0x98896a, 2)
      for (const s of signs)
        for (const t of signs) tube(x + 25 * s, 0.13, z + 25 * t, 0.83, 0.26, metal, 2)
    }
  }
  yield
  for (const { x, z, l, u } of strips) {
    if (++fixtures % 12 === 0) yield
    const d = l - 66
    if (d <= 0) continue
    grate(x, z, u === 0 ? d : 66, u === 1 ? d : 66)
    const xw = u === 0 ? 1 : 0,
      zw = 1 - xw
    for (const s of signs) {
      const ox = x + zw * 32 * s,
        oz = z + xw * 32 * s
      // Intentionally missing rails in the drowned reaches of the second tank.
      if (((z > -3100 && rng() > 0.15) || rng() > 0.54) && !(x === 0 && z === -190 && s === 1))
        rail([ox - (xw * d) / 2, oz - (zw * d) / 2], [ox + (xw * d) / 2, oz + (zw * d) / 2])
      else {
        const n = Math.ceil(d / 106)
        for (let i = 0; i <= n; i++) {
          const v = (i / n - 0.5) * d
          box(ox + xw * v, 1, oz + zw * v, 2.55, 2.3, 2.55, brass, 1)
        }
      }
      if (d > 230 && s === 1) {
        const n = Math.ceil(d / 342)
        for (let i = 1; i < n; i++) {
          const off = (i / n - 0.5) * d
          const px = ox + xw * off,
            pz = oz + zw * off
          lantern(px, pz, z < -3100 ? 0x74cbd4 : 0xbad7db, 18)
          if (rng() > 0.68) rescue(px + xw * 36, pz + zw * 36, zw ? 0 : 1)
        }
      }
    }
  }

  yield
  function enclosure(x, y, z, w, height, d) {
    box(x, y + height, z, w + 100, 50, d, stone, 0)
    for (const s of signs) {
      box(x + s * (w / 2 + 20), y + height / 2 - 36, z, 40, height + 160, d, cement, 0)
      for (let k = 0; k < Math.floor(d / 384); k++) {
        const pos = z - d / 2 + 215 + k * 384
        box(x + s * (w / 2 - 8), y + height / 2, pos, 28, height, 64, stone)
        for (let j = 0; j < 4; j++)
          box(x + s * (w / 2 - 8), y + 110 + 11 * j, pos, 6, 7, 113, 0x547279, 2)
        const lamp = k % 3 ? 0x5ba9bc : 0xe57033
        box(x + s * (w / 2 - 26), y + 165, pos, 10, 37, 12, lamp, 4)
        halo(x + s * (w / 2 - 33), y + 165, pos, 330, lamp, 2)
      }
      for (let k = 0; k < 3; k++)
        box(x + s * (w / 2 - 12), y + 47 + k * 160, z, 19, 12, d, metal, 1)
    }
  }

  enclosure(0, 0, -1390, 3900, 1080, 3580)
  enclosure(0, 0, -5440, 5980, 2020, 4480)
  box(0, 495, 380, 3910, 1260, 40, cement)
  box(0, 940, -7660, 6050, 2230, 43, cement)
  // One of the sluices between basins is still passable.
  box(-1990, 975, -3190, 2120, 2180, 173, stone)
  box(1160, 975, -3190, 3730, 2180, 173, stone)
  box(-818, 1082, -3190, 232, 1760, 173, cement)
  for (let i = 0; i <= 6; i++) {
    const z = -3091 - i * 33
    for (const s of signs) {
      box(-818 + s * 106, 60, z, 18, 199, 13, metal, 1)
      box(-818 + s * 93, 53, z, 12, 146, 8, 0x6e5331, 5)
    }
    dome(-818, 116, z, 99, 81, 17)
  }
  for (const s of signs) {
    const z = -3190 + s * 89
    box(-818, 108, z, 209, 19, 4, dark, 1)
    box(-818, 96, z, 75, 3, 5, 0xc2faff, 4)
    pool(-818, z, 138, ice, 0.53)
    halo(-818, 94, z + 5 * s, 164, ice, 1.1)
    plaque(-818, 108, z + 2.2 * s, 43, s === 1 ? '11 / 47' : '01 / 03', '', s === 1 ? 0 : pi)
  }

  yield* rig({ box, tube, put, line, halo, pool, units, T })

  // Immense piles with raised marking bands and disappearing depth gauges.
  function tower(x, z, w, h, index) {
    piers.push([x, z, w / 2])
    tube(x, (h - 1802) / 2, z, w, h + 1802, cement, 0)
    body.slab(x, z, w, w, -1212, h, 0, 7, true)
    body.slab(x, z, w + 43, w + 43, -52, 18, 0, 6, true)
    tube(x, -17, z, w + 43, 70, stone, 0)
    for (const y of [24, 31, 118, 137, h * 0.78]) {
      tube(x, y, z, w + 5, y === 118 ? 18 : 5, y === 118 ? 0xd49045 : metal, 1)
    }
    for (let i = 0; i < 4; i++) {
      const dx = Math.sin(i * R),
        dz = Math.cos(i * R)
      const d = w / 2 + 2
      tube(x + d * dx, h / 2, z + d * dz, 7.2, h, metal, 1)
      for (const y of [54, 200, 405, h - 35]) tube(x + d * dx, y, z + d * dz, 10, 7, brass, 1)
    }
    for (const s of signs) {
      const side = s > 0 ? 0 : pi
      box(x, 260, z + s * (w / 2 + 7), w * 0.68, w * 0.7, 13, stone)
      plaque(x, 261, z + s * (w / 2 + 13.8), w * 0.6, index, '', side, '#24454b', '#90bdbe')
      box(x, 63, z + s * (w / 2 + 10), 15, 118, 10, 0xd0bf9b, 5)
      const col = index === '01' ? red : 0x90dce8
      box(x, 182, z + s * (w / 2 + 10), 40, 4.8, 8, col, 4)
      halo(x, 180, z + s * (w / 2 + 17), 288, col, 2.3)
      pool(x, z + s * (w / 2 + 12), 198, col, 0.44)
    }
  }
  for (const z of [-727, -1740, -2728]) {
    for (const x of [-1710, -1010, -94, 606, 1230]) {
      if (x === -1010 && z === -727) continue
      const n = 120
      yield
      tower(x, z, n, 1056, String(1 + Math.floor(7 * rng())).padStart(2, '0'))
    }
    for (const [a, b] of [
      [-1710, -1010],
      [-1010, -94],
      [-94, 606],
      [606, 1230],
      [1230, 1950],
    ]) {
      if (z === -727 && b === -1010) continue
      if (z === -727 && a === -1010) continue
      dome((a + b) / 2, 385, z, (b - a - 78) / 2, 648, 78)
      cable([a, 403, z + 30], [b, 403, z + 30], 98, 2.1)
      cable([a, 419, z + 35], [b, 419, z + 35], 126, 1.24)
      cable([a, 425, z + 43], [b, 425, z + 43], 158, 2.2, metal)
    }
  }
  for (const x of [-2620, -1450, 292, 1670, 2590]) {
    for (const z of [-3750, -6000, -6890]) {
      if (x === -1450 && (z === -3750 || z === -6000)) continue
      const n = z === -6000 ? 312 : 202
      yield
      tower(x, z, n, 2050, '01')
      if (z !== -6890) {
        cable([x, 602, z], [x, 602, z - (z === -3750 ? 2250 : 890)], 335, 5)
        cable([x, 631, z + 2], [x, 631, z - (z === -3750 ? 2250 : 890) + 2], 261, 2)
      }
    }
  }
  // A gantry scarred by salt. The cable ends far below the last gauge.
  yield
  function crane(x, z, run, h) {
    for (const s of signs) {
      const dz = z + s * 67
      for (const a of [-1, 1]) {
        const dx = x + a * run * 0.5
        box(dx, h * 0.5 - 65, dz, 36, h + 136, 49, stone)
        line([dx, h - 250, dz], [dx - a * 210, h, dz], 8, brass, 1, true)
      }
      box(x, h, dz, run, 25, 21, brass, 1)
      box(x, h + 115, dz, run, 14, 16, brass, 1)
      const n = Math.round(run / 74)
      for (let j = 0; j < n; j++) {
        const a = x + run * (j / n - 0.5),
          b = a + run / n
        line([a, h + 2, dz], [b, h + 114, dz], 5.5, metal, 1, true)
        line([a, h + 114, dz], [b, h + 2, dz], 4, metal, 1, true)
        if (j % 4 === 0) {
          box(a, h - 17, dz, 12, 10, 9, red, 6)
          halo(a, h - 17, dz + 9, 193, red, 1.6, 1)
        }
      }
    }
    const dx = x - 221
    box(dx, h - 25, z, 241, 53, 165, brass, 5)
    box(dx + 67, h - 95, z, 76, 89, 86, brass, 1)
    box(dx + 67, h - 88, z + 44, 66, 39, 2, 0xb9e7ed, 7)
    for (let i = -1; i <= 1; i++) box(dx + 67 + i * 18, h - 88, z + 46, 2, 45, 2, metal, 1)
    for (const s of signs) {
      tube(dx - 48, h * 0.668 - 37, z + s * 31, 4, h * 0.664 - 50, metal)
      tube(dx - 48, h * 0.45, z + s * 31, 7, 24, red, 6)
    }
    halo(dx + 67, h - 88, z + 49, 441, ice, 2.3)
  }
  crane(720, -1360, 1030, 584)
  crane(-407, -4860, 3080, 845)

  // Dry service vestibule, leading into dark. The back wall has no handle.
  for (const s of signs) {
    const x = s * 61
    body.slab(x, 6, 8, 217, -29, 132)
    box(x, 51, 6, 8, 161, 217, stone)
    for (let i = 0; i < 4; i++) {
      const z = 105 - 62 * i
      box(x - s * 6, 51, z, 6, 145, 8, metal, 1)
      box(x - s * 9, 48, z, 2, 68, 6, orange, 5)
      if (i === 3) {
        tube(x, 137, z, 13, 21, red, 6)
        halo(x, 138, z - 6, 159, red, 1.7)
      }
    }
  }
  for (const s of signs) box(s * 39, 46, 99, 42, 180, 8, cement)
  box(0, 110, 99, 36, 52, 8, cement)
  for (const s of signs) body.slab(s * 39, 99, 42, 8, -44, 133)
  body.slab(0, 99, 36, 8, 84, 134)
  body.slab(0, 117, 137, 9, -44, 131)
  box(0, 117, 8, 135, 8, 222, metal, 1)
  box(0, 109, -81, 50, 4, 8, ice, 4)
  pool(0, -81, 147, ice, 0.71)
  halo(0, 97, -81, 125, ice)
  plaque(0, 96, 94.9, 43, '1147', 'NO SURFACE ACCESS', pi)
  plaque(0, 94, -88.4, 66, 'SOUNDING', 'BOTTOM NOT DETECTED')
  box(0, 94, -89, 68, 29, 1, dark, 1)
  // The out-of-service placards always face the arriving visitor.
  for (const [x, z, dx, dz] of endcaps) {
    yield
    if (x === 0 && z === 80) continue
    const yaw = Math.atan2(-dx, -dz)
    if (x === -240 && z === -7360) continue
    box(x + dx * 32, 47, z + dz * 32, 41, 17, 1.12, metal, 1, 0, yaw)
    const p = rng() > 0.5
    plaque(
      x + dx * 31,
      47,
      z + dz * 31,
      40,
      p ? 'DANGER' : 'CLOSED',
      p ? 'NO BOTTOM' : 'BERTH EMPTY',
      yaw,
      p ? '#83210d' : '#1f3437',
      '#f7deb9',
    )
  }
  // A freight lift in the far berth has already been called to floor one.
  const ex = -240,
    ez = -7360
  for (const s of signs) {
    box(ex, 45, ez + s * 42, 92, 138, 8, teal, 1)
    box(ex - 39, 51, ez + s * 36, 7, 104, 8, brass, 5)
    box(ex, 85, ez + s * 37, 71, 19, 1.8, metal, 1)
    for (let j = 0; j < 8; j++) box(ex - 28 + j * 8, 85, ez + s * 35, 5, 2, 1.3, dark, 1)
  }
  for (const s of signs) body.slab(ex, ez + s * 42, 92, 8, -24, 113)
  body.slab(ex + 31, ez, 3, 78, 84, 110)
  for (const s of signs) body.slab(ex + 31, ez + s * 27, 3, 18, -20, 101)
  body.slab(ex + 44, ez, 4, 84, -20, 119)
  box(ex + 38, 51, ez, 5, 139, 84, teal, 1)
  box(ex, 108, ez, 90, 8, 92, metal, 1)
  box(ex, 96, ez, 56, 1, 6, ice, 4)
  for (const s of signs) box(ex + 31, 41, ez + s * 27, 3, 85, 18, 0x506b6a, 1)
  box(ex + 31, 94, ez, 3, 20, 72, metal, 1)
  for (const s of signs) {
    box(ex + 29, 41, ez + 23 * s, 1.25, 82, 3.5, brass, 2)
    box(ex - 44, 51, ez + 33 * s, 8, 105, 8, 0x39332b, 1)
    box(ex - 49, 43, ez + 33 * s, 2, 53, 5, 0xc5dddc, 2)
    for (let k = 0; k < 6; k++)
      box(
        ex - 50,
        29 + 5 * k,
        ez + 33 * s,
        1.3,
        2.2,
        2.2,
        k === 1 ? orange : metal,
        k === 1 ? 4 : 2,
      )
    tube(ex - 32, 1007, ez + 33 * s, 1.8, 1807, metal)
    tube(ex + 31, 1007, ez + 33 * s, 1.8, 1807, metal)
    tube(ex - 32, 115, ez + 33 * s, 6, 10, brass)
    tube(ex + 31, 115, ez + 33 * s, 6, 10, brass)
  }
  box(ex - 44, 103, ez, 13, 17, 81, metal, 1)
  box(ex - 51, 104, ez, 2, 12, 23, dark, 1)
  box(ex - 52.7, 104, ez, 1, 10, 1, red, 4)
  for (const y of [101, 104, 107]) box(ex - 52, y, ez + 2, 1, 1, 5, red, 4)
  tube(ex - 46, 118, ez, 9, 13, orange, 6)
  halo(ex - 53, 121, ez, 177, orange, 1.81, 1)
  halo(ex - 54, 105, ez, 37, red, 2.3, 0)
  plaque(ex + 29, 94, ez, 32, '07', '1147 ASTER', -R)
  halo(ex + 21, 94, ez, 75, ice, 0.63)
  pool(ex, ez, 216, ice, 0.83)

  // Maintenance ports, return channels and parabolic outfalls at the
  // perimeter. No stack of alpha planes over the water. A single foam cap
  // and ballistic particle streams cover each visible outlet.
  yield
  const drains = []
  function spillway(x, z, dir, num) {
    box(x, 183, z, 352, 420, 37, stone, 0)
    box(x, 169, z + dir * 21, 306, 307, 16, dark, 1)
    const y = 156
    tube(x, y, z + dir * 54, 267, 82, metal, 1, R)
    tube(x, y, z + dir * 96, 242, 7, 0x030809, 1, R)
    put('rim', x, y, z + dir * 94, 266, 266, 266, brass, 1)
    put('rim', x, y, z + dir * 100, 222, 222, 222, metal, 2)
    for (let j = 0; j < 16; j++) {
      const angle = (j * pi) / 8
      tube(x + Math.cos(angle) * 124, y + Math.sin(angle) * 124, z + dir * 104, 7, 10, metal, 2, R)
    }
    for (let j = -4; j <= 4; j++) {
      const dx = j * 22
      box(x + dx, y, z + dir * 99, 6, 2 * Math.sqrt(112 * 112 - dx * dx), 6, metal, 1)
    }
    box(x, 338, z + dir * 23, 156, 63, 15, metal, 1)
    plaque(x, 338, z + dir * 31, 147, num, 'CIRCULATION', dir > 0 ? 0 : pi)
    for (const s of signs) {
      box(x + s * 151, 183, z + dir * 35, 13, 351, 26, 0xbb7f48, 5)
      box(x + s * 152, 142, z + dir * 55, 9, 51, 12, ice, 4)
      halo(x + s * 152, 142, z + dir * 62, 366, ice, 1.1)
    }
    const landing = z + dir * 154
    pool(x, landing, 262, 0x95d1dc, 0.46)
    drains.push([x, z + dir * 94, dir])
  }
  yield
  spillway(-1266, -3088, 1, '01')
  spillway(1012, -3088, 1, '02')
  yield
  spillway(-2642, -3300, -1, '03')
  spillway(2450, -3300, -1, '04')
  yield
  spillway(-1760, -7622, 1, '05')
  spillway(854, -7622, 1, '06')

  function runOff() {
    const streams = new T.BufferGeometry()
    const loc = [],
      phase = []
    for (const [x, z, dir] of drains)
      for (let j = 0; j < 960; j++) {
        const u = rng() * 2 - 1
        loc.push(x + u * 48, dir, z)
        phase.push(rng(), rng(), rng())
      }
    streams.setAttribute('position', new T.Float32BufferAttribute(loc, 3))
    streams.setAttribute('phase', new T.Float32BufferAttribute(phase, 3))
    const spray = new T.Points(
      streams,
      new T.ShaderMaterial({
        uniforms: { time },
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        vertexShader: `
        attribute vec3 phase;
        uniform float time;varying float strength;
        void main(){
          float u=fract(phase.y+time*(.96+phase.x*.34));
          float f=u*1.6;
          vec3 q=vec3(position.x,65.+17.*phase.z,position.z);
          if(f<1.) {
            q.z+=position.y*f*(54.+16.*phase.x);
            q.y-=(q.y+14.)*f*f;
            strength=.058;
          }else{
            float p=(f-1.)/.6;
            q.z+=position.y*(55.+phase.z*12.+p*(120.*phase.x-60.));
            q.x+=sin(phase.x*48.)*p*43.;
            q.y=-13.+(78.+69.*phase.z)*p*(1.-p);
            strength=.038*(1.-p);
          }
          gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);
          strength*=exp(-gl_Position.w*.00085);
          gl_PointSize=clamp((6500.+phase.x*9900.)/gl_Position.w,1.,42.);
        }
      `,
        fragmentShader: `
        varying float strength;
        void main(){
          gl_FragColor=vec4(.49,.71,.82,strength*(1.-smoothstep(.04,.5,length(gl_PointCoord-.5))));
        }
      `,
      }),
    )
    spray.frustumCulled = false
    scene.add(spray)
  }
  runOff()
  yield

  // A pressure gauge large enough to be read from the opposite bank.
  // All three instruments are fixed at the same pressure.
  for (const [x, z, r] of [
    [0, -3080, 89],
    [-2050, -7620, 95],
    [1490, -7620, 238],
  ]) {
    const y = 120 + r
    box(x, y, z, r * 2.36, r * 2.36, 42, metal, 1)
    tube(x, y, z + 42, r * 2, 52, stone, 2, R)
    tube(x, y, z + 69, r * 1.93, 4, 0xeff2d9, 7, R)
    put('rim', x, y, z + 68, r * 2.14, r * 2.14, r * 2.14, metal, 2)
    for (let j = 0; j <= 32; j++) {
      const a = ((j - 16) * 0.076 * pi) / 3
      const dx = Math.sin(a),
        dy = Math.cos(a)
      const maj = j % 4 === 0
      const l = r * (maj ? 0.72 : 0.82)
      line(
        [x + dx * l, y + dy * l, z + 73],
        [x + dx * r * 0.89, y + dy * r * 0.89, z + 73],
        maj ? 2.1 : 1.1,
        j > 22 ? red : dark,
        1,
        true,
      )
    }
    tube(x, y, z + 75, r * 0.12, 11, dark, 1, R)
    box(x + 0.32 * r, y + 0.21 * r, z + 77, r * 0.82, r * 0.057, 2, red, 1, 0, 0, 0.58)
    plaque(x, y - r * 0.31, z + 74, r * 0.78, '0 1', 'BAR', 0, '#243139', '#e8f2e1')
    box(x, y - r * 0.31, z + 72, r * 0.76, r * 0.3, 2, metal, 1)
    halo(x, y, z + 103, 9 * r, ice, 0.32)
    pool(x, z + 88, 234, ice, 0.56)
  }

  // The control room behind the last berth has a perfectly domestic
  // front door in the middle of the flooded wall, high above the gauge.
  for (const [x, z, count] of [
    [-1348, -7617, 5],
    [386, -3098, 4],
    [-740, -7617, 2],
  ]) {
    for (let i = 0; i < count; i++) {
      const px = x + i * 117,
        y = 243 + (i % 2) * 13
      box(px, y, z, 110, 124, 79, cement, 0)
      box(px, y, z + 42, 98, 114, 12, teal, 1)
      box(px - 21, y, z + 49, 41, 87, 4, brass, 1)
      box(px - 21, y, z + 52, 36, 82, 3, 0xe3d6bc, 7)
      for (const v of [-1, 1]) box(px - 21, y + v * 18, z + 54, 26, 25, 3, 0xa2b2ac, 7)
      tube(px - 7, y - 6, z + 58, 4, 5, dark, 1, R)
      box(px + 22, y, z + 49, 37, 42, 9, 0x182c32, 1)
      for (const t of signs)
        for (const s of signs) {
          const k = i % 3 === 1 ? 0xffb556 : 0x527888
          box(px + 22 + t * 8.7, y + s * 10, z + 55, 15, 18, 2, k, 7)
        }
      box(px, y - 53, z + 48, 114, 12, 54, metal, 1)
      box(px, y + 50, z + 52, 108, 6, 41, metal, 1)
      box(px - 21, y + 46, z + 53, 24, 3, 3, 0xfff2b9, 4)
      halo(px - 21, y + 44, z + 61, 159, orange, 1)
    }
  }

  // An abandoned diving bell in deep water. The chair in its centre is
  // facing the wrong way. Suspended over the far dead-end walk.
  function bell(x, z) {
    const y = 57
    tube(x, y - 32, z, 111, 15, brass, 5)
    tube(x, y + 68, z, 122, 15, teal, 1)
    tube(x, y + 58, z, 101, 4, orange, 4)
    halo(x, y + 51, z, 234, orange, 0.65)
    pool(x, z, 245, orange, 0.68)
    put('world', x, y + 74, z, 117, 62, 117, teal, 1)
    for (let j = 0; j < 20; j++) {
      const a = (j * pi) / 10
      if (Math.cos(a) > 0.78) continue
      tube(x + 52 * Math.sin(a), y + 19, z + 52 * Math.cos(a), 2.5, 93, metal, 2)
    }
    for (const s of signs) {
      line([x + s * 39, y + 74, z], [x + s * 20, y + 144, z], 2.4, metal)
      tube(x + s * 20, 1073, z, 2.4, 1780, metal)
    }
    put('tire', x, y + 146, z, 54, 54, 54, metal, 2)
    box(x, y - 5, z, 21, 2, 19, teal, 1)
    box(x, y + 7, z + 8, 21, 24, 2, teal, 1)
    for (const t of signs)
      for (const s of signs) tube(x + s * 9, y - 15, z + t * 7, 1.07, 19, dark, 1)
    for (let i = 0; i < 28; i++)
      tube(x + 50 * Math.cos((i * F) / 28), y - 23, z + 50 * Math.sin((i * F) / 28), 2, 3, dark, 2)
    tube(x, y + 35, z - 46, 24, 4, dark, 2, R)
    tube(x, y + 35, z - 43, 20, 4, ice, 4, R)
    box(x, y - 34, z + 60, 68, 18, 12, dark, 1)
    plaque(x, y - 34, z + 67, 54, 'RESERVED', '07  /  ASTER')
  }
  bell(-1240, -5034)
  bell(2310, -4580)

  yield
  yield* flush()
  yield
  flares()

  // Submerged pilings and gauge marks stay visible through the surface.
  const foundations = new T.Group()
  scene.add(foundations)
  box(0, -1812, -3600, 6210, 26, 8230, 0x000000, 0)
  // Blackout shell. The perimeter continues at least two optical ranges beyond
  // the deep swimming band.
  box(0, -968, 380, 3910, 1666, 40, cement)
  box(0, -988, -7660, 6050, 1626, 43, cement)
  box(-1990, -958, -3190, 2120, 1686, 173, stone)
  box(1160, -958, -3190, 3730, 1686, 173, stone)
  for (const s of signs) {
    box(s * 1970, -959, -1390, 40, 1686, 3580, cement)
    box(s * 3010, -959, -5440, 40, 1686, 4480, cement)
  }
  for (const {
    p: [x, z],
  } of nodes) {
    if (++fixtures % 9 === 0) yield
    if (spans.some(([a, b]) => x === a && z === b)) continue
    for (let i = 0; i < 6; i++) {
      const y = -49 - 212 * i
      tube(x, y, z, 56, 9, metal, 14)
      tube(x, y - 8, z, 55, 2, i % 2 ? 0x288888 : 0xc4381c, 13)
      box(x, y - 43, z + 26, 12, 57, 2, 0xc57d32, 5)
      for (let j = 0; j < 5; j++) box(x, y - 25 - 9 * j, z + 27.15, j % 2 ? 4 : 8, 1, 0.9, ice, 4)
    }
  }
  // Pilot lamps threading down from the broken handrail. Far below, a
  // submerged intake has a steel cage and a second row of witness lights.
  for (const [x, z] of [
    [103, -308],
    [-762, -3203],
    [-485, -5050],
  ]) {
    const cold = 0x86cbd1
    tube(x, -654, z, 7, 1116, metal)
    body.slab(x, z, 7, 7, -1212, -96)
    for (let i = 0; i < 10; i++) {
      const y = -112 - 106 * i
      tube(x, y, z, 15, 24, metal, 15)
      tube(x, y, z, 16, 4, cold, 12)
      tube(x, y + 9, z, 17, 2, brass)
      for (const s of signs) box(x + s * 6, y, z + 6, 2.1, 14, 2.1, dark)
    }
    const cx = x + 111
    tube(cx, -1195, z, 196, 34, metal)
    body.slab(cx, z, 196, 196, -1212, -1178, 0, 6, true)
    for (const [r, y] of [
      [190, -1177],
      [162, -1175],
      [145, -1174],
      [137, -1174],
    ])
      put('rim', cx, y, z, r, r, 61, r === 145 ? cold : brass, r === 145 ? 2 : 1, R)
    for (let i = -5; i <= 5; i++)
      box(cx + i * 11, -1175, z, 4, 6, 2 * Math.sqrt(61 ** 2 - (i * 11) ** 2), dark)
  }
  yield* flush(foundations)

  yield
  condensate(T, scene, rng, architecture.uniforms)
  const beast = yield* animal(scene, architecture, rng)
  let clock = 0
  const inside = (x, z, margin = 0) =>
    (x >= -240 && x <= -208 && Math.abs(z + 7360) < 12) ||
    rects.some(
      (a) => x >= a[0] - margin && z >= a[1] - margin && x <= a[2] + margin && z <= a[3] + margin,
    )
  const meeting = encounter(
    beast,
    visitor.value,
    eye.value,
    piers,
    inside,
    surf.value,
    caudal.value,
    dorsal.value,
    (p, dx, dz) => world.swimming && !world.climbing && world.move(p, dx, dz),
  )
  const wake = createWake(scene, water, beast, piers)
  const portals = [threshold(0, 0, 95, 0, -1), threshold(-210, 0, -7360, -1, 0)]
  const world = {
    portals,
    controls: {},
    wading: 0,
    submerged: false,
    swimming: false,
    preview(proxy, port, dt = 0) {
      time.value = clock += Math.min(0.12, dt)
      viewWater(null, 0)
    },
    ripple: viewWater.ripple,
    scene,
    zone: 'Sounding',
    encounter: meeting.result,
    swimmerRig: beast,
    breakers: wake.events,
    iris: eye.value,
    visitor: visitor.value,
    water: true,
    depth: 0.94,
    pulse: 0,
    enter(camera) {
      clock = 0
      meeting.reset()
      wake.reset()
      camera.position.set(0, 61, 31)
      camera.rotation.set(-0.075, 0, 0, 'YXZ')
      world.update(camera, 0)
    },
    update(camera, dt) {
      clock += Math.min(dt, 0.12)
      time.value = clock
      body.update(camera, dt)
      viewWater(world, dt, camera)
      const { x, z } = camera.position
      world.zone = z < -3300 ? 'Abyssal reserve' : 'Sounding'
      world.depth = 0.9 + 0.1 * T.MathUtils.clamp(-z / 7360, 0, 1)
      world.pulse = meeting.update(
        camera,
        dt,
        world.submerged,
        clock,
        world.swimming && world.eyeDepth > -15 && !world.climbing,
      )
      wake.update(dt, meeting.result)
      return through(camera.position, portals[1])
    },
  }
  body.bind(world)
  return world
}
