import assert from 'node:assert/strict'
import {test} from 'node:test'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {launch,serve,until} from './browser.mjs'

// Unabhängige Dateihistorie. Jeder HTTP-Schreibversuch muss die richtige Basis haben.
class Remote {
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
      state.pots[0].moisture.fill(0.98)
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
    await js(`garden.pots[0].moisture[0]=${value};save()`)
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

function previousFormat(snapshot) {
  const state=structuredClone(snapshot)
  const [plant]=state.plants
  Object.assign(plant,{x:366,y:491})
  delete plant.potId
  delete plant.axes
  delete plant.life
  state.plants.length=1
  state.schemaVersion=3
  delete state.kresseTime
  delete state.berryTime
  delete state.soilRemainder
  state.appVersion='1.0.0'
  state.objects=[{id:'topf',x:370,y:492},{id:'kanne',x:919,y:591},{id:'schere',x:815,y:761}]
  state.moisture=state.pots[0].moisture
  delete state.pots
  return state
}

for (const channel of ['dev','test','prod']) test('Chrome · isolierte Synchronisation '+channel,{timeout:150000},async t=>{
  const chrome=await launch(t)
  const scenario=(name,run)=>t.test(name,async sub=>run(await setup(sub,chrome,channel),sub))

  if (channel==='test') {
    await scenario('Alle drei Pflanzen richten sich schon vor dem nächsten Bodenschritt auf',
      async ({js,create})=>{
        await create()
        await js(`let now=garden.lastSeen
          Date.now=()=>now
          sow(garden,659,518)
          garden.plants[1].coveredAt=garden.plants[1].wateredAt=0
          garden.bioTime=garden.kresseTime=garden.berryTime=48*hour
          for(const p of garden.pots){p.reserve=0;p.moisture.fill(0)}
          drawGarden()`)
        const poses=()=>js(`[leaves.find(b=>b.id==='west').el.getAttribute('transform'),
          shields[0].dy,$('berryPlant').firstElementChild.getAttribute('d')]`)
        const dry=await poses()
        await js('for(let i=0;i<3;i++)waterPot(garden,i,8,.85);now+=30000;refreshGrowth()')
        const half=await poses()
        await js('now+=30000')
        await until(()=>js('garden.pots.every(p=>droop(p)===0)'),'Blätter wieder oben')
        const wet=await poses()
        for(let i=0;i<3;i++){
          assert.notEqual(dry[i],half[i])
          assert.notEqual(half[i],wet[i])
        }
      })

    await scenario('Terrasse per Touch, Abbruch, Umtopfen, Giessen, Ernte und Neustart',
      async ({js,create,idle,saved,restart,sync,remote})=>{
        await create()
        const tap=async(x,y)=>{
          await chrome.touch('Start',x,y)
          await chrome.touch('End')
          await idle()
        }
        await js("$('arrange').click()")
        for(const end of ['Cancel','End']){
          await chrome.touch('Start',280,603)
          await chrome.touch('Move',240,650)
          await chrome.touch(end)
          await idle()
          assert.equal((await saved()).pots[0].x,end==='Cancel'?280:240)
        }
        await js("$('repotMode').click()")
        await tap(240,625)
        await tap(996,523)
        await js("$('gardenDone').click()")
        const moved=await saved()
        assert.equal(moved.revision,3)
        assert.equal(moved.plants[0].potId,'glasur')
        assert.equal(moved.plants[2].potId,'topf')
        assert.equal(moved.pots[2].moisture[0],.12)
        await sync('save')
        assert.deepEqual(remote.current.state,moved)
        await restart()
        assert.deepEqual(await saved(),moved)
        await chrome.touch('Start',1075,714)
        await chrome.touch('Move',1090,300)
        await until(()=>js('garden.pots[0].moisture.some(v=>v>0)'),'Wasser rechts')
        await chrome.touch('End')
        await idle()
        assert.equal((await saved()).pots[2].moisture[0],.12)
        await js(`observeBerries(garden)
          for(let i=0;i<8;i++){
            garden.pots[2].moisture.fill(1)
            garden.lastSeen-=12*hour
            refreshGrowth()
          }`)
        await idle()
        await tap(240-93,539-126+33+22)
        assert.equal((await saved()).plants[2].fruit[0].round,1)
        await restart()
        assert.equal(await js("garden.plants[2].fruit[0].round"),1)
      })

    await scenario('Basilikum-Blütenstand schneiden, Nachbarn erhalten und nach Neustart zurücknehmen',
      async ({js,create,idle,saved,restart})=>{
        await create()
        await js(`for(let n=0;n<16;n++){
          garden.pots[0].moisture.fill(1)
          garden.lastSeen-=12*hour
          refreshGrowth()
        }
        save()`)
        await idle()
        // Den gerade abfallenden Blütenstand in der Animationsgruppe auslassen.
        const spikes=()=>js("document.querySelectorAll('#plant > .basilSpike').length")
        assert.equal(await spikes(),3)
        const before=await saved()
        for(const end of ['Cancel','End']){
          const [x,y]=await js(`(()=>{
            const t=shootViews.get('a').tip
            return [t.x-90+153,491+(t.y-t.height*.6-491)*basilScale+14]
          })()`)
          await chrome.touch('Start',980,765)
          await chrome.touch('Move',x,y)
          assert.equal(await js("selected?.tip && selected.id"),'a')
          await chrome.touch(end)
          await idle()
          if(end==='Cancel')assert.deepEqual(await saved(),before)
        }
        assert.equal(await spikes(),2)
        await restart()
        assert.equal(await spikes(),2)
        assert.equal(await js("shootViews.has('al') && shootViews.has('ar')"),true)
        await js("$('undo').click()")
        await idle()
        assert.equal(await spikes(),3)
        assert.deepEqual((await saved()).plants[0],before.plants[0])
      })

    await scenario('10000×, Samenstand und Schildblatt schneiden, Abbruch und Rückgängig nach Neustart',
      async ({js,create,idle,saved,restart})=>{
        await create()
        await js(`let now=garden.lastSeen
          Date.now=()=>now
          sow(garden,659,518)
          garden.plants[1].coveredAt=garden.kresseTime
          waterPot(garden,1,8,1)
          $('growthControls').lastElementChild.click()
          now+=1000
          refreshGrowth()`)
        assert.equal(await js('growthSpeed'),10000)
        assert.equal(await js('garden.kresseTime-garden.plants[1].wateredAt'),10000000)
        await js(`for(let i=0;i<40;i++){
            now+=4320
            refreshGrowth()
          }
          setGrowthSpeed(1)`)
        await idle()
        const fruitCount=await js("document.querySelectorAll('.fruit').length")
        assert.ok(fruitCount>=4)
        assert.ok(await js("document.querySelectorAll('.blossom').length")>0)
        for(const [id,end] of [['bluete-0','Cancel'],['bluete-0','End'],['schild-6','End']]){
          const [x,y]=await js(`(()=>{
            const b=kresseTargets.find(t=>t.id==='${id}')
            return [garden.plants[1].x+b.x+153,garden.plants[1].y+b.y+14]
          })()`)
          await chrome.touch('Start',980,765)
          await chrome.touch('Move',x,y)
          assert.equal(await js('selected?.id'),id)
          await chrome.touch(end)
          await idle()
        }
        assert.deepEqual((await saved()).plants[1].cuts.map(c=>c.id),['bluete-0','schild-6'])
        await restart()
        assert.equal(await js("document.querySelectorAll('.fruit').length"),fruitCount-1)
        assert.equal(await js('shields.length'),8)
        await js("$('undo').click()")
        await idle()
        assert.equal(await js('shields.length'),9)
        await js("$('undo').click()")
        await idle()
        assert.equal(await js("document.querySelectorAll('.fruit').length"),fruitCount)
      })

    await scenario('Einzelnen verzweigten Seitentrieb schneiden, Nachbar erhalten und Schnitt zurücknehmen',
      async ({js,create,idle,saved,restart,sync,remote})=>{
        await create()
        await js(`cutStem(garden,stemNodes[0])
          advanceClock(garden,garden.lastSeen+3*hour)
          pinchTip(garden,'a1L')
          advanceClock(garden,garden.lastSeen+2*hour)
          drawGarden();save()`)
        await idle()
        const before=await saved()
        const [x,y]=await js(`(()=>{
          const path=shootViews.get('a1L').stem.firstElementChild
          const p=path.getPointAtLength(path.getTotalLength()*.55)
          return [p.x-90+153,69+p.y*.86+14]
        })()`)
        for(const end of ['Cancel','End']){
          await chrome.touch('Start',980,765)
          await chrome.touch('Move',x,y)
          assert.equal(await js('selected?.branch && selected.id'),'a1L')
          assert.deepEqual(await js("Array.from(new Set(branchParts(selected).map(el=>el.dataset.shoot))).sort()"),
            ['a1L','a1Ll','a1Lr'])
          await chrome.touch(end)
          await idle()
          if(end==='Cancel')assert.deepEqual(await saved(),before)
        }
        await sync('auto')
        await restart()
        assert.deepEqual(await saved(),remote.current.state)
        assert.equal(await js("shootViews.has('a1R') && !shootViews.has('a1L') && !shootViews.has('a1Ll') && !shootViews.has('a1Lr')"),true)
        await js("$('undo').click()")
        await idle()
        assert.deepEqual((await saved()).plants,before.plants)
      })

    await scenario('Linker Stielschnitt entfernt Seitenzweig und lässt den Knoten bis zum Austrieb frei',
      async ({js,idle,restart,saved,create})=>{
        await create()
        const left=()=>js("leaves.filter(b=>['west-low','west-tip'].includes(b.id)).length")
        const cut=async()=>{
          await chrome.touch('Start',980,765)
          await chrome.touch('Move',367,379)
          assert.equal(await js("selected?.stem && selected.id"),'b')
          assert.equal(await js("branchParts(selected).every(el=>el.classList.contains('prunePreview'))"),true)
          await chrome.touch('End')
          await idle()
        }
        assert.equal(await left(),2)
        await cut()
        await restart()
        assert.equal(await left(),0)
        assert.equal(await js("branchParts(stemTargets[1]).length"),0)
        assert.equal(await js("stemTargets[1].el.style.display"),'none')
        await js('garden.lastSeen-=16*60000;refreshGrowth()')
        assert.equal(await js("shootViews.has('b1L') && shootViews.has('b1R')"),true)
        await cut()
        assert.equal(await js("branchParts(stemTargets[1]).length"),0)
        assert.deepEqual((await saved()).plants[0].cuts,['stem-b-1','stem-b-2'])
        await js("$('undo').click()")
        await idle()
        assert.equal(await js("shootViews.has('b1L') && shootViews.has('b1R')"),true)
        await js("$('undo').click()")
        await idle()
        assert.equal(await left(),2)
      })

    await scenario('Spitze und ganzer Stiel mit Schere, Abbruch, Sync und Rückgängig',
      async ({js,create,idle,saved,restart,sync,remote})=>{
        await create()
        async function trim(x,y,end='End'){
          await chrome.touch('Start',980,765)
          await chrome.touch('Move',x-90+153,69+y*.86+14)
          assert.equal(await js('selected?.id'),'a')
          await chrome.touch(end)
          await idle()
        }
        const bud=await js("shootViews.get('a').tip.y")
        await trim(350,bud-22)
        const fork=await saved()
        assert.equal(fork.plants[0].axes.length,5)
        await trim(366,300,'Cancel')
        assert.deepEqual(await saved(),fork)
        await trim(366,300)
        assert.equal(await js("shootViews.has('a')"),false)
        await sync('auto')
        await restart()
        assert.deepEqual(await saved(),remote.current.state)
        assert.equal(await js("shootViews.has('a1L') || shootViews.has('a1R')"),false)
        await js('garden.lastSeen-=15*60000;refreshGrowth()')
        assert.equal(await js("shootViews.has('a1L') && shootViews.has('a1R')"),true)
        assert.equal(await js("leaves.some(b=>b.id==='crown-l')"),false)
        await js("$('undo').click()")
        await idle()
        assert.deepEqual((await saved()).plants[0],fork.plants[0])
        await js("$('undo').click()")
        await idle()
        assert.equal(await js("!!shootViews.get('a').tip"),true)
      })

    await scenario('Debug-Tempo zählt nur aktive Zeit und bleibt ausserhalb des Spielstands',
      async ({js,saved,idle,restart})=>{
        const speed=n=>js(`$('growthControls').querySelector('[value="${n}"]').click()`)
        const active=()=>js("Number($('growthControls').querySelector('[aria-pressed=true]').value)")
        assert.equal(await js("$('growthControls').hidden"),false)
        assert.equal(await active(),1)
        await js(`let now=garden.lastSeen
          Date.now=()=>now
          sow(garden,659,518)
          garden.plants[1].coveredAt=garden.bioTime
          waterPot(garden,1,8,.5)
          save()`)
        await idle()
        const base=(await saved()).bioTime
        await js('now+=1000')
        await speed(10)
        await js('now+=6000')
        await speed(100)
        await idle()
        assert.equal((await saved()).bioTime-base,61000)
        assert.equal(await active(),100)
        await js('now+=4200;refreshGrowth()')
        await idle()
        assert.equal(await js('shields.length'),1)
        assert.equal((await saved()).bioTime-base,481000)
        assert.equal((await saved()).lastSeen,await js('now'))
        await js("now+=300;$('debugOption').click()")
        await idle()
        assert.equal(await js("$('growthControls').hidden"),true)
        assert.equal((await saved()).bioTime-base,511000)
        await speed(100)
        assert.equal(await active(),1)
        await js("$('debugOption').click()")
        await speed(10)
        await js("now+=200;window.dispatchEvent(new Event('pagehide'))")
        await idle()
        assert.equal(await active(),1)
        await js('now+=9000;refreshGrowth()')
        assert.equal(await js('garden.bioTime')-base,522000)
        await speed(1000)
        assert.equal(await active(),1000)
        await js('now+=1000;refreshGrowth()')
        assert.equal(await js('garden.bioTime')-base,1522000)
        await speed(1)
        await idle()
        await speed(1000)
        await restart()
        assert.equal(await active(),1)
        assert.equal(await js('shields.length'),2)
      })

    await scenario('Ausgewachsene Kresse behält ihre Blüten, Wasser verdunstet auch ohne weiteren Austrieb',
      async ({js,idle,restart})=>{
        await js(`sow(garden,659,518)
          garden.plants[1].coveredAt=garden.kresseTime
          waterPot(garden,1,8,1)
          for(let i=0;i<4;i++){
            garden.pots.forEach(p=>p.moisture.fill(1))
            garden.lastSeen-=12*hour
            refreshGrowth()
          }
          save()`)
        await idle()
        await restart()
        assert.equal(await js("document.querySelectorAll('.blossom').length"),2)
        assert.ok(await js("$('seedWet').children.length")>0)
        await js('garden.lastSeen-=12*hour;refreshGrowth()')
        assert.equal(await js("$('seedWet').children.length"),0)
        assert.equal(await js("document.querySelectorAll('.blossom').length"),2)
      })

    await scenario('Lokale und entfernte Migration von Schema 3 mit Originalkopie und bestätigter SHA',
      async ({remote,js,edit,idle,restart,saved,meta,copies,sync,configure},sub)=>{
        await edit(.57)
        await js("cutting={id:1};highlight(leaves[0]);endCut({type:'pointerup',pointerId:1})")
        await idle()
        const old=previousFormat(await saved())
        remote.commit(old)
        const sha=remote.current.sha
        await js(`new Promise(resolve=>{
          const tx=db.transaction('states','readwrite')
          tx.objectStore('states').put(${JSON.stringify(old)},key)
          tx.objectStore('states').put(acknowledged({},localState.saved,{state:localState.saved,sha:'${sha}'}),syncKey)
          tx.oncomplete=()=>resolve(true)
        })`)
        await restart()
        for (const fresh of [false,true]) {
          if (fresh) {
            await chrome.visit(await serve(sub,remote))
            await js('window.confirm=()=>true;void 0')
            await sync('load')
          }
          const migrated=await saved()
          assert.equal(migrated.schemaVersion,11)
          assert.equal(migrated.revision,old.revision+1)
          assert.equal(migrated.gardenId,old.gardenId)
          assert.deepEqual(migrated.plants[0].shoots,old.plants[0].shoots)
          assert.deepEqual(migrated.pots[0].moisture,old.moisture)
          assert.deepEqual(migrated.pots[1].moisture,Array(17).fill(0))
          assert.deepEqual(await copies(),[old])
          assert.equal((await meta()).confirmedSha,sha)
          assert.equal((await meta()).pendingRevision,migrated.revision)
          assert.equal(remote.attempts,0)
        }
        await configure()
        await sync('auto')
        assert.equal(remote.attempts,1)
        assert.deepEqual(remote.current.state,await saved())
        assert.equal((await meta()).pendingRevision,null)
      })

    await scenario('Touch-Aussaat mit Abbruch, Neustart, getrenntem Wasser und Keimung',
      async ({remote,js,create,idle,saved,restart,sync})=>{
        await create()
        const touch=chrome.touch
        const stage=()=>js('seedStage(garden.plants[1],garden.bioTime)')
        await touch('Start',520,718)
        await touch('Move',655,520)
        await touch('Cancel')
        assert.equal(await stage(),'empty')
        assert.equal((await saved()).revision,1)
        await touch('Start',520,718)
        await touch('Move',655,520)
        await touch('End')
        await idle()
        assert.equal((await saved()).revision,2)
        await restart()
        assert.equal(await stage(),'seed')
        for (const end of ['Cancel','End']) {
          await touch('Start',580,520)
          await touch('Move',725,518)
          await touch(end)
          await idle()
          assert.equal(await stage(),end==='Cancel'?'seed':'covered')
        }
        assert.equal((await saved()).revision,3)
        await touch('Start',1025,620)
        await touch('Move',875,370)
        await until(()=>js("garden.plants[1].wateredAt!==null"),'Wasser im zweiten Topf')
        await touch('End')
        await idle()
        const planted=await saved()
        assert.equal(planted.revision,4)
        assert.equal(planted.pots[0].moisture[0],.12)
        assert.equal(planted.pots[0].moisture.reduce((a,b)=>a+b),.12)
        await sync('auto')
        assert.deepEqual(remote.current.state,planted)
        await restart()
        assert.equal(await stage(),'watered')
        await js('garden.lastSeen-=8*60000;refreshGrowth()')
        await idle()
        assert.equal(await stage(),'sprout')
        assert.equal(await js("$('seedling').querySelectorAll('use').length"),1)
        assert.deepEqual((await saved()).plants[1],planted.plants[1])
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
      assert.deepEqual((await saved()).pots[0].moisture,Array(17).fill(0))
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
      assert.equal(await js("$('storageStatus').textContent"),'Garten gesichert.')
      remote.status=401
      await sync('auto')
      assert.match(await js("$('storageStatus').textContent"),/Sicherung bitte prüfen/)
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
      assert.equal((await saved()).pots[0].moisture[0],0.34)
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
      assert.equal(pending.pots[0].moisture[0],0.55)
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
      assert.deepEqual(pair.find(c=>c.pots[0].moisture[0]===0.72),local)
      assert.deepEqual(pair.find(c=>c.pots[0].moisture[0]===0.98),other.state)
      remote.fault=''
      await restart()
      await sync('save')
      assert.equal(remote.attempts,2)
      assert.equal((await copies()).length,2)
      await js('window.confirm=()=>true;void 0')
      await sync('load')
      assert.deepEqual(await saved(),other.state)
      await restore(pair.find(c=>c.pots[0].moisture[0]===0.72))
      await sync('save')
      assert.equal(remote.current.state.revision,3)
      assert.deepEqual(remote.current.state.pots[0].moisture,local.pots[0].moisture)
      assert.deepEqual(remote.history[1],other)
      assert.equal((await meta()).pendingRevision,null)
    })

  await scenario('Konflikt bleibt auflösbar, wenn der Server zum ursprünglichen Dateiinhalt zurückkehrt',
    async ({remote,create,edit,sync,meta,js,saved})=>{
      await create()
      const original=remote.current
      await edit(0.75)
      const other=structuredClone(original.state)
      other.pots[0].moisture.fill(0.9)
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
      assert.equal((await saved()).pots[0].moisture[0],0.75)
      assert.ok((await meta()).conflictSha)
      await js('window.confirm=()=>true;void 0')
      await sync('load')
      assert.deepEqual(await saved(),original.state)
      assert.equal((await meta()).conflictSha,null)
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
      assert.equal((await saved()).pots[0].moisture[0],0.12)
      assert.equal((await meta()).pendingRevision,3)
      assert.deepEqual(remote.history,old)
    })

  await scenario('Git-Bundle in separatem Repo: Schnitt und Austrieb als neue Revision wiederherstellen',
    async ({remote,create,js,idle,sync,restore,restart,saved},sub)=>{
      await create()
      await js("cutting={id:1};highlight(leaves[0]);endCut({type:'pointerup',pointerId:1})")
      await idle()
      await sync('save')
      const cut=await saved()
      assert.equal(cut.plants[0].shoots.length,1)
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
      assert.deepEqual(restored.plants,cut.plants)
      assert.deepEqual(restored,remote.current.state)
      assert.deepEqual(remote.history.slice(0,3),history)
      commit(restored)
      assert.equal(git('-C','source','rev-parse','HEAD^'),head)
    })
})
