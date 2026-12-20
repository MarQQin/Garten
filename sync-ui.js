// Gleiches Schlüsselschema wie vor dem iPad-Ausbau. Bestehende dev-Zugänge bleiben gültig.
const accessKey = key + ':zugang'
const syncLock = key + '-github'
let syncBusy = false, syncConfigured = false, autoEnabled = false, syncStarted = false
let lastLocalRevision, syncRetry = 0, syncTimer, syncDeadline
let syncPaused = false

function accessRecord(change) {
  return new Promise((resolve,reject) => {
    const tx = db.transaction('states',change ? 'readwrite' : 'readonly')
    const store = tx.objectStore('states')
    const request = store.get(accessKey)
    let result
    request.onsuccess = () => {
      result = request.result
      if (!change) return
      result = change(result)
      if (result) store.put(result,accessKey)
      else store.delete(accessKey)
    }
    tx.oncomplete = () => resolve(result)
    tx.onabort = () => reject(new SyncError('Zugang konnte nicht lokal gelesen oder gespeichert werden.'))
  })
}

// Transaktionen bleiben kurz. Zwischen Lesen und Bestätigen dürfen neue Gesten gespeichert werden.
function updateSyncMeta(change) {
  return new Promise((resolve,reject) => {
    const tx = db.transaction('states','readwrite',{durability:'strict'})
    const store = tx.objectStore('states')
    const read = store.get(key)
    const metadata = store.get(syncKey)
    let next, error
    metadata.onsuccess = () => {
      try {
        const current = read.result
        const meta = metadata.result
        if (!current || current.gardenId !== meta?.gardenId ||
            JSON.stringify(current) !== JSON.stringify(localState.saved)) {
          throw new SyncError('Anderer lokaler Stand. Bitte Tabs prüfen und neu laden.')
        }
        next = change(meta,current,store)
        store.put(next,syncKey)
      } catch (reason) {
        error = reason
        tx.abort()
      }
    }
    tx.onabort = () => reject(error || new SyncError('Lokale Synchronisationsdaten nicht gespeichert.'))
    tx.oncomplete = () => {
      localState.sync = next
      storageChanged()
      resolve(next)
    }
  })
}

function syncReport(message, problem = false) {
  syncProblem = problem
  $('syncReport').textContent = message
  $('syncReport').classList.toggle('error',problem)
}

function renderSync() {
  const {saved,sync} = localState
  const busy = syncBusy || !transferEnabled()
  const known = !!sync?.confirmedSha
  const online = navigator.onLine
  $('syncLast').textContent = known ? 'Bestätigt: Revision ' + sync.confirmedRevision +
    ' · ' + timeLabel(sync.confirmedAt) + ' · SHA ' + sync.confirmedSha.slice(0,8) :
    'Noch keine bestätigte GitHub-Fassung'
  $('gear').classList.toggle('syncAlert',syncProblem || !!sync?.conflictSha ||
    (!!sync?.pendingRevision && autoEnabled && Date.now() - saved.updated > 300000))
  $('inspectRemote').disabled = busy || !online
  $('syncNow').disabled = busy || !online || !syncConfigured || !saved || !known || !!sync?.conflictSha
  $('prepareGift').hidden = !giftBuild || remoteFile !== null || !syncConfigured || !!saved || !!sync
  $('prepareGift').disabled = busy || !online
  $('createRemote').hidden = remoteFile !== null || known || !saved || !!sync?.conflictSha
  $('createRemote').disabled = busy || !syncConfigured || !online
  // Ein Revert kann die bestätigte Datei-SHA wiederherstellen, während
  // der lokale Konflikt weiterhin eine bewusste Entscheidung erfordert.
  $('loadRemote').hidden = !remoteFile || (remoteFile.sha === sync?.confirmedSha && !sync?.conflictSha) ||
    (known && remoteFile.state.gardenId !== saved?.gardenId)
  $('loadRemote').disabled = busy || !online
  $('saveToken').disabled = $('forgetToken').disabled = $('autoSync').disabled = busy
  $('forgetToken').hidden = $('autoLabel').hidden = !syncConfigured
  $('accessLabel').textContent = syncConfigured ? 'Token hinterlegt · Zugang verwalten' : 'GitHub-Zugang einrichten'
  $('autoSync').checked = autoEnabled
  if (giftBuild) renderStorage()
}

