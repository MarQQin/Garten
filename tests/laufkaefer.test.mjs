import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {test} from 'node:test'
import {runInNewContext} from 'node:vm'
import {launch,serve,until} from './browser.mjs'

const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8')
const {beetleCurve,beetleRoute,beetleFrame}=runInNewContext(read('kaeferwege.js')+
  ';({beetleCurve,beetleRoute,beetleFrame})')

test('Laufkäfer · Füsse bleiben in Kurven am Boden, Halt auf sechs Beinen',()=>{
  const path=beetleCurve([{x:215,y:505},{x:272,y:478},{x:345,y:480},{x:412,y:450},{x:492,y:462}])
  const route=beetleRoute(path,30,[{at:0,wait:500},{at:.3*path.length,wait:1900,feel:true},{at:.62*path.length,wait:450},{at:path.length,wait:2100,feel:true}])
  const seen=new Set()
  let before=beetleFrame(route,0)
  for(let ms=2;ms<=route.duration;ms+=2){
    const now=beetleFrame(route,ms)
    seen.add(now.action)
    assert.ok(now.travel>=before.travel&&Math.hypot(now.x-before.x,now.y-before.y)<.25)
    assert.ok(Math.abs(now.heading-before.heading)<.03)
    assert.ok(Math.abs(now.feel-before.feel)<.03&&Math.abs(now.sweep-before.sweep)<.03,`Fühler bei ${ms} ms`)
    for(const [i,{foot,swing,dx,dy}] of now.feet.entries()){
      const old=before.feet[i],moved=Math.hypot(foot.x-old.foot.x,foot.y-old.foot.y)
      if(!swing&&!old.swing)assert.ok(moved<1e-6,`Fuss ${i} gleitet bei ${ms} ms`)
      else assert.ok(moved<1.2,`Fuss ${i} springt bei ${ms} ms`)
      assert.ok(Math.hypot(dx,dy)<18,`Bein ${i} überstreckt bei ${ms} ms`)
    }
    const down=now.feet.filter(f=>!f.swing).length
    assert.ok(down>=3)
    if(now.action!=='Lauf')assert.equal(down,6)
    before=now
  }
  assert.deepEqual([...seen].sort(),['Halt','Lauf','Tasten'])
})

