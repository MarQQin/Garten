import { execFileSync } from 'node:child_process'
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export const root = fileURLToPath(new URL('.', import.meta.url))
export function git(...args) {
  return execFileSync('git', args, {cwd:root, encoding:'utf8', windowsHide:true}).trimEnd()
}

export function appFiles(read) {
  const paths = JSON.parse(read('app-files.json'))
  if (!paths.includes('index.html') || paths.some(p => !/^[a-z0-9_-]+\.(html|js|css)$/.test(p))) {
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
  const read = path => git('show', commit + ':' + path)
  const files = appFiles(read)
  const {info, page} = render(read('index.html'), channel, commit)
  if (channel === 'prod' && ref !== 'v' + info.version) throw Error('Tag und App-Version weichen ab')
  const assets = 'assets/' + commit
  mkdirSync(join(dir, assets), {recursive:true})
  const index = page.replace(/(src|href)="([\w-]+\.(?:css|js))"/g, (_, attr, path) => {
    if (!files.includes(path)) throw Error('App-Datei fehlt: ' + path)
    return attr + '="' + assets + '/' + path + '"'
  })
  for (const file of files) {
    if (file !== 'index.html') writeFileSync(join(dir,assets,file), read(file))
  }
  writeFileSync(join(dir,'index.html'), index)
  writeFileSync(join(dir,'version.json'), JSON.stringify(info,null,2))
  console.log(channel, info.version, commit)
}

export function build(dir, main) {
  // Nur vollständig nummerierte, auf main vorhandene Freigaben verwenden.
  const release = git('tag','--merged',main,'--sort=-version:refname')
    .split('\n').find(tag => /^v\d+\.\d+\.\d+$/.test(tag))
  mkdirSync(dir)
  publish(join(dir,'test'), 'test', main)
  if (release) publish(dir, 'prod', release)
  else writeFileSync(join(dir,'index.html'), readFileSync(join(root,'warteseite.html')))
}

if (resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  build(resolve(process.argv[2] || 'dist'), process.argv[3] || 'HEAD')
}
