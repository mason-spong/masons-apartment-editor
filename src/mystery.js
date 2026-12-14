import * as T from 'three'
import { items, actions } from './kit.js'
import { state } from './view.js'
import { undertone } from './visitor.js'
import { crossing } from './crossing.js'
import { keyOnHook } from './lostProperty.js'
import { discover, found } from './signal.js'

const scraps = [
  [
    'SHOPPING LIST',
    'milk, thread,\n2 lightbulbs,\nmeasuring tape',
    'Warm white, same as the lamp.',
  ],
  ['LAUNDRY', 'spare key\non red thread', 'Check the pockets before washing.'],
  ['SEWING ROOM', 'check width\nby mirror', '148″ to the glass. 151″ from the other side.'],
]
function paper(index, parent, x, y, z, angle) {
  if (!parent) return
  const [title, text] = scraps[index]
  const c = document.createElement('canvas')
  c.width = c.height = 384
  const g = c.getContext('2d')
  const fill = g.createLinearGradient(0, 0, 0, 384)
  fill.addColorStop(0, '#ecd176')
  fill.addColorStop(0.18, '#ffed9a')
  fill.addColorStop(1, '#fff2a8')
  g.fillStyle = fill
  g.fillRect(0, 0, 384, 384)
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  function write() {
    g.fillStyle = fill
    g.fillRect(0, 0, 384, 384)
    g.fillStyle = ['#27335b', '#254968', '#4e332c'][index]
    g.font = '600 55px Caveat, cursive'
    text.split('\n').forEach((line, i) => {
      g.save()
      g.translate(28 + i * 4, 102 + i * 75)
      g.rotate([-0.033, 0.012, -0.018][i])
      g.fillText(line, 0, 0, 320)
      g.restore()
    })
    g.strokeStyle = g.fillStyle
    g.lineWidth = 3
    g.beginPath()
    g.moveTo(52, 289)
    g.quadraticCurveTo(177, 275, 277, 280)
    g.quadraticCurveTo(147, 289, 121, 299)
    g.stroke()
    map.needsUpdate = true
  }
  write()
  document.fonts
    ?.load('600 55px Caveat')
    .then(write)
    .catch(() => {})
  const note = new T.Mesh(
    new T.PlaneGeometry(5.2, 5.2),
    new T.MeshStandardMaterial({
      map,
      roughness: 0.93,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -2,
    }),
  )
  note.position.set(x, y, z)
  note.rotation.z = angle
  note.userData.scrap = index
  note.userData.transient = true
  parent.add(note)
}
export function mystery() {
  const journey = crossing()
  const panel = actions.find(
    (a) =>
      a.root.name === 'Sliding wardrobe' &&
      a.root.userData.room === 'Sewing' &&
      a.name === 'Right panel',
  )
  const other = actions.find((a) => a.root === panel.root && a.name === 'Left panel')
  paper(0, actions.find((a) => a.name === 'Freezer door')?.o, -11, 1, 1.405, -0.075)
  paper(
    1,
    actions.find((a) => a.name === 'Linen closet' || a.root.name === 'Linen closet')?.o,
    -10,
    55,
    -0.06,
    0.094,
  )
  paper(2, other.o, 3, 55, 0.68, -0.087)
  for (const obj of items)
    obj.traverse((m) => {
      if (m.userData.scrap != null) m.visible = false
    })
  const linen = actions.find((a) => a.root.name === 'Linen closet')?.o
  const returned = linen && keyOnHook(linen, -17, 58, -0.07, true)
  if (returned) returned.visible = false
  let shown = false
  const audio = undertone()
  const read = new Set()
  return {
    hit(root, joint, pt, m) {
      const i = m.userData.scrap
      if (i != null)
        return {
          name: 'Read note',
          run({ open }) {
            const [title, lines, body] = scraps[i]
            read.add(i)
            discover('note')
            const sheet = document.createElement('div')
            sheet.className = state.reflected ? 'scrap mirrored' : 'scrap'
            sheet.innerHTML =
              '<article><small>' +
              title +
              '</small><h2>' +
              lines.replaceAll('\n', ' ') +
              '</h2><p>' +
              body +
              '</p><button>Put back</button></article>'
            const close = open(sheet)
            sheet.querySelector('button').onclick = close
            sheet.onclick = (e) => {
              if (e.target === sheet) close()
            }
            audio.pass()
          },
        }
    },
    update(dt, eye) {
      if (shown !== (state.mode === 'walk')) {
        shown = state.mode === 'walk'
        for (const obj of items)
          obj.traverse((m) => {
            if (m.userData.scrap != null) m.visible = shown
          })
      }
      journey.update(dt, eye)
      if (returned)
        returned.visible = shown && !state.reflected && !state.beyond && found('surface')
      const pos = eye.position
      const near = shown && !state.beyond && !state.session && pos.z < 100 && pos.x > 276
      audio.tick(
        near
          ? Math.max(0, 1 - Math.hypot(pos.x - 277, pos.z - 47) / 103) * 0.48 + read.size * 0.035
          : 0,
      )
      return !!state.beyond
    },
  }
}
