import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {launch,serve,serveBuilds,until} from './browser.mjs'

test('Topfansicht · Säen, Giessen, Schneiden, Ausgraben und Neustart im Handyformat',async t=>{
  const chrome=await launch(t)
  const js=chrome.evaluate
  const origin=await serve(t,{channel:'dev',handle(req,res){res.writeHead(404).end()}})
  await chrome.screenSize(390,844)
  await chrome.visit(origin,'topf')
  const saved=revision=>until(()=>js(`garden.revision===${revision}&&localState.pending===0&&localState.saved?.revision===${revision}`),'Revision '+revision)
  const tap=async(x,y)=>{await chrome.touch('Start',x,y);await chrome.touch('End')}
  const drag=async(from,to)=>{
    await chrome.touch('Start',...from)
    await chrome.touch('Move',(from[0]+to[0])/2,(from[1]+to[1])/2)
    await chrome.touch('Move',...to)
    await chrome.touch('End')
  }
  const [seeds,shovel,shears,can]=await js(`['seeds','shovel','shears','can'].map(id=>{
    const m=$(id).transform.baseVal.getItem(0).matrix
    return [m.e,m.f]
  })`)
  // Das Menü liegt im Hochformat tiefer als gezeichnet.
  const menu=(x,y)=>[x,y+160]
  const species=()=>js('garden.plants.map(e=>[e.plant.species,shelf.potOf(e).left])')

  assert.equal(await js('instanceId+syncEnabled+key'),'topffalsegarten-beet-topf')
  assert.ok(await js('!vole&&!beetle&&!!butterfly&&!hare&&!firefly'))
  assert.equal(await js("getComputedStyle($('feed')).display"),'none')
  for(const id of ['seeds','shovel','shears','can','pots']){
    const box=await js(`(()=>{const b=document.querySelector('#${id} .hit').getBoundingClientRect();return [b.x,b.right,b.width]})()`)
    assert.ok(box[0]>=0&&box[1]<=390&&box[2]>=44,id+' '+box)
  }

  // Tüte in den linken Topf ziehen, danach Sorte und rechten Topf nacheinander antippen.
  await tap(...seeds)
  assert.equal(await js("document.querySelectorAll('#seedChoices [data-seed]').length"),14)
  // Alle Tüten samt Namen liegen im Bild, sind fingergross und überdecken sich nicht.
  const choices=await js(`[...document.querySelectorAll('#seedChoices [data-seed]')].map(g=>{
    const b=g.querySelector('rect').getBoundingClientRect(),n=g.querySelector('text').getBoundingClientRect()
    return {left:Math.min(b.left,n.left),right:Math.max(b.right,n.right),top:b.top,bottom:Math.max(b.bottom,n.bottom),width:b.width}
  })`)
  for(const [i,a] of choices.entries()){
    assert.ok(a.left>=16&&a.right<=374&&a.top>=0&&a.bottom<=844&&a.width>=44,'Tüte '+i)
    for(const b of choices.slice(i+1))assert.ok(a.right<=b.left||b.right<=a.left||a.bottom<=b.top||b.bottom<=a.top,'Tüte '+i+' überdeckt')
  }
  await drag(menu(125,375),[205,640])
  await saved(1)
  await tap(...seeds)
  await tap(...menu(295,570))
  assert.deepEqual(await js("[0,1,2].map(i=>getComputedStyle($('potFree'+i)).display)"),['none','inline','inline'])
  await tap(572,612)
  await saved(2)
  assert.deepEqual(await species(),[['sonnenblume',205],['feldthymian',572]])

  // Ein besetzter Topf nimmt nichts auf, neben den Töpfen wächst nichts.
  await tap(...seeds)
  await tap(...menu(125,180))
  await tap(205,560)
  await tap(380,300)
  assert.equal(await js('garden.plants.length'),2)
  assert.equal(await js('garden.revision'),2)

  // Der Guss erreicht nur den eigenen Topf.
  await tap(...can)
  await tap(205,560)
  await saved(3)
  assert.deepEqual(await js('garden.plants.map(e=>moist(garden.beds[e.slot]))'),[true,false])
  assert.ok(await js("$('potWet0').childElementCount>0&&$('potWet1').childElementCount===0"))
  await tap(572,612)
  await saved(4)
  assert.deepEqual(await js('garden.plants.map(e=>e.plant.wateredAt!==null)'),[true,true])
  await tap(...can)

  // Ausgewachsene Sonnenblume köpfen. Die Schere greift 90 Einheiten über dem Finger.
  await js(`for(let i=0;i<6;i++){advanceClock(garden,garden.lastSeen+6*hour);shelfPots.forEach(moisten)}
    garden.plants.forEach(seeMeadow);drawGarden();save()`)
  await saved(5)
  const [x,y]=await js(`(()=>{const s=garden.plants[0].plant.stems[0]
    return [205+s.x*1.75,560-s.height*1.75]})()`)
  await drag(shears,[x,y+90])
  await saved(6)
  assert.ok(await js('garden.plants[0].plant.stems[0].cutAt!==null'))
  await js("$('undo').click()")
  await saved(7)
  assert.equal(await js('garden.plants[0].plant.stems[0].cutAt'),null)

  // Den rechten Topf leeren und neu bepflanzen.
  await drag(shovel,[572,690])
  await saved(8)
  assert.deepEqual(await species(),[['sonnenblume',205]])
  await tap(...seeds)
  await drag(menu(125,180),[572,690])
  await saved(9)
  // Die Schale vorn nimmt die dritte Pflanze auf.
  await tap(...seeds)
  await tap(...menu(125,570))
  await tap(380,1000)
  await saved(10)
  assert.deepEqual((await species()).at(-1),['schafgarbe',380])
  await tap(...seeds)
  assert.equal(await js("$('seedTitle').textContent"),'Alle Töpfe sind besetzt')
  await tap(20,-20)
  assert.deepEqual(await js('[[205,560],[572,800],[380,870],[380,1090],[20,1000],[380,1180]].map(([x,y])=>shelf.potAt({x,y})?.left??null)'),[205,572,380,380,null,null])

  // Ohne Zoom bleibt die Ansicht beim Wischen stehen.
  await drag([380,200],[380,400])
  assert.deepEqual(await js('camera'),{x:0,y:0,z:1})

  // Zwei Finger vergrössern um die Mitte, ein Finger verschiebt. Der Rand bleibt immer gefüllt.
  const pinch=async(from,to)=>{
    await chrome.touch('Start',[from[0]]);await chrome.touch('Start',from)
    for(const u of [.3,.6,1])await chrome.touch('Move',from.map((p,i)=>p.map((v,k)=>v+u*(to[i][k]-v))))
    await chrome.touch('End')
  }
  const filled=()=>js(`(()=>{const {left,right,top,bottom}=shelf.screen(),a=toGarden({x:left,y:top}),b=toGarden({x:right,y:bottom})
    return a.x>=left-.01&&a.y>=top-.01&&b.x<=right+.01&&b.y<=bottom+.01})()`)
  await pinch([[330,400],[430,400]],[[230,400],[530,400]])
  assert.deepEqual(await js('[camera.z,toGarden({x:380,y:400})].map(v=>typeof v==="number"?Math.round(v*10)/10:[Math.round(v.x),Math.round(v.y)])'),[3,[380,400]])
  assert.equal(await js("getComputedStyle($('objects')).opacity"),'1')
  await drag([500,300],[200,100])
  assert.deepEqual(await js('[toGarden({x:200,y:100})].map(p=>[Math.round(p.x),Math.round(p.y)])[0]'),[420,367])
  for(const to of [[-3000,-3000],[3000,3000]]){
    await js(`moveCamera({x:0,y:0},{x:${to[0]},y:${to[1]}},3)`)
    assert.ok(await filled())
  }
  // Vergrössert trifft der Guss weiterhin den Topf unter dem Finger.
  await js('moveCamera({x:572,y:612},{x:380,y:500},3);garden.beds.forEach(b=>b.moisture.fill(0));garden.wet=[]')
  await tap(...can)
  await tap(380,500)
  await saved(11)
  assert.deepEqual(await js('garden.plants.map(e=>[shelf.potOf(e).left,moist(garden.beds[e.slot])])'),[[205,false],[572,true],[380,false]])
  await tap(...can)
  await chrome.screenSize(844,390)
  await until(()=>js("$('scene').getAttribute('viewBox')==='0 0 1180 1000'"),'Querformat')
  assert.ok(await filled())
  // Im Querformat stehen alle drei nebeneinander, Werkzeuge und Töpfe bleiben im Bild.
  assert.ok(await js("shelfPots[2].left-190>shelfPots[1].left+130"))
  assert.ok(await js("['seeds','shovel','shears','can','pots'].every(id=>{const b=document.querySelector('#'+id+' .hit').getBoundingClientRect();return b.width>=32&&b.bottom<=innerHeight+4&&b.right<=innerWidth})"))
  await chrome.screenSize(390,844)
  await until(()=>js('shelfPots[2].left===380'),'Hochformat')
  assert.ok(await filled())
  await pinch([[180,400],[580,400]],[[360,400],[400,400]])
  assert.equal(await js('camera.z===1&&Math.abs(camera.x)+Math.abs(camera.y)===0'),true)

  const before=await js('garden.plants.map(e=>[e.id,e.plant.species,e.x])')
  await chrome.visit(origin,'topf')
  assert.deepEqual(await js('garden.plants.map(e=>[e.id,e.plant.species,e.x])'),before)
  assert.equal(await js('garden.schemaVersion'),18)

  // Der Beetgarten auf demselben Gerät bleibt getrennt und unverändert.
  await chrome.visit(origin)
  assert.equal(await js('localState.saved'),null)
  assert.ok(await js("!meadow.lavendel&&speciesNames.length===13"))
  assert.ok(await js("!shelf&&!!vole&&$('scene').getAttribute('viewBox')==='0 0 1200 850'"))
})

