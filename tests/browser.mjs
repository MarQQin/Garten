// Node 24, Chrome/Chromium. Ausschliesslich ein temporäres Profil und Loopback.
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {createHash} from 'node:crypto'
import {once} from 'node:events'
import {existsSync,mkdtempSync,readFileSync,readdirSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {setTimeout as delay} from 'node:timers/promises'
import {createServer} from 'node:http'
import {appFiles,bundle,render,root} from '../build.mjs'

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

// Mit Touch giesst die Kanne erst nach 130 ms. Ein langsamer Rechner braucht für Aufsetzen
// und Abbrechen manchmal länger, deshalb ruht dieser Zeitgeber während solcher Gesten.
export async function withoutPour(js,gestures) {
  await js(`window.realTimeout=setTimeout
    window.setTimeout=(run,ms,...args)=>realTimeout(run,ms===130?600000:ms,...args);void 0`)
  try { await gestures() }
  finally { await js('window.setTimeout=realTimeout;void 0') }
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
    finally {
      // Unter Windows hält Chrome das Profil gelegentlich noch offen. Ein Rest im
      // Temp-Ordner ist kein Testfehler und darf spätere Aufräumschritte nicht abbrechen.
      try { rmSync(profile,{recursive:true,force:true,maxRetries:5,retryDelay:200}) }
      catch (error) { if (!['EPERM','EBUSY','ENOTEMPTY'].includes(error.code)) throw error }
    }
  })
  await restartBrowser()
  return {
    restartBrowser,
    visit:(origin,preview)=>session.visit(origin,preview),
    touch:(type,x,y)=>session.touch(type,x,y),
    mouse:(type,x,y)=>session.mouse(type,x,y),
    screenSize:(width,height)=>session.screenSize(width,height),
    screenshot:()=>session.screenshot(),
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
    if (!/^http:\/\/127\.0\.0\.1:\d+(\/Garten(\/(test|topf))?)?$/.test(origin)) throw Error('Nur lokale Testserver erlaubt')
    const shelf=preview==='topf'||origin.endsWith('/topf')
    const url=origin+(shelf?'/?instanz=topf&test='+serial:
      '/?instanz=dev&test='+serial+(preview?'&'+(preview===true?'maus=1':preview):''))
    await call('Page.navigate',{url})
    await until(()=>evaluate(`location.href===${JSON.stringify(url)} && document.readyState==='complete' &&
      ready && !localState.pending && ${shelf?'!syncEnabled':
        "typeof syncStarted!=='undefined' && syncStarted && !syncBusy && !!$('syncReport').textContent"}`),'App-Start')
  }
  const screenSize=(width,height)=>call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:2,mobile:true})
  const screenshot=async()=>Buffer.from((await call('Page.captureScreenshot',{format:'png'})).data,'base64')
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
  return {evaluate,visit,touch,mouse,screenSize,screenshot}
}

// Nur die in den Speicher geladene Testkopie erhält eine andere Adresse.
// Die App selbst hat keinen Schalter zum Umleiten von API-Aufrufen.
export async function serve(t, remote) {
  const base={dev:'',test:'/Garten/test',prod:'/Garten',topf:'/Garten/topf'}[remote.channel]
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
  files.set('github-sync.js',isolateSync(files.get('github-sync.js'),origin,base))
  return origin+base
}

export function isolateSync(source,origin,base) {
  const script=source
    .replace(base ? 'https://marqqin.github.io' : 'http://localhost:5173',origin)
    .replace('https://api.github.com/repos/MarQQin/Garten-data/contents/',origin+'/fixture/')
  if (!script.includes(origin+'/fixture') || script.includes('api.github.com')) throw Error('Testisolierung fehlgeschlagen')
  return script
}

