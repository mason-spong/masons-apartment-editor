// A fixed-size forward light list for each four-foot patch. Coordinates in
// this atlas are in inches, including a luminous rectangle's real extent.
// The lists include emitters across open boundaries, independent of camera.
import * as T from 'three'
const count = 8,
  tile = 48,
  nx = 75,
  nz = 120
const clamp = (x, n) => Math.min(n - 1, Math.max(0, Math.floor(x)))
export function* lightAtlas(lamps) {
  const cells = Array.from({ length: nx * nz }, () => [])
  let batch = 0
  for (const lamp of lamps) {
    if (++batch % 48 === 0) yield
    const { x, z, w, d, radius, c } = lamp
    const wide = radius + w * 0.5 + tile
    const deep = radius + d * 0.5 + tile
    const power = c.r * 0.36 + c.g * 0.52 + c.b * 0.12
    for (
      let j = clamp((z + 5400 - deep) / tile, nz);
      j <= clamp((z + 5400 + deep) / tile, nz);
      j++
    ) {
      for (
        let i = clamp((x + 1800 - wide) / tile, nx);
        i <= clamp((x + 1800 + wide) / tile, nx);
        i++
      ) {
        const dx = Math.max(0, Math.abs(x + 1800 - (i + 0.5) * tile) - w * 0.5)
        const dz = Math.max(0, Math.abs(z + 5400 - (j + 0.5) * tile) - d * 0.5)
        const dist = Math.hypot(dx, dz)
        if (dist > radius + tile) continue
        const score = power * Math.pow(Math.max(0.001, 1 - dist / (radius + tile)), 2)
        const bin = cells[i + j * nx]
        if (bin.length < count || score > bin.at(-1).score) {
          let k = bin.length
          while (k > 0 && bin[k - 1].score < score) k--
          bin.splice(k, 0, { lamp, score })
          if (bin.length > count) bin.pop()
        }
      }
    }
  }
  const data = new Float32Array(nx * nz * count * 12)
  for (let index = 0; index < cells.length; index++) {
    if (index % 384 === 0) yield
    const bin = cells[index]
    bin.forEach(({ lamp }, i) => {
      const { x, y, z, w, d, radius, c, fixture } = lamp
      // Keep a fixture continuous when its rank changes between patches.
      // If the adjacent list omits it, feather only that edge in world space.
      const neighbours = [-1, 1, -nx, nx]
      let mask = 0
      for (const [bit, offset] of neighbours.entries()) {
        const adjacent = cells[index + offset]
        if (adjacent && !adjacent.some((t) => t.lamp === lamp)) mask |= 1 << bit
      }
      data.set(
        [x, y, z, radius, c.r, c.g, c.b, fixture ? 1 : 0, w * 0.5, d * 0.5, mask, 0],
        (index * count + i) * 12,
      )
    })
  }
  const tex = new T.DataTexture(data, nx * count * 3, nz, T.RGBAFormat, T.FloatType)
  tex.needsUpdate = true
  return tex
}

