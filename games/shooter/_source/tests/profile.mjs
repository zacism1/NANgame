import { webkit } from 'playwright'
const b = await webkit.launch()
try {
  const p = await b.newPage({
    viewport: { width: 844, height: 390 },
    deviceScaleFactor: 3,
    isMobile: true,
    hasTouch: true,
  })
  p.on('pageerror', console.log)
  await p.addInitScript(() => {
    let calls = 0,
      tri = 0
    window.samples = []
    for (const name of ['drawElements', 'drawArrays']) {
      const proto = WebGL2RenderingContext.prototype
      const fn = proto[name]
      proto[name] = function (...args) {
        calls++
        if (args[0] === 4) tri += args[name === 'drawArrays' ? 2 : 1] / 3
        return fn.apply(this, args)
      }
    }
    requestAnimationFrame(function tick(t) {
      if (calls) window.samples.push({ t, calls, tri })
      calls = tri = 0
      requestAnimationFrame(tick)
    })
  })
  await p.goto(process.env.URL || 'http://localhost:4173/')
  await p.tap('#play')
  await p.waitForFunction(() => samples.length >= 18)
  const stats = await p.evaluate(() => {
    const canvas = document.querySelector('#world')
    const mid = (a) => a.sort((a, b) => a - b)[Math.floor(a.length / 2)]
    const frames = samples.slice(4, 18)
    return {
      frames: frames.length,
      resolution: [canvas.width, canvas.height],
      draws: mid(frames.map((f) => f.calls)),
      triangles: mid(frames.map((f) => f.tri)),
      ms: mid(frames.slice(1).map((f, i) => f.t - frames[i].t)),
      resources: performance
        .getEntriesByType('resource')
        .map((r) => [r.name.split('/').pop(), r.encodedBodySize]),
    }
  })
  console.log(stats)
} finally {
  await b.close()
}
