import * as T from 'three'

// The slope, bright leading lip and darker lee come from the same
// world-space packet. The band of frequencies spreads behind its front.
const capacity = 14
export const strokeField = /* glsl */ `
  uniform vec4 wake[${capacity}];
  uniform float wakeUntil;
  vec4 strokes(vec2 q,float t,vec2 grain){
    vec4 flow=vec4(0.);
    float footprint=length(fwidth(q));
    vec2 view=q-cameraPosition.xz;
    if(t>wakeUntil || dot(view,view)>94000. || footprint>9.)return flow;
    float warp=dot(grain,vec2(5.9,4.2));
    warp+=.63*sin(q.x*.88+q.y*.52+grain.y*4.+.72*t)*sin(q.y*1.08-t*.67);
    float sparkle=clamp(.49+grain.y*2.12-grain.x*1.57,.053,1.67);
    for(int i=0;i<${capacity};i++){
      vec4 event=wake[i];
      float age=t-event.z;
      if(age<=0. || age>=2.25)continue;
      vec2 delta=q-event.xy;
      float r=length(delta);
      float u=r-(57.+6.*event.w)*age;
      if(abs(u)>52.)continue;
      float x=u+warp;
      float pulse=event.w*smoothstep(0.,.155,age)*(1.-smoothstep(1.12,2.25,age));
      float width=12.+age*7.;
      float gain=pulse*(1.-smoothstep(42.,52.,abs(u)))*exp(-.83*age-x*x/(width*width))*smoothstep(0.,5.,r);
      float phase=x*(.482-.0039*x);
      float slope=sin(phase)+.14*sin(phase*2.21+1.5*grain.x);
      float crest=max(0.,cos(phase));
      flow.xy+=(delta/max(.1,r))*gain*slope;
      float band=crest*crest*crest;
      flow.z+=gain*band*band*(.23+band*band*sparkle)*sparkle;
      flow.w+=gain*max(0.,slope);
    }
    flow*=1.-smoothstep(1.5,9.,footprint);
    // At the swimmer's nose the view is almost normal to the surface.
    // Lose the bright grazing glint there without losing local distortion.
    flow.z*=.12+.88*smoothstep(4.,28.,length(view));
    flow.z/=1.+.72*flow.z;
    // Limit how fast even coincident fronts can turn a reflected light.
    flow.xy*=.137/(1.+.57*dot(flow.xy,flow.xy));
    return flow;
  }
  vec3 lip(vec3 color,vec4 s,float glint){
    return color*(1.-min(.46,s.w*.38))+vec3(.69,.92,1.)*glint*s.z;
  }
`

export function waterContact(material, time) {
  const wake = Array.from({ length: capacity }, () => new T.Vector4(0, 0, -100, 0))
  const until = { value: -1 }
  Object.assign(material.uniforms, { wake: { value: wake }, wakeUntil: until })
  let lastX,
    lastZ,
    side = 1,
    index = 0,
    lastHit = -1,
    lastStep = -1,
    next = 0,
    wet = false
  let rightX = 1,
    rightZ = 0
  function emit(x, z, strength) {
    const t = time.value
    if (t - wake[index].z < 2.25) return
    wake[index].set(x, z, t, strength)
    index = (index + 1) % capacity
    until.value = t + 2.25
  }
  function ripple(p, sign = 0) {
    const t = time.value
    if (sign && t - lastStep >= 0.15) {
      lastStep = t
      emit(p.x + rightX * sign * 5, p.z + rightZ * sign * 5, 1.21)
    } else if (!sign && t - lastHit >= 0.24) {
      lastHit = t
      emit(p.x, p.z, 1.57)
    }
  }
  function update(world, dt, camera) {
    const t = time.value
    if (!world || !dt) {
      if (until.value >= 0) for (const packet of wake) packet.z = -100
      until.value = -1
      next = t + 0.085
      lastHit = lastStep = -1
      lastX = camera?.position.x
      lastZ = camera?.position.z
      wet = !!world?.submerged
      return
    }
    const p = camera.position
    rightX = Math.cos(camera.rotation.y)
    rightZ = -Math.sin(camera.rotation.y)
    const velocity = Math.hypot(p.x - lastX, p.z - lastZ) / dt || 0
    const effort = Math.min(1, velocity / 64)
    lastX = p.x
    lastZ = p.z
    if (wet !== world.submerged) ripple(p)
    wet = world.submerged
    if (!world.swimming || world.eyeDepth > 12 || t < next) return
    // Alternate reaches, then scull a little more gently while treading.
    // Ripples are released in front of the eye so a fast swimmer can
    // actually see their hands' disturbance, even looking straight ahead.
    const reach = 12 + 15 * effort
    side = -side
    const cross = side * (12 + 4 * effort)
    const strength = (0.53 + 0.68 * effort) * (1 - T.MathUtils.smoothstep(world.eyeDepth, 0, 12))
    emit(p.x + rightZ * reach + rightX * cross, p.z - rightX * reach + rightZ * cross, strength)
    next = t + 0.71 - 0.42 * effort + 0.042 * side
  }
  return { update, ripple }
}
