import { preset } from './circuits.js'
import license from '../LICENSE?raw'
import notices from '../NOTICES.txt?raw'
import '@fontsource/caveat/latin-600.css'
import './style.css'
import './mobile.css'
import './walk.css'
import { interactions } from './interaction.js'
import { createWalk, movementKeys } from './walk.js'
import { sound } from './sound.js'
import { solarDay, localClock, clockLabel } from './solar.js'
import { articulate, articulateAll } from './motion.js'
import * as T from 'three'
import { items, actions, pose, home, item, box, mat } from './kit.js'
import {
  canvas,
  compact,
  scene,
  renderer,
  loop,
  prepareApartment,
  prepareWalk,
  pick,
  view,
  visibility,
  resize,
  draw,
  project,
  zoom,
  orient,
  stopWalking,
  windowView,
  control,
  reframe,
  target,
  rooms,
  state,
  $,
} from './view.js'
import {
  createIcons,
  Layers,
  MousePointer2,
  Footprints,
  Hand,
  Menu,
  Volume2,
  VolumeX,
  PanelLeftClose,
  PanelsTopLeft,
  Box,
  Scan,
  Undo2,
  Redo2,
  FolderOpen,
  Search,
  Move,
  Ruler,
  Plus,
  Minus,
  Maximize,
  CircleHelp,
  Sofa,
  House,
  Refrigerator,
  Armchair,
  Monitor,
  PanelsTopLeft as Cabinet,
  ChevronRight,
  CookingPot,
  DoorOpen,
  Bath,
  Scissors,
  BedDouble,
  ShowerHead,
  X,
  LocateFixed,
  Sun,
  Moon,
  Trees,
  TreeDeciduous,
  Building2,
  Play,
  Pause,
  ChevronDown,
  Upload,
  Download,
  Trash2,
  Eye,
  EyeOff,
  RotateCcw,
  Check,
  Save,
  Grid2x2,
  ArrowRight,
} from 'lucide'
const icons = () =>
  createIcons({
    icons: {
      Layers,
      MousePointer2,
      Footprints,
      Hand,
      Menu,
      Volume2,
      VolumeX,
      PanelLeftClose,
      PanelsTopLeft,
      Box,
      Scan,
      Undo2,
      Redo2,
      FolderOpen,
      Search,
      Move,
      Ruler,
      Plus,
      Minus,
      Maximize,
      CircleHelp,
      Sofa,
      House,
      Refrigerator,
      Armchair,
      Monitor,
      ChevronRight,
      CookingPot,
      DoorOpen,
      Bath,
      Scissors,
      BedDouble,
      ShowerHead,
      X,
      LocateFixed,
      Sun,
      Moon,
      Trees,
      TreeDeciduous,
      Building2,
      Play,
      Pause,
      ChevronDown,
      Upload,
      Download,
      Trash2,
      Eye,
      EyeOff,
      RotateCcw,
      Check,
      Save,
      Grid2x2,
      ArrowRight,
    },
  })
const icon = (n) => '<i data-lucide="' + n + '"></i>',
  each = (s, f) => document.querySelectorAll(s).forEach(f)
const layers = {
  shell: ['Architecture', 'house'],
  builtins: ['Fixtures', 'panels-top-left'],
  appliances: ['Appliances', 'refrigerator'],
  furniture: ['Furniture', 'armchair'],
  equipment: ['Equipment', 'monitor'],
}
const names = [
  'Entire apartment',
  'Living room',
  'Kitchen',
  'Hallway',
  'Guest bath',
  'Sewing room',
  'Bedroom',
  'En suite',
]
const ricons = [
  'grid-2x2',
  'sofa',
  'cooking-pot',
  'door-open',
  'bath',
  'scissors',
  'bed-double',
  'shower-head',
]
const roomKeys = Object.keys(rooms)
$('#rooms').innerHTML = roomKeys
  .map(
    (r, i) =>
      '<button data-room="' +
      r +
      '">' +
      icon(ricons[i]) +
      names[i] +
      icon('chevron-right') +
      '</button>',
  )
  .join('')
$('#layers').innerHTML = Object.entries(layers)
  .filter(([key]) => key !== 'shell')
  .map(
    ([k, [title, sym]]) =>
      '<button role="switch" data-layer="' +
      k +
      '">' +
      icon(sym) +
      title +
      '<b class="switch"></b></button>',
  )
  .join('')
function refresh() {
  $('[data-mode=walk] span').textContent = state.mode === 'walk' ? 'Resume' : 'Walk'
  each('[data-room]', (b) => b.classList.toggle('active', b.dataset.room === state.room))
  each('[data-mode]', (b) => b.classList.toggle('active', b.dataset.mode === state.mode))
  each('[data-tool]', (b) => b.classList.toggle('active', b.dataset.tool === state.tool))
  each('[data-layer]', (b) => b.setAttribute('aria-checked', state.layers[b.dataset.layer]))
}
async function start() {
  if (compact.matches) document.body.classList.add('closed')
  icons()
  each('button[title]', (b) => {
    if (!b.hasAttribute('aria-label')) b.setAttribute('aria-label', b.title.split(' (')[0])
  })
  visibility()
  resize()
  refresh()
  compact.addEventListener('change', () =>
    document.body.classList.toggle('closed', compact.matches),
  )
  window.addEventListener('resize', resize)
  window.apartmentProgress?.('Preparing lighting…')
  await new Promise(requestAnimationFrame)
  await prepareApartment()
  window.apartmentProgress?.('Drawing the apartment…')
  loop(() => {
    if (walk.active) walk.updateAim()
    else updateHUD()
    if (!walk.active) updateClock()
  })
  if (import.meta.env.DEV)
    window.audit = () => [
      items.length,
      actions.length,
      renderer.info.render.triangles,
      items.filter((o) => !Number.isFinite(o.size.x)).map((o) => o.name),
    ]
}
const right = $('#right'),
  dialog = $('dialog'),
  output = $('#modal')
const esc = (s) =>
  String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
const fmt = (v) => +v.toFixed(2)
let timer
function say(s) {
  clearTimeout(timer)
  $('#message').textContent = s
  timer = setTimeout(() => ($('#message').textContent = ''), 3200)
}
const movable = (o) => ['furniture', 'equipment'].includes(o?.userData.layer)
const controls = (o) => actions.filter((a) => a.root === o)
let selection,
  outline,
  drag,
  origin,
  walkAim,
  hoverTime = 0,
  changing = false
const history = [],
  future = []
