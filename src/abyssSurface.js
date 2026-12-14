import { bankShader } from './reservoirPower.js'
import { shoreShader } from './reservoirShore.js'
import { wakeShader } from './abyssWake.js'
import { attenuation, underwater, waterMesh } from './liminalWater.js'
import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'

// The same bank of hanging lights steers wet highlights, the horizon and
// the exposure of every panel. Keep the falloff continuous across rows.
export const airHorizon = /* glsl */ `
  uniform sampler2D grain;
  vec3 blackHorizon(vec3 ray) {
    // Shallow mist scatters the fluorescent banks at eye level. Keep its
    // pattern fixed in the atmosphere as the camera pans or crosses a bay.
    vec2 wind = cameraPosition.xz+ray.xz*2600.;
    float drift = .93+.065*sin(dot(wind,vec2(.0039,.0027)))+.045*cos(dot(wind,vec2(-.009,.0063)));
    // Band-limit grain in world space. Its amplitude stays below
    // the luminance of the faintest distant tube.
    vec2 fogUV=wind+ray.y*vec2(1320.,-3400.);
    float plume=texture2D(grain,fogUV*.000025).r-.5;
    float dust=texture2D(grain,fogUV*.0016).r-.5;
    float altitude=ray.y*10.6;
    drift+=.31*plume+.13*dust;
    float mist = drift*exp(-altitude*altitude);
    return vec3(.0005,.0013,.0016)+vec3(.00165,.0035,.0038)*mist;
  }
`
// The near plane can slice a thin gap between the water and the ceiling.
// Use the same limiting radiance on the film, the far field and dry lamps
// as the eye crosses. A downward ray wets first and clears last.
// The mirror and the refracted room must stay in air.
export const waterline = /* glsl */ `
  vec3 crossingLight(vec3 color, vec3 ray) {
    if(immersion<0. || abs(eyeDepth)>6.) return color;
    float slope=clamp(ray.y,-1.,1.);
    float reach=eyeDepth<0. ? 3.8-1.8*slope : 3.5+2.*slope;
    float clear=smoothstep(.02,reach,abs(eyeDepth));
    vec3 scatter=incidentLight(1.68,ray,0.,.76);
    return mix(scatter,color,clear*clear);
  }
`
const air =
  airHorizon + bankShader + shoreShader +
  /* glsl */ `
  uniform float time,doorLight;
  uniform sampler2D lightmap;
  float square(float x){return x*x;}
  float sat(float x){return clamp(x,0.,1.);}
  vec2 mapUV(vec2 p){ return (p+vec2(4096.,28672.))/vec2(8192.,32768.); }
  vec2 fixture(vec2 p){return mod(p+vec2(360.,0.),720.)-360.;}
  vec3 keyAt(vec3 p){
    vec2 cell=p.xz-fixture(p.xz);
    return vec3(cell.x,abs(cell.x)<1.?420.:600.,cell.y);
  }
  float lightCone(vec2 offset){
    float r=dot(offset,offset);
    return exp(-r*.000017)*(1.-smoothstep(73000.,129600.,r));
  }
  vec3 volume(vec3 p,vec3 v,float d,vec3 base){
    float lowFog=exp(-max(0.,p.y)*.004);
    vec3 back=mix(vec3(.0008,.0026,.0027),vec3(.00195,.005,.0053),lowFog);
    float transmittance=exp(-pow(d*.000364,1.53));
    vec3 mist=mix(back,base,transmittance);
    // A little longitudinal haze spills through the pool of each lamp.
    // Lighting in the intervening air is integrated at two fixed distances,
    // converging on the same black horizon on both sides of the mirror.
    vec2 nearFog=fixture(cameraPosition.xz-v.xz*min(d,410.));
    vec2 farFog=fixture(cameraPosition.xz-v.xz*min(d,970.));
    float wash=lightCone(nearFog)+.72*lightCone(farFog);
    mist+=circuitGain*vec3(.0008,.0017,.0017)*(1.-transmittance)*wash;
    return mix(mist,blackHorizon(-v),smoothstep(3960.,5480.,d));
  }
`

function repeat(data, size) {
  const t = new T.DataTexture(data, size, size)
  t.generateMipmaps = true
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.magFilter = T.LinearFilter
  t.minFilter = T.LinearMipMapLinearFilter
  t.needsUpdate = true
  return t
}

export function spectrum(random) {
  const build = waveSlices(random)
  let r
  do r = build.next()
  while (!r.done)
  return r.value
}

