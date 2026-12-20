// Der Build stellt "bundle" mit Kanal, Commit und Dateiprüfsummen voran.
const base = self.registration.scope
const prefix = 'garten:app:' + base + ':'
const cacheName = prefix + bundle.commit
const paths = Object.keys(bundle.hashes)
const urls = new Map(paths.map(path => [new URL(path,base).href, path]))

async function download(path) {
  const url = new URL(path,base)
  url.searchParams.set('build',bundle.commit)
  const response = await fetch(url, {cache:'no-store', credentials:'omit', redirect:'error'})
  if (!response.ok) throw Error('Download fehlgeschlagen: ' + path)
  const digest = await crypto.subtle.digest('SHA-256', await response.clone().arrayBuffer())
  const hex = Array.from(new Uint8Array(digest), n => n.toString(16).padStart(2,'0')).join('')
  if (hex !== bundle.hashes[path]) throw Error('Abweichender Build: ' + path)
  return response
}

async function ensureCache() {
  const cache = await caches.open(cacheName)
  const missing = await missingPaths(cache)
  const responses = await Promise.all(missing.map(download))
  await Promise.all(missing.map((path,i) => cache.put(new URL(path,base).href,responses[i])))
}

async function missingPaths(cache) {
  const entries = new Set((await cache.keys()).map(request => request.url))
  return paths.filter(path => !entries.has(new URL(path,base).href))
}

self.addEventListener('install', event => event.waitUntil(ensureCache()))

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    await self.clients.claim()
    for (const key of await caches.keys()) {
      if (key.startsWith(prefix) && key !== cacheName) await caches.delete(key)
    }
  })())
})

self.addEventListener('fetch', event => {
  const request = event.request
  if (request.method !== 'GET' || !request.url.startsWith(base)) return
  const url = new URL(request.url)
  url.search = ''
  const path = url.href === base ? 'index.html' : urls.get(url.href)
  // Keine fremden Pfade, GitHub-Abfragen oder Versionsinformationen abfangen.
  if (!path) return
  event.respondWith((async () => {
    const cache = await caches.open(cacheName)
    const key = new URL(path,base).href
    const cached = await cache.match(key)
    if (cached) return cached
    try {
      const response = await download(path)
      await cache.put(key,response.clone())
      return response
    } catch {
      // Bei verworfenem Cache kann online schon eine neuere Version bereitliegen.
      return fetch(request)
    }
  })())
})

self.addEventListener('message', event => {
  const reply = event.ports[0]
  if (!reply) return
  event.waitUntil((async () => {
    try {
      if (event.data === 'repair') await ensureCache()
      const complete = !(await missingPaths(await caches.open(cacheName))).length
      reply.postMessage({complete, commit:bundle.commit, version:bundle.version})
      if (event.data === 'activate' && complete) await self.skipWaiting()
    } catch {
      reply.postMessage({complete:false})
    }
  })())
})
