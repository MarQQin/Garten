import assert from 'node:assert/strict'
import {test} from 'node:test'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {launch,serve,until} from './browser.mjs'

const api={meadow:{}}
runInNewContext(readFileSync(new URL('../beet.js',import.meta.url),'utf8'),api)
runInNewContext(readFileSync(new URL('../mauswege.js',import.meta.url),'utf8'),api)
const places={A:{x:62,y:410},B:{x:97,y:430},D:{x:96,y:515},E:{x:69,y:555}}
const empty={roots:[],leaves:[]}
test('Futter · Umweg, Aufnahme an der Schnauze und gedeckter Fressplatz',()=>{
  const roots=[{x:280,y:410},{x:480,y:410},{x:650,y:410}]
  const leaves=[{id:'farn',left:235,right:370,top:290,bottom:418,rootY:410}]
  for(const food of [{x:1010,y:410},{x:90,y:430},{x:450,y:220},{x:560,y:600}]){
    const trip=api.voleFoodTrip(places,food,{roots,leaves},()=>.5)
    assert.ok(trip.pick<trip.eatAt&&trip.eatAt+7900<trip.duration)
    const {point,angle}=api.voleWalkFrame(trip,trip.pick)
    assert.ok(Math.abs(point.x+20.65*Math.cos(angle)-food.x)<.01)
    assert.equal(point.y,food.y+1)
    const seat=api.voleWalkFrame(trip,trip.eatAt)
    if(food.x===1010)assert.equal(api.voleShelter(seat.point,leaves).cover,'farn')
    assert.deepEqual(api.voleWalkFrame(trip,trip.eatAt+7600).point,seat.point)
    for(let t=0;t<trip.duration;t+=30){
      const {point:p}=api.voleWalkFrame(trip,t)
      assert.ok(roots.every(r=>Math.hypot(r.x-p.x,1.3*(r.y-p.y))>14))
    }
  }
})

