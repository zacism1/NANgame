// Original 16-bar score. The bell motif floats over the same chord changes
// throughout the escape, with percussion and bass added as the player advances.
const changes = [
  [38, 53, 57, 64],
  [38, 53, 57, 62],
  [34, 53, 57, 62],
  [34, 50, 53, 60],
  [31, 50, 58, 65],
  [36, 52, 55, 62],
  [33, 52, 55, 62],
  [33, 52, 55, 61],
  [38, 53, 57, 65],
  [36, 52, 55, 64],
  [34, 50, 57, 62],
  [34, 50, 53, 57],
  [31, 50, 53, 58],
  [29, 48, 53, 57],
  [33, 52, 55, 62],
  [33, 49, 55, 64],
]
const motif = [
  [0, 81],
  [6, 77],
  [9, 76],
  [14, 74],
  [21, 69],
  [27, 72],
  [32, 74],
  [44, 69],
  [48, 65],
  [54, 69],
  [64, 79],
  [70, 77],
  [73, 74],
  [78, 69],
  [84, 72],
  [90, 76],
  [96, 74],
  [107, 69],
  [116, 73],
  [128, 77],
  [134, 81],
  [138, 84],
  [144, 83],
  [154, 79],
  [160, 81],
  [166, 77],
  [170, 74],
  [181, 69],
  [192, 70],
  [198, 74],
  [202, 79],
  [208, 81],
  [218, 77],
  [224, 76],
  [230, 74],
  [240, 73],
  [252, 69],
]
const notes = new Map(motif)
const freq = (n) => 440 * 2 ** ((n - 69) / 12)
export function score(ctx, master, noise) {
  const volume = ctx.createGain(),
    room = ctx.createDelay(),
    returnGain = ctx.createGain()
  const tone = ctx.createBiquadFilter()
  const duration = 60 / 92 / 4
  tone.frequency.value = 2100
  tone.Q.value = 0.1
  volume.gain.value = 0
  volume.connect(master)
  room.delayTime.value = duration * 3
  returnGain.gain.value = 0.29
  room.connect(tone).connect(returnGain)
  returnGain.connect(room)
  returnGain.connect(volume)
  let scene = 'menu',
    area = 0,
    tick = 0,
    next = 0,
    clock
  function play(type, time, hz, amp, attack, decay, drop = 1, echo = false) {
    const env = ctx.createGain()
    const end = time + attack + decay
    const node = type === 'noise' ? ctx.createBufferSource() : ctx.createOscillator()
    let pitch
    if (type === 'noise') {
      node.buffer = noise
      const filter = ctx.createBiquadFilter()
      filter.type = 'bandpass'
      filter.Q.value = 0.72
      node.connect(filter).connect(env)
      pitch = filter.frequency
    } else {
      node.type = type
      pitch = node.frequency
      node.connect(env)
    }
    pitch.setValueAtTime(hz, time)
    if (drop !== 1) pitch.exponentialRampToValueAtTime(hz * drop, time + decay * 0.64)
    env.gain.setValueAtTime(0, time)
    env.gain.linearRampToValueAtTime(amp, time + attack)
    env.gain.exponentialRampToValueAtTime(0.0001, end)
    env.connect(volume)
    if (echo) env.connect(room)
    node.start(time)
    node.stop(end + 0.01)
  }
  function bar(time, step) {
    const beat = step % 16,
      chord = changes[Math.floor(step / 16)]
    const live = scene === 'play'
    if (!beat) {
      for (const note of chord.slice(1)) {
        play('triangle', time, freq(note) * 0.997, 0.066, 0.51, 3.4)
        play('sine', time, freq(note) * 1.003, 0.091, 0.68, 3.5)
      }
      play('sine', time, freq(chord[0]), 0.235, 0.1, 3.5)
    }
    if (notes.has(step)) {
      const f = freq(notes.get(step))
      play('sine', time, f, 0.108, 0.012, 1.68, 1, true)
      play('sine', time, f * 2.007, 0.028, 0.005, 0.52)
      play('triangle', time, f / 2, 0.044, 0.028, 1.18)
    }
    if (!live) return
    if ([0, 3, 6, 8, 11, 14].includes(beat)) {
      const f = freq(chord[0] + (beat === 11 ? 19 : 12))
      play('triangle', time, f, 0.185, 0.009, 0.29)
      play('sine', time, f * 2, 0.057, 0.027, 0.23)
    }
    if ([0, 6, 10].includes(beat) || (area === 2 && beat === 14)) {
      play('sine', time, 128, 0.52, 0.006, 0.38, 0.34)
      play('noise', time, 680, 0.16, 0.002, 0.12, 0.31)
    }
    if (beat % 8 === 4) {
      play('noise', time, 1940, 0.14, 0.006, 0.21, 0.49, true)
      play('triangle', time, 204, 0.09, 0.004, 0.17, 0.61)
    }
    if (beat % 4 === 2 || (area > 0 && beat % 2 === 0)) play('noise', time, 6500, 0.052, 0.001, 0.078)
    if (area === 2 && beat % 2 === 1)
      play('triangle', time, freq(chord[1 + (step % 3)]), 0.083, 0.008, 0.22, 1, true)
  }
  function schedule() {
    if (next < ctx.currentTime) next = ctx.currentTime + 0.04
    while (next < ctx.currentTime + 0.38) {
      bar(next, tick)
      next += duration
      tick = (tick + 1) % 256
    }
  }
  function mix(mode, level, gain) {
    scene = mode
    area = level
    const amount = mode === 'paused' || document.hidden ? 0 : gain * (mode === 'play' ? 1 : 0.67)
    volume.gain.setTargetAtTime(amount, ctx.currentTime, 0.055)
    if (amount && !clock) {
      next = ctx.currentTime + 0.025
      schedule()
      clock = setInterval(schedule, 90)
    } else if (!amount && clock) {
      clearInterval(clock)
      clock = null
    }
  }
  return mix
}
