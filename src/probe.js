import * as T from 'three'

// Local parallax-corrected reflection for the living room. Amortise a refresh
// across six frames and only swap in complete cubes. No capture on orbit.
export function roomProbe(renderer, scene, redraw) {
  const target = () =>
    new T.WebGLCubeRenderTarget(256, {
      type: T.HalfFloatType,
      generateMipmaps: true,
      minFilter: T.LinearMipmapLinearFilter,
    })
  let front = target(),
    back = target(),
    face = 0,
    done = '',
    start = ''
  const cam = new T.CubeCamera(1, 5000, back)
  cam.position.set(113, 56, 229)
  cam.coordinateSystem = renderer.coordinateSystem
  cam.updateCoordinateSystem()
  cam.updateMatrixWorld(true)
  const uniforms = {
    roomCube: { value: null },
    priorRoom: { value: null },
    probeBlend: { value: 1 },
    probeReady: { value: 0 },
  }
  let fade = 0
  let previousNight = 0
  function prepare(enabled, night) {
    uniforms.probeReady.value =
      enabled && done ? Math.max(0, 1 - Math.abs(night - previousNight) * 3) : 0
  }
  function update(enabled, key, night, playing) {
    // Don't start rendering new faces into the outgoing cube until it
    // has faded out, including when reversing a moving object rapidly.
    if (fade) {
      const t = T.MathUtils.smoothstep(performance.now(), fade, fade + 208)
      uniforms.probeBlend.value = t
      if (t < 1) {
        redraw()
        return
      }
      fade = 0
      uniforms.priorRoom.value = null
      redraw()
    }
    if (!enabled || playing) {
      face = 0
      return
    }
    if (key === done) {
      face = 0
      return
    }
    if (key !== start) {
      face = 0
      start = key
    }
    // Render after the main view. Depth and occlusion caches are already current.
    back.texture.generateMipmaps = face === 5
    renderer.setRenderTarget(back, face)
    renderer.render(scene, cam.children[face])
    renderer.setRenderTarget(null)
    if (++face === 6) {
      const t = front
      front = back
      back = t
      if (done && Math.abs(night - previousNight) < 0.16) {
        fade = performance.now()
        uniforms.probeBlend.value = 0
        uniforms.priorRoom.value = back.texture
      }
      uniforms.roomCube.value = front.texture
      previousNight = night
      face = 0
      done = start
    }
    redraw()
  }
  return { uniforms, prepare, update }
}
