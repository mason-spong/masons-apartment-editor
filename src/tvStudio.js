import { tuning, words } from './tvSchedule.js'
// All animation is drawn at air time. Individual shows use different palettes,
// lenses, typography, pacing and instruments. No decoder, fonts or network needed.
const { PI, sin, cos, floor, abs, min, max, pow } = Math
const tau = PI * 2,
  W = 960,
  H = 540,
  white = '#fffefa',
  gold = '#ffce58',
  ink = '#161938'
const s = (x) => x - floor(x)
const noise = (i) => s(8621 * sin(i * 127 + 33))
const smooth = (x) => ((x = min(1, max(x, 0))), x * x * (3 - 2 * x))
const font = '"Manrope Variable", Arial, sans-serif'
const roman = 'Georgia, serif',
  mono = 'monospace'
let c, t
function grad(y, h, ...colors) {
  let a = c.createLinearGradient(0, y, 0, y + h)
  colors.forEach((col, i) => a.addColorStop(i / (colors.length - 1), col))
  return a
}
function r(x, y, w, h, col, round = 0) {
  c.fillStyle = col
  if (!round) return c.fillRect(x, y, w, h)
  c.beginPath()
  c.roundRect(x, y, w, h, round)
  c.fill()
}
function p(path, fill, edge, line = 3) {
  const q = typeof path === 'string' ? new Path2D(path) : path
  if (fill) {
    c.fillStyle = fill
    c.fill(q)
  }
  if (edge) {
    c.strokeStyle = edge
    c.lineWidth = line
    c.stroke(q)
  }
}
function e(x, y, w, h, col, edge, line = 3) {
  const q = new Path2D()
  q.ellipse(x, y, abs(w), abs(h), 0, 0, tau)
  p(q, col, edge, line)
}
function l(x, y, X, Y, col, width = 3) {
  c.beginPath()
  c.moveTo(x, y)
  c.lineTo(X, Y)
  c.strokeStyle = col
  c.lineWidth = width
  c.stroke()
}
function txt(
  str,
  x,
  y,
  size,
  color = white,
  align = 'center',
  family = font,
  weight = 840,
  width = W,
) {
  c.font = weight + ' ' + size + 'px ' + family
  c.fillStyle = color
  c.textAlign = align
  c.textBaseline = 'middle'
  c.fillText(str, x, y, width)
}
function local(x, y, a, scale, fn) {
  c.save()
  c.translate(x, y)
  c.rotate(a)
  if (typeof scale === 'number') c.scale(scale, scale)
  else c.scale(...scale)
  fn()
  c.restore()
}
function glint(x, y, d, col = white) {
  local(x, y, 0, d, () => p('M0 -1 Q0 0 .78 0 Q0 0 0 1 Q0 0 -.78 0 Q0 0 0 -1', col))
}
function rays(x, y, n, angle, col) {
  local(x, y, angle, 1, () => {
    for (let i = 0; i < n; i++) {
      c.rotate(tau / n)
      p('M0 0L1400 0L1400 ' + 1400 * Math.tan(PI / n) + 'Z', col)
    }
  })
}
function eye(x, y, d, dx = 0, dy = 0, col = ink, closed = null) {
  const blink = closed !== null ? (closed ? 0.08 : 1) : (t + 3.4) % 3.82 < 0.12 ? 0.09 : 1
  e(x, y, d, d * 1.22 * blink, white, col, 2)
  e(x + dx, y + dy * blink, d * 0.55, d * 0.72 * blink, col)
  if (blink === 1) e(x + dx - d * 0.21, y + dy - d * 0.34, d * 0.17, d * 0.2, white)
}
function speak(x, y, w, color = '#941b36') {
  const h = 1 + abs(sin(t * 14)) * (t % 4 < 3.1 ? 0.35 : 0.02) * w
  e(x, y, w, h, color)
  e(x, y + h * 0.5, w * 0.57, h * 0.4, '#f48785')
}
function cap(str, y = 456, size = 31) {
  if (!str) return
  txt('', 0, 0, size)
  const w = min(916, c.measureText(str).width + 44)
  r(480 - w / 2, y - size * 0.83, w, size * 1.7, 'rgba(7,11,22,.86)', 6)
  txt(str, 480, y, size, white, 'center', font, 770, w - 28)
}
function bug(label, color = '#fff') {
  txt(label, 919, 45, 23, color, 'right', font, 900)
}
function stars(n = 70, h = 320) {
  for (let i = 0; i < n; i++)
    glint(960 * noise(i), noise(i + 230) * h, 2.7 + 1.8 * sin(t * 3 + i), '#fff9')
}
function city(y, offset, scale, wall, light) {
  for (let i = 0; i < 21; i++) {
    const x = ((i * 68 + offset) % 1428) - 80,
      h = (40 + noise(i) * 168) * scale
    r(x, y - h, 69, h, wall)
    if (noise(i + 81) > 0.8) l(x + 36, y - h - 34, x + 36, y - h, wall, 4)
    for (let j = 0; j < 4; j++)
      for (let k = 1; k * 17 < h; k++)
        if (noise(28 * i + k + 3 * j) > 0.41) r(x + 7 + j * 14, y - h + 17 * k, 7, 6, light)
  }
}
function palm(x, y, k) {
  local(x, y, 0.1, k, () => {
    p('M-18 0 Q18 -98 0 -184 Q34 -124 5 0Z', ink)
    for (let i = 0; i < 8; i++)
      local(3, -180, i * 0.81, 1, () => p('M0 0 Q59 -56 98 16 L55 -6 L60 4 Q16 -9 0 0', ink))
  })
}

function gel(col, id, pace) {
  let b = sin(t * pace + id * 4)
  e(0, 63, 85, 11, '#1c0a4944')
  local(0, 56 - max(0, b) * 16, 0, [1 - b * 0.12, 1 + b * 0.17], () => {
    p(
      'M-80 -15L-57 -89Q-55 -109 -28 -109H26Q49 -109 54 -90L80 -15Q82 0 60 1H-60Q-82 0 -80 -15',
      col,
      ink,
      4,
    )
    e(-2, -91, 52, 13, '#fff5')
    for (let j = -1; j <= 1; j++) r(j * 38 - 9, -74, 12, 56, '#fff4', 7)
    for (let x of [-7, 25]) eye(x, -59, 14, 6)
    e(18, -28, 9, 7, ink)
    r(-86, -14, 172, 15, col, 7)
    txt('0' + id, -46, -43, 23)
  })
}
function race(beat, replay) {
  r(0, 0, W, H, '#381763')
  const speed = t * 370
  for (let j = 0; j < 5; j++)
    for (let i = 0; i < 34; i++) {
      let x = ((i * 32 + 1088 - ((speed * 0.64) % 1088)) % 1088) - 60
      let y = 24 + j * 26 + sin(i * 3 + t * 4 + j) * 5
      e(x, y, 13, 18, ['#d27dd8', '#fe7e5a', '#6042c5', '#ffcc54'][floor(noise(i + 72 * j) * 4)])
      e(x + 3, y, 2, 2, ink)
      e(x - 4, y, 2, 2, ink)
    }
  r(0, 145, W, 47, ink)
  for (let i = 0; i < 5; i++)
    txt(
      '✦  SPOON SPORTS',
      ((i * 295 + 1475 - ((speed * 0.84) % 1475)) % 1475) - 160,
      168,
      24,
      '#ffe470',
    )
  r(0, 192, W, 348, '#de3d66')
  for (let j = 0; j < 3; j++) {
    const y = 227 + 92 * j
    r(0, y + 50, W, 5, '#ffd9a9')
    for (let i = 0; i < 13; i++)
      r(((i * 86 + 1118 - (speed % 1118)) % 1118) - 100, y + 7, 47, 4, '#fff4')
    local(
      320 + j * 35 + 14 * t + 103 * cos(t * 0.68 + j * 2.15 - 1),
      y,
      0,
      [0.69 + j * 0.17, 0.69 + j * 0.17],
      () => gel(['#00cba9', '#ff7f13', '#ae62ff'][j], j + 1, 12 + j),
    )
  }
  const x = 1120 - 665 * smooth((t - 10) / 4) + 850 * smooth((t - 18) / 3)
  local(x, 263, 0.22 * sin(t * 3), 1, () => {
    r(52, -16, 305, 32, grad(-16, 32, '#848bb5', white, '#8181a5'), 15)
    e(0, 0, 95, 57, grad(-56, 110, white, '#9ca4c4', white), ink, 4)
    e(0, 0, 81, 45, grad(-46, 93, '#674d94', '#e6fdff'))
    for (let x of [-23, 12]) eye(x, -8, 16, -5)
    p('M-25 19Q-5 31 14 19', null, ink, 4)
  })
  if (replay) return
  r(25, 25, 276, 62, ink)
  r(25, 25, 9, 62, '#ddff45')
  txt('JELLY GP', 52, 56, 38, white, 'left')
  r(302, 25, 193, 62, '#ddff45')
  txt(beat === 5 ? 'FINISH' : 'LAP ' + (beat + 1) + ' / 5', 397, 56, 30, ink)
}

