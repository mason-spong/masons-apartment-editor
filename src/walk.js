import { diagnosticMenu } from './fieldKit.js'
import { sound } from './sound.js'
import { $, canvas, orient, pick, resize, state, stopWalking } from './view.js'
import { directPointer, useTouchControls } from './walkInput.js'

export const movementKeys = new Set([
  'w',
  'a',
  's',
  'd',
  'arrowleft',
  'arrowright',
  'arrowup',
  'arrowdown',
  'pageup',
  'pagedown',
  'shift',
  ' ',
  'controlleft',
])

function actionName({ name, root, target, run }) {
  if (run) return name
  const back = target > 0.5
  if (name.startsWith('Raise ')) return back ? name.replace('Raise', 'Lower') : name
  if (name === 'Swivel') return back ? 'Straighten chair' : 'Swivel chair'
  if (name === 'Fold panels') return back ? 'Unfold panels' : name
  const label = name === 'Door' ? root.name : name
  return (back ? 'Close ' : 'Open ') + label[0].toLowerCase() + label.slice(1)
}

export function createWalk(operate, inspect, suspend) {
  const hud = $('#walkHUD'),
    menu = $('#walkMenu'),
    stick = $('#stick'),
    use = $('#use'),
    hint = $('#walkHint')
  const loading = $('#status')
  const locked = () => document.pointerLockElement === canvas
  let active = false,
    look,
    thumb,
    aimTimer,
    hintTimer,
    resumeTimer,
    lastPress,
    lastAim = 0,
    touch = false,
    quietEntry = false
  const prefersTouch = (e, resumeTouch) => useTouchControls(e, lastPress, resumeTouch)
  document.addEventListener(
    'pointerdown',
    (e) => {
      lastPress = e.pointerType
      if (!active || touch || !directPointer(lastPress)) return
      // A hybrid can switch to touch mid-walk. Drop the locked HUD before
      // releasing capture so pointerlockchange doesn't pause the walk.
      touch = true
      document.body.classList.remove('clean')
      hud.classList.add('touch')
      guide()
      if (locked()) document.exitPointerLock()
    },
    true,
  )
  function center() {
    const r = canvas.getBoundingClientRect()
    return pick({ clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 })
  }
  function updateAim() {
    if (!active || aimTimer || hud.querySelector('#resumeJourney:disabled')) return
    const delay = 65 - (performance.now() - lastAim)
    if (delay > 0) {
      aimTimer = setTimeout(() => {
        aimTimer = null
        updateAim()
      }, Math.ceil(delay))
      return
    }
    lastAim = performance.now()
    const { joint } = center()
    hud.classList.toggle('ready', !!joint)
    use.disabled = !joint
    const label = joint ? actionName(joint) : ''
    if (label && $('#prompt span').textContent !== label) {
      $('#prompt span').textContent = label
    }
    const action = label || 'Use centered object'
    if (use.getAttribute('aria-label') !== action) use.setAttribute('aria-label',action)
  }
  function interact(hit, inspectOnly = false) {
    if (!active) return
    const { root, joint } = hit
    if (inspectOnly && !state.reflected && root && !root.userData.floor && !root.userData.wall) {
      exit()
      inspect(root)
    } else if (joint && !inspectOnly) operate(root, joint)
  }
  function offerResume() {
    let resume = hud.querySelector('#resumeJourney')
    if (!resume) {
      resume = document.createElement('button')
      resume.id = 'resumeJourney'
      resume.innerHTML = '<kbd>R</kbd> Resume journey'
      resume.onclick = async () => {
        if (resume.disabled) return
        resume.disabled = true
        use.disabled = true
        hud.classList.remove('ready')
        resume.textContent = 'Resuming…'
        if (await state.journey.resume()) {
          resume.remove()
          updateAim()
        } else {
          resume.textContent = 'Retry journey'
          resume.disabled = false
        }
      }
      hud.append(resume)
    }
    clearTimeout(resumeTimer)
    resumeTimer = setTimeout(() => {
      if (!resume.disabled) resume.remove()
    }, 10000)
  }
  function guide() {
    if (!active) return
    clearTimeout(hintTimer)
    const mouseLocked = !touch && locked()
    hud.classList.toggle('locked', mouseLocked)
    $('#walkSound').tabIndex = mouseLocked ? -1 : 0
    if (quietEntry || state.beyond || state.reflected) {
      hint.hidden = true
      return
    }
    if (state.journey?.trail) offerResume()
    hint.innerHTML = touch
      ? 'Stick to move · Swipe to look · Tap to use'
      : '<span><kbd>WASD</kbd> Move</span><span><kbd>' +
        (locked() ? 'Mouse' : 'Drag') +
        '</kbd> Look</span><span><kbd>E</kbd> Use</span><span><kbd>Shift</kbd> Run</span>'
    hint.hidden = false
    for (const animation of hint.getAnimations()) animation.currentTime = 0
    hintTimer = setTimeout(() => (hint.hidden = true), 5600)
  }
  function enter(e, quiet = false) {
    quietEntry = quiet
    touch = prefersTouch(e, quiet && touch)
    hud.classList.remove('locked')
    active = true
    document.body.classList.add('walking')
    hud.hidden = false
    hud.classList.toggle('touch', touch)
    stopWalking()
    canvas.focus({ preventScroll: true })
    resize()
    guide()
    if (!touch && canvas.requestPointerLock) {
      // Embedded viewers may disallow capture. The drag controls remain live.
      try {
        canvas.requestPointerLock()?.catch(() => {
          if (active) guide()
        })
      } catch {
        guide()
      }
    }
  }
  function releaseStick() {
    thumb = null
    stick.firstElementChild.style.translate = ''
    stick.classList.remove('held', 'running')
    state.stickRun = false
    state.stick.set(0, 0)
  }
  function exit(temporary = false) {
    if (!active) return
    active = false
    hud.querySelector('#resumeJourney')?.remove()
    look = null
    releaseStick()
    stopWalking()
    clearTimeout(aimTimer)
    clearTimeout(hintTimer)
    clearTimeout(resumeTimer)
    aimTimer = null
    if (locked()) document.exitPointerLock()
    hint.hidden = true
    hud.classList.remove('ready')
    use.disabled = true
    hud.hidden = true
    document.body.classList.remove('walking', 'clean')
    if ((state.beyond || state.reflected) && temporary !== true) {
      state.journey.save()
      state.journey.paused = true
      const pause = document.createElement('div')
      pause.id = 'hold'
      pause.setAttribute('role', 'dialog')
      pause.setAttribute('aria-modal', 'true')
      pause.setAttribute('aria-labelledby', 'pauseTitle')
      const water = state.beyond?.wading || state.beyond?.swimming || state.beyond?.water
      pause.innerHTML = `
        <article>
          <h2 id="pauseTitle">Paused</h2>
          <button id="continue">Resume</button>
          <button id="suspend">Save &amp; return to apartment</button>
          <details>
            <summary>Controls</summary>
            <dl>
              <dt>Move</dt><dd>${touch ? 'Stick' : 'WASD'}</dd>
              <dt>Look</dt><dd>${touch ? 'Swipe' : 'Mouse or drag'}</dd>
              <dt>Use</dt><dd>${touch ? 'Tap' : 'E or click'}</dd>
              <dt>${water ? 'Swim faster' : 'Run'}</dt><dd>${touch ? 'Push past rim' : 'Shift'}</dd>
              <dt>${water ? 'Dive' : 'Crouch'}</dt><dd>${touch ? 'Hold ↓' : 'Left Ctrl'}</dd>
              <dt>${water ? 'Surface / climb' : 'Jump'}</dt><dd>${touch ? '↑' : 'Space'}</dd>
            </dl>
          </details>
        </article>`
      const controls = pause.querySelector('details')
      diagnosticMenu(controls)
      document.body.append(pause)
      document.body.classList.add('holding')
      const finish = () => {
        state.journey.paused = false
        pause.remove()
        document.body.classList.remove('holding')
      }
      $('#continue').onclick = (e) => {
        finish()
        enter(e, true)
      }
      $('#suspend').onclick = () => {
        finish()
        state.journey.suspend()
        suspend()
        resize()
      }
      if (state.directory) {
        const directory = document.createElement('button')
        directory.id = 'chooseStop'
        directory.textContent = 'Directory'
        directory.onclick = () => {
          finish()
          state.journey.suspend()
          suspend()
          resize()
          state.directory()
        }
        $('#continue').after(directory)
      }
      pause.onkeydown = (e) => {
        if (e.key === 'Escape') {
          e.preventDefault()
          e.stopPropagation()
          if (e.repeat) return
          if (controls.open) {
            controls.open = false
            controls.querySelector('summary').focus()
          } else $('#continue').click()
          return
        }
        if (!['Tab', 'ArrowUp', 'ArrowDown'].includes(e.key)) return
        e.preventDefault()
        const options = [...pause.querySelectorAll('button, summary')].filter((el) => el.offsetHeight)
        const step = e.key === 'ArrowUp' || (e.key === 'Tab' && e.shiftKey) ? -1 : 1
        options[(options.indexOf(e.target) + step + options.length) % options.length]?.focus()
      }
      $('#continue').focus({ preventScroll: true })
      return
    }
    resize()
    $('[data-mode=walk]').focus({ preventScroll: true })
  }
  document.addEventListener('pointerlockchange', () => {
    if (locked()) {
      if (!active || touch) return document.exitPointerLock()
      look = null
      guide()
    } else if (hud.classList.contains('locked')) exit()
  })
  document.addEventListener('mousemove', (e) => {
    if (active && loading.hidden && locked()) orient(e.movementX * 0.55, e.movementY * 0.55)
  })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) exit()
  })
  window.addEventListener('blur', exit)
  window.addEventListener('pagehide', exit)
  menu.onclick = exit
  use.onclick = () => interact(center())
  // macOS can send Control-click as a secondary click while crouching.
  const crouchClick = (e) => active && e.ctrlKey && state.keys.has('controlleft')
  canvas.addEventListener('contextmenu', (e) => {
    if (crouchClick(e)) e.preventDefault()
  })
  canvas.addEventListener('auxclick', (e) => {
    if (e.button === 2 && crouchClick(e)) interact(locked() ? center() : pick(e), e.shiftKey)
  })
  canvas.addEventListener('click', (e) => {
    if (active && loading.hidden && locked()) interact(center(), e.shiftKey)
  })
  canvas.addEventListener('pointerdown', (e) => {
    if (!active || locked() || look || e.button !== 0) return
    canvas.setPointerCapture(e.pointerId)
    look = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false }
  })
  canvas.addEventListener('pointermove', (e) => {
    if (look?.id !== e.pointerId) return
    const dx = e.clientX - look.x,
      dy = e.clientY - look.y
    if (!look.moved && Math.hypot(dx, dy) < 6) return
    look.moved = true
    look.x = e.clientX
    look.y = e.clientY
    orient(dx, dy)
  })
  canvas.addEventListener('pointerup', (e) => {
    if (look?.id !== e.pointerId) return
    if (!look.moved && Math.hypot(e.clientX - look.x, e.clientY - look.y) < 6)
      interact(pick(e), e.shiftKey)
    look = null
  })
  canvas.addEventListener('lostpointercapture', (e) => {
    if (look?.id === e.pointerId) look = null
  })
  stick.onpointerdown = (e) => {
    if (thumb != null) return
    thumb = e.pointerId
    stick.setPointerCapture(thumb)
    stick.classList.add('held')
    stick.onpointermove(e)
  }
  stick.onpointermove = (e) => {
    if (e.pointerId !== thumb) return
    const r = stick.getBoundingClientRect(),
      radius = r.width * 0.32
    const dx = e.clientX - r.left - r.width / 2,
      dy = e.clientY - r.top - r.height / 2
    const length = Math.hypot(dx, dy)
    const pressure = Math.max(0, Math.min(1, (length / radius - 0.1) / 0.9))
    // Allow pushing past the rim to sprint. A dead band at the edge
    // prevents chatter between gaits when the thumb rests there.
    state.stickRun = !!state.beyond && length > r.width * (state.stickRun ? 0.43 : 0.51)
    stick.classList.toggle('running', state.stickRun)
    state.stick.set(dx, dy).setLength(pressure)
    stick.firstElementChild.style.translate =
      state.stick.x * radius + 'px ' + state.stick.y * radius + 'px'
  }
  stick.onlostpointercapture =
    stick.onpointercancel =
    stick.onpointerup =
      (e) => {
        if (e.pointerId === thumb) releaseStick()
      }
  for (const [key, text, title] of [
    [' ', '↑', 'Jump, climb or swim up'],
    ['touchdown', '↓', 'Crouch or dive'],
  ]) {
    const b = document.createElement('button')
    b.className = 'vertical-motion'
    b.textContent = text
    b.setAttribute('aria-label', title)
    b.dataset.up = String(key === ' ')
    b.onpointerdown = (e) => {
      e.preventDefault()
      b.setPointerCapture(e.pointerId)
      state.keys.add(key)
    }
    b.onpointerup = b.onpointercancel = b.onlostpointercapture = () => state.keys.delete(key)
    hud.append(b)
  }
  function keydown(e, k) {
    if (k === 'escape' || k === 'tab') {
      e.preventDefault()
      exit()
      return
    }
    // Consume Ctrl+E even on repeat so browser search can't take focus.
    if (k === 'e') e.preventDefault()
    if (movementKeys.has(k)) {
      e.preventDefault()
      state.keys.add(k)
    }
    if (e.repeat) return
    if (k === 'r' && !state.beyond && !state.reflected && state.journey.trail) {
      const b = hud.querySelector('#resumeJourney')
      if (b) b.click()
      else state.journey.resume()
    }
    if (k === 'e') interact(center(), e.shiftKey)
    if (k === 'h' && !touch) document.body.classList.toggle('clean')
  }
  return {
    get active() {
      return active
    },
    get touch() {
      return touch
    },
    exit,
    enter,
    guide,
    prefersTouch,
    updateAim,
    keydown,
  }
}