// Height mask for key shadows. Placing it from actual slabs keeps the walls
// and room-size dividers opaque, but lets light spill across desks and carts.
export function blockers() {
  const scale = 0.5,
    w = 1800,
    d = 2880
  const map = new Uint8Array(w * d)
  const tex = new T.DataTexture(map, w, d, T.RedFormat)
  tex.magFilter = T.LinearFilter
  tex.minFilter = T.LinearMipmapLinearFilter
  tex.generateMipmaps = true
  tex.needsUpdate = true
  return {
    tex,
    stamp(x, z, width, depth, h) {
      if (h <= 2 || x >= 1800) return
      const x0 = clamp((x + 1800 - width * 0.5) * scale, w),
        x1 = clamp((x + 1800 + width * 0.5) * scale, w)
      const z0 = clamp((z + 5400 - depth * 0.5) * scale, d),
        z1 = clamp((z + 5400 + depth * 0.5) * scale, d)
      const height = Math.min(255, Math.round(h * 0.5))
      for (let y = z0; y <= z1; y++)
        for (let i = y * w + x0, end = y * w + x1; i <= end; i++)
          if (map[i] < height) map[i] = height
    },
  }
}
export const lampShader = /* glsl */ `
  uniform sampler2D fixtures, shadowHeight,waxMap;
  uniform mat4 waxProjection;
  uniform float waxPresent;
  const vec2 planOrigin=vec2(1800.,5400.);
  const vec2 planSize=vec2(3600.,5760.);
  float shadowLine(vec2 at,vec2 a,vec2 b){
    vec2 e=b-a;
    return length(at-a-e*clamp(dot(at-a,e)/dot(e,e),0.,1.));
  }
  // Project onto the risers and tile from the actual troffer over
  // the threshold, using distances to the rail and supply pipe axes.
  float landingShadow(vec3 q){
    if(q.x> -43. || q.x< -110. || q.z>92. || q.y>106.)return 1.;
    vec3 v=q-vec3(0.,99.,54.);
    float railT=31./max(31.,abs(v.z));
    vec2 p=vec2(0.,99.)+railT*v.xy;
    float d=shadowLine(p,vec2(-55.,33.),vec2(-100.,57.));
    d=min(d,shadowLine(p,vec2(-54.,0.),vec2(-54.,33.)));
    d=min(d,shadowLine(p,vec2(-94.,24.),vec2(-94.,54.)));
    float drop=1.-smoothstep(.52,3.2,d);
    float rail=drop*smoothstep(1.,5.,abs(v.z)-31.);
    float pipeT=35./max(35.,-v.z);
    p=vec2(0.,99.)+pipeT*v.xy;
    d=shadowLine(p,vec2(-62.,0.),vec2(-62.,72.));
    d=min(d,shadowLine(p,vec2(-70.,80.),vec2(-94.,80.)));
    vec2 bend=p-vec2(-70.,72.);
    if(bend.x>=0. && bend.y>=0.)d=min(d,abs(length(bend)-8.));
    float pipe=(1.-smoothstep(1.5,4.5,d))*smoothstep(.38,2.,-v.z-35.);
    float contact=1.-smoothstep(2.,10.,d);
    return 1.-max(rail*.81,max(pipe*.87,.4*contact*smoothstep(34.,38.,-v.z)));
  }
  ivec2 cell(vec2 xz){
    return ivec2(clamp(floor((xz+planOrigin)/48.),vec2(0.),vec2(74.,119.)))*ivec2(24,1);
  }
  float feather(vec2 p,int mask) {
    if(mask==0)return 1.;
    vec2 d=fract((p+planOrigin)/48.);
    vec4 margins=vec4(d.x,1.-d.x,d.y,1.-d.y);
    vec4 edges=vec4(ivec4(mask)&ivec4(1,2,4,8));
    vec4 fade=step(vec4(.5),edges)*(1.-smoothstep(vec4(0.),vec4(.32),margins));
    return 1.-max(max(fade.x,fade.y),max(fade.z,fade.w));
  }
  float visibleLight(vec3 start,vec3 ray) {
    float cover=0.;
    for(int j=0;j<9;j++){
      float t=(float(j)+.61)/10.;
      vec3 p=start+t*ray;
      float height=textureLod(shadowHeight,(p.xz+planOrigin)/planSize,.12+t*1.68).r*510.;
      cover=max(cover,smoothstep(1.,5.+t*13.,height-p.y));
    }
    return 1.-cover*.87;
  }
  // Soft, elongated reflections evaluated at the projected source plane.
  // Only light-emitting fixtures have a reflected image, never bounce probes.
  vec3 polish(vec3 wp,vec3 v, int zone,float h,float rough) {
    float level=zone==5?h-61.:zone==6?170.:h-5.;
    vec2 probe=wp.xz+v.xz*(level-wp.y)/max(.16,v.y);
    ivec2 index=cell(probe);
    vec3 reflected=vec3(0.);
    for(int k=0;k<8;k++){
      ivec2 q=index+ivec2(k*3,0);
      vec4 f=texelFetch(fixtures,q,0);
      if(f.w==0.)break;
      vec4 b=texelFetch(fixtures,q+ivec2(1,0),0);
      if(b.a<.5)continue;
      vec3 footprint=texelFetch(fixtures,q+ivec2(2,0),0).xyz;
      vec2 extent=footprint.xy;
      float delta=f.y-wp.y;
      float t=delta/max(.08,v.y);
      vec2 offset=f.xz-wp.xz-v.xz*t;
      vec2 separation=sign(offset)*max(vec2(0.),abs(offset)-extent);
      vec2 direction=normalize(v.xz+.001);
      float axis=dot(separation,direction);
      float across=dot(separation,vec2(direction.y,-direction.x));
      float spread=5.+rough*(7.+abs(t)*.048);
      float p=(across*across+axis*axis*(.05+.82*v.y*v.y))/(spread*spread);
      reflected+=b.rgb*feather(probe,int(footprint.z))*(.69*exp(-p*.87)+.31*exp(-p*.15))*(1.-smoothstep(370.,900.,t));
    }
    return reflected;
  }
`
export const lampResponse = /* glsl */ `
  bool pool=zone==3;
  vec3 glow=vec3(1.,.88,.56);
  vec3 base=vec3(.115,.101,.070);
  if(zone==1) base*=.84;
  if(zone==2) {base=vec3(.085,.046,.032);glow=vec3(1.,.56,.27);}
  if(pool) {base=vec3(.11,.191,.209);glow=vec3(.72,1.1,1.26);}
  if(zone==4){base=vec3(.058,.084,.088);glow=vec3(.59,.94,.82);}
  if(zone==5){base=vec3(.102,.071,.063);glow=vec3(1.,.62,.34);}
  if(zone==6){base=vec3(.064,.077,.081);glow=vec3(.82,.88,.83);}
  if(zone==7){base=vec3(.083,.048,.057);glow=vec3(1.,.16,.061);}
  vec2 o=(wp.xz+4.*n.xz+planOrigin)/planSize;
  float contact=textureLod(occupancy,o,.42).r;
  float local=textureLod(occupancy,o,2.3).r;
  float broad=textureLod(occupancy,o,4.45).r;
  float ao=(1.-.64*contact-.36*local)*exp(-.046*abs(wp.y));
  float floorLine=exp(-abs(wp.y)*.22);
  float shad=(1.-.35*floorLine*(1.-an.y))*(.79+.21*smoothstep(0.,27.,min(abs(wp.y),h-wp.y)));
  shad*=1.-.72*ao-.23*(1.-broad)-.13*(1.-local);
  shad*=1.-.38*exp(-max(.0,h-wp.y)*.12)*(1.-an.y);
  vec3 specV=reflect(-V,n);
  vec3 light=base*(1.+.25*n.y-.15*n.x+.09*n.z);
  vec3 specular=vec3(0.);
  float hum=.997+.003*sin(clock*11.+vK.w);
  ivec2 index=cell(wp.xz);
  vec3 start=wp+4.4*n;
  for(int i=0;i<8;i++){
    ivec2 addr=index+ivec2(i*3,0);
    vec4 f=texelFetch(fixtures,addr,0);
    if(f.w==0.)break;
    vec4 c=texelFetch(fixtures,addr+ivec2(1,0),0);
    vec3 footprint=texelFetch(fixtures,addr+ivec2(2,0),0).xyz;
    vec2 size=footprint.xy;
    vec3 r=f.xyz-wp;
    r.xz-=clamp(r.xz,-size,size);
    float dist=max(.1,length(r));
    float t=dist/f.w;
    if(t>1.) continue;
    vec3 l=r/dist;
    float cosine=max(0.,dot(n,l));
    float reach=sqr(1.-t*t)/(.7+5.1*t*t);
    float shadow=1.;
    if(wp.y>=-1.&&dist>18.&&reach>.018&&cosine>.01) {
      shadow=mix(1.,visibleLight(start,r-4.4*n),smoothstep(.0,.24,cosine)*max(.38,n.y)*smoothstep(.018,.085,reach)*smoothstep(18.,28.,dist));
    }
    vec3 energy=c.rgb*reach*feather(wp.xz,int(footprint.z));
    // Light below the sconce skirts grazes the wall then fans out across
    // the rug. The broad amber oval is tied to each real fixture.
    if(zone==2&&f.y>60.&&f.y<84.&&f.w>=96.&&f.w<120.&&c.a<.5) {
      float back=smoothstep(2.,43.,r.y);
      float oval=exp(-.00145*dot(r.xz,r.xz));
      float pool=exp(-.0009*r.x*r.x-.00043*r.z*r.z);
      float block=smoothstep(0.,38.,r.y)*exp(-.00027*r.y*r.y);
      float fan=exp(-1.3*abs(r.x)/(7.+.96*abs(r.y)));
      // Two apertures in the pleated shade. Light close to the paper
      // is diffuse and amber. The open skirt makes a narrower fan.
      float aperture=1.-smoothstep(4.+.41*abs(r.y),13.+.78*abs(r.y),length(r.xz));
      float wash=exp(-.0022*dot(r.xz,r.xz)-.00092*r.y*r.y);
      float throwLight=.41+.59*aperture;
      float down=fan*block*.62*throwLight+.30*back*pool;
      light+=c.rgb*shadow*feather(wp.xz,int(footprint.z))*(down+back*oval*.75+wash*.66*throwLight);
      energy*=.38+.54*aperture;
    }
    if(zone<=1 && c.a>.5) {
      vec2 gap=abs(r.xz)/max(9.,r.y);
      float apertureDist=max(gap.x,gap.y)+.19*min(gap.x,gap.y);
      float cone=1.-smoothstep(.04,.84,apertureDist);
      float pool=mix(.79,1.22,cone);
      energy*=mix(1.,pool,smoothstep(27.,83.,r.y));
    }
    light+=energy*(.13+.18*shadow+1.24*shadow*cosine);
    if(gloss>.0){
      float highlight=pow(max(0.,dot(n,normalize(l+V))),id==6?74.:32.);
      specular+=energy*shadow*(.6*highlight+.19*pow(max(0.,dot(n,normalize(l+V))),9.));
    }
  }
  float glancing=pow(1.-clamp(dot(n,V),0.,1.),4.);
  float spark=0.;
  if(gloss>.0){
    if(n.y>.9 && wp.y<5. && specV.y>.035){
      float buff=texture2D(grain,uv/vec2(91.,870.)).g;
      vec3 strike=vec3(0.);
      if(waxPresent>.0&&(zone>=4 || (zone==0&&id==5))){
        vec4 projected=waxProjection*vec4(wp.x,-wp.z,0.,1.);
        vec2 st=projected.xy/projected.w;
        vec2 ripple=texture2D(grain,wp.xz/104.).gb-.5;
        st+=.006*ripple+.006*small.xy;
        float lod=.85+1.01*buff+.33*noise.g;
        vec2 dy=vec2(0.,.009+.009*buff);
        vec3 a=textureLod(waxMap,st,lod).rgb;
        vec3 b=.5*(textureLod(waxMap,st+dy,lod+.2).rgb+textureLod(waxMap,st-dy,lod+.2).rgb);
        strike=(.45*a+.55*b)*(.58+1.9*glancing);
        strike*=zone==0?2.52:zone==5?3.74:zone==7?1.6:1.48+smoothstep(.01,.4,glancing)*.8;
        strike*=.73+.38*buff+.31*small.g;
        if(zone==0)strike=mix(polish(wp,specV,zone,h,1.-buff*.5),strike,waxPresent);
      } else if(zone<4) strike=polish(wp,specV,zone,h,1.-buff*.5);
      specular+=strike*(.35+.42*buff+glancing);
      spark=strike.g;
    }
    specular+=(.18+.37*glancing)*mix(base,light,.37)*(.2+.8*smoothstep(-.31,.89,specV.y));
  }
  if(zone==5)light*=n.y<-.9?.51:.84;
  if(zone<=1)light*=.74;
  if(zone==2) {
    light*=mix(vec3(.63,.58,.61),vec3(.96,.88,.94),smoothstep(.11,.56,light.r));
    if(id==2)light*=vec3(.78,.91,.89);
  }
  if(zone==0&&id==1) light*=vec3(.72,.63,.52);
  // In the low fitting passage, reduce the ambient return progressively
  // beyond the last powered diffuser, including the storage end.
  if(zone==0 && wp.x>-720. && wp.x< -440. && wp.z< -64.) {
    vec2 delta=wp.xz-vec2(-644.,-55.);
    vec2 corridor=vec2(dot(delta,vec2(.882,.471)),dot(delta,vec2(.471,-.882)));
    float inside=1.-smoothstep(35.,47.,abs(corridor.x));
    inside*=smoothstep(6.,72.,corridor.y)*(1.-smoothstep(285.,296.,corridor.y));
    light*=mix(vec3(1.),vec3(.48,.54,.47)-.18*smoothstep(153.,275.,corridor.y),inside);
  }
  vec3 col=(paint*light+gloss*specular)*shad;
`