function moon(beat, follow) {
  r(0, 0, W, H, grad(0, 390, '#151b47', '#524681', '#efaa93'))
  stars(90)
  local(260 + 14 * t, 150 + 23 * sin(t), 0, 1, () => {
    for (let i = 6; i >= 0; i--) e(0, 0, 99 + i * 15, 99 + i * 15, i ? '#fdf5ab10' : '#ffecc1')
    for (let i = 0; i < 13; i++) e(76 * cos(i * 4), 65 * sin(i * 4), 5 + i, 5 + i, '#f6d3ab')
    for (let i of [-22, 22]) eye(i, 0, 15, 5 * sin(t * 0.6), 6)
    if (beat > 3) e(0, 46, 9, 15, ink)
    else p('M-20 49Q0 56 20 49', null, '#a16766', 4)
  })
  for (let j = 0; j < 3; j++) {
    let q = new Path2D('M0 540')
    for (let i = 0; i <= 70; i++)
      q.lineTo(i * 14, 248 + 68 * j + 51 * sin(j * 4 + i * 0.12) + 34 * noise(i + 20 * j))
    q.lineTo(970, 540)
    p(q, ['#514377', '#363161', '#15203f'][j])
  }
  for (let i = 0; i < 80; i++) {
    const x = ((i * 15 + 1200 - ((t * 91) % 1200)) % 1200) - 150
    local(x, 423, 0, noise(i) * 0.65 + 0.16, () =>
      p('M0 -160L-36 -80H-18L-52 -28H-27L-68 4H68L27 -28H52L18 -80H36Z', '#151d38'),
    )
  }
  r(0, 411, W, 129, grad(411, 129, '#7067a4', '#28204a'))
  for (let i = 0; i < 58; i++)
    r(
      ((1080 + noise(i) * 1080 - ((t * 168) % 1080)) % 1080) - 105,
      412 + 127 * noise(i + 77),
      32 + 70 * noise(i + 109),
      2,
      '#ffdada30',
    )
  const x = 504 + 102 * sin(t * 0.54) + 448 * smooth((t - 19) / 4)
  e(x, 431, 122, 9, '#27234588')
  for (let i of [-1, 1]) {
    let k = t * 9 + (PI * (i + 1)) / 2
    l(x + i * 45, 363, x + i * 45 + 29 * cos(k), 428 - 24 * max(0, sin(k)), ink, 12)
    r(x + i * 45 + 29 * cos(k), 421 - 24 * max(0, sin(k)), 24, 11, ink, 6)
  }
  local(x, 330 + 8 * sin(t * 18), 0.06 * sin(t * 9), 1, () => {
    r(-70, -33, 140, 91, '#c8503c')
    r(-48, -88, 17, 60, '#622e46')
    p('M-90 -17L0 -94L90 -17Z', ink)
    p('M-87 -17L0 -94L87 -17', null, '#e9a69c', 8)
    r(-15, 0, 31, 58, ink)
    for (let x of [-46, 46]) {
      r(x - 12, -2, 24, 33, '#832c26')
      if (follow && t > 6.5 && x < 0) continue
      r(x - 11, -1, 22, 31, gold)
      l(x, -1, x, 30, ink, 2)
      l(x - 11, 14, x + 11, 14, ink, 2)
    }
    for (let i = 0; i < 6; i++)
      e(-40 - 12 * i, -97 - 10 * i + 5 * sin(i + t * 5), 5 + i, 6 + i, '#e5d5ff6d')
  })
  txt('FIELD NOTES', 43, 48, 24, white, 'left', roman, 600)
  l(43, 70, 200, 70, white, 1)
  bug('VOL.  7     /     NOCTURNES')
}

function judge(follow) {
  const sec = t - 0.72
  const lines = words[follow ? 'court-two' : 'court']
  let cue = -1
  for (let i = 0; i < lines.length - 1; i += 2) if (sec >= lines[i] && sec < lines[i + 2]) cue = i
  const plaintiff = cue >= 0 && (follow ? [2, 6, 10] : [2, 6, 8, 10, 14]).includes(cue)
  const judge = cue >= 0 && !plaintiff
  const phase = cue < 0 ? 0 : sec - lines[cue]
  const jaw =
    cue < 0
      ? 0
      : smooth(phase * 13) *
        smooth((lines[cue + 2] - sec) * 6) *
        Math.abs(sin(phase * 12) + 0.14 * cos(phase * 24))
  const strike = sec - (follow ? 15.55 : 15.85)
  const arc = smooth((strike + 0.78) / 0.53) - smooth((strike + 0.25) / 0.25)
  const blink = cue >= 0 && phase < 0.12

  r(0, 0, W, H, grad(0, 500, '#481421', '#bd5832'))
  for (let i = 0; i < 12; i++) {
    r(i * 90, 0, 8, 410, '#401123')
    r(i * 90 + 9, 0, 4, 410, '#e78a3e')
  }
  e(480, 168, 153, 153, '#972d1b', gold, 10)
  for (let i = 0; i < 32; i++)
    e(480 + 135 * cos((i * tau) / 32), 168 + 135 * sin((i * tau) / 32), 4, 4, gold)
  local(480, 239 + 4 * (judge ? jaw : 0), plaintiff ? -0.065 : 0, 1, () => {
    e(0, 97, 189, 133, '#201522')
    p('M-65 47L0 73L65 47L45 130L0 104L-45 130Z', white)
    p('M-119 -137L-43 -96H43L119 -137L102 -46Q142 82 0 92Q-142 82 -102 -46Z', '#b76232', ink, 5)
    for (let x of [-44, 44]) {
      e(x, -23, 49, 61, '#f6b953')
      eye(
        x,
        -21,
        32,
        plaintiff ? -10 : follow && sec > 10 ? 8 : -3,
        plaintiff ? 7 : 2,
        ink,
        blink && judge,
      )
      e(x, -22, 42, 42, '#ffab0008', ink, 6)
      local(x, -61, 0.009 * x, 1, () => r(-43, -6, 86, 12, ink, 6))
    }
    const gap = judge ? jaw * 18 : 0
    p('M-18 27L17 27L0 ' + (53 + gap) + 'Z', gold, ink)
    if (gap > 2) e(0, 39, 13, gap * 0.51, ink)
    p('M-21 19L21 19L0 43Z', gold, ink)
  })
  r(0, 347, 960, 194, '#4d1822')
  r(0, 346, 960, 7, gold)
  r(0, 360, 960, 4, '#a65a30')
  r(314, 370, 332, 55, '#b77937', 4)
  txt('HON.  E.  OWL', 480, 398, 30, ink, 'center', roman, 800)
  local(162, 291, plaintiff ? 0.047 * jaw : -0.06, 1, () => {
    p(
      'M-30 -112Q-81 12 117 19L112 41Q-87 146 -98 -31Q-101 -81 -55 -121L-55 -145L-26 -142Z',
      gold,
      ink,
      6,
    )
    for (let x of [-66, -33])
      eye(x, -26, 14, plaintiff ? 3 : 7, plaintiff ? 0 : -5, ink, blink && plaintiff)
    if (plaintiff) e(-40, 7, 12, 1 + 8 * jaw, ink)
    else e(-41, 7, 4, 6, ink)
  })
  r(716, 304, 166, 39, '#251521', 16)
  local(618, 236, -0.71 * arc, 1, () => {
    r(-2, -10, 222, 23, '#352127', 9)
    r(145, -71, 92, 137, '#4b2426', 17)
    for (let y of [-68, 37]) r(126, y, 130, 31, '#251421', 8)
    r(145, -25, 92, 49, gold)
  })
}

