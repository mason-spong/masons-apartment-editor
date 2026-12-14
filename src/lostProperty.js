import * as T from 'three'

// Brass catches a narrow ceiling strip, even in the baked rooms with no
// environment map. Worn-through plating shows green pits after the wash.
function brassFinish(aged) {
  const tex = (draw) => {
    const cv = document.createElement('canvas')
    cv.width = cv.height = 256
    const g = cv.getContext('2d')
    if (g.createLinearGradient && g.beginPath && g.save) draw(g)
    const map = new T.CanvasTexture(cv)
    map.colorSpace = T.SRGBColorSpace
    map.wrapS = map.wrapT = T.RepeatWrapping
    return map
  }
  const matcap = tex((g) => {
    const strip = g.createLinearGradient(48, 0, 208, 256)
    for (const [offset, color] of [
      [0, '#53371b'],
      [0.23, '#fff4c9'],
      [0.26, '#d2a754'],
      [0.43, '#855126'],
      [0.51, '#ffe192'],
      [0.59, '#c38339'],
      [0.64, '#452809'],
      [0.8, '#f6c76a'],
      [1, '#71451c'],
    ])
      strip.addColorStop(offset, color)
    g.fillStyle = strip
    g.fillRect(0, 0, 256, 256)
    g.fillStyle = '#fffde6'
    g.fillRect(26, 37, 184, 16)
    g.fillRect(36, 58, 164, 4)
  })
  const map = tex((g) => {
    g.fillStyle = '#ebdac1'
    g.fillRect(0, 0, 256, 256)
    let seed = 383
    const rand = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296
    for (let i = 0; i < 4800; i++) {
      const x = rand() * 256,
        y = rand() * 256,
        r = rand()
      g.fillStyle = aged && r < 0.11 ? '#17a59fbb' : r < 0.6 ? '#2a231847' : '#fffdea8a'
      g.fillRect(x, y, r < 0.11 ? 10 : rand() * 5, r < 0.11 ? 9 : rand() * 3)
    }
    g.fillStyle = '#47321c87'
    for (let i = 0; i < 90; i++) g.fillRect(0, rand() * 256, rand() * 139, 0.6)
    g.font = 'bold 38px monospace'
    g.fillText('31-B', 81, 161)
  })
  map.offset.set(0.5, 0.5)
  map.repeat.set(0.8, 0.8)
  return new T.MeshMatcapMaterial({ matcap, map, color: aged ? 0x9cd6cb : 0xffffff })
}

// The same house key hangs by its thread at the exchange, in the laundry,
// and finally inside the apartment. Local +Z is out of the wall.
export function keyOnHook(parent, x, y, z, aged = false) {
  const hook = new T.Group()
  hook.position.set(x, y, z)
  hook.userData.transient = true
  const brass = brassFinish(aged)
  const thread = new T.MeshStandardMaterial({
    color: 0xb42924,
    emissive: 0x761911,
    roughness: 0.95,
  })
  function part(geometry, mat, x, y, z) {
    const m = new T.Mesh(geometry, mat)
    m.position.set(x, y, z)
    m.userData.transient = true
    hook.add(m)
    return m
  }
  part(new T.CylinderGeometry(0.09, 0.09, 0.43, 12), brass, 0, 0, 0.215).rotation.x = Math.PI / 2
  part(new T.SphereGeometry(0.15, 16, 12), brass, 0, 0, 0.43)
  part(new T.TorusGeometry(0.29, 0.044, 7, 28), brass, 0, 0, 0.065)
  for (const sign of [-1, 1]) {
    const path = new T.CatmullRomCurve3([
      new T.Vector3(0, 0.1, 0.28),
      new T.Vector3(sign * 0.29, -0.17, 0.24),
      new T.Vector3(sign * 0.12, -1.31, 0.16),
      new T.Vector3(0, -1.68, 0.07),
    ])
    part(new T.TubeGeometry(path, 12, 0.052, 6, false), thread, 0, 0, 0)
  }
  const bow = new T.Shape()
  bow.absarc(0, 0, 0.54, 0, Math.PI * 2)
  const hole = new T.Path()
  hole.absarc(0, 0.25, 0.16, 0, Math.PI * 2, true)
  bow.holes.push(hole)
  part(
    new T.ExtrudeGeometry(bow, {
      depth: 0.09,
      bevelThickness: 0.016,
      bevelSize: 0.016,
      bevelSegments: 2,
    }),
    brass,
    0,
    -1.96,
    0.037,
  )
  part(new T.TorusGeometry(0.477, 0.039, 8, 40), brass, 0, -1.96, 0.13)
  part(new T.TorusGeometry(0.161, 0.022, 8, 28), brass, 0, -1.71, 0.14)
  const bit = new T.Shape()
  bit.moveTo(-0.145, 0)
  for (const [u, v] of [
    [0.14, 0],
    [0.14, -0.26],
    [0.05, -0.39],
    [0.14, -0.5],
    [0.14, -0.63],
    [0.01, -0.78],
    [0.14, -0.91],
    [0.04, -1.01],
    [0.14, -1.13],
    [0.03, -1.31],
    [-0.145, -1.22],
  ])
    bit.lineTo(u, v)
  part(
    new T.ExtrudeGeometry(bit, {
      depth: 0.085,
      bevelThickness: 0.014,
      bevelSize: 0.012,
      bevelSegments: 1,
    }),
    brass,
    0,
    -2.4,
    0.038,
  )
  part(new T.BoxGeometry(0.043, 1.18, 0.023), brass, -0.061, -3, 0.14)
  parent.add(hook)
  return hook
}

