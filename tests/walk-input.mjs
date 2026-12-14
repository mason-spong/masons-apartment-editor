import assert from 'node:assert/strict'
import { useTouchControls } from '../src/walkInput.js'

const mouse = { pointerType: 'mouse', detail: 1 }
const keyboard = { detail: 0 }
function device(maxTouchPoints, ...queries) {
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { maxTouchPoints } })
  globalThis.matchMedia = (query) => ({ matches: queries.includes(query) })
}

// Some mobile browsers expose the tap as a click with a mouse pointer.
device(5, '(pointer: coarse)')
assert.equal(useTouchControls(mouse, 'mouse'), true)
assert.equal(useTouchControls(keyboard), true)
device(5)
assert.equal(useTouchControls(mouse), true, 'touchscreen with no primary pointer reported')

// On hybrids, follow the physical press and retain touch on a keyboard resume.
device(10, '(pointer: fine) and (hover: hover)')
assert.equal(useTouchControls(mouse, 'mouse'), false)
assert.equal(useTouchControls(mouse, 'touch'), true)
assert.equal(useTouchControls({ ...mouse, sourceCapabilities: { firesTouchEvents: true } }), true)
assert.equal(useTouchControls({ pointerType: 'pen' }), true)
assert.equal(useTouchControls(keyboard, 'touch'), false, 'ignore an unrelated earlier tap')
assert.equal(useTouchControls(keyboard, 'mouse', true), true)
assert.equal(useTouchControls(mouse, 'mouse', true), false, 'explicitly resume with mouse')

device(0)
assert.equal(useTouchControls(mouse), false)
assert.equal(useTouchControls(keyboard), false)
assert.equal(useTouchControls({ pointerType: 'touch' }), true, 'direct touch beats device hints')
console.log('Walk handles mobile compatibility clicks, hybrids, keyboard resume and desktop input')
