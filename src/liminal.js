import { lightPool } from './liminalCaustics.js'
import { section } from './liminalJoins.js'
import { blockers, lightAtlas, wax } from './liminalLight.js'
import { immersionFx } from './liminalWater.js'
import { clockCourt, courtSurface, courtBounds } from './liminalCourt.js'
import { motion } from './liminalMotion.js'
import { threshold, through } from './liminalDoors.js'
// The Seam • an independent scene reached through the studio wardrobe.
// The address grid is in inches like the apartment. Nothing in the model,
// survey, furnishing layers, or GLB is modified by this world.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { surface, constructPool, decalMaterial } from './liminalSurface.js'
import { connected } from './liminalPlan.js'
import { construct } from './liminalRooms.js'

const titles = [
  'Alterations',
  'The claims office',
  'Vacancy',
  'Municipal baths',
  'Laundry service',
  'Tomorrow’s birthday',
  'Deep storage',
  'The other side',
]
const heights = [108, 103, 140, 270, 159, 222, 345, 504]
const width = 720
const half = width / 2
// Per-room streams preserve reviewed placements when an earlier scene changes.
const placementSeeds = [
  4179923193, 1239779885, 111293738, 1752049957, 3316104821, 1446656010, 1687788038, 1309528819,
  1130827331, 3162830611, 3595959496, 2991013376, 80448874, 3914041920, 576784017, 190292815,
  3426850476, 1212686147, 3404728257, 3071865736, 1930752538, 805635693, 266934421, 1444878296,
  1775865444, 2183931105, 2052237405, 872680387, 2116945538, 1973158762, 2493333442, 3436297631,
  1884527149, 2805404909, 117536795, 1789224754, 888831314, 1472139527, 3066526757, 653077407,
  2406665934,
]

function painted(w, h) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return c.getContext('2d')
}

export function liminal(items = []) {
  const cells = constructCells(items)
  let next
  do {
    next = cells.next()
  } while (!next.done)
  return next.value
}

