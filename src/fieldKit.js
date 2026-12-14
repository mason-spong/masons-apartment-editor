// Explicit opt-in. The only media sources are the game's WebGL drawing
// surface and its own mix bus. No desktop, text input, location or mic.
import { zipSync, strToU8 } from 'three/addons/libs/fflate.module.js'
const history = [],
  events = []
const round = (x) => Math.round(x * 100) / 100
let active = false,
  recording,
  notice,
  last = 0,
  passes = 0,
  controller,
  button
export const capturing = () => !!recording
export function loading(stage, index, duration) {
  if (active) {
    events.push({ ms: Math.round(performance.now()), stage, index, duration: round(duration) })
    if (events.length > 96) events.shift()
  }
}
function notify(text, sticky = false) {
  if (!notice) {
    notice = document.createElement('div')
    notice.setAttribute('role', 'status')
    notice.style.cssText =
      'position:fixed;z-index:9999;top:12%;left:50%;transform:translateX(-50%);font:600 13px system-ui;color:white;background:#151c20ec;padding:10px 17px;border-radius:9px;pointer-events:none'
    document.body.append(notice)
  }
  notice.textContent = text
  notice.hidden = false
  clearTimeout(notice.timer)
  if (!sticky)
    notice.timer = setTimeout(() => {
      notice.hidden = !recording
      notice.textContent = '● Recording · F9 to finish'
    }, 2700)
}
export function captureTools(renderer, state, eyes, sound) {
  const canvas = renderer.domElement
  const base = renderer.render
  function render(...args) {
    passes++
    return base.apply(renderer, args)
  }
  function enable(on) {
    active = on
    if (button) button.textContent = on ? activeLabel : inactiveLabel
    renderer.info.autoReset = !on
    renderer.render = on ? render : base
    if (!on) {
      stop()
      history.length = events.length = 0
      last = 0
    }
  }
  function frame(now) {
    if (!active) return
    const world = state.beyond
    if (last && state.mode === 'walk' && !world?.paused) {
      const { calls, triangles } = renderer.info.render
      history.push([
        round(now),
        round(now - last),
        world?.zone ?? (state.reflected ? 'Reverse' : 'Home'),
        world?.space ?? -1,
        ...eyes.position.toArray().map(round),
        round(eyes.rotation.x),
        round(eyes.rotation.y),
        world?.submerged
          ? 'dive'
          : world?.swimming
            ? 'swim'
            : world?.wading
              ? 'wade'
              : world?.grounded === false
                ? 'air'
                : 'walk',
        passes,
        calls,
        triangles,
        round(renderer.getPixelRatio()),
        world?.scene.children
          .filter((o) => o.visible && o.isGroup)
          .map((o) => o.name)
          .filter(Boolean) ?? [],
      ])
      while (history.length > 3600 || history[0][0] < now - 15000) history.shift()
    }
    passes = 0
    renderer.info.reset()
    last = world?.paused || state.mode !== 'walk' ? 0 : now
  }
  function save(data, extra = {}) {
    const source = history.slice()
    const log = {
      build: __BUILD_TAG__,
      frameColumns: [
        'timeMs',
        'frameMs',
        'zone',
        'room',
        'x',
        'y',
        'z',
        'pitch',
        'yaw',
        'motion',
        'renders',
        'draws',
        'triangles',
        'pixelRatio',
        'visibleGroups',
      ],
      viewport: [canvas.width, canvas.height],
      frames: source,
      loads: events.slice(),
      ...extra,
    }
    const files = { 'timing.json': strToU8(JSON.stringify(log)) }
    for (const [name, bytes] of Object.entries(data)) files[name] = bytes
    const url = URL.createObjectURL(
      new Blob([zipSync(files, { level: 0 })], { type: 'application/zip' }),
    )
    const link = document.createElement('a')
    link.download = 'Walk-report-' + Date.now() + '.zip'
    link.href = url
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 60000)
    notify('Saved walk report locally')
  }
  async function still() {
    if (state.mode !== 'walk') return
    const image = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.94))
    if (image) save({ 'view.jpg': new Uint8Array(await image.arrayBuffer()) })
    else notify('Could not capture this frame')
  }
  function stop() {
    if (recording?.state === 'recording') recording.stop()
  }
  function clip() {
    if (recording) {
      stop()
      return
    }
    if (!canvas.captureStream || !window.MediaRecorder) {
      notify('Video unavailable · F8 saves a still')
      return
    }
    const stream = canvas.captureStream(30)
    const bus = sound.bus(),
      out = bus?.ctx.createMediaStreamDestination()
    if (out) {
      bus.master.connect(out)
      stream.addTrack(out.stream.getAudioTracks()[0])
    }
    const chunks = []
    const cleanup = () => {
      if (out) bus.master.disconnect(out)
      for (const t of stream.getTracks()) t.stop()
      recording = null
    }
    try {
      const mimeType = ['video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4'].find((t) =>
        MediaRecorder.isTypeSupported(t),
      )
      const rec = new MediaRecorder(stream, mimeType ? { mimeType } : undefined)
      rec.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data)
      }
      rec.onerror = () => {
        notify('Recording interrupted')
      }
      rec.onstop = async () => {
        clearTimeout(timer)
        cleanup()
        if (!chunks.length) {
          notify('No video captured')
          return
        }
        const name = rec.mimeType.includes('mp4') ? 'walk.mp4' : 'walk.webm'
        save(
          { [name]: new Uint8Array(await new Blob(chunks).arrayBuffer()) },
          { recordedAudio: !!out },
        )
      }
      rec.start()
      recording = rec
      const timer = setTimeout(stop, 12000)
      notify('● Game recording · F9 to finish · 12s max', true)
    } catch {
      cleanup()
      notify('Video unavailable · F8 saves a still')
    }
  }
  controller = enable
  addEventListener(
    'keydown',
    (e) => {
      if (state.mode !== 'walk' || e.repeat || e.metaKey || e.altKey || e.ctrlKey || state.session)
        return
      if (e.code !== 'F8' && e.code !== 'F9') return
      e.preventDefault()
      if (!active) {
        enable(true)
        notify('Diagnostics on · F8 saves a still · F9 records 12s')
        return
      }
      if (e.code === 'F8') still()
      else clip()
    },
    true,
  )
  return frame
}
const activeLabel = 'Diagnostics on · F8 still · F9 clip',
  inactiveLabel = 'Enable playtest diagnostics'
export function diagnosticMenu(parent) {
  button = document.createElement('button')
  button.type = 'button'
  button.textContent = active ? activeLabel : inactiveLabel
  button.onclick = () => {
    controller(!active)
    notify(
      active ? 'Local only · F8 saves view + timing · F9 records game + sound' : 'Diagnostics off',
    )
  }
  parent.append(button)
}
