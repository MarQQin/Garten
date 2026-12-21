const $ = id => document.getElementById(id)
const add = (id, html) => $(id).insertAdjacentHTML('beforeend', html)
let seed = 42
function rand(){ seed = seed * 16807 % 2147483647; return seed / 2147483647 }
for(const [x,y,h] of [[794,385,95],[827,378,122],[1047,379,101],[1075,375,142],[1156,417,159],[1108,430,125]]){
  add('trees',`<path transform="translate(${x} ${y}) scale(${h/100})" d="M0 0Q-22 0 0-100Q23 0 0 0"/>`)
}
const grain=$('grain')
grain.width=1620;grain.height=1080
const paper=grain.getContext('2d'), pixels=paper.createImageData(1620,1080)
for(let i=3;i<pixels.data.length;i+=4)pixels.data[i]=rand()*22
paper.putImageData(pixels,0,0)

const statusText=document.querySelector('output')
let garden
let db,ready=false
function failed(message){
 localState.error=typeof message==='string'?message:'Lokaler Speicher nicht verfügbar'
 statusText.textContent=localState.error
 storageChanged()
}
try{
 const request=indexedDB.open('garten-demo',1)
 request.onupgradeneeded=()=>request.result.createObjectStore('states')
 request.onerror=failed
 request.onsuccess=()=>{
   db=request.result
   readInstance(db,stored=>{
     try {
       garden=stored === undefined ? createGarden(instanceId,sound) : loadGarden(stored,instanceId,sound)
       const before=growthMilestone(garden)
       resumeGarden(garden,stored?.schemaVersion)
       drawGarden()
       ready=true
       localState.loaded=true
       const matured=growthMilestone(garden)!==before
       if(stored && (stored.schemaVersion!==schemaVersion || matured || waterCheckpoint(stored)))save()
       storageChanged()
     } catch (error) {
       failed(error instanceof GardenError ? error.message : 'Spielstand nicht lesbar. Original bleibt erhalten.')
     }
   },failed)
 }
}catch{failed()}
function advanceGardenTime(){
 advanceClock(garden,Date.now(),growthSpeed)
}
function save(){
 if(!ready)return
 advanceGardenTime()
 stamp(garden)
 try{
   writeInstance(db,garden,failed)
 }catch{failed()}
}
let audio,gain,sound=true,noise,nextDrop=0
function enableAudio(){
 if(!sound||!window.AudioContext)return
 if(!audio){
   audio=new AudioContext()
   gain=audio.createGain()
   gain.connect(audio.destination)
   noise=audio.createBuffer(1,Math.ceil(audio.sampleRate*.09),audio.sampleRate)
   const samples=noise.getChannelData(0)
   for(let i=0;i<samples.length;i++)samples[i]=2*Math.random()-1
 }
 gain.gain.value=1
 audio.resume()
}
// Short, damped impacts with a little air trapped in the water.
function impact(cut=false){
 if(!audio||!sound)return
 const t=audio.currentTime
 if(!cut&&t<nextDrop)return
 nextDrop=t+.028+Math.random()*.079
 const f=410+Math.random()*610
 function pulse(source,volume,duration){
   const env=audio.createGain()
   env.gain.setValueAtTime(0,t)
   env.gain.linearRampToValueAtTime(volume,t+.003)
   env.gain.exponentialRampToValueAtTime(.00001,t+duration)
   source.connect(env).connect(gain)
 }
 const src=audio.createBufferSource(),filter=audio.createBiquadFilter()
 src.buffer=noise
 filter.type='bandpass'
 filter.frequency.value=cut?4200:f*1.9
 filter.Q.value=cut?.8:1.6
 src.connect(filter)
 pulse(filter,cut?.32:.09+Math.random()*.12,cut?.046:.084)
 src.start(t)
 if(cut||Math.random()<.42)return
 const bubble=audio.createOscillator()
 bubble.frequency.setValueAtTime(f,t)
 bubble.frequency.exponentialRampToValueAtTime(f*1.65,t+.035)
 pulse(bubble,.012+Math.random()*.019,.045)
 bubble.start(t);bubble.stop(t+.05)
}
function setSound(enabled){
 sound=enabled
 if(gain)gain.gain.value=Number(sound)
 $('soundButton').setAttribute('aria-pressed',sound)
 $('waves').setAttribute('d',sound?'M16 8Q20 12 16 16M19 5Q26 12 19 19':'M17 9L23 15M23 9L17 15')
}
const tools=$('tools'),undo=$('undo')
const choices=[...tools.querySelectorAll('.choice')]
const names=['Basilikum','Kapuzinerkresse','Walderdbeere','Giessen','Schneiden','Ausgraben']
const plots=Array.from({length:bedCount},(_,slot)=>{
 const row=Math.floor(slot/5)
 return {slot,x:600+(slot%5-2)*(191+row*12),y:288+row*157,scale:.92+row*.05}
})
let drag=null,tool=-1,focusSlot=null,previous=null,displayed
const views=new Map()
const entryAt=slot=>garden.plants.find(e=>e.slot===slot)

