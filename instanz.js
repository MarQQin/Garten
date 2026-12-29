const version = document.querySelector('meta[name="app-version"]').content
const buildInfo = JSON.parse(document.querySelector('meta[name="app-build"]')?.content ?? 'null')
const fixedChannel = ['test','prod','topf'].includes(buildInfo?.channel)
const requestedInstance = new URLSearchParams(location.search).get('instanz')
const instanceId = fixedChannel ? buildInfo.channel :
  ['dev','test','prod','topf'].includes(requestedInstance) ? requestedInstance : 'dev'
const key = 'garten-beet-' + instanceId
const backupPrefix = key + ':kopie:'
const syncKey = key + ':sync'
const localState = {saved:null, pending:0, error:'', loaded:false, restoring:false, sync:null, persisted:null}

function storageChanged() {
  window.dispatchEvent(new Event('garden-storage'))
}

// Ohne diese Zusage darf der Browser den Garten bei knappem Speicher löschen.
// Chrome entscheidet ohne Rückfrage, deshalb bei jedem Start erneut fragen.
async function requestPersistence() {
  try {
    localState.persisted = await navigator.storage.persist()
    storageChanged()
  } catch {}
}

function readInstance(db, onLoad, onError) {
  const tx = db.transaction('states')
  const store = tx.objectStore('states')
  const current = store.get(key)
  const sync = store.get(syncKey)
  tx.onabort = onError
  tx.oncomplete = () => {
    const raw = current.result
    if (current.result !== undefined && (current.result?.instance !== instanceId ||
        typeof current.result.gardenId !== 'string' || !current.result.gardenId)) {
      onError()
      return
    }
    if (raw === null) {
      onError()
      return
    }
    if (raw !== undefined) localState.saved = raw
    localState.sync = sync.result ?? null
    onLoad(raw)
  }
}

function writeInstance(db, state, onError, onRestore = null, fromGitHub = null) {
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
    if (base && (onRestore || base.schemaVersion !== snapshot.schemaVersion)) {
      const reason = fromGitHub ? 'GitHub-Übernahme' : onRestore ? 'Import' : 'Update'
      store.add(base, backupPrefix + Date.now() + ':' + reason + ':' + base.revision + ':' + crypto.randomUUID())
    }
    sync = {confirmedRevision:null, confirmedSha:null, ...metadata.result,
      gardenId:snapshot.gardenId, pendingRevision:snapshot.revision}
    if (fromGitHub) sync = acknowledged({},snapshot,fromGitHub)
    store.put(snapshot, key)
    store.put(sync, syncKey)
  }
  storageChanged()
}
