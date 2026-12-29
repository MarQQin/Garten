// Geräteeinstellungen und zuletzt gelesene Metadaten bleiben ausserhalb des Spielstands.
const settings = $('settings')
const prefKey = fixedChannel ? 'garten:optionen:' + instanceId : 'garten:optionen'
const checkKey = 'garten:abfrage:' + instanceId
function readOption(key) {
  try { return JSON.parse(localStorage.getItem(key)) ?? {} }
  catch { return {} }
}
function remember(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)) }
  catch { $('prefsError').hidden = false }
}
const prefs = readOption(prefKey)
setSound(ready ? garden.settings.sound : prefs.sound !== false)
const giftBuild = buildInfo?.channel === 'prod'
const debugOption = $('debugOption')
debugOption.checked = prefs.debug === true
function applyOptions() {
  const compact = !debugOption.checked
  for (const id of ['observatory', 'detailsPanel', 'growthControls', 'transfer']) $(id).hidden = compact
  $('githubSync').hidden = compact || !syncEnabled
  if (compact) {
    setGrowthSpeed(1)
    $('syncToken').value = ''
    $('accessDetails').open = false
  }
}
applyOptions()
function rememberOptions() {
  remember(prefKey, {sound, debug: debugOption.checked})
}
debugOption.onchange = () => {
  applyOptions()
  rememberOptions()
}
$('soundButton').onclick = () => {
  if (localState.restoring) return
  setSound(!sound)
  rememberOptions()
  if (ready && !localState.restoring && garden.settings.sound !== sound) {
    garden.settings.sound = sound
    save()
  }
  if (sound) enableAudio()
}

const timeLabel = value => value && Number.isFinite(new Date(value).getTime())
  ? new Date(value).toLocaleString('de-CH', {dateStyle:'short', timeStyle:'medium'}) : '—'
function field(id, title, detail) {
  const target = $(id)
  target.textContent = title
  if (detail) {
    const note = document.createElement('small')
    note.textContent = detail
    target.append(note)
  }
}

const channel = fixedChannel ? buildInfo.channel : 'test'
const pagesUrl = fixedChannel ? new URL('./',location.href).href : 'https://marqqin.github.io/Garten/test/'
$('instance').disabled = fixedChannel
$('publishedLabel').textContent = 'Veröffentlicht · ' + ({test:'Test',topf:'Topfgarten'}[channel] ?? 'Geschenk')
field('runningVersion', 'v' + version + ' · ' + (buildInfo?.commit.slice(0,8) ?? 'Arbeitsstand'),
  buildInfo?.dirty ? 'Lokale Änderungen' : location.protocol === 'file:' ? 'Lokale Datei' : location.host)
const fileName = instanceId + '.json'
$('remoteFile').textContent = 'GitHub · ' + fileName
function renderStorage() {
  const {saved, pending, error, loaded, sync} = localState
  const status = $('storageStatus')
  // Ohne Token ist keine Sicherung eingerichtet, also gibt es auch nichts zu melden.
  const backupProblem = syncConfigured && (syncProblem || !!sync?.conflictSha)
  const notice = error ? (loaded ? 'Der Garten konnte nicht gespeichert werden.' : 'Der Garten konnte nicht geöffnet werden.') :
    backupProblem && saved ? 'Der Garten ist hier gespeichert. Die zusätzliche Sicherung muss geprüft werden.' :
    backupProblem ? 'Die zusätzliche Sicherung muss geprüft werden.' : ''
  const output = $('gardenNotice')
  if (output.textContent !== notice) output.textContent = notice
  $('skyClock').classList.toggle('error', !!notice)
  status.classList.toggle('error', !!notice)
  $('switchInstance').disabled = !!(pending || error || !loaded)
  status.textContent = notice || (pending ? 'Der Garten wird gespeichert …' : !loaded ? 'Der Garten wird geöffnet …' :
    !saved ? (remoteFile ? 'Ein gesicherter Garten ist verfügbar.' : 'Der Garten wird automatisch gespeichert, sobald du etwas änderst.') :
    sync?.confirmedSha && !sync.pendingRevision ? 'Dein Garten ist hier gespeichert und zusätzlich gesichert.' :
    sync?.pendingRevision && sync.confirmedSha ? 'Dein Garten ist hier gespeichert. Die zusätzliche Sicherung steht noch aus.' :
    'Dein Garten ist auf diesem Gerät gespeichert.')
  $('storageDetail').textContent = error || (sync?.pendingRevision ? `Revision ${sync.pendingRevision} noch nicht extern gesichert` : '')
  field('localRevision', saved ? 'Revision ' + saved.revision : (loaded ? 'Noch kein Spielstand' : '—'),
    saved ? timeLabel(saved.updated) + ' · Schema ' + saved.schemaVersion +
      (localState.persisted === null ? '' : localState.persisted ? ' · vor Speicherbereinigung geschützt' : ' · nicht vor Speicherbereinigung geschützt') : '')
  field('gardenIdentity', loaded && saved ? garden.gardenId : '—')
}
function renderAudio() {
  const {rebuilds, last, error, muted, steps} = audioLog
  const missing = soundFiles.map(file => file.name).filter(name => !soundBuffers[name])
  field('audioState', (sound ? 'Ein' : 'Aus') + ' · ' + (audio?.state ?? 'noch nicht gestartet'),
    [rebuilds ? rebuilds + '× neu aufgebaut, zuletzt: ' + last : '',
      audio && missing.length ? `${soundFiles.length - missing.length} von ${soundFiles.length} Aufnahmen, es fehlen: ${missing.join(', ')}` : '',
      steps.length ? 'Versuche: ' + steps.join(', ') : '',
      muted && 'Zuletzt stumm: ' + muted, error && 'Letzter Fehler: ' + error]
      .filter(Boolean).join(' · '))
}
window.addEventListener('garden-audio', renderAudio)
window.addEventListener('garden-storage', renderStorage)
renderStorage()
$('instance').onchange = () => {
  const same = $('instance').value === instanceId
  $('switchInstance').hidden = same
  $('switchNote').hidden = same
}
$('switchInstance').onclick = () => {
  if (fixedChannel || localState.pending || localState.error || !ready) return
  const target = new URL(location.href)
  target.searchParams.set('instanz', $('instance').value)
  location.assign(target)
}
function openMaintenance() {
  if (drag || settings.open) return false
  $('instance').value = instanceId
  $('instance').onchange()
  renderStorage()
  renderAudio()
  renderCheck()
  settings.showModal()
  settings.scrollTop = 0
  return true
}
$('closeSettings').onclick = () => settings.close()
settings.onclick = event => {
  if (event.target !== settings || localState.restoring) return
  const box = settings.getBoundingClientRect()
  if (event.clientX < box.left || event.clientX > box.right ||
      event.clientY < box.top || event.clientY > box.bottom) settings.close()
}