function landscape(){
 let soil='',grass=''
 for(let i=0;i<860;i++){
   const y=188+rand()*457,edge=126-(y-188)*.193
   const x=edge+rand()*(1200-edge*2)
   soil+=`<ellipse cx="${x}" cy="${y}" rx="${1+rand()*5}" ry="${1+rand()*2}" fill="${rand()<.45?'#ffd9a1':'#422418'}" opacity="${.12+rand()*.29}"/>`
 }
 for(let i=0;i<200;i++){
   const x=rand()*1520-160,y=180+rand()*550
   grass+=`<path transform="translate(${x} ${y}) scale(${.6+rand()})" d="M0 0l-9-12 8 6 3-14 2 15 8-6-6 11Z" fill="${rand()<.5?'#789448':'#d5db80'}"/>`
   if(i%4===0)grass+=`<circle cx="${x}" cy="${y-16}" r="5" fill="#fff9cc"/><circle cx="${x}" cy="${y-16}" r="2.5" fill="#ffbc39"/>`
 }
 $('soil').innerHTML=soil
 $('meadow').innerHTML=grass
 $('berryIcon').innerHTML=`<g transform="translate(0 26) scale(1.2)">${berryHead(100)}</g>`
 choices.forEach((el,i)=>{
   el.insertAdjacentHTML('afterbegin','<rect x="-90" y="5" width="180" height="124" rx="25"/>')
   el.insertAdjacentHTML('beforeend',`<text y="115">${names[i]}</text>`)
 })
}
landscape()

function hint(){
 const seed=garden.plants.find(e=>e.plant.coveredAt===null)
 const dry=garden.plants.find(e=>e.plant.wateredAt===null)
 if(tool>=0 && tool<3)return garden.plants.length===bedCount?'Das Beet ist voll. Mit der Schaufel Platz schaffen.':names[tool]+' · Freien Platz antippen'
 if(tool===3)return 'Zum Giessen einen Platz antippen'
 if(tool===4)return focusSlot===null?'Pflanze zum Schneiden vergrössern':'Blatt, Trieb oder Samenstand antippen'
 if(tool===5)return 'Pflanze antippen, um sie ganz auszugraben'
 if(focusSlot!==null)return names[speciesNames.indexOf(entryAt(focusSlot).plant.species)]
 if(seed)return 'Samen antippen, um ihn mit Erde zu bedecken'
 if(dry)return 'Jetzt die Kapuzinerkresse giessen'
 return garden.plants.length?'Pflanze antippen zum Vergrössern':'Pflanze wählen und ins Beet setzen'
}

