import { captureTools, capturing } from './fieldKit.js'
import { sound } from './sound.js'
import { roomProbe } from './probe.js'
import { Finish } from './finish.js'
import { siteLight } from './siteLight.js'
import { buildExterior } from './exterior.js'
import { skyDome } from './sky.js'
import { solarDay, localClock, FRONT } from './solar.js'
import { lighting } from './lighting.js'
import { connectParts, advanceParts } from './motion.js'
import { cutaway } from './cutaway.js'
import { mirrors } from './mirrors.js'
import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { N8AOPass } from 'n8ao'
import { home, items, actions, extras, batch } from './kit.js'
import { moveCamera, withinReach } from './navigation.js'
import { wallSwitches } from './wallSwitches.js'
import { build, ceilings } from './architecture.js'
import wet from './wet.js'
import living from './living.js'
import bedrooms from './bedrooms.js'

export const $ = (s) => document.querySelector(s)
export const rooms = {
  'All rooms': [198, 164, 435, 365, 113, 160, 0],
  Living: [114, 224, 187, 226, 102, 144, -0.29],
  Kitchen: [80, 62, 174, 149, 93, 91, 3.98],
  Hall: [192, 140, 140, 103, 157, 148, 1.85],
  Bath: [204, 49, 100, 114, 207, 82, 3.07],
  Sewing: [322, 70, 171, 159, 291, 114, 2.82],
  Bedroom: [269, 238, 165, 151, 220, 181, 0.61],
  'En suite': [369, 236, 79, 148, 347, 221, 1.37],
}
export const scene = new T.Scene()
const stage = $('#stage')
export const canvas = document.createElement('canvas')
canvas.addEventListener('webglcontextcreationerror', () => window.apartmentFailed?.())
export const renderer = new T.WebGLRenderer({
  canvas,
  antialias: true,
  preserveDrawingBuffer: true,
  powerPreference: 'high-performance',
})
stage.append(canvas)
canvas.tabIndex = -1
canvas.setAttribute('aria-label', 'Apartment viewer')
export const compact = matchMedia('(max-width: 800px), (max-height: 560px)')
renderer.shadowMap.enabled = true
// Reuse the depth map between model or sunlight changes when navigating.
renderer.shadowMap.autoUpdate = false
renderer.shadowMap.type = T.PCFSoftShadowMap
const pmrem = new T.PMREMGenerator(renderer)
const studio = new RoomEnvironment()
scene.environment = pmrem.fromScene(studio, 0.032).texture
scene.environmentIntensity = 0.37
pmrem.dispose()
studio.dispose()
scene.background = new T.Color('#eff0ec')
const sun = new T.DirectionalLight(0xfff2df, 1.36)
sun.position.set(23, 510, 593)
sun.target.position.set(193, 45, 155)
sun.castShadow = true
sun.shadow.mapSize.set(2048, 2048)
Object.assign(sun.shadow.camera, {
  left: -303,
  right: 303,
  top: 304,
  bottom: -304,
  near: 5,
  far: 8500,
})
sun.shadow.bias = -0.000022
sun.shadow.normalBias = 0.24
const sky = new T.HemisphereLight(0xfffcf8, 0xffebd9, 0.85)
scene.add(sun, sun.target, sky)
const bounce = new T.DirectionalLight(0xe3f0ff, 0.39)
bounce.position.set(200, 250, -330)
scene.add(bounce)
const ground = new T.Mesh(new T.PlaneGeometry(8000, 8000), new T.ShadowMaterial({ opacity: 0.125 }))
ground.rotation.x = -Math.PI / 2
ground.position.y = -4.15
ground.receiveShadow = true
scene.add(ground, home)
build()
wet()
living()
bedrooms()
const switches = wallSwitches()
const lampHeads = items.filter(o => o.headTarget)
const headPoint = new T.Vector3()
connectParts()
for (const o of items) {
  batch(o)
  const bounds = new T.Box3()
  o.updateMatrixWorld(true)
  o.traverse((m) => {
    if (!m.isMesh || m.userData.soft) return
    if (!m.geometry.boundingBox) m.geometry.computeBoundingBox()
    bounds.union(m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld))
  })
  o.size = bounds.getSize(new T.Vector3())
  if (
    !['shell', 'equipment'].includes(o.userData.layer) &&
    bounds.max.y > 14 &&
    bounds.min.y < 38 &&
    Math.min(o.size.x, o.size.z) > 8 &&
    // The window workstation is a desk, despite its location suffix.
    (o.name.startsWith('UPLIFT ·') ||
      !/wardrobe|closet|wall|window|door|shower|tub|rug|lamp|mat$|sink & worktop/i.test(o.name))
  ) {
    const local = bounds.clone().applyMatrix4(o.matrixWorld.clone().invert())
    o.collider = local
  }
  if (Math.abs(Math.sin(o.rotation.y)) > 0.98) [o.size.x, o.size.z] = [o.size.z, o.size.x]
  o.initial = [...o.position.toArray(), o.rotation.y]
}
const ortho = new T.OrthographicCamera(-1, 1, 1, -1, 1, 11500)
export const eyes = new T.PerspectiveCamera(70, 1, 0.75, 7100)
eyes.rotation.order = 'YXZ'
const reflect = mirrors(scene, eyes)
export let camera = ortho
const ctrl = new OrbitControls(ortho, canvas)
ctrl.enableDamping = false
ctrl.screenSpacePanning = true
ctrl.minPolarAngle = 0.0001
ctrl.maxPolarAngle = 1.48
ctrl.zoomSpeed = 1.2
ctrl.rotateSpeed = 0.68
ctrl.zoomToCursor = true
ctrl.minZoom = 0.07
ctrl.maxZoom = 28
const useAO = renderer.extensions.has('EXT_color_buffer_float')
const composer = new EffectComposer(renderer)
const ao = new N8AOPass(scene, ortho, 600, 400)
Object.assign(ao.configuration, {
  gammaCorrection: false,
  aoRadius: 13,
  distanceFalloff: 0.55,
  intensity: 3.35,
  aoSamples: 12,
  denoiseSamples: 8,
  denoiseIterations: 2,
  denoiseRadius: 8,
  depthMips: false,
  halfRes: true,
  transparencyAware: false,
})
// Resolve the geometry edges before ambient occlusion, including thin blinds and rails.
ao.autoDetectTransparency = false
if (useAO) {
  const gl = renderer.getContext()
  const samples = gl.getInternalformatParameter(gl.RENDERBUFFER, gl.RGBA16F, gl.SAMPLES)
  ao.beautyRenderTarget.samples = samples?.find((n) => n <= 4) ?? 0
}
composer.addPass(ao)
const finish = new Finish()
composer.addPass(finish)

