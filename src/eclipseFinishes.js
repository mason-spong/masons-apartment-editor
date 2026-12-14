import { pierLights } from './eclipseCraft.js'

const pitch = (2 * Math.PI * pierLights.stride) / pierLights.bays
// Decorative finishes from the municipal social hall and return department.
export const lateFinishes = /* glsl */ `
  if (zone==5 && id==0 && abs(albedo.g-.558)<.01 && abs(albedo.r-.871)<.01 && abs(n.y)<.27) {
    vec3 wall=mix(vec3(.69,.213,.166),vec3(.88,.59,.199),step(109.,wp.y));
    paint=wall*(.94+.14*small.b+.16*large.g);
  }
  if ((zone==5 && id==7 || zone==6 && id==5) && n.y>.9 && wp.y<.8){
    // Vary the direction of buffing on every square of lino. The
    // material UVs below only affect the reflection and wear samples.
    float patchSeed=hash(floor(uv/(zone==5?18.:24.)));
    float angle=patchSeed*3.14;
    vec2 grainUV=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*uv;
    uv=vec2(grainUV.x*.94,grainUV.y*6.92);
    float polish=.91+.19*patchSeed+.23*small.b+.18*noise.r;
    gloss*=polish*(zone==6?1.61:1.02);
    paint*=.94+.096*patchSeed+.064*small.b;
  }
  if(zone==6 && id==6 && abs(albedo.g-.093)<.012 && abs(albedo.r-.08)<.011) {
    // Scraped enamel on angle-iron standards and the outer shelf lip.
    vec2 run=abs(face.x)<abs(face.y)?uv:uv.yx;
    vec3 chips=texture2D(grain,run/vec2(228.,37.)).rgb;
    float rub=smoothstep(.31,.49,max(abs(face.y),abs(face.x)));
    float nick=smoothstep(.71,.94,.7*chips.r+.3*chips.b+.15*rub);
    float rust=smoothstep(.65,.97,chips.g+.33*noise.b);
    paint=mix(paint,vec3(.181,.066,.026),rust*.59);
    paint=mix(paint,vec3(.49,.44,.35),nick*.55);
    gloss*=.75+.28*rub-.41*rust;
  }
  if(id==31){
    // Acid-stained fibreboard. Give each file a history independent of
    // its neighbours, but keep the pulp and crushed folds in inches.
    vec2 p=face.xy;
    float seed=floor(819.*vK.w+.5);
    float plate=hash(vec2(seed,4.));
    float age=hash(vec2(seed,27.));
    float side=hash(vec2(seed,2.));
    vec2 registerAt=vec2(age,side);
    vec2 grainAt=uv+registerAt*170.;
    vec3 fibres=texture2D(grain,grainAt/vec2(76.,27.)).rgb-.5;
    float dent=texture2D(grain,grainAt/vec2(195.,2280.)).r-.5;
    float corner=max(abs(p.x),abs(p.y));
    float abrasion=smoothstep(.447,.497,corner+.012*noise.r+.021*fibres.y);
    float stress=abs(p.x+(.26+p.y)*(.19-side*.38)-(.68*side-.34));
    float fold=exp(-82.*stress)*smoothstep(.4,.85,age);
    float moisture=smoothstep(.34,.68,-p.y+.1*noise.r+.09*dent);
    paint*=vec3(1.,1.-.071*age,1.-.14*age);
    paint*=.985-.26*age+.2*fibres.g+.087*small.b+.13*dent+.064*noise.g;
    paint*=1.-.18*fold-.24*moisture*(.3+age)-.31*abrasion;
    paint+=albedo*.18*abrasion*smoothstep(.01,.24,fibres.b);
    // The lifted edge of the folded lid casts a short, ragged line.
    paint*=1.-.34*smoothstep(.30,.403,p.y+.009*small.b+.021*dent);
    if(abs(face.w)>1.5){
      vec2 cut=p-vec2(0,.334);
      vec2 slot=max(abs(cut)-vec2(.11,.027),vec2(0));
      float aperture=length(slot)+.002*fibres.r;
      paint*=.056+.944*smoothstep(.020,.029,aperture);
      paint+=albedo*.21*(1.-smoothstep(.001,.009,abs(aperture-.031)))*step(cut.y,0.);
      // Batches were printed on three forms. On old ones, only the
      // edges of the frame and a few pen strokes have survived.
      vec2 mark=p+vec2(.031*(age-.5),.081);
      float width=.32-.11*step(.75,plate);
      vec2 q=abs(mark);
      float edge=max(q.x*.26/width,q.y);
      float fade=1.-smoothstep(.004,.034,fwidth(edge));
      float ruling=plate<.31?10.:8.;
      float rules=1.-smoothstep(.0013,.0055,abs(fract(q.y*ruling+.5)-.5)/ruling);
      float frame=1.-smoothstep(.003,.008,abs(edge-.26));
      float lines=(1.-smoothstep(.24,.25,edge))*rules;
      float dry=clamp(.92-.65*age+.52*fibres.x+.12*noise.y,.12,1.);
      paint*=1.-fade*(.68*frame+.56*lines)*dry;
      float pen=mark.y-.094-.022*sin(mark.x*109.+seed)-.015*sin(mark.x*226.)+.008*dent;
      float note=(1.-smoothstep(.002,.008,abs(pen)))*step(q.x,.05+.21*age)*step(.58,side);
      paint*=1.-fade*dry*note*.79;
      // Rotate and offset hand-stamped return labels within the file
      // panel. Some cartons have no overprint.
      if(side>.3){
        float source=clamp(floor(plate*4.),0.,3.);
        vec2 tile=vec2(mod(source,2.),floor(source*.5));
        float tilt=(age-.5)*.49;
        vec2 st=mark+vec2(-p.y,p.x)*tilt+vec2((.62-side)*.36,.045*(plate-.5));
        st=clamp(st*(1.37+.57*age)+.5,.01,.99);
        // Old ink flakes from individual parts of the original print.
        // Retain only an address, only a routing mark or both together.
        vec4 stamp=texture2D(parcel,(st+tile)*.5);
        float keep=step(.21,hash(vec2(seed,31.+step(.5,st.x))));
        float paper=clamp(.72+.38*noise.r+fibres.r+.42*small.r,.04,1.);
        stamp.a*=keep*(.64+.36*paper);
        vec3 stain=mix(vec3(.73,.50,.40),vec3(1.,.94,.91),age);
        paint=mix(paint,stamp.rgb*stain*(.94+.17*noise.r+.16*fibres.b),stamp.a*(.43+.51*dry));
      }
    }
  }
  if (id==27) { // Cast rubber, iron oxide pigment in the thick lip.
    gloss=.125;
    paint*=.84+.16*face.y;
  }
  if (id==28) {
    // Brushed fabric is present on the drapes, linen and velvet case.
    // The repeat follows the actual folds of hanging cloth via UVs.
    vec2 weave=uv+vec2(.018*sin(uv.y*9.),.021*sin(uv.x*7.));
    vec2 strand=weave*vec2(37.,49.);
    float thread=cos(strand.x)*sin(strand.y)+.44*sin(strand.x);
    float coverage=1.-smoothstep(1.,3.,length(fwidth(strand)));
    float nap=texture2D(grain,weave/vec2(22.,194.)).g-.5;
    paint*=1.+.11*nap+.133*thread*coverage;
    paint*=.77+.23*abs(dot(n,V));
    gloss=.026;
    if(zone==5&&wp.y<31.&&albedo.g>.68) {
      // Woven diamond and four petal figure, slightly brighter along
      // the warp. Avoid moire by fading each scale independently.
      vec2 cloth=an.y>.72?wp.xz:vec2(face.x*604.,face.y*19.54);
      cloth+=.062*noise.rg;
      vec2 damask=vec2(cloth.x+cloth.y,cloth.x-cloth.y)/6.4;
      float visibility=1.-smoothstep(.06,.43,length(fwidth(damask)));
      vec2 leaf=fract(damask)-.5;
      float radius=length(leaf);
      float b=atan(leaf.y,leaf.x+.0001);
      float bloom=.212+.094*cos(4.*b);
      float flower=1.-smoothstep(.017,.043,abs(radius-bloom));
      float braid=grid(damask,.014)+.57*grid(damask+.06,.006);
      float rep=visibility*(.116*flower-.092*braid+.04*cos(11.*radius));
      // Soft ambient occlusion where the hanging folds turn away from
      // the edge. The damask follows the cut around each pleat.
      float drape=1.-smoothstep(.32,.85,an.y);
      float ripples=sin(cloth.x*.65+.72*sin(cloth.x*.31)+face.y*.4);
      float weight=.745+.15*max(0.,n.x+.7*n.z)+ripples*.085;
      paint*=(1.+rep)*mix(1.,weight,drape);
      // Two woven red rules turn down over the same rolled edge.
      float border=abs(wp.z+3519.);
      float bound=1.-smoothstep(.73,.94,abs(border-98.5));
      bound+=1.-smoothstep(.066,.174,abs(border-96.87));
      paint*=mix(vec3(1.),vec3(.38,.028,.033),bound);
      gloss=.045+.16*visibility*flower;
      // Use the angle-sensitive nap of the fibres to pick up a crease
      // where folded linen was opened just before service.
      float crease=.5-abs(fract(cloth.y/33.+.5)-.5);
      float edge=exp(-64.*crease);
      paint*=1.-edge*.145;
      n=normalize(n+vec3(.024*nap,0.,.075*edge+.015*small.r));
    }
    if(zone==6 && abs(face.w)>1.5) {
      // Scored fibreboard lid. Nicks and shiny pressed-over corners
      // catch light at the short edges of the folded flap.
      float rim=smoothstep(.38,.485,abs(face.x)+.013*small.b);
      float flap=1.-smoothstep(.011,.037,abs(abs(face.x)-.395));
      float crease=1.-smoothstep(.013,.042,abs(face.y+.37));
      paint*=.92+.097*sin(vK.w)+.14*small.b-.17*rim-.225*flap-.21*crease;
      gloss=.024+.081*rim;
    }
  }
  if(id==29) { // Marbled Formica, scratched enamel, sealed wood.
    gloss=.20;
    paint*=1.02+.08*small.b;
    if(zone==5 && abs(wp.x+158.)<25. && abs(wp.z+3832.)<25.) {
      // Mottled laminate around the reel, with pale chips and a dull
      // ring left by a glass. Both marks continue under the thread.
      vec2 q=wp.xz+vec2(158.,3832.);
      float cup=length(q+vec2(4.,-7.)+.052*small.rg)-1.66;
      float stain=exp(-sqr(cup/.096))*smoothstep(-.36,.25,small.b+noise.b);
      float flake=smoothstep(.19,.38,small.r+.34*noise.g);
      paint*=.96+.19*noise.g+.3*small.b-.31*stain;
      paint+=vec3(.076,.056,.042)*flake;
      gloss=.36+.15*small.g-.14*stain;
      n=normalize(n+.027*small);
    }
  }
`
export const lateSpecular = /* glsl */ `
  // Cool light through a single parting in the banquet sheers. Shear the
  // segment into window space and integrate only up to the visible surface.
  if(zone==5 && wp.x>1080. && wp.z> -3960. && wp.z< -3240.){
    vec3 a=cameraPosition-vec3(1106.,170.,-3515.);
    vec3 b=wp-vec3(1106.,170.,-3515.);
    a.yz+=a.x*vec2(.46,.24);
    b.yz+=b.x*vec2(.46,.24);
    vec3 scale=vec3(1./242.,1./39.,1./43.);
    vec3 d=(a-b)*scale;
    float ray=max(.0001,length(d));
    d/=ray;
    vec3 q=(a-vec3(158.,0.,0.))*scale;
    float along=dot(q,d);
    q-=along*d;
    vec2 u=vec2(along,along-ray);
    vec2 partial=sign(u)*(1.-exp(-abs(u)*(1.14+.52*abs(u))));
    float glow=exp(-dot(q,q));
    float air=.5*(partial.x-partial.y)*(glow+.36*glow*glow)*range/(ray*60.);
    float spill=exp(-sqr(b.y/36.)-sqr(b.z/45.))*max(0.,n.y)*shad;
    col+=vec3(.027,.046,.076)*air+vec3(.078,.122,.18)*spill*(.28+paint);
  }
  if (zone==6 && id!=11 && id!=12 && id!=13) {
    col*=.92-.59*smoothstep(123.,326.,wp.y);
    if(id==31){
      // Ambient darkening from the shelf immediately overhead and from
      // the compressed corners where two adjacent cartons touch.
      float edge=1.-smoothstep(.015,.185,.5-abs(face.x));
      float cover=smoothstep(.16,.46,face.y);
      col*=(.84+.11*face.y)*(1.-.21*edge-.36*cover);
    }
    if(wp.x< -1113. && wp.z< -3960. && wp.z> -4680. && wp.y>0.){
      // Distinct pools follow the fluorescent runs on the two sides
      // of the records aisle. The upper shelves fall into deep shade.
      vec3 hall=wp+vec3(1440.,0.,4320.);
      float shelf=smoothstep(91.,109.,abs(hall.x))*(1.-smoothstep(279.,305.,abs(hall.x)));
      float nearRack=min(abs(hall.z-179.),abs(hall.z+139.));
      float cove=exp(-sqr(nearRack/85.)-sqr((wp.y-117.)/93.));
      float fleck=.85+.15*sin(hall.z*.038+.017*wp.y+hall.x*.086);
      float response=(.46+1.04*cove)*fleck*(1.-.31*smoothstep(137.,258.,wp.y));
      col*=mix(1.,response,shelf*smoothstep(.0,7.,wp.y));
    }
  }
  if(zone==6 && wp.y<.7 && n.y>.9 && specV.y>.052){
    // Preserve thin tube reflections that fall below the size of a
    // single sample in the planar pass. Project the reflected sightline
    // to the three fixture heights before evaluating the spread.
    vec2 ray=specV.xz/specV.y+.039*small.rb+.027*noise.rg;
    vec2 hall=wp.xz+vec2(1440.,4320.);
    float polish=(.85+.37*small.g+.52*noise.g)*shad;
    if(abs(hall.x)<124. && abs(hall.y)<350.){
      vec2 hit=hall+ray*133.;
      float x=abs(abs(hit.x)-69.);
      float z=min(abs(hit.y+139.),abs(hit.y-179.));
      float tube=exp(-sqr(x/17.)-sqr(z/51.))+.18*exp(-sqr(x/35.)-sqr(z/95.));
      vec2 last=hall+ray*116.+vec2(0.,278.);
      tube+=.69*exp(-sqr(last.x/23.)-sqr(last.y/54.));
      float aisle=(1.-smoothstep(92.,122.,abs(hall.x)))*(1.-smoothstep(300.,347.,abs(hall.y)));
      col+=vec3(.107,.071,.039)*tube*polish*aisle;
    }
    if(abs(wp.x)<57. && abs(wp.z+4113.)<161.){
      vec2 hit=wp.xz+ray*98.-vec2(22.,0.);
      float delta=min(abs(hit.y+4019.),min(abs(hit.y+4143.),abs(hit.y+4253.)));
      float glint=exp(-sqr(hit.x/11.)-sqr(delta/38.))+.26*exp(-sqr(hit.x/25.)-sqr(delta/65.));
      col+=vec3(.062,.168,.26)*glint*polish*(1.-smoothstep(128.,160.,abs(wp.z+4113.)));
    }
  }
  // The curved nickel edges reflect a warm ceiling and a stripe of
  // cold doorway. Let the chrome go dark between the highlights.
  if(zone==5 && id==6 && wp.x>-188. && wp.x< -61. && wp.z< -3805. && wp.z> -3955. && wp.y<39.){
    float angle=atan(specV.x,specV.z+.0001);
    float band=exp(-sqr(9.*(specV.y-.22)))*(.55+.45*sin(5.*angle));
    float door=exp(-sqr((angle-2.07)*5.6)-sqr((specV.y-.14)*3.8));
    float glint=exp(-sqr(19.*(specV.y-.74)));
    float thin=smoothstep(.24,1.6,length(fwidth(n)));
    vec3 reflection=vec3(.85,1.12,1.76)*door+vec3(1.,.77,.55)*(band+glint);
    reflection=mix(reflection,vec3(.23,.184,.16),thin*.8);
    col=col*.67+shad*albedo*(.06+.74*reflection+.15*glancing);
  }
  // Cold air clings to the three fluorescent tubes in the service run.
  // Integrate a Gaussian along the visible eye segment at each fitting.
  // A saturated partial integral at each end keeps the haze continuous
  // as the player walks through it and rejects walls in front of a tube.
  if ((zone==6||zone==5) && abs(cameraPosition.x)<580. && abs(cameraPosition.z+4100.)<850.) {
    vec3 duct=wp+vec3(0.,0.,4113.);
    float bankVisibility=(1.-smoothstep(422.,580.,abs(cameraPosition.x)))*(1.-smoothstep(687.,850.,abs(cameraPosition.z+4100.)));
    float pocket=bankVisibility*(1.-smoothstep(69.,92.,abs(duct.x)))*(1.-smoothstep(129.,158.,abs(duct.z)));
    if (id!=11 && id!=12) {
      float fringe=.50+.50*cos((duct.z+30.)*.058);
      col*=mix(vec3(1.),vec3(.46,.63,.67)*(.66+.58*fringe),pocket);
    }
    float fogBank=0.;
    for(int j=0;j<3;j++){
      float depth=j==0?-4019.:j==1?-4143.:-4253.;
      vec3 delta=cameraPosition-vec3(22.,86.,depth);
      float along=dot(delta,V);
      vec3 closest=delta-along*V;
      vec2 u=vec2(along,along-range)/41.;
      vec2 partial=sign(u)*(1.-exp(-abs(u)*(1.14+.52*abs(u))));
      float energy=exp(-dot(closest,closest)/1475.);
      fogBank+=.5*(partial.x-partial.y)*(energy+.6*pow(energy,5.));
    }
    float air=(1.-exp(-.32*fogBank))*bankVisibility;
    col=mix(col,vec3(.061,.245,.48),air);
  }
  if(zone==7 && id==12 && wp.y<.4 && abs(wp.x)<11. && abs(wp.z+5040.)<11.){
    vec2 q=wp.xz+vec2(0.,5040.);
    float bulb=exp(-dot(q,q)/31.);
    col+=vec3(3.3,1.78,.89)*bulb;
  }
  if(zone==7 && id==5 && n.y>.9 && wp.y<.1 && specV.y>.035){
    // The recessed lamp lies almost flush with the stone. Its image
    // stretches along the reflected azimuth at grazing incidence. Break
    // it across worn tile edges and small irregularities in the wax.
    vec2 floorPoint=wp.xz+vec2(0.,5040.);
    float radial=length(floorPoint);
    if(radial<308.){
      vec2 dir=normalize(specV.xz+vec2(.00001));
      vec2 side=vec2(-dir.y,dir.x);
      float seam=grid(wp.xz/24.,.006);
      float tile=hash(floor(wp.xz/24.))-.5;
      vec3 scuff=texture2D(grain,wp.xz/vec2(226.,598.)).rgb-.5;
      float wear=clamp(.87+.44*tile+1.1*small.g+.85*noise.b+1.36*scuff.r,.09,1.87);
      float polish=wear*(1.-.84*seam)*shad*(1.-smoothstep(286.,308.,radial));
      float tilt=.047*noise.r+.075*scuff.b+.024*tile;
      float along=-dot(floorPoint,dir);
      float crossRay=dot(floorPoint,side)+tilt*along;
      float width=6.+.069*abs(along);
      float offset=crossRay/width;
      float lit=smoothstep(-9.,10.,along)*exp(-sqr(along/182.)-sqr(specV.y/.51));
      float flare=exp(-sqr(offset*1.83))+.34*exp(-sqr(offset*.58));
      col*=1.-.54*seam+.14*tile;
      col+=vec3(.48,.079,.021)*exp(-sqr(radial/25.));
      col+=vec3(1.29,.162,.066)*polish*lit*flare;
      // Intersect the reflected ray with the cylinder of wall lights,
      // then find the closest illuminated pier. Restrict a lamp's spread
      // to its own sector so a moving eye never sees a jump at the seam.
      float r=${(pierLights.radius - pierLights.inset).toFixed(2)};
      float dist=along+sqrt(max(0.,sqr(r)-sqr(dot(floorPoint,side))));
      vec2 hit=floorPoint+dist*dir;
      float pitch=${pitch.toFixed(8)};
      float sector=floor(atan(hit.x,hit.y+.001)/pitch)+.5;
      if(abs(sector+3.)>1. && dist>0.){
        float angle=sector*pitch;
        vec2 lamp=r*vec2(sin(angle),cos(angle));
        float depth=dot(lamp-floorPoint,dir);
        float spread=4.6+.017*dist;
        float edge=dot(hit-lamp,side)+tilt*dist*.59;
        float height=depth*specV.y/max(.01,length(specV.xz))-${pierLights.height.toFixed(2)};
        float echo=exp(-sqr(edge/spread)-sqr(height/(7.+.096*dist)));
        echo*=1.-smoothstep(47.,78.,distance(lamp,hit));
        col+=vec3(.52,.048,.017)*echo*polish*smoothstep(0.,18.,dist);
      }
    }
  }
  if(zone==7 && id==17){
    // Each of the seven channels tracks the azimuth of one globe's
    // satellite. A warm backlight picks the local channel out of the row.
    vec2 p=face.xy*2.;
    float channel=floor((wp.x-720.+41.5)/83.);
    float key=floor((wp.x-720.-channel*83.)/6.4+.5);
    float r=length(p);
    float a=atan(p.x,p.y+.00001);
    float arc=1.-smoothstep(1.91,1.98,abs(a));
    float tick=abs(fract(a*5.+.5)-.5);
    float major=abs(fract(a+.5)-.5);
    float mark=(1.-smoothstep(.056,.138,tick))*smoothstep(.74,.78,r);
    mark=max(mark,(1.-smoothstep(.021,.042,major))*smoothstep(.55,.61,r));
    mark*=arc*(1.-smoothstep(.89,.93,r))*(1.-smoothstep(.13,.57,fwidth(a)*5.));
    vec3 dial=albedo*(key==channel?1.43:.46)*(.88-.36*p.y);
    float rim=1.-smoothstep(.017,.037,abs(r-.70));
    vec3 ink=a>1.43?vec3(.6,.014,.002):vec3(.017,.009,.005);
    dial=mix(dial,ink,max(mark,rim*arc));
    float offset=1.79*sin(clock*6.2831853/(13.+key));
    vec2 dir=vec2(sin(offset),cos(offset));
    float stem=abs(dot(p,vec2(-dir.y,dir.x)));
    float h=dot(p,dir);
    float hand=(1.-smoothstep(.019,.044+fwidth(stem),stem))*step(-.18,h)*step(h,.84);
    dial=mix(dial,vec3(.33,.017,.006),hand);
    dial*=.09+.91*smoothstep(.078,.12,r);
    col=.17*col+dial*(1.-smoothstep(.85,1.,r));
  }
  if(zone==5 && id==13) {
    // High-frequency shimmer is local to the seven tiny wicks.
    col*=.92+.13*sin(17.*clock+vK.w)+.075*sin(27.6*clock+2.*vK.w);
  }
  if (id==30){
    // Indirect northern light through gathered nylon sheers.
    col+=paint*(.13+.081*n.x)*(.79+.13*sin(wp.z*1.77)+.07*sin(wp.z*4.11));
  }
  if (id==27||id==29) {
    vec3 ray=reflect(-V,normalize(n+(texture2D(grain,wp.xz/174.).rgb-.5)*.018));
    float azimuth=id==27?(vK.w-.5)*.11:0.;
    float angle=atan(ray.x,ray.z)+azimuth;
    float panel=pow(abs(cos(2.*angle+.8)),28.)*exp(-9.*(ray.y-.33)*(ray.y-.33));
    float ribbon=smoothstep(.6,.76,ray.y)*(.25+.75*abs(sin(4.*angle)));
    float spots=pow(max(0.,dot(ray,normalize(vec3(.36,.7,.26)))),52.);
    float edge=pow(max(0.,1.-abs(dot(n,V))),3.);
    vec3 sheen=vec3(1.,.84,.7)*(.46*panel+.2*ribbon+.62*spots+.14*edge);
    if (id==27) {
      col+=paint*(.09+.31*edge+.13*smoothstep(.12,1.,n.y));
      col+=sheen*(.25+.16*sin(vK.w));
    } else {
      col+=sheen*.32;
    }
  }
`