const ship = [
  '     11          ',
  '     161         ',
  '      161        ',
  '      1661       ',
  '  111111111111   ',
  '  1555555542211  ',
  '  13333333333311 ',
  '  15555555555551 ',
  '  1111111111111  ',
  '      1661       ',
  '     1661        ',
  '    1111         ',
]
const receipt = [
  ' 111111111111111111 ',
  ' 155555555555555551 ',
  ' 155551155511555551 ',
  ' 155551155511555551 ',
  ' 155555555555555551 ',
  ' 155555111115555551 ',
  ' 155555555555555551 ',
  ' 155444444444445551 ',
  ' 155555555555555551 ',
  ' 155444444444445551 ',
  ' 155555555555555551 ',
  ' 155444444455555551 ',
  ' 155555555555555551 ',
  ' 155555555555555551 ',
  ' 115511551155115511 ',
  '  111 111 111 111   ',
]
const sprite = (grid, X, Y, size) => {
  for (let [j, row] of grid.entries())
    for (let [i, key] of [...row].entries())
      if (key !== ' ')
        r(
          X + i * size,
          Y + j * size,
          size,
          size,
          [0, '#17133a', '#42e7ee', '#fd653a', '#9e9bcc', '#fffde9', '#ffcd3a'][+key],
        )
}
function arcade(beat) {
  r(0, 0, W, H, '#201649')
  local(0, 0, 0, 4, () => {
    const step = floor(t * 12)
    for (let i = 0; i < 144; i++) {
      const x = (280 + floor(noise(i) * 280) - ((step * (1 + (i % 4))) % 280)) % 280
      r(x, floor(noise(i + 46) * 135), 1 + (i % 4), 1, i % 4 ? '#6746a6' : '#ffa9ba')
    }
    const x = 175 - floor(t * 2)
    for (let i = -32; i < 32; i++) {
      let dx = floor(Math.sqrt(1024 - i * i))
      r(x - dx, 42 + i, dx * 2, 1, ['#572494', '#882999', '#f8579f', '#f38688'][(i + 32) >> 4])
    }
    for (let i = -54; i < 54; i++) {
      let y = 40 - floor(i * 0.37)
      if (abs(i) > 34 || i < 1) r(x + i, y, 1, 3, '#fab9be')
    }
    const y = 54 + floor(16 * sin(step * 0.23))
    if (beat < 5) {
      for (let i = 0; i < 3; i++) {
        r(
          3 + i * 4 - floor(3 * cos(i + step)),
          y + 8 + i,
          17,
          6 - i * 2,
          ['#ff4751', '#ff841d', '#fff3b5'][i],
        )
        r(49 + floor((t * 160 + 48 * i) % 150), y + 12, 6, 2, gold)
      }
      sprite(ship, 16, y, 2)
    } else {
      for (let i = 0; i < 25; i++) {
        let d = (step - 240) * ((i % 4) + 2)
        r(32 + floor(d * cos(i)), 60 + floor(d * sin(i)), 3, 3, i % 2 ? gold : '#ff3e63')
      }
    }
    for (let i = 0; i < 6; i++) {
      const k = s(t * 0.22 + i * 0.167)
      const x = floor(237 - k * (beat > 3 ? 249 : 133))
      const y = floor(45 + 27 * cos(i * 4 + t * 0.84))
      sprite(receipt, x, y, 1 + Number(i === 1))
    }
  })
  r(0, 0, W, 76, '#130e30')
  txt('1UP   GORDON', 33, 40, 31, '#49f5ed', 'left', mono)
  txt('RENT INVADERS', 480, 40, 35, '#ff6eac', 'center', mono)
  txt('- $' + (2500 + floor(t * 22)), 926, 40, 31, gold, 'right', mono)
  if (beat === 5 && t % 0.7 > 0.1) {
    r(209, 195, 546, 119, ink)
    txt('LATE FEE', 480, 257, 80, '#ff6572', 'center', mono)
  }
}
function music(beat) {
  r(0, 0, W, H, grad(0, 350, '#170d43', '#511565', '#d63471', '#ff9364'))
  stars(60, 190)
  let dy = 15 * sin(t * 0.35)
  local(480, 215 + dy, 0, 1, () => {
    c.beginPath()
    c.arc(0, 0, 164, 0, tau)
    c.clip()
    r(-170, -170, 340, 340, grad(-165, 303, '#fff08f', '#ff7735', '#fe2455'))
    for (let i = 0; i < 10; i++) r(-165, -21 + 20 * i, 330, i + 2, '#8c2062')
  })
  const y = 305
  city(y, 918, 0.82, '#492058', '#ff5e75')
  city(y, 455, 0.53, '#241649', '#dc4698')
  r(0, y, W, 240, grad(305, 235, '#37135e', '#0b0e37'))
  for (let i = -10; i <= 10; i++) l(480, 305, 480 + 211 * i, 540, '#af35b1', 2)
  for (let i = 0; i < 15; i++) {
    let u = s(i / 15 + t * 0.39)
    l(0, 305 + 235 * u ** 3, 960, 305 + 235 * u ** 3, '#af35b1', 2)
  }
  p('M456 305L60 540H900L504 305Z', '#171435')
  for (let k of [-1, 1]) {
    l(480 + 24 * k, 305, 480 + 420 * k, 540, '#5be8f9', 5)
    for (let i = 0; i < 8; i++) {
      let u = s(i / 8 + t * 0.43) ** 3
      palm(480 + k * (61 + 710 * u), 305 + 202 * u, 0.17 + u * 1.36)
    }
  }
  for (let i = 0; i < 7; i++) {
    let u = s(i / 7 + t * 0.47) ** 3
    r(479 - 5 * u, 305 + 237 * u, 2 + 10 * u, 3 + 25 * u, '#f3a2c5')
  }
  local(
    480 + 83 * sin(t * 2),
    391 + 2 * sin(t * 20),
    0.02 * sin(t * 2),
    0.82 + 0.1 * sin(t * 1.4),
    () => {
      e(0, 53, 194, 23, '#ec257d55')
      r(-146, 0, 58, 53, '#090721', 9)
      r(88, 0, 58, 53, '#090721', 9)
      p('M-157 -13L-98 -81H98L157 -13V35H-157Z', '#8b2686', '#ff59a6', 7)
      p('M-126 -24L-89 -75H89L126 -24Z', grad(-74, 50, '#27245c', '#d0448b'))
      for (let i = 0; i < 6; i++) r(-90 - i * 6, -72 + 9 * i, 180 + i * 12, 4, ink)
      r(-152, -12, 304, 42, ink)
      r(-168, -26, 336, 7, '#ee7ad1')
      for (let x of [-149, 64]) {
        r(x, -7, 85, 29, '#fe314e')
        for (let i = 0; i < 4; i++) r(x + 6 + i * 20, -2, 13, 17, gold)
      }
      r(-40, -5, 80, 23, white)
      txt('404', 0, 7, 20, ink, 'center', mono)
    },
  )
  txt('VHS   /   STEREO', 911, 47, 25, white, 'right', mono)
  txt('EXIT 404', 42, 46, 34, white, 'left')
  txt('THE TURN SIGNALS', 44, 87, 21, '#ff96c5', 'left')
}
export function broadcast(ctx, index, elapsed, staticMix = 0, air = tuning(index, elapsed)) {
  c = ctx
  t = air.t
  c.save()
  c.lineCap = 'round'
  c.lineJoin = 'round'
  c.scale(c.canvas.width / W, c.canvas.height / H)
  const beat = min(5, floor((t / air.length) * 6))
  if (air.ad) spot(air.ad)
  else
    [news, dessert, field, court, sale, rent, tour, weather, radio, building][index](
      beat,
      air.part === 2,
      air.local,
    )

  // Fine interlace and rolloff sit on top of the network's picture and titles.
  const glass = c.createRadialGradient(480, 270, 191, 480, 270, 571)
  glass.addColorStop(0, '#0e152100')
  glass.addColorStop(1, '#0e152128')
  r(0, 0, W, H, glass)
  for (let i = 0; i < H; i += 3) r(0, i, W, 1, '#0c13200d')
  if (staticMix > 0) {
    c.globalAlpha = staticMix
    r(0, 0, W, H, ink)
    for (let i = 0; i < 350; i++)
      r(
        Math.random() * 1100 - 230,
        Math.random() * H,
        Math.random() * 361,
        Math.random() * 10,
        Math.random() > 0.62 ? '#dedede88' : '#75757588',
      )
  }
  c.restore()
  c = null
}

