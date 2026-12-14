import * as T from 'three'
import { items } from './kit.js'
import { sound } from './sound.js'
import { broadcast, captions, preloadPlates } from './tvStudio.js'
import { channels, tuning as programAt } from './tvSchedule.js'
import { speaker, voiceDeck } from './tvAudio.js'
import { state } from './view.js'
import { cable } from './relay.js'
import { score } from './tvSound.js'
import './tv.css'

const icons = {
  cc: 'M22 6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2ZM10 10a3 3 0 1 0 0 4m8-4a3 3 0 1 0 0 4',
  restart: 'M3 11a9 9 0 1 1 2.1 7M3 4v7h7',
  prev: 'M15 5l-7 7 7 7',
  next: 'M9 5l7 7-7 7',
  power: 'M12 2v10M6 5a9 9 0 1 0 12 0',
  leave: 'M4 12h16M14 6l6 6-6 6',
  guide: 'M4 6h16M4 12h16M4 18h16',
  mute: 'M3 9v6h4l5 4V5L7 9ZM16 10l5 5m0-5l-5 5',
  sound: 'M3 9v6h4l5 4V5L7 9ZM16 9q3 3 0 6M19 6q6 6 0 12',
}
const icon = (key) =>
  '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="' + icons[key] + '"/></svg>'
const btn = (id, title, inside = icon(id)) =>
  '<button type="button" data-tv="' +
  id +
  '" aria-label="' +
  title +
  '" title="' +
  title +
  '">' +
  inside +
  '</button>'
const number = (i) => String(i + 1).padStart(2, '0')
const clock = () => performance.now() * 0.001

