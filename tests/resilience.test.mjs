import assert from 'node:assert/strict'
import {test} from 'node:test'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {Remote,launch,serve,until,withoutPour} from './browser.mjs'

async function setup(t,chrome,channel) {
  const remote=new Remote(channel)
  const origin=await serve(t,remote)
  const js=chrome.evaluate
  const restart=()=>chrome.visit(origin)
  const idle=()=>until(()=>js('!syncBusy && !localState.pending'),'Ende der Speicherung')
  const sync=mode=>js(`runSync('${mode}')`)
  const configure=()=>js("configureSync(()=>({token:'fixture',auto:true}))")
  const saved=()=>js('localState.saved')
  const meta=()=>js('localState.sync')
  const copies=()=>js(`new Promise(resolve=>{
    const store=db.transaction('states').objectStore('states')
    const read=store.getAll(IDBKeyRange.bound(backupPrefix,backupPrefix+'\\uffff'))
    read.onsuccess=()=>resolve(read.result)
  })`)
  async function edit(value) {
    await js(`garden.beds[0].moisture[0]=${value};save()`)
    await until(()=>js('localState.pending===0'),'IndexedDB')
    assert.equal(await js('localState.error'),'')
  }
  async function create() {
    await configure()
    await edit(0.12)
    await js('window.confirm=()=>true;void 0')
    await sync('create')
    assert.equal(remote.history.length,1)
    assert.equal((await meta()).pendingRevision,null)
  }
  async function restore(copy) {
    await js(`showPreview(${JSON.stringify(copy)},'Testkopie');$('acceptImport').click()`)
    await idle()
    assert.equal(await js('localState.error'),'')
  }
  await restart()
  assert.equal(await saved(),null)
  assert.equal(await js('syncEnabled'),true)
  assert.equal(await js('instanceId'),channel)
  assert.equal(await js('accessKey'),'garten-'+channel+':zugang')
  assert.equal(await js("$('createRemote').textContent"),channel+'.json anlegen')
  return {remote,js,restart,idle,sync,configure,saved,meta,copies,edit,create,restore}
}