// A drag is a preview. Autosaves and history must see the last committed pose
// until the pointer is released, even if another control fires in the meantime.
const movablePose = (o) => [...(drag?.o === o ? drag.start : o.position).toArray(), o.rotation.y]
function snap() {
  const parts = {}
  for (let o of items)
    if (movable(o) && !o.userData.removed)
      parts[o.userData.key] = [...movablePose(o), !!o.userData.hidden]
  return {
    version: 1,
    modelRevision: 4,
    parts,
    grids: actions.map((a) => !!a.grid?.visible),
    positions: actions.map((a) => a.target),
    jointKeys: actions.map((a) => a.root.userData.key + ' / ' + a.name),
    layers: { ...state.layers },
    wall: state.wall,
    custom: items.filter((o) => o.spec && !o.userData.removed).map((o) => o.spec),
  }
}
const pristine = snap(),
  key = 'aster.twin.1'
function save() {
  if (state.reflected) return state.journey?.persist()
  try {
    localStorage.setItem(key, JSON.stringify(snap()))
  } catch {
    say('Local storage is full. Export JSON to keep this layout.')
  }
  $('#undo').disabled = !history.length
  $('#redo').disabled = !future.length
}
function remember() {
  if (state.reflected) return
  history.push(snap())
  if (history.length > 65) history.shift()
  future.length = 0
}
function place(o, a) {
  o.position.fromArray(a)
  o.rotation.y = a[3]
  o.userData.hidden = !!a[4]
}
function restore(data, animate = false) {
  if (
    data?.version !== 1 ||
    !Array.isArray(data.positions) ||
    !data.parts ||
    !Array.isArray(data.custom)
  )
    throw Error('Choose an apartment layout.')
  for (let row of Object.values(data.parts))
    if (!Array.isArray(row) || row.length < 4 || row.slice(0, 4).some((i) => !Number.isFinite(i)))
      throw Error('Invalid placement')
  for (let spec of data.custom) {
    if (!items.some((o) => o.spec?.id === spec.id)) createBlock(spec)
  }
  // Upgrade only the old default placements. Keep user moves and visibility.
  const oldPositions = {
    'Sewing / Steel Storage Racks #0': [311.4, 0, 19.2, 0],
    'Bedroom / Bedside Drawer #0': [210.28, 0, 293, Math.PI],
  }
  const oldChairs = {
    'Living / MARKUS · Armless #0': [299.2, -1.94, 'Window', 295.65],
    'Living / Ivory swivel chair #0': [242.35, -1.3, 'Entry', 235.15],
  }
  for (let o of items)
    if (movable(o)) {
      let a = data.parts[o.userData.key]
      const old = oldPositions[o.userData.key]
      if (!data.modelRevision && a && old?.every((n, i) => Math.abs(n - a[i]) < 0.001))
        a = [...o.initial, a[4]]
      if ((data.modelRevision ?? 1) < 3 && a) {
        const oldMat =
          o.userData.key === 'Sewing / Pattern Mat #0' &&
          a[0] === 319 &&
          a[1] === 0 &&
          a[2] === 60.5 &&
          a[3] === 0
        const oldStool =
          o.name.startsWith('Bar stool ') &&
          Math.abs(a[3] - o.initial[3]) === Math.PI &&
          a.slice(0, 3).every((n, i) => n === o.initial[i])
        if (oldMat || oldStool) a = [...o.initial, a[4]]
      }
      // Keep intentional layouts intact, even when only the desk was moved.
      const chair = oldChairs[o.userData.key]
      if ((data.modelRevision ?? 1) < 4 && a && chair) {
        const [z, yaw, side, deskZ] = chair
        const desk = data.parts['Living / UPLIFT · ' + side + ' #0']
        if (
          desk &&
          [71.8, 0, z, yaw].every((n, i) => n === a[i]) &&
          [46.25, 0, deskZ, Math.PI / 2].every((n, i) => n === desk[i])
        ) {
          a = [...o.initial, a[4]]
        }
      }
      o.userData.removed = !!o.spec && !a
      place(o, a || o.initial)
    }
  // A legacy positional layout has one extra joint before the bedside drawers.
  const legacyGap = !data.jointKeys && data.positions.length === actions.length + 1
    ? actions.findIndex((a) => a.root.name === 'Bedside Drawer')
    : -1
  actions.forEach((a, index) => {
    const jointName =
      !data.modelRevision && a.root.name === 'Bedside Drawer' && a.name === 'Drawer 1'
        ? 'Nightstand Drawer'
        : a.name
    const i = data.jointKeys
      ? data.jointKeys.indexOf(a.root.userData.key + ' / ' + jointName)
      : index + Number(legacyGap >= 0 && index >= legacyGap)
    if (a.o.userData.tray) toggleGrid(a, !!data.grids?.[i])
    a.delay = 0
    a.target = T.MathUtils.clamp(+data.positions[i] || 0, 0, 1)
    if (!animate) pose(a, a.target)
  })
  for (let k in layers) state.layers[k] = k === 'shell' || data.layers?.[k] !== false
  state.wall = [0, 1, 2].includes(data.wall) ? data.wall : 0
  inspect(null)
  visibility()
  refresh()
  save()
}
function undo(redo = false) {
  if (state.reflected || state.beyond) return
  // Finish an in-flight move before undoing it so Redo can restore it.
  // Subsequent pointer events must no longer be able to replay that drag.
  if (drag) finishPointer(!redo)
  const a = redo ? future : history,
    b = redo ? history : future
  if (a.length) {
    b.push(snap())
    restore(a.pop(), true)
  }
}
$('#undo').onclick = () => undo()
$('#redo').onclick = () => undo(true)
const walk = createWalk(operate, inspect, () => go('All rooms', 'orbit'))
const devices = interactions(walk, () => {
  if (selection && !state.solo) inspect(null)
  toggleClock(false)
  document.body.classList.remove('clean')
  $('#tip').textContent = ''
})
function go(room, mode = state.mode) {
  finishPointer()
  $('#message').textContent = ''
  $('#tip').textContent = ''
  if (mode !== 'orbit' || room !== 'All rooms') state.site = false
  if (mode === 'walk' && state.tool === 'move') setTool('select')
  if (compact.matches) document.body.classList.add('closed')
  inspect(null)
  clearTape()
  view(room, mode, null, true)
  refresh()
}
each(
  '[data-mode]',
  (b) =>
    (b.onclick = (e) => {
      const mode = b.dataset.mode
      toggleClock(false)
      if (mode !== 'walk') return go(state.room, mode)
      if (state.mode !== 'walk') go(state.room, 'walk')
      inspect(null)
      setTool('select')
      walk.enter(e)
      prepareWalk(() => {
        window.apartmentReady?.()
        walk.guide()
      })
    }),
)
each(
  '[data-room]',
  (b) =>
    (b.onclick = () => {
      state.site = false
      go(b.dataset.room)
    }),
)
each(
  '[data-layer]',
  (b) =>
    (b.onclick = () => {
      const k = b.dataset.layer
      remember()
      state.layers[k] = !state.layers[k]
      if (selection?.userData.layer === k) inspect(null)
      visibility()
      refresh()
      save()
    }),
)
$('#collapse').onclick = $('#expand').onclick = () => {
  if (compact.matches) {
    inspect(null)
    toggleClock(false)
  }
  document.body.classList.toggle('closed')
  if (!compact.matches) reframe()
}
$('#compass').onclick = () => view()
$('#fit').onclick = () => go(state.room)
$('#zoomIn').onclick = () => zoom(1.25)
$('#zoomOut').onclick = () => zoom(0.8)
const shadeParts = actions.filter((a) => a.name === 'Raise blinds')
function toggleClock(open) {
  $('#daypanel').hidden = !open
  $('#light').setAttribute('aria-expanded', open)
  if (open) {
    if (compact.matches) document.body.classList.add('closed')
    updateClock(true)
  }
}
let clockKey = ''
function updateClock(force = false) {
  const { day, minute, playing, site, mode } = state
  const key = [
    day.date,
    Math.floor(minute),
    playing,
    site,
    mode,
    shadeParts.map((a) => a.target).join(','),
  ].join('|')
  if (!force && clockKey === key) return
  clockKey = key
  const stamp = clockLabel(Math.floor(minute))
  $('#clock').textContent = stamp
  $('#daytime').textContent = stamp
  $('#time').value = Math.floor(minute)
  $('#time').setAttribute('aria-valuetext', stamp)
  if ($('#daydate').value !== day.date) {
    $('#daydate').value = day.date
    for (const [key, time] of Object.entries({
      early: day.rise - 52,
      rise: day.rise,
      set: day.set,
      late: day.set + 52,
    })) {
      $('#time').style.setProperty('--' + key, time / 14.4 + '%')
    }
  }
  $('#light').classList.toggle('running', playing)
  $('#tz').textContent = day.zone
  const pos = day.position(minute)
  $('#direction').textContent =
    pos.elevation > 0
      ? 'Sun ' +
        Math.round(pos.elevation) +
        '° high · ' +
        (Math.round(pos.azimuth) % 360) +
        '° true'
      : 'Sun below the horizon'
  $('#play').setAttribute('aria-label', ($('#play').title = playing ? 'Pause day' : 'Play day'))
  $('#play').classList.toggle('running', playing)
  $('#shades').textContent = shadeParts.every((a) => a.target > 0.95)
    ? 'Lower all blinds'
    : 'Raise all blinds'
  for (const part of ['rise', 'noon', 'set'])
    $('#' + part + ' small').textContent = clockLabel(day[part])
  $('#grounds').setAttribute('aria-pressed', site)
  $('#grounds').title = site ? 'Back to apartment' : 'Show surroundings'
  $('#grounds').setAttribute('aria-label', $('#grounds').title)
}
function jumpTo(minute) {
  state.playing = false
  state.minute = minute
  updateClock(true)
  draw()
}
$('#daydate').onchange = (e) => {
  if (!e.target.value || !e.target.validity.valid) {
    e.target.value = state.day.date
    return
  }
  state.day = solarDay(e.target.value)
  jumpTo(state.minute)
}
$('#fixtures').onchange = (e) => {
  preset(e.target.value, state)
  draw()
}
$('#time').oninput = (e) => jumpTo(+e.target.value)
$('#now').onclick = () => {
  const now = localClock()
  state.day = solarDay(now.date)
  jumpTo(now.minute)
}
for (const id of ['rise', 'noon', 'set']) $('#' + id).onclick = () => jumpTo(state.day[id])
$('#play').onclick = () => {
  state.playing = !state.playing
  updateClock(true)
  draw()
}
$('#light').onclick = () => toggleClock($('#daypanel').hidden)
$('#closeDay').onclick = () => toggleClock(false)
document.addEventListener(
  'pointerdown',
  (e) => {
    let dismissed = false
    if (!$('#daypanel').hidden && !e.target.closest('#daypanel,#daybar')) {
      toggleClock(false)
      dismissed = true
    }
    if (
      compact.matches &&
      !document.body.classList.contains('closed') &&
      !e.target.closest('#left,dialog')
    ) {
      document.body.classList.add('closed')
      dismissed = true
    }
    if (dismissed && e.target === canvas && compact.matches) e.stopPropagation()
  },
  true,
)
$('#grounds').onclick = () => {
  state.site = !state.site
  toggleClock(false)
  go('All rooms', 'orbit')
}
function raise(parts, v) {
  if (!parts.some((a) => a.target !== v)) return
  remember()
  parts.forEach((a) => articulate(a, v))
  save()
  draw()
}
$('#shades').onclick = () => raise(shadeParts, shadeParts.every((a) => a.target > 0.95) ? 0 : 1)
function lookOut(preset) {
  const room = preset !== 'court' ? 'Living' : 'Kitchen'
  setTool('select')
  go(room, 'walk')
  visibility()
  $('#message').textContent = ''
  windowView(preset)
  if (preset !== 'sofa')
    raise(
      shadeParts.filter((a) => a.root.userData.room === room),
      1,
    )
  toggleClock(false)
}
// Repeatable views on the actual model. Leave the editable layout and
// articulated positions (including the blinds) untouched.
for (const id of ['daylight', 'lamplight'])
  $('#' + id).onclick = () => {
    setTool('select')
    go('Living', 'walk')
    visibility()
    state.day = solarDay(state.day.date.slice(0, 4) + '-06-21')
    preset('auto', state)
    jumpTo(id === 'daylight' ? 1000 : 1290)
    windowView(id)
    toggleClock(false)
    $('#message').textContent = ''
    $('#tip').textContent = ''
    canvas.focus()
  }
