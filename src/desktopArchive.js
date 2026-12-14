import peaks from './desktopPeaks.json'
import { CassetteTape } from 'lucide'
import { words } from './tvSchedule.js'
import { voiceDeck } from './tvAudio.js'
import { discover, interference } from './signal.js'

// Producer's local archive. Cues and transcripts come from the same aircheck
// sheets used in the receiver. Route updates arrive as the player explores.
const clips = [
  ['pier', '6 pm report', 'West pier. Keep the time signal.'],
  ['pier-live', 'Talkback', 'Control room return. Check the level on the second mic.'],
  ['pier-end', 'Cut to wide', 'End of segment. Fade into traffic.'],
  ['news-two', 'Correction', 'Evening update, second take.'],
  ['radio', 'Dedication', 'Late shift. Leave room for the record.'],
  ['ad4', 'Tryouts', 'Saturday morning spot.'],
  ['ad3', 'Last bus', 'Transit desk. Keep both chimes.'],
  ['field', 'Field Notes', 'Location sound, first take.'],
  ['gp', 'Sports', 'Use the finish line mic.', 1],
  ['court', 'Peel Court', 'Afternoon repeat.', 2],
  ['tour', 'Listing 01', 'Garden court, pool access.', 3],
  ['tour-two', 'Listing 02', 'Upstairs, furnished.', 3],
]
const two = (n) => String(Math.floor(n)).padStart(2, '0')
export function aircheck() {
  return {
    title: 'Aircheck',
    color: '#bd382e',
    icon: CassetteTape,
    mount(el, { sound, mac, read, save, runtime }) {
      const pick = (key) => el.querySelector(key)
      el.innerHTML = `<div class="aircheck">
    <div class="ac-nav"><div class="ac-brand">WSTV <b>FM</b></div><div class="ac-index"></div></div>
    <div class="ac-player">
      <div class="ac-channel"><b>WSTV</b><select aria-label="Tape"></select><button class="ac-next" title="Next recording">Next →</button></div>
      <div class="ac-deck"><canvas width="860" height="430"></canvas></div>
      <div class="ac-seek"><canvas width="840" height="120"></canvas><input type="range" aria-label="Scrub recording" min="0" step=".05"></div>
      <div class="ac-tools"><button class="ac-play">▶ Play</button><output></output><button class="ac-prev">← Prev</button><button class="ac-jump">Next →</button></div>
    </div>
    <div class="ac-editor"><div class="ac-head">Producer’s note</div>
      <div class="ac-info"></div>
      <div class="ac-head">Transcript <b>Tap to cue</b></div>
      <div class="ac-copy"></div>
      <div class="ac-meta"></div></div></div>`
      const canvas = pick('.ac-deck canvas'),
        wave = pick('.ac-seek canvas')
      const nav = pick('.ac-index')
      const pref = mac ? 'pear-tape' : 'panes-tape'
      const deck = voiceDeck(sound)
      const select = pick('select'),
        scrub = pick('input'),
        play = pick('.ac-play'),
        copy = pick('.ac-copy')
      let playing = false,
        index = read(pref, 0),
        time = 0,
        since = 0,
        end = 0,
        count = 0
      function list() {
        const available = clips.filter((a) => (a[3] || 0) <= interference())
        if (available.length === count) return
        count = available.length
        nav.replaceChildren()
        clips.forEach(([id, title], i) => {
          const button = document.createElement('button')
          button.disabled = i >= count
          button.innerHTML =
            '<small>' +
            two(i + 1) +
            '</small><span>' +
            (button.disabled ? 'No signal' : title) +
            '</span><small>' +
            (button.disabled ? '–' : '0:' + two(words[id].at(-1))) +
            '</small>'
          button.onclick = () => load(i)
          button.setAttribute('aria-pressed', String(index === i))
          nav.append(button)
        })
        select.innerHTML = available
          .map((a, i) => '<option value="' + i + '">' + two(i + 1) + '  ' + a[1] + '</option>')
          .join('')
        index = Math.min(count - 1, index)
        select.value = index
        pick('.ac-meta').textContent =
          'ASTER ROW   •   ' + count + ' of ' + clips.length + ' tapes'
      }
      function draw() {
        const [id] = clips[index],
          cue = words[id]
        if (playing) {
          time = (runtime.now() - since) * 0.001
          if (time > end + 0.26) {
            time = end
            playing = false
            deck.stop()
          } else deck.cue(id, time, true)
        }
        let line = 0
        for (let i = 0; i < cue.length - 1; i += 2) if (cue[i] <= time) line = i / 2
        const current = copy.children[line]
        if (!current.classList.contains('ac-now')) {
          copy.querySelector('.ac-now')?.classList.remove('ac-now')
          current.classList.add('ac-now')
          if (playing && el.isConnected) copy.scrollTop = current.offsetTop - current.offsetHeight
        }
        if (el.isConnected) {
          cassette(canvas, index, time, end)
          waveform(wave, peaks[id], time / end)
        }
        scrub.value = time
        pick('output').textContent = two(time) + ' / ' + two(end)
        play.textContent = playing ? 'Ⅱ Pause' : '▶ Play'
        if (playing && time / end > 0.79 && id === 'pier-end') discover('trace')
      }
      function seek(t, on) {
        if (t >= end && on) t = 0
        time = Number(t)
        since = runtime.now() - time * 1000
        playing = on
        if (!on) deck.stop()
        draw()
      }
      function load(i) {
        list()
        index = i % count
        select.value = index
        save(pref, index)
        const [id, title, note] = clips[index],
          cue = words[id]
        end = cue.at(-1)
        scrub.max = end
        pick('.ac-info').textContent = note
        for (const [j, b] of Array.from(nav.children).entries())
          b.setAttribute('aria-pressed', String(index === j))
        canvas.setAttribute('aria-label', title)
        pick('.ac-head').title = title
        copy.replaceChildren()
        for (let j = 0; j < cue.length - 1; j += 2) {
          const b = document.createElement('button')
          b.innerHTML = '<small>' + two(cue[j]) + '</small>' + (cue[j + 1] || '…')
          b.onclick = () => seek(cue[j], true)
          copy.append(b)
        }
        copy.scrollTop = 0
        seek(0, playing)
      }
      list()
      load(index)
      select.onchange = () => load(+select.value)
      play.onclick = () => seek(time, !playing)
      scrub.oninput = () => seek(+scrub.value, playing)
      pick('.ac-next').onclick = pick('.ac-jump').onclick = () => load(index + 1)
      pick('.ac-prev').onclick = () => load(index + count - 1)
      pick('.aircheck').addEventListener('talkback', () => load(1))
      const poll = setInterval(() => {
        if (!runtime.awake()) {
          deck.stop()
          return
        }
        list()
        if (playing) draw()
      }, 70)
      return () => {
        deck.stop()
        clearInterval(poll)
      }
    },
  }
}

