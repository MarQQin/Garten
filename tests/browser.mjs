// Node 24, Chrome/Chromium. Ausschliesslich ein temporäres Profil und Loopback.
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdtempSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {setTimeout as delay} from 'node:timers/promises'
import {createServer} from 'node:http'
import {appFiles,render,root} from '../build.mjs'

// Beim Umrechnen auf die AudioContext-Rate kann Chrome ein Sample abrunden.
export async function audioFrameError(js,name,seconds) {
  const [length,rate]=await js(`[soundBuffers.${name}.length,soundBuffers.${name}.sampleRate]`)
  return Math.abs(length-Math.round(seconds*rate))
}

export async function until(predicate, description, attempts=150) {
  for (let i=0;i<attempts;i++) {
    if (await predicate()) return
    await delay(40)
  }
  throw Error('Zeitüberschreitung: '+description)
}

export async function launch(t) {
  const profile=mkdtempSync(join(tmpdir(),'garten-test-'))
  let stop,session
  async function restartBrowser() {
    if (stop) await stop()
    session=await start(profile,close=>{stop=close})
  }
  t.after(async()=>{
    try { if (stop) await stop() }
    finally { rmSync(profile,{recursive:true,force:true,maxRetries:5,retryDelay:200}) }
  })
  await restartBrowser()
  return {
    restartBrowser,
    visit:(origin,preview)=>session.visit(origin,preview),
    touch:(type,x,y)=>session.touch(type,x,y),
    mouse:(type,x,y)=>session.mouse(type,x,y),
    evaluate:expression=>session.evaluate(expression)
  }
}

async function start(profile,setStop) {
  const chrome=process.env.CHROME_BIN || (process.platform==='win32'
    ? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe' : 'google-chrome')
  const portFile=join(profile,'DevToolsActivePort')
  rmSync(portFile,{force:true})
  const child=spawn(chrome,[
    '--headless=new','--disable-gpu','--no-first-run','--disable-background-networking',
    '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1',
    '--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'
  ],{stdio:'ignore',windowsHide:true})
  let call
  const exit=once(child,'exit')
  exit.catch(()=>{})
  setStop(async()=>{
    if (child.pid && child.exitCode===null) {
      if (call) call('Browser.close').catch(()=>{})
      else child.kill()
      await Promise.race([exit,delay(3000,null,{ref:false})])
      if (child.exitCode===null) {
        child.kill()
        await exit
      }
    }
  })
  await once(child,'spawn')
  let port
  await until(()=>{
    if (child.exitCode!==null || child.signalCode) throw Error('Chrome beendet: '+(child.signalCode ?? child.exitCode))
    try { port=Number(readFileSync(portFile,'utf8').split('\n')[0]) }
    catch { return false }
    return !!port
  },'Chrome-Start',500)
  const target=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json()
  const ws=new WebSocket(target.find(tab=>tab.type==='page').webSocketDebuggerUrl)
  await once(ws,'open')
  const pending=new Map()
  let serial=0
  ws.onmessage=event=>{
    const {id,result,error}=JSON.parse(event.data)
    const task=pending.get(id)
    if (!task) return
    pending.delete(id)
    if (error) task.reject(Error(error.message))
    else task.resolve(result)
  }
  call=(method,params={})=>new Promise((resolve,reject)=>{
    const id=++serial
    pending.set(id,{resolve,reject})
    ws.send(JSON.stringify({id,method,params}))
  })
  await call('Network.enable')
  await call('Network.setBlockedURLs',{urls:['https://*','http://localhost:*','http://127.0.0.1:5173/*']})
  async function evaluate(expression) {
    const answer=await call('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true})
    if (answer.exceptionDetails) throw Error(answer.exceptionDetails.exception?.description || answer.exceptionDetails.text)
    return answer.result.value
  }
  async function visit(origin,preview=false) {
    if (!/^http:\/\/127\.0\.0\.1:\d+(\/Garten(\/test)?)?$/.test(origin)) throw Error('Nur lokale Testserver erlaubt')
    const url=origin+'/?instanz=dev&test='+serial+(preview?'&maus=1':'')
    await call('Page.navigate',{url})
    await until(()=>evaluate(`location.href===${JSON.stringify(url)} && document.readyState==='complete' &&
      typeof syncStarted!=='undefined' && syncStarted && !syncBusy && ready && !localState.pending &&
      !!$('syncReport').textContent`),'App-Start')
  }
  async function touch(type,x,y) {
    if (type==='Start') await call('Emulation.setTouchEmulationEnabled',{enabled:true})
    const coords=Array.isArray(x)?x:x===undefined?[]:[[x,y]]
    const points=await evaluate(`${JSON.stringify(coords)}.map(([x,y],id)=>{
      const p=new DOMPoint(x,y).matrixTransform($('scene').getScreenCTM())
      return {x:p.x,y:p.y,id}
    })`)
    await call('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:points})
  }
  async function mouse(type,x,y){
    const point=await evaluate(`(()=>{
      const p=new DOMPoint(${x},${y}).matrixTransform($('scene').getScreenCTM())
      return {x:p.x,y:p.y}
    })()`)
    await call('Input.dispatchMouseEvent',{type:'mouse'+type,...point,button:'left',
      buttons:type==='Released'?0:1,clickCount:type==='Moved'?0:1})
  }
  return {evaluate,visit,touch,mouse}
}

// Nur die in den Speicher geladene Testkopie erhält eine andere Adresse.
// Die App selbst hat keinen Schalter zum Umleiten von API-Aufrufen.
export async function serve(t, remote) {
  const base={dev:'',test:'/Garten/test',prod:'/Garten'}[remote.channel]
  const read=path=>readFileSync(join(root,path),path.endsWith('.wav')?null:'utf8')
  const files=new Map(appFiles(read).map(name=>[name,read(name)]))
  files.set('index.html',render(files.get('index.html'),remote.channel,'0'.repeat(40)).page)
  const server=createServer(async(req,res)=>{
    res.setHeader('Cache-Control','no-store')
    res.setHeader('Content-Security-Policy',"default-src 'self'; connect-src 'self'; style-src 'self' 'unsafe-inline'")
    const path=req.url.split('?')[0]
    if (path.startsWith('/fixture/')) {
      try { await remote.handle(req,res) }
      catch(error) { remote.error=error; res.destroy() }
      return
    }
    if (!path.startsWith(base+'/')) return res.writeHead(404).end()
    const name=path.slice(base.length+1)||'index.html'
    if (!files.has(name)) return res.writeHead(404).end()
    res.setHeader('Content-Type',name.endsWith('.wav')?'audio/wav':name.endsWith('.js')?'text/javascript':name.endsWith('.css')?'text/css':'text/html')
    res.end(files.get(name))
  })
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  t.after(()=>{
    server.close()
    server.closeAllConnections()
    if (remote.error) throw remote.error
  })
  const origin='http://127.0.0.1:'+server.address().port
  if (server.address().port===5173) throw Error('Port für echte Entwicklung reserviert')
  const script=files.get('github-sync.js')
    .replace(base ? 'https://marqqin.github.io' : 'http://localhost:5173',origin)
    .replace('https://api.github.com/repos/MarQQin/Garten-data/contents/',origin+'/fixture/')
  if (!script.includes(origin+'/fixture') || script.includes('api.github.com')) throw Error('Testisolierung fehlgeschlagen')
  files.set('github-sync.js',script)
  return origin+base
}
