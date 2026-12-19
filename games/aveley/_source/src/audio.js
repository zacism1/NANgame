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