function showRemote(remote) {
  remoteFile = remote
  if (remote) {
    const {revision,updated,gardenId} = remote.state
    check.data = {revision,updated,gardenId,sha:remote.sha,checked:Date.now()}
    check.dataError = ''
  } else check.dataError = 'Nicht gefunden (404)'
  remember(checkKey,check)
  renderCheck()
}

async function protectConflict(remote) {
  await updateSyncMeta((meta,current,store) => {
    if (meta.conflictSha !== remote.sha) {
      for (const [source,value] of [['lokalem Konflikt',current],['GitHub-Konflikt',remote.state]]) {
        store.add(value,backupPrefix + Date.now() + ':' + source + ':' + value.revision + ':' + crypto.randomUUID())
      }
    }
    return {...meta,conflictSha:remote.sha}
  })
  throw new SyncError('Abweichender GitHub-Stand. Beide Fassungen liegen unter Sicherungskopien. Upload gesperrt.')
}

async function confirmRemote(remote) {
  const meta = await updateSyncMeta((previous,current) => acknowledged(previous,current,remote))
  showRemote(remote)
  syncReport(meta.pendingRevision ? 'Weitere lokale Änderungen sind offen.' : 'Stand bestätigt · Revision ' + meta.confirmedRevision)
}

function restoreRemote(remote) {
  if (!transferEnabled() || drag || cutting || sowing) throw new SyncError('Bitte die lokale Speicherung abwarten.')
  if (localState.sync?.confirmedSha && localState.saved?.gardenId !== remote.state.gardenId) {
    throw new SyncError('Abweichende Garten-ID. Keine Übernahme.')
  }
  const info = syncFile + ' · Revision ' + remote.state.revision + ' vom ' + timeLabel(remote.state.updated)
  if (!confirm(info + ' als lokalen Garten laden? Eine vorhandene lokale Fassung bleibt als Kopie erhalten.')) {
    syncReport(localState.sync?.conflictSha ? 'Übernahme abgebrochen. Konflikt weiterhin offen.' :
      'Übernahme abgebrochen. Lokaler Stand unverändert.',!!localState.sync?.conflictSha)
    return
  }
  return new Promise((resolve,reject) => {
    localState.restoring = true
    function failedRestore() {
      localState.restoring = false
      storageChanged()
      reject(new SyncError('Übernahme abgebrochen. Lokalen Stand prüfen.'))
    }
    try {
      const next=loadGarden(remote.state,instanceId,sound)
      if (remote.state.schemaVersion<schemaVersion) {
        resumeGarden(next,remote.state.schemaVersion)
        stamp(next)
      }
      writeInstance(db,next,failedRestore,snapshot => {
        localState.restoring = false
        garden = structuredClone(snapshot)
        advanceClock(garden)
        drawGarden()
        renderCheck()
        syncReport('GitHub-Stand lokal geladen.')
        resolve()
      },remote)
    } catch { failedRestore() }
  })
}

