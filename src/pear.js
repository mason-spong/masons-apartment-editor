// Applications on the window desk. Everything here stays on the virtual machine.
import { AudioLines, Compass, Grid2X2, Terminal, Orbit } from 'lucide'

const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('')
const chips = (labels) =>
  labels.map((s, i) => '<button data-i="' + i + '">' + s + '</button>').join('')
const base = `
.pearApp{height:100%;width:100%;display:flex;flex-direction:column;position:relative;overflow:auto;min-height:240px;font:14px/1.35 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
.pearApp button{touch-action:manipulation;font-size:13px;font-weight:600;line-height:1.2;cursor:pointer}
.pearApp button:disabled{opacity:.4;cursor:default}
.pearApp button:active{transform:translateY(1px)}
.pearApp h1,.pearApp h2,.pearApp p{margin:0}
.pearApp .p-row{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.pearApp .p-row>*{flex-shrink:0}
.pearApp .p-row output{font-variant-numeric:tabular-nums}
`
function program(title, icon, color, build) {
  return {
    title,
    icon,
    color,
    mount(el, host) {
      const node = document.createElement('div')
      node.className = 'pearApp'
      el.append(node)
      const q = (s) => node.querySelector(s)
      const qa = (s) => Array.from(node.querySelectorAll(s))
      const mount = (css, html) => {
        node.innerHTML = '<style>' + base + css + '</style>' + html
      }
      return build({ ...host, q, qa, mount, node })
    },
  }
}
// A regional gazette with its own little address space and history.
function harbor({ q, qa, mount, launch, save, read }) {
  const pages = [
    [
      'breakwater',
      'THE BREAKWATER',
      'First boat in.',
      'The west landing opens at six.',
      'The first ferry will use the inside berth until the new pilings are in. The old ticket window is still open.',
      'For sailing times, check the arrivals board under the clock.',
      'Open terminal',
      'Echo',
    ],
    [
      'flock',
      'BIRD DESK',
      'Up on the roof.',
      'Gulls have nested above the ticket hall again.',
      'The pair came back on Sunday. From the platform you can just see the rim of the nest in the rain gutter.',
      'The morning count starts at the blue bench. Bring binoculars.',
      'Open Low Tide',
      'Low Tide',
    ],
    [
      'selvedge',
      'SELVEDGE No. 7',
      'Cut on the fold.',
      'A simple pattern for leftover cotton.',
      'Fold the fabric with the right sides together. Match the stripes before you pin the edge.',
      'Leave a quarter inch for the seam. Press flat and repeat for the reverse.',
      'Start a pattern',
      'Loom',
    ],
    [
      'nightshift',
      'NIGHT SERVICE',
      'Last bus to the baths.',
      'Route 8 · 11:47 pm',
      'The stop has moved to the laundry entrance while the pavement is being replaced. Look for a white line outside the side doors.',
      'Lost property records are available in Echo. Enter “mount 1147” to open the desk register.',
      'Find lost property',
      'Echo',
    ],
    [
      'weather',
      'MARINE BULLETIN',
      'Low cloud.',
      'Visibility improving after noon.',
      'Fog will linger near the breakwater. The harbor light is back in service after a lens replacement.',
      'A model of the new reflector is on display in the ticket hall.',
      'Try the reflector',
      'Prism',
    ],
  ]
  mount(
    `
    .pnav{padding:6px 10px;background:#eef1f5;display:flex;gap:6px;align-items:center;flex:none}
    .pnav input{border:0;box-shadow:0 1px 2px #10243322;background:white;color:#243751;text-align:center;font-size:13px;flex:1;min-width:0;padding:7px;border-radius:8px}
    .pnav button{padding:3px 6px;font:18px sans-serif}
    .pdoc{background:#fff8e7;overflow:auto;flex:1;color:#123234}
    .pdoc nav{display:flex;gap:6px;justify-content:space-between;padding:4px 14px;border-block:1px solid #23342838;overflow:auto}
    .pdoc nav button{font-size:12px;white-space:nowrap;letter-spacing:.03em}
    .pdoc nav button.current{background:#123234;color:white}
    .pdoc article{max-width:970px;margin:auto;padding:15px 22px 20px}
    .pdoc .p-lead{display:grid;grid-template-columns:1.12fr 1fr;align-items:center;gap:15px}
    .pdoc small{font:700 11px monospace;letter-spacing:.13em}
    .pdoc h1{font:normal clamp(28px,6.7cqw,67px)/.98 Georgia,serif;letter-spacing:-.045em;margin:8px 0}
    .pdoc .p-by{font:italic 15px/1.24 Georgia,serif}
    .pdoc svg{width:100%;border-radius:4px}
    .pdoc p{font:16px/1.47 Georgia,serif;margin-top:12px;max-width:57ch}
    .pdoc article button{background:#123234;color:#fff8e7;padding:9px 14px;margin-top:13px}
    @container(max-width:450px){.pdoc .p-lead{display:flex;flex-direction:column-reverse;align-items:stretch}.pdoc article{padding:14px}.pdoc h1{font-size:39px}.pdoc svg{max-height:175px}}
  `,
    `<form class="pnav"><button type="button" title="Back">‹</button><button type="button" title="Forward">›</button><input aria-label="Search local editions" spellcheck="false"/><button type="button" title="Bookmark">☆</button><button type="button" title="Bookmarks">☰</button></form>
    <div class="pdoc"><nav>${chips(['Front page', 'Birds', 'Craft', 'Transit', 'Weather'])}</nav><article></article></div>`,
  )
  const back = q('.pnav button'),
    [, next, star, shelf] = qa('.pnav button')
  const search = q('input'),
    body = q('article')
  let index = 0
  const stack = [0]
  const pins = new Set(read('pear-bookmarks', [2]))
  function art(i) {
    const [sky, sun, sand, sea, ink] = [
      ['#eba778', '#ffe59d', '#fee6b6', '#24837f', '#0d464d'],
      ['#c6ddda', '#fff0a2', '#ffcf81', '#5192ad', '#153547'],
      ['#faaf8d', '#fff9bc', '#f3a469', '#c45644', '#6c2541'],
      ['#292650', '#ffe6c4', '#65498d', '#453263', '#120f24'],
      ['#8eb7c4', '#ffd6a8', '#f0c88e', '#337189', '#123846'],
    ][i]
    const wave = (j) =>
      '<path d="M0 ' +
      (96 + j * 13) +
      ' q45 -14 95 2 t95 1 t108 2 v90 H0Z" fill="' +
      [sea, sand, sea, ink][j] +
      '"/>'
    return `<svg viewBox="0 0 300 170" role="img" aria-label="Illustration of the coast">
       <rect width="300" height="170" fill="${sky}"/><circle cx="211" cy="75" r="48" fill="${sun}"/>
       <path d="M0 48Q43 75 70 58 L135 92 H300 V170 H0Z" fill="${sand}"/>
       ${repeat(4, wave)}
       ${i === 2 ? repeat(24, (j) => '<path transform="translate(' + (j % 6) * 50 + ' ' + Math.floor(j / 6) * 45 + ')" d="M0 0h50L0 45Z" fill="' + [ink, sun, sea][j % 3] + '" opacity=".74"/>') : ''}
       ${i === 3 ? '<path fill="' + ink + '" d="M0 132h300v38H0z M123 86h90v55h-90z M55 40h5v100h-5z M50 37h27v6H50Z"/><path stroke="' + sun + '" stroke-width="14" stroke-dasharray="13 4" d="M130 102h76"/><circle fill="' + sun + '" cx="72" cy="49" r="3"/>' : ''}
       ${i === 4 ? '<path fill="' + ink + '" d="M62 43h22l8 79H52zM54 43l19-20 19 20Z"/><path fill="' + sun + '" d="M68 48h10v10H68ZM80 52L290 20v49Z"/>' : ''}
       ${i === 0 ? '<path fill="' + ink + '" d="M29 60h71v32H29ZM17 61l15-12h65l15 12ZM42 90h5v39h-5zm42 0h5v39h-5zM27 90h96v4H27Z"/><path d="M38 72h49" stroke="' + sky + '" stroke-width="10" stroke-dasharray="14 3"/><path d="M96 92l50 40" stroke="' + ink + '" stroke-width="5"/>' : ''}
       ${repeat(i === 1 ? 16 : 3, (j) => '<path transform="translate(' + (115 + Math.sin(j * 4) * 82) + ' ' + (23 + ((j * 13) % 65)) + ') scale(' + (i === 1 ? 0.6 + j * 0.08 : 0.54) + ')" d="M-22 -6q17 0 22 6q4-7 20-10Q5 -5 0 5 Z" fill="' + ink + '"/>')}
    </svg>`
  }
  function visit(i) {
    stack.splice(++index, Infinity, i)
    render()
  }
  function render() {
    const i = stack[index]
    q('.pdoc').scrollTop = 0
    back.disabled = !index
    next.disabled = index === stack.length - 1
    search.value = 'harbor://' + (pages[i]?.[0] || 'favorites')
    qa('nav button').forEach((b, j) => {
      b.classList.toggle('current', i === j)
      b.onclick = () => visit(j)
    })
    star.textContent = pins.has(i) ? '★' : '☆'
    star.disabled = i < 0
    if (i < 0) {
      body.innerHTML = '<h1>Saved stories</h1>'
      if (!pins.size) body.innerHTML += '<p>Use ☆ to keep a story here.</p>'
      for (const j of pins) {
        const b = document.createElement('button')
        b.textContent = pages[j][2]
        b.onclick = () => visit(j)
        body.append(b, document.createElement('br'))
      }
      return
    }
    const [, label, title, subtitle, a, b, cta, app] = pages[i]
    body.innerHTML = `<div class="p-lead"><div><small>${label}</small><h1>${title}</h1><div class="p-by">${subtitle}</div></div>${art(i)}</div><p>${a}</p><p>${b}</p><button>${cta} ↗</button>`
    body.querySelector('button').onclick = () => launch(app)
  }
  back.onclick = () => {
    index--
    render()
  }
  next.onclick = () => {
    index++
    render()
  }
  star.onclick = () => {
    const i = stack[index]
    if (pins.has(i)) pins.delete(i)
    else pins.add(i)
    save('pear-bookmarks', [...pins])
    render()
  }
  shelf.onclick = () => visit(-1)
  search.onfocus = () => search.select()
  search.oninput = () => search.setCustomValidity('')
  q('form').onsubmit = (e) => {
    e.preventDefault()
    const term = search.value.toLowerCase().replace('harbor://', '').trim()
    if (term === 'favorites') return visit(-1)
    const i = pages.findIndex((page) => page.join(' ').toLowerCase().includes(term))
    if (i >= 0) {
      search.blur()
      visit(i)
    } else {
      search.setCustomValidity('Try a local topic like tide, rain or transit.')
      search.reportValidity()
    }
  }
  render()
}
export function pearApps() {
  return [
    program('Harbor', Compass, '#127fc7', harbor),
    program('Low Tide', AudioLines, '#e5516a', tide),
    program('Loom', Grid2X2, '#d08121', loom),
    program('Prism', Orbit, '#8541c4', prism),
    program('Echo', Terminal, '#213137', echo),
  ]
}