renderer.localClippingEnabled = true
const sections = cutaway(scene)
const probe = roomProbe(renderer, scene, redrawCamera)
const illuminate = lighting(scene, sun, sky, bounce, ground, redrawCamera, probe, renderer, useAO, switches)
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
const skyView = skyDome(scene)
// Construct the second shadow scene only when an exterior can be seen.
let grounds, gardenLight, siteBuilder, siteFailure, streetJob, firstWalk
let reveal = () => window.apartmentReady?.()
const outdoorMats = new Set()
function buildSite(incremental=false) {
  if (grounds || siteFailure) return
  siteBuilder ??= buildExterior(redrawCamera)
  const deadline = performance.now()+2
  let part
  do {
    part = siteBuilder.next()
    if (part.done) break
    if (incremental && performance.now()>=deadline) {
      requestAnimationFrame(buildSlice)
      return
    }
  } while (true)
  grounds = part.value
  siteBuilder = null
  grounds.visible=false
  scene.add(grounds)
  gardenLight = siteLight(renderer, scene, grounds)
  if (incremental) {
    // On constrained drivers, keep the ordinary first-draw path available.
    streetJob = warmStreet().catch(() => {})
  }
  grounds.traverse(o => {
    if (o.isMesh && (o.material.isMeshLambertMaterial || o.material.isMeshStandardMaterial) &&
        !o.material.emissive.getHex()) outdoorMats.add(o.material)
  })
}
const nextFrame = () => new Promise(requestAnimationFrame)
// Queue shaders together so the driver can link independent variants in parallel.
// Never leave a render target bound across a yield to the live editor.
// Three r180 compiles with the active global plane count. Match the
// single local plane on cutaway walls in a tiny, offscreen empty pass.
// Otherwise those expensive variants link serially on the first draw.
function compileInterior() {
  const full = new T.Group()
  const cut = new T.Group()
  scene.traverse(o => {
    if (!o.isMesh) return
    // Shallow views keep the actual mesh parents and transforms intact.
    const proxy = o.children.length ? Object.assign(Object.create(o), { children: [] }) : o
    const group = o.material?.clippingPlanes?.length === 1 ? cut : full
    group.children.push(proxy)
  })
  renderer.compile(full, camera, scene)
  const saved = renderer.getRenderTarget()
  const planes = renderer.clippingPlanes
  const shadow = renderer.shadowMap.needsUpdate
  const empty = new T.Scene()
  const scratch = new T.WebGLRenderTarget(1, 1)
  try {
    renderer.clippingPlanes = [new T.Plane()]
    renderer.setRenderTarget(scratch)
    renderer.render(empty, camera)
    renderer.setRenderTarget(saved)
    renderer.compile(cut, camera, scene)
  } finally {
    renderer.clippingPlanes = planes
    renderer.setRenderTarget(scratch)
    renderer.render(empty, camera)
    renderer.setRenderTarget(saved)
    renderer.shadowMap.needsUpdate = shadow
    scratch.dispose()
  }
}
async function preparePrograms(objects, viewCamera, progress) {
  const existing = new Set(renderer.info.programs)
  const previous = renderer.getRenderTarget()
  try {
    renderer.setRenderTarget(useAO ? ao.beautyRenderTarget : null)
    if (objects === scene) compileInterior()
    else renderer.compile(objects, viewCamera, scene)
  } finally {
    renderer.setRenderTarget(previous)
  }
  if (!renderer.extensions.has('KHR_parallel_shader_compile')) return
  const pending = new Set(renderer.info.programs.filter(p => !existing.has(p)))
  const total = pending.size
  const deadline = performance.now() + 12000
  while (pending.size && performance.now() < deadline) {
    await nextFrame()
    if (renderer.getContext().isContextLost()) return
    const slice = performance.now() + 6
    for (const program of pending) {
      if (!program.isReady()) continue
      // Some drivers defer final linking until the uniform table is read.
      program.getUniforms()
      pending.delete(program)
      if (performance.now() >= slice) break
    }
    progress?.(total - pending.size, total)
  }
}

