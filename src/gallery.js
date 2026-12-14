import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { immersionFx, attenuation, underwater, waterMesh } from './liminalWater.js'
import { motion } from './liminalMotion.js'
import { threshold, through } from './liminalDoors.js'
import { waveSlices } from './abyssSurface.js'

// Floor 00. One plan in inches drives the walkable spans, the
// floor's edges and the optically displaced path below the surface.
// x, near and far z, near and far elevations, width
const runs = [
  [0, 126, -42, 8, 8, 46],
  [0, -42, -696, 8, -69, 46],
  [0, -1410, -1880, -69, 8, 46],
  [0, -1880, -1942, 8, 8, 46],
  [-67, -1942, -1988, 8, 8, 180],
]
const bend = runs.map(
  ([x, a, b, start, end, w]) => new T.Vector4(x, (a + b) / 2, w / 2, (a - b) / 2),
)
// The ceiling, specular reflections and local light level sample the
// same 24 x 48 inch suspended grid. World units are inches.
const field = /* glsl */ `
uniform float t,depth,trip;
uniform vec4 spans[${bend.length}];
uniform sampler2D waves,roomMap,aggregate;
varying vec3 P;
float sq(float x){return x*x;}
float sat(float x){return clamp(x,0.,1.);}
const float height=122.;
const vec3 moon=vec3(.48,.80,1.);
float path(vec2 p){
  float v=1e5;
  for(int i=0;i<${bend.length};i++){
    vec2 q=abs(p-spans[i].xy)-spans[i].zw;
    v=min(v,max(q.x,q.y));
  }
  return v;
}
// A relay opens successive rows of lights, briefly, from one end of
// the floor to the other. Keep a lit aisle and avoid rapid flashing.
float circuit(vec2 xz){
  float row=xz.y/96.;
  float age=trip+(.26*(row+6.));
  float off=smoothstep(0.,.16,age)*(1.-smoothstep(2.8,3.57,age));
  return 1.-off*(1.-smoothstep(2.5,3.95,abs(row+8.)))*smoothstep(-145.,30.,xz.x);
}
float spread(vec2 xz){
  vec2 a=abs(fract(xz/192.+.5)-.5);
  float light=exp(-dot(a,a)*7.);
  return (.21+.79*light)*mix(.41,1.,circuit(xz));
}
float maskBox(vec2 p,vec2 halfSize,vec2 aa){
  vec2 edge=1.-smoothstep(halfSize-aa,halfSize+aa,abs(p));
  return edge.x*edge.y;
}
vec3 ceiling(vec2 q,vec2 aa){
  vec2 id=floor((q+96.)/192.);
  vec2 p=q-192.*id;
  vec2 d=abs(p);
  float seed=fract(sin(dot(id,vec2(48.6,36.2)))*7821.53);
  vec2 grid=abs(fract(q/vec2(24.,48.))-.5)*vec2(24.,48.);
  vec2 seams=1.-smoothstep(vec2(.41)-aa,.49+aa,grid);
  float seam=max(seams.x,seams.y)*(1.-smoothstep(1.,5.,max(aa.x,aa.y)));
  float halo=exp(-sq(d.x*.052)-sq(d.y*.037));
  vec3 diffuser=mix(vec3(1.,.872,.75),vec3(1.,.951,.87),seed);
  float lamp=maskBox(p,vec2(22.5,10.6),aa);
  float outer=maskBox(p,vec2(23.72,11.67),aa);
  float shade=mix(.045,1.,step(.26,seed+step(length(id),.1)));
  float power=mix(circuit(id*192.),1.,step(.88,seed))*shade;
  // The aisle running into the water has its own lighting circuit.
  if(id.x==0.&&id.y>=-7.&&id.y<=0.) power=max(power,.88*circuit(id*192.));
  // Two extra panels over the first deep turn. Draw them in the
  // ceiling itself so the ripples and wall occlusion agree from both banks.
  if(abs(q.x)<92. && q.y< -598. && q.y> -695.){
    vec2 end=vec2(q.x,mod(q.y+24.,48.)-24.);
    float edge=maskBox(end,vec2(23.72,11.67),aa);
    lamp=max(lamp,maskBox(end,vec2(22.5,10.6),aa));
    outer=max(outer,edge);
    power=max(power,circuit(q)*.91);
    halo=max(halo,exp(-sq(end.x*.052)-sq(end.y*.067)));
  }
  float tubes=.88+.12*cos(p.y*.88)*(1.-smoothstep(.41,2.,aa.x));
  vec3 panel=vec3(.067,.064,.054)*(.95-.49*seam+.39*power*halo);
  panel*=mix(.57,1.,circuit(q));
  panel+=diffuser*halo*(.23*power);
  panel=mix(panel,vec3(.123,.144,.151),outer);
  vec3 result=mix(panel,diffuser*(.041+power*2.3*tubes),lamp);
  return mix(result,vec3(.063,.061,.057),smoothstep(9.,16.,max(aa.x,aa.y)));
}
vec3 mist(vec3 p,vec3 c){
  float d=distance(cameraPosition,p);
  float f=1.-exp(-pow(.00061*d,1.82));
  vec3 fog=vec3(.018,.016,.014)*(.75+.25*smoothstep(depth,104.,p.y));
  return mix(c,fog,f);
}
vec3 deck(vec2 p,float margin){
  // Poured pavers, exposed aggregate and a water-stained lip.
  vec2 tile=p/12.+.5;
  vec2 g=abs(fract(tile)-.5);
  float gap=(.5-max(g.x,g.y))*12.;
  float fade=1.-smoothstep(65.,416.,length(p-cameraPosition.xz));
  float seam=(1.-smoothstep(.014,.079+min(.1,fwidth(gap)*.29),gap))*fade;
  vec3 grain=.26*texture2D(aggregate,p*.004).rgb+.74*texture2D(aggregate,p*.037).rgb-.5;
  float tint=fract(sin(dot(floor(tile),vec2(46.934,14.59)))*742.12);
  vec3 col=vec3(.247,.228,.192)*(.88+.18*tint+.72*grain.r-.55*seam);
  float trim=1.-smoothstep(1.09,1.31,-margin);
  col=mix(col,vec3(.155,.14,.115)*(.94+grain.b*.48),trim);
  col+=vec3(.054)*exp(-sq((margin+.32)*5.));
  return col*(.62+.38*spread(p));
}
`
const vertexShader = /* glsl */ `
varying vec3 P,N;
void main(){
  mat4 m=modelMatrix;
  #ifdef USE_INSTANCING
  m=m*instanceMatrix;
  #endif
  P=(m*vec4(position,1.)).xyz;
  mat3 r=mat3(m);
  N=normalize(transpose(inverse(r))*normal);
  gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}`