for (const id of ['street', 'court', 'sofa']) $('#' + id).onclick = () => lookOut(id)
$('#walls').onclick = () => {
  remember()
  state.wall = (state.wall + 1) % 3
  say(['Automatic cutaway', 'Low walls', 'Full walls'][state.wall])
  save()
  draw()
}
function setTool(t) {
  if (drag) finishPointer()
  $('#message').textContent = ''
  clearTape()
  state.tool = t
  refresh()
  draw()
  canvas.style.cursor = t === 'move' ? 'move' : t === 'measure' ? 'crosshair' : 'grab'
  if (t === 'measure') {
    inspect(null)
    say(
      matchMedia('(pointer:coarse)').matches
        ? 'Tap two surfaces · Tap Measure to clear'
        : 'Click two surfaces to measure · Esc clears',
    )
  }
  if (t === 'move') {
    if (state.mode === 'walk') go(state.room, 'orbit')
    say(
      matchMedia('(pointer:coarse)').matches
        ? 'Drag furniture to move · Tap to edit'
        : 'Drag furniture · Shift snaps to 1 inch',
    )
  }
}
each('[data-tool]', (b) => (b.onclick = () => setTool(b.dataset.tool)))
function title(t) {
  return (
    '<div class="heading">' +
    esc(t) +
    '<button aria-label="Close" class="close">' +
    icon('x') +
    '</button></div>'
  )
}
function focus(o) {
  state.site = false
  const b = physicalBounds(o),
    mid = b.getCenter(new T.Vector3())
  view(o.userData.room, 'orbit', {
    mid,
    radius: Math.max(19, b.getSize(new T.Vector3()).length() * 0.54),
    yaw: o.rotation.y,
    angle: o.spec?.file || o.spec?.dims?.[2] < 4 ? 0.83 : 0.55,
  })
  refresh()
}
function physicalBounds(o) {
  const b = new T.Box3()
  o.updateWorldMatrix(true, true)
  o.traverse((m) => {
    if (!m.isMesh || m.userData.soft || m.userData.transient) return
    if (!m.geometry.boundingBox) m.geometry.computeBoundingBox()
    b.union(m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld))
  })
  return b
}
function displayName(o) {
  if (o.name === 'Double-hung window' && o.userData.room === 'Kitchen')
    return o.name + (o.position.x < 80 ? ' · Left' : ' · Right')
  return o.name === 'Bedside Drawer' ? 'MALM bedside chest' : o.name
}
function syncPartSliders(parts) {
  each('[data-index]', (slider) => {
    slider.value = parts[slider.dataset.index].target * 100
    slider.previousElementSibling.textContent = slider.value + '%'
  })
}
function inspect(o) {
  if (state.solo && o !== selection) {
    state.solo = null
    visibility()
  }
  if (o) {
    state.playing = false
    toggleClock(false)
  }
  selection = o
  if (outline) {
    scene.remove(outline)
    outline.geometry.dispose()
    outline.material.dispose()
    outline = null
  }
  draw()
  if (!o) {
    right.hidden = true
    return
  }
  const u = o.userData,
    size = o.size
  const play = o.visible && !state.solo && devices.shortcut(o)
  const controlsHere = controls(o)
  const trays = controlsHere.filter((a) => a.o.userData.tray)
  const canEdit = movable(o)
  if (!u.wall && !u.floor && !u.hidden && !state.solo) {
    outline = new T.Box3Helper(new T.Box3().setFromObject(o), 0x288165)
    outline.material.depthTest = state.mode === 'walk'
    outline.renderOrder = 99
    outline.material.transparent = true
    outline.material.opacity = 0.56
    outline.material.depthWrite = false
    scene.add(outline)
  }
  right.hidden = false
  right.scrollTop = 0
  right.innerHTML =
    '<small>' +
    esc(u.room) +
    ' &nbsp; / &nbsp; ' +
    layers[u.layer][0] +
    '</small>' +
    title(displayName(o)) +
    '<p>' +
    [size.x, size.z, size.y].map((n) => fmt(n) + '″').join(' × ') +
    ' &nbsp; W × D × H</p>' +
    '<div class="row"><button id="focus">' +
    icon('locate-fixed') +
    'Focus</button><button id="alone">' +
    (state.solo ? 'Show room' : 'Isolate') +
    '</button>' +
    (canEdit
      ? '<button id="hide">' +
        icon(u.hidden ? 'eye' : 'eye-off') +
        (u.hidden ? 'Show' : 'Hide') +
        '</button>'
      : '') +
    '</div>' +
    (play ? '<button class="main" id="device">' + icon('play') + play.name + '</button>' : '') +
    (controlsHere.length
      ? '<hr><small>Moving parts</small>' +
        controlsHere
          .map(
            (a, i) =>
              '<label>' +
              esc(a.name) +
              '<span>' +
              Math.round(a.target * 100) +
              '%</span><input aria-label="' +
              esc(a.name) +
              '" type="range" min="0" max="100" value="' +
              a.target * 100 +
              '" data-index="' +
              i +
              '"></label>',
          )
          .join('') +
        '<div class="row"><button id="shut">Close all</button><button id="open">Open all</button></div>'
      : '') +
    (trays.length ? gridPanel(trays) : '') +
    (canEdit
      ? '<hr><small>Position · inches</small><div class="fields">' +
        ['X', 'Z', 'Lift', 'Yaw °']
          .map(
            (n, i) =>
              '<label>' + n + '<input type="number" step="any" data-field="' + i + '"></label>',
          )
          .join('') +
        '</div><div class="row"><button id="rotate">' +
        icon('rotate-ccw') +
        '90°</button><button id="reset">' +
        icon('undo-2') +
        'Reset</button>' +
        (o.spec ? '<button id="delete" title="Remove">' + icon('trash-2') + '</button>' : '') +
        '</div>'
      : '') +
    (u.note ? '<hr><p>' + esc(u.note) + '</p>' : '')
  icons()
  if (play) $('#device').onclick = () => devices.use(play)
  right.querySelector('.close').onclick = () => inspect(null)
  $('#alone').onclick = () => {
    state.solo = state.solo ? null : o
    visibility()
    if (state.solo) {
      focus(o)
    } else view(o.userData.room, 'orbit')
    inspect(o)
    refresh()
  }
  $('#focus').onclick = () => {
    if (u.hidden) {
      remember()
      u.hidden = false
      visibility()
      save()
    }
    focus(o)
  }
  if (controlsHere.length) {
    each('[data-index]', (b) => {
      const a = controlsHere[b.dataset.index]
      b.oninput = () => {
        if (!changing) remember()
        changing = true
        sound.scrub(a, b.value / 100)
        articulate(a, b.value / 100, true)
        syncPartSliders(controlsHere)
        draw()
      }
      b.onchange = () => {
        changing = false
        save()
      }
    })
    function all(v) {
      remember()
      articulateAll(controlsHere, v)
      inspect(o)
      save()
    }
    $('#open').onclick = () => all(1)
    $('#shut').onclick = () => all(0)
  }
  if (trays.length) gridEvents(trays)
  if (canEdit) {
    fields()
    each(
      '[data-field]',
      (b) =>
        (b.onchange = () => {
          if (!Number.isFinite(b.valueAsNumber)) return fields()
          remember()
          const n = b.valueAsNumber,
            i = +b.dataset.field
          if (i === 3) o.rotation.y = T.MathUtils.degToRad(n)
          else o.position[['x', 'z', 'y'][i]] = n
          save()
          draw()
          fields()
        }),
    )
    $('#hide').onclick = () => {
      remember()
      u.hidden = !u.hidden
      visibility()
      inspect(null)
      save()
      if (u.hidden) say('Hidden · Find it again in object search')
    }
    $('#rotate').onclick = () => {
      remember()
      o.rotation.y += Math.PI / 2
      save()
      draw()
      fields()
    }
    $('#reset').onclick = () => {
      remember()
      place(o, o.initial)
      visibility()
      save()
      inspect(o)
    }
    if (o.spec)
      $('#delete').onclick = () => {
        remember()
        u.removed = true
        visibility()
        save()
        inspect(null)
      }
  }
}
function fields() {
  const o = selection
  if (!o) return
  const vals = [o.position.x, o.position.z, o.position.y, T.MathUtils.radToDeg(o.rotation.y) % 360]
  each('[data-field]', (b) => (b.value = fmt(vals[b.dataset.field])))
}
const tape = new T.Group()
scene.add(tape)
let points = []
function clearTape() {
  points = []
  for (const c of tape.children) {
    c.geometry.dispose()
    c.material.dispose()
  }
  tape.clear()
  draw()
}
function measure(pt) {
  if (!pt) return
  if (points.length === 2) clearTape()
  points.push(pt)
  sound.cue(points.length === 2 ? 'finish' : 'mark')
  let dot = new T.Mesh(
    new T.SphereGeometry(state.mode === 'walk' ? 0.47 : 1.48, 16, 8),
    new T.MeshBasicMaterial({ color: 0xde7825, depthTest: false, transparent: true }),
  )
  dot.position.copy(pt)
  dot.renderOrder = 200
  tape.add(dot)
  if (points.length === 2) {
    const line = new T.Line(
      new T.BufferGeometry().setFromPoints(points),
      new T.LineBasicMaterial({ color: 0xd97923, depthTest: false, transparent: true }),
    )
    line.renderOrder = 200
    tape.add(line)
  }
  draw()
}
function updateHUD() {
  if (outline) {
    outline.material.depthTest = state.mode === 'walk'
    outline.box.copy(physicalBounds(selection))
    outline.visible = state.mode !== 'walk' || outline.box.distanceToPoint(target()) > 10
  }
  let html = ''
  function tag(pt, txt) {
    const [x, y, z] = project(pt)
    if (z > -1 && z < 1)
      html += '<div class="marker" style="left:' + x + 'px;top:' + y + 'px">' + txt + '</div>'
  }
  if (state.mode === 'plan' && !points.length && !selection && state.tool === 'select') {
    // The canvas can be short even on a wide phone. Measure the actual
    // projected room spacing as it changes with zoom and orientation.
    const span = project(new T.Vector3(100, 40, 0))[0] - project(new T.Vector3(0, 40, 0))[0]
    const overview = state.room === 'All rooms'
    const small = overview && span < 136
    roomKeys.slice(1).forEach((r, i) => {
      if (state.room !== 'All rooms' && r !== state.room) return
      const [x, z] = rooms[r]
      if (overview && (span < 39 || (span < 89 && ['Hall', 'Bath', 'En suite'].includes(r)))) return
      const size = [
        '14′ × 17′5″',
        '13′3″ × 9′11″',
        '',
        '6′7″ × 8′1″',
        '12′4″ × 11′7″',
        '11′5″ × 10′9″',
        '4′6″ × 10′9″',
      ][i]
      const label = small
        ? ['Living', 'Kitchen', 'Hall', 'Bath', 'Sewing', 'Bedroom', 'En suite'][i]
        : names[i + 1]
      tag(
        new T.Vector3(x, 40, z),
        small ? '<b>' + label + '</b>' : label + (size ? '<span>≈ ' + size + '</span>' : ''),
      )
    })
  }
  if (points.length === 1) tag(points[0], 'Pick end point')
  if (points.length === 2) {
    const d = points[0].distanceTo(points[1])
    tag(points[0].clone().lerp(points[1], 0.5), fmt(d) + '″ · ' + Math.round(25.4 * d) + ' mm')
  }
  if ($('#labels').innerHTML !== html) $('#labels').innerHTML = html
}
canvas.addEventListener(
  'pointerdown',
  (e) => {
    if (walk.active) return
    if (origin) origin.moved = true
    if (e.button !== 0 || !e.isPrimary) return
    const hit = state.tool === 'move' ? pick(e) : null
    origin = { x: e.clientX, y: e.clientY, id: e.pointerId, moved: false }
    $('#tip').textContent = ''
    if (movable(hit?.root)) {
      control(false)
      canvas.setPointerCapture(e.pointerId)
      drag = { o: hit.root, start: hit.root.position.clone(), pt: hit.pt }
      if (e.pointerType === 'touch' && compact.matches && !state.solo) inspect(null)
      else inspect(hit.root)
    }
    if (state.mode === 'walk') {
      walkAim = [e.clientX, e.clientY]
      canvas.setPointerCapture(e.pointerId)
    }
  },
  true,
)
canvas.addEventListener('pointermove', (e) => {
  if (walk.active) return
  if (origin) {
    if (e.pointerId !== origin.id) return
    if (Math.hypot(e.clientX - origin.x, e.clientY - origin.y) >= 5) origin.moved = true
    if (!origin.moved && (drag || walkAim)) return
  }
  if (drag) {
    const p = pick(e, drag.pt.y)
    if (!p) return
    const o = drag.o
    o.position.copy(drag.start).add(p.sub(drag.pt))
    if (e.shiftKey) {
      o.position.x = Math.round(o.position.x)
      o.position.z = Math.round(o.position.z)
    }
    fields()
    draw()
    return
  }
  if (walkAim) {
    orient(e.clientX - walkAim[0], e.clientY - walkAim[1])
    walkAim = [e.clientX, e.clientY]
    return
  }
  if (
    e.buttons ||
    (state.mode === 'walk' && state.keys.size) ||
    e.pointerType !== 'mouse' ||
    performance.now() - hoverTime < 55
  )
    return
  hoverTime = performance.now()
  const { root, joint } = pick(e),
    tip = $('#tip')
  tip.textContent =
    root && !root.userData.floor && (!root.userData.wall || joint?.run)
      ? displayName(root) + (joint ? ' · ' + joint.name : '')
      : ''
  tip.style.left = Math.min(e.clientX + 14, innerWidth - tip.offsetWidth - 10) + 'px'
  const y = e.clientY - canvas.getBoundingClientRect().top
  tip.style.top = (y < 46 ? y + 16 : y - 40) + 'px'
})
canvas.onpointerleave = () => ($('#tip').textContent = '')
canvas.addEventListener('wheel', () => ($('#tip').textContent = ''), { passive: true })
function finishPointer(commit = false) {
  const moved = drag && !drag.start.equals(drag.o.position)
  if (moved) {
    if (commit) remember()
    else {
      drag.o.position.copy(drag.start)
      fields()
      draw()
    }
  }
  const id = origin?.id
  origin = drag = walkAim = null
  if (id != null && canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id)
  control(true)
  return !!moved
}
canvas.onpointercancel = canvas.onlostpointercapture = (e) => {
  if (origin?.id === e.pointerId) finishPointer()
}
canvas.addEventListener('pointerup', (e) => {
  if (walk.active || origin?.id !== e.pointerId) return
  const click = !origin.moved && Math.hypot(e.clientX - origin.x, e.clientY - origin.y) < 5
  if (click && drag && !selection) inspect(drag.o)
  const moved = !!drag
  if (finishPointer(true)) {
    save()
    sound.cue('place')
  }
  if (!click || moved) return
  const { root, joint, pt } = pick(e)
  if (state.tool === 'measure') return measure(pt)
  if (state.tool === 'select' && joint && !e.shiftKey) return operate(root, joint)
  inspect(root && !root.userData.floor && !root.userData.wall ? root : null)
})
function operate(root, joint) {
  if (joint.run) return devices.use(joint)
  // Operate directly. Shift-click or the catalog still requests inspection.
  remember()
  articulate(joint, joint.target > 0.5 ? 0 : 1)
  save()
  $('#tip').textContent = ''
  if (selection === root) syncPartSliders(controls(root))
  else if (selection) inspect(null)
  draw()
}
window.onblur = () => {
  stopWalking()
  finishPointer()
}
const walkKey = (e) => e.code === 'ControlLeft' ? 'controlleft' : e.key.toLowerCase()
window.onkeyup = (e) => state.keys.delete(walkKey(e))
window.onkeydown = (e) => {
  if (!$('#status').hidden && e.key !== 'Escape') return
  if (document.querySelector('dialog.ticket[open]')) return
  if (state.journey?.paused) {
    if (e.key.toLowerCase() === 'n' && !e.repeat) sound.toggle()
    return
  }
  if (state.session) {
    if (e.key === 'Escape' && !e.defaultPrevented && !e.repeat) {
      e.preventDefault()
      state.session.close()
    }
    return
  }
  if (!$('#daypanel').hidden && e.key === 'Escape') {
    toggleClock(false)
    $('#light').focus()
    return
  }
  if (dialog.open || ['INPUT', 'SELECT'].includes(e.target.tagName)) return
  const k = e.key.toLowerCase()
  // Handle the physical left key before the editor shortcut filter.
  // Left Ctrl is crouch/dive in Walk. Keep movement and Use available while held.
  if (
    walk.active &&
    !e.metaKey &&
    !e.altKey &&
    (e.code === 'ControlLeft' ||
      (state.keys.has('controlleft') && (movementKeys.has(k) || k === 'e' || k === 'escape')))
  ) {
    return walk.keydown(e, walkKey(e))
  }
  if ((e.metaKey || e.ctrlKey) && k === 'z') {
    e.preventDefault()
    return undo(e.shiftKey)
  }
  if (e.metaKey || e.ctrlKey || e.altKey) return
  if (k === 'n' && !e.repeat) return sound.toggle()
  if (walk.active) return walk.keydown(e, k)
  if (
    state.mode === 'walk' &&
    ['w', 'a', 's', 'd', 'arrowleft', 'arrowright', 'arrowup', 'arrowdown', 'shift'].includes(k)
  ) {
    if (k.startsWith('arrow')) e.preventDefault()
    $('#tip').textContent = ''
    state.keys.add(k)
  }
  if (e.repeat) return
  if (k === 'h' || (k === 'escape' && document.body.classList.contains('clean'))) {
    toggleClock(false)
    inspect(null)
    document.body.classList.toggle('clean')
    resize()
    return
  }
  if (k === 'escape') {
    toggleClock(false)
    if (compact.matches) document.body.classList.add('closed')
    inspect(null)
    setTool('select')
  }
  if (k === 'f') go(state.room)
  if (['v', 'm', 'r'].includes(k)) setTool({ v: 'select', m: 'move', r: 'measure' }[k])
}

