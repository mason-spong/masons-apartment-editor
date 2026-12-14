import { lightControls } from './circuits.js'
import { sound } from './sound.js'
import {
  state,
  redrawCamera,
  canvas,
  draw,
  stopWalking,
  control,
  focusDevice,
  resize,
} from './view.js'
import { television } from './tv.js'
import { appliances } from './appliances.js'
import { computers } from './computers.js'
import { mystery } from './mystery.js'
import './interaction.css'

// The same target and verb drive touch, pointer lock, hover, and the editor.
// A device can own the camera temporarily without changing the saved room.
export function interactions(walk, cleanup) {
  const notes = mystery()
  const pc = computers(),
    tv = television()
  const systems = [notes, lightControls(state, redrawCamera, sound.rocker), pc, tv, appliances()]
  state.behaviors = systems
  function open(element, onClose, shot) {
    const resume = walk.active,
      touch = walk.touch
    walk.exit(true)
    cleanup()
    control(false)
    stopWalking()
    const oldFocus = document.activeElement
    const previous = [...document.body.children].filter((n) => !n.inert && n.tagName !== 'SCRIPT')
    for (const child of previous) child.inert = true
    element.classList.add('activity')
    document.body.classList.add('engaged')
    document.body.append(element)
    const restore = shot ? focusDevice(shot) : null
    resize()
    if (!element.hasAttribute('tabindex')) element.tabIndex = -1
    element.focus({ preventScroll: true })
    state.session = { close }
    function close() {
      if (state.session?.close !== close) return
      state.session = null
      onClose?.()
      restore?.()
      element.remove()
      for (const child of previous) child.inert = false
      document.body.classList.remove('engaged')
      control(true)
      resize()
      draw()
      if (resume && !document.hidden) walk.enter({ pointerType: touch ? 'touch' : 'mouse' }, true)
      else if (oldFocus?.isConnected) oldFocus.focus({ preventScroll: true })
      else canvas.focus({ preventScroll: true })
    }
    return close
  }
  return {
    shortcut(root) {
      if (root.name === 'Wall-mounted TV') return tv.hit(root)
      if (state.layers.equipment) return pc.shortcut(root)
    },
    use(joint) {
      document.querySelector('#tip').textContent = ''
      joint.run({ open })
      draw()
    },
    reset() {
      for (const s of systems) s.reset?.()
    },
  }
}
