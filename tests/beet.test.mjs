import assert from 'node:assert/strict'
import {test} from 'node:test'
import {runInNewContext} from 'node:vm'
import {readFileSync} from 'node:fs'

const api={version:'2.0.0',crypto,structuredClone}
for(const file of ['austrieb.js','datenformat.js','beet.js']){
  runInNewContext(readFileSync(new URL('../'+file,import.meta.url),'utf8'),api)
}
const hour=3600000
const kinds=['basilikum','kapuzinerkresse','walderdbeere']
test('Keine Doppelbelegung, kaputten oder fremden Stand vor Übernahme ablehnen',()=>{
  const g=api.createGarden('test',true)
  assert.equal(g.plants.length,0)
  api.plantAt(g,{x:308.2,y:389.8},kinds[0])
  assert.equal(api.plantAt(g,{x:308.2,y:389.8},kinds[1]),undefined)
  api.plantAt(g,{x:630,y:511},kinds[0])
  assert.notEqual(g.plants[0].id,g.plants[1].id)
  assert.throws(()=>api.loadGarden(g,'dev'))
  for(const damage of [
    s=>s.plants[1].slot=0,s=>s.plants[1].slot=15,s=>s.plants[1].id=s.plants[0].id,
    s=>s.plants[1].plant.axes=[],s=>s.beds[7].reserve=-1,s=>s.beds.pop(),
    s=>s.schemaVersion++,s=>s.schemaVersion--
  ]){
    const bad=structuredClone(g)
    damage(bad)
    assert.throws(()=>api.loadGarden(bad,'test'))
  }
})

test('15 Pflanzen wachsen getrennt, tägliches Giessen, Erholung und Stand nach Neustart',()=>{
  let g=api.createGarden('dev',true)
  for(let i=0;i<15;i++){
    const {plant}=api.plantAt(g,api.formerPosition(i),kinds[i%3])
    if(plant.flowers)plant.coveredAt=plant.wateredAt=0
  }
  for(let day=0;day<8;day++){
    for(const [i,bed] of g.beds.entries())if(i!==0)bed.moisture.fill(.65,4,13)
    for(let step=0;step<2;step++){
      api.advanceClock(g,g.lastSeen+12*hour)
      for(const e of g.plants){
        const local=api.specimen(g,e)
        if(e.plant.life)api.observeBasil(local)
        if(e.plant.flowers)api.observeFlowers(e.plant,e.age)
        if(e.plant.fruit)api.observeBerries(local)
      }
    }
    assert.ok(g.beds.slice(1).every(b=>api.droop(b)===0))
    g=api.loadGarden(JSON.parse(JSON.stringify(g)),'dev')
  }
  assert.equal(api.droop(g.beds[0]),1)
  assert.ok(g.plants[0].age<g.plants[3].age)
  g.beds[0].moisture[8]=.65
  api.advanceClock(g,g.lastSeen+60000)
  assert.equal(api.droop(g.beds[0]),0)
  assert.ok(g.plants[3].plant.life.tips.length>0)
  assert.ok(g.plants[1].plant.flowers.some(f=>f.seenAt!==null))
  assert.ok(g.plants[2].plant.fruit.some(f=>f.round>0))
})

test('Vorschau und Pflanzung erlauben 30 Prozent engere Abstände',()=>{
  for(const [i,r] of [78,85,70].entries()){
    const g=api.createGarden('test',true)
    api.plantAt(g,{x:400,y:400},kinds[i])
    const limit=2*r*.7
    for(const delta of [-.1,.1]){
      const p={x:400+limit+delta,y:400}
      assert.equal(api.roomFor(g,p,kinds[i]),delta>0)
      assert.equal(!!api.plantAt(g,p,kinds[i]),delta>0)
    }
    assert.equal(api.loadGarden(g,'test').plants.length,2)
  }
})

test('Übernahme aller früheren Plätze, freie Positionen, Rand und Abstand',()=>{
  const raw=api.createGarden('dev',true)
  for(let i=0;i<15;i++){
    const e=api.plantAt(raw,api.formerPosition(i),kinds[i%3])
    assert.ok(e)
  }
  raw.schemaVersion=12
  delete raw.wet
  for(const e of raw.plants){delete e.x;delete e.y}
  const before=structuredClone(raw)
  const migrated=api.loadGarden(raw,'dev')
  assert.deepEqual(structuredClone(raw),before)
  assert.equal(migrated.plants.length,15)
  assert.equal(migrated.plants[13].x,815)
  assert.equal(migrated.plants[13].y,602)
  const free=api.createGarden('test',true)
  assert.ok(api.plantAt(free,{x:451.75,y:347.5},kinds[1]))
  assert.equal(api.plantAt(free,{x:502,y:329},kinds[0]),undefined)
  assert.equal(api.plantAt(free,{x:27,y:450},kinds[2]),undefined)
  const loaded=api.loadGarden(free,'test')
  assert.equal(loaded.plants[0].x,451.75)
  assert.equal(loaded.plants[0].y,347.5)
})