// A single low-res planar pass for the connected dry floors. Polished wax
// scatters the image through several mip levels. Reflected cameras never
// recurse into the pool, the clock court or another floor bounce.
import { Reflector } from 'three/addons/objects/Reflector.js'
export function wax(scene, material, water, court) {
  const mirror = new Reflector(new T.PlaneGeometry(), {
    textureWidth: 512,
    textureHeight: 288,
    multisample: 0,
  })
  mirror.rotation.x = -Math.PI * 0.5
  mirror.position.y = 0.015
  mirror.updateMatrixWorld()
  const tex = mirror.getRenderTarget().texture
  tex.generateMipmaps = true
  tex.minFilter = T.LinearMipmapLinearFilter
  const uniforms = material.uniforms
  uniforms.waxMap = { value: null }
  uniforms.waxProjection = mirror.material.uniforms.textureMatrix
  uniforms.waxPresent = { value: 0 }
  const level = new T.PerspectiveCamera()
  let busy = false
  scene.onBeforeRender = (renderer, subject, camera) => {
    if (busy) return
    uniforms.waxPresent.value = 0
    uniforms.waxMap.value = null
    const p = camera.position
    if (p.y < 1 || p.x > 1800 || !camera.isPerspectiveCamera) return
    const workshop = 1 - T.MathUtils.smoothstep(Math.hypot(p.x + 760, p.z + 50), 420, 650)
    const polish = Math.max(workshop, T.MathUtils.smoothstep(-p.z, 2370, 2550))
    if (!polish) return
    if (camera.matrixWorld.elements[9] < -0.85) return
    // Restore a normal projection for an entrance viewed through a portal.
    const oldWater = water.visible,
      oldCourt = court.visible
    try {
      busy = true
      water.visible = court.visible = false
      level.copy(camera, false)
      level.updateProjectionMatrix()
      level.updateMatrixWorld()
      mirror.onBeforeRender(renderer, scene, level)
      uniforms.waxMap.value = tex
      uniforms.waxPresent.value = polish
    } finally {
      busy = false
      water.visible = oldWater
      court.visible = oldCourt
    }
  }
}
