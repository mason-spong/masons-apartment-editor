// The apartment, both workstations and the cable decoder share this one
// local story. Only synthetic discoveries are stored here. No user media.
const key = 'aster.switchboard.2'
let record = {}
try {
  record = JSON.parse(localStorage.getItem(key)) || {}
} catch {}
export function found(id) {
  return !!record[id]
}
export function discover(id) {
  if (found(id)) return
  record[id] = true
  try {
    localStorage.setItem(key, JSON.stringify(record))
  } catch {}
}
export function interference() {
  if (found('surface')) return 5
  if (found('abyss')) return 4
  if (found('crossed')) return 3
  if (found('watcher') || found('transmitter')) return 2
  if (found('note') || found('tuned') || found('trace')) return 1
  return 0
}
