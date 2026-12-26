import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {test} from 'node:test'
import vm from 'node:vm'
import {launch,serve,until} from './browser.mjs'

const context=vm.createContext({})
for(const file of ['leuchtflug.js','leuchtkaefer.js'])vm.runInContext(readFileSync(new URL('../'+file,import.meta.url),'utf8'),context)
const {fireflySeason,fireflyFemales,fireflyDue,planFireflyRoute,createFireflyFlight,fireflyShown}=context
const night=date=>Date.parse(date+'T00:00Z')/86400000

test('Leuchtkäfer · ganzjährig wenige, im Juni und Juli mehr',()=>{
  for(const date of ['2026-12-26','2027-05-16','2027-08-16'])assert.equal(fireflySeason(night(date)),0,date)
  for(const date of ['2027-06-01','2027-07-04','2027-07-31'])assert.equal(fireflySeason(night(date)),1,date)
  for(const date of ['2027-05-24','2027-08-08'])assert.ok(fireflySeason(night(date))>.3&&fireflySeason(night(date))<.7,date)
  const counts=new Set(),places=new Set()
  for(let n=night('2027-01-01');n<night('2028-01-01');n++){
    const share=fireflySeason(n),list=fireflyFemales(n,share)
    assert.equal(JSON.stringify(list),JSON.stringify(fireflyFemales(n,share)))
    assert.equal(new Set(list.map(f=>f.x)).size,list.length,'jeder Platz höchstens einmal')
    if(share===0)assert.equal(list.length,1)
    if(share===1)counts.add(list.length)
    places.add(list[0].x)
  }
  assert.deepEqual([...counts].sort(),[2,3])
  assert.equal(places.size,4)
})

test('Leuchtkäfer · abends nacheinander an, nach Mitternacht nur noch eines',()=>{
  const lit=(alt,az)=>[0,1,2].filter(i=>fireflyDue(i,{alt,az})).length
  assert.deepEqual([lit(20,250),lit(-5,310),lit(-6.5,312),lit(-7,314),lit(-9,320)],[0,0,1,2,3])
  assert.deepEqual([lit(-19,345),lit(-20,355),lit(-20,5),lit(-12,30),lit(-8,40)],[2,1,1,1,0])
})

async function open(t,preview){
  const chrome=await launch(t),writes=[]
  await chrome.visit(await serve(t,{channel:'dev',handle(req,res){
    if(req.method==='PUT')writes.push(req.url)
    res.writeHead(404).end()
  }}),preview)
  const js=chrome.evaluate
  return {js,writes,snapshot:()=>js('JSON.stringify(localState.saved)'),
    press:(key,value)=>js(`document.querySelector('#fireflyPreview [data-key=${key}][value="${value}"]').click()`)}
}
const targets="[...$('fireflyGlow').children].map(g=>g.style.opacity).join()"

test('Leuchtkäfer · Standbilder in drei Lichtstimmungen',async t=>{
  const {js,writes,snapshot,press}=await open(t,'tier=leuchtkaefer')
  const initial=await snapshot()
  const shade=()=>js("Number($('shade').getAttribute('opacity'))")
  const count=kind=>js(`document.querySelectorAll('#glow [data-firefly=${kind}]').length`)
  await press('mode','still')
  // Der Schein liegt über der Abdunklung, der Körper darunter.
  assert.equal(await js("!!($('shade').compareDocumentPosition($('glow'))&4)&&!!($('fireflyGround').compareDocumentPosition($('shade'))&4)"),true)
  const dusk=await shade()
  await press('light','new')
  const dark=await shade()
  await press('light','full')
  const full=await shade()
  assert.ok(dark>dusk&&dusk>full&&full>.5,'Neumond am dunkelsten, Vollmond am hellsten')
  assert.deepEqual([await count('female'),await count('male')],[3,5])
  await press('season','year')
  assert.deepEqual([await count('female'),await count('male')],[1,1])
  assert.equal(await js("$('fireflyGround').getAttribute('visibility')"),'hidden')
  await js("$('fireflyFemale').click()")
  assert.equal(await js("$('fireflyGround').getAttribute('visibility')"),'visible')
  // Der Regler führt aus der festen Vorschauzeit zurück.
  const fixed=await js("$('skyDate').textContent")
  await js("$('skyNow').click()")
  assert.notEqual(await js("$('skyDate').textContent"),fixed)
  assert.equal(await snapshot(),initial)
  assert.deepEqual(writes,[])
})

