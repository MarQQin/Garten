import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {test} from 'node:test'
import assert from 'node:assert/strict'

const api = {crypto,structuredClone,version:'0.5.0'}
for (const path of ['austrieb.js','datenformat.js']) {
  runInNewContext(readFileSync(new URL('../'+path,import.meta.url),'utf8'),api)
}

const old = () => ({
  schemaVersion:1, gardenId:'prototyp', revision:4, updated:Date.now(),
  moisture:Array(17).fill(0.25),
  plants:[{id:'b1', species:'basilikum', x:366, y:491, cuts:['upper-l']}]
})

function beforeTerrace(g){
  delete g.berryTime
  g.pots.length=2
  g.plants.length=g.plants[1]?2:1
}
function beforeWater(g){
  beforeTerrace(g)
  delete g.plants[0].life
  delete g.kresseTime
  delete g.soilRemainder
  for(const pot of g.pots)delete pot.reserve
  if(g.plants[1]){
    const p=g.plants[1]
    delete p.flowers
    delete p.vines
    delete p.cuts
    delete p.cycle
    p.leaves.length=5
  }
}

const hour=3600000
test('Aufrichten in einer Minute, unabhängig von Bodenintervall, Neustart und Zeitraffer',()=>{
  const g=api.createTerrace('test',true)
  api.sow(g,659,518)
  g.lastSeen+=hour
  g.plants[1].coveredAt=g.plants[1].wateredAt=0
  g.bioTime=g.berryTime=g.kresseTime=48*hour
  g.soilRemainder=285000
  for(const p of g.pots)p.reserve=0
  for(let i=0;i<3;i++)api.waterPot(g,i,8,.85)
  const fast=structuredClone(g)
  api.advanceTerrace(g,g.lastSeen+30000)
  for(const p of g.pots)assert.equal(api.droop(p),.5)
  const resumed=api.loadTerrace(JSON.parse(JSON.stringify(g)),'test',true)
  for(let i=0;i<60;i++)api.advanceTerrace(resumed,resumed.lastSeen+500)
  api.advanceTerrace(fast,fast.lastSeen+600,100)
  for(const p of resumed.pots)assert.equal(api.droop(p),0)
  assert.deepEqual(structuredClone(resumed.pots),structuredClone(fast.pots))
  assert.equal(resumed.bioTime,fast.bioTime)
})

test('Ein kurzer Guss täglich genügt eine Woche lang für alle drei ausgewachsenen Pflanzen',()=>{
  for(const seconds of [.1,.5,1]){
    let g=api.createTerrace('test',true)
    api.sow(g,659,518)
    g.plants[1].coveredAt=g.plants[1].wateredAt=0
    g.bioTime=g.kresseTime=g.berryTime=200*hour
    for(const p of g.pots)p.reserve=0
    for(let day=0;day<7;day++){
      for(let i=0;i<3;i++)api.waterPot(g,i,8,seconds*1.7)
      api.advanceTerrace(g,g.lastSeen+hour)
      const clocks=[g.bioTime,g.kresseTime,g.berryTime]
      api.advanceTerrace(g,g.lastSeen+11*hour)
      g=api.loadTerrace(JSON.parse(JSON.stringify(g)),'test',true)
      api.advanceTerrace(g,g.lastSeen+12*hour)
      for(const p of g.pots)assert.equal(api.droop(p),0,p.id+' nach Tag '+(day+1))
      assert.deepEqual([g.bioTime,g.kresseTime,g.berryTime],clocks.map(t=>t+23*hour))
    }
  }
})

