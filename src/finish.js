import { drain, beadCount } from './drain.js'
// Linear-HDR resolve. A reduced-resolution light pyramid models the broad
// shoulder around high luminance sources without blurring the base image.
import * as T from 'three'
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js'
const vertexShader = 'varying vec2 uv0; void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}'
function stage(uniforms, fragmentShader) {
  return new FullScreenQuad(
    new T.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms,
      depthTest: false,
      depthWrite: false,
    }),
  )
}
const target = () => new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, depthBuffer: false })
export class Finish extends Pass {
  constructor() {
    super()
    this.levels = Array.from({ length: 5 }, target)
    this.down = stage(
      { src: { value: null }, px: { value: new T.Vector2() }, first: { value: false } },
      `
      varying vec2 uv0;
      uniform sampler2D src;
      uniform vec2 px;
      uniform bool first;
      void main(){
        vec2 d=px*.84;
        vec3 c=texture2D(src,uv0).rgb*4.;
        c+=texture2D(src,uv0+d).rgb+texture2D(src,uv0-d).rgb;
        d.y=-d.y;
        c+=texture2D(src,uv0+d).rgb+texture2D(src,uv0-d).rgb;
        c=clamp(c*.125,0.,8.);
        if(first)c*=smoothstep(.58,1.75,max(max(c.r,c.g),c.b));
        gl_FragColor=vec4(c,1.);
      }`,
    )
    this.final = stage(
      {
        src: { value: null },
        a: { value: this.levels[1].texture },
        b: { value: this.levels[2].texture },
        c: { value: this.levels[3].texture },
        d: { value: this.levels[4].texture },
        walk: { value: 0 },
        away: { value: 0 },
        lens: { value: new T.Vector4(-1, 0, 0, 0) },
        beads: { value: new Float32Array(4 * beadCount) },
        night: { value: 0 },
      },
      `
      varying vec2 uv0;
      uniform sampler2D src,a,b,c,d;
      uniform float walk,night,away;
      ${drain}
      vec3 spread(sampler2D t){
        vec2 s=.73/vec2(textureSize(t,0));
        return .25*(texture2D(t,uv0+s).rgb+texture2D(t,uv0-s).rgb+texture2D(t,uv0+vec2(s.x,-s.y)).rgb+texture2D(t,uv0+vec2(-s.x,s.y)).rgb);
      }
      void main(){
        vec3 col=max(texture2D(src,uv0).rgb,0.);
        // Local contrast with a luminance-dependent limit on bright edges.
        vec2 dx=vec2(1.,0.)/vec2(textureSize(src,0));
        vec2 dy=vec2(0.,1.)/vec2(textureSize(src,0));
        vec3 around=.25*(texture2D(src,uv0+dx).rgb+texture2D(src,uv0-dx).rgb+
                          texture2D(src,uv0+dy).rgb+texture2D(src,uv0-dy).rgb);
        vec3 limit=.08*col;
        col+=walk*clamp((col-around)*(.4-.25*away),-limit,limit);
        if(away>.0001){
          // Very fine rails glint most on diagonals. Resolve the local
          // edge along its tangent in perceptual space. Preserve signage.
          vec3 nw=texture2D(src,uv0-.71*(dx+dy)).rgb;
          vec3 se=texture2D(src,uv0+.71*(dx+dy)).rgb;
          vec3 ne=texture2D(src,uv0+.71*(dx-dy)).rgb;
          vec3 sw=texture2D(src,uv0-.71*(dx-dy)).rgb;
          vec3 l=vec3(.2126,.7152,.0722);
          vec4 y=sqrt(max(vec4(dot(nw,l),dot(se,l),dot(ne,l),dot(sw,l)),vec4(.0001)));
          vec2 g=vec2((y.w+y.y)-(y.x+y.z),(y.x+y.w)-(y.y+y.z));
          float grad=length(g);
          vec2 tangent=g/(grad+.011)*(dx+dy)*.63;
          vec3 edge=.5*(texture2D(src,uv0+tangent).rgb+texture2D(src,uv0-tangent).rgb);
          col=mix(col,edge,.46*away*smoothstep(.058,.24,grad));
        }
        vec3 glow=spread(a)*.22+spread(b)*.25+spread(c)*.27+spread(d)*.26;
        col+=glow*(mix(.025,.054+.054*night,walk)+away*.139);
        vec2 p=uv0-.5;
        col*=1.-walk*dot(p,p)*(.44+.46*night-away*.21);
        if(away>.001){
          vec3 previous=col;
          // Preserve shadow detail under the catwalks. On the edges of the
          // frame split very bright highlights by a fraction of a pixel.
          vec2 shift=p*dot(p,p)*2./vec2(textureSize(src,0));
          col.rb+=.48*(vec2(texture2D(src,uv0+shift).r,texture2D(src,uv0-shift).b)-texture2D(src,uv0).rb);
          col=draining(uv0,col);
          // Compress toe and protect the warm practicals at the top of
          // the curve. Keep midtone material colors under mixed lighting.
          vec3 print=col*vec3(1.045,1.02,1.022);
          float y=dot(print,vec3(.2126,.7152,.0722));
          col=print*mix(.48,1.07,smoothstep(.006,.53,y))+vec3(.0025,.0025,.003);
          col=mix(previous,col,away);
        }
        // A gentle toe, then a continuous highlight shoulder. Recover neutral
        // whites only at the top end, preserving warm light on shaded walls.
        col=max(vec3(0.),col-.0025*walk);
        vec3 high=max(col-.47,vec3(0.));
        vec3 film=min(col,vec3(.47))+.53*high/(.53+high);
        col=mix(min(col,1.),film,walk);
        // Keep fine dark texture above the display black point.
        col+=walk*night*.027*sqrt(col)*(1.-col);
        col=mix(col,vec3(dot(col,vec3(.2126,.7152,.0722))),walk*.065*(1.-night));
        gl_FragColor=sRGBTransferOETF(vec4(col,1.));
        gl_FragColor.rgb+=(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)*(1.+away*3.5)/255.;
      }`,
    )
  }
  update(walk, night, away = false, lens = null) {
    const film = this.final.material.uniforms.lens.value
    if (lens && lens.x >= 0) {
      film.copy(lens)
      this.final.material.uniforms.beads.value = lens.beads
    } else film.x = -1
    this.final.material.uniforms.away.value = Number(away)
    this.final.material.uniforms.walk.value = walk ? 1 : 0
    this.final.material.uniforms.night.value = night
  }
  // Devices without a floating-point color target render directly to
  // the display. Only copy that buffer while the lens is actually wet.
  directLens(renderer, lens) {
    if (!lens || lens.x < 0) return
    const { width: w, height: h } = renderer.domElement
    if (!this.lensPass) {
      this.lensPass = stage(
        { src: { value: null }, lens: { value: null }, beads: { value: null } },
        `
        varying vec2 uv0;
        uniform sampler2D src;
        ${drain}
        void main(){
          vec3 dry=texture2D(src,uv0).rgb;
          gl_FragColor=vec4(draining(uv0,dry),1.);
        }`,
      )
    }
    const u = this.lensPass.material.uniforms
    if (u.src.value?.image.width !== w || u.src.value?.image.height !== h) {
      u.src.value?.dispose()
      u.src.value = new T.FramebufferTexture(w, h)
      u.src.value.magFilter = u.src.value.minFilter = T.LinearFilter
    }
    u.lens.value = lens
    u.beads.value = lens.beads
    renderer.copyFramebufferToTexture(u.src.value)
    this.lensPass.render(renderer)
  }
  setSize(w, h) {
    for (const level of this.levels) {
      w = Math.max(1, w >> 1)
      h = Math.max(1, h >> 1)
      level.setSize(w, h)
    }
  }
  render(renderer, write, read) {
    let source = read
    const u = this.down.material.uniforms
    for (const level of this.levels) {
      u.src.value = source.texture
      u.px.value.set(1 / source.width, 1 / source.height)
      u.first.value = source === read
      renderer.setRenderTarget(level)
      this.down.render(renderer)
      source = level
    }
    this.final.material.uniforms.src.value = read.texture
    renderer.setRenderTarget(this.renderToScreen ? null : write)
    this.final.render(renderer)
  }
  dispose() {
    for (const level of this.levels) level.dispose()
    this.lensPass?.material.uniforms.src.value?.dispose()
    for (const pass of [this.down, this.final, this.lensPass]) {
      if (!pass) continue
      pass.material.dispose()
      pass.dispose()
    }
  }
}
