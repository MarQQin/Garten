import {readFileSync} from 'node:fs'
import {test} from 'node:test'
import {runInNewContext} from 'node:vm'
import assert from 'node:assert/strict'
import {launch,serve,until} from './browser.mjs'

const {blueFlight,blueSit,blueScene,blueFrame,blueVisit,blueShortVisit,blueTurn,blueInterrupt,planBlueTour}=runInNewContext(
  readFileSync(new URL('../falterflug.js',import.meta.url),'utf8')+
  ';({blueFlight,blueSit,blueScene,blueFrame,blueVisit,blueShortVisit,blueTurn,blueInterrupt,planBlueTour})')

test('Bläuling · Abflug, Flattern, Landen und Schleife ohne Sprung',()=>{
  const A={x:330,y:470,h:125},B={x:372,y:470,h:90}
  const visit=blueScene([blueSit(A,-45,blueVisit),
    blueFlight([A,{x:352,y:462,h:178},{x:440,y:430,h:190},{x:545,y:455,h:150},{x:520,y:515,h:135},{x:430,y:505,h:160},B],{from:-45,to:-150}),
    blueSit(B,-150,blueShortVisit),
    blueFlight([B,{x:345,y:455,h:165},{x:250,y:425,h:185},{x:165,y:455,h:150},{x:190,y:510,h:145},{x:275,y:500,h:180},A],{from:-150,to:-45})])
  const circle=blueScene([blueFlight(Array.from({length:12},(_,i)=>({x:400+120*Math.sin(i*Math.PI/6),y:455-92*Math.cos(i*Math.PI/6),h:150})),{closed:true})])
  for(const scene of [visit,circle]){
    const seen=new Set(),step=2
    let old=blueFrame(scene,0),low=99,high=0
    // Über das Ende hinaus, damit auch der Schleifenschluss geprüft wird.
    for(let ms=step;ms<scene.duration+40;ms+=step){
      const now=blueFrame(scene,ms%scene.duration)
      seen.add(now.action)
      for(const value of Object.values(now))if(typeof value==='number')assert.ok(Number.isFinite(value))
      assert.ok(Math.hypot(now.x-old.x,now.y-old.y,now.h-old.h)<1.6,`Ort springt bei ${ms} ms`)
      const turn=Math.abs(Math.atan2(Math.sin((now.heading-old.heading)*Math.PI/180),Math.cos((now.heading-old.heading)*Math.PI/180)))*180/Math.PI
      assert.ok(turn<3,`Richtung springt um ${turn} bei ${ms} ms`)
      for(const [key,limit] of [['wing',9],['fold',1],['pitch',2.5],['roll',4],['legs',.05],['drink',.05]]){
        assert.ok(Math.abs(now[key]-old[key])<limit,`${key} springt um ${now[key]-old[key]} bei ${ms} ms`)
      }
      if(['Flug','Landen'].includes(now.action)){low=Math.min(low,now.wing);high=Math.max(high,now.wing)}
      else assert.ok([A,B].some(p=>p.x===now.x&&p.h===now.h),'Sitzt fest auf der Blüte')
      old=now
    }
    assert.ok(low<-30&&high>70)
    if(scene===visit)for(const action of ['Flug','Landen','Trinken','Öffnen','Sonnen','Flügelreiben'])assert.ok(seen.has(action),action)
  }
})