for (const channel of ['dev','test','prod']) test('Chrome · isolierte Synchronisation '+channel,{timeout:150000},async t=>{
  const chrome=await launch(t)
  const scenario=(name,run)=>t.test(name,async sub=>run(await setup(sub,chrome,channel),sub))

  await scenario('Altes lokales Schema bleibt geschützt, Neustart nur im Test nach Zustimmung',
    async ({js,edit,saved,copies,remote})=>{
      await edit(.4)
      const old=await js(`new Promise(resolve=>{
        const raw={...localState.saved,schemaVersion:13}
        const tx=db.transaction('states','readwrite')
        tx.objectStore('states').put(raw,key)
        tx.oncomplete=()=>resolve(raw)
      })`)
      await js('setTimeout(()=>location.reload(),0);void 0')
      await until(()=>js('localState.saved?.schemaVersion===13 && !!localState.error').catch(()=>false),'Altes Format')
      assert.equal(await js("$('archiveOld').hidden"),channel==='prod')
      await js("window.confirm=()=>false;$('archiveOld').click()")
      assert.deepEqual(await saved(),old)
      assert.deepEqual(await copies(),[])
      if(channel!=='prod'){
        await js("window.confirm=()=>true;$('archiveOld').click()")
        await until(()=>js('ready && !localState.saved').catch(()=>false),'Leeres Beet')
        assert.deepEqual(await copies(),[old])
      }
      assert.equal(remote.history.length,0)
    })

  if(channel==='test'){
    const tap=async(x,y)=>{
      await chrome.touch('Start',x,y)
      await chrome.touch('End')
    }
    async function plant(i,x,y){
      await tap(260,744)
      await pull(109+(i%7)*137,i<7?712:501,x,y)
    }
    async function pull(x,y,tx,ty){
      await chrome.touch('Start',x,y)
      await chrome.touch('Move',tx,ty+48)
      await chrome.touch('End')
    }
    await scenario('Sechs neue Tüten, Berührung der Mimose und Rückschnitt des Farns',
      async ({js,idle,restart,saved})=>{
        for(let i=0;i<6;i++)await plant(i+4,270+330*(i%3),i<3?350:570)
        await idle()
        const kinds=['sonnenblume','klatschmohn','mimose','farn','schafgarbe','feldthymian']
        assert.deepEqual((await saved()).plants.map(e=>e.plant.species),kinds)
        await tap(1040,740)
        for(const e of (await saved()).plants)await tap(e.x,e.y)
        await tap(1040,740)
        await idle()
        await js(`{
          for(const e of garden.plants){
            if(e.plant.wateredAt===null)throw Error('Kein Wasser')
            garden.bioTime=e.age=150*hour
            seeMeadow(e)
          }
          drawGarden()
          save()
        }`)
        await idle()
        assert.ok(await js("Array.from(views.values()).every(v=>v.root.querySelector('[data-stem]'))"))
        await tap(930,290)
        assert.equal(await js("views.get(2).root.classList.contains('folded')"),true)
        const [x,y]=await js(`(()=>{
          const root=views.get(3).root,s=entryAt(3).plant.stems[0]
          const tip=new DOMPoint(s.x,-s.height).matrixTransform(root.getScreenCTM()).matrixTransform(tools.getScreenCTM().inverse())
          return [tip.x,tip.y]
        })()`)
        await pull(738,764,x,y)
        await idle()
        assert.ok((await saved()).plants[3].plant.stems[0].cutAt)
        await restart()
        assert.equal(await js(`views.get(3).root.querySelector('[data-stem="0"]')===null`),true)
      })
    await scenario('Alle 13 Tüten säen ihre Art, Hornklee, Kornblume und Lein blühen nach Schnitt erneut',
      async ({js,idle,restart,saved})=>{
        for(let i=0;i<13;i++)await plant(i,200+190*(i%5),[300,430,570][Math.floor(i/5)])
        await idle()
        assert.deepEqual((await saved()).plants.map(e=>e.plant.species),await js('speciesNames'))
        await js(`{
          for(const e of garden.plants.slice(10)){
            Object.assign(e.plant,{coveredAt:0,wateredAt:0})
            garden.bioTime=e.age=60*hour
            for(const s of e.plant.stems)s.seenAt=59*hour
          }
          drawGarden()
          save()
        }`)
        await idle()
        const open=i=>js(`views.get(${i}).root.querySelectorAll('use[href^="#bloom-"]').length`)
        assert.deepEqual([await open(10),await open(11),await open(12)],[6,4,5])
        for(const i of [10,11,12]){
          const [x,y]=await js(`(()=>{
            const s=entryAt(${i}).plant.stems[0]
            const tip=new DOMPoint(s.x,-s.height).matrixTransform(views.get(${i}).root.getScreenCTM()).matrixTransform(tools.getScreenCTM().inverse())
            return [tip.x,tip.y]
          })()`)
          await pull(738,764,x,y)
        }
        await idle()
        for(const i of [10,11,12])assert.deepEqual((await saved()).plants[i].plant.stems.map(s=>s.cutAt!==null).indexOf(true),0)
        await restart()
        assert.deepEqual([await open(10),await open(11),await open(12)],[5,3,4])
        await js(`for(const e of garden.plants.slice(10))garden.bioTime=e.age+=24*hour
          drawGarden();void 0`)
        assert.deepEqual([await open(10),await open(11),await open(12)],[6,4,5])
      })
    await scenario('Himmelszeit und Schwenk ändern weder Garten noch Wachstumsuhr',
      async ({js,idle,saved})=>{
        await plant(0,650,415)
        await idle()
        const before=await saved()
        assert.deepEqual(await js("[$('latitude').valueAsNumber,$('longitude').valueAsNumber]"),[47.2026,8.44803])
        const result=await js(`(()=>{
          const original=Date.now
          Date.now=()=>Date.parse('2026-12-21T11:30Z')
          const state=JSON.stringify(garden)
          try{
            $('skyClock').click()
            const shift=$('skyShift')
            const set=m=>{shift.value=m;shift.oninput();return Number($('shade').getAttribute('opacity'))}
            const day=set(0),night=set(720)
            set(-1440);set(1440)
            $('skyNow').click()
            return [day,night,shift.value,JSON.stringify(garden)===state,growthSpeed]
          }finally{Date.now=original}
        })()`)
        assert.equal(result[0],0)
        assert.ok(result[1]>.5)
        assert.deepEqual(result.slice(2),['0',true,1])
        const clock=await js(`(()=>{
          const original=Date.now
          const hour=60*60*1000
          const resumed=original()-60000
          let now=resumed-4*hour
          Date.now=()=>now
          try{
            const button=$('skyClock'),shift=$('skyShift')
            const shows=selector=>getComputedStyle(button.querySelector(selector)).display!=='none'
            shift.value=720
            shift.dispatchEvent(new Event('input'))
            const fixed=$('skyDate').textContent
            const pauseIcon=shows('.clockPause')&&!shows('.clockHands')
            now+=hour
            document.dispatchEvent(new Event('visibilitychange'))
            const held=$('skyDate').textContent===fixed&&shift.value==='720'
            shift.value=-720
            shift.dispatchEvent(new Event('input'))
            now=resumed-1
            window.dispatchEvent(new Event('pageshow'))
            const stillFrozen=shows('.clockPause')&&shift.value==='-720'
            now=resumed
            window.dispatchEvent(new Event('pageshow'))
            const realTime=new Intl.DateTimeFormat('de-CH',{hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(now)
            return {
              pauseIcon,held,stillFrozen,
              liveIcon:shows('.clockHands')&&!shows('.clockPause'),
              liveTime:$('skyDate').textContent.endsWith(realTime)&&shift.value==='0',
              iconOnly:button.textContent.trim()===''
            }
          }finally{Date.now=original}
        })()`)
        assert.deepEqual(clock,{pauseIcon:true,held:true,stillFrozen:true,liveIcon:true,liveTime:true,iconOnly:true})
        await chrome.touch('Start',480,96)
        await chrome.touch('Move',480,578)
        await chrome.touch('End')
        assert.ok(await js('camera.y>450'))
        await js("$('skyView').click()")
        assert.equal(await js('camera.y'),0)
        assert.deepEqual(await saved(),before)
      })
    await scenario('Wartung über das Uhrmenü, technische Angaben erst im Debug-Modus',
      async ({js})=>{
        const tapControl=async selector=>{
          const [x,y]=await js(`(()=>{
            const box=document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect()
            const point=new DOMPoint(box.x+box.width/2,box.y+box.height/2)
              .matrixTransform($('scene').getScreenCTM().inverse())
            return [point.x,point.y]
          })()`)
          await tap(x,y)
        }
        assert.equal(await js("!$('gear') && $('skyPanel').hidden && !$('settings').open"),true)
        await tapControl('#skyClock')
        await tapControl('#skyMore summary')
        await tapControl('#openMaintenance')
        assert.equal(await js("$('settings').open && $('skyPanel').hidden && !$('skyMore').open"),true)
        assert.doesNotMatch(await js("$('settings').innerText"),/JSON|GitHub|Revision|SHA|Commit|Token|Schema/)
        await tapControl('#debugOption')
        assert.match(await js("$('settings').innerText"),/JSON exportieren/)
        await tapControl('#debugOption')
        assert.doesNotMatch(await js("$('settings').innerText"),/JSON|GitHub|Revision|SHA|Commit|Token|Schema/)
        await tapControl('#closeSettings')
        await until(()=>js("document.activeElement===$('skyClock')"),'Fokus zurück zur Uhr')
      })
    await scenario('Genau eine Pflanzvorschau beim Ziehen, keine nach Loslassen oder Abbruch',
      async ({js,idle,saved})=>{
        for(const end of ['Cancel','End']){
          await tap(260,744)
          await chrome.touch('Start',520,712)
          assert.equal(await js("getComputedStyle($('seedMenu')).display"),'none')
          for(let i=0;i<16;i++)await chrome.touch('Move',400+18*i,720-i*22)
          assert.equal(await js("document.querySelectorAll('#ghost').length"),1)
          assert.equal(await js("ghost.children.length===3 && getComputedStyle(ghost).display!=='none'"),true)
          await chrome.touch(end)
          await idle()
          assert.equal(await js("getComputedStyle(ghost).display"),'none')
        }
        assert.equal((await saved()).plants.length,1)
      })
    await scenario('15 freie Standorte, Ausgraben, Abbruch, Rückgängig und erneutes Pflanzen',
      async ({js,idle,restart,saved})=>{
        const plots=await js('Array.from({length:15},(_,slot)=>({x:200+200*(slot%5),y:288+157*Math.floor(slot/5),slot}))')
        assert.equal(plots.length,15)
        assert.deepEqual(await js('garden.plants'),[])
        for(const {x,y,slot} of plots){
          await plant(slot%3,x,y)
          if(!slot)await plant(2,x+35,y+10)
        }
        await idle()
        const full=await saved()
        assert.equal(full.plants.length,15)
        assert.equal(new Set(full.plants.map(p=>p.id)).size,15)
        await chrome.touch('Start',549,736)
        await chrome.touch('Move',600,445)
        await chrome.touch('Cancel')
        assert.equal(await js('garden.plants.length'),15)
        await pull(549,736,600,445)
        await idle()
        const others=full.plants.filter(p=>p.slot!==7).map(p=>p.id)
        assert.deepEqual((await saved()).plants.map(p=>p.id),others)
        await js("$('undo').click()")
        await idle()
        assert.equal(await js('entryAt(7).id'),full.plants[7].id)
        await pull(549,736,600,445)
        await idle()
        await restart()
        assert.deepEqual((await saved()).plants.map(p=>p.id),others)
        await plant(0,600,445)
        await idle()
        assert.equal((await saved()).plants.length,15)
        assert.notEqual(await js('entryAt(7).id'),full.plants[7].id)
      })
    await scenario('Beide Samentüten direkt giessen ohne vorheriges Antippen',
      async ({js,idle,restart,saved})=>{
        await plant(1,420,430)
        await plant(3,780,430)
        await tap(1040,740)
        await tap(420,430)
        await tap(780,430)
        await idle()
        const g=await saved()
        assert.equal(g.plants.length,2)
        for(const {plant} of g.plants){
          assert.equal(typeof plant.coveredAt,'number')
          assert.equal(plant.coveredAt,plant.wateredAt)
        }
        await restart()
        await js('setGrowthSpeed(10000)')
        await until(()=>js("garden.plants.every(e=>seedStage(e.plant,e.age)==='sprout')"),'Beide Keimlinge')
        await js('setGrowthSpeed(1)')
        await idle()
      })
    await scenario('Samen bedecken, einzeln giessen, Zeitraffer und Neustart',
      async ({js,idle,restart,saved})=>{
        await plant(1,600,445)
        await tap(600,445)
        await tap(1040,740)
        await tap(600,445)
        await idle()
        const g=await saved()
        assert.equal(typeof g.plants[0].plant.wateredAt,'number')
        assert.ok(g.beds[0].moisture[8]>0)
        assert.equal(g.beds[6].moisture[8],0)
        await js('setGrowthSpeed(10000)')
        await until(()=>js("seedStage(entryAt(0).plant,entryAt(0).age)==='sprout'"),'Keimung')
        await js('setGrowthSpeed(1)')
        await idle()
        await restart()
        assert.equal(await js('seedStage(entryAt(0).plant,entryAt(0).age)'),'sprout')
      })
    await scenario('Prunkwinde mit der Hand säen, verblühte Blüte und Trieb einzeln schneiden',
      async ({js,idle,restart,saved})=>{
        await plant(3,600,520)
        await tap(600,520)
        await tap(1040,740)
        await tap(600,520)
        await idle()
        const vine=(await saved()).plants[0].plant
        assert.equal(vine.species,'winde')
        assert.ok(vine.wateredAt!==null)
        await js(`{
          garden.calendar=new Date(2026,5,1,9).getTime()
          for(let i=0;i<6;i++){
            garden.beds[0].moisture.fill(.9)
            advanceClock(garden,garden.lastSeen+12*hour)
          }
          advanceClock(garden,garden.lastSeen+11*hour)
          drawGarden()
          save()
        }`)
        await idle()
        const count=await js("document.querySelectorAll('.vineFlower.spent').length")
        assert.equal(count,3)
        const cut=async selector=>{
          await chrome.touch('Start',738,764)
          const [x,y]=await js(`(()=>{
            const b=document.querySelector('${selector}')
            const p=new DOMPoint(0,0).matrixTransform(b.getScreenCTM()).matrixTransform($('scene').getScreenCTM().inverse())
            return [p.x,p.y]
          })()`)
          await chrome.touch('Move',x,y+48)
          await chrome.touch('End')
          await idle()
        }
        await cut('.vineFlower.spent')
        assert.equal((await saved()).plants[0].plant.blooms.length,2)
        await cut('.vineCut')
        await restart()
        const p=(await saved()).plants[0].plant
        assert.equal(p.base,1)
        assert.equal(p.color,vine.color)
        assert.equal(p.blooms.length,0)
      })
    await scenario('Walderdbeere schneiden, rückgängig machen und reife Beeren pflücken',
      async ({js,idle,restart,saved})=>{
        await plant(2,600,480)
        await idle()
        await js(`{
          const e=garden.plants[0]
          garden.bioTime=e.age=91*hour
          e.plant.fruit[0].seenAt=0
          e.plant.fruit[1].seenAt=60*hour
          e.plant.fruit[2].seenAt=40*hour
          drawGarden()
          save()
        }`)
        await idle()
        const at=(id,x,y)=>js(`(()=>{
          const el=document.querySelector('.berry [data-part="${id}"]').lastElementChild
          const p=new DOMPoint(${x},${y}).matrixTransform(el.getScreenCTM()).matrixTransform($('scene').getScreenCTM().inverse())
          return [p.x,p.y]
        })()`)
        const moveShears=async(id,y)=>{
          const [x1,y1]=await at(id,0,y)
          await chrome.touch('Move',x1,y1+48)
          await until(()=>js(`drag?.cut?.part.id==='${id}'`),'Schnittziel '+id)
          assert.equal(await js("document.querySelectorAll('#plots .selected').length"),1)
        }
        await chrome.touch('Start',738,764)
        await moveShears('blatt-1',-39)
        await moveShears('beere-2',12)
        await chrome.touch('Move',300,340)
        await until(()=>js('drag?.tip?.x<320'),'Schere über freier Erde')
        assert.equal(await js("document.querySelectorAll('#plots .selected').length"),0)
        await moveShears('blatt-1',-39)
        await chrome.touch('Cancel')
        await until(()=>js('!drag'),'Schere abgelegt')
        assert.equal(await js("document.querySelectorAll('#plots .selected,#plots .pruning').length"),0)
        const cut=async(id,y)=>{
          await chrome.touch('Start',738,764)
          await moveShears(id,y)
          await chrome.touch('End')
          await idle()
          assert.equal(await js(`!!document.querySelector('.berry [data-part="${id}"]')`),false)
        }
        await cut('blatt-1',-39)
        await js("$('undo').click()")
        await idle()
        assert.deepEqual((await saved()).plants[0].plant.pruned,{})
        await cut('blatt-1',-39)
        await cut('auslaeufer',-28)
        await cut('beere-1',0)
        await cut('beere-2',12)
        await tap(...await at('beere-0',0,22))
        await idle()
        await restart()
        const p=(await saved()).plants[0].plant
        assert.deepEqual(Object.keys(p.pruned),['blatt-1','auslaeufer'])
        assert.ok(p.fruit.every(f=>f.round===1))
        assert.equal(await js("document.querySelectorAll('.berry [data-part]').length"),5)
      })
    await scenario('Tippauswahl der Sorte und einmaliges Pflanzen, Menü schliessen ohne Aussaat',
      async ({js,idle,saved})=>{
        await tap(260,744)
        await tap(600,430)
        assert.equal(await saved(),null)
        await tap(260,744)
        await tap(246,712)
        assert.ok(await js("$('seeds').classList.contains('active')"))
        await tap(600,430)
        await tap(320,410)
        await idle()
        const g=await saved()
        assert.equal(g.plants.length,1)
        assert.equal(g.plants[0].plant.species,'kapuzinerkresse')
        assert.ok(!await js("$('seeds').classList.contains('active')"))
      })
    await scenario('Giesskanne mit Halo, kurzer Tipp, Abbruch und Pinch',
      async ({js,idle,restart,saved})=>{
        await pull(1040,740,379,486)
        await tap(260,744)
        await tap(1040,740)
        assert.ok(await js("$('can').classList.contains('active')"))
        assert.ok(await js("['canHalo','canDrop'].every(id=>getComputedStyle($(id)).display!=='none')"))
        await withoutPour(js,async()=>{
          await chrome.touch('Start',379,486)
          await chrome.touch('Cancel')
          await pull(379,486,690,460)
        })
        await tap(500,80)
        assert.equal(await js('garden.wet.length'),0)
        assert.equal(await saved(),null)
        await tap(379,486)
        await tap(690,460)
        await tap(1040,740)
        assert.ok(await js("['canHalo','canDrop'].every(id=>getComputedStyle($(id)).display==='none')"))
        await tap(540,480)
        await idle()
        const after=await saved()
        assert.equal(after.revision,2)
        assert.deepEqual(after.wet.map(w=>[Math.round(w.x),Math.round(w.y)]),[[379,486],[690,460]])
        await tap(1040,740)
        await chrome.touch('Start',738,764)
        assert.ok(!await js("$('can').classList.contains('active')"))
        await chrome.touch('Cancel')
        await tap(260,744)
        await tap(520,712)
        assert.equal(await js("mode"),3)
        await tap(1040,740)
        await chrome.touch('Start',[[500,400],[700,400]])
        await chrome.touch('Move',[[400,400],[800,400]])
        await chrome.touch('End')
        assert.equal(await js('garden.wet.length'),2)
        await tap(700,400)
        await idle()
        const zoomed=await saved()
        assert.equal(zoomed.wet.length,3)
        assert.equal(Math.round(zoomed.wet[2].x),650)
        assert.equal(Math.round(zoomed.wet[2].y),400)
        await restart()
        assert.deepEqual((await saved()).wet,zoomed.wet)
      })
    await scenario('Stiel in der Nahansicht entfernen und zurücknehmen',
      async ({js,idle,saved})=>{
        await plant(0,600,445)
        await chrome.touch('Start',[[500,400],[700,400]])
        await chrome.touch('Move',[[285,370],[885,370]])
        await chrome.touch('End')
        assert.ok(await js('camera.z>2.9 && camera.y < -810'))
        await chrome.touch('Start',738,764)
        const pos=await js(`(()=>{
          const b=document.querySelector('.stemTarget')
          const p=new DOMPoint(0,0).matrixTransform(b.getScreenCTM()).matrixTransform($('scene').getScreenCTM().inverse())
          return [p.x,p.y]
        })()`)
        await chrome.touch('Move',pos[0],pos[1]+48)
        await chrome.touch('End')
        await idle()
        assert.deepEqual((await saved()).plants[0].plant.cuts,['stem-a-1'])
        await js("$('undo').click()")
        await idle()
        assert.deepEqual((await saved()).plants[0].plant.cuts,[])
      })
  }
  if (channel==='prod') await scenario('Geschenk ohne ersten Guss vorbereiten und im einfachen Modus sichern',
    async ({remote,js,configure,idle,restart,saved,sync,meta,edit})=>{
      const compact=()=>js("!$('debugOption').checked && $('growthControls').hidden && $('detailsPanel').hidden && $('githubSync').hidden && $('transfer').hidden")
      assert.equal(await compact(),true)
      await js("$('debugOption').click()")
      assert.equal(await js("!$('githubSync').hidden && !$('transfer').hidden && $('prepareGift').hidden"),true)
      await configure()
      assert.equal(await js("$('prepareGift').hidden"),false)
      await js("$('prepareGift').click()")
      await idle()
      await sync('auto')
      assert.equal(remote.attempts,0)
      assert.deepEqual((await saved()).beds[0].moisture,Array(17).fill(0))
      assert.equal(await js("$('prepareGift').hidden && !$('createRemote').hidden"),true)
      await js("window.confirm=()=>true;$('createRemote').click()")
      await idle()
      assert.equal((await meta()).confirmedRevision,1)
      await js("$('debugOption').click()")
      await restart()
      assert.equal(await compact(),true)
      await edit(0.35)
      await sync('auto')
      assert.equal(remote.current.state.revision,2)
      assert.equal(await js("$('storageStatus').textContent"),'Dein Garten ist hier gespeichert und zusätzlich gesichert.')
      remote.status=401
      await sync('auto')
      assert.match(await js("$('storageStatus').textContent"),/zusätzliche Sicherung muss geprüft werden/)
      assert.equal(await js("$('gardenNotice').textContent === $('storageStatus').textContent"),true)
    })

  await scenario('Erstanlage nur nach Zustimmung, auch bei 404 und Offline-Neustart',
    async ({remote,js,sync,configure,edit,restart,meta})=>{
      await configure()
      await sync('auto')
      await edit(0.21)
      await js('window.confirm=()=>false;void 0')
      await sync('create')
      remote.status=503
      await restart()
      assert.equal((await meta()).pendingRevision,1)
      remote.status=0
      await sync('auto')
      assert.equal(remote.attempts,0)
    })

  await scenario('401, 403, 404, 500, fehlerhaftes JSON und neueres Schema stoppen Uploads',
    async ({remote,create,edit,meta,sync,saved})=>{
      await create()
      const good=structuredClone(remote.current)
      await edit(0.34)
      for (const status of [401,403,404,500]) {
        remote.status=status
        await sync('save')
        assert.equal((await meta()).pendingRevision,2)
      }
      remote.status=0
      remote.fault='invalid'
      await sync('save')
      remote.fault=''
      remote.commit({...good.state,schemaVersion:99})
      await sync('save')
      assert.equal(remote.attempts,1)
      assert.deepEqual(remote.history[0],good)
      assert.equal((await saved()).beds[0].moisture[0],0.34)
      assert.equal((await meta()).confirmedSha,good.sha)
    })

  await scenario('Abbruch vor Commit, Offline-Änderung, Neustart und Netzrückkehr',
    async ({remote,create,edit,sync,restart,js,idle,meta,saved})=>{
      await create()
      await edit(0.42)
      remote.fault='before'
      await sync('save')
      assert.equal(remote.history.length,1)
      assert.equal((await meta()).pendingRevision,2)
      await js("Object.defineProperty(navigator,'onLine',{value:false,configurable:true});dispatchEvent(new Event('offline'))")
      await edit(0.55)
      await sync('auto')
      assert.equal(remote.attempts,2)
      remote.status=503
      await chrome.restartBrowser()
      await restart()
      const pending=await saved()
      assert.equal(pending.beds[0].moisture[0],0.55)
      remote.status=0
      remote.fault=''
      await js("dispatchEvent(new Event('online'))")
      await idle()
      assert.deepEqual(remote.current.state,pending)
      await restart()
      assert.equal(remote.history.length,2)
      assert.equal((await meta()).pendingRevision,null)
    })

  await scenario('Antwort nach Commit verloren, neuere lokale Revision bleibt offen',
    async ({remote,create,edit,sync,restart,meta,saved})=>{
      await create()
      await edit(0.46)
      remote.fault='after'
      await sync('save')
      assert.equal((await meta()).flight.revision,2)
      await edit(0.61)
      remote.fault=''
      await chrome.restartBrowser()
      await restart()
      assert.equal((await meta()).confirmedRevision,2)
      assert.equal((await meta()).pendingRevision,3)
      assert.equal(remote.attempts,2)
      await sync('save')
      assert.deepEqual(remote.current.state,await saved())
      assert.deepEqual(remote.history.map(c=>c.state.revision),[1,2,3])
    })

  await scenario('Verbindungsverlust ohne Antwort, auch bei HTTP-Wiederholung nur ein Commit',
    async ({remote,create,edit,sync,restart,meta,saved})=>{
      await create()
      await edit(0.44)
      remote.fault='disconnect'
      await sync('save')
      remote.fault=''
      await restart()
      assert.equal(remote.history.length,2)
      assert.deepEqual(remote.current.state,await saved())
      assert.equal((await meta()).pendingRevision,null)
    })

  await scenario('Paralleler Aufruf und neue Geste während des PUT',
    async ({remote,create,edit,js,sync,idle,meta})=>{
      await create()
      await edit(0.48)
      remote.fault='wait'
      await js("void runSync('save')")
      await until(()=>!!remote.release,'Verzögerter PUT')
      try {
        await edit(0.51)
        await sync('save')
        assert.equal(remote.attempts,2)
      } finally { remote.release() }
      await idle()
      assert.equal((await meta()).confirmedRevision,2)
      assert.equal((await meta()).pendingRevision,3)
    })

  await scenario('409 zwischen GET und PUT, beide Fassungen sichern und lokale Kopie als neue Revision wiederherstellen',
    async ({remote,create,edit,sync,copies,saved,meta,restart,restore,js})=>{
      await create()
      await edit(0.72)
      const local=await saved()
      remote.fault='race'
      await sync('save')
      const other=remote.current
      assert.equal(other.state.revision,local.revision)
      assert.equal((await meta()).conflictSha,other.sha)
      const pair=await copies()
      assert.equal(pair.length,2)
      assert.deepEqual(pair.find(c=>c.beds[0].moisture[0]===0.72),local)
      assert.deepEqual(pair.find(c=>c.beds[0].moisture[0]===0.98),other.state)
      remote.fault=''
      await restart()
      await sync('save')
      assert.equal(remote.attempts,2)
      assert.equal((await copies()).length,2)
      await js('window.confirm=()=>true;void 0')
      await sync('load')
      assert.deepEqual(await saved(),other.state)
      await restore(pair.find(c=>c.beds[0].moisture[0]===0.72))
      await sync('save')
      assert.equal(remote.current.state.revision,3)
      assert.deepEqual(remote.current.state.beds[0].moisture,local.beds[0].moisture)
      assert.deepEqual(remote.history[1],other)
      assert.equal((await meta()).pendingRevision,null)
    })

  await scenario('Konflikt bleibt auflösbar, wenn der Server zum ursprünglichen Dateiinhalt zurückkehrt',
    async ({remote,create,edit,sync,meta,js,saved})=>{
      await create()
      const original=remote.current
      await edit(0.75)
      const other=structuredClone(original.state)
      other.beds[0].moisture.fill(0.9)
      remote.commit({...other,revision:2})
      await sync('save')
      assert.ok((await meta()).conflictSha)
      // Ein Revert erzeugt einen neuen Commit mit derselben Datei-SHA.
      remote.history.push(structuredClone(original))
      await sync('check')
      assert.equal(remote.attempts,1)
      assert.equal(await js("$('loadRemote').hidden"),false)
      await js('window.confirm=()=>false;void 0')
      await sync('load')
      assert.match(await js("$('syncReport').textContent"),/Konflikt weiterhin offen/)
      assert.equal((await saved()).beds[0].moisture[0],0.75)
      assert.ok((await meta()).conflictSha)
      await js('window.confirm=()=>true;void 0')
      await sync('load')
      assert.deepEqual(await saved(),original.state)
      assert.equal((await meta()).conflictSha,null)
    })

  await scenario('Ohne Token keine Sicherungsmeldung über dem Garten',
    async ({remote,create,sync,js,restart})=>{
      await create()
      const other=structuredClone(remote.current)
      other.state.gardenId='fremder-garten'
      other.sha='f'.repeat(40)
      remote.history.push(other)
      await sync('check')
      assert.match(await js("$('gardenNotice').textContent"),/zusätzliche Sicherung/)
      await js('configureSync(()=>null)')
      assert.equal(await js("$('gardenNotice').textContent"),'')
      await restart()
      await sync('check')
      assert.equal(await js("$('gardenNotice').textContent"),'')
      assert.equal(await js("$('skyClock').classList.contains('error')"),false)
    })

  await scenario('Abbruch der IndexedDB-Transaktion lässt Zustand, Kopien und Sync-Metadaten unverändert',
    async ({create,edit,meta,copies,saved,js,idle,restart})=>{
      await create()
      const old=await saved()
      await edit(0.63)
      const state=await saved(), sync=await meta()
      await js(`const put=IDBObjectStore.prototype.put
        IDBObjectStore.prototype.put=function(value,id) {
          const req=put.call(this,value,id)
          if (id===syncKey) this.transaction.abort()
          return req
        }
        showPreview(${JSON.stringify(old)},'Abbruchtest')
        $('acceptImport').click()`)
      await idle()
      assert.match(await js("$('transferInfo').textContent"),/fehlgeschlagen/)
      await js('void (IDBObjectStore.prototype.put=put)')
      await js('configureSync(()=>null)')
      await restart()
      assert.deepEqual(await saved(),state)
      assert.deepEqual(await meta(),sync)
      assert.deepEqual(await copies(),[])
    })

  await scenario('Frischer Ursprung, GitHub-Stand laden und unabhängige JSON-Kopie einspielen',
    async ({remote,create,edit,sync,js,saved,restore,meta},sub)=>{
      await create()
      const exported=JSON.stringify(await saved())
      await edit(0.82)
      await sync('save')
      const old=structuredClone(remote.history)
      await chrome.visit(await serve(sub,remote))
      assert.equal(await saved(),null)
      assert.equal(await js('syncConfigured'),false)
      assert.equal(remote.attempts,2)
      await js('window.confirm=()=>true;void 0')
      await sync('load')
      assert.deepEqual(await saved(),old[1].state)
      await restore(JSON.parse(exported))
      assert.equal((await saved()).revision,3)
      assert.equal((await saved()).beds[0].moisture[0],0.12)
      assert.equal((await meta()).pendingRevision,3)
      assert.deepEqual(remote.history,old)
    })

  await scenario('Git-Bundle in separatem Repo: Schnitt und Austrieb als neue Revision wiederherstellen',
    async ({remote,create,js,idle,sync,restore,restart,saved},sub)=>{
      await create()
      await js("{const e=plantAt(garden,{x:341,y:345},'basilikum');previous=structuredClone(e);cutPart(e,e.plant.leaves[0]);drawGarden();save()}")
      await idle()
      await sync('save')
      const cut=await saved()
      assert.equal(cut.plants[0].plant.shoots.length,1)
      await js("$('undo').click()")
      await idle()
      await sync('save')
      const history=structuredClone(remote.history)
      const dir=mkdtempSync(join(tmpdir(),'garten-history-'))
      sub.after(()=>rmSync(dir,{recursive:true,force:true,maxRetries:5}))
      const env=Object.fromEntries(Object.entries(process.env).filter(([k])=>!/^GIT_/i.test(k)))
      const git=(...args)=>execFileSync('git',['-c','user.name=Test','-c','user.email=test@example.invalid',
        '-c','commit.gpgsign=false','-c','core.hooksPath='+join(dir,'no-hooks'),...args],
        {cwd:dir,env,windowsHide:true,encoding:'utf8'}).trim()
      git('init','-q','-b','main','source')
      function commit(state) {
        writeFileSync(join(dir,'source','fixture.json'),JSON.stringify(state))
        git('-C','source','add','fixture.json')
        git('-C','source','commit','-qm','Revision '+state.revision)
      }
      for (const entry of history) commit(entry.state)
      const head=git('-C','source','rev-parse','HEAD')
      git('-C','source','bundle','create',join(dir,'backup.bundle'),'main')
      git('clone','-q','--bare','backup.bundle','recovered')
      const recovered=JSON.parse(git('-C','recovered','show','main~1:fixture.json'))
      assert.deepEqual(recovered,cut)
      await restore(recovered)
      await sync('save')
      await restart()
      const restored=await saved()
      assert.equal(restored.revision,4)
      assert.equal(restored.gardenId,cut.gardenId)
      assert.equal(restored.plants[0].age-cut.plants[0].age,restored.bioTime-cut.bioTime)
      assert.deepEqual(restored.plants,[{...cut.plants[0],age:restored.plants[0].age}])
      assert.deepEqual(restored,remote.current.state)
      assert.deepEqual(remote.history.slice(0,3),history)
      commit(restored)
      assert.equal(git('-C','source','rev-parse','HEAD^'),head)
    })
})
