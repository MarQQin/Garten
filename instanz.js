const version = document.querySelector('meta[name="app-version"]').content
const buildInfo = JSON.parse(document.querySelector('meta[name="app-build"]')?.content ?? 'null')
const fixedChannel = ['test','prod'].includes(buildInfo?.channel)
const requestedInstance = new URLSearchParams(location.search).get('instanz')
const instanceId = fixedChannel ? buildInfo.channel :
  ['dev','test','prod'].includes(requestedInstance) ? requestedInstance : 'dev'
const oldKey = 'garten-' + instanceId
const key = 'garten-beet-' + instanceId
const backupPrefix = key + ':kopie:'
const syncKey = key + ':sync'
const localState = {saved:null, pending:0, error:'', loaded:false, restoring:false, sync:null}

function storageChanged() {
  window.dispatchEvent(new Event('garden-storage'))
}

// Einmaliger Test-Neustart. Die bisherige Terrasse und ihre offenen
// Änderungen bleiben unter dem alten Schlüssel. Kein erneuter Reset beim Update.
const bedStart={
  "dev": {
    "gardenId": "3ddf169f-f239-45ea-8102-93d494aff6ba",
    "revision": 145,
    "createdAt": 1797779893797,
    "updated": 1797839590409,
    "sha": "b3250aa1bee7b3f5708a78a3522e5d3e7899ddf4"
  },
  "test": {
    "gardenId": "4a07dab1-d674-441f-b929-820ee78be051",
    "revision": 6,
    "createdAt": 1797782247627,
    "updated": 1797839594240,
    "sha": "1820535ca581bb2e77f58f2574576769d8bd1d6d"
  }
}
function readInstance(db, onLoad, onError) {
  const tx = db.transaction('states','readwrite')
  const store = tx.objectStore('states')
  const current = store.get(key)
  const sync = store.get(syncKey)
  const legacy = store.get(oldKey)
  let initial, confirmation
  legacy.onsuccess=()=>{
    const start=bedStart[instanceId]
    if(!start || !syncEnabled || !legacy.result || current.result!==undefined || sync.result!==undefined)return
    const {sha,...info}=start
    initial={...createGarden(instanceId,true),...info,appVersion:'2.0.0',lastSeen:info.updated}
    // Der bestätigte Git-Blob ist noch Schema 12. Migration erfolgt beim Laden.
    initial.schemaVersion=12
    delete initial.wet
    confirmation=acknowledged({},initial,{state:initial,sha})
    store.put(initial,key)
    store.put(confirmation,syncKey)
  }
  tx.onabort = onError
  tx.oncomplete = () => {
    const raw = initial ?? current.result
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
    localState.sync = confirmation ?? sync.result ?? null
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
