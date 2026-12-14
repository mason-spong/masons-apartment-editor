// The geometry, material buffers and rig are shared. Each world owns its
// transform and joint state. The inactive bank can be projected through the
// glass without ever overwriting the editor's layout or undo history.
import { items, actions, pose, home } from './kit.js'
const key = 'aster.reverse.2'
const id = (a) => a.root.userData.key + ' / ' + a.name
function recalled() {
  try {
    return JSON.parse(localStorage.getItem(key)) || {}
  } catch {
    return {}
  }
}
export function apartments(state) {
  const saved = recalled()
  const leaf = actions.find(
    (a) =>
      a.root.name === 'Sliding wardrobe' &&
      a.root.userData.room === 'Sewing' &&
      a.name === 'Right panel',
  )
  const left = actions.find((a) => a.root === leaf.root && a.name === 'Left panel')
  const entrance = actions.find((a) => a.root.name === 'Front door')
  // Only the layout changes at the glass. Both sides use the live clock and
  // circuits, even when an older save contains minute and fixtures.
  const banks = [{}, {}]
  const shadow = banks[1]
  function capture(b) {
    b.parts = items.map((o) => [o.position.x, o.position.y, o.position.z, o.rotation.y, o.visible])
    b.joints = actions.map((a) => [a.t, a.target])
  }
  function apply(b, live = false) {
    for (const [i, a] of actions.entries()) {
      const [t, end] = b.joints[i]
      if (a.t !== t) pose(a, t)
      if (live) {
        a.target = end
        a.delay = 0
        a.end = NaN
      }
    }
    items.forEach((o, i) => {
      const v = b.parts[i]
      if (!v) {
        o.visible = false
        return
      }
      o.position.fromArray(v)
      o.rotation.y = v[3]
      o.visible = v[4]
    })
    home.updateMatrixWorld(true)
  }
  function setup() {
    if (shadow.parts) return
    capture(shadow)
    shadow.parts = items.map((o) => {
      const v = o.initial || [...o.position.toArray(), o.rotation.y]
      const r = [...v, !o.spec]
      if (o.name === 'Pattern Mat') r[2] += 3
      if (o.name === 'Sewing Workstation') r[0] -= 2
      return r
    })
    shadow.joints = actions.map((a) => {
      let value = a.root.name === 'Sewing room door'
        ? 1
        : a.root.name === 'Corner closet'
          ? 0.31
          : 0
      // Older saves persisted a factory-open door even on untouched visits.
      const old = a === entrance ? saved.frontLatch : saved[id(a)]
      if (Number.isFinite(old) && old >= 0 && old <= 1) value = old
      return [value, value]
    })
  }
  function persist() {
    if (!state.reflected) return
    try {
      localStorage.setItem(
        key,
        JSON.stringify(Object.fromEntries(actions.map((a) => [a === entrance ? 'frontLatch' : id(a), a.target]))),
      )
    } catch {}
  }
  function switchTo(reverse) {
    if (!!state.reflected === reverse) return
    setup()
    persist()
    capture(banks[+!!state.reflected])
    state.reflected = reverse
    apply(banks[+reverse], true)
    for (const s of state.behaviors || []) s.side?.(reverse)
  }
  return {
    leaf,
    left,
    entrance,
    persist,
    switchTo,
    otherOffset() {
      setup()
      return leaf.base + leaf.delta * banks[+!state.reflected].joints[actions.indexOf(leaf)][0]
    },
    preview() {
      setup()
      const own = banks[+!!state.reflected]
      capture(own)
      apply(banks[+!state.reflected])
      const restores = (state.behaviors || []).map((b) => b.preview?.(!state.reflected))
      return () => {
        apply(own)
        for (const undo of restores) undo?.()
      }
    },
  }
}