test('Leuchtkäfer · Weibchen gehen langsam an, bei Störung aus und später wieder an',async t=>{
  const {js,writes,snapshot,press}=await open(t,'tier=leuchtkaefer')
  const initial=await snapshot()
  const now="[...$('fireflyGlow').children].map(g=>Number(getComputedStyle(g).opacity))"
  // Beim Öffnen in der Nacht leuchten sie sofort.
  await press('light','day')
  await until(()=>js(now+'.every(v=>v===0)'),'tagsüber dunkel')
  await press('light','new')
  const early=await js(now)
  assert.ok(Math.max(...early)<.3,'kein Sprung auf volle Helligkeit')
  await until(()=>js(now+'[0]>.98'),'erstes Weibchen leuchtet',250)
  // Ein ferner Guss stört nicht, ein naher löscht nur das nächste Licht.
  await js("animals(a=>a.notice({x:600,y:400},'water'))")
  const before=await js(targets)
  assert.ok(before.startsWith('1'))
  const place=await js("(()=>{const m=$('fireflyGlow').children[0].transform.baseVal.getItem(0).matrix;return {x:m.e,y:m.f}})()")
  await js(`animals(a=>a.notice({x:${place.x}+20,y:${place.y}-20},'water'))`)
  assert.equal(await js(targets),before.replace('1','0'))
  assert.equal(await js("$('fireflySitting').children[0].style.opacity"),'1')
  // Neuzeichnen und ein weiteres Lichtsignal wecken sie nicht vorzeitig.
  await js("drawGarden();$('skyClock').click();$('skyClock').click()")
  assert.equal(await js(targets),before.replace('1','0'))
  await press('rate',10)
  await until(async()=>await js(targets)===before,'Licht kehrt zurück',250)
  await js("animals(a=>a.reset())")
  assert.equal(await js(targets),before)
  await press('light','day')
  assert.ok(!(await js(targets)).includes('1'))
  assert.equal(await snapshot(),initial)
  assert.deepEqual(writes,[])
})

test('Leuchtkäfer · folgt im Garten der eingestellten Himmelszeit, ohne Vorschau',async t=>{
  const {js,writes,snapshot}=await open(t)
  const initial=await snapshot()
  assert.equal(await js("!!$('fireflyPreview')"),false)
  const seen=await js(`(()=>{
    let sun
    window.addEventListener('garden-light',e=>sun=e.detail)
    const seen={day:[],evening:[]}
    for(let m=-1440;m<=1440;m+=20){
      $('skyShift').value=m;$('skyShift').oninput()
      const lit=[...$('fireflyGlow').children].filter(g=>g.style.opacity==='1').length
      if(sun.alt>0)seen.day.push(lit)
      if(sun.az>200&&sun.alt<-9&&sun.az<335)seen.evening.push(lit)
    }
    return seen
  })()`)
  assert.ok(seen.day.length&&seen.day.every(n=>n===0))
  assert.ok(seen.evening.length&&seen.evening.every(n=>n>=1))
  assert.equal(await snapshot(),initial)
  assert.deepEqual(writes,[])
})

function sequence(state){
  return ()=>{
    state=(Math.imul(1664525,state)+1013904223)>>>0
    return state/4294967296
  }
}
// Spielt einen Flug in Bildern von 16 ms und prüft Tempo und Richtung.
function follow(flight,ms,check=()=>{}){
  let last=fireflyShown(flight),course=null
  for(let t=0;t<ms&&!flight.done;t+=16){
    flight.step(16)
    const p=fireflyShown(flight),way=Math.hypot(p.x-last.x,p.y-last.y)
    assert.ok(Number.isFinite(way)&&way<3,'kein Sprung, '+way)
    // Fast im Stand darf er sich drehen.
    if(way<.25)course=null
    else {
      const angle=Math.atan2(p.y-last.y,p.x-last.x)
      if(course!==null)assert.ok(Math.abs(Math.atan2(Math.sin(angle-course),Math.cos(angle-course)))<.35,'kein Knick')
      course=angle
    }
    last=p
    check(p)
  }
}

test('Leuchtkäfer · Männchen fliegen langsam ohne Knick über das Beet und wieder hinaus',()=>{
  for(let n=1;n<=80;n++){
    const random=sequence(n),flight=createFireflyFlight(planFireflyRoute({},random),{phase:n})
    follow(flight,200000,p=>assert.ok(p.y>120&&p.y<625,'zwischen Horizont und Werkzeug, '+p.y))
    assert.ok(flight.done&&(flight.x<-60||flight.x>1240))
  }
})

