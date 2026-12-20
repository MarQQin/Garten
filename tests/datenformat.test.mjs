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

test('Schema 1 bleibt unverändert und liefert ein dauerhaftes Blattpaar', () => {
  const source=old()
  const before=structuredClone(source)
  const garden=api.loadGarden(source,'dev',false)
  assert.deepEqual(source,before)
  assert.equal(garden.schemaVersion,3)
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
    s=>s.schemaVersion++, s=>s.moisture[3]=2, s=>s.revision=-2,
    s=>s.plants[0].shoots[0].parent='falsch', s=>s.plants[0].leaves[1].color='url(test)',
    s=>s.plants[0].shoots[0].pair.pop(), s=>s.settings.extra=true,
    s=>s.plants[0].leaves[1].id=s.plants[0].leaves[0].id
  ]) {
    const copy=structuredClone(garden)
    modify(copy)
    assert.throws(()=>api.loadGarden(copy,'dev',false))
  }
})