export function television() {
  const sets = [receiver(false), receiver(true)]
  return {
    hit(item) {
      return sets[+!!state.reflected].hit(item)
    },
    update(dt, camera, world) {
      const i = +!!world.reflected
      const changed = sets[1 - i].update(dt, camera, world, false)
      return sets[i].update(dt, camera, world, true) || changed
    },
    preview(reverse) {
      const restore = sets.map((tv, i) => tv.preview(i === +!!reverse))
      return () => {
        for (const undo of restore) undo?.()
      }
    },
    reset() {
      for (const tv of sets) tv.reset()
    },
  }
}
function receiver(reflected) {
  const root = items.find((it) => it.name === 'Wall-mounted TV')
  let on = false,
    muted = false,
    channel = reflected ? 9 : 0,
    tuning = 0,
    last = -1,
    watching = false
  let screen,
    aura,
    ctx,
    remote,
    music,
    showCC = true,
    currentShow = '',
    waiting = false,
    start = []
  const speakerOut = speaker(),
    voice = voiceDeck(speakerOut)
  function elapsed() {
    return Math.max(0, clock() - start[channel])
  }
  function listing(i) {
    return programAt(i, start[i] == null ? 0 : clock() - start[i])
  }

  const here = new T.Vector3(),
    projected = new T.Vector3()
  function setup() {
    const canvas = document.createElement('canvas')
    canvas.width = 960
    canvas.height = 540
    ctx = canvas.getContext('2d', { alpha: false })
    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    const material = new T.MeshBasicMaterial({ map, toneMapped: false })
    material.color.setScalar(1.32)
    screen = new T.Mesh(new T.PlaneGeometry(56.54, 31.76), material)
    screen.position.set(0, 0.115, 0.893)
    // Draw a soft spill on the wall. A high mip level samples the nearest
    // portion of the current picture, so cuts and credits change the light.
    aura = new T.Mesh(
      new T.PlaneGeometry(84, 59),
      new T.ShaderMaterial({
        uniforms: { picture: { value: map } },
        vertexShader:
          'varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: `varying vec2 v; uniform sampler2D picture;
     void main(){
       vec2 d=(v-.5)*vec2(84.,59.);
       vec2 b=vec2(28.,15.8);
       float distanceToEdge=length(max(vec2(0.),abs(d)-b));
       vec3 col=textureLod(picture,clamp(.5+d*.45/b,.07,.93),7.).rgb;
       gl_FragColor=vec4(col,.27*exp(-distanceToEdge*.24)*(1.-smoothstep(9.,13.,distanceToEdge)));
     }`,
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    )
    aura.position.z = -1.86
    for (const o of [screen, aura]) {
      o.userData.transient = true
      o.userData.soft = true
      root.add(o)
    }
    music = score(speakerOut)
    screen.visible = aura.visible = false
  }
  function change(i) {
    channel = (i + channels.length) % channels.length
    const now = clock()
    start[channel] ??= now
    tuning = now
    last = -1
    music.tune(channel)
    voice.stop()
    if (channel === 6) preloadPlates()
    currentShow = ''
    if (remote) showStation()
  }
  function showStation() {
    const program = listing(channel)
    currentShow = program.title
    remote.querySelector('.tv-read').innerHTML =
      '<b>' +
      number(channel) +
      '</b><span>' +
      channels[channel][0] +
      '<small>' +
      currentShow +
      '</small></span>'
    remote.querySelectorAll('.tv-guide button').forEach((el, i) => {
      el.setAttribute('aria-pressed', String(channel === i))
      const now = listing(i)
      el.querySelector('small').textContent = now.title
      el.title = now.title + '  ·  Next  ' + now.next
    })
    remote.querySelector('.tv-live').style.setProperty('--progress', program.t / program.length)
  }
  function powerOff() {
    if (on) {
      music.stop()
      voice.stop()
      screen.visible = aura.visible = false
    }
    on = false
    currentShow = ''
    waiting = false
    speakerOut.destroy()
  }
  function run({ open }) {
    if (!ctx) setup()
    waiting = false
    const el = (remote = document.createElement('div'))
    el.className = 'tv-remote'
    el.role = 'dialog'
    el.setAttribute('aria-label', 'TV remote')
    el.innerHTML =
      btn('leave', 'Walk away and leave TV on', 'Walk away ' + icon('leave')) +
      '<div class="tv-options">' +
      btn('restart', 'Restart program (R)') +
      btn('cc', 'Closed captions (C)') +
      '</div>' +
      '<div class="tv-subtitles"></div><div class="tv-guide" role="group" aria-label="Channel guide" hidden>' +
      channels
        .map(([station, name], i) =>
          btn(
            i,
            'Tune to ' + station,
            '<b>' + number(i) + '</b><span>' + station + '<small>' + name + '</small></span>',
          ),
        )
        .join('') +
      '</div><div class="tv-controls">' +
      btn('prev', 'Previous channel (←)') +
      btn(
        'guide',
        'Channel guide (G)',
        '<span class="tv-read" aria-live="polite"></span><i class="tv-live"></i>' + icon('guide'),
      ) +
      btn('next', 'Next channel (→)') +
      btn('sound', 'Mute TV (M)') +
      btn('power', 'Turn off TV') +
      '</div>'
    const guide = el.querySelector('.tv-guide'),
      guideBtn = el.querySelector('[data-tv=guide]'),
      mute = el.querySelector('[data-tv=sound]')
    function showGuide(show) {
      guide.hidden = !show
      guideBtn.setAttribute('aria-expanded', String(show))
      if (show) {
        showStation()
        guide.children[channel].focus()
      } else guideBtn.focus()
    }
    function showMute() {
      const globalMute = !sound.bus()
      mute.innerHTML = icon(muted || globalMute ? 'mute' : 'sound')
      mute.title = globalMute
        ? 'Enable apartment and TV sound (M)'
        : (muted ? 'Unmute' : 'Mute') + ' TV (M)'
      mute.setAttribute('aria-label', mute.title)
    }
    const cc = el.querySelector('[data-tv=cc]')
    function ccState() {
      cc.setAttribute('aria-pressed', String(showCC))
    }
    ccState()
    showMute()
    if (!on) {
      on = true
      change(channel)
    } else showStation()
    watching = true
    const close = open(
      el,
      () => {
        remote = null
        watching = false
      },
      {
        root,
        center: [0, -1, 0.893],
        width: 62,
        get height() {
          return Math.max(41, 32 / (1 - Math.min(0.55, 132 / window.innerHeight)))
        },
      },
    )
    el.onclick = (e) => {
      let k = e.target.closest('button')?.dataset.tv
      if (k === 'power') {
        powerOff()
        close()
      } else if (k === 'leave') close()
      else if (k === 'guide' || k == null) showGuide(k != null && guide.hidden)
      else if (k === 'cc') {
        showCC = !showCC
        ccState()
        last = -1
      } else if (k === 'restart') {
        start[channel] += listing(channel).t
        change(channel)
      } else if (k === 'sound') {
        if (!sound.bus()) {
          sound.toggle()
          muted = false
        } else muted = !muted
        showMute()
      } else if (k === 'next' || k === 'prev') change(channel + (k === 'next' ? 1 : -1))
      else {
        change(+k)
        showGuide(false)
      }
    }
    el.onkeydown = (e) => {
      const k = e.key.toLowerCase()
      if (k === 'escape' && !guide.hidden) showGuide(false)
      else if (k === 'c') cc.click()
      else if (k === 'r') el.querySelector('[data-tv=restart]').click()
      else if (k === 'e' || (state.mode === 'walk' && ['w', 'a', 's', 'd'].includes(k))) {
        if (!e.repeat) close()
      } else if (k === 'g') showGuide(guide.hidden)
      else if (k === 'm') mute.click()
      else if (/^[0-9]$/.test(k)) {
        change((+k + 9) % 10)
        showGuide(false)
      } else if (k.startsWith('arrow')) {
        let delta = k === 'arrowleft' || k === 'arrowdown' ? -1 : 1
        if (guide.hidden) change(channel + delta)
        else {
          let i = [...guide.children].indexOf(document.activeElement)
          if (k === 'arrowup' || k === 'arrowdown')
            delta *= -1 * (guide.children[1].offsetTop === guide.children[0].offsetTop ? 2 : 1)
          guide.children[(10 + delta + i) % 10].focus()
        }
      } else return
      e.preventDefault()
    }
  }
  function update(dt, camera, state, active) {
    if (!on) return
    const now = clock(),
      time = elapsed()
    // The opposite set leaks quietly through only the sewing-room glass.
    const leak =
      !active && !state.session && !state.beyond && state.mode === 'walk'
        ? Math.max(0, 1 - Math.hypot(camera.position.x - 276.81, camera.position.z - 61.5) / 100) **
          2
        : 0
    const visible =
      (active || leak > 0) &&
      root.visible &&
      !state.beyond &&
      !document.hidden &&
      (!state.solo || state.solo === root || watching)
    if (!visible) {
      if (!waiting) {
        waiting = true
        voice.stop()
        music.stop()
        speakerOut.update(root, camera, state, false, false)
        screen.visible = aura.visible = false
        return true
      }
      return false
    }
    waiting = false
    const d = root.getWorldPosition(here).distanceTo(camera.position)
    projected.copy(here).project(camera)
    const offscreen =
      !watching &&
      (Math.abs(projected.x) > 1.68 || Math.abs(projected.y) > 1.68 || Math.abs(projected.z) > 1)
    const frame = Math.floor(now * (offscreen ? 2 : watching || d < 172 ? 24 : 12))
    const air = programAt(channel, time)
    speakerOut.update(root, camera, state, watching, !muted, leak)
    const listen = !muted && sound.bus()
    const delay = air.t < 0.04 && air.ad
    voice.cue(air.clip, air.sec, listen && !delay)
    if (!listen) music.stop()
    else music.update(time, air.caption ? 0.24 : channel === 8 ? 0.93 : 0.48, air)
    if (!active) {
      screen.visible = aura.visible = false
      return false
    }
    if (last === frame) return false
    last = frame
    if (remote) {
      if (air.title !== currentShow) showStation()
      remote.querySelector('.tv-live').style.setProperty('--progress', air.t / air.length)
    }
    broadcast(ctx, channel, time, Math.max(0, 1 - (now - tuning) * 6), air)
    if (channel === 9 && (watching || !offscreen)) cable(ctx, channel, time)
    const separate = remote && (innerWidth < 620 || innerHeight < 475)
    if (remote) {
      const subtitle = remote.querySelector('.tv-subtitles')
      const text = showCC && separate ? air.caption : ''
      if (subtitle.textContent !== text) subtitle.textContent = text
    }
    if (showCC && !separate && air.caption)
      captions(ctx, air.caption, false)
    screen.visible = true
    aura.visible = state.mode === 'walk' && state.layers.shell && !state.solo
    screen.material.map.needsUpdate = true
    return true
  }
  return {
    update,
    preview(enabled) {
      if (!screen) return
      const prior = [screen.visible, aura.visible]
      screen.visible = aura.visible = enabled && on
      return () => {
        ;[screen.visible, aura.visible] = prior
      }
    },
    reset() {
      powerOff()
      channel = reflected ? 9 : 0
      start = []
      muted = false
      showCC = true
    },
    hit(item) {
      return item === root ? { name: on ? 'TV remote' : 'Watch TV', run } : null
    },
  }
}
