// Share decoded images across gameplay, portraits and the character viewer.
// A failed request must not leave a permanently empty Three.js texture.
const decoded = new Map()
const pending = new Map()
const images = [
  'zac',
  'warden',
  'patrol',
  'portrait',
  'nan',
  'smile',
  'forest',
  'botany',
  'regalia',
  'silk',
]
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

async function read(name) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const img = new Image()
    img.decoding = 'async'
    let timeout
    try {
      img.src = './assets/' + name + '.webp' + (attempt ? '?retry=' + attempt : '')
      await Promise.race([
        img.decode(),
        new Promise((_, reject) => {
          timeout = setTimeout(() => reject(new Error('Timed out loading ' + name)), 10000)
        }),
      ])
      if (!img.naturalWidth) throw new Error('Empty image ' + name)
      decoded.set(name, img)
      return
    } catch (error) {
      img.removeAttribute('src')
      if (attempt === 2) throw error
      await delay(250 * (attempt + 1))
    } finally {
      clearTimeout(timeout)
    }
  }
}

export function preload(report = () => {}) {
  let done = 0
  return Promise.all(
    images.map(async (name) => {
      if (!decoded.has(name)) {
        if (!pending.has(name))
          pending.set(
            name,
            read(name).finally(() => pending.delete(name)),
          )
        await pending.get(name)
      }
      report(++done, images.length)
    }),
  )
}
export function imageFor(name) {
  if (!decoded.has(name)) throw new Error('Missing image ' + name)
  return decoded.get(name)
}