async function syncLocked(mode) {
  const access = await accessRecord()
  syncConfigured = !!access?.token
  autoEnabled = !!access?.auto
  if (mode === 'auto' && !autoEnabled) return
  const before = remoteFile
  let remote
  try {
    remote = await syncRequest(access?.token)
  } catch (error) {
    remoteFile = undefined
    check.dataError = 'Aktueller Stand nicht geprüft'
    remember(checkKey,check)
    renderCheck()
    throw error
  }
  showRemote(remote)
  if (!transferEnabled() || drag || cutting || sowing) throw new SyncError('Lokaler Spielstand wird bearbeitet.',true)
  const {saved,sync} = localState
  const action = syncDecision(saved,sync,remote)
  if (mode === 'load' && remote && before?.sha === remote.sha) return restoreRemote(remote)
  if (action === 'confirm') return confirmRemote(remote)
  if (action === 'conflict') return protectConflict(remote)
  if (action === 'missing') throw new SyncError('Bestätigte ' + syncFile + ' fehlt. Kein automatisches Neuanlegen.')
  if (action === 'blocked') throw new SyncError('Unklare Synchronisationsbasis. Kein Upload.')
  if (action === 'load') return syncReport(syncFile + ' vorhanden. Mit „GitHub-Stand laden“ übernehmen.')
  if (action === 'empty') return syncReport(giftBuild ?
    'Noch kein Spielstand. Mit hinterlegtem Token kannst du den Garten vor dem ersten Giessen vorbereiten.' :
    'Noch kein Spielstand. Zuerst lokal giessen oder eine Datei importieren.')
  if (action === 'create' && mode !== 'create') return syncReport(syncConfigured ?
    'Keine ' + syncFile + ' gefunden. Erste Veröffentlichung nur nach Bestätigung.' :
    'Noch keine ' + syncFile + '. Für die Erstanlage zuerst den Token hinterlegen.')
  if (mode === 'check' || mode === 'load') return syncReport('Lokale Änderungen noch offen.')
  if (!syncConfigured) throw new SyncError('Bitte zuerst einen Token hinterlegen.')
  if (action === 'create' && (before !== null || !confirm('Revision ' + saved.revision +
    ' als öffentliche ' + syncFile + ' in MarQQin/Garten-data anlegen? Auch frühere Versionen bleiben öffentlich.'))) return
  if (action === 'write' && mode === 'create') throw new SyncError('Datei inzwischen vorhanden. Erneut prüfen.')
  const sha = sync.confirmedSha
  // Vor dem Netzwerkzugriff genau die gesendete Fassung crashfest vormerken.
  await updateSyncMeta((meta,current) => {
    if (meta.confirmedSha !== sha || meta.conflictSha || current.revision !== saved.revision)
      throw new SyncError('Stand inzwischen geändert. Erneute Prüfung folgt.',true)
    return {...meta,flight:saved}
  })
  let result
  try {
    result = await syncRequest(access.token,{state:saved,sha,create:action==='create'})
  } catch (error) {
    if ([409,422].includes(error.status)) {
      const latest = await syncRequest(access.token)
      showRemote(latest)
      if (latest && syncDecision(localState.saved,localState.sync,latest)==='confirm') return confirmRemote(latest)
      if (latest && latest.sha !== sha) return protectConflict(latest)
    }
    throw error
  }
  await confirmRemote(result)
}

function scheduleSync(delay = 30000) {
  if (!autoEnabled || syncPaused || !localState.sync?.pendingRevision || localState.sync.conflictSha) return
  clearTimeout(syncTimer)
  syncTimer = setTimeout(()=>runSync('auto'),delay)
  syncDeadline ??= setTimeout(()=>{syncDeadline=null;runSync('auto')},300000)
}

async function runSync(mode) {
  if (!syncEnabled || syncBusy || !transferEnabled()) return
  if (mode === 'auto' && (syncPaused || !autoEnabled)) return
  if (!navigator.onLine) {
    syncReport('Offline. Lokale Änderungen bleiben auf diesem Gerät.')
    return
  }
  syncBusy = true
  syncPaused = false
  clearTimeout(syncTimer)
  clearTimeout(syncDeadline)
  syncDeadline = null
  renderSync()
  syncReport('GitHub wird geprüft …')
  try {
    await navigator.locks.request(syncLock,async () => syncLocked(mode))
    syncRetry = 0
    if (localState.sync?.confirmedSha) scheduleSync()
  } catch (error) {
    const message = error instanceof SyncError ? error.message : 'Synchronisation abgebrochen. Lokalen Stand prüfen.'
    syncReport(message,true)
    if (error.retry) scheduleSync(Math.min(300000,15000 * 2**syncRetry++))
    else syncPaused = true
  } finally {
    syncBusy = false
    renderSync()
  }
}

