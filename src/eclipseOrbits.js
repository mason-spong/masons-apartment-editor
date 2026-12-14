// Suspended orreries in the final set of municipal rooms. Distances to the
// luminous limb are evaluated in 3D, so the eclipses survive parallax,
// low camera positions and reflection in the waxed stone.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import {
  pi,
  both,
  black,
  ivory,
  oxblood,
  nickel,
  brass,
  local,
  lamps,
  moulds,
  pierLights,
  surface,
} from './eclipseCraft.js'

const dark = 0x311f21,
  brassLine = 0xcc8442,
  ember = 0xeb3923
const sphereVertex = /* glsl */ `
 varying vec3 v,nrm;
 void main(){
   v=cameraPosition-(modelMatrix*vec4(position,1.)).xyz;
   nrm=normalize(position);
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }
`
// Fine striations are advected by a lower-frequency field before evaluating
// the limb. No time-dependent image noise, even on slow approach.
const moonFragment = /* glsl */ `
 varying vec3 v,nrm;
 uniform float t, phase;
 uniform vec3 key;
 uniform float warmth;
 vec3 squash(vec3 q){
   vec3 p=fract(q*.1031+.039);
   p+=dot(p,p.zxy+33.33);
   return fract((p.xxy+p.yzz)*p.zyx);
 }
 float stone(vec3 q){
   vec3 a=floor(q),u=fract(q);
   vec3 b=u*u*(3.-2.*u);
   vec3 dx=vec3(1,0,0),dy=dx.zxy,dz=dx.yzx;
   vec3 g=mix(mix(squash(a),squash(a+dx),b.x),mix(squash(a+dy),squash(a+dx+dy),b.x),b.y);
   vec3 h=mix(mix(squash(a+dz),squash(a+dx+dz),b.x),mix(squash(a+dy+dz),squash(a+dx+dy+dz),b.x),b.y);
   return mix(g.x,h.x,b.z);
 }
 void main(){
   vec3 n=normalize(nrm),V=normalize(v);
   vec3 p=n;
   float ang=t*.008;
   p.xz=mat2(cos(ang),sin(ang),-sin(ang),cos(ang))*p.xz;
   float vein=stone(p*3.);
   p=p*2.3+vec3(.24,.12,.21)*vein;
   float veins=stone(p*5.1+2.1*vein);
   float marble=stone(p*17.+7.*veins);
   float salt=stone(p*49.+2.*marble);
   float dust=stone(p*127.);
   float field=vein*.27+.27*veins+.27*marble+.11*salt+.08*dust;
   float cracks=1.-smoothstep(.003,.048,abs(field-.47));
   float fres=max(0.,dot(V,n));
   vec3 direction=normalize(key-V*dot(key,V)+vec3(.001));
   float day=clamp(.5+.5*dot(direction,n),.0,1.);
   float face=.006+.074*pow(day,3.);
   // The azimuth of the penumbra varies over the sequence of instruments.
   float phaseSun=dot(n,normalize(direction*phase-V));
   float crescent=smoothstep(-.16,.09,phaseSun);
   face+=crescent*.51;
   float top=pow(max(0.,n.y),4.);
   vec3 c=vec3(.97,.069,.032)*face*(.37*field+.81*cracks*cracks+.95*marble*salt);
   c+=vec3(.006,.0041,.005)*field*(1.+top);
   float fire=exp(-fres*8.)*(.14+2.9*pow(day,4.));
   float edge=exp(-fres*26.)*(.41+3.8*pow(day,3.));
   c+=vec3(1.,.039,.013)*fire*(.66+.41*field+.46*dust);
   c+=vec3(1.,.38,.19)*edge;
   c+=vec3(.92,.1,.056)*(.013+.24*pow(day,4.))*exp(-2.*fres)*cracks;
   c*=warmth;
   float distanceFade=1.-exp(-dot(v,v)*.00000058);
   c=mix(c,vec3(.033,.004,.003),distanceFade);
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
 }
`
const airFragment = /* glsl */ `
  varying vec3 v,nrm;
  uniform vec3 key;
  uniform float extent;
  uniform float warmth;
  void main(){
    vec3 ray=normalize(v),n=normalize(nrm);
    float d=dot(n,ray);
    float impact=sqrt(max(0.,1.-d*d))*extent;
    float alt=max(.0,impact-1.);
    float day=.5+.5*dot(normalize(key-ray*dot(key,ray)+vec3(.001)),n);
    float halo=.19*exp(-6.*alt)+.66*exp(-24.*alt)+1.25*exp(-140.*alt);
    halo*=1.-smoothstep(.34,.55,alt);
    halo*=.057+1.23*pow(clamp(day,.0,1.),3.);
    gl_FragColor=vec4(vec3(1.,.077,.025),warmth*min(1.,halo));
    #include <colorspace_fragment>
  }
`
const orbitVertex = /* glsl */ `
 varying vec3 v,nrm;
 void main(){
   v=cameraPosition-(modelMatrix*vec4(position,1.)).xyz;
   nrm=normalize(mat3(modelMatrix)*normal);
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }
`
const bronze = /* glsl */ `
  varying vec3 v,nrm;
  void main(){
    vec3 eye=normalize(v),n=normalize(nrm);
    vec3 light=normalize(vec3(-.74,.47,-.61));
    vec3 ref=reflect(-eye,n);
    float edge=pow(max(0.,1.-dot(n,eye)),3.);
    float sun=pow(max(0.,dot(ref,light)),39.);
    float floorLamp=pow(max(0.,dot(ref,-light)),15.);
    float arc=pow(1.-abs(ref.y-.1)/1.2,8.);
    float blur=clamp(length(fwidth(n))*.43,0.,1.);
    sun=mix(sun,.47*pow(max(0.,dot(ref,light)),8.),blur);
    floorLamp*=1.-.39*blur;
    vec3 color=vec3(.60,.237,.053)*(.11+.17*max(0.,dot(n,light))+.19*edge+.27*arc);
    color+=vec3(1.,.74,.32)*sun+vec3(.86,.28,.05)*floorLamp;
    gl_FragColor=vec4(color,1.);
    #include <colorspace_fragment>
  }
`
const moonGeo = new T.SphereGeometry(1, 80, 52)
const smallGeo = new T.SphereGeometry(1, 32, 24)
const beadGeo = new T.SphereGeometry(1, 20, 12)
const circuitGeo = new T.TorusGeometry(1, 0.00435, 7, 160)
const gaugeGeo = new T.TorusGeometry(1, 0.0117, 6, 80)
const cast = new T.ShaderMaterial({
  vertexShader: orbitVertex,
  fragmentShader: bronze,
})
function planet(api, x, y, z, r, key = [0, -0.3, -1], warmth = 1, phase = 0) {
  const group = new T.Group()
  group.name = 'Orrery globe'
  group.position.set(x, y, z)
  const uniforms = {
    key: { value: new T.Vector3(...key).normalize() },
    t: { value: 0 },
    warmth: { value: warmth },
    extent: { value: 1.55 },
    phase: { value: phase },
  }
  const globe = new T.Mesh(
    r > 48 ? moonGeo : smallGeo,
    new T.ShaderMaterial({
      uniforms,
      vertexShader: sphereVertex,
      fragmentShader: moonFragment,
    }),
  )
  globe.scale.setScalar(r)
  const air = new T.Mesh(
    smallGeo,
    new T.ShaderMaterial({
      uniforms,
      vertexShader: sphereVertex,
      fragmentShader: airFragment,
      transparent: true,
      side: T.BackSide,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  air.scale.setScalar(1.55 * r)
  group.add(globe, air)
  api.group.add(group)
  api.updates.push((t) => {
    uniforms.t.value = t
  })
  return group
}
function orbit(api, group, r, tilt, lean, period, satellites = 2, phase = 0) {
  const track = new T.Group()
  track.rotation.set(pi * 0.5 + tilt, 0.0, lean, 'ZXY')
  const line = new T.Mesh(r < 100 ? gaugeGeo : circuitGeo, cast)
  line.scale.setScalar(r)
  track.add(line)
  const tiny = new T.Group()
  for (let i = 0; i < satellites; i++) {
    const a = phase + (i * 2 * pi) / satellites
    const ball = new T.Mesh(beadGeo, cast)
    ball.scale.setScalar(r * (i === 0 ? 0.032 : 0.016))
    ball.position.set(r * Math.sin(a), r * Math.cos(a), 0)
    tiny.add(ball)
  }
  track.add(tiny)
  group.add(track)
  api.updates.push((t) => {
    tiny.rotation.z = (t * 2 * pi) / period
  })
}

// The housing is a true round room. The masonry segments meet on the
// chord, with separate pier faces and a fluted timber acoustic lining.
function rotunda(api, lights) {
  const { box, put, slab } = api
  api.custom('upholstery', new RoundedBoxGeometry(1, 1, 1, 1, 0.072))
  const { radius, bays: n, stride, height, inset } = pierLights
  const width = 2 * radius * Math.tan(pi / n)
  for (let j = 0; j < n; j++) {
    const a = (2 * pi * j) / n,
      x = radius * Math.sin(a),
      z = radius * Math.cos(a)
    const f = local(api, x, z, a + pi)
    const entry = Math.abs(j - 36) <= 2
    const exit = j === 24
    const lo = entry ? 153 : exit ? 109 : 0
    f.box(0, (504 + lo) * 0.5, -8, width + 0.15, 504 - lo, 16, 0x3e2422, 28)
    f.slab(0, -7, width, 16, lo, 504)
    f.box(0, 386, -0.12, width, 223, 1, 0x482c27, 9)
    for (let i = -2; i <= 2; i++) {
      const b = (width * i) / 5
      const bottom = Math.max(lo, 42)
      f.box(
        b,
        0.5 * (bottom + 278),
        0.8,
        width / 5 - 0.76,
        278 - bottom,
        2.52,
        i % 2 ? 0x755249 : 0x694338,
        28,
      )
    }
    for (const h of [277, 281, 462]) f.box(0, h, 1.4, width, 2.9, 5.45, brassLine, 6)
    if (entry || exit) continue
    f.box(0, 21, 2.1, width, 42, 4.34, 0x584133, 10)
    f.box(0, 42, 3.2, width, 1.42, 6.52, brassLine, 6)
    if (j % stride === stride / 2) {
      const tone = 0xff5438
      f.box(0, 250, 6, 13.5, 500, 12, 0x513c32, 9)
      f.box(0, 43, 14, 12, 3, 7, 0x21191d, 6)
      f.box(0, height, inset, 10, 1.32, 4, tone, 12)
      f.slab(0, 7, 13.5, 14, 0, 504)
      f.light(0, 56, 17, tone, 107, 2.37)
      f.light(0, 116, 23, 0xd3321b, 166, 0.57)
      lights.point(...f.at(0, 51, 18), 71, tone, 0.69)
    } else if (Math.abs(j - 24) > 1 && Math.abs(j - 36) > 3) {
      // Low red theatre seats around a mostly empty viewing floor.
      for (const side of both) {
        const p = side * width * 0.24
        f.put('upholstery', p, 18.84, 18.1, 17.42, 3.2, 16.87, 0x942324, 50, -0.1)
        f.put('upholstery', p, 28.4, 9.8, 17.67, 20.53, 3.61, 0x7e2120, 50, -0.084)
        f.box(p, 8.9, 14, 4, 16.4, 6, black, 6)
        f.box(p, 1.2, 14, 10, 2.4, 14, black, 6)
        f.soft(p + 8.36, 24, 19, 1.74, 2.73, 19.8, black, 6)
        f.box(p + 8.36, 15, 16, 1.2, 17, 3, black, 6)
        f.shade(p, 0.034, 16, 36, 49, 0.78)
      }
      // Square-ended spans keep the path solver's corner clearance valid
      // between samples on the circular seat bank.
      for (const side of both) {
        const [u, , v] = f.at(side * 10.1, 0, 15)
        slab(u, v, 23.5, 23.5, 0, 40)
      }
    }
  }
  // The final service door is concealed by a pair of tied-back theatre
  // curtains. Their inside edges never encroach on the 36 inch clear path.
  for (const s of both) {
    api.solid(-329, 77, s * 103, 54, 154, 9, dark, 9)
    api.solid(s * 29, 51, -321, 22, 102, 46, 0x442923, 10)
    box(s * 19, 42, -297, 2, 84, 3, 0x351f1b, 10)
    for (let j = 0; j < 3; j++) box(s * (22.6 + 7.9 * j), 49, -295, 7, 98, 7.1, 0x5d3830, 10)
    const draw = 'tabs' + s
    api.custom(
      draw,
      surface(
        19,
        46,
        (u, v) => {
          const t = s === 1 ? u : 1 - u
          const gather = Math.exp(-((v - 0.39) ** 2) * 37)
          const ripple = Math.sin(33 * t + 1.4 * v) + 0.24 * Math.sin(75 * t - v)
          const arc = 0.17 * Math.sin(v * 3.1)
          const x = s * (18.63 + 5.6 * gather + 1.18 * Math.sin(4 * v) + t * (22 - 7 * gather))
          const y = 1.34 + v * 94 + 0.74 * (1 - v) * ripple
          return [x, y, -287 + (1 - gather * 0.57) * ripple * 2.4 + arc]
        },
        true,
      ),
    )
    put(draw, 0, 0, 0, 1, 1, 1, 0xb8292d, 28)
    box(s * 30, 38.5, -286, 14.8, 2.28, 3.89, 0xce9445, 6)
    api.path(
      [
        [s * 25, 39, -284],
        [s * 25.1, 33, -282],
        [s * 28, 26, -283],
        [s * 27, 19, -282],
      ],
      0.38,
      brass,
      6,
    )
    put('cone', s * 27, 16.61, -282, 3.15, 5.41, 3.15, brass, 6)
    api.shade(s * 31, 0.032, -290, 41, 34, 0.9)
    slab(s * 30, -292, 20, 16, 0, 98)
    api.light?.(s * 36, 32, -273, 0xff6d32, 63, 1.72)
  }
  api.solid(0, 96.5, -321, 38, 25, 46, 0x47372e, 9)
  box(0, 89, -294, 82, 10, 5, 0x612522, 10)
  // Match the acoustic ribs above the proscenium to the room wall.
  for (let j = -2; j <= 2; j++) box(j * 8.28, 103, -311, 7.5, 17, 9, 0x694338, 28)
  api.rod([-42, 95, -287], [42, 95, -287], 1.37, brass, 6)
  api.custom(
    'valance',
    surface(
      5,
      99,
      (u, v) => {
        const bottom = 84.4 + 6.17 * Math.sin(u * pi)
        return [
          (u - 0.5) * 82,
          bottom + v * (97 - bottom),
          -283 + 1.51 * Math.sin(88 * u) + 0.21 * Math.cos(197 * u),
        ]
      },
      true,
    ),
  )
  put('valance', 0, 0, 0, 1, 1, 1, 0x9f2027, 28)
  box(0, 94, -280, 20.5, 7, 1.62, 0xc78543, 6)
  api.caption(0, 94, -279.12, 19, '1147', '', '#aa6a2d', '#25150f')
  api.light?.(0, 55, -289, 0xf9f5e4, 115, 0.67, 33, 4)
  api.light?.(0, 8, -283, 0xb1d2e6, 104, 1.08, 26, 4)
  api.light?.(0, 104, -268, 0xffc685, 62, 1.44)

  const core = planet(api, 0, 239, 0, 107, [0.17, -0.33, -1])
  orbit(api, core, 169, 0.19, 0.6, 79, 2, 1.74)
  orbit(api, core, 225, -0.29, 0.042, 134, 3, -0.05)
  orbit(api, core, 255, 0.42, 0.3, -193, 1, 2.1)
  for (const r of [13, 20, 28, 50, 178, 226]) {
    const name = 'brassCircle' + r
    api.custom(name, new T.TorusGeometry(r, r < 52 ? 0.43 : 0.62, 6, 136))
    put(name, 0, 0.04, 0, 1, 1, 1, brass, 6, pi / 2)
  }
  for (let i = 0; i < 48; i++) {
    const a = (pi * i) / 24
    const r = i % 6 === 0 ? 215 : 222
    box(r * Math.sin(a), 0.14, r * Math.cos(a), 0.72, 0.18, i % 6 === 0 ? 17 : 5, brass, 6, 0, a)
  }
  put('drum', 0, 0.18, 0, 21, 0.31, 21, 0xff9661, 12)
  for (let i = -6; i <= 6; i++)
    box(i * 1.42, 0.52, 0, 0.52, 0.5, Math.sqrt(100 - i * i * 2) * 2, brass, 6)
  api.light?.(0, 14, 0, 0xff6838, 129, 2.78, 15, 15)
  api.light?.(0, 123, 0, 0xea4b2a, 283, 0.69)
  // The light is flush with the stone. Its halo is evaluated on the
  // terrazzo in eclipseFinishes so no upright card can cut the floor.
}

// A gantry glimpsed much earlier in the warehouse continues through the
// wall, but only braided suspension wires and half an elevator remain.
function car(api, lights) {
  const { box, solid, put, cyl, rod, slab } = api
  const x = 42,
    z = -67
  for (const a of both) {
    for (const b of both) {
      const u = x + a * 88,
        v = z + b * 88
      solid(u, 252, v, 8, 504, 8, 0x483332, 6)
      box(u, 252, v + 4.44, 2.2, 504, 1.2, brass, 6)
      box(u, 7, v, 23, 14, 23, black, 6)
      slab(u, v, 23, 23, 0, 14)
      for (let i = 0; i < 4; i++) box(u, 84 + i * 119, v, 10, 7, 11, brassLine, 6)
      cyl(u - 19 * a, 449, v - 19 * b, 1.2, 110, brass, 6)
      cyl(u - 21 * a, 449, v - 21 * b, 1.2, 110, brass, 6)
    }
    for (const y of [75, 384]) {
      box(x + 88 * a, y, z, 12, 6, 173, steel, 6)
      box(x, y, z + 88 * a, 173, 6, 12, steel, 6)
      box(x, y + 4, z + 88 * a, 173, 2, 15, brassLine, 6)
    }
    slab(x + 88 * a, z, 12, 173, 71, 80)
    slab(x, z + 88 * a, 173, 12, 71, 80)
    for (const d of [-252, -194, -136, -78, 118, 176, 234, 292]) {
      const u = d * (a < 0 ? -1 : 1)
      box(u, 254, a * 342, 22, 500, 20, 0x433536, 9)
    }
    api.light?.(x, 142, z + a * 113, 0xe54028, 188, 1.28)
    for (let i = -3; i <= 3; i++) {
      const u = x + 20 * i
      box(u, 404, z + a * 66, 12, 36, 5, dark, 9)
      box(u, 394, z + a * 69, 8, 12, 2, 0xff7338, 12)
    }
  }
  for (let j = 0; j < 9; j++) box(x, 8 + j * 7.42, z, 144, 4.2, 144, 0x221e22, 6)
  slab(x, z, 171, 171, 0, 76)
  box(x, 69, z, 171, 6, 171, brassLine, 6)
  put('drum', x, 74, z, 126, 4, 126, 0x231e1b, 6)
  put('rim', x, 76, z, 117, 117, 117, 0xee4821, 12, pi / 2)
  // The collapsed bellows of the lift echo the slats of the projector.
  for (const s of both) {
    for (const v of both) {
      const a = x + s * 88,
        b = z + v * 88
      for (let j = 0; j < 3; j++) {
        box(a, 34 + 4 * j, b, 11, 2, 11, 0x705653, 6)
        box(a, 74 + 4 * j, b, 14, 2, 14, brassLine, 6)
      }
      box(a, 186, b + 5.63, 1.8, 187, 1.81, 0xfb4323, 13)
      box(a, 186, b - 5.63, 1.8, 187, 1.81, 0xfb4323, 13)
      rod([a, 308, b], [a - s * 68, 381, b], 2.1, steel, 6)
      rod([a, 308, b], [a, 381, b - v * 68], 2.1, steel, 6)
      api.shade(a, 0.03, b, 53, 53, 0.84)
    }
    for (let i = -3; i <= 3; i++) {
      const u = x + i * 22
      box(u, 70, z + 79 * s, 1.36, 6.2, 9, 0x261d1f, 9)
      box(u, 77.36, z + 87 * s, 9, 2.2, 15, 0xffae6a, 12)
      box(x + 87 * s, 77.36, z + i * 22, 15, 2.2, 9, 0xff663c, 12)
    }
    for (let i = 1; i <= 8; i += 2) box(x, 8 + i * 7.42, z + 72 * s, 119, 0.76, 0.61, 0xad5235, 13)
    api.light?.(x + 108 * s, 81, z, 0xff683c, 165, 1.79)
    api.light?.(x, 65, z + 115 * s, 0xff9648, 126, 1.09)
    lights.point(x, 77, z + 99 * s, 93, 0xff782c, 0.34)
  }
  // Vertical bays rake across the red lift room rather than ending on
  // an unrelieved void where it meets the service wall.
  for (let j = -5; j <= 5; j++) {
    box(337, 252, j * 61, 25, 504, 20, 0x62362c, 9)
    box(323, 161, j * 61, 5, 322, 8, 0x93664a, 6)
    slab(337, j * 61, 29, 20, 0, 504)
    if (j % 3 === 0) {
      box(318, 64, j * 61, 6, 98, 6, 0xff5427, 13)
      api.light?.(308, 66, j * 61, 0xff5832, 156, 1.12)
    }
  }
  const moon = planet(api, x, 164, z, 62, [1, -0.24, 0.21], 1, 0.26)
  cyl(x, 312, z, 1.2, 172, oxblood, 6)
  orbit(api, moon, 77, 0.62, 0.07, 41, 2)
  lights.point(x, 106, z, 218, ember, 0.28)
  api.shade(x, 0.025, z, 296, 252, 0.88)
  // Path out beneath the hoist cables.
  for (const s of both) {
    for (let i = 0; i < 3; i++) {
      const q = 211 + 49 * i
      solid(-q, 252, 141 * s, 14, 504, 19, 0x49383a, 9)
      box(-q, 82, 131 * s, 1.5, 152, 2, 0xff6c33, 12)
      if (s > 0) box(-q, 174, 0, 14, 10, 290, dark, 6)
    }
    api.light?.(-218, 78, 125 * s, 0xff4927, 114, 0.93)
  }
  for (let i = 0; i < 5; i++) {
    const u = 221 + i * 28
    rod([u, 0, -326], [u, 502, -326], 4.2, steel, 6)
    rod([u, 112, -321], [u, 338, -321], 1.71, 0xcc3627, 13)
  }
}
const steel = 0x634541

// The phase comparator. Elliptical carriers arrive from the western side,
// feeding a row of miniature eclipses behind an abandoned console.
function phase(api, lights) {
  api.custom('meter', new T.CircleGeometry(0.5, 32))
  // A tapered folded-metal cap carries the sloping instruments. Its
  // upper edge is cut to the underside of the actual inclined panel.
  const angle = 0.42,
    a = Math.sin(angle),
    b = Math.cos(angle)
  const sideProfile = new T.Shape()
  const top = (z) => 39 - ((z - 1) * a) / b - 1.94 / b
  sideProfile.moveTo(-11.66, 31.7)
  sideProfile.lineTo(11.66, 31.7)
  sideProfile.lineTo(11.66, top(11.66))
  sideProfile.lineTo(-11.66, top(-11.66))
  sideProfile.closePath()
  const cap = new T.ExtrudeGeometry(sideProfile, {
    depth: 53.7,
    bevelEnabled: false,
  })
  api.custom('consoleCap', cap.rotateY(-pi / 2).translate(26.85, 0, 0))
  const { box, cyl, shade, slab } = api
  for (let j = -3; j <= 3; j++) {
    const x = j * 83,
      r = 16 + (j + 3) * 3.05,
      y = 133 + Math.cos(j * 0.82) * 30,
      z = -162 - Math.cos(0.68 * j) * 78
    const body = planet(api, x, y, z, r, [1, -0.4, -0.3], 1, Math.pow(j / 3, 3) * 1.25)
    slab(x, z, (r + 8) * 2, (r + 8) * 2, y - r - 8, y + r + 8)
    // Counterweight and stem share a vertical axis with the overhead lamps.
    cyl(x, 361, z, 1.8, 43, brass, 6)
    box(x, 252, -332, 3, 440, 9, 0x9b5c44, 6)
    box(x, 89, -326, 1.4, 103, 2, 0xe04728, 13)
    api.light?.(x, 84, -316, 0xff5c35, 132, 1.35)
    orbit(api, body, r + 8, 0.47 * j, 0.16, 13 + j, 1)
    cyl(x, (y + 504) / 2, z, 1.08, 504 - y, 0x90271b, 6)
    cyl(x, y + r + 2, z, r * 0.21, 7, brassLine, 6)
    for (const d of [-1, 1]) {
      box(x + 35 * d, 252, -340, 6, 504, 12, 0x443639, 9)
      for (let k = 1; k <= 4; k++) box(x + 7 * k * d, 178, -346, 4.72, 356, 9, 0x603d3a, 28)
    }
    const f = local(api, x, z + 55, 0)
    f.slab(0, 0, 58, 26, 0, 47)
    f.soft(0, 16, 0, 54, 32, 24, 0x654038, 6)
    f.put('consoleCap', 0, 0, 0, 1, 1, 1, 0x56362d, 6)
    f.box(0, 25, 12.52, 47, 12, 1, 0x403033, 6)
    for (let i = 0; i < 5; i++) f.box(0, 21 + i * 2, 13.3, 40, 1, 1.4, 0x271f21, 6)
    f.box(0, 15.2, 12.4, 43, 1.34, 1, 0xac6545, 6)
    for (const s of both) f.box(s * 22, 8, 12.7, 2, 12, 1.3, 0x6e534a, 6)
    f.soft(0, 39, 1, 58, 4, 26, steel, 6, 0.42)
    f.box(0, 5, 12.4, 40, 6, 1, black)
    // A pressure gauge, pilot light and Bakelite knob per channel.
    // All forty-nine instruments share the same tilted panel transform.
    const panel = (u, p, h) => [u, 39 + h * b - p * a, 1 + h * a + p * b]
    f.box(...panel(0, 0, 2.04), 50, 0.14, 20, 0x392924, 6, angle)
    for (let k = -3; k <= 3; k++) {
      const u = k * 6.4
      const dial = (p, h, d, l, color, id = 6) =>
        f.put('barrel', ...panel(u, p, h), d, l, d, color, id, angle)
      dial(-5, 2.41, 5.2, 1.17, black)
      dial(-5, 3.06, 4.46, 0.52, brassLine)
      f.put(
        'meter',
        ...panel(u, -5, 3.34),
        3.72,
        3.72,
        1,
        k === j ? 0xffac5e : ivory,
        17,
        angle - pi / 2,
      )
      if (k < 3) f.box(...panel(u + 3.2, 0, 2.13), 0.096, 0.07, 18, brass, 6, angle)
      dial(-0.48, 2.25, 1.49, 0.47, black)
      dial(-0.48, 2.55, 0.89, 0.28, k === j ? 0xff3923 : 0x67271f, k === j ? 12 : 29)
      dial(5, 2.19, 3.11, 0.64, brassLine)
      dial(5, 3.39, 2.07, 2.67, black)
      dial(5, 4.71, 1.61, 0.23, brass)
      const d = Math.sin(k * 1.24 + j * 0.52) * 2.66
      f.rod(
        panel(u, 5, 4.84),
        panel(u + 0.82 * Math.sin(d), 5 - 0.82 * Math.cos(d), 4.84),
        0.072,
        ivory,
      )
    }
    for (const side of both) {
      for (const p of [-8, 8])
        f.put('barrel', ...panel(26.2 * side, p, 2.06), 1.09, 0.31, 1.09, steel, 6, angle)
      f.put('barrel', side * 21, 28, -12.6, 4, 1.4, 4, brass, 6, pi / 2)
      f.put('barrel', side * 21, 28, -13.47, 2.9, 1.16, 2.9, black, 6, pi / 2)
      const outlet = -340 - z - 55
      f.box(side * 21, 5, outlet + 1, 7, 9, 4, 0x392524, 6)
      f.box(side * 21, 5, outlet + 4, 3.8, 3.8, 4, steel, 6)
      f.path(
        [
          [side * 21, 29, -11],
          [side * 23, 21, -22],
          [side * 26, 4, -31],
          [side * 27, 0.72, -35],
        ],
        0.61,
        black,
        6,
        10,
      )
      f.rod([side * 27, 0.72, -35], [side * 21, 0.72, outlet + 12], 0.61, black, 6)
      f.path(
        [
          [side * 21, 0.72, outlet + 12],
          [side * 21, 1.6, outlet + 8],
          [side * 21, 5, outlet + 5],
        ],
        0.61,
        black,
        6,
        5,
      )
    }
    shade(x, 0.024, z + 55, 89, 66, 0.72)
    api.light?.(x, 68, z + 44, 0xff8754, 129, 1.63)
    api.light?.(x, 32, z + 83, 0xf79967, 73, 0.77)
    lights.point(x, 46, z + 50, 46, ember, 0.33)
  }
  for (const s of both) {
    for (let j = 0; j < 4; j++) {
      const u = (85 + j * 72) * s
      api.solid(u, 252, 221, 17, 504, 24, 0x382627, 9)
      box(u, 163, 208, 2, 290, 2, ember, 12)
      api.light?.(u, 87, 195, 0xf2472b, 112, 0.91)
    }
    box(112 * s, 154, 258, 93, 14, 200, 0x3e3434, 9)
    box(96 * s, 147, 273, 4, 1, 115, 0xff8c43, 11)
  }
}

// Circular inspection diaphragms. Build the tunnel from the exact same
// angular spans used to register the floor level side clearances.
function diaphragms(api, lights) {
  const { put, box, slab, rod } = api
  const r = 100,
    cy = 63
  for (let j = 0; j < 4; j++) {
    const z = 238 - j * 66
    for (let i = -27; i <= 27; i++) {
      const a = (pi * i) / 36
      const x = Math.sin(a) * r,
        y = cy + Math.cos(a) * r
      box(x, y, z, 9.83, 16, 11, 0x523637, 9, 0, 0, -a)
      if (y < 86) slab(x, z, 16, 11, Math.max(0, y - 10), y + 10)
      box(x, y, z + 5.76, 8.83, 2, 1, brassLine, 6, 0, 0, -a)
      if (i % 6 === 0) {
        put('barrel', x, y, z + 6.7, 3, 1.2, 3, nickel, 6, pi / 2)
        box(x, y, z - 6.1, 5, 2, 0.76, ember, 12, 0, 0, -a)
      }
    }
    for (const s of both) {
      const xx = s * 104
      api.solid(xx, 97, z, 13, 194, 16, 0x4d3130, 9)
      box(xx, 94, z + 8.91, 3, 154, 1.61, brassLine, 6)
      box(xx, 105, z + 9.77, 2.13, 82, 1.01, ember, 12)
      rod([xx, 194, z], [xx, 504, z], 1.66, brassLine, 6)
      api.light?.(s * 70, 45, z, 0xf24626, 94, 0.88)
    }
    box(0, 174, z, 215, 12, 16, 0x623e33, 9)
  }
  const q = planet(api, 0, 149, -215, 104, [-0.9, 0.21, 0.1], 1.24)
  orbit(api, q, 125, 0.35, -0.78, 33, 2, 1.1)
  for (const s of both) {
    for (let j = -7; j <= 7; j++) {
      const w = j * 38
      if (s > 0) {
        box(w, 252, -342, 23, 504, 19, 0x44242a, 9)
        slab(w, -342, 23, 19, 0, 504)
      }
      if (s > 0 && Math.abs(j) < 4) continue
      box(s * 336, 247, j * 39, 28, 494, 19, 0x483130, 9)
      slab(s * 336, j * 39, 28, 19, 0, 504)
      if (j % 3 === 0 && (s < 0 || Math.abs(j) > 2)) {
        box(s * 321, 75, j * 39, 2, 49, 7, 0xac5848, 6)
        box(s * 319, 75, j * 39, 2, 43, 4, 0xff8e52, 12)
        api.light?.(s * 302, 73, j * 39, 0xff7846, 163, 1.34)
      }
    }
    api.light?.(s * 96, 131, -275, 0xf94f2f, 166, 1.97)
    lights.point(s * 95, 123, -258, 156, ember, 0.56)
    for (let j = 0; j < 4; j++) {
      const x = s * (145 + 49 * j)
      box(x, 71, -250, 2, 139, 4, 0xff5728, 12)
      box(x, 71, -258, 19, 142, 14, 0x58332e, 9)
      slab(x, -258, 19, 14, 0, 142)
    }
  }
  api.shade(0, 0.035, -215, 274, 267, 0.82)
  for (let j = -4; j <= 4; j++)
    slab(j * 21, -215, 24, 2 * Math.sqrt(98 * 98 - (j * 21) ** 2), 0, 264)
  api.light?.(0, 68, -141, 0xc43021, 164, 0.83)
}

// One broad orbital chart at standing height. The satellites have settled
// into the floor and leave room for the passage between two occultations.
function meridian(api, lights) {
  const { box, put, cyl, slab } = api
  for (let i = 0; i < 9; i++) {
    const a = i * 0.78 - 0.11,
      r = 31 + (i % 3) * 8
    const x = 192 * Math.sin(a),
      z = 175 * Math.cos(a)
    if (Math.abs(z) < 70 || (Math.abs(x) < 62 && z > 0)) continue
    planet(api, x, 14, z, r, [-Math.cos(a), 0.31, Math.sin(a)], 0.92, 0.34)
    put('drum', x, 1.44, z, 2 * r + 14, 2.88, 2 * r + 14, 0x533b31, 6)
    put('rim', x, 3, z, 2 * r + 9, 2 * r + 9, 2 * r + 9, brassLine, 6, pi / 2)
    for (let k = 0; k < 12; k++) {
      const d = (k * pi) / 6,
        q = r + 4.5
      put('barrel', x + Math.sin(d) * q, 3.82, z + Math.cos(d) * q, 1.84, 1.3, 1.84, brass, 6)
    }
    api.shade(x, 0.031, z, 2.9 * r, 2.9 * r, 0.85)
    put('rim', x, 3.1, z, 2 * r + 0.89, 2 * r + 0.89, 2 * r + 0.89, brass, 6, pi / 2)
    for (let j = -1; j <= 1; j++)
      slab(x + j * r * 0.692, z, r * 0.71, 2 * r * (j === 0 ? 1 : 0.81), 0, 14 + r)
    api.light?.(x, 52, z, 0xe63c1e, 116, 0.92)
  }
  // A set of measured, bronzed sight-lines on the blind wall.
  for (let i = -9; i <= 9; i++) {
    const x = i * 36,
      h = 168 + 73 * Math.cos(i * 0.62)
    box(x, h * 0.5, -339, 33, h, 24, 0x683634, 28)
    box(x, h * 0.5, -325, 3, h, 4, brass, 6)
    box(x, h, -324, 22, 3, 6, 0xd58e4f, 6)
    slab(x, -338, 32, 26, 0, h)
    if (i % 3 === 0) {
      box(x, h * 0.51, -321, 1.5, h * 0.89, 2, 0xf74325, 13)
      api.light?.(x, h * 0.5, -301, 0xff5c32, 171, 1.19)
    }
  }
  for (let j = 0; j < 13; j++) {
    if (Math.abs(j - 6) < 2) continue
    const x = (j - 6) * 42
    const f = local(api, x, 316, pi)
    f.box(0, 148, 0, 36, 296, 29, 0x69342c, 28)
    f.box(0, 156, 15, 2, 263, 2, brass, 6)
    f.slab(0, 0, 36, 29, 0, 296)
    if (j % 3 === 0) {
      f.box(0, 46, 16, 6, 78, 1.5, ember, 13)
      f.light(0, 47, 21, 0xff5222, 118, 1.31)
    }
  }
  const wheel = new T.Group()
  wheel.position.set(0, 242, 0)
  api.group.add(wheel)
  for (const r of [116, 158, 200, 242]) orbit(api, wheel, r, 0.03, -0.27, 37 + r * 0.07, 3, r)
  for (let i = 0; i < 23; i++) {
    const a = (i * pi) / 11.5,
      x = Math.cos(a) * 143,
      z = Math.sin(a) * 143
    const y = 171 + 28 * Math.sin(a * 4)
    cyl(x, (y + 502) / 2, z, 0.86, 504 - y, brassLine, 6)
    cyl(x, y + 7, z, 5, 8, 0x5d4432, 6)
    cyl(x, y + 11, z, 6.5, 1.2, brassLine, 6)
    cyl(x, y + 4.6, z, 9.5, 2.9, brassLine, 6)
    put('pearl', x, y, z, 9, 10, 9, 0xff9d52, 12)
    put('rim', x, y + 0.6, z, 10.1, 10.1, 11.4, brass, 6, pi / 2)
    lights.point(x, y, z, 42, 0xff6333, 0.42)
    if (i % 4 === 0) api.light?.(x, y, z, 0xff512d, 243, 1.03)
  }
  for (const s of both) {
    box(88 * s, 115, 331, 22, 230, 26, dark, 9)
    slab(88 * s, 331, 22, 26, 0, 230)
    box(76 * s, 76, 329, 2, 134, 10, 0xff7d36, 12)
    api.light?.(73 * s, 60, 318, 0xff8f4b, 139, 1.11)
  }
  for (let i = -4; i <= 4; i++) {
    const r = 80 + i * 2
    put('rim', 0, 0.1, 0, r, r, 0.6, brass, 6, pi / 2)
  }
  api.light?.(0, 70, 0, 0xff985a, 148, 1.16)
}
export function orrery(api) {
  moulds(api)
  const lights = lamps(api)
  ;[diaphragms, meridian, rotunda, phase, car][api.col + 2](api, lights)
  lights.finish()
}