export function captions(ctx, text, upper) {
  c = ctx
  c.save()
  c.scale(c.canvas.width / W, c.canvas.height / H)
  cap(text, upper ? 390 : 475, 26)
  c.restore()
  c = null
}

// Station 8, a fixed camera at the end of the jetty. A gust makes the
// tripod tremble until the feed freezes. The still then pans on its own.
const cache = new Map()
function matte(id, w, h, paint) {
  if (!cache.has(id)) {
    const saved = c
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    c = canvas.getContext('2d')
    paint()
    cache.set(id, canvas)
    c = saved
  }
  return cache.get(id)
}
function halo(x, y, d, a, b = a.slice(0, 7) + '00') {
  const light = c.createRadialGradient(x, y, 1, x, y, d)
  light.addColorStop(0, a)
  light.addColorStop(1, b)
  r(x - d, y - d, d * 2, d * 2, light)
}
function sky() {
  r(0, 0, 1460, 275, grad(0, 275, '#585d90', '#b4718d', '#f19b79', '#ffc880', '#feeab4'))
  halo(705, 256, 380, '#ffac69d4')
  halo(705, 215, 124, '#fff2aaed')
  e(705, 215, 44, 44, '#fffcdc')
  for (let i = 0; i < 560; i++) {
    const x = noise(i) * 1460,
      y = noise(i + 182) * 225
    const a = sin(y / 17) + sin(x / 63 + y / 43) + sin(y / 4 + x / 56)
    if (a > 0.48) {
      c.globalAlpha = 0.05 + 0.13 * noise(i + 70)
      e(x, y, 22 + 130 * noise(i + 1), 1.5 + 4 * noise(i + 2), i % 3 ? '#903f68' : '#fdd7ae')
    }
  }
  c.globalAlpha = 1
  const island = new Path2D('M64 275')
  for (let i = 0; i < 260; i++)
    island.lineTo(
      64 + 2 * i,
      275 -
        36 *
          sin((PI * i) / 260) ** 2 *
          (0.83 + 0.15 * cos(i * 0.129) + 0.07 * noise(i) + 0.1 * sin(i * 0.33)),
    )
  island.closePath()
  p(island, '#9f766a99')
}
function dock() {
  const tone = '#221e2c'
  for (let j = 0; j < 22; j++) {
    const x = j * 27,
      y = 34 - j * 1.56
    r(x, y, 7, 119, tone)
    r(x + 7, y, 1.2, 94, '#9f6255')
    if (j === 21) {
      l(x, y - 14, x, y + 4, tone, 2)
      break
    }
    l(x, y + 13, x + 27, y + 49, tone, 3)
    l(x + 27, y + 13, x, y + 49, tone, 4)
    l(x, y - 14, x, y + 4, tone, 2)
    for (let k of [-11, -6, 0, 6]) l(x, y + k, x + 28, y + k - 1.56, tone, k === 6 ? 7 : 2)
    if (j % 5 === 1) {
      r(x, y - 67, 3, 72, tone)
      p('M' + (x - 5) + ' ' + (y - 78) + 'l6 -5 7 5 -3 12h-7Z', tone)
      halo(x + 2, y - 74, 12, '#ffb639aa')
      e(x + 1, y - 74, 3, 4, '#ffef9f')
    }
  }
  local(465, 5, 0, 1, () => {
    for (const dx of [-47, 45]) r(dx, -23, 5, 25, tone)
    r(-46, -66, 103, 52, tone)
    r(-31, -59, 77, 16, '#d98862')
    for (let i = -24; i < 50; i += 14) r(i, -59, 3, 16, tone)
    r(-54, -19, 117, 5, tone)
    r(-62, -70, 128, 6, tone)
    p('M-62 -69L-12 -95H24L67 -69Z', tone)
    r(3, -128, 2, 37, tone)
    p('M5 -127q8 5 24 3q-10 9 -24 6Z', '#923737')
    l(-47, -14, -70, 0, tone, 4)
    l(23, -91, 30, -109, tone, 2)
    l(23, -103, 38, -103, tone, 2)
  })
  for (let i of [14, 93, 99, 235, 310, 320, 329, 544, 554]) {
    const y = 34 - (i / 27) * 1.56
    e(i, y - 23, 3.8, 4.5, tone)
    r(i - 3, y - 19, 7, 18, tone, 2)
    if (i > 510 || i === 93) l(i, y - 16, i + 41, y - 54, tone, 2)
  }
}
function pierScene(time, missing, pan) {
  const t = Math.min(13, time)
  c.save()
  c.translate(-pan, 0.7 * sin(t * 5))
  c.drawImage(matte('sky', 1460, 275, sky), 0, 0)
  for (let i = 0; i < 6; i++) {
    const y = 136 + 24 * sin(i * 24 + t * 0.9) + 17 * cos(7 * i),
      x = 310 + 50 * i + 19 * t
    local(x, y, cos(i + t) * 0.35, 0.65 + noise(i) * 1.17, () => {
      const z = 6 * sin(t * 4.8 + i)
      p(
        'M-12 0Q-5 ' + z + ' 0 4Q6 ' + z + ' 12 0Q6 ' + (z + 2) + ' 0 7Q-6 ' + (z + 2) + ' -12 0',
        '#372b39',
      )
    })
  }
  r(0, 275, 1460, 275, grad(275, 275, '#7c5961', '#c27365', '#784961', '#3a3461', '#1f2144'))
  for (let i = 0; i < 1280; i++) {
    const depth = noise(i) ** 1.5
    const wave = t * (0.82 + noise(i + 60) * 2.2) + i * 0.74
    const x = 1440 * noise(i + 520) + sin(wave) * 11,
      y = 275 + depth * 270
    const glint = Math.abs(x - 705) < (40 + 170 * depth) * noise(i + 210)
    r(
      x,
      y,
      4 + noise(i + 360) * 74,
      1 + depth * 3,
      glint ? '#ffdb8f85' : sin(wave) > 0.65 ? '#ffe8ac48' : '#2a1f4f39',
    )
  }
  if (!missing) {
    c.save()
    c.beginPath()
    c.rect(0, 0, 620, 348)
    c.clip()
    c.drawImage(
      matte('pier', 620, 285, () => {
        c.translate(0, 134)
        dock()
      }),
      0,
      64,
    )
    c.restore()
    for (let j = 0; j < 22; j++) {
      for (let k = 0; k < 7; k++)
        r(
          j * 27 - 8 + 7 * sin(j + k * 4 + t * 1.4),
          350 - j * 1.56 + k * 7,
          10 + noise(k) * 16,
          2 + k * 0.24,
          '#1e183a99',
        )
    }
  }
  for (let i = 0; i < 260; i++) {
    const d = noise(i)
    r(
      653 + noise(i + 123) * 117 + (noise(i + 260) - 0.5) * d * 144,
      277 + d * 244,
      2 + noise(i + 23) * 41,
      1 + noise(i) * 3,
      sin(t * 3 + i * 0.77) < 0.08 ? '#fff09ad5' : '#ffa14570',
    )
  }
  c.restore()
}
function news(beat, follow, routine) {
  const missing = !routine && (follow || t > 23)
  const color = '#142c58',
    pop = '#de3427'
  pierScene(follow ? 7 : t, missing, 45 + (missing ? 233 : 340 * smooth((t - 14) / 7)))
  if (follow) {
    r(0, 0, 960, 540, '#142c585c')
    local(394, 62, 0, 0.53, () => {
      r(-6, -6, 972, 552, white)
      c.beginPath()
      c.rect(0, 0, 960, 540)
      c.clip()
      pierScene(13, false, 30)
      r(0, 468, 960, 72, color)
      txt(
        routine ? 'WEST LANDING' : 'ARCHIVE    /    6:00 PM',
        27,
        504,
        36,
        white,
        'left',
        font,
        780,
      )
    })
    r(44, 62, 325, 286, color)
    txt(routine ? 'DEPARTURES' : 'SIGHTINGS', 66, 104, 33, white, 'left')
    for (let i = 0; i < 4; i++)
      if (t >= 2 + i * 2) {
        const label = ['Fox Trace', 'West Stair', 'Spindle', 'Ember Wells'][i]
        l(65, 142 + 49 * i, 342, 142 + 49 * i, '#ffffff42', 1)
        e(78, 164 + i * 49, 5, 5, gold)
        txt(label, 99, 166 + 49 * i, 25, white, 'left', font, 650)
        txt(
          routine ? ['6:30', '6:45', '7:15', '8:00'][i] : [43, 21, 56, 119][i] + ' mi',
          342,
          165 + i * 49,
          22,
          gold,
          'right',
        )
      }
  } else {
    r(38, 34, 92, 39, pop)
    txt('LIVE', 84, 55, 25)
    r(130, 34, 207, 39, color)
    txt('OCEAN FRONT', 232, 55, 21)
  }
  local(0, 68 - 68 * smooth(t * 2), 0, 1, () => {
    r(37, 367, 887, 83, '#fffefaed')
    r(37, 367, 9, 83, pop)
    txt(
      follow
        ? routine
          ? 'Evening ferry service'
          : 'Calls pour in after sunset'
        : missing
          ? 'Freeway report'
          : 'A clear evening on the coast',
      64,
      400,
      36,
      color,
      'left',
      font,
      850,
      650,
    )
    txt(
      follow
        ? routine
          ? 'SAILING TIMES    /    6:22 PM'
          : 'CORRECTION   /   6:22 PM'
        : 'THE OUTER COAST    •    WSTV   8   NEWS',
      65,
      434,
      16,
      color,
      'left',
      font,
      740,
    )
    r(740, 367, 90, 83, color)
    txt(follow ? '6:22' : '6:02', 785, 397, 27)
    txt('68°', 785, 429, 22, gold)
    r(830, 367, 94, 83, pop)
    txt('8', 877, 412, 78)
  })
  r(0, 504, W, 36, color)
  const scroll =
    'LATE SERVICE DELAYED         •         STREET SWEEPING RESUMES MONDAY         •         COUNCIL VOTES TO DRAIN INDOOR POOL         •         '
  for (let i = 0; i < 2; i++)
    txt(scroll, 1260 * i - ((t * 81) % 1260), 522, 18, white, 'left', font, 700, 1250)
}

