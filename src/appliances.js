import './appliances.css'
import { actions, items } from './kit.js'
import { sound } from './sound.js'
import { articulate } from './motion.js'
import { burner, display, ovenGlow, polish, pool, water } from './applianceEffects.js'
import { chime, voice } from './applianceAudio.js'

const clamp = (n, min, max) => Math.max(min, Math.min(max, n))
const two = (n) => String(n).padStart(2, '0')
const minutes = (n) => two(Math.floor(n / 60)) + ':' + two(n % 60)
const ease = (n, target, amount) => n + clamp(target - n, -amount, amount)
const action = (name, run) => ({ name, run })
const toggle = (label, on, fn) =>
  action('Turn ' + (on ? 'off ' : 'on ') + label, () => {
    sound.cue('switch')
    fn(!on)
  })
const button = (key, label, main = false) =>
  '<button type="button" data-ap="' +
  key +
  '"' +
  (main ? ' class="main"' : '') +
  '>' +
  label +
  '</button>'
const row = (...children) => '<div class="ap-row">' + children.join('') + '</div>'
function panel(open, name, html, handler, render) {
  const pane = document.createElement('section')
  pane.className = 'appliance-panel'
  pane.classList.toggle('digital', name === 'Gas range' || name === 'Microwave')
  pane.setAttribute('role', 'dialog')
  pane.setAttribute('aria-label', name)
  pane.innerHTML =
    '<div class="ap-heading"><strong>' +
    name +
    '</strong><button type="button" data-ap="close" aria-label="Done">×</button></div>' +
    html
  const find = (key) => pane.querySelector('[data-ap="' + key + '"]')
  const refresh = () => {
    if (pane.isConnected) render(find)
  }
  const close = open(pane, () => {
    pane.onclick = pane.onkeydown = null
    pane.replaceChildren()
  })
  pane.onclick = (e) => {
    const el = e.target.closest('button')
    if (!el) return
    if (el.dataset.ap === 'close') return close()
    handler(el.dataset.ap, find)
    refresh()
  }
  pane.onkeydown = (e) => {
    if (e.key === 'Enter' && e.target.matches('input')) {
      e.preventDefault()
      e.target.blur()
      find('start')?.click()
    }
  }
  refresh()
  let previous
  return {
    find,
    refresh,
    sync(signature) {
      if (previous === signature) return
      previous = signature
      refresh()
    },
  }
}
function edit(label, fields) {
  return (
    '<div class="ap-display"><label>' +
    label +
    '</label>' +
    row(
      '<button data-ap="minus" aria-label="Decrease">−</button>',
      fields,
      '<button data-ap="plus" aria-label="Increase">+</button>',
    ) +
    '</div>'
  )
}
function number(key, label, max) {
  return (
    '<input data-ap="' +
    key +
    '" type="number" inputmode="numeric" min="0" max="' +
    max +
    '" aria-label="' +
    label +
    '">'
  )
}
function status(find, text) {
  if (find('note').textContent !== text) find('note').textContent = text
}
const note = '<div role="status" class="ap-note" data-ap="note"></div>'
const startStop = row(button('stop', 'Stop'), button('start', 'Start', true))
function device(root) {
  const microwave = root.name === 'Over-range microwave'
  const door = actions.find(
    (a) => a.root === root && a.name === (microwave ? 'Microwave door' : 'Oven door'),
  )
  const lcd = display(root, microwave)
  const windowLight = ovenGlow(root)
  const loop = voice(root, microwave ? 'micro' : 'range')
  const fire = microwave ? [] : [-7.3, 7.3].flatMap((x) => [10.8, 20.86].map((z) => burner(root, x, z)))
  const power = fire.map(() => 0)
  const lit = fire.map(() => false)
  // Burner order is rear left, front left, rear right, front right.
  // The outer knobs control the front row. Pick and animate the same dial.
  const dial = microwave ? [] : [1, 0, 2, 3].map((index) => root.dials[index])
  let previousCycle = 30,
    on,
    heat,
    target,
    remaining,
    deadline,
    pausedMs = 0,
    finished,
    ready,
    glow = 0,
    ui
  const closed = () => !door.target && door.t === 0
  function reset() {
    lit.fill(false)
    on = ready = finished = false
    remaining = pausedMs = 0
    if (microwave) root.platter.rotation.y = 0
    previousCycle = 30
    target = 350
    heat = 72
  }
  reset()
  function pauseCycle() {
    if (!on) return
    pausedMs = Math.max(0, deadline - performance.now())
    remaining = Math.ceil(pausedMs / 1000)
    on = false
  }
  function microwaveUI({ open }) {
    let value = remaining || previousCycle
    function set(n, find) {
      value = clamp(n, 1, 5999)
      find('min').value = two(Math.floor(value / 60))
      find('sec').value = two(value % 60)
    }
    ui = panel(
      open,
      'Microwave',
      edit('Minutes and seconds', number('min', 'Minutes', 99) + ':' + number('sec', 'Seconds', 59)) +
        row(...[10, 30, 60].map((n) => button(n, n === 60 ? '+1 min' : '+' + n + ' sec'))) +
        note +
        row(button('door', 'Open door'), button('stop', 'Clear'), button('start', 'Start', true)),
      (key, find) => {
        if (key === 'door') {
          pauseCycle()
          articulate(door, door.target ? 0 : 1)
          return
        }
        if (key === 'stop') {
          if (on) pauseCycle()
          else {
            remaining = pausedMs = 0
            finished = false
            set(30, find)
          }
        } else if (key === 'start') {
          if (!closed()) return
          const resume = pausedMs && remaining === value
          if (!resume) previousCycle = value
          deadline = performance.now() + (resume ? pausedMs : value * 1000)
          remaining = value
          pausedMs = 0
          on = true
          finished = false
        } else {
          if (finished) {
            value = 0
            finished = false
          }
          const increment = key === 'minus' ? -5 : key === 'plus' ? 5 : +key
          set((on ? remaining : value) + increment, find)
          if (on) {
            deadline += (value - remaining) * 1000
            remaining = value
          }
        }
        chime()
      },
      (find) => {
        if (on) {
          find('min').value = two(Math.floor(remaining / 60))
          find('sec').value = two(remaining % 60)
          value = remaining
        } else if (finished) {
          value = previousCycle
          find('min').value = '00'
          find('sec').value = '00'
        }
        for (const key of ['min', 'sec']) find(key).disabled = on
        find('door').textContent = door.target ? 'Close door' : 'Open door'
        find('start').disabled = !closed() || on
        find('start').textContent = on ? 'Running' : remaining ? 'Resume' : finished ? 'Repeat' : 'Start'
        find('stop').textContent = on ? 'Pause' : 'Clear'
        status(
          find,
          !closed()
            ? 'Close the microwave door to start.'
            : on
              ? 'Heating · ' + minutes(remaining) + ' left'
              : finished
                ? 'Done'
                : remaining
                  ? 'Paused'
                  : 'Ready',
        )
      },
    )
    if (!finished) set(value, ui.find)
    for (const key of ['min', 'sec']) {
      const el = ui.find(key)
      el.onfocus = () => el.select()
      el.onchange = () => {
        finished = false
        set(60 * Math.trunc(+ui.find('min').value) + Math.trunc(+ui.find('sec').value), ui.find)
      }
    }
  }
  function ovenUI({ open }) {
    let value = target
    const set = (n, find) => {
      value = clamp(Math.round(n), 170, 550)
      find('set').value = value
    }
    const names = ['Rear left', 'Rear right', 'Front left', 'Front right']
    ui = panel(
      open,
      'Gas range',
      edit('Bake temperature · °F', number('set', 'Degrees Fahrenheit', 550)) +
        row(...[325, 350, 400, 425].map((n) => button(n, n + '°'))) +
        note +
        startStop +
        '<div class="ap-note">Burners</div>' +
        row(button('b0', names[0]), button('b2', names[1])) +
        row(button('b1', names[2]), button('b3', names[3])),
      (key, find) => {
        if (key[0] === 'b') {
          const i = +key[1]
          lit[i] = !lit[i]
          sound.cue('switch')
          return
        }
        if (key === 'stop') on = false
        else if (key === 'start') {
          on = true
          ready = false
          target = value
        } else set(key === 'plus' ? value + 5 : key === 'minus' ? value - 5 : +key, find)
        chime()
      },
      (find) => {
        status(
          find,
          (on
            ? (ready ? 'Holding' : 'Preheating') + ' · set to ' + target + '°F'
            : heat > 73
              ? 'Cooling'
              : 'Oven off') +
            ' · ' +
            Math.round(heat) +
            '°F',
        )
        find('stop').disabled = !on
        find('start').textContent = on ? 'Set temperature' : 'Start baking'
        lit.forEach((v, i) => find('b' + i).setAttribute('aria-pressed', v))
      },
    )
    set(value, ui.find)
    const el = ui.find('set')
    el.min = 170
    el.onfocus = () => el.select()
    el.onchange = () => set(+el.value, ui.find)
  }
  function hit({ x, y, z }) {
    if (microwave) return action('Set microwave timer', microwaveUI)
    if ((y > 35.3 && z > 5.84) || (y > 29.4 && y < 35 && z > 25 && Math.abs(x) > 5)) {
      const i =
        y > 35.3
          ? (x > 0 ? 2 : 0) + (z >= 15.95 ? 1 : 0)
          : dial.reduce(
              (best, knob, index) =>
                Math.abs(x - knob.position.x) < Math.abs(x - dial[best].position.x) ? index : best,
              0,
            )
      const name = (i % 2 ? 'front ' : 'rear ') + (i < 2 ? 'left' : 'right') + ' burner'
      return toggle(name, lit[i], (v) => (lit[i] = v))
    }
    return action('Set oven temperature', ovenUI)
  }
  function update(dt, time, camera, state) {
    let busy = false
    const previous = on
    if (microwave && on) {
      remaining = Math.max(0, Math.ceil((deadline - performance.now()) / 1000))
      if (!remaining) {
        on = false
        finished = true
        chime(true)
      } else if (!closed()) pauseCycle()
    }
    if (!microwave) {
      heat = ease(heat, on ? target : 72, dt * (on ? 16 : 7))
      if (on && heat === target && !ready) {
        ready = true
        chime(true)
      }
      for (let i = 0; i < 4; i++) {
        if (!lit[i] && !power[i]) continue
        power[i] = ease(power[i], +lit[i], dt * 6)
        dial[i].rotation.z = -2.14 * power[i]
        fire[i](time, power[i])
        busy = true
      }
    }
    const day = Math.floor(state.minute)
    const clock = minutes(day)
    const text = microwave
      ? on || remaining || finished
        ? minutes(remaining)
        : clock
      : on
        ? String(Math.round(heat))
        : clock
    const litDisplay = lcd(text, on)
    const brightness = on || door.target > 0 || door.t > .01 ? 1 : 0
    if (microwave && on) {
      root.platter.rotation.y = (root.platter.rotation.y + dt * Math.PI / 5) % (2 * Math.PI)
      busy = true
    }
    if (glow !== brightness || previous !== on) {
      glow = ease(glow, brightness, dt * 6)
      busy = true
    }
    windowLight(glow)
    loop(microwave ? +on : lit.some(Boolean) ? 0.6 : on ? 0.35 : 0, camera, state, time)
    if (ui) ui.sync([on, remaining, Math.round(heat), ready, closed(), finished, ...lit].join())

    return busy || litDisplay
  }
  const banks=[]
  function side(other) {
    banks[+!other]={previousCycle,on,heat,target,remaining,deadline,finished,ready,glow,pausedMs,angle:root.platter?.rotation.y,lit:[...lit],power:[...power],time:performance.now()}
    const b=banks[+other]
    if(!b){reset();power.fill(0);glow=0}
    else {
      ;({previousCycle,on,heat,target,remaining,deadline,finished,ready,glow,pausedMs}=b)
      if (microwave) root.platter.rotation.y = b.angle
      if(!microwave)heat=ease(heat,on?target:72,(performance.now()-b.time)*.001*(on?16:7))
      lit.splice(0,lit.length,...b.lit);power.splice(0,power.length,...b.power)
    }
    if(!microwave)for(let i=0;i<4;i++){dial[i].rotation.z=-2.14*power[i];fire[i](performance.now()*.001,power[i])}
  }
  return { hit, reset, update,side }
}