// Short plucked partials and a swept kick. All notes share the apartment limiter.
function pluck(sound, hz, at = 0, kick = false) {
  const bus = sound.bus()
  if (!bus) return
  const { ctx, master } = bus
  const t = ctx.currentTime + at
  for (const k of kick ? [1] : [1, 2.01, 3.98]) {
    const o = ctx.createOscillator(),
      g = ctx.createGain()
    o.frequency.setValueAtTime(k * hz, t)
    if (kick) o.frequency.exponentialRampToValueAtTime(42, t + 0.09)
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(kick ? 0.12 : 0.066 / k, t + 0.004)
    g.gain.exponentialRampToValueAtTime(0.0001, t + (kick ? 0.29 : 0.89 / k))
    o.connect(g).connect(master)
    o.start(t)
    o.stop(t + 0.95)
  }
}
function tide({ q, qa, mount, sound, save, read, runtime }) {
  const keys = ['E5', 'D5', 'B4', 'A4', 'G4', 'E4', 'A2', 'Kick']
  const hz = [659.25, 587.33, 493.88, 440, 392, 329.63, 110, 186]
  const patterns = [
    [0x0080, 0x0408, 0x2041, 0x4204, 0x8010, 0x1021, 0x2181, 0x0911],
    [0x4004, 0x2020, 0x0810, 0x0101, 0x1040, 0x4082, 0x1209, 0x1111],
    [0x0800, 0x0400, 0x8001, 0x0080, 0x0220, 0x0010, 0x1001, 0x0101],
    Array(8).fill(0),
  ]
  const key = 'pear-beats'
  const cfg = read(key, { notes: patterns[0].slice(), bpm: 104 })
  const colors = [
    '#97ded4',
    '#76cce0',
    '#9fb1f7',
    '#b1a2fb',
    '#db98e0',
    '#fe9387',
    '#ffc37f',
    '#eddc97',
  ]
  mount(
    `
    .p-tide{height:100%;display:flex;flex-direction:column;background:linear-gradient(135deg,#2b3046,#111520);color:#eff1fa;padding:10px 13px;gap:8px}
    .p-tide select,.p-tide button{background:#ffffff18;border:0;border-radius:6px;padding:6px;font-size:12px}
    .p-tide .p-run{background:#9bede0;color:#111525;min-width:64px;font-weight:750}
    .p-tide input{flex:1;min-width:42px;width:64px;accent-color:#9bede0}
    .p-tide output{min-width:52px;font:12px monospace}
    .p-roll{flex:1;display:grid;min-height:155px;gap:3px;grid-template-columns:34px repeat(16,minmax(0,1fr));grid-template-rows:repeat(8,1fr)}
    .p-roll button{background:#ffffff0c;padding:0;border-radius:4px;min-width:0;font-size:11px}
    .p-roll button:nth-child(17n+2),.p-roll button:nth-child(17n+6),.p-roll button:nth-child(17n+10),.p-roll button:nth-child(17n+14){background:#ffffff20}
    .p-roll button[aria-pressed=true]{background:var(--pad);box-shadow:inset 0 -3px #0001}
    .p-roll button:hover,.p-roll .beat{box-shadow:inset 0 0 0 1.5px #fff;filter:brightness(1.2)}
    .p-tide small{color:#afb8cf;font-size:11px}
    @container(max-width:420px){.p-roll{gap:2px}.p-tide{padding:9px}.p-tide input{min-width:80px}.p-tide select{flex:1}}
  `,
    `<div class="p-tide"><div class="p-row"><button class="p-run">▶ Play</button><select aria-label="Load pattern"><option hidden>Patterns</option><option>Breakwater</option><option>Rush hour</option><option>After dark</option><option>Blank</option></select><input aria-label="Tempo" type="range" min="55" max="165" value="${cfg.bpm}"><output></output><button class="p-dice">Shuffle</button></div>
  <div class="p-roll">${keys.map((k, i) => '<button title="Audition ' + k + '" style="color:' + colors[i] + '">' + k + '</button>' + repeat(16, (j) => '<button aria-label="' + k + ' step ' + (j + 1) + '" style="--pad:' + colors[i] + '"></button>')).join('')}</div><small></small></div>`,
  )
  const pads = qa('.p-roll button')
  let step = 0,
    timer,
    next = 0
  function strike(i, at = 0) {
    pluck(sound, hz[i], at, i === 7)
  }
  function show() {
    q('output').textContent = cfg.bpm + ' bpm'
    q('small').textContent = sound.bus()
      ? 'Tap to compose · Your loop saves automatically'
      : 'Sound is muted · Enable it in the apartment to listen'
    pads.forEach((b, n) => {
      if (n % 17)
        b.setAttribute('aria-pressed', !!(cfg.notes[Math.floor(n / 17)] & (1 << ((n % 17) - 1))))
    })
    save(key, cfg)
  }
  pads.forEach(
    (b, n) =>
      (b.onclick = () => {
        const i = Math.floor(n / 17),
          j = (n % 17) - 1
        if (j >= 0) {
          cfg.notes[i] ^= 1 << j
          show()
        }
        if (j < 0 || (!timer && cfg.notes[i] & (1 << j))) strike(i)
      }),
  )
  q('select').onchange = (e) => {
    cfg.notes = patterns[e.target.selectedIndex - 1].slice()
    e.target.selectedIndex = 0
    show()
  }
  q('.p-dice').onclick = () => {
    cfg.notes = patterns[3].slice()
    for (let i = 0; i < 16; i++) {
      if (Math.random() > 0.23) cfg.notes[Math.floor(Math.random() * 6)] |= 1 << i
      if (i % 4 === 0) cfg.notes[7] |= 1 << i
      if (i % 8 === 0) cfg.notes[6] |= 1 << i
    }
    show()
  }
  q('input').oninput = (e) => {
    cfg.bpm = +e.target.value
    show()
  }
  function tick() {
    if (!runtime.awake()) return
    const bus = sound.bus()
    if (!bus) return
    const now = bus.ctx.currentTime
    if (next < now - 0.09) next = now
    if (next > now + 0.028) return
    pads.forEach((b, n) => b.classList.toggle('beat', n % 17 === step + 1))
    cfg.notes.forEach((bits, i) => {
      if (bits & (1 << step)) strike(i, Math.max(0, next - now))
    })
    next += 15 / cfg.bpm
    step = (step + 1) % 16
  }
  q('.p-run').onclick = (e) => {
    if (timer) {
      clearInterval(timer)
      timer = null
      pads.forEach((b) => b.classList.remove('beat'))
    } else if (sound.bus()) {
      step = 0
      next = 0
      timer = setInterval(tick, 17)
      tick()
    }
    e.currentTarget.textContent = timer ? 'Ⅱ Stop' : '▶ Play'
    show()
  }
  show()
  return () => clearInterval(timer)
}
function loom({ q, qa, mount, read, save }) {
  const paint = ['#f9e6b7', '#ca553c', '#122f40', '#447b78', '#f5ad51', '#914951']
  const n = 12
  const blank = Array(n * n).fill(0)
  const motif = blank.map((_, i) => {
    const x = Math.abs((i % n) - 5.5),
      y = Math.abs(Math.floor(i / n) - 5.5)
    return [0, 2, 1, 4, 3, 0][(x + y + Math.floor(x / 2) * 2) % 6]
  })
  const key = 'pear-quilt'
  let cloth = read(key, motif.slice()),
    ink = 1,
    stroke = null
  const history = []
  mount(
    `
    .p-loom{display:flex;container-type:size;min-height:268px;align-items:center;justify-content:space-around;background:#f5efe4;flex:1;color:#473b35;gap:15px;padding:13px}
    .p-quilt{display:grid;grid-template-columns:repeat(12,1fr);grid-template-rows:repeat(12,1fr);aspect-ratio:1;width:min(100cqh,calc(100cqw - 168px));gap:1px;touch-action:none;min-width:0;border:5px double #b2a38e;background:#f1e8da;min-height:200px}
    .p-quilt button{border-radius:0;padding:0;min-width:0;background-color:var(--dye);background-image:repeating-linear-gradient(58deg,#ffffff12 0px 1px,#00000006 1px 3px);box-shadow:inset 1px 1px 3px #0001}
    .p-quilt button:hover{box-shadow:inset 0 0 0 2px #fff}
    .p-loom aside{display:flex;flex-direction:column;gap:9px;width:153px}
    .p-loom h2{font:italic 24px/1 Georgia,serif}
    .p-loom aside button,.p-loom select{border:1px solid #48241522;background:#fff9ef;border-radius:7px;padding:6px;flex:1}
    .p-loom aside button:hover{box-shadow:0 0 0 1px #7c4843}
    .p-loom .p-dyes{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
    .p-dyes button{height:30px}
    .p-dyes button[aria-pressed=true]{box-shadow:0 0 0 2px #fff,0 0 0 4px #423731}
    .p-loom small{font-size:12px}
    @container(max-width:460px){.p-loom{flex-direction:column;container-type:normal;min-height:560px}.p-loom aside{width:100%}.p-loom .p-dyes{grid-template-columns:repeat(6,1fr)}.p-quilt{width:min(100%,355px);min-height:270px}}
  `,
    `<div class="p-loom"><div class="p-quilt">${repeat(n * n, (i) => '<button aria-label="Patch ' + (i + 1) + '"></button>')}</div>
    <aside><h2>Block studies</h2><div class="p-dyes">${paint.map((color, i) => '<button style="background:' + color + '" title="' + ['Cream', 'Brick', 'Ink', 'Teal', 'Sun', 'Plum'][i] + '"></button>').join('')}</div><div class="p-row"><select aria-label="Repeat mode"><option>Four-way</option><option>Mirror</option><option>Freehand</option></select></div><div class="p-row"><button>Undo</button><button>Clear</button></div><div class="p-row"><button>Sample</button><button>PNG</button></div><small>Paint a patch to repeat it. Saved on this desk.</small></aside></div>`,
  )
  const cells = qa('.p-quilt button'),
    dyes = qa('.p-dyes button')
  const [undo, clear, sample, png] = qa('aside .p-row button')
  function display() {
    cells.forEach((b, i) => b.style.setProperty('--dye', paint[cloth[i]]))
    dyes.forEach((b, i) => b.setAttribute('aria-pressed', i === ink))
    undo.disabled = !history.length
    save(key, cloth)
  }
  function begin() {
    history.push(cloth.slice())
    if (history.length > 80) history.shift()
  }
  function dab(i) {
    const x = i % n,
      y = Math.floor(i / n)
    const mode = q('select').selectedIndex
    for (const a of mode < 2 ? [x, n - 1 - x] : [x])
      for (const b of mode === 0 ? [y, n - 1 - y] : [y]) cloth[b * n + a] = ink
    display()
  }
  dyes.forEach(
    (b, i) =>
      (b.onclick = () => {
        ink = i
        display()
      }),
  )
  cells.forEach((b, i) => {
    b.onpointerdown = (e) => {
      begin()
      dab(i)
      stroke = e.pointerId
      if (b.hasPointerCapture(e.pointerId)) b.releasePointerCapture(e.pointerId)
    }
    b.onpointerenter = (e) => {
      if (e.buttons && e.pointerId === stroke) dab(i)
    }
    b.onclick = (e) => {
      if (!e.detail) {
        begin()
        dab(i)
      }
    }
  })
  q('.p-quilt').onpointerup = q('.p-quilt').onpointercancel = () => {
    stroke = null
  }
  undo.onclick = () => {
    cloth = history.pop()
    display()
  }
  clear.onclick = () => {
    begin()
    cloth = blank.slice()
    display()
  }
  sample.onclick = () => {
    begin()
    cloth = motif.slice()
    display()
  }
  png.onclick = () => {
    const c = document.createElement('canvas')
    c.width = c.height = 1200
    const ctx = c.getContext('2d')
    cloth.forEach((k, i) => {
      ctx.fillStyle = paint[k]
      ctx.fillRect((i % n) * 100, Math.floor(i / n) * 100, 100, 100)
    })
    const a = document.createElement('a')
    a.download = "Mason's Apartment Editor quilt.png"
    a.href = c.toDataURL()
    a.click()
  }
  display()
}

