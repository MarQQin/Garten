// Eine Installation darf nur auf localhost:5173 und nur im Entwicklungsgarten schreiben.
const devAccessKey = 'garten-dev:zugang'
let devBusy = false, devConfigured = false, devAuto = false, devStarted = false
let devRemote, devProblem = false, devRevision, devRetry = 0, devTimer, devDeadline
let devPaused = false

function accessRecord(change) {
  return new Promise((resolve,reject) => {
    const tx = db.transaction('states',change ? 'readwrite' : 'readonly')
    const store = tx.objectStore('states')
    const request = store.get(devAccessKey)
    let result
    request.onsuccess = () => {
      result = request.result
      if (!change) return
      result = change(result)
      if (result) store.put(result,devAccessKey)
      else store.delete(devAccessKey)
    }
    tx.oncomplete = () => resolve(result)
    tx.onabort = () => reject(new SyncError('Zugang konnte nicht lokal gelesen oder gespeichert werden.'))
  })
}

// Transaktionen bleiben kurz. Zwischen Lesen und Bestätigen dürfen neue Gesten gespeichert werden.
function updateDevMeta(change) {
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
  devProblem = problem
  $('syncReport').textContent = message
  $('syncReport').classList.toggle('error',problem)
}

function renderDevSync() {
  const {saved,sync} = localState
  const busy = devBusy || !transferEnabled()
  const known = !!sync?.confirmedSha
  const online = navigator.onLine
  $('syncLast').textContent = known ? 'Bestätigt: Revision ' + sync.confirmedRevision +
    ' · ' + timeLabel(sync.confirmedAt) + ' · SHA ' + sync.confirmedSha.slice(0,8) :
    'Noch keine bestätigte GitHub-Fassung'
  $('gear').classList.toggle('syncAlert',devProblem || !!sync?.conflictSha ||
    (!!sync?.pendingRevision && devAuto && Date.now() - saved.updated > 300000))
  $('inspectDev').disabled = busy || !online
  $('syncNow').disabled = busy || !online || !devConfigured || !saved || !known || !!sync?.conflictSha
  $('createDev').hidden = devRemote !== null || known || !saved || !!sync?.conflictSha
  $('createDev').disabled = busy || !devConfigured || !online
  // Ein Revert kann die bestätigte Datei-SHA wiederherstellen, während
  // der lokale Konflikt weiterhin eine bewusste Entscheidung erfordert.
  $('loadDev').hidden = !devRemote || (devRemote.sha === sync?.confirmedSha && !sync?.conflictSha) ||
    (known && devRemote.state.gardenId !== saved?.gardenId)
  $('loadDev').disabled = busy || !online
  $('saveToken').disabled = $('forgetToken').disabled = $('autoSync').disabled = busy
  $('forgetToken').hidden = $('autoLabel').hidden = !devConfigured
  $('accessLabel').textContent = devConfigured ? 'Token hinterlegt · Zugang verwalten' : 'GitHub-Zugang einrichten'
  $('autoSync').checked = devAuto
}

function showDevRemote(remote) {
  devRemote = remote
  if (remote) {
    const {revision,updated,gardenId} = remote.state
    check.data = {revision,updated,gardenId,sha:remote.sha,checked:Date.now()}
    check.dataError = ''
  } else check.dataError = 'Nicht gefunden (404)'
  remember(checkKey,check)
  renderCheck()
}

async function protectConflict(remote) {
  await updateDevMeta((meta,current,store) => {
    if (meta.conflictSha !== remote.sha) {
      for (const [source,value] of [['lokalem Konflikt',current],['GitHub-Konflikt',remote.state]]) {
        store.add(value,backupPrefix + Date.now() + ':' + source + ':' + value.revision + ':' + crypto.randomUUID())
      }
    }
    return {...meta,conflictSha:remote.sha}
  })
  throw new SyncError('Abweichender GitHub-Stand. Beide Fassungen liegen unter Sicherungskopien. Upload gesperrt.')
}

async function confirmDev(remote) {
  const meta = await updateDevMeta((previous,current) => acknowledged(previous,current,remote))
  showDevRemote(remote)
  syncReport(meta.pendingRevision ? 'Weitere lokale Änderungen sind offen.' : 'Stand bestätigt · Revision ' + meta.confirmedRevision)
}

