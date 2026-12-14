// Pockets swept into the downwash by a moving fin or a re-entry.
// Each plume keeps its own initial impulse. Bubbles decouple from the
// downwash, drift sideways in eddies, then rise under buoyancy.
import * as T from 'three'
const { exp, min, max, floor } = Math
export function entrainment(scene, water, beast) {
  const count = 2688,
    geometry = new T.BufferGeometry()
  const attribute = (size) =>
    new T.BufferAttribute(new Float32Array(count * size), size).setUsage(T.DynamicDrawUsage)
  const origins = attribute(3),
    velocities = attribute(4),
    sizes = attribute(2)
  const { time, immersion } = water.material.uniforms
  geometry.setAttribute('position', origins)
  geometry.setAttribute('seedVelocity', velocities)
  geometry.setAttribute('radiusPhase', sizes)
  const veil = new T.Points(
    geometry,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { time, immersion },
      vertexShader: /* glsl */ `
        uniform float time,immersion;
        attribute vec4 seedVelocity;
        attribute vec2 radiusPhase;
        varying vec3 life;
        void main(){
          float age=time-seedVelocity.w;
          if(age<0. || age>4.7 || immersion<0.){
            gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;life=vec3(0.);return;
          }
          float phase=radiusPhase.y,r=radiusPhase.x;
          float t=age;
          float flow=1.-exp(-2.69*t);
          vec3 p=position+flow*seedVelocity.xyz;
          p.y+=(t-.29*flow)*(10.+min(r,1.35)*13.);
          float turn=phase+t*(2.6+.2*r);
          p.xz+=flow*vec2(6.*sin(turn),4.3*cos(turn*1.31));
          p.y+=3.*flow*sin(turn*1.82);
          vec4 eye=viewMatrix*vec4(p,1.);
          gl_Position=projectionMatrix*eye;
          float d=length(eye.xyz);
          float size=clamp(r*823./max(8.,-eye.z),1.,14.);
          gl_PointSize=size;
          float depth=max(0.,-12.-p.y);
          float live=smoothstep(.0,.115,t)*(1.-smoothstep(1.39,4.65,t))*smoothstep(0.,13.,depth);
          live*=smoothstep(8.,33.,d)*(1.-smoothstep(142.,594.,d))*(1.-smoothstep(102.,410.,depth));
          life=vec3(live*(.19+.19*min(1.,r))*(.16+.84*immersion),size,.5+.5*sin(turn));
        }`,
      fragmentShader: /*glsl*/ `
        varying vec3 life;
        void main(){
          vec2 p=gl_PointCoord-.5;
          float shape=life.z-.5;
          // Undulating top cap and compressed underside. Large pockets
          // wobble as they rise, small ones collapse into fine silver.
          p.y+=p.x*(shape*.48)+p.x*p.x*(.31+.43*shape);
          p.y*=1.16+.34*life.z;
          float r=length(p);
          float rim=exp(-165.*(r-.31)*(r-.31));
          vec2 top=(p+vec2(.105-.17*shape,.239))*vec2(.65,1.48);
          float high=exp(-70.*dot(top,top));
          float bounce=smoothstep(.15,.34,p.y+.37*p.x);
          float coarse=rim*(.14+.33*bounce+.21*smoothstep(.02,.32,-p.y))+.81*high;
          float a=mix(.67*exp(-17.*r*r),coarse,smoothstep(1.,4.6,life.y));
          gl_FragColor=vec4(.27,.57,.62,a*life.x*(1.-smoothstep(.36,.5,r)));
          #include <colorspace_fragment>
        }`,
    }),
  )
  veil.frustumCulled = false
  veil.name = 'Air entrained in wake'
  scene.add(veil)
  let index, until, seed, dirty
  const wake = [0, 0]
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  function reset() {
    until = -1
    index = 0
    seed = 98246
    dirty = true
    wake.fill(0)
    veil.visible = false
    velocities.array.fill(-99)
  }
  reset()
  function bubble(x, y, z, vx, vy, vz, t, r) {
    origins.setXYZ(index, x, y, z)
    velocities.setXYZW(index, vx, vy, vz, t)
    sizes.setXY(index, r, rand() * 6.28)
    index = (index + 1) % count
    until = max(until, t + 4.7)
    dirty = true
  }
  function emit(e, shoulder = 0) {
    const tail = e.kind === 'tail',
      fin = e.kind === 'fin'
    const dt = e.dt ?? 1 / 60,
      t = e.time ?? time.value
    const energy = min(1.52, e.energy)
    if (fin || tail) wake[+tail] = max(wake[+tail], energy)
    const n = floor(
      rand() + energy * ((tail ? 183 : fin ? 132 : 58) * dt + (e.impact ? (tail ? 121 : 72) : 0)),
    )
    const x = e.nx ?? 0,
      z = e.nz ?? 0
    const impulse =
      (tail ? 74 : fin ? 48 : 27) * energy +
      min(36, max(0, -e.vy) * 0.23) +
      (fin ? min(29, 0.16 * Math.hypot(e.vx, e.vz)) : 0)
    for (let j = 0; j < n; j++) {
      const length = (rand() - 0.5) * (tail ? 73 : 43)
      const curl = rand() * 2 - 1
      const flow = impulse * (0.22 + 0.86 * rand())
      const rise = rand()
      const side = fin && rand() < 0.43 ? -1 : 1
      bubble(
        e.x - z * length + x * (shoulder + 8) * side,
        e.y - rand() * 8 - 2,
        e.z + x * length + z * (shoulder + 8) * side,
        0.075 * e.vx + flow * (x * side * 0.49 - z * curl * 0.58),
        -flow * (0.71 + 0.47 * rand()),
        0.075 * e.vz + flow * (z * side * 0.49 + x * curl * 0.58),
        t - rand() * dt,
        0.23 + rise ** 3 * 1.56,
      )
    }
  }
  function update(dt) {
    const t = time.value
    // A little air clings to the swept tips as they disappear. It
    // pulls off only while the skin is descending below the surface.
    for (let k = 0; k < 2; k++) {
      wake[k] *= exp(-dt * 1.68)
      if (!(dt > 0 && wake[k] > 0.02 && beast?.visible)) continue
      const p = beast.cuts[k ? 7 : 4]
      if (p.y > -17 || p.y < -194) continue
      const n = floor(rand() + dt * 119 * wake[k])
      for (let j = 0; j < n; j++)
        bubble(
          p.x + 16 * (rand() - 0.5),
          p.y,
          p.z + 16 * (rand() - 0.5),
          28 * (rand() - 0.5),
          -17 * rand(),
          28 * (rand() - 0.5),
          t - dt * rand(),
          0.33 + rand() * 0.93,
        )
    }
    if (dirty) {
      origins.needsUpdate = velocities.needsUpdate = sizes.needsUpdate = true
      dirty = false
    }
    veil.visible = t < until
  }
  return { emit, reset, update }
}