test('Schema 10 übernimmt den Garten, beim Umtopfen bleiben Boden und Pflanze unabhängig',()=>{
  const old=api.createTerrace('test',true)
  api.sow(old,681,510)
  api.cutStem(old,{id:'a',x:366,y:300})
  beforeTerrace(old)
  old.schemaVersion=10
  old.pots[0].moisture[3]=.83
  old.pots[0].reserve=42
  const before=structuredClone(old)
  const g=api.loadTerrace(old,'test',true)
  assert.deepEqual(structuredClone(old),before)
  assert.deepEqual(structuredClone(g.plants.slice(0,2)),before.plants)
  api.rearrange(g,0,0,0,2,true)
  assert.equal(g.plants[0].potId,'glasur')
  assert.equal(g.plants[2].potId,'topf')
  assert.equal(g.pots[0].reserve,42)
  assert.equal(g.pots[2].moisture[3],.83)
  assert.deepEqual(structuredClone(g.plants[0].cuts),before.plants[0].cuts)
  for(const [i,j] of [[1,0],[0,2],[1,2]]){
    api.rearrange(g,i,0,0,j)
    assert.equal(g.plants[1].x-g.pots[1].x,22)
    assert.equal(g.plants[1].y-g.pots[1].y,-8)
    api.validateTerrace(g,'test')
  }
  const clone=api.loadTerrace(JSON.parse(JSON.stringify(g)),'test',true)
  assert.deepEqual(structuredClone(clone),structuredClone(g))
  clone.plants[2].fruit[1].seenAt=0
  assert.throws(()=>api.validateTerrace(clone,'test'))
})

function basilHours(g,hours,visible=true){
  for(let n=0;n<hours;n+=12){
    g.pots[0].moisture.fill(1)
    api.advanceTerrace(g,g.lastSeen+Math.min(12,hours-n)*hour)
    if(visible)api.observeBasil(g)
  }
}

test('Schema 9 startet Blattpaare und Blüten versetzt, ungesehene Blüten bleiben erhalten',()=>{
  const old=api.createTerrace('dev',true)
  old.schemaVersion=9
  beforeTerrace(old)
  delete old.plants[0].life
  old.bioTime=500*hour
  const before=structuredClone(old)
  const g=api.loadTerrace(old,'dev',true)
  assert.deepEqual(structuredClone(old),before)
  const p=g.plants[0]
  assert.equal(p.life.since,g.bioTime)
  basilHours(g,24)
  assert.deepEqual(Array.from(p.life.tips,t=>t.count),[1,0,0])
  basilHours(g,96)
  assert.deepEqual(Array.from(p.life.tips,t=>t.seenAt),[g.bioTime,null,null])
  basilHours(g,132,false)
  assert.equal(p.life.tips[0].round,1)
  assert.equal(p.life.tips[1].round,0)
  assert.equal(p.life.tips[1].seenAt,null)
  api.observeBasil(g)
  assert.equal(p.life.tips[1].seenAt,g.bioTime)
  const restored=api.loadTerrace(JSON.parse(JSON.stringify(g)),'dev',true)
  basilHours(restored,24*40)
  const tips=restored.plants[0].life.tips
  assert.equal(tips.length,3)
  assert.ok(tips.every(t=>t.round>=3 && t.nodes.length<=2))
  api.validateTerrace(restored,'dev')
  tips[0].seenAt=restored.bioTime+1
  assert.throws(()=>api.validateTerrace(restored,'dev'))
})

test('Schnitt bis zur letzten Verzweigung, erneute Blüte und Rückgängig nach Neustart',()=>{
  const g=api.createTerrace('dev',true),p=g.plants[0]
  for(const id of ['a','al','all']){
    basilHours(g,180)
    const t=p.life.tips.find(t=>t.id===id)
    assert.ok(t.seenAt)
    api.cutBasilTip(g,id)
    api.validateTerrace(g,'dev')
  }
  assert.equal(p.axes.length,7)
  const last=p.life.tips.find(t=>t.id==='all')
  assert.equal(last.seenAt,null)
  basilHours(g,4)
  assert.equal(last.count,1)
  const restored=api.loadTerrace(g,'dev',true)
  api.undoBasilCut(restored.plants[0])
  api.validateTerrace(restored,'dev')
  assert.ok(restored.plants[0].life.tips.find(t=>t.id==='all').seenAt)
  basilHours(g,176)
  assert.ok(last.seenAt)
  api.validateTerrace(g,'dev')
})
function matureGarden(){
  const g=api.createTerrace('test',true)
  api.sow(g,659,518)
  const k=g.plants[1]
  k.coveredAt=k.wateredAt=0
  g.kresseTime=400*hour
  for(const f of k.flowers)f.seenAt=f.delay+f.duration
  delete k.cycle
  g.schemaVersion=8
  beforeTerrace(g)
  delete g.plants[0].life
  return g
}

