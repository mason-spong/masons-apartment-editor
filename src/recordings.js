// The build inlines these sounds. Cache only decoded audio, and allow
// individual takes to fail independently on browsers without MP3 support.
const clips = import.meta.glob('./foley/*.mp3', { eager: true, query: '?url', import: 'default' })
// Keep the weight of the heel, but taper separate toe knocks before they
// read as another stride. Work once per decoded take, never on the audio thread.
function softenStep(audio, key) {
  const profile = {
    wood: [65, 136, 3500],
    concrete: [27, 96, 2120],
    tile: [34, 94, 2950],
    carpet: [93, 230, 2800],
  }[key]
  if (!profile) return
  const [hold, release, hz] = profile
  const rate = audio.sampleRate
  const k = 1 - Math.exp(-2 * Math.PI * hz / rate)
  for (let ch = 0; ch < audio.numberOfChannels; ch++) {
    const samples = audio.getChannelData(ch)
    let a = 0, b = 0
    for (let i = 0; i < samples.length; i++) {
      a += k * (samples[i] - a)
      b += k * (a - b)
      const ms = i * 1000 / rate
      const t = Math.min(1, Math.max(0, (ms - hold) / (release - hold)))
      const gain = 1 - t * t * (3 - 2 * t)
      samples[i] = b * Math.min(1, ms / 3) * gain
    }
  }
}
let loading
const bins = new Map()
export function preloadFoley(ctx) {
  return (loading ??= (async () => {
    // Avoid issuing the entire sound bank and all its decodes together.
    // A first take for each surface comes before the variations.
    const pending = Object.entries(clips).sort(([a],[b])=>a.slice(-6).localeCompare(b.slice(-6)))
    async function load([name, data]) {
      const key = name
        .split('/')
        .pop()
        .match(/^[a-z]+/)[0]
      const raw = data.startsWith('data:')
        ? Uint8Array.from(atob(data.split(',')[1]), (c) => c.charCodeAt(0)).buffer
        : await (await fetch(data)).arrayBuffer()
      const audio = await ctx.decodeAudioData(raw)
      softenStep(audio, key)
      // Match the loudest 120ms of each take, retaining some natural variance.
      const pcm = audio.getChannelData(0)
      let peak = 0,
        sum = 0,
        level = 0
      const window = Math.round(audio.sampleRate * 0.12)
      for (let i = 0; i < pcm.length; i++) {
        sum += pcm[i] * pcm[i]
        if (i >= window) sum -= pcm[i - window] * pcm[i - window]
        peak = Math.max(peak, Math.abs(pcm[i]))
        level = Math.max(level, sum)
      }
      const scale = Math.min(1.8, 0.23 / Math.max(0.01, peak), 0.032 / Math.sqrt(level / window))
      for (let i = 0; i < pcm.length; i++) pcm[i] *= scale
      if (!bins.has(key)) bins.set(key, [])
      bins.get(key).push(audio)
    }
    async function lane(){
      while(pending.length){
        try {await load(pending.shift())} catch { /* procedural fallback */ }
        await new Promise(resolve=>setTimeout(resolve,12))
      }
    }
    await Promise.all(Array.from({length:4},lane))
  })())
}

export function takeFoley(key) {
  const list = bins.get(key)
  if (!list?.length) return null
  // Keep the last three hits out of rotation, even after changing surface.
  const id = Math.floor(Math.random() * Math.max(1, list.length - 3))
  const sound = list.splice(id, 1)[0]
  list.push(sound)
  return sound
}