test('Topfdekore · alle Muster zeichnen gültiges, begrenztes SVG auf jedes Gefäss',()=>{
  const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8')
  const {potDesigns,potPicture,potGroups}=runInNewContext(read('topfdekore.js')+';({potDesigns,potPicture,potGroups})')
  assert.equal(potDesigns.length,56)
  assert.equal(new Set(potDesigns.map(d=>d.k)).size,56)
  for(const design of potDesigns){
    assert.ok(design.k&&design.n&&potGroups[design.g],design.k)
    for(const i of [0,1,2]){
      const svg=potPicture(i,design)
      assert.doesNotMatch(svg,/NaN|undefined|Infinity|e-\d/,design.k+' '+i)
      assert.ok(svg.length<95000,design.k+' '+i+' '+svg.length)
      // Gleiches Dekor sieht nach jedem Start gleich aus.
      assert.equal(potPicture(i,design),svg)
    }
  }
})

test('Topfgarten · Dekor pro Gefäss wählen, behalten und Garten unverändert lassen',async t=>{
  const chrome=await launch(t)
  const js=chrome.evaluate
  const origin=await serve(t,{channel:'dev',handle(req,res){res.writeHead(404).end()}})
  await chrome.screenSize(390,844)
  await chrome.visit(origin,'topf')
  const open=()=>js("$('potDialog').open")
  const pick=name=>js(`$('potDialog').querySelector('[value="${name}"]').click()`)
  const front=()=>js("[0,1,2].map(i=>$('potBack'+i).innerHTML.length+$('potFront'+i).innerHTML.length)")
  assert.deepEqual(await js('shelf.pots()'),['original','original','original'])
  const original=await front()
  const revision=await js('garden.revision')

  // Werkzeug, Reiter und Kachel. Es ändert sich nur das gewählte Gefäss.
  const tap=async(x,y)=>{await chrome.touch('Start',x,y);await chrome.touch('End')}
  const tool=await js("(()=>{const m=$('pots').transform.baseVal.getItem(0).matrix;return [m.e,m.f]})()")
  await js("selectMode('can')")
  await tap(...tool)
  assert.ok(await open())
  assert.equal(await js('mode'),null)
  // Der erste Augenblick nach dem Antippen nimmt noch keine Wahl an.
  await pick('mohn')
  assert.deepEqual(await js('shelf.pots()'),['original','original','original'])
  await new Promise(done=>setTimeout(done,450))
  assert.equal(await js("document.querySelectorAll('.potTiles button').length"),56)
  assert.ok(await js("[...document.querySelectorAll('.potTiles button,#potTabs button')].every(b=>{const r=b.getBoundingClientRect();return r.left>=0&&r.right<=390&&r.width>=44&&r.height>=44})"))
  await until(()=>js("[...document.querySelectorAll('.potTiles svg')].slice(0,4).every(s=>s.childElementCount>0&&s.getBoundingClientRect().height>60)"),'Bilder')
  assert.ok(await js("[...document.querySelectorAll('.potTiles svg')].at(-1).childElementCount===0"))
  await pick('moustiers-fabelvoegel')
  await js("document.querySelector('#potTabs [value=\"2\"]').click()")
  await pick('drache-schlafend')
  assert.deepEqual(await js('shelf.pots()'),['moustiers-fabelvoegel','original','drache-schlafend'])
  const now=await front()
  assert.ok(now[0]!==original[0]&&now[1]===original[1]&&now[2]!==original[2])
  await js("$('closePots').click()")
  assert.equal(await open(),false)

  // Die Wand eines Topfs öffnet seine Dekore, Erde, Giesskanne und Wischen nicht.
  await tap(572,560)
  assert.equal(await open(),false)
  await tap(572,740)
  assert.ok(await open())
  assert.equal(await js("document.querySelector('#potTabs [aria-pressed=true]').value"),'1')
  assert.ok(await js("[...document.querySelectorAll('.potTiles button')].find(b=>b.ariaPressed==='true').value==='original'"))
  await js("$('potDialog').close()")
  await js("selectMode('can')")
  await tap(572,740)
  assert.equal(await open(),false)
  await until(()=>js('localState.pending===0&&garden.wet.length===1'),'Guss')
  await js('selectMode(null)')
  assert.equal(await js('garden.revision'),revision+1)

  // Nach dem Neustart bleibt die Wahl, der Spielstand kennt sie nicht.
  await chrome.visit(origin,'topf')
  assert.deepEqual(await js('shelf.pots()'),['moustiers-fabelvoegel','original','drache-schlafend'])
  assert.deepEqual(await front(),now)
  assert.equal(await js("JSON.stringify(localState.saved).includes('moustiers')"),false)
  // Unbekannte oder beschädigte Einträge fallen auf das ursprüngliche Gefäss zurück.
  for(const value of ['["gibt-es-nicht",5,"mohn"]','{kaputt','null']){
    await js(`localStorage.setItem('garten:toepfe:topf',${JSON.stringify(value)})`)
    await chrome.visit(origin,'topf')
    assert.deepEqual(await js('shelf.pots()'),['original','original',value[0]==='['?'mohn':'original'])
  }
  await chrome.visit(origin)
  assert.equal(await js("!!$('pots')||!!$('potDialog')"),false)
})