function grow(g,hours,observe=true){
  for(let h=0;h<hours;h+=12){
    g.pots[1].moisture.fill(1)
    api.advanceTerrace(g,g.lastSeen+Math.min(12,hours-h)*hour)
    if(observe)api.observeFlowers(g.plants[1],g.kresseTime)
  }
}

test('Schema 8 erhält Schnitte, nach 24 Stunden wachsen neue Teile mit neuen IDs',()=>{
  const old=matureGarden()
  const intact=api.loadTerrace(old,'test',true)
  old.plants[1].cuts=['schild-1',...old.plants[1].flowers.map(f=>f.id)].map(id=>({id,after:0}))
  const before=structuredClone(old)
  const g=api.loadTerrace(old,'test',true)
  assert.deepEqual(structuredClone(old),before)
  const k=g.plants[1]
  assert.equal(api.growingFlowers(k,g.kresseTime).length,0)
  grow(g,23)
  assert.equal(k.cuts.length,5)
  grow(g,1)
  grow(intact,24)
  assert.equal(intact.plants[1].flowers.length,4)
  assert.equal(k.cuts.length,3)
  assert.notEqual(k.leaves[1].id,'schild-1')
  assert.equal(api.growingFlowers(k,g.kresseTime)[0].phase,'bud')
  assert.notEqual(k.flowers[0].id,'bluete-0')
  grow(intact,8)
  assert.equal(intact.plants[1].flowers.length,5)
  assert.ok(api.growingLeaves(k,g.kresseTime)[0].yellow>0)
  const copy=api.loadTerrace(JSON.parse(JSON.stringify(g)),'test',true)
  grow(copy,48)
  grow(g,48)
  assert.deepEqual(structuredClone(copy),structuredClone(g))
  assert.notEqual(k.leaves[0].id,'schild-0')
  api.validateTerrace(g,'test')
  k.cycle.credit=-1
  assert.throws(()=>api.validateTerrace(g,'test'))
})

test('Dauerblüte bleibt begrenzt und schützt ungesehene Blüten auch bei vollen Ranken',()=>{
  const g=api.loadTerrace(matureGarden(),'test',true)
  const k=g.plants[1]
  grow(g,24*30,false)
  const waiting=structuredClone(k.flowers)
  assert.equal(waiting.length,8)
  assert.ok(waiting.every(f=>f.seenAt===null))
  grow(g,24*7,false)
  assert.deepEqual(structuredClone(k.flowers),waiting)
  grow(g,24*90)
  assert.ok(k.flowers.every((f,i)=>f.id!==waiting[i].id))
  assert.equal(k.flowers.length,8)
  assert.equal(k.leaves.length,9)
  assert.ok(k.cycle.serial>100)
  assert.ok(api.growingFlowers(k,g.kresseTime).some(f=>['bud','open','fading'].includes(f.phase)))
  api.validateTerrace(g,'test')
})

test('Schema 7 erhält offene Blüten bis zum ersten Ansehen, danach reifen drei Teilfrüchte',()=>{
  const old=api.createTerrace('test',true)
  api.sow(old,659,518)
  const p=old.plants[1]
  p.coveredAt=p.wateredAt=0
  old.kresseTime=300*hour
  old.schemaVersion=7
  beforeTerrace(old)
  delete old.plants[0].life
  p.leaves.length=5
  p.flowers.length=2
  for(const f of p.flowers)delete f.seenAt
  delete p.cuts
  delete p.cycle
  delete p.vines
  const before=structuredClone(old)
  const g=api.loadTerrace(old,'test',true)
  const k=g.plants[1]
  assert.deepEqual(structuredClone(old),before)
  assert.deepEqual(structuredClone(k.leaves.slice(0,5)),before.plants[1].leaves)
  assert.equal(k.vines.length,2)
  assert.equal(api.growingLeaves(k,g.kresseTime).length,9)
  const phases=()=>api.growingFlowers(k,g.kresseTime)
  assert.equal(phases().length,4)
  assert.ok(phases().every(f=>f.phase==='open'))
  assert.equal(api.observeFlowers(k,g.kresseTime),true)
  for(const [h,phase] of [[47,'open'],[48,'fading'],[60,'fruit'],[108,'ripening'],[156,'ripe'],[999,'ripe']]){
    g.kresseTime=(300+h)*hour
    assert.equal(api.observeFlowers(k,g.kresseTime),false)
    assert.ok(phases().every(f=>f.phase===phase))
  }
  k.cuts.push({id:'bluete-0',after:0,at:g.kresseTime})
  assert.equal(phases().length,3)
  api.validateTerrace(g,'test')
  k.cuts.push({id:'bluete-0',after:0,at:g.kresseTime})
  assert.throws(()=>api.validateTerrace(g,'test'))
})

