import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { resolve, extname, sep } from 'node:path'
export async function serve(directory = 'dist') {
  const root = resolve(directory)
  const server = createServer(async (req, res) => {
    const p = resolve(
      root,
      '.' + new URL(req.url, 'http://localhost').pathname.replace(/\/$/, '/index.html'),
    )
    if (!p.startsWith(root + sep)) {
      res.writeHead(404)
      res.end()
      return
    }
    try {
      const body = await readFile(p)
      res.setHeader(
        'content-type',
        {
          '.html': 'text/html',
          '.js': 'text/javascript',
          '.css': 'text/css',
          '.woff2': 'font/woff2',
          '.webp': 'image/webp',
          '.jpg': 'image/jpeg',
          '.png': 'image/png',
          '.svg': 'image/svg+xml',
        }[extname(p)] || 'application/octet-stream',
      )
      res.end(body)
    } catch {
      res.writeHead(404)
      res.end()
    }
  })
  await new Promise((done) => server.listen(0, '127.0.0.1', done))
  return { server, url: 'http://127.0.0.1:' + server.address().port + '/' }
}