// Rotate mirrors to relight the beacon. Paths are laid out as turns,
// preserving a known solution even with decoy mirrors in later puzzles.
function prism({ q, qa, mount, read, save, sound, launch }) {
  const levels = [
    [
      [0, 3],
      [2, 3],
      [2, 1],
      [6, 1],
    ],
    [
      [0, 2],
      [1, 2],
      [1, 0],
      [4, 0],
      [4, 3],
      [6, 3],
    ],
    [
      [0, 0],
      [4, 0],
      [4, 4],
      [1, 4],
      [1, 2],
      [6, 2],
    ],
    [
      [0, 4],
      [5, 4],
      [5, 2],
      [1, 2],
      [1, 0],
      [3, 0],
      [3, 3],
      [6, 3],
    ],
    [
      [0, 2],
      [2, 2],
      [2, 4],
      [5, 4],
      [5, 0],
      [1, 0],
      [1, 3],
      [4, 3],
      [4, 1],
      [6, 1],
    ],
    [
      [0, 3],
      [1, 3],
      [1, 1],
      [5, 1],
      [5, 3],
      [3, 3],
      [3, 0],
      [2, 0],
      [2, 4],
      [4, 4],
      [4, 2],
      [6, 2],
    ],
  ]
  const decoys = [[], [16], [12, 27], [4, 7], [0, 20], [29, 6]]
  const key = 'pear-beacon'
  let current = read(key, 0),
    turns,
    tiles,
    won = false
  mount(
    `
    .p-prism{container-type:size;grid-template-rows:minmax(0,1fr);color:#f5fbff;flex:1;min-height:250px;background:radial-gradient(ellipse at top,#22435f,#121333 80%);display:grid;grid-template-columns:1fr 170px;gap:13px;padding:10px}
    .p-prism aside{display:flex;flex-direction:column;gap:10px;justify-content:center}
    .p-prism h2{font:normal 28px/1 Georgia;letter-spacing:-.04em}
    .p-prism small{color:#79e8dc;letter-spacing:.14em;font:12px monospace}
    .p-prism button{background:#ffffff13;flex:1}
    .p-prism button:hover{background:#ffffff36}
    .p-prism .p-next{background:#99f4d1;color:#122442;padding:9px}
    .p-stage{position:relative;max-height:100%;display:grid;grid-template-columns:repeat(7,1fr);grid-template-rows:repeat(5,1fr);align-self:center;width:min(140cqh,100%);aspect-ratio:7/5;justify-self:center;gap:2px}
    .p-stage button{font-size:clamp(18px,4cqw,40px);font-weight:300;padding:0;color:#fff}
    .p-stage button[disabled]{opacity:1;background:#1218335e}
    .p-stage button.terminal{color:#e8949b;background:#e8949b18}
    .p-stage button.lit{color:#99f4d1;background:#99f4d118;text-shadow:0 0 12px #99f4d1}
    .p-stage svg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;filter:drop-shadow(0 0 4px #62efdd)}
    .p-stage polyline{stroke-dasharray:1;animation:p-trace .2s ease-out}
    @keyframes p-trace{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}
    @container(max-width:460px){.p-prism{container-type:normal;display:flex;flex-direction:column;justify-content:center;padding:18px;min-height:440px}.p-stage{width:100%;min-height:195px}}
  `,
    `<div class="p-prism"><div class="p-stage">${repeat(35, (i) => '<button aria-label="Mirror ' + (i + 1) + '"></button>')}<svg viewBox="0 0 70 50" preserveAspectRatio="none"></svg></div>
    <aside><small></small><h2>Beacon</h2><p aria-live="polite"></p><div class="p-row"><button title="Previous level">‹</button><button>Reset</button><button title="Next level">›</button></div><div class="p-row"><button class="p-next">Hint</button></div></aside></div>`,
  )
  const cells = qa('.p-stage button'),
    [back, reset, next, hint] = qa('aside button')
  function trace() {
    const [sx, sy] = levels[current][0],
      [tx, ty] = levels[current].at(-1)
    const coords = (x, y) => [x * 10 + 5, y * 10 + 5].join(',')
    let x = sx,
      y = sy,
      dx = 1,
      dy = 0
    const points = [coords(x, y)]
    const lit = new Set([sy * 7])
    won = false
    for (let i = 0; i < 160; i++) {
      x += dx
      y += dy
      if (x === tx && y === ty) {
        won = true
        lit.add(y * 7 + x)
        break
      }
      if (x < 0 || x >= 7 || y < 0 || y >= 5) break
      const tile = tiles.get(y * 7 + x)
      if (!tile) continue
      lit.add(y * 7 + x)
      points.push(coords(x, y))
      const slope = tile.angle
      ;[dx, dy] = [dy * slope, dx * slope]
    }
    points.push(coords(x, y))
    q('svg').innerHTML =
      '<polyline pathLength="1" points="' +
      points.join(' ') +
      '" fill="none" stroke="#88ffe4" stroke-width=".6" stroke-linejoin="round"/>'
    cells.forEach((b, i) => {
      const tile = tiles.get(i)
      const target = i === ty * 7 + tx
      b.textContent = tile ? (tile.angle < 0 ? '╱' : '╲') : target ? '◎' : i === sy * 7 ? '●' : ''
      b.className = lit.has(i) ? 'lit' : target ? 'terminal' : ''
      b.disabled = !tile || won
    })
    q('small').textContent = '0' + (current + 1) + ' / 06  ·  ' + turns + ' MOVES'
    q('p').textContent = won
      ? current === 5
        ? 'Signal found. Open Echo and type “beacon” to listen.'
        : 'Beam aligned.'
      : 'Tap mirrors to send the beam from ● to ◎.'
    hint.textContent = won ? (current === 5 ? 'Open Echo' : 'Continue') : 'Fix one mirror'
    if (won) {
      save('pear-solved-' + current, true)
      ;[329.63, 440, 659.25].forEach((f, i) => pluck(sound, f, i * 0.09))
    }
  }
  function resetBoard() {
    const path = levels[current]
    turns = 0
    tiles = new Map()
    path.slice(1, -1).forEach(([x, y], j) => {
      const correct = Math.sign((path[j + 2][0] - path[j][0]) * (path[j + 2][1] - path[j][1]))
      tiles.set(y * 7 + x, { correct, angle: (j % 3 === 2 ? 1 : -1) * correct })
    })
    for (const i of decoys[current]) if (!tiles.has(i)) tiles.set(i, { angle: 1 })
    back.disabled = !current
    next.disabled = current === 5
    save(key, current)
    trace()
  }
  cells.forEach(
    (b, i) =>
      (b.onclick = () => {
        tiles.get(i).angle *= -1
        turns++
        pluck(sound, 340 + i * 9)
        trace()
      }),
  )
  back.onclick = () => {
    current--
    resetBoard()
  }
  next.onclick = () => {
    current++
    resetBoard()
  }
  reset.onclick = resetBoard
  hint.onclick = () => {
    if (won) return current === 5 ? launch('Echo') : next.click()
    for (const [i, t] of tiles) if (t.correct && t.correct !== t.angle) return cells[i].click()
  }
  resetBoard()
}
function echo({ q, mount, read, save, launch, apps, sound, runtime }) {
  mount(
    `
    .p-echo{min-height:100%;flex:1;display:flex;flex-direction:column;background:radial-gradient(ellipse at center,#142e2e,#061717);color:#9beac7;font:13px/1.45 ui-monospace,Menlo,monospace}
    .p-echo .log{flex:1;overflow:auto;padding:13px 16px;white-space:pre-wrap;overflow-wrap:anywhere;user-select:text}
    .p-echo .entry{color:#eee3a2}
    .p-echo form{display:flex;align-items:center;gap:9px;border-top:1px solid #9beac733;padding:7px 13px;color:#eee3a2}
    .p-echo input{flex:1;min-width:0;color:white;outline:none;background:none;border:0}
    .p-echo button{padding:4px 9px;background:#9beac715;font-size:12px}
    .p-echo button:hover{background:#9beac733}
    .p-echo .p-row{padding:0 12px 10px}
  `,
    `<div class="p-echo"><div class="log" role="log"></div><form><label>guest %</label><input aria-label="Echo command" autocorrect="off" autocomplete="off" spellcheck="false" autocapitalize="off" maxlength="100"/><button>↵</button></form><div class="p-row"></div></div>`,
  )
  // Closed fictional filesystem. No shell, host paths, or network access.
  const files = {
    readme:
      'Pear Echo 1.0  /  guest session\nTry scan to inspect the virtual displays. Use the arrow keys to recall a command.',
    ticket:
      'LOST PROPERTY  #42\nRoute 8 · last departure\nSee Harbor → Transit for the register code.',
    letter: 'Replaced two tubes above the cutting table. Both switches tested.\n— Maintenance',
  }
  const hidden = {
    ledger:
      '01  Waistcoat, damp\n02  Swimming goggles, child size\n03  Blue umbrella\n04  Brass key on red thread\n\nTry follow thread.',
    camera:
      'ARCHIVE • FIELD 23\n01:11  Tape change\n01:13  Adjust tracking\n01:15  Recording resumed',
    map: '      GLASS\n        │\n  CLAIMS OFFICE ─ VACANCY\n                    │\n              MUNICIPAL BATHS\n\nService entrance on the left.',
  }
  const log = q('.log'),
    input = q('input'),
    keys = q('.p-row'),
    history = []
  let cursor = 0,
    mounted = read('pear-mounted', false),
    home = true
  function print(text, cls = '') {
    const line = document.createElement('div')
    line.textContent = text
    line.className = cls
    log.append(line)
    log.scrollTop = log.scrollHeight
  }
  function options(list) {
    keys.replaceChildren()
    for (const cmd of list) {
      const b = document.createElement('button')
      b.textContent = cmd
      b.onclick = () => run(cmd)
      keys.append(b)
    }
  }
  function run(raw) {
    const cmd = raw.toLowerCase().trim()
    if (!cmd) return
    input.value = ''
    history.push(raw)
    cursor = history.length
    print((home ? '~' : '/glass') + ' % ' + raw, 'entry')
    const [op, ...rest] = cmd.split(/\s+/),
      arg = rest.join(' ')
    const folder = home ? files : hidden
    switch (op) {
      case 'help':
        print(
          'ls   cat FILE   cd FOLDER   pwd   scan   mount CODE\napps   open APP   date   whoami   echo TEXT   history   clear',
        )
        break
      case 'ls':
        print(Object.keys(folder).join('   ') + (home && mounted ? '   glass/' : ''))
        return options([
          ...Object.keys(folder).map((s) => 'cat ' + s),
          home ? (mounted ? 'cd glass' : 'scan') : 'cd ..',
        ])
      case 'cat':
        print(Object.hasOwn(folder, arg) ? folder[arg] : 'No such file here. Try ls.')
        if (arg === 'ticket') options(['open Harbor', 'open Aircheck', 'scan'])
        if (arg === 'ledger') options(['follow thread', 'ls'])
        break
      case 'scan':
        print(
          'A · Desktop      01   online\nB · Laptop       02   online\nC · Silvering    -1   ' +
            (mounted ? 'mounted' : 'unclaimed') +
            '\n\n' +
            (mounted ? 'Try cd glass.' : 'The bus schedule has the mount code. Try cat ticket.'),
        )
        return options(mounted ? ['cd glass', 'ls'] : ['cat ticket', 'open Harbor'])
      case 'mount':
        if (arg !== '1147') return print('Expected four digits. Check Harbor → Transit.')
        mounted = true
        save('pear-mounted', true)
        home = false
        print('/glass mounted. Read only.')
        return options(['ls', 'cat ledger', 'cat camera', 'cat map'])
      case 'cd':
        if (['glass', '/glass', 'glass/'].includes(arg) && mounted) home = false
        else if (['..', '/', '~', ''].includes(arg)) home = true
        else return print('Volume unavailable. Try scan.')
        print(home ? '/guest' : '/glass')
        options(['ls', 'pwd', 'scan'])
        break
      case 'pwd':
        print(home ? '/guest' : '/glass')
        break
      case 'follow':
        if (!mounted || arg !== 'thread') return print('Nothing to follow.')
        print(
          '31-B   Sewing room · mirrored panel\nClear opening 25½″. Check clearance on both sides.',
        )
        break
      case 'beacon':
        if (!read('pear-solved-5', false)) return print('No signal. Repair beacon 06 in Prism.')
        ;[329.63, 440, 659.25, 493.88, 329.63, 246.94].forEach((f, i) => pluck(sound, f, i * 0.19))
        print('SIGNAL 06   /   harbor light\nTest complete. Six tones received.')
        break
      case 'apps':
        print(apps.map((a) => a.title).join('  ·  '))
        break
      case 'open': {
        const app = apps.find((a) => a.title.toLowerCase() === arg)
        if (app) launch(app.title)
        else print('Unknown application. Type apps for the list.')
        break
      }
      case 'date':
        print(runtime.date())
        break
      case 'echo':
        print(rest.join(' '))
        break
      case 'history':
        print(history.join('\n'))
        break
      case 'whoami':
        print(home ? 'guest' : 'tseug')
        break
      case 'clear':
        log.replaceChildren()
        options(['help', 'ls', 'scan', 'apps'])
        break
      default:
        print('Command not found. Type help.')
    }
  }
  print('PEAR ECHO   /   LOCAL CONSOLE   1.0', 'entry')
  print('Last login at 06:10.\nType help for commands or choose one below.')
  options(['help', 'ls', 'scan', 'apps'])
  q('form').onsubmit = (e) => {
    e.preventDefault()
    run(input.value)
  }
  input.onkeydown = (e) => {
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault()
      cursor = Math.max(0, Math.min(history.length, cursor + (e.key === 'ArrowUp' ? -1 : 1)))
      input.value = history[cursor] || ''
    }
  }
  if (!matchMedia('(pointer:coarse)').matches) input.focus({ preventScroll: true })
}
