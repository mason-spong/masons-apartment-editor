import Photons from './photons.worker.js?worker&inline'
import { loading } from './fieldKit.js'
import { items } from './kit.js'
// A cell is a few hundred instanced fittings. Yield between cells to keep
// the camera and the sound clock advancing during construction.
function assemble(builder, index) {
  return new Promise((resolve, reject) => {
    function more() {
      try {
        const start = performance.now(),
          stop = start + 2.5
        do {
          const next = builder.next()
          if (next.done) {
            resolve(next.value)
            return
          }
        } while (performance.now() < stop)
        if (performance.now() - start > 6) loading('build slice', index, performance.now() - start)
        requestAnimationFrame(more)
      } catch (error) {
        reject(error)
      }
    }
    requestAnimationFrame(more)
  })
}
function traceLight() {
  const job = {pending: true}
  let worker, timer
  function finish(bytes) {
    if (!job.pending) return
    clearTimeout(timer)
    worker?.terminate()
    job.bytes = bytes
    job.pending = false
  }
  try {
    worker = new Photons()
    timer = setTimeout(() => finish(), 3500)
    worker.onmessage = e => finish(e.data)
    worker.onerror = e => { e.preventDefault(); finish() }
  } catch { finish() }
  return job
}
const sources = [
  () => import('./liminal.js').then((m) => assemble(m.constructCells(items, traceLight()), 0)),
  () => import('./gallery.js').then((m) => assemble(m.constructGallery(), 1)),
  () => import('./abyss.js').then((m) => assemble(m.constructAbyss(), 2)),
]
const pending = [],
  cache = []
export function district(i) {
  return cache[i]
}
export function prepare(i) {
  if (i < 0 || i >= sources.length) return
  if (!pending[i]) {
    const start = performance.now()
    loading('begin', i, 0)
    pending[i] = sources[i]()
      .then((w) => {
        w.gallery = i === 1
        w.abyss = i === 2
        loading('ready', i, performance.now() - start)
        cache[i] = w
        return w
      })
      .catch((err) => {
        console.error('District unavailable', i, err)
        pending[i] = null
      })
  }
  return pending[i]
}

// Link one variant at a time during the approach, while the new district is
// still behind walls. Match the linear render target used by the doorway.
// compileAsync starts the GL job synchronously. Restore the current buffer
// immediately, before yielding back to the game loop.
const staged = new WeakSet()
export async function stagePrograms(world, renderer, camera, target, index) {
  if (!world || staged.has(world) || !renderer.extensions.has('KHR_parallel_shader_compile')) return
  staged.add(world)
  const queue = new Map()
  const maps = new Set()
  world.scene.traverse((o) => {
    const m = o.material
    if (!m || o.children.length) return
    // Submit static texture uploads ahead of first sight, one per frame.
    // Dynamic render targets and video frames belong to their render passes.
    function collect(t) {
      if (t?.isTexture && !t.isRenderTargetTexture && !t.isVideoTexture && t.image && t.version > 0) maps.add(t)
    }
    collect(m.map)
    if (!m.isShaderMaterial) return
    for (const u of Object.values(m.uniforms)) collect(u?.value)
    const key = [
      m.vertexShader,
      m.fragmentShader,
      !!o.isInstancedMesh,
      JSON.stringify(m.defines),
    ].join('|')
    if (!queue.has(key)) queue.set(key, o)
  })
  const uploads = maps.values()
  for (const mesh of queue.values()) {
    await new Promise(requestAnimationFrame)
    if (renderer.getContext().isContextLost()) return
    const texture = uploads.next().value
    if (texture) renderer.initTexture(texture)
    const start = performance.now()
    const prev = renderer.getRenderTarget()
    let job
    try {
      renderer.setRenderTarget(target)
      job = renderer.compileAsync(mesh, camera, world.scene)
    } finally {
      renderer.setRenderTarget(prev)
    }
    await job
    loading('shader ready', index, performance.now() - start)
  }
  for (const texture of uploads) {
    await new Promise(requestAnimationFrame)
    if (renderer.getContext().isContextLost()) break
    renderer.initTexture(texture)
  }
}