test('Bläuling · Vorschau nur lokal, ohne Speicherung',async t=>{
  const chrome=await launch(t)
  const js=chrome.evaluate
  const writes=[]
  const remote=channel=>({channel,handle(req,res){
    if(req.method!=='GET')writes.push(req.method)
    res.writeHead(404).end()
  }})
  for(const channel of ['test','prod']){
    await chrome.visit(await serve(t,remote(channel)),'tier=blaeuling')
    assert.equal(await js("!!butterfly&&!$('bluePreview')"),true)
  }
  const dev=await serve(t,remote('dev'))
  await chrome.visit(dev)
  assert.equal(await js("!!butterfly&&!$('bluePreview')"),true)
  await chrome.visit(dev,'maus=1')
  assert.equal(await js("!butterfly&&!$('blueGround').childElementCount"),true)
  await chrome.visit(dev,'tier=blaeuling')
  const snapshot=()=>js('[garden.revision,garden.plants.length,localState.saved,localState.sync,previous,localState.pending]')
  const initial=await snapshot()
  assert.equal(initial[1],0,'Thymian der Vorschau gehört nicht zum Garten')
  assert.equal(await js("getComputedStyle($('blueStage')).pointerEvents"),'none')
  const press=(key,value)=>js(`document.querySelector('#bluePreview [data-key="${key}"][value="${value}"]').click()`)
  const faces=()=>js(`[...document.querySelectorAll('#blue [data-face]')].filter(g=>g.getAttribute('display')==='inline').map(g=>g.dataset.face).sort().join()`)
  for(const sex of ['male','female']){
    await press('sex',sex)
    for(const pose of ['bask','half','closed','sleep','up','glide','down'])for(const heading of [0,45,90,135,180,-135,-90,-45]){
      await press('pose',pose)
      await press('heading',heading)
      assert.equal(await js("/NaN|undefined/.test($('blue').outerHTML)"),false,`${sex} ${pose} ${heading}`)
      assert.equal((await faces()).split(',').length,2)
      assert.equal(await js("document.querySelector('.blueShadow').getAttribute('display')"),['up','glide','down'].includes(pose)?'inline':'none')
    }
  }
  // Flach zeigt er das Blau, geschlossen von der Seite die gefleckte Unterseite.
  await press('sex','male')
  await press('heading',0)
  await press('pose','bask')
  assert.equal(await faces(),'up,up')
  await press('pose','closed')
  assert.equal(await js("$('blue').lastElementChild.querySelector('[data-face=under]').getAttribute('display')"),'inline')
  // Beim Schlafen liegt der Kopf unter dem Hinterleib.
  await press('pose','sleep')
  assert.equal(await js("(()=>{const y=p=>{const b=$('blue').querySelector(`[data-part=${p}]`).getBBox();return b.y+b.height/2};return y('head')>y('abdomen')})()"),true)
  // Schillern hängt vom Sonnenstand ab.
  await press('pose','half')
  const shade=()=>js("[...document.querySelectorAll('#blue [data-face=up] .shade')].map(s=>s.getAttribute('opacity')).join()")
  const morning=await shade()
  await js("$('blueSun').value=175;$('blueSun').oninput({target:$('blueSun')})")
  assert.notEqual(await shade(),morning)

  await js("plantAt(garden,{x:330,y:400},'farn');plantAt(garden,{x:330,y:540},'farn');drawGarden();drawGarden();void 0")
  assert.equal(await js("document.querySelectorAll('#blueStage').length"),1)
  assert.equal(await js("(()=>{const all=[...$('plots').children],at=[views.get(0).group,$('blueStage'),$('blue'),views.get(1).group].map(e=>all.indexOf(e));return at.every((v,i)=>v>=0&&(!i||v>at[i-1]))})()"),true)
  // Zeitlupe und Regler. Dieselbe Zeit ergibt dasselbe Bild.
  await press('pose','visit')
  const shot=ms=>js(`$('blueTime').value=${ms};$('blueTime').oninput({target:$('blueTime')});(()=>{const c=$('blue').cloneNode(true);c.querySelectorAll('[display=none]').forEach(e=>e.remove());return c.innerHTML})()`)
  const flying=await shot(10000)
  assert.notEqual(await shot(5000),flying)
  assert.equal(await shot(10000),flying)
  await press('rate',.1)
  await js("$('bluePlay').click()")
  await until(()=>js("$('blueTime').valueAsNumber>10020"),'Falter fliegt')
  await js("$('bluePlay').click()")
  await press('pose','bask')
  assert.equal(await js("$('blueTime').disabled"),true)
  await js("$('blueNear').click()")
  assert.equal(await js("camera.z===5&&$('blue').classList.contains('close')"),true)
  await js('garden.plants.length=0;void 0')
  assert.deepEqual(await snapshot(),initial)
  assert.deepEqual(writes,[])
})

