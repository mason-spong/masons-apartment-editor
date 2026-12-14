export const directPointer = (type) => type === 'touch' || type === 'pen'

// A tap can arrive as a compatibility mouse click. Prefer the original
// press, and never require a keyboard on a touch-first device.
export function useTouchControls(event, lastPress, resumeTouch = false) {
  if (directPointer(event.pointerType) || event.sourceCapabilities?.firesTouchEvents) return true
  if (event.detail > 0 && directPointer(lastPress)) return true
  if (resumeTouch && !event.detail && !event.pointerType) return true
  if (matchMedia('(pointer: coarse)').matches) return true
  // A touchscreen laptop with a mouse should still support pointer lock.
  return navigator.maxTouchPoints > 0 && !matchMedia('(pointer: fine) and (hover: hover)').matches
}
