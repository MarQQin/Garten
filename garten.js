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
       garden=stored === undefined ? createGarden(instanceId,sound) : loadGarden(stored,instanceId)
       const before=growthMilestone(garden)
       advanceClock(garden)
       drawGarden()
       ready=true
       localState.loaded=true
       const matured=growthMilestone(garden)!==before
       if(stored && (matured || waterCheckpoint(stored)))save()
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
let drag=null,previous=null,displayed
const views=new Map()
const entryAt=slot=>garden.plants.find(e=>e.slot===slot)
makePackets()
const seedLabels=['Basilikum','Kapuzinerkresse','Walderdbeere','Prunkwinde',...Object.values(meadow).map(type=>type.name)]
for(const [i,label] of seedLabels.entries()){
 add('seedChoices',`<g data-seed="${i}" transform="translate(${140+190*(i%5)} ${i<5?712:501})">
   <rect x="-92" y="-78" width="184" height="182" fill="transparent"/>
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
 $('seedMenu').setAttribute('display',mode==='menu'?'inline':'none')
 $('seedCover').setAttribute('display',chosen?'none':'inline')
 if(chosen)$('selectedPacket').setAttribute('href','#packet-'+mode)
 else $('selectedPacket').removeAttribute('href')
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
 $('vineIcon').innerHTML=`<g transform="translate(-24 49)">${vineLeaf(.9,-15,'#4c9346')}</g><g transform="translate(5 32) scale(1.1)">${trumpet('#6840cc')}</g>`
 $('berryIcon').innerHTML=`<g transform="translate(0 26) scale(1.2)">${berryHead(100)}</g>`
}
landscape()
function paintWater(){
 $('wet').innerHTML=garden.wet.map(({x,y,amount})=>
   `<path transform="translate(${x} ${y}) rotate(${Math.sin(x)*17}) scale(${.45+amount*.7})" opacity="${Math.sqrt(amount)}" d="M-47-4Q-44-16-25-14Q-9-29 9-19Q23-23 30-12Q57-9 44 6Q49 14 31 13Q22 26 4 20Q-13 27-27 15Q-50 14-47-4Z"/>`
 ).join('')
}

function drawGarden(){
 if(displayed!==garden){
   displayed=garden
   previous=null
   $('soundOption').checked=garden.settings.sound
   setSound(garden.settings.sound)
 }
 undo.hidden=!previous
 views.clear()
 paintWater()
 const layer=$('plots')
 layer.replaceChildren()
 for(const e of [...garden.plants].sort((a,b)=>a.y-b.y)){
   const {slot,x,y}=e
   const i=speciesNames.indexOf(e.plant.species)
   const wild=!!e.plant.stems
   const smallSeed=(i===1||wild) && seedStage(e.plant,e.age)!=='sprout'
   const maxHeight=e.plant.species==='sonnenblume'?290:205
   const factor=smallSeed?.93:
     wild?Math.min(1,(y-12)/maxHeight):
     i===3?Math.min(.95,(y-49)/306):[.34,.32,.49][i]*(.83+y/2700)
   const tilt=smallSeed?0:Math.sin(x+y)*5
   add('plots',`<g transform="translate(${x} ${y})">
     <path d="M-68 3Q-37-15-7-9Q42-34 65-1Q21 17-68 3" fill="#442715" opacity=".32" transform="scale(${smallSeed?.32:1})"/>
     <g transform="rotate(${tilt}) scale(${factor}) translate(${i===0?'-366 -491':'0 0'})">
       <g class="${['plant','seedling','berry','vine'][i]??'meadow'}"></g>
     </g></g>`)
   const group=layer.lastElementChild
   const root=group.lastElementChild.firstElementChild
   const hit=wild?meadowView(root,e,garden.beds[slot]):
     i===3?vineView(root,e,garden.beds[slot],garden.calendar):
     [basilView,cressView,berryView][i](root,specimen(garden,e))
   views.set(slot,{group,root,hit})
 }
}
function cutPart(entry,b){
 if(entry.plant.stems){
   const stem=entry.plant.stems[b.i]
   stem.cutAt=entry.age
   stem.seenAt=null
   impact(true)
   return
 }
 if(entry.plant.species==='winde'){
   trimVine(entry,b)
   impact(true)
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
 impact(true)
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
function moveCamera(anchor,center,zoom){
 const z=Math.min(5,Math.max(1,zoom))
 const limit=(v,size)=>Math.max(size*(1-z),Math.min(0,v))
 Object.assign(camera,{z,x:limit(center.x-anchor.x*z,1200),y:Math.max(850*(1-z),Math.min(520*z,center.y-anchor.y*z))})
 $('world').setAttribute('transform',`translate(${camera.x} ${camera.y}) scale(${z})`)
 const skyPan=Math.max(0,camera.y/z)
 $('objects').style.opacity=Math.max(0,1-skyPan/240)
 $('objects').style.pointerEvents=skyPan>120?'none':''
 window.dispatchEvent(new CustomEvent('garden-camera',{detail:skyPan}))
}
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
 if(ground(p.x,p.y)>1)return false
 enableAudio()
 advanceGardenTime()
 moisten(p)
 impact()
 for(let i=0;i<9;i++){
   const dx=(Math.random()-.5)*52,dy=(Math.random()-.5)*16
   const start=110/camera.z
   add('drops',`<path transform="translate(${p.x+dx} ${p.y+dy})" d="M0-6Q-5 3 0 4Q5 3 0-6" fill="#bfeaff" stroke="#548e9e" stroke-width=".8"/>`)
   const drop=$('drops').lastElementChild
   const move=(x,y)=>`translate(${x}px,${y}px)`
   drop.animate([
     {transform:move(p.x,p.y-start)},
     {transform:move(p.x+dx,p.y+dy),offset:.76},
     {transform:move(p.x+dx*1.25,p.y+dy-8),opacity:0}
   ],{duration:350,easing:'ease-in'}).onfinish=()=>drop.remove()
 }
 return true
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
 if(kind==='plant'){
   const ok=roomFor(garden,p,speciesNames[drag.seed])
   $('carriedSeed').setAttribute('transform',`translate(${x+52} ${y-56}) rotate(-27) scale(.62)`)
   // Eine einzige Vorschau in Bildschirmkoordinaten, unabhängig vom Beet-Zoom.
   const matrix=tools.getScreenCTM()
   const screen=new DOMPoint(x,y).matrixTransform(matrix)
   ghost.style.transform=`translate3d(${screen.x}px,${screen.y}px,0) scale(${matrix.a})`
   ghost.classList.toggle('blocked',!ok)
   ghost.setAttribute('display','block')
 }else if(kind==='shears'){
   object.setAttribute('transform',`translate(${x+72} ${y}) scale(.68)`)
   drag.cut=findPart({x,y},false)
   drag.cut?.part.el?.classList.add('selected')
 }else{
   object.setAttribute('transform',`translate(${x} ${y}) rotate(48) scale(1.36) translate(0 -62)`)
   drag.root=nearRoot(p)
   if(drag.root)views.get(drag.root.slot).group.classList.add('target')
 }
}
function putDown(){
 if(drag?.object){
   drag.object.classList.remove('held')
   drag.object.setAttribute('transform',drag.home)
   for(const {root} of views.values())root.classList.remove('pruning')
 }
 $('carriedSeed').setAttribute('display','none')
 clearToolPreview()
 drag=null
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
 drag={kind:object?.id??'field',start,anchor:toGarden(start),slop:e.pointerType==='touch'?12/tools.getScreenCTM().a:5,offset:e.pointerType==='touch'?48:0}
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
 if(!object)return
 enableAudio()
 if(object.id==='can'||object.id==='seeds')return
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
 if(drag.pinch){
   const [a,b]=pointers.values()
   if(b)moveCamera(drag.anchor,middle(a,b),drag.ratio*distance(a,b))
   return
 }
 if(!drag.moved&&distance(point,drag.start)<drag.slop)return
 drag.moved=true
 if(drag.object||drag.kind==='plant')aim(point)
 else if(drag.kind==='field'&&(camera.z>1||drag.anchor.y<145||camera.y>0))moveCamera(drag.anchor,point,camera.z)
}
function sowAt(p,seed){
 advanceGardenTime()
 if(!plantAt(garden,p,speciesNames[seed]))return false
 selectMode(null)
 previous=null
 return true
}
function finishGesture(point){
 const {kind,moved,cut,root,tip}=drag
 const p=toGarden(point)
 if(kind==='dismiss')return false
 if(kind==='can'||kind==='seeds'){
   if(!moved)selectMode(kind==='seeds'?'menu':mode==='can'?null:'can')
   return false
 }
 if(kind==='plant'){
   if(moved)return sowAt(tip,drag.seed)
   selectMode(drag.seed)
   return false
 }
 if(kind==='field'){
   if(mode==='can')return !moved&&waterAt(p)
   if(Number.isInteger(mode))return !moved&&sowAt(p,mode)
   if(moved && (camera.z>1||drag.anchor.y<145||camera.y>0))return false
   const seed=nearRoot(p)
   if(seed?.plant.coveredAt===null){
     seed.plant.coveredAt=seed.age
     return true
   }
   if(moved)return false
   const hit=findPart(point,true)
   if(!hit)return false
   if(hit.fan){
     touchMimosa(hit.e,hit.fan)
     return false
   }
   renewBerry(specimen(garden,hit.e),hit.part.f)
   previous=null
 }else if(!moved)return false
 else if(kind==='shears'){
   if(!cut)return false
   previous=structuredClone(cut.e)
   cutPart(cut.e,cut.part)
 }else if(kind==='shovel'){
   if(!root)return false
   previous=structuredClone(root)
   garden.plants.splice(garden.plants.indexOf(root),1)
   impact(true)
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
 if((drag.object||drag.kind==='plant')&&drag.moved)aim(point)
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
 if(document.hidden){cancelGesture();setGrowthSpeed(1)}
 else refreshGrowth()
})
window.addEventListener('pagehide',()=>setGrowthSpeed(1))
window.addEventListener('pageshow',()=>refreshGrowth())
