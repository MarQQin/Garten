import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {launch,serveBuilds,until} from './browser.mjs'

const source=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8')
const sample=schema=>JSON.parse(source('tests/gaerten/schema-'+schema+'.json'))
const number=name=>Number(source('beet.js').match(new RegExp('^const '+name+'=(\\d+)$','m'))[1])
const oldest=number('oldestSchema'),current=number('schemaVersion')
const hour=3600000

function model(change=text=>text) {
  const api={version:'9.0.0',crypto,structuredClone}
  for (const name of ['austrieb.js','datenformat.js','winde.js','wiese.js','beet.js']) {
    runInNewContext(name==='beet.js' ? change(source(name)) : source(name),api)
  }
  return api
}

// Künftiges Format mit einem zusätzlichen Feld. Der Schritt entspricht einer echten Ergänzung in beet.js.
function future(step) {
  return text=>{
    // Git kann unter Windows CRLF auschecken.
    text=text.replaceAll('\r\n','\n')
    for (const [from,to] of [
      ['const schemaVersion='+current+'\n','const schemaVersion='+(current+1)+'\n'],
      ['\nfunction createGarden(','\nmigrations['+current+']='+step+'\nfunction createGarden('],
      ["fields(state.settings,'sound')","fields(state.settings,'sound probe')"]
    ]) {
      assert.equal(text.split(from).length,2,from)
      text=text.replace(from,()=>to)
    }
    return text
  }
}
const addProbe='state=>{state.settings.probe=1}'
// Was der Spieler wiedererkennt. Alter und Wasser laufen beim Öffnen weiter.
const shape=garden=>garden.plants.map(({id,slot,x,y,plant})=>
  ({id,slot,x,y,species:plant.species,cuts:plant.cuts,pruned:plant.pruned,color:plant.color,
    stems:plant.stems?.map(s=>[s.x,s.height,s.cutAt])}))

test('Jedes veröffentlichte Format seit Schema 16 bleibt lesbar und wächst weiter',()=>{
  assert.equal(oldest,16)
  const names=Array.from({length:current-oldest+1},(_,i)=>'schema-'+(oldest+i)+'.json')
  assert.deepEqual(readdirSync(new URL('gaerten/',import.meta.url)).sort(),names)
  const api=model()
  for (let schema=oldest;schema<=current;schema++) {
    const raw=sample(schema),before=structuredClone(raw)
    assert.equal(raw.schemaVersion,schema)
    assert.equal(new Set(raw.plants.map(e=>e.plant.species)).size,{16:10,17:12}[schema]??13)
    const garden=api.loadGarden(raw,'prod')
    assert.deepEqual(raw,before)
    assert.equal(garden.schemaVersion,current)
    assert.equal(garden.gardenId,raw.gardenId)
    assert.equal(garden.revision,raw.revision)
    assert.equal(JSON.stringify(shape(garden)),JSON.stringify(shape(raw)))
    if (schema===current) assert.deepEqual(structuredClone(garden),raw)
    for (let i=0;i<60;i++) {
      for (const bed of garden.beds) bed.moisture.fill(.7,4,13)
      api.advanceClock(garden,garden.lastSeen+12*hour)
      api.validateGarden(garden,'prod')
    }
  }
})

test('Schritte laufen auf einer Kopie, fehlerhafte Ergebnisse werden abgelehnt',()=>{
  const raw=sample(current),before=structuredClone(raw)
  const next=model(future(addProbe)).loadGarden(raw,'prod')
  assert.equal(next.schemaVersion,current+1)
  assert.equal(next.settings.probe,1)
  for (const step of ['state=>{}','state=>{throw Error()}','state=>{state.settings.probe=1;state.plants[0].slot=99}']) {
    assert.throws(()=>model(future(step)).loadGarden(raw,'prod'))
  }
  assert.deepEqual(raw,before)
})

// Der Fünf-Sekunden-Takt darf zwischen Vergleichsstand und Update nichts speichern.
function withoutTimer(text) {
  const timer='let growthTimer=setInterval(refreshGrowth,5000)'
  assert.equal(text.split(timer).length,2)
  return text.replace(timer,'let growthTimer=0')
}

