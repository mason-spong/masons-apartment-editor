import * as T from 'three'
import { clockLabel } from './solar.js'

// A local raster pass at close time keeps the *same* windows on the curved
// glass. It never copies anything from the host desktop. CSS layout has already
// resolved the app's text, palettes, positions, scroll offsets and canvases.
function printScreen(screen, canvas, wallpaper, mac) {
  const c = canvas.getContext('2d')
  const bounds = screen.getBoundingClientRect()
  canvas.width = screen.offsetWidth
  canvas.height = screen.offsetHeight
  if (!bounds.width || !bounds.height) return
  const W = canvas.width,
    H = canvas.height
  const crop = wallpaper?.width
  if (crop) {
    const s = Math.max(W / crop, H / wallpaper.height)
    c.drawImage(
      wallpaper,
      (W - s * crop) / 2,
      (H - s * wallpaper.height) / 2,
      s * crop,
      s * wallpaper.height,
    )
  } else {
    const g = c.createLinearGradient(0, 0, W, H)
    g.addColorStop(0, wallpaper === 2 ? '#032244' : '#070c1d')
    g.addColorStop(1, wallpaper === 2 ? '#23b785' : '#36315d')
    c.fillStyle = g
    c.fillRect(0, 0, W, H)
  }
  const range = document.createRange()
  const transparent = 'rgba(0, 0, 0, 0)'
  let stamp
  function paint(node) {
    if (node.hidden || node.tagName === 'STYLE' || node.classList.contains('boot')) return
    const b = node.getBoundingClientRect()
    if (!b.width || !b.height) return
    const s = getComputedStyle(node)
    if (s.visibility === 'hidden') return
    const x = b.left - bounds.left,
      y = b.top - bounds.top,
      w = b.width,
      h = b.height
    c.save()
    c.globalAlpha *= Number(s.opacity)
    c.beginPath()
    c.roundRect(x, y, w, h, parseFloat(s.borderTopLeftRadius) || 0)
    let background = s.backgroundColor
    if (node.matches('i')) background = s.getPropertyValue('--tint') || background
    if (node.classList.contains('window')) {
      c.shadowBlur = 13
      c.shadowOffsetY = 7
      c.shadowColor = '#11234066'
    }
    if (background && background !== transparent) {
      c.fillStyle = background
      c.fill()
    }
    c.shadowColor = 'transparent'
    if (s.overflow !== 'visible') c.clip()
    if (node.tagName === 'CANVAS' && node.width && node.height) c.drawImage(node, x, y, w, h)
    if (node.nodeName === 'svg') {
      c.translate(x, y)
      c.scale(w / 24, h / 24)
      c.strokeStyle = s.color
      c.lineWidth = 2
      c.lineCap = 'round'
      c.lineJoin = 'round'
      for (const p of node.querySelectorAll('path')) c.stroke(new Path2D(p.getAttribute('d')))
      c.restore()
      return
    }
    c.fillStyle = s.color
    c.font = s.fontWeight + ' ' + s.fontSize + ' ' + s.fontFamily
    c.textBaseline = 'middle'
    if (node.matches('input:not([type=range]),textarea')) {
      const line = parseFloat(s.lineHeight) || 16
      node.value
        .split('\n')
        .slice(0, 32)
        .forEach((v, i) => c.fillText(v, x + 4, y + line * (i + 0.5), Math.max(1, w - 8)))
    }
    // Retain a small clean patch so a running desktop can update the clock
    // on the glass without rebuilding the whole window hierarchy.
    if (node.tagName === 'TIME') {
      const patch = document.createElement('canvas')
      patch.width = Math.ceil(w + 3)
      patch.height = Math.ceil(h + 2)
      const left = Math.floor(x - 1), top = Math.floor(y - 1)
      patch.getContext('2d').drawImage(canvas, -left, -top)
      const { font, fillStyle } = c
      stamp = label => {
        c.save()
        c.drawImage(patch, left, top)
        Object.assign(c, { font, fillStyle, textBaseline: 'middle', textAlign: 'right' })
        c.fillText(label, x + w, y + h * .53, w)
        c.restore()
      }
    }
    for (const child of node.childNodes) {
      if (child.nodeType === 1) paint(child)
      else if (child.nodeType === 3 && child.textContent.trim()) {
        range.selectNodeContents(child)
        const rects = Array.from(range.getClientRects())
        const text = child.textContent.trim()
        const total = rects.reduce((n, b) => n + b.width, 0)
        let i = 0,
          area = 0
        for (const rect of rects) {
          area += rect.width
          const end = Math.round((area / total) * text.length)
          if (rect.width)
            c.fillText(
              text.slice(i, end),
              rect.left - bounds.left,
              rect.top - bounds.top + rect.height * 0.53,
              rect.width,
            )
          i = end
        }
      }
    }
    c.restore()
  }
  for (const el of Array.from(screen.children).sort(
    (a, b) =>
      (parseInt(getComputedStyle(a).zIndex) || 0) - (parseInt(getComputedStyle(b).zIndex) || 0),
  ))
    paint(el)
  return stamp
}