function restoreDev(remote) {
  if (!transferEnabled() || drag || cutting) throw new SyncError('Bitte die lokale Speicherung abwarten.')
  if (localState.sync?.confirmedSha && localState.saved?.gardenId !== remote.state.gardenId) {
    throw new SyncError('Abweichende Garten-ID. Keine Übernahme.')
  }
  const info = 'dev.json · Revision ' + remote.state.revision + ' vom ' + timeLabel(remote.state.updated)
  if (!confirm(info + ' als lokalen Entwicklungsgarten laden? Eine vorhandene lokale Fassung bleibt als Kopie erhalten.')) {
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
      writeInstance(db,remote.state,failedRestore,snapshot => {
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

async function syncDevLocked(mode) {
  const access = await accessRecord()
  devConfigured = !!access?.token
  devAuto = !!access?.auto
  if (mode === 'auto' && !devAuto) return
  const before = devRemote
  let remote
  try {
    remote = await devRequest(access?.token)
  } catch (error) {
    devRemote = undefined
    check.dataError = 'Aktueller Stand nicht geprüft'
    remember(checkKey,check)
    renderCheck()
    throw error
  }
  showDevRemote(remote)
  if (!transferEnabled() || drag || cutting) throw new SyncError('Lokaler Spielstand wird bearbeitet.',true)
  const {saved,sync} = localState
  const action = devDecision(saved,sync,remote)
  if (mode === 'load' && remote && before?.sha === remote.sha) return restoreDev(remote)
  if (action === 'confirm') return confirmDev(remote)
  if (action === 'conflict') return protectConflict(remote)
  if (action === 'missing') throw new SyncError('Bestätigte dev.json fehlt. Kein automatisches Neuanlegen.')
  if (action === 'blocked') throw new SyncError('Unklare Synchronisationsbasis. Kein Upload.')
  if (action === 'load') return syncReport('dev.json vorhanden. Mit „GitHub-Stand laden“ übernehmen.')
  if (action === 'empty') return syncReport('Noch kein Spielstand. Zuerst lokal giessen oder eine Datei importieren.')
  if (action === 'create' && mode !== 'create') return syncReport(devConfigured ?
    'Keine dev.json gefunden. Erste Veröffentlichung nur nach Bestätigung.' :
    'Noch keine dev.json. Für die Erstanlage zuerst den Token hinterlegen.')
  if (mode === 'check' || mode === 'load') return syncReport('Lokale Änderungen noch offen.')
  if (!devConfigured) throw new SyncError('Bitte zuerst einen Token hinterlegen.')
  if (action === 'create' && (before !== null || !confirm('Revision ' + saved.revision +
    ' als öffentliche dev.json in MarQQin/Garten-data anlegen? Auch frühere Versionen bleiben öffentlich.'))) return
  if (action === 'write' && mode === 'create') throw new SyncError('Datei inzwischen vorhanden. Erneut prüfen.')
  const sha = sync.confirmedSha
  // Vor dem Netzwerkzugriff genau die gesendete Fassung crashfest vormerken.
  await updateDevMeta((meta,current) => {
    if (meta.confirmedSha !== sha || meta.conflictSha || current.revision !== saved.revision)
      throw new SyncError('Stand inzwischen geändert. Erneute Prüfung folgt.',true)
    return {...meta,flight:saved}
  })
  let result
  try {
    result = await devRequest(access.token,{state:saved,sha,create:action==='create'})
  } catch (error) {
    if ([409,422].includes(error.status)) {
      const latest = await devRequest(access.token)
      showDevRemote(latest)
      if (latest && devDecision(localState.saved,localState.sync,latest)==='confirm') return confirmDev(latest)
      if (latest && latest.sha !== sha) return protectConflict(latest)
    }
    throw error
  }
  await confirmDev(result)
}

function scheduleDev(delay = 30000) {
  if (!devAuto || devPaused || !localState.sync?.pendingRevision || localState.sync.conflictSha) return
  clearTimeout(devTimer)
  devTimer = setTimeout(()=>runDevSync('auto'),delay)
  devDeadline ??= setTimeout(()=>{devDeadline=null;runDevSync('auto')},300000)
}

async function runDevSync(mode) {
  if (!devSyncEnabled || devBusy || !transferEnabled()) return
  if (mode === 'auto' && (devPaused || !devAuto)) return
  if (!navigator.onLine) {
    syncReport('Offline. Lokale Änderungen bleiben auf diesem Gerät.')
    return
  }
  devBusy = true
  devPaused = false
  clearTimeout(devTimer)
  clearTimeout(devDeadline)
  devDeadline = null
  renderDevSync()
  syncReport('GitHub wird geprüft …')
  try {
    await navigator.locks.request('garten-dev-github',async () => syncDevLocked(mode))
    devRetry = 0
    if (localState.sync?.confirmedSha) scheduleDev()
  } catch (error) {
    const message = error instanceof SyncError ? error.message : 'Synchronisation abgebrochen. Lokalen Stand prüfen.'
    syncReport(message,true)
    if (error.retry) scheduleDev(Math.min(300000,15000 * 2**devRetry++))
    else devPaused = true
  } finally {
    devBusy = false
    renderDevSync()
  }
}

async function configureDev(change) {
  if (devBusy || !transferEnabled()) return
  devBusy = true
  renderDevSync()
  try {
    const saved = await navigator.locks.request('garten-dev-github',()=>accessRecord(change))
    devConfigured = !!saved?.token
    devAuto = !!saved?.auto
    $('accessDetails').open = false
    devPaused = false
    devRetry = 0
    syncReport(devConfigured ? 'Zugang lokal gespeichert.' : 'Token aus diesem Browser entfernt.')
  } catch {
    syncReport('Zugang konnte nicht gespeichert werden.',true)
    return
  } finally {
    devBusy = false
    renderDevSync()
  }
  if (devConfigured) await runDevSync('check')
}

async function startDevSync() {
  if (!localState.loaded || devStarted) return
  devStarted = true
  devRevision = localState.saved?.revision
  try {
    const access = await accessRecord()
    devConfigured = !!access?.token
    devAuto = !!access?.auto
    renderDevSync()
    await runDevSync(devAuto ? 'auto' : 'check')
  } catch { syncReport('Zugang konnte nicht gelesen werden.',true) }
}

if (devSyncEnabled) {
  $('devSync').hidden = false
  $('inspectDev').onclick = () => runDevSync('check')
  $('syncNow').onclick = () => runDevSync('save')
  $('createDev').onclick = () => runDevSync('create')
  $('loadDev').onclick = () => runDevSync('load')
  $('saveToken').onclick = () => {
    const token = $('devToken').value.trim()
    $('devToken').value = ''
    if (!/^github_pat_[a-zA-Z0-9_]+$/.test(token)) {
      syncReport('Bitte einen Fine-grained Token eingeben.',true)
      return
    }
    return configureDev(previous => ({token,auto:previous?.auto ?? true}))
  }
  $('forgetToken').onclick = () => {
    $('devToken').value = ''
    return configureDev(()=>null)
  }
  $('autoSync').onchange = event => {
    const auto = event.target.checked
    return configureDev(previous => previous ? {...previous,auto} : null)
  }
  settings.addEventListener('close',()=>{ $('devToken').value = '' })
  window.addEventListener('garden-storage',()=>{
    startDevSync()
    if (localState.saved?.revision !== devRevision) {
      devRevision = localState.saved?.revision
      if (localState.sync?.pendingRevision && !devBusy && !devProblem) syncReport('Lokal gespeichert. GitHub-Sicherung offen.')
      scheduleDev()
    }
    renderDevSync()
  })
  function resumeDev() {
    renderDevSync()
    if (!document.hidden && navigator.onLine && devStarted) runDevSync(devAuto ? 'auto' : 'check')
  }
  window.addEventListener('online',resumeDev)
  window.addEventListener('offline',()=>{
    syncReport('Offline. Lokale Änderungen bleiben auf diesem Gerät.')
    renderDevSync()
  })
  document.addEventListener('visibilitychange',resumeDev)
  window.addEventListener('pageshow',event=>{ if (event.persisted) resumeDev() })
  renderDevSync()
  startDevSync()
}