export async function prepareApartment() {
  sections.update(state, ctrl.getAzimuthalAngle())
  await preparePrograms(scene, camera, (done, total) => {
    window.apartmentProgress?.('Preparing lighting…', done, total)
  })
}

async function warmStreet() {
  await nextFrame()
  if (grounds.visible || state.beyond) return
  await preparePrograms(grounds, eyes, (done, total) => {
    if (firstWalk?.waiting) window.apartmentProgress?.('Lighting the rooms…', done, total)
  })
  const maps = new Set()
  grounds.traverse(m => {
    if (m.material?.map?.image && m.material.map.version > 0) maps.add(m.material.map)
  })
  for (const map of maps) {
    if (grounds.visible || state.beyond || renderer.getContext().isContextLost()) break
    renderer.initTexture(map)
    await nextFrame()
  }
}

// Enter Walk synchronously for user activation, but let the progress screen
// paint and the garden finish in slices before drawing through the windows.
export function prepareWalk(onReady) {
  if (firstWalk) return
  window.apartmentProgress?.('Preparing Walk…')
  firstWalk = { waiting: true }
  reveal = onReady
  async function prepare() {
    await nextFrame()
    warmSite()
    while (!grounds && !siteFailure) await nextFrame()
    if (siteFailure) throw siteFailure
    window.apartmentProgress?.('Lighting the rooms…')
    await streetJob
    window.apartmentProgress?.('Entering Walk…')
  }
  prepare().then(() => {
    firstWalk.waiting = false
    redrawCamera()
  }).catch(error => {
    console.error(error)
    window.apartmentFailed?.()
  })
}
function buildSlice() {
  try {
    buildSite(true)
  } catch (error) {
    siteFailure = error
  }
}
function warmSite() {
  if (!grounds && !siteBuilder && !siteFailure) buildSlice()
}
for(const el of document.querySelectorAll('#light,[data-mode=walk]')) {
  el.addEventListener('pointerenter', warmSite, { once:true })
  el.addEventListener('focus',warmSite,{once:true})
}
let lastSite = null
const today = solarDay(localClock().date)

export const state = {
  site: false,
  fixtures: 'auto',
  day: today,
  minute: 14 * 60 + 30,
  playing: false,
  mode: 'orbit',
  room: 'All rooms',
  wall: 0,
  keys: new Set(),
  stick: new T.Vector2(),
  stickRun: false,
  tool: 'select',
  layers: { shell: true, builtins: true, appliances: true, furniture: true, equipment: true },
}
let renderRequested = true,
  last = performance.now()