function drawGarden(){
 if(displayed!==garden){
   displayed=garden
   previous=null
   tool=-1
   focusSlot=null
   $('soundOption').checked=garden.settings.sound
   setSound(garden.settings.sound)
 }
 if(!entryAt(focusSlot))focusSlot=null
 undo.hidden=!previous
 $('back').setAttribute('display',focusSlot===null?'none':'inline')
 choices.forEach((el,i)=>el.classList.toggle('active',tool===i))
 $('hint').textContent=hint()
 views.clear()
 const layer=$('plots')
 layer.replaceChildren()
 if(focusSlot!==null)add('plots','<rect x="-600" y="82" width="2400" height="600" rx="36" fill="#f8dfb7" opacity=".95"/>')
 for(const plot of plots){
   const {slot}=plot,close=focusSlot===slot
   if(focusSlot!==null&&!close)continue
   const e=entryAt(slot),bed=garden.beds[slot]
   const {x,y,scale}=close?{x:600,y:592,scale:2.45}:plot
   const wet=bed.moisture.reduce((a,b)=>a+b,0)
   const ring=tool<0?'#f4cb8c':tool===3 || (tool<3?!e:e)?'#fff5bb':'none'
   add('plots',`<g transform="translate(${x} ${y})">
    <g transform="scale(${scale})">
     <ellipse cy="5" rx="79" ry="32" fill="#ffce81" opacity=".34"/>
     <ellipse rx="80" ry="32" fill="#5c311e" opacity="${e?.56:.38}"/>
     <ellipse cy="4" rx="75" ry="27" fill="${wet>.08?'#40231c':'#9c5e39'}" opacity="${.4+.55*fraction(wet/3)}"/>
     <ellipse rx="81" ry="33" stroke="${ring}" stroke-width="${tool<0?1.6:3}" stroke-dasharray="7 8" fill="none" opacity="${tool<0?(e?0:.58):1}"/>
     ${e?'':'<path d="M-10 0H10M0-10V10" stroke="#ffdc9a" stroke-width="4"/>'}
    </g></g>`)
   if(!e)continue
   const i=speciesNames.indexOf(e.plant.species)
   const smallSeed=i===1 && seedStage(e.plant,e.age)!=='sprout'
   const factor=smallSeed?(close?2:1):close?[.96,1,1.8][i]:[.33,.325,.51][i]*scale
   const group=layer.lastElementChild
   group.insertAdjacentHTML('beforeend',`<g transform="scale(${factor}) translate(${i===0?'-366 -491':'0 0'})">
     <g class="${['plant','seedling','berry'][i]} ${tool===4&&close?'pruning':''}"></g></g>`)
   const root=group.lastElementChild.firstElementChild
   views.set(slot,[basilView,cressView,berryView][i](root,specimen(garden,e)))
 }
}

function cutPart(entry,b){
 const p=entry.plant,g=specimen(garden,entry)
 if(p.flowers){
   if(![...p.flowers,...p.leaves].some(part=>part.id===b.id))return
   p.cuts.push({id:b.id,after:0,at:entry.age})
 }else if(b.branch)p.cuts.push('branch:'+b.id)
 else if(b.stem)cutStem(g,b)
 else if(b.tip)cutBasilTip(g,b.id)
 else{
   p.cuts.push(b.id)
   if(!b.seasonal)p.shoots.push(newShoot(g,b))
   entry.lastShoot=g.lastShoot
 }
 impact(true)
}

function water(slot){
 const e=entryAt(slot),bed=garden.beds[slot]
 for(let i=4;i<=12;i++)bed.moisture[i]=Math.min(1,bed.moisture[i]+.65)
 if(e?.plant.wateredAt===null && e.plant.coveredAt!==null)e.plant.wateredAt=e.age
 const {x,y}=focusSlot===null?plots[slot]:{x:600,y:592}
 const side=x>970?-1:1
 const drops=$('drops')
 drops.innerHTML=`<use href="#can" transform="translate(${x+111*side} ${y-146}) scale(${side} 1) rotate(-32) scale(1.8) translate(-9 -64)"/>`
 for(let i=0;i<26;i++){
   const dx=(rand()-.5)*110
   add('drops',`<ellipse cx="${x}" cy="${y-97}" rx="3.3" ry="6" fill="#a8ecf8" stroke="#46829c"/>`)
   drops.lastElementChild.animate([{transform:'translate(0,0)'},{transform:`translate(${dx}px,${100+rand()*15}px)`}],{delay:i*21,duration:320,fill:'forwards'})
 }
 clearTimeout(water.timer)
 water.timer=setTimeout(()=>drops.replaceChildren(),880)
 impact()
 for(const delay of [110,235,350,490,620])setTimeout(()=>impact(),delay)
}

