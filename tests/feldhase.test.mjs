import {readFileSync} from 'node:fs'
import {test} from 'node:test'
import {runInNewContext} from 'node:vm'
import assert from 'node:assert/strict'
import {launch,serve,until} from './browser.mjs'

const source=name=>readFileSync(new URL(`../${name}.js`,import.meta.url),'utf8')
const {harePoses,hareBones,hareJoint,hareScenes,hareScene,hareFrame,planHare,planHareDuck,planHareFlight}=runInNewContext(
  source('hasengang')+source('feldhase')+';({harePoses,hareBones,hareJoint,hareScenes,hareScene,hareFrame,planHare,planHareDuck,planHareFlight})')

test('Feldhase · Beine behalten ihre Länge und stehen auf dem Boden',()=>{
  const {femur,shin,upper,lower}=hareBones
  const near=(a,b,length,name)=>assert.ok(Math.abs(Math.hypot(a[0]-b[0],a[1]-b[1])-length)<.01,name)
  for(const [name,pose] of Object.entries(harePoses)){
    const {hip,shoulder,hind,fore,lift=0}=pose
    hind.forEach(([x,y],i)=>{
      const from=[hip[0]+i*3,hip[1]],knee=hareJoint(from,[x,y],femur,shin,-1)
      near(from,knee,femur,`${name} Oberschenkel`)
      near(knee,[x,y],shin,`${name} Unterschenkel`)
      // Vor der Linie von der Hüfte zur Ferse, auch wenn die Pfote im Sprung vorn liegt.
      const line=from[0]+(x-from[0])*(knee[1]-from[1])/(y-from[1])
      assert.ok(knee[0]>line,`${name}: Knie zeigt nach vorn`)
    })
    fore.forEach(([x,y],i)=>{
      const from=[shoulder[0]+i*3,shoulder[1]+4],elbow=hareJoint(from,[x,y],upper,lower,1)
      near(from,elbow,upper,`${name} Oberarm`)
      near(elbow,[x,y],lower,`${name} Unterarm`)
    })
    if(!lift)for(const [,y,angle] of hind)assert.ok(angle===0&&y<=-2.5&&y>=-4,`${name}: Sohle am Boden`)
  }
})

test('Feldhase · Pfoten rutschen nicht, Bewegung ohne Sprung und Überstreckung',()=>{
  for(const [name,make] of Object.entries(hareScenes(harePoses))){
    const scene=make()
    let old=null
    for(let ms=0;ms<=scene.duration;ms+=4){
      const {x,pose}=hareFrame(scene,ms),label=`${name} bei ${ms} ms`
      const feet=[]
      for(const kind of ['hind','fore'])pose[kind].forEach(([px,py,angle],i)=>{
        const joint=kind==='hind'?[pose.hip[0]+3*i,pose.hip[1]]:[pose.shoulder[0]+3*i,pose.shoulder[1]+4]
        const length=kind==='hind'?21:7,a=angle*Math.PI/180
        assert.ok(Math.hypot(px-joint[0],py-joint[1])<(kind==='hind'?45:35),`${label}: ${kind} überstreckt`)
        // Zehen bleiben über dem Boden.
        const toe=[x+px+length*Math.cos(a),py+length*Math.sin(a)]
        assert.ok(toe[1]<=-2.4&&py<=-2.4,`${label}: ${kind} im Boden`)
        feet.push(toe)
      })
      const body=[pose.hip,pose.shoulder,pose.head].flatMap(([px,py])=>[x+px,py])
      const angles=[pose.nose,...pose.ears,pose.tail,...pose.hind.map(f=>f[2]),...pose.fore.map(f=>f[2])]
      assert.ok([...body,...angles].every(Number.isFinite),label)
      if(old){
        body.forEach((v,i)=>assert.ok(Math.abs(v-old.body[i])<5,`${label}: Körper springt`))
        angles.forEach((v,i)=>assert.ok(Math.abs(v-old.angles[i])<12,`${label}: Winkel ${i} springt`))
        feet.forEach((v,i)=>{
          const low=-(i%2?3.9:2.9)
          if(v[1]>low&&old.feet[i][1]>low)assert.ok(Math.abs(v[0]-old.feet[i][0])<.6,`${label}: Pfote ${i} rutscht ${v[0]-old.feet[i][0]}`)
        })
      }
      old={feet,body,angles}
    }
  }
  // Im vollen Lauf schwebt er je Sprung zweimal: gestreckt und gesammelt.
  const run=hareScenes(harePoses).run(),spans=[]
  let air=false
  for(let ms=1070;ms<1070+4*400;ms+=2){
    const now=hareFrame(run,ms)
    if(now.air&&!air)spans.push(now.pose.arch)
    air=now.air
  }
  assert.equal(spans.length,8)
  assert.equal(spans.filter(arch=>arch>7).length,4)
})

