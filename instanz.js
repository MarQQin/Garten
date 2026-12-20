const version = document.querySelector('meta[name="app-version"]').content
const buildInfo = JSON.parse(document.querySelector('meta[name="app-build"]')?.content ?? 'null')
const fixedChannel = ['test','prod'].includes(buildInfo?.channel)
const requestedInstance = new URLSearchParams(location.search).get('instanz')
const instanceId = fixedChannel ? buildInfo.channel :
  ['dev','test','prod'].includes(requestedInstance) ? requestedInstance : 'dev'
const key = 'garten-' + instanceId
const backupPrefix = key + ':kopie:'
const syncKey = key + ':sync'
const localState = {saved:null, pending:0, error:'', loaded:false, restoring:false, sync:null}

function storageChanged() {
  window.dispatchEvent(new Event('garden-storage'))
}

// Den alten Einzelgarten nur in der Entwicklung übernehmen.
// Der ursprüngliche Eintrag bleibt als unveränderte Sicherung erhalten.
function readInstance(db, onLoad, onError) {
  const tx = db.transaction('states')
  const store = tx.objectStore('states')
  const current = store.get(key)
  const sync = store.get(syncKey)
  const legacy = instanceId === 'dev' ? store.get('topf-1') : null
  tx.onabort = onError
  tx.oncomplete = () => {
    const raw = current.result === undefined ? legacy?.result : current.result
    if (current.result !== undefined && (current.result?.instance !== instanceId ||
        typeof current.result.gardenId !== 'string' || !current.result.gardenId)) {
      onError()
      return
    }
    if (raw === null || (current.result === undefined && raw?.instance)) {
      onError()
      return
    }
    if (raw !== undefined) localState.saved = raw
    localState.sync = sync.result ?? null
    onLoad(raw)
  }
}

function writeInstance(db, state, onError, onRestore = null, fromGitHub = null, original = fromGitHub?.state) {
  const snapshot = structuredClone(validateGarden(state, instanceId))
  const tx = db.transaction('states', 'readwrite', {durability:'strict'})
  const store = tx.objectStore('states')
  const metadata = store.get(syncKey)
  let sync
  let conflict = false
  localState.pending++
  tx.onabort = () => {
    localState.pending--
    onError(conflict ? 'Anderer lokaler Stand. Änderungen in diesem Tab sind ungesichert.' : undefined)
  }
  tx.oncomplete = () => {
    localState.pending--
    localState.saved = snapshot
    localState.sync = sync
    localState.error = ''
    if (onRestore) onRestore(snapshot)
    storageChanged()
  }
  // Die Transaktion serialisiert auch Schreibvorgänge aus anderen Tabs.
  const read = store.get(key)
  read.onsuccess = () => {
    const current = read.result
    const base = localState.saved
    const matches = current === undefined ? !base?.instance :
      current?.instance === instanceId && (current.gardenId === snapshot.gardenId ||
        (fromGitHub && !metadata.result?.confirmedSha)) &&
      JSON.stringify(current) === JSON.stringify(base)
    if (!matches) {
      conflict = true
      tx.abort()
      return
    }
    if (base && (base.schemaVersion !== schemaVersion || onRestore)) {
      const reason = fromGitHub ? 'GitHub-Übernahme' : onRestore ? 'Import' : 'Migration'
      store.add(base, backupPrefix + Date.now() + ':' + reason + ':' + base.revision + ':' + crypto.randomUUID())
    }
    if (original && original.schemaVersion<schemaVersion) {
      store.add(original,backupPrefix + Date.now() + ':Migration:' + original.revision + ':' + crypto.randomUUID())
    }
    sync = {confirmedRevision:null, confirmedSha:null, ...metadata.result,
      gardenId:snapshot.gardenId, pendingRevision:snapshot.revision}
    if (fromGitHub) sync = acknowledged({},snapshot,fromGitHub)
    store.put(snapshot, key)
    store.put(sync, syncKey)
  }
  storageChanged()
}
