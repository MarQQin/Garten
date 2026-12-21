import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'

function fixture(instanceId='dev',origin='http://localhost:5173',channel='dev',pathname='/') {
  const api = {instanceId,location:{origin,pathname},buildInfo:{channel},crypto,structuredClone,
    version:'1.0.0',TextEncoder,TextDecoder,atob,btoa,AbortController,setTimeout,clearTimeout}
  for (const name of ['austrieb.js','datenformat.js','winde.js','wiese.js','beet.js','github-sync.js']) {
    runInNewContext(readFileSync(new URL('../'+name,import.meta.url),'utf8'),api)
  }
  const state = api.createGarden(instanceId,true)
  api.stamp(state)
  const meta = {gardenId:state.gardenId,pendingRevision:1,confirmedSha:null}
  const remote = {state:structuredClone(state),sha:'a'.repeat(40)}
  return {api,state,meta,remote}
}

test('Erstanlage, verlorene Antwort und spätere Gesten',()=>{
  const {api,state,meta,remote} = fixture()
  assert.equal(api.syncDecision(null,null,null),'empty')
  assert.equal(api.syncDecision(null,null,remote),'load')
  assert.equal(api.syncDecision(state,meta,null),'create')
  meta.flight=structuredClone(state)
  state.beds[0].moisture[0]=0.55
  api.stamp(state)
  meta.pendingRevision=2
  assert.equal(api.syncDecision(state,meta,remote),'confirm')
  const next=api.acknowledged(meta,state,remote)
  assert.equal(next.confirmedRevision,1)
  assert.equal(next.pendingRevision,2)
  assert.equal(api.syncDecision(state,next,remote),'write')
  assert.equal(api.syncDecision(state,next,null),'missing')
  assert.equal(api.syncDecision(state,next,{...remote,sha:'b'.repeat(40)}),'conflict')
  assert.equal(api.syncDecision(state,next,{...remote,state:{...state,gardenId:'other'}}),'conflict')
})

test('Nur validierte dev.json lesen, UTF-8 und SHA korrekt übertragen',async()=>{
  const {api,state,remote}=fixture()
  const file={content:api.encodeGarden(state),encoding:'base64',sha:remote.sha,path:'dev.json',type:'file'}
  assert.equal(JSON.stringify(api.readSyncFile(file).state),JSON.stringify(state))
  for (const change of [{path:'prod.json'},{content:'!'},{sha:''},
    {content:api.encodeGarden({...state,instance:'test'})},
    ...[12,13,14,16].map(schemaVersion=>({content:api.encodeGarden({...state,schemaVersion})}))]) {
    assert.throws(()=>api.readSyncFile({...file,...change}))
  }
  let request
  api.fetch=async(url,options)=>{
    request={url,options}
    return Response.json({content:file})
  }
  await api.syncRequest('dummy',{state,sha:remote.sha})
  assert.equal(request.url,'https://api.github.com/repos/MarQQin/Garten-data/contents/dev.json')
  assert.equal(request.options.redirect,'error')
  const body=JSON.parse(request.options.body)
  assert.equal(body.branch,'main')
  assert.equal(body.sha,remote.sha)
  assert.equal(body.content,file.content)
  assert.ok(!request.options.body.includes('dummy'))
})

const pages='https://marqqin.github.io'
test('Falsche Instanz, falscher Build oder falscher Pfad verhindern jeden Schreibversuch',async()=>{
  for (const args of [['prod'],['test'],['dev',pages],['test',pages,'test','/Garten/'],
    ['prod',pages,'prod','/Garten/test/'],['dev',pages,'test','/Garten/test/'],
    ['prod',pages,'test','/Garten/'],['test',pages,'prod','/Garten/test/'],
    ['prod',pages,'prod','/Garten/fremd/'],['prod','https://example.org','prod','/Garten/'],
    ['test',pages,'test','/Garten/test/fremd/'],['test','https://example.org','test','/Garten/test/']]) {
    const {api,state}=fixture(...args)
    let sent=false
    api.fetch=()=>{sent=true}
    await assert.rejects(api.syncRequest('dummy',{state,create:true}))
    assert.equal(sent,false)
  }
})

for (const channel of ['test','prod']) test('iPad akzeptiert nur '+channel+'.json und passende Spielstände',async()=>{
  const base=channel==='prod'?'/Garten/':'/Garten/test/'
  for(const path of [base,base+'index.html']){
    const {api,state,remote}=fixture(channel,pages,channel,path)
    const file={type:'file',path:channel+'.json',sha:remote.sha,encoding:'base64',content:api.encodeGarden(state)}
    assert.equal(api.readSyncFile(file).state.instance,channel)
    const requests=[]
    api.fetch=async(url,options)=>{
      requests.push([url,options.method])
      return Response.json({content:file})
    }
    for (const instance of ['dev',channel==='prod'?'test':'prod']) {
      assert.throws(()=>api.readSyncFile({...file,path:instance+'.json'}))
      assert.throws(()=>api.readSyncFile({...file,content:api.encodeGarden({...state,instance})}))
      await assert.rejects(api.syncRequest('dummy',{state:{...state,instance},create:true}))
    }
    await api.syncRequest('dummy',{state,create:true})
    assert.deepEqual(requests,[['https://api.github.com/repos/MarQQin/Garten-data/contents/'+file.path,'PUT']])
  }
})

test('Fehler sind keine Bestätigungen oder Aufforderungen zur Neuanlage',async()=>{
  const {api,state}=fixture()
  for (const status of [401,403,404,409,422,500]) {
    api.fetch=async()=>new Response(null,{status})
    await assert.rejects(api.syncRequest('dummy',{state,create:true}), error=>error.status===status)
  }
  api.fetch=async()=>{throw Error('offline')}
  await assert.rejects(api.syncRequest('dummy',{state}), /Schreibbedingung/)
  await assert.rejects(api.syncRequest('dummy'),error=>error.retry)
})