function plumbing(root) {
  polish(root)
  const bath = root.name === 'Alcove tub',
    toilet = root.name === 'Toilet'
  const shower = bath || root.name === 'Tiled shower'
  const sink = !shower && !toilet,
    kitchen = root.name === 'Sink & worktop',
    hall = root.userData.room === 'Bath'
  const loop = voice(root, shower ? 'shower' : toilet ? 'flush' : 'tap')
  const faucet = bath ? voice(root, 'tub') : null
  const flow = sink
    ? kitchen
      ? water(root, [-6, 41.18, 12.5], 14.57)
      : water(root, [hall ? 0 : 5.2, 38.05, 8.14], hall ? 7.95 : 8.53)
    : null
  const spray = shower ? water(root.lever.parent, [0, 71.64, 8.19], bath ? 67.7 : 69.1, 'shower') : null
  const fill = bath ? water(root.lever.parent, [0, 21.26, 5.66], 17.33, 'bath') : null
  const surface = bath || toilet ? pool(root, toilet) : null
  let on = false,
    filling = false,
    drain = false,
    level = 0,
    flush = 0,
    pressure = 0,
    tap = 0,
    ui,
    settle = 0,
    inFlight = false,
    dirty = false
  // Overflow lip is at 14 - 1.45 inches. Leave 0.25 inch above the
  // resting surface for ripples and the last water in flight.
  const capacity = 8.4
  const reset = () => {
    on = filling = drain = false
    level = flush = settle = 0
    dirty = true
  }
  function setShower(active) {
    on = active
    if (on) filling = false
  }
  function setFill(active) {
    filling = active && level < capacity
    if (filling) on = drain = false
  }
  function setDrain(active) {
    drain = active && level > 0
    if (drain) filling = false
  }
  function bathUI({ open }) {
    ui = panel(
      open,
      'Bathtub',
      '<div class="ap-display"><label>Water level</label><div class="ap-level" data-ap="level"></div><div class="ap-meter"><div data-ap="meter"></div></div></div>' +
        row(button('fill', 'Fill bath'), button('drain', 'Drain')) +
        row(button('spray', 'Shower')),
      (key) => {
        sound.cue('switch')
        if (key === 'fill') setFill(!filling)
        else if (key === 'drain') setDrain(!drain)
        else setShower(!on)
      },
      (find) => {
        const p = Math.round((100 * level) / capacity)
        find('level').textContent = p + '%'
        find('meter').style.width = p + '%'
        find('fill').disabled = level >= capacity
        find('drain').disabled = !level
        for (const [key, active, label] of [
          ['fill', filling, 'Fill bath'],
          ['drain', drain, 'Drain'],
          ['spray', on, 'Shower'],
        ]) {
          find(key).setAttribute('aria-pressed', active)
          find(key).textContent = active
            ? { fill: 'Stop filling', drain: 'Stop draining', spray: 'Turn off shower' }[key]
            : label
        }
      },
    )
  }
  function hit({ x, y, z }) {
    if (toilet)
      return action(flush ? 'Flushing…' : 'Flush toilet', () => {
        if (!flush) {
          sound.cue('place')
          flush = 0.001
        }
      })
    if (kitchen && (Math.abs(x + 6) > 14 || z > 24 || y < 26)) return null
    if (sink && !kitchen && (y < 28 || y > 42 || Math.abs(x - (hall ? 0 : 5.2)) > 12)) return null
    if (sink) return toggle('faucet', on, (v) => (on = v))
    if (bath) {
      if (z < 0 || y > 77) return null
      if (z > 50 && Math.abs(x - 15) < 7 && y > 18 && y < 27 && level < capacity)
        return toggle('bath tap', filling, setFill)
      if (y < 6 && Math.hypot(x - 15, z - 51) < 4 && level)
        return action(drain ? 'Stop draining' : 'Drain bath', () => setDrain(!drain))
      if (z < 49 || y < 27 || Math.abs(x - 15) > 8) return action('Bath controls', bathUI)
    }
    return toggle('shower', on, setShower)
  }
  function update(dt, time, camera, state) {
    const changing = on || pressure || filling || drain || tap || flush || dirty || settle || inFlight
    if (!changing) return false
    const resetFlow = dirty
    dirty = inFlight = false
    if (toilet) {
      flush = flush ? flush + dt : 0
      if (flush > 4.8) flush = 0
      root.lever.rotation.z = 0.56 * Math.sin(Math.PI * Math.min(1, flush / 0.49))
      const step = (a, b) => {
        const u = clamp((flush - a) / (b - a), 0, 1)
        return u * u * (3 - 2 * u)
      }
      const change = 1.43 * step(0.05, 0.93) - 3.8 * step(1.01, 2.37) + 2.37 * step(2.39, 4.78)
      const height = 9.73 + change
      const radius = change < 0.64 ? 4.64 + 0.702 * change : 5.09 + 0.342 * (change - 0.64)
      root.bowlWater.position.y = height
      root.bowlWater.scale.set(radius / 4.64, 1, (radius / 4.64) * 1.27)
      const swirl = step(0, 0.5) * (1 - step(1.95, 2.85))
      const refill = step(2.12, 2.7) * (1 - step(3.77, 4.78))
      surface(time, height, radius, Math.max(swirl, .48 * refill), swirl)
      loop(step(0, 0.33) * (1 - 0.7 * step(1.95, 2.75) - 0.3 * step(3.2, 4.7)), camera, state, time)
      return true
    }
    pressure = ease(pressure, +on, dt * 5)
    if (shower) {
      tap = ease(tap, +filling, dt * 5)
      root.lever.rotation.z = -1.93 * (pressure + tap)
      if (bath) {
        root.diverter.position.y = 23.94 + 0.36 * pressure
        level = clamp(level + dt * (filling ? 1.1 : drain ? -1.97 : 0), 0, capacity)
        if (level === capacity) filling = false
        if (!level) drain = false
        inFlight = fill(time, tap, level, filling, resetFlow)
        settle = tap || pressure || drain ? 1 : Math.max(0, settle - dt * 0.61)
        surface(time, level, 0, 0.17 + 0.83 * settle, tap, pressure, +drain)
        faucet(tap || (drain ? 0.43 : 0), camera, state, time)
      }
      inFlight = spray(time, pressure, level, on, resetFlow) || inFlight
    } else {
      root.lever.rotation.x = (kitchen ? 0.63 : -0.4) * pressure
      inFlight = flow(time, pressure, 0, on, resetFlow)
    }
    loop(pressure, camera, state, time)
    ui?.sync([drain, filling, on, Math.round((level * 100) / capacity)].join())
    return true
  }
  const banks=[]
  function side(other){
    banks[+!other]={on,filling,drain,level,flush,pressure,tap,settle,time:performance.now()}
    const b=banks[+other]
    if(!b){reset();pressure=tap=0}
    else{
      ;({on,filling,drain,level,flush,pressure,tap,settle}=b)
      const dt=(performance.now()-b.time)*.001
      if(flush)flush+=dt
      level=clamp(level+dt*(filling?1.1:drain?-1.97:0),0,capacity)
    }
    dirty=true
  }
  return { hit, update, reset,side }
}

export function appliances() {
  const devices = new Map()
  for (const root of items) {
    if (['Gas range', 'Over-range microwave'].includes(root.name)) devices.set(root, device(root))
    else if (
      ['Sink & worktop', 'Vanity & basin', 'Toilet', 'Alcove tub', 'Tiled shower'].includes(root.name)
    )
      devices.set(root, plumbing(root))
  }
  return {
    side(other){for(const d of devices.values())d.side(other)},
    hit(root, joint, pt) {
      if (!root || joint || !pt) return null
      const d = devices.get(root)
      return d ? d.hit(root.worldToLocal(pt.clone())) : null
    },
    update(dt, camera, state) {
      const time = performance.now() / 1000
      let changed = false
      for (const [root, d] of devices)
        if (d.update(dt, time, camera, state) && root.visible) changed = true
      return changed
    },
    reset() {
      for (const d of devices.values()) d.reset()
    },
  }
}