function act(slot,tip){
 const entry=entryAt(slot)
 advanceGardenTime()
 if(tool>=0 && tool<3){
   if(!plantAt(garden,slot,speciesNames[tool]))return
   previous=null
   tool=-1
 }else if(tool===3){
   water(slot)
 }else if(!entry)return
 else if(tool===5){
   previous=structuredClone(entry)
   garden.plants.splice(garden.plants.indexOf(entry),1)
   tool=-1
   impact(true)
 }else if(tool===4 && entry.plant.fruit){
   $('hint').textContent='Reife Erdbeeren mit der Hand pflücken'
   return
 }else if(tool===4 && focusSlot!==null){
   const b=views.get(slot)(tip)
   if(!b)return
   previous=structuredClone(entry)
   cutPart(entry,b)
 }else if(entry.plant.coveredAt===null){
   entry.plant.coveredAt=entry.age
   tool=-1
 }else{
   const hit=entry.plant.fruit && views.get(slot)(tip)
   if(hit){
     renewBerry(specimen(garden,entry),hit.f)
     previous=null
   }else{
     focusSlot=focusSlot===null?slot:null
     drawGarden()
     return
   }
 }
 drawGarden()
 save()
}
undo.onclick=()=>{
 if(!ready||drag||!previous||localState.restoring)return
 const old=entryAt(previous.slot)
 if(old)garden.plants[garden.plants.indexOf(old)]=previous
 else garden.plants.push(previous)
 previous=null
 tool=-1
 drawGarden()
 save()
}