test('Leuchtkäfer · Ausweichen setzt den Flug fort und führt von der Störung weg',()=>{
  for(let n=1;n<=80;n++){
    const random=sequence(n),flight=createFireflyFlight(planFireflyRoute({},random))
    follow(flight,9000+random()*9000)
    const at={x:flight.x,y:flight.y},angle=random()*7
    const threat={x:at.x+60*Math.cos(angle),y:at.y+60*Math.sin(angle)}
    const before={...fireflyShown(flight)}
    flight.follow(planFireflyRoute({from:flight,away:threat,stops:2},random),{hurry:1})
    flight.step(0)
    const after=fireflyShown(flight)
    assert.ok(Math.hypot(after.x-before.x,after.y-before.y)<.5)
    follow(flight,2500)
    assert.ok(Math.hypot(flight.x-threat.x,flight.y-threat.y)>75,'Abstand wächst')
    follow(flight,200000)
    assert.ok(flight.done)
  }
})

test('Leuchtkäfer · Landung endet langsam genau am Platz',()=>{
  for(let n=1;n<=40;n++){
    const land={x:675,y:653},flight=createFireflyFlight(planFireflyRoute({land,stops:3},sequence(n)))
    flight.landing=true
    follow(flight,200000)
    assert.deepEqual([flight.x,flight.y,flight.h],[land.x,land.y,0])
  }
})

test('Leuchtkäfer · nähere Blätter verdecken das Licht, fernere nicht',async t=>{
  const {js,writes}=await open(t,'tier=leuchtkaefer')
  const covered=await js(`(()=>{
    const result={}
    speciesNames.forEach((species,i)=>{
      garden.plants.length=0
      plantAt(garden,{x:600,y:480},species)
      const e=garden.plants[0]
      e.age=60*hour
      if('coveredAt' in e.plant)e.plant.coveredAt=0
      if('wateredAt' in e.plant)e.plant.wateredAt=0
      drawGarden()
      const count=ground=>{
        let n=0
        for(let x=480;x<=720;x+=8)for(let y=200;y<=480;y+=8)if(fireflyCovered(x,y,ground))n++
        return n
      }
      result[species]={behind:count(440),front:count(500),far:fireflyCovered(200,300,250)}
    })
    return result
  })()`)
  assert.equal(Object.keys(covered).length,12)
  for(const [species,{behind,front,far}] of Object.entries(covered)){
    assert.ok(behind>4,species+' verdeckt '+behind)
    assert.equal(front,0,species)
    assert.equal(far,false,species)
  }
  // Der Zoom ändert nichts an der Verdeckung.
  const [wide,close]=await js(`(()=>{
    const grid=()=>{drawGarden();let s='';for(let x=500;x<=700;x+=10)for(let y=300;y<=480;y+=10)s+=Number(fireflyCovered(x,y,440));return s}
    const wide=grid()
    moveCamera({x:600,y:400},{x:600,y:400},4)
    return [wide,grid()]
  })()`)
  assert.equal(close,wide)
  assert.deepEqual(writes,[])
})

test('Leuchtkäfer · Begegnung, Abdrehen, Tageswechsel und Neuzeichnen',async t=>{
  const {js,writes,snapshot,press}=await open(t,'tier=leuchtkaefer')
  const initial=await snapshot()
  const flying=()=>js("$('fireflyLights').childElementCount")
  const report=()=>js("$('fireflyAction').textContent")
  await press('light','new')
  await js("$('fireflyCall').click()")
  assert.ok(await flying()>=4)
  await press('season','year')
  await js("$('fireflyCall').click()")
  assert.ok(await flying()<=2)
  assert.equal(await js("$('fireflyFlying').childElementCount"),await flying())
  await press('season','summer')
  await js("drawGarden();drawGarden()")
  // Am Tag verlöschen die Männchen und verschwinden.
  await press('light','day')
  await until(async()=>await flying()===0,'Männchen weg',200)

  await press('light','new')
  await press('rate',10)
  await js("$('fireflyMeet').click()")
  await until(async()=>/gepaart/.test(await report()),'Begegnung',500)
  assert.equal(await js("$('fireflyGlow').children[0].style.opacity+$('fireflyGlow').children[1].style.opacity"),'01')
  // Ihr Licht bleibt aus, auch nach einer Störung an derselben Stelle.
  await js("animals(a=>a.notice(fireflySpots[0],'dig'))")
  assert.match(await report(),/gepaart/)
  await js("animals(a=>a.reset())")
  assert.equal(await flying(),0)
  assert.equal(await js("$('fireflyFlying').childElementCount"),0)
  assert.equal(await js("$('glow').innerHTML.includes('NaN')"),false)
  assert.equal(await snapshot(),initial)
  assert.deepEqual(writes,[])
})