export function* waveSlices(random) {
  // Periodic gravity waves from a directional spectrum. Sum the slopes,
  // not the heights, and bandlimit with mips before animating in the shader.
  const n = 256,
    data = new Float32Array(n * n * 4),
    lut = new Float32Array(n)
  for (let i = 0; i < n; i++) lut[i] = Math.sin((2 * Math.PI * i) / n)
  for (let layer = 0; layer < 2; layer++)
    for (let i = 0; i < 42; i++) {
      const dir = (random() - 0.5) * 2.4,
        k = 3 + Math.pow(random(), 2) * 54
      const x = Math.round(k * Math.cos(dir)),
        z = Math.round(k * Math.sin(dir))
      const amp = 17 / Math.sqrt(k),
        dx = (amp * x) / k,
        dz = (amp * z) / k
      let drift = Math.floor(random() * n)
      for (let row = 0; row < n; row++) {
        let phase = drift
        for (let j = row * n * 4 + 2 * layer, end = j + n * 4; j < end; j += 4) {
          const s = lut[phase & 255]
          data[j] += s * dx
          data[j + 1] += s * dz
          phase += x
        }
        drift += z
      }
      if (i % 7 === 6) yield
    }
  const bytes = new Uint8Array(data.length)
  for (let i = 0; i < data.length; i++) {
    bytes[i] = T.MathUtils.clamp(128 + data[i] * 2, 0, 255)
    if ((i & 65535) === 65535) yield
  }
  return repeat(bytes, n)
}

export function depths(lightmap, random) {
  const build = constructDepths(lightmap, random)
  let r
  do r = build.next()
  while (!r.done)
  return r.value
}

