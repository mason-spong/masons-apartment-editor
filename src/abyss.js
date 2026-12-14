import { bankShader } from './reservoirPower.js'
import { levelAt } from './reservoirShore.js'
import { canopy, doorway, suspendedDust } from './endlessRig.js'
import { endlessDeck } from './endlessDeck.js'
import { segments, landing, exitZ, overDeck, walkable } from './endlessRoute.js'
import { immersionFx, attenuation } from './liminalWater.js'
import { motion } from './liminalMotion.js'
import { threshold, through } from './liminalDoors.js'
import * as T from 'three'
import { createWake } from './abyssWake.js'
import { encounter } from './abyssEncounter.js'
import { animal } from './abyssAnimal.js'
import { constructDepths, airHorizon, waterline } from './abyssSurface.js'

const metal = 0x474f53,
  dark = 0x25303a
const V = (...v) => new T.Vector3(...v)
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
  scene.background = new T.Color('#071317')
  const map = document.createElement('canvas')
  map.width = 1024
  map.height = 4096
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
  // One exposure control for the physical fixtures, their reflections, and
  // the far light field. It follows distance along the crossing, even in reverse.
  const circuit = architecture.uniforms.circuitGain
  scene.add(water)
  // The line of sight across the open hall exceeds the main camera's
  // far plane. Fill uncovered pixels at the depth limit with the same
  // scattering applied to the walkway, the surface and the mirror.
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
        airHorizon +
        waterline +
        `
      uniform float time;
      varying vec3 direction;
      void main(){
        vec3 ray=normalize(direction);
        vec3 endPoint=cameraPosition+ray*840.;
        vec3 sky=immersion<.5 ? blackHorizon(ray) : attenuate(endPoint,vec3(0.),-12.,1.68,time);
        gl_FragColor=vec4(crossingLight(sky,ray),1.);
        #include <colorspace_fragment>
      }
    `,
    }),
  )
  horizon.name = 'Endless horizon'
  horizon.frustumCulled = false
  horizon.renderOrder = 990
  scene.add(horizon)
  const viewWater = immersionFx(scene, water, architecture.uniforms, time)
  const body = motion({
    ground: () => -1e6,
    abyssDepth: 920,
    inside: (x, z) => Math.abs(x) < 9200 && z < 9200 && z > -landing - 9200,
    water: (x, z) => levelAt(x, z, time.value),
  })
  walkable(body)
  function pool(x, z, r, col, intensity = 0.9) {
    const c = new T.Color(col),
      color = 'rgb(' + [c.r, c.g, c.b].map((a) => Math.round(255 * a)).join(',') + ')'
    x = (x + 4096) / 8
    z = (z + 28672) / 8
    r /= 8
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
    const tag = shape + ':' + Math.floor(z / 2880) + ':' + Math.floor((x + 1440) / 2880)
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
      // Only the primary glow carries the distant tube. Repeat one extra
      // strip of those points, without building another 3,116 steel bays.
      if (s === 420) {
        centers.push(p[0] + 41 * 720, p[1], p[2])
        colors.push(c.r, c.g, c.b)
        data.push(s, v, d)
      }
    }
    for (const [n, a] of [
      ['centerWS', centers],
      ['glowColor', colors],
      ['amount', data],
    ])
      geometry.setAttribute(n, new T.InstancedBufferAttribute(new Float32Array(a), 3))
    geometry.instanceCount = data.length / 3
    const lights = new T.Mesh(
      geometry,
      new T.ShaderMaterial({
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
        uniforms: architecture.uniforms,
        vertexShader: `
        ${bankShader}
        attribute vec3 centerWS,glowColor,amount;
        varying vec2 lens;
        varying vec3 light, filament;
        varying vec2 axis;
        uniform float immersion,doorLight,circuitGain,eyeDepth;
        void main(){
          vec3 ws=centerWS;
          // The lamp lattice repeats beyond the navigable area. Recycle
          // only after extinction. Keep entrance and landing lights unique.
          bool primary=amount.x==420.;
          bool bank=primary||amount.x==168.;
          if(bank){
            vec2 period=vec2(primary?82.:41.,76.)*720.;
            ws.xz-=period*floor((ws.xz-cameraPosition.xz)/period+.5);
          }
          vec4 p=viewMatrix*vec4(ws,1.);
          float d=length(p.xyz);
          float cut=primary?26800.:(bank?14400.:7000.);
          if(d>cut||p.z>=0.||immersion>.5){
            gl_Position=vec4(2.,2.,2.,1.);
            return;
          }
          lens=uv-.5;
          float span=max(amount.x,.024*d);
          float gain;
          if(bank){
            float trans=exp(-d/6100.)*(1.-smoothstep(cut*.57,cut,d));
            gain=supply(ws.xz)*trans*sqrt(circuitGain)*mix(1.,.4,smoothstep(2100.,5700.,d));
            // Each pair shares one unresolved tube image. Conserve the
            // projected size of a 114-inch tube down to a pixel-wide dot.
            vec2 projected=mat3(viewMatrix)[0].xy;
            axis=vec2(.5*114.*max(.2,length(projected))/span,max(3.,d*.00095)/span);
            filament=glowColor*gain*1.75*smoothstep(4000.,5400.,d)*step(400.,amount.x);
          }else{
            axis=vec2(1.);
            filament=vec3(0.);
            if(amount.z<0.) span*=1.+1.4*smoothstep(290.,1600.,d);
            gain=amount.z<0.?doorLight*(1.-smoothstep(3700.,6990.,d)):exp(-d/4900.)*(1.-smoothstep(2300.,5600.,d));
          }
          p.xy+=lens*span;
          float dry=immersion<0.?1.:smoothstep(.04,3.8,-eyeDepth);
          filament*=dry;
          light=glowColor*amount.y*gain*dry;
          gl_Position=projectionMatrix*p;
          // These additive sprites never write depth. Retain normal
          // occlusion against the steel without changing the camera.
          if(bank) gl_Position.z=min(gl_Position.z,gl_Position.w*.9999998);
        }
      `,
        fragmentShader: `
        varying vec2 lens, axis;
        varying vec3 light, filament;
        void main(){
          float r=length(lens);
          float ring=(.085*exp(-9.*r)+.19*exp(-32.*r)+.19*exp(-32.*length(lens*vec2(.34,4.))))*(1.-smoothstep(.36,.5,r));
          vec2 delta=vec2(max(abs(lens.x)-axis.x,0.),lens.y)/axis.y;
          gl_FragColor=vec4(light*ring+filament*exp(-dot(delta,delta)),1.);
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
      m.userData.cullDistance = 5550
      parent.add(m)
    }
    batches.clear()
  }

  const kit = { units, box, tube, line, cable, put, halo, pool, rng, segments, landing }
  yield* endlessDeck(kit)
  doorway(kit, 95, -1)
  doorway(kit, exitZ, 1)
  yield* canopy(kit)
  atlas.needsUpdate = true
  yield* flush()
  flares()
  const chunks = scene.children.filter((m) => m.userData.cullDistance)
  function view(p) {
    circuit.value = 1 - 0.42 * T.MathUtils.smoothstep(-p.z, 600, landing)
    for (const m of chunks) {
      const b = m.boundingSphere
      m.visible = b.center.distanceToSquared(p) < (m.userData.cullDistance + b.radius) ** 2
    }
  }
  const doorLight = (architecture.uniforms.doorLight ??= { value: 0 })
  let called = false
  suspendedDust(T, scene, rng, architecture.uniforms)
  const beast = yield* animal(scene, architecture, rng)
  let clock = 0
  const meeting = encounter(
    beast,
    visitor.value,
    eye.value,
    piers,
    overDeck,
    surf.value,
    caudal.value,
    dorsal.value,
    (p, dx, dz) => world.swimming && !world.climbing && world.move(p, dx, dz),
    { endless: true },
  )
  const wake = createWake(scene, water, beast, piers)
  const portals = [threshold(0, 0, 95, 0, -1), threshold(0, 0, exitZ, 0, 1)]
  for (const port of portals) port.mist = true
  const world = {
    portals,
    controls: {},
    wading: 0,
    submerged: false,
    swimming: false,
    outageAge: -1,
    preview(proxy, port, dt = 0) {
      time.value = clock += Math.min(0.12, dt)
      view(proxy.position)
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
      world.outageAge = architecture.uniforms.outageAge.value = -1
      called = false
      doorLight.value = 0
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
      const { z } = camera.position
      // The breaker latches only in the swim gap. Going back, diving,
      // or climbing onto the landing must never restart the sequence.
      if (world.outageAge >= 0) world.outageAge += Math.min(dt, 0.12)
      else if (world.swimming && -z >= segments[segments.length - 1].b && -z < landing)
        world.outageAge = 0
      architecture.uniforms.outageAge.value = world.outageAge
      view(camera.position)
      // Once a player has seen the light, leave it on even if they back away.
      called ||= z < -18840
      if (called) doorLight.value = dt === 0 ? 1 : Math.min(1, doorLight.value + dt * 1.2)
      world.zone = z < -13200 ? 'Abyssal reserve' : 'Sounding'
      world.depth = 0.9 + 0.1 * T.MathUtils.clamp(-z / landing, 0, 1)
      world.pulse = meeting.update(
        camera,
        dt,
        world.submerged,
        clock,
        world.swimming && world.eyeDepth > -15 && !world.climbing,
      )
      wake.update(dt, meeting.result)
      return z > exitZ - 15 && through(camera.position, portals[1])
    },
  }
  body.bind(world)
  return world
}
