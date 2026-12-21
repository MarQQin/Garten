// Datei und lokale Sicherungskopie durchlaufen dieselbe Prüfung und Vorschau.
let previewState = null
let readGeneration = 0

function transferInfo(text, error = false) {
  $('transferInfo').textContent = text
  $('transferInfo').classList.toggle('error',error)
}

function downloadGarden(state) {
  const blob = new Blob([JSON.stringify(state,null,2) + '\n'],{type:'application/json'})
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'garten-' + instanceId + '-r' + state.revision + '-' +
    new Date().toISOString().slice(0,19).replace(/:/g,'-') + '.json'
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url),60000)
}

function transferEnabled() {
  return ready && !localState.error && !localState.pending && !localState.restoring
}

function olderTestGarden(){
  const schema=localState.saved?.schemaVersion
  return !ready && instanceId!=='prod' && Number.isInteger(schema) && schema>0 && schema<schemaVersion
}

$('archiveOld').onclick = () => {
  if(!olderTestGarden() || !confirm('Alten Teststand als lokale Kopie ablegen und leer starten? Auch offene Änderungen werden archiviert. GitHub bleibt unverändert.'))return
  const tx=db.transaction('states','readwrite',{durability:'strict'})
  const store=tx.objectStore('states')
  const metadata=store.get(syncKey), current=store.get(key)
  current.onsuccess=()=>{
    if(JSON.stringify(current.result)!==JSON.stringify(localState.saved) ||
       JSON.stringify(metadata.result??null)!==JSON.stringify(localState.sync))return tx.abort()
    store.add(current.result,backupPrefix+Date.now()+':Neustart:'+current.result.revision+':'+crypto.randomUUID())
    store.delete(key)
    store.delete(syncKey)
  }
  tx.onabort=()=>transferInfo('Neustart abgebrochen. Lokalen Stand prüfen.',true)
  tx.oncomplete=()=>location.reload()
}

function updateTransfer() {
  $('archiveOld').hidden = !olderTestGarden()
  $('exportFile').disabled = !localState.saved || !!localState.pending
  $('importFile').disabled = !transferEnabled()
  $('listCopies').disabled = !db || !!localState.pending
  $('acceptImport').disabled = !transferEnabled() || !previewState ||
    previewState.base !== localState.saved
  $('soundOption').disabled = localState.restoring
  $('closeSettings').disabled = localState.restoring
  if (previewState && previewState.base !== localState.saved) {
    clearPreview()
    transferInfo('Der lokale Stand hat sich geändert. Bitte die Vorschau erneut öffnen.',true)
  }
}
function clearPreview() {
  ++readGeneration
  previewState = null
  $('preview').hidden = true
  transferInfo('')
}
function showPreview(raw,label) {
  transferInfo('')
  const state = loadGarden(raw,instanceId)
  const base = localState.saved
  const revision = Math.max(base?.revision ?? 0,state.revision) + 1
  const copy = base && state.gardenId !== base.gardenId
  previewState = {state,base}
  $('previewTitle').textContent = label + ' · ' + instanceId + ' · Revision ' + state.revision
  $('previewDetails').textContent = timeLabel(state.updated) + ' · Schema ' + state.schemaVersion + ' · ' +
    state.plants.length + ' Pflanzen'
  $('previewEffect').textContent = (copy ? 'Andere Garten-ID. Der Inhalt wird in deinen Garten kopiert. ' : '') +
    (base ? 'Revision ' + base.revision + ' bleibt als lokale Kopie erhalten. ' : '') +
    'Nach Übernahme gilt Revision ' + revision + '.'
  $('preview').hidden = false
  updateTransfer()
  $('preview').scrollIntoView({block:'nearest'})
}
function transferError(error) {
  const text = error instanceof GardenError ? error.message :
    error instanceof SyntaxError ? 'Ungültiges JSON.' : 'Sicherung konnte nicht gelesen werden.'
  transferInfo(text + ' Der lokale Stand bleibt unverändert.',true)
}

$('exportFile').onclick = () => {
  if (localState.saved && !localState.pending) {
    downloadGarden(localState.saved)
    transferInfo('Export des gespeicherten Stands · Revision ' + localState.saved.revision)
  }
}
$('importFile').onclick = () => {
  clearPreview()
  $('copies').hidden = true
  $('chooseFile').value = ''
  $('chooseFile').click()
}
$('chooseFile').onchange = async event => {
  const file = event.target.files[0]
  if (!file || !transferEnabled()) return
  clearPreview()
  const token = ++readGeneration
  try {
    const raw = JSON.parse(await file.text())
    if (token === readGeneration) showPreview(raw,file.name)
  } catch (error) {
    if (token === readGeneration) transferError(error)
  }
}
$('cancelImport').onclick = clearPreview
$('acceptImport').onclick = () => {
  if (!previewState || !transferEnabled() || localState.saved !== previewState.base) return
  const {base,state} = previewState
  const next = structuredClone(state)
  if (base) {
    next.gardenId = base.gardenId
    next.createdAt = base.createdAt
    next.revision = Math.max(base.revision,next.revision)
  }
  // Wie beim normalen Öffnen höchstens zwölf Stunden Abwesenheit anrechnen.
  advanceClock(next)
  stamp(next)
  clearPreview()
  $('copies').hidden = true
  localState.restoring = true
  function rejected(message) {
    localState.restoring = false
    transferInfo(message || 'Übernahme fehlgeschlagen. Bisheriger Stand bleibt erhalten.',true)
    storageChanged()
  }
  try {
    writeInstance(db,next,rejected,() => {
      localState.restoring = false
      garden = next
      drawGarden()
      renderCheck()
      transferInfo('Revision ' + next.revision + ' lokal übernommen.')
    })
  } catch (error) {
    rejected(error instanceof GardenError ? error.message : '')
  }
}

function readCopy(copyKey,download) {
  clearPreview()
  const token = readGeneration
  const request = db.transaction('states').objectStore('states').get(copyKey)
  request.onerror = transferError
  request.onsuccess = () => {
    if (token !== readGeneration) return
    try {
      if (download) downloadGarden(request.result)
      else showPreview(request.result,'Lokale Kopie')
    } catch (error) { transferError(error) }
  }
}

$('listCopies').onclick = () => {
  clearPreview()
  const box = $('copies')
  box.hidden = !box.hidden
  if (box.hidden) return
  box.replaceChildren()
  const range = IDBKeyRange.bound(backupPrefix,backupPrefix + '\uffff')
  const request = db.transaction('states').objectStore('states').getAllKeys(range)
  request.onerror = transferError
  request.onsuccess = () => {
    if (!request.result.length) box.textContent = 'Kopien entstehen beim Ersetzen eines Spielstands.'
    for (const copyKey of request.result.reverse()) {
      const [when,reason,revision] = copyKey.slice(backupPrefix.length).split(':')
      const row = document.createElement('div')
      row.className = 'backupButtons'
      const label = document.createElement('span')
      label.textContent = timeLabel(Number(when)) + ' · vor ' + reason + ' · Rev. ' + revision
      row.append(label)
      for (const download of [false,true]) {
        const button = document.createElement('button')
        button.textContent = download ? 'Export' : 'Vorschau'
        button.onclick = () => readCopy(copyKey,download)
        row.append(button)
      }
      box.append(row)
    }
    box.scrollIntoView({block:'nearest'})
  }
}

window.addEventListener('garden-storage',updateTransfer)
settings.addEventListener('cancel',event => { if (localState.restoring) event.preventDefault() })
settings.addEventListener('close',() => {
  clearPreview()
  $('copies').hidden = true
})
updateTransfer()