// Nur lesende Abfragen. Ein fehlgeschlagener Abruf ersetzt nie den letzten bekannten Stand.
const check = readOption(checkKey)
let checking = false
function renderCheck() {
  const {code, data, published} = check
  const matches = buildInfo?.commit === published?.commit && !buildInfo?.dirty
  field('publishedVersion', published ? 'v' + published.version + ' · ' + published.commit.slice(0,8) : '—',
    check.publishedError || (!published ? 'Noch nicht geprüft' : (matches ? 'Gleicher Stand' :
      fixedChannel ? 'Andere Version' : 'Vergleich mit ' + channel) + ' · ' + timeLabel(published.checked)))
  field('repoVersion', code ? code.sha.slice(0, 8) : '—',
    check.codeError || (code ? 'Commit vom ' + timeLabel(code.date) : 'Noch nicht geprüft'))
  const different = data && ready && localState.saved && data.gardenId !== garden.gardenId
  field('remoteRevision', data ? 'Revision ' + data.revision : '—',
    check.dataError || (data ? timeLabel(data.updated) + ' · ' + data.sha.slice(0, 8) : 'Noch nicht geprüft'))
  for (const [id, result, error] of [['repoVersion', code, check.codeError], ['remoteRevision', data, check.dataError],
    ['publishedVersion', published, check.publishedError]]) {
    if (result && error) {
      const note = document.createElement('small')
      note.textContent = 'Alter Stand vom ' + timeLabel(result.checked)
      $(id).append(note)
    }
  }
  if (different) $('remoteRevision').append(' · Andere Garten-ID')
  $('connection').textContent = navigator.onLine ? 'Netzwerk verfügbar' : 'Offline'
  $('checkRepo').disabled = checking || !navigator.onLine
  $('lastCheck').textContent = checking ? 'GitHub wird abgefragt …' :
    check.at ? 'GitHub-Abfrage ' + timeLabel(check.at) : 'Nur lesender Zugriff'
}
for (const event of ['online', 'offline']) window.addEventListener(event, renderCheck)

async function readJson(url) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 10000)
  try {
    const response = await fetch(url,
      {cache:'no-store', credentials:'omit', signal:controller.signal})
    if (!response.ok) throw new Error('HTTP ' + response.status)
    return await response.json()
  } finally {
    clearTimeout(timer)
  }
}
function github(path) {
  return readJson('https://api.github.com/repos/MarQQin/' + path)
}
async function getPublished() {
  const result = await readJson(pagesUrl + 'version.json?t=' + Date.now())
  if (result.channel !== channel || !/^[a-f0-9]{40}$/.test(result.commit) ||
      !/^\d+\.\d+\.\d+$/.test(result.version)) throw new SyntaxError()
  return {version:result.version, commit:result.commit}
}
async function getMain() {
  const result = await github('Garten/commits/main')
  if (!/^[a-f0-9]{40}$/.test(result.sha)) throw new SyntaxError()
  return {sha:result.sha, date:result.commit.committer.date}
}
async function getRemoteGarden() {
  const file = await github('Garten-data/contents/' + fileName + '?ref=main')
  if (file.encoding !== 'base64' || !file.content || !file.sha) throw new SyntaxError()
  const bytes = Uint8Array.from(atob(file.content), c => c.charCodeAt(0))
  const {revision, updated, gardenId, instance} = JSON.parse(new TextDecoder().decode(bytes))
  if (!Number.isSafeInteger(revision) || revision < 0 || typeof gardenId !== 'string' ||
      !gardenId || instance !== instanceId || !Number.isFinite(new Date(updated).getTime())) throw new SyntaxError()
  return {revision, updated, gardenId, sha:file.sha}
}
async function checkOne(name, read) {
  try {
    check[name] = {...await read(), checked:Date.now()}
    check[name + 'Error'] = ''
  } catch (error) {
    check[name + 'Error'] = error.message === 'HTTP 404' ? 'Nicht gefunden (404)' :
      /^HTTP \d+$/.test(error.message) ? error.message :
      error instanceof SyntaxError ? 'Ungültige Daten' : 'Abruf fehlgeschlagen'
  }
}
$('checkRepo').onclick = async () => {
  checking = true
  renderCheck()
  await Promise.all([checkOne('code', getMain), syncEnabled ? runSync('check') : instanceId === 'topf' ? null : checkOne('data', getRemoteGarden),
    checkPublication()])
  check.at = Date.now()
  remember(checkKey, check)
  checking = false
  renderCheck()
}
