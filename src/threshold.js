// Each threshold owns a local coordinate frame at the midpoint of the sill.
// Positions, directions, velocity and the preview camera use the same mapping.
import * as T from 'three'
export function distance(p, a) {
  return (p.x - a.x) * a.nx + (p.z - a.z) * a.nz
}
export function lateral(p, a) {
  return (p.x - a.x) * a.nz - (p.z - a.z) * a.nx
}
export function mapVector(v, a, b, flip) {
  const f = -(v.x * a.nx + v.z * a.nz),
    s = (v.x * a.nz - v.z * a.nx) * (flip ? 1 : -1)
  v.x = f * b.nx + s * b.nz
  v.z = f * b.nz - s * b.nx
  return v
}
export function transfer(cam, a, b, flip, velocity) {
  const p = cam.position
  p.x -= a.x
  p.z -= a.z
  mapVector(p, a, b, flip)
  p.x += b.x
  p.z += b.z
  p.y += b.y - a.y
  const yaw = cam.rotation.y
  const forward = mapVector({ x: -Math.sin(yaw), z: -Math.cos(yaw) }, a, b, flip)
  cam.rotation.set(cam.rotation.x, Math.atan2(-forward.x, -forward.z), 0, 'YXZ')
  if (velocity) mapVector(velocity, a, b, flip)
  cam.updateMatrixWorld()
}
export function intersects(p, q, a) {
  const d = distance(p, a),
    e = distance(q, a)
  if (d < 0 || e > 0 || d === e) return false
  const t = d / (d - e),
    h = T.MathUtils.lerp(p.y, q.y, t) - a.y
  return (
    h > 0.01 &&
    h < a.h &&
    Math.abs(T.MathUtils.lerp(lateral(p, a), lateral(q, a), t)) < a.w * 0.5 - 0.3
  )
}
// Replace the near plane with the far side of the jamb. Unlike a fixed
// near distance this also clips the back of the wall at grazing angles.
function trim(cam, b) {
  const plane = new T.Plane(new T.Vector3(b.nx, 0, b.nz), -b.nx * b.x - b.nz * b.z - 0.035)
  plane.applyMatrix4(cam.matrixWorldInverse)
  const clip = new T.Vector4(...plane.normal.toArray(), plane.constant)
  const m = cam.projectionMatrix,
    e = m.elements
  const corner = new T.Vector4(Math.sign(clip.x), Math.sign(clip.y), 1, 1).applyMatrix4(
    cam.projectionMatrixInverse,
  )
  const denom = clip.dot(corner)
  if (denom < 1e-6) return
  clip.multiplyScalar(2 / denom)
  e[2] = clip.x
  e[6] = clip.y
  e[10] = clip.z + 1
  e[14] = clip.w
  cam.projectionMatrixInverse.copy(m).invert()
}
export function windowPass(renderer) {
  const proxy = new T.PerspectiveCamera(),
    frustum = new T.Frustum(),
    matrix = new T.Matrix4()
  const rt = new T.WebGLRenderTarget(480, 270, {
    type: renderer.extensions.has('EXT_color_buffer_float') ? T.HalfFloatType : T.UnsignedByteType,
  })
  // Match the main pass on the last stretch. A single sample made thin
  // wires disappear and reappear on the exact frame the camera crossed.
  const gl = renderer.getContext()
  const format = rt.texture.type === T.HalfFloatType ? gl.RGBA16F : gl.RGBA8
  const samples =
    gl.getInternalformatParameter(gl.RENDERBUFFER, format, gl.SAMPLES)?.find((n) => n <= 4) ?? 0
  const material = new T.ShaderMaterial({
    uniforms: {
      visibility: { value: 1 },
      image: { value: rt.texture },
      spill: { value: 0 },
      mirrored: { value: false },
    },
    // Clamping individual vertices to the near plane tips the whole depth
    // surface into the backing wall while passing through at an angle.
    // Clip in XY only, then write the true depth per pixel.
    vertexShader: `varying vec4 screen;
      void main(){screen=projectionMatrix*modelViewMatrix*vec4(position,1.);
      gl_Position=screen;
      gl_Position.z=0.;}`,
    fragmentShader: `uniform sampler2D image;uniform float visibility;uniform bool mirrored;uniform float spill;varying vec4 screen;
      void main(){vec2 uv=screen.xy/screen.w*.5+.5;
      gl_FragDepth=clamp(screen.z/screen.w*.5+.5,0.00002,1.);
      if(mirrored)uv.x=1.-uv.x;
      gl_FragColor=vec4(texture2D(image,uv).rgb*(1.+spill*1.42)+vec3(.036,.054,.058)*spill,1.);
      gl_FragColor.rgb=mix(vec3(.019,.021,.016),gl_FragColor.rgb,visibility);
      #include <colorspace_fragment>
      }`,
  })
  const pane = new T.Mesh(new T.PlaneGeometry(), material)
  pane.frustumCulled = false
  pane.visible = false
  pane.layers.set(4)
  // Limit expensive fragment work to the projected opening. Keep the full
  // projection so water reflections and gl_FragCoord use normal screen UVs.
  const corner = new T.Vector4()
  let full = false,
    lastDoor
  function crop(w, h, flip) {
    let l = 1,
      r = -1,
      b = 1,
      t = -1
    matrix.multiply(pane.matrixWorld)
    for (let i = 0; i < 4; i++) {
      corner.set((i & 1) - 0.5, (i >> 1) - 0.5, 0, 1).applyMatrix4(matrix)
      if (corner.w <= 0.01) {
        // Camera straddles the plane. Projecting a rear corner can invert
        // the bounds and clip the last few inches of the approach.
        rt.scissor.set(0, 0, w, h)
        rt.scissorTest = false
        return true
      }
      const x = ((flip ? -1 : 1) * corner.x) / corner.w,
        y = corner.y / corner.w
      l = Math.min(l, x)
      r = Math.max(r, x)
      b = Math.min(b, y)
      t = Math.max(t, y)
    }
    const x = Math.max(0, Math.floor(((l + 1) * w) / 2) - 4)
    const y = Math.max(0, Math.floor(((b + 1) * h) / 2) - 4)
    const right = Math.min(w, Math.ceil(((r + 1) * w) / 2) + 4)
    const top = Math.min(h, Math.ceil(((t + 1) * h) / 2) + 4)
    if (x >= right || y >= top) return false
    rt.scissor.set(x, y, right - x, top - y)
    rt.scissorTest = true
    return true
  }
  return {
    hide() {
      pane.visible = false
    },
    render(camera, origin, a, target, b, flip, stage) {
      if (!target || !b) return
      const dist = distance(camera.position, a)
      if (dist < -0.001 || dist > (a.range ?? 1300)) return
      const facing = a.nx * camera.matrixWorld.elements[8] + a.nz * camera.matrixWorld.elements[10]
      if (facing < -0.999 && dist >= 0) return
      if (pane.parent !== origin) origin.add(pane)
      // Interior light emerges through the hall mist before the threshold
      // fills the frame. Use radial distance, matching the portal cull.
      material.uniforms.visibility.value = a.mist
        ? 1 -
          T.MathUtils.smoothstep(
            Math.hypot(camera.position.x - a.x, camera.position.z - a.z),
            350,
            740,
          )
        : 1
      pane.position.set(a.x, a.y + a.h / 2, a.z)
      pane.scale.set(a.w, a.h, 1)
      pane.rotation.y = Math.atan2(a.nx, a.nz)
      pane.updateMatrixWorld()
      frustum.setFromProjectionMatrix(
        matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
      )
      if (dist > 2 && !frustum.intersectsObject(pane)) return
      camera.layers.enable(4)
      proxy.copy(camera, false)
      proxy.layers.set(0)
      transfer(proxy, a, b, flip)
      trim(proxy, b)
      // The curtain frames the bright walkway well before the door fills
      // the screen. Keep its fine rail, string and floor glints sampled
      // from the start of the aisle, including at the first red seats.
      // Hysteresis prevents reallocating multisample buffers while hovering
      // near the quality boundary. Cap both dimensions on portrait screens.
      const edge = a.spill ? 320 : 128
      full = dist < edge + (lastDoor === target && full ? 48 : 0)
      lastDoor = target
      const size = renderer.domElement
      const scale = Math.min(1, (full ? 2560 : 960) / Math.max(size.width, size.height))
      const w = Math.max(1, Math.round(size.width * scale)),
        h = Math.max(1, Math.round(size.height * scale))
      const count = full ? samples : 0
      if (rt.samples !== count) {
        rt.dispose()
        rt.samples = count
      }
      rt.setSize(w, h)
      if (!crop(w, h, flip)) return
      const previous = renderer.getRenderTarget(),
        shadow = renderer.shadowMap.needsUpdate
      let restore
      try {
        restore = stage?.(proxy, b)
        renderer.shadowMap.needsUpdate = false
        renderer.setRenderTarget(rt)
        renderer.render(target, proxy)
        material.uniforms.spill.value = a.spill ? T.MathUtils.smoothstep(dist, 48, 312) * 0.52 : 0
        material.uniforms.mirrored.value = flip
        pane.visible = true
      } finally {
        restore?.()
        renderer.setRenderTarget(previous)
        renderer.shadowMap.needsUpdate = shadow
      }
    },
  }
}
