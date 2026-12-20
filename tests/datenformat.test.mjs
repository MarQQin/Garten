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

test('Schema 5 übernimmt verzweigte Triebe unverändert und weist unbekannte Zweige ab',()=>{
  const oldGarden=api.createGarden('test',true)
  api.cutStem(oldGarden,{id:'a',x:366,y:300})
  api.advanceClock(oldGarden,oldGarden.lastSeen+3*3600000)
  api.pinchTip(oldGarden,'a1L')
  oldGarden.schemaVersion=5
  const before=structuredClone(oldGarden)
  const next=api.loadGarden(oldGarden,'test',true)
  assert.deepEqual(structuredClone(oldGarden),before)
  assert.deepEqual(structuredClone(next),{...before,schemaVersion:6})
  next.plants[0].cuts.push('branch:missing')
  assert.throws(()=>api.validateGarden(next,'test'))
})

test('Schema 4 behält Kresse und Schnitte, neue Achsen beginnen beim Update',()=>{
  const g=api.loadGarden(old(),'dev',true)
  api.sow(g,659,518)
  g.schemaVersion=4
  delete g.plants[0].axes
  g.lastSeen-=8*3600000
  const before=structuredClone(g)
  const next=api.loadGarden(g,'dev',false)
  api.resumeGarden(next,4)
  assert.deepEqual(structuredClone(g),before)
  assert.deepEqual(structuredClone(next.plants[1]),before.plants[1])
  assert.deepEqual(structuredClone(next.plants[0].shoots),before.plants[0].shoots)
  assert.equal(next.plants[0].axes[0].born,next.bioTime)
  assert.ok(next.bioTime>=8*3600000)
})

test('Natürliches Wachstum, Verzweigungen und wiederholter Stielschnitt bleiben umkehrbar',()=>{
  const g=api.createGarden('test',true)
  const p=g.plants[0]
  const start=structuredClone(p)
  api.advanceClock(g,g.lastSeen+72000,100)
  assert.equal(api.shootForm(p.axes[0],g.bioTime).progress,1)
  assert.equal(api.shootForm(p.axes[1],g.bioTime).progress,.5)
  api.pinchTip(g,'a')
  api.pinchTip(g,'a')
  assert.equal(p.axes.length,5)
  api.advanceClock(g,g.lastSeen+7200000)
  api.pinchTip(g,'al')
  const node={id:'a',x:366,y:300}
  api.cutStem(g,node)
  api.pinchTip(g,'a1L')
  api.cutStem(g,node)
  const copy=api.loadGarden(JSON.parse(JSON.stringify(g)),'test',true)
  const visible=api.visibleBasil(copy.plants[0])
  assert.deepEqual(Array.from(visible.shoots,s=>s.id),['b','c','a2L','a2R'])
  assert.ok(visible.hidden.has('crown-l'))
  for(let i=0;i<5;i++){
    api.undoBasilCut(copy.plants[0])
    api.validateGarden(copy,'test')
  }
  assert.deepEqual(structuredClone(copy.plants[0]),start)
  p.axes.pop()
  assert.throws(()=>api.validateGarden(g,'test'))
})

test('Schema 1 bleibt unverändert und liefert ein dauerhaftes Blattpaar', () => {
  const source=old()
  const before=structuredClone(source)
  const garden=api.loadGarden(source,'dev',false)
  assert.deepEqual(source,before)
  assert.equal(garden.schemaVersion,6)
  assert.equal(garden.plants[0].shoots[0].source,'upper-l')
  const json=JSON.stringify(garden)
  assert.equal(JSON.stringify(api.loadGarden(JSON.parse(json),'dev',true)),json)
})

test('Schema 2 übernimmt IDs, Zeit und vorhandene Triebformen unverändert', () => {
  const state=old()
  Object.assign(state,{instance:'test',gardenId:'known',schemaVersion:2,bioTime:500,lastSeen:Date.now(),lastShoot:0})
  state.plants[0].shoots=[api.newShoot(state,{id:'upper-l',x:360,y:204,side:-1})]
  const garden=api.loadGarden(state,'test',true)
  assert.equal(garden.gardenId,'known')
  assert.equal(garden.bioTime,500)
  assert.equal(garden.plants[0].leaves.length,20)
  assert.equal(JSON.stringify(garden.plants[0].shoots),JSON.stringify(state.plants[0].shoots))
  api.stamp(garden)
  assert.equal(garden.revision,5)
})