test('Chrome · Futter ablegen, versetzen, aufheben und fressen ohne Gartenänderung',async t=>{
  const c=await launch(t),js=c.evaluate
  await c.visit(await serve(t,{channel:'dev',handle(req,res){res.writeHead(404).end()}}),true)
  const tap=async(x,y)=>{await c.touch('Start',x,y);await c.touch('End')}
  const state=()=>js('[garden.revision,garden.plants.length,previous,localState.saved,localState.pending]')
  const before=await state()
  await js("$('volePreview').open=false")
  await tap(408,747)
  await tap(500,410)
  const pos=()=>js("['e','f'].map(k=>Math.round($('voleFood').transform.baseVal.getItem(0).matrix[k]))")
  assert.deepEqual(await pos(),[500,410])
  const original=await pos()
  await c.touch('Start',500,410)
  await c.touch('Move',620,440)
  await c.touch('Cancel')
  assert.deepEqual(await pos(),original)
  await c.touch('Start',500,410)
  await c.touch('Move',620,440)
  await c.touch('End')
  assert.deepEqual(await pos(),[620,392])
  await c.mouse('Pressed',620,392)
  await c.mouse('Moved',600,50)
  await c.mouse('Released',600,50)
  assert.deepEqual(await pos(),[620,392])
  await js(`const foodPlan=voleFoodTrip
    voleFoodTrip=(...args)=>window.trip=foodPlan(...args)
    window.nextTrip=()=>{
      window.trip=null
      for(let i=0;i<30&&!trip;i++)$('voleRestart').click()
      $('voleTime').value=trip.pick-180;$('voleTime').oninput()
    }
    nextTrip()`)
  await c.mouse('Pressed',620,392)
  await c.mouse('Moved',710,430)
  await c.mouse('Released',710,430)
  assert.deepEqual(await pos(),[710,430])
  await js("$('volePlay').click()")
  await until(()=>js("$('voleTime').valueAsNumber>trip.pick+100"),'Alte Position erreicht')
  assert.deepEqual(await pos(),[710,430])
  assert.equal(await js("!!$('carriedKernel')"),false)
  await js("nextTrip();$('volePlay').click()")
  await until(()=>js("!!document.querySelector('[data-seed-at=mouth] #carriedKernel')"),'Kern aufgenommen')
  assert.equal(await js("!!$('voleFood')"),false)
  await js("$('voleTime').value=trip.eatAt+1500;$('voleTime').oninput();drawGarden()")
  assert.equal(await js("document.querySelectorAll('[data-seed-at=paws] #carriedKernel').length"),1)
  await js("$('voleTime').value=trip.eatAt+7800;$('voleTime').oninput()")
  assert.equal(await js("!!$('carriedKernel')"),false)
  assert.deepEqual(await state(),before)
})
test('Rötelmaus · Blick entlang der Kurve und kurze Drehung über ±π',()=>{
  const from={x:10,y:10},to={x:10,y:-30}
  for(const u of [0,.3,.5,.8,1]){
    const a=api.voleArc(from,to,15,u-.0001),b=api.voleArc(from,to,15,u+.0001)
    const tangent=Math.atan2(b.y-a.y,b.x-a.x)
    assert.ok(Math.abs(api.voleHeading(from,to,15,u)-tangent)<1e-8)
  }
  assert.equal(api.voleTurn(Math.PI-.1,-Math.PI+.1,.5),Math.PI)
})
test('Rötelmaus · Wartezeiten, Randwege und dichtes Beet',()=>{
  assert.equal(api.voleVisitDelay(true,()=>0),8000)
  assert.equal(api.voleVisitDelay(true,()=>1),15000)
  assert.equal(api.voleVisitDelay(false,()=>0),60000)
  assert.equal(api.voleVisitDelay(false,()=>1),180000)
  const next=(roll,habitat=empty,previous='explore')=>api.planVoleVisit(places,habitat,()=>roll,previous)
  assert.equal(next(.1).kind,'peek')
  assert.equal(next(.25).kind,'trail')
  const plan=next(.9)
  assert.equal(plan.kind,'seed')
  const blocked=next(.9,{roots:[plan.turn],leaves:[]})
  assert.equal(blocked.kind,'seed')
  assert.notDeepEqual(blocked.turn,plan.turn)
  const roots=Array.from({length:15},(_,i)=>({x:92+i%3*42,y:425+Math.floor(i/3)*40}))
  const detour=next(.9,{roots,leaves:[]})
  assert.equal(detour.kind,'seed')
  assert.notDeepEqual(detour.start,plan.start)
  for(const [a,b,arc] of [[detour.start,detour.turn,detour.approach],
      [detour.turn,detour.seat,detour.carry],[detour.seat,places.E,detour.out]]){
    for(let i=0;i<=16;i++){
      const p=api.voleArc(a,b,arc.bend,i/16)
      assert.ok(roots.every(r=>Math.hypot(r.x-p.x,1.3*(r.y-p.y))>13))
    }
  }
  assert.equal(next(.9,{roots:[...roots,{x:85,y:410},{x:84,y:439}],leaves:[]}).kind,'peek')
  const leaf={left:126,right:163,top:460,bottom:480,rootY:498,id:'farn'}
  const sheltered=next(.9,{roots:[{x:160,y:498}],leaves:[leaf]})
  assert.equal(sheltered.cover,'farn')
  assert.ok(sheltered.seat.x>115)
})