export function* constructCells(items = [], photons) {
  let seed = 37113
  const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  const scene = new T.Scene()
  scene.background = new T.Color(0x584a2c)
  scene.add(new T.HemisphereLight(0xfffac9, 0xb38763, 1.51))
  const bulb = new T.PointLight(0xffe9bb, 5850, 218, 2)
  bulb.position.set(0, 90, -31)
  scene.add(bulb)
  const oc = painted(1024, 1638)
  oc.fillStyle = 'white'
  oc.fillRect(0, 0, oc.canvas.width, oc.canvas.height)
  oc.scale(oc.canvas.width / 3600, oc.canvas.height / 5760)
  oc.translate(1800, 5400)
  oc.fillStyle = 'black'
  const occupancy = new T.CanvasTexture(oc.canvas)
  occupancy.flipY = false
  const clock = { value: 0 }
  const material = surface(occupancy, clock, random)
  const decal = decalMaterial(material.uniforms.grain)
  const plane = new T.PlaneGeometry()
  const water = yield* constructPool(clock)
  water.position.y = -4
  const inPool = (x, z) => x < 1800 && Math.abs(z + 2160) < 358
  const body = motion({
    ground: (x, z) => (inPool(x, z) ? -145 : 0),
    inside: (x, z) => (Math.abs(x) < 1792 && z > -5392 && z < 352) || courtBounds(x, z),
    water: (x, z) =>
      inPool(x, z)
        ? -4 +
          0.31 * Math.sin(x * 0.042 + z * 0.068 - clock.value * 1.8) +
          0.19 * Math.cos(x * 0.11 - z * 0.05 + clock.value * 1.67)
        : -1e6,
  })
  scene.add(water)
  const viewWater = immersionFx(scene, water, material.uniforms, clock)
  const geometry = {
    slab: new T.BoxGeometry(),
    bevel: new RoundedBoxGeometry(1, 1, 1, 1, 0.014),
    cushion: new RoundedBoxGeometry(1, 1, 1, 3, 0.075),
    barrel: new T.CylinderGeometry(0.5, 0.5, 1, 20),
    dial: new T.CylinderGeometry(0.5, 0.5, 1, 80),
    bezel: new T.TorusGeometry(0.481, 0.019, 10, 80),
    orb: new T.SphereGeometry(0.5, 16, 10),
    pin: new T.CylinderGeometry(0.5, 0.5, 1, 8, 1, true),
    bead: new T.SphereGeometry(0.5, 8, 6),
    hoop: new T.TorusGeometry(0.43, 0.07, 10, 32),
    tube: new T.TorusGeometry(0.473, 0.027, 8, 36),
    cone: new T.CylinderGeometry(0.22, 0.5, 1, 20),
  }
  const lamps = []
  const shadow = blockers()
  const cells = [],
    updates = [],
    marks = new Map()
  const matrix = new T.Matrix4(),
    axis = new T.Vector3(0, 1, 0),
    turn = new T.Quaternion()
  function obstruct(x, z, w, d, lo = -160, hi = 99) {
    body.slab(x, z, w, d, lo, hi)
    oc.fillRect(x - w * 0.5, z - d * 0.5, w, d)
  }
  function sign(text, sub, paper, ink) {
    const id = [text, sub, paper, ink].join('|')
    if (!marks.has(id)) {
      const g = painted(512, 160)
      g.fillStyle = paper
      g.fillRect(0, 0, 512, 160)
      g.strokeStyle = g.fillStyle = ink
      g.lineWidth = 3
      g.strokeRect(9, 9, 494, 142)
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.font = 'bold 68px Helvetica,Arial,sans-serif'
      g.fillText(text, 256, sub ? 60 : 83, 462)
      if (sub) {
        g.font = 'bold 25px Helvetica,Arial,sans-serif'
        g.fillText(sub, 256, 116, 450)
      }
      const m = new T.CanvasTexture(g.canvas)
      m.colorSpace = T.SRGBColorSpace
      m.anisotropy = 4
      const type = new T.MeshBasicMaterial({
        map: m,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -2,
      })
      marks.set(id, type)
    }
    return marks.get(id)
  }
  let court
  const courtShader = courtSurface(material)
  for (let i = 0; i <= 40; i++) {
    seed = placementSeeds[i]
    const annex = i === 40
    const row = annex ? 8 : Math.floor(i / 5)
    const col = (i % 5) - 2
    const ox = annex ? 1800 : col * width,
      oz = annex ? -1440 : -row * width,
      h = annex ? 944 : heights[row]
    const group = new T.Group()
    group.name = annex ? 'The Clock Court' : titles[row] + ' • ' + col
    group.position.set(ox, 0, oz)
    scene.add(group)
    if (annex) court = group
    else cells.push(group)
    const batches = {}
    const decals = []
    function shade(x, y, z, w, d, strength, style = 0, yaw = 0) {
      turn.setFromEuler(new T.Euler(style === 1 ? 0 : -Math.PI / 2, yaw, 0, 'YXZ'))
      matrix.compose(new T.Vector3(x, y, z), turn, new T.Vector3(w, d, 1))
      decals.push({ pose: matrix.clone(), strength, style })
    }
    // All repeated architecture, metalwork and furniture are instance data.
    function light(x, y, z, c, radius, strength = 1, w = 6, d = 6, fixture = false) {
      if (annex) return
      lamps.push({
        x: x + ox,
        y,
        z: z + oz,
        c: new T.Color(c).multiplyScalar(strength),
        radius,
        w,
        d,
        row,
        fixture,
      })
    }
    const put = (shape, x, y, z, w, l, d, c, id = 0, rx = 0, ry = 0, rz = 0) => {
      if (
        !annex &&
        y - l * 0.5 < 2 &&
        y + l * 0.5 > 4 &&
        !rx &&
        !rz &&
        !ry &&
        (shape === 'slab' || shape === 'bevel') &&
        (w > 8 || d > 8)
      )
        shadow.stamp(x + ox, z + oz, w, d, y + l * 0.5)
      if (id === 11) {
        const power = Math.min(1.1, Math.max(0.3, Math.sqrt(w * d) / 30))
        light(x, y, z, c, Math.max(110, y * 1.28 + 72), power, ry ? d : w, ry ? w : d, true)
      }
      if (!batches[shape]) batches[shape] = []
      turn.setFromEuler(new T.Euler(rx, ry, rz, 'YXZ'))
      matrix.compose(new T.Vector3(x, y, z), turn, new T.Vector3(w, l, d))
      batches[shape].push({ pose: matrix.clone(), paint: new T.Color(c), id })
    }
    const box = (...args) => put('slab', ...args)
    // Small fittings share the geometry batches but leave the seeded
    // placement stream for the rest of the maze unchanged.
    function fitting(shape, ...args) {
      put(shape, ...args)
      batches[shape].at(-1).phase = 0
    }
    const ball = (...args) => put(Math.max(...args.slice(3, 6)) < 6 ? 'bead' : 'orb', ...args)
    const cyl = (x, y, z, w, l, c, id = 0) => put('barrel', x, y, z, w, l, w, c, id)
    function rod(a, b, r, c, id = 0, square = false) {
      const p = new T.Vector3(...a),
        v = new T.Vector3(...b).sub(p)
      const l = v.length()
      if (l < 0.001) return
      p.addScaledVector(v, 0.5)
      const rot = new T.Euler().setFromQuaternion(
        turn.setFromUnitVectors(axis, v.normalize()),
        'YXZ',
      )
      put(
        square ? 'slab' : r < 1.3 ? 'pin' : 'barrel',
        p.x,
        p.y,
        p.z,
        r * 2,
        l,
        r * 2,
        c,
        id,
        rot.x,
        rot.y,
        rot.z,
      )
    }
    function path(points, r, c, id = 0, steps = 18) {
      const samples = new T.CatmullRomCurve3(points.map((x) => new T.Vector3(...x))).getPoints(
        steps,
      )
      for (let i = 1; i < samples.length; i++)
        rod(samples[i - 1].toArray(), samples[i].toArray(), r, c, id)
    }
    function caption(x, y, z, w, text, sub = '', paper = '#17352c', ink = '#fff7d0', yaw = 0) {
      const tag = new T.Mesh(new T.PlaneGeometry(w, (w * 160) / 512), sign(text, sub, paper, ink))
      tag.position.set(x, y, z)
      tag.rotation.y = yaw
      group.add(tag)
      return tag
    }
    function slab(x, z, w, d, lo, hi, angle, radius) {
      return body.slab(ox + x, oz + z, w, d, lo, hi, angle, radius)
    }
    if (!annex) slab(0, 0, 720, 720, h, h + 4)
    function block(x, z, w, d) {
      obstruct(ox + x, oz + z, w, d)
    }
    function solid(x, y, z, w, l, d, c, id = 0) {
      box(x, y, z, w, l, d, c, id)
      obstruct(ox + x, oz + z, w, d, y - l * 0.5, y + l * 0.5)
    }
    const build = annex ? clockCourt : construct
    build({
      light,
      material: courtShader,
      custom: (name, geo) => {
        geometry[name] = geo
      },
      row,
      col,
      h,
      group,
      random,
      items,
      put,
      fitting,
      box,
      ball,
      cyl,
      rod,
      path,
      block,
      slab,
      tracks: body.tracks,
      solid,
      shade,
      caption,
      updates,
    })
    if (decals.length) {
      const mesh = new T.InstancedMesh(plane, decal, decals.length)
      decals.forEach(({ pose, strength, style }, i) => {
        mesh.setMatrixAt(i, pose)
        mesh.setColorAt(i, new T.Color(strength, style, 0))
      })
      group.add(mesh)
    }
    for (const [shape, instances] of Object.entries(batches)) {
      const g = geometry[shape].clone()
      const mesh = new T.InstancedMesh(g, annex ? courtShader : material, instances.length)
      mesh.name = shape
      const kind = new T.InstancedBufferAttribute(new Float32Array(instances.length * 4), 4)
      g.setAttribute('kind', kind)
      const rounded = shape === 'bevel' || shape === 'cushion'
      instances.forEach(({ pose, paint, id, phase }, i) => {
        mesh.setMatrixAt(i, pose)
        mesh.setColorAt(i, paint)
        kind.setXYZW(i, rounded ? id + 32 : id, row, h, phase ?? random() * 6.28)
      })
      // Bounds are static. Compute while building, not on the first visible frame.
      mesh.computeBoundingSphere()
      group.add(mesh)
      if(instances.length > 350) yield i
    }
    yield i
  }
  material.uniforms.photons = { value: yield* lightPool(photons) }
  material.uniforms.fixtures = { value: yield* lightAtlas(lamps) }
  material.uniforms.shadowHeight = { value: shadow.tex }
  wax(scene, material, water, court)
  occupancy.needsUpdate = true
  // Dust drifting through the shafts of light, recycled around the viewer.
  const particles = new T.BufferGeometry()
  particles.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      Array.from({ length: 1950 }, () => random() * 540 - 270),
      3,
    ),
  )
  const dust = new T.Points(
    particles,
    new T.ShaderMaterial({
      uniforms: { clock },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `
      uniform float clock; varying float alpha;
      void main(){
        vec3 p=position+vec3(sin(clock*.42+position.x)*4.,clock*-2.+sin(position.z+clock)*.7,cos(clock*.7+position.y)*2.);
        vec3 v=mod(p-cameraPosition+270.,540.)-270.;
        gl_Position=projectionMatrix*viewMatrix*vec4(v+cameraPosition,1.);
        alpha=.33*(1.-smoothstep(40.,258.,length(v)))*smoothstep(5.,25.,length(v));
        vec3 q=v+cameraPosition-vec3(1106.,170.,-3515.);
        q.yz+=q.x*vec2(.46,.24);
        float light=(1.-smoothstep(23.,64.,length(q.yz)))*step(0.,q.x)*step(q.x,390.);
        alpha=clamp(alpha*(1.+3.*light),0.,.78);
        gl_PointSize=clamp((176.+light*145.)/gl_Position.w,1.,7.);
      }
    `,
      fragmentShader: `
      varying float alpha;
      void main(){gl_FragColor=vec4(1.,.9,.64,alpha*(1.-smoothstep(.06,.5,length(gl_PointCoord-.5))));}
    `,
    }),
  )
  dust.frustumCulled = false
  scene.add(dust)
  function show(x, z, camera) {
    court.visible = markVisible(cells, x, z, camera)
    water.visible = false
    for (let n=15;n<20;n++) water.visible ||= cells[n].visible
  }
  const portals = [
    { ...threshold(0, 0, 35, 0, -1), h: 80 },
    { ...threshold(0, 0, -5338, 0, 1), spill: true },
  ]
  const world = {
    scene,
    portals,
    controls: {},
    wading: 0,
    submerged: false,
    swimming: false,
    preview(camera, portal, dt = 0) {
      clock.value += Math.min(0.12, dt)
      // Use the projected eye, including its lateral displacement. A fixed
      // eye on the sill gives a different visibility cone on the last step.
      const {x,z}=camera.position
      show(portal ? T.MathUtils.clamp(x,-352,352) : x, portal ? (portal.nz < 0 ? Math.min(z,350) : Math.max(z,-5390)) : z, camera)
      viewWater(null, 0)
    },
    zone: titles[0],
    get clock() {
      return clock.value
    },
    water: false,
    depth: 0,
    enter(camera) {
      camera.position.set(0, 61, 14)
      camera.rotation.set(-0.086, 0, 0, 'YXZ')
      world.update(camera, 0)
    },
    ripple: viewWater.ripple,
    atGrade: body.atGrade,
    update(camera, dt) {
      body.update(camera, dt)
      viewWater(world, dt, camera)
      const { x, z } = camera.position
      const row = Math.min(7, Math.max(0, Math.floor((half - z) / width)))
      world.zone = titles[row]
      world.space = row * 5 + 2 + Math.round(x / 720)
      world.depth = T.MathUtils.clamp(-z / 5040, 0, 1)
      world.water = row === 3 && x < 1800
      if (x >= 1800) {
        world.zone = x > 3096 ? 'The key exchange' : 'The Clock Court'
        world.space = x > 3096 ? 41 : 40
      }
      clock.value += Math.min(0.12, dt)
      // Planar visibility is also valid in the water's reflected camera.
      show(x, z, camera)
      world.sight = 0
      for (const tick of updates) tick(clock.value, x, z, world, camera, dt)
      return through(camera.position, portals[1])
    },
  }
  body.bind(world)
  return world
}