// A chain of custody, told by four different people.
function documentFace(g, ix, h) {
  const rust = '#983725',
    blue = '#294567',
    ink = '#40342d'
  const line = (x, y, w, h = 2, c = '#443c3080') => {
    g.fillStyle = c
    g.fillRect(x, y, w, h)
  }
  const oval = (x, y, w, r, angle, c, width = 3) => {
    g.strokeStyle = c
    g.lineWidth = width
    g.beginPath()
    g.ellipse(x, y, w, r, angle, 0, Math.PI * 2)
    g.stroke()
  }
  const type = (text, x, y, font = '24px monospace', color = ink, w = 510) => {
    g.fillStyle = color
    g.font = font
    g.fillText(text, x, y, w)
  }
  const pen = (text, x, y, size = 48, rotation = -0.04, color = blue, w = 466) => {
    g.save()
    g.translate(x, y)
    g.rotate(rotation)
    type(text, 0, 0, '600 ' + size + 'px Caveat,cursive', color, w)
    g.restore()
  }
  line(0, 0, 576, h, ['#ebddc0', '#c0d9d7', '#f6e1c7', '#dec79e'][ix])
  // Node geometry tests supply a minimal canvas.
  if (!g.beginPath || !g.save) return
  if (ix === 0) {
    type('PERSONAL EFFECTS', 32, 69, 'bold 35px monospace')
    line(30, 89, 515, 3, ink)
    type('Room   Item                   Ref', 32, 133)
    for (let r = 0; r < 9; r++) line(30, 150 + r * 55, 515, 1.4)
    for (const x of [28, 99, 434, 545]) line(x, 150, 1.5, 440)
    ;[
      'Scarf',
      'Blue case',
      'Glasses',
      'Umbrella',
      'Key, brass',
      'Doorstop',
      'Shoes',
      'Egg timer',
    ].forEach((v, i) => {
      type(i === 4 ? '07' : String(11 + i), 44, 188 + i * 55)
      type(v, 114, 188 + i * 55)
      pen(i === 4 ? '31-B' : i % 3 ? '✓' : '—', 453, 188 + i * 55, 35, -0.04, blue, 80)
    })
    pen('Friday pickup', 47, 650)
    pen('before 5 pm', 64, 710)
    for (let j = 0; j < 5; j++) oval(482, 654, 85 + j, 82 + j * 0.97, 0.3, '#7c49141a', 1.5)
  } else if (ix === 1) {
    line(402, 0, 2, h, blue)
    for (let i = 0; i < h; i += 13) line(417, i, 2, 6, blue)
    type('JUNE’S  •  LAUNDRY', 30, 61, 'bold 31px Georgia', blue, 347)
    line(30, 77, 341, 3, blue)
    type('DRUM 06    /    LOST', 30, 113, '23px monospace', blue)
    pen('brass key', 40, 175, 56)
    pen('check pockets', 37, 227, 41)
    pen('hold at desk', 76, 313, 54, -0.085, rust, 303)
    type('31-B', 431, 108, 'bold 44px monospace', rust)
    type('CLAIM', 445, 144, '24px monospace', blue)
    for (let i = 0; i < 28; i++) line(439 + i * 4, 211, 1 + ((i * 31) % 3), 48, blue)
    oval(269, 163, 24, 32, 0.3, '#80673533', 8)
  } else if (ix === 2) {
    for (const d of [14, 22]) {
      g.strokeStyle = rust
      g.lineWidth = d === 14 ? 4 : 1
      g.strokeRect(d, d, 576 - 2 * d, h - 2 * d)
    }
    for (const [x, y, a, c] of [
      [80, 130, -0.3, rust],
      [140, 95, 0.21, blue],
      [146, 179, 0.36, rust],
    ]) {
      oval(x, y, 31, 45, a, c, 4)
      g.beginPath()
      g.moveTo(x - 41 * Math.sin(a), y + 42)
      g.quadraticCurveTo(x + 20, y + 140, 131, 332)
      g.lineWidth = 2
      g.stroke()
    }
    type('Room hire', 202, 135, 'italic bold 64px Georgia', rust, 323)
    pen('12 chairs, 2 tables', 197, 220, 46, -0.04, blue, 341)
    pen('Sat. 2–4 pm', 186, 299, 46)
  } else {
    type('DELIVERY   /   31-B', 44, 84, 'bold 41px monospace', rust)
    type('S T O R A G E', 44, 131)
    for (let i = 0; i < 32; i++) {
      line(34 + i * 16, 166, 9)
      line(34 + i * 16, 744, 9)
    }
    for (let j = 0; j < 5; j++) line(45, 258 + j * 93, 481)
    type('Article', 47, 222)
    pen('Key, brass', 170, 244, 56)
    pen('red thread', 195, 336)
    type('Leave', 47, 408)
    pen('at front desk', 170, 429, 60)
    g.save()
    g.translate(123, 587)
    g.rotate(-0.161)
    g.strokeStyle = rust
    g.lineWidth = 6
    g.strokeRect(-10, -66, 412, 85)
    type('RETURNED', 4, 0, 'bold 80px monospace', rust, 391)
    g.restore()
    type('RETAIN CARBON COPY', 96, 806, '34px monospace')
  }
  const patina = g.createLinearGradient(0, 0, 530, h)
  patina.addColorStop(0, '#66381428')
  patina.addColorStop(0.55, '#fff7cc09')
  patina.addColorStop(1, '#67380733')
  line(0, 0, 576, h, patina)
  for (let j = 0; j < 3; j++) {
    g.save()
    g.translate(j === 2 ? 293 : 0, j === 2 ? 0 : h * (j === 0 ? 0.33 : 0.67))
    g.rotate(j === 2 ? 1.581 : 0.009 * (j ? 1 : -1))
    const fold = g.createLinearGradient(0, -13, 0, 19)
    for (const [k, c] of [
      [0, '#321c0800'],
      [0.37, '#27160626'],
      [0.43, '#fffaf29a'],
      [1, '#f0e4d600'],
    ])
      fold.addColorStop(k, c)
    line(-20, -13, h + 600, 32, fold)
    g.restore()
  }
  for (let i = 0; i < 290; i++) {
    const t = i * 1.713
    line(576 - (1 + Math.sin(t)) * 14, i % h, 27, 0.5 + (i % 4), '#95491409')
    line(0, i % h, Math.cos(t) * 7 + 15, 0.8 + (i % 3), '#7b390b11')
  }
  for (let i = 0; i < 7900; i++)
    line((i * 199.73) % 576, (i * i * 7.231) % h, 1 + (i % 3), 1.4, '#46261c27')
}
export function ledger(api, x, y, z, ix) {
  const cv = document.createElement('canvas')
  cv.width = 576
  cv.height = [744, 350, 377, 872][ix]
  const g = cv.getContext('2d')
  const width = [12, 10.5, 10, 8][ix],
    height = (width * cv.height) / cv.width
  documentFace(g, ix, cv.height)
  const map = new T.CanvasTexture(cv)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  const paper = new T.Mesh(
    new T.PlaneGeometry(width, height),
    new T.MeshBasicMaterial({
      map,
      color: 0xcac0a6,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  )
  paper.position.set(x, y, z + 0.034)
  paper.rotation.z = [0.02, -0.032, 0.056, -0.008][ix]
  api.group.add(paper)
  for (const u of ix === 0 ? [-5, 5] : [0])
    api.ball(
      x + u,
      y + height * 0.43,
      z + 0.095,
      0.24,
      0.24,
      0.22,
      ix === 2 ? 0x942514 : 0xa27948,
      6,
    )
  if (ix < 2) {
    const key = keyOnHook(api.group, x + 8, y + 4, z, ix === 1)
    key.scale.setScalar(1.54)
    key.rotation.z = ix ? 0.081 : -0.072
    const shade = new T.MeshBasicMaterial({
      transparent: true,
      opacity: 0.57,
      color: 0x201409,
      depthWrite: false,
    })
    for (const [a, b, c] of [
      [-2, 0.62, 0.62],
      [-3, 0.18, 0.72],
    ]) {
      const contact = new T.Mesh(new T.CircleGeometry(1, 20), shade)
      contact.position.set(0.103, a - 0.14, 0.017)
      contact.scale.set(b, c, 1)
      key.add(contact)
    }
  }
}