test('Erkundung · verschiedene Ziele, Blattdeckung, Wurzelabstand und Rückwege',()=>{
  let state=1234
  const random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296)
  const roots=Array.from({length:15},(_,i)=>({x:180+i%5*166,y:288+Math.floor(i/5)*130}))
  const leaves=roots.map(({x,y},id)=>({id:'blatt'+id,left:x-65,right:x+65,bottom:y-18,top:y-95,rootY:y}))
  const ends=new Set(),ranges=new Set()
  let covered=0
  for(let i=0;i<40;i++){
    const walk=api.planVoleVisit(places,{roots,leaves},random,null,true)
    assert.equal(walk.kind,'explore')
    ends.add(walk.exit)
    ranges.add(Math.round(Math.max(...walk.path.map(l=>l.to.x))/100))
    if(walk.path.some(l=>l.from.id))covered++
    for(const leg of walk.path){
      const mid=api.voleWalkFrame(walk,(leg.start+leg.end)/2)
      assert.ok(roots.every(r=>Math.hypot(mid.point.x-r.x,mid.point.y-r.y)>10))
      const a=api.voleWalkFrame(walk,leg.end)
      assert.ok(Math.hypot(a.point.x-leg.to.x,a.point.y-leg.to.y)<.001)
    }
  }
  assert.equal(ends.size,2)
  assert.ok(ranges.size>=4)
  assert.ok(covered>=30)
})

test('Chrome · Erkundung weit im Beet, neuer Weg und Flucht',async t=>{
  const chrome=await launch(t)
  const js=chrome.evaluate
  await chrome.visit(await serve(t,{channel:'dev',handle(req,res){res.writeHead(404).end()}}),true)
  await js(`{
    const plan=planVoleVisit
    let state=1234
    const rng=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296)
    planVoleVisit=(places,habitat,random,previous,force)=>window.walk=plan(places,habitat,rng,previous,force)
    for(const x of [270,510,750])for(const y of [330,510])plantAt(garden,{x,y},'walderdbeere')
    drawGarden()
    $('voleScene').value='explore'
    $('voleScene').onchange()
    $('volePoints').click()
  }`)
  const first=await js("walk.path.map(l=>l.to)")
  await js("$('voleRestart').click()")
  assert.notDeepEqual(await js("walk.path.map(l=>l.to)"),first)
  const [x,y]=await js(`(()=>{
    const leg=walk.path.reduce((a,b)=>a.to.x>b.to.x?a:b)
    $('voleTime').value=Math.round(leg.end+50)
    $('voleTime').oninput()
    $('volePreview').open=false
    return [leg.to.x,leg.to.y]
  })()`)
  assert.ok(x>300)
  assert.ok(await js("!!$('vole')&&!$('voleGrain')&&!!document.querySelector('.walk')"))
  await chrome.mouse('Pressed',1040,740)
  await chrome.mouse('Released',1040,740)
  await chrome.mouse('Pressed',x,y)
  await chrome.mouse('Released',x,y)
  await js("$('volePlay').click()")
  await until(()=>js("$('voleAction').textContent==='Flucht'"),'Flucht')
  await until(()=>js("!$('vole')&&$('voleAction').textContent==='In Deckung'"),'Rückweg',300)
  assert.equal(await js("garden.revision"),1)
})

