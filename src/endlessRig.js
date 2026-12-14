import { bankShader, emergency } from './reservoirPower.js'
// A suspended service grid. The canopy and its repeating fittings are built
// in local cells, then repeated past the extinction distance from the camera.
export function* canopy({ box, line, halo, pool, rng }) {
  const frame = 0x3a4847,
    cap = 0x182727,
    shade = 0x727e77,
    rail = 0x2a383a
  // Each 60-foot bay has a ribbed ceiling, cable tray, two stays and
  // a pair of tubes. The inside row drops lower over the service rail.
  for (let row = -20; row <= 55; row++) {
    const z = -360 - row * 720
    for (let col = -20; col <= 20; col++) {
      const x = col * 720,
        y = col === 0 ? 420 : 600
      const warm = rng() < 0.09
      const tint = warm ? 0xffecc7 : 0xc5f8ec
      const lit = col === 0 ? row !== 8 && row !== 19 : rng() > 0.087 || emergency(col, row)
      const steel = rng() < 0.48 ? 0x313c38 : 0x34423f
      box(x, 965, z, 719.5, 10, 719.5, steel, 16)
      box(x, 947, z + 360, 720, 24, 9, cap, 10)
      box(x, 951, z, 10, 16, 720, rail, 10)
      box(x, 938, z, 144, 9, 6, frame, 10)
      for (const sign of [-1, 1]) {
        box(x + sign * 222, 955, z, 7, 8, 720, cap, 10)
        box(x + sign * 47, (y + 943) / 2, z, 1.35, 933 - y, 1.35, rail, 10)
        box(x + sign * 47, y + 6, z, 6, 4, 6, frame, 1)
      }
      box(x, y + 2, z, 123, 5, 26, frame, 10)
      box(x, y - 1, z, 121, 1.5, 25, shade, 10)
      for (const sign of [-1, 1]) {
        box(x + sign * 59, y - 3, z, 4, 5, 24, cap, 10)
        box(x, y - 3, z + sign * 12, 120, 4, 1, frame, 10)
        box(x, y - 3.5, z + sign * 6, 114, 2.8, 3.8, lit ? tint : 0x4b514c, lit ? 4 : 1)
      }
      if (lit) {
        halo(x, y - 6, z, 420, tint, 2.9)
        halo(x, y - 6, z, 168, tint, 2.3)
        if (Math.abs(col) <= 4 && row >= -4 && row < 40)
          pool(x, z, col ? 760 : 582, tint, col ? 0.25 : 0.43)
      }
    }
    yield
  }
}
export function doorway({ box, tube, line, halo, pool }, z, n) {
  const exit = n === 1
  const beige = 0xb8af93,
    brass = 0x987345,
    shadow = 0x24211a
  const plate = (x, y, d, w, h, l, c, id = 1) => box(x, y, z + n * d, w, h, l, c, id)
  // A short, empty jamb. The live threshold renders the apartment beyond.
  plate(0, 46, -19, 50, 92, 2, 0x292d28)
  for (const s of [-1, 1]) {
    plate(s * 21.5, 46, -8, 7, 92, 23, beige)
    plate(s * 19, 43, 4, 2, 86, 1.5, 0xe8dfc6)
    plate(s * 23.7, 46, 4, 1, 92, 1.2, 0x736451)
    plate(s * 22, 4.5, 4, 8, 9, 2, brass, 2)
    for (const y of [7, 87]) plate(s * 22, y, 5.2, 0.6, 0.6, 0.4, shadow)
  }
  plate(0, 88, -8, 36, 8, 23, beige)
  plate(0, 85, 4, 38, 2, 1.5, 0xe8dfc6)
  plate(0, 0.32, 1, 36, 0.64, 8, brass, 2)
  for (let j = -1; j <= 1; j++) plate(0, 0.68, j * 1.55 + 1, 36, 0.07, 0.48, shadow)
  for (const y of [11, 42, 74]) plate(-18.45, y, 4.6, 1.25, 3.9, 1.1, brass, 2)
  plate(22, 42, 5.2, 2.8, 5.2, 1, brass, 2)
  plate(22, 42, 5.8, 1.25, 2.75, 0.4, shadow)
  // A solitary warm tube and its little enamel hood.
  plate(0, 93, -6, 53, 2, 29, shadow)
  plate(0, 96, 3, 26, 6, 7, 0x797965)
  plate(0, 99, 10, 51, 3, 19, 0x425353)
  plate(0, 96.5, 12, 47, 2, 13, 0xceba8a)
  plate(0, 94.5, 13, 44, 3, 6, 0xffda93, exit ? 18 : 4)
  for (const side of [-1, 1]) plate(24 * side, 96, 11, 3, 6, 16, shadow)
  if (exit) {
    halo(0, 95, z + 18, 190, 0xffc578, 3.2, -1)
    halo(0, 94, z + 17, 93, 0xffd38c, 4, -1)
  } else {
    halo(0, 94, z - 17, 140, 0xffd38c, 2.1)
    pool(0, z - 30, 195, 0xffd38c, 0.62)
  }
}

// Wrap particles through a camera-relative *volume*, maintaining their
// world position between wraps. Each light picks out its own drifting dust.
export function suspendedDust(T, scene, rng, uniforms) {
  const points = new Float32Array(5400 * 3)
  for (let j = 0; j < points.length; j++) points[j] = rng()
  const geom = new T.BufferGeometry()
  geom.setAttribute('position', new T.BufferAttribute(points, 3))
  const dust = new T.Points(
    geom,
    new T.ShaderMaterial({
      uniforms,
      depthWrite: false,
      transparent: true,
      blending: T.AdditiveBlending,
      vertexShader: `
    varying float alpha;
    ${bankShader}
    uniform float time,immersion;
    void main(){
      float phase=position.x*601.+position.z*92.;
      vec3 p=vec3(position.x*2400.,position.y*600.,position.z*2400.);
      p.y=mod(p.y-time*(1.7+position.z*1.4),600.);
      p.xz+=vec2(sin(phase+time*.18),cos(phase+time*.23))*7.;
      p.xz=cameraPosition.xz+mod(p.xz-cameraPosition.xz+1200.,2400.)-1200.;
      vec2 uv=mod(p.xz+vec2(360.,0.),720.)-360.;
      float light=supply(p.xz-uv)*exp(-dot(uv,uv)*.000024);
      float d=distance(p,cameraPosition);
      alpha=(.018+.37*light)*smoothstep(12.,68.,p.y)*(1.-smoothstep(402.,593.,p.y))
        *smoothstep(22.,84.,d)*(1.-smoothstep(550.,1120.,d))*(1.-immersion)*(.76+.24*sin(phase+time*1.3));
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      gl_PointSize=clamp((780.+position.x*240.)/max(1.,gl_Position.w),1.,5.);
    }`,
      fragmentShader: `
    varying float alpha;
    void main(){
      vec2 uv=gl_PointCoord-.5;
      gl_FragColor=vec4(.78,.98,.93,alpha*exp(-dot(uv,uv)*18.));
    }`,
    }),
  )
  dust.frustumCulled = false
  scene.add(dust)
}
