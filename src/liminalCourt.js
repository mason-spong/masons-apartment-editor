// An optional wing off the hotel. The clock face is lit from within and
// the hands keep independent time. Its reflection reads backwards below.
import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'

const pi = Math.PI,
  q = pi / 2,
  sides = [-1, 1]
const gold = 0xb18548,
  nickel = 0xbac5d0,
  gilt = 0xd7ae67,
  bronze = 0x2b2020,
  teal = 0x124952,
  plaster = 0xebdab5,
  onyx = 0x142333,
  warm = 0xffdb8a,
  blue = 0x8acaeb
const metal = 1,
  luminous = 2,
  sky = 3,
  marble = 4
export function courtBounds(x, z) {
  const a = x - 1800,
    d = Math.abs(z + 1440)
  return a > -12 && (a <= 146 ? d < 40 : a < 1296 ? d < 708 : a < 1908 && d < 409)
}

// Dusty shafts of amber light, projected ribs from the lantern over the
// atrium and brushed reflections of the lamps on each moulded brass edge.
const light = /* glsl */ `
uniform sampler2D grain;
uniform float clock;
const vec3 amber=vec3(1.3,.65,.25);
const vec3 moon=vec3(.24,.49,.78);
const vec3 origin=vec3(2520.,0.,-1440.);
float sq(float x){return x*x;}
float cone(vec2 p){
  vec2 a=abs(p-vec2(0.,sign(p.y)*396.));
  a.x=abs(mod(p.x+96.,192.)-96.);
  return length(a);
}
float beam(vec3 p){
  vec2 v=p.xz-p.y*vec2(.285,.18);
  float d=length(v+vec2(269.,170.));
  float mask=1.-smoothstep(127.,336.,d);
  float slot=abs(fract((atan(v.x+269.,v.y+170.)*.159154+.5)*24.)-.5);
  float spoke=smoothstep(.022,.062,slot);
  float rim=smoothstep(.017,.135,abs(fract(d/75.)-.5));
  return mask*(.33+.67*spoke*rim);
}
vec3 fog(vec3 p, vec3 col){
  vec3 eye=cameraPosition-origin;
  float dist=length(eye-p);
  vec3 haze=mix(vec3(.102,.051,.03),vec3(.043,.104,.15),smoothstep(90.,611.,p.y));
  float shaft=0.;
  // Outside the slanted light cylinder none of the five taps contribute.
  vec2 A=eye.xz-eye.y*vec2(.285,.18)+vec2(269.,170.);
  vec2 B=p.xz-p.y*vec2(.285,.18)+vec2(269.,170.)-A;
  vec2 nearest=A+B*clamp(-dot(A,B)/max(.001,dot(B,B)),0.,1.);
  if(dot(nearest,nearest)<336.*336.)
    for(int i=0;i<5;i++)shaft+=.2*beam(mix(eye,p,.1+.2*float(i)));
  haze+=moon*shaft*.19;
  return mix(haze,col,exp(-dist*.00057));
}
`
export function courtSurface(surface) {
  return new T.ShaderMaterial({
    uniforms: surface.uniforms,
    vertexShader: surface.vertexShader,
    fragmentShader:
      light +
      /* glsl */ `
    varying vec3 wp,nrm,albedo;
    varying vec4 vK,face;
    void main(){
      vec3 p=wp-origin,n=normalize(nrm),V=normalize(cameraPosition-wp);
      vec3 an=abs(n);
      int id=int(vK.x+.5);
      vec2 st=an.y>.55?p.xz:an.x>an.z?p.zy:p.xy;
      vec3 noise=texture2D(grain,st*.0017).rgb-.5;
      vec3 dust=texture2D(grain,st*.024).rgb-.5;
      float cuts=min(abs(fract(st.x*.017)-.5),abs(fract(st.y*.036)-.5));
      vec3 pigment=albedo*(1.+.089*noise.x+.109*dust.y);
      if(id==4) {
        float vein=sin(st.y*.065+st.x*.078+5.*texture2D(grain,st*.00013).y+.69*noise.r);
        pigment*=.95-.25*exp(-abs(vein)*14.)-.28*exp(-cuts*145.);
      }
      n=normalize(n+.009*noise+.012*dust);
      vec3 source=vec3(round(p.x/192.)*192.,82.+clamp(round((p.y-82.)/144.),0.,4.)*144.,sign(p.z)*396.);
      vec3 q=source-p;
      float lamp=exp(-length(q)*.023);
      if(p.x>576.){q=vec3(round((p.x-600.)/108.)*108.+600.,115.,round(p.z/108.)*108.)-p;lamp=exp(-length(q)*.018);}
      float under=1.-.72*smoothstep(360.,453.,abs(p.z));
      float roof=under*(.36+.47*smoothstep(230.,829.,p.y)+.61*beam(p));
      if(abs(p.x)>576.)roof=.069;
      vec3 diffuse=.079+amber*(.096+lamp*(.65+1.7*max(dot(n,normalize(q)),0.)));
      diffuse+=moon*roof*(.39+.78*max(dot(n,normalize(vec3(.285,1.,.18))),0.));
      vec3 r=reflect(-V,n);
      float spec=pow(max(0.,dot(r,normalize(q))),19.);
      float f=pow(max(0.,1.-dot(n,V)),3.);
      vec3 shine=moon*pow(max(0.,r.y),5.)*under*.8+amber*(spec*1.2+lamp*.59);
      vec3 col=pigment*diffuse;
      if(id==1) col+=pigment*(.22+shine*2.9+f*.47);
      if(id==5 && an.x>.75) {
        // Lacquer over milled fronts. The kick under each pull is in local
        // inches so the occlusion follows the partly withdrawn drawers.
        vec2 u=face.xy*vec2(19.82,18.65);
        vec2 a=abs(u);
        vec2 bevel=vec2(8.64,8.)-a;
        float border=min(bevel.x,bevel.y);
        float handle=length(max(abs(u+vec2(0.,1.06))-vec2(3.38,2.),0.));
        float shineBand=pow(max(0.,1.-abs(r.y-.39)),8.);
        col*=.97+.12*sin(vK.w)+.24*dust.x+.16*noise.y;
        col+=vec3(.06,.061,.047)*shineBand*(.77+.23*dust.r);
        col+=vec3(.025,.04,.044)*(.51+face.y);
        col*=1.-.68*exp(-handle*.88);
        float pixel=max(.018,fwidth(border)*.55);
        float wide=.08+pixel;
        float amp=.1/wide;
        col*=1.-.5*amp*exp(-abs(border-.32)/wide);
        col+=vec3(.061,.082,.066)*amp*exp(-abs(border-.5)/wide);
        col+=vec3(.39,.21,.068)*amp*exp(-abs(border)/wide)*(.77+.53*dust.x);
        // Tarnished lock escutcheon and slot.
        vec2 key=u+vec2(0.,5.);
        float radius=length(key);
        float slot=max(abs(key.x)-.075,abs(key.y)-.423);
        float glint=.41+.35*sin(atan(key.y,key.x)*3.)+.21*noise.y;
        col=mix(col,vec3(.46,.24,.095)*glint,1.-smoothstep(.76-pixel,.85+pixel,radius));
        col+=vec3(.54,.29,.08)*amp*exp(-abs(radius-.62)/(.036+pixel));
        col*=.04+.96*smoothstep(-.01-pixel,.052+pixel,slot);
      }
      if(id==1 && p.x>576.){
        float band=exp(-sq((r.y-.26)*6.));
        col+=pigment*(.67*band+.8*spec+.18*noise.x);
      }
      if(id==4) col+=shine*(.06+f*.29);
      if(id==2) col=albedo*(2.24+.19*sin(clock*2.+.005*p.y));
      if(id==3){
        vec2 uv=(wp.xz-origin.xz)*.002;
        vec2 field=texture2D(grain,uv*.57).rg;
        float nebula=texture2D(grain,uv*.014+vec2(.0012*clock,.00014*clock)).x;
        float stars=pow(field.r,43.)*(.65+.43*sin(2.*clock+field.g*9.));
        col=mix(vec3(.011,.055,.135),vec3(.116,.32,.43),nebula)+vec3(2.6)*stars;
      }
      col*=1.-.41*exp(-abs(p.y)*.125)*(1.-an.y);
      gl_FragColor=vec4(fog(p,col),1.);
      #include <colorspace_fragment>
    }`,
  })
}