import { STLLoader } from 'three/addons/loaders/STLLoader.js'
import { cuts, ceilings } from './architecture.js'
function modal(name, html) {
  stopWalking()
  output.innerHTML = title(name) + html
  icons()
  output.querySelector('.close').onclick = () => dialog.close()
  if (!dialog.open) dialog.showModal()
}
dialog.onclick = (e) => {
  if (e.target === dialog) dialog.close()
}
$('#catalog').onclick = () => {
  modal(
    'Find an object',
    '<input id="query" placeholder="Search rooms, objects or brands"><div id="results"></div>',
  )
  const search = $('#query')
  function results() {
    const q = search.value.toLowerCase().trim()
    $('#results').innerHTML =
      items
        .map((o, i) => {
          const u = o.userData
          if (
            u.removed ||
            u.wall ||
            u.floor ||
            !(
              o.name +
              ' ' +
              displayName(o) +
              ' ' +
              u.room +
              ' ' +
              (u.note || '') +
              ' ' +
              (devices.shortcut(o)?.name || '')
            )
              .toLowerCase()
              .includes(q)
          )
            return ''
          return (
            '<button class="entry" data-find="' +
            i +
            '">' +
            esc(displayName(o)) +
            '<span>' +
            esc(u.room) +
            (u.hidden ? ' · Hidden' : '') +
            '</span></button>'
          )
        })
        .join('') || '<p>No matching objects</p>'
    each(
      '[data-find]',
      (b) =>
        (b.onclick = () => {
          const o = items[b.dataset.find]
          if (o.userData.hidden || !state.layers[o.userData.layer]) {
            remember()
            o.userData.hidden = false
            state.layers[o.userData.layer] = true
            visibility()
            save()
          }
          dialog.close()
          if (compact.matches) document.body.classList.add('closed')
          setTool('select')
          inspect(o)
          focus(o)
        }),
    )
  }
  search.oninput = results
  results()
  search.focus()
}
function download(data, name) {
  const url = URL.createObjectURL(data instanceof Blob ? data : new Blob([data]))
  let a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}
