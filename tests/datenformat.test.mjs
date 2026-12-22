import assert from 'node:assert/strict'
import {test} from 'node:test'
import {runInNewContext} from 'node:vm'
import {readFileSync} from 'node:fs'

const api={version:'2.0.0',crypto,structuredClone}
for(const file of ['austrieb.js','datenformat.js','winde.js','wiese.js','beet.js']){
  runInNewContext(readFileSync(new URL('../'+file,import.meta.url),'utf8'),api)
}
const hour=3600000

function planted(species='basilikum'){
  const g=api.createGarden('test',true)
  api.plantAt(g,{x:600,y:440},species)
  g.beds[0].moisture[8]=1
  return g
}
function basil(g){return api.specimen(g,g.plants[0])}
function grow(g,hours,visible=true){
  const e=g.plants[0]
  for(let h=0;h<hours;h+=12){
    g.beds[0].moisture.fill(1)
    api.advanceClock(g,g.lastSeen+Math.min(12,hours-h)*hour)
    if(!visible)continue
    if(e.plant.life)api.observeBasil(basil(g))
    else api.observeFlowers(e.plant,e.age)
  }
}

test('Aufrichten in einer Minute, unabhängig von Bodenintervall, Neustart und Zeitraffer',()=>{
  const g=planted()
  g.soilRemainder=285000
  g.beds[0].reserve=0
  const fast=structuredClone(g)
  api.advanceClock(g,g.lastSeen+30000)
  assert.equal(api.droop(g.beds[0]),.5)
  const resumed=api.loadGarden(JSON.parse(JSON.stringify(g)),'test')
  for(let i=0;i<60;i++)api.advanceClock(resumed,resumed.lastSeen+500)
  api.advanceClock(fast,fast.lastSeen+600,100)
  for(const p of resumed.beds)assert.equal(api.droop(p),0)
  assert.deepEqual(structuredClone(resumed.beds),structuredClone(fast.beds))
  assert.equal(resumed.bioTime,fast.bioTime)
})

test('Blattpaare und Blüten starten versetzt, ungesehene Blüten bleiben erhalten',()=>{
  const g=planted()
  const p=g.plants[0].plant
  assert.equal(p.life.since,g.bioTime)
  grow(g,24)
  assert.deepEqual(Array.from(p.life.tips,t=>t.count),[1,0,0])
  grow(g,47)
  assert.deepEqual(Array.from(p.life.tips,t=>t.seenAt),[null,null,null])
  grow(g,1)
  assert.deepEqual(Array.from(p.life.tips,t=>t.seenAt),[72*hour,null,null])
  grow(g,6)
  assert.deepEqual(Array.from(p.life.tips,t=>t.seenAt),[72*hour,78*hour,null])
  grow(g,126,false)
  assert.equal(p.life.tips[0].round,1)
  assert.equal(p.life.tips[0].bud,p.life.tips[0].start+4*p.life.tips[0].period)
  assert.equal(p.life.tips[2].round,0)
  assert.equal(p.life.tips[2].seenAt,null)
  api.observeBasil(basil(g))
  assert.equal(p.life.tips[2].seenAt,g.bioTime)
  const restored=api.loadGarden(JSON.parse(JSON.stringify(g)),'test')
  grow(restored,24*40)
  const tips=restored.plants[0].plant.life.tips
  assert.equal(tips.length,3)
  assert.ok(tips.every(t=>t.round>=3 && t.nodes.length<=2))
  api.validateGarden(restored,'test')
  tips[0].seenAt=restored.bioTime+1
  assert.throws(()=>api.validateGarden(restored,'test'))
})

test('Bestehender Basilikum behält gesehene Blüten und öffnet ungesehene früher',()=>{
  const g=planted()
  grow(g,120,false)
  const tips=g.plants[0].plant.life.tips
  for(const tip of tips)tip.bud=tip.start+4*tip.period
  tips[0].seenAt=g.bioTime
  const restored=api.loadGarden(g,'test')
  const updated=restored.plants[0].plant.life.tips
  const milestone=api.growthMilestone(restored)
  grow(restored,1,false)
  assert.notEqual(api.growthMilestone(restored),milestone)
  assert.equal(updated[0].bud,96*hour)
  assert.equal(updated[0].seenAt,120*hour)
  assert.deepEqual(Array.from(updated.slice(1),t=>[t.bud,t.seenAt]),[[54*hour,null],[60*hour,null]])
  api.observeBasil(basil(restored))
  assert.deepEqual(Array.from(updated,t=>t.seenAt),[120*hour,121*hour,121*hour])
  api.validateGarden(restored,'test')
})