function locate(p){
 if(p.y<85||p.y>676||p.x<25||p.x>1175)return null
 if(focusSlot!==null)return Math.abs(p.x-600)<370?focusSlot:null
 const target=plots.find(({x,y,slot})=>Math.abs(p.x-x)<92 && p.y>y-(entryAt(slot)?117:63) && p.y<=y+40)
 return target?.slot??null
}
const position=e=>new DOMPoint(e.clientX,e.clientY).matrixTransform(tools.getScreenCTM().inverse())
tools.onpointerdown=e=>{
 if(!ready||drag||localState.restoring||e.button!==0)return
 const start=position(e)
 drag={id:e.pointerId,start,choice:choices.indexOf(e.target.closest('.choice')),back:!!e.target.closest('#back')}
 tools.setPointerCapture(e.pointerId)
 enableAudio()
}
tools.onpointermove=e=>{
 if(e.pointerId!==drag?.id)return
 const p=position(e),slot=locate(p)
 const preview=$('toolPreview')
 preview.replaceChildren()
 if(slot===null||drag.back)return
 if(drag.choice>=0){
   const art=choices[drag.choice].cloneNode(true)
   art.firstElementChild.remove()
   art.lastElementChild.remove()
   for(const node of art.querySelectorAll('[id]'))node.removeAttribute('id')
   art.setAttribute('transform',`translate(${p.x} ${p.y-136})`)
   preview.append(art)
 }
 if(tool===4 && focusSlot!==null && drag.choice<0){
   $('plots').querySelector('.selected')?.classList.remove('selected')
   views.get(slot)(new DOMPoint(e.clientX,e.clientY))?.el?.classList.add('selected')
 }else if(drag.choice>=0||tool>=0){
   const {x,y}=focusSlot===null?plots[slot]:{x:600,y:592}
   add('toolPreview',`<ellipse cx="${x}" cy="${y}" rx="83" ry="36" stroke="#fff9c0" stroke-width="5" fill="#ffef932e"/>`)
 }
}
function cancelGesture(){
 drag=null
 $('toolPreview').replaceChildren()
 $('plots').querySelector('.selected')?.classList.remove('selected')
}
tools.onpointerup=e=>{
 if(e.pointerId!==drag?.id)return
 const {choice,back,start}=drag
 cancelGesture()
 const p=position(e),slot=locate(p)
 if(back && Math.hypot(p.x-start.x,p.y-start.y)<45){
   focusSlot=null
   tool=-1
   drawGarden()
 }else if(choice>=0){
   if(slot===null && Math.hypot(p.x-start.x,p.y-start.y)>45)return
   tool=slot===null&&choice===tool?-1:choice
   if(tool>=0&&tool<3)focusSlot=null
   drawGarden()
   if(slot!==null)act(slot,new DOMPoint(e.clientX,e.clientY))
 }else if(slot!==null && (locate(start)===slot || tool===4))act(slot,new DOMPoint(e.clientX,e.clientY))
}
for(const name of ['pointercancel','lostpointercapture'])tools.addEventListener(name,e=>{
 if(e.pointerId===drag?.id)cancelGesture()
})
window.addEventListener('blur',cancelGesture)
let growthSpeed=1
let growthTimer=setInterval(refreshGrowth,5000)
// Nur während der Erholung braucht die normale Ansicht häufigere Updates.
setInterval(()=>{
 if(ready && growthSpeed===1 && garden.beds.some(recovering))refreshGrowth()
},500)
// Vor der 12-Stunden-Grenze einen veränderten Wasserstand sichern.
// Sonst könnte ein Neustart ausgetrocknete Erde wieder feucht machen.
function waterCheckpoint(saved){
 return garden.lastSeen-saved.lastSeen>=6*hour && garden.beds.some((pot,i)=>
   pot.reserve!==saved.beds[i].reserve || pot.moisture.some((v,j)=>v!==saved.beds[i].moisture[j]))
}
function refreshGrowth(switching=false){
 if(!ready||drag||localState.restoring)return
 const lifting=garden.beds.some(recovering)
 const before=growthMilestone(garden),time=garden.bioTime
 advanceGardenTime()
 let seen=false
 if(!document.hidden)for(const e of garden.plants){
   if(focusSlot!==null&&focusSlot!==e.slot)continue
   const g=specimen(garden,e)
   if(e.plant.life?observeBasil(g):e.plant.fruit?observeBerries(g):observeFlowers(e.plant,e.age))seen=true
 }
 const matured=before!==growthMilestone(garden)
 if(seen||matured||Math.floor(time/soilStep)!==Math.floor(garden.bioTime/soilStep)||
   lifting||garden.plants.some(e=>e.plant.wateredAt!=null&&e.age-e.plant.wateredAt<hour))drawGarden()
 const saved=localState.saved
 if(saved&&(seen||matured||waterCheckpoint(saved)||
   (growthSpeed>1&&(switching||garden.bioTime-saved.bioTime>=6*hour))))save()
}
function setGrowthSpeed(speed){
 if(speed===growthSpeed)return
 // Die Zeit bis zum Umschalten zählt noch mit dem bisherigen Faktor.
 refreshGrowth(true)
 growthSpeed=speed
 clearInterval(growthTimer)
 growthTimer=setInterval(refreshGrowth,Math.max(100,5000/speed))
 for(const button of $('growthControls').children){
   button.setAttribute('aria-pressed',Number(button.value)===speed)
 }
}
for(const button of $('growthControls').children){
 button.onclick=()=>{
   if($('growthControls').hidden||document.hidden||!ready||drag||localState.restoring)return
   setGrowthSpeed(Number(button.value))
 }
}
// Erst die laufende Geste beenden, dann das beschleunigte Wachstum sichern.
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){cancelGesture();setGrowthSpeed(1)}
 else refreshGrowth()
})
window.addEventListener('pagehide',()=>setGrowthSpeed(1))
window.addEventListener('pageshow',()=>refreshGrowth())
