import { lampShader, lampResponse } from './liminalLight.js'
import { lateFinishes, lateSpecular } from './eclipseFinishes.js'
import { wetMotion, wetDetails } from './bathsSurface.js'
import { attenuation, underwater, waterMesh } from './liminalWater.js'
import { waveSlices } from './abyssSurface.js'
// The light grid is locked to the dropped ceiling. Shared world coordinates
// keep the pattern, vignetting and illumination continuous across instanced walls.
import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'

// One transparent batch per room. Keep close shadows independent of the
// lower resolution occupancy texture used for broad ambient occlusion.
export function decalMaterial(grain) {
  return new T.ShaderMaterial({
    uniforms: { grain },
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    // Shadow cards already stand clear of the wall. A slope-scaled bias
    // under an oblique doorway projection pulls them over nearby props.
    polygonOffsetFactor: 0,
    polygonOffsetUnits: -1,
    vertexShader: `
      varying vec2 p, kind;
      varying vec3 world;
      void main(){
        p=uv*2.-1.;
        kind=instanceColor.xy;
        world=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader: `
      uniform sampler2D grain;
      varying vec2 p, kind;
      varying vec3 world;
      void main(){
        float r=length(p);
        int style=int(kind.y+.5);
        float a=1.-smoothstep(.06,1.,r);
        vec3 tint=vec3(.012,.007,.004);
        if(style==1) a=1.-smoothstep(.49,1.,r);
        if(style==2) {
          float nap=texture2D(grain,world.xz/510.).g;
          float track=1.-smoothstep(.01,.15,abs(r-.43+.09*nap));
          a*=.18+.64*nap+.39*track;
          tint=vec3(.077,.049,.021);
        }
        if(style==3) {
          float d=.5-.5*p.y;
          float w=abs(p.x+.095*sin(world.z*.21)*d);
          a=(1.-smoothstep(.32-d*.24,.57+d*.41,w))*
            (.56*exp(-d*4.)+.44*exp(-d*19.))*(1.-smoothstep(.6,1.,d));
          tint=vec3(.98,.48,.115);
        }
        float fade=exp(-dot(cameraPosition-world,cameraPosition-world)*.0000016);
        gl_FragColor=vec4(tint,a*kind.x*fade);
        #include <colorspace_fragment>
      }`,
  })
}

function parcelPrint() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1024
  const g = canvas.getContext('2d')
  const ink = '#28201c'
  g.fillStyle = '#fff4cc'
  g.fillRect(33, 74, 174, 189)
  g.fillStyle = ink
  g.font = 'bold 18px monospace'
  g.fillText('CLAIMS   / 06', 45, 101)
  g.font = 'bold 43px monospace'
  g.fillText('1147', 45, 150)
  g.fillRect(45, 158, 150, 3)
  g.font = 'bold 14px monospace'
  g.fillText('RETURN TO SENDER', 45, 181)
  for (let x = 45; x < 188; x += 6) g.fillRect(x, 192, 1 + ((x * 7) % 5), 51)
  g.fillStyle = g.strokeStyle = '#962b17'
  g.lineWidth = 7
  g.strokeRect(302, 322, 171, 75)
  g.font = 'bold 32px monospace'
  g.fillText('UNCLAIMED', 313, 370, 149)
  g.fillStyle = ink
  g.fillRect(337, 172, 113, 9)
  for (const x of [366, 421]) {
    g.fillRect(x - 6, 93, 12, 67)
    for (let i = 0; i < 22; i++) g.fillRect(x - i, 68 + 1.6 * i, 2 * i, 2)
  }
  // Three alternate print plates. Separate destinations, reuse labels
  // and hand-applied stamps are picked per side of each parcel.
  g.translate(512, 0)
  g.fillStyle = '#ead6a4'
  g.fillRect(304, 119, 167, 237)
  g.fillStyle = '#1d4541'
  g.fillRect(316, 132, 143, 49)
  g.fillStyle = '#fef3cb'
  g.font = 'bold 32px monospace'
  g.fillText('INTAKE', 328, 169)
  g.fillStyle = ink
  g.font = 'bold 46px monospace'
  g.fillText('A-07', 326, 237)
  for (let j = 0; j < 7; j++) g.fillRect(321, 263 + j * 11, 95 + ((j * 31) % 38), 4)
  g.fillStyle = '#71261a'
  g.font = 'bold 84px monospace'
  g.fillText('06', 57, 370)
  g.fillRect(52, 383, 111, 8)
  g.translate(0, 512)
  g.fillStyle = ink
  g.font = 'bold 24px monospace'
  g.fillText('LOT 31-B', 66, 123)
  g.fillRect(66, 134, 119, 4)
  g.font = 'bold 16px monospace'
  g.fillText('ASTER ROW', 66, 158)
  g.fillStyle = '#ad3319'
  g.fillRect(302, 288, 161, 85)
  g.fillStyle = '#ffedb3'
  g.font = 'bold 34px monospace'
  g.fillText('FRAGILE', 312, 343, 141)
  g.translate(-512, 0)
  g.fillStyle = '#e0bea0'
  g.fillRect(43, 176, 152, 104)
  g.fillStyle = '#482827'
  g.font = 'bold 17px monospace'
  g.fillText('DUPLICATE', 62, 205)
  g.font = 'bold 48px monospace'
  g.fillText('1147', 60, 258)
  g.strokeStyle = '#7c2317'
  g.strokeRect(42, 163, 160, 131)
  g.fillStyle = ink
  for (let i = 0; i < 23; i++) g.fillRect(309 + i * 6, 325, 1 + ((i * 3) % 5), 56)
  const print = new T.CanvasTexture(canvas)
  print.colorSpace = T.SRGBColorSpace
  print.anisotropy = 4
  return print
}

export function surface(occupancy, clock, random) {
  const noise = new T.DataTexture(
    Uint8Array.from({ length: 256 * 256 * 4 }, () => random() * 256),
    256,
    256,
  )
  noise.generateMipmaps = true
  noise.wrapS = noise.wrapT = T.RepeatWrapping
  noise.magFilter = T.LinearFilter
  noise.minFilter = T.LinearMipmapLinearFilter
  noise.needsUpdate = true
  return new T.ShaderMaterial({
    uniforms: {
      clock,
      grain: { value: noise },
      immersion: { value: 0 },
      occupancy: { value: occupancy },
      parcel: { value: parcelPrint() },
    },
    vertexShader: /* glsl */ `
      attribute vec4 kind; uniform float clock;
      varying vec4 vK; varying vec3 wp, nrm, albedo;
      varying vec4 face;
      void main(){
        mat4 m = modelMatrix*instanceMatrix;
        mat3 r = mat3(m);
        nrm = normalize(r * (normal/vec3(dot(r[0],r[0]), dot(r[1],r[1]),dot(r[2],r[2]))));
        wp = (m*vec4(position,1.)).xyz;
        albedo=instanceColor;
        face=vec4(uv-.5,abs(normal.y),normal.x+2.*normal.z);
        ${wetMotion}
        vK=kind;
        if(kind.x>=32.) {
          // Rebuild bevels in inches so long thin panels keep the same
          // highlight width around their entire perimeter.
          vK.x-=32.;
          vec3 size=vec3(length(r[0]),length(r[1]),length(r[2]));
          float radius=vK.x==18. ? 1.38 : min(.55, .24*min(size.x,min(size.y,size.z)));
          vec3 corner=sign(position);
          wp=m[3].xyz+r*(corner*.5+(normal-corner)*radius/size);
          nrm=normalize(r*(normal/size));
        }
        if(kind.x == 14.) {
          // Balloons and paper lamps float slightly out of phase.
          wp += vec3(sin(kind.w+clock*.43)*4.,cos(kind.w+clock*.87)*2.,sin(kind.w+clock*.7)*3.);
        }
        gl_Position = projectionMatrix * viewMatrix * vec4(wp,1.);
      }
    `,
    fragmentShader: /* glsl */ `
      ${attenuation}
      uniform sampler2D grain, occupancy, parcel;
      varying vec4 face;
      uniform float clock;
      varying vec4 vK;
      varying vec3 wp, nrm, albedo;
      float hash(vec2 p){ return fract(sin(dot(p,vec2(46.445,92.53)))*478.42); }
      float grid(vec2 uv, float width) {
        vec2 pixel=max(fwidth(uv),vec2(.0001));
        vec2 xy=abs(fract(uv+.5)-.5);
        // Integrate the physical line width at grazing angles. Expanding
        // an unresolved grout line to half a pixel aliases on long walls.
        vec2 feather=max(vec2(width),.52*pixel);
        vec2 g=1.-smoothstep(feather-.5*pixel,feather+.5*pixel,xy);
        g*=min(vec2(1.),vec2(width)/feather);
        g=mix(g,vec2(2.*width),smoothstep(vec2(.39),vec2(.9),pixel));
        return max(g.x,g.y);
      }
      ${lampShader}
      ${wetDetails}
      uniform highp sampler3D photons;
      float caustic(vec2 p,float t) {
        vec2 q=(p+.14*sin(p.yx*1.16+t*.63)+.27*cos(p*.52-.41*t))*.117;
        float at=t*.143;
        float primary=texture(photons,vec3(q,at)).r;
        float crossWave=texture(photons,vec3(-q.yx*1.51+.32,at*.872)).r;
        float gate=.81+.26*sin(dot(p,vec2(.97,.68))+.64*t)+.24*cos(p.y*.49-t*.42);
        return (.76*primary+.28*crossWave+.94*primary*crossWave)*gate;
      }
      float sqr(float x) { return x*x; }
      void main(){
        vec3 V=cameraPosition-wp, n=normalize(nrm), an=abs(n);
        float range=length(V);
        V=normalize(V);
        int id=int(vK.x+.5), zone=int(vK.y+.5);
        float h=vK.z;
        vec2 uv=an.y>.7 ? wp.xz : vec2(an.x>.7?wp.z:wp.x,wp.y);
        vec3 noise=texture2D(grain,uv/890.).rgb-.5;
        vec3 small=texture2D(grain,uv/113.).rgb-.5;
        vec3 large=texture2D(grain,uv/9600.).rgb-.5;
        vec3 paint=albedo*(1.+small.r*.11+noise.r*.055+large.r*.07);
        float gloss=.0;
        if(id==1){ // Sizing, cigarette-yellow chevron repeat and mould
          vec2 q=uv/(zone==0?vec2(6.8,7.7):vec2(4.,5.));
          float chevron=cos(6.283*(q.y-abs(fract(q.x)-.5)*.72));
          float faded=1.-smoothstep(.28,.62,length(fwidth(q)));
          float mottled=.5+noise.b*.4+large.b*.4;
          float stamp=smoothstep(-.08,.04,chevron)*.11+.03*chevron;
          float stain=smoothstep(.26,.56,large.r+.46*noise.r+.14*small.r);
          paint*=1.+(zone==0?2.4:1.08)*faded*stamp*(.63+mottled)-.29*stain;
          paint*=1.-.21*grid(vec2(uv.x/24.,.4),.002);
        }else if(id==2){ // Carpet
          float delta=texture2D(grain,uv/32.).r-.5;
          paint*=.95+delta*.5+small.b*.25+large.g*.26+noise.g*.19;
          if(zone==1 || zone==2){
            // Broad islands of flattened pile and narrow ridges left
            // by adjacent widths of carpet, with crosswise fibre tips.
            float nap=texture2D(grain,uv/vec2(27.,14.)).g-.5;
            float pile=texture2D(grain,uv/vec2(242.,188.)).b-.5;
            float worn=texture2D(grain,uv/vec2(432.,172.)).r-.5;
            float joint=1.-smoothstep(.015,.066,abs(fract(uv.x/29.+worn*.06)-.5));
            paint*=clamp(1.+.8*nap+.48*pile+.54*worn-.052*joint,.52,1.53);
          }
          if(zone==2) {
            vec2 q=vec2(uv.x+uv.y,uv.y-uv.x)/14.;
            paint=mix(paint,vec3(.67,.3,.068),grid(q,.023)*.13);
            paint*=.74+.26*step(.5,fract(q.x*.5)+fract(q.y*.5));
            float nap=texture2D(grain,uv/8.).r-.5;
            float worn=texture2D(grain,uv*vec2(.003,.015)).b-.5;
            paint*=vec3(.97,1.12,1.44)*(1.+.83*nap+.43*worn);
            paint+=vec3(.015,.008,.012)*pow(1.-abs(dot(n,V)),2.);
          }
        }else if(id==3){
          paint*=1.-.41*grid(uv/24.,.012)+.26*small.r;
        }else if(id==4){ // Glazed stoneware
          float mortar=grid(uv/6.,.015);
          paint*=1.-.37*mortar + .105*hash(floor(uv/6.));
          gloss=.24*(1.-mortar);
          if(zone==3){
            paint*=mix(vec3(.32,.77,.75),vec3(1.),smoothstep(-10.,3.,wp.y));
          }
        }else if(id==21 && zone==3){
          // Gloss moulding with tiny seam lines between flume segments.
          float line=abs(fract(face.y*19.+.5)-.5);
          paint=albedo*(.94+.09*large.r-.27*exp(-line*136.));
          gloss=.53+.14*noise.b;
        }else if(id==5){ // Terrazzo
          paint*=1.-.35*grid(uv/24.,.005)+.22*small.b-.26*smoothstep(.27,.46,small.g);
          gloss=.2;
          if(zone==0){
            float seam=grid(uv/12.,.005);
            paint*=1.-seam*.13;
            gloss=.32*(1.-seam*.76);
          }
          if(zone==6){
            float chip=hash(floor(uv/24.));
            paint*=.92+.14*chip+.16*large.g;
            gloss*=.82+.3*chip+.45*noise.g;
          }
        }else if(id==6){ // Nickel, enamel
          gloss=.66;
          paint*=.72+.6*abs(n.y);
        }else if(id==7){ // Checkered tile
          paint*=mix(vec3(.96,.94,.92),vec3(.55,.245,.202),mod(floor(uv.x/18.)+floor(uv.y/18.),2.));
          paint*=1.-.22*grid(uv/18.,.01);
          gloss=.24;
        }else if(id==8){ // Steel shutter
          paint*=1.-.36*grid(vec2(.4,uv.y/2.),.055);
          gloss=.12;
        }else if(id==9){ // Formwork
          paint*=1.-.32*grid(uv/48.,.004)+small.g*.27+noise.g*.18+large.r*.16;
          paint*=1.-.71*(1.-smoothstep(.01,.025,length(fract(uv/24.)-.5)));
        }else if(id==10){
          uv.y+=floor(uv.x/3.)*26.;
          paint*=1.-.22*grid(uv/vec2(3.,48.),.005)+.25*(texture2D(grain,uv/vec2(120.,1800.)).g-.5);
          gloss=.13;
        }else if(id==16){ // Folded cardboard and wrinkled packing tape
          vec2 p=face.xy;
          float lid=face.z;
          float seed=vK.w;
          float edge=max(abs(p.x),abs(p.y));
          paint*=.89+.19*sin(seed)+noise.b*.23-.46*smoothstep(.47,.5,edge);
          float crease=texture2D(grain,p*vec2(.28,.046)+seed).b;
          float seam=mix(abs(p.x),min(abs(p.x),abs(p.y)),lid);
          float tape=1.-smoothstep(.044,.051,seam+.006*crease);
          paint*=mix(vec3(1.),vec3(.56,.46,.37)*(.73+.56*crease),tape);
          paint*=1.-.62*lid*(1.-smoothstep(.001,.006,abs(p.y)));
          gloss=tape*(.105+.16*crease);
          float tilt=(p.x < 0. ? .119 : -.192)*sin(seed+2.);
          vec2 stamp=p+vec2(-p.y,p.x)*tilt;
          stamp.y+=.072*cos(seed);
          stamp.x+=.017*sin(seed);
          float plate=mod(floor(seed*5.08)+floor(face.w+.5),4.);
          vec2 tile=vec2(mod(plate,2.),floor(plate*.5));
          vec4 label=texture2D(parcel,(clamp(stamp+.5,.02,.98)+tile)*.5);
          float worn=clamp(.91+.32*small.g+.15*noise.b,.48,1.);
          paint=mix(paint,label.rgb*(1.+small.g*.16),label.a*(1.-lid)*worn);
        }else if(id==17){ // Recessed clock dial, fine minute divisions
          vec2 p=face.xy*2.;
          float r=length(p);
          float minute=atan(p.y,p.x+.00001)*9.54929659;
          float mark=1.-smoothstep(.025,.13,abs(fract(minute+.5)-.5));
          mark*=smoothstep(.878,.89,r)*(1.-smoothstep(.927,.94,r));
          paint*=1.-.57*smoothstep(.91,1.01,r)-.78*mark*(1.-smoothstep(.25,.7,fwidth(minute)));
          paint*=.07+.93*smoothstep(.055,.067,r);
          paint*=1.06+.17*p.y;
          gloss=.12;
        }else if(id==18){
          float piping=abs(max(abs(face.x),abs(face.y))-.432);
          paint*=1.+.36*small.b-.38*(1.-smoothstep(.002,.011,piping));
          gloss=.075;
        }else if(id==19){
          paint*=1.-.22*exp(-abs(wp.y-35.)*1.5);
          gloss=.17;
        }else if(id==21 && zone!=3){ // Vegetable-tanned case leather and stitched welts
          vec2 f=abs(face.xy);
          float hem=abs(max(f.x,f.y)-.449);
          float seam=1.-smoothstep(.003,.012,hem);
          float lid=1.-smoothstep(.006,.024,abs(face.y-.128));
          paint*=1.18+.32*small.g+.21*noise.b-.41*seam-.53*lid*(1.-an.y);
          gloss=.18;
        }else if(id==22){ // linen warp and weft
          vec2 loom=uv*vec2(17.6,13.6);
          float fibre=texture2D(grain,uv/vec2(9.,71.)).b-.5;
          float thread=sin(loom.x)*(.46+.54*cos(loom.y))+.45*sin(loom.y);
          paint*=1.+.25*fibre+.16*small.g+.09*thread*(1.-smoothstep(.9,3.,length(fwidth(loom))));
          paint*=1.-.42*exp(-max(wp.y,0.)*.12)*(.7+noise.r);
          paint+=vec3(.068,.052,.034)*pow(1.-abs(dot(V,n)),3.);
          gloss=.025;
        }else if(id==23){ // quarter-cut walnut
          vec2 wood=an.y>.6?uv.yx:uv;
          wood.x+=.33*sin(.135*wood.y+.61*noise.r)+small.b*.19;
          float ray=texture2D(grain,wood/vec2(55.,1100.)).r-.5;
          float burl=texture2D(grain,wood/vec2(97.,316.)).g-.5;
          float ring=sin(wood.x*7.1+ray*6.+burl*13.);
          paint*=vec3(1.,.96,.93)*(1.+ray*.43+burl*.32+.11*ring*(1.-smoothstep(.07,.65,fwidth(wood.x))));
          gloss=.19+.115*ray;
        }else if(id==24){
          vec2 diamond=vec2(uv.x+uv.y*.67,uv.x-uv.y*.67)/7.8;
          float braided=grid(diamond,.022);
          vec2 petal=fract(diamond)-.5;
          float e=length(petal);
          float rosette=.16+.065*cos(4.*atan(petal.y,petal.x+.0001));
          float flower=1.-smoothstep(.008,.036,abs(e-rosette));
          float pattern=(.14*braided+.19*flower)*(1.-smoothstep(.18,.54,length(fwidth(diamond))));
          paint*=.85+.18*noise.g+.28*small.r+.24*large.b+pattern;
          paint+=vec3(.08,.041,.016)*pattern;
          gloss=.039;
        }else if(id==20){
          paint+=vec3(.006,.025,.013)*(1.+.21*cos(face.y*360.));
          gloss=.37;
        }
        ${lateFinishes}
        // Soiling is concentrated at foot level, caps of tile and the
        // bottom of individual runs of wallpaper. Keep texture scale in inches.
        float wear=texture2D(grain,uv/vec2(826.,4640.)).g;
        float drip=texture2D(grain,uv/vec2(143.,3120.)).r;
        float streak=pow(wear,3.)*(.36+.64*drip);
        float line=exp(-abs(wp.y-9.-noise.r*2.-large.r*4.)*.19);
        if(an.y<.6){
          float stains=streak*(.14+.26*exp(-abs(wp.y)*.06)+.4*exp(-abs(wp.y-h)*.046));
          paint*=1.-stains*vec3(.81,.78,.66);
          if(id==1||id==9){
            paint=mix(paint,paint*vec3(.43,.38,.31),line*wear*.56);
            float edge=1.-smoothstep(.0,.16,abs(fract(uv.x/24.+.5)-.5)*24.);
            paint*=1.-.36*edge*max(0.,large.b+noise.b+.3);
          }
        }
        if(id==4||id==6||id==9){
          vec2 rip=(noise.gb+small.rb*.4)*.024;
          n=normalize(n+vec3(rip.x,rip.y,rip.x-rip.y));
          gloss*=.91+.12*wear+.11*small.g;
        }
        ${lampResponse}
        if(zone==1 && (id==6||id==23)){
          // Broad bands of reflected light along painted drawer bevels,
          // and a warmer, much tighter response from the varnish.
          vec3 t=normalize(specV+small*.035);
          float grazing=pow(1.-clamp(dot(V,n),0.,1.),3.);
          float strip=exp(-sqr((t.y-.51)*5.))*pow(abs(cos(atan(t.x,t.z)*3.)),9.);
          vec3 windowLight=vec3(.39,.68,.89)*smoothstep(.67,.99,-t.x)*exp(-sqr((t.y-.16)*4.));
          vec3 fluoro=vec3(1.,.87,.61)*(strip*.054+.011*grazing);
          col+=shad*(.41+.59*glancing)*(fluoro+windowLight*.085)*(id==6?1.:.53);
          if(id==6){
            vec2 steelUV=uv+.5*noise.rg;
            float rub=texture2D(grain,steelUV/vec2(107.,4.)).g-.5;
            float bloom=texture2D(grain,uv/18.).b-.5;
            float pits=smoothstep(.23,.41,bloom+.55*rub);
            float band=smoothstep(.09,.24,t.y)*(1.-smoothstep(.25,.35,t.y));
            col*=1.+.12*rub+.16*small.b-.35*pits;
            col+=shad*vec3(1.,.84,.59)*(.028*band+.069*grazing+.06*strip);
          }
        }
        if(zone==2 && id==6){
          // A soft strip of the wall sconces and dark panelling in curved
          // polished metal. Blur strikes across each individual fitting.
          vec3 t=normalize(specV+small*.028);
          float angle=atan(t.x,t.z);
          float rail=pow(abs(cos(angle*3.)),16.)*exp(-sqr(t.y*1.36));
          float bulb=pow(abs(cos(angle*3.-.5)),48.)*exp(-sqr((t.y-.32)*4.));
          float edge=pow(1.-clamp(dot(V,n),0.,1.),4.);
          float tint=.038+.13*smoothstep(.07,.38,t.y)+.32*rail;
          float bands=pow(abs(sin(4.*angle+.55)),8.)*smoothstep(-.42,.15,t.y);
          float polish=smoothstep(.06,.19,albedo.r-albedo.b)*smoothstep(.037,.121,albedo.g);
          // As brass stanchions approach a pixel across, widen and
          // attenuate the lobe. Keep red oxide paint and satin rails matte.
          float blur=smoothstep(.04,.51,length(fwidth(n)));
          vec3 bronze=albedo*vec3(1.,.82,.53);
          float horizon=1.-smoothstep(.0,.157,abs(t.y+.095));
          float glint=pow(abs(cos(angle*1.5+.34)),mix(32.,4.,blur))*exp(-sqr((t.y-.12)*2.));
          vec3 metal=bronze*(tint+.32*edge+.38*bands+.16*horizon+spark*.73);
          metal+=vec3(1.,.75,.35)*((1.42*glint+1.06*bulb)*(1.-.63*blur)+.041*edge);
          metal+=albedo*.18*pow(abs(cos(angle-1.1)),4.);
          metal=mix(metal,albedo*vec3(.37,.27,.16),blur*.26);
          vec3 satin=col*.55+albedo*shad*(tint+.32*edge+.59*bulb);
          if(albedo.r>.06&&albedo.g<.032)satin=col*1.38+albedo*(.39+.25*edge)+vec3(.07,.041,.023)*glint;
          col=mix(satin,col*.18+shad*metal,polish);
        }
        // A strip of daylight through the open double doors. The
        // handrail and frame interrupt it before the light falls off.
        if(zone==2 && wp.z < -1540. && abs(wp.x+1440.)<142. && id!=11){
          vec3 ordinary=col;
          vec3 q=wp+vec3(1440.,0.,1800.);
          float x=q.x-(q.z-22.)*.084;
          float z=q.z+1.11*q.y;
          float blur=1.5+.034*q.z;
          float casement=1.-smoothstep(45.-blur,45.+blur,abs(x));
          float rail=exp(-sqr((abs(x)-37.)/(2.+.02*q.z)));
          float sun=casement*(1.-smoothstep(105.,187.,z))*(1.-.65*rail);
          float bounce=1.-smoothstep(57.,192.,q.z);
          float door=1.-smoothstep(71.,154.,q.z);
          col*=mix(vec3(1.),vec3(.49,.86,1.16),bounce);
          col+=paint*vec3(.26,.62,.79)*(sun*(.6+.4*max(0.,n.y))+.28*bounce);
          col+=vec3(.039,.114,.131)*door*(.61+.56*max(0.,n.y))*(.42+gloss);
          col+=paint*vec3(.32,.094,.028)*smoothstep(135.,211.,q.z)*(1.-smoothstep(220.,260.,q.z))*(1.-smoothstep(56.,77.,abs(q.x)));
          float pane=1.-smoothstep(30.,87.,abs(q.x));
          float skirt=1.-smoothstep(55.,117.,q.z);
          float cut=1.-smoothstep(1.5,4.,abs(q.z-23.+.048*q.x));
          vec3 stair=vec3(1.,.98,.9)*(.96-.46*cut*smoothstep(-118.,-59.,q.x));
          if(q.x<-51.&&q.x>-98.&&q.z<88.&&q.y<=24.5&&an.y>.6) {
            float stepShadow=1.-smoothstep(.2,4.,mod(q.x+56.5,11.));
            col*=1.-.36*stepShadow;
          }
          col=mix(ordinary,col,(1.-smoothstep(220.,260.,q.z))*pane)*mix(vec3(1.),stair,skirt);
          if(id==6) {
            bool oxide=paint.r>.06 && paint.g<.032;
            vec3 enamel=ordinary*.53+vec3(.13,.16,.16)*pow(max(0.,specV.y),11.);
            if(oxide){
              float wear=texture2D(grain,uv/28.).g;
              enamel*=vec3(.86,.53,.49)*(.66+wear*.54);
              enamel+=smoothstep(.77,.96,wear)*vec3(.036,.022,.011);
            }
            col=mix(enamel,col,oxide?.034:.18);
          }
          if(id==4 || id==5 || id==2)col*=landingShadow(q);
          if(id==4||id==5){
            float age=texture2D(grain,uv/149.).b-.5;
            float runoff=texture2D(grain,uv/vec2(56.,340.)).r-.5;
            col*=.82+age*.28+runoff*.26;
          }
        }
        if(id==17||id==20){
          // Soft reflections in bowed dial glass and the CRT.
          vec2 lens=id==17?vec2(face.x,-face.y):face.xy;
          vec3 glass=normalize(n+vec3(lens*.57,0.));
          vec3 ray=reflect(-V,glass);
          float sweep=ray.y+.27*ray.x;
          float strip=exp(-sqr((sweep-.26)*14.))+.32*exp(-sqr((sweep-.39)*26.));
          col+=vec3(.93,.94,.83)*shad*(strip*.071+.048*smoothstep(.04,.48,sweep));
        }
        if(pool && (wp.y<-.5 || (wp.y<92. && an.y<.42))){
          vec2 p=wp.xz+vec2(.72,-.41)*wp.y;
          float rays=caustic(p*.043,clock*.51);
          float wash=wp.y<-.5?.52:.41*exp(-wp.y*.023);
          col+=vec3(.51,.95,.82)*rays*wash*min(1.,.09+light.g*1.75);
        }
        if (id==11) col=albedo*hum*(1.64-.21*grid(uv/vec2(3.,6.),.049));
        if (id==12) {
          col=albedo*1.28;
          if(zone==2) {
             // Pleated paper transmits more light between the folds.
             float fall=.16+.73*pow(max(0.,dot(V,n)),2.)+.12*n.y;
             fall*=1.+.14*sin(wp.y*.43+.8)+.055*noise.r;
             float lamp=.91+.19*sin(floor((wp.x+48.)/114.)*2.38+sign(wp.z+1440.)*3.85);
             fall*=lamp;
             float pleat=1.+.12*sin(47.*n.x+37.*n.z)+.08*small.g;
             col*=vec3(1.,.79,.57)*fall*pleat;
          }
        }
        if (id==13) col=albedo*(1.1+.48*sin(clock*2.+wp.z*.04));
        if (id==14) col+=paint*.45+.33*pow(max(0.,dot(V,reflect(normalize(vec3(.4,-1.,.25)),n))),50.);
        if (id==15) { // smoked silver in return portals
            float band=sin(uv.y*.19+noise.r*.6+sin(uv.x*.16)+clock*1.3);
            col=vec3(.32,.69,.62)*(.45+.23*band+.51*sin(uv.y*.087+clock*.72))+.19*col;
            col+=.06*small.r;
        }
        if(zone==3||zone==4) col=wetDetails(col,wp,n,V,zone,id,face,clock);
        ${lateSpecular}
        if(zone==7 && wp.z < -5050. && abs(wp.x)<230. && wp.y<12. && n.y>.5) {
          // The curtained opening interrupts the red footlights. The
          // spread follows the reflected sightline, even off axis.
          vec3 q=wp+vec3(0.,0.,5338.);
          vec3 ray=specV+vec3(.026*noise.r,.003,.022*noise.b);
          float dist=max(0.,q.z)/max(.06,-ray.z);
          vec2 pane=q.xy+dist*ray.xy;
          float defocus=3.6+dist*.066;
          float reflected=(1.-smoothstep(15.-defocus,19.+defocus,abs(pane.x)))*
             (1.-smoothstep(72.-defocus,96.+defocus,pane.y))*smoothstep(.04,.36,-ray.z);
          float wash=exp(-sqr(q.x/23.)-sqr(q.z/56.));
          col+=vec3(.64,.82,1.)*(.24*wash+.21*reflected*(1.-smoothstep(99.,258.,dist)))*(.77+.4*noise.b+.22*small.g);
        }
        float haze=1.-exp(-sqr(range*(pool?.00072:.00091)));
        vec3 fog=pool?vec3(.042,.082,.092):glow*.095;
        if(zone==7)fog=vec3(.04,.009,.008);
        col=mix(col,fog,haze);
        // An analogue lens falloff, locked to the optical axis.
        vec3 e=(viewMatrix*vec4(V,0.)).xyz;
        col*=.7+.3*abs(e.z);
        if(pool)col=attenuate(wp,col,-4.,.65,clock);
        gl_FragColor=vec4(max(vec3(0.),col),1.);
        #include <colorspace_fragment>
      }
    `,
  })
}

// Reflected arches and moving caustics over a submerged tile grid.
// Blend in-scene over the submerged geometry to retain real depth cues.
export function waterSurface(clock) {
  const build = constructPool(clock)
  let r
  do r = build.next()
  while (!r.done)
  return r.value
}

export function* constructPool(clock) {
  let random = 341
  const field = yield* waveSlices(() => (random = Math.imul(random, 16807) >>> 0) / 4294967296)
  const mesh = yield* waterMesh(3590, 710, 456, 96)
  const wet = new Reflector(mesh, {
    textureWidth: 768,
    textureHeight: 512,
    clipBias: 0.002,
    multisample: 0,
    shader: {
      uniforms: {
        ...Reflector.ReflectorShader.uniforms,
        clock,
        field: { value: field },
      },
      vertexShader: `
        uniform float clock;
        uniform mat4 textureMatrix;
        varying vec4 reflected; varying vec3 aster;
        void main(){
          aster=(modelMatrix*vec4(position,1.)).xyz;
          float h=.31*sin(aster.x*.042+aster.z*.068-clock*1.8)+.19*cos(aster.x*.11-aster.z*.05+clock*1.67);
          aster.y+=h;
          reflected=textureMatrix*vec4(position.xy,0.,1.);
          gl_Position=projectionMatrix*viewMatrix*vec4(aster,1.);
        }
      `,
      fragmentShader: `
        uniform sampler2D tDiffuse,field;
        ${underwater}
        uniform float clock;
        varying vec4 reflected; varying vec3 aster;
        void main(){
          vec3 eye=normalize(cameraPosition-aster);
          vec2 uv=reflected.xy/reflected.w;
          vec2 q=aster.xz;
          vec2 a=texture2D(field,.0026*q+vec2(.021,.038)*clock).rg-.5;
          vec2 b=texture2D(field,.0052*q.yx+vec2(.019,-.042)*clock+.038*a).ba-.5;
          vec2 c=texture2D(field,.0125*q+vec2(-.065,.031)*clock+.018*b).rg-.5;
          vec2 slope=.31*cos(dot(q,vec2(.042,.068))-clock*1.8)*vec2(.042,.068)
             -.19*sin(dot(q,vec2(.11,-.05))+clock*1.67)*vec2(.11,-.05);
          float gallery=smoothstep(1070.,1180.,q.x);
          vec2 grad=(a*.11+b*.067+c*.029+slope*.48)*(1.-.41*gallery);
          vec4 player=strokes(q,clock,a+b+.67*c);
          grad+=player.xy;
          vec3 N=normalize(vec3(-grad.x,1.,-grad.y));
          float grazing=pow(clamp(1.-dot(eye,N),0.,1.),4.);
          vec2 offset=crestFrame(grad)*vec2(.16,.29);
          vec2 edge=min(uv,1.-uv);
          vec2 st=clamp(uv+offset*smoothstep(.0,.041,min(edge.x,edge.y)),.001,.999);
          vec3 r=texture2D(tDiffuse,st).rgb;
          float d=length(cameraPosition-aster);
          float glint=pow(min(1.,r.b*.64),4.)*.33;
          float light=.24+.32*smoothstep(.0,.6,r.g)+.17*a.x;
          vec3 below=mix(vec3(.003,.064,.104),vec3(.014,.216,.281),light);
          vec3 water=mix(below,r,.09+.83*grazing);
          water=mix(water,water*vec3(.45,.69,.49)+vec3(.001,.014,.008),gallery);
          water+=vec3(.51,.96,1.)*glint*(1.-smoothstep(100.,400.,d));
          gl_FragColor=immersion>.5?vec4(snell(aster,N,d,clock,.65),1.):vec4(surfaceColor(lip(water,player,.39),aster,.65),mix(.52+.48*grazing,.79+.21*grazing,gallery));
          #include <colorspace_fragment>
        }
      `,
    },
  })
  wet.material.uniforms.clock = clock
  wet.material.transparent = true
  wet.material.depthWrite = false
  wet.rotation.x = -Math.PI / 2
  wet.position.set(0, -4, -2160)
  return wet
}