test('Topfansicht · alle Arten bleiben in allen Gefässen im Bild und lassen sich schneiden',async t=>{
  const chrome=await launch(t)
  const js=chrome.evaluate
  const origin=await serve(t,{channel:'dev',handle(req,res){res.writeHead(404).end()}})
  await chrome.screenSize(390,844)
  await chrome.visit(origin,'topf')
  const names=await js('speciesNames')
  assert.equal(names.length,14)
  assert.deepEqual(await js('speciesNames.filter(name=>!(shelfSpecies[name]>0))'),[])
  for(const [i,name] of names.entries()){
    const result=await js(`(()=>{
      garden=createGarden(instanceId,true)
      const plants=shelfPots.map(pot=>plantAt(garden,pot,'${name}'))
      for(let k=0;k<22;k++){
        shelfPots.forEach(moisten)
        advanceClock(garden,garden.lastSeen+(k?6*hour:1))
        for(const e of plants){
          const g=specimen(garden,e)
          if(e.plant.stems)seeMeadow(e)
          else if(e.plant.species==='winde')seeVine(e.plant,garden.calendar)
          else if(e.plant.life)observeBasil(g)
          else if(e.plant.fruit)observeBerries(g)
          else observeFlowers(e.plant,e.age)
        }
      }
      validateGarden(garden,instanceId)
      drawGarden()
      return plants.map((e,i)=>{
        const box=views.get(e.slot).root.getBoundingClientRect(),pot=shelfPots[i]
        const find=harvest=>{
          for(let y=pot.top;y>0;y-=6)for(let x=pot.left-190;x<pot.left+190;x+=6){
            const hit=findPart({x,y},harvest)
            if(hit?.e===e)return true
          }
          return false
        }
        return {left:box.left,right:box.right,top:box.top,cut:find(false),touch:find(true)}
      })
    })()`)
    for(const r of result){
      assert.ok(r.left>=0&&r.right<=390&&r.top>=100,name+' '+JSON.stringify(r))
      assert.ok(r.cut,name+' schneiden')
      assert.equal(r.touch,['walderdbeere','mimose'].includes(name),name+' berühren')
    }
  }
})

