// Cloth UV islands identify the woven edges and the pinned end of the
// hanging linen. Preserve the clip positions as a draft travels along it.
export const wetMotion = /* glsl */ `
        if(kind.x==0. && kind.y==4. && face.x>=200.) {
          bool coat=face.x>=300.;
          float bend=coat?clamp((-face.y-19.)/40.,0.,1.):clamp(1.-face.y/89.,0.,1.);
          float phase=clock*.84+wp.z*.042+wp.x*.031+wp.y*.033;
          float drift=sin(phase)+.33*sin(2.13*phase+wp.z*.051);
          wp.x+=1.84*bend*bend*drift;
          if(!coat) {
            // Every bolt hangs from the same five pins. Different strains
            // leave diagonal wrinkles radiating from the clips.
            float strain=sin(m[3].x*.37+m[3].z*.081);
            float fold=(face.x-200.)*.364+bend*3.7*strain;
            float slack=clamp(bend*6.,0.,1.);
            wp.x+=strain*slack*(.61*sin(fold)+.28*cos(fold*1.72));
            wp.y+=strain*bend*bend*(1.5*sin(.31*fold)+.36*sin(2.*fold));
            nrm.z+=.19*nrm.x*strain*slack*cos(fold);
          }
          nrm=normalize(nrm-vec3(0.,.065,.08)*nrm.x*bend*bend*cos(phase));
        }
        if(kind.x==0. && kind.y==3. && face.x>=400.) {
          wp.z+=.88*clamp(1.-face.y,0.,1.)*sin(clock*1.21+wp.x*.023);
        }
`