async function glb() {
  dialog.close()
  say('Preparing 3D model…')
  // Export at full wall height with the selected layers and current articulation.
  const copy = home.clone(true)
  copy.scale.setScalar(0.0254)
  const original = [],
    clones = []
  home.traverse((o) => original.push(o))
  copy.traverse((o) => clones.push(o))
  for (const [i, o] of original.entries()) {
    const c = clones[i]
    if (o.userData.soft || o.userData.transient || ceilings.includes(o)) {
      c.visible = false
      continue
    }
    if (cuts.some((p) => p[0] === o)) c.visible = true
    if (o.parent === home)
      c.visible =
        (!state.solo || state.solo === o) &&
        !!state.layers[o.userData.layer] &&
        !o.userData.hidden &&
        !o.userData.removed
    if (o.userData.joint != null) {
      const a = actions[o.userData.joint]
      c.userData.motion = { kind: a.kind, axis: a.axis, delta: a.delta, rest: a.base }
    }
  }
  try {
    const { GLTFExporter } = await import('three/addons/exporters/GLTFExporter.js')
    const blob = await new GLTFExporter().parseAsync(copy, {
      binary: true,
      onlyVisible: true,
      maxTextureSize: 1024,
    })
    download(blob, "Mason's Apartment Editor.glb")
    say('Model exported in meters')
  } catch (e) {
    console.error(e)
    say('Could not export this model')
  }
}
function layouts() {
  let saved = []
  try {
    saved = JSON.parse(localStorage.getItem(key + '.layouts') || '[]')
  } catch {}
  modal(
    'Layouts',
    '<p>Edits save in this browser. Export a layout to keep a portable copy.</p><div class="row"><input id="name" maxlength="48" style="width:70%" placeholder="Layout name"><button id="save" class="main">' +
      icon('save') +
      'Save</button></div><hr>' +
      saved
        .map(
          (s, i) =>
            '<div class="row"><button style="justify-content:start;max-width:80%;overflow:hidden" data-load="' +
            i +
            '">' +
            esc(s.name) +
            '</button><button title="Remove saved layout" data-remove="' +
            i +
            '">' +
            icon('trash-2') +
            '</button></div>',
        )
        .join('') +
      '<button class="entry" id="base">' +
      icon('rotate-ccw') +
      'Original apartment</button><button class="entry" id="closeall">' +
      icon('door-open') +
      'Reset moving parts</button><hr><small>Exchange</small><button class="entry" id="json">' +
      icon('download') +
      'Export editable layout · JSON</button><button class="entry" id="load">' +
      icon('upload') +
      'Load layout · JSON</button><button class="entry" id="glb">' +
      icon('box') +
      'Export visible layers · GLB</button><button class="entry" id="jpg">' +
      icon('download') +
      'Save current view · PNG</button>',
  )
  function put() {
    try {
      localStorage.setItem(key + '.layouts', JSON.stringify(saved))
      layouts()
    } catch {
      say('Storage full. Export JSON instead.')
      dialog.close()
    }
  }
  $('#save').onclick = () => {
    saved.push({ name: $('#name').value.trim() || 'Layout ' + (saved.length + 1), data: snap() })
    put()
  }
  each(
    '[data-load]',
    (b) =>
      (b.onclick = () => {
        dialog.close()
        remember()
        restore(saved[b.dataset.load].data)
        go('All rooms', 'orbit')
      }),
  )
  each(
    '[data-remove]',
    (b) =>
      (b.onclick = () => {
        if (b.textContent !== 'Remove?') {
          b.textContent = 'Remove?'
          return
        }
        saved.splice(+b.dataset.remove, 1)
        put()
      }),
  )
  $('#base').onclick = () => {
    dialog.close()
    remember()
    devices.reset()
    restore(pristine)
    go('All rooms', 'orbit')
  }
  $('#closeall').onclick = () => {
    remember()
    actions.forEach((a) => (a.target = 0))
    save()
    draw()
    inspect(null)
    dialog.close()
  }
  $('#json').onclick = () => download(JSON.stringify(snap(), null, 2), "Mason's Apartment Editor.json")
  $('#load').onclick = () => choose('.json')
  $('#glb').onclick = glb
  $('#jpg').onclick = () => canvas.toBlob((b) => download(b, "Mason's Apartment Editor.png"))
}
$('#layouts').onclick = layouts
function createBlock(spec, model) {
  if (
    typeof spec?.id !== 'string' ||
    typeof spec.name !== 'string' ||
    !(spec.room in rooms) ||
    !Array.isArray(spec.initial) ||
    spec.initial.length !== 4 ||
    !spec.initial.every(Number.isFinite) ||
    !Array.isArray(spec.dims) ||
    spec.dims.length !== 3 ||
    !spec.dims.every((n) => Number.isFinite(n) && n > 0 && n < 5000)
  )
    throw Error('Invalid object')
  const [w, d, h] = spec.dims
  const o = item(
    spec.name,
    'equipment',
    spec.room,
    0,
    0,
    0,
    0,
    spec.file
      ? 'Imported model · check scale before fitting.'
      : 'Custom volume · dimensions supplied in the viewer.',
  )
  o.userData.key = 'custom:' + spec.id
  o.spec = spec
  o.initial = spec.initial
  o.size = new T.Vector3(w, h, d)
  place(o, o.initial)
  if (model) o.add(model)
  else box(o, 0, h / 2, 0, w, h, d, spec.color || '#ae683e', Math.min(0.15, h * 0.08))
  return o
}
function addBlock(dims, name, color, model, file) {
  remember()
  inspect(null)
  const room = state.room === 'All rooms' ? 'Living' : state.room
  const stations = {
    Living: [142, 36.44, 185.2],
    Kitchen: [59, 36.03, 107],
    Hall: [180, 0.04, 142],
    Bath: [210, 0.04, 57],
    Sewing: [311, 0.04, 80],
    Bedroom: [327.5, 30.76, 268.35],
    'En suite': [357, 0.04, 236],
  }
  const at = stations[room].slice()
  if (dims[2] > 98 - at[1] || dims[0] > 44 || dims[1] > 28) {
    at[1] = 0
    if (room === 'Living') {
      at[0] = 99
      at[2] = 159
    }
  }
  const spec = { dims, id: crypto.randomUUID(), name, color, room, initial: [...at, 0], file }
  const o = createBlock(spec, model)
  dialog.close()
  state.layers.equipment = true
  visibility()
  setTool('move')
  inspect(o)
  focus(o)
  save()
}
$('#add').onclick = () => {
  modal(
    'Add to apartment',
    '<p>Check a footprint, try a shelf or bring in a custom part. New pieces go on the Equipment layer.</p><label>Object name<input id="object" maxlength="46" value="New shelf"></label><div class="fields">' +
      ['Width', 'Depth', 'Height']
        .map(
          (n, i) =>
            '<label>' +
            n +
            ' (in)<input type="number" id="dim' +
            i +
            '" min=".01" max="480" step="any" value="' +
            [24, 10, 1][i] +
            '"></label>',
        )
        .join('') +
      '</div><div class="row"><input id="color" type="color" value="#b77349" style="width:50px;height:39px;padding:2px"><button id="block" class="main">' +
      icon('plus') +
      'Add volume</button></div><hr><button class="entry" id="import">' +
      icon('upload') +
      'Import STL or GLB</button><p>Use millimeters and Z up for STL, meters and Y up for self-contained GLB. Large imports may require a JSON export for storage.</p>',
  )
  $('#block').onclick = () => {
    const dims = [0, 1, 2].map((i) => $('#dim' + i).valueAsNumber)
    if (!dims.every((d) => d > 0 && d <= 480)) {
      return $('#dim' + dims.findIndex((n) => !(n > 0 && n <= 480))).reportValidity()
    }
    addBlock(dims, $('#object').value.trim() || 'New object', $('#color').value)
  }
  $('#import').onclick = () => choose('.stl,.glb')
}
function choose(type) {
  const f = $('#file')
  f.value = ''
  f.accept = type
  f.click()
}
async function modelFrom(file) {
  const buff = Uint8Array.from(atob(file.bytes), (c) => c.charCodeAt(0)).buffer
  let mesh
  if (file.type === 'stl') {
    const g = new STLLoader().parse(buff)
    g.rotateX(-Math.PI / 2)
    g.scale(1 / 25.4, 1 / 25.4, 1 / 25.4)
    mesh = new T.Mesh(g, mat('#7c9684'))
  } else {
    const bin = new DataView(buff)
    const meta = JSON.parse(
      new TextDecoder().decode(new Uint8Array(buff, 20, bin.getUint32(12, true))),
    )
    if (
      [...(meta.images || []), ...(meta.buffers || [])].some(
        (a) => a.uri && !a.uri.startsWith('data:'),
      )
    )
      throw Error('Use an embedded GLB')
    const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js')
    mesh = (await new GLTFLoader().parseAsync(buff, '')).scene
    mesh.scale.multiplyScalar(1 / 0.0254)
  }
  mesh.traverse((o) => {
    o.userData = {}
    if (o.isMesh) o.castShadow = o.receiveShadow = true
  })
  const b = new T.Box3().setFromObject(mesh),
    center = b.getCenter(new T.Vector3()),
    size = b.getSize(new T.Vector3())
  mesh.position.sub(center)
  mesh.position.y += size.y / 2
  return { mesh, dims: [size.x, size.z, size.y] }
}
async function loadData(data) {
  if (data?.version !== 1 || !Array.isArray(data.custom)) throw Error('Invalid layout')
  for (let s of data.custom)
    if (s.file && !items.some((o) => o.spec?.id === s.id)) {
      const { mesh } = await modelFrom(s.file)
      createBlock(s, mesh)
    }
  restore(data)
}
$('#file').onchange = async (e) => {
  const f = e.target.files[0]
  if (!f) return
  dialog.close()
  try {
    const type = f.name.split('.').pop().toLowerCase()
    if (type === 'json') {
      const data = JSON.parse(await f.text())
      remember()
      await loadData(data)
      go('All rooms', 'orbit')
      return
    }
    if (!['stl', 'glb'].includes(type)) throw Error('Choose GLB, STL or a layout')
    const bytes = await new Promise((res, rej) => {
      const r = new FileReader()
      r.onload = () => res(r.result.split(',')[1])
      r.onerror = rej
      r.readAsDataURL(f)
    })
    const file = { bytes, type },
      { mesh, dims } = await modelFrom(file)
    addBlock(dims, f.name, '', mesh, file)
  } catch (e) {
    console.error(e)
    say('File could not be read. Use a standalone GLB, STL or an exported layout.')
  }
}
$('#help').onclick = (event) => {
  const touch = walk.prefersTouch(event)
  const hints = touch
    ? [['View', 'Drag to orbit. Pinch to zoom.'], ['Walk', 'Use the stick to move. Swipe to look.'], ['Use', 'Tap an object or the hand icon.']]
    : [['View', 'Drag to orbit. Scroll to zoom.'], ['Walk', 'WASD to move. Mouse to look. Esc for menus.'], ['Use', 'Click an object or aim and press E.']]
  hints.push(['Lights', 'Try a lamp or wall switch. Open the clock for all lights.'])
  modal(
    'Quick guide',
    '<dl class="quickGuide">' + hints.map(([label, text]) =>
      '<dt>' + label + '</dt><dd>' + text + '</dd>').join('') +
      '</dl><details class="credits"><summary>Credits &amp; licenses</summary><pre>' +
      esc('Original code only · Mason’s Apartment Editor\n\n' + license +
        '\nStandalone media are excluded. Third-party software, fonts and assets retain their own terms.\n' +
        notices) + '</pre></details>',
  )
}
async function init() {
  await window.apartmentStyles
  try {
    const previous = localStorage.getItem(key)
    if (previous) await loadData(JSON.parse(previous))
  } catch (e) {
    console.warn(e)
    say('Saved layout could not be opened')
  }
  await start()
  $('#undo').disabled = $('#redo').disabled = true
}
init().catch((error) => {
  console.error(error)
  window.apartmentFailed?.()
})