test('Topfgarten · reife Erdbeere knuspert, immer Tag, Bläuling zu Besuch ohne Schlaf',async t=>{
  const chrome=await launch(t)
  const js=chrome.evaluate
  const origin=await serve(t,{channel:'topf',handle(req,res){res.writeHead(500).end()}})
  await chrome.screenSize(390,844)
  await chrome.visit(origin)
  assert.equal(await js('instanceId+syncEnabled+syncFile'),'topffalsenull')
  const tap=async(x,y)=>{await chrome.touch('Start',x,y);await chrome.touch('End')}

  // Am Ort der Uhr öffnet das Zahnrad direkt die Wartung, einen Zeitregler gibt es nicht.
  await js("$('skyClock').click()")
  assert.ok(await js("settings.open&&$('skyPanel').hidden&&getComputedStyle($('observatory')).display==='none'"))
  await js('settings.close()')
  assert.equal(await js("$('shade').getAttribute('opacity')"),'0')

  await js(`window.eaten=[];const effect=gardenEffect
    gardenEffect=(name,...rest)=>{const source=effect(name,...rest);eaten.push([name,!!source]);return source}
    plantAt(garden,shelfPots[0],'walderdbeere')
    for(let k=0;k<44;k++){moisten(shelfPots[0]);advanceClock(garden,garden.lastSeen+3*hour);observeBerries(specimen(garden,garden.plants[0]))}
    drawGarden();save()`)
  await tap(380,300)
  await until(()=>js("audio?.state==='running'&&!!soundBuffers.eat"),'Ton bereit')
  const berry=await js(`(()=>{
    for(let y=560;y>200;y-=6)for(let x=20;x<390;x+=6)if(findPart({x,y},true)?.part)return [x,y]
  })()`)
  const round=await js('garden.plants[0].plant.fruit.map(f=>f.round)')
  await tap(...berry)
  await until(()=>js('eaten.length>0'),'Erdbeere gegessen')
  assert.deepEqual(await js('eaten'),[['eat',true]])
  assert.notDeepEqual(await js('garden.plants[0].plant.fruit.map(f=>f.round)'),round)

  // Auch ohne Nektarblüten kommt er vorbei, bleibt im Bild und ist danach wieder weg.
  const flights=await js(`(()=>{
    let state=7
    const random=()=>(state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296
    const area=shelf.airspace(),result=[]
    for(let n=0;n<40;n++){
      const scene=blueScene(planBlueTour({targets:shelf.perches(),stops:2+n%3,area},random))
      const at=ms=>blueFrame(scene,ms),start=at(0),end=at(scene.duration)
      const seats=scene.parts.filter(p=>p.kind==='sit').map(p=>p.point)
      let sleeping=false,top=999
      for(let ms=0;ms<scene.duration;ms+=50){const v=at(ms);sleeping||=v.action==='Schlafen';top=Math.min(top,v.y-v.h*.64)}
      result.push({start:start.x,end:end.x,seats:seats.length,inside:seats.every(p=>p.x>0&&p.x<760),sleeping,top})
    }
    return result
  })()`)
  for(const f of flights){
    assert.ok((f.start<-30||f.start>790)&&(f.end<-30||f.end>790)&&f.seats>=2&&f.inside&&!f.sleeping&&f.top>-150,JSON.stringify(f))
  }
  const revision=await js('garden.revision')
  await until(()=>js("!!$('blue')"),'Erster Besuch',600)
  assert.equal(await js('garden.revision'),revision)
})