function surface(shared, body, opacity = '1.') {
  return new T.ShaderMaterial({
    uniforms: shared,
    vertexShader,
    fragmentShader:
      attenuation +
      field +
      /* glsl */ `
  varying vec3 N;
  void main(){
    vec3 n=normalize(N),p=P,v=normalize(cameraPosition-p),c;
    vec3 r=reflect(-v,n);
    vec2 uv=abs(n.y)>.72?p.xz:vec2(abs(n.z)>.7?p.x:p.z,p.y);
    vec3 grit=texture2D(aggregate,uv*.00085).rgb-.5;
    vec3 stain=texture2D(aggregate,uv*.00018).rgb-.5;
    float light=sat(dot(n,normalize(vec3(.82,.72,.28))));
    float rim=pow(1.-sat(dot(n,v)),3.);
    float wet=1.-smoothstep(3.,27.,p.y-depth+stain.b*13.);
    ${body}
    gl_FragColor=vec4(attenuate(P,mist(p,c),depth,1.79,t),${opacity});
    #include <colorspace_fragment>
  }`,
  })
}

const wallFinish = /* glsl */ `
  float x=abs(n.x)>.5?p.z:p.x;
  float wash=exp(-sq((height-p.y)/59.));
  float bounce=.56+.44*smoothstep(0.,75.,p.y-depth);
  float occlusion=(.71+.29*smoothstep(.0,9.,height-p.y))*
    (.63+.37*smoothstep(.0,14.,p.y-depth));
  float falloff=spread(p.xz+n.xz*24.);

  float outline=exp(-sq((abs(p.x)-88.)*.015))*smoothstep(-756.,-560.,p.z);
  falloff=mix(falloff,falloff*(.55+.43*abs(n.z)),outline);
  float roller=texture2D(aggregate,uv*vec2(.0026,.00016)).r-.5;
  float paint=.98+.065*grit.x+.081*stain.r+.065*roller;
  c=vec3(.51,.477,.412)*falloff*paint*(.62+.41*wash+.18*light)*bounce*occlusion;
  c+=vec3(.018,.017,.015)*wet*pow(.5+.5*sin(.12*x+.41*p.y+stain.x*11.+grit.g*2.65+t),5.)*falloff;
  c+=vec3(.024,.024,.022)*rim;
  c*=1.-.26*wet;
    c+=vec3(.55,.49,.41)*outline*smoothstep(.82,.98,n.z)*(.43+.68*wash);
  float mineral=texture2D(aggregate,uv*vec2(.004,.031)).b-.5;
  float highWater=3.15+grit.x*1.84+stain.r*4.4+mineral*.74+roller*1.33;
  float salt=p.y-highWater;
  float damp=smoothstep(-.42,.31,salt);
  c*=.58+.42*damp;
  // Luminous spill behind the turns and a dirty mineral tide mark.
  float beacon=exp(-.000126*sq(p.z+745.)-.000082*sq(p.x-99.))+
               exp(-.00019*sq(p.z+1118.)-.000063*sq(p.x+144.))+
               exp(-.000107*sq(p.z+1600.)-.000097*sq(p.x));
  c+=vec3(.46,.235,.095)*beacon*(.39+.61*wash);
  vec3 glass=vec3(-21.,62.,-748.);
  if(p.z< -755.)glass=vec3(-179.,62.,-762.);
  if(p.z< -930.)glass=vec3(29.,62.,-1111.);
  vec3 offset=p-glass;
  float wallShade=exp(-sq((abs(offset.y)-25.)*.12)-sq(offset.z*.25))*
    (1.-smoothstep(60.,70.,abs(offset.x)));
  c*=1.-wallShade*.49;
  c+=vec3(.27,.12,.037)*exp(-sq(offset.y*.021)-sq(offset.x*.018)-sq(offset.z*.024));
  float peel=texture2D(aggregate,uv*.014).g;
  float crust=smoothstep(-.25,.26,mineral*1.55+peel-.52);
  float scale=1./max(.18,fwidth(salt));
  c*=1.+(peel-.5)*(.13+.23*wet)-.52*exp(-sq(salt*.91))*(.34+crust);
  c+=vec3(.045,.037,.02)*crust*exp(-sq((salt-.84)*min(scale,4.)));
  c*=1.-.17*exp(-sq((salt-1.72-grit.b*2.1)*min(scale,2.4)))*peel;
  c*=mix(1.,.58,smoothstep(410.,920.,length(p-cameraPosition)));
  float washAmber=exp(-.00022*sq(p.z+1965.)-.00013*sq(p.x+111.));
  c+=vec3(.28,.126,.035)*washAmber;
  if(p.y<0.) {
    // The plaster gives way to cold cast panels below the tide line.
    float submerged=smoothstep(0.,29.,-p.y);
    vec2 cell=vec2(x/39.,(p.y+13.)/78.);
    vec2 edge=abs(fract(cell+.5)-.5);
    vec2 joint=1.-smoothstep(vec2(.002),.007+fwidth(cell),edge);
    float strut=max(joint.x,joint.y);
    float leak=texture2D(aggregate,vec2(x*.0027,p.y*.000074)).r;
    float silt=.43+.13*leak+.28*stain.r-.26*strut;
    float cusp=sin(.109*x+.07*p.y+sin(.14*x-.62*t)+.81*t)+.7*cos(x*.069-.149*p.y+.54*t);
    c=mix(c,c*vec3(.46,.77,.85)*silt+vec3(.019,.058,.075)*silt,submerged);
    c+=vec3(.034,.055,.054)*exp(-12.*abs(cusp)+.019*p.y)*submerged;
  }
`
const soffit = /* glsl */ `
  vec2 q=p.xz;
  vec2 aa=clamp(fwidth(q)*.51,.023,16.);
  c=ceiling(q,aa);
  vec2 d=abs(mod(q+vec2(96.,144.),vec2(384.,288.))-vec2(192.,144.));
  float vent=maskBox(d,vec2(11.4),aa);
  float louver=cos(max(d.x,d.y)*5.68)*(1.-smoothstep(.12,.66,max(aa.x,aa.y)));
  c=mix(c,vec3(.115+.073*louver+.13*step(10.,max(d.x,d.y))),vent*.96);
  vec2 texel=(q+vec2(2700.,3300.))/5400.;
  float contact=texture2D(roomMap,texel).r;
  float speckle=texture2D(aggregate,q*.018).r;
  c*=1.-.51*contact;
  c+=(grit.r*.011+(speckle-.5)*.017)*(1.-smoothstep(1.,4.,aa.x));
`

