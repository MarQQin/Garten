import assert from 'node:assert/strict'
import {test} from 'node:test'
import {runInNewContext} from 'node:vm'
import {readFileSync} from 'node:fs'

const api={version:'2.0.0',crypto,structuredClone}
for(const file of ['austrieb.js','datenformat.js','winde.js','wiese.js','beet.js']){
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
    s=>s.schemaVersion++,s=>s.schemaVersion=11
  ]){
    const bad=structuredClone(g)
    damage(bad)
    assert.throws(()=>api.loadGarden(bad,'test'))
  }
})

test('15 Pflanzen wachsen getrennt, tägliches Giessen, Erholung und Stand nach Neustart',()=>{
  let g=api.createGarden('dev',true)
  for(let i=0;i<15;i++){
    const {plant}=api.plantAt(g,{x:200+200*(i%5),y:288+157*Math.floor(i/5)},kinds[i%3])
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

test('Halber Mindestabstand bei Vorschau, Pflanzung und Laden aller zehn Arten',()=>{
  const species=[...kinds,'winde',...additions]
  for(const [i,r] of [78,85,70,78,94,72,86,90,76,69].entries()){
    const g=api.createGarden('test',true)
    api.plantAt(g,{x:400,y:400},species[i])
    const limit=r*.7
    for(const delta of [-.1,.1]){
      const p={x:400+limit+delta,y:400}
      assert.equal(api.roomFor(g,p,species[i]),delta>0)
      assert.equal(!!api.plantAt(g,p,species[i]),delta>0)
    }
    assert.equal(api.loadGarden(g,'test').plants.length,2)
  }
})

test('Freie Positionen, Rand und Abstand',()=>{
  const free=api.createGarden('test',true)
  assert.ok(api.plantAt(free,{x:451.75,y:347.5},kinds[1]))
  assert.equal(api.plantAt(free,{x:502,y:329},kinds[0]),undefined)
  assert.equal(api.plantAt(free,{x:27,y:450},kinds[2]),undefined)
  const loaded=api.loadGarden(free,'test')
  assert.equal(loaded.plants[0].x,451.75)
  assert.equal(loaded.plants[0].y,347.5)
})

function plantedVine(){
  const g=api.createGarden('dev',true)
  g.lastSeen=g.calendar=new Date(2026,5,1,2).getTime()
  const e=api.plantAt(g,{x:440,y:450},'winde')
  e.plant.coveredAt=e.plant.wateredAt=0
  return g
}

function hoursLater(g,h){
  while(h>0){
    const step=Math.min(12,h)
    g.beds[0].moisture.fill(.8)
    api.advanceClock(g,g.lastSeen+step*hour)
    h-=step
  }
  api.validateGarden(g,'dev')
}

test('Winde keimt, schliesst ihre Blüten abends und blüht am Folgetag erneut',()=>{
  const g=plantedVine(),e=g.plants[0],p=e.plant
  hoursLater(g,.05)
  assert.equal(api.seedStage(p,e.age),'watered')
  hoursLater(g,.2)
  assert.equal(api.seedStage(p,e.age),'sprout')
  hoursLater(g,30.75)
  assert.equal(p.blooms.length,2)
  assert.equal(api.vinePhase(p.blooms[0],g.calendar),'open')
  api.seeVine(p,g.calendar)
  hoursLater(g,8)
  assert.equal(api.vinePhase(p.blooms[0],g.calendar),'closing')
  hoursLater(g,3)
  assert.equal(api.vinePhase(p.blooms[0],g.calendar),'spent')
  const spent=p.blooms[0]
  api.trimVine(e,{flower:spent})
  assert.equal(p.blooms.length,1)
  const saved=api.loadGarden(g,'dev')
  hoursLater(saved,9)
  const q=saved.plants[0].plant
  assert.equal(q.color,p.color)
  assert.ok(q.blooms.some(f=>api.vinePhase(f,saved.calendar)==='bud'))
  assert.ok(!q.blooms.some(f=>f.day===spent.day&&f.site===spent.site))
  hoursLater(saved,5)
  assert.ok(q.blooms.some(f=>api.vinePhase(f,saved.calendar)==='open'))
  for(let i=0;i<14;i++){
    hoursLater(saved,24)
    assert.ok(q.blooms.length<=6)
    assert.equal(q.blooms.filter(f=>api.vinePhase(f,saved.calendar)==='open').length,3)
  }
})

test('Rückschnitt behält untere Knoten und treibt genau einmal weiter',()=>{
  const g=plantedVine(),e=g.plants[0],p=e.plant
  hoursLater(g,80)
  assert.equal(api.vineLength(p,e.age),9)
  api.trimVine(e,{keep:3})
  assert.equal(api.vineLength(p,e.age),3)
  assert.ok(p.blooms.every(f=>f.site<3))
  hoursLater(g,2)
  assert.equal(api.vineLength(p,e.age),3)
  hoursLater(g,6)
  assert.equal(api.vineLength(p,e.age),4)
  hoursLater(g,42)
  assert.equal(api.vineLength(p,e.age),9)
  assert.equal(p.nodes.length,9)
  assert.throws(()=>api.loadGarden({...g,calendar:-1},'dev'))
  p.color='invalid'
  assert.throws(()=>api.loadGarden(g,'dev'))
})

test('Alte und neuere Formate bleiben unverändert und werden abgelehnt',()=>{
  const g=api.createGarden('test',true)
  api.plantAt(g,{x:600,y:440},'walderdbeere')
  for(const schemaVersion of [1,11,12,13,14,16]){
    const raw={...g,schemaVersion}
    const before=structuredClone(raw)
    assert.throws(()=>api.loadGarden(raw,'test'),/Datenformat/)
    assert.deepEqual(structuredClone(raw),before)
  }
})

test('Bereits feuchte, unbedeckte Samen keimen nach dem Laden ohne zweiten Guss',()=>{
  const raw=api.createGarden('dev',true)
  api.plantAt(raw,{x:300,y:440},'kapuzinerkresse')
  api.plantAt(raw,{x:600,y:440},'winde')
  api.plantAt(raw,{x:900,y:440},'winde')
  raw.beds[0].moisture[8]=.408
  raw.beds[1].moisture[8]=.283
  const g=api.loadGarden(raw,'dev')
  const stage=()=>Array.from(g.plants,e=>api.seedStage(e.plant,e.age))
  const before=api.growthMilestone(g)
  api.advanceClock(g,g.lastSeen)
  assert.notEqual(api.growthMilestone(g),before)
  assert.deepEqual(stage(),['watered','watered','seed'])
  api.advanceClock(g,g.lastSeen+160000)
  assert.deepEqual(stage(),['sprout','watered','seed'])
  api.advanceClock(g,g.lastSeen+40000)
  assert.deepEqual(stage(),['sprout','sprout','seed'])
  assert.equal(raw.plants[0].plant.coveredAt,null)
  assert.equal(g.plants[1].plant.wateredAt,0)
  api.validateGarden(g,'dev')
})

test('Erdbeerschnitt übersteht Neustart, Blatt und Ausläufer wachsen einzeln nach',()=>{
  const old=api.createGarden('dev',true)
  const e=api.plantAt(old,{x:500,y:385},'walderdbeere')
  old.bioTime=e.age=72*hour
  const g=api.loadGarden(old,'dev')
  const p=g.plants[0].plant
  p.pruned={'blatt-0':e.age,auslaeufer:e.age}
  const copy=api.loadGarden(g,'dev').plants[0].plant
  assert.equal(api.berryReach(copy,'blatt-0',e.age+6*hour),0)
  assert.equal(api.berryReach(copy,'blatt-1',e.age),1)
  assert.equal(api.berryReach(copy,'blatt-0',e.age+18*hour),.5)
  assert.equal(api.berryReach(copy,'auslaeufer',e.age+30*hour),.5)
  assert.equal(api.berryReach(copy,'auslaeufer',e.age+48*hour),1)
  p.pruned['blatt-6']=0
  assert.throws(()=>api.loadGarden(g,'dev'))
})

const additions=['sonnenblume','klatschmohn','mimose','farn','schafgarbe','feldthymian']
test('Neue Saat reift schneller, gespeicherte Pflanzen behalten ihren Zeitplan',()=>{
  const timing=[
    ['kapuzinerkresse',8],['winde',10],['sonnenblume',14,30,96],['klatschmohn',9,17,52],
    ['mimose',12,19,61],['farn',20,9,40],['schafgarbe',10,21,65],['feldthymian',12,15,48]
  ]
  for(const [species,minutes,grow,previousGrow] of timing){
    const g=api.createGarden('test',true)
    const e=api.plantAt(g,{x:550,y:400},species)
    const p=e.plant
    p.coveredAt=p.wateredAt=0
    assert.equal(p.germination,minutes*20000,species)
    assert.equal(api.seedStage(p,p.germination-1),'watered',species)
    assert.equal(api.seedStage(p,p.germination),'sprout',species)
    if(grow){
      const stem=p.stems[0],matureAt=p.germination+grow*hour
      const fern=species==='farn'
      assert.equal(api.meadowStage(p,stem,matureAt-1).phase,fern?'green':'bud',species)
      assert.equal(api.meadowStage(p,stem,matureAt).size,1,species)
      assert.equal(api.meadowStage(p,stem,matureAt).phase,fern?'green':'open',species)
      if(species==='klatschmohn')assert.equal(api.meadowStage(p,stem,12*hour).phase,'bud')
      p.stems.forEach((s,i)=>{s.delay=Math.round(i*previousGrow*hour*.13)})
      g.bioTime=e.age=minutes*60000+previousGrow*hour
      if(!fern)stem.seenAt=e.age
    }
    p.germination=minutes*60000
    const loaded=api.loadGarden(g,'test').plants[0].plant
    assert.equal(loaded.germination,minutes*60000,species)
    if(grow){
      assert.ok(api.meadowStage(loaded,loaded.stems[0],e.age-1).size<1,species)
      assert.equal(api.meadowStage(loaded,loaded.stems[0],e.age).size,1,species)
    }
  }
})
for(const species of additions)test(species+' keimt, wächst, übersteht Schnitt und Neustart',()=>{
  const g=api.createGarden('test',true)
  const e=api.plantAt(g,{x:550,y:400},species)
  const p=e.plant,s=p.stems[0]
  const phase=()=>api.meadowStage(p,s,e.age).phase
  api.advanceClock(g,g.lastSeen+hour)
  assert.equal(phase(),'rest')
  function grow(hours){
    for(let n=0;n<hours;n+=12){
      g.beds[0].moisture.fill(.8)
      api.advanceClock(g,g.lastSeen+Math.min(12,hours-n)*hour)
    }
  }
  grow(3)
  assert.equal(phase(),'green')
  grow(360)
  const fern=species==='farn'
  assert.equal(phase(),fern?'green':'open')
  assert.equal(api.seeMeadow(e),!fern)
  assert.equal(api.seeMeadow(e),false)
  assert.deepEqual(structuredClone(api.loadGarden(g,'test')),structuredClone(g))
  if(['sonnenblume','klatschmohn'].includes(species)){
    grow(125)
    assert.equal(phase(),'seedhead')
  }else if(!fern){
    const life={mimose:64,schafgarbe:125,feldthymian:100}[species]
    grow(life)
    assert.equal(phase(),'spent')
    grow(36)
    assert.equal(phase(),'open')
  }
  s.cutAt=e.age
  s.seenAt=null
  assert.equal(phase(),'rest')
  assert.deepEqual(structuredClone(api.loadGarden(g,'test')),structuredClone(g))
  grow(110)
  assert.equal(phase(),fern?'green':'open')
  for(const bad of [{height:-1},{x:Infinity},{cutAt:e.age+1},{seenAt:0}]){
    const copy=structuredClone(g)
    Object.assign(copy.plants[0].plant.stems[0],bad)
    assert.throws(()=>api.loadGarden(copy,'test'))
  }
})
