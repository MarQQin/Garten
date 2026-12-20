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
$('soundOption').checked = ready ? garden.settings.sound : prefs.sound !== false
const giftBuild = buildInfo?.channel === 'prod'
$('debugOption').checked = prefs.debug ?? !giftBuild
function applyOptions() {
  setSound($('soundOption').checked)
  $('detailsPanel').hidden = !$('debugOption').checked
  $('growthControls').hidden = !$('debugOption').checked
  if ($('growthControls').hidden) setGrowthSpeed(1)
  const compact = giftBuild && !$('debugOption').checked
  $('githubSync').hidden = compact || !syncEnabled
  $('transfer').hidden = compact
  if (compact) {
    $('syncToken').value = ''
    $('accessDetails').open = false
  }
}
applyOptions()
function changeOptions() {
  applyOptions()
  renderStorage()
  remember(prefKey, {sound, debug: $('debugOption').checked})
}
$('debugOption').onchange = changeOptions
$('soundOption').onchange = () => {
  changeOptions()
  if (ready && !localState.restoring && garden.settings.sound !== sound) {
    garden.settings.sound = sound
    save()
  }
  if (sound) enableAudio()
}
$('soundButton').onclick = () => $('soundOption').click()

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
$('publishedLabel').textContent = 'Veröffentlicht · ' + (channel === 'test' ? 'Test' : 'Geschenk')
field('runningVersion', 'v' + version + ' · ' + (buildInfo?.commit.slice(0,8) ?? 'Arbeitsstand'),
  buildInfo?.dirty ? 'Lokale Änderungen' : location.protocol === 'file:' ? 'Lokale Datei' : location.host)
const fileName = instanceId + '.json'
$('remoteFile').textContent = 'GitHub · ' + fileName
function renderStorage() {
  const {saved, pending, error, loaded} = localState
  const status = $('storageStatus')
  $('gear').classList.toggle('error', !!error)
  status.classList.toggle('error', !!error)
  statusText.textContent = error
  $('switchInstance').disabled = !!(pending || error || !loaded)
  if (error) status.textContent = fixedChannel ? error : error + ' · Wechsel gesperrt'
  else if (pending) status.textContent = 'Speichert lokal …'
  else if (!loaded) status.textContent = 'Lädt lokalen Garten …'
  else if (giftBuild && $('detailsPanel').hidden) {
    status.textContent = syncProblem || localState.sync?.conflictSha ? 'Sicherung bitte prüfen. Details unter „Debug-Informationen“.' :
      !saved ? (remoteFile ? 'Gesicherter Garten verfügbar. Unter „Debug-Informationen“ laden.' : 'Gespeichert wird ab der ersten Handlung.') :
      !localState.sync?.confirmedSha ? 'Auf diesem Gerät gespeichert.' :
      localState.sync.pendingRevision ? 'Auf diesem Gerät gespeichert. Sicherung steht noch aus.' : 'Garten gesichert.'
  }
  else status.textContent = (saved ? 'Lokal gespeichert' : 'Speicherung ab der ersten Handlung') +
    (localState.sync?.pendingRevision ? ' · Revision ' + localState.sync.pendingRevision + ' noch nicht extern gesichert' :
      localState.sync?.confirmedSha ? ' · GitHub-Bestätigung vorhanden' : ' · Keine GitHub-Synchronisation')
  field('localRevision', saved ? 'Revision ' + saved.revision : (loaded ? 'Noch kein Spielstand' : '—'),
    saved ? timeLabel(saved.updated) + ' · Schema ' + saved.schemaVersion : '')
  field('gardenIdentity', loaded && saved ? garden.gardenId : '—')
}
window.addEventListener('garden-storage', renderStorage)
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
$('gear').onclick = () => {
  if (drag || cutting || sowing) return
  $('instance').value = instanceId
  $('instance').onchange()
  renderStorage()
  renderCheck()
  settings.showModal()
  settings.scrollTop = 0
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
  await Promise.all([checkOne('code', getMain), syncEnabled ? runSync('check') : checkOne('data', getRemoteGarden),
    checkPublication()])
  check.at = Date.now()
  remember(checkKey, check)
  checking = false
  renderCheck()
}
