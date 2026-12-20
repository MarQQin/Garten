const buildInfo = JSON.parse(document.querySelector('meta[name="app-build"]')?.content ?? 'null')
const fixedChannel = ['test','prod'].includes(buildInfo?.channel)
const requestedInstance = new URLSearchParams(location.search).get('instanz')
const instanceId = fixedChannel ? buildInfo.channel :
  ['dev','test','prod'].includes(requestedInstance) ? requestedInstance : 'dev'
const key = 'garten-' + instanceId
const localState = {saved: null, pending: 0, error: '', loaded: false}

function storageChanged() {
  window.dispatchEvent(new Event('garden-storage'))
}

// Den alten Einzelgarten nur in der Entwicklung übernehmen.
// Der ursprüngliche Eintrag bleibt als unveränderte Sicherung erhalten.
function readInstance(db, onLoad, onError) {
  const tx = db.transaction('states')
  const store = tx.objectStore('states')
  const current = store.get(key)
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
    onLoad(raw)
  }
}

function writeInstance(db, state, onError) {
  const tx = db.transaction('states', 'readwrite')
  const snapshot = structuredClone(state)
  const store = tx.objectStore('states')
  let conflict = false
  localState.pending++
  tx.onabort = () => {
    localState.pending--
    onError(conflict ? 'Anderer lokaler Stand. Änderungen in diesem Tab sind ungesichert.' : undefined)
  }
  tx.oncomplete = () => {
    localState.pending--
    localState.saved = snapshot
    localState.error = ''
    storageChanged()
  }
  // Die Transaktion serialisiert auch Schreibvorgänge aus anderen Tabs.
  const read = store.get(key)
  read.onsuccess = () => {
    const current = read.result
    const base = localState.saved
    const matches = current === undefined ? !base?.instance :
      current?.instance === instanceId && current.gardenId === snapshot.gardenId &&
      current.revision === base?.revision
    if (!matches) {
      conflict = true
      tx.abort()
      return
    }
    store.put(snapshot, key)
  }
  storageChanged()
}