// Each frame follows the tape transport and its recorded amplitude envelope.
function waveform(canvas, points, progress) {
  const c = canvas.getContext('2d')
  c.fillStyle = '#202323'
  c.fillRect(0, 0, 840, 120)
  for (let i = 0; i < points.length; i++) {
    const h = Math.max(3, points[i])
    c.fillStyle = i / points.length <= progress ? '#ffae6c' : '#e9dfc7'
    c.fillRect(i * 6, 60 - h * 0.5, 4, h)
  }
  c.fillStyle = '#ef6747'
  c.fillRect(835 * progress, 0, 4, 120)
}
function cassette(canvas, index, time, end) {
  const g = canvas.getContext('2d')
  const stroke = (x, y, w, h, r, col) => {
    g.fillStyle = col
    g.beginPath()
    g.roundRect(x, y, w, h, r)
    g.fill()
  }
  const disc = (x, y, r, col) => {
    g.fillStyle = col
    g.beginPath()
    g.arc(x, y, r, 0, Math.PI * 2)
    g.fill()
  }
  const print = (text, x, y, size, color, limit = 700) => {
    g.fillStyle = color
    g.font = '700 ' + size + 'px monospace'
    g.fillText(text, x, y, limit)
  }
  const body = g.createLinearGradient(0, 0, 0, 430)
  body.addColorStop(0, '#44423e')
  body.addColorStop(0.65, '#1c1b1a')
  body.addColorStop(1, '#32322e')
  const accent = ['#d95834', '#b34834', '#28776a', '#265677'][index % 4]
  g.clearRect(0, 0, 860, 430)
  stroke(0, 0, 860, 430, 21, '#0e100f')
  stroke(4, 4, 852, 412, 19, body)
  for (let j = 0; j < 70; j++) stroke(12, 17 + j * 5, 836, 2, 1, '#ffffff0c')
  stroke(46, 28, 768, 300, 15, '#141412')
  stroke(51, 33, 758, 290, 11, '#ede7d4')
  stroke(68, 49, 60, 60, 5, accent)
  print(two(index + 1), 77, 91, 34, '#fff')
  print(clips[index][1].toUpperCase(), 151, 91, 36, '#26241e', 510)
  print('WSTV', 687, 92, 36, accent)
  for (let i = 0; i < 4; i++)
    stroke(51, 125 + i * 37, 758, 34, 0, [accent, accent, '#e48b3f', '#f5bc5c'][i])
  stroke(145, 132, 570, 131, 66, '#373531')
  stroke(151, 138, 558, 119, 60, '#141412')
  stroke(285, 152, 290, 90, 7, '#8f705c')
  g.save()
  g.beginPath()
  g.rect(285, 152, 290, 90)
  g.clip()
  const progress = Math.min(1, time / end)
  disc(210, 198, 93 + 102 * (1 - progress), '#291d19')
  disc(650, 198, 93 + 102 * progress, '#291d19')
  for (let i = 0; i <= 10; i++) stroke(310 + i * 24, 157, 2, i % 5 ? 11 : 20, 0, '#ddd6be')
  g.restore()
  for (let j of [0, 1]) {
    g.save()
    g.translate(210 + j * 440, 198)
    g.rotate(time * 2.3 + j * 0.47)
    disc(0, 0, 49, '#e6dac2')
    disc(0, 0, 39, '#191917')
    for (let a = 0; a < 6; a++) {
      g.rotate(Math.PI / 3)
      stroke(-7, -42, 14, 19, 2, '#ebdfc8')
    }
    g.restore()
  }
  print('TYPE I   /   NORMAL', 74, 306, 23, '#242222')
  print('MONO     120 μs', 578, 306, 23, '#242222')
  for (const x of [28, 832])
    for (const y of [28, 391]) {
      disc(x, y, 13, '#080808')
      disc(x, y, 10, '#a19b8a')
      stroke(x - 8, y - 2, 16, 4, 1, '#222')
      stroke(x - 2, y - 8, 4, 16, 1, '#222')
    }
  g.fillStyle = '#4a4540'
  g.beginPath()
  g.moveTo(151, 416)
  g.lineTo(180, 342)
  g.lineTo(680, 342)
  g.lineTo(709, 416)
  g.fill()
  for (const x of [220, 308, 552, 640]) disc(x, 388, 17, '#131312')
  print('SIDE A', 378, 394, 27, '#c3bdaf')
}