test('Wasser verteilt sich, ausgewachsener Basilikum verbraucht mehr, trockene Pflanzen erholen sich',()=>{
  const g=api.createTerrace('dev',true)
  for(const pot of g.pots)pot.moisture[8]=1
  api.advanceTerrace(g,g.lastSeen+hour)
  const [b,k]=g.pots
  assert.ok(b.moisture[7]>0 && b.moisture[7]===b.moisture[9])
  assert.ok(b.moisture[8]<k.moisture[8] && k.moisture[8]<1)
  for(let i=0;i<2;i++)api.advanceTerrace(g,g.lastSeen+12*hour)
  assert.ok(b.moisture.every(v=>v===0))
  assert.equal(api.droop(b),0)
  for(let i=0;i<2;i++)api.advanceTerrace(g,g.lastSeen+12*hour)
  assert.equal(api.droop(b),1)
  const start=g.bioTime
  api.advanceTerrace(g,g.lastSeen+hour)
  assert.equal(g.bioTime-start,hour/2)
  api.waterPot(g,0,8,1)
  api.advanceTerrace(g,g.lastSeen+hour/2)
  assert.equal(api.droop(b),0)
  api.advanceTerrace(g,g.lastSeen+hour/2)
  assert.equal(b.reserve,360)
})

test('Schema 6, unregelmässige 1000×-Schritte, Neustart und Abwesenheit erhalten beide Blüten',()=>{
  const old=api.createTerrace('test',true)
  api.sow(old,659,518)
  old.plants[1].coveredAt=0
  api.waterPot(old,1,8,1)
  beforeWater(old)
  old.schemaVersion=6
  const g=api.loadTerrace(old,'test',true)
  assert.equal(old.plants[1].flowers,undefined)
  assert.equal(g.kresseTime,g.bioTime)
  const once=structuredClone(g)
  api.advanceTerrace(once,g.lastSeen+43200,1000)
  for(const ms of [1327,7001,8932,15940,10000])api.advanceTerrace(g,g.lastSeen+ms,1000)
  assert.deepEqual(structuredClone(g),once)
  for(let i=0;i<7;i++)api.advanceTerrace(g,g.lastSeen+12*hour)
  const next=api.loadTerrace(JSON.parse(JSON.stringify(g)),'test',true)
  const flowers=()=>api.growingFlowers(next.plants[1],next.kresseTime)
  assert.equal(flowers().length,2)
  assert.ok(flowers().every(f=>f.progress===1))
  api.advanceTerrace(next,next.lastSeen+24*30*hour)
  assert.ok(flowers().every(f=>f.progress===1))
  next.pots[0].reserve=-1
  assert.throws(()=>api.validateTerrace(next,'test'))
})

test('Schema 5 übernimmt verzweigte Triebe unverändert und weist unbekannte Zweige ab',()=>{
  const oldGarden=api.createTerrace('test',true)
  api.cutStem(oldGarden,{id:'a',x:366,y:300})
  api.advanceTerrace(oldGarden,oldGarden.lastSeen+3*3600000)
  api.pinchTip(oldGarden,'a1L')
  oldGarden.schemaVersion=5
  beforeWater(oldGarden)
  const before=structuredClone(oldGarden)
  const next=api.loadTerrace(oldGarden,'test',true)
  assert.deepEqual(structuredClone(oldGarden),before)
  const {life,...basil}=structuredClone(next.plants[0])
  assert.deepEqual(basil,before.plants[0])
  assert.equal(next.schemaVersion,11)
  next.plants[0].cuts.push('branch:missing')
  assert.throws(()=>api.validateTerrace(next,'test'))
})

