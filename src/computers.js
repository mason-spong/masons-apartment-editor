import * as T from 'three'
import { actions, items } from './kit.js'
import { camera, frameDevice, state } from './view.js'
import { sound } from './sound.js'
import { desktop } from './desktop.js'

import { monitorPair } from './desktopGlass.js'
import { speaker } from './tvAudio.js'
// Project live, fully interactive DOM onto the display glass. Store the three
// corners in the unposed frame of the desk so lifting or rotating still works.
function glass(mac, id) {
  const laptop = mac && id === 1
  function corner(u, v) {
    const p = new T.Vector3()
    if (laptop) {
      p.set((u - 0.5) * 13.61, 4.782 + (0.5 - v) * 8.653, 0.197)
      p.applyAxisAngle(new T.Vector3(1, 0, 0), -0.405).add(new T.Vector3(0, 0.66, -4.715))
      p.applyAxisAngle(new T.Vector3(1, 0, 0), 0.151).add(new T.Vector3(0, 5.04, 0))
      p.applyAxisAngle(new T.Vector3(0, 1, 0), -0.33).add(new T.Vector3(17.8, 0, -3.2))
    } else {
      const s = id ? 1 : -1
      // The physical bezel curves away from the plane at its midpoint.
      // Inscribe the DOM rectangle at the narrowest projected opening.
      p.set((u - 0.5) * 30.16, 12.5 + (0.5 - v) * (mac ? 15.72 : 15.85), 3.59)
      p.applyAxisAngle(new T.Vector3(0, 1, 0), mac ? 0.17 : -s * 0.28)
      p.add(mac ? new T.Vector3(-8.5, 0, -6.5) : new T.Vector3(s * 15.84, 2.185, -6.6))
    }
    p.y += 30.5
    return p
  }
  return [corner(0, 0), corner(1, 0), corner(0, 1)]
}
function attach(screen, corners, lift, w, h) {
  const W = screen.offsetWidth,
    H = screen.offsetHeight
  const m = new T.Matrix4()
    .multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    .multiply(lift.matrixWorld)
  const [a, b, c] = corners.map((v) => {
    const p = new T.Vector4(v.x, v.y, v.z, 1).applyMatrix4(m)
    return new T.Vector3(((p.x + p.w) * w) / 2, ((p.w - p.y) * h) / 2, p.w)
  })
  b.sub(a).divideScalar(W * a.z)
  c.sub(a).divideScalar(H * a.z)
  a.divideScalar(a.z)
  screen.style.transform =
    'matrix3d(' + [b.x, b.y, 0, b.z, c.x, c.y, 0, c.z, 0, 0, 1, 0, a.x, a.y, 0, 1].join(',') + ')'
}
function boot(mac) {
  const bus = sound.bus()
  if (!bus) return
  const { ctx, master } = bus
  for (const [i, f] of (mac
    ? [196, 246.94, 293.66, 440, 493.88]
    : [440, 554.37, 659.25, 493.88]
  ).entries()) {
    const start = ctx.currentTime + i * (mac ? 0.035 : 0.112)
    const osc = ctx.createOscillator(),
      gain = ctx.createGain()
    osc.frequency.value = f
    gain.gain.setValueAtTime(0, start)
    gain.gain.linearRampToValueAtTime(0.036 / (1 + i * 0.2), start + 0.045)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.55)
    osc.connect(gain).connect(master)
    osc.start(start)
    osc.stop(start + 1.55)
  }
}
export function computers() {
  let current = null,
    focused = null
  const banks = [new Map(), new Map()]
  function run(open, root, mac, lift) {
    const screens = banks[+!!state.reflected]
    if (!screens.has(root)) {
      const output = speaker()
      const gear = lift.children.find((c) => c.userData.equipment)
      screens.set(root, {
        desk: root,
        ui: desktop(mac, output, state.reflected, state),
        monitors: monitorPair(mac, gear),
        output,
      })
    }
    const record = screens.get(root),
      { ui, monitors } = record
    focused = record
    monitors.visible(false)
    const options = {
      root,
      center: [0, lift.position.y + (mac ? 42 : 45), -3],
      width: mac ? 60 : 75,
      height: mac ? 26 : 28,
      distance: mac ? 43 : 48,
    }
    const chair = items.find((o) => o.name === (mac ? 'MARKUS · Armless' : 'Ivory swivel chair'))
    const wasVisible = chair.visible
    chair.visible = false
    const close = open(
      ui.host,
      () => {
        chair.visible = wasVisible
        current = null
        focused = null
        if (ui.running) monitors.capture(ui, state.minute)
        monitors.visible(ui.running)
      },
      options,
    )
    const surfaces = [glass(mac, 0), glass(mac, 1)]
    let previous = ''
    current = () => {
      const w = innerWidth,
        h = innerHeight
      const signature = [w, h, lift.position.y, ui.zoom].join()
      if (signature === previous) return
      previous = signature
      options.center[1] = lift.position.y + (mac ? 42 : 45)
      frameDevice()
      camera.updateMatrixWorld()
      lift.updateWorldMatrix(true, false)
      ui.layout(w, h)
      ui.screens.forEach((screen, i) => {
        if (ui.zoom === -1) attach(screen, surfaces[i], lift, w, h)
      })
    }
    if (!ui.booted) boot(mac)
    ui.wake(close)
    current()
  }
  return {
    shortcut(root) {
      const lift = actions.find((a) => a.name === 'Raise desk' && a.root === root)
      if (!lift) return
      const mac = root.name.endsWith('Window')
      return {
        name: mac ? 'Use Pear computer' : 'Use Panes computer',
        run: ({ open }) => run(open, root, mac, lift.o),
      }
    },
    hit(root, joint, pt, m) {
      if (!root.name.startsWith('UPLIFT') || joint?.name !== 'Raise desk') return
      let p = m
      while (p && p !== root && !p.userData.equipment) p = p.parent
      if (!p?.userData.equipment) return
      const local = p.worldToLocal(pt.clone())
      const mac = root.name.endsWith('Window')
      const glass = m.material.name === 'screen' || (local.y > 4 && local.z < 4 && local.x > -24.8)
      if (!glass && !(Math.abs(local.x) < 14 && local.z > 4 && local.y > 0.19)) return
      return this.shortcut(root)
    },
    update(dt, camera, world) {
      current?.()
      focused?.ui.tick()
      let changed = false
      for (const [i, bank] of banks.entries()) {
        for (const record of bank.values()) {
          const { desk, ui, monitors, output } = record
          const active =
            i === +!!world.reflected && ui.running && desk.visible && world.layers.equipment
          output.update(desk, camera, world, record === focused, active)
          const visible = active && focused !== record
          monitors.visible(visible)
          if (visible && !world.beyond && monitors.refresh(performance.now(), world.minute)) changed = true
        }
      }
      return changed
    },
    preview(reverse) {
      const restore = []
      banks.forEach((bank, i) =>
        bank.forEach(({ ui, monitors }) =>
          restore.push(monitors.preview(ui.running && i === +!!reverse)),
        ),
      )
      return () => {
        for (const undo of restore) undo()
      }
    },
    reset() {
      for (const bank of banks) {
        for (const { monitors, ui, output } of bank.values()) {
          ui.destroy()
          monitors.destroy()
          output.destroy()
        }
        bank.clear()
      }
      current = focused = null
    },
  }
}
