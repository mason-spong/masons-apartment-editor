// The witness is one swimming surface, including its lenses. The head
// actually turns towards the swimmer. The eyes track a little ahead of it.
import * as T from 'three'
import { anatomy, tail, vertebrae } from './abyssAnatomy.js'
import { spine } from './sharkSpine.js'
import { wakeShader } from './abyssWake.js'
import { attenuation } from './liminalWater.js'

const vertexShader = /*glsl*/ `
invariant gl_Position;
uniform mat4 backbone[${vertebrae}];
uniform vec3 attending, steering;
uniform float breath,scull;
uniform float cycle,effort,opening,time,immersion;
attribute vec4 tissue;
attribute vec2 attachment;
attribute float jawWeight;
varying vec3 world,normalWS,rest,cornea;
varying vec4 kind;
varying vec2 root;
void main(){
  float part=tissue.x;
  root=attachment;
  vec3 q=position,n=normal;
  float shade=1.;
  cornea=vec3(0.);
  if(part<.5){
    shade=tissue.y;
    // Each lamella opens just after the mouth draws water. The pulse
    // travels aft across all five slits, with the lower edges lagging.
    if(tissue.w>0.){
      float pulse=.5-.5*cos(breath-.84+.011*(q.z+63.)+.006*q.y+.055*sign(q.x));
      float flush=smoothstep(.14,.98,pulse);
      float spread=tissue.w*(.22+flush*(1.93+.64*effort));
      q.x+=sign(q.x)*spread;
      q.z+=.29*spread;
      shade*=1.-.14*flush*tissue.w;
    }
  }else if(part<2.5){
    // Rotate whole hydrofoils about their bases. Fins on the inside
    // of a bank depress first. Tip flex lags the changing load.
    float u=tissue.y, chord=tissue.w, side=sign(q.x);
    float pelvic=step(1.5,part);
    float hinge=smoothstep(0.,.24,u)*attachment.x;
    float lift=clamp(.36+.14*effort-.36*side*steering.x-.15*steering.y
                  +.032*sin(.71*cycle-.74*u+side*.4)-.078*steering.z,.21,.69);
    // The inside foil opens as the shoulder rolls. The outside one
    // sweeps back. Retain a fixed root and feather the loaded tip.
    float load=side*scull*(1.-pelvic);
    float sweep=side*hinge*load*.195;
    mat2 fan=mat2(cos(sweep),sin(sweep),-sin(sweep),cos(sweep));
    vec2 jointXZ=vec2(side*61.,-168.);
    q.xz=fan*(q.xz-jointXZ)+jointXZ;
    n.xz=fan*n.xz;
    lift+=.115*load;
    float dihedral=-side*hinge*mix(lift,.061,pelvic);
    vec2 pivot=vec2(side*mix(61.,33.,pelvic),mix(-40.,-45.,pelvic));
    mat2 tilt=mat2(cos(dihedral),sin(dihedral),-sin(dihedral),cos(dihedral));
    q.xy=tilt*(q.xy-pivot)+pivot;
    n.xy=tilt*n.xy;
    float flex=1.-.68*steering.z;
    float rake=hinge*(.2*steering.y+.043*flex*sin(cycle-1.8*u))*(1.-pelvic);
    q.y+=(chord-.4)*65.*rake+attachment.x*u*u*flex*(4.+6.*effort)*sin(cycle-1.9*u);
    n.yz=mat2(cos(rake),-sin(rake),sin(rake),cos(rake))*n.yz;
  }else if(part<3.5){
    vec3 eye=vec3(60.5*tissue.y,3.,0.);
    // Lateral eyes rotate within their sockets. The exposed eye follows
    // the swimmer farther, the one across the snout stays near neutral.
    vec3 optical=vec3(.96*tissue.y,0.,.28);
    vec3 sight=(attending-eye)/max(1.,length(attending-eye));
    float angle=dot(optical,sight);
    vec3 axis=normalize(optical+(.18+.31*smoothstep(-.62,.24,angle))*(sight-optical*angle));
    vec3 right=normalize(cross(vec3(0.,1.,0.),axis));
    n=normalize(q-eye);
    cornea=vec3(dot(n,right),dot(n,cross(axis,right)),dot(n,axis));
  }else if(part>5.5){shade=tissue.y;}
  // Separate lower lip, gum, tooth roots and soft palate move as the
  // gills ventilate. A shallow opening, with no bite or lunge.
  if(jawWeight>0.){
    float gape=jawWeight*opening;
    mat2 hinge=mat2(cos(gape),sin(gape),-sin(gape),cos(gape));
    q.yz=hinge*(q.yz+vec2(39.,33.))-vec2(39.,33.);
    n.yz=hinge*n.yz;
  }
  rest=position;
  // Anchor splayed fins at their root and keep the crescent tail together.
  float joint=-q.z;
  if(part>.5 && part<2.5)joint=mix(joint,part<1.5?168.:534.,attachment.x*smoothstep(.03,.97,tissue.y));
  if(part>4.5 && part<5.5 && abs(tissue.z)<.25) joint=mix(joint,803.,smoothstep(753.,923.,joint));
  float index=clamp(joint/${tail}.0,0.,1.)*${vertebrae - 1}.0;
  int i=min(int(index),${vertebrae - 2});
  float f=index-float(i);
  mat4 a=backbone[i],b=backbone[i+1];
  vec4 deformed=mix(a*vec4(q,1.),b*vec4(q,1.),f);
  world=(modelMatrix*deformed).xyz;
  // Small ray bend at the moving water-air interface. The wave phases
  // match the physical tide. Reflection and underwater views stay intact.
  if(immersion>=0. && cameraPosition.y> -12. && world.y< -12.){
    vec3 ray=world-cameraPosition;
    vec2 q=cameraPosition.xz+ray.xz*(-12.-cameraPosition.y)/ray.y;
    float a=cos(dot(q,vec2(.012,.023))-time*.83);
    float b=cos(dot(q,vec2(-.028,.001))-time*1.17);
    float ripple=sin(dot(q,vec2(-.116,.138))+time*2.1);
    float weight=smoothstep(0.,28.,cameraPosition.y+12.)*smoothstep(0.,88.,-12.-world.y);
    world.xz+=weight*vec2(1.16*a-1.78*b+ripple*.88,1.65*a+.81*ripple);
    world.y+=weight*(.42*ripple+.7*b);
  }
  normalWS=normalize(mat3(modelMatrix)*mix(mat3(a)*n,mat3(b)*n,f));
  kind=vec4(part,shade,tissue.w,tissue.z);
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}`

