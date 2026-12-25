import assert from 'node:assert/strict'
import {test} from 'node:test'
import {launch,serve,until} from './browser.mjs'

test('Tonausfall · Neuer AudioContext nach Unterbrechung, hängendem Start und stehender Uhr',async t=>{
  const chrome=await launch(t)
  const js=chrome.evaluate
  await chrome.visit(await serve(t,{channel:'dev',handle(req,res){res.writeHead(404).end()}}))
  const tap=async()=>{
    await chrome.mouse('Pressed',400,400)
    await chrome.mouse('Released',400,400)
  }
  const running=()=>until(()=>js("audio?.state==='running'"),'Ton läuft')
  const checked=()=>until(()=>js('audioCheck===0'),'Ton geprüft')
  const rebuilt=async(count,reason)=>{
    await until(()=>js(`!audioBusy&&audioLog.rebuilds===${count}`),'Neuaufbau')
    assert.ok((await js('audioLog.last')).startsWith(reason))
    assert.equal(await js('audio!==broken'),true)
    await until(()=>js("broken.state==='closed'"),'Alter Kontext geschlossen')
    await running()
    assert.ok(await js('(()=>{const src=gardenEffect("cut",.45);return src?.context===audio})()'))
    await checked()
    assert.equal(await js('audioStale'),'')
  }
  await tap()
  await running()
  await until(()=>js('Object.keys(soundBuffers).length===6'),'Aufnahmen decodiert')
  await checked()

  // Ein gesunder Kontext bleibt bestehen.
  await js('window.broken=audio;window.cut=soundBuffers.cut;void 0')
  await tap()
  await checked()
  await tap()
  assert.equal(await js('audio===broken&&audioLog.rebuilds===0'),true)
  await checked()

  // Rückkehr aus dem Hintergrund. Erst das Ende der Berührung ersetzt den Kontext.
  await js(`Object.defineProperty(document,'hidden',{value:true,configurable:true})
    document.dispatchEvent(new Event('visibilitychange'))
    delete document.hidden
    document.dispatchEvent(new Event('visibilitychange'))`)
  await chrome.mouse('Pressed',400,400)
  assert.equal(await js('audio===broken'),true)
  await chrome.mouse('Released',400,400)
  await rebuilt(1,'Rückkehr in die App')
  assert.equal(await js('cut===soundBuffers.cut'),true)

  // resume() kehrt nie zurück.
  await js(`window.broken=audio
    Object.defineProperty(audio,'state',{get:()=>'interrupted',configurable:true})
    audio.resume=()=>new Promise(()=>{})
    const close=audio.close.bind(audio)
    audio.close=()=>{delete broken.state;return close()};void 0`)
  await tap()
  await checked()
  await tap()
  await rebuilt(2,'Zustand interrupted')

  // Der Kontext meldet «running», gibt aber nichts aus.
  await js(`window.broken=audio
    Object.defineProperty(audio,'currentTime',{value:7});void 0`)
  await tap()
  await checked()
  await tap()
  await rebuilt(3,'Audiouhr steht')

  // Giessen funktioniert mit den vorhandenen Aufnahmen im neuen Kontext.
  await chrome.mouse('Pressed',1040,740)
  await chrome.mouse('Released',1040,740)
  await chrome.mouse('Pressed',300,420)
  await until(()=>js('pourSource?.context===audio'),'Giesston im neuen Kontext')
  await chrome.mouse('Released',300,420)
  assert.equal(await js('pourSource'),null)

  // Ausgeschalteter Ton löst keinen Neuaufbau aus.
  await js("setSound(false);audioStale='Test'")
  await tap()
  assert.equal(await js('audioLog.rebuilds'),3)
  await js('openMaintenance()')
  assert.match(await js("$('audioState').textContent"),/^Aus · running3× neu aufgebaut, zuletzt: Audiouhr steht/)
})

