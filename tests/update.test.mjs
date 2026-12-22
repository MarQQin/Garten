import {test} from 'node:test'
import assert from 'node:assert/strict'
import {launch,serveBuilds,until} from './browser.mjs'

const oldCommit='1'.repeat(40),newCommit='2'.repeat(40)

test('PWA · Versionswechsel mit Netzfehlern, laufender Geste und Offline-Neustart',{timeout:150000},async t=>{
  const {site,origin}=await serveBuilds(t,'test',{[oldCommit]:{},[newCommit]:{}})
  const chrome=await launch(t)
  const js=chrome.evaluate
  const running=()=>js('buildInfo.commit')
  const active=()=>js('queryWorker(registration?.active)')
  const button=()=>js("({hidden:$('applyUpdate').hidden,disabled:$('applyUpdate').disabled})")
  const state=()=>js('({saved:localState.saved,sync:localState.sync})')
  const open={hidden:false,disabled:false},locked={hidden:false,disabled:true}

  await chrome.visit(origin)
  await until(async()=>(await active())?.complete,'Erste Version offline bereit',500)
  await js('garden.beds[0].moisture[0]=.4;save()')
  await until(()=>js('localState.pending===0'),'IndexedDB')
  const before=await state()
  assert.equal(before.sync.pendingRevision,before.saved.revision)

  site.commit=newCommit
  for (const fault of ['interrupt','corrupt']) await t.test('Alte Version bleibt bei '+fault,async()=>{
    site.fault=fault
    site.hits=0
    await js('checkPublication().then(()=>{})')
    await until(()=>js("!registration.installing && workerError!==''"),'Abgelehnter Download',500)
    assert.ok(site.hits>0)
    assert.equal(await js('!!registration.waiting'),false)
    assert.equal((await button()).hidden,true)
    assert.deepEqual([(await active()).commit,(await active()).complete],[oldCommit,true])
  })

  await t.test('Alte Version startet offline',async()=>{
    site.fault='offline'
    await chrome.restartBrowser()
    await chrome.visit(origin)
    assert.equal(await running(),oldCommit)
    assert.deepEqual(await state(),before)
  })

  await t.test('Button folgt dem Gestenende ohne neue Prüfung',async()=>{
    await chrome.touch('Start',600,120)
    assert.equal(await js('!!drag'),true)
    site.fault=''
    await js('checkPublication().then(()=>{})')
    await until(()=>js('!!candidate'),'Neue Version bereit',500)
    // Alle Prüfungen abwarten. Danach darf nur noch das Gestenende den Zustand ändern.
    await until(()=>js('!publicationCheck && !registration.installing'),'Ende der Prüfung')
    const settled=async()=>{
      let id
      await until(async()=>{const last=id;id=await js('refreshId');return last===id},'Ruhige Anzeige')
      return id
    }
    const id=await settled()
    assert.deepEqual(await button(),locked)
    await chrome.touch('End')
    assert.equal(await js('drag'),null)
    assert.deepEqual(await button(),open)

    await chrome.touch('Start',600,120)
    await js('updateButton()')
    assert.deepEqual(await button(),locked)
    await chrome.touch('Cancel')
    assert.deepEqual(await button(),open)

    await chrome.touch('Start',[[500,120],[700,120]])
    await js('updateButton()')
    assert.deepEqual(await button(),locked)
    await chrome.touch('End')
    assert.deepEqual(await button(),open)
    assert.equal(await js('refreshId'),id)
    assert.deepEqual(await state(),before)
  })

  await t.test('Ausstehende Speicherung sperrt den Wechsel',async()=>{
    await js('localState.pending++;storageChanged()')
    assert.deepEqual(await button(),locked)
    await js("$('applyUpdate').onclick()")
    assert.equal(await js('awaitingActivation'),null)
    await js('localState.pending--;storageChanged()')
    assert.deepEqual(await button(),open)
  })

  await t.test('Neue Version vollständig, auch offline, mit unverändertem Garten',async()=>{
    await js("setTimeout(()=>$('applyUpdate').click(),0);void 0")
    await until(()=>js(`buildInfo.commit==='${newCommit}' && ready && !!registration && !localState.pending`).catch(()=>false),'Versionswechsel',500)
    const complete=async()=>{
      assert.equal(await running(),newCommit)
      assert.equal((await active()).commit,newCommit)
      assert.deepEqual(await state(),before)
      const cached=await js(`(async()=>{
        const names=await caches.keys(),cache=await caches.open(names[0]),result={}
        for(const request of await cache.keys()){
          const path=new URL(request.url).pathname.slice(${'/Garten/test'.length})
          if(!path.startsWith('/assets/'))continue
          const digest=await crypto.subtle.digest('SHA-256',await (await cache.match(request)).arrayBuffer())
          result[path]=Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('')
        }
        return {names:names.length,result}
      })()`)
      assert.equal(cached.names,1)
      assert.deepEqual(cached.result,site.assets(newCommit))
      assert.ok(await js(`[...document.scripts].filter(s=>s.src).every(s=>s.src.includes('/assets/${newCommit}/'))`))
    }
    await complete()
    site.fault='offline'
    await chrome.restartBrowser()
    await chrome.visit(origin)
    await complete()
  })
})
