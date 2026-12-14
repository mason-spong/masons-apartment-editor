// Illustrative solar location. Model +Z faces the street.
export const LAT = 37,
  LON = -122,
  FRONT = 285
const rad = Math.PI / 180
const zone = 'America/Los_Angeles'
const local = new Intl.DateTimeFormat('en-CA', {
  timeZone: zone,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hourCycle: 'h23',
  hour: '2-digit',
  minute: '2-digit',
})
export function localClock(at = new Date()) {
  const p = Object.fromEntries(local.formatToParts(at).map(({ type, value }) => [type, value]))
  return { date: p.year + '-' + p.month + '-' + p.day, minute: 60 * Number(p.hour) + Number(p.minute) }
}
const offset = new Intl.DateTimeFormat('en-US', { timeZone: zone, timeZoneName: 'shortOffset' })
function utcOffset(ms) {
  return Number(
    offset
      .formatToParts(ms)
      .find((p) => p.type === 'timeZoneName')
      .value.slice(3),
  )
}
export function solarDay(date) {
  const start = Date.parse(date + 'T00:00:00Z')
  if (!Number.isFinite(start)) throw Error('Invalid date')
  const d = new Date(start),
    year = d.getUTCFullYear()
  const days = (Date.UTC(year + 1, 0, 1) - Date.UTC(year, 0, 1)) / 86400000
  const day = (start - Date.UTC(year, 0, 1)) / 86400000
  const noonOffset = utcOffset(start + 20 * 3600000)
  const beforeOffset = utcOffset(start + 8 * 3600000)
  // NOAA fractional-year approximation, Pacific civil minutes. During the
  // repeated autumn hour the slider uses the first occurrence.
  function position(minute) {
    const tz = minute < 120 ? beforeOffset : noonOffset
    const g = ((2 * Math.PI) / days) * (day + minute / 1440 - 0.5)
    const eq =
      229.18 *
      (0.000075 +
        0.001868 * Math.cos(g) -
        0.032077 * Math.sin(g) -
        0.014615 * Math.cos(2 * g) -
        0.040849 * Math.sin(2 * g))
    const decl =
      0.006918 -
      0.399912 * Math.cos(g) +
      0.070257 * Math.sin(g) -
      0.006758 * Math.cos(2 * g) +
      0.000907 * Math.sin(2 * g) -
      0.002697 * Math.cos(3 * g) +
      0.00148 * Math.sin(3 * g)
    const noon = 720 - 4 * LON - eq + tz * 60
    const h = ((minute - noon) * rad) / 4,
      lat = LAT * rad
    const east = -Math.cos(decl) * Math.sin(h)
    const north = Math.cos(lat) * Math.sin(decl) - Math.sin(lat) * Math.cos(decl) * Math.cos(h)
    const y = Math.sin(lat) * Math.sin(decl) + Math.cos(lat) * Math.cos(decl) * Math.cos(h)
    const azimuth = (Math.atan2(east, north) / rad + 360) % 360
    const elevation = Math.asin(y) / rad
    const component = (angle) => east * Math.sin(angle * rad) + north * Math.cos(angle * rad)
    return { x: component(FRONT - 90), y, z: component(FRONT), azimuth, elevation, noon }
  }
  const noon = position(720).noon
  function event(begin, end, rising) {
    for (let i = 0; i < 16; i++) {
      const mid = (begin + end) / 2
      if (position(mid).elevation > -0.833 === rising) end = mid
      else begin = mid
    }
    return Math.round((begin + end) / 2)
  }
  return {
    date,
    position,
    noon: Math.round(noon),
    rise: event(240, noon, true),
    set: event(noon, 1360, false),
    zone: noonOffset === -7 ? 'PDT' : 'PST',
  }
}
export function clockLabel(value) {
  const total = Math.round(value) % 1440,
    hour = Math.floor(total / 60)
  return (hour % 12 || 12) + ':' + String(total % 60).padStart(2, '0') + (hour < 12 ? ' AM' : ' PM')
}