test('Chrome · freier Besuch im normalen Garten, ohne Menü oder Speicherung',async t=>{
  const chrome=await launch(t)
  const js=chrome.evaluate
  await chrome.visit(await serve(t,{channel:'dev',handle(req,res){res.writeHead(404).end()}}))
  assert.equal(await js("!!vole&&!$('volePreview')&&!$('vole')"),true)
  await js("window.dispatchEvent(new Event('pagehide'));window.dispatchEvent(new Event('pageshow'))")
  await until(()=>js("!!$('vole')"),'erster selbständiger Besuch',460)
  assert.ok(await js("performance.now()>7900"))
  await js("window.dispatchEvent(new Event('pagehide'))")
  const before=await js("$('vole').innerHTML")
  await js("new Promise(resolve=>setTimeout(resolve,180))")
  assert.equal(await js("$('vole').innerHTML"),before)
  await js("window.dispatchEvent(new Event('pageshow'))")
  // Nur im isolierten Profil den nächsten Weckzeitpunkt erfassen. Die erste
  // Begegnung läuft in Echtzeit, die zweite soll keine drei Minuten kosten.
  await js(`{
    const later=window.setTimeout
    window.wakeups=[]
    window.setTimeout=(fn,ms,...args)=>{
      const timer=later(fn,ms,...args)
      if(ms>=59000&&ms<=180000)wakeups.push({fn,ms,timer})
      return timer
    }
    void 0
  }`)
  await until(()=>js("!$('vole')&&!$('voleGrain')"),'Ausgang',1250)
  await until(()=>js('wakeups.length===1'),'Nächste Pause')
  assert.ok(await js('wakeups[0].ms>=60000'))
  await js('moveCamera({x:0,y:0},{x:0,y:520},1)')
  await js('new Promise(resolve=>setTimeout(resolve,140))')
  await js('moveCamera({x:0,y:0},{x:0,y:0},1)')
  assert.ok(await js('wakeups.length===2&&wakeups[0].ms-wakeups[1].ms<1000'))
  await js(`window.dispatchEvent(new Event('pagehide'));window.dispatchEvent(new Event('pageshow'))`)
  assert.ok(await js('wakeups.length===3&&Math.abs(wakeups[2].ms-wakeups[1].ms)<250'))
  await js('clearTimeout(wakeups[2].timer);wakeups[2].fn()')
  await until(()=>js("!!$('vole')"),'Erneuter Besuch')
  assert.deepEqual(await js('[garden.revision,localState.saved,localState.sync,previous]'),[0,null,null,null])
})

test('Chrome · gewachsener Farn, Deckung und Rückschnitt zwischen 15 Pflanzen',async t=>{
  const chrome=await launch(t)
  const js=chrome.evaluate
  await chrome.visit(await serve(t,{channel:'dev',handle(req,res){res.writeHead(404).end()}}),true)
  await js(`{
    const fern=plantAt(garden,{x:150,y:501},'farn')
    for(let i=0;i<14;i++)plantAt(garden,{x:310+140*(i%5),y:270+130*Math.floor(i/5)},'walderdbeere')
    drawGarden()
    window.habitat=()=>voleHabitat(garden.plants,views,$('world'))
    window.fronds=()=>habitat().leaves.filter(leaf=>leaf.id===entryAt(0).id).length
    void 0
  }`)
  assert.equal(await js("views.size"),15)
  assert.equal(await js('fronds()'),0)
  await js(`{
    const fern=entryAt(0)
    moisten(fern)
    garden.bioTime=fern.age=150*hour
    drawGarden()
    const plan=planVoleVisit
    planVoleVisit=(places,habitat)=>plan(places,habitat,()=>.85,'explore')
    $('voleScene').value='auto'
    $('voleScene').onchange()
    $('voleNear').click()
    $('voleTime').value=11500
    $('voleTime').oninput()
  }`)
  assert.equal(await js("$('voleAction').textContent"),'Knabbern')
  assert.ok(await js("fronds()>0"))
  const covered=()=>js(`(()=>{
    const p=$('voleFeet').transform.baseVal.getItem(0).matrix
    return voleShelter({x:p.e,y:p.f},habitat().leaves).cover===entryAt(0).id
  })()`)
  assert.ok(await covered())
  await js("$('voleWide').click();drawGarden()")
  assert.ok(await covered())
  await js(`{
    const fern=entryAt(0)
    for(const s of fern.plant.stems)s.cutAt=fern.age
    drawGarden()
    $('volePlay').click()
  }`)
  assert.equal(await js("fronds()"),0)
  await until(()=>js("$('voleAction').textContent==='Flucht'"),'Rückzug nach Verlust der Deckung')
  await until(()=>js("!$('vole')&&$('voleAction').textContent==='In Deckung'"),'Fressplatz verlassen')
  await js("$('voleRestart').click()")
  assert.ok(await js("$('voleTime').valueAsNumber<1000"))
  assert.equal(await js('garden.revision'),0)
})