test('Schnitt bis zur letzten Verzweigung, erneute Blüte und Rückgängig nach Neustart',()=>{
  const g=planted(),p=g.plants[0].plant
  for(const id of ['a','al','all']){
    grow(g,180)
    const t=p.life.tips.find(t=>t.id===id)
    assert.ok(t.seenAt)
    api.cutBasilTip(basil(g),id)
    api.validateGarden(g,'test')
  }
  assert.equal(p.axes.length,7)
  const last=p.life.tips.find(t=>t.id==='all')
  assert.equal(last.seenAt,null)
  grow(g,4)
  assert.equal(last.count,1)
  const restored=api.loadGarden(g,'test')
  api.undoBasilCut(restored.plants[0].plant)
  api.validateGarden(restored,'test')
  assert.ok(restored.plants[0].plant.life.tips.find(t=>t.id==='all').seenAt)
  grow(g,176)
  assert.ok(last.seenAt)
  api.validateGarden(g,'test')
})
test('Dauerblüte bleibt begrenzt und schützt ungesehene Blüten auch bei vollen Ranken',()=>{
  const g=planted('kapuzinerkresse')
  const k=g.plants[0].plant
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
  assert.ok(api.growingFlowers(k,g.plants[0].age).some(f=>['bud','open','fading'].includes(f.phase)))
  api.validateGarden(g,'test')
})

test('Verblühen, Samenreife und Schnitt',()=>{
  const g=planted('kapuzinerkresse')
  const k=g.plants[0].plant
  api.advanceClock(g,g.lastSeen)
  g.bioTime=g.plants[0].age=300*hour
  assert.equal(k.vines.length,2)
  assert.equal(api.growingLeaves(k,g.plants[0].age).length,9)
  const phases=()=>api.growingFlowers(k,g.plants[0].age)
  assert.equal(phases().length,4)
  assert.ok(phases().every(f=>f.phase==='open'))
  assert.equal(api.observeFlowers(k,g.plants[0].age),true)
  for(const [h,phase] of [[47,'open'],[48,'fading'],[60,'fruit'],[108,'ripening'],[156,'ripe'],[999,'ripe']]){
    g.bioTime=g.plants[0].age=(300+h)*hour
    assert.equal(api.observeFlowers(k,g.plants[0].age),false)
    assert.ok(phases().every(f=>f.phase===phase))
  }
  k.cuts.push({id:'bluete-0',after:0,at:g.plants[0].age})
  assert.equal(phases().length,3)
  api.validateGarden(g,'test')
  k.cuts.push({id:'bluete-0',after:0,at:g.plants[0].age})
  assert.throws(()=>api.validateGarden(g,'test'))
})

test('Unregelmässige 1000×-Schritte, Neustart und zurückgestellte Uhr',()=>{
  const g=planted('kapuzinerkresse')
  const once=structuredClone(g)
  api.advanceClock(once,g.lastSeen+43200,1000)
  for(const ms of [1327,7001,8932,15940,10000])api.advanceClock(g,g.lastSeen+ms,1000)
  assert.deepEqual(structuredClone(g),once)
  api.advanceClock(g,g.lastSeen-hour)
  assert.deepEqual(structuredClone(g),once)
  assert.deepEqual(structuredClone(api.loadGarden(g,'test')),once)
})

test('Natürliches Wachstum, Verzweigungen und wiederholter Stielschnitt bleiben umkehrbar',()=>{
  const g=planted()
  const p=g.plants[0].plant
  const start=structuredClone(p)
  api.advanceClock(g,g.lastSeen+72000,100)
  assert.equal(api.shootForm(p.axes[0],g.bioTime).progress,1)
  assert.equal(api.shootForm(p.axes[1],g.bioTime).progress,.5)
  api.pinchTip(basil(g),'a')
  api.pinchTip(basil(g),'a')
  assert.equal(p.axes.length,5)
  api.advanceClock(g,g.lastSeen+7200000)
  api.pinchTip(basil(g),'al')
  const node={id:'a',x:366,y:300}
  api.cutStem(basil(g),node)
  api.pinchTip(basil(g),'a1L')
  api.cutStem(basil(g),node)
  const copy=api.loadGarden(JSON.parse(JSON.stringify(g)),'test')
  const visible=api.visibleBasil(copy.plants[0].plant)
  assert.deepEqual(Array.from(visible.shoots,s=>s.id),['b','c','a2L','a2R'])
  assert.ok(visible.hidden.has('crown-l'))
  for(let i=0;i<5;i++){
    api.undoBasilCut(copy.plants[0].plant)
    api.validateGarden(copy,'test')
  }
  assert.deepEqual(structuredClone(copy.plants[0].plant),start)
  p.axes.pop()
  assert.throws(()=>api.validateGarden(g,'test'))
})
