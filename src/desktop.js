import { clockLabel } from './solar.js'
import { relayApp } from './relay.js'
import { discover, interference } from './signal.js'
import style from './desktop.css?inline'
import { pearApps } from './pear.js'
import { panesApps } from './panes.js'
import { aircheck } from './desktopArchive.js'
import {
  Monitor,
  Laptop,
  PanelsTopLeft,
  ArrowRightLeft,
  Power,
  LogOut,
  Search,
  Wifi,
  BatteryFull,
  FolderOpen,
  Settings2,
  X,
  Maximize2,
  Minus,
  PanelTop,
  LayoutGrid,
  FileText,
  Plus,
  Trash2,
} from 'lucide'

const svg = (icon) =>
  '<svg width="20" height="20" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" viewBox="0 0 24 24">' +
  icon
    .map(
      ([tag, attrs]) =>
        '<' +
        tag +
        ' ' +
        Object.entries(attrs)
          .map(([k, v]) => k + '="' + v + '"')
          .join(' ') +
        '/>',
    )
    .join('') +
  '</svg>'
const btn = (label, icon, attr = '') =>
  '<button title="' + label + '" aria-label="' + label + '" ' + attr + '>' + svg(icon) + '</button>'
function readStored(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem('aster.' + key)) ?? fallback
  } catch {
    return fallback
  }
}
function saveStored(key, value, scope) {
  if (['pear-mounted', 'tape'].includes(key) && value) discover('transmitter')
  if (['pear-solved-5', 'outbox'].includes(key)) discover('trace')
  try {
    localStorage.setItem('aster.' + scope + key, JSON.stringify(value))
  } catch {}
}
// Earlier file browsers saved their examples on first open. Match the
// complete [title, text] pair, preserving edits, deletions and new files.
function starterId(note) {
  let h = 2166136261
  for (const c of JSON.stringify(note)) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  return h >>> 0
}
function library(mac) {
  return {
    title: mac ? 'Seek' : 'Cabinet',
    icon: FolderOpen,
    color: mac ? '#1675ea' : '#e69712',
    mount(el, { launch, apps, read, save }) {
      const key = mac ? 'pear-files' : 'panes-files'
      const defaults = mac
        ? [
            [
              'Curtains',
              'Living room\nTwo panels. Allow 3″ for the hem.\n\nSewing room\nHang the rod after painting. Save the offcuts for ties.',
            ],
            [
              'Read me',
              'Welcome to Pear OS. Double-click a window title to fill the screen. The double arrow sends it to the other display. You can keep your own notes here.',
            ],
          ]
        : [
            [
              'Work order 1147',
              'Sliding wardrobe · Sewing room\nClean the track under the mirrored panel. Check the bottom guide.\n\nStatus   OPEN',
            ],
            ['Packing list', 'Spare bobbins\nTape measure\nFabric scissors\nWhite cotton'],
          ]
      const initialIds = mac ? [4085692688, 1653768428] : [4158357094, 49178966]
      const data = read(key, defaults).map((note) => {
        const id = starterId(note)
        if (initialIds.includes(id)) return defaults[0]
        if (!mac && id === 3231808617) return defaults[1]
        return note
      })
      el.innerHTML =
        '<div class="library"><div class="files"></div><div class="writing"><div><input maxlength="38" aria-label="Filename">' +
        btn('Delete note', Trash2) +
        '</div><textarea spellcheck="false" aria-label="Note"></textarea></div></div>'
      const files = el.querySelector('.files'),
        title = el.querySelector('input'),
        text = el.querySelector('textarea')
      let index = 0
      function list() {
        files.innerHTML = '<button>' + svg(Plus) + ' New</button>'
        files.firstChild.onclick = () => {
          data.unshift(['Untitled', ''])
          index = 0
          show()
          title.select()
        }
        data.forEach(([name], i) => {
          const entry = document.createElement('button')
          entry.innerHTML = svg(FileText)
          entry.append(document.createTextNode(name || 'Untitled'))
          entry.className = i === index ? 'selected' : ''
          entry.onclick = () => {
            index = i
            show()
          }
          files.append(entry)
        })
      }
      function show() {
        if (!data.length) data.push(['Untitled', ''])
        title.value = data[index][0]
        text.value = data[index][1]
        list()
        save(key, data)
      }
      title.oninput = text.oninput = () => {
        data[index] = [title.value, text.value]
        save(key, data)
        list()
      }
      el.querySelector('.writing button').onclick = () => {
        data.splice(index, 1)
        index = 0
        show()
      }
      show()
    },
  }
}
function wallpaper(mac) {
  // Pacific dusk and folded glass. Render once at monitor resolution.
  const c = document.createElement('canvas')
  c.width = 1600
  c.height = 900
  const g = c.getContext('2d')
  function blend(x, y, u, v, colors) {
    const grad = g.createLinearGradient(x, y, u, v)
    colors.forEach((color, i) => grad.addColorStop(i / (colors.length - 1), color))
    return grad
  }
  g.fillStyle = blend(
    0,
    0,
    0,
    900,
    mac
      ? ['#473d96', '#ba6796', '#ffaf79', '#ffd79a', '#e29576']
      : ['#14319c', '#76ceff', '#d4f6ff'],
  )
  g.fillRect(0, 0, 1600, 900)
  if (mac) {
    g.fillStyle = '#fff2ce'
    g.beginPath()
    g.arc(1065, 482, 95, 0, 7)
    g.fill()
    for (let k = 0; k < 8; k++) {
      g.beginPath()
      g.moveTo(-10, 940)
      for (let x = 0; x <= 1600; x += 2) {
        const y =
          492 +
          k * 55 -
          (k % 2 ? x : 1600 - x) * 0.113 +
          Math.sin(k * 17 + x * 0.005) * 46 +
          Math.sin(k + x * 0.017) * 9 +
          Math.sin(x * 0.071 + k) * 3 +
          Math.sin(x * 0.16) * 1.6
        g.lineTo(x, y)
      }
      g.lineTo(1600, 920)
      g.fillStyle = blend(320, 350 + k * 55, 1150, 500 + k * 55, [
        'hsl(' + (330 - k * 12) + ' 51% ' + (45 - k * 5) + '%)',
        'hsl(' + (318 - k * 11) + ' 51% ' + (67 - k * 7) + '%)',
      ])
      g.fill()
    }
  } else {
    for (let i = 0; i < 28; i++) {
      g.save()
      g.translate(820, 475)
      g.rotate(i * 0.22)
      const r = 482 - i * 10
      g.beginPath()
      g.moveTo(0, -r)
      g.bezierCurveTo(r, -r * 1.32, r * 1.36, -r * 0.05, 50, 45)
      g.bezierCurveTo(-r * 0.2, 80, -r * 0.6, -r * 0.72, 0, -r)
      g.fillStyle = blend(0, -r, r * 0.53, 22, [
        '#a0edff',
        '#228bff',
        '#074ce5',
        '#102892',
        '#080c59',
      ])
      g.fill()
      g.restore()
    }
  }
  return { canvas: c, url: 'url(' + c.toDataURL('image/jpeg', 0.94) + ')' }
}
let photos
export function desktop(mac, sound, reflected, apartment) {
  photos ??= [wallpaper(true), wallpaper(false)]
  const scope = reflected ? 'mirror.' : ''
  const read = (key, fallback) => readStored(scope + key, fallback)
  const save = (key, value) => saveStored(key, value, scope)
  let sleptAt = 0,
    paused = 0
  const runtime = {
    date: () => apartment.day.date + ' ' + clockLabel(Math.floor(apartment.minute)),
    awake: () => running,
    now: () => (sleptAt || performance.now()) - paused,
  }
  let wallpaperId,
    running = false
  const host = document.createElement('div'),
    dom = host.attachShadow({ mode: 'open' })
  const system = mac ? 'Pear OS' : 'Panes 12',
    palette = mac ? 'pear' : 'panes'
  const sessions = new Map()
  let top = 7,
    zoom = -1,
    lastMinute,
    close,
    booted = false,
    bootTimer,
    active = 0
  const apps = [
    library(mac),
    ...(mac ? pearApps() : panesApps()),
    relayApp(mac, reflected),
    {
      title: 'Settings',
      color: '#65788c',
      icon: Settings2,
      mount(el) {
        el.innerHTML =
          '<div class="prefs"><h2>' +
          system +
          '</h2><p>Aster Row Edition &nbsp; / &nbsp; 2 displays connected</p><h3>Choose wallpaper</h3><div class="swatches"></div><p>Double-click a title bar to maximize. Use ⇄ to move windows between displays.</p><p>All apps work locally. These computers can’t see files on your device.</p></div>'
        papers.forEach((paper, i) => {
          const b = document.createElement('button')
          b.title = ['Coast', 'Glass', 'Aurora', 'Night'][i]
          b.style.background = paper
          b.style.backgroundSize = 'cover'
          b.onclick = () => {
            setPaper(i)
            save(palette + '-paper', i)
          }
          el.querySelector('.swatches').append(b)
        })
      },
    },
    aircheck(),
  ]
  const logo = mac
    ? '<svg viewBox="0 0 36 40" fill="currentColor"><path d="M17 9C16 3 20 0 27 1C27 6 23 9 17 9M17 10C27 10 25 19 30 24C39 39 21 40 18 38C12 41 0 37 4 26C6 22 10 11 17 10"/></svg>'
    : svg(LayoutGrid)
  // Keep the toolbar in physical left-to-right order above the reflected desktop.
  const names = mac ? ['Display', 'Laptop'] : reflected ? ['Right', 'Left'] : ['Left', 'Right']
  const displayOrder = reflected ? [1, 0] : [0, 1]
  const tile = (i) =>
    '<i style="--tint:' +
    apps[i].color +
    '">' +
    (typeof apps[i].icon === 'string' ? apps[i].icon : svg(apps[i].icon)) +
    '</i>'
  const badges = apps
    .map(
      (a, i) =>
        '<button data-app="' +
        i +
        '" title="' +
        a.title +
        '">' +
        tile(i) +
        '<span>' +
        a.title +
        '</span></button>',
    )
    .join('')
  const menu =
    '<div class="launcher" hidden><input type="search" aria-label="Search programs" placeholder="Search ' +
    system +
    '"><div>' +
    badges +
    '</div></div>'
  const status = '<div class="status">' + svg(Wifi) + svg(BatteryFull) + '<time></time></div>'
  dom.innerHTML =
    '<style>' +
    style +
    '</style><div class="shell ' +
    palette +
    '">' +
    names
      .map(
        (name, i) =>
          '<section class="screen" aria-label="' +
          name +
          '">' +
          (mac
            ? '<div class="menubar"><button class="launch">' +
              logo +
              '</button><b>' +
              system +
              '</b><button class="launch">Applications</button>' +
              status +
              '</div>'
            : '') +
          '<div class="icons">' +
          badges +
          '</div><div class="dock">' +
          (!mac
            ? '<button class="launch">' + logo + '</button>'
            : btn('Find an app', Search, 'class="launch"')) +
          badges +
          (!mac ? status : '') +
          '</div>' +
          menu +
          '<div class="boot">' +
          logo +
          '<b>' +
          system +
          '</b><div></div></div></section>',
      )
      .join('') +
    '<div class="tools"><button data-zoom="-1">' +
    svg(PanelsTopLeft) +
    '<span>Both</span></button>' +
    displayOrder
      .map(
        (i) =>
          '<button data-zoom="' +
          i +
          '">' +
          svg(mac && i ? Laptop : Monitor) +
          names[i] +
          '</button>',
      )
      .join('') +
    btn('Power options', Power, 'class="power" aria-expanded="false"') +
    '<div class="power-options" hidden><button class="sleep">Sleep</button><button class="shutdown">Shut down</button></div>' +
    '<button class="off" title="Leave computer running">' +
    svg(LogOut) +
    ' Walk away</button></div></div>'
  const screens = [...dom.querySelectorAll('.screen')]
  const intro = screens[0].querySelector('.boot').cloneNode(true)
  const papers = [
    ...photos.map((p) => p.url),
    'linear-gradient(118deg,#032244,#128872 53%,#ecdd88)',
    'linear-gradient(20deg,#070c1d,#36315d)',
  ]
  function setPaper(i) {
    wallpaperId = i
    for (const s of screens) s.style.backgroundImage = papers[i]
  }
  setPaper(read(palette + '-paper', mac ? 0 : 1))
  const shell = dom.querySelector('.shell')
  function focus(win) {
    win.hidden = false
    win.style.zIndex = ++top
    for (const s of sessions.values()) s.win.classList.toggle('front', win === s.win)
  }
  function hideMenus() {
    for (const m of dom.querySelectorAll('.launcher')) m.hidden = true
  }
  function mark() {
    for (const b of dom.querySelectorAll('.dock [data-app]'))
      b.classList.toggle('running', sessions.has(+b.dataset.app))
  }
  function launch(index, which = active) {
    if (typeof index === 'string') index = apps.findIndex((a) => a.title === index)
    if (!apps[index]) return
    hideMenus()
    const app = apps[index],
      existing = sessions.get(index)
    if (existing) {
      if (existing.win.parentElement !== screens[which]) screens[which].append(existing.win)
      focus(existing.win)
      return existing.win
    }
    const win = document.createElement('div')
    win.className = 'window front'
    win.innerHTML =
      '<div class="bar">' +
      btn('Close', X) +
      btn('Minimize', Minus) +
      btn('Maximize', Maximize2) +
      '<strong>' +
      app.title +
      '</strong>' +
      btn('Move to other screen', ArrowRightLeft) +
      '</div><div class="app"></div>'
    const s = { win }
    sessions.set(index, s)
    screens[which].append(win)
    const stagger = (sessions.size % 3) * 2
    // Leave the first column of shortcuts clear on either side of the desktop.
    win.style.left = mac
      ? `min(${4 + stagger}%, calc(22% - 104px))`
      : `max(${18 - stagger}%, 104px)`
    win.style.top = mac ? '10%' : '7%'
    win.onpointerdown = () => {
      focus(win)
      hideMenus()
    }
    const bar = win.firstElementChild
    const [quit, hide, max, send] = bar.querySelectorAll('button')
    quit.onclick = () => {
      s.cleanup?.()
      win.remove()
      sessions.delete(index)
      mark()
    }
    hide.onclick = () => {
      win.hidden = true
    }
    max.onclick = () => win.classList.toggle('max')
    send.onclick = () => {
      const other = 1 - screens.indexOf(win.parentElement)
      screens[other].append(win)
      if (zoom >= 0) changeZoom(other)
    }
    bar.ondblclick = (e) => {
      if (!e.target.closest('button')) max.click()
    }
    const handle = document.createElement('div')
    handle.className = 'resize-window'
    handle.title = 'Resize window'
    win.insertBefore(handle, win.lastElementChild)
    const gesture = (surface, resizing) => (e) => {
      if (e.target.closest('button') || win.classList.contains('max')) return
      const screen = win.parentElement,
        rect = screen.getBoundingClientRect()
      const w = screen.clientWidth,
        h = screen.clientHeight
      if (w <= 540) return
      const left = win.offsetLeft,
        top = win.offsetTop,
        width = win.offsetWidth,
        height = win.offsetHeight
      const clamp = (v, min, max) => Math.min(max, Math.max(min, v))
      surface.setPointerCapture(e.pointerId)
      surface.onpointermove = (v) => {
        const x = ((v.clientX - e.clientX) * w * (reflected ? -1 : 1)) / rect.width,
          y = ((v.clientY - e.clientY) * h) / rect.height
        if (resizing) {
          win.style.width = (100 * clamp(width + x, Math.min(350, w - left), w - left)) / w + '%'
          win.style.height = (100 * clamp(height + y, Math.min(220, h - top), h - top)) / h + '%'
        } else {
          // Keep all of the title bar accessible. Smaller windows can use
          // the entire work area, taller documents may tuck below the dock.
          win.style.left = (100 * clamp(left + x, 0, w - width)) / w + '%'
          win.style.top =
            (100 * clamp(top + y, mac ? 29 : 0, h - (mac ? 64 : 46) - Math.min(112, height))) / h +
            '%'
        }
      }
      surface.onlostpointercapture = () => (surface.onpointermove = null)
    }
    bar.onpointerdown = gesture(bar, false)
    handle.onpointerdown = gesture(handle, true)
    focus(win)
    mark()
    s.cleanup = app.mount(win.lastElementChild, {
      launch,
      apps,
      mac,
      sound,
      runtime,
      read,
      save,
      close: quit.onclick,
    })
    return win
  }
  function changeZoom(v) {
    zoom = v
    active = Math.max(0, v)
    hideMenus()
    layout(innerWidth, innerHeight)
  }
  for (const [j, screen] of screens.entries()) {
    screen.onpointerdown = (e) => {
      active = j
      if (!e.target.closest('.launch,.launcher')) hideMenus()
    }
    screen.onclick = (e) => {
      const button = e.target.closest('button')
      if (!button) return
      if (button.classList.contains('launch')) {
        const m = screen.querySelector('.launcher'),
          hidden = m.hidden
        hideMenus()
        if (hidden) {
          m.hidden = false
          m.firstChild.value = ''
          m.firstChild.oninput()
          m.firstChild.focus()
        }
      } else if (button.hasAttribute('data-app')) launch(+button.dataset.app, j)
    }
    const field = screen.querySelector('input')
    field.oninput = () => {
      for (const b of field.nextSibling.children)
        b.hidden = !b.title.toLowerCase().includes(field.value.toLowerCase())
    }
    field.onkeydown = (e) => {
      if (e.key === 'Enter') field.nextSibling.querySelector('button:not([hidden])')?.click()
    }
  }
  for (const b of dom.querySelectorAll('[data-zoom]')) b.onclick = () => changeZoom(+b.dataset.zoom)
  const options = dom.querySelector('.power-options')
  const power = dom.querySelector('.power')
  function menuPower(on) {
    options.hidden = !on
    power.setAttribute('aria-expanded', String(on))
  }
  dom.addEventListener('pointerdown', (e) => {
    if (!e.target.closest('.power,.power-options')) menuPower(false)
  })
  power.onclick = () => menuPower(options.hidden)
  dom.querySelector('.sleep').onclick = () => {
    sleptAt = performance.now()
    running = false
    close()
  }
  dom.querySelector('.shutdown').onclick = () => {
    ui.shutdown()
    close()
  }
  dom.querySelector('.off').onclick = () => close()
  function layout(w, h) {
    const mobile = w < 680
    shell.classList.toggle('solo', zoom >= 0)
    shell.classList.toggle('narrow', mobile && zoom >= 0)
    for (const b of dom.querySelectorAll('[data-zoom]'))
      b.classList.toggle('sel', +b.dataset.zoom === zoom)
    screens.forEach((el, i) => {
      el.hidden = zoom >= 0 && zoom !== i
      if (zoom < 0) {
        const laptop = mac && i
        el.style.width = (laptop ? 632 : 800) + 'px'
        el.style.height = (laptop ? 402 : 434) + 'px'
      } else {
        el.style.cssText = 'background-image:' + el.style.backgroundImage
      }
    })
  }
  function tick() {
    const minute = Math.floor(apartment.minute)
    if (lastMinute === minute) return
    lastMinute = minute
    for (const t of dom.querySelectorAll('time')) t.textContent = clockLabel(minute)
  }
  const ui = {
    tick,
    get running() {
      return running
    },
    get booted() {
      return booted
    },
    wall: () => photos[wallpaperId]?.canvas ?? wallpaperId,
    layoutSnapshot() {
      // The captured image will be reflected by the 3D viewport itself.
      shell.classList.remove('reflected')
      const currentZoom = zoom
      changeZoom(-1)
      zoom = currentZoom
      for (const s of screens) s.style.transform = 'none'
    },
    host,
    screens,
    layout,
    get zoom() {
      return zoom
    },
    wake(done) {
      menuPower(false)
      if (sleptAt) {
        paused += performance.now() - sleptAt
        sleptAt = 0
      }
      running = true
      close = done
      tick()
      shell.classList.toggle('reflected', !!reflected)
      changeZoom(booted ? zoom : innerWidth < 760 || innerHeight < 520 ? 0 : -1)
      if (!booted) {
        booted = true
        for (const s of screens) if (!s.querySelector('.boot')) s.append(intro.cloneNode(true))
        bootTimer = setTimeout(() => {
          for (const intro of dom.querySelectorAll('.boot')) intro.remove()
          if (zoom < 0 && host.isConnected) launch(interference() >= 3 ? 'Switchboard' : 0, 1)
        }, 1260)
      }
    },
    shutdown() {
      running = false
      clearTimeout(bootTimer)
      hideMenus()
      for (const intro of dom.querySelectorAll('.boot')) intro.remove()
      for (const s of sessions.values()) s.win.dispatchEvent(new Event('sleep'))
      // Close program workspaces on power down, preserving local files/settings.
      for (const s of sessions.values()) {
        s.cleanup?.()
        s.win.remove()
      }
      sessions.clear()
      mark()
      booted = false
    },
    destroy() {
      this.shutdown()
      host.remove()
    },
  }
  return ui
}