export function* constructDepths(lightmap, random) {
  const time = { value: 0 }
  const noise = new Uint8Array(256 * 256 * 4)
  for (let j = 0; j < noise.length; j++) {
    noise[j] = random() * 256
    if ((j & 65535) === 65535) yield
  }
  const grain = { value: repeat(noise, 256) }
  const waves = yield* waveSlices(random)
  const mesh = yield* waterMesh(2560, 2560, 320, 320)
  const visitor = { value: new T.Vector4() },
    surf = { value: new T.Vector4() },
    caudal = { value: new T.Vector4() },
    dorsal = { value: new T.Vector4() },
    eye = { value: new T.Vector4() }
  const uniforms = {
    immersion: { value: 0 },
    time,
    grain,
    lightmap: { value: lightmap },
    doorLight: { value: 0 },
    outageAge: { value: -1 },
    circuitGain: { value: 1 },
    closePass: { value: new T.Vector4() },
    contactField: { value: null },
    contactBox: { value: new T.Vector4() },
    detailField: { value: null },
    detailBox: { value: new T.Vector4() },
    wakeBusy: { value: 0 },
    detailBusy: { value: 0 },
    visitor,
    surf,
    caudal,
    dorsal,
    eye,
  }
  const architecture = new T.ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */ `
      attribute vec2 tag;
      varying vec2 id;
      varying vec3 world, normalWS, pigment;
      varying vec2 face;
      void main(){
        mat4 m=modelMatrix*instanceMatrix;
        mat3 s=mat3(m);
        normalWS=normalize(s*(normal/vec3(dot(s[0],s[0]),dot(s[1],s[1]),dot(s[2],s[2]))));
        world=(m*vec4(position,1.)).xyz;
        face=tag.x==3.?uv-vec2(.5):position.xz;
        id=tag;
        pigment=instanceColor;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }
    `,
    fragmentShader:
      attenuation +
      waterline +
      air +
      /* glsl */ `
      varying vec3 world, normalWS, pigment;
      varying vec2 face;
      varying vec2 id;
      float grid(vec2 p,float width) {
        vec2 footprint=max(fwidth(p),vec2(.001));
        vec2 xy=abs(fract(p+.5)-.5);
        vec2 lines=1.-smoothstep(vec2(width)-footprint*.5,vec2(width)+footprint*.5,xy);
        lines*=1.-smoothstep(vec2(.25),vec2(.71),footprint);
        return max(lines.x,lines.y);
      }
      void main(){
        vec3 p=world,n=normalize(normalWS),an=abs(n);
        vec3 v=cameraPosition-p;
        float distance=length(v);v/=distance;
        int material=int(id.x+.5);
        vec3 key=keyAt(p);
        vec3 lum=vec3(.72,.97,.91);
        vec2 surface=an.y>.7?p.xz:vec2(an.x>an.z?p.z:p.x,p.y);
        float waterY=-12.;
        float wetZone=swashZone(p.xz);
        if(wetZone>0. && p.y<0.)waterY+=wetZone*swash(p.xz,time).z;
        vec3 fine=texture2D(grain,surface*.022).rgb-.5;
        vec3 mid=texture2D(grain,surface*.0026).rgb-.5;
        vec3 raw=texture2D(grain,surface*.00031).rgb-.5;
        float leak=texture2D(grain,surface*vec2(.0013,.000029)).x;
        float splash=raw.b+mid.g*.35+.1*fine.g;
        float salt=sat(1.-abs(p.y+9.+splash*11.)*.04);
        float wet=sat(1.-max(0.,p.y+11.)*.029+.61*splash);
        vec3 color=pigment;
        float shine=.11+.61*wet;
        float rough=.14;
        if(material==0){
          // Weathered precast concrete, tide line and tie holes.
          color*=.93+fine.r*.26+mid.g*.22+raw.r*.43;
          color*=1.-.26*smoothstep(.53,.93,leak+.18*mid.b);
          vec2 seam=surface/vec2(48.,96.);
          color*=1.-.36*grid(seam,.006)+.13*grid(seam+.007,.004);
          float hole=length(fract(surface/24.)-.5);
          color*=1.-.8*(1.-smoothstep(.015,.028,hole))*(1.-smoothstep(.04,.14,fwidth(hole)));
          color=mix(color,vec3(.14,.194,.143),.69*salt);
          color*=1.-.49*wet;
        } else if(material==1 || material==5){
          if(material==5){
            float stripe=(surface.x+surface.y*.93)*.07;
            float aa=max(.011,.52*fwidth(stripe));
            float band=smoothstep(.2-aa,.2+aa,abs(fract(stripe+.3)-.5));
            color*=mix(.061,1.,mix(band,.6,smoothstep(.19,.5,aa)));
          }
          // Pits and worn-through enamel. Bias corrosion toward flanges and
          // the splash line, keeping upper rails mostly ochre at a distance.
          float chip=raw.g*.54+mid.r*.8+fine.b*.69+salt*.11;
          float rust=smoothstep(.17,.36,chip);
          vec3 undercoat=mix(vec3(.138,.063,.027),vec3(.022,.031,.024),smoothstep(.35,.49,chip));
          color=mix(color,undercoat*(.81+.7*mid.b),rust);
          color*=.82+fine.b*.53+mid.r*.39;
          shine+=.14+.15*fine.r+.07*mid.b;
          shine*=(1.-rust*.66)*(.91+.66*fine.g+.42*mid.r);
          rough=.105;
        } else if(material==2){
          color*=1.+fine.b*.14+mid.r*.2;
          shine+=.57;rough=.19;
        } else if(material==3){
          // Close up, plate sides read as dark returns below the grate.
          // At a grazing angle resolve each set of bars to its mean area.
          // Parallax in the first inches of run-up. Distort the submerged
          // pattern only, so the dry steel stays locked to the real mesh.
          vec2 refractUV=surface;
          if(wetZone>0. && v.y>0.){
            float filmDepth=smoothstep(0.,2.3,waterY-p.y);
            float phase=.23*p.z-.78*time+.51*sin(p.x*.31+time);
            refractUV+=wetZone*filmDepth*(vec2(.12*sin(phase+p.x*.15),.22*cos(phase-1.94*time))+.18*mid.rg);
          }
          vec2 g=refractUV/vec2(1.72,1.38);
          vec2 span=max(vec2(.0001),fwidth(g));
          vec2 dist=abs(fract(g+.5)-.5);
          vec2 mask=1.-smoothstep(.063-.5*span,.063+.5*span,dist);
          mask=mix(mask,vec2(.126),smoothstep(.44,.98,span));
          float bars=max(mask.x,mask.y);
          vec2 lower=abs(fract(g-v.xz*.14/max(.25,v.y)+.5)-.5);
          float lip=(1.-smoothstep(.055,.14,min(lower.x,lower.y)))*(1.-smoothstep(.12,.68,max(span.x,span.y)));
          float pool=smoothstep(.014,.24,raw.r+.32*mid.r);
          float ribs=smoothstep(.46,.486,abs(face.x));
          bars=max(bars,ribs);
          color*=(.105+.87*bars+.23*lip)*(1.+mid.r*.46+fine.r*.3-.35*pool);
          shine=(.18+.47*pool+.91*bars+.08*lip)*(.85+.69*fine.r);
          rough=.068;
        } else if(material==8){
          color*=.83+raw.r*.24+fine.b*.11;
          color*=1.-.42*grid(surface/12.,.016);shine=.37;
        } else if(material==9){
          color*=.72+.3*mid.g+.31*raw.r;
          shine=.92; rough=.17;
        }
        vec3 tolight=key-p;
        vec3 l=normalize(tolight);
        float bankOn=supply(key.xz);
        float beam=lightCone(tolight.xz)*bankOn;
        float sky=max(0.,dot(n,l));
        vec3 indirect=vec3(.072,.091,.088)*(.88+.49*n.y-.11*n.x+.04*n.z);
        vec3 daylight=indirect+lum*beam*(.11+.95*sky);
        vec4 local=texture2D(lightmap,mapUV(p.xz));
        vec3 hue=local.rgb;
        float facing=.64+.36*n.y;
        float localY=exp(-square((p.y-24.)*.011));
        vec3 base=color*(daylight+hue*localY*facing*1.23);
        vec3 r=reflect(-v,n);
        if(material==3 || material==1 || material==2){
          // Grazing-angle lacquers catch broken bands of light even on the
          // sides of a cylindrical rail. Worn cores stay darker and dull.
          base*=.62;
          float wetLip=pow(max(0.,n.y),16.)*smoothstep(.1,.88,abs(v.z));
          float streak=.71+.77*mid.r+.85*fine.g+.52*raw.b;
          base+=wetLip*lum*shine*max(.0,streak)*(.38+.78*beam)*smoothstep(12.,31.,p.y);
        }
        float fresnel=pow(1.-sat(dot(n,v)),4.);
        // Rough reflections of the entire line of tubes. Widen the reflected
        // footprint with range and mix to a blurred streak before aliasing.
        vec2 pp=p.xz+max(0.,420.-p.y)*r.xz/max(.045,r.y);
        vec2 delta=fixture(pp);
        float over=smoothstep(.04,.33,r.y);
        float sig=32.+rough*400.;
        float glint=exp(-square(delta.x/sig));
        float spec=supply(pp-delta)*glint*mix(.19,exp(-square(delta.y/(sig*1.42))),over);
        float direct=pow(max(.0,dot(r,l)),32.)*beam;
        base+=shine*lum*(.014*fresnel+.019*max(0.,r.y)+.58*direct+1.26*spec*(.31+.69*fresnel)*smoothstep(-.14,.06,r.y));
        vec3 spill=textureLod(lightmap,mapUV(p.xz+r.xz*max(0.,58.-p.y)/max(.19,r.y)),.7).rgb;
        base+=spill*shine*(.035+fresnel*.13)*localY;
        vec3 exitDir=vec3(0.,103.,-25818.)-p;
        float lamp=doorLight*exp(-length(exitDir)*.009);
        vec3 doorSpill=lamp*vec3(1.,.74,.46)*(color*(.4+1.3*max(0.,dot(n,normalize(exitDir))))+shine*.069);
        // Faint moving caustics on steel just below the waterline.
        float caustic=sin(p.x*.17+p.z*.105+p.y*.062+raw.r*.36+time*1.27+sin(p.z*.036+p.x*.118-time*.7)+sin(p.y*.11-p.x*.06+p.z*.074-time*.49))
          +.68*cos(p.y*.17+p.z*.061+p.x*.035-time*.8);
        base+=lum*exp(-abs(caustic)*10.-max(0.,p.y)*.018)*(.012+.18*beam)*(1.-an.y)*exp(-distance*.00085);
        if(material==4)base=pigment*3.1;
        if(material==3 || material==1 || material==2){
          float shallows=wetZone*max(0.,n.y);
          if(shallows>0. && p.y< -8.){
            float depth=waterY-p.y;
            float damp=smoothstep(-2.05,-.06,depth+.35*raw.b+.18*fine.g);
            float sheen=smoothstep(-.38,.02,depth+.14*mid.r);
            float filmEdge=exp(-abs(depth+.024+.05*fine.g)*16.);
            float grainMask=smoothstep(.002,.024,base.g);
            base=mix(base,base*(1.-.54*damp)+grainMask*lum*(damp*.039+sheen*.126+filmEdge*.31)*(.3+spec+fresnel),shallows);
          }
        }
        // Painted trusses and reflectors take diffuse spill from the
        // overhead lamps. Keep coarse noise out of the darkest values.
        if(material==10)base+=pigment*(.081+.021*raw.r+.032*mid.g);
        if(material==16){
          // Folded acoustic pans, six narrow leaves per carrier. Filter
          // edges and perforations by the projected footprint, including
          // the oblique reflection and the smaller refraction render.
          vec2 uv=face+.5;
          vec2 panel=uv*vec2(6.,3.);
          vec2 footprint=max(fwidth(panel),vec2(.0001));
          vec2 delta=abs(fract(panel+.5)-.5);
          float edge=grid(panel,.023);
          float bevel=grid(panel+vec2(.039,.017),.015);
          float socket=grid(uv,.016);
          vec2 fastener=(delta-vec2(.086,.036))*vec2(1.,2.6);
          float bolt=(1.-smoothstep(.012,.034,length(fastener)))*
            (1.-smoothstep(.03,.075,max(footprint.x,footprint.y*2.6)));
          float flute=cos(6.283185*panel.x*5.)*(1.-smoothstep(.043,.105,footprint.x));
          float plate=.5+.5*cos(floor(panel.x)*7.52+floor(panel.y)*2.42+id.y);
          float paint=.113+.011*plate+.017*mid.g+.021*fine.r+.006*raw.r;
          float seam=1.-.57*edge-.36*socket-.49*bolt+.19*bevel+.052*flute;
          float cove=exp(-abs(length(p.xz-key.xz)/key.y-.41)*7.2);
          float joist=abs(uv.y-.5);
          float shade=.64+.36*smoothstep(.0,.19,joist);
          float grille=1.-.28*grid(uv*vec2(2.,1.),.006);
          vec3 fill=vec3(.86,1.,1.03)*(.85+.21*abs(v.y))+vec3(.67,1.22,1.24)*cove;
          base=pigment*fill*paint*max(.16,seam)*shade*grille*(.42+.58*an.y);
        }
        if(material==17){
          float radius=length(face)*2.;
          float rings=cos(radius*51.)*(1.-smoothstep(.026,.064,fwidth(radius)));
          float lamp=(1.45-.86*radius*radius+.09*rings)*(.42+.58*an.y);
          base=pigment*lamp*(1.-.6*smoothstep(.89,1.,radius));
        }
        if(material==11){
          // Paired fluorescent tubes behind each opal diffuser.

          float ribs=cos(6.283185*face.x*8.)*(1.-smoothstep(.025,.064,fwidth(face.x)));
          float tube=.5-.5*cos(12.56637*face.x);
          float gasket=smoothstep(.414,.51,abs(face.x));
          float ends=1.-.24*smoothstep(.35,.5,abs(face.y));
          base=pigment*(.83+.27*tube+.035*ribs-.36*gasket+.04*mid.g)*ends;
        }
        if(material==6)base=pigment*(1.3+1.3*smoothstep(.78,.93,sin(time*2.83+id.y)));
        if(material==7)base=pigment*(.6+.14*cos(time*3.+id.y));
        float fade=1.-smoothstep(950.,3250.,distance);
        if(material==4||material==6)base*=.56+.44*fade;
        // Leave just a pinprick of the tubes visible in the mist.
        // All overhead tubes, paint and captured reflections lose
        // current together. The landing lamp has an independent circuit.
        float emissionPower=material==4 && p.y>390.?bankOn:1.;
        base*=material==4?emissionPower:residual(p.xz);
        vec3 visible=volume(p,v,distance,max(base*circuitGain+doorSpill,vec3(0.)));
        if(material==4 || material==11){
          visible+=pigment*circuitGain*emissionPower*.18*(1.-smoothstep(4000.,5400.,distance));
        }
        if(material==18){
          float light=doorLight*(1.-smoothstep(4020.,5490.,distance));
          visible=mix(visible*.12,pigment*2.4,light);
        }
        gl_FragColor=vec4(visible,1.);
        // Sealed marker rings emit locally, even after overhead light
        // dies out. Their housings catch a short falloff on either side.
        // All four materials still pay for the water path to the diver.
        float emission=0.;
        if(material>=12 && material<=15){
          float power=circuitGain*(.26+1.23*exp(-max(0.,-p.y-165.)*.0039));
          if(material==12 || material==13){
            gl_FragColor.rgb=pigment*power*(material==13?1.7:1.);
            emission=1.;
          }else{
            bool pilot=material==15;
            float band=pilot?(-p.y-112.)/106.:(-p.y-57.)/212.;
            float index=floor(band+.5);
            float span=abs(index-band)*(pilot?106.:212.);
            vec3 glow=pilot?vec3(.24,.6,.64):mix(vec3(.61,.04,.016),vec3(.02,.32,.34),mod(index,2.));
            gl_FragColor.rgb+=glow*power*.29*exp(-span*.24);
            emission=.8;
          }
        }
        gl_FragColor.rgb=waterPath(p,gl_FragColor.rgb,waterY,1.68,time,emission);
        if(p.y>=-12.)gl_FragColor.rgb=crossingLight(gl_FragColor.rgb,-v);
        #include <colorspace_fragment>
      }
    `,
  })
  const water = new Reflector(mesh, {
    textureWidth: 1024,
    textureHeight: 640,
    multisample: 0,
    clipBias: 0,
    shader: {
      uniforms: {
        ...Reflector.ReflectorShader.uniforms,
        ...uniforms,
        wave: { value: waves },
      },
      vertexShader: /* glsl */ `
        uniform mat4 textureMatrix;
        uniform float time;
        ${shoreShader}
        ${wakeShader}
        varying vec4 projected;
        varying vec3 world;
        varying vec2 slope;
        void main(){
          // Recenter by whole cells on a fixed eight-inch world lattice.
          // Cubic spacing uses continuous camera offset, so a reindex
          // only replaces the outermost ring, well beyond the far plane.
          vec2 anchor=floor(cameraPosition.xz/8.)*8.;
          vec2 p=anchor+vec2(position.x,-position.y);
          vec2 delta=p-cameraPosition.xz;
          vec2 ring=max(abs(delta)-650.,vec2(0.))/610.;
          // Keep the swim lattice dense around the eye. The outermost
          // cells reach farther than the final bank of reflected lights.
          p+=sign(delta)*ring*ring*ring*(6100.+13800.*ring*ring*ring*ring);
          world=vec3(p.x,-12.,p.y);
          float a=dot(p,vec2(.012,.023))-time*.83;
          float b=dot(p,vec2(-.028,.001))-time*1.17;
          float c=dot(p,vec2(.0071,-.012))+time*.68;
          float y=1.12*sin(a)+.71*sin(b)+1.65*sin(c);
          slope=1.12*cos(a)*vec2(.012,.023)+.71*cos(b)*vec2(-.028,.001)+1.65*cos(c)*vec2(.0071,-.012);
          // Keep the rendered meniscus stable within a swimmer's near
          // clip volume. The normals still carry ripples through it.
          float guard=smoothstep(5.,48.,length(cameraPosition.xz-p));
          float surge=breakersAt(p).w*mix(guard,1.,smoothstep(9.,36.,abs(cameraPosition.y+12.)));
          // As the open waves return downstream, a deep trough can
          // drain only the available water above the tread.
          if(abs(p.x)<64. && p.y< -14000. && p.y> -15600.){
            float edge=(1.-smoothstep(32.,64.,abs(p.x)))*smoothstep(-15600.,-15264.,p.y);
            float head=max(0.,y-12.-treadY(p.y)-1.);
            surge=mix(surge,max(-head,surge),edge);
          }
          y+=surge;
          float zone=swashZone(p);
          if(zone>0.){
            vec3 wash=swash(p,time);
            y=mix(y,wash.z,zone);
            slope=mix(slope,wash.xy,zone);
          }
          world.y+=y*(1.-smoothstep(1650.,2950.,length(cameraPosition.xz-p)));
          projected=textureMatrix*vec4(p.x,-p.y,-world.y-12.,1.);
          gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
          // Beyond the room's geometry compress only the water's depth,
          // preserving full perspective interpolation of the reflection.
          gl_Position.z=min(gl_Position.z,gl_Position.w*.99999982);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D tDiffuse,wave;
        uniform vec4 closePass;
        ${underwater}
        ${air}
        ${waterline}
        ${wakeShader}
        varying vec4 projected;
        varying vec3 world;
        varying vec2 slope;
        void main(){
          vec3 p=world,v=cameraPosition-p;
          float d=length(v); v/=d;
          vec3 key=keyAt(p);
          vec2 uv=projected.xy/projected.w;
          float t=time;
          vec2 q=p.xz;
          vec2 a=texture2D(wave,q*.0031+vec2(t*.024,t*.011)).xy-.5;
          vec2 b=texture2D(wave,q.yx*.0056-vec2(.012,-.056)*t+a*.019).zw-.5;
          vec2 c=texture2D(wave,q*.0103+vec2(-t*.065,t*.049)+b*.021).zw-.5;
          vec4 swell=breakersAt(q);
          float shore=swashZone(q);
          float sheet=shore*(1.-smoothstep(21.,28.,abs(q.x)));
          float cover=p.y-treadY(p.z);
          float shallow=sheet*(1.-smoothstep(.12,2.75,cover));
          swell*=1.-.92*shallow;
          float farFade=1.-smoothstep(4100.,14400.,d);
          // Preserve the movement of long light strips. Limit the
          // steepest slopes smoothly rather than clipping highlights.
          vec2 wakeSlope=swell.xy*inversesqrt(1.+dot(swell.xy,swell.xy)*4.8);
          // Below a few inches of eye height, an entire bay can fit into
          // a single row of pixels. Crossfade the long slopes to a smooth
          // directional spectrum rather than fading out reflections.
          float footprint=max(length(dFdx(q)),length(dFdy(q)));
          float angular=smoothstep(6.,85.,footprint);
          vec2 rolling=-v.xz*3.7+vec2(.4,6.1)*v.y+cameraPosition.xz*.00043;
          vec4 wind=texture2D(wave,rolling+vec2(.016,.018)*t)-.5;
          vec2 longWave=mix(slope,wind.xy*.061+wind.zw*.063,angular);
          vec2 gradients=(longWave+a*.20+b.yx*.12+c*.072+wakeSlope)*farFade;
          gradients+=(a.yx*.14+b*.22+c*.14)*min(1.,swell.z)*farFade;
          // Expanding, individually phased drops from the overhead leaks.
          // Skew and warp the rain field and finish each pulse before
          // its cell boundary so rows of identical rings cannot show.
          vec2 cells=mat2(.91,.415,-.415,.91)*q/53.;
          cells+=.23*sin(cells.yx*.83+cells*.32);
          vec2 ring=fract(cells)-.5;
          vec3 rand=texture2D(grain,(floor(cells)+.5)/256.).rgb;
          ring+=(rand.xy-.5)*.32;
          float elapsed=fract(t*(.29+.21*rand.x)+rand.z);
          float radius=length(ring);
          float drop=exp(-square((radius-elapsed*.305)*39.))*(1.-elapsed)*smoothstep(.0,.04,radius)*(1.-smoothstep(100.,415.,d));
          vec2 radial=mat2(.91,-.415,.415,.91)*ring/max(.01,radius);
          gradients+=cos(radius*99.-elapsed*34.)*drop*radial*.105;
          vec4 player=strokes(q,t,a+b+.67*c);
          gradients+=player.xy;
          if(shallow>0.){
            // A thin sheet over the tread damps chop. Short broken wavelets
            // travel up the wet edge, leaving a clear film between crests.
            float front=exp(-abs(cover)*2.6);
            float fold=sin(.29*q.y-3.7*t+2.9*a.x+.94*sin(q.x*.24+t));
            gradients=mix(gradients,gradients*.34+vec2(.02*b.x,.027*fold+.073*front),shallow);
          }
          vec3 n=normalize(vec3(-gradients.x,1.,-gradients.y));
          float fresnel=pow(1.-sat(dot(n,v)),4.);
          vec3 r=reflect(-v,n);
          // Short capillaries keep the glassy sheen from freezing into
          // horizontal bands as swimmers move through the near field.
          vec2 ripple=texture2D(wave,q*.035+vec2(t*.18,t*-.09)).zw-.5;
          vec2 offset=crestFrame(n.xz+ripple*.096*(1.-smoothstep(15.,165.,d)));
          vec2 distortion=offset*vec2(.29*sat(v.y+.086),.68);
          float fade=smoothstep(0.,.064,min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y)));
          vec2 st=clamp(uv+distortion*fade,vec2(.001),vec2(.999));
          vec2 blur=vec2(.00062,.00077)*(.42+1.83*fresnel);
          vec3 refl=.43*texture2D(tDiffuse,st).rgb
            +.19*(texture2D(tDiffuse,st+blur).rgb+texture2D(tDiffuse,st-blur).rgb+texture2D(tDiffuse,st+vec2(blur.x,-blur.y)).rgb);
          // Mip-filter the actual tube lights and stretch them vertically
          // along displaced streaks. Fixed world slopes break the long
          // reflections, without strobing as individual tubes go subpixel.
          float chop=sat(.52+2.5*b.x+1.29*c.y+1.7*a.y+angular*(wind.y+wind.z));
          vec2 ink=clamp(uv+distortion*fade*vec2(1.4,2.2),vec2(.002),vec2(.998));
          vec2 spread=vec2(0.,.032)*fade;
          vec3 sheen=textureLod(tDiffuse,ink,3.2).rgb;
          sheen+=textureLod(tDiffuse,ink-spread,3.8).rgb;
          sheen+=textureLod(tDiffuse,ink+spread,3.8).rgb;
          vec3 tone=max(vec3(0.),sheen-vec3(.038,.071,.065));
          // Only the glints on the far side of the near occluders carry
          // the streaks. Preserve the silhouettes of passing dorsal fins.
          float mask=smoothstep(.013,.068,refl.g+.18*sheen.g);
          refl+=tone*mask*chop*.64;
          refl*=1.+1.3*smoothstep(.064,.45,refl.g);

          // Ease only the specular veil above a shallow passing head.
          // The volume and the optical thickness of the animal still
          // determine whether it can be seen. No hint remains at depth.
          vec3 sight=closePass.xyz-cameraPosition;
          float along=-dot(sight,v);
          vec3 crossRay=sight+along*v;
          float window=closePass.w*exp(-dot(crossRay,crossRay)/14100.)
            *smoothstep(0.,63.,along)*(1.-smoothstep(18.,88.,d-along));
          refl*=1.-.89*window;
          vec3 glow=texture2D(lightmap,mapUV(q)).rgb*circuitGain*residual(q);
          // Restrict broken bubbles to aerated crests. Their scattered
          // light comes from the room, with no luminous white decal.
          float foam=0.;
          if(swell.z>.0001 && immersion<.5){
            float band=sin(q.x*.091+q.y*.026+t*1.34)+.83*sin(q.x*.043-q.y*.041-t*2.33);
            float broken=smoothstep(-.28,.76,band+2.17*(a.x+b.y+c.y));
            float flecks=smoothstep(-.26,.38,1.9*(b.x+c.x)+.26*band);
            float crest=smoothstep(-1.5,3.4,swell.w);
            foam=smoothstep(.014,.78,swell.z)*(.12+.88*broken*(.22+.78*flecks))
                 *(.52+.48*crest)*farFade;
          }
          vec3 base=vec3(.00011,.0006,.0008)+vec3(.0016,.005,.007)*sat(.45+a.x+b.y)+glow*.014;
          // The abyss, physical animal and its eyes are already lit &
          // attenuated behind this film. Preserve a strong roof at grazing
          // angles, opening a dark, transmitting window on the downstroke.
          vec3 film=mix(volume(p,v,d,base),refl,.088+.871*fresnel);
          float cone=lightCone(p.xz-key.xz)*supply(key.xz);
          float horizon=sat(dot(r,normalize(key-p)));
          film+=circuitGain*vec3(.21,.35,.38)*pow(horizon,130.)*.36*farFade*cone;
          float rim=pow(sat(dot(n,normalize(key-p))),6.)*cone;
          float cap=smoothstep(.18,3.8,swell.w)*farFade;
          // Glancing streaks of the overhead sources run along moving
          // ridges, including their return from a solid boundary.
          float slopePower=dot(wakeSlope,wakeSlope);
          float ridge=smoothstep(.000064,.0049,slopePower)*farFade;
          float bar=pow(max(0.,dot(r,normalize(key-p))),24.)*cone;
          // Read displaced slopes in strips of reflected light. Keep
          // the back of a swell dark and break the rim with capillaries.
          float highSide=smoothstep(-.038,.041,dot(wakeSlope,v.xz));
          float fleck=smoothstep(.18,.86,chop+a.x*.73+c.x*.53);
          float crestLight=.12+.88*highSide*(.16+.84*fleck);
          film*=1.-.29*ridge*(1.-highSide);
          film+=circuitGain*vec3(.017,.044,.049)*cap*(.12+.76*rim)*crestLight;
          film+=circuitGain*vec3(.092,.165,.169)*ridge*(.31+.41*rim+bar*1.24)*(.45+.55*cap)*crestLight;
          film=mix(film,circuitGain*vec3(.22,.37,.405)*(.28+.72*rim)+glow*.1,foam*.76);
          film+=drop*.00055;
          if(shallow>0.){
            float edge=exp(-abs(cover-.09-.052*b.x)*22.);
            float trailing=exp(-abs(cover-.28+a.y*.11)*11.);
            film+=shallow*(edge+.33*trailing)*vec3(.135,.259,.244)*(.67+b.x+c.y*.42);
          }

          // Match the far field to the same black horizon as the deck.
          // Only the final sliver beyond the visible lights disappears.
          // Never use grazing angle as a proxy for distance here. It erases
          // nearly the whole ocean for a swimmer on the waterline.
          film=mix(film,blackHorizon(-v),smoothstep(9200.,19100.,d));
          float open=smoothstep(.033,.46,v.y);
          float transmission=open*(.64-.56*fresnel);
          transmission=mix(transmission,max(transmission,.79*smoothstep(.03,.22,v.y)),window);
          float opacity=1.-transmission*(1.-foam);
          opacity*=1.-shallow*.73*(1.-smoothstep(.01,.63,cover));
          opacity=mix(opacity,1.,smoothstep(-3.,0.,eyeDepth));
          gl_FragColor=immersion>.5?vec4(snell(world,n,d,time,1.68)+swell.z*vec3(.028,.096,.11)*exp(-.006*d),1.):vec4(lip(film,player,.147),opacity);
          gl_FragColor.rgb=crossingLight(gl_FragColor.rgb,-v);
          #include <colorspace_fragment>
        }
      `,
    },
  })
  Object.assign(water.material.uniforms, uniforms)
  const mirror = water.getRenderTarget().texture
  mirror.generateMipmaps = true
  mirror.minFilter = T.LinearMipmapLinearFilter
  water.material.transparent = true
  water.renderOrder = 1
  water.rotation.x = -Math.PI / 2
  water.position.set(0, -12, 0)
  water.frustumCulled = false
  return { architecture, water, time, visitor, surf, caudal, dorsal, eye }
}
