import { switchLevel } from './fixtures.js'

// Viewing settings, like the clock. A local change leaves all other circuits
// following the selected preset. Choosing a preset clears the exceptions.
const labels = {
  Living: 'Living room',
  Kitchen: 'Kitchen',
  Sewing: 'Sewing room',
  Bedroom: 'Bedroom',
  Bath: 'Bath',
  'En suite': 'En suite',
  Entry: 'Entry lamp',
  Globe: 'Floor lamp',
  Desk: 'Desk lamp',
  Bedside: 'Bedside lamp',
}
const duskPower = {
  Living: 0,
  Kitchen: 0.26,
  Sewing: 0.42,
  Bedroom: 0,
  Bath: 0.27,
  'En suite': 0.27,
}
const manual = new Map()
const levels = new Map()
const automatic = new Map()
const controls = new Map()
let version = 0
export function preset(mode, state) {
  manual.clear()
  state.fixtures = mode
  version++
}
export function lightFrame(mode, evening) {
  for (const id in labels) {
    const power = duskPower[id]
    let value =
      power === undefined
        ? mode === 'on'
          ? 1
          : mode === 'off'
            ? 0
            : id === 'Desk'
              ? 0
              : evening
        : switchLevel(mode, evening) * (mode === 'auto' ? power : 1)
    automatic.set(id, value)
    if (manual.has(id)) value = manual.get(id)
    const on = value > 0.001
    if (controls.has(id) && (!levels.has(id) || levels.get(id) > 0.001 !== on))
      controls.get(id).setAttribute('aria-checked', String(on))
    levels.set(id, value)
  }
  const select = document.getElementById?.('fixtures')
  const selected = manual.size ? 'custom' : mode
  if (select && select.value !== selected) select.value = selected
  return version
}
export function level(id) {
  return levels.get(id) ?? 0
}
export function lightControls(state, redraw, click, ui = document) {
  function toggle(id) {
    if (state.beyond) return
    const on = (manual.get(id) ?? level(id)) <= 0.001
    // Returning a rocker to its preset state restores the original dimmer
    // level and lets that circuit follow the next sunrise or sunset.
    if (on === (automatic.get(id) > 0.001)) manual.delete(id)
    else manual.set(id, on ? 1 : 0)
    version++
    click(on)
    redraw()
  }
  const list = ui.querySelector('#lightList')
  list.addEventListener('toggle', () => {
    if (list.open) list.scrollIntoView({ block: 'nearest' })
  })
  for (const [id, name] of Object.entries(labels)) {
    const button = ui.createElement('button')
    button.type = 'button'
    button.setAttribute('role', 'switch')
    button.setAttribute('aria-checked', String(level(id) > 0.001))
    button.textContent = name
    button.onclick = () => toggle(id)
    controls.set(id, button)
    list.querySelector('div').append(button)
  }
  function lampAction(id) {
    const name = labels[id].toLowerCase() + (id in duskPower ? ' lights' : '')
    return { name: 'Turn ' + (level(id) > 0.001 ? 'off ' : 'on ') + name, run: () => toggle(id) }
  }
  return {
    lampAction,
    hit(root, joint, point, mesh) {
      if (state.beyond) return
      for (let obj = mesh; obj; obj = obj.parent) {
        const id = obj.userData.circuit
        if (id && Object.hasOwn(labels, id)) return lampAction(id)
        if (obj === root) break
      }
    },
    reset() {
      preset('auto', state)
    },
  }
}
