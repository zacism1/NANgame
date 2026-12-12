// If iOS is locked upright, rotate only the play surface. Native landscape
// always takes precedence, including either direction of device rotation.
export const touch = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0
let manual = false
export const viewport = { width: innerWidth, height: innerHeight, turned: false }
export function toggleSideways() {
  manual = !manual
}
export function measure(inGame) {
  const w = document.documentElement.clientWidth,
    h = window.innerHeight
  const turned = inGame && manual && w < h
  viewport.turned = turned
  viewport.width = turned ? h : w
  viewport.height = turned ? w : h
  const body = document.body
  body.classList.toggle('turned', turned)
  body.style.setProperty('--play-width', viewport.width + 'px')
  body.style.setProperty('--play-height', viewport.height + 'px')
  const button = document.getElementById('rotate')
  button.hidden = !touch || w >= h
  button.setAttribute('aria-label', turned ? 'Switch to upright view' : 'Switch to sideways view')
}
export function playPoint(e) {
  return viewport.turned ? [e.clientY, viewport.height - e.clientX] : [e.clientX, e.clientY]
}
export function playRect(el) {
  const r = el.getBoundingClientRect()
  return viewport.turned ? { left: r.top, bottom: viewport.height - r.left, width: r.height } : r
}