const waterShader = {
  vertexShader: /* glsl */ `
 varying vec4 projected;
 varying vec3 P;

 uniform float t;
 uniform mat4 textureMatrix;
 void main(){
   P=(modelMatrix*vec4(position,1.)).xyz;
   vec2 q=P.xz;
   vec2 k=vec2(.036,.052),l=vec2(-.063,.034),m=vec2(.027,-.017);
   float a=dot(k,q)-2.17*t,b=dot(l,q)-2.46*t,c=dot(m,q)-1.17*t;
   float h=.22*sin(a)+.14*sin(b)+.13*sin(c);

   P.y+=h;
   projected=textureMatrix*vec4(position.xy,0.,1.);
   gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
 }`,
  fragmentShader:
    field +
    /* glsl */ `
 uniform sampler2D tDiffuse;
        ${underwater}
 varying vec4 projected;

 void main(){
   vec3 v=normalize(cameraPosition-P);
   float d=distance(P,cameraPosition);
   vec2 q=P.xz;
   vec2 low=texture2D(waves,.0026*q+vec2(.021,.038)*t).rg-.5;
   vec2 mid=texture2D(waves,.0051*q.yx+vec2(.018,-.044)*t+.032*low).ba-.5;
   vec2 high=texture2D(waves,.0125*q+vec2(-.066,.027)*t+.011*mid).rg-.5;
   float detail=1.-smoothstep(155.,890.,d);
   // Evaluate analytic normals per fragment. Height alone needs the grid.
   vec2 k=vec2(.036,.052),l=vec2(-.063,.034),m=vec2(.027,-.017);
   vec2 slope=.22*cos(dot(k,q)-2.17*t)*k+.14*cos(dot(l,q)-2.46*t)*l+.13*cos(dot(m,q)-1.17*t)*m;
   vec2 grad=slope+low*.055+mid*(.032+.048*detail)+high*(.009+.031*detail);
   // Long low-pressure swell across the grain, breaking up straight
   // reflections when the eye is almost level with the water.
   grad+=vec2(.009,.015)*sin(.082*q.x+.14*q.y+4.2*low.x-t*1.51);

   // A wake crosses the aisle from the unlit side of the office.
   vec2 trail=q-vec2(405.,-768.);
   float radius=length(trail);
   float crest=radius-trip*117.;
   grad+=trail/max(1.,radius)*.13*exp(-sq(crest*.018)-trip*.23)*cos(crest*.19);
   vec4 player=strokes(q,t,low+mid+.67*high);
   grad+=player.xy;
   vec3 n=normalize(vec3(-grad.x,1.,-grad.y));

   float facing=sat(dot(n,v));
   float fr=.032+.94*pow(1.-facing,4.2);
   vec2 uv=projected.xy/projected.w;
   // Use the camera's horizontal and depth directions, even on the
   // return swim. A bounded edge fade avoids streaks at the viewport.
   vec2 shift=crestFrame(grad);
   float still=1.-smoothstep(-540.,-5.,cameraPosition.z);
   vec2 offset=shift*vec2(mix(.084,.247,still),mix(.246,.45,still));
   vec2 edge=min(uv,1.-uv);
   vec2 st=clamp(uv+offset*smoothstep(0.,.043,min(edge.x,edge.y)),.002,.998);
   // Band-limit thin fluorescent reflections under motion. Bound the
   // footprint at the waterline to avoid bleeding other rooms across it.
   vec2 edgeBlur=min(.28*fwidth(st),vec2(.0019,.0035));
   vec3 sky=.52*texture2D(tDiffuse,st).rgb+
     .24*(texture2D(tDiffuse,st-edgeBlur).rgb+texture2D(tDiffuse,st+edgeBlur).rgb);
   vec3 below=vec3(.0004,.00065,.00072)+vec3(.0009,.0013,.0019)*(.5+low.x);
   // Reflect the actual partition masks and lamps, including occlusions.
   float glint=smoothstep(.55,1.32,sky.g);
   vec3 env=sky*mix(.61,.84,glint);
   vec3 col=mix(below,env*vec3(.94,1.065,.91),.047+.94*fr);
   // Blend in the actual descending ramp, rails and waterlogged
   // walls. Grazing views keep the original inky black reflector.
   float through=.4*smoothstep(.04,.58,v.y)*(1.-fr)*(1.-smoothstep(-2.,0.,eyeDepth));
   gl_FragColor=immersion>.5?vec4(snell(P,n,d,t,1.79),1.):vec4(surfaceColor(lip(col,player,.083),P,1.79),1.-through);
   #include <colorspace_fragment>
 }`,
}