test('Schema 4 behält Kresse und Schnitte, neue Achsen beginnen beim Update',()=>{
  const g=api.loadTerrace(old(),'dev',true)
  api.sow(g,659,518)
  g.schemaVersion=4
  beforeWater(g)
  delete g.plants[0].axes
  g.lastSeen-=8*3600000
  const before=structuredClone(g)
  const next=api.loadTerrace(g,'dev',false)
  api.resumeTerrace(next,4)
  assert.deepEqual(structuredClone(g),before)
  const {flowers,cuts,vines,cycle,...kresse}=structuredClone(next.plants[1])
  kresse.leaves.length=5
  assert.deepEqual(kresse,before.plants[1])
  assert.equal(flowers.length,4)
  assert.deepEqual(structuredClone(next.plants[0].shoots),before.plants[0].shoots)
  assert.equal(next.plants[0].axes[0].born,next.bioTime)
  assert.ok(next.bioTime>=8*3600000)
})

test('Natürliches Wachstum, Verzweigungen und wiederholter Stielschnitt bleiben umkehrbar',()=>{
  const g=api.createTerrace('test',true)
  const p=g.plants[0]
  const start=structuredClone(p)
  api.advanceTerrace(g,g.lastSeen+72000,100)
  assert.equal(api.shootForm(p.axes[0],g.bioTime).progress,1)
  assert.equal(api.shootForm(p.axes[1],g.bioTime).progress,.5)
  api.pinchTip(g,'a')
  api.pinchTip(g,'a')
  assert.equal(p.axes.length,5)
  api.advanceTerrace(g,g.lastSeen+7200000)
  api.pinchTip(g,'al')
  const node={id:'a',x:366,y:300}
  api.cutStem(g,node)
  api.pinchTip(g,'a1L')
  api.cutStem(g,node)
  const copy=api.loadTerrace(JSON.parse(JSON.stringify(g)),'test',true)
  const visible=api.visibleBasil(copy.plants[0])
  assert.deepEqual(Array.from(visible.shoots,s=>s.id),['b','c','a2L','a2R'])
  assert.ok(visible.hidden.has('crown-l'))
  for(let i=0;i<5;i++){
    api.undoBasilCut(copy.plants[0])
    api.validateTerrace(copy,'test')
  }
  assert.deepEqual(structuredClone(copy.plants[0]),start)
  p.axes.pop()
  assert.throws(()=>api.validateTerrace(g,'test'))
})

test('Schema 1 bleibt unverändert und liefert ein dauerhaftes Blattpaar', () => {
  const source=old()
  const before=structuredClone(source)
  const garden=api.loadTerrace(source,'dev',false)
  assert.deepEqual(source,before)
  assert.equal(garden.schemaVersion,11)
  assert.equal(garden.plants[0].shoots[0].source,'upper-l')
  const json=JSON.stringify(garden)
  assert.equal(JSON.stringify(api.loadTerrace(JSON.parse(json),'dev',true)),json)
})

test('Schema 2 übernimmt IDs, Zeit und vorhandene Triebformen unverändert', () => {
  const state=old()
  Object.assign(state,{instance:'test',gardenId:'known',schemaVersion:2,bioTime:500,lastSeen:Date.now(),lastShoot:0})
  state.plants[0].shoots=[api.newShoot(state,{id:'upper-l',x:360,y:204,side:-1})]
  const garden=api.loadTerrace(state,'test',true)
  assert.equal(garden.gardenId,'known')
  assert.equal(garden.bioTime,500)
  assert.equal(garden.plants[0].leaves.length,20)
  assert.equal(JSON.stringify(garden.plants[0].shoots),JSON.stringify(state.plants[0].shoots))
  api.stamp(garden)
  assert.equal(garden.revision,5)
})

