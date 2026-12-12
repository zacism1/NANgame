// If iOS is locked upright, rotate only the play surface. Native landscape
// always takes precedence, including either direction of device rotation.
export const touch = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0
let manual = false
let zoom = 1,
  left = 0,
  top = 0
export const viewport = { width: innerWidth, height: innerHeight, turned: false }
export function toggleSideways() {
  manual = !manual
}
export function measure(inGame) {
  // Safari may still magnify the page despite the viewport meta tag. Keep
  // the game framed in the visible part of the page, independent of WebGL DPR.
  const visual = window.visualViewport
  const scale = touch && (inGame || zoom > 1) && visual?.scale > 1.01 ? visual.scale : 1
  const w = scale > 1 ? Math.round(visual.width * scale) : document.documentElement.clientWidth
  const h = scale > 1 ? Math.round(visual.height * scale) : window.innerHeight
  if (!w || !h) return
  zoom = scale
  left = zoom > 1 ? visual.offsetLeft : 0
  top = zoom > 1 ? visual.offsetTop : 0
  const turned = inGame && manual && w < h
  viewport.turned = turned
  viewport.width = turned ? h : w
  viewport.height = turned ? w : h
  const body = document.body
  body.style.width = zoom > 1 ? w + 'px' : ''
  body.style.height = zoom > 1 ? h + 'px' : ''
  body.style.transform = zoom > 1 ? `translate(${left}px, ${top}px) scale(${1 / zoom})` : ''
  body.classList.toggle('turned', turned)
  body.style.setProperty('--play-width', viewport.width + 'px')
  body.style.setProperty('--play-height', viewport.height + 'px')
  const button = document.getElementById('rotate')
  button.hidden = !touch || w >= h
  button.setAttribute('aria-label', turned ? 'Switch to upright view' : 'Switch to sideways view')
  fitDialog()
}
// A modal dialog lives in the browser's top layer, outside the body's transform.
export function fitDialog() {
  const modal = document.getElementById('modal')
  if (!modal.open) return
  if (zoom === 1) {
    modal.style.translate = modal.style.scale = ''
    return
  }
  const x = modal.offsetLeft + modal.offsetWidth / 2
  const y = modal.offsetTop + modal.offsetHeight / 2
  modal.style.translate = `${left + x / zoom - x}px ${top + y / zoom - y}px`
  modal.style.scale = String(1 / zoom)
}
export function playPoint(e) {
  const x = (e.clientX - left) * zoom
  const y = (e.clientY - top) * zoom
  return viewport.turned ? [y, viewport.height - x] : [x, y]
}
export function playRect(el) {
  const r = el.getBoundingClientRect()
  const [x, y] = playPoint({ clientX: r.left, clientY: viewport.turned ? r.top : r.bottom })
  return { left: x, bottom: y, width: (viewport.turned ? r.height : r.width) * zoom }
}
