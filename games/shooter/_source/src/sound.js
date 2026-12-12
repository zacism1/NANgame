import { score } from './score.js'
let audible = false,
  context,
  master,
  noise,
  mix,
  music = 0.58,
  mode = 'menu',
  area = 0
export function soundtrack(scene, section = 0) {
  mode = scene
  area = section
  if (!master) return
  master.gain.value = audible && mode !== 'paused' && !document.hidden ? 0.42 : 0
  mix(mode, area, master.gain.value ? music : 0)
}
document.addEventListener('visibilitychange', () => soundtrack(mode, area))
export function enable(enabled, level) {
  if (level !== undefined) music = level / 100
  if (!context) {
    context = new AudioContext()
    master = context.createGain()
    master.connect(context.destination)
    noise = context.createBuffer(1, context.sampleRate * 2, context.sampleRate)
    const data = noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    mix = score(context, master, noise)
  }
  if (context.state !== 'running') context.resume().catch(() => {})
  audible = enabled
  soundtrack(mode, area)
}
function voice(type, from, to, duration, volume, delay = 0) {
  const start = context.currentTime + delay,
    end = start + duration
  const env = context.createGain(),
    node = type === 'noise' ? context.createBufferSource() : context.createOscillator()
  let f
  if (type === 'noise') {
    node.buffer = noise
    const filter = context.createBiquadFilter()
    node.connect(filter).connect(env)
    f = filter.frequency
  } else {
    node.type = type
    f = node.frequency
    node.connect(env)
  }
  f.setValueAtTime(from, start)
  f.exponentialRampToValueAtTime(to, end)
  env.gain.setValueAtTime(0.001, start)
  env.gain.linearRampToValueAtTime(volume, start + 0.009)
  env.gain.exponentialRampToValueAtTime(0.001, end)
  env.connect(master)
  node.start(start)
  node.stop(end)
}
export function sound(id) {
  if (!context || !master.gain.value) return
  switch (id) {
    case 'shoot':
      voice('triangle', 205, 44, 0.17, 0.54)
      voice('noise', 730, 240, 0.65, 0.46, 0.048)
      voice('noise', 5200, 240, 0.31, 0.55)
      voice('sine', 152, 42, 0.32, 0.85)
      break
    case 'step':
      voice('noise', 480, 150, 0.2, 0.28)
      break
    case 'thunder':
      voice('noise', 380, 53, 1.94, 0.48)
      voice('noise', 155, 45, 1.96, 0.45, 0.47)
      voice('sine', 63, 37, 1.91, 0.22, 0.15)
      break
    case 'hall':
      voice('sine', 95, 94, 1.8, 0.038)
      voice('noise', 570, 480, 1.8, 0.033)
      break
    case 'rain':
      voice('noise', 1400, 800, 1.85, 0.055)
      break
    case 'bolt':
      voice('sawtooth', 236, 55, 0.36, 0.16)
      break
    case 'hurt':
      voice('noise', 1800, 110, 0.54, 0.75)
      voice('sine', 97, 37, 0.49, 0.8)
      break
    case 'hit':
      voice('triangle', 1450, 340, 0.13, 0.39)
      break
    case 'reload':
      voice('noise', 3400, 470, 0.21, 0.33)
      voice('noise', 1310, 250, 0.15, 0.46, 0.68)
      voice('noise', 3410, 550, 0.13, 0.44, 0.82)
      break
    case 'loss':
      voice('triangle', 198, 47, 1.45, 0.66)
      break
    case 'win':
    case 'gate':
    case 'pickup':
      if (id === 'gate') {
        voice('noise', 890, 210, 0.86, 0.43)
        voice('triangle', 64, 96, 0.93, 0.21)
        voice('noise', 1570, 116, 0.32, 0.52, 0.9)
      }
      ;[330, 440, 554, 660, 880]
        .slice(0, id === 'win' ? 5 : id === 'gate' ? 3 : 2)
        .forEach((v, i) => voice('triangle', v, v, 0.53, 0.39, i * 0.107))
      break
    default:
      voice('triangle', 612, 246, 0.09, 0.28)
  }
}