test('Tonausfall · Gescheiterte Aufnahmen werden bei der nächsten Berührung nachgeladen',async t=>{
  const chrome=await launch(t)
  const js=chrome.evaluate
  const origin=await serve(t,{channel:'dev',handle(req,res){res.writeHead(404).end()}})
  const tap=async()=>{
    await chrome.mouse('Pressed',400,400)
    await chrome.mouse('Released',400,400)
  }
  await chrome.visit(origin)
  // Die Laufgeräusche der Maus scheitern je einmal beim Decodieren, das Giessen nicht.
  await js(`window.failed=0
    const decode=AudioContext.prototype.decodeAudioData
    const lengths=Promise.all(['run','rustle'].map(name=>fetch(document.querySelector('[data-audio='+name+']').href).then(r=>r.arrayBuffer()).then(b=>b.byteLength)))
    AudioContext.prototype.decodeAudioData=async function(data){
      if(failed<2&&(await lengths).includes(data.byteLength)){failed++;throw new DOMException('Probe','EncodingError')}
      return decode.call(this,data)
    }
    void 0`)
  await tap()
  await until(()=>js("audio?.state==='running'&&!!soundBuffers.pour&&failed===2"),'Giesston ohne Laufgeräusche')
  assert.equal(await js("'run' in soundBuffers||'rustle' in soundBuffers"),false)
  await js('openMaintenance()')
  assert.match(await js("$('audioState').textContent"),/4 von 6 Aufnahmen, es fehlen: run, rustle/)
  await js('settings.close()')
  await until(async()=>{
    await tap()
    return js('Object.keys(soundBuffers).length===6')
  },'Aufnahmen nachgeladen')
  assert.ok(await js("!!gardenEffect('rustle',.01)&&!!gardenEffect('run',.01)"))
  assert.equal(await js('audioLog.rebuilds'),0)
})

test('Tonausfall · Hängende gemeinsame Ausgabe wird vor dem Neustart wirklich gestoppt',async t=>{
  const chrome=await launch(t)
  const js=chrome.evaluate
  await chrome.visit(await serve(t,{channel:'dev',handle(req,res){res.writeHead(404).end()}}))
  const tap=async()=>{
    await chrome.mouse('Pressed',400,400)
    await chrome.mouse('Released',400,400)
  }
  // Modell des vermuteten iPad-Fehlers: Alle Kontexte teilen eine Ausgabe. Hängt sie, melden
  // auch neue Kontexte «running» bei stehender Uhr, bis kein Kontext mehr läuft.
  await js(`window.unit={stuck:false,deaf:false,live:new Set()}
    const Base=AudioContext
    window.AudioContext=class extends Base{
      constructor(){super();unit.live.add(this)}
      get currentTime(){return unit.stuck?7:super.currentTime}
      free(){unit.live.delete(this);if(!unit.live.size&&!unit.deaf)unit.stuck=false}
      suspend(){return super.suspend().then(()=>this.free())}
      resume(){unit.live.add(this);return super.resume()}
      close(){return super.close().then(()=>this.free())}
    }
    void 0`)
  const settled=()=>until(()=>js("!audioBusy&&audioCheck===0&&audio?.state==='running'"),'Ton geprüft')
  await tap()
  await settled()
  const away=`Object.defineProperty(document,'hidden',{value:true,configurable:true})
    document.dispatchEvent(new Event('visibilitychange'))
    unit.stuck=true
    delete document.hidden
    document.dispatchEvent(new Event('visibilitychange'));void 0`
  await js(away)
  await tap()
  await settled()
  assert.equal(await js('unit.stuck'),false)
  assert.equal(await js('audioStale'),'')
  assert.equal(await js('unit.live.size'),1)

  // Hilft der Neuaufbau nicht, versucht die nächste Berührung Anhalten und Fortsetzen.
  await js('unit.deaf=true;'+away)
  await tap()
  await settled()
  assert.equal(await js('audioStale'),'Audiouhr steht')
  await js('unit.deaf=false;window.kept=audio;void 0')
  await tap()
  await settled()
  assert.equal(await js("audio===kept&&!unit.stuck&&audioStale===''"),true)
  await js('openMaintenance()')
  assert.match(await js("$('audioState').textContent"),/Neuaufbau: Audiouhr steht, Fortsetzen: läuft/)
})
