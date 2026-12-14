import * as T from 'three'

// Letterpress, photographs and phosphor. All the print in a district shares one
// texture. Static labels share one batch per room. CRT glass stays animated.
const size = 2048
const regions = {}
let page
function makePlate() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const g = canvas.getContext('2d')
  const dark = '#342820',
    red = '#8d3226',
    paper = '#e8d7b6'
  const rectangle = (x, y, w, h, color) => {
    g.fillStyle = color
    g.fillRect(x, y, w, h)
  }
  const ink = (str, x, y, size, color = dark, font = 'monospace', align = 'left') => {
    g.font = size + 'px ' + font
    g.fillStyle = color
    g.textAlign = align
    g.fillText(str, x, y)
  }
  function plate(name, x, y, w, h, draw) {
    regions[name] = [x + 2, y + 2, w - 4, h - 4]
    if (!g.beginPath) return
    g.save()
    g.translate(x, y)
    g.beginPath()
    g.rect(0, 0, w, h)
    g.clip()
    draw(w, h)
    g.restore()
  }
  for (let i = 0; i < 2; i++)
    plate('terminal' + i, i * 768, 0, 768, 576, (w, h) => {
      let vignette = g.createRadialGradient(374, 258, 144, 374, 258, 468)
      vignette.addColorStop(0, '#144339')
      vignette.addColorStop(0.6, '#0d3029')
      vignette.addColorStop(1, '#01100b')
      rectangle(0, 0, w, h, vignette)
      g.shadowBlur = 8
      g.shadowColor = '#5dfa9b'
      const phosphor = '#9af5aa'
      const line = (text, n) => ink(text, 43, 75 + n * 30, 27, phosphor)
      line('ASTER ROW   /   CENTRAL INDEX      T0' + (i + 1), 0)
      line('-----------------------------------------', 1)
      if (i) {
        line('HOLD FOR PICKUP', 3)
        line('TICKET       ITEM                 RACK', 5)
        line('31-A         TROUSERS               2', 7)
        line('31-B         KEY                    2', 8)
        line('31-C         JACKET                 3', 9)
        line('32-A         DRESS                  5', 10)
        line('PRINT LIST        [ RETURN ]', 14)
      } else {
        line('ALTERATIONS                     17 JUN 84', 3)
        line('BATCH  0006            ORDER  #1147-07', 4)
        line('CHEST       WAIST      SEAT       BACK', 6)
        line('  34          27        38         16', 7)
        line('STATUS     ON LOAN TO HOTEL    09.11 AM', 9)
        line('LOCATION   ------------', 10)
        line('ENTER CURRENT ROOM', 13)
        line('>', 14)
      }
      g.shadowBlur = 0
      for (let y = 0; y < h; y += 3) rectangle(0, y, w, 1, 'rgba(0,0,0,.26)')
      let reflection = g.createLinearGradient(0, 0, 110, h)
      reflection.addColorStop(0, '#b4dcda44')
      reflection.addColorStop(0.36, '#dff0f108')
      reflection.addColorStop(0.39, '#c6d1cc15')
      reflection.addColorStop(0.47, '#ffffff04')
      reflection.addColorStop(1, '#293c3109')
      rectangle(0, 0, w, h, reflection)
      // Rounded faceplate catches the suspended light at its top left,
      // with subtle attenuation under the edge of the rubber seal.
      for (let k = 0; k < 26; k++) {
        const fade = 'rgba(0,8,5,' + 0.81 * Math.exp(-k * 0.104) + ')'
        rectangle(k, 0, 1, h, fade)
        rectangle(w - 1 - k, 0, 1, h, fade)
        rectangle(0, k, w, 1, fade)
        rectangle(0, h - 1 - k, w, 1, fade)
      }
      g.fillStyle = 'rgba(191,255,227,.092)'
      g.beginPath()
      g.moveTo(38, 49)
      g.quadraticCurveTo(126, 14, 314, 20)
      g.lineTo(322, 31)
      g.quadraticCurveTo(128, 27, 38, 54)
      g.fill()
    })
  plate('clock', 1536, 0, 512, 512, () => {
    g.translate(256, 256)
    for (let i = 0; i < 60; i++) {
      if (i % 5 === 0)
        ink(
          i ? i / 5 : 12,
          172 * Math.sin((i * Math.PI) / 30),
          -172 * Math.cos((i * Math.PI) / 30) + 17,
          49,
          '#21170f',
          'Arial',
          'center',
        )
      g.save()
      g.rotate((i * Math.PI) / 30)
      rectangle(i % 5 ? -2 : -4, -234, i % 5 ? 4 : 8, i % 5 ? 9 : 23, dark)
      g.restore()
    }
    ink('S Y N C H R O N', 0, -73, 16, dark, 'Arial', 'center')
    ink('60 Hz', 0, 117, 14, red, 'Arial', 'center')
  })
  // Two hand-tinted views of the same jetty for the two sides of the hotel.
  let seed = 558
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  for (let i = 0; i < 2; i++)
    plate('aster' + i, 1024 * i, 576, 1024, 576, (w, h) => {
      let sky = g.createLinearGradient(0, 0, 0, h)
      sky.addColorStop(0, i ? '#1b3640' : '#713d3e')
      sky.addColorStop(0.61, i ? '#c8d3b5' : '#ffe3a4')
      sky.addColorStop(0.62, i ? '#789b9c' : '#e3ae77')
      sky.addColorStop(1, i ? '#162b31' : '#311b22')
      rectangle(0, 0, w, h, sky)
      let sx = i ? 318 : 613
      g.fillStyle = i ? '#edf4d7' : '#ffda8f'
      g.beginPath()
      g.arc(sx, i ? 228 : 286, 89, 0, 2 * Math.PI)
      g.fill()
      for (let j = 0; j < 5; j++) {
        let v = 0
        for (let x = 0; x < w; x++) {
          v = v * 0.98 + rand() * 2.3 - 1.16
          let height =
            v +
            44 -
            j * 7 +
            46 * Math.sin(x * 0.009 + j) * Math.cos(x * 0.004 + j * 14) +
            20 * Math.sin(x * 0.028 + j * 7)
          height += (j === 4 ? 96 : 47) * Math.pow(Math.abs(x - w / 2) / (w / 2), 1.8)
          height -= 42 * Math.exp(-Math.abs(x - sx) / 141)
          const c = i ? 'rgba(17,44,54,.36)' : 'rgba(85,25,30,.37)'
          if (height > 1) {
            rectangle(x, 354 - height, 1, height, c)
            rectangle(x, 354, 1, height * 0.37, '#18090915')
          }
        }
      }
      for (let j = 0; j < 3300; j++) {
        const x = rand() * w,
          y = rand() * 217
        rectangle(
          x,
          356 + y,
          4 + rand() * 40,
          0.6 + rand() * 1.6,
          Math.abs(x - sx) < 20 + rand() * 105 && y < 173
            ? '#fffbce9a'
            : rand() > 0.5
              ? '#30243144'
              : '#bba58144',
        )
      }
      for (const x of [171, 207, 243, 279, 315]) {
        rectangle(x, 410, 8, 41, '#201a18')
        rectangle(x, 450, 8, 24, '#201a1877')
      }
      rectangle(0, 414, 328, 8, '#201a18')
      for (let j = 0; j < 22000; j++)
        rectangle(
          rand() * w,
          rand() * h,
          rand() * 3,
          rand() * 4,
          rand() > 0.5 ? '#69412341' : '#f8c09535',
        )
    })
  for (let k = 0; k < 3; k++)
    plate('form' + k, k * 340, 1152, 340, 448, (w, h) => {
      rectangle(0, 0, w, h, [paper, '#c7d8cc', '#dfb9a7'][k])
      rectangle(24, 28, 292, 3, red)
      ink('ASTER ROW', 24, 56, 23, red, 'Georgia')
      ink('NO. 1147', 254, 54, 12, red)
      rectangle(24, 67, 292, 1, red)
      ink(['MEASUREMENT RECORD', 'TRANSIT RECEIPT', 'CLAIM CHECK'][k], 24, 101, 19)
      for (let j = 0; j < 8; j++) {
        const y = 126 + j * 27
        rectangle(24, y, 292, 1, '#997968')
        ink(
          ['GIVEN NAME', 'ADDRESS', 'RECEIVED', 'SIZE', 'SLEEVE', 'CHEST', 'WAIST', 'BALANCE'][j],
          24,
          y + 18,
          11,
        )
        rectangle(110, y, 1, 27, '#997968')
        if (j > 1) ink(['', '', '6 / 17', 'M', '24', '34', '27', '0.00'][j], 131, y + 19, 14)
      }
      rectangle(24, 342, 292, 1, red)
      ink('DEPARTMENT    06     /     A', 24, 364, 12)
      for (let j = 0; j < 56; j++) rectangle(24 + j * 3, 379, 1 + rand() * 2, 39, dark)
      g.translate(231, 337)
      g.rotate(-0.17)
      g.lineWidth = 3
      g.strokeStyle = red
      g.strokeRect(-71, -23, 142, 46)
      ink(['DUPLICATE', 'RECEIVED', 'FORWARD'][k], 0, 9, 24, red, 'monospace', 'center')
    })
  const names = [
    'A  –  D',
    'E  –  K',
    'L  –  R',
    'S  –  Z',
    '1147',
    'UNCLAIMED',
    'WARDROBE',
    'RETURNS',
    'FITTINGS',
    'FLOOR  00',
    '01 – 06',
    'JUNE 1984',
  ]
  names.forEach((text, j) =>
    plate('label' + j, 1024 + 256 * (j % 4), 1152 + 80 * Math.floor(j / 4), 256, 80, () => {
      rectangle(0, 0, 256, 80, j === 5 ? '#d69c85' : paper)
      ink(text, 128, 54, text.length > 7 ? 30 : 38, dark, 'monospace', 'center')
      rectangle(0, 66, 256, 1, '#b89d80')
    }),
  )
  for (let i = 0; i < 8; i++) {
    plate('room' + i, 1024 + (i % 4) * 256, 1392 + Math.floor(i / 4) * 104, 256, 104, () => {
      rectangle(0, 0, 256, 104, '#2d1c18')
      ink(1144 + i, 128, 78, 77, '#f8df97', 'Georgia', 'center')
      for (const x of [15, 234]) rectangle(x, 50, 7, 5, '#b19056')
    })
  }
  const keys = '1234567890-=QWERTYUIOP[]ASDFGHJKL;ZXCVBNM,./'
    .split('')
    .concat([
      'RET',
      'TAB',
      'CAPS',
      'SHIFT',
      'CTRL',
      'ALT',
      'DEL',
      'ESC',
      'FN',
      'HOME',
      'END',
      'UP',
      'DN',
      '<',
      '>',
      'INS',
    ])
  keys.forEach((text, j) =>
    plate('key' + text, (j % 16) * 64, 1600 + Math.floor(j / 16) * 64, 64, 64, () => {
      ink(
        text,
        32,
        43,
        text.length > 3 ? 17 : text.length === 3 ? 22 : text.length === 2 ? 26 : 38,
        dark,
        'Arial',
        'center',
      )
    }),
  )
  Array.from('123456789*0#').forEach((key, i) =>
    plate('tel' + key, i * 80, 1976, 80, 72, () => {
      ink(key, 40, 57, 55, '#ffeac8', 'Arial', 'center')
    }),
  )
  plate('brand', 0, 1860, 464, 112, () => {
    rectangle(0, 0, 464, 112, '#333735')
    for (let i = 0; i < 5; i++)
      rectangle(14, 15 + i * 17, 69, 10, ['#dfad4b', '#d5863c', '#ca5a3b', '#7b393a', '#2f8478'][i])
    ink('meridian', 99, 80, 69, paper, 'Arial')
    ink('38', 390, 79, 40, paper)
  })
  for (let offset = 0; offset < 2; offset++)
    plate(
      offset ? 'scaleTail' : 'scale',
      offset ? 480 : 1024,
      offset ? 1860 : 1600,
      offset ? 512 : 1024,
      104,
      () => {
        if (offset) g.scale(0.5, 1)
        rectangle(0, 0, 1024, 104, '#efda9c')
        for (let i = 0; i < 128; i++)
          rectangle(
            i * 8,
            0,
            i % 8 ? 2 : 3,
            i % 8 === 0 ? 56 : i % 4 === 0 ? 43 : i % 2 === 0 ? 34 : 22,
            dark,
          )
        for (let i = 0; i < 16; i++) ink(i + 13 + offset * 16, i * 64 + 19, 85, 29, dark)
      },
    )
  const notices = [
    ['INTAKE', 'PLEASE REMAIN IN LINE'],
    ['ASTER', 'GUEST ROOMS'],
    ['1147', 'DUPLICATES'],
    ['CLOSED', 'FOR ALTERATIONS'],
  ]
  notices.forEach(([a, b], j) =>
    plate('desk' + j, 1024 + 512 * (j % 2), 1712 + 160 * Math.floor(j / 2), 512, 160, () => {
      rectangle(0, 0, 512, 160, j % 2 ? '#692a24' : '#233b34')
      ink(a, 256, 89, 84, paper, 'Georgia', 'center')
      ink(b.split('').join(' '), 256, 131, 18, paper, 'Arial', 'center')
    }),
  )
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  page = new T.MeshBasicMaterial({
    map,
    vertexColors: true,
    alphaTest: 0.37,
    polygonOffset: true,
    polygonOffsetFactor: -0.35,
    polygonOffsetUnits: -1,
  })
}
const plates = new WeakMap()
export function press({ group, row }) {
  if (plates.has(group)) return plates.get(group)
  if (!page) makePlate()
  const vertices = [],
    indices = [],
    colors = [],
    uv = []
  const geometry = new T.BufferGeometry()
  const mesh = new T.Mesh(geometry, page)
  mesh.name = 'House stationery'
  const patch = (name, position, tint = 0xceb999, n = 1, m = 1) => {
    const [x, y, w, h] = regions[name]
    const c = new T.Color(tint)
    const base = vertices.length / 3
    for (let j = 0; j <= m; j++)
      for (let i = 0; i <= n; i++) {
        const a = i / n,
          b = j / m
        vertices.push(...position(a, b))
        colors.push(c.r, c.g, c.b)
        uv.push((x + a * w) / size, 1 - (y + b * h) / size)
        const k = base + i + j * (n + 1)
        if (i < n && j < m) indices.push(k, k + n + 1, k + 1, k + n + 1, k + n + 2, k + 1)
      }
  }
  const print = (
    name,
    x,
    y,
    z,
    w,
    h,
    yaw = 0,
    tint = row === 2 ? 0xc18c60 : 0xc9b797,
    flat = false,
  ) => {
    const s = Math.sin(yaw),
      c = Math.cos(yaw)
    patch(
      name,
      (a, b) => [
        x + (a - 0.5) * w * c + (flat ? (b - 0.5) * h * s : 0),
        y + (flat ? 0 : (0.5 - b) * h),
        z - (a - 0.5) * w * s + (flat ? (b - 0.5) * h * c : 0),
      ],
      tint,
    )
  }
  function bind() {
    if (!indices.length) return
    geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
    geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geometry.setIndex(indices)
    geometry.computeBoundingSphere()
    group.add(mesh)
  }
  function atlas(name) {
    const [x, y, w, h] = regions[name]
    return {
      map: page.map,
      region: new T.Vector4(x / size, 1 - (y + h) / size, w / size, h / size),
    }
  }
  const art = { print, patch, bind, atlas }
  plates.set(group, art)
  return art
}
