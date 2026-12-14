import { wetOptics } from './drain.js'
import { strokeField, waterContact } from './playerWater.js'
import * as T from 'three'

// Water only consumes position in its vertex stage. A compact regular
// grid avoids building and uploading an unused UV and normal stream.
export function* waterMesh(width, depth, cols, rows) {
  const stride = cols + 1
  const xyz = new Float32Array(stride * (rows + 1) * 3)
  const Index = stride * (rows + 1) < 65535 ? Uint16Array : Uint32Array
  const triangles = new Index(cols * rows * 6)
  for (let y = 0, k = 0; y <= rows; y++) {
    for (let x = 0; x <= cols; x++) {
      const p = x + stride * y
      xyz[p * 3] = (x / cols - 0.5) * width
      xyz[p * 3 + 1] = (0.5 - y / rows) * depth
      if (x === cols || y === rows) continue
      triangles[k++] = p
      triangles[k++] = p + stride
      triangles[k++] = p + 1
      triangles[k++] = p + stride
      triangles[k++] = p + stride + 1
      triangles[k++] = p + 1
    }
    if (y % 32 === 0) yield
  }
  const geom = new T.BufferGeometry()
  geom.setAttribute('position', new T.BufferAttribute(xyz, 3))
  geom.setIndex(new T.BufferAttribute(triangles, 1))
  geom.boundingSphere = new T.Sphere(new T.Vector3(), Math.hypot(width, depth) * 0.5 + 4)
  return geom
}