test('Laufkäfer · Vorschau nur lokal, ohne Speicherung',async t=>{
  const chrome=await launch(t)
  const js=chrome.evaluate
  const writes=[]
  const remote=channel=>({channel,handle(req,res){
    if(req.method!=='GET')writes.push(req.method)
    res.writeHead(404).end()
  }})
  for(const channel of ['test','prod']){
    await chrome.visit(await serve(t,remote(channel)),'tier=kaefer')
    assert.equal(await js("!!beetle&&!$('beetlePreview')"),true)
  }
  const dev=await serve(t,remote('dev'))
  await chrome.visit(dev)
  assert.equal(await js("!!beetle&&!$('beetlePreview')"),true)
  await chrome.visit(dev,'maus=1')
  assert.equal(await js("!beetle&&!$('beetleCover').childElementCount"),true)
  await chrome.visit(dev,'tier=kaefer')
  const snapshot=()=>js('[garden.revision,localState.saved,localState.sync,previous,localState.pending]')
  const initial=await snapshot()
  const press=(key,value)=>js(`document.querySelector('#beetlePreview [data-key="${key}"][value="${value}"]').click()`)
  const down=()=>js("[...$('beetle').querySelectorAll('[data-down=true]')].map(leg=>leg.dataset.leg).sort().join()")

  await press('pose','stand')
  assert.equal(await js("getComputedStyle($('beetle')).pointerEvents"),'none')
  // Es stehen immer Vorder- und Hinterbein einer Seite und das Mittelbein gegenüber.
  assert.equal(await down(),'0l,0r,1l,1r,2l,2r')
  await press('pose','step1')
  assert.equal(await down(),'0l,1r,2l')
  await press('pose','step2')
  assert.equal(await down(),'0r,1l,2r')

  const colors=()=>js("[...document.querySelectorAll('#beetleShell stop')].map(s=>s.getAttribute('stop-color')).join()")
  const morning=await colors()
  await js("$('beetleSun').value=170;$('beetleSun').oninput({target:$('beetleSun')})")
  const evening=await colors()
  assert.notEqual(evening,morning)
  await press('heading',180)
  assert.notEqual(await colors(),evening)
  await js("$('beetleMatt').click()")
  assert.equal(await js("$('beetle').innerHTML.includes('NaN')"),false)

  // Bleibt beim Neuzeichnen einmalig und nach der Bodenhöhe einsortiert.
  await js(`plantAt(garden,{x:330,y:400},'farn');plantAt(garden,{x:330,y:540},'farn')
    drawGarden();drawGarden();void 0`)
  assert.equal(await js("document.querySelectorAll('#beetle').length"),1)
  // Nachts schläft der Falter am Halm in derselben Ebenenliste. Beide Tageszeiten prüfen.
  for(const day of [true,false]){
    assert.equal(await js(`(()=>{
      let alt=null
      const listen=e=>alt=e.detail.alt
      window.addEventListener('garden-light',listen)
      let found=false
      for(let m=30;m<1440&&!found;m+=30){
        $('skyShift').value=m;$('skyShift').oninput()
        found=${day}?alt>5:alt<-5
      }
      window.removeEventListener('garden-light',listen)
      drawGarden()
      return found
    })()`),true)
    assert.equal(await js("(()=>{const all=[...$('plots').children],at=e=>all.indexOf(e);return at(views.get(0).group)<at($('beetle'))&&at($('beetle'))<at(views.get(1).group)})()"),true)
  }
  // Ablauf, Zeitlupe und Regler. Dieselbe Zeit ergibt dasselbe Bild.
  await press('pose','run')
  const shot=ms=>js(`$('beetleTime').value=${ms};$('beetleTime').oninput({target:$('beetleTime')});$('beetle').outerHTML`)
  const early=await shot(700)
  assert.notEqual(await shot(3500),early)
  assert.equal(await shot(700),early)
  await press('rate',.1)
  await js("$('beetlePlay').click()")
  await until(()=>js("$('beetleTime').valueAsNumber>720"),'Käfer läuft')
  await js("$('beetlePlay').click()")
  await press('pose','circle')
  assert.equal(await js("$('beetle').innerHTML.includes('NaN')"),false)
  await js("$('beetleNear').click()")
  assert.equal(await js("camera.z===5&&$('beetle').classList.contains('close')"),true)
  assert.deepEqual(await snapshot(),initial)
  assert.deepEqual(writes,[])
})