// Project the actual steel transoms and clerestory lights on the tiles.
// Integrate each broad sunbeam analytically along the visible ray: there is
// no screen-aligned glow plane, so the reflection obeys the same aperture.
export const wetDetails = /* glsl */ `
float caustic(vec2 p,float t);
vec3 bathWindow(vec3 p) {
  return vec3(p.z-.29*(p.x+344.), p.y+1.154*(p.x+344.)-202., p.x+344.);
}
float bathRay(vec3 e,vec3 inv,vec3 bounds) {
  vec3 a=(-vec3(bounds.xy,0.)-e)*inv;
  vec3 b=(bounds-e)*inv;
  vec3 lo=min(a,b),hi=max(a,b);
  return max(0.,min(1.,min(min(hi.x,hi.y),hi.z))-max(0.,max(max(lo.x,lo.y),lo.z)));
}
float bathSheet(vec3 p,vec3 V) {
  vec3 e=bathWindow(vec3(cameraPosition.x-720.,cameraPosition.y,cameraPosition.z+2160.));
  vec3 q=bathWindow(p);
  vec3 inv=1./(q-e+vec3(.00001));
  const vec3 bounds=vec3(86.,36.,525.);
  float a=bathRay(e,inv,bounds)+bathRay(e+vec3(208.,0.,0.),inv,bounds)+bathRay(e-vec3(208.,0.,0.),inv,bounds);
  // The scene ray crosses the centre plane of the airborne shaft.
  // Use the transom spacing at that plane to split it into dusty streaks.
  vec3 m=mix(e,q,clamp(-e.y*inv.y,0.,1.));
  m.x-=208.*clamp(round(m.x/208.),-1.,1.);
  float bar=abs(fract(m.x/29.3333+.5)-.5);
  float split=.52+.48*smoothstep(.009,.19,bar);
  float distanceInside=a*length(cameraPosition-vec3(p.x+720.,p.y,p.z-2160.));
  return min(.8,distanceInside*.0072)*split;
}
float bathGrid(vec2 local, vec2 divisions,float blur) {
  vec2 uv=abs(fract(local/divisions+.5)-.5)*divisions;
  float mask=1.-smoothstep(.82,.92+blur,min(uv.x,uv.y));
  return 1.-.95*mask/(1.+.41*blur);
}
// A single reflected field wraps from the soffit onto the piers.
float galleryWave(vec2 loc,float t){
  vec2 d=loc*vec2(.049,.039);
  d+=.45*texture2D(grain,d*.0012+t*.00052).rg+.31*sin(d.yx*1.7+t*.4);
  float gate=.16+.84*smoothstep(-.37,.51,sin(d.x*.48+d.y*.16)+.5*sin(d.y*.45+t*.12));
  return caustic(d,t*.35)*gate;
}
float bathGrain(vec2 uv) {
  return texture2D(grain,uv).g;
}
// Reflect the actual flume windows. The cool east lights skip a bay.
// Angular spread grows with optical distance across the pool.
vec3 flumeReflection(vec3 p,vec3 r,float rough) {
  bool east=r.x>0.;
  float travel=(345.-sign(r.x)*p.x)/max(.06,abs(r.x));
  vec2 hit=p.zy+r.zy*travel;
  float center=east?208.:208.*min(1.,round(abs(hit.x)/208.));
  hit=vec2(abs(hit.x)-center,hit.y-(east?216.:202.));
  vec2 halfSize=vec2(88.,east?31.5:37.5);
  float blur=1.+travel*rough;
  vec2 pane=1.-smoothstep(halfSize-blur,halfSize+blur,abs(hit));
  float bars=bathGrid(hit+halfSize,vec2(29.333,east?31.5:25.),min(5.,blur*.16));
  vec3 light=east?vec3(.43,.58,.68):vec3(1.,.84,.67);
  float wash=east?0.:smoothstep(-190.,-110.,hit.y)*(1.-smoothstep(-80.,-22.,hit.y));
  return light*(bars*pane.y+.34*wash)*pane.x*smoothstep(.12,.41,abs(r.x));
}
// Simulated condensation is registered to the convex glass, independently
// of the tumbling load. A second, narrow reflection marks the inside pane.
vec3 laundryLens(vec3 p,vec2 lens,vec3 V,float t,int bay) {
  float machine=bay==-2 ? 31. : floor((p.z+250.)/50.);
  float seed=fract(.6274*machine+.84);
  float activeLoad=bay==-2?1.:step(.67,seed);
  float cycle=t*(.51+.34*seed)+seed*6.283;
  float speed=activeLoad*(cycle+sin(cycle*.7)*.63);
  vec2 inside=lens+vec2(V.z,-V.y)*.24;
  vec2 tumbled=mat2(cos(speed),-sin(speed),sin(speed),cos(speed))*inside;
  float radius=length(lens), back=length(inside);
  float rim=exp(-abs(back-.72)*27.)+.31*exp(-abs(back-.57)*41.);
  float drum=sin(atan(tumbled.x,tumbled.y)*19.+back*2.);
  vec2 perforated=tumbled*(8.7+1.4*smoothstep(.61,.91,back));
  perforated.x+=.5*mod(floor(perforated.y),2.);
  float holes=length(fract(perforated)-.5);
  float metal=smoothstep(.21,.32,holes);
  float wet=bathGrain(tumbled*.008+.29+.14*seed);
  float steam=bathGrain(tumbled*.026+.18*seed-wet*.011);
  float crease=sin(16.*tumbled.x+8.*tumbled.y+6.*wet+3.*steam+4.*sin(4.*tumbled.y));
  float folded=.48*crease+.37*steam+.21*wet;
  float pleat=smoothstep(.3,.9,folded);
  float ridge=smoothstep(.55,.7,folded)-smoothstep(.7,.81,folded);
  float cotton=smoothstep(.4,.49,.19*steam+.41*wet-.55*lens.y +seed*.22-.19+.13*folded);
  float coat=bathGrain(lens*.31+vec2(seed,t*.00009));
  float drop=smoothstep(.82,.93,coat)*.05;
  float breath=smoothstep(.35,.94,bathGrain(lens*.043+vec2(seed,-.003*t)))*(.05+.35*activeLoad);
  vec3 color=vec3(.034,.043,.041)*(.19+.61*rim+.49*metal+.14*drum)*(.51+.55*back);
  float load=activeLoad+.59*(1.-step(.29,seed));
  color=mix(color,vec3(.18,.186,.151)*(.14+.56*pleat+.27*ridge+.35*steam),load*cotton);
  color+=vec3(.26,.29,.26)*breath;
  color*=1.-.89*smoothstep(.63,.88,radius);
  // Double streak from the convex glass, and a weaker amber echo of
  // the service window. Their parallax is separate from the inner drum.
  float y=lens.y-.56+V.y*.57-.13*lens.x+.23*lens.x*lens.x;
  float light=exp(-abs(y)*26.)+.43*exp(-abs(y-.11)*49.);
  light*=1.-smoothstep(.34,.68,abs(lens.x+.44*V.z));
  light*=.51+.49*cos((p.z-230.)*.052);
  float pane=exp(-abs(lens.x-.65+.35*V.z+.33*lens.y*lens.y)*19.);
  float shine=smoothstep(.02,.78,lens.y+.41*lens.x);
  color+=vec3(.59,.85,.72)*(.44*light+drop+.047*shine);
  color+=vec3(.92,.57,.3)*pane*.13*(1.-smoothstep(.24,.69,abs(lens.y)));
  return color+vec3(.17,.21,.17)*exp(-abs(radius-.91)*43.);
}
// Intersect the sightline through the wired glass with the walls of a
// service hall. The ceiling lights keep their spacing on oblique views.
vec3 washWindow(vec3 p,vec3 V,float fleck) {
  vec2 drift=-V.xy/max(.002,V.z);
  vec2 d=(vec2(59.,57.)-sign(drift)*(p.xy-vec2(0.,57.)))/max(abs(drift),vec2(.0001));
  float depth=min(min(d.x,d.y),296.);
  vec2 hit=p.xy+drift*depth;
  vec3 amber=vec3(1.,.637,.332);
  float lane=mod(depth+7.,103.)-51.5;
  float lamp=exp(-abs(lane)*.039);
  float floorLight=exp(-abs(lane)*.017-abs(hit.x)*.021);
  vec3 wall=amber*(.43+.57*lamp)*(.35+.65*smoothstep(36.,56.,hit.y));
  wall*=.91+.09*bathGrid(vec2(depth,hit.y),vec2(12.),1.);
  wall*=.36+.64*smoothstep(5.,8.,hit.y);
  wall*=.43+.57*smoothstep(1.,3.,abs(hit.y-45.));
  // Continue the double selvedge in the dado and stagger two returns
  // across the far end. A single tile-width shift reveals a lit opening.
  vec2 stripe=abs(vec2(43.,46.)-hit.y);
  wall*=mix(vec3(.52,.14,.084),vec3(1.),smoothstep(.57,1.16,min(stripe.x,stripe.y)));
  if(hit.x<0. && depth>132. && depth<210. && hit.y<94.){
    wall=vec3(.057,.086,.067)*(.48+.52*smoothstep(132.,141.,depth));
    if(depth<138. || hit.y>91.)wall*=.23;
    if(depth>192. && depth<198. && abs(hit.y-36.)<3.)wall=amber*.42;
  }
  wall*=.4+.6*smoothstep(0.,27.,min(depth,296.-depth));
  float warmPool=exp(-length((hit-vec2(33.,88.))*vec2(.027,.018)));
  vec3 rear=amber*(.09+1.3*warmPool);
  rear*=.33+.67*smoothstep(41.,49.,hit.y);
  rear*=.36+.64*smoothstep(5.,8.,hit.y);
  if(hit.x<5. && hit.y<95.) {
    rear=vec3(.05,.073,.051)*(.47+.53*smoothstep(-54.,4.,hit.x));
    if(hit.x>1. || hit.y>90.)rear*=.21;
    if(hit.x< -43. && hit.y<89.)rear=amber*(.37+.51*hit.y/90.);
    if(abs(hit.x+9.)<2. && abs(hit.y-39.)<7.)rear=amber*.21;
  }
  vec3 corridor=depth>=296.?rear:wall;
  if(depth==d.y) {
    corridor=hit.y>57.?amber*(.31+.45*lamp):amber*(.18+.61*floorLight);
    if(hit.y>57. && abs(lane)<7.4 && abs(hit.x)<32.)corridor=vec3(2.,1.71,1.2);
  }
  // Heat-resistant wire diamond mesh fades with distance.
  vec2 wire=(p.xx+vec2(p.y,-p.y))*.53;
  vec2 mesh=abs(fract(wire+.5)-.5);
  float net=1.-smoothstep(.013,.051,min(mesh.x,mesh.y));
  float fade=1.-smoothstep(.09,.62,length(fwidth(wire)));
  corridor*=1.-.49*net*fade;
  float soil=bathGrain(p.xy*.00082);
  corridor*=(.78+.12*fleck+.25*soil)*(.49+.51*smoothstep(0.,48.,depth));
  corridor*=mix(vec3(.36,.44,.37),vec3(.9,.89,.85),smoothstep(68.,271.,depth));
  corridor*=.32+.68*smoothstep(0.,9.,min(47.-abs(p.x),min(p.y-17.,99.-p.y)));
  float glare=exp(-abs(V.y+.24)*36.);
  return corridor+vec3(.59,.84,.73)*(.26*glare+.05+.22*pow(1.-clamp(V.z,0.,1.),4.));
}
// Integrate only the part of the camera-to-surface ray inside the plume.
// Sample in room coordinates so a head passing the nozzle sees parallax
// without projecting the nearest point onto the whole ceiling.
float laundryMist(vec3 p,vec3 V,vec3 jet,float t) {
  vec3 eye=cameraPosition+vec3(0.,0.,2880.);
  vec3 ray=p-eye;
  float dst=length(ray);
  ray/=max(dst,.001);
  vec3 o=eye-jet;
  vec3 scale=vec3(1.,.7,1.);
  vec3 d=ray*scale,a=o*scale;
  float dd=dot(d,d), mid=-dot(a,d)/dd;
  vec3 nearPt=a+d*mid;
  float h2=(44.*44.-dot(nearPt,nearPt))/dd;
  if(h2<=0.)return 0.;
  float h=sqrt(h2);
  float start=max(mid-h,0.);
  float end=min(mid+h,dst);
  if(end<=start)return 0.;
  float stepSize=(end-start)/7.;
  float sum=0.;
  for(int i=0;i<7;i++){
    vec3 v=o+ray*(start+(float(i)+.5)*stepSize);
    vec2 u=vec2(v.x+.54*v.z,v.y-.41*v.z);
    float g=bathGrain(u*.00038-vec2(t*.00089,t*.0041));
    float f=bathGrain(vec2(v.z-.6*v.x,v.y)*.0017-vec2(t*.0045,t*.013)+g*.008);
    float cotton=bathGrain(u*.0051-vec2(t*.006,t*.028)-.011*f);
    float fade=smoothstep(-37.,-24.,v.y)*(1.-smoothstep(31.,47.,v.y));
    v.x+=.16*v.y+4.*(g-.5);
    float r=length(v*scale);
    float core=exp(-dot(v.xz,v.xz)*.013-.004*(v.y+13.)*(v.y+13.));
    sum+=core*fade*(.55+cotton)+fade*exp(-r*r*.00163)*(1.-smoothstep(32.,44.,r))*smoothstep(.33,.76,g*.55+f*.39+cotton*.19);
  }
  return 1.-exp(-stepSize*sum*.042);
}
vec3 courtProject(vec3 p) {
  float d=344.-p.x;
  return vec3(p.z-.227*d+18.,p.y+.204*d-54.,d);
}
float courtHaze(vec3 p,vec3 V) {
  vec3 eye=vec3(cameraPosition.x-1440.,cameraPosition.y,cameraPosition.z+2160.);
  vec3 from=courtProject(eye),to=courtProject(p);
  vec3 inv=1./(to-from+vec3(.00001));
  float depth=bathRay(from,inv,vec3(48.,38.,426.));
  float soft=.67+.33*smoothstep(.08,.22,abs(fract(mix(from.x,to.x,.8)/24.)-.5));
  return min(.21,depth*length(p-eye)*.00054)*soft;
}
vec3 wetDetails(vec3 col,vec3 wp,vec3 n,vec3 V,int zone,int id,vec4 face,float t) {
  vec3 p=vec3(mod(wp.x+360.,720.)-360.,wp.y,wp.z+720.*float(zone));
  int bay=int(round(wp.x/720.));
  vec3 r=reflect(-V,n);
  float facing=max(0.,dot(n,V));
  float edge=pow(1.-clamp(facing,0.,1.),3.);
  bool glow=id==11||id==12||id==13;
  if(zone==3) {
    float above=smoothstep(-34.,1.,wp.y);
    float contact=1.;
    if(bay==1) {
      vec3 q=bathWindow(p);
      q.x-=208.*clamp(round(q.x/208.),-1.,1.);
      float pen=.9+max(0.,q.z)*.013;
      float window=(1.-smoothstep(-pen,pen,max(abs(q.x)-88.,abs(q.y)-37.5)))*smoothstep(1.,7.,q.z);
      float grille=bathGrid(q.xy+vec2(88.,37.5),vec2(29.333,25.),pen);
      float sun=window*grille*max(0.,dot(n,vec3(-.636,.738,-.186)));
      vec3 morning=vec3(1.,.755,.525);
      if(!glow) {
        col*=mix(vec3(1.),vec3(1.04,.75,.59),above);
        if(id==4 && n.y>.8 && abs(p.y)<.3){
          // Trace the paired ladder uprights across the sun stripe. The
          // edge of each shadow softens as the rail rises from the flange.
          vec2 foot=p.xz-vec2(-161.,54.);
          foot.y-=foot.y>0.?12.:-12.;
          float along=clamp(dot(foot,vec2(.922,.27)),0.,23.);
          float offset=length(foot-vec2(1.,.29)*along);
          float penumbra=.39+.063*along;
          float shadow=1.-smoothstep(1.12-penumbra,1.12+penumbra,offset);
          sun*=.61*(1.-.8*shadow);
          contact-=.56*exp(-.117*dot(foot,foot));
          // Seat and four contact points in the lifeguard chair's frame.
          vec2 chair=mat2(.2385,.9711,-.9711,.2385)*(p.xz-vec2(-239.,131.));
          vec2 leg=abs(chair-vec2(0.,3.5))-vec2(20.,25.5);
          vec2 seat=abs(chair-vec2(-3.,72.))-vec2(14.,12.);
          sun*=.26+.74*smoothstep(-3.,6.,max(seat.x,seat.y));
          contact-=.68*exp(-.16*dot(leg,leg));
          // The shadow of each rung advances 7.16 inches up the deck.
          float row=clamp(round((chair.y-30.4)/7.16),0.,6.);
          vec2 rung=abs(chair-vec2(-.19-.37*row,30.4+7.16*row))-vec2(15.5,2.3);
          float spread=.84+.65*row;
          sun*=1.-(.66-.06*row)*(1.-smoothstep(-spread,spread,max(rung.x,rung.y)));
        }
        col+=morning*albedo*sun*(1.72*above+.062);
        if(id==21 || id==6) {
          // The bent gloss across the chute moves with the real view ray.
          float k=1.-smoothstep(.057,.18,abs(r.y-.18));
          if(id==21){
            // A narrow film on the inside and chalking on the sunward
            // side of each fibreglass section both follow the flume UVs.
            vec2 skin=(face.yx+.5)*vec2(840.,140.);
            float joint=abs(fract((face.y+.5)*19.625+.4375)-.5)*42.8;
            float outer=smoothstep(65.,70.,skin.y);
            float speck=bathGrain(skin*.0136);
            float stain=bathGrain(skin*vec2(.0021,.0012)+.012*speck);
            float drag=bathGrain(skin*vec2(.00048,.0055)+.004*stain);
            float glaze=.41*drag+.21*speck+.38*stain;
            float grime=exp(-joint*.27)*(.38+.61*stain)*outer;
            float arc=smoothstep(.28,.86,-r.x);
            float scatter=pow(max(0.,dot(n,vec3(-.89,.37,.26))),2.);
            float band=exp(-abs(.24-r.y+.047*(glaze-.5))*(45.-23.*glaze));
            // Warm window highlights drag out into the matte region
            // near the clamps. Reflected cool water lights the underside.
            float strip=exp(-abs(r.y+.51+.04*stain)*6.8);
            float rail=exp(-abs(r.y+.184-.041*glaze)*22.);
            float west=smoothstep(-.24,.84,-r.x);
            float underside=smoothstep(.11,.75,-n.y);
            float chalk=smoothstep(.65,.82,glaze+.38*grime);
            col*=vec3(.51,.77,.85)*(.82+.34*glaze);
            col+=albedo*(.14+.71*scatter+.11*underside);
            col+=vec3(.39,.69,.81)*(.075*strip+.22*rail)*(.13+.87*west)*outer;
            col+=vec3(.21,.57,.61)*underside*(.037+.035*drag);
            col+=vec3(.051,.076,.065)*chalk*(.31+.4*speck)*(.4+.6*outer);
            float lightCatch=exp(-abs(r.y+.235+.05*(stain-.5))*8.3);
            col+=vec3(.84,.85,.85)*(.066+.42*west)*lightCatch*(.21+.63*edge)*outer;
            col*=1.-grime*.7;
            col+=morning*(.04+.88*band)*arc*(.51+.33*edge);
          }
          col+=vec3(.94,.81,.64)*(.07+.29*edge)*k*smoothstep(.0,.8,-r.x);
        }
        if(id==25 && face.x>490.){
          float pit=bathGrain(face.xy*.011);
          float chip=bathGrain(face.xy*.002+vec2(p.y*.001,0.));
          float oxide=smoothstep(.44,.79,.53*pit+.47*chip);
          float gasket=1.-smoothstep(.14,.36,abs(face.x-500.));
          col=mix(col,vec3(.031,.068,.058),oxide*.67);
          col+=vec3(.19,.15,.11)*edge*(.23+.77*pit);
          col*=1.-.85*gasket;
        }
      }
      float haze=bathSheet(p,V);
      float air=smoothstep(147.,640.,length(cameraPosition-wp))*above;
      if(id==6)col*=.64;
      col=mix(col,vec3(.33,.279,.201),air*.174);
      if(id==4 && p.y>153.)col*=1.-.26*smoothstep(151.,230.,p.y);
      if(id==4 && p.y<158. && p.x< -328. && n.x>.8) {
        // Rust washed off the ends of the mullions. Each vertical trail
        // spreads at the lip before thinning to a broken mineral deposit.
        float drop=158.-p.y;
        float pane=abs(p.z-208.*clamp(round(p.z/208.),-1.,1.));
        float drip=abs(fract(pane/29.3333+.5)-.5)*29.3333;
        float under=(1.-smoothstep(91.,99.,pane))*exp(-drop*.024);
        float group=bathGrain(p.zy*vec2(.00062,.000061));
        float tail=bathGrain(p.zy*vec2(.0032,.000114)+group*.001);
        float track=exp(-drip*.55)+.3*exp(-drop*.2);
        float rust=under*smoothstep(.45,.83,.54*tail+.46*group+.31*track);
        col*=1.-vec3(.43,.56,.67)*rust;
      }
      col+=morning*haze*.488*(id==21?.36:1.)*smoothstep(-84.,2.,p.y);
      if(id==21) col+=morning*max(0.,-n.x)*smoothstep(.14,.52,n.y)*.23;
    } else if(bay==2 && !glow) {
      // Parallel projection through the east inspection lights. The high
      // light falls on the stair. The low one grazes the silver rail.
      vec3 beam=vec3(1.,.69,.406);
      float reach=344.-p.x;
      float warm=0.;
      if(p.x>=156.) {
        vec2 uv=vec2(p.z+.38*reach,p.y+.81*reach-198.);
        uv.x=abs(uv.x)-172.;
        float blur=.9+.016*reach;
        warm=(1.-smoothstep(-blur,blur,max(abs(uv.x)-82.,abs(uv.y)-38.)))
                *bathGrid(uv+vec2(82.,38.),vec2(27.3,25.3),blur);
        vec2 nearSash=vec2(p.z+.35*reach,p.y+.29*reach-54.);
        float low=(1.-smoothstep(-blur,blur,max(abs(nearSash.x)-67.,abs(nearSash.y)-39.)))
                *bathGrid(nearSash+vec2(67.,39.),vec2(26.8,26.),blur);
        warm=max(low,warm);
        col*=vec3(.77,.72,.65);
      } else {
        col*=vec3(.42,.61,.58);
        float toward=smoothstep(-215.,155.,p.x)*exp(-abs(p.z)*.009);
        col+=albedo*vec3(.76,.47,.22)*toward*toward*(.06+.84*max(n.x,0.));
        if(p.y>106. && n.y<-.6) {
          // The rough soffit scatters most of the reflected field. Only
          // tight folds above the open water read as individual glints.
          float spill=galleryWave(p.xz,t);
          float openWater=1.-smoothstep(100.,263.,abs(p.z));
          float focus=spill*(.11+.49*min(1.,spill));
          col+=vec3(.39,.6,.48)*(.026+focus*openWater);
        }
        if(p.y<111. && p.y>-.8) {
          float pool=1.-smoothstep(112.,261.,abs(p.z));
          float relief=max(.0,dot(n,vec3(-.33,-.19,-.87)));
          float stripe=smoothstep(-.77,.14,sin(p.y*.081+p.x*.041-p.z*.018));
          if(id==4 && abs(n.y)<.47){
            float bounce=galleryWave(p.xz+vec2(-.75,.9)*(111.-p.y),t);
            col+=vec3(.82,.83,.61)*bounce*pool*(.26+.57*relief);
          }
          float glints=caustic((p.xz+vec2(.66,-.72)*p.y)*.034,t*.4);
          vec3 direct=vec3(.41,.68,.59)*albedo*(.18+.68*glints);
          col+=direct*pool*relief*(.29+.57*stripe);
          warm=.26*pool*relief*stripe;
        }
      }
      col+=vec3(1.,.69,.35)*albedo*warm*(.035+.81*max(.0,dot(n,normalize(beam))));
      vec3 projected=courtProject(p);
      float aperture=1.-smoothstep(-5.,7.,max(abs(projected.y)-38.,abs(projected.x)-48.));
      float reflected=aperture*bathGrid(projected.xy+vec2(49.,38.),vec2(26.8,26.),max(1.,reach*.012));
      float lightFacing=.048+max(0.,dot(n,vec3(.93,.21,-.214)));
      col+=vec3(.88,.58,.27)*albedo*reflected*lightFacing*above;
      col+=vec3(.89,.63,.38)*courtHaze(p,V)*above;
    } else if(bay==2 && id==11 && p.x>340.) {
      // A second service facade is visible in silhouette through frosted
      // glass. Parallax between the two grids reveals the depth of the well.
      vec2 outside=p.zy-88.*V.zy/min(-.14,V.x);
      vec2 blur=outside+vec2(bathGrain(p.zy*.004)-.5)*2.7;
      float grille=bathGrid(blur,vec2(19.,23.),2.7);
      float sunlit=smoothstep(-13.,79.,outside.y+outside.x*.47);
      float transom=smoothstep(-3.,3.,abs(outside.x-11.)-2.);
      vec3 light=vec3(1.,.8,.54)*(.78+.71*sunlit);
      col=light*(.47+.53*grille)*(.65+.35*transom);
    } else if(bay==-2 && !glow) {
      float side=343.-p.x;
      vec2 uv=vec2(p.z-.44*side,p.y+.39*side-145.);
      uv.x=mod(uv.x,150.)-75.;
      float pen=side*.008+1.;
      float sw=1.-smoothstep(-pen,pen,max(abs(uv.x)-62.,abs(uv.y)-73.));
      float iris=bathGrid(uv+vec2(62.,73.),vec2(31.,29.2),pen);
      vec2 jamb=vec2(mod(p.z-.44*(161.-p.x)+64.,128.)-64.,max(0.,p.y+.39*(161.-p.x)-100.));
      float shadow=smoothstep(49.,54.,length(jamb));
      float bounce=.05+.95*max(0.,dot(n,vec3(.83,.33,-.37)));
      col+=vec3(1.,.78,.58)*albedo*bounce*sw*iris*(p.x>161.?1.:1.-shadow)*above;
    } else if(bay==-1 && !glow) {
      // Gradation at the waterline leaves the lower half of the gates
      // in the blue-green bounced light of the smaller basin.
      float crown=smoothstep(64.,145.,p.y);
      col*=mix(vec3(.88,1.02,.97),vec3(.73,.69,.62),crown);
    } else if(bay==0 && !glow){
      vec2 uv=p.xz+vec2(.1,-.12)*(234.-p.y);
      float dist=length(uv);
      float inner=abs(fract(atan(uv.y,uv.x)*1.90986+.5)-.5)*dist;
      float beam=(1.-smoothstep(91.,102.,dist))*(.66+.34*smoothstep(0.,1.3,inner));
      col*=.77;
      col+=albedo*beam*above*vec3(.30,.34,.35)*max(0.,n.y);
    }
    if(id==6) {
      // A distant steel tube may occupy only two pixels. Spread the
      // reflected line across that footprint and conserve its energy.
      float blur=(bay==1 || bay==2)?min(.37,.34*fwidth(r.y)):0.;
      float res=1./(1.+18.*blur);
      float spec=res*(exp(-abs(.17-r.y)*22.*res)+.37*exp(-abs(.46-r.y)*16.*res));
      if(bay==2 && p.x< -185. && abs(abs(p.z)-49.)<3. && p.y>.5){
        // Polished stair rails pick up the dark soffit and the light
        // across the pool as two separate bands around the bend.
        float width=.041+blur;
        float band=exp(-abs(r.y-.074)/width)*smoothstep(-.3,.9,r.x);
        float below=exp(-abs(r.y+.42)*8.);
        col=col*(.51+.24*below)+vec3(.97,.8,.57)*band*(.082/width)+vec3(.06,.18,.16)*below;
      }
      col+=vec3(.61,.73,.71)*(.26*edge+.61*spec)*(.44+.4*abs(r.x));
    }
    if(id==4){
      // A hairline glint at the fired shoulder of each wet glazed tile.
      vec3 na=abs(n);
      vec2 uv=na.y>.7?wp.xz:vec2(na.x>.7?wp.z:wp.x,wp.y);
      float pixel=min(1.,length(fwidth(uv))*.45);
      bool deck=n.y>.8 && abs(p.y)<.3;
      float damp=texture2D(grain,uv/vec2(223.,bay==1&&deck?235.:1210.)).g;
      float fleck=bathGrain(uv*.0193);
      float film=bathGrain(uv*.00068);
      float wear=.3*film+.48*damp+.22*fleck;
      float scale=exp(-abs(p.y+2.37+damp*3.)*.091)*(1.-na.y);
      float salts=smoothstep(.56,.75,wear+.13*scale);
      float lobe=exp(-abs(r.y-.26-.026*damp)*(39.-27.*wear));
      float white=pow(max(0.,n.y),8.);
      col*=.83+.22*wear+.12*fleck;
      col*=mix(vec3(1.),vec3(.83,.71,.54),salts*(.47+.53*scale));
      col+=albedo*vec3(.16,.19,.16)*(.31*edge+lobe)*(.2+.56*white+.44*wear)*(1.-.89*salts);
      vec2 grout=abs(fract(uv/6.+.5)-.5);
      float seam=min(grout.x,grout.y);
      if(bay==1 && (deck || (na.y<.2 && p.y>-.3 && p.y<180.))){
        float glaze=texture2D(grain,uv*.00021).r;
        float wet=.12+.88*smoothstep(.39,.64,.32*wear+.17*film+.51*glaze);
        float surface=1.-grid(uv/6.,.019);
        wet*=(1.-smoothstep(145.,180.,p.y))*mix(smoothstep(-.3,4.,p.y),1.,white);
        float shine=surface*wet*(.16+1.13*damp+.83*fleck);
        vec3 pane=flumeReflection(p,r,.058+.096*(1.-wet));
        col*=1.-wet*(.09+.25*white)-.21*white*(1.-surface);
        col+=pane*shine*(.23+.91*edge);
        col+=vec3(1.,.86,.68)*shine*white*(.055+.46*edge)*(.23+.77*max(0.,-r.x));
        col*=contact;
      }
      if(bay==2 && deck && p.x< -287. && abs(p.z)<105.){
        // Small patches of glaze on the landing reflect the caustics
        // from the ceiling at its actual height.
        vec2 ceiling=p.xz+r.xz*(113./max(.16,r.y));
        float ripple=galleryWave(ceiling,t);
        float wet=smoothstep(.26,.7,film)*(1.-smoothstep(55.,105.,abs(p.z)));
        col*=1.-.31*wet;
        col+=vec3(.48,.74,.61)*wet*(.05+.37*ripple)*(.43+.71*damp)*(1.-grid(uv/6.,.022));
      }
      col*=1.-(.22+.42*wear)*(1.-smoothstep(.005,.028,seam))*(1.-pixel);
      col+=vec3(.035)*(1.-smoothstep(.002,.012,abs(seam-.025)))*(1.-pixel)*(.19+.81*damp);
      col*=1.-.36*exp(-abs(wp.y+3.+damp*2.)*.38)*(1.-na.y);
    }
  }
  if(zone==4) {
    vec2 st=abs(n.y)>.72?wp.xz:vec2(abs(n.x)>.72?wp.z:wp.x,wp.y);
    float fleck=bathGrain(st*.024);
    float cloud=bathGrain(st*.00151);
    float run=bathGrain(st*vec2(.008,.00039));
    if(id==0 && face.x>78.) {
      // Local axes printed into the cloth geometry carry the weave and
      // woven-in red selvedge with the fabric, around each fold.
      bool towel=face.x<150.;
      vec2 loom=face.xy;
      if(towel)loom.x-=100.;
      float coord=towel?loom.x:(face.x<290.?face.y:face.x-300.);
      float edgeBand=towel?8.1:(face.x<290.?2.37:10.88);
      vec3 fuzz=texture2D(grain,loom*vec2(.056,.066)).rgb;
      coord+=.033*(fuzz.x-.5);
      float seam=abs(abs(coord-edgeBand)-.35);
      float aa=max(.055,fwidth(coord)*.64);
      float band=1.-smoothstep(.13-aa,.13+aa,seam);
      float tint=towel?1.:(face.x<290.?.52:.67);
      col*=mix(vec3(1.),vec3(.49,.054,.035),band*tint);
      float hem=towel?11.06:(face.x<290.?1.12:10.44);
      float stitch=1.-smoothstep(.049-aa,.049+aa,abs(abs(coord)-hem));
      float pitch=towel?loom.y:(face.x<290.?loom.x:loom.y);
      float relief=.53+.47*cos(28.*pitch);
      float near=1.-smoothstep(.065,.29,fwidth(pitch));
      float curl=sin(loom.x*59.+fuzz.r)*cos(loom.y*58.+fuzz.g);
      float terry=towel?1.:.46;
      float nap=.41*(fleck-.5)+.21*(cloud-.5)+.58*(fuzz.g-.5)+.12*near*curl;
      col*=.97+nap*terry;
      col*=1.-stitch*(.24+.2*relief*near);
      col+=vec3(.077,.071,.056)*edge*(.16+.84*fuzz.r);
      if(towel) col*=.87+.13*max(.0,n.y)+.06*sin(loom.x*2.9+sin(loom.y*3.)*.5);
      if(face.x>=290.){
        // Central zipper, welts and pinched shoulder seams.
        float zip=abs(face.x-300.);
        float welt=1.-smoothstep(.22-aa,.22+aa,zip);
        float teeth=(.34+.34*cos(34.*loom.y))*near;
        col*=1.-welt*(.72-.44*teeth);
        col*=1.-.26*exp(-abs(zip-.66)*3.6);
        col*=1.-.41*exp(-abs(loom.y+5.38)*3.);
      }
    }
    if(id==26)col=laundryLens(p,face.xy*2.,V,t,bay);
    if(id==12&&bay==0&&p.z< -344.&&abs(p.x)<48.)col=washWindow(p,V,fleck);
    if(id==25||id==6) {
      // Pitted enamel, bare metal along a rim and streaks under the welds.
      float pit=bathGrain(st*.0062+.0013*run);
      float heat=.36*cloud+.27*run+.22*fleck+.15*pit;
      float rust=smoothstep(.657,.79,heat+.05*max(0.,-n.y));
      float fresnel=1.-smoothstep(.31,.81,facing);
      float strip=exp(-abs(.51-r.y+.031*run)*32.);
      float lamp=exp(-abs(.225-r.y+.019*fleck)*18.);
      float brightSide=pow(max(.0,abs(r.x)*.75+.25),5.);
      vec3 wash=vec3(.84,1.,.86)*(.42*strip+.215*lamp+.057*fresnel)*(.4+brightSide);
      col+=wash*(id==6?.63:.23)*(1.-.3*cloud);
      col*=.69+.22*run+.11*cloud+.26*fleck;
      col=mix(col,(col*.39+vec3(.091,.029,.011))*(.68+run*.33),rust);
      if(id==25 && albedo.r>albedo.g*3.7) {
        // Handle enamel breaks down to dark undercoat and rubbed metal.
        // Wear wraps around the rims and spokes, even on the curved backs.
        vec2 uv=vec2(p.z+.63*p.x,p.y+.27*p.x);
        vec3 patina=texture2D(grain,uv*.00139).rgb;
        float chips=bathGrain(uv*.0054+patina.g*.0024);
        float salt=.38*patina.b+.31*chips+.16*pit+.15*fleck;
        float scrape=smoothstep(.53,.67,salt+.061*max(0.,n.y));
        float bare=smoothstep(.62,.721,salt+.073*max(0.,n.y));
        float copper=.5+.38*chips+.12*patina.g;
        vec3 iron=vec3(.137,.11,.081)*copper+wash*(.39+.55*fleck);
        col*=.61+.54*patina.g+.32*fleck;
        col+=wash*.27;
        col=mix(col,mix(.28*col+vec3(.024,.014,.008),iron,bare),scrape);
      }
      col*=.48+.52*smoothstep(0.,11.,p.y);
    }
    if(id==5) {
      float dry=bathGrain(st*.00055);
      float pooled=smoothstep(.24,.68,.41*dry+.34*cloud+.25*run);
      col*=mix(vec3(.43,.56,.49),vec3(.81,1.,.88),pooled)*(.83+.37*fleck);
      if(bay==0 && abs(p.x)<119.){
        // Broken highlights on the wet strip along the trough. The projected
        // positions use the exact elevation and pitch of the five luminaires.
        vec2 q=p.xz+109.*r.xz/max(.08,r.y);
        vec2 ripple=texture2D(grain,p.xz*vec2(.00078,.0027)).rg-.5;
        vec2 drift=vec2(fleck-.5,cloud-.5)*vec2(4.,11.)+ripple*vec2(22.,38.);
        q.y-=clamp(round(q.y/122.),-2.,2.)*122.;
        q+=drift;
        q.x=sign(q.x)*max(0.,abs(q.x)-29.);
        q*=vec2(.082,.061);
        float stripe=exp(-dot(q,q));
        float spread=exp(-.178*dot(q,q));
        float film=smoothstep(.1,.83,pooled)*(.25+.75*edge);
        col+=vec3(.4,.95,.71)*(.51*stripe+.28*spread)*film;
      }
    }
    if(bay==1) {
      float vent=laundryMist(p+vec3(720.,0.,0.),V,vec3(848.,113.,-148.),t*.63);
      col+=vec3(.15,.14,.123)*vent;
    }
    if(bay==0) {
      // Cool steam near the lamps softens the rear service bay.
      float diffused=smoothstep(98.,596.,length(cameraPosition-wp));
      col=mix(col,vec3(.071,.113,.089),.108*diffused);
      float mist=laundryMist(p,V,vec3(-58.,89.,174.),t);
      mist+=.79*laundryMist(p,V,vec3(-67.,89.,-77.),t*.77);
      col+=vec3(.264,.336,.274)*mist;
    }
  }
  return col;
}
`