// Restrict further visibility to the surviving angular wedge through the
// previous door. A horizontal reflection preserves azimuth, including
// tilted views. Expand to the full horizon if the view includes a pole.
function markVisible(cells, x, z, camera) {
  for (const c of cells) c.visible = false
  const { PI } = Math
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a))
  function visit(i, j, angle, spread, depth) {
    if (i < 0 || i >= 5 || j < 0 || j >= 8 || depth > 11) return
    const cell = cells[i + j * 5]
    const u = cell.position.x - x,
      v = cell.position.z - z
    // A ray can traverse the complete grid along the guest corridor.
    // A radius cutoff used to make the end wall disappear mid-stride.
    // Backtracking is excluded below, so only the aperture matters.
    cell.visible = true
    const pass = (a, b, dx, dz) => {
      if (!connected(j, i - 2, dx, dz)) return
      // Exclude backtracking. The camera must lie on the inner side.
      if (a * dx + b * dz < 0 || (depth && a * dx + b * dz < 0.01)) return
      const radius = section(j, i - 2, dx || dz, !!dz)[0] + 4
      const normal = Math.atan2(dz, dx)
      const lo = wrap(Math.atan2(b - radius * dx, a + radius * dz) - normal)
      const hi = wrap(Math.atan2(b + radius * dx, a - radius * dz) - normal)
      const mid = normal + (lo + hi) * 0.5
      const half = Math.abs(hi - lo) * 0.5
      let left = -half,
        right = half
      if (spread < PI) {
        const direction = wrap(angle - mid)
        left = Math.max(left, direction - spread)
        right = Math.min(right, direction + spread)
      }
      if (right > left)
        visit(i + dx, j - dz, mid + (left + right) * 0.5, (right - left) * 0.5, depth + 1)
    }
    pass(u + half, v, 1, 0)
    pass(u - half, v, -1, 0)
    pass(u, v + half, 0, 1)
    pass(u, v - half, 0, -1)
  }
  let direction = 0,
    angle = PI
  if (camera?.isPerspectiveCamera) {
    const pitch = Math.abs(camera.rotation.x),
      v = Math.tan((camera.fov * PI) / 360) / camera.zoom
    const nearest = Math.cos(pitch) - v * Math.sin(pitch)
    direction = -PI / 2 - camera.rotation.y
    if (nearest > 0.12) angle = Math.atan2(v * camera.aspect, nearest) + 0.085
  }
  // Project the annex mouth into the same visibility cone as the other
  // doors. Keep the actual eye for the long view back through the hotel.
  // The old fallback opened every hotel room from a fictitious eye at the door.
  const dx = 1800 - x,
    dz = -1440 - z
  const heading = Math.atan2(dz, dx)
  const aperture = Math.asin(Math.min(1, 58 / Math.max(1, Math.hypot(dx, dz)))) + 0.015
  const shift = wrap(direction - heading)
  const visible = Math.abs(shift) < angle + aperture || Math.hypot(dx, dz) < 65
  if (x >= 1800) {
    if (visible) {
      if (Math.abs(dx) < 6) visit(4, 2, direction, angle, 0)
      else {
        const lo = angle === PI ? -aperture : Math.max(-aperture, shift - angle)
        const hi = angle === PI ? aperture : Math.min(aperture, shift + angle)
        if (hi > lo) visit(4, 2, heading + (hi + lo) * 0.5, (hi - lo) * 0.5, 0)
        else visit(4, 2, direction, angle, 0)
      }
    }
    return true
  }
  const i = Math.round(x/width)+2, j = Math.round(-z/width)
  visit(i,j,direction,angle,0)
  // A near-plane corner, curved trim or reflection can still see back
  // through a jamb after the eye has crossed. Keep the adjoining cell
  // alive in a short overlap band. Never open a closed wall.
  const u=x-(i-2)*width,v=z+j*width
  function overlap(dx,dz) {
    if(!connected(j,i-2,dx,dz))return
    const gap=section(j,i-2,dx||dz,!!dz)[0]
    if(Math.abs(dx?v:u)>gap+18)return
    const next=cells[(j-dz)*5+i+dx]
    if(next&&!next.visible)visit(i+dx,j-dz,direction,angle,0)
  }
  if(Math.abs(u)>half-24)overlap(Math.sign(u),0)
  if(Math.abs(v)>half-24)overlap(0,Math.sign(v))
  return cells[14].visible && visible
}