function terrazzo(material) {
  const floor = new Reflector(new T.PlaneGeometry(1920, 1440), {
    textureWidth: 704,
    textureHeight: 400,
    multisample: 0,
    clipBias: 0.00004,
    shader: {
      uniforms: {
        ...Reflector.ReflectorShader.uniforms,
        grain: { value: null },
        clock: { value: 0 },
      },
      vertexShader: `uniform mat4 textureMatrix;
      varying vec4 uvw; varying vec3 wp;
      void main(){
        wp=(modelMatrix*vec4(position,1.)).xyz;
        uvw=textureMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
      }`,
      fragmentShader:
        light +
        `
      uniform sampler2D tDiffuse;
      varying vec4 uvw; varying vec3 wp;
      void main(){
        vec3 p=wp-origin;
        vec3 v=normalize(cameraPosition-wp);
        vec2 q=p.xz;
        vec2 uv=uvw.xy/uvw.w;
        vec2 st=vec2(q.x+q.y,q.y-q.x)/57.;
        vec3 coarse=texture2D(grain,q*.0013).xyz-.5;
        vec3 fine=texture2D(grain,q*.028).xyz-.5;
        vec2 index=floor(st);
        float white=mod(index.x+index.y,2.);
        vec3 tile=mix(vec3(.022,.036,.041),vec3(.48,.426,.347),white);
        float veins=sin(17.*coarse.x+q.x*.019+q.y*.11+fine.x);
        tile*=.9+.08*coarse.r+.11*fine.z-.18*pow(max(0.,veins),17.);
        vec2 seam=abs(fract(st)-.5);
        float w=min(.12,length(fwidth(st))*.6);
        float joint=smoothstep(.496-w,.499+w,max(seam.x,seam.y));
        tile=mix(tile,vec3(.024,.027,.031),joint);
        float d=length(q);
        if (d<222.) {
          float spoke=abs(fract(atan(q.x,q.y)*9.549297)-.5)*d;
          float border=min(abs(d-218.),abs(d-183.));
          if(border<2.|| (d<209.&&d>191.&&spoke<4.))tile=vec3(.91,.59,.23);
          else if(d>181.)tile=vec3(.036,.016,.004);
        }
        float lamp=cone(q);
        float shadow=smoothstep(11.,52.,lamp);
        float shaft=p.x<576.?beam(p):0.;
        vec3 color=tile*(.078+amber*(.087+.64*exp(-lamp*.013))+moon*(.19+shaft*.59));
        float f=pow(1.-clamp(v.y,0.,1.),3.);
        vec2 jitter=(coarse.xy+fine.xy*.43)*.003;
        vec2 stepUV=vec2(.0025,.0058)*(1.12-.58*f);
        uv+=jitter;
        vec3 refl=.32*texture2D(tDiffuse,uv).rgb;
        refl+=.17*(texture2D(tDiffuse,uv+stepUV).rgb+texture2D(tDiffuse,uv-stepUV).rgb+
                 texture2D(tDiffuse,uv+stepUV*vec2(1.,-1.)).rgb+texture2D(tDiffuse,uv-stepUV*vec2(1.,-1.)).rgb);
        color=mix(color,refl,(.155+.49*f)*(1.-.56*joint));
        color*=.42+.58*shadow;
        gl_FragColor=vec4(fog(p,color),1.);
        #include <colorspace_fragment>
      }`,
    },
  })
  floor.material.uniforms.grain = material.uniforms.grain
  floor.material.uniforms.clock = material.uniforms.clock
  floor.position.set(960, 0, 0)
  floor.rotation.x = -q
  return floor
}