// A skin pixel must eventually yield to the actual view behind it. Fog
// colour alone can't match shafts, the vault, or a window seen from below.
// Evaluate the same optical path for depth and colour, including wet fins.
const transmission = /* glsl */ `
float coverage(vec3 p){
  float wet=-12.-p.y;
  // Both auxiliary views sample air only. A submerged body must not
  // appear twice in the wide-angle refraction image, even at the surface.
  if(immersion<0.)return step(wet,0.);
  float eye=mix(-12.-cameraPosition.y,eyeDepth,smoothstep(-4.,-1.,eyeDepth));
  float lengthWet=distance(p,cameraPosition);
  if(eye<=0.)lengthWet*=max(wet,0.)/max(.001,wet-eye);
  else if(wet<0.)lengthWet*=eye/(eye-wet);
  // Let the near field keep its lighting. The extra veil on a downward
  // ray accounts for incident light lost on the way to a diving flank.
  float down=max(0.,wet-max(0.,eye));
  float path=lengthWet+.29*down;
  float veil=smoothstep(234.,646.,path);
  return (1.-veil)*(1.-.56*veil);
}
`

const fragmentShader =
  wakeShader +
  attenuation +
  transmission +
  /*glsl*/ `
uniform sampler2D grain;
uniform float time,opening;
varying vec3 world,normalWS,rest,cornea; varying vec4 kind;
varying vec2 root;
float sq(float x){return x*x;}
float sat(float x){return clamp(x,0.,1.);}
// Near-black eye under a hood of skin. The iris follows the swimmer.
// A broad strip of reflected water rolls over it without a point glint.
vec3 lens(vec3 axis, vec3 n,vec3 v){
  float r=length(axis.xy);
  float iris=smoothstep(.46,.63,r)*(1.-smoothstep(.77,.96,r))*smoothstep(.05,.5,axis.z);
  float roof=smoothstep(-.5,.8,n.y);
  float sheen=exp(-sq((reflect(-v,n).y-.54)*2.7))*(1.-.83*roof);
  float rim=pow(1.-sat(dot(n,v)),3.);
  return vec3(.00024,.00056,.00071)+vec3(.012,.024,.025)*(.73*iris+.32*sheen+.56*rim);
}
void main(){
  float alpha=coverage(world);
  if(alpha<=0.)discard;
  vec3 delta=cameraPosition-world;
  float d=length(delta);
  vec3 v=delta/max(.01,d),n=normalize(normalWS);
  if(dot(n,v)<0.)n=-n;
  float part=kind.x;
  float snout=smoothstep(-20.,86.,rest.z);
  vec2 uv=vec2(rest.z-.23*rest.y+.04*rest.x,rest.y+.68*rest.x);
  vec2 front=vec2(rest.x+.17*rest.z,rest.y-.26*rest.z);
  vec3 patchy=texture2D(grain,uv*.00019).rgb;
  vec3 mid=texture2D(grain,uv*.00094+patchy.xy*.007).rgb;
  vec3 micro=texture2D(grain,uv*.0041+.007*mid.xy).rgb;
  vec3 pores=texture2D(grain,front*.0053+.0015*mid.xy).rgb;
  micro=mix(micro,pores,snout);
  mid=mix(mid,texture2D(grain,front*.0013).rgb,snout);
  float grit=.38*(patchy.b-.5)+.34*(mid.g-.5)+.18*(micro.g-.5);
  float belly=1.-smoothstep(-.28,-.13,kind.w+grit+.07*sin(rest.z*.04));
  if(part>.5){
    float skin=1.-smoothstep(-.28,-.13,root.y+grit+.07*sin(rest.z*.04));
    float underside=part<2.5?.52*smoothstep(.0,.7,-kind.w):0.;
    belly=mix(skin,underside,root.x);
  }
  float freckle=smoothstep(.599,.794,.25*patchy.b+.24*mid.r+.51*micro.g);
  vec3 colour=mix(vec3(.011,.022,.031),vec3(.043,.071,.083),patchy.r);
  colour=mix(colour,vec3(.45,.49,.45),belly);
  colour*=.57+.48*mid.g+.33*micro.r;
  colour=mix(colour,vec3(.31,.38,.37),.54*freckle);
  // Old diagonal scoring through the countershading, registered to the hide.
  float scratch=rest.y+.59*abs(rest.x)-.35*rest.z+grit*5.+2.*sin(rest.z*.091);
  float groove=abs(fract(scratch*.012)-.5);
  float scar=(1.-smoothstep(.001,.009+fwidth(groove),groove))*smoothstep(.26,.67,patchy.g);
  // Silver seams, pores and oxidized flecks along the hide. The fine
  // pattern follows the vertebrae while the caustic net moves over it.
  float bloom=smoothstep(.56,.75,.52*patchy.r+.32*mid.g+.16*micro.r);
  float latitude=part>.5?mix(root.y,kind.w,root.x):kind.w;
  float belt=exp(-sq((latitude+.19)*2.5));
  colour+=vec3(.126,.144,.143)*bloom*belt*(.2+.8*micro.g);
  colour+=vec3(.34,.41,.4)*freckle*freckle;
  colour*=.68+.56*micro.g;
  colour+=vec3(.26,.29,.27)*scar;
  if(part>4.5&&part<5.5)colour*=mix(1.,.59,root.x);
  float rim=pow(1.-sat(dot(n,v)),3.);
  vec3 l=normalize(vec3(.3,1.,-.4));
  float bright=sat(dot(n,l));
  float wave=.53*sin(dot(world,vec3(.065,.041,.014))+1.36*patchy.y+time*.63)
            +.41*cos(dot(world,vec3(-.02,.08,.095))+time*.7)
            +.27*cos(dot(world,vec3(.082,-.014,-.079))-time*.64);
  float crease=wave+.18*(mid.r-.5);
  float width=max(.058,fwidth(crease)*.68);
  float caustic=exp(-sq(crease/width))*(.058/width)*bright*(.58+.41*micro.g);
  // The exposed part of the dorsal receives the room lights directly.
  // Strong underwater caustics on skin in air looked like a painted stripe.
  float airSkin=smoothstep(-25.,-7.,world.y);
  caustic*=1.-.955*airSkin;
  vec3 halfway=normalize(l+v);
  float spec=pow(sat(dot(n,halfway)),66.);
  vec3 sky=vec3(.23,.35,.4);
  vec3 outColor=colour*(.22+.76*bright+caustic*1.85)*kind.y;
  outColor+=sky*(.12+.73*bright)*rim*(1.-.64*airSkin)+vec3(.56,.78,.82)*spec*(.18+.28*micro.g);
  outColor+=vec3(.46,.63,.65)*caustic*.62;
  float lip=0.;
  if((part>.5 && part<2.5)||abs(part-5.)<.5){
    lip=exp(-max(0.,kind.z)*79.)+.2*exp(-max(0.,1.-kind.z)*92.);
    lip*=root.x*smoothstep(41.,137.,max(abs(rest.x),abs(rest.y)))*(.3+.88*mid.g);
    outColor+=lip*vec3(.27,.39,.41);
  }
  float orbit=length(vec3(abs(rest.x)-60.5,rest.y-3.,rest.z));
  outColor*=.13+.87*smoothstep(9.,23.,orbit);
  if(abs(part-6.)<.5)outColor=vec3(.002,.001,.001);
  if(abs(part-7.)<.5)outColor=vec3(.13,.054,.046)*(.21+.68*bright+.17*mid.g)*(.23+.88*kind.y);
  if(abs(part-8.)<.5)outColor=vec3(.68,.615,.47)*(.14+.52*bright+.18*mid.r)*(.16+.9*kind.y);
  if(part>8.5)outColor*=.086;
  float optical=0.;
  if(abs(part-3.)<.5){outColor=lens(normalize(cornea),n,v);optical=1.;}
  float depth=clamp(-.0037*(world.y+12.),0.,1.);
  outColor*=mix(1.,1.-.63*depth,1.-optical);
  vec3 fog=vec3(.012,.036,.046);
  float haze=1.-exp(-pow(d*.00059,1.53));
  vec3 dimmed=attenuate(world,mix(outColor,fog,haze),-12.,1.68,time);
  // Preserve the dark pupil against the submerged haze at close range.
  if(optical>.5 && immersion>=0.){
    float gain=exp(-sq(d*.00288))*(1.-smoothstep(380.,570.,d));
    dimmed=mix(dimmed,outColor,gain*.86);
  }
  if(optical<.5 && immersion>=0. && part<8.5){
    // Residual light on the skin after the last reflected light is gone.
    float wet=smoothstep(0.,34.,-12.-world.y);
    // Above the water, residual caustic flicker and veiling highlights
    // follow the moving point where this ray intersects the film.
    if(eyeDepth<0.){
      vec2 surface=world.xz+v.xz*max(0.,-12.-world.y)/max(v.y,.01);
      float glow=sin(dot(surface,vec2(.051,.119))-.87*time)
        +.58*cos(dot(surface,vec2(.13,.021))+1.31*time);
      float shine=exp(-sq((glow-.66)*6.));
      dimmed+=vec3(.019,.052,.049)*wet*shine*(1.-smoothstep(220.,435.,d));
    }
    // Water breaks over the advancing shoulder, sheeting back across
    // the ridges and shedding in flecks at the waterline.
    if(eyeDepth<0. && world.y>-26.){
      vec2 drift=vec2(rest.x+.19*rest.y,rest.z+time*68.);
      vec3 runnel=texture2D(grain,drift*vec2(.008,.0019)+mid.xy*.011).rgb;
      vec4 cut=breakersAt(world.xz);
      float height=world.y+12.-cut.w-2.5*sin(time*3.1+world.x*.087+world.z*.04);
      float surge=smoothstep(.34,.68,runnel.r*.7+micro.g*.3);
      float foam=exp(-sq((height-1.-3.*surge)*.17))*surge*smoothstep(.01,.44,cut.z);
      float sheet=exp(-sq((height-21.)*.029))*smoothstep(.53,.79,runnel.b);
      dimmed+=smoothstep(-26.,-12.,world.y)*vec3(.19,.34,.36)*(foam*.37+sheet*.056);
    }
    // Long, uneven strips of overhead fluorescents grazing the wet dorsal.
    if(abs(part-5.)<.5 && world.y> -12.){
      float line=pow(1.-sat(dot(v,n)),4.)*.65+lip;
      float strip=smoothstep(.34,.82,patchy.g+.3*mid.b);
      float pearl=.26+.74*strip;
      dimmed+=vec3(.34,.49,.54)*root.x*(line*pearl*.78+.009*micro.b)*smoothstep(-12.,39.,world.y);
    }
    // Side light down the submerged leading edge keeps a cutting fin
    // visually connected to the body through the reflective layer.
    if(abs(part-5.)<.5 && rest.y>46.){
      float lit=wet*exp(-max(0.,-world.y-27.)*.012)*(1.-smoothstep(280.,680.,d));
      float leading=(1.-smoothstep(.015,.24,kind.z))*smoothstep(.5,1.,kind.w);
      float edgeGlow=.11+.22*rim+.41*lip+.24*caustic;
      if(eyeDepth<0.)edgeGlow+=.58*leading+.074;
      dimmed+=vec3(.064,.13,.147)*root.x*lit*edgeGlow*(.33+mid.g*.63);
    }
    float filigree=exp(-sq((max(0.,d-186.))*.00252));
    float gain=.45*wet*filigree*(1.-smoothstep(520.,705.,d));
    if(part>5.5 && part<7.5)gain*=.015;
    // A shaft from the high apertures rakes the flank, then expires
    // behind the illuminated near field. Keep the abyss black below.
    float wash=exp(-max(0.,-world.y-45.)*.0056);
    float scatter=smoothstep(115.,390.,d)*(1.-smoothstep(455.,786.,d))*wash*wet;
    float streak=.51+.29*sin(world.x*.021+.014*world.y+.023*world.z+.31*time);
    float beam=(.37+.62*bright+.45*rim)*streak*scatter*kind.y;
    if(part<5.5)dimmed+=beam*(.86*outColor+vec3(.009,.023,.027)*(.5+bright));
    // This narrow glancing edge traces the receding armature at a bank.
    float rimlight=(.08+.40*bright)*pow(1.-sat(dot(n,v)),2.)+.28*lip;
    float tailRim=smoothstep(150.,485.,-rest.z)*(.06*bright+.21*rim);
    dimmed+=gain*vec3(.24,.43,.47)*(rimlight+tailRim);
    // Light refracted through the pool roof. The slots are stationary in
    // the room, so the jaw, gill folds and shoulder move through the light.
    vec2 ceiling=world.xz-world.y*vec2(.19,-.29);
    float box=sin(ceiling.x*.011+ceiling.y*.017+.58*sin(ceiling.x*.009)+.11*time);
    float slot=.16+.84*smoothstep(-.44,.8,box);
    float tooth=sin(dot(ceiling,vec2(-.065,.051))+.64*sin(ceiling.y*.034+time*.26));
    float beamlet=slot*(.87+.13*tooth);
    float rake=pow(sat(dot(n,normalize(vec3(-.64,.73,-.47)))),1.4);
    float archLight=exp(-max(0.,-world.y-42.)*.0041);
    float silver=.47*bright+.35*rake+.75*caustic;
    float veil=(1.-smoothstep(330.,760.,d))*wet;
    if(part<5.5){
      float shine=(.41+.59*mid.r)*kind.y;
      dimmed+=vec3(.024,.065,.078)*veil*archLight*beamlet*silver*shine;
      dimmed+=vec3(.018,.046,.057)*wet*exp(-sq((d-354.)/197.))*archLight
         *(.07+.65*rim+.33*bright)*kind.y*(.48+.52*bloom);
      // Limbs crossing the white flank receive a trace of reflected light.
      dimmed+=vec3(.018,.032,.031)*gain*belly*kind.y*(.26+.74*beamlet);
      float jawline=smoothstep(-49.,-12.,rest.z)*(1.-smoothstep(-18.,-13.,rest.y));
      if(part<.5)dimmed*=mix(1.,.51+.49*smoothstep(.3,.98,kind.y),jawline);
    }
    dimmed+=gain*vec3(.045,.134,.147)*bright*kind.y*(.43+caustic*2.)*smoothstep(264.,477.,d);
    dimmed+=gain*(outColor*vec3(.35,.75,.69)+vec3(.006,.024,.024)*(.3+bright));
    // A grazing wash on the bony orbit leaves the moving pupil black.
    // Narrow on the brow, broken up by the same denticles as the cheek.
    if(part<.5 && orbit<48.){
      float orbitLight=exp(-sq((orbit-16.)*.104))*(.34+.66*smoothstep(-8.,14.,rest.y));
      float socket=orbitLight*(.52+.48*mid.r)*(.43+.57*sat(n.y+.38));
      // Looking through the film, a broader strip catches on the upper
      // orbital fold. Preserve the black lens and let the fold break up
      // in profile rather than drawing a circle around the moving pupil.
      float air=1.-smoothstep(-6.,16.,eyeDepth);
      float ridge=exp(-sq((orbit-10.)*.18))*(.21+.79*smoothstep(-4.,10.,rest.y+.23*rest.z));
      float sheen=(socket+air*ridge*(.48+.52*micro.r))*(1.+.48*air);
      dimmed+=vec3(.016,.032,.035)*sheen*wet*(1.-smoothstep(255.,490.,d));
    }
    dimmed*=mix(1.,.66,wet*(1.-smoothstep(-45.,-12.,eyeDepth)));
  }
  gl_FragColor=vec4(dimmed,alpha);
  #include <colorspace_fragment>
}`

