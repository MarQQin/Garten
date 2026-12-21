// Schreibziele an Build und Auslieferungsort binden. Keine Auswahl per URL oder Import.
const syncFile = (() => {
  if (buildInfo?.channel === 'dev' && instanceId === 'dev' &&
      location.origin === 'http://localhost:5173') return 'dev.json'
  if (location.origin !== 'https://marqqin.github.io' || buildInfo?.channel !== instanceId) return null
  if (instanceId === 'test' && ['/Garten/test/','/Garten/test/index.html'].includes(location.pathname)) return 'test.json'
  if (instanceId === 'prod' && ['/Garten/','/Garten/index.html'].includes(location.pathname)) return 'prod.json'
  return null
})()
const syncEnabled = syncFile !== null
const syncEndpoint = 'https://api.github.com/repos/MarQQin/Garten-data/contents/' + syncFile
let remoteFile, syncProblem = false

class SyncError extends Error {
  constructor(message, retry = false, status = 0) {
    super(message)
    this.retry = retry
    this.status = status
  }
}

function encodeGarden(state) {
  const bytes = new TextEncoder().encode(JSON.stringify(state,null,2) + '\n')
  let text = ''
  for (let i=0; i<bytes.length; i+=8192) text += String.fromCharCode(...bytes.subarray(i,i+8192))
  return btoa(text)
}

function readSyncFile(file) {
  try {
    if (!syncEnabled || file?.type !== 'file' || file.path !== syncFile || !/^[0-9a-f]{40}$/.test(file.sha) ||
        file.encoding !== 'base64' || !file.content) throw new SyntaxError()
    const bytes = Uint8Array.from(atob(file.content), c => c.charCodeAt(0))
    const state = JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes))
    // Für SHA, Konfliktkopien und verlorene Antworten die Originalfassung vergleichen.
    if ([3,4,5,6,7,8,9,10].includes(state.schemaVersion)) loadGarden(state,instanceId,true)
    else if (state.schemaVersion===schemaVersion) validateGarden(state,instanceId)
    else throw new SyncError('Andere Schemaversion auf GitHub. Sicherung gestoppt.')
    return {sha:file.sha, state}
  } catch (error) {
    if (error instanceof SyncError) throw error
    throw new SyncError(syncFile + ' ist ungültig oder nicht vollständig lesbar. Kein Upload.')
  }
}

async function syncRequest(token, write = null) {
  if (!syncEnabled || (write && !token)) throw new SyncError('Kein Schreibzugriff eingerichtet.')
  const headers = {Accept:'application/vnd.github+json'}
  if (token) headers.Authorization = 'Bearer ' + token
  const options = {headers, redirect:'error',credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer'}
  if (write) {
    validateGarden(write.state,instanceId)
    if (write.create ? write.sha != null : !/^[0-9a-f]{40}$/.test(write.sha)) {
      throw new SyncError('Schreibbedingung fehlt. Kein Upload.')
    }
    headers['Content-Type'] = 'application/json'
    options.method = 'PUT'
    options.body = JSON.stringify({
      branch:'main', message:'Garten ' + instanceId + ' · Revision ' + write.state.revision,
      content:encodeGarden(write.state), sha:write.sha ?? undefined
    })
  }
  const controller = new AbortController()
  options.signal = controller.signal
  const timer = setTimeout(()=>controller.abort(),20000)
  try {
    const response = await fetch(syncEndpoint + (write ? '' : '?ref=main'),options)
    const status = response.status
    if (!write && status === 404) return null
    if (!response.ok) {
      const message = {
        401:'Token abgelaufen oder ungültig. Bitte ersetzen.',
        403:'Zugriff verweigert oder GitHub-Limit erreicht. Berechtigungen prüfen.',
        404:'Repo oder Datei nicht erreichbar. Keine Bestätigung.',
        409:'Versionskonflikt auf GitHub.',
        422:'GitHub hat die Änderung abgelehnt. Dateistand prüfen.',
        429:'Zu viele Anfragen. Später erneut prüfen.'
      }[status]
      throw new SyncError(message || 'GitHub-Fehler ' + status, status >= 500, status)
    }
    const result = await response.json()
    if (!write) return readSyncFile(result)
    if (!/^[0-9a-f]{40}$/.test(result?.content?.sha) || result.content.path !== syncFile) {
      throw new SyncError('Unklare GitHub-Antwort. Inhalt wird erneut geprüft.',true)
    }
    return {sha:result.content.sha,state:write.state}
  } catch (error) {
    if (error instanceof SyncError) throw error
    throw new SyncError('Keine verlässliche GitHub-Antwort. Erneute Prüfung folgt.',true)
  } finally { clearTimeout(timer) }
}

// Bei verlorener PUT-Antwort kann die lokale Revision bereits weiter sein.
function syncDecision(state, meta, remote) {
  if (!state) return remote ? 'load' : 'empty'
  if (!meta || meta.gardenId !== state.gardenId) return 'blocked'
  if (!remote) return meta.confirmedSha || meta.confirmedRevision != null || meta.conflictSha ? 'missing' : 'create'
  if (remote.state.gardenId !== state.gardenId) return 'conflict'
  const content = JSON.stringify(remote.state)
  if (content === JSON.stringify(state) || content === JSON.stringify(meta.flight)) return 'confirm'
  if (remote.sha !== meta.confirmedSha || meta.conflictSha) return 'conflict'
  if (meta.pendingRevision !== state.revision || state.revision <= meta.confirmedRevision ||
      remote.state.revision !== meta.confirmedRevision) return 'blocked'
  return 'write'
}

function acknowledged(meta, current, remote) {
  if (remote.state.gardenId !== current.gardenId || remote.state.revision > current.revision) {
    throw new SyncError('Lokaler Stand hat sich geändert. Erneut prüfen.')
  }
  return {...meta, gardenId:current.gardenId, confirmedSha:remote.sha,
    confirmedRevision:remote.state.revision, confirmedAt:Date.now(),
    pendingRevision:JSON.stringify(current) === JSON.stringify(remote.state) ? null : current.revision,
    conflictSha:null, flight:null}
}