export function redrawCamera() {
  renderRequested = true
}
export function draw() {
  renderer.shadowMap.needsUpdate = true
  redrawCamera()
}
canvas.addEventListener('webglcontextrestored', draw)
let framed = true
ctrl.addEventListener('change', () => {
  framed = false
  redrawCamera()
})
export function visibility() {
  for (const o of items)
    o.visible =
      (!state.solo || o === state.solo) &&
      state.layers[o.userData.layer] !== false &&
      !o.userData.hidden &&
      !o.userData.removed
  for (const g of extras) g.visible = state.layers.equipment
  draw()
}
export function control(enabled) {
  ctrl.enabled = state.mode !== 'walk' && enabled
}
export function zoom(amount) {
  frameMove = null
  if (state.mode === 'walk') {
    eyes.fov = T.MathUtils.clamp(eyes.fov / amount, 38, 95)
    eyes.updateProjectionMatrix()
  } else {
    ortho.zoom = T.MathUtils.clamp(ortho.zoom * amount, ctrl.minZoom, 28)
    ortho.updateProjectionMatrix()
  }
  framed = false
  redrawCamera()
}
let width, height, currentFocus
// Keep the pivot on the room, even when the panels make the viewport asymmetric.
export function reframe() {
  if (state.mode === 'walk') return
  const side = !compact.matches && !document.body.classList.contains('closed') ? 225 : 0
  const short = matchMedia('(max-height:560px)').matches
  const right =
    currentFocus && short
      ? Math.min(298, width * 0.5) + 16
      : !compact.matches && !$('#right').hidden
        ? 275
        : 0
  const inset = currentFocus && width <= 640 && !short ? height * 0.34 : 0
  ortho.setViewOffset(width, height, (right - side) / 2, 20 + inset / 2, width, height)
  redrawCamera()
  return { side, right, inset }
}
// Ease between room frames without flying the eye camera through walls.
let frameMove = null
function stopFrameMove() {
  if (frameMove) framed = false
  frameMove = null
}
ctrl.addEventListener('start', stopFrameMove)
canvas.addEventListener('pointerdown', stopFrameMove, true)
function advanceFrame(dt) {
  const f = frameMove
  f.t = Math.min(1, f.t + dt / 0.34)
  const t = T.MathUtils.smootherstep(f.t, 0, 1)
  const polar = T.MathUtils.lerp(f.polar, f.endPolar, t)
  const yaw = f.yaw + t * f.turn
  ctrl.target.lerpVectors(f.start, f.end, t)
  ortho.position.setFromSphericalCoords(5200, polar, yaw).add(ctrl.target)
  ortho.zoom = f.zoom * Math.pow(f.endZoom / f.zoom, t)
  ortho.updateProjectionMatrix()
  ctrl.update()
  framed = true
  redrawCamera()
  if (f.t === 1) frameMove = null
}
export function view(room = state.room, mode = state.mode, focus, ease = false) {
  const glide = ease && !reducedMotion.matches && state.mode === mode && mode !== 'walk'
  stopWalking()
  frameMove = null
  state.room = room
  state.mode = mode
  currentFocus = focus
  const site = mode === 'orbit' && state.site && !focus && !state.solo
  const walk = mode === 'walk',
    plan = mode === 'plan'
  document.body.classList.toggle('walk', walk)
  camera = walk ? eyes : ortho
  control(true)
  ctrl.enableRotate = !plan
  ctrl.mouseButtons.LEFT = plan ? T.MOUSE.PAN : T.MOUSE.ROTATE
  ctrl.touches.ONE = plan ? T.TOUCH.PAN : T.TOUCH.ROTATE
  const [x, z, w, d, ex, ez, rot] = site ? [174, 119, 1560, 1580] : rooms[room]
  ctrl.minZoom = site ? Math.max(width, height) / 5300 : 0.32
  if (walk) {
    const photo = ['Living', 'Bedroom', 'Kitchen'].includes(room)
    eyes.position.set(ex, photo ? 51 : 63, ez)
    eyes.rotation.set(room === 'En suite' ? -0.36 : photo ? -0.09 : -0.145, rot + Math.PI, 0, 'YXZ')
    eyes.fov = room === 'Living' ? 58 : photo ? 64 : 79
    eyes.updateProjectionMatrix()
  } else {
    const az = plan ? 0 : focus ? focus.yaw + 0.27 : site ? 0.45 : 0.335,
      el = plan ? Math.PI * 0.5 - 0.00012 : (focus?.angle ?? (site ? 0.89 : 0.975))
    const { side, right, inset } = reframe()
    const spanX = focus
      ? Math.max(54, focus.radius * 2.72)
      : w * Math.cos(az) + d * Math.abs(Math.sin(az))
    const spanY = focus
      ? Math.max(58, focus.radius * 2.72)
      : (d * Math.cos(az) + w * Math.abs(Math.sin(az))) * Math.sin(el) +
        (plan ? 0 : room === 'All rooms' ? 82 : 83) * Math.cos(el)
    const scale = Math.max(
      site ? Math.max(width, height) / 3590 : 0.14,
      Math.min(
        (width - side - right - (!compact.matches ? 105 : 25)) / spanX,
        (height - inset - (!compact.matches ? 102 : 118)) / spanY,
      ),
    )
    const center = focus
      ? focus.mid
      : new T.Vector3(x, plan ? 0 : room === 'All rooms' ? 40 : 36, z)
    const yaw = ctrl.getAzimuthalAngle()
    frameMove = {
      start: ctrl.target.clone(),
      end: center,
      zoom: ortho.zoom,
      endZoom: scale,
      yaw,
      turn: Math.atan2(Math.sin(az - yaw), Math.cos(az - yaw)),
      polar: ctrl.getPolarAngle(),
      endPolar: Math.PI / 2 - el,
      t: glide ? 0 : 1,
    }
    advanceFrame(0)
  }
  framed = true
  draw()
}
export function windowView(preset) {
  const [x, y, z, pitch, yaw, fov] = {
    daylight: [193, 43, 236, -0.15, 1.866, 59],
    lamplight: [138, 55, 307, -0.097, 0.486, 55],
    street: [117, 62, 282, -0.105, Math.PI, 68],
    court: [51, 61, 46, -0.105, 0, 68],
    sofa: [151, 65, 190, -0.43, Math.PI - 0.34, 68],
  }[preset]
  eyes.position.set(x, y, z)
  eyes.rotation.set(pitch, yaw, 0, 'YXZ')
  eyes.fov = fov
  eyes.updateProjectionMatrix()
  redrawCamera()
}
// Walk can be fill-rate limited on high-DPI screens. Only shed resolution
// after sustained misses, never chase single upload spikes or resize a clip.
// Hold each step for the walk to avoid pulsing. Editor and exports stay native.
let walkScale = 1,
  count = 0,
  missed = 0,
  nativeRatio = 1