export function gallery() {
  const build = constructGallery()
  let next
  do next = build.next()
  while (!next.done)
  return next.value
}

// The offline tests need a synchronous world, but actual transitions
// can amortize the spectral bake and mesh uploads across approach frames.
export function* constructGallery() {
  const scene = new T.Scene()
  scene.background = new T.Color().setRGB(0.034, 0.032, 0.029)
  let seed = 311
  const waves = yield* waveSlices(
    () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296,
  )
  // White noise with mips for exposed aggregate, roller tracks and damp
  // paint. The wave spectrum is directional and left stripes on plaster.
  const data = new Uint8Array(256 * 256 * 4)
  for (let i = 0; i < data.length; i++) {
    data[i] = (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) >>> 24
    if ((i & 65535) === 65535) yield
  }
  const grain = new T.DataTexture(data, 256, 256)
  grain.wrapS = grain.wrapT = T.RepeatWrapping
  grain.generateMipmaps = true
  grain.magFilter = T.LinearFilter
  grain.minFilter = T.LinearMipMapLinearFilter
  grain.needsUpdate = true
  let clock = 0,
    trip = 30
  yield
  // Rasterize wall outlines once. The same shadow falls on the ceiling
  // and its planar reflection, including when looking back from the water.
  const side = 1024
  const ao = new Uint8Array(side * side)
  const roomMap = new T.DataTexture(ao, side, side, T.RedFormat)
  roomMap.magFilter = T.LinearFilter
  roomMap.minFilter = T.LinearMipmapLinearFilter
  roomMap.generateMipmaps = true
  const u = {
    roomMap: { value: roomMap },
    aggregate: { value: grain },
    t: { value: 0 },
    waves: { value: waves },
    spans: { value: bend },
    depth: { value: 0 },
    trip: { value: trip },
    immersion: { value: 0 },
  }
  const mesh = yield* waterMesh(5100, 4700, 218, 202)
  const pool = new Reflector(mesh, {
    textureWidth: 960,
    textureHeight: 576,
    multisample: 0,
    clipBias: 0,
    shader: {
      ...waterShader,
      uniforms: { ...Reflector.ReflectorShader.uniforms, ...u },
    },
  })
  Object.assign(pool.material.uniforms, u)
  pool.material.transparent = true
  pool.renderOrder = 1
  pool.rotation.x = -Math.PI / 2
  pool.position.z = -615
  pool.frustumCulled = false
  scene.add(pool)
  const viewWater = immersionFx(scene, pool, u, u.t)
  yield
  // Keep vertical boundaries below the deepest reachable eye. The
  // bottom of the absorption volume is invisible even if fully submerged.
  const drop = 1580
  const body = motion({
    abyssDepth: 780,
    ground: () => -drop,
    inside: (x, z) => Math.abs(x) < 2470 && z < 1624 && z > -2860,
    water: (x, z) =>
      pool.position.y +
      0.22 * Math.sin(0.036 * x + 0.052 * z - 2.17 * clock) +
      0.14 * Math.sin(-0.063 * x + 0.034 * z - 2.46 * clock) +
      0.13 * Math.sin(0.027 * x - 0.017 * z - 1.17 * clock),
  })

  const plaster = surface(u, wallFinish)
  const ceiling = surface(u, soffit)
  const metal = surface(
    u,
    `
    c=vec3(.31,.34,.35)*(.48+.42*light+.18*grit.y)+.12*rim;
    c+=vec3(.062,.059,.052)*smoothstep(.22,.91,r.y)*spread(p.xz);
    c*=.53+.47*spread(p.xz);
  `,
  )
  const rubber = surface(u, 'c=vec3(.061,.076,.081)*(.43+.56*light)+.031*rim;')
  const reveal = surface(u, 'c=vec3(.013,.022,.024);')
  const blinds = surface(
    u,
    `
    float x=abs(n.z)>.5?p.x:p.z;
    float slat=fract(p.y*.91);
    float aa=max(.001,fwidth(p.y));
    float shade=1.-smoothstep(.19,.56,aa);
    float cord=1.-smoothstep(.02,.05,abs(fract(x/32.)-.5));
    float gap=smoothstep(.78,.98,slat);
    float layers=mix(.46,.68-.56*slat+.34*gap,shade);
    float glow=.57+.31*sin(x*.021+.3)+stain.x*.12;
    c=vec3(.41,.50,.51)*layers*glow*(1.-.25*cord);
    c+=vec3(.036,.038,.038)*smoothstep(.16,.94,r.y)*spread(p.xz);
    c+=vec3(.073,.083,.11)*rim;
    c*=spread(p.xz)*(.64+.36*smoothstep(38.,66.,p.y));
  `,
  )
  const paving = surface(
    u,
    `
    float soak=smoothstep(0.,18.,-p.y);
    vec2 surfaceHit=p.xz+v.xz*max(0.,-p.y)/max(.18,v.y);
    vec2 bent=texture2D(waves,.0034*surfaceHit+vec2(.017,.022)*t).xy-.5;
    vec2 refracted=p.xz+bent*soak*min(5.,-p.y*.12)*(1.-immersion);
    c=deck(refracted,path(refracted))*(.51+.49*n.y);
    vec3 fleck=texture2D(aggregate,p.xz*.024).rgb-.5;
    vec3 sheen=texture2D(aggregate,p.xz*vec2(.004,.0009)).rgb-.5;
    vec3 refl=reflect(-v,normalize(n+.048*grit+.064*fleck+.092*sheen));
    vec2 pos=p.xz+refl.xz*(height-p.y)/max(.06,refl.y);
    vec2 delta=abs(fract(pos/192.+.5)-.5)*192.;
    float glint=exp(-sq(.031*delta.x)-sq(.024*delta.y));
    float spill=.094*exp(-sq(.024*delta.x)-sq(.012*delta.y));
    c+=vec3(1.,.957,.82)*(glint*(.046+.21*rim+.089*wet)+spill)*(.83+.54*sheen.r+fleck.b*.35)*smoothstep(.055,.27,refl.y);
    c*=.35+.65*spread(p.xz);
    c*=.75+.25*(1.-smoothstep(15.,18.8,abs(p.x)));
    float lens=sin(p.x*.107+.18*p.z+bent.r*2.1-.57*t)+.91*cos(.23*p.x-.09*p.z+bent.g*1.6+.73*t);
    c*=mix(vec3(1.),vec3(.28,.52,.57)+.25*exp(-abs(lens)*11.),soak);
  `,
  )
  const curb = surface(
    u,
    `
    float joints=abs(fract((p.z-16.)/36.)-.5)*36.;
    vec3 bits=texture2D(aggregate,uv*.022).rgb-.5;
    c=vec3(.36,.321,.26)*(.83+.16*grit.r+.43*bits.r)*(.54+.46*spread(p.xz));
    c*=.71+.29*smoothstep(.05,.19,joints);
    c*=.6+.39*n.y+.11*light;
    c+=.1*rim+vec3(.15,.13,.11)*exp(-sq((abs(p.x)-18.98)*5.));
    c*=mix(vec3(1.),vec3(.36,.52,.58),smoothstep(0.,20.,-p.y));
  `,
  )
  const cube = new T.BoxGeometry()
  const parts = new Map(),
    dummy = new T.Object3D()
  function box(x, y, z, w, h, d, mat, solid = false) {
    if (!parts.has(mat)) parts.set(mat, { geometry: cube, mat, list: [] })
    dummy.position.set(x, y, z)
    dummy.scale.set(w, h, d)
    dummy.updateMatrix()
    parts.get(mat).list.push(dummy.matrix.clone())
    if (solid) body.slab(x, z, w, d, y - h / 2, y + h / 2)
    if (solid && y < 118 && y + h / 2 >= 119) {
      const density = side / 5400,
        a = (x + 2700) * density,
        b = (z + 3300) * density
      const rx = (w * density) / 2,
        rz = (d * density) / 2
      for (let j = Math.max(0, Math.floor(b - rz - 10)); j < Math.min(side, b + rz + 10); j++)
        for (let i = Math.max(0, Math.floor(a - rx - 10)); i < Math.min(side, a + rx + 10); i++) {
          const distance = Math.hypot(
            Math.max(0, Math.abs(i + 0.5 - a) - rx),
            Math.max(0, Math.abs(j + 0.5 - b) - rz),
          )
          const at = j * side + i
          ao[at] = Math.max(ao[at], 255 * Math.exp(-0.48 * distance))
        }
    }
  }
  yield
  // Shear the landings into the water. The body samples the same plane
  // as the concrete at every point along the incline, including the toe.
  for (const [x, a, b, start, end, w] of runs) {
    const z = (a + b) / 2,
      top = (start + end) / 2,
      d = a - b
    function sloped(cx, y, width, h, mat) {
      box(cx, y, z, width, h, d, mat)
      parts.get(mat).list.at(-1).elements[9] = start - end
      const slab = body.slab(cx, z, width, d, y - h / 2, y + h / 2, 0, 0.12)
      slab.grade = (start - end) / d
      slab.run = d
    }
    sloped(x, top - 9, w, 18, paving)
    if (w === 46) for (const side of [-1, 1]) sloped(x + side * 20.94, top + 1.67, 4.1, 3.34, curb)
    for (let j = 0; j < d; j += 128) {
      const y = start + ((end - start) * j) / d - 18
      box(x, (y - drop) / 2, a - j - 9, 15, drop + y, 16, plaster, true)
    }
  }
  box(0, 125, -600, 6700, 6, 6200, ceiling, true)
  box(0, -drop - 4, -640, 6500, 8, 6200, rubber)
  // All walls continue below the waterline. The partition finish is
  // intentionally plain except for a shadow reveal at the ceiling.
  function wall(x, z, w, d) {
    box(x, (120 - drop) / 2, z, w, drop + 120, d, plaster, true)
    box(x, 121, z, w - 0.12, 2, d - 0.12, reveal)
    box(x, 118.62, z, w + 0.3, 0.63, d + 0.3, metal)
  }
  function gate(x, z, exit) {
    const face = (a, y, b, w, h, d, mat, solid) =>
      exit ? box(x + b, y, z + a, d, h, w, mat, solid) : box(x + a, y, z - b, w, h, d, mat, solid)
    for (const s of [-1, 1]) {
      face(s * 95, (122 - drop) / 2, -8, 154, drop + 122, 16, plaster, true)
      face(s * 19.25, 50, 0.7, 2.5, 84, 1.4, metal)
      face(s * 19.52, 50, 1.5, 1.65, 84, 0.34, rubber)
      face(s * 96, 10, 0.1, 151, 5.5, 0.4, rubber)
    }
    face(0, 107, -8, 36, 30, 16, plaster, true)
    face(0, 93.4, 0.7, 41, 2.8, 1.4, metal)
    face(0, 94.2, 1.5, 41, 1.1, 0.34, rubber)
    face(0, 8.08, 1.8, 36, 0.16, 4, metal)
    face(0, 30, -14, 36, 124, 4, reveal, true)
  }
  yield
  gate(0, 120, false)
  gate(-151, -1965, true)
  const thread = surface(u, 'c=vec3(.28,.012,.004)*(.4+.5*light)*spread(p.xz);')
  const amber = surface(u, 'c=vec3(3.1,1.6,.61);')
  // The building stays open laterally behind the first screens. Farther
  // in, two staggered wings force the crossing into a deep S-shaped cut.
  wall(-131, 78, 6, 79)
  wall(127, 96, 6, 42)
  function fin(x, z, w, h, d = 5) {
    box(x, (h - drop) / 2, z, w, h + drop, d, plaster, true)
    box(x, h - 0.24, z, w + 0.1, 0.5, d + 0.16, rubber)
  }
  fin(-131, -29, 153, 87, 6)
  fin(202, -85, 176, 83)
  wall(-65, -41, 22, 17)
  // Paired thin, deep partitions are deliberately turned end-on.
  // The gaps vary in width so a swimmer can slalom back to the ramp.
  fin(-183, -172, 125, 100)
  wall(-114, -192, 4.2, 154)
  wall(98, -248, 4.7, 165)
  wall(-79, -287, 4.1, 115)
  wall(156, -338, 131, 4.6)
  wall(-124, -379, 4.6, 159)
  wall(137, -469, 4.8, 154)
  wall(-71, -501, 4.3, 121)
  wall(86, -549, 4.6, 101)
  fin(-164, -567, 150, 91)
  // Sight through two ranks of wired glass. The wall, including the
  // panes and the part below the waterline, remains solid to a swimmer.
  function glazed(lo, hi, x, z, n) {
    const w = n * 43,
      a = x - w / 2,
      b = x + w / 2
    wall((lo + a) / 2, z, a - lo, 14)
    wall((hi + b) / 2, z, hi - b, 14)
    box(x, 104, z, w, 36, 14, plaster, true)
    box(x, (10 - drop) / 2, z, w, drop + 10, 14, plaster, true)
    body.slab(x, z, w, 14, 10, 86)
  }
  yield
  glazed(-2450, 56, -21, -755, 3)
  glazed(-80, 2460, 29, -1118, 4)
  wall(255, -927, 12, 510)
  wall(-241, -1099, 11, 526)
  wall(190, -1275, 410, 13)
  wall(-129, -1436, 188, 11)
  wall(253, -1621, 14, 450)
  wall(-121, -1710, 12, 448)
  wall(121, -1810, 130, 11)
  wall(-13, -2092, 273, 8)
  wall(-165, -1772, 18, 354)
  yield
  // The thread is looped around the plaster at each change of direction.
  // A recessed strip at each turn lights only the next leg of the swim.
  for (const [x, z, sign, h, half] of [
    [-54.5, -29, 1, 87, 3],
    [56, -755, 1, 120, 7],
    [-80, -1118, -1, 120, 7],
    [-35, -1436, 1, 120, 5.5],
  ]) {
    yield
    // A single cord sags, catches on a bent pin and loops around the
    // exposed edge. Its two loose tails hang at different lengths.
    const Y = h - 10
    const pt = (dx, dy, dz) => new T.Vector3(x - sign * dx, Y + dy, z + dz)
    function yarn(points, r, count) {
      const curve = new T.CatmullRomCurve3(points)
      const cable = new T.Mesh(new T.TubeGeometry(curve, count, r, 7, false), thread)
      scene.add(cable)
    }
    const f = half + 0.4
    yarn(
      [
        pt(47, 3.1, f),
        pt(36, -0.21, f),
        pt(25, -2.4, f),
        pt(14, -2.1, f),
        pt(5, 0, f),
        pt(0.1, 0.54, f),
        pt(-0.45, 0.35, half),
        pt(-0.51, -0.18, 0),
        pt(-0.49, -0.06, -half),
        pt(0.12, 0.13, -f),
        pt(7, 0.61, -f),
        pt(17, -1.2, -f),
        pt(29, -2, -f),
        pt(41, -0.2, -f),
      ],
      0.255,
      65,
    )
    for (const a of [-1, 1]) {
      const u = a > 0 ? 5 : 7,
        L = a > 0 ? 48 : 26
      yarn(
        [
          pt(u, 0.39, a * f),
          pt(u + 3.3, 2.1, a * (f + 0.65)),
          pt(u + 4, -2.1, a * (f + 0.35)),
          pt(u, -0.51, a * (f + 0.95)),
          pt(u - 1.82, 1.1, a * (f + 0.48)),
          pt(u - 0.64, -2.4, a * (f + 0.95)),
          pt(u - 0.44, -8, a * (f + 0.82)),
          pt(u + 0.54, -L * 0.61, a * f),
          pt(u - 1, -L + 4, a * (f + 0.24)),
          pt(u + 0.28, -L, a * (f + 0.77)),
        ],
        0.238,
        61,
      )
      box(x - sign * u, Y + 0.41, z + a * f, 1.5, 0.71, 1.3, metal)
    }
  }
  yield
  // Borrowed light through fluted office glass. One desk on each bank
  // of the canal is lit. A red spool stands in the transom on the far side.
  const wired = surface(
    u,
    `
    float bank=step(-900.,p.z);
    float dir=2.*bank-1.;
    vec2 q=vec2(dir*p.x+(1.-bank)*24.,p.y-64.);
    vec2 aa=max(vec2(.015),fwidth(q));
    float roll=sin(11.17*q.x)*(1.-smoothstep(.13,.6,aa.x));
    float haze=texture2D(aggregate,uv*.012).r-.5;
    vec2 screen=q+vec2(1.6*roll+1.87*haze,grit.x*3.+haze*1.5)+vec2(1.4,.65)*v.xy;
    float rimLight=exp(-sq(.023*(screen.x-9.))-sq(.055*(screen.y-14.)));
    float cabinet=1.-smoothstep(-2.,2.,screen.x+11.);
    float bar=smoothstep(-12.,-9.,screen.x)*(1.-smoothstep(5.,8.,screen.x));
    float cloth=smoothstep(4.,7.,screen.x)*(1.-smoothstep(16.,20.,screen.x))*(1.-smoothstep(-11.,-8.,screen.y));
    if(bank<.5) {
      cloth=(1.-smoothstep(-6.,-2.,screen.y+screen.x*.22))*(1.-smoothstep(14.,18.,abs(screen.x-24.)));
      cabinet=1.-smoothstep(-2.,3.,screen.x+35.);
      rimLight*=.76;
    }
    float line=maskBox(vec2(screen.x-5.,screen.y-14.),vec2(24.,1.64),vec2(2.,1.8));
    float lamplight=(.19+.54*rimLight+.78*line)*(1.-.84*cabinet);
    vec2 border=abs(fract(q/vec2(43.,45.)+vec2(.16,.5))-.5);
    float edge=.66+.34*smoothstep(.005,.087,min(border.x,border.y));
    c=vec3(1.,.645,.316)*lamplight*1.56*(1.+.118*roll+.12*grit.x+haze*.24)*edge;
    c*=1.-.76*cloth;
    c+=vec3(.035,.044,.049)*(.5+.5*rim+.27*roll);
    vec2 grid=abs(fract(q*.87)-.5);
    c*=1.-.38*maskBox(grid,vec2(.024,.49),aa*.6)*(1.-smoothstep(.04,.44,aa.x));
    c+=vec3(.08,.064,.052)*smoothstep(.18,.95,r.y)*spread(p.xz);
  `,
  )
  const bronze = surface(
    u,
    `
    c=vec3(.16,.107,.048)*(.41+.58*light+.31*grit.r)+vec3(.14,.102,.061)*rim;
    c+=vec3(.094,.071,.047)*smoothstep(.2,.9,r.y)*spread(p.xz);
  `,
  )
  const glass = surface(
    u,
    `
    vec2 wire=vec2(p.x+p.y,p.x-p.y)*.37;
    vec2 aa=max(vec2(.003),fwidth(wire));
    vec2 dist=abs(fract(wire)-.5);
    vec2 crossbar=(1.-smoothstep(vec2(0.),aa+.018,dist))*min(vec2(1.),.029/aa);
    // A broad film along the pane instead of a second unoccluded
    // ceiling. Only the real lamps through the aperture remain sharp.
    float lamp=.27*spread(p.xz)*smoothstep(.08,.94,r.y);
    c=mix(vec3(.092,.063,.042),vec3(.44,.33,.21),rim)+.23*lamp*smoothstep(.08,.34,r.y);
    c*=.73+grit.b*.14-crossbar.x-crossbar.y;
  `,
    'min(.96,.16+.59*rim+.46*(crossbar.x+crossbar.y)+.23*lamp)',
  )
  glass.transparent = true
  glass.depthWrite = false
  function windowBank(x, z, face, dir, count) {
    const span = count * 43
    const local = (along, y, offset, w, h, d, m) =>
      box(x + dir * along, y, z + face * offset, w, h, d, m)
    local(0, 48, 0.48, span, 76, 0.45, glass)
    for (const s of [-1, 1]) local(s * (span / 2 - 1), 48, 1.4, 2.6, 77, 2.5, bronze)
    for (let i = 1; i < count; i++) local(-span / 2 + 43 * i, 24.5, 1.4, 1.31, 29, 2.61, bronze)
    local(0, 10, 1.2, span, 2, 3.1, bronze)
    for (const s of [-1, 1]) {
      local(0, 64 + 23.4 * s, 1.7, span + 4, 1.8, 2.8, bronze)
      local(s * (span / 2 + 1), 64, 1.71, 2, 46, 2.8, bronze)
    }
    local(0, 38, 3, span + 8, 2.2, 6, plaster)
    local(0, 36.68, 1.55, span + 5, 0.49, 3, bronze)
    for (let i = 1; i < count; i++) local(-span / 2 + 43 * i, 64, 2, 1.38, 46, 2.72, bronze)
    local(0, 78, 1.5, span, 0.91, 1.33, bronze)
    for (let i = 0; i < 7; i++) {
      local(0, 84 - i * 1.47, 2.9, span, 0.31, 1.56, metal)
      parts.get(metal).list.at(-1).elements[9] = face * -0.86
    }
    for (let i = 0; i < count; i++)
      local(43 * (i + 0.76 - count / 2), 79.92, 3, 0.22, 11.56, 0.12, thread)
  }
  windowBank(-21, -748, 1, 1, 3)
  windowBank(29, -1111, 1, -1, 4)
  windowBank(-179, -762, -1, 1, 2)
  // The final layer of the vista is a lit office behind fluted panes.
  box(55, 64, -1268, 120, 49, 2, reveal)
  box(55, 64, -1266.8, 116, 45, 0.6, wired)
  for (const x of [21, 60, 98]) box(x, 64, -1266, 1.7, 46, 3, bronze)
  box(55, 40, -1265, 125, 2.1, 8, plaster)
  for (const [x, z] of [
    [106, -750],
    [-153, -1118],
    [0, -1600],
    [-111, -1965],
  ]) {
    box(x, 119.7, z, 34, 3, 8, rubber)
    box(x, 117.82, z, 33, 0.86, 7, amber)
  }
  // A few lengths of recessed office glazing with partially shut blinds.
  function suite(x, z, side, count) {
    const length = count * 48 + 38
    wall(x, z, 30, length)
    const edge = x + side * 15
    const detail = (offset, y, along, depth, h, w, mat) =>
      box(edge + side * offset, y, z + along, depth, h, w, mat)
    detail(0.6, 70, 0, 1.2, 59, count * 48 + 3, reveal)
    detail(1.28, 70, 0, 0.19, 56, count * 48, blinds)
    for (let i = 0; i <= count; i++) detail(1.74, 70, 48 * (i - count / 2), 1.6, 57, 1.21, metal)
    for (const y of [41.28, 98.72]) detail(1.8, y, 0, 1.56, 1.25, count * 48 + 3, metal)
    detail(2.13, 39.71, 0, 4.25, 1.77, count * 48 + 6, plaster)
  }
  suite(388, -492, -1, 7)
  suite(-382, -1051, 1, 8)
  suite(104, -1593, -1, 6)
  suite(-665, 327, 1, 10)
  suite(273, -451, -1, 7)
  suite(-231, -349, 1, 8)
  // Inspection rungs and cable runs continue under the submerged
  // sills. The diminishing size and contrast establish scale as the
  // passage gives way to open water. Keep them on the wall itself.
  const enamel = surface(
    u,
    `
    float salt=texture2D(aggregate,uv*.017).x;
    c=vec3(.78,.34,.082)*(.28+.17*light+.13*salt)+.037*rim;
  `,
  )
  const pilot = surface(u, 'c=vec3(.13,.65,.61)*smoothstep(-480.,-225.,p.y);')
  // A scale reference at the unguarded edge. A dark plumb chain
  // attached under the concrete lip, with a tie of red thread at each
  // fathom, is gradually swallowed by the water column.
  for (const [side, z, y] of [
    [1, -196, -10],
    [-1, -504, -46],
    [1, -664, -65],
    [-1, -1436, -65],
  ]) {
    const x = side * 23.5
    box(side * 22, y - 9, z, 6, 4.5, 4.5, metal)
    box(side * 25.25, y - 9, z, 0.84, 2.1, 2.1, enamel)
    box(x, (y - 10 - drop) / 2, z, 0.93, y - 10 + drop, 0.93, rubber)
    body.slab(x, z, 1.5, 1.5, -drop, y - 10)
    for (let j = 0; j < 14; j++) {
      const band = y - 20 - j * 72
      box(x, band, z, 1.98, 4.25, 1.98, bronze)
      box(x, band - 0.67, z, 2.21, 1.77, 2.21, thread)
      box(x, band + 1.64, z, 2.08, 0.45, 2.08, pilot)
      box(x - side * 1.66, band - 2.1, z, 0.61, 3.33, 0.68, thread)
      parts.get(thread).list.at(-1).elements[4] = side * 1.61
    }
  }
  yield
  for (const [x, z, side] of [
    [32, -748, 1],
    [-69, -762, -1],
    [-59, -1111, 1],
    [119, -1125, -1],
    [27, -1268.5, 1],
    [-53, -1430.5, 1],
  ]) {
    const forward = (offset) => z + side * offset
    for (const hand of [-1, 1]) {
      box(x + hand * 8.5, (5 - drop) / 2, forward(3.7), 1.14, drop + 5, 1.14, metal)
      box(x + hand * 8.5, 3, forward(3.7), 1.31, 4.75, 1.31, enamel)
    }
    body.slab(x, forward(2.4), 18, 4.2, -drop, 5)
    for (let j = 0; j < 69; j++) {
      const y = -7 - j * 13
      box(x, y, forward(3.6), 16.3, 0.92, 1.12, j % 6 === 0 ? enamel : metal)
      if (j % 6 !== 0) continue
      for (const hand of [-1, 1])
        box(x + hand * 8.5, y - 0.32, forward(1.7), 1.85, 2.05, 3.41, rubber)
      box(x - 13, y - 1.4, forward(0.8), 4.2, 6, 1.7, rubber)
      box(x - 13, y, forward(1.69), 2.63, 0.73, 0.18, pilot)
    }
  }
  yield
  // Receding structural bays, leaving the middle conspicuously empty.
  for (const s of [-1, 1]) {
    for (let row = 0; row < 5; row++) {
      yield
      const x = s * (557 + row * 410)
      for (let k = -6; k <= 5; k++) {
        const z = k * 408 - 212
        if (!row && ((s === 1 && k === -2) || (s === -1 && k === 1))) continue
        if (row > 0 && (k + 2 * row + s) % 5 === 0) wall(x, z, 21, 298)
        else wall(x, z, 26, 26)
      }
    }
    for (let i = -1; i <= 1; i++) wall(360 * i, s === 1 ? 690 : -2450, 26, 26)
    wall(2482 * s, -612, 24, 4500)
  }
  wall(0, 1636, 4940, 24)
  wall(0, -2872, 4940, 24)
  yield
  roomMap.needsUpdate = true
  for (const { geometry, mat, list } of parts.values()) {
    const mesh = new T.InstancedMesh(geometry, mat, list.length)
    list.forEach((matrix, i) => mesh.setMatrixAt(i, matrix))
    scene.add(mesh)
  }
  const portals = [threshold(0, 8, 120, 0, -1), threshold(-151, 8, -1965, 1, 0)]
  let armed = true
  const world = {
    portals,
    scene,
    controls: {},
    zone: 'Floor 00',
    gallery: true,
    water: true,
    depth: 0.78,
    wading: 0,
    pulse: 0,
    submerged: false,
    swimming: false,
    preview(proxy, port, dt = 0) {
      u.t.value = clock += dt
      u.trip.value = trip += dt
      viewWater(null, 0)
    },
    enter(camera) {
      clock = 0
      trip = u.trip.value = 30
      armed = true
      camera.position.set(0, 69, 44)
      camera.rotation.set(-0.105, -0.062, 0, 'YXZ')
      world.update(camera, 0)
    },
    update(camera, dt) {
      const p = camera.position,
        travel = -p.z
      clock += dt
      trip += dt
      u.t.value = clock
      if (travel < 320 || travel > 1480) armed = true
      if (armed && travel > 525 && travel < 1200 && trip > 9) {
        trip = 0
        armed = false
      }
      u.trip.value = trip
      world.pulse = 0.42 * Math.exp(-trip * 2.2)
      body.update(camera, dt)
      viewWater(world, dt, camera)
      return through(p, portals[1])
    },
    ripple: viewWater.ripple,
  }
  body.bind(world)
  return world
}
