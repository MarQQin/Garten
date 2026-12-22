import { createServer } from 'node:http'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { root, git, render, appFiles } from './build.mjs'

const read = file => readFileSync(join(root,file), 'utf8')
const types = {html:'text/html', css:'text/css', js:'text/javascript', json:'application/json'}
const port = 5173

function serve(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  if (!['localhost','127.0.0.1','[::1]'].some(host => req.headers.host === host + ':' + port)) {
    return res.writeHead(403).end()
  }
  if (!['GET','HEAD'].includes(req.method)) return res.writeHead(405).end()
  const file = req.url.split('?')[0].slice(1) || 'index.html'
  try {
    const files = appFiles(read)
    if (!files.includes(file) && file !== 'version.json') return res.writeHead(404).end()
    let content
    if (file === 'index.html' || file === 'version.json') {
      const dirty = !!git('status','--porcelain','--',...files,'app-files.json')
      const {info,page} = render(read('index.html'),'dev',git('rev-parse','HEAD'),dirty)
      content = file === 'index.html' ? page : JSON.stringify(info)
    } else content = readFileSync(join(root,file))
    res.setHeader('Content-Type', file.endsWith('.wav')?'audio/wav':types[file.split('.').pop()] + '; charset=utf-8')
    res.end(content)
  } catch (err) {
    console.error(err.message)
    res.writeHead(500).end('Lokaler Build fehlgeschlagen')
  }
}

createServer(serve).listen(port, '127.0.0.1', () => console.log('Garten auf http://localhost:5173/'))