test('Topfgarten · eigene PWA startet offline mit gespeicherten Töpfen',{timeout:90000},async t=>{
  const commit='1'.repeat(40)
  const {site,remote,origin}=await serveBuilds(t,'topf',{[commit]:{}})
  const chrome=await launch(t)
  const js=chrome.evaluate
  await chrome.visit(origin)
  const manifest=await js("fetch('manifest.webmanifest').then(r=>r.json())")
  assert.equal(manifest.name,'Topfgarten')
  assert.equal(manifest.id,'./')
  // Drei normale Icons, dazu das randfüllende für Android.
  assert.deepEqual(manifest.icons.map(i=>i.purpose??'any'),['any','any','any','maskable'])
  assert.ok(await js("fetch('manifest.webmanifest').then(r=>r.json()).then(m=>fetch(m.icons[3].src)).then(r=>r.ok&&r.headers.get('content-type')==='image/png')"))
  await until(()=>js('queryWorker(registration?.active).then(w=>!!w?.complete)'),'Offline bereit',500)
  assert.ok(await js("registration.scope.endsWith('/Garten/topf/')"))
  await js("plantAt(garden,shelfPots[1],'lavendel');drawGarden();save()")
  await until(()=>js('localState.pending===0&&localState.saved?.revision===1'),'IndexedDB')
  site.fault='offline'
  await chrome.restartBrowser()
  await chrome.visit(origin)
  assert.deepEqual(await js('garden.plants.map(e=>e.plant.species)'),['lavendel'])
  assert.equal(remote.attempts,0)
})

test('Topfgarten · Lavendel bleibt im Format 18 lesbar, Beetgärten kennen ihn nicht',()=>{
  const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8')
  const model=instanceId=>{
    const api={version:'9.0.0',crypto,structuredClone,instanceId}
    for(const name of ['austrieb.js','datenformat.js','winde.js','wiese.js','beet.js'])runInNewContext(read(name),api)
    return api
  }
  const raw=JSON.parse(read('tests/topfgarten-18.json'))
  const garden=model('topf').loadGarden(raw,'topf')
  assert.deepEqual(garden.plants.map(e=>e.plant.species),['lavendel','walderdbeere'])
  assert.throws(()=>model('prod').loadGarden({...raw,instance:'prod'},'prod'))
})