function pace(ms) {
  if (state.mode !== 'walk') {
    count = missed = 0
    if (walkScale === 1 || capturing()) return
    walkScale = 1
    redrawCamera()
  } else {
    if (
      (!state.beyond && !renderRequested) ||
      state.beyond?.paused ||
      document.hidden ||
      capturing() ||
      walkScale < 0.8 ||
      canvas.width * canvas.height < (compact.matches ? 620000 : 1150000)
    ) {
      count = missed = 0
      return
    }
    if (ms > 21 && ms < 160) missed++
    if (++count < 72) return
    const cut = missed >= 10
    count = missed = 0
    if (!cut) return
    walkScale *= 0.88
  }
  renderer.setPixelRatio(nativeRatio * walkScale)
  composer.setPixelRatio(nativeRatio * walkScale)
}
export function resize() {
  const initial = !width
  width = Math.max(1, stage.clientWidth)
  height = Math.max(1, stage.clientHeight)
  nativeRatio = Math.min(window.devicePixelRatio || 1, 1.75, Math.sqrt(2550000 / (width * height)))
  const ratio = nativeRatio * walkScale
  if (initial || canvas.width !== Math.floor(width * ratio) ||
      canvas.height !== Math.floor(height * ratio) || renderer.getPixelRatio() !== ratio) {
    renderer.setDrawingBufferSize(width, height, ratio)
    composer.setPixelRatio(ratio)
    composer.setSize(width, height)
  }
  Object.assign(ortho, { left: -width / 2, right: width / 2, top: height / 2, bottom: -height / 2 })
  eyes.aspect = width / height
  if (shot) frameDevice()
  eyes.updateProjectionMatrix()
  if (initial || (framed && state.mode !== 'walk')) view(state.room, state.mode, currentFocus)
  else {
    reframe()
    redrawCamera()
  }
}
export function target() {
  return state.mode === 'walk' ? eyes.position : ctrl.target
}
export function orient(dx, dy) {
  if (state.mode !== 'walk') return
  eyes.rotation.y -= dx * 0.0045 * (state.reflected ? -1 : 1)
  eyes.rotation.x = T.MathUtils.clamp(eyes.rotation.x - dy * 0.0045, -1.47, 1.47)
  redrawCamera()
}
const stride = new T.Vector3(),
  desired = new T.Vector3(),
  up = new T.Vector3(0, 1, 0)
