import { feed } from './relay.js'
// Panes local programs. No network requests or host file access. A few of
// the residents' decisions leave traces in other applications.
import { Mail, Globe, Palette, Package, Sheet } from 'lucide'

export function panesApps() {
  return [
    { title: 'Outbox', icon: Mail, color: '#1460da', mount: outbox },
    { title: 'SiteSeer', icon: Globe, color: '#038e8e', mount: site },
    { title: 'Pixel Club', icon: Palette, color: '#a342cb', mount: pixel },
    { title: 'Parcel', icon: Package, color: '#d9552c', mount: parcel },
    { title: 'Cellar', icon: Sheet, color: '#008153', mount: cellar },
  ]
}

const times = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('')
const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
function boot(el, cls, css, html) {
  el.style.containerType = 'size'
  el.innerHTML =
    '<style>.' +
    cls +
    '{height:100%;min-height:228px;overflow:auto}.' +
    cls +
    ' button{touch-action:manipulation}' +
    css +
    '</style><div class="' +
    cls +
    '">' +
    html +
    '</div>'
  return (s) => el.querySelector(s)
}
function outbox(el, { read, save, sound, launch }) {
  const messages = [
    [
      'Alma · Maintenance',
      'Wardrobe track',
      'I have the new rollers for the mirrored door in the sewing room. Would Tuesday morning work?',
      [
        ['Tuesday is fine', 'I’ll come by after nine. I also reset the SiteSeer tape PIN to 2213.'],
        [
          'Make it Friday',
          'Friday at ten works. The SiteSeer tape PIN is 2213 if you need it before then.',
        ],
      ],
      'SiteSeer',
    ],
    [
      'Jen · West 8',
      'Pier segment',
      'Can you hear the control room over my mic at the end of the pier segment? I left a copy in Aircheck.',
      [
        ['Yes, just at the end', 'Thanks. I’ll trim it before the repeat.'],
        ['Sounds fine here', 'I’ll check the monitors in the booth. Thanks for listening.'],
      ],
      'Aircheck',
    ],
    [
      'Courier 04',
      'Parcel delivery',
      'The mailroom closes at six today. Where should I leave the box of thread?',
      [
        ['Leave it at the desk', 'Signed for at 4:15. Bring the claim slip.'],
        ['Try tomorrow', 'I put you on the morning route.'],
      ],
      'Parcel',
    ],
    [
      'Nico · Pool desk',
      'Towel deposit',
      'The blue towels belong to the pool. Please check your receipt for the $3 deposit.',
      [
        ['Already returned', 'Found it on the second sheet. I’ll credit that today.'],
        ['I’ll bring it by', 'Thanks. The return bin is just past the turnstile.'],
      ],
      'Cellar',
    ],
    [
      'Panes Support',
      'Gallery submissions',
      'We have space for one more picture in this month’s gallery. The theme is the coast.',
      [
        ['Send a drawing', 'Save it in Pixel Club and it will appear in SiteSeer.'],
        ['Maybe next month', 'Next month we’re doing gardens.'],
      ],
      'Pixel Club',
    ],
  ]
  const choice = read('outbox', {}),
    seen = read('mail-open', {})
  let index = 0
  const q = boot(
    el,
    'outbox',
    `
  .outbox{display:flex;flex-direction:column;background:#fff}
  .omail{display:flex;align-items:center;justify-content:space-between;padding:6px 13px;color:white;background:linear-gradient(100deg,#0052ae,#3188ce)}
  .omail button{font-size:12px;border:1px solid #fff6}.omail button:hover{background:#fff2}
  .oinbox{flex:1;min-height:0;display:flex}.ofrom{overflow:auto;width:31%;flex:none;border-right:1px solid #c9d4ea;background:#f6f9ff}
  .ofrom button{display:block;text-align:left;width:100%;padding:12px 12px;overflow-wrap:anywhere;border-radius:0;border-bottom:1px solid #dae4f5;font-size:13px}
  .ofrom button b{display:block;color:#165094;margin-bottom:2px}.ofrom button[aria-pressed=true]{background:#d9ecff;box-shadow:inset 4px 0 #1482dc}
  .oletter{padding:15px;overflow:auto;line-height:1.44;font-size:14px;flex:1}
  .oletter h2{font-size:19px;margin:0;letter-spacing:-.45px}
  .oletter small{color:#57738f}.oletter p{margin:10px 0}
  .oletter button{margin:3px 4px 0 0;padding:7px 10px;background:#edf4ff;border:1px solid #bcd4ff;color:#105195;font-weight:600;font-size:13px}
  .oletter button:hover,.oletter .chosen{color:white;background:#006cc5}
  .oletter .oreply{background:#edf4ff;padding:8px 11px;border-radius:7px;margin-top:9px;border-left:3px solid #0082be}
  .omail .oback{display:none}
  @container(max-width:560px){
    .omail{padding:4px 12px;min-height:48px}
    .omail button{min-height:36px;padding-inline:9px}
    .reading .omail .oback{display:inline-flex;font-size:14px;font-weight:600;border:0;padding-left:0}
    .reading .omail b,.reading .ofrom,.outbox:not(.reading) .oletter{display:none}
    .ofrom{width:100%;border:0}
    .ofrom button{padding:14px 16px;font-size:14px}
    .oletter{padding:16px;font-size:15px;line-height:1.5}
    .oletter button{min-height:42px;font-size:14px}
  }
  `,
    '<div class="omail"><button class="oback" aria-label="Back to inbox">← Inbox</button><b></b><button class="oreset">Reset replies</button></div><div class="oinbox"><div class="ofrom"></div><div class="oletter"></div></div>',
  )
  const outbox = q('.outbox'),
    back = q('.oback')
  outbox.classList.add('reading')
  back.onclick = () => {
    outbox.classList.remove('reading')
    q('.ofrom').children[index].focus()
  }
  function render() {
    seen[index] = true
    save('mail-open', seen)
    q('.omail b').textContent =
      'Inbox  ·  ' + messages.filter((m, i) => !seen[i]).length + ' unread'
    q('.ofrom').innerHTML = messages
      .map(
        ([sender, title], i) =>
          '<button aria-pressed="' +
          (i === index) +
          '"><b>' +
          (seen[i] ? '' : '● ') +
          sender +
          '</b>' +
          title +
          (choice[i] != null ? ' ↩' : '') +
          '</button>',
      )
      .join('')
    ;[...q('.ofrom').children].forEach(
      (b, i) =>
        (b.onclick = () => {
          index = i
          outbox.classList.add('reading')
          render()
          back.focus({ preventScroll: true })
        }),
    )
    const [sender, title, body, answers, link] = messages[index]
    const reply = answers[choice[index]]
    const letter = q('.oletter')
    letter.innerHTML =
      '<h2>' +
      title +
      '</h2><small>' +
      sender +
      ' &nbsp; · &nbsp; To Apartment 07</small><p>' +
      body +
      '</p>' +
      answers
        .map(
          ([text], i) =>
            '<button class="' + (choice[index] === i ? 'chosen' : '') + '">↩ ' + text + '</button>',
        )
        .join('') +
      (reply
        ? '<div class="oreply"><small>New reply</small><br>' +
          reply[1] +
          '</div>' +
          (link ? '<button class="olink">Open ' + link + ' ↗</button>' : '')
        : '')
    ;[...letter.querySelectorAll('button')].forEach(
      (b, i) =>
        (b.onclick = () => {
          if (i === 2) {
            const target = launch(link)
            if (link === 'Aircheck')
              target?.querySelector('.aircheck')?.dispatchEvent(new Event('talkback'))
            return
          }
          choice[index] = i
          save('outbox', choice)
          sound.cue('finish')
          render()
        }),
    )
    letter.scrollTop = reply ? letter.scrollHeight : 0
  }
  q('.oreset').onclick = () => {
    for (const i of Object.keys(choice)) delete choice[i]
    save('outbox', choice)
    render()
  }
  render()
}
function site(el, { sound, read, save, launch, runtime }) {
  const q = boot(
    el,
    'siteSeer',
    `
  .siteSeer{display:flex;flex-direction:column}
  .ss-nav{background:#edf2f9;display:flex;align-items:center;padding:5px;gap:3px}
  .ss-nav input{border-radius:20px;background:white;flex:1;min-width:0;padding:5px 10px;border:1px solid #d5dfed;font-size:13px}
  .ss-nav button{font-weight:bold;color:#126192;min-width:30px}.ss-nav button:disabled{opacity:.3}
  .ss-view{flex:1;overflow:auto;background:#feefd2;color:#1e3e42}
  .ss-editorial{padding:18px 22px;background:repeating-linear-gradient(0deg,#68310b05 0 1px,transparent 1px 4px);min-height:100%}
  .ss-editorial small{font:700 11px monospace;letter-spacing:1.7px}
  .ss-editorial h1{font:italic 700 clamp(24px,6cqw,46px)/1 Georgia;margin:5px 0 10px;letter-spacing:-1.5px}
  .ss-editorial p{margin:9px 0 11px;max-width:66ch;font:16px/1.38 Georgia}
  .ss-editorial button,.ss-camera button{color:#fff;background:#194a4c;font-size:13px;font-weight:bold;border-radius:25px;padding:7px 12px;margin:3px 4px 3px 0}
  .ss-editorial button:hover,.ss-camera button:hover{background:#cb4c30}
  .ss-sunset{float:right;width:31%;border-radius:50% 50% 3px 3px;margin:0 0 10px 18px;background:#ffd280}
  .ss-camera{min-height:100%;background:#080e13;color:#96e1cb;padding:13px;font:13px monospace;display:grid;justify-items:center;align-content:center;gap:6px;text-align:center}
  .ss-camera input{background:transparent;color:white;border:1px solid #96e1cb;border-radius:6px;padding:8px;max-width:104px;letter-spacing:5px}
  .ss-camera canvas{width:min(100%,600px);background:#111;aspect-ratio:3}
  .ss-camera button{font-family:monospace}
  `,
    '<form class="ss-nav"><button type="button" title="Back">←</button><button type="button" title="Forward">→</button><button type="button">Home</button><input aria-label="Site address" spellcheck="false"><button>Go</button></form><div class="ss-view"></div>',
  )
  const nav = q('form'),
    [back, next, home, input] = nav.children,
    view = q('.ss-view')
  const pages = {
    aster: [
      'THE ASTER GAZETTE',
      'Pier reopens Saturday',
      'Crews replaced the last six boards on the west side this morning. The bait shop will open an hour early for the first ferry.',
      'tide',
      'homes',
      'tape',
      'classifieds',
    ],
    tide: [
      'HARBOR BULLETIN',
      'Evening tide tables',
      'High water at 2:22 pm. The lower landing will be closed for painting until the tide turns.',
      'tape',
      'aster',
    ],
    homes: [
      'PROPERTY OF THE WEEK',
      'Garden court, upstairs',
      'Corner unit with oak floors and afternoon sun. Laundry and pool access included. Viewings on Saturday.',
      'apply',
      'classifieds',
    ],
    apply: [
      'LEASING OFFICE',
      'Viewing hours',
      'Pick up keys at the desk between ten and two. Leave a deposit for the pool tag.',
      'tape',
      'aster',
    ],
    classifieds: [
      'SWAP MEET',
      'Offcuts, free',
      'Blue and cream cotton, assorted lengths. Take the whole bag. Ask for June at the laundry.',
      'art',
      'homes',
      'aster',
    ],
    art: [
      'CULTURE DESK',
      'The residents’ gallery',
      'Your most recent Pixel Club canvas hangs here. The curator is accepting commissions.',
      'classifieds',
      'aster',
    ],
    missing: [
      'LOCAL DIRECTORY  /  404',
      'We lost that page',
      'This browser stays inside the building. Try aster, tide, homes, art or tape. You can also enter a work order number.',
      'aster',
      'tape',
    ],
    1147: [
      'TENANT DIRECTORY',
      'Service desk',
      'Service hours 8 am to 4 pm. For the maintenance tape, use PIN 2213.',
      'tape',
    ],
  }
  let cursor = -1,
    history = [],
    timer,
    unlocked = read('tape', false)
  function goto(page, replace = false) {
    clearInterval(timer)
    if (!replace) {
      history.splice(cursor + 1)
      history.push(page)
      cursor++
    }
    input.value = 'local://' + page
    back.disabled = cursor === 0
    next.disabled = cursor === history.length - 1
    if (page === 'tape') return tape()
    const [section, title, body, ...links] = Object.hasOwn(pages, page)
      ? pages[page]
      : pages.missing
    const graphic =
      '<svg viewBox="0 0 160 160" class="ss-sunset"><rect width="160" height="160" fill="#ffac69"/><circle cx="62" cy="71" r="35" fill="#ffedaf"/><circle cx="110" cy="50" r="22" fill="#fff6da"/><path d="M0 114 L0 70 19 81 30 76 89 103 160 78 V130 Z" fill="#b55039"/><path d="M0 100H160V160H0Z" fill="#168b8f"/>' +
      times(
        9,
        (i) =>
          '<path d="M' +
          (16 + i * 6) +
          ' ' +
          (103 + 6 * i) +
          'h' +
          (92 - i * 8) +
          '" stroke="#ffd480" stroke-width="2"/>',
      ) +
      '<path d="M0 110Q22 95 43 135T160 131V160H0Z" fill="#153f47"/></svg>'
    view.innerHTML =
      '<div class="ss-editorial">' +
      (page === 'art'
        ? '<canvas width="16" height="16" style="border-radius:0;image-rendering:pixelated" class="ss-sunset"></canvas>'
        : graphic) +
      '<small>' +
      section +
      '</small><h1>' +
      title +
      '</h1><p>' +
      body +
      '</p>' +
      (page === 'art' ? '<button>Pixel Club ↗</button>' : '') +
      links.map((n) => '<button>' + n + ' →</button>').join('') +
      '</div>'
    if (page === 'art') paintGrid(q('canvas'), read('pixels', ocean()), 1)
    view
      .querySelectorAll('button')
      .forEach(
        (b) =>
          (b.onclick = () =>
            b.textContent.startsWith('Pixel')
              ? launch('Pixel Club')
              : goto(b.textContent.split(' ')[0])),
      )
    view.scrollTop = 0
  }
  function tape() {
    view.innerHTML =
      '<div class="ss-camera"><b>SERVICE CORRIDOR &nbsp; / &nbsp; 03–04</b>' +
      (unlocked
        ? '<canvas width="600" height="200"></canvas><div><button>Rewind</button><button>Lock</button></div>'
        : '<form><input inputmode="numeric" placeholder="PIN" aria-label="Tape PIN" maxlength="4"><button>Play tape</button></form><span>Ask Maintenance in Outbox.</span><button>Outbox ↗</button>') +
      '</div>'
    if (!unlocked) {
      q('.ss-camera>button').onclick = () => launch('Outbox')
      q('.ss-camera form').onsubmit = (e) => {
        e.preventDefault()
        if (q('.ss-camera input').value === '2213') {
          unlocked = true
          save('tape', true)
          sound.cue('finish')
          tape()
        } else q('.ss-camera span').textContent = 'No signal. Ask Maintenance in Outbox.'
      }
      return
    }
    const ctx = q('canvas').getContext('2d')
    let f = 0
    q('.ss-camera button').onclick = () => {
      f = 0
    }
    q('.ss-camera button:last-child').onclick = () => {
      clearInterval(timer)
      unlocked = false
      save('tape', false)
      tape()
    }
    function frame() {
      if (!runtime.awake()) return
      const t = (f++ % 144) / 12
      if (view.isConnected && view.offsetWidth) feed(ctx, t > 6 ? 1 : 0, t)
    }
    frame()
    timer = setInterval(frame, 1000 / 12)
  }
  nav.onsubmit = (e) => {
    e.preventDefault()
    goto(
      input.value
        .trim()
        .toLowerCase()
        .replace(/^local:\/\//, '')
        .slice(0, 60),
    )
  }
  back.onclick = () => goto(history[--cursor], true)
  next.onclick = () => goto(history[++cursor], true)
  home.onclick = () => goto('aster')
  goto('aster')
  const openArt = () => goto('art')
  const root = el.getRootNode()
  root.addEventListener('pixelgallery', openArt)
  return () => {
    clearInterval(timer)
    root.removeEventListener('pixelgallery', openArt)
  }
}
const palette = [
  '#fcf2cc',
  '#ffc46d',
  '#fb805d',
  '#d73d5c',
  '#772854',
  '#321f48',
  '#6078aa',
  '#a4deee',
  '#30b8c7',
  '#1e7d9f',
  '#174365',
  '#091828',
  '#70b86e',
  '#145844',
  '#e4e6f7',
  '#ffffff',
]
function ocean() {
  return Array.from({ length: 256 }, (_, i) => {
    const x = i % 16,
      y = i >> 4
    if (y < 10) {
      if ((x - 9) ** 2 + (y - 6) ** 2 <= 12) return 0
      if (y > 6 + Math.sin(x * 0.7) * 1.4 + x * 0.2) return 4
      return [5, 6, 6, 3, 3, 2, 2, 1, 1, 1][y]
    }
    if (Math.abs(x - 9) < (15 - y) / 2 && y % 2 === 0) return 1
    if (x < y - 10 || x > 28 - y) return 11
    return (x + 2 * y) % 5 === 0 ? 8 : y < 13 ? 9 : 10
  })
}
function paintGrid(canvas, pixels, scale) {
  const c = canvas.getContext('2d')
  pixels.forEach((v, i) => {
    c.fillStyle = palette[v]
    c.fillRect((i % 16) * scale, (i >> 4) * scale, scale, scale)
  })
}
function pixel(el, { read, save, sound, launch }) {
  const q = boot(
    el,
    'pclub',
    `
  .pclub{background:#14182d;display:flex;align-items:center;justify-content:center;gap:15px;padding:12px;color:#fff}
  .pclub .pc-pixels{display:grid;grid-template-columns:repeat(16,1fr);aspect-ratio:1;width:min(58%,max(198px,calc(100cqh - 30px)),460px);flex:none;touch-action:none;cursor:crosshair;box-shadow:0 0 0 3px #ffffff30}
  .pc-pixels div{box-shadow:inset 0 0 0 .4px #1b1f3524}
  .pc-tools{width:min(37%,190px);display:grid;gap:6px}
  .pc-colors{display:grid;grid-template-columns:repeat(8,1fr);gap:3px}
  .pc-colors button{aspect-ratio:1;padding:0;border-radius:4px}
  .pc-actions{display:grid;grid-template-columns:1fr 1fr;gap:4px}
  .pc-actions button{background:#333d5c;color:#f7f8ff;font-size:13px;min-height:29px}
  .pc-actions button:hover{background:#425177}
  .pc-tools button[aria-pressed=true]{outline:2px solid white;outline-offset:1px}
  .pc-tools b{font-size:12px;letter-spacing:1px;color:#bbc4ea}
  @container(max-width:478px){.pclub{display:block;padding:15px;min-height:430px}
  .pclub .pc-pixels{width:min(100%,330px);margin:auto}.pc-tools{margin:16px auto;width:min(96%,330px)}}
  `,
    '<div class="pc-pixels">' +
      times(256, (i) => '<div data-ink="' + i + '"></div>') +
      '</div><div class="pc-tools"><b>16 × 16 &nbsp; / &nbsp; SAVED HERE</b><div class="pc-colors">' +
      palette
        .map(
          (c, i) => '<button style="background:' + c + '" title="Color ' + (i + 1) + '"></button>',
        )
        .join('') +
      '</div><div class="pc-actions">' +
      ['Undo', 'Mirror', 'Clear', 'Sunset', 'Gallery ↗', 'PNG ↓']
        .map((t) => '<button>' + t + '</button>')
        .join('') +
      '</div></div>',
  )
  const area = q('.pc-pixels'),
    swatches = [...q('.pc-colors').children]
  const [undo, mirror, erase, pattern, gallery, download] = q('.pc-actions').children
  let ink = 0,
    reflect = false,
    grid = read('pixels', ocean()),
    stroke
  const stack = []
  function redraw() {
    swatches.forEach((b, i) => b.setAttribute('aria-pressed', i === ink))
    mirror.setAttribute('aria-pressed', reflect)
    grid.forEach((v, i) => (area.children[i].style.background = palette[v]))
    undo.disabled = !stack.length
    undo.style.opacity = undo.disabled ? 0.4 : 1
    save('pixels', grid)
  }
  function push() {
    stack.push(grid.slice())
    if (stack.length > 48) stack.shift()
  }
  swatches.forEach(
    (b, i) =>
      (b.onclick = () => {
        ink = i
        redraw()
      }),
  )
  undo.onclick = () => {
    if (stack.length) grid = stack.pop()
    redraw()
  }
  mirror.onclick = () => {
    reflect = !reflect
    redraw()
  }
  erase.onclick = () => {
    push()
    grid.fill(15)
    redraw()
  }
  pattern.onclick = () => {
    push()
    grid = ocean()
    redraw()
  }
  gallery.onclick = () => {
    launch('SiteSeer')
    el.getRootNode().dispatchEvent(new Event('pixelgallery'))
  }
  download.onclick = () => {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 1024
    paintGrid(canvas, grid, 64)
    const a = document.createElement('a')
    a.href = canvas.toDataURL()
    a.download = 'Pixel Club.png'
    a.click()
  }
  function draw(e) {
    if (e.pointerId !== stroke) return
    const i = el.getRootNode().elementFromPoint(e.clientX, e.clientY)?.dataset.ink
    if (i == null) return
    for (const j of reflect ? [+i, i ^ 15] : [+i]) {
      grid[j] = ink
      area.children[j].style.background = palette[ink]
    }
  }
  area.onpointerdown = (e) => {
    if (stroke != null) return
    stroke = e.pointerId
    push()
    sound.cue('mark')
    area.setPointerCapture(stroke)
    draw(e)
  }
  area.onpointermove = draw
  area.onlostpointercapture = () => {
    stroke = null
    redraw()
  }
  redraw()
}
function parcel(el, { sound, read, save, runtime }) {
  const q = boot(
    el,
    'parcel',
    `
  .parcel{background:#f7eacf;display:flex;align-items:center;justify-content:center;gap:17px;padding:12px;color:#543122}
  .par-grid{display:grid;grid-template-columns:repeat(8,1fr);gap:2px;aspect-ratio:1;width:min(57%,max(202px,calc(100cqh - 30px)),450px);border-radius:7px;background:#533120;padding:4px;flex:none}
  .par-grid button{background:#e6a34d;box-shadow:inset 2px 2px #f9c37e,inset -2px -2px #b76132;border-radius:3px;padding:0;font-weight:900;font-size:16px;position:relative}
  .par-grid button:hover{filter:brightness(1.12)}
  .par-grid .par-safe{background:#fdf4dd;box-shadow:none}
  .par-grid .par-hot{background:#b53320;box-shadow:none;color:white}
  .par-grid .par-flag{background:#4a374e;color:#fff;box-shadow:none}
  .par-controls{width:min(39%,205px)}
  .par-controls h2{font:900 24px/1 Georgia;margin:0}
  .par-controls p{font-size:13px;margin:7px 0}
  .par-controls output{font-weight:bold;display:block;margin-bottom:6px}
  .par-controls small{display:block;margin-top:6px}
  .par-controls button{background:#503328;color:#fff;padding:8px;font-weight:600;margin:2px 5px 0 0}
  .par-controls button[aria-pressed=true],.par-controls button:hover{background:#077153}
  @container(max-width:449px){.parcel{display:block;min-height:432px}.par-grid,.par-controls{width:min(100%,350px);margin:0 auto 12px}}
  `,
    '<div class="par-grid">' +
      times(64, (i) => '<button aria-label="Locker ' + (i + 1) + '"></button>') +
      '</div><div class="par-controls"><h2>Mailroom 01</h2><p>Open every safe locker. Numbers count nearby ghosts, even diagonally. Flag a locker to mark it.</p><output></output><button>⚑ Flag</button><button>New shift</button><small></small></div>',
  )
  const cells = [...q('.par-grid').children],
    flag = q('.par-controls button')
  let ghosts,
    opened,
    marked,
    done,
    flagging,
    begin,
    wins = read('shifts', 0),
    best = read('fast', null)
  function neighbors(i) {
    const list = []
    for (let j = 0; j < 64; j++)
      if (i !== j && Math.abs((i >> 3) - (j >> 3)) <= 1 && Math.abs((i % 8) - (j % 8)) <= 1)
        list.push(j)
    return list
  }
  const near = cells.map((v, i) => neighbors(i))
  function redraw() {
    q('output').textContent = done || 55 - opened.size + ' safe left · ' + marked.size + '/9 ⚑'
    q('small').textContent =
      wins + ' shifts cleared' + (best == null ? '' : ' · Best ' + best + 's')
    flag.setAttribute('aria-pressed', flagging)
    cells.forEach((b, i) => {
      const hit = done && ghosts.has(i),
        clear = opened.has(i)
      b.className = hit ? 'par-hot' : clear ? 'par-safe' : marked.has(i) ? 'par-flag' : ''
      const n = near[i].filter((j) => ghosts.has(j)).length
      b.textContent = hit ? '☠' : clear ? n || '' : marked.has(i) ? '⚑' : ''
      b.style.color = clear ? (n < 2 ? '#215caa' : n === 2 ? '#098050' : '#b33c19') : ''
    })
  }
  function reset() {
    ghosts = new Set()
    opened = new Set()
    marked = new Set()
    done = ''
    flagging = false
    redraw()
  }
  function open(i) {
    if (done || opened.has(i) || marked.has(i)) return
    if (ghosts.has(i)) {
      done = 'Haunted! Try again.'
      sound.cue('place')
      return
    }
    opened.add(i)
    if (!near[i].some((j) => ghosts.has(j))) near[i].forEach(open)
  }
  function pick(i, mark) {
    if (done || opened.has(i)) return
    if (mark) {
      if (marked.has(i)) marked.delete(i)
      else if (marked.size < 9) marked.add(i)
    } else {
      if (marked.has(i)) return
      if (!ghosts.size) {
        begin = runtime.now()
        while (ghosts.size < 9) {
          const j = Math.floor(64 * Math.random())
          if (i !== j && !near[i].includes(j)) ghosts.add(j)
        }
      }
      open(i)
      if (opened.size === 55) {
        done = 'Delivered! PIN 2213'
        const secs = Math.ceil((runtime.now() - begin) / 1000)
        best = best == null ? secs : Math.min(secs, best)
        save('fast', best)
        save('shifts', ++wins)
        sound.cue('finish')
      }
    }
    if (!done) sound.cue('mark')
    redraw()
  }
  cells.forEach((b, i) => {
    b.onclick = (e) => pick(i, flagging || e.shiftKey)
    b.oncontextmenu = (e) => {
      e.preventDefault()
      pick(i, true)
    }
  })
  flag.onclick = () => {
    flagging = !flagging
    redraw()
  }
  flag.nextElementSibling.onclick = reset
  reset()
}

// A small expression grammar instead of running worksheet contents as code.
// Numeric cells and ranges may refer to any other cell in the same sheet.
function compute(sheet) {
  const cache = new Map(),
    visiting = new Set()
  const ref = /^[A-H](?:1[0-6]|[1-9])$/
  function cell(id) {
    if (cache.has(id)) return cache.get(id)
    if (visiting.has(id)) throw Error('#LOOP')
    if (!ref.test(id)) throw Error('#REF')
    visiting.add(id)
    try {
      let raw = (sheet[id] || '').trim()
      let value = raw.startsWith('=') ? parse(raw.slice(1)) : raw
      cache.set(id, value)
      return value
    } finally {
      visiting.delete(id)
    }
  }
  function number(v) {
    const n = Number(v)
    if (!Number.isFinite(n)) throw Error('#VALUE')
    return n
  }
  function parse(raw) {
    const source = raw.toUpperCase().replaceAll(' ', '')
    const tokens = source.match(/[A-Z]+\d*|(?:\d*\.)?\d+|[+:*/()-]/g) || []
    if (tokens.join('') !== source || tokens.length > 75) throw Error('#FORM')
    let index = 0
    function take(token) {
      if (tokens[index] === token) {
        index++
        return true
      }
      return false
    }
    function require(token) {
      if (!take(token)) throw Error('#FORM')
    }
    function item() {
      if (take('-')) return -item()
      if (take('(')) {
        const v = add()
        require(')')
        return v
      }
      const text = tokens[index++]
      if (['SUM', 'AVG', 'MIN', 'MAX'].includes(text)) {
        require('(')
        const start = tokens[index++]
        require(':')
        const end = tokens[index++]
        require(')')
        if (!ref.test(start) || !ref.test(end)) throw Error('#REF')
        const values = []
        for (let i = letters.indexOf(start[0]); i <= letters.indexOf(end[0]); i++)
          for (let j = +start.slice(1); j <= +end.slice(1); j++) {
            const n = cell(letters[i] + j)
            if (n !== '' && Number.isFinite(+n)) values.push(+n)
          }
        if (!values.length) return 0
        const sum = values.reduce((s, n) => s + n, 0)
        if (text === 'SUM') return sum
        if (text === 'AVG') return sum / values.length
        return text === 'MIN' ? Math.min(...values) : Math.max(...values)
      }
      if (/^[A-Z]/.test(text)) return number(cell(text))
      return number(text)
    }
    function product() {
      let value = item()
      for (;;) {
        if (take('*')) value *= item()
        else if (take('/')) {
          const b = item()
          if (b === 0) throw Error('#DIV/0')
          value /= b
        } else return value
      }
    }
    function add() {
      let v = product()
      for (;;) {
        if (take('+')) v += product()
        else if (take('-')) v -= product()
        else return v
      }
    }
    const v = add()
    if (index !== tokens.length) throw Error('#FORM')
    return number(v)
  }
  return (id) => {
    try {
      const v = cell(id)
      return typeof v === 'number' ? String(+v.toFixed(5)) : v
    } catch (e) {
      return e.message
    }
  }
}
function cellar(el, { read, save }) {
  const rent = {
    A1: 'December',
    B1: 'Qty',
    C1: 'Price',
    D1: 'Total',
    E1: 'Paid?',
    A2: 'Thread',
    B2: '2',
    C2: '3.25',
    D2: '=B2*C2',
    E2: 'Yes',
    A3: 'Lightbulb',
    B3: '3',
    C3: '5.50',
    D3: '=B3*C3',
    E3: 'Yes',
    A4: 'Mirror',
    B4: '1',
    C4: '48',
    D4: '=B4*C4',
    E4: 'No',
    A5: 'Tile',
    B5: '14',
    C5: '2',
    D5: '=B5*C5',
    E5: 'No',
    A6: 'Due',
    D6: '=SUM(D2:D5)',
    H16: 'PIN 2213',
  }
  const q = boot(
    el,
    'p-sheet',
    `
  .p-sheet{display:flex;flex-direction:column;color:#193b31;--line:#d7e5e1}
  .px-calc{background:#126551;display:flex;padding:5px;gap:6px;align-items:center;color:white}
  .px-calc input{color:#143f2d;flex:1;min-width:0;background:white;border:0;padding:6px 9px;border-radius:4px}
  .px-calc output{width:32px;text-align:center;font-weight:600}
  .px-calc button{font-weight:bold;font-size:13px}.px-calc button:hover{background:#fff3}
  .px-calc button:disabled{opacity:.4}
  .px-tbl{overflow:auto;flex:1}
  .px-tbl table{width:100%;border-spacing:0;font-size:13px;font-variant-numeric:tabular-nums}
  .px-tbl td,.px-tbl th{border-right:1px solid var(--line);border-bottom:1px solid var(--line);padding:0}
  .px-tbl th{position:sticky;left:0;z-index:1;min-width:27px;background:#edf7f2;height:23px;color:#377063;font-weight:500}
  .px-tbl thead th{top:0;z-index:2}
  .px-tbl tr:first-child td{background:#e4f2ef;font-weight:700}
  .px-tbl button{display:block;text-align:left;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;width:100%;min-width:70px;max-width:14cqw;height:29px;border-radius:0;padding:5px 7px}
  .px-tbl button[aria-pressed=true]{box-shadow:inset 0 0 0 2px #008a62;background:#d2f3e5}
  .px-tip{background:#edf7f2;padding:5px 9px;font-size:12px}
  `,
    '<form class="px-calc"><output></output><i>ƒx</i><input aria-label="Formula" autocomplete="off" maxlength="100" spellcheck="false"><button title="Apply">✓</button><button type="button">Undo</button><button type="button">Blank</button></form><div class="px-tbl"><table><thead><tr><th></th>' +
      times(8, (i) => '<th>' + letters[i] + '</th>') +
      '</tr></thead><tbody>' +
      times(
        16,
        (j) =>
          '<tr><th>' +
          (j + 1) +
          '</th>' +
          times(8, (i) => '<td><button title="' + letters[i] + (j + 1) + '"></button></td>') +
          '</tr>',
      ) +
      '</tbody></table></div><div class="px-tip">Edit above · Try =SUM(D2:D5), AVG, MIN, MAX or =2*(B2+5)</div>',
  )
  let sheet = read('cellar', rent),
    selected = 'D6'
  const stack = [],
    field = q('input'),
    [apply, undo, clear] = q('form').querySelectorAll('button')
  const buttons = [...q('table').querySelectorAll('button')]
  function render() {
    const get = compute(sheet)
    buttons.forEach((b) => {
      const text = get(b.title)
      b.textContent = text
      b.style.textAlign = Number.isFinite(+text) ? 'right' : 'left'
      b.style.color = text.startsWith('#') ? '#ae1127' : ''
      b.setAttribute('aria-pressed', b.title === selected)
    })
    q('output').textContent = selected
    field.value = sheet[selected] || ''
    apply.textContent = '✓'
    undo.disabled = !stack.length
    save('cellar', sheet)
  }
  function change(id) {
    if (field.value !== (sheet[selected] || '')) {
      if (stack.length > 48) stack.shift()
      stack.push({ ...sheet })
      sheet[selected] = field.value
    }
    selected = id
    render()
  }
  q('form').onsubmit = (e) => {
    e.preventDefault()
    change(selected)
  }
  field.oninput = () => {
    apply.textContent = field.value === (sheet[selected] || '') ? '✓' : '↵'
  }
  for (const b of buttons)
    b.onclick = () => {
      change(b.title)
      field.focus()
      field.select()
    }
  clear.onclick = () => {
    stack.push(sheet)
    sheet = {}
    selected = 'A1'
    render()
  }
  undo.onclick = () => {
    if (stack.length) sheet = stack.pop()
    render()
  }
  render()
  return () => change(selected)
}