// Construct a separate forward face on each physical screen following the same
// 22-segment arc as living.display(). This survives height changes and moves.
function panel(mac, id) {
  let geometry
  if (mac && id) {
    geometry = new T.PlaneGeometry(13.56, 8.62)
    geometry.translate(0, 4.782, 0.21)
    geometry.rotateX(-0.405)
    geometry.translate(0, 0.66, -4.715)
    geometry.rotateX(0.151)
    geometry.translate(0, 5.04, 0)
    geometry.rotateY(-0.33)
    geometry.translate(17.8, 0, -3.2)
  } else {
    const s = id ? 1 : -1
    geometry = new T.PlaneGeometry(30.19, 16.34, 22, 1)
    const pos = geometry.attributes.position
    for (let i = 0; i < pos.count; i++) pos.setZ(i, 2.05 + 1.62 * (pos.getX(i) / 15.35) ** 2)
    geometry.rotateY(mac ? 0.17 : -s * 0.28)
    geometry.translate(mac ? -8.5 : s * 15.84, 12.5 + (mac ? 0 : 2.185), mac ? -6.5 : -6.6)
  }
  const canvas = document.createElement('canvas')
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  const display = new T.Mesh(geometry, new T.MeshBasicMaterial({ map, toneMapped: false }))
  display.name = 'Desktop image'
  display.material.name = 'screen'
  display.material.color.setScalar(0.91)
  display.visible = false
  display.userData.soft = display.userData.transient = true
  return display
}
export function monitorPair(mac, gear) {
  const pair = [panel(mac, 0), panel(mac, 1)]
  gear.add(...pair)
  let idle = 0,
    last = -1,
    minute,
    ready = false
  function visible(on) {
    for (const face of pair) face.visible = ready && on
  }
  function capture(ui, time) {
    minute = Math.floor(time)
    ui.layoutSnapshot()
    pair.forEach((face, i) => {
      face.stamp = printScreen(ui.screens[i], face.material.map.image, ui.wall(), mac)
      face.material.map.needsUpdate = true
    })
    ready = true
    idle = performance.now()
    last = -1
  }
  function refresh(now, time) {
    const elapsed = (now - idle) / 1000
    if (!ready) return false
    const k = elapsed < 120 ? -1 : Math.floor(elapsed * 2)
    if (k === last && minute === Math.floor(time)) return false
    last = k
    minute = Math.floor(time)
    const date = clockLabel(minute)
    if (k < 0) {
      for (const face of pair) {
        face.stamp?.(date)
        face.material.map.needsUpdate = true
      }
      return true
    }
    pair.forEach((face, i) => {
      const c = face.material.map.image.getContext('2d')
      const { width: w, height: h } = c.canvas
      c.fillStyle = '#070d19'
      c.fillRect(0, 0, w, h)
      c.fillStyle = mac ? '#f3bb9c' : '#b4dfff'
      c.textAlign = 'center'
      c.font = '500 49px sans-serif'
      c.fillText(
        date,
        w * (0.5 + 0.22 * Math.sin(k * 0.014 + 3 * i)),
        h * (0.5 + 0.25 * Math.cos(k * 0.029 + 4 * i)),
      )
      face.material.map.needsUpdate = true
    })
    return true
  }
  return {
    visible,
    capture,
    refresh,
    preview(show) {
      const old = pair[0].visible
      visible(show)
      return () => visible(old)
    },
    destroy() {
      for (const face of pair) {
        face.removeFromParent()
        face.geometry.dispose()
        face.material.map.dispose()
        face.material.dispose()
      }
    },
  }
}
