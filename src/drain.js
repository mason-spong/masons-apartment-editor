import * as T from 'three'

// Small water loads drain independently. All distances are fractions of
// image height, except the two centre coordinates stored as UVs.
export const beadCount = 24
export function wetOptics(scene, random = Math.random) {
  const lens = (scene.userData.lens = new T.Vector4(-1, 0, 0, 0))
  const beads = (lens.beads = Array.from({ length: beadCount }, () => new T.Vector4(0, 0, 0, 0)))
  const motion = beads.map(() => ({}))
  let lastPitch = 0,
    lastYaw = 0,
    peak = 0,
    soak = 0,
    rise = 0,
    wet = false
  const { clamp, smoothstep } = T.MathUtils
  return (world, dt, camera) => {
    if (!camera || !world || !dt) {
      lens.x = -1
      lastPitch = camera?.rotation.x ?? 0
      lastYaw = camera?.rotation.y ?? 0
      peak = soak = rise = 0
      wet = !!world?.submerged
      return
    }
    const pitch = camera.rotation.x
    const yaw = camera.rotation.y
    const horizontal = clamp(Math.sin(yaw - lastYaw) / dt, -4, 4)
    const vertical = clamp((pitch - lastPitch) / dt, -4, 4)
    lastYaw = yaw
    lastPitch = pitch
    const gravity = Math.max(0, Math.cos(pitch))
    if (world.submerged) {
      if (!wet) {
        peak = rise = 0
        soak *= 0.36
      }
      wet = true
      lens.x = -1
      peak = Math.max(peak, world.eyeDepth)
      soak += (1 - soak) * (1 - Math.exp(-dt * 1.65))
      rise += ((world.velocityY || 0) - rise) * (1 - Math.exp(-dt * 11))
      return
    }
    if (wet) {
      wet = false
      // A graze at the waterline leaves scarcely a trace. Hold onto
      // some of the previous load if the head dips back in immediately.
      const momentum = smoothstep(0.64 * rise + 0.36 * (world.velocityY || 0), 0, 66)
      const load = soak * (0.27 + 0.73 * smoothstep(peak, 0.1, 11)) * (0.61 + 0.39 * momentum)
      if (load < 0.045) return
      lens.set(0, random() * 257, load, load)
      for (let i = 0; i < beads.length; i++) {
        const bead = beads[i],
          m = motion[i]
        const x = random(),
          y = random()
        const side = random() < 0.5 ? -1 : 1
        if (random() < 0.62) {
          bead.x = 0.5 + side * (0.317 + 0.173 * x)
          bead.y = y
        } else {
          bead.x = x
          bead.y = 0.5 + side * (0.335 + 0.15 * y)
        }
        m.radius = (0.005 + 0.0137 * random() ** 1.35) * (0.66 + 0.34 * load)
        bead.z = m.radius
        bead.w = 0
        m.mobility = ((0.08 + 0.92 * random()) * m.radius) / 0.015
        m.vx = horizontal * 0.045 * m.mobility
        m.vy = -(0.03 + 0.59 * momentum + 0.04 * vertical) * m.mobility
        m.life = 0.54 + 0.73 * load + random() * 0.99
        m.stick = 0.06 + 0.94 * random()
      }
    }
    if (lens.x < 0) return
    lens.x += dt
    const age = lens.x
    soak *= Math.exp(-dt * 2.15)
    // Small loads cling to the perimeter. Tilting the eye reduces the
    // component of gravity parallel to the lens. Turns overcome pinning.
    const head = Math.hypot(horizontal, vertical)
    lens.w *= Math.exp(-dt * (3.8 + gravity * 3.5 + head))
    let alive = false
    for (let i = 0; i < beads.length; i++) {
      const m = motion[i],
        b = beads[i]
      if (age >= m.life) {
        b.w = 0
        continue
      }
      alive = true
      const move = smoothstep(age + 0.13 * head, m.stick * 0.38, m.stick * 0.38 + 0.27)
      const drag = 1 - Math.exp(-dt * 11)
      m.vx += (horizontal * 0.074 * m.mobility - m.vx) * drag
      m.vy += (-m.mobility * (gravity * (0.022 + 0.42 * move) + vertical * 0.084) - m.vy) * drag
      b.x += (m.vx * dt) / camera.aspect
      b.y += m.vy * dt
      const left = 1 - age / m.life
      b.z = m.radius * (0.61 + 0.39 * left)
      b.w = loadAlpha(lens.z, left, age)
    }
    if (!alive) lens.x = -1
  }
}
function loadAlpha(load, left, age) {
  return load * T.MathUtils.smoothstep(age, 0, 0.076) * T.MathUtils.smoothstep(left, 0, 0.5)
}

// Refraction bends the actual scene underneath the bead, including lamps.
// No tint, blur or distortion at all through the central 60% of the frame.
export const drain = /* glsl */ `
 uniform vec4 lens;
 uniform vec4 beads[${beadCount}];
 vec3 draining(vec2 uv,vec3 dry){
   if(lens.x<0.)return dry;
   vec2 p=uv-.5;
   float edge=max(abs(p.x),abs(p.y));
   if(edge<=.3)return dry;
   vec2 size=vec2(textureSize(src,0));
   vec2 scale=vec2(size.x/size.y,1.);
   float veil=lens.w*smoothstep(0.,.06,lens.x)*smoothstep(.35,.54,edge);
   vec2 drift=sin(uv.yx*39.+lens.y+vec2(4.,1.)*lens.x+sin(uv*42.));
   vec2 shift=drift*.0055*veil;
   float alpha=.24*veil;
   float flash=0.;
   for(int i=0;i<${beadCount};i++){
     vec4 b=beads[i];
     if(b.w<=0.)continue;
     vec2 delta=(uv-b.xy)*scale;
     if(abs(delta.x)>b.z*1.31||abs(delta.y)>b.z*2.18)continue;
     vec2 f=delta/b.z;
     f.y*=1.-min(.44,18.*b.z);
     f.x*=1.+.18*clamp(f.y,-1.,1.);
     float d=dot(f,f);
     float weight=(1.-smoothstep(.43,1.13,d))*b.w;
     float rim=max(0.,-f.y)*smoothstep(.36,.90,d);
     float gleam=max(0.,1.-6.*dot(f-vec2(-.29,.45),f-vec2(-.29,.45)));
     flash+=(.042*rim+.129*gleam*gleam+.016*max(0.,f.y))*weight;
     shift-=b.z*1.16*f*weight;
     alpha+=.49*weight;
   }
   if(alpha<.001)return dry;
   vec3 wet=texture2D(src,uv+shift/scale).rgb*(1.-alpha*.12)+vec3(.87,.94,1.)*flash;
   return mix(dry,wet,min(.53,alpha)*smoothstep(.30,.376,edge));
 }
`