test('Wachstum, weiterer Schnitt und Export überstehen eine zurückgestellte Uhr', () => {
  const garden=api.loadTerrace(old(),'dev',true)
  const plant=garden.plants[0]
  const now=garden.lastSeen
  api.advanceTerrace(garden,now+86400000)
  api.advanceTerrace(garden,now)
  assert.equal(garden.bioTime,12*3600000)
  const source=api.shootForm(plant.shoots[0],garden.bioTime).pair[1]
  plant.cuts.push(source.id)
  plant.shoots.push(api.newShoot(garden,source))
  const restored=api.loadTerrace(JSON.parse(JSON.stringify(garden)),'dev',false)
  assert.equal(restored.plants[0].shoots[1].parent,plant.shoots[0].id)
  assert.equal(restored.settings.sound,true)
})

test('Fremde, neuere und beschädigte Daten werden abgewiesen', () => {
  const garden=api.loadTerrace(old(),'dev',true)
  assert.throws(()=>api.loadTerrace(garden,'prod',true))
  for(const modify of [
    s=>s.schemaVersion++, s=>s.pots[0].moisture[3]=2, s=>s.revision=-2,
    s=>s.plants[0].shoots[0].parent='falsch', s=>s.plants[0].leaves[1].color='url(test)',
    s=>s.plants[0].shoots[0].pair.pop(), s=>s.settings.extra=true,
    s=>s.plants[0].leaves[1].id=s.plants[0].leaves[0].id
  ]) {
    const copy=structuredClone(garden)
    modify(copy)
    assert.throws(()=>api.loadTerrace(copy,'dev',false))
  }
})

test('Aussaat, Abwesenheit, Giessen und erneutes Laden lassen beide Töpfe unabhängig',()=>{
  const g=api.createTerrace('test',true)
  api.sow(g,659,518)
  api.sow(g,680,520)
  const plant=g.plants[1]
  assert.equal(g.plants.length,3)
  const form=structuredClone(plant.leaves)
  api.waterPot(g,1,8,.4)
  api.advanceTerrace(g,g.lastSeen+900000)
  assert.equal(api.seedStage(plant,g.bioTime),'seed')
  plant.coveredAt=g.bioTime
  api.waterPot(g,0,6,.7)
  assert.equal(api.seedStage(plant,g.bioTime),'covered')
  assert.equal(api.waterPot(g,1,8,.3),true)
  const start=plant.wateredAt
  api.advanceTerrace(g,g.lastSeen+8*60000-1)
  assert.equal(api.growingLeaves(plant,g.bioTime).length,0)
  api.waterPot(g,1,8,.5)
  assert.equal(plant.wateredAt,start)
  api.advanceTerrace(g,g.lastSeen+1)
  assert.equal(api.growingLeaves(plant,g.bioTime).length,1)
  api.advanceTerrace(g,g.lastSeen-60000)
  const restored=api.loadTerrace(JSON.parse(JSON.stringify(g)),'test',true)
  assert.equal(restored.bioTime,start+8*60000)
  assert.ok(restored.pots[0].moisture[6]<.7 && restored.pots[0].moisture[5]>0)
  assert.equal(restored.pots[0].moisture[8],0)
  assert.equal(restored.pots[1].moisture[8],1)
  assert.deepEqual(structuredClone(restored.plants[1].leaves),form)
  api.advanceTerrace(restored,restored.lastSeen+86400000)
  assert.equal(api.growingLeaves(restored.plants[1],restored.bioTime).filter(l=>l.progress===1).length,5)
})

test('Ungültige Zuordnungen und unplausible Aussaatzeiten werden abgewiesen',()=>{
  const garden=api.createTerrace('test',true)
  api.sow(garden,659,518)
  for(const change of [
    s=>s.pots[1].moisture.pop(),s=>s.pots[1].id=s.pots[0].id,
    s=>s.plants[1].potId=s.pots[0].id,s=>s.plants[1].id='b1',
    s=>s.plants[1].wateredAt=0,s=>s.plants[1].coveredAt=s.bioTime+1,
    s=>s.plants[1].leaves[1].color='url(test)',s=>s.plants[1].leaves[2].dx=NaN
  ]){
    const copy=structuredClone(garden)
    change(copy)
    assert.throws(()=>api.loadTerrace(copy,'test',true))
  }
})
