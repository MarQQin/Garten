import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'

function fixture(instanceId='dev',origin='http://localhost:5173') {
  const api = {instanceId,location:{origin},buildInfo:{channel:'dev'},crypto,structuredClone,
    version:'0.6.0',TextEncoder,TextDecoder,atob,btoa,AbortController,setTimeout,clearTimeout}
  for (const name of ['datenformat.js','dev-sync.js']) {
    runInNewContext(readFileSync(new URL('../'+name,import.meta.url),'utf8'),api)
  }
  const state = api.createGarden('dev',true)
  api.stamp(state)
  const meta = {gardenId:state.gardenId,pendingRevision:1,confirmedSha:null}
  const remote = {state:structuredClone(state),sha:'a'.repeat(40)}
  return {api,state,meta,remote}
}

test('Erstanlage, verlorene Antwort und spätere Gesten',()=>{
  const {api,state,meta,remote} = fixture()
  assert.equal(api.devDecision(null,null,null),'empty')
  assert.equal(api.devDecision(null,null,remote),'load')
  assert.equal(api.devDecision(state,meta,null),'create')
  meta.flight=structuredClone(state)
  state.moisture[0]=0.55
  api.stamp(state)
  meta.pendingRevision=2
  assert.equal(api.devDecision(state,meta,remote),'confirm')
  const next=api.acknowledged(meta,state,remote)
  assert.equal(next.confirmedRevision,1)
  assert.equal(next.pendingRevision,2)
  assert.equal(api.devDecision(state,next,remote),'write')
  assert.equal(api.devDecision(state,next,null),'missing')
  assert.equal(api.devDecision(state,next,{...remote,sha:'b'.repeat(40)}),'conflict')
  assert.equal(api.devDecision(state,next,{...remote,state:{...state,gardenId:'other'}}),'conflict')
})

test('Nur validierte dev.json lesen, UTF-8 und SHA korrekt übertragen',async()=>{
  const {api,state,remote}=fixture()
  const file={content:api.encodeGarden(state),encoding:'base64',sha:remote.sha,path:'dev.json',type:'file'}
  assert.equal(JSON.stringify(api.readDevFile(file).state),JSON.stringify(state))
  for (const change of [{path:'prod.json'},{content:'!'},{sha:''},
    {content:api.encodeGarden({...state,instance:'test'})},{content:api.encodeGarden({...state,schemaVersion:4})}]) {
    assert.throws(()=>api.readDevFile({...file,...change}))
  }
  let request
  api.fetch=async(url,options)=>{
    request={url,options}
    return Response.json({content:file})
  }
  await api.devRequest('dummy',{state,sha:remote.sha})
  assert.equal(request.url,'https://api.github.com/repos/MarQQin/Garten-data/contents/dev.json')
  assert.equal(request.options.redirect,'error')
  const body=JSON.parse(request.options.body)
  assert.equal(body.branch,'main')
  assert.equal(body.sha,remote.sha)
  assert.equal(body.content,file.content)
  assert.ok(!request.options.body.includes('dummy'))
})

test('Nur die lokale dev-Instanz darf schreiben',async()=>{
  for (const args of [['prod'],['test'],['dev','https://marqqin.github.io']]) {
    const {api,state}=fixture(...args)
    let sent=false
    api.fetch=()=>{sent=true}
    await assert.rejects(api.devRequest('dummy',{state}))
    assert.equal(sent,false)
  }
})

test('Fehler sind keine Bestätigungen oder Aufforderungen zur Neuanlage',async()=>{
  const {api,state}=fixture()
  for (const status of [401,403,404,409,422,500]) {
    api.fetch=async()=>new Response(null,{status})
    await assert.rejects(api.devRequest('dummy',{state,create:true}), error=>error.status===status)
  }
  api.fetch=async()=>{throw Error('offline')}
  await assert.rejects(api.devRequest('dummy',{state}), /Schreibbedingung/)
  await assert.rejects(api.devRequest('dummy'),error=>error.retry)
})
