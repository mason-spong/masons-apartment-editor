// A single security camera head shared by the tape deck, Channel 10 and the
// two virtual machines. This renders the actual other side, never a webcam.
import * as T from 'three'
import { renderer, state } from './view.js'
import { district, prepare } from './districts.js'
import { discover, interference } from './signal.js'
import { RadioTower } from 'lucide'
let cam,
  rt,
  image,
  raw,
  last = -10,
  id
const W = 576,
  H = 324
function capture(index, t, angle) {
  const s = performance.now() * 0.001
  if ((id === index && s - last < 0.135) || state.beyond) return
  const world = district(0)
  if (!world) {
    prepare(0)
    return
  }
  id = index
  if (!rt) {
    cam = new T.PerspectiveCamera(72, W / H, 1, 3500)
    rt = new T.WebGLRenderTarget(W, H, { samples: 0 })
    rt.texture.colorSpace = T.SRGBColorSpace
    raw = new Uint8Array(W * H * 4)
    const c = document.createElement('canvas')
    c.width = W
    c.height = H
    image = c.getContext('2d')
  }
  const [x, y, z, u, v, w] = [
    [-764, 87, 152, -744, 50, -47],
    [-653, 90, -36, -516, 52, -295],
    [-180, 88, -1445, 40, 53, -1476],
    [0, 105, -1837, 0, 52, -2222],
    [1384, 97, -3460, 1317, 41, -3462],
    [0, 132, -4920, 3, 90, -5400],
  ][index]
  cam.position.set(x, y, z)
  cam.lookAt(u, v, w)
  cam.rotateY(angle + Math.sin(t * 0.37) * 0.135)
  cam.rotateZ(0.015)
  cam.updateMatrixWorld()
  world.preview(cam)
  last = s
  const old = renderer.getRenderTarget(),
    dirty = renderer.shadowMap.needsUpdate
  try {
    renderer.shadowMap.needsUpdate = false
    renderer.setRenderTarget(rt)
    renderer.render(world.scene, cam)
    renderer.readRenderTargetPixels(rt, 0, 0, W, H, raw)
    image.putImageData(new ImageData(new Uint8ClampedArray(raw.buffer), W, H), 0, 0)
  } finally {
    renderer.setRenderTarget(old)
    renderer.shadowMap.needsUpdate = dirty
  }
}
const names = ['ALTERATIONS', 'CORRIDOR B', 'GUEST FLOOR', 'FILTER ROOM', 'BANQUET', 'STORAGE']
export function feed(g, index, t, angle = 0) {
  capture(index, t, angle)
  if (!image) return
  const w = g.canvas.width,
    h = g.canvas.height
  g.save()
  g.translate(0, h)
  g.scale(w / 960, -h / 540)
  g.filter = 'saturate(.38) brightness(.88) contrast(1.23)'
  g.drawImage(image.canvas, 0, 0, 960, 540)
  g.filter = 'none'
  if (Math.cos(t * 1.9) > 0.94) {
    const y = Math.floor(t * 42) % H
    g.drawImage(image.canvas, 0, y, W, 14, 12, (540 * y) / H, 960, 24)
  }
  g.translate(0, 540)
  g.scale(1, -1)
  const vignette = g.createRadialGradient(480, 270, 110, 480, 270, 563)
  vignette.addColorStop(0, '#48685410')
  vignette.addColorStop(1, '#001a16b0')
  g.fillStyle = vignette
  g.fillRect(0, 0, 960, 540)
  g.fillStyle = '#00191338'
  for (let i = 0; i < 540; i += 4) g.fillRect(0, i, 960, 1.4)
  g.fillStyle = '#d6f8e249'
  for (let j = 0; j < 255; j++)
    g.fillRect(Math.random() * 960, Math.random() * 540, Math.random() * 5, 1.2)
  g.shadowBlur = 5
  g.shadowColor = '#111'
  g.fillStyle = t % 1 < 0.75 ? '#fe694d' : '#6d2d23'
  g.beginPath()
  g.arc(49, 48, 10, 0, 7)
  g.fill()
  g.textAlign = 'left'
  g.font = '600 24px monospace'
  g.fillStyle = '#f8f9ef'
  g.fillText('CAM 0' + (index + 3) + '   /   ' + names[index], 74, 57)
  const minute = Math.floor(state.minute)
  const two = (n) => String(n).padStart(2, '0')
  g.fillText(two(Math.floor(minute / 60)) + ':' + two(minute % 60), 818, 57)
  g.restore()
}
// The building channel shares the desk monitor's camera selector.
// Ordinary programs never cut to the recorder.
export function cable(g, ch, elapsed) {
  if (ch !== 9) return
  discover('tuned')
  const count = Math.max(2, interference() + 1)
  feed(g, Math.floor(elapsed / 16) % count, elapsed)
}
export function relayApp(mac, reflected) {
  return {
    title: 'Switchboard',
    icon: RadioTower,
    color: '#24665d',
    mount(el, { launch, sound, read }) {
      let index = 0,
        pan = 0,
        locked = interference() === 0 && !read('tape', false) && !read('pear-mounted', false)
      el.innerHTML =
        '<style>.relay{display:grid;grid-template-columns:1fr minmax(120px,27%);background:#10191a;height:100%;color:#e2f1e7;overflow:auto;font:12px monospace}.relay .reel{display:flex;flex-direction:column;align-items:center;justify-content:center;min-width:0}.relay canvas{width:100%;max-height:calc(100% - 38px);aspect-ratio:16/9;background:#101415;object-fit:contain;touch-action:none;cursor:ew-resize}.relay button{color:#d8efe4;min-height:34px}.relay button:hover,.relay button.on{background:#37504d}.relay .log{background:#22302f;padding:12px;line-height:1.45;overflow:auto}.relay b{color:#f9c07c}.relay .log p{font:15px/1.38 Georgia,serif}.relay .log button{display:block;width:100%;text-align:left}.relay .keys{display:flex;gap:3px}.relay .keys button{flex:1;padding:6px 10px}.relay .log small{display:block;margin:12px 0;color:#aec9bf;letter-spacing:.1em}@container(max-width:480px){.relay{display:block}.relay .log{min-height:140px}.relay button{min-height:40px}}</style><div class="relay"><div class="reel"><canvas width="736" height="414"></canvas><div class="keys"></div></div><div class="log"></div></div>'
      const g = el.querySelector('canvas').getContext('2d'),
        log = el.querySelector('.log'),
        keys = el.querySelector('.keys')
      const button = (parent, label, fn) => {
        const b = document.createElement('button')
        b.textContent = label
        b.onclick = () => {
          sound.cue('switch')
          fn(b)
        }
        parent.append(b)
        return b
      }
      function draw() {
        if (!el.isConnected || !el.offsetWidth || locked) return
        feed(g, index, performance.now() * 0.001, pan)
      }
      function menu() {
        keys.replaceChildren()
        const level = interference()
        log.innerHTML =
          '<b>CAMERA SELECT</b><small>' +
          (locked ? 'SIGNAL LOST' : 'LIVE • DRAG TO PAN') +
          '</small>'
        if (locked) {
          log.innerHTML += '<p>No input. Select channel 10 on the television to connect.</p>'
          log.innerHTML += '<p>Service access via ' + (mac ? 'Echo' : 'SiteSeer') + '.</p>'
          const next = mac ? 'Echo' : 'Outbox'
          button(log, next + ' ↗', () => launch(next))
          g.fillStyle = '#1f3030'
          g.fillRect(0, 0, 736, 414)
          g.strokeStyle = '#7be6c3'
          for (let i = 0; i < 14; i++) {
            g.beginPath()
            for (let x = 0; x < 736; x++)
              g.lineTo(
                x,
                207 + Math.sin(i * 0.23 + x * 0.072) * Math.exp(-(((x - 368) / 140) ** 2)) * 111,
              )
            g.stroke()
          }
          return
        }
        for (let j = 0; j < 6; j++) {
          const available = j <= Math.max(1, level)
          const b = button(keys, '0' + (j + 3), () => {
            if (!available) return
            index = j
            pan = 0
            menu()
            draw()
          })
          b.title = available ? names[j] : 'No carrier'
          b.disabled = !available
          b.style.opacity = available ? 1 : 0.28
          b.className = j === index ? 'on' : ''
        }
        log.innerHTML += '<p>CAM 0' + (index + 3) + '<br>' + names[index] + '</p>'
        draw()
      }
      g.canvas.onpointerdown = (e) => {
        g.canvas.setPointerCapture(e.pointerId)
      }
      g.canvas.onpointermove = (e) => {
        if (g.canvas.hasPointerCapture(e.pointerId))
          pan = T.MathUtils.clamp(pan + e.movementX * (reflected ? -0.008 : 0.008), -1.19, 1.19)
      }
      menu()
      const poll = setInterval(() => {
        if (locked && interference()) {
          locked = false
          menu()
        }
        draw()
      }, 160)
      return () => clearInterval(poll)
    },
  }
}
