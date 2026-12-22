// Der Entwicklungsserver bleibt ungecacht. Installierbar sind die beiden Pages-Builds.
const swSupported = fixedChannel && 'serviceWorker' in navigator && window.isSecureContext
let registration, publicationCheck, refreshId = 0
let awaitingActivation = null, candidate = null, workerError = ''
const watched = new WeakSet()
const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone

function queryWorker(worker, command = 'status') {
  if (!worker) return Promise.resolve(null)
  return new Promise(resolve => {
    const port = new MessageChannel()
    const timeout = setTimeout(() => finish(null), 12000)
    function finish(value) {
      clearTimeout(timeout)
      port.port1.close()
      resolve(value)
    }
    port.port1.onmessage = event => finish(event.data)
    try { worker.postMessage(command,[port.port2]) }
    catch { finish(null) }
  })
}

function canRestart() {
  // Ein nicht lesbarer Garten liegt unverändert in IndexedDB. Ein Update kann ihn retten.
  if (!ready && localState.saved && !localState.pending) return true
  return ready && !drag && !localState.pending && !localState.error
}

function updateButton() {
  const button = $('applyUpdate')
  button.hidden = !candidate
  button.disabled = !!awaitingActivation || !canRestart()
  if (candidate) {
    $('updateNote').textContent = awaitingActivation ? 'Wechselt die Version …' :
      canRestart() ? 'Der lokale Garten bleibt beim Neustart erhalten.' :
      'Neustart erst nach erfolgreicher lokaler Speicherung.'
  }
}
window.addEventListener('garden-storage', updateButton)
// Eine Geste ohne Speicherung, etwa ein Kameraschwenk, meldet nur ihr Ende.
window.addEventListener('garden-gesture-end', updateButton)

async function displayWorker() {
  if (!swSupported) {
    field('offlineState',fixedChannel ? 'Nicht unterstützt' : 'Entwicklung ohne Cache')
    return
  }
  const id = ++refreshId
  const waiting = registration?.waiting
  const [active, pending] = await Promise.all([
    queryWorker(registration?.active), queryWorker(waiting)
  ])
  if (id !== refreshId) return
  const switched = active?.complete && active.commit !== buildInfo.commit
  const available = pending?.complete ? pending : switched ? active : null
  candidate = available ? {worker:pending?.complete ? waiting : null, commit:available.commit} : null
  const loading = !!registration?.installing
  const mismatch = navigator.onLine && check.published && !check.publishedError && check.published.commit !== buildInfo.commit
  const warning = !available && !loading && (workerError || (mismatch ? 'Download steht noch aus' : ''))
  const show = !!(available || loading || warning)
  $('skyClock').classList.toggle('update', !!available)
  $('updateRow').hidden = !show
  $('updateTitle').textContent = available ? 'Eine neue Version ist bereit.' :
    loading ? 'Die neue Version wird vorbereitet …' : 'Die App konnte nicht aktualisiert werden.'
  $('updateNote').textContent = warning ? 'Die App versucht es bei bestehender Internetverbindung erneut.' : ''
  field('offlineState', active?.complete ? 'Offline bereit' :
    loading ? 'Wird vorbereitet …' : 'Nicht bestätigt',
    (standalone ? 'Web-App' : 'Browser') + (active?.commit ? ' · Worker ' + active.commit.slice(0,8) : '') +
    (available ? ' · Bereit: v' + available.version + ' · ' + available.commit.slice(0,8) : warning ? ' · ' + warning : ''))
  updateButton()
}

function watchInstallation() {
  const worker = registration?.installing
  if (!worker || watched.has(worker)) return
  watched.add(worker)
  worker.addEventListener('statechange', () => {
    if (worker.state === 'redundant') workerError = 'Download fehlgeschlagen'
    if (worker.state === 'activated' || worker.state === 'installed') workerError = ''
    displayWorker()
  })
  displayWorker()
}

async function prepareWorker() {
  try {
    if (!registration) {
      const existing = await navigator.serviceWorker.getRegistration(pagesUrl)
      registration = existing?.scope === pagesUrl ? existing :
        await navigator.serviceWorker.register('./sw.js', {scope:'./', updateViaCache:'none'})
      registration.addEventListener('updatefound',watchInstallation)
      watchInstallation()
    }
    displayWorker()
    if (navigator.onLine && !registration.installing) {
      await registration.update()
      watchInstallation()
      if (!registration.installing && (registration.waiting || registration.active)) {
        const result = await queryWorker(registration.waiting || registration.active,'repair')
        if (!result?.complete) workerError = 'Offline-Speicher unvollständig'
      }
    }
  } catch {
    if (navigator.onLine) workerError = 'Updateprüfung fehlgeschlagen'
  }
  await displayWorker()
}

function checkPublication() {
  if (publicationCheck) return publicationCheck
  workerError = ''
  publicationCheck = (async () => {
    await Promise.all([
      navigator.onLine ? checkOne('published',getPublished) : Promise.resolve(),
      swSupported ? prepareWorker() : Promise.resolve()
    ])
    remember(checkKey,check)
    renderCheck()
    await displayWorker()
  })().finally(() => { publicationCheck = null })
  return publicationCheck
}

async function reloadIfSafe() {
  const current = await queryWorker(registration.active)
  if (awaitingActivation && canRestart() && current?.complete && current.commit === awaitingActivation) {
    location.reload()
  }
}

$('applyUpdate').onclick = async () => {
  if (!candidate || !canRestart() || awaitingActivation) return
  awaitingActivation = candidate.commit
  updateButton()
  // Die Anwendung hat jede abgeschlossene Geste bereits in IndexedDB bestätigt.
  if (candidate.worker) await queryWorker(candidate.worker,'activate')
  else await reloadIfSafe()
  setTimeout(() => {
    awaitingActivation = null
    displayWorker()
  }, 6000)
}

if (swSupported) {
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (awaitingActivation) reloadIfSafe()
    else displayWorker()
  })
  window.addEventListener('online',checkPublication)
  window.addEventListener('offline',displayWorker)
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) checkPublication()
  })
  window.addEventListener('pageshow', event => { if (event.persisted) checkPublication() })
  setInterval(() => {
    if (!document.hidden && navigator.onLine) checkPublication()
  }, 15 * 60 * 1000)
  checkPublication()
} else displayWorker()
