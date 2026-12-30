import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export const root = fileURLToPath(new URL('.', import.meta.url))
export function git(...args) {
  return execFileSync('git', args, {cwd:root, encoding:'utf8', windowsHide:true}).trimEnd()
}

export function appFiles(read) {
  const paths = JSON.parse(read('app-files.json'))
  if (!paths.includes('index.html') || paths.some(p => !/^[a-z0-9_-]+\.(html|js|css|wav)$/.test(p))) {
    throw Error('Ungültige Liste der App-Dateien')
  }
  return paths
}

export function render(html, channel, commit, dirty = false) {
  const version = html.match(/<meta name="app-version" content="(\d+\.\d+\.\d+)">/)?.[1]
  if (!version || !/^[a-f0-9]{40}$/.test(commit)) throw Error('Versionsangabe fehlt')
  const info = {version, channel, commit, dirty}
  const meta = '<meta name="app-build" content=\'' + JSON.stringify(info) + '\'>'
  return {info, page:html.replace('<title>', meta + '\n<title>')}
}

function publish(dir, channel, ref) {
  const commit = git('rev-parse', ref + '^{commit}')
  const load = file => execFileSync('git', ['show', commit + ':' + file], {cwd:root, windowsHide:true})
  const info = bundle(dir, channel, commit, load)
  if (channel === 'prod' && ref !== 'v' + info.version) throw Error('Tag und App-Version weichen ab')
  console.log(channel, info.version, commit)
}

// load liefert den Inhalt einer Projektdatei als Buffer. Tests bauen damit den Arbeitsstand.
export function bundle(dir, channel, commit, load) {
  const read = path => load(path).toString('utf8')
  const files = appFiles(read)
  const {info, page} = render(read('index.html'), channel, commit)
  const assets = 'assets/' + commit
  mkdirSync(join(dir, assets), {recursive:true})
  let index = page.replace(/(src|href)="([\w-]+\.(?:css|js|wav))"/g, (_, attr, path) => {
    if (!files.includes(path)) throw Error('App-Datei fehlt: ' + path)
    return attr + '="' + assets + '/' + path + '"'
  })
  const hashes = {}
  function asset(path, content) {
    writeFileSync(join(dir,path), content)
    hashes[path] = createHash('sha256').update(content).digest('hex')
  }
  for (const file of files) {
    if (file !== 'index.html') asset(assets + '/' + file, load(file))
  }
  if (files.includes('pwa.js')) {
    const name = {test:'Garten Test',topf:'Topfgarten'}[channel] ?? 'Garten'
    const icons = [180,192,512].map(size => {
      const file = 'icon-' + size + '.png'
      const src = assets + '/' + file
      asset(src, load(file))
      return {src, sizes:size + 'x' + size, type:'image/png'}
    })
    // Android füllt damit die ganze Icon-Form. Ohne maskable liegt das Bild klein auf einem weissen Kreis.
    const android = 'icon-android-512.png'
    let picture
    try { picture = load(android) }
    // Geschenk-Tags bis 2.17.1 enthalten die Datei noch nicht.
    catch (error) { if (channel !== 'prod') throw error }
    if (picture) {
      const src = assets + '/' + android
      asset(src, picture)
      icons.push({src, sizes:'512x512', type:'image/png', purpose:'maskable'})
    }
    index = index.replace('<title>', [
      '<link rel="manifest" href="manifest.webmanifest">',
      '<link rel="apple-touch-icon" href="' + icons[0].src + '">',
      '<link rel="icon" href="' + icons[1].src + '">',
      '<meta name="mobile-web-app-capable" content="yes">',
      '<meta name="apple-mobile-web-app-capable" content="yes">',
      '<meta name="apple-mobile-web-app-title" content="' + name + '">',
      '<title>'
    ].join('\n'))
    asset('manifest.webmanifest', JSON.stringify({
      name, short_name:name, lang:'de', id:'./', scope:'./', start_url:'./',
      display:'standalone', background_color:'#eed9b5', theme_color:'#345f50', icons
    },null,2))
  }
  asset('index.html', index)
  if (files.includes('pwa.js')) {
    const config = 'const bundle = ' + JSON.stringify({...info, hashes}) + ';\n'
    writeFileSync(join(dir,'sw.js'), config + read('sw.js'))
  }
  writeFileSync(join(dir,'version.json'), JSON.stringify(info,null,2))
  return info
}

export function build(dir, main) {
  // Nur vollständig nummerierte, auf main vorhandene Freigaben verwenden.
  const release = git('tag','--merged',main,'--sort=-version:refname')
    .split('\n').find(tag => /^v\d+\.\d+\.\d+$/.test(tag))
  mkdirSync(dir)
  publish(join(dir,'test'), 'test', main)
  publish(join(dir,'topf'), 'topf', main)
  if (release) publish(dir, 'prod', release)
  else writeFileSync(join(dir,'index.html'), readFileSync(join(root,'warteseite.html')))
}

if (resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  build(resolve(process.argv[2] || 'dist'), process.argv[3] || 'HEAD')
}