test('Wachstum, weiterer Schnitt und Export überstehen eine zurückgestellte Uhr', () => {
  const garden=api.loadGarden(old(),'dev',true)
  const plant=garden.plants[0]
  const now=garden.lastSeen
  api.advanceClock(garden,now+86400000)
  api.advanceClock(garden,now)
  assert.equal(garden.bioTime,12*3600000)
  const source=api.shootForm(plant.shoots[0],garden.bioTime).pair[1]
  plant.cuts.push(source.id)
  plant.shoots.push(api.newShoot(garden,source))
  const restored=api.loadGarden(JSON.parse(JSON.stringify(garden)),'dev',false)
  assert.equal(restored.plants[0].shoots[1].parent,plant.shoots[0].id)
  assert.equal(restored.settings.sound,true)
})

test('Fremde, neuere und beschädigte Daten werden abgewiesen', () => {
  const garden=api.loadGarden(old(),'dev',true)
  assert.throws(()=>api.loadGarden(garden,'prod',true))
  for(const modify of [
    s=>s.schemaVersion++, s=>s.pots[0].moisture[3]=2, s=>s.revision=-2,
    s=>s.plants[0].shoots[0].parent='falsch', s=>s.plants[0].leaves[1].color='url(test)',
    s=>s.plants[0].shoots[0].pair.pop(), s=>s.settings.extra=true,
    s=>s.plants[0].leaves[1].id=s.plants[0].leaves[0].id
  ]) {
    const copy=structuredClone(garden)
    modify(copy)
    assert.throws(()=>api.loadGarden(copy,'dev',false))
  }
})

test('Aussaat, Abwesenheit, Giessen und erneutes Laden lassen beide Töpfe unabhängig',()=>{
  const g=api.createGarden('test',true)
  api.sow(g,659,518)
  api.sow(g,680,520)
  const plant=g.plants[1]
  assert.equal(g.plants.length,2)
  const form=structuredClone(plant.leaves)
  api.waterPot(g,1,8,.4)
  api.advanceClock(g,g.lastSeen+900000)
  assert.equal(api.seedStage(plant,g.bioTime),'seed')
  plant.coveredAt=g.bioTime
  api.waterPot(g,0,6,.7)
  assert.equal(api.seedStage(plant,g.bioTime),'covered')
  assert.equal(api.waterPot(g,1,8,.3),true)
  const start=plant.wateredAt
  api.advanceClock(g,g.lastSeen+8*60000-1)
  assert.equal(api.growingLeaves(plant,g.bioTime).length,0)
  api.waterPot(g,1,8,.5)
  assert.equal(plant.wateredAt,start)
  api.advanceClock(g,g.lastSeen+1)
  assert.equal(api.growingLeaves(plant,g.bioTime).length,1)
  api.advanceClock(g,g.lastSeen-60000)
  const restored=api.loadGarden(JSON.parse(JSON.stringify(g)),'test',true)
  assert.equal(restored.bioTime,start+8*60000)
  assert.equal(restored.pots[0].moisture[6],.7)
  assert.equal(restored.pots[0].moisture[8],0)
  assert.equal(restored.pots[1].moisture[8],1)
  assert.deepEqual(structuredClone(restored.plants[1].leaves),form)
  api.advanceClock(restored,restored.lastSeen+86400000)
  assert.equal(api.growingLeaves(restored.plants[1],restored.bioTime).filter(l=>l.progress===1).length,5)
})

test('Ungültige Zuordnungen und unplausible Aussaatzeiten werden abgewiesen',()=>{
  const garden=api.createGarden('test',true)
  api.sow(garden,659,518)
  for(const change of [
    s=>s.pots[1].moisture.pop(),s=>s.pots[1].id=s.pots[0].id,
    s=>s.plants[1].potId=s.pots[0].id,s=>s.plants[1].id='b1',
    s=>s.plants[1].wateredAt=0,s=>s.plants[1].coveredAt=s.bioTime+1,
    s=>s.plants[1].leaves[1].color='url(test)',s=>s.plants[1].leaves[2].dx=NaN
  ]){
    const copy=structuredClone(garden)
    change(copy)
    assert.throws(()=>api.loadGarden(copy,'test',true))
  }
})