export function stopWalking() {
  state.keys.clear()
  state.stick.set(0, 0)
  state.stickRun = false
  stride.set(0, 0, 0)
}
function walk(dt) {
  const k = state.keys
  if (state.session || state.journey?.paused) return
  state.journey?.before(dt, eyes, stride)
  if (!k.size && !state.stick.lengthSq() && !stride.lengthSq()) return
  const turn = +k.has('arrowright') - k.has('arrowleft')
  const tilt = +k.has('pagedown') - k.has('pageup')
  if (turn || tilt) orient(turn * dt * 310, tilt * dt * 250)
  const forward = k.has('w') || k.has('arrowup')
  const backward = k.has('s') || k.has('arrowdown')
  desired
    .set(
      (+k.has('d') - k.has('a') + state.stick.x) * (state.reflected ? -1 : 1),
      0,
      +backward - forward + state.stick.y,
    )
    .clampLength(0, 1)
  // Preserve fine positioning around the apartment desks. Once through the
  // glass the longer corridors reward a quicker stride on both input modes.
  const fast = k.has('shift') || state.stickRun
  const swim = state.beyond?.swimming
  const pace = state.beyond ? (fast ? 129 : 66) : fast ? 103 : 57
  if (state.beyond) state.beyond.controls.fast = fast
  if (swim) {
    state.beyond.controls.forward = Math.max(0, -desired.z)
    if (desired.z < 0) desired.z *= Math.max(0.19, Math.cos(eyes.rotation.x))
  }
  desired
    .applyAxisAngle(up, eyes.rotation.y)
    .multiplyScalar(swim ? (fast ? 65 : 40) : pace * (1 - 0.32 * (state.beyond?.wading || 0)))
  stride.lerp(
    desired,
    1 - Math.exp(-dt * (swim ? (desired.lengthSq() ? 5.6 : 4.1) : desired.lengthSq() ? 21 : 36)),
  )
  if (stride.lengthSq() < 0.04) stride.set(0, 0, 0)
  if (!stride.lengthSq()) return
  const { x, z } = eyes.position
  if ((state.beyond?.move || moveCamera)(eyes.position, stride.x * dt, stride.z * dt, state)) {
    sound.travel(eyes.position, Math.hypot(eyes.position.x - x, eyes.position.z - z), fast)
    redrawCamera()
  }
}
let shot
export function focusDevice(options) {
  const prev = {
    mode: state.mode,
    pos: eyes.position.clone(),
    rot: eyes.rotation.clone(),
    fov: eyes.fov,
  }
  frameMove = null
  camera = eyes
  state.mode = 'walk'
  shot = options
  frameDevice()
  draw()
  return () => {
    shot = null
    state.mode = prev.mode
    camera = prev.mode === 'walk' ? eyes : ortho
    eyes.position.copy(prev.pos)
    eyes.rotation.copy(prev.rot)
    eyes.fov = prev.fov
    eyes.updateProjectionMatrix()
  }
}
export function frameDevice() {
  const { root, center, width: w, height: h } = shot
  const at = root.localToWorld(new T.Vector3(...center))
  const distance = shot.distance || Math.max(w * 0.86, 34)
  eyes.position.copy(
    root.localToWorld(new T.Vector3(...center).add(new T.Vector3(0, shot.rise || 0, distance))),
  )
  eyes.lookAt(at)
  eyes.fov = (2 * Math.atan((Math.max(h, w / eyes.aspect) * 0.5) / distance) * 180) / Math.PI
  eyes.updateProjectionMatrix()
}
export function project(v) {
  const p = v.clone().project(camera)
  return [((1 + (state.reflected ? -p.x : p.x)) * width) / 2, ((1 - p.y) * height) / 2, p.z]
}
const ray = new T.Raycaster()
export function pick(e, plane) {
  if (state.session) return {}
  if (state.beyond) return state.beyond.pick?.(camera, e) || {}
  const r = canvas.getBoundingClientRect()
  camera.updateMatrixWorld()
  ray.setFromCamera(
    {
      x: ((2 * (e.clientX - r.left)) / width - 1) * (state.reflected ? -1 : 1),
      y: 1 - (2 * (e.clientY - r.top)) / height,
    },
    camera,
  )
  if (plane != null)
    return ray.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), -plane), new T.Vector3())
  const list = []
  home.traverseVisible((m) => {
    if (m.isMesh && !m.userData.soft) list.push(m)
  })
  for (const { cap } of sections.caps) if (cap.visible) list.push(cap)
  const hit = ray.intersectObjects(list, false).find(({ object, point }) => {
    if (object.material.visible === false) return false
    const clips = object.material.clippingPlanes
    return !clips || clips.every((plane) => plane.distanceToPoint(point) >= 0)
  })
  if (!hit) return {}
  let root = hit.object.owner || hit.object,
    joint
  while (root && root.parent !== home) {
    if (root.userData.joint != null) joint = actions[root.userData.joint]
    root = root.parent
  }
  // The handle and border still move the door. Suppress the furniture
  // affordance over the expanse of glass in first person.
  if (
    document.body.classList.contains('walking') &&
    root?.userData.room === 'Sewing' &&
    hit.object.material.name === 'mirror'
  )
    return {}
  const walking = state.mode === 'walk' && state.tool === 'select'
  const reachable = !walking || withinReach(ray.ray.origin, hit.point)
  if (reachable && root && state.tool === 'select') {
    for (const s of state.behaviors || []) {
      const action = s.hit?.(root, joint, hit.point, hit.object)
      if (action) {
        joint = action
        break
      }
    }
  }
  // Small lamp heads can be thinner than a fingertip. Expand just their
  // pick radius, only in front of an otherwise inert wall or tabletop.
  if (walking && (!reachable || !joint) && !state.beyond) {
    for (const o of lampHeads) {
      if (!state.layers.equipment || !o.visible || !o.headTarget.visible) continue
      const center = o.headTarget.localToWorld(headPoint.copy(o.headTarget.focus))
      const distance = ray.ray.origin.distanceTo(center)
      if (
        distance < hit.distance &&
        withinReach(ray.ray.origin, center) &&
        ray.ray.distanceSqToPoint(center) < 1.95 ** 2
      ) {
        const action = state.behaviors?.find(s => s.lampAction)?.lampAction(o.headTarget.userData.circuit)
        if (action) return {root: o, joint: action, pt: center.clone()}
      }
    }
  }
  return reachable ? { root, joint, pt: hit.point } : {}
}
// Reuse the apartment HDR pipeline. The camera and the renderer stay warm
// while crossing, and occlusion follows small moving props in either world.
function resolve(subject, walkMode) {
  const away = subject !== scene
  if (ao.camera !== camera || ao.scene !== subject) {
    const changedProjection = ao.camera.isOrthographicCamera !== camera.isOrthographicCamera
    ao.camera = camera
    ao.scene = subject
    if (changedProjection) {
    const depth = ao.configuration.depthBufferType
    ao.configureAOPass(depth, camera.isOrthographicCamera)
    ao.configureDenoisePass(depth, camera.isOrthographicCamera)
    ao.configureEffectCompositer(depth, camera.isOrthographicCamera)
    }
    ao.configuration.aoRadius = away ? 12 : walkMode ? 4.5 : 13
  }
  // The doorway preview has a single plane of depth. Match that shading
  // at the sill and bring back contact shadows as real depth takes over.
  const strength = away ? 2.27 : walkMode ? 1.52 : 3.35
  const intensity = strength * (walkMode ? (state.journey?.contact ?? 1) : 1)
  if (ao.configuration.intensity !== intensity) ao.configuration.intensity = intensity
  composer.render()
}
// Wait for a submitted frame without blocking the main thread with gl.finish().
function frameSubmitted() {
  if (!reveal) return
  const ready = reveal
  reveal = null
  const gl = renderer.getContext()
  const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
  const deadline = performance.now() + 3000
  function check() {
    if (gl.isContextLost()) return window.apartmentFailed?.()
    if (fence && performance.now() < deadline &&
        gl.clientWaitSync(fence, 0, 0) === gl.TIMEOUT_EXPIRED) {
      requestAnimationFrame(check)
      return
    }
    if (fence) gl.deleteSync(fence)
    ready()
  }
  requestAnimationFrame(check)
}

