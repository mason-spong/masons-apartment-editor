import { sound } from './sound.js'
import * as T from 'three'
import { district, prepare, stagePrograms } from './districts.js'
import { state, draw, redrawCamera, stopWalking, scene, renderer, eyes } from './view.js'
import { apartments } from './worlds.js'
import { windowPass, intersects, transfer, distance, lateral } from './threshold.js'
import { pose } from './kit.js'
import { found, discover } from './signal.js'
import { hauntAudio } from './hauntAudio.js'

const bookmark = 'aster.transit.2'
function load() {
  try {
    const p = JSON.parse(localStorage.getItem(bookmark))
    if (p && p.coords?.length === 5 && p.coords.every(Number.isFinite)) {
      // Old two-basin coordinates may now be hundreds of feet offshore.
      if (p.index === 2 && p.route !== 'endless')
        return { index: 2, coords: [0, 61, 31, -0.075, 0] }
      return p
    }
  } catch {}
}
function write(position) {
  try {
    if (position) localStorage.setItem(bookmark, JSON.stringify(position))
    else localStorage.removeItem(bookmark)
  } catch {}
}
export function crossing() {
  const bank = apartments(state)
  let index = -1,
    world = null,
    trail = load(),
    charge = 0,
    paused = false,
    stepSign = 1
  const previous = new T.Vector3()
  let stride,
    previousY = 0
  const viewports = [windowPass(renderer), windowPass(renderer)]
  const front = { x: 26.1, y: 0, z: 171, nx: 1, nz: 0, w: 36, h: 80, range: 365 }
  const mirror = (offset) => ({
    x: 276.81,
    y: 8,
    z: 61.5 - offset,
    nx: 1,
    nz: 0,
    w: 25.49,
    h: 67.98,
    range: 167,
  })
  const track = hauntAudio()
  const menu = document.querySelector('#walkMenu'),
    label = menu.innerHTML
  const hint = document.querySelector('#walkHint')
  function bookmarkPose() {
    if (index < 0 && !state.reflected) return
    trail = {
      index,
      route: index === 2 ? 'endless' : undefined,
      coords: [...eyes.position.toArray(), eyes.rotation.x, eyes.rotation.y],
    }
    write(trail)
    bank.persist()
  }
  window.addEventListener('pagehide', bookmarkPose)
  const menuLabel = () => {
    const away = !!world || state.reflected
    menu.innerHTML = away ? '<kbd>Esc</kbd> Pause' : label
    menu.setAttribute('aria-label', away ? 'Pause exploration' : 'Return to menus')
    document.body.classList.toggle('beyond', !!world)
    document.body.classList.toggle('reversed', !!state.reflected)
  }
  function activate(i, reverse) {
    index = i
    world = state.beyond = district(i) || null
    bank.switchTo(reverse)
    if (world) {
      if (!document.body.classList.contains('clean') && !found('motionHints') && i === 0) {
        const isTouch = document.querySelector('#walkHUD').classList.contains('touch')
        hint.textContent = isTouch
          ? '↑  Jump, climb or swim up   ·   ↓  Crouch or dive'
          : 'Space to jump, climb or surface   ·   Hold Left Ctrl to crouch or dive'
        hint.hidden = false
        hint.getAnimations().forEach((a) => {
          a.currentTime = 0
          a.play()
        })
        setTimeout(() => (hint.hidden = true), 5400)
        discover('motionHints')
      }
      world.paused = false
      world.step = (pos, fast) => {
        if (world.wading > 0 && !world.swimming) world.ripple?.(pos, (stepSign = -stepSign))
        track.step(pos, fast)
      }
      world.controls.enabled = true
      world.update(eyes, 0)
      discover(i === 2 ? 'abyss' : i === 1 ? 'gallery' : 'crossed')
    } else if (reverse) discover('crossed')
    menuLabel()
    draw()
  }
  function links() {
    if (!world) {
      const entries = []
      if (bank.leaf.root.visible)
        entries.push({
          a: mirror(bank.leaf.o.position.x),
          b: mirror(bank.otherOffset()),
          to: -1,
          flip: true,
          reverse: !state.reflected,
          glass: true,
        })
      if (state.reflected && district(0))
        entries.push({ a: front, b: district(0).portals[0], to: 0, flip: true, reverse: false })
      return entries
    }
    const [a, b] = world.portals
    const routes = []
    if (index === 0) routes.push({ a, b: front, to: -1, reverse: true, flip: true })
    else if (district(index - 1))
      routes.push({ a, b: district(index - 1).portals[1], to: index - 1 })
    if (index === 2) routes.push({ a: b, b: front, to: -1, exit: true })
    else if (district(index + 1))
      routes.push({ a: b, b: district(index + 1).portals[0], to: index + 1 })
    return routes
  }
  function openFront() {
    const door = bank.entrance
    if (door.t !== 1) {
      pose(door, 1)
      door.target = 1
      door.delay = 0
    }
  }
  function change(link, cam) {
    const { a, b, to, flip, exit, reverse } = link
    transfer(cam, a, b, flip, stride)
    activate(to, !!reverse)
    if (!world && !link.glass) openFront()
    if (exit) {
      discover('surface')
      // The returned key and the computer log carry this beat in silence.
    }
    if (world || state.reflected) bookmarkPose()
    else {
      trail = null
      write(null)
    }
  }
  function render(cam) {
    for (const p of viewports) p.hide()
    if (cam !== eyes || state.session) return
    links().forEach(({ a, b, to, flip, glass, exit }, i) => {
      const dest = district(to)
      if (glass && (cam.position.z > 141 || cam.position.x < 276)) return
      if (a === front && bank.entrance.t < 0.001) return
      if (!glass && Math.hypot(cam.position.x - a.x, cam.position.z - a.z) > 740) return
      viewports[i].render(
        cam,
        world?.scene ?? scene,
        a,
        dest?.scene ?? scene,
        b,
        flip,
        (proxy, port) => {
          if (dest) {
            dest.preview(proxy, port, paused ? 0 : previewStep)
            return
          }
          if (!exit) return bank.preview()
          const old = bank.entrance.t
          pose(bank.entrance, 1)
          return () => pose(bank.entrance, old)
        },
      )
    })
  }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let previewStep = 0
  function before(dt, cam, velocity) {
    previewStep = dt
    stride = velocity
    previous.copy(cam.position)
    const k = state.keys
    const up = k.has(' '),
      down = k.has('controlleft') || k.has('touchdown')
    state.gateReady = state.reflected && !!district(0)
    if (world) {
      Object.assign(world.controls, {
        forward: 0,
        reduced: reduced.matches,
        jump: up,
        crouch: down,
        fast: k.has('shift'),
        enabled: true,
      })
    } else if (document.body.classList.contains('walking')) {
      if (up && !wasUp && cam.position.y >= 59 && cam.position.y < 61.1 && !down) previousY = 108
      wasUp = up
      const old = cam.position.y
      if (previousY || cam.position.y > 61.01) {
        cam.position.y = Math.min(81, Math.max(61, cam.position.y + previousY * dt - 193 * dt * dt))
        previousY = cam.position.y <= 61 ? 0 : previousY - 386 * dt
      } else {
        const y = down ? 40 : 61
        cam.position.y = T.MathUtils.lerp(cam.position.y, y, 1 - Math.exp(-13 * dt))
        if (Math.abs(y - cam.position.y) < 0.01) cam.position.y = y
      }
      if (cam.position.y !== old) redrawCamera()
    }
  }
  let wasUp = false
  const staging = new T.WebGLRenderTarget(2, 2, { depthBuffer: false })
  let flights = 0
  function preload(i) {
    if (flights & (1 << i) || district(i)) return
    flights |= 1 << i
    prepare(i).then((w) => {
      stagePrograms(w, renderer, eyes, staging, i).catch((e) =>
        console.warn('Deferred shader linking', e),
      )
      if (!w)
        setTimeout(() => {
          flights &= ~(1 << i)
        }, 5000)
      draw()
    })
  }
  function update(dt, cam) {
    if (paused) {
      track.update(dt, cam, world)
      return
    }
    if (cam === eyes && !state.session) {
      const p = cam.position
      const walking = document.body.classList.contains('walking')
      if (!world && (state.reflected || (walking && p.x >= 248 && p.z < 140))) preload(0)
      if (
        walking &&
        !world &&
        state.reflected &&
        bank.entrance.t > 0.001 &&
        Math.hypot(p.x - front.x, p.z - front.z) < 365 &&
        Math.sin(cam.rotation.y) > -0.15
      )
        draw()
      if (index === 0 && p.z < -2980) preload(1)
      if (index === 1) preload(2)
      if (world) {
        world.update(cam, dt)
        if (world.swimming && !document.body.classList.contains('clean') && !found('swimHints')) {
          hint.textContent = document.querySelector('#walkHUD').classList.contains('touch')
            ? 'Look down and swim forward to dive   ·   ↑ to surface or climb out'
            : 'Look down and swim forward or hold Left Ctrl to dive   ·   Space to surface or climb out'
          hint.hidden = false
          hint.getAnimations().forEach((a) => {
            a.currentTime = 0
            a.play()
          })
          setTimeout(() => (hint.hidden = true), 5400)
          discover('swimHints')
        }
      }
      if (walking && stride) {
        for (const link of links()) {
          if (!intersects(previous, p, link.a)) continue
          if (link.a === front && bank.entrance.t < 0.21) continue
          change(link, cam)
          break
        }
      }
      if (world || state.reflected) {
        charge += dt
        if (charge > 3) {
          bookmarkPose()
          charge = 0
        }
      }
    }
    track.update(dt, cam, world)
  }
  return (state.journey = {
    before,
    update,
    render,
    persist: bank.persist,
    save: bookmarkPose,
    panelBlocks(p, x, z) {
      if (!bank.leaf.root.visible || x > 277.8 || x < 272 || z < 30 || z > 93) return false
      const face = 61.5 - bank.leaf.o.position.x,
        jamb = 61.5 - bank.left.o.position.x
      if (
        Math.abs(z - face) < 12.36 &&
        p.y < 76 &&
        document.body.classList.contains('walking') &&
        p.x > 275.8
      )
        return false
      return (
        (Math.abs(z - face) < 15.1 && Math.abs(x - 276) < Math.abs(p.x - 276)) ||
        (Math.abs(z - jamb) < 15.1 && Math.abs(x - 274) < Math.abs(p.x - 274))
      )
    },
    get contact() {
      if (index !== 0 && !(state.reflected && !world && bank.entrance.t > 0)) return 1
      const a = world ? world.portals[0] : front
      const p = eyes.position
      const d = Math.hypot(distance(p, a), Math.max(0, Math.abs(lateral(p, a)) - a.w / 2))
      return T.MathUtils.smoothstep(d, 2, world ? 64 : 18)
    },
    get returnExposure() {
      if (index !== 2 || !world) return 0
      const a = world.portals[1]
      const d = Math.hypot(eyes.position.x - a.x, eyes.position.z - a.z)
      if (d >= 63) return 0
      const facing = Math.sin(eyes.rotation.y) * a.nx + Math.cos(eyes.rotation.y) * a.nz
      return T.MathUtils.smoothstep(facing, 0.1, 0.85) * (1 - T.MathUtils.smoothstep(d, 5, 63))
    },
    get exposure() {
      if (!state.reflected || world || state.session || !state.gateReady) return 0
      const p = eyes.position
      return (
        T.MathUtils.smoothstep(bank.entrance.t, 0.12, 0.78) *
        (1 -
          T.MathUtils.smoothstep(
            Math.hypot(p.x - front.x, Math.max(0, Math.abs(p.z - front.z) - 15)),
            6,
            68,
          ))
      )
    },
    get paused() {
      return paused
    },
    set paused(p) {
      paused = p
      if (world) world.paused = p
      sound.pause(p)
    },
    choose(stop) {
      trail = stop
    },
    get trail() {
      return trail
    },
    async resume() {
      if (!trail) return false
      const { index: i, coords: v } = trail
      if (i >= 0 && !(await prepare(i))) return false
      if (i > 0) await prepare(i - 1)
      if (!document.body.classList.contains('walking') || state.session || world || state.reflected)
        return false
      stopWalking()
      // Choosing the reservoir from the switchboard starts a new crossing.
      // Resume and walking back through the gallery retain the same shark.
      if (i === 2 && trail.route !== 'endless') district(i).enter(eyes)
      eyes.position.fromArray(v)
      eyes.rotation.set(v[3], v[4], 0, 'YXZ')
      activate(i, i < 0)
      menuLabel()
      return true
    },
    suspend() {
      bookmarkPose()
      activate(-1, false)
      eyes.position.set(311, 61, 52)
      eyes.rotation.set(-0.09, Math.PI / 2, 0, 'YXZ')
      stopWalking()
    },
  })
}
