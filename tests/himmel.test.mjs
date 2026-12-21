import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {createRequire} from 'node:module'

const Astronomy=createRequire(import.meta.url)('../astronomy.js')
const source=['sterne.js','firmament.js'].map(f=>readFileSync(new URL('../'+f,import.meta.url),'utf8')).join('\n')
const {observe,project}=runInNewContext(source+'\nfirmament',{Astronomy,Date})
const at=iso=>observe(new Date(iso),47.2026,8.44803)

test('Südblick, Sonnenwenden und Nacht in Cham ZG',()=>{
  const summer=at('2026-06-21T11:28Z')
  const winter=at('2026-12-21T11:24Z')
  assert.ok(Math.abs(summer.sun.alt-66.24)<.2)
  assert.ok(Math.abs(winter.sun.alt-19.4)<.2)
  assert.ok(Math.abs(summer.sun.az-180)<2)
  assert.equal(summer.day,1)
  assert.equal(summer.stars.length,0)
  const night=at('2026-12-21T23:00Z')
  assert.equal(night.day,0)
  assert.ok(!night.sun.visible)
  assert.ok(night.stars.filter(Boolean).length>60)
  assert.ok(night.lights.some(p=>p.name==='Jupiter'))
  assert.ok(at('2026-12-21T15:55Z').dusk>.8)
  for(const opening of [0,1]){
    assert.ok(project(at('2026-03-20T08:00Z').sun,opening).x<600)
    assert.ok(project(at('2026-03-20T15:00Z').sun,opening).x>600)
  }
})

test('Mondphase, Ortswechsel und Äquator',()=>{
  assert.ok(at('2024-04-08T18:20Z').moon.fraction<.001)
  assert.ok(at('2024-03-25T07:00Z').moon.fraction>.999)
  const t=new Date('2026-03-20T12:07Z')
  assert.ok(observe(t,0,0).sun.alt>89)
  assert.ok(observe(t,0,180).sun.alt< -89)
  for(const lat of [-90,90]){
    const view=observe(t,lat,45)
    assert.ok(Number.isFinite(view.sun.alt)&&Number.isFinite(view.moon.angle))
  }
})