export function loop(ui) {
  requestAnimationFrame(()=>setTimeout(()=>{
    if(!navigator.connection?.saveData && !document.hidden && !state.beyond)warmSite()
  },80))
  const logFrame = captureTools(renderer, state, eyes, sound)
  function frame(now) {
    logFrame(now)
    pace(now - last)
    requestAnimationFrame(frame)
    if (firstWalk?.waiting) {
      last = now
      return
    }
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now
    if (frameMove) advanceFrame(dt)
    if (advanceParts(dt, reducedMotion.matches, sound.motion)) draw()
    if (state.mode === 'walk') walk(dt)
    if (state.playing) {
      state.minute = (state.minute + dt * 32) % 1440
      draw()
    }
    for (const s of state.behaviors || []) if (s.update?.(dt, camera, state)) redrawCamera()
    canvas.style.transform = state.reflected ? 'scaleX(-1)' : ''
    if (state.beyond) {
      if (state.beyond.paused) return
      sound.listen(camera, state)
      eyes.updateMatrixWorld()
      state.journey?.render(eyes)
      ui()
      if (useAO) {
        // Adapt to the room visible through the exit as it fills the view.
        const opening = state.journey?.returnExposure ?? 0
        const dusk = opening ? 1 - T.MathUtils.smoothstep(state.day.position(state.minute).elevation, -7, 8) : 0.36
        finish.update(true, T.MathUtils.lerp(0.36, dusk, opening), 1 - opening, state.beyond.scene.userData.lens)
        resolve(state.beyond.scene, true)
      } else {
        renderer.render(state.beyond.scene, eyes)
        finish.directLens(renderer, state.beyond.scene.userData.lens)
      }
      frameSubmitted()
      return
    }
    if (!renderRequested) return
    renderRequested = false
    const walkMode = state.mode === 'walk'
    const az = ctrl.getAzimuthalAngle()
    if (sections.update(state, az)) renderer.shadowMap.needsUpdate = true
    ceilings.forEach((o) => (o.visible = walkMode && state.layers.shell))
    const site = state.site && state.mode === 'orbit' && !state.solo
    const outside = site || walkMode
    if (outside) buildSite()
    if (grounds) {
      grounds.visible = outside
      grounds.upper.visible = walkMode
    }
    ground.visible = !outside
    if (site !== lastSite) {
      const r = site ? 1890 : 365
      Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r })
      sun.shadow.camera.updateProjectionMatrix()
      sun.shadow.normalBias = site ? 1.35 : 0.24
      renderer.shadowMap.needsUpdate = true
      lastSite = site
    }
    const pos = state.day.position(state.minute)
    const dusk = 1 - T.MathUtils.smoothstep(pos.elevation, -7, 8)
    const gold = 1 - T.MathUtils.smoothstep(Math.abs(pos.elevation - 2), 0, 15)
    const revision = illuminate(
      dusk,
      walkMode,
      pos,
      gold,
      outside,
      state.fixtures,
      state.layers.shell && !state.solo,
      state,
      renderer.shadowMap.needsUpdate,
    )
    const blend = walkMode ? (state.journey?.exposure ?? 0) : 0
    finish.update(walkMode, T.MathUtils.lerp(dusk, 0.36, blend), blend)
    skyView(pos, dusk, gold, walkMode, site)
    if (outside) {
      grounds.setDusk(dusk)
      if (walkMode)
        for (const material of outdoorMats) material.color.multiplyScalar(1 + 1.65 * (1 - dusk))
    }
    document.body.classList.toggle('evening', dusk > 0.5)
    gardenLight?.(walkMode, pos, dusk)
    camera.updateMatrixWorld()
    sound.listen(camera, state)
    reflect(walkMode ? camera : null)
    state.journey?.render(camera)
    // Never switch to a different lighting or antialiasing path on idle.
    ui()
    if (useAO) {
      probe.prepare(walkMode && state.layers.shell && !state.solo, dusk)
      resolve(scene, walkMode)
      if (reveal) redrawCamera()
      else probe.update(walkMode && state.layers.shell && !state.solo, revision, dusk, state.playing)
    } else renderer.render(scene, camera)
    frameSubmitted()
    $('#needle').style.transform = 'rotate(' + (az - T.MathUtils.degToRad(FRONT - 180)) + 'rad)'
    let inches = [1, 3, 6, 12, 24, 36, 60, 120, 240, 480].find((d) => d * ortho.zoom >= 57) || 480
    $('#scale div').style.width = inches * ortho.zoom + 'px'
    $('#scale span').textContent = inches >= 12 ? inches / 12 + ' ft' : inches + ' in'
  }
  requestAnimationFrame(frame)
}