// Unabhängige Dateihistorie. Jeder HTTP-Schreibversuch muss die richtige Basis haben.
export class Remote {
  constructor(channel) { this.channel=channel }
  get filename() { return this.channel+'.json' }
  history=[]
  attempts=0
  error=null
  status=0
  fault=''
  get current() { return this.history.at(-1) }
  commit(state) {
    this.history.push({sha:this.history.length.toString(16).padStart(40,'a'),state:structuredClone(state)})
  }
  file() {
    const {state,sha}=this.current
    const data=this.fault==='invalid' ? '{' : JSON.stringify(state)
    return {type:'file',path:this.filename,encoding:'base64',sha,content:Buffer.from(data).toString('base64')}
  }
  async handle(req,res) {
    if (req.method==='GET') {
      assert.equal(req.url,'/fixture/'+this.filename+'?ref=main')
      if (this.status) return res.writeHead(this.status).end()
      if (!this.current) return res.writeHead(404).end()
      return res.end(JSON.stringify(this.file()))
    }
    assert.equal(req.method,'PUT')
    assert.equal(req.url,'/fixture/'+this.filename)
    assert.equal(req.headers.authorization,'Bearer fixture')
    this.attempts++
    let body=''
    for await (const chunk of req) body+=chunk
    const {sha,branch,content}=JSON.parse(body)
    assert.equal(branch,'main')
    // Auch der Browser darf einen PUT auf einer abgerissenen Verbindung
    // wiederholen. Der Server akzeptiert die veraltete Basis kein zweites Mal.
    if (sha!==this.current?.sha) return res.writeHead(409).end()
    const state=JSON.parse(Buffer.from(content,'base64'))
    assert.equal(state.instance,this.channel)
    assert.ok(!JSON.stringify(state).includes('fixture'))
    if (this.fault==='race') {
      state.beds[0].moisture.fill(0.98)
      this.commit(state)
      return res.writeHead(409).end()
    }
    const interrupt=()=>{
      res.writeHead(200,{'Content-Length':200})
      res.write('{"content":',()=>res.destroy())
    }
    if (this.fault==='before') return interrupt()
    this.commit(state)
    if (this.fault==='after') return interrupt()
    if (this.fault==='disconnect') return res.destroy()
    if (this.fault==='wait') await new Promise(resolve=>{this.release=resolve})
    res.end(JSON.stringify({content:this.file()}))
  }
}

const types={html:'text/html',js:'text/javascript',css:'text/css',wav:'audio/wav',png:'image/png',
  json:'application/json',webmanifest:'application/manifest+json'}

// Mehrere Builds des Arbeitsstands unter derselben Adresse. builds ordnet jedem
// Commit Textänderungen zu, {Datei: Inhalt => neuer Inhalt}. GitHub wird simuliert.
export async function serveBuilds(t,channel,builds,remote=new Remote(channel)) {
  const base={test:'/Garten/test',prod:'/Garten',topf:'/Garten/topf'}[channel]
  const dir=mkdtempSync(join(tmpdir(),'garten-update-'))
  const site={commit:Object.keys(builds)[0],fault:'',hits:0}
  const server=createServer(async(req,res)=>{
    if (site.fault==='offline') return req.socket.destroy()
    res.setHeader('Cache-Control','no-store')
    res.setHeader('Content-Security-Policy',"default-src 'self'; connect-src 'self'; style-src 'self' 'unsafe-inline'")
    const path=new URL(req.url,'http://localhost').pathname
    if (path.startsWith('/fixture/')) {
      try { await remote.handle(req,res) }
      catch(error) { remote.error=error; res.destroy() }
      return
    }
    const name=path.slice(base.length+1)||'index.html'
    const file=join(dir,site.commit,name)
    if (!path.startsWith(base+'/') || !existsSync(file)) return res.writeHead(404).end()
    const content=readFileSync(file)
    res.setHeader('Content-Type',types[name.split('.').at(-1)])
    if (name.endsWith('/giessen.wav') && site.fault) {
      site.hits++
      if (site.fault==='interrupt') {
        res.writeHead(200,{'Content-Length':content.length})
        res.write(content.subarray(0,1000),()=>res.destroy())
        return
      }
      content[content.length-1]^=1
    }
    res.end(content)
  })
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  t.after(()=>{
    server.close()
    server.closeAllConnections()
    rmSync(dir,{recursive:true,force:true,maxRetries:5})
    if (remote.error) throw remote.error
  })
  const origin='http://127.0.0.1:'+server.address().port
  for (const [commit,changes] of Object.entries(builds)) {
    bundle(join(dir,commit),channel,commit,file=>{
      const content=readFileSync(join(root,file))
      if (file==='github-sync.js') return Buffer.from(isolateSync(content.toString('utf8'),origin,base))
      return changes[file] ? Buffer.from(changes[file](content.toString('utf8'))) : content
    })
  }
  site.assets=commit=>Object.fromEntries(readdirSync(join(dir,commit,'assets',commit)).map(name=>[
    '/assets/'+commit+'/'+name,
    createHash('sha256').update(readFileSync(join(dir,commit,'assets',commit,name))).digest('hex')
  ]))
  return {site,remote,origin:origin+base}
}