test('Laufkäfer · Wege, Halt und Flucht in leeren und vollen Beeten',async t=>{
  const chrome=await launch(t)
  const js=chrome.evaluate
  await chrome.visit(await serve(t,{channel:'dev',handle(req,res){res.writeHead(404).end()}}))
  for(const plants of [0,12,64]){
    const result=await js(`{
      let seed=7
      const random=()=>(seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296
      for(let i=0;i<3000&&garden.plants.length<${plants};i++){
        plantAt(garden,{x:90+1000*random(),y:200+440*random()},speciesNames[Math.floor(random()*speciesNames.length)])
      }
      drawGarden()
      const hides=beetleHides(),out={missing:0,trapped:0,slip:0,jump:0,few:0,stem:99,end:0}
      const check=(visit,from,free)=>{
        let old=null
        for(let ms=from;ms<visit.duration;ms+=8){
          const now=beetleFrame(visit,ms)
          if(old){
            out.jump=Math.max(out.jump,Math.hypot(now.x-old.x,(now.y-old.y)/beetleDepth))
            now.feet.forEach((f,i)=>{
              const g=old.feet[i]
              if(!f.swing&&!g.swing)out.slip=Math.max(out.slip,Math.hypot(f.foot.x-g.foot.x,f.foot.y-g.foot.y))
            })
          }
          if(now.feet.filter(f=>!f.swing).length<3)out.few++
          if(free)for(const p of garden.plants)out.stem=Math.min(out.stem,Math.hypot(p.x-now.x,(p.y-now.y)/beetleDepth))
          old=now
        }
        out.end=Math.max(out.end,Math.min(...hides.map(h=>Math.hypot(h.x-old.x,h.y-old.y))))
      }
      for(let i=0;i<25;i++){
        const plan=planBeetleVisit(hides,voleHabitat(garden.plants,views,$('world')),random)
        if(!plan){out.missing++;continue}
        const visit=beetleRoute(plan.path,30,plan.rests),at=visit.duration*(.15+.7*random())
        check(visit,0,true)
        check(pauseBeetle(visit,at,900),at-16,true)
        const p=beetleFrame(visit,at)
        const flight=fleeBeetle(visit,at,hides,garden.plants,{x:p.x+20,y:p.y+9})
        if(flight)check(flight,at-16,false)
        else out.trapped++
      }
      ;({...out,plants:garden.plants.length})
    }`)
    assert.ok(result.plants>=Math.min(plants,40),`${result.plants} Pflanzen`)
    // Im vollen Beet bleibt selten kein Weg frei, dann fällt der Besuch aus. Die Flucht gelingt immer.
    assert.ok(result.missing<=(plants===64?1:0),`${result.missing} Besuche ohne Weg bei ${plants} Pflanzen`)
    assert.equal(result.trapped,0)
    assert.equal(result.few,0)
    assert.ok(result.slip<.01&&result.jump<2&&result.stem>7&&result.end<9,JSON.stringify(result))
  }
})

test('Laufkäfer · Besuch folgt der eingestellten Himmelszeit und reagiert auf den Garten',async t=>{
  const chrome=await launch(t)
  const js=chrome.evaluate
  await chrome.visit(await serve(t,{channel:'dev',handle(req,res){res.writeHead(404).end()}}))
  const snapshot=()=>js('[garden.revision,localState.saved,localState.sync,previous,localState.pending]')
  const initial=await snapshot()
  // Der Regler bestimmt Tag und Nacht unabhängig davon, wann der Test läuft.
  await js(`window.sunAlt=null
    window.addEventListener('garden-light',e=>sunAlt=e.detail.alt)
    window.setSky=day=>{
      for(let m=30;m<1440;m+=30){
        $('skyShift').value=m;$('skyShift').oninput()
        if(day?sunAlt>10:sunAlt<-10)return true
      }
      return false
    }
    void 0`)
  assert.equal(await js('setSky(false)'),true)
  // Die erste Wartezeit beträgt höchstens 14 Sekunden.
  let seen=false
  const end=Date.now()+16000
  while(Date.now()<end){
    seen||=await js("!!$('beetle')")
    await new Promise(resolve=>setTimeout(resolve,250))
  }
  assert.equal(seen,false,'nachts kein Besuch')
  assert.equal(await js('setSky(true)'),true)
  await until(()=>js("!!$('beetle')"),'Besuch am eingestellten Tag',450)
  const spot=()=>js("(()=>{const m=$('beetle')?.transform.baseVal.getItem(0).matrix;return m?[m.e,m.f]:null})()")
  // Bei verborgener App bleibt der Käfer stehen.
  await js("Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});void 0")
  await new Promise(resolve=>setTimeout(resolve,120))
  const before=await spot()
  await new Promise(resolve=>setTimeout(resolve,500))
  assert.deepEqual(await spot(),before)
  await js('delete document.hidden;void 0')
  await until(async()=>{
    const p=await spot()
    return p&&p[0]>120&&p[0]<1060
  },'Käfer im Beet')
  // Naher Guss treibt ihn unter einen Stein, auch wenn der geplante Weg länger wäre.
  await js("(()=>{const m=$('beetle').transform.baseVal.getItem(0).matrix;beetle.notice({x:m.e,y:m.f},'water')})()")
  await until(()=>js("!$('beetle')"),'Flucht',180)
  assert.deepEqual(await snapshot(),initial)
})