test('Bläuling · freie Wege ohne Spitzkehren, Schreck ohne Sprung',()=>{
  let seed=5
  const random=()=>(seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296
  const home={x:1160,y:486,h:94,stalk:true}
  const few=[[34,538],[1144,228]].map(([x,y])=>({x,y,h:30,weight:.7}))
  const many=[...few,...Array.from({length:20},()=>({x:80+1000*random(),y:230+380*random(),h:20+140*random(),weight:3}))]
  for(const targets of [[],few,many])for(let i=0;i<24;i++){
    const check=scene=>{
      let old=blueFrame(scene,0)
      for(let ms=10;ms<scene.duration;ms+=10){
        const now=blueFrame(scene,ms)
        assert.ok(Object.values(now).every(v=>typeof v!=='number'||Number.isFinite(v)))
        assert.ok(Math.hypot(now.x-old.x,now.y-old.y,now.h-old.h)<6,`Ort springt bei ${ms} ms`)
        assert.ok(Math.abs(blueTurn(old.heading,now.heading))<11,`Spitzkehre bei ${ms} ms`)
        assert.ok(now.h>-8&&now.y-now.h*.64>80)
        old=now
      }
      return old
    }
    const scene=blueScene(planBlueTour({targets,stops:2+i%3,home:i%3?null:home},random))
    const last=check(scene)
    if(i%3)assert.ok(last.x<0||last.x>1200,'fliegt aus dem Bild')
    else assert.ok(last.x===home.x&&last.pitch===-90,'schläft kopfunter')
    const at=scene.duration*(.1+.7*random()),view=blueFrame(scene,at)
    const moving=scene.parts.find(p=>at<p.end).kind==='fly'
    const next=blueInterrupt(view,planBlueTour({from:{x:view.x,y:view.y,h:view.h,heading:view.heading,moving},targets,stops:1},random))
    const start=blueFrame(next,0)
    for(const key of ['x','y','h','wing','pitch','roll','legs','fold'])assert.ok(Math.abs(start[key]-view[key])<1e-6,key)
    assert.ok(Math.abs(blueTurn(start.heading,view.heading))<1e-6)
    check(next)
  }
})

test('Bläuling · schläft nachts am Halm, besucht tags Blüten und fliegt bei Störung auf',async t=>{
  const chrome=await launch(t)
  const js=chrome.evaluate
  await chrome.visit(await serve(t,{channel:'dev',handle(req,res){res.writeHead(404).end()}}))
  const snapshot=()=>js('[garden.revision,localState.saved,localState.sync,previous,localState.pending]')
  const initial=await snapshot()
  await js(`window.addEventListener('garden-light',e=>window.sunAlt=e.detail.alt)
    window.setSky=day=>{
      for(let m=30;m<1440;m+=30){
        $('skyShift').value=m;$('skyShift').oninput()
        if(day?sunAlt>10:sunAlt<-10)return true
      }
      return false
    }
    window.spot=()=>{const m=$('blue')?.transform.baseVal.getItem(0).matrix;return m?[m.e,m.f]:null}
    const e=plantAt(garden,{x:600,y:480},'schafgarbe')
    Object.assign(e.plant,{coveredAt:0,wateredAt:0})
    e.age=400*hour
    for(const stem of e.plant.stems)stem.seenAt=e.age-hour
    garden.beds[e.slot].moisture.fill(1)
    drawGarden();void 0`)
  assert.equal(await js("blueFlowers(views.get(0).root,'schafgarbe',480).length"),3)
  // Hornklee zählt mehr als jede andere Blüte. Verblühte Triebe bieten keinen Nektar.
  assert.deepEqual(await js(`(()=>{
    const root=document.createElementNS('http://www.w3.org/2000/svg','g')
    $('plots').append(root)
    const result=['hornklee','kornblume'].map(species=>{
      const plant=Object.assign(makeMeadow(species),{coveredAt:0,wateredAt:0})
      return [60,155].map(age=>{
        for(const s of plant.stems)s.seenAt=59*hour
        root.setAttribute('transform','translate(300 400)')
        meadowView(root,{id:'nektar',age:age*hour,plant},{reserve:fullReserve,moisture:Array(17).fill(1)})
        const found=blueFlowers(root,species,400)
        return [found.length,found[0]?.weight??0]
      })
    })
    root.remove()
    return result
  })()`),[[[6,4],[0,0]],[[4,1],[0,0]]])
  assert.ok(await js("Object.entries(blueNectar).every(([name,[weight]])=>name==='hornklee'||weight<blueNectar.hornklee[0])"))
  assert.equal(await js('setSky(false)'),true)
  // Entweder schläft er sofort, oder er fliegt von einem Besuch heim.
  await until(()=>js("(()=>{const p=spot();return !!p&&p[0]===1160})()"),'Schlafplatz',400)
  const bed=await js('spot()')
  await new Promise(resolve=>setTimeout(resolve,400))
  assert.deepEqual(await js('spot()'),bed)
  // Tagsüber wacht er auf und verlässt den Halm.
  assert.equal(await js('setSky(true)'),true)
  // Das erste Ziel ist zufällig und kann auch das Gänseblümchen am selben Rand sein.
  await until(()=>js(`(()=>{const p=spot();return !!p&&Math.hypot(p[0]-${bed[0]},p[1]-${bed[1]})>60})()`),'Abflug am Morgen',500)
  await js("Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});void 0")
  await new Promise(resolve=>setTimeout(resolve,120))
  const before=await js('spot()')
  await new Promise(resolve=>setTimeout(resolve,400))
  assert.deepEqual(await js('spot()'),before)
  await js('delete document.hidden;void 0')
  // Sitzt er auf einer Blüte, treibt ihn ein naher Guss auf.
  // Drei gleiche Messungen, damit ein langsames Bild nicht als Landung zählt.
  let still=null,same=0
  await until(async()=>{
    const now=await js('spot()')
    same=still&&now&&now[0]===still[0]&&now[1]===still[1]?same+1:0
    still=now
    return same>=3
  },'Landung',500)
  await js(`butterfly.notice({x:${still[0]},y:${still[1]}},'water');void 0`)
  await until(()=>js(`(()=>{const p=spot();return !p||Math.hypot(p[0]-${still[0]},p[1]-${still[1]})>40})()`),'Auffliegen',150)
  assert.deepEqual(await snapshot(),initial)
})
