import { touch, viewport } from './viewport.js'
import * as T from 'three'
import { character, headModel, loadTex, put } from './models.js'

export function lighting(scene) {
  scene.add(new T.HemisphereLight(0xfff4ee, 0xaabcee, 1.38))
  put(scene, new T.DirectionalLight(0xffdec7, 1.64), -3, 3, 4)
  put(scene, new T.DirectionalLight(0x8adeff, 2.8), 3, 3, -4)
}
export function engine(canvas) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: false,
    antialias: !touch,
    powerPreference: 'high-performance',
  })
  renderer.shadowMap.type = T.PCFShadowMap
  const viewer = new T.Scene(),
    studioCam = new T.PerspectiveCamera(32, 1, 0.015, 20)
  const hudScene = new T.Scene(),
    hudCam = new T.PerspectiveCamera(38, 1, 0.01, 8)
  lighting(viewer)
  lighting(hudScene)
  hudScene.add(new T.AmbientLight(0xffebdf, 1.7))
  put(viewer, new T.DirectionalLight(0xffb15a, 1.35), -3, 1, -1)
  const sky = loadTex('sky')
  viewer.background = sky
  const actors = []
  const portrait = put(hudScene, headModel(0))
  hudCam.position.z = 2.01
  let w,
    h,
    limit = 1,
    scale = 1,
    frames = 0,
    duration = 0,
    fast = 0
  function drawSize() {
    const dpr = limit * scale
    if (
      renderer.getPixelRatio() !== dpr ||
      canvas.width !== Math.floor(w * dpr) ||
      canvas.height !== Math.floor(h * dpr)
    ) {
      renderer.setDrawingBufferSize(w, h, dpr)
    }
  }
  // Measure sustained frame cost to avoid changing resolution on isolated hitches.
  function adapt(dt) {
    if (!touch || dt <= 0) return
    frames++
    duration += dt
    if (duration < 1.25) return
    const fps = frames / duration
    frames = duration = 0
    fast = fps > 55 ? fast + 1 : 0
    const previous = scale
    if (fps < 41) scale = Math.max(0.7, scale - 0.1)
    if (fast >= 4) {
      scale = Math.min(1, scale + 0.05)
      fast = 0
    }
    if (previous !== scale) drawSize()
  }
  function resize(quality, shadows) {
    w = viewport.width
    h = viewport.height
    renderer.shadowMap.enabled = shadows
    limit = Math.min(
      devicePixelRatio,
      quality ? (touch ? 1.5 : 1.75) : 1,
      Math.sqrt((quality ? (touch ? 1150000 : 2150000) : 780000) / (w * h)),
    )
    drawSize()
    studioCam.aspect = w / h
    studioCam.position.set(0, 1.69, Math.max(2.6, (1.51 * h) / w))
    studioCam.updateProjectionMatrix()
    sky.repeat.set(Math.min(0.96, (0.3 * w) / h), 0.88)
    sky.offset.set(0.05, 0)
  }
  function show(index, angle, time, result = false) {
    const landscape = w / h > 1.1
    studioCam.position.x = result && landscape ? 0.145 * studioCam.aspect * studioCam.position.z : 0
    studioCam.position.y = result && !landscape ? 1.34 : 1.69
    if (!actors[index]) {
      actors[index] = character(index)
      viewer.add(actors[index].root)
    }
    actors.forEach((a, i) => (a.root.visible = i === index))
    const a = actors[index]
    a.root.rotation.y = angle + 0.1 * Math.sin(time)
    a.body.position.y = 0.009 * Math.sin(time * 2)
    a.head.rotation.x = 0.025 * Math.sin(time * 2.4)
    a.head.rotation.y = 0.055 * Math.cos(time * 1.2)
    renderer.render(viewer, studioCam)
  }
  function drawPortrait(bounds, yaw, hurt, t) {
    const { left, bottom, width } = bounds
    portrait.rotation.y = 0.17 * Math.sin(t * 1.7) - yaw
    portrait.rotation.z = hurt * 0.23
    renderer.autoClear = false
    renderer.setViewport(left, h - bottom, width, width)
    renderer.setScissor(left, h - bottom, width, width)
    renderer.setScissorTest(true)
    renderer.clearDepth()
    renderer.render(hudScene, hudCam)
    renderer.setScissorTest(false)
    renderer.setViewport(0, 0, w, h)
    renderer.autoClear = true
  }
  return { renderer, adapt, show, resize, drawPortrait }
}