test('Feldhase · Vorschau nur lokal, ohne Speicherung',async t=>{
  const chrome=await launch(t)
  const js=chrome.evaluate
  const writes=[]
  const remote=channel=>({channel,handle(req,res){
    if(req.method!=='GET')writes.push(req.method)
    res.writeHead(404).end()
  }})
  const plain=()=>js("!!hare&&!$('harePreview')&&!!$('hareGrass').childElementCount")
  for(const channel of ['test','prod']){
    await chrome.visit(await serve(t,remote(channel)),'tier=hase')
    assert.equal(await plain(),true,channel)
  }
  const dev=await serve(t,remote('dev'))
  await chrome.visit(dev)
  assert.equal(await plain(),true)
  await chrome.visit(dev,'maus=1')
  assert.equal(await js("!hare&&!$('hareGround').childElementCount"),true)
  await chrome.visit(dev,'tier=hase')
  const snapshot=()=>js('[garden.revision,garden.plants.length,localState.saved,localState.sync,previous,localState.pending]')
  const initial=await snapshot()
  assert.equal(await js("getComputedStyle($('hareGround')).pointerEvents"),'none')
  const press=(key,value)=>js(`document.querySelector('#harePreview [data-key="${key}"][value="${value}"]').click()`)
  const seen=new Set()
  for(const pose of Object.keys(harePoses)){
    await press('pose','still-'+pose)
    seen.add(await js("$('hare').innerHTML"))
    for(const place of ['left','right'])for(const face of [-1,1])for(const size of [48,56,64]){
      await press('place',place)
      await press('face',face)
      await press('size',size)
      assert.equal(await js("/NaN|undefined/.test($('hareGround').innerHTML)"),false,`${pose} ${place} ${face} ${size}`)
    }
    assert.equal(await js("$('hare').querySelectorAll('[data-part=ear]').length"),2)
  }
  assert.equal(seen.size,6)
  // Geduckt liegen die Ohren an, aufgerichtet überragen sie den Kopf.
  const above=()=>js("(()=>{const y=e=>e.getBoundingClientRect().top;return y($('hare').querySelector('[data-part=head]'))-Math.min(...[...$('hare').querySelectorAll('[data-part=ear]')].map(y))})()")
  await press('pose','still-crouch')
  const flat=await above()
  await press('pose','still-alert')
  assert.ok(await above()>flat+5)
  assert.equal(await js("$('hareTime').disabled"),true)
  // Der Hase läuft hinter dem Beet, die Ebene liegt unter Erde und Randgras.
  assert.equal(await js("!!($('hareGround').compareDocumentPosition($('fringe'))&4)&&$('hareGround').nextElementSibling.matches('use[href=\"#border\"]')"),true)
  await press('size',64)
  assert.equal(await js("$('hareCall').disabled&&$('hareScare').disabled"),true)
  await press('place','left')
  await press('face',1)
  for(const scene of ['graze','alert','turn','flee','travel','run']){
    await press('pose',scene)
    const shot=ms=>js(`$('hareTime').value=${ms};$('hareTime').oninput({target:$('hareTime')});$('hare').outerHTML`)
    const early=await shot(850)
    assert.ok(!/NaN|undefined/.test(early))
    assert.notEqual(await shot(1700),early,scene)
    assert.equal(await shot(850),early,scene)
  }
  // Am Ende der Flucht ist er aus dem Bild.
  await press('pose','flee')
  await js("$('hareTime').value=$('hareTime').max;$('hareTime').oninput({target:$('hareTime')});void 0")
  assert.ok(await js("$('hare').transform.baseVal.getItem(0).matrix.e")>1260)
  await js("$('hareTime').value=100;$('hareTime').oninput({target:$('hareTime')});void 0")
  await press('rate',.1)
  await js("$('harePlay').click()")
  await until(()=>js("$('hareTime').valueAsNumber>115"),'Hase bewegt sich')
  await js("$('harePlay').click()")
  await press('pose','still-sit')
  await js("$('hareNear').click()")
  assert.equal(await js("camera.z===5&&$('hare').classList.contains('close')"),true)
  await js("$('hareOutline').click()")
  assert.equal(await js("$('hare').classList.contains('silhouette')"),true)
  await js('drawGarden();void 0')
  assert.equal(await js("document.querySelectorAll('#hare').length"),1)
  assert.deepEqual(await snapshot(),initial)
  assert.deepEqual(writes,[])
})