import { batch, group } from './kit.js'
// Coarse clearance preview, no production mating profiles or tolerances.
function gridInfo(a) {
  const [w, d, y, z, h] = a.o.userData.tray,
    pitch = 42 / 25.4
  return { cols: Math.floor(w / pitch), rows: Math.floor(d / pitch), pitch, w, d, y, z, h }
}
function toggleGrid(a, on) {
  if (on && !a.grid) {
    const { cols, rows, pitch, y, z, h } = gridInfo(a)
    const g = group(a.o, 0, y + 0.025, z)
    g.name = '42 mm drawer study'
    const width = pitch * cols,
      depth = pitch * rows
    box(g, 0, 0.073, 0, width, 0.14, depth, '#739788')
    const lift = Math.min(0.82, h - 0.1)
    for (let i = 0; i <= cols; i++)
      box(g, i * pitch - width / 2, lift / 2, 0, 0.067, lift, depth, '#bad2bf', 0.028)
    for (let j = 0; j <= rows; j++)
      box(g, 0, lift / 2, j * pitch - depth / 2, width, lift, 0.067, '#bad2bf', 0.028)
    batch(g)
    a.grid = g
  }
  if (a.grid) a.grid.visible = on
  draw()
}
function gridPanel(trays) {
  return (
    '<hr><small>Gridfinity preview</small><select id="tray" aria-label="Drawer">' +
    trays
      .map(
        (a, i) =>
          '<option value="' +
          i +
          '" ' +
          (a.target > 0 ? 'selected' : '') +
          '>' +
          esc(a.name) +
          '</option>',
      )
      .join('') +
    '</select><p id="capacity"></p><div class="row"><button id="showgrid"></button></div>'
  )
}
function gridEvents(trays) {
  const choose = $('#tray'),
    btn = $('#showgrid')
  function sync() {
    const a = trays[choose.value],
      { cols, rows, w, d } = gridInfo(a)
    $('#capacity').innerHTML =
      '<b>' +
      cols +
      ' × ' +
      rows +
      ' cells</b> on a 42 mm pitch<br>Estimated interior ' +
      Math.round(w * 25.4) +
      ' × ' +
      Math.round(d * 25.4) +
      ' mm. Verify before printing.'
    btn.textContent = a.grid?.visible ? 'Remove grid' : 'Open with grid'
  }
  btn.onclick = () => {
    const a = trays[choose.value]
    remember()
    toggleGrid(a, !a.grid?.visible)
    if (a.grid.visible) {
      trays.forEach((t) => articulate(t, t === a ? 1 : 0))
      const old = choose.value
      inspect(selection)
      $('#tray').value = old
      $('#tray').onchange()
    } else sync()
    save()
  }
  choose.onchange = sync
  sync()
}
