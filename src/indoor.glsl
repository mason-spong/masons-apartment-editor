// Runtime bounds prevent drivers from expanding the room visibility tests once per fixture.
uniform ivec4 fixtureCount;
uniform float evening,indirectReady,cacheOn;
uniform vec4 taskLight;
uniform vec3 taskDirection;
uniform sampler2D plaster;
uniform highp sampler3D occupancy;
uniform highp sampler3D transportMap,priorField,priorGrid;
uniform float fieldBlend;
const int bankIndex[CEILING_N]=int[CEILING_N](BANK_CHANNELS);
vec4 readField(vec3 uv,float slab){
  uv.z=.5*clamp(uv.z,.006,.994)+slab;
  vec4 current=texture(transportMap,uv);
  if(fieldBlend>=1.)return current;
  return mix(texture(priorField,uv),current,fieldBlend);
}
uniform vec4 skyLights[WINDOWS_N],downLights[CEILING_N],vanityLights[BARS_N],nearLights[LAMPS_N];
const vec3 scaleGrid=1./vec3(416.,108.,344.);
vec3 volumeUv(vec3 p){return (p+vec3(8.,4.,8.))*scaleGrid;}
uniform samplerCube depthLamp0, depthLamp1, depthLamp2;
uniform float shadowReady,lampBlend;
uniform int lampSwap;
uniform samplerCube priorLamp;
uniform vec3 globeCenters[4];
float penumbra(samplerCube mapLight, vec3 ray, float d, float size){
  float receiver=(d-.22-.006*d)/256.;
  float blocker=textureLod(mapLight,ray,4.).r;
  float width=clamp(256.*size*max(0.,receiver-blocker)/max(.001,blocker*d),5.2,40.);
  vec2 moments=textureLod(mapLight,ray,log2(width)).rg;
  float v=max(.000005,moments.y-moments.x*moments.x);
  float diff=max(receiver-moments.x,0.);
  return smoothstep(.18,.98,v/(v+diff*diff));
}
// Continuous spill around the actual openings. A closed leaf blocks the
// traced light paths. Neither flooring seams nor room labels block light.
float spill(float distanceIn,float offset,float width) {
  float opening=1.-smoothstep(width,width+16.,abs(offset));
  return smoothstep(mix(-8.,-50.,opening),mix(6.,2.,opening),distanceIn);
}
float sameRoom(vec3 src,vec3 p){
  if(src.z>171. && src.x>200.) {
    float south=spill(p.z-171.,p.x-219.,15.);
    if(src.x>340.)return south*spill(p.x-340.,p.z-219.,12.);
    float wardrobe=smoothstep(240.,254.,p.x)*(1.-smoothstep(342.,361.,p.x));
    return max(south,wardrobe*smoothstep(140.,170.,p.z))*
      spill(p.x-199.,p.z-174.,6.)*spill(340.-p.x,p.z-219.,12.);
  }
  if(src.x>246.)return spill(p.x-245.,p.z-118.,15.)*spill(141.-p.z,p.x-379.,12.);
  if(src.x>161.)return smoothstep(156.,168.,p.x)*(1.-smoothstep(238.,250.,p.x))*spill(99.-p.z,p.x-215.,12.);
  return mix(1.-smoothstep(155.,171.,p.x),1.-smoothstep(196.,220.,p.x),smoothstep(95.,122.,p.z));
}
float power2(float x){return x*x;}
float visibilityCone(highp sampler3D volume,vec3 start,vec3 N){
  float a=textureLod(volume,volumeUv(start+N*3.7),1.5).r;
  float b=textureLod(volume,volumeUv(start+N*7.5),2.45).r;
  float c=textureLod(volume,volumeUv(start+N*15.),3.5).r;
  return exp2(-1.18*a-1.08*b-.84*c);
}
// Area-light specular lobes for lacquered boards, screens, brass and stone.
float glint(vec3 ray,vec3 R,float r,float sourceRadius){
  float d=length(ray);
  float width=max(.015,r*r*.64+sourceRadius/(d+3.));
  float f=1.-max(0.,dot(ray,R)/max(.01,d));
  return 1./power2(1.+f/(width*width));
}
void roomLighting(inout vec3 radiance,vec3 albedo,float metal,float rough,vec3 p,vec3 n,vec3 V){
  float ready=indirectReady*cacheOn;
  float broad=visibilityCone(occupancy,p,n);
  if(fieldBlend<1.)broad=mix(visibilityCone(priorGrid,p,n),broad,fieldBlend);
  float ao=mix(1.,broad,ready);
  #ifdef PAINTED
    ao=mix(ao,1.,.39);
  #endif
  vec4 path=mix(vec4(1.),readField(volumeUv(p+n*5.4),0.),ready);
  float fres=pow(1.-clamp(dot(n,V),0.,1.),4.);
  vec3 gloss=mix(vec3(.055+.32*fres),albedo,metal)*(1.-.91*rough);
  vec3 R=reflect(-V,n);
  float sky=0.,shine=0.,spread=0.;
  for(int i=0;i<fixtureCount.x;i++){
    vec4 window=skyLights[i];
    vec3 ray=window.xyz-p;
    float d2=dot(ray,ray);
    if(d2>100000.)continue;
    float facing=max(0.,dot(n,ray)*inversesqrt(1.+d2));
    float fall=window.w*sameRoom(window.xyz,p)*4200.*(1.-smoothstep(60000.,100000.,d2))/(2100.+d2);
    sky+=fall*(.15+.85*facing);
    spread+=fall;
    shine+=fall*glint(ray,R,rough,23.*window.w);
  }
  vec3 daylight=mix(vec3(1.08,1.056,1.035),vec3(.012,.026,.084),evening);
  float aperture=sqrt(path.r);
  float diff=(.29+.71*aperture)*sky;
  float ambient=.052+.21*spread*(.48+.52*aperture);
  vec3 wash=daylight*(ambient+diff*1.32);
  vec3 spec=gloss*daylight*shine*4.6*aperture;
  float down=0.;
  vec4 bank=readField(volumeUv(p+n*4.),.5);
  for(int i=0;i<fixtureCount.y;i++){
    vec4 lamp=downLights[i];
    vec3 ray=lamp.xyz-p;
    float h=max(ray.y,0.),d2=dot(ray.xz,ray.xz);
    if(lamp.w==0. || d2>11664.)continue;
    float region=sameRoom(lamp.xyz,p);
    float openness=bank[bankIndex[i]];
    // Keep a soft return on occluded surfaces, but allow real rays
    // through the doorway, even beyond the footprint of the room.
    float activePower=lamp.w*mix(region,.28*region+.72*openness,ready);
    float falloff=max(0.,1.-d2/11664.);
    down+=activePower*falloff*falloff*(.16-.11*smoothstep(10.,74.,h));
    float width=18.+h*.81;
    float cone=max(0.,1.-d2/(width*width));
    float incident=max(0.,dot(n,ray)*inversesqrt(1.+dot(ray,ray)));
    down+=activePower*cone*cone*(.19+incident)/(1.+.00025*h*h);
    spec+=gloss*vec3(1.,.75,.46)*activePower*glint(ray,R,rough,3.)*.92;
  }
  wash+=down*vec3(1.04,.84,.63);
  for(int i=0;i<fixtureCount.w;i++){
    vec4 bar=vanityLights[i];
    vec3 ray=bar.xyz-p;
    ray.z-=clamp(ray.z,-14.,14.);
    float d2=dot(ray,ray);
    float k=max(0.,1.-d2/10900.);
    wash+=vec3(1.74,1.52,1.29)*bar.w*sameRoom(bar.xyz,p)*k*k*(.2+.8*max(0.,dot(n,ray)*inversesqrt(1.+d2)));
  }
  for(int i=0;i<fixtureCount.z;i++){
    vec4 light=nearLights[i];
    vec3 ray=light.xyz-p;
    float d2=dot(ray,ray);
    if(d2>44000.||light.w<.001)continue;
    float clear=path[i+1];
    float d=sqrt(d2);
    if(shadowReady>.5){
      vec3 r=n*.22-ray;
      float visible=i==0?penumbra(depthLamp0,r,d,4.5):i==1?penumbra(depthLamp1,r,d,7.):penumbra(depthLamp2,r,d,1.5);
      if(i==lampSwap)visible=mix(penumbra(priorLamp,r,d,i==0?4.5:i==1?7.:1.5),visible,lampBlend);
      clear=mix(clear,visible,.68);
    }
    float direct=clamp(dot(n,ray)*inversesqrt(1.+d2),0.,1.);
    float power=light.w*sameRoom(light.xyz,p)*(1.-smoothstep(155.,209.,d));
    vec3 tungsten=vec3(1.,.236,.045);
    if(i==1){
      // Four separate globes share a broad penumbra but have independent
      // solid angles, cosine terms and specular highlights.
      float total=0.,sparkle=0.;
      for(int j=0;j<4;j++){
        vec3 delta=globeCenters[j]-p;
        float ds=dot(delta,delta);
        float incident=max(0.,dot(n,delta)*inversesqrt(1.+ds));
        float s=.25*power/(260.+ds);
        total+=s*(.066+incident*(.07+.93*clear));
        sparkle+=s*glint(delta,R,rough,3.25);
      }
      wash+=tungsten*(total+power*.185/(d2+2800.))*vec3(1.,.87,.72);
      spec+=gloss*vec3(1.,.41,.125)*sparkle*(.26+.74*clear)*36.;
      continue;
    }
    float fall=power/(320.+d2);
    float angle=abs(ray.y)*inversesqrt(d2+1.);
    float shade=(i==0)?smoothstep(.51,.84,angle):1.;
    float lobe=direct*(.105+.895*shade)*(.07+.93*clear);
    wash+=tungsten*(fall*(.083+lobe)+power*.18/(d2+2800.))*vec3(1.,.85,.69);
    spec+=gloss*vec3(1.,.385,.11)*glint(ray,R,rough,4.)*fall*(.35+.65*clear)*24.;
  }
  // A baffled task light follows the worktop through its complete travel.
  // Limit the cone to the writing surface, with a soft return on the shade.
  if(taskLight.w>0.) {
    vec3 ray=taskLight.xyz-p;
    float d2=dot(ray,ray);
    float edge=1.-smoothstep(10.7,12.1,ray.y);
    float footprint=1.-smoothstep(290.,610.,d2);
    vec3 L=ray*inversesqrt(.01+d2);
    float cone=smoothstep(.61,.93,dot(-L,taskDirection));
    float power=taskLight.w*edge*footprint*345./(55.+d2);
    wash+=vec3(1.,.73,.44)*power*(.048+cone*max(0.,dot(n,L)));
    spec+=gloss*vec3(1.,.68,.35)*power*cone*glint(ray,R,rough,1.2);
  }
  // Warm floor return on downward-facing surfaces.
  wash+=vec3(.073,.04,.018)*clamp(.32-n.y,0.,1.)*(1.-.58*evening);
  // Velvet grazing response is distinct from the broad specular on wood.
  #ifdef USE_SHEEN
    wash+=fres*(wash+vec3(.085))*.55+evening*vec3(.025,.013,.01);
    spec+=vec3(.085,.073,.058)*fres*(.9-.56*evening);
  #endif
  radiance*=mix(ao,1.,.25);
  radiance+=(wash*albedo*(1.-metal)+spec)*ao;
}
#ifdef ROOM_GLOSS
uniform samplerCube roomCube,priorRoom;
uniform float probeBlend;
uniform float probeReady;
vec3 localReflection(vec3 p,vec3 n,vec3 V,float r,float metal){
  if(probeReady<=0.)return vec3(0.);
  #ifdef STONE
    // The bar straddles the edge of the living-room reflection volume.
    // Fade the view into the opening over the whole depth of the slab.
    float edge=smoothstep(75.,136.,p.z)*smoothstep(0.,36.,p.x)*(1.-smoothstep(112.,160.,p.x));
    p.z=max(p.z,119.1);
  #else
  vec2 dist=min(p.xz-vec2(30.,119.),vec2(198.,328.)-p.xz);
  float edge=smoothstep(0.,9.,min(dist.x,dist.y));
  #endif
  if(edge<=0.)return vec3(0.);
  vec3 R=reflect(-V,n);
  vec3 plane=mix(vec3(30.,0.,119.),vec3(198.,98.5,328.),step(vec3(0.),R));
  vec3 t=(plane-p)/(R+vec3(.00001));
  vec3 ray=p+min(t.x,min(t.y,t.z))*R-vec3(113.,56.,229.);
  float f=pow(1.-clamp(dot(n,V),0.,1.),4.);
  // Brushed metals keep a broad image of the room in shadow. Varnished
  // surfaces primarily pick it up at glancing angles.
  float weight=.045+.33*f+.29*metal*metal;
  float level=clamp(r*10.-.42,1.,6.);
  #ifdef GROUND_CONTACT
    level=clamp(r*11.-1.1,1.4,5.);
    weight*=1.15;
  #endif
  vec3 reflection=textureLod(roomCube,ray,level).rgb;
  if(probeBlend<1.)reflection=mix(textureLod(priorRoom,ray,level).rgb,reflection,probeBlend);
  return reflection*weight*probeReady*edge;
}
#endif

// Analytic contact for the 1.37-inch feet under the low sofa. These fall
// below a transport voxel. Evaluate on the rug and hard floor independently.
#ifdef GROUND_CONTACT
uniform mat4 sofaLocal;
uniform float sofaWeight;
float sofaContact(vec3 p){
  vec3 q=(sofaLocal*vec4(p,1.)).xyz;
  if(sofaWeight<.5||abs(q.y)>8.||abs(q.x)>63.||abs(q.z)>38.)return 1.;
  vec2 box=abs(q.xz)-vec2(48.8,19.9);
  float dist=length(max(box,0.))+min(0.,max(box.x,box.y));
  float body=1.-smoothstep(-4.,4.6,dist);
  vec2 offset=vec2(q.x-29.*clamp(round(q.x/29.),-1.,1.),q.z-3.);
  float foot=length(abs(offset)-vec2(12.5,15.));
  float lift=max(0.,-q.y);
  return (1.-.73*body*exp(-lift*.47))*(1.-.94*(1.-smoothstep(.62,3.1,foot))*exp(-lift*1.6));
}
#endif