const oldCommit='1'.repeat(40),brokenCommit='2'.repeat(40),newCommit='3'.repeat(40)
test('Geschenk-PWA · neues Format nach Update, fehlerhafte Zwischenversion und verlorene Antwort',{timeout:150000},async t=>{
  const {site,remote,origin}=await serveBuilds(t,'prod',{
    [oldCommit]:{'garten.js':withoutTimer},
    [brokenCommit]:{'garten.js':withoutTimer,'beet.js':future('state=>{throw Error()}')},
    [newCommit]:{'garten.js':withoutTimer,'beet.js':future(addProbe)}
  })
  const chrome=await launch(t)
  const js=chrome.evaluate
  const idle=()=>until(()=>js('!syncBusy && !localState.pending'),'Ende der Speicherung')
  const copies=()=>js(`new Promise(resolve=>{
    const store=db.transaction('states').objectStore('states')
    const range=IDBKeyRange.bound(backupPrefix,backupPrefix+'\\uffff')
    const keys=store.getAllKeys(range),values=store.getAll(range)
    values.onsuccess=()=>resolve(keys.result.map((key,i)=>({reason:key.slice(backupPrefix.length).split(':')[1],state:values.result[i]})))
  })`)
  const update=async(commit,done)=>{
    site.commit=commit
    await js('checkPublication().then(()=>{})')
    await until(()=>js("!$('applyUpdate').hidden && !$('applyUpdate').disabled"),'Update angeboten',500)
    await js("setTimeout(()=>$('applyUpdate').click(),0);void 0")
    await until(()=>js(`buildInfo.commit==='${commit}' && ${done}`).catch(()=>false),'Versionswechsel',500)
  }

  await chrome.visit(origin)
  await until(async()=>(await js('queryWorker(registration?.active)'))?.complete,'Offline bereit',500)
  await js("window.confirm=()=>true;configureSync(()=>({token:'fixture',auto:true}))")
  await js(`showPreview(${JSON.stringify(sample(current))},'Beispiel');$('acceptImport').click()`)
  await idle()
  // Offene Blüten jetzt als gesehen speichern, nicht erst nach einem späteren Neustart.
  await js('refreshGrowth()')
  await idle()
  await js("runSync('create')")
  assert.equal(remote.history.length,1)
  // Die Datei kommt an, die Bestätigung nicht. Danach folgt noch eine lokale Änderung.
  await js('garden.beds[2].moisture[0]=.31;save()')
  await idle()
  remote.fault='after'
  await js("runSync('save')")
  remote.fault=''
  await js('clearTimeout(syncTimer);garden.beds[2].moisture[0]=.32;save()')
  await idle()
  const before=await js('localState.saved'),metadata=await js('localState.sync')
  assert.equal(before.schemaVersion,current)
  assert.equal(remote.history.length,2)
  assert.equal(metadata.confirmedRevision,remote.history[0].state.revision)
  const uploaded=structuredClone(remote.history)

  await t.test('Fehlerhafte Übernahme lässt Garten, Kopien und GitHub unverändert',async()=>{
    await update(brokenCommit,"!!localState.error && !!localState.saved")
    assert.equal(await js('ready'),false)
    assert.deepEqual(await js('localState.saved'),before)
    assert.deepEqual(await js('localState.sync'),metadata)
    assert.deepEqual(await copies(),[])
    assert.equal(await js("$('archiveOld').hidden"),true)
    assert.deepEqual(remote.history,uploaded)
  })

  await t.test('Korrigiertes Update übernimmt denselben Garten und bewahrt das Original',async()=>{
    await update(newCommit,"document.readyState==='complete' && ready && syncStarted && !syncBusy && !localState.pending")
    const saved=await js('localState.saved')
    assert.equal(saved.schemaVersion,current+1)
    assert.equal(saved.settings.probe,1)
    assert.equal(saved.gardenId,before.gardenId)
    assert.ok(saved.revision>before.revision)
    assert.deepEqual(shape(saved),shape(before))
    assert.deepEqual(await copies(),[{reason:'Update',state:before}])
  })

  await t.test('GitHub erhält das neue Format auf der bestätigten Basis',async()=>{
    await until(async()=>{
      await js("runSync('auto')")
      return js('!syncBusy && localState.sync.pendingRevision===null')
    },'Sicherung')
    assert.equal(await js('syncProblem'),false)
    assert.deepEqual(remote.history.slice(0,2),uploaded)
    assert.equal(remote.history.length,3)
    assert.deepEqual(remote.current.state,await js('localState.saved'))
  })

  await t.test('Offline-Neustart wandelt nicht erneut um',async()=>{
    const saved=await js('localState.saved')
    site.fault='offline'
    await chrome.restartBrowser()
    await chrome.visit(origin)
    assert.equal(await js('buildInfo.commit'),newCommit)
    assert.deepEqual(await js('localState.saved'),saved)
    assert.equal((await copies()).length,1)
    site.fault=''
  })

  await t.test('Kopie im alten Format lässt sich wiederherstellen',async()=>{
    const [{state}]=await copies()
    await js(`showPreview(${JSON.stringify(state)},'Lokale Kopie');$('acceptImport').click()`)
    await idle()
    assert.equal(await js('localState.error'),'')
    const saved=await js('localState.saved')
    assert.equal(saved.schemaVersion,current+1)
    assert.deepEqual(shape(saved),shape(before))
  })

  await t.test('Leeres Gerät lädt eine GitHub-Sicherung im alten Format',async sub=>{
    remote.commit(before)
    const files=remote.history.length
    const fresh=await launch(sub)
    await fresh.visit(origin)
    await fresh.evaluate("window.confirm=()=>true;configureSync(()=>({token:'fixture',auto:false}))")
    await fresh.evaluate("runSync('load')")
    const saved=await fresh.evaluate('localState.saved')
    assert.equal(saved.schemaVersion,current+1)
    assert.equal(saved.revision,before.revision+1)
    assert.deepEqual(shape(saved),shape(before))
    await fresh.evaluate("runSync('save')")
    assert.equal(await fresh.evaluate('localState.sync.pendingRevision'),null)
    assert.equal(remote.history.length,files+1)
    assert.deepEqual(remote.current.state,await fresh.evaluate('localState.saved'))
  })
})
