import { abs, min } from './math.js'
export function engine() {
  let ctx,
    master,
    engine,
    filter,
    tones = [],
    enabled = true
  try {
    enabled = localStorage.getItem('aveley-sound') !== 'off'
  } catch {}
  function init() {
    if (!window.AudioContext) return
    if (ctx) {
      ctx.resume().catch(() => {})
      return
    }
    ctx = new AudioContext()
    master = ctx.createGain()
    master.connect(ctx.destination)
    engine = ctx.createGain()
    engine.gain.value = 0
    filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 190
    engine.connect(filter)
    filter.connect(master)
    for (let i = 0; i < 4; i++) {
      const o = ctx.createOscillator()
      o.type = i % 2 ? 'triangle' : 'sawtooth'
      o.connect(engine)
      o.start()
      tones.push(o)
    }
    master.gain.value = enabled ? 0.36 : 0
  }
  function volume(play) {
    if (ctx) master.gain.setTargetAtTime(play && enabled ? 0.36 : 0, ctx.currentTime, 0.024)
  }
  function chime(key) {
    if (!ctx || !enabled) return
    const pitches =
      key === 'won'
        ? [440, 554, 659, 880, 1108]
        : key === 'star'
          ? [660, 880]
          : key === 'bump'
            ? [61]
            : [165, 220]
    pitches.forEach((f, i) => {
      const o = ctx.createOscillator(),
        g = ctx.createGain(),
        t = ctx.currentTime + i * 0.093
      o.frequency.value = f
      o.type = 'sine'
      o.connect(g)
      g.connect(master)
      g.gain.setValueAtTime(0.28, t)
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.39)
      o.start(t)
      o.stop(t + 0.42)
    })
  }
  let noise
  function crash(kind) {
    if (!ctx || !enabled) return
    if (!noise) {
      noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
      const signal = noise.getChannelData(0)
      for (let i = 0; i < signal.length; i++) signal[i] = Math.random() * 2 - 1
    }
    function burst(delay, hz, length, level) {
      const source = ctx.createBufferSource(),
        filter = ctx.createBiquadFilter(),
        gain = ctx.createGain()
      const t = ctx.currentTime + delay
      source.buffer = noise
      filter.type = 'bandpass'
      filter.frequency.setValueAtTime(hz, t)
      filter.frequency.exponentialRampToValueAtTime(hz * 0.3, t + length)
      gain.gain.setValueAtTime(level, t)
      gain.gain.exponentialRampToValueAtTime(0.001, t + length)
      source.connect(filter).connect(gain).connect(master)
      source.start(t)
      source.stop(t + length)
    }
    chime('bump')
    if (kind === 'house') {
      burst(0, 370, 0.91, 2.9)
      burst(0.04, 5800, 0.51, 0.67)
      for (let j = 0; j < 7; j++) burst(0.18 + j * 0.072, 630 + j * 193, 0.26, 0.85 - j * 0.09)
    } else {
      burst(0, 1320, 0.27, 1.39)
      burst(0.08, 710, 0.22, 1.14)
      burst(0.2, 3050, 0.85, 0.37)
    }
  }
  function update(s, gas) {
    if (!ctx) return
    const t = ctx.currentTime,
      sp = abs(s.car.speed),
      rpm = 33 + min(3, Math.floor(sp / 8)) * 8 + (sp % 8) * 9 + (gas ? 13 : 0)
    engine.gain.setTargetAtTime(s.mode === 'car' ? 0.082 + (gas ? 0.066 : 0) : 0, t, 0.095)
    tones.forEach((o, i) => o.frequency.setTargetAtTime(rpm * [0.5, 0.99, 1.014, 2][i], t, 0.08))
    filter.frequency.setTargetAtTime(110 + rpm * 1.82, t, 0.13)
  }
  return {
    init,
    volume,
    chime,
    crash,
    update,
    get enabled() {
      return enabled
    },
    toggle() {
      init()
      enabled = !enabled
      volume(true)
      try {
        localStorage.setItem('aveley-sound', enabled ? 'on' : 'off')
      } catch {}
    },
  }
}
