// Late fittings. Local +Z is out of a cabinet or forward in a seat.
// Everything remains in survey inches, including the relief on small fittings.
import * as T from 'three'

export const pi = Math.PI,
  both = [-1, 1]
export const black = 0x201d21,
  ivory = 0xf8e8ce,
  oxblood = 0x992627,
  nickel = 0xac9b88,
  brass = 0xbe8e50
export const colors = [0xd24a37, 0xdb928b, 0xe8ab54, 0x659692, 0xb66459, 0xe0b785]

// Every local placement uses the same matrix for its visible parts, marks,
// lights, and its oriented spans in the collision broad phase.
export function local(api, x, z, yaw = 0, scale = 1, y = 0) {
  const c = Math.cos(yaw) * scale,
    s = Math.sin(yaw) * scale
  function at(a, b, d) {
    return [x + a * c + d * s, y + b * scale, z + d * c - a * s]
  }
  function put(shape, a, b, d, w, l, t, color, id = 0, rx = 0, ry = 0, rz = 0) {
    api.put(shape, ...at(a, b, d), w * scale, l * scale, t * scale, color, id, rx, yaw + ry, rz)
  }
  function slab(a, d, w, t, lo, hi, r = 0) {
    const [u, , v] = at(a, 0, d)
    api.slab(u, v, w * scale, t * scale, y + lo * scale, y + hi * scale, yaw + r)
  }
  return {
    at,
    put,
    slab,
    box: (...args) => put('slab', ...args),
    soft: (...args) => put('bevel', ...args),
    cyl: (a, b, d, w, l, color, id = 0) => put('barrel', a, b, d, w, l, w, color, id),
    dot: (...args) => put('bead', ...args),
    rod: (a, b, r, color, id = 0, square = false) =>
      api.rod(at(...a), at(...b), r * scale, color, id, square),
    path: (ps, r, color, id = 0, n = 12) =>
      api.path(
        ps.map((p) => at(...p)),
        r * scale,
        color,
        id,
        n,
      ),
    shade: (a, b, d, w, t, k, style = 0, ry = 0) =>
      api.shade(...at(a, b, d), w * scale, t * scale, k, style, yaw + ry),
    caption: (a, b, d, w, text, sub, paper, ink, ry = 0) =>
      api.caption(...at(a, b, d), w * scale, text, sub, paper, ink, yaw + ry),
    light: (a, b, d, color, r, k) => api.light?.(...at(a, b, d), color, r * scale, k),
  }
}

// Splines overshoot where a hanging tie meets the floor. Clamp after
// sampling so that even the slack part of the thread stays above grade.
export function groundedThread(api, points, r, steps = 42) {
  const curve = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)))
  let last
  for (const { x, y, z } of curve.getPoints(steps)) {
    const next = [x, Math.max(y, 0.96 * r), z]
    if (last) api.rod(last, next, r, oxblood)
    last = next
  }
}

export function lathe(profile, steps = 28) {
  return new T.LatheGeometry(
    profile.map(([x, y]) => new T.Vector2(x, y)),
    steps,
  )
}
// Make a smoothly shaded two-parameter surface. U cross V winds outward.
export function surface(rows, cols, point, double = false) {
  const pos = [],
    uv = [],
    faces = []
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= cols; i++) {
      const u = i / cols,
        v = j / rows
      pos.push(...point(u, v))
      uv.push(u, v)
      if (i === cols || j === rows) continue
      const a = j * (cols + 1) + i,
        b = a + 1,
        c = a + cols + 1,
        d = c + 1
      faces.push(a, b, c, c, b, d)
    }
  const mesh = new T.BufferGeometry()
  mesh.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  mesh.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  mesh.setIndex(faces)
  mesh.computeVertexNormals()
  // A second winding for thin fabric and paper, without erasing the normal.
  if (double) mesh.setIndex([...faces, ...faces.slice().reverse()])
  return mesh
}

export function moulds(api) {
  api.custom('rim', new T.TorusGeometry(0.5, 0.009, 5, 42))
  api.custom('trim', new T.TorusGeometry(0.5, 0.019, 6, 24))
  api.custom('drum', new T.CylinderGeometry(0.5, 0.5, 1, 56))
  api.custom('rush', new T.CylinderGeometry(0.5, 0.5, 1, 8))
  api.custom('pearl', new T.SphereGeometry(0.5, 32, 19))
}

// A distance-aware soft glow around actual light sources. Hardware depth
// rejects any part of a bloom hidden by scenery.
export function lamps(api) {
  const bulbs = []
  function point(x, y, z, diameter, color, alpha = 0.29) {
    bulbs.push({ x, y, z, diameter, color, alpha })
  }
  function finish() {
    if (!bulbs.length) return
    const geom = new T.PlaneGeometry()
    geom.setAttribute(
      'power',
      new T.InstancedBufferAttribute(Float32Array.from(bulbs.map((b) => b.alpha)), 1),
    )
    const material = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `
        attribute float power;
        varying vec2 v; varying vec3 tint; varying float glow;
        void main(){
          vec4 lamp=modelViewMatrix*instanceMatrix[3];
          v=uv*2.-1.;tint=instanceColor;
          float spread=instanceMatrix[0].x;
          float reach=-lamp.z/spread;
          glow=power*smoothstep(.18,.55,reach)*exp(-.0008*length(lamp.xyz));
          lamp.z+=min(spread*.125,max(.0,-lamp.z*.21));
          lamp.xy+=position.xy*spread;
          gl_Position=projectionMatrix*lamp;
        }`,
      fragmentShader: `
        varying vec2 v; varying vec3 tint; varying float glow;
        void main(){
          float fog=length(v);
          float a=glow*pow(max(0.,1.-fog),3.);
          gl_FragColor=vec4(tint,a);
          #include <colorspace_fragment>
        }`,
    })
    const mesh = new T.InstancedMesh(geom, material, bulbs.length)
    bulbs.forEach(({ x, y, z, diameter, color }, i) => {
      mesh.setMatrixAt(i, new T.Matrix4().makeScale(diameter, diameter, 1).setPosition(x, y, z))
      mesh.setColorAt(i, new T.Color(color))
    })
    mesh.renderOrder = 10
    api.group.add(mesh)
  }
  return { point, finish }
}

// The wheeled monitor and its live glass must share an exact mount.
// A large late-model tube sits on the lower of the cart's two notches.
export const television = { x: -155, z: -312.2, scale: 1.38, notch: 7.7 }

// Shared with the analytical reflection of the rotunda uplights.
export const pierLights = { radius: 316, inset: 14.8, height: 45.1, bays: 48, stride: 4 }
