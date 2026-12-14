import * as T from 'three'
import { actions, pose } from './kit.js'

// Link parts by stable labels so crossing an appliance threshold is ordered
// for both individual actions and Open all / Close all.
const links = [
  ['Dishwasher door', 'Upper rack', 'Lower rack'],
  ['Oven door', 'Upper oven shelf', 'Lower oven shelf'],
  ['Refrigerator door', 'Left crisper', 'Right crisper'],
  ['Fold panels', 'Dryer door', 'Washer lid'],
]
const byName = (name) => actions.find((a) => a.name === name)
const parents = new Map(),
  children = new Map()
export function connectParts() {
  for (const [name, ...parts] of links) {
    const door = byName(name),
      inside = parts.map(byName)
    if (!door || inside.some((x) => !x)) throw Error('Missing appliance part for ' + name)
    children.set(door, inside)
    for (const child of inside) parents.set(child, door)
  }
}
export function articulate(a, value, manual = false) {
  a.delay = 0
  a.target = value
  const set = (part, n) => {
    part.target = n
    if (manual) pose(part, n)
  }
  if (value > 0) {
    if (a.name === 'Sink left') set(byName('Prep door'), 0)
    if (a.name === 'Prep door') set(byName('Sink left'), 0)
    if (parents.has(a)) set(parents.get(a), 1)
  }
  if (value < 0.98 && children.has(a)) for (const part of children.get(a)) set(part, 0)
  if (manual) pose(a, value)
}
// A cabinet opens from the top down. Delay the actual strokes, so
// audio, rendering, reversal and reduced motion stay together.
export function articulateAll(parts, value) {
  for (const part of parts) articulate(part, value)
  const drawers = parts.filter((a) => a.o.userData.tray && a.t !== a.target)
  if (drawers.length < 2) return
  drawers.sort((a, b) => (value ? 1 : -1) * (b.o.position.y - a.o.position.y))
  const spacing = Math.min(0.103, 0.58 / (drawers.length - 1))
  drawers.forEach((a, i) => {
    if (a.t === 0 || a.t === 1) a.delay = i * spacing
  })
}
// Keep the audible stroke and visible movement on the same clock.
// Powered lifts spool up slowly. Gravity assists a descending sash.
function stroke(a) {
  const opening = a.target > a.start
  if (a.name === 'Raise desk') return opening ? 1.02 : 0.88
  if (a.name === 'Raise blinds') return opening ? 0.73 : 0.57
  if (a.name.startsWith('Sash ')) return opening ? 0.67 : 0.51
  if (a.name === 'Door') return opening ? 0.51 : 0.43
  if (a.kind === 'slide') return opening ? 0.43 : 0.35
  return 0.39
}
export function advanceParts(dt, instant, onStart) {
  let changed = false
  for (const a of actions) {
    if (a.t === a.target) continue
    if (a.delay > 0) {
      a.delay = instant ? 0 : Math.max(0, a.delay - dt)
      if (a.delay > 0) continue
    }
    const door = parents.get(a)
    if (!instant && door && a.target > a.t && door.target >= 0.98 && door.t < 0.96) continue
    if (
      !instant &&
      a.target < a.t &&
      children.get(a)?.some((child) => child.target === 0 && child.t > 0.01)
    )
      continue
    if (a.end !== a.target || a.previous !== a.t) {
      a.end = a.target
      a.start = a.t
      a.progress = 0
    }
    const duration = stroke(a) * Math.max(0.42, Math.sqrt(Math.abs(a.target - a.start)))
    if (a.progress === 0) onStart?.(a, duration)
    a.progress = instant ? 1 : Math.min(1, a.progress + dt / duration)
    pose(
      a,
      a.progress === 1
        ? a.target
        : T.MathUtils.lerp(a.start, a.target, T.MathUtils.smoothstep(a.progress, 0, 1)),
    )
    a.previous = a.t
    changed = true
  }
  return changed
}
