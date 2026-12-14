import * as T from 'three'
import { home } from './kit.js'

// Filterable radial depth moments. Capture only opaque apartment geometry,
// keeping shades and diffusers out of their own shadow maps. No dependence
// on eye position, solar time or the direction of the overhead sun.
export function lampShadows(renderer, scene, redraw, lamps) {
  const depth = new T.ShaderMaterial({
    side: T.DoubleSide,
    vertexShader: `varying vec3 direction;
     void main(){
       vec4 p=modelMatrix*vec4(position,1.);
       direction=p.xyz-cameraPosition;
       gl_Position=projectionMatrix*viewMatrix*p;
     }`,
    fragmentShader: `varying vec3 direction;
     void main(){
       float d=length(direction)/256.;
       gl_FragColor=vec4(d,d*d,0.,1.);
     }`,
  })
  const uniforms = {
    shadowReady: { value: 0 },
    priorLamp: { value: null },
    lampSwap: { value: -1 },
    lampBlend: { value: 1 },
  }
  const sources = lamps.map(({ light }, i) => {
    const target = new T.WebGLCubeRenderTarget(512, {
      format: T.RGFormat,
      type: T.HalfFloatType,
      generateMipmaps: true,
      minFilter: T.LinearMipmapLinearFilter,
    })
    const eye = new T.CubeCamera([6, 8, 1.6][i], 214, target)
    eye.layers.set(2)
    uniforms['depthLamp' + i] = { value: target.texture }
    return { eye, light, populated: false }
  })
  // Capture into a spare cube. The other two lamps keep their shadows
  // throughout, including the frames spent rebuilding this one.
  let spare = sources[0].eye.renderTarget.clone()
  let transition = 0,
    last,
    slot = 0
  function update(enabled, version) {
    if (!enabled) {
      uniforms.shadowReady.value = 0
      return
    }
    const now = performance.now()
    if (transition) {
      const t = T.MathUtils.smoothstep(now, transition, transition + 158)
      uniforms.lampBlend.value = t
      if (t < 1) {
        redraw()
        return
      }
      uniforms.lampSwap.value = -1
      uniforms.priorLamp.value = null
      transition = 0
    }
    if (version !== last) {
      last = version
      slot = 0
      home.traverse((m) => {
        if (
          m.isMesh &&
          !m.material.transparent &&
          !m.material.defines?.OPAL &&
          !m.material.defines?.SILK
        )
          m.layers.enable(2)
      })
    }
    if (slot < 3) {
      const i = slot++
      const { eye, light, populated } = sources[i]
      const prior = eye.renderTarget
      if (populated) eye.renderTarget = spare
      const bg = scene.background,
        override = scene.overrideMaterial,
        needs = renderer.shadowMap.needsUpdate
      try {
        scene.background = new T.Color(0xffffff)
        scene.overrideMaterial = depth
        renderer.shadowMap.needsUpdate = false
        eye.position.copy(light)
        eye.update(renderer, scene)
        if (populated) {
          spare = prior
          uniforms.priorLamp.value = spare.texture
          uniforms.lampSwap.value = i
          uniforms.lampBlend.value = 0
          uniforms['depthLamp' + i].value = eye.renderTarget.texture
          transition = now
        }
        sources[i].populated = true
      } finally {
        renderer.shadowMap.needsUpdate = needs
        scene.background = bg
        scene.overrideMaterial = override
      }
      redraw()
    }
    if (sources.every((s) => s.populated)) uniforms.shadowReady.value = 1
  }
  return { uniforms, update }
}