const vec = () => new T.Vector3()
export function* animal(scene, architecture, random) {
  const geometry = yield* anatomy()
  const backbone = Array.from({ length: vertebrae }, () => new T.Matrix4())
  const uniforms = {
    ...architecture.uniforms,
    backbone: { value: backbone },
    attending: { value: vec() },
    effort: { value: 0.4 },
    cycle: { value: 0 },
    opening: { value: 0 },
    breath: { value: 0 },
    steering: { value: vec() },
    scull: { value: 0 },
  }
  const mesh = new T.Mesh(
    geometry,
    new T.ShaderMaterial({
      side: T.DoubleSide,
      uniforms,
      vertexShader,
      fragmentShader,
      transparent: true,
      forceSinglePass: true,
      depthWrite: false,
      depthFunc: T.EqualDepth,
    }),
  )
  // Resolve self-occlusion once, before blending into the opaque room.
  // Without this pass the far eye, teeth and opposite fin show through
  // the near skin. Both passes precede the water film and share one rig.
  const shell = new T.Mesh(
    geometry,
    new T.ShaderMaterial({
      uniforms,
      vertexShader,
      fragmentShader: /* glsl */ `
        uniform float immersion,eyeDepth;
        varying vec3 world;
        ${transmission}
        void main(){
          if(coverage(world)<=0.)discard;
          gl_FragColor=vec4(0.);
        }`,
      side: T.DoubleSide,
      transparent: true,
      forceSinglePass: true,
      colorWrite: false,
    }),
  )
  shell.frustumCulled = false
  shell.renderOrder = -2
  mesh.renderOrder = -1
  mesh.add(shell)
  mesh.name = 'The witness'
  mesh.frustumCulled = false
  scene.add(mesh)
  mesh.visible = false
  return spine(mesh, uniforms)
}