export function clockCourt(api) {
  const { box, slab, put, cyl, rod, ball, shade, group, material, caption, updates } = api
  group.add(terrazzo(material))
  const wall = (x, z, w, d, h = 944, lo = 0, c = teal, id = 0) => {
    box(x, (h + lo) / 2, z, w, h - lo, d, c, id)
    slab(x, z, w, d, lo, h)
  }
  // Short low passage opens onto a 96 foot nave. Raised galleries and the
  // staircase emerge in silhouette against two rows of brass sconces.
  for (const s of sides) {
    wall(72, s * 52, 144, 10, 112)
    wall(139, s * 382, 10, 670)
    wall(1299, s * 399, 6, 638)
    wall(720, s * 718, 1152, 8)
    box(72, 84, s * 46, 143, 2, 2, gilt, metal)
    box(72, 24, s * 46, 143, 2, 2, gilt, metal)
    box(72, 12, s * 46, 143, 23, 1, bronze)
    for (let x = 29; x < 143; x += 53) box(x, 57, s * 45, 2, 60, 3, gold, metal)
  }
  wall(72, 0, 144, 94, 112, 91)
  wall(139, 0, 10, 94, 944, 112)
  wall(1299, 0, 6, 160, 944, 122)
  for (let x = 29; x < 143; x += 53) box(x, 89, 0, 2, 1.8, 83, warm, luminous)
  box(720, 945, 0, 1164, 4, 1440, onyx, sky)
  // Lantern, suspended glazing bars and an open central oculus.
  for (const r of [152, 227, 302, 377, 455, 609, 715])
    put('tube', 720, 906, 0, r * 2.114, r * 2.114, 155, gold, metal, q)
  for (let i = 0; i < 24; i++) {
    const t = (i * pi) / 12,
      x = Math.cos(t),
      z = Math.sin(t),
      d = Math.min(578 / Math.abs(x), 710 / Math.abs(z))
    rod([720 + 155 * x, 882, 155 * z], [720 + d * x, 914, d * z], 4, gold, metal, true)
    rod([720 + 155 * x, 882, 155 * z], [720 + 155 * x, 913, 155 * z], 3, gilt, metal, true)
  }
  function rail(a, b, h = 37) {
    for (const level of [9, h])
      rod(
        [a[0], a[1] + level, a[2]],
        [b[0], b[1] + level, b[2]],
        level === 9 ? 1.04 : 1.7,
        gold,
        metal,
      )
    const length = Math.hypot(a[0] - b[0], a[2] - b[2]),
      n = Math.ceil(length / 17)
    for (let i = 0; i <= n; i++) {
      const t = i / n
      cyl(
        a[0] * (1 - t) + b[0] * t,
        a[1] * (1 - t) + b[1] * t + h / 2,
        a[2] * (1 - t) + b[2] * t,
        1.85,
        h,
        bronze,
        metal,
      )
    }
    slab(
      (a[0] + b[0]) * 0.5,
      (a[2] + b[2]) * 0.5,
      Math.abs(b[0] - a[0]) + 2,
      Math.abs(b[2] - a[2]) + 2,
      a[1],
      b[1] + h,
    )
  }
  for (const s of sides) {
    // Arcaded loggias. The lower level is walkable, the upper ones repeat
    // far enough up into the dusty volume to lose count.
    for (let j = 0; j < 6; j++) {
      const y = j * 144
      for (let i = -3; i <= 3; i++) {
        const x = 720 + i * 192,
          z = s * 426
        if (!j && Math.abs(i) < 3) {
          wall(x, z, 24, 24, 864, 0, plaster, marble)
          shade(x, 0.18, z, 95, 95, 0.86)
        }
        if (Math.abs(i) < 3) {
          for (const y0 of [7, 104, 116]) {
            box(x, y + y0, z, 32, 9, 32, bronze, metal)
            box(x, y + y0 + 4.66, z, 34, 2, 34, gilt, metal)
          }
          if (j < 2) slab(x, z, 34, 34, y, y + 13, 0, 5.2)
          box(x, y + 76, s * 409, 10, 32, 6, bronze, metal)
          ball(x, y + 82, s * 396, 12, 25, 12, warm, luminous)
          if (j < 2) slab(x, s * 401, 12, 22, y + 60, y + 97)
          for (const dy of [-13, 13]) cyl(x, y + 82 + dy, s * 396, 9, 4, gilt, metal)
        }
        if (i < 3) {
          const a = x + 96
          for (const t of sides) {
            box(a + t * 66, y + 121, z, 55, 30, 21, plaster, marble, 0, 0, t * 0.38)
            box(a + t * 66, y + 105, z, 55, 3, 22, gilt, metal, 0, 0, t * 0.38)
          }
          // The first arch caps continue the landing alongside both
          // flights. Their tops support feet and their undersides stop
          // jumps from below. Leave the open nave side free for a drop.
          box(a, y + 136, z, 192, 15, 26, plaster, marble)
          if (j === 0) slab(a, z, 192, 26, 128.5, 143.5)
          box(a, y + 131, s * 408, 191, 2, 11, gold, metal)
          if (j > 1) {
            box(a, y + 13, z, 158, 21, 6, bronze, metal)
            box(a, y + 29, z, 165, 2, 7, gold, metal)
            for (let k = -5; k <= 5; k++) box(a + 14 * k, y + 22, z, 2, 16, 2, gold, metal)
          }
          box(a, y + 67, s * 706, 96, 130, 13, onyx)
          box(a, y + 79, s * 698, 58, 107, 2, j % 2 === 0 ? teal : bronze)
          box(a, y + 126, s * 696, 56, 2, 3, warm, luminous)
          if (j < 2) slab(a, s * 705, 96, 16, y + 2, y + 132)
        }
      }
      if (j >= 1) {
        const x = j === 1 ? 897 : 720,
          w = j === 1 ? 786 : 1151
        wall(x, s * 562, w, 304, y, y - 8, plaster, marble)
        if (j === 1) {
          rail([504, y, s * 412], [1295, y, s * 412])
          rail([504, y, s * 501], [504, y, s * 712])
          rail([504, y, s * 412], [504, y, s * 415])
        }
      }
    }
    // Keep a clear headway between the arch and the stair. End the
    // inner balustrade two steps early to open onto the marble cap.
    const z = s * 471
    for (let i = 0; i < 24; i++) {
      const x = 222 + i * 12,
        y = 6 + i * 6
      wall(x, z, 12, 61, y, y - 5.95, plaster, marble)
      box(x - 5.1, y + 0.08, z, 1.4, 0.29, 60, gilt, metal)
    }
    for (const t of sides) {
      const v = z + t * 30
      const bays = s === t ? 12 : 11
      for (const level of [7, 37])
        rod([216, level, v], [216 + 24 * bays, level + 12 * bays, v], 1.67, gold, metal)
      for (let i = 0; i <= bays; i++) {
        cyl(216 + 24 * i, 18.5 + i * 12, v, 2.2, 37, bronze, metal)
        if (i < bays) slab(228 + 24 * i, v, 24, 2, 12 * i - 5, 12 * i + 49)
      }
      if (bays === 11) {
        ball(480, 169, v, 4.5, 4.5, 4.5, gilt, metal)
        // Bridge the narrow joint between the nosing and the cap.
        box(492, 142, s * 440, 24, 2.5, 2.1, plaster, marble)
      }
    }
    for (let j = 0; j < 6; j++) {
      const y = j * 144
      for (const side of sides) {
        const x = 720 + side * 572
        for (let i = 1; i < 4; i++) {
          const v = s * (89 + i * 91)
          box(x, y + 70, v, 9, 124, 67, onyx)
          box(x - side * 6, y + 70, v, 6, 119, 57, bronze, metal)
          box(x - side * 11, y + 76, v, 5, 102, 49, teal)
          box(x - side * 13, y + 49, v, 3, 1, 44, gilt, metal)
          box(x - side * 13, y + 53, v, 3, 1, 44, gilt, metal)
          if (i % 2) ball(x - side * 20, y + 81, v, 15, 29, 14, warm, luminous)
          if (!j) {
            slab(x - side * 5, v, 19, 67, 8, 132)
            if (i % 2) slab(x - side * 20, v, 15, 14, 66, 96)
          }
        }
      }
    }
  }
  // A station clock supported by two impossibly thin suspension wires.
  // Both faces are readable from the ground and from the raised galleries.
  const hands = []
  for (const s of sides) rod([720, 779, s * 94], [720, 378, s * 94], 2.3, bronze, metal)
  const rotor = new T.Group()
  group.add(rotor)
  rotor.position.set(720, 272, 0)
  put('dial', 720, 272, 0, 280, 32, 280, bronze, metal, 0, 0, q)
  for (const s of sides) {
    put('dial', 720 + s * 17, 272, 0, 253, 3, 253, warm, luminous, 0, 0, q)
    for (const [r, w] of [
      [280, 105],
      [245, 97],
      [203, 43],
    ])
      put('bezel', 720 + s * 20, 272, 0, r, r, w, gilt, metal, 0, q)
    for (let i = 0; i < 60; i++) {
      const t = (i * pi) / 30,
        l = i % 5 ? 7 : 17
      box(
        720 + s * 20,
        272 + 111 * Math.cos(t),
        111 * Math.sin(t),
        4,
        l,
        l === 7 ? 1.7 : 6,
        onyx,
        0,
        t,
      )
    }
    for (const [len, t, rate] of [
      [72, 1.05, -0.005],
      [98, 3.95, -0.06],
      [112, 2.64, 0.81],
    ]) {
      const hand = new T.Group(),
        g = new T.Mesh(
          new T.BoxGeometry(4, len, len === 112 ? 1.8 : 7),
          new T.MeshBasicMaterial({ color: len === 112 ? 0x9f2615 : 0x201918 }),
        )
      hand.position.x = s * (23 + (hands.length % 3) * 4)
      g.position.y = len * 0.36
      hand.add(g)
      rotor.add(hand)
      hands.push({ hand, t, rate, s })
    }
  }
  put('dial', 720, 272, 0, 19, 72, 19, gold, metal, 0, 0, q)
  const pendulum = new T.Group()
  pendulum.position.set(720, 155, 0)
  group.add(pendulum)
  const brass = new T.MeshStandardMaterial({ color: gilt, roughness: 0.24, metalness: 0.35 })
  const weight = new T.Mesh(new T.SphereGeometry(15, 36, 22), brass)
  const chain = new T.Mesh(new T.CylinderGeometry(1.1, 1.1, 57, 12), brass)
  chain.position.y = -28
  weight.position.y = -57
  pendulum.add(weight, chain)
  // The low point of the swinging bob is just above a standing player.
  // Keep its swept volume clear of a jump even on a slow frame.
  slab(720, 0, 30, 84, 83, 128)
  updates.push((t) => {
    if (!group.visible) return
    for (const a of hands) a.hand.rotation.x = (a.t + t * a.rate) * a.s
    pendulum.rotation.x = Math.sin(t * 1.17) * 0.48
  })
  // One atlas and a single batch for the hand-stamped tags.
  const tags = document.createElement('canvas')
  tags.width = 2048
  tags.height = 1024
  const ink = tags.getContext('2d'),
    verts = [],
    coords = []
  ink.font = 'bold 33px monospace'
  ink.textAlign = 'center'
  let unit = 0
  function brassLabel(x, y, z, sign) {
    const u = unit % 24,
      v = Math.floor(unit / 24)
    const w = 84,
      h = 54
    ink.fillStyle = '#cfac68'
    ink.fillRect(u * w, v * h, w, h)
    ink.fillStyle = '#332016'
    ink.fillText(String(100 + unit), u * w + w / 2, v * h + 38)
    for (const [a, b] of [
      [0, 0],
      [1, 0],
      [0, 1],
      [1, 1],
      [0, 1],
      [1, 0],
    ]) {
      verts.push(x, y + (b - 0.5) * 1.9, z - sign * (a - 0.5) * 3.17)
      coords.push(
        ((u + a) * w + 1 - a * 2) / tags.width,
        1 - ((v + 1 - b) * h - 1 + b * 2) / tags.height,
      )
    }
    unit++
  }
  // Counter for keys no one ever seems to collect. Numbered pigeonholes
  // and a small return maze full of brass grilles on both sides.
  for (const s of sides) {
    wall(1608, s * 414, 624, 10, 134)
    wall(1350, s * 89, 106, 12, 135, 0, bronze, metal)
    for (let i = 0; i < 3; i++) {
      const x = 1432 + i * 162,
        z = s * (i % 2 ? 270 : 160)
      box(x, 64.5, z, 18, 129, 211, bronze)
      slab(x, z, 27.5, 211, 0, 129)
      // Centre each front between its two brass stiles. The old recessed
      // strips disappeared behind the drawer shoulders at raking angles.
      for (const a of sides) {
        for (let k = -3.5; k <= 3.5; k++) {
          put('bevel', x + 11.3 * a, 63, z + k * 29, 4.9, 116, 2.15, 0x967346, metal)
        }
        for (const h of [5, 121]) box(x + 11.55 * a, h, z, 5.4, 2.4, 207, bronze, metal)
        for (let k = -3; k <= 3; k++) {
          const v = z + k * 29
          for (let j = 0; j < 5; j++) {
            const y = 22 + 21 * j,
              z = v
            const extension = (k * 43 + j * 3 + i * 7) % 17 === 0 ? 3.5 : 0
            const offset = x + (13 + extension) * a
            box(x + 10.5 * a, y, z, 3, 20, 21, onyx)
            put(
              'bevel',
              x + (11 + extension * 0.5) * a,
              y,
              z,
              4 + extension,
              18.65,
              19.82,
              0x286065,
              5,
            )
            box(offset + 0.08 * a, y - 0.58, z, 0.19, 4.17, 6.83, onyx)
            put('bevel', offset + 0.32 * a, y, z, 0.53, 3.12, 6.47, bronze, metal)
            put('bevel', offset + 0.77 * a, y + 1.24, z, 1.66, 0.65, 6.9, gilt, metal)
            brassLabel(offset + 0.72 * a, y - 0.24, z, a)
            for (const b of sides)
              ball(offset + 0.63 * a, y, z + b * 2.57, 0.24, 0.41, 0.41, gilt, metal)
          }
        }
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(coords, 2))
  const map = new T.CanvasTexture(tags)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  group.add(new T.Mesh(geo, new T.MeshBasicMaterial({ map, color: 0xd1bba1 })))
  wall(1915, 0, 10, 828, 135)
  wall(1608, 0, 621, 823, 139, 131)
  for (let i = 0; i < 5; i++)
    for (let j = -3; j <= 3; j++) {
      const x = 1380 + i * 108,
        z = j * 108
      box(x, 130, z, 21, 3, 5, warm, luminous)
    }
  wall(1792, 0, 28, 109, 42, 0, bronze)
  box(1792, 43, 0, 32, 2, 111, plaster, marble)
  box(1792, 26, 0, 30, 1, 109, gilt, metal)
  caption(1776, 28, 0, 46, 'CHECK OUT', 'PLEASE KEEP YOUR KEY', '#161712', '#f1cc92', -q)
  for (const v of [-32, 32]) {
    cyl(1792, 45, v, 10, 2, gold, metal)
    ball(1792, 47, v, 8, 6, 8, gold, metal)
    cyl(1792, 51, v, 2, 4, bronze, metal)
  }
}
