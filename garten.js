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

let garden
let db,ready=false
function failed(message){
 localState.error=typeof message==='string'?message:'Lokaler Speicher nicht verfügbar'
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
       garden=stored === undefined ? createGarden(instanceId,sound) : loadGarden(stored,instanceId)
       const before=growthMilestone(garden)
       advanceClock(garden)
       drawGarden()
       ready=true
       localState.loaded=true
       requestPersistence()
       const matured=growthMilestone(garden)!==before
       // Ein übernommenes Format sofort sichern. writeInstance legt dabei das Original als Kopie ab.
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
let audio,gain,sound=true,noise,pourSource
// iPadOS kann einen unterbrochenen Kontext stumm lassen, auch wenn er «running» meldet.
// Dann ersetzt ihn die nächste abgeschlossene Berührung durch einen neuen.
let audioStale='',audioCheck=0,audioBusy=false,audioTries=0
const audioLog={rebuilds:0,last:'',error:'',muted:'',steps:[]}
const soundBuffers={}
const soundFiles=Array.from(document.querySelectorAll('link[data-audio]'),link=>({
 name:link.dataset.audio,href:link.href,bytes:fetchSound(link.href),wait:0
}))
function fetchSound(href){
 const bytes=fetch(href).then(r=>{
   if(!r.ok)throw new DOMException('Status '+r.status,'NetworkError')
   return r.arrayBuffer()
 })
 bytes.catch(()=>{}) // Den Fehler behandelt loadSounds.
 return bytes
}
// Decodiert fehlende Aufnahmen. Eine gescheiterte blockiert weder Garten noch andere
// Töne, eine spätere Berührung lädt sie neu.
function loadSounds(){
 const context=audio,now=performance.now()
 for(const file of soundFiles){
   if(soundBuffers[file.name]||now<file.wait)continue
   // Auch ein Versuch, der nie antwortet, darf wiederholt werden.
   file.wait=now+10000
   file.bytes??=fetchSound(file.href)
   file.bytes.then(data=>context.decodeAudioData(data.slice(0))).then(buffer=>{
     soundBuffers[file.name]??=buffer
   }).catch(error=>{
     if(soundBuffers[file.name])return
     file.bytes=null
     file.wait=performance.now()+2000
     audioLog.error=file.name+' · '+(error?.name||'Unbekannter Fehler')
   }).finally(audioChanged)
 }
}
// Auch ein Tipp ins leere Beet gibt den Ton für spätere freie Besuche frei.
for(const event of ['pointerdown','pointerup','click'])document.addEventListener(event,e=>{
 if(!e.isTrusted||!sound)return
 // Safari gibt den Ton bei Touch erst am Ende der Berührung frei.
 const released=e.type!=='pointerdown'
 if(audioBusy||audioStale&&!released)return
 if(audioStale)return void recoverAudio()
 if(audio?.state!=='running')enableAudio()
 if(released&&audio)loadSounds()
 if(released)checkAudio()
},{capture:true})
function audioChanged(){
 window.dispatchEvent(new Event('garden-audio'))
}
function audioFailed(error){
 audioLog.error=error?.name||'Unbekannter Fehler'
 audioChanged()
}
function openAudio(){
 const context=new AudioContext()
 audio=context
 gain=context.createGain()
 gain.connect(context.destination)
 context.onstatechange=()=>{if(audio===context)audioChanged()}
 // Decodierte Aufnahmen gelten auch in einem späteren Kontext.
 for(const file of soundFiles)file.wait=0
 loadSounds()
 if(noise)return
 noise=context.createBuffer(1,Math.ceil(context.sampleRate*.09),context.sampleRate)
 const samples=noise.getChannelData(0)
 for(let i=0;i<samples.length;i++)samples[i]=2*Math.random()-1
}
function enableAudio(){
 if(!sound||!window.AudioContext)return
 if(!audio)openAudio()
 gain.gain.value=1
 if(audio.state!=='running')audio.resume().catch(audioFailed)
}
// WebKit kann eine Antwort schuldig bleiben, deshalb nur kurz warten.
const audioSettled=promise=>Promise.race([promise.catch(()=>{}),new Promise(done=>setTimeout(done,400))])
// Alle Kontexte teilen auf dem iPad vermutlich eine Ausgabe. Sie startet nur neu, wenn der
// alte Kontext vorher wirklich zu ist. Hilft das nicht, folgt Anhalten und Fortsetzen.
async function recoverAudio(){
 const old=audio,reason=audioStale,renew=audioTries++%2===0
 audioBusy=true
 audioStale=''
 stopPour()
 vole?.silence()
 clearTimeout(audioCheck)
 audioCheck=0
 try{
   if(renew){
     old.onstatechange=null
     await audioSettled(old.close())
     openAudio()
     audioLog.rebuilds++
     audioLog.last=reason+' · '+new Date().toLocaleTimeString('de-CH')
   }else await audioSettled(old.suspend())
   audioLog.steps.push(renew?'Neuaufbau':'Fortsetzen')
   if(audioLog.steps.length>6)audioLog.steps.shift()
 }catch(error){
   audioStale=reason
   audioFailed(error)
 }finally{audioBusy=false}
 enableAudio()
 checkAudio()
 audioChanged()
}
// Eine stehende Audiouhr verrät eine Ausgabe, die trotz «running» nicht läuft.
function checkAudio(){
 if(!audio||audioCheck)return
 const context=audio,start=context.currentTime
 audioCheck=setTimeout(()=>{
   audioCheck=0
   if(!sound||document.hidden||context!==audio)return
   if(context.state!=='running')audioStale='Zustand '+context.state
   else if(context.currentTime===start)audioStale='Audiouhr steht'
   else audioTries=0
   const step=audioLog.steps.length-1
   if(step>=0&&!audioLog.steps[step].includes(':'))audioLog.steps[step]+=': '+(audioStale||'läuft')
   audioChanged()
 },1500)
}
function audioPaused(){
 clearTimeout(audioCheck)
 audioCheck=0
 if(!audio||audioBusy)return
 audioStale='Rückkehr in die App'
 // Geordnet anhalten, bevor iPadOS die Ausgabe wegnimmt.
 if(audio.state==='running')audio.suspend().catch(()=>{})
}
function playPour(){
 if(!sound||!soundBuffers.pour||pourSource)return
 pourSource=audio.createBufferSource()
 pourSource.buffer=soundBuffers.pour
 pourSource.loop=true
 pourSource.connect(gain)
 pourSource.start()
}
function stopPour(){
 if(!pourSource)return
 pourSource.stop()
 pourSource.disconnect()
 pourSource=null
}
function gardenEffect(name,level,offset=0,length,rate=1){
 const buffer=soundBuffers[name]
 if(!sound||document.hidden)return
 if(!buffer||audio.state!=='running'){
   // Für die Debug-Informationen, falls ein einzelnes Geräusch fehlt.
   audioLog.muted=name+' · '+(!audio?'noch nicht gestartet':buffer?'Zustand '+audio.state:'Aufnahme fehlt')
   return
 }
 const src=audio.createBufferSource(),volume=audio.createGain()
 src.buffer=buffer
 src.playbackRate.value=rate
 const t=audio.currentTime,duration=length??buffer.duration-offset
 volume.gain.value=level
 if(length){
   volume.gain.setValueAtTime(0,t)
   volume.gain.linearRampToValueAtTime(level,t+.01)
   volume.gain.setValueAtTime(level,t+duration/rate-.03)
   volume.gain.linearRampToValueAtTime(0,t+duration/rate)
 }
 src.connect(volume).connect(gain)
 src.start(t,offset,duration)
 return src
}
function cutSound(){
 gardenEffect('cut',.45)
}
// Erster Bissen aus der Knabberaufnahme der Rötelmaus.
function eatSound(){
 gardenEffect('eat',.4,0,1.37)
}
function digSound(){
 if(!audio||!sound)return
 const t=audio.currentTime
 const src=audio.createBufferSource(),filter=audio.createBiquadFilter(),env=audio.createGain()
 src.buffer=noise
 filter.type='bandpass'
 filter.frequency.value=4200
 filter.Q.value=.8
 env.gain.setValueAtTime(0,t)
 env.gain.linearRampToValueAtTime(.32,t+.003)
 env.gain.exponentialRampToValueAtTime(.00001,t+.046)
 src.connect(filter).connect(env).connect(gain)
 src.start(t)
}
function setSound(enabled){
 sound=enabled
 if(!sound){stopPour();vole?.silence()}
 if(gain)gain.gain.value=Number(sound)
 $('soundButton').setAttribute('aria-pressed',sound)
 $('waves').setAttribute('d',sound?'M16 8Q20 12 16 16M19 5Q26 12 19 19':'M17 9L23 15M23 9L17 15')
}
const tools=$('tools'),undo=$('undo')
let drag=null,previous=null,displayed
const views=new Map()
const entryAt=slot=>garden.plants.find(e=>e.slot===slot)
makePackets()
const seedLabels=['Basilikum','Kapuzinerkresse','Walderdbeere','Prunkwinde',...Object.values(meadow).map(type=>type.name)]
const shelf=instanceId==='topf'?createShelf():null
const toolSize=shelf?1.3:1
for(const [i,label] of seedLabels.entries()){
 const {x,y}=shelf?shelf.seedPlace(i):{x:109+137*(i%7),y:i<7?712:501}
 add('seedChoices',`<g data-seed="${i}" transform="translate(${x} ${y})">
   <rect x="-68" y="-78" width="136" height="182" fill="transparent"/>
   <use href="#packet-${i}" transform="rotate(${i%2?5:-5}) scale(.94)"/>
   <text y="96">${label}</text>
 </g>`)
}
let mode=null
function selectMode(next){
 mode=next
 const chosen=Number.isInteger(mode)
 $('can').classList.toggle('active',mode==='can')
 for(const id of ['canHalo','canDrop'])$(id).setAttribute('display',mode==='can'?'inline':'none')
 $('seeds').classList.toggle('active',chosen)
 $('feed').classList.toggle('active',mode==='feed')
 $('seedMenu').setAttribute('display',mode==='menu'?'inline':'none')
 $('seedCover').setAttribute('display',chosen?'none':'inline')
 if(chosen)$('selectedPacket').setAttribute('href','#packet-'+mode)
 else $('selectedPacket').removeAttribute('href')
 shelf?.choose(mode)
}

function landscape(){
 let outline='',fringe='',soil='',grass=''
 for(let n=0;n<460;n++){
   const angle=n*Math.PI/230,dx=534*Math.cos(angle),dy=249*Math.sin(angle)
   let lo=0,hi=1.6
   for(let k=0;k<14;k++){
     const r=(lo+hi)/2
     if(ground(588+dx*r,410+dy*r)<1)lo=r
     else hi=r
   }
   const x=588+dx*lo,y=410+dy*lo
   outline+=(n?'L':'M')+x.toFixed(1)+' '+y.toFixed(1)
   if(rand()<.32)continue
   if(rand()<.64){
     fringe+=`<path transform="translate(${x} ${y+4}) scale(${.45+rand()}) rotate(${rand()*48-24})" d="M-5 2Q-7-9-16-15L-2-6Q-7-19 2-24L3-4L11-15L7 2Z" fill="${rand()<.5?'#849139':'#adbb54'}"/>`
   }else{
     fringe+=`<path transform="translate(${x+rand()*12-6} ${y+rand()*6-3}) rotate(${rand()*50-25}) scale(${rand()+.25})" d="M-11 1Q-6-9 3-6L12 0Q10 7-9 5Z" fill="${rand()<.5?'#ce9e68':'#9d7049'}" stroke="#67462e" stroke-width="1.6"/>`
   }
 }
 $('border').setAttribute('d',outline+'Z')
 $('fringe').innerHTML=fringe
 for(let i=0;i<1450;i++){
   const x=45+rand()*1090,y=145+rand()*528
   soil+=`<path transform="translate(${x} ${y}) rotate(${rand()*38-19}) scale(${.23+rand()})" d="M-6 1Q-3-4 3-2L7 0Q5 4-6 1" fill="${rand()<.45?'#ffd9a1':'#422418'}" opacity="${.14+rand()*.33}"/>`
 }
 for(let i=0;i<200;i++){
   const x=rand()*1520-160,y=180+rand()*550
   grass+=`<path transform="translate(${x} ${y}) scale(${.6+rand()})" d="M0 0l-9-12 8 6 3-14 2 15 8-6-6 11Z" fill="${rand()<.5?'#789448':'#d5db80'}"/>`
   if(i%4===0)grass+=`<circle cx="${x}" cy="${y-16}" r="5" fill="#fff9cc"/><circle cx="${x}" cy="${y-16}" r="2.5" fill="#ffbc39"/>`
 }
 $('soil').innerHTML=soil
 $('meadow').innerHTML=grass
}
function seedIcons(){
 $('vineIcon').innerHTML=`<g transform="translate(-24 49)">${vineLeaf(.9,-15,'#4c9346')}</g><g transform="translate(5 32) scale(1.1)">${trumpet('#6840cc')}</g>`
 $('berryIcon').innerHTML=`<g transform="translate(0 26) scale(1.2)">${berryHead(100)}</g>`
}
if(!shelf)landscape()
seedIcons()
// Im Topfgarten kommt nur der Bläuling.
let vole
try {
 if(!shelf){
   vole=createVole()
   $('feed').removeAttribute('display')
 }
} catch (error) {
 console.warn('Rötelmaus konnte nicht gezeichnet werden',error)
}
let beetle
try {
 if(!shelf)beetle=createBeetle()
} catch (error) {
 console.warn('Laufkäfer konnte nicht gezeichnet werden',error)
}
let butterfly
try {
 butterfly=createButterfly()
} catch (error) {
 console.warn('Bläuling konnte nicht gezeichnet werden',error)
}
let hare
try {
 if(!shelf)hare=createHare()
} catch (error) {
 console.warn('Feldhase konnte nicht gezeichnet werden',error)
}
let firefly
try {
 if(!shelf)firefly=createFirefly()
} catch (error) {
 console.warn('Leuchtkäfer konnte nicht gezeichnet werden',error)
}
// Ein Fehler in der Tierdarstellung hält weder Garten noch andere Tiere auf.
function animals(task){
 for(const animal of [vole,beetle,butterfly,hare,firefly])if(animal)try{task(animal)}catch(error){
   console.warn('Tier konnte nicht reagieren',error)
 }
}
function paintWater(){
 if(shelf)return shelf.paintSoil()
 $('wet').innerHTML=garden.wet.map(({x,y,amount})=>
   `<path transform="translate(${x} ${y}) rotate(${Math.sin(x)*17}) scale(${.45+amount*.7})" opacity="${Math.sqrt(amount)}" d="M-47-4Q-44-16-25-14Q-9-29 9-19Q23-23 30-12Q57-9 44 6Q49 14 31 13Q22 26 4 20Q-13 27-27 15Q-50 14-47-4Z"/>`
 ).join('')
}

function drawGarden(){
 if(displayed!==garden){
   if(displayed)animals(a=>a.reset())
   displayed=garden
   previous=null
   setSound(garden.settings.sound)
 }
 undo.hidden=!previous
 views.clear()
 paintWater()
 const layer=$('plots')
 layer.replaceChildren()
 for(const e of [...garden.plants].sort((a,b)=>shelf?shelf.potOf(a).top-shelf.potOf(b).top:a.y-b.y)){
   const {slot,x,y}=e
   const i=speciesNames.indexOf(e.plant.species)
   const wild=!!e.plant.stems
   const smallSeed=(i===1||wild) && seedStage(e.plant,e.age)!=='sprout'
   const maxHeight=e.plant.species==='sonnenblume'?290:205
   const factor=smallSeed?.93:
     wild?Math.min(1,(y-12)/maxHeight):
     i===3?Math.min(.95,(y-49)/306):[.34,.32,.49][i]*(.83+y/2700)
   const tilt=smallSeed||shelf?0:Math.sin(x+y)*5
   const pose=shelf?shelf.pose(e,!smallSeed):{x,y,factor}
   add('plots',`<g transform="translate(${pose.x} ${pose.y})">
     ${shelf?'':`<path d="M-68 3Q-37-15-7-9Q42-34 65-1Q21 17-68 3" fill="#442715" opacity=".32" transform="scale(${smallSeed?.32:1})"/>`}
     <g transform="rotate(${tilt}) scale(${pose.factor}) translate(${i===0?'-366 -491':'0 0'})">
       <g class="${['plant','seedling','berry','vine'][i]??'meadow'}"></g>
     </g></g>`)
   const group=layer.lastElementChild
   const root=group.lastElementChild.firstElementChild
   const hit=wild?meadowView(root,e,garden.beds[slot]):
     i===3?vineView(root,e,garden.beds[slot],garden.calendar):
     [basilView,cressView,berryView][i](root,specimen(garden,e))
   views.set(slot,{group,root,hit,y:pose.y})
 }
 // replaceChildren löst auch die Maus aus dem Beet. Die Pose bleibt erhalten.
 animals(a=>a.redraw())
}
function cutPart(entry,b){
 if(entry.plant.stems){
   const stem=entry.plant.stems[b.i]
   stem.cutAt=entry.age
   stem.seenAt=null
   cutSound()
   return
 }
 if(entry.plant.species==='winde'){
   trimVine(entry,b)
   cutSound()
   return
 }
 const p=entry.plant,g=specimen(garden,entry)
 if(p.fruit){
   if(b.f)renewBerry(g,b.f)
   else p.pruned[b.id]=entry.age
 }else if(p.flowers){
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
 cutSound()
}

undo.onclick=()=>{
 if(!ready||drag||!previous||localState.restoring)return
 const old=entryAt(previous.slot)
 if(old)garden.plants[garden.plants.indexOf(old)]=previous
 else garden.plants.push(previous)
 previous=null
 drawGarden()
 save()
}


// Nur der Garten bewegt sich. Die Werkzeuge bleiben auch beim Zoomen erreichbar.
const camera={x:0,y:0,z:1}
const pointers=new Map()
const distance=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y)
const position=e=>new DOMPoint(e.clientX,e.clientY).matrixTransform(tools.getScreenCTM().inverse())
const toGarden=p=>({x:(p.x-camera.x)/camera.z,y:(p.y-camera.y)/camera.z})
const middle=(p,q)=>({x:(p.x+q.x)/2,y:(p.y+q.y)/2})
// Platz im Beet unter einem Bildpunkt, in der Topfansicht der Platz des Topfs.
function spotAt(p){
 return shelf?shelf.potAt(p):ground(p.x,p.y)<=1?p:null
}
function moveCamera(anchor,center,zoom){
 const z=Math.min(5,Math.max(1,zoom))
 if(shelf){
   // Das Handybild reicht über die viewBox hinaus. Grenze ist der sichtbare Ausschnitt.
   const {left,right,top,bottom}=shelf.screen()
   const keep=(v,from,to)=>Math.max(to*(1-z),Math.min(from*(1-z),v))
   Object.assign(camera,{z,x:keep(center.x-anchor.x*z,left,right),y:keep(center.y-anchor.y*z,top,bottom)})
   $('world').setAttribute('transform',`translate(${camera.x} ${camera.y}) scale(${z})`)
   window.dispatchEvent(new CustomEvent('garden-camera',{detail:0}))
   return
 }
 const limit=(v,size)=>Math.max(size*(1-z),Math.min(0,v))
 Object.assign(camera,{z,x:limit(center.x-anchor.x*z,1200),y:Math.max(850*(1-z),Math.min(520*z,center.y-anchor.y*z))})
 $('world').setAttribute('transform',`translate(${camera.x} ${camera.y}) scale(${z})`)
 const skyPan=Math.max(0,camera.y/z)
 $('objects').style.opacity=Math.max(0,1-skyPan/240)
 $('objects').style.pointerEvents=skyPan>120?'none':''
 window.dispatchEvent(new CustomEvent('garden-camera',{detail:skyPan}))
}
// Nach dem Drehen des Handys gilt ein anderer Ausschnitt.
if(shelf)window.addEventListener('resize',()=>{
 cancelGesture()
 shelf.arrange()
 moveCamera({x:0,y:0},camera,camera.z)
 if(ready)drawGarden()
})
tools.addEventListener('wheel',e=>{
 e.preventDefault()
 if(drag)return
 const p=position(e)
 moveCamera(toGarden(p),p,camera.z*Math.exp(-e.deltaY*(e.deltaMode?.04:.0017)))
},{passive:false})
function pinch(){
 const [a,b]=pointers.values()
 drag={pinch:true,anchor:toGarden(middle(a,b)),ratio:camera.z/Math.max(1,distance(a,b))}
}
function nearRoot(p){
 if(shelf){
   const pot=shelf.potAt(p)
   return pot&&garden.plants.find(e=>shelf.potOf(e)===pot)
 }
 return garden.plants.filter(e=>Math.hypot(p.x-e.x,(p.y-e.y)*1.3)<65)
   .sort((a,b)=>distance(a,p)-distance(b,p))[0]
}
function findPart(point,harvest){
 const tip=new DOMPoint(point.x,point.y).matrixTransform(tools.getScreenCTM())
 for(const [slot,view] of [...views].reverse()){
   const e=entryAt(slot)
   if(harvest&&e.plant.species==='mimose'&&seedStage(e.plant,e.age)==='sprout'){
     const box=view.root.getBoundingClientRect()
     if(tip.x>=box.left&&tip.x<=box.right&&tip.y>=box.top&&tip.y<=box.bottom)return {e,fan:view.root}
   }
   if(harvest&&!e.plant.fruit)continue
   const part=view.hit(tip,harvest)
   if(part)return {e,part}
 }
}

function moisten(p){
 const {x,y}=p
 let spot=garden.wet.find(w=>distance(w,p)<16)
 if(!spot){
   if(garden.wet.length>=400)garden.wet.shift()
   spot={x,y,amount:0}
   garden.wet.push(spot)
 }
 spot.amount=Math.min(1,spot.amount+.85)
 for(const e of garden.plants){
   if(Math.hypot(e.x-x,(e.y-y)*1.32)>80)continue
   const bed=garden.beds[e.slot]
   const center=8+Math.round((x-e.x)/11)
   for(let i=0;i<17;i++){
     bed.moisture[i]=Math.min(1,bed.moisture[i]+.85*Math.max(0,1-Math.abs(i-center)/6))
   }
   startGermination(e,bed)
 }
}
function waterAt(p){
 const spot=spotAt(p)
 if(!spot)return false
 advanceGardenTime()
 moisten(spot)
 if(shelf)p={x:spot.left+Math.max(-1,Math.min(1,(p.x-spot.left)/spot.soil))*(spot.soil-45),y:spot.top}
 for(let i=0;i<9;i++){
   const dx=(Math.random()-.5)*52,dy=(Math.random()-.5)*16
   const start=(shelf?230:110)/camera.z
   add('drops',`<path transform="translate(${p.x+dx} ${p.y+dy})" d="M0-6Q-5 3 0 4Q5 3 0-6" fill="#bfeaff" stroke="#548e9e" stroke-width=".8"/>`)
   const drop=$('drops').lastElementChild
   const move=(x,y)=>`translate(${x}px,${y}px)`
   drop.animate([
     {transform:move(p.x,p.y-start)},
     {transform:move(p.x+dx,p.y+dy),offset:.76},
     {transform:move(p.x+dx*1.25,p.y+dy-8),opacity:0}
   ],{duration:350,easing:'ease-in'}).onfinish=()=>drop.remove()
 }
 animals(a=>a.notice(p,'water'))
 return true
}
// Ein kurzer Tipp und ein ganzer Giesszug sind jeweils eine Handlung.
// Vor dem ersten Touch-Guss kurz auf einen möglichen zweiten Finger warten.
function startPour(e){
 const gesture=drag,id=e.pointerId
 function pour(){
   if(drag!==gesture||mode!=='can'||document.hidden||!pointers.has(id))return
   gesture.started=true
   if(waterAt(toGarden(pointers.get(id)))){
     gesture.watered=true
     playPour()
     paintWater()
   }else stopPour()
   gesture.pourTimer=setTimeout(pour,170)
 }
 gesture.pouring=true
 if(e.pointerType==='touch')gesture.pourTimer=setTimeout(pour,130)
 else pour()
}
const ghost=$('ghost')
function clearToolPreview(){
 ghost.setAttribute('display','none')
 $('plots').querySelectorAll('.selected,.target').forEach(el=>el.classList.remove('selected','target'))
}
function aim(point){
 const {kind,object}=drag
 const x=point.x,y=point.y-drag.offset
 const p=drag.tip=toGarden({x,y})
 if(object)clearToolPreview()
 if(kind==='feed'){
   const icon=$('carriedFood')
   icon.setAttribute('transform',`translate(${x} ${y}) rotate(55) scale(2)`)
   icon.setAttribute('opacity',ground(p.x,p.y)<=1?1:.4)
   icon.setAttribute('display','inline')
   $('foodLayer').setAttribute('visibility','hidden')
 }else if(kind==='plant'){
   const spot=shelf?spotAt(p):p
   const ok=!!spot&&roomFor(garden,spot,speciesNames[drag.seed])
   $('carriedSeed').setAttribute('transform',`translate(${x+52} ${y-56}) rotate(-27) scale(.62)`)
   // Eine einzige Vorschau in Bildschirmkoordinaten, unabhängig vom Beet-Zoom.
   const matrix=tools.getScreenCTM()
   const screen=(shelf&&spot?new DOMPoint(spot.left*camera.z+camera.x,spot.top*camera.z+camera.y):new DOMPoint(x,y)).matrixTransform(matrix)
   ghost.style.transform=`translate3d(${screen.x}px,${screen.y}px,0) scale(${matrix.a})`
   ghost.classList.toggle('blocked',!ok)
   ghost.setAttribute('display','block')
 }else if(kind==='shears'){
   object.setAttribute('transform',`translate(${x+36*toolSize} ${y}) scale(${.34*toolSize})`)
   drag.cut=findPart({x,y},false)
   drag.cut?.part.el?.classList.add('selected')
 }else{
   object.setAttribute('transform',`translate(${x} ${y}) rotate(48) scale(${.68*toolSize}) translate(0 -62)`)
   drag.root=nearRoot(p)
   if(drag.root)views.get(drag.root.slot).group.classList.add('target')
 }
}
function putDown(){
 const watered=drag?.watered
 clearTimeout(drag?.pourTimer)
 stopPour()
 if(drag?.object){
   drag.object.classList.remove('held')
   drag.object.setAttribute('transform',drag.home)
   for(const {root} of views.values())root.classList.remove('pruning')
 }
 $('carriedSeed').setAttribute('display','none')
 $('carriedFood').setAttribute('display','none')
 $('foodLayer').removeAttribute('visibility')
 clearToolPreview()
 drag=null
 window.dispatchEvent(new Event('garden-gesture-end'))
 // Auch bei Abbruch oder Übergang zum Pinch bereits verteiltes Wasser sichern.
 if(watered){drawGarden();save()}
}
function cancelGesture(){
 pointers.clear()
 putDown()
}
tools.onpointerdown=e=>{
 if(!ready||localState.restoring||e.button!==0||pointers.size>=2)return
 e.preventDefault()
 const start=position(e)
 pointers.set(e.pointerId,start)
 tools.setPointerCapture(e.pointerId)
 if(pointers.size===2){
   putDown()
   pinch()
   return
 }
 const object=e.target.closest('.object')
 drag={kind:object?.id??'field',start,anchor:toGarden(start),slop:e.pointerType==='touch'?12/tools.getScreenCTM().a:shelf?14:5,offset:e.pointerType==='touch'?shelf?90:48:0}
 if(mode==='menu'&&object?.id!=='can'){
   const choice=e.target.closest('[data-seed]')
   selectMode(null)
   if(!choice){
     drag.kind='dismiss'
     return
   }
   drag.kind='plant'
   drag.seed=Number(choice.dataset.seed)
   $('carriedSeed').setAttribute('href','#packet-'+drag.seed)
   $('carriedSeed').setAttribute('display','inline')
   aim(start)
   return
 }
 if(!object){
   if(mode===null&&vole?.nearFood(drag.anchor,Math.max(10,24/tools.getScreenCTM().a/camera.z))){
     drag.kind='feed'
     drag.relocate=true
   }
   if(mode==='can'&&spotAt(drag.anchor))startPour(e)
   return
 }
 if(object.id==='feed')return
 if(['can','seeds','pots'].includes(object.id))return
 selectMode(null)
 advanceGardenTime()
 drag.object=object
 drag.home=object.getAttribute('transform')
 if(object.id==='shears')for(const {root} of views.values())root.classList.add('pruning')
 object.classList.add('held')
 $('objects').insertBefore(object,$('seedMenu'))
}
tools.onpointermove=e=>{
 if(!pointers.has(e.pointerId)||!drag)return
 const point=position(e)
 pointers.set(e.pointerId,point)
 if(drag.pouring&&drag.started)return
 if(drag.pinch){
   const [a,b]=pointers.values()
   if(b)moveCamera(drag.anchor,middle(a,b),drag.ratio*distance(a,b))
   return
 }
 if(!drag.moved&&distance(point,drag.start)<drag.slop)return
 drag.moved=true
 if(drag.pouring)return
 if(drag.object||drag.kind==='plant'||drag.kind==='feed')aim(point)
 else if(drag.kind==='field'&&(camera.z>1||drag.anchor.y<145||camera.y>0))moveCamera(drag.anchor,point,camera.z)
}
function sowAt(p,seed){
 advanceGardenTime()
 const spot=shelf?spotAt(p):p
 if(!spot||!plantAt(garden,spot,speciesNames[seed]))return false
 selectMode(null)
 previous=null
 return true
}
function finishGesture(point){
 const {moved,cut,root,tip}=drag
 const kind=drag.relocate&&!moved?'field':drag.kind
 const p=toGarden(point)
 if(kind==='dismiss')return false
 if(kind==='feed'||kind==='field'&&mode==='feed'){
   if(kind==='feed'&&!moved){
     selectMode(mode==='feed'?null:'feed')
     return false
   }
   if(kind==='field'&&moved)return false
   const target=tip??p
   if(ground(target.x,target.y)<=1){
     vole.dropFood(target)
     selectMode(null)
   }
   return false
 }
 if(kind==='can'||kind==='seeds'){
   if(!moved)selectMode(kind==='seeds'?'menu':mode==='can'?null:'can')
   return false
 }
 if(kind==='pots'){
   if(!moved){selectMode(null);shelf.openPots()}
   return false
 }
 if(kind==='plant'){
   if(moved)return sowAt(tip,drag.seed)
   selectMode(drag.seed)
   return false
 }
 if(kind==='field'){
   if(mode==='can')return !drag.started&&!moved&&waterAt(p)
   if(Number.isInteger(mode))return !moved&&sowAt(p,mode)
   if(moved && (camera.z>1||drag.anchor.y<145||camera.y>0))return false
   const seed=nearRoot(p)
   if(seed?.plant.coveredAt===null){
     seed.plant.coveredAt=seed.age
     return true
   }
   if(moved)return false
   const hit=findPart(point,true)
   if(!hit){
     shelf?.touchWall(p)
     return false
   }
   if(hit.fan){
     touchMimosa(hit.e,hit.fan)
     return false
   }
   renewBerry(specimen(garden,hit.e),hit.part.f)
   if(shelf)eatSound()
   previous=null
 }else if(!moved)return false
 else if(kind==='shears'){
   if(!cut)return false
   previous=structuredClone(cut.e)
   cutPart(cut.e,cut.part)
   animals(a=>a.notice(tip,'cut'))
 }else if(kind==='shovel'){
   if(!root)return false
   previous=structuredClone(root)
   garden.plants.splice(garden.plants.indexOf(root),1)
   animals(a=>a.notice(shelf?{x:shelf.potOf(root).left,y:shelf.potOf(root).top}:root,'dig'))
   digSound()
 }
 return true
}
tools.onpointerup=e=>{
 if(!pointers.delete(e.pointerId)||!drag)return
 if(drag.pinch){
   if(!pointers.size)putDown()
   return
 }
 const point=position(e)
 if(distance(point,drag.start)>=drag.slop)drag.moved=true
 if((drag.object||drag.kind==='plant'||drag.kind==='feed')&&drag.moved)aim(point)
 const changed=finishGesture(point)
 putDown()
 if(changed){drawGarden();save()}
}
for(const name of ['pointercancel','lostpointercapture'])tools.addEventListener(name,e=>{
 if(pointers.has(e.pointerId))cancelGesture()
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
 return garden.lastSeen-saved.lastSeen>=6*hour && (garden.wet.length!==saved.wet.length || garden.beds.some((pot,i)=>
   pot.reserve!==saved.beds[i].reserve || pot.moisture.some((v,j)=>v!==saved.beds[i].moisture[j])))
}
function refreshGrowth(switching=false){
 if(!ready||drag||localState.restoring)return
 const lifting=garden.beds.some(recovering)
 const before=growthMilestone(garden),time=garden.bioTime
 advanceGardenTime()
 let seen=false
 if(!document.hidden)for(const e of garden.plants){
   const box=views.get(e.slot)?.group.getBoundingClientRect()
   if(!box||box.right<0||box.bottom<0||box.top>innerHeight||box.left>innerWidth)continue
   if(e.plant.stems){
     if(seeMeadow(e))seen=true
     continue
   }
   if(e.plant.species==='winde'){
     if(seeVine(e.plant,garden.calendar))seen=true
     continue
   }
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
 if(document.hidden){cancelGesture();setGrowthSpeed(1);audioPaused()}
 else refreshGrowth()
})
window.addEventListener('pagehide',()=>{cancelGesture();setGrowthSpeed(1);audioPaused()})
window.addEventListener('pageshow',()=>refreshGrowth())