async function configureSync(change) {
  if (syncBusy || !transferEnabled()) return
  syncBusy = true
  renderSync()
  try {
    const saved = await navigator.locks.request(syncLock,()=>accessRecord(change))
    syncConfigured = !!saved?.token
    autoEnabled = !!saved?.auto
    $('accessDetails').open = false
    syncPaused = false
    syncRetry = 0
    syncReport(syncConfigured ? 'Zugang lokal gespeichert.' : 'Token aus diesem Browser entfernt.')
  } catch {
    syncReport('Zugang konnte nicht gespeichert werden.',true)
    return
  } finally {
    syncBusy = false
    renderSync()
  }
  if (syncConfigured) await runSync('check')
}

async function startSync() {
  if (!localState.loaded || syncStarted) return
  syncStarted = true
  lastLocalRevision = localState.saved?.revision
  try {
    const access = await accessRecord()
    syncConfigured = !!access?.token
    autoEnabled = !!access?.auto
    renderSync()
    await runSync(autoEnabled ? 'auto' : 'check')
  } catch { syncReport('Zugang konnte nicht gelesen werden.',true) }
}

if (syncEnabled) {
  $('syncHeading').textContent = 'GitHub-Sicherung · ' + syncFile
  $('createRemote').textContent = syncFile + ' anlegen'
  $('ipadSetup').hidden = !fixedChannel || navigator.standalone || matchMedia('(display-mode: standalone)').matches
  $('accessHint').textContent = fixedChannel
    ? 'Eigenen iPad-Token nur für Garten-data verwenden. Er wird lokal gespeichert. Andere Skripte auf marqqin.github.io mit demselben Browserspeicher können ihn lesen.'
    : 'Nur einen eigenen Fine-grained Token für Garten-data verwenden. Er bleibt im Browser. Skripte auf diesem lokalen Ursprung können ihn lesen.'
  $('prepareGift').onclick = () => {
    if (!giftBuild || !syncConfigured || remoteFile !== null || localState.saved || localState.sync ||
        !transferEnabled() || syncBusy || !navigator.onLine || drag || cutting || sowing) return
    // Nur lokal speichern. Erst „prod.json anlegen“ prüft erneut und fragt vor dem Upload nach.
    save()
  }
  $('inspectRemote').onclick = () => runSync('check')
  $('syncNow').onclick = () => runSync('save')
  $('createRemote').onclick = () => runSync('create')
  $('loadRemote').onclick = () => runSync('load')
  $('saveToken').onclick = () => {
    const token = $('syncToken').value.trim()
    $('syncToken').value = ''
    if (!/^github_pat_[a-zA-Z0-9_]+$/.test(token)) {
      syncReport('Bitte einen Fine-grained Token eingeben.',true)
      return
    }
    return configureSync(previous => ({token,auto:previous?.auto ?? true}))
  }
  $('forgetToken').onclick = () => {
    $('syncToken').value = ''
    return configureSync(()=>null)
  }
  $('autoSync').onchange = event => {
    const auto = event.target.checked
    return configureSync(previous => previous ? {...previous,auto} : null)
  }
  settings.addEventListener('close',()=>{ $('syncToken').value = '' })
  window.addEventListener('garden-storage',()=>{
    startSync()
    if (localState.saved?.revision !== lastLocalRevision) {
      lastLocalRevision = localState.saved?.revision
      if (localState.sync?.pendingRevision && !syncBusy && !syncProblem) syncReport('Lokal gespeichert. GitHub-Sicherung offen.')
      scheduleSync()
    }
    renderSync()
  })
  function resumeSync() {
    renderSync()
    if (!document.hidden && navigator.onLine && syncStarted) runSync(autoEnabled ? 'auto' : 'check')
  }
  window.addEventListener('online',resumeSync)
  window.addEventListener('offline',()=>{
    syncReport('Offline. Lokale Änderungen bleiben auf diesem Gerät.')
    renderSync()
  })
  document.addEventListener('visibilitychange',()=>{
    if (!document.hidden) resumeSync()
    // iPadOS kann die App sofort anhalten. Offene Revisionen bleiben in IndexedDB.
    else if (fixedChannel && autoEnabled && localState.sync?.pendingRevision &&
             localState.sync.confirmedSha && !localState.sync.conflictSha) runSync('auto')
  })
  window.addEventListener('pageshow',event=>{ if (event.persisted) resumeSync() })
  renderSync()
  startSync()
}