// Rotating product table. Three visible planes each sample a different part
// of the firing texture. Orthographic camera, fixed key and fill.
function firedClay() {
  r(0, 0, 640, 300, grad(0, 300, '#e88d64', '#c06343', '#ca6644'))
  for (let i = 0; i < 15200; i++) {
    const x = noise(i) * 640,
      y = noise(i + 800) * 300
    const size = i % 31 ? 0.4 + noise(i + 710) : 1.7 + noise(i + 390) * 2.87
    r(x, y, 1.2 * size, size, i % 3 ? '#7537273c' : '#ffd4a960')
    if (i % 31 === 0) r(x, y + size, size, 0.83, '#ffd18894')
  }
}
function derek() {
  const clay = matte('clay', 640, 300, firedClay)
  const a = 0.49 * t - 0.35
  const axisX = cos(a),
    axisY = sin(a)
  const project = ([x, y, z]) => [x * axisX - z * axisY, y * 0.933 + 0.36 * (x * axisY + z * axisX)]
  function face(A, B, C, shade, side) {
    const [x, y] = project(A),
      [u, v] = project(B),
      [x2, y2] = project(C)
    c.save()
    c.transform((u - x) / 640, (v - y) / 640, (x2 - x) / 300, (y2 - y) / 300, x, y)
    c.drawImage(clay, side ? 122 : 0, 0, side ? 353 : 640, 300, 0, 0, 640, 300)
    r(0, 0, 640, 300, shade)
    r(0, 0, 640, 6, '#ffa980b8')
    r(0, 0, 5, 300, '#ffc79673')
    r(633, 0, 7, 300, '#7f3b2a85')
    r(0, 295, 640, 5, '#692f1e6e')
    c.restore()
  }
  const x = axisY > 0 ? 181 : -181,
    z = axisX > 0 ? 93 : -93
  face(
    [-181, -63, z],
    [181, -63, z],
    [-181, 63, z],
    'rgba(66,17,7,' + (0.46 - 0.34 * abs(axisX)) + ')',
  )
  face(
    [x, -63, -93],
    [x, -63, 93],
    [x, 63, -93],
    'rgba(58,16,9,' + (0.58 - 0.4 * abs(axisY)) + ')',
    true,
  )
  face([-181, -63, -93], [181, -63, -93], [-181, -63, 93], '#ffd2a48c')
}
function sale(beat, follow) {
  const fig = '#662548',
    chalk = '#fffaf2'
  const close = !follow && t > 11.7 && t < 14
  r(0, 0, W, H, grad(0, 500, '#bdaf9f', '#f6ecdf', '#fff1df', '#ddbeae'))
  for (let j = 0; j < 9; j++) halo(j * 80 + 90, 177 + 73 * cos(j), 130, '#fff9d598')
  e(625, 413, 270, 36, '#57283f25')
  r(374, 335, 516, 58, grad(327, 61, '#ede3d5', '#e4ceba', '#ebddcc'))
  e(632, 390, 258, 36, '#eddccb')
  e(632, 335, 258, 44, chalk)
  e(630, 341, 209, 32, '#5e341820')
  e(630, 339, 171, 26, '#5e341828')
  if (follow && t > 9.6)
    for (let i = 0; i < 13; i++)
      local(430 + i * 37, 370, sin(i) * 0.5, smooth((t - 9 - i * 0.33) / 2), () => {
        l(0, 0, 0, -185, '#25634b', 5)
        for (let j = 0; j < 7; j++)
          local(0, -31 * j, j % 2 ? -0.92 : 0.92, 1, () =>
            e(0, -30, 14, 43, j % 2 ? '#398853' : '#73923f'),
          )
        for (let k = 0; k < 7; k++) local(0, -210, (k * tau) / 7, 1, () => e(0, -13, 9, 16, white))
        e(0, -210, 10, 10, gold)
      })
  local(628, 223, 0, close ? 2.05 : 1.05, derek)
  r(30, 42, 285, 384, chalk)
  r(30, 42, 285, 62, fig)
  txt('B U Y   M E', 174, 73, 31, chalk, 'center', roman, 450)
  txt('634–029', 51, 133, 21, fig, 'left')
  txt('Derek', 47, 182, 61, fig, 'left', roman, 420)
  txt('Indoor companion', 50, 230, 23, ink, 'left', font, 620)
  txt('Kiln-fired   /   Sienna', 50, 262, 18, fig, 'left', font, 520)
  l(50, 285, 293, 285, '#cdb5b5', 1)
  txt('$29.95', 48, 322, 45, fig, 'left')
  txt('or 5 easy payments', 50, 366, 18, ink, 'left', font, 660)
  txt('of $6, give or take', 50, 390, 18, ink, 'left', font, 660)
  r(347, 385, 559, 45, fig)
  txt(
    follow
      ? 'ON THE LINE     /     GAIL, LINE 2'
      : t > 21
        ? 'SOLD OUT     •     PLEASE HOLD'
        : t > 16
          ? 'ONLY THREE LEFT IN SIENNA'
          : '1 800 555 0144      /      CALL NOW',
    628,
    409,
    22,
    chalk,
  )
  if (!follow && t > 16 && t < 21) {
    const d = 1 + 0.04 * cos(t * 7)
    e(833, 79, 58 * d, 58 * d, fig)
    txt('3', 833, 61, 46)
    txt('LEFT', 833, 102, 21)
  }
}
const plates = import.meta.glob('./tvPlates/*.jpg', {
  eager: true,
  query: '?url',
  import: 'default',
})
const photos = {}
let loading = false
export function preloadPlates() {
  if (loading) return
  loading = true
  for (const [path, url] of Object.entries(plates)) {
    const key = path.split('/').pop().slice(0, -4)
    if (photos[key]) continue
    const image = new Image()
    image.decoding = 'async'
    image.onload = () => (photos[key] = image)
    image.onerror = () => (loading = false)
    image.src = url
  }
}
function tour(beat, follow, listing) {
  const sequence = listing
    ? follow
      ? [
          [0, 'shipcourt', 'Garden walk'],
          [5, 'dsk-kitchWalk', 'Kitchen'],
          [10, 'doneliving', 'Living space'],
        ]
      : [
          [0, 'shipstreet', 'Moon Quay'],
          [6, 'shipcourt', 'Garden court'],
          [13, 'doneliving', 'Original floors'],
        ]
    : follow
      ? [
          [0, 'dsk-kitchWalk', 'The kitchen'],
          [4.2, 'shipcourt', 'Garden court'],
          [7.1, 'doneliving', 'Second unit'],
          [11.55, 'hdrsea1', 'Top floor'],
        ]
      : [
          [0, 'shipstreet', 'Moon Quay'],
          [2.1, 'doneliving', 'The living space'],
          [6, 'hdrinside', 'Second entrance'],
          [13.9, 'hdrcant1', 'Pool access'],
        ]
  let idx = 0
  while (idx < sequence.length - 1 && sequence[idx + 1][0] < t) idx++
  const [at, key, label] = sequence[idx]
  const photo = photos[key]
  const x = (t - at) / ((sequence[idx + 1]?.[0] || 23) - at)
  r(0, 0, W, H, '#163232')
  if (photo) {
    const ratio =
      Math.max(W / photo.width, H / photo.height) * (1.04 + 0.15 * (idx % 2 ? 1 - x : x))
    const w = photo.width * ratio,
      h = photo.height * ratio
    // The second unit is the living room on the other side of the glass.
    c.save()
    if (!listing && follow && key === 'doneliving') {
      c.translate(W, 0)
      c.scale(-1, 1)
    }
    c.drawImage(photo, (W - w) * (0.31 + 0.48 * x), (H - h) * 0.5, w, h)
    c.restore()
  }
  r(0, 0, W, H, grad(0, H, '#00000048', '#2a120106', '#010914a7'))
  r(0, 0, W, 21, '#151817')
  r(0, 519, W, 21, '#151817')
  r(684, 45, 237, 48, '#183c39dc', 1)
  txt('O P E N     H O U S E', 804, 70, 19, white, 'center', roman, 540)
  l(40, 360, 40, 437, '#f9e9be', 3)
  txt('A S T E R   R O W     /     0' + (idx + 1), 60, 375, 16, white, 'left', font, 700)
  txt(label, 58, 417, 47, white, 'left', roman, 460)
  if (t - at < 0.29)
    r(0, 0, W, H, 'rgba(255,254,241,' + (0.42 - 0.42 * smooth((t - at) / 0.29)) + ')')
}
function streets() {
  r(0, 0, W, H, grad(0, H, '#0b426a', '#008ea7'))
  const shore =
    'M87 0Q97 65 175 124T263 212L302 199L359 153L332 227L284 247Q356 349 437 309T550 332L465 336L421 366L576 529L649 540H960V0Z'
  p(shore, '#385553', '#75bdb3', 7)
  c.save()
  c.clip(new Path2D(shore))
  for (let j = 0; j < 1350; j++) {
    const x = 210 + noise(j) * 770,
      y = noise(j + 418) * 540
    e(
      x,
      y,
      4 + noise(j + 10) * 26,
      14,
      cos(x / 90 + sin(y / 116)) < -0.2 ? '#52604624' : '#0d342e26',
    )
  }
  local(517, 278, 0.65, 1, () => {
    for (let i = -32; i < 32; i++) {
      l(i * 19, -800, i * 19, 800, '#cfefe022', 1)
      l(-800, i * 17, 800, i * 17, '#cfefe01e', 1)
    }
  })
  for (const path of [
    'M474 0Q281 135 531 261T727 540',
    'M247 181Q410 205 584 149T960 110',
    'M321 216L602 0',
    'M287 242Q410 298 672 286T870 530',
  ]) {
    p(path, null, '#1a2a37', 6)
    p(path, null, '#a2bdb6', 2)
  }
  c.restore()
  for (let y = 0; y < H; y += 27) l(0, y, W, y, '#f2fff710', 1)
}
function weather(beat, follow) {
  const midnight = '#0d2345',
    sun = '#fbad24'
  const indoor = follow || t >= 5.3
  c.drawImage(matte('coast', 960, 540, streets), 0, 0)
  if (indoor) {
    r(0, 0, W, H, '#0014309a')
    const shape = 'M150 122H490V99H811V422H621V446H150Z'
    p(shape, '#194560', white, 5)
    p(
      'M490 121V246H560 M610 246H811 M650 246V422 M150 309H280 M343 309H394V122 M394 309H490V382 M490 419V443',
      null,
      '#abc2d1',
      5,
    )
    for (let i = 0; i < 12; i++) l(172 + i * 16, 124, 172 + i * 16, 145, '#afc8d3', 1)
  }
  const x = follow ? 288 : 180 + 300 * s(t / 15),
    y = follow ? 215 : 258 + 38 * sin(t * 0.34)
  for (let i = 0; i < 290; i++) {
    const phase = t * 0.39 + noise(i) * tau
    const d = 46 + 192 * noise(i + 512)
    const col = d < 118 ? '#ffd23439' : d < 178 ? '#69e76c4f' : '#27bee737'
    e(
      x + d * cos(phase + d / 97),
      y + 0.66 * d * sin(phase),
      7 + 14 * sin(phase),
      5 + 9 * cos(i),
      col,
    )
  }
  for (let i = 1; i <= 6; i++) e(x, y, i * 61, i * 61, null, '#8deeeb32', 1)
  local(x, y, t * 1.2, 1, () => {
    for (let j = 0; j < 25; j++)
      l(
        0,
        0,
        750 * cos(j * 0.018),
        -750 * sin(j * 0.018),
        'rgba(195,254,193,' + 0.29 / (j + 1) + ')',
        5,
      )
  })
  const markers = indoor
    ? [
        [260, 226, 'Living'],
        [274, 378, 'Kitchen'],
        [431, 249, 'Hall'],
        [644, 169, 'Bedroom'],
        [562, 335, 'Sewing'],
        [725, 335, 'Bath'],
      ]
    : [
        [328, 148, 'Moon Quay'],
        [508, 210, 'Glassbank'],
        [471, 327, 'North Jetty'],
        [697, 115, 'Bell Hill'],
        [809, 222, 'Exchange'],
      ]
  for (const [x, y, label] of markers) {
    c.save()
    c.shadowColor = '#000'
    c.shadowBlur = 6
    txt(label, x, y, indoor ? 22 : 23)
    c.restore()
  }
  if (follow && t > 6) {
    e(723, 374, 32, 28, '#c2232d')
    txt('!', 723, 375, 35)
  }
  if (!indoor) txt('O U T E R   B A Y', 109, 337, 18, '#a5dedf', 'left', roman, 500)
  r(33, 27, 896, 54, midnight)
  r(33, 27, 194, 54, sun)
  txt('COAST  8', 129, 55, 29, midnight)
  txt(
    follow ? 'SMALL CRAFT ADVISORY' : indoor ? 'INDOOR OUTLOOK' : 'LIVE DOPPLER',
    246,
    55,
    26,
    white,
    'left',
  )
  txt('0' + (6 + floor(t / 6)) + ':00 PM', 909, 55, 23, white, 'right')
  r(0, 506, W, 34, midnight)
  txt(
    'CURRENT     •     TRIPORT   69°         DOCKSIDE   67°         MOON QUAY   65°         HALLWAY   42°',
    480,
    524,
    18,
    white,
  )
}
function radio(beat, follow) {
  if (follow) {
    music(beat)
    return
  }
  r(0, 0, W, H, grad(0, H, '#392832', '#17121d', '#0e0b0f'))
  for (let i = 0; i < 7; i++) r(56, 42 + i * 9, 323, 4, '#06070d')
  local(299, 306, 0, 1, () => {
    e(0, 0, 231, 231, '#0b0812', '#766459', 6)
    for (let i = 0; i < 46; i++)
      e(0, 0, 102 + 2.6 * i, 102 + 2.6 * i, null, i % 8 ? '#1b1820' : '#342730', 1)
    for (let i of [0, PI])
      local(0, 0, i + 0.6 + 0.03 * sin(t * 3), 1, () => {
        for (let j = -18; j < 18; j++)
          local(0, 0, j * 0.016, 1, () =>
            l(0, 101, 0, 214, 'rgba(243,176,125,' + (0.18 - (0.18 * abs(j)) / 18) + ')', 3),
          )
      })
    local(0, 0, t * tau * 0.55, 1, () => {
      e(0, 0, 95, 95, '#cd5738')
      for (let i = 0; i < 11; i++) e(0, -46, 15 + i * 4, 15 - i * 0.63, null, '#ffdf9d', 1)
      txt('THE TURN SIGNALS', 0, 43, 13, '#fcecb1')
      txt('EXIT   404', 0, 60, 12, '#ffe095')
      e(0, 0, 10, 10, '#cdb8a0')
    })
  })
  local(537, 116, 0.44 + 0.13 * smooth(t / 16), 1, () => {
    e(0, 0, 41, 41, '#1d1317', '#e99861', 3)
    r(-10, -19, 20, 191, '#998174', 8)
    r(-8, -19, 5, 183, '#fad8b5')
    l(0, 154, -55, 222, '#998174', 19)
    l(0, 154, -55, 222, '#cdbbb0', 7)
    r(-88, 212, 65, 35, '#302c33', 4)
    r(-91, 220, 46, 21, '#f66e47', 2)
  })
  r(623, 48, 275, 136, '#0a0a11', 10)
  r(634, 59, 253, 114, grad(59, 114, '#eb8b3f', '#fcd784', '#e79442'), 6)
  for (let i = -10; i < 11; i++)
    local(761, 198, i * 0.083, 1, () =>
      l(0, -115, 0, i % 2 ? -110 : -103, i > 6 ? '#b13128' : ink, 2),
    )
  txt('VU', 760, 143, 18, ink, 'center', mono)
  const angle = 0.42 * sin(8 * t) + 0.14 * cos(18 * t)
  l(760, 168, 760 + 80 * sin(angle), 160 - 74 * cos(angle), ink, 3)
  r(622, 216, 280, 69, '#150d13', 5)
  c.save()
  c.shadowColor = '#ff7837'
  c.shadowBlur = 10
  txt('93.7   FM', 760, 252, 44, '#ffd08a', 'center', mono)
  c.restore()
  halo(785, 126, 272, '#ff974315')
  txt('After Midnight', 623, 349, 41, '#ffe2b6', 'left', roman, 500)
  txt('FOR HELEN     /     2:11 AM', 625, 398, 18, '#cc9877', 'left')
}
function building() {
  r(0, 0, W, H, '#172327')
  txt('CH 10    /    VIDEO IN', 52, 55, 22, '#d6e3ce', 'left', mono)
  for (let i = 0; i < 140; i++)
    r(noise(i) * 960, noise(i + t) * 540, noise(i + 24) * 27, 1, '#fffbdf31')
}
function dessert(beat, follow) {
  if (!follow) {
    race(beat)
    if (t > 10.6 && t < 14) {
      const amount = smooth((t - 10.6) * 2) * (1 - smooth((t - 13.68) * 3))
      local(777, 331, 0.055, amount, () => {
        r(-114, -80, 228, 160, '#f5e8ff', 14)
        txt('TRACK ALERT', 0, -47, 24, ink)
        e(-42, 9, 38, 22, '#9486be', ink, 3)
        l(-4, 9, 68, 9, ink, 10)
        l(-55, 44, 33, -27, '#d02946', 7)
      })
    }
    return
  }
  const time = t
  t = 9 + t * 0.25
  if (time < 11.6) local(-607, -517, 0, 2.32, () => race(3, true))
  else {
    r(0, 0, W, H, '#c63469')
    for (let j = 0; j < 3; j++) {
      const x = 310 + 117 * j,
        y = 133 + 130 * j
      r(0, y + 55, W, 4, '#ffe1ba')
      for (let k = 0; k < 5; k++)
        e(
          x + 128 * cos(k * 5),
          y + 20 * sin(k),
          74 + 13 * k,
          16 + 2 * k,
          ['#00cba9', '#ff7f13', '#ae62ff'][j],
        )
      for (let k of [-1, 1]) eye(x + k * 13, y, 11, 4)
      r(x - 115, y - 8, 31, 5, '#fff8', 2)
    }
  }
  t = time
  r(28, 28, 382, 46, '#dfff41')
  txt(time < 11.6 ? 'REPLAY    /    0.25×' : 'TRACK TEMP     94°F', 217, 52, 25, ink)
  if (time > 5 && time < 12) txt('●     PHOTO FINISH', 922, 50, 26, white, 'right')
}
function field(beat, follow) {
  moon(beat, follow)
  if (!follow && t >= 16) {
    const u = t * 9
    local(-240 + 830 * smooth((t - 16) / 10), 363 + 5 * sin(u * 2), 0.11, 1.2, () => {
      for (const j of [-1, 1]) {
        l(0, 0, 34 * j * cos(u), 59 - 15 * max(0, j * sin(u)), ink, 12)
        l(0, -39, 45 * j * cos(u), -20, ink, 9)
      }
      r(-25, -62, 56, 78, ink, 13)
      e(0, -87, 24, 29, ink)
      r(-36, -108, 78, 9, ink, 4)
      r(-26, -136, 48, 32, ink, 6)
      for (const x of [4, 20]) e(x, -94, 6, 6, gold)
      p('M1 -59L10 -39L20 -59Z', white)
      r(-39, -10, 76, 41, '#b67843', 4)
      txt('RENT', 0, 11, 19, ink, 'center', roman)
    })
  }
  if (follow && t > 6.5) {
    const u = smooth((t - 6.5) / 6)
    local(508 - 199 * u, 329 - 156 * u + 13 * sin(t * 6), 0.15 * cos(t * 6), 1 + 1.9 * u, () => {
      for (let j of [-1, 1])
        local(0, 0, j * 0.75 * sin(t * 9), 1, () => e(j * 27, -15, 24, 9, white))
      r(-16, -20, 33, 44, gold, 2)
      l(-16, 1, 16, 1, ink, 2)
      l(0, -20, 0, 24, ink, 2)
      if (t > 9.8) r(-22, 25, 45, 5, ink, 2)
      if (t > 11.9) r(-9, -33, 10, 14, '#ea6d67')
    })
  }
}
function court(beat, follow) {
  const edge = '#1f191a'
  const fly = follow && t > 8.4 && t < 14.1
  const sec = t - 0.72
  const closeup = follow
    ? sec >= 2.85 && sec < 5
    : (sec >= 5.13 && sec < 11.65) || (sec >= 13.35 && sec < 14.55)
  if (closeup) local(155, -272, 0.01, 1.94, () => judge(follow))
  else if (fly) {
    r(0, 0, W, H, grad(0, H, '#452a25', '#ebae69'))
    r(0, 358, W, 120, '#5b301e')
    l(250, 377, 411, 235, ink, 21)
    e(406, 231, 60, 40, '#aba39c', ink, 7)
    for (let j = -2; j < 3; j++) l(378, 231 + 8 * j, 435, 231 + 8 * j, ink, 3)
    const u = smooth(t - 8.4)
    local(1056 - u * 516, 212 + 22 * cos(t * 7), -0.3, 1.3, () => {
      for (const j of [-1, 1])
        local(j * 8, 0, j * (0.5 + 0.42 * sin(t * 31)), 1, () =>
          e(j * 12, -28, 17, 35, '#f6e5c0bb', ink, 3),
        )
      e(0, 0, 40, 27, ink)
      for (const x of [-21, -4]) eye(x, -5, 10, -5, 3)
      for (let j = 0; j < 4; j++) l(j * 11 - 20, 19, j * 15 - 36, 48, ink, 3)
    })
  } else judge(follow)
  c.save()
  c.globalCompositeOperation = 'saturation'
  r(0, 0, W, H, '#aaaaaa')
  c.restore()
  r(0, 0, W, H, '#6d441427')
  r(0, 0, 104, H, edge)
  r(856, 0, 104, H, edge)
  for (let j = 0; j < 14; j++)
    for (const x of [59, 878]) r(x, ((j * 42 + t * 260) % 588) - 42, 21, 23, '#eadbbc44', 4)
  const v = grad(0, 125, '#10090ace', '#10090a00')
  r(104, 0, 752, 125, v)
  txt('P E E L    C O U R T', 133, 48, 19, white, 'left', roman, 600)
  txt('KJUS  •  4', 820, 48, 18, white, 'right', roman, 550)
  if (t % 2.1 < 0.22) r(783 + 6 * cos(t * 18), 0, 1, H, '#fff6')
  for (let i = 0; i < 49; i++)
    r(noise(i + floor(t * 12)) * 960, noise(i + t) * 540, noise(i) * 3, 2, '#ffefcb80')
}
function rent(beat, follow) {
  if (!follow) {
    arcade(beat)
    if (t > 7 && t < 13) {
      r(48, 122, 300, 52, '#1b1431')
      txt(
        t < 10.7 ? 'INCOMING…' : 'LANDLORD',
        198,
        149,
        28,
        t < 10.7 ? gold : '#ff85bd',
        'center',
        mono,
      )
    }
    return
  }
  r(0, 0, W, H, '#170b35')
  for (let i = 0; i < 239; i++) {
    const d = 500 * noise(i),
      phase = i * 4.2 + (t * 120) / (100 + d)
    r(490 + d * cos(phase), 250 + d * 0.64 * sin(phase), 5, 5, i % 3 ? '#5a3a95' : '#c68deb')
  }
  local(571, 265, -0.29, 1, () => {
    for (let j = 0; j < 24; j++)
      e(0, 0, 148 + j * 7, 30 + 2 * j, null, ['#ec58a4', '#ca3061', '#fc9d73', '#6b2e9a'][j % 4], 2)
    e(0, 0, 121, 121, '#0e071e', '#f9a7ab', 7)
    for (let j = 0; j < 7; j++) {
      const d = 1 - s(0.13 * t + j / 7)
      const a = t + j * 2
      local(410 * cos(a) * d, 205 * sin(a) * d, a, d * 3, () =>
        sprite(j % 2 ? ship : receipt, -7, -6, 1),
      )
    }
  })
  r(0, 0, W, 64, '#100825')
  txt('RENT II     /     SKYLIGHT', 30, 32, 30, '#f7c73c', 'left', mono)
  txt('SHIPS  ' + max(0, 8 - floor(t / 1.7)), 918, 32, 30, '#6eebdc', 'right', mono)
}
function spot(ad) {
  const paper = '#fff5d9',
    green = '#073f37',
    coral = '#e15b3e'
  if (ad === 1) {
    r(0, 0, W, H, paper)
    for (let j = 0; j < 6; j++)
      local(250, 385 - j * 48, 0, [1, smooth((t - j * 0.92) * 3)], () => {
        r(-130, -50, 260, 50, green)
        for (let i = 0; i < 5; i++) r(-106 + i * 47, -38, 23, 29, i % 2 === j % 2 ? gold : paper)
        r(-130, -3, 260, 3, paper)
      })
    const roof = 345 - 48 * min(5, Math.floor(t / 0.92) + smooth((t % 0.92) * 1.09))
    local(250, roof, 0, 1, () => p('M-169 0L0 -82L169 0Z', coral))
    txt('Shoreline', 460, 193, 86, green, 'left', roman, 440)
    txt('Mutual', 460, 281, 86, green, 'left', roman, 440)
    l(462, 349, 879, 349, green, 2)
    txt(t < 6 ? 'ESTABLISHED    1952' : 'ASK ABOUT NIGHT COVER', 464, 380, 20, green, 'left')
  } else if (ad === 2) {
    r(0, 0, W, H, '#85dce4')
    for (let j = 0; j < 10; j++)
      e(((j * 132 + 1320 - ((t * 95) % 1320)) % 1320) - 180, 100 + 27 * sin(j * 14), 110, 27, paper)
    city(355, (t * 155) % 1428, 0.54, '#52b6bc', '#96ece2')
    r(0, 355, W, H, '#325052')
    for (let j = 0; j < 9; j++)
      r(((j * 148 + 1332 - ((t * 494) % 1332)) % 1332) - 140, 420, 67, 5, paper)
    local(
      -260 + 666 * smooth(t / 2) + 933 * smooth((t - 8) / 3),
      329 + 2 * sin(t * 22),
      0,
      1,
      () => {
        r(-221, -187, 399, 191, paper, 8)
        r(174, -133, 131, 135, coral, 19)
        r(221, -113, 66, 65, ink, 9)
        r(-231, -9, 552, 26, ink, 4)
        for (const x of [-174, -102, 241]) {
          e(x, 12, 34, 34, ink)
          e(x, 12, 15, 15, paper)
        }
        txt('Finch & Sons', -24, -118, 51, coral, 'center', roman, 700)
        txt('WE MOVE ANYTHING', -20, -62, 22, ink)
        local(-20, -187 - 277 * (1 - smooth((t - 3) / 2)), 0, 1, () => {
          r(-99, -68, 198, 68, coral)
          for (let j = 0; j < 4; j++) r(-79 + j * 43, -52, 25, 42, gold)
          p('M-129 -68H129L0 -121Z', ink)
        })
      },
    )
  } else if (ad === 4) {
    r(0, 0, W, H, '#ffba44')
    rays(298, 236, 21, t * 0.34, '#ffe051')
    local(277, 247, 0.14 * sin(t * 4), 2, () => gel('#bc42a2', 2, 12))
    txt('SPOON SPORTS', 512, 138, 28, ink, 'left')
    txt('TRYOUTS', 504, 218, 78, ink, 'left')
    r(511, 293, 364, 60, ink, 5)
    txt('SATURDAY    /    9 AM', 693, 325, 25)
  } else if (ad === 5) {
    r(0, 0, W, H, '#f0ecd9')
    const pool = '#175861'
    r(0, 0, 282, H, pool)
    for (let j = 0; j < 7; j++) {
      for (let x = 0; x < 280; x += 2) {
        const y = 255 + j * 31 + 8 * sin(x / 20 + t * 0.74)
        r(x, y, 2, 4, '#acdbcd')
      }
    }
    txt('RECREATION   /   SUMMER', 336, 120, 23, pool, 'left', mono)
    txt('Municipal Baths', 332, 213, 68, pool, 'left', roman, 500)
    l(335, 270, 879, 270, pool, 2)
    txt('Weekdays     6 am – 9 pm', 336, 330, 32, pool, 'left', mono)
    txt('Weekends     8 am – 6 pm', 336, 384, 32, pool, 'left', mono)
  } else {
    const tint = ad === 3 ? '#1f683b' : '#bd4b22'
    r(0, 0, W, H, ad === 3 ? '#f7ebd4' : '#e6e8ef')
    r(52, 57, 123, 111, tint)
    txt('8', 114, 115, 94, paper)
    txt(ad === 3 ? 'Municipal Baths' : 'Service suspended', 211, 100, 56, tint, 'left')
    txt(
      ad === 3 ? '11:47 PM    /    FINAL DEPARTURE' : 'NIGHT SERVICE    /    BOTH DIRECTIONS',
      214,
      153,
      21,
      ink,
      'left',
    )
    const y = 328
    l(78, y, 883, y, tint, 16)
    for (let j = 0; j < 6; j++) {
      const x = 77 + j * 161
      e(x, y, 16, 16, paper, ink, 5)
      txt(['Triport', 'Market', 'Hotel', 'Aster Row', 'Pier', 'Baths'][j], x, y + 57, 24, ink)
    }
    for (const d of [-1, 1])
      local(480 + d * (420 - 817 * smooth(t / 9)), 246, 0, [d, 1], () => {
        r(-67, -33, 135, 58, tint, 7)
        for (let j = 0; j < 5; j++) r(-57 + j * 24, -25, 18, 26, paper, 3)
        for (const x of [-39, 39]) e(x, 24, 13, 13, ink)
      })
  }
}