// Light loss and scatter in water. World units are inches; the breathing
// layer and the lighting share a scalar immersion value so a reflected
// camera under the pool doesn't cause a spurious underwater frame.
const waterLight = /* glsl */ `
 // The reservoir dims over its length. Apply the same loss to scattered
 // overhead light in the water, without changing its optical range.
 // Unpowered uniforms in other pools default to zero (full exposure).
 uniform float circuitGain;
 float scatterGain(){return circuitGain>0. ? circuitGain : 1.;}
 // The underside and the solid objects behind it must converge to the
 // same color, even in the deepest part of the black water.
 // Fine parallel caustic bands follow a slanted incident ray. Project a
 // short segment through the beam and soften across the length sampled,
 // so the bright folds do not track screen coordinates or move with a turn.
 vec3 milkyLight(float density,vec3 v,float depth,float d,float t){
    if(density<1.58 || depth<.1)return vec3(0.);
    // Average the beam over the effective path to avoid a hard crease
    // against a close wall or along the lower edge of Snell's window.
    float path=218.*(1.-exp(-d*.0051));
    vec2 direction=vec2(-.18,-.14);
    vec2 slope=v.xz-direction*v.y;
    vec2 q=cameraPosition.xz+direction*depth+slope*path*.54;
    float phase=dot(q,vec2(.16,.059))+sin(dot(q,vec2(.058,-.013))+.32*t)*1.18;
    float drift=.46*sin(.055*q.y-.13*t)+.35*cos(.72*phase+t*.32);
    float width=dot(slope,vec2(.16,.059))*path;
    float wave=.55+.45*sin(phase+drift+.31*t);
    float profile=(pow(wave,3.)+.16)/(1.+width*width*.022);
    float flow=.56+.44*cos(q.y*.023+q.x*.031+sin(q.x*.055-.22*t));
    float glow=.062+.94*pow(max(0.,dot(v,normalize(vec3(-.18,1.,-.14)))),2.);
    float reach=smoothstep(2.,80.,d)*smoothstep(.1,30.,depth)*exp(-.0068*depth);
    // Reserve visible shafts for the pool of light below each roof
    // opening. Outside it, especially looking down, keep diffuse haze
    // without lighting up the bands where two ray slopes align.
    if(density<1.78){
      vec2 a=(mod(q+vec2(360.,0.),720.)-360.)/295.;
      float pool=exp(-dot(a,a));
      reach*= (.10+.57*pool)*smoothstep(-.32,.65,v.y);
    }
    // A second, much wider family of shafts from the overhead softboxes.
    // The box pattern is fixed in the room. Its projected shimmer turns to
    // a haze for oblique rays, and disappears as the diver leaves the light.
    vec2 crossRay=vec2(.21,.977);
    float band=dot(q,crossRay)*.092+.17*t+.51*sin(.042*q.x-.21*t);
    float smear=dot(slope,crossRay)*path*.092;
    float aperture=pow(.5+.5*cos(band),3.)/(1.+.098*smear*smear);
    float ceiling=smoothstep(-.52,.75,v.y);
    float broad=(.28+.72*ceiling)*(.17+.83*aperture)*(.54+.46*flow);
    float tank=1.-smoothstep(1.69,1.78,density);
    float core=.5+.5*cos(q.x*.026+q.y*.034+.18*sin(t*.33));
    float bank=(.29+core*.76)*(.25+.75*smoothstep(-.39,.61,v.y));
    return scatterGain()*(vec3(.044,.11,.092)*glow*flow*profile+vec3(.018,.069,.056)*broad
       +tank*vec3(.029,.114,.108)*(bank*.45+broad*.59)*smoothstep(68.,408.,d))*reach;
 }
 vec3 incidentLight(float density,vec3 v,float depth,float shaft){
    vec3 scatter=mix(vec3(.028,.36,.43),vec3(.0017,.024,.027),smoothstep(.77,1.58,density));
    float incident=.009+.991*exp(-depth*.0042*density);
    float beam=pow(max(0.,dot(v,normalize(vec3(-.18,1.,-.14)))),3.);
    return scatterGain()*scatter*incident*(.71+.31*v.y+shaft*beam*1.56);
 }
`
export const attenuation =
  waterLight +
  /* glsl */ `
 uniform float immersion,eyeDepth;
 vec3 waterPath(vec3 p,vec3 color,float line,float density,float t,float emission){
   // The reflection and refraction cameras sample the room in air.
   // For a real eye compute the length actually travelled through water.
   // This includes geometry visible when the surface cuts the near plane.
   if(immersion<0. || (eyeDepth< -3. && p.y>=line))return color;
   vec3 ray=p-cameraPosition;
   float d=length(ray);
   vec3 v=ray/max(.1,d);
   // A dry hallway has no water in the collision map. Never use its
   // sentinel eyeDepth to measure the optical path *into* an adjacent pool.
   float deep=smoothstep(.77,1.58,density);
   float eye=mix(line-cameraPosition.y,eyeDepth,smoothstep(-4.,-1.,eyeDepth));
   float depth=max(0.,eye);
   float wetEnd=max(0.,line-p.y);
   if(eye<=0.) d*=wetEnd/max(.001,wetEnd-eye);
   else if(p.y>line)d*=depth/max(.001,depth+p.y-line);
   // Only shield dry geometry visible through the near clip at the
   // meniscus. The submerged body and architecture should stay in view.
   float edge=smoothstep(-1.7,.15,eye)*(1.-smoothstep(.36,.72,v.y))*step(line,p.y);
   d=max(d,edge*min(length(ray),300.));
   if(d<.01)return color;
   // Beyond extinction the water column cannot depend on the distance
   // to the wall behind it. Keep the sampled light path fixed there.
   if(deep>.999)d=min(d,840.);
   float beam=pow(max(0.,dot(v,normalize(vec3(-.18,1.,-.14)))),3.);
   vec2 sail=cameraPosition.xz+v.xz*min(211.,d)-vec2(.17,.12)*(depth+v.y*d*.37);
   float streak=sin(dot(sail,vec2(.052,.071))+t*.21)+.57*sin(dot(sail,vec2(.204,.31))+t*.61);
   float shaft=.76+streak*.15+.09*sin(streak*6.2+t*.25);
   // The tiled baths have a real bottom. Black water has much lower
   // incident light, but a suspended object keeps its shape for 15–30 ft.
   vec3 k=mix(vec3(.011,.0059,.0048),vec3(.0061,.00405,.00425),deep);
   d*=mix(.74,1.,max(deep,smoothstep(-2.,2.,eye)));
   float roll=max(0.,(d-260.)*.0064);
   vec3 extinction=exp(-density*d*k-deep*roll*roll);
   vec3 water=mix(vec3(.028,.36,.43),vec3(.0017,.024,.027),deep);
   float incident=.009+.991*exp(-depth*.0042*density);
   vec3 haze=incidentLight(density,v,depth,shaft);
   vec3 tint=vec3(.62,.91,1.)*mix(vec3(.052,.12,.168),vec3(1.),incident);
   float live=max(emission,smoothstep(.21,1.2,max(color.r,max(color.g,color.b))));
   vec3 transmitted=color*mix(vec3(1.),mix(tint,vec3(1.),live),1.-exp(-density*d*.011));
   // Light has to get down to the object, too. Emitting surfaces such
   // as an eye or a pilot lamp pay only for the return path.
   transmitted*=mix(1.,.006+.994*exp(-wetEnd*.006),deep*(1.-live));
   vec3 sampleColor=mix(haze,transmitted,extinction);
   sampleColor+=scatterGain()*incident*water*shaft*beam*.2*(1.-exp(-.03*d));
   sampleColor+=milkyLight(density,v,depth,d,t);
   return mix(color,sampleColor,smoothstep(0.,2.,d));
 }
 vec3 attenuate(vec3 p,vec3 color,float line,float density,float t){
   return waterPath(p,color,line,density,t,0.);
 }
`
// Reuse the planar reflection target below the waterline. The wider virtual
// camera covers rays refracted back towards the horizon at Snell's window.
export const underwater =
  waterLight +
  /* glsl */ `
 uniform mat4 throughWater;
 uniform float immersion,eyeDepth;
 ${strokeField}
 // The camera rolls around neither axis in first-person mode. Resolve
 // the two slope components around its yaw, preserving both even with
 // the view pitched straight down toward a reflection.
 vec2 crestFrame(vec2 grad){
   vec2 right=vec2(viewMatrix[0].x,viewMatrix[2].x);
   return vec2(dot(right,grad),dot(vec2(-right.y,right.x),grad));
 }
 vec3 surfaceColor(vec3 shade,vec3 p,float density){
   float wet=smoothstep(-1.8,.1,eyeDepth);
   float down=1.-smoothstep(-.19,.56,normalize(p-cameraPosition).y);
   vec3 scatter=mix(vec3(.028,.25,.33),vec3(.001,.018,.021),smoothstep(.73,1.61,density));
   return mix(shade,scatter,wet*down);
 }
 vec3 snell(vec3 p,vec3 normalWS,float d,float t,float density){
   vec3 ray=normalize(p-cameraPosition);
   vec3 v=refract(ray,-normalWS,1.3333);
   vec4 ndc=throughWater*vec4(v,0.);
   vec2 uv=.5+.5*ndc.xy/max(.001,ndc.w);
   float coverage=smoothstep(.0,.08,min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y)));
   float window=smoothstep(.649,.718,dot(ray,normalWS));
   float deep=smoothstep(.73,1.61,density);
   vec3 blue=mix(vec3(.016,.201,.27),vec3(.001,.024,.029),deep);
   vec3 shimmer=mix(blue*1.8,texture2D(tDiffuse,clamp(uv,.001,.999)).rgb,coverage*step(.001,ndc.w));
   float rim=pow(1.-abs(dot(ray,normalWS)),4.);
   // Crossed, evenly spaced bands read as a net when viewed from below.
   // Let the moving slopes break up the broad, advected folds of light.
   vec2 q=p.xz;
   vec2 warp=vec2(sin(dot(q,vec2(.031,-.021))+.49*t),
                  cos(dot(q,vec2(.017,.052))-.34*t));
   q+=warp*15.+normalWS.xz*49.;
   float swell=sin(dot(q,vec2(.039,.068))-.71*t);
   float curl=sin(dot(q,vec2(-.094,.033))+.58*t+swell*1.3);
   float luma=.54*swell+.29*curl+.17*sin(dot(q,vec2(.132,.072))-.87*t+curl);
   vec3 underside=scatterGain()*blue*(.65+rim*.41+.18*luma+normalWS.z*1.03);
   vec3 sheen=mix(underside,shimmer,window*.84);
   vec3 fog=incidentLight(density,ray,max(0.,eyeDepth),.74+.12*luma);
   vec3 falloff=exp(-density*d*vec3(.0075,.0045,.0037));
   // Past the critical angle, light comes from the dark room below.
   float lowLight=mix(1.,exp(-density*eyeDepth*.008),deep*(1.-window));
   return mix(fog,sheen*lowLight,falloff)+milkyLight(density,ray,eyeDepth,d,t);
 }
`
export function immersionFx(scene, water, uniforms, time) {
  const mat = water.material
  const immersion = uniforms.immersion
  const throughWater = { value: new T.Matrix4() }
  const eyeDepth = (uniforms.eyeDepth = { value: -1e5 })
  Object.assign(mat.uniforms, { immersion, throughWater, eyeDepth })
  const view = new T.PerspectiveCamera(),
    reflect = water.onBeforeRender
  const normalProjection = new T.PerspectiveCamera()
  const originalColor = scene.background.clone()
  const dark = new T.Color().setRGB(0.001, 0.015, 0.025)
  water.onBeforeRender = function (renderer, scene, camera, ...other) {
    if (immersion.value <= 0.5) {
      const saved = immersion.value
      try {
        // Never stack the portal's oblique plane on the water clip plane.
        normalProjection.copy(camera, false)
        normalProjection.updateProjectionMatrix()
        normalProjection.updateMatrixWorld()
        normalProjection.position.y = Math.max(
          water.position.y + 0.035,
          normalProjection.position.y,
        )
        normalProjection.updateMatrixWorld()
        immersion.value = -1
        reflect.call(water, renderer, scene, normalProjection, ...other)
      } finally {
        immersion.value = saved
      }
      return
    }
    const target = renderer.getRenderTarget()
    const previous = renderer.shadowMap.autoUpdate
    const clear = renderer.autoClear
    const saved = immersion.value
    camera.matrixWorld.decompose(view.position, view.quaternion, view.scale)
    view.fov = Math.min(157, camera.fov + 47)
    view.aspect = camera.aspect
    view.near = 0.5
    view.far = camera.far
    view.updateProjectionMatrix()
    view.updateMatrixWorld()
    throughWater.value.multiplyMatrices(view.projectionMatrix, view.matrixWorldInverse)
    try {
      immersion.value = -1
      particles.visible = false
      water.visible = false
      renderer.setRenderTarget(water.getRenderTarget())
      renderer.shadowMap.autoUpdate = false
      renderer.autoClear = true
      renderer.render(scene, view)
    } finally {
      renderer.autoClear = clear
      renderer.shadowMap.autoUpdate = previous
      renderer.setRenderTarget(target)
      immersion.value = saved
      particles.visible = true
      water.visible = true
    }
  }
  // Seeded microbubbles, suspended plaster and occasional large breath
  // bubbles. They move through world space, not across the display.
  let seed = 231
  const random = () => (seed = Math.imul(seed, 48271) >>> 0) / 4294967296
  const cloud = new T.BufferGeometry()
  const driftY = { value: 0 }
  cloud.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      Array.from({ length: (uniforms.visitor ? 7310 : 3100) * 3 }, random),
      3,
    ),
  )
  const particles = new T.Points(
    cloud,
    new T.ShaderMaterial({
      uniforms: {
        time,
        immersion,
        driftY,
        eyeDepth,
        lamp: { value: uniforms.visitor ? 1 : 0 },
      },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `
      uniform float time,immersion,driftY,eyeDepth,lamp;
      varying vec2 opacity;
      void main(){
        // Type must not be a function of altitude or the rising bubbles
        // leave a horizontal slab of empty water at their seed height.
        float bubble=step(.934,fract(71.53*position.x+39.19*position.z));
        vec3 seed=position*308.;
        float speed=mix(.52,12.+34.*position.z,bubble);
        vec3 drift=vec3(3.1*sin(time*.57+seed.y),time*speed+driftY,2.84*sin(seed.x+time*.7));
        vec3 d=mod(seed+drift-cameraPosition+154.,308.)-154.;
        vec4 eye=viewMatrix*vec4(cameraPosition+d,1.);
        gl_Position=projectionMatrix*eye;
        float size=mix(.17+.12*position.z,.48-.19*sin(seed.x),bubble)*(1.+.42*lamp);
        gl_PointSize=clamp(474.*size/max(.1,-eye.z),.4,27.);
        float alpha=(1.-smoothstep(18.,139.,length(d)))*smoothstep(4.,18.,length(d));
        // The film handles exact depth occlusion. Dissolve just before
        // contact with the moving waterline, even in shallow pools.
        alpha*=smoothstep(0.,mix(4.,1.7,bubble),eyeDepth-d.y);
        float veil=1.-.68*smoothstep(140.,555.,eyeDepth);
        vec3 world=cameraPosition+d;
        float light=pow(.5+.5*cos(.092*dot(world.xz,vec2(.21,.977))+.017*world.y+.17*time),3.);
        float lit=1.+light*(1.-smoothstep(45.,270.,eyeDepth))*1.7;
        opacity=vec2(alpha*immersion*(.11+.22*position.z)*veil*lit*(1.+.67*lamp),bubble);
      }`,
      fragmentShader: `
      varying vec2 opacity;
      void main(){
        vec2 uv=gl_PointCoord-.5;
        float d=length(uv);
        float ring=exp(-256.*(d-.31)*(d-.31))*.55;
        float glint=exp(-143.*dot(uv+.184,uv+.184));
        float luma=mix(exp(-18.*d*d),ring+glint,opacity.y);
        gl_FragColor=vec4(.57,.89,1.,luma*opacity.x);
      }`,
    }),
  )
  // Both materials are transparent. Draw sediment after refraction
  // with depth testing intact, so only motes on this side survive.
  particles.renderOrder = water.renderOrder + 1
  particles.frustumCulled = false
  scene.add(particles)
  const contact = waterContact(mat, time)
  const drain = wetOptics(scene)
  mat.side = T.DoubleSide
  mat.forceSinglePass = true
  function update(world, dt, camera) {
    const active = !!world?.submerged
    contact.update(world, dt, camera)
    drain(world, dt, camera)
    particles.visible = active
    // Recycle sediment past the swimmer even after physical descent
    // is compressed. The return journey remains short and predictable.
    driftY.value = (driftY.value + (world?.downCurrent || 0) * dt) % 308
    eyeDepth.value = world?.eyeDepth ?? -1e5
    immersion.value = world?.immersion || 0
    if (immersion.value > 0) scene.background.copy(originalColor).lerp(dark, immersion.value)
    else scene.background.copy(originalColor)
  }
  update.ripple = contact.ripple
  return update
}