test('Feldhase · Besuche, Ducken und Flucht ohne Sprung bis aus dem Bild',()=>{
  let seed=7
  const random=()=>(seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296
  const kinds=new Set()
  const check=(parts,name,first)=>{
    const scene=hareScene(parts)
    let old=first
    for(let ms=0;ms<=scene.duration;ms+=8){
      const now=hareFrame(scene,ms),{pose}=now
      const values=v=>[v.x/.64,...v.pose.hip,...v.pose.shoulder,...v.pose.head,v.lift??0]
      const angles=v=>[v.pose.nose,...v.pose.ears,v.pose.tail,...v.pose.hind.map(f=>f[2]),...v.pose.fore.map(f=>f[2])]
      const label=`${name} bei ${ms} ms`
      assert.ok([...values(now),...angles(now),...pose.hind.flat(),...pose.fore.flat()].every(Number.isFinite),label)
      if(old){
        const before=[values(old),angles(old)]
        values(now).forEach((v,i)=>assert.ok(Math.abs(v-before[0][i])<8,`${label}: Ort ${i} springt`))
        angles(now).forEach((v,i)=>assert.ok(Math.abs(v-before[1][i])<24,`${label}: Winkel ${i} springt`))
        assert.ok(now.face*old.face>0||Math.abs(now.face)<.5,`${label}: Drehung springt`)
      }
      old=now
    }
    for(const part of parts)kinds.add(part.kind)
    assert.ok(parts.at(-1).to<-60||parts.at(-1).to>1260,`${name}: bleibt im Bild`)
    return scene
  }
  for(let i=0;i<40;i++){
    const scene=check(planHare(harePoses,64,random),'Besuch')
    const stays=scene.parts.filter(p=>p.kind==='stay')
    // Er grast nur in den Wiesenecken neben dem Beet.
    for(const {to} of stays)assert.ok(Math.min(to,1200-to)>20&&Math.min(to,1200-to)<90,`Futterplatz ${to}`)
    const part=stays[Math.floor(random()*stays.length)],view=hareFrame(scene,part.start+random()*(part.duration-1))
    check(planHareDuck(harePoses,64,view,random),'Ducken',view)
    check(planHareFlight(harePoses,64,view,{x:view.x+(random()<.5?200:700),y:260},random),'Flucht',view)
  }
  assert.deepEqual([...kinds].sort(),['dash','flee','hop','leave','stay','turn'])
})

const sky=`window.sunAlt=null
  window.addEventListener('garden-light',e=>sunAlt=e.detail.alt)
  window.setSky=day=>{
    for(let m=30;m<1440;m+=30){
      $('skyShift').value=m;$('skyShift').oninput()
      if(day?sunAlt>10:sunAlt<-3)return true
    }
    return false
  }
  window.spot=()=>{const m=$('hare')?.transform.baseVal.getItem(0).matrix;return m?[m.e,m.f]:null}
  void 0`
const garden=t=>serve(t,{channel:'dev',handle(req,res){res.writeHead(404).end()}})
const memory='[garden.revision,localState.saved,localState.sync,previous,localState.pending]'

test('Feldhase · kommt erst in der eingestellten Dämmerung und geht, wenn es hell wird',async t=>{
  const chrome=await launch(t)
  const js=chrome.evaluate
  await chrome.visit(await garden(t))
  const initial=await js(memory)
  await js(sky)
  assert.equal(await js('setSky(true)'),true)
  // Die erste Wartezeit beträgt höchstens 16 Sekunden.
  let seen=false
  const end=Date.now()+18000
  while(Date.now()<end){
    seen||=await js("!!$('hare')")
    await new Promise(resolve=>setTimeout(resolve,250))
  }
  assert.equal(seen,false,'am Tag kein Besuch')
  assert.equal(await js('setSky(false)'),true)
  await until(()=>js("(()=>{const p=spot();return !!p&&p[0]>10&&p[0]<1190})()"),'Besuch in der Nacht',500)
  assert.equal(await js('setSky(true)'),true)
  await until(()=>js("!$('hare')"),'Abschied am Morgen',400)
  assert.deepEqual(await js(memory),initial)
})

test('Feldhase · duckt sich bei Störung und flieht bei der zweiten',async t=>{
  const chrome=await launch(t)
  const js=chrome.evaluate
  await chrome.visit(await garden(t))
  const initial=await js(memory)
  await js(sky)
  assert.equal(await js('setSky(false)'),true)
  await until(()=>js("(()=>{const p=spot();return !!p&&p[0]>25&&p[0]<1175})()"),'Besuch in der Nacht',600)
  await js("Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});void 0")
  await new Promise(resolve=>setTimeout(resolve,150))
  const before=await js("$('hareStage').innerHTML")
  await new Promise(resolve=>setTimeout(resolve,400))
  assert.equal(await js("$('hareStage').innerHTML"),before,'verborgen steht er still')
  await js('delete document.hidden;void 0')
  const disturb=away=>js(`(()=>{const [x,y]=spot();hare.notice({x:x+(x<600?1:-1)*${away},y},'water')})()`)
  // Weit entfernt stört ihn nichts, in mittlerer Entfernung duckt er sich.
  await disturb(600)
  await disturb(200)
  const height=()=>js("$('hare')?.getBBox().height??0")
  await until(async()=>{const h=await height();return h>0&&h<42},'Ducken',60)
  await disturb(200)
  await until(()=>js("!$('hare')"),'Flucht',200)
  assert.deepEqual(await js(memory),initial)
})
