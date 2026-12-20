const $ = id => document.getElementById(id)
const add = (id, html) => $(id).insertAdjacentHTML('beforeend', html)
let seed = 42
function rand(){ seed = seed * 16807 % 2147483647; return seed / 2147483647 }
for(let i=0;i<75;i++){
  const x=rand()*610,y=rand()*460-200
  add('shade', '<ellipse rx="62" ry="21" transform="translate('+x+' '+y+') rotate('+ (rand()*110-80)+')"/>')
}
for(const [x,y,h] of [[794,385,95],[827,378,122],[1047,339,86],[1075,335,116],[1156,417,159],[1108,430,125]]){
  add('trees',`<path transform="translate(${x} ${y}) scale(${h/100})" d="M0 0Q-22 0 0-100Q23 0 0 0"/>`)
}
for(let i=0;i<390;i++){
  const soil=i<115
  add(soil?'crumbs':'flecks',`<ellipse cx="${soil?205+rand()*330:rand()*1400}" cy="${soil?469+rand()*58:565+rand()*345}" rx="${1+rand()*5}" ry="${1+rand()*2}" fill="${rand()<.5?'#fff0bc':'#522e20'}" opacity="${soil?.36:.14}"/>`)
}
const grain=$('grain')
grain.width=1620;grain.height=1080
const paper=grain.getContext('2d'), pixels=paper.createImageData(1620,1080)
for(let i=3;i<pixels.data.length;i+=4)pixels.data[i]=rand()*22
paper.putImageData(pixels,0,0)

function stem(d,w){
  for(const [color,width] of [['#415325',w+4],['#97ae4d',w],['#d5d878',w/4]])
    add('plant',`<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}"/>`)
}
stem('M366 491Q348 391 366 300T350 137',14)
stem('M359 423Q283 365 261 249M363 369Q443 311 460 206',9)
stem('M361 302L311 248M368 235L413 167M355 401L440 359M304 361L218 336',6)
const leaves=[]
function leaf(x,y,l,w,a,side,color){
  const veins=[21,39,57,74].map((u,i)=>`M${u} ${-8+i*i*1.7}q3 -13 15 ${-16+i*2}M${u} ${-8+i*i*1.7}q7 12 20 ${17-i}`).join('')
  const pose=`translate(${x} ${y}) scale(${side} 1)`
  const shape='M0 0C5-30 31-42 58-34S92-10 100 25Q92 21 76 24C51 30 10 23 0 0Z'
  add('plant',`<g transform="${pose} rotate(${a})"><g transform="scale(${l/100} ${w/60})">
    <path d="${shape}" fill="${color}" stroke="#354d23" stroke-width="3" vector-effect="non-scaling-stroke"/>
    <path d="M1 0C10-33 34-38 56-33Q83-27 98 21Q53-23 1 0" fill="#ebef85" opacity=".28"/>
    <path d="M0 0Q44-26 98 23" fill="none" stroke="#d8e887" stroke-width="2"/>
    <path d="${veins}" stroke="#dcea90" opacity=".6" stroke-width="1.2" fill="none"/>
    <path d="M14-17Q28-32 48-29" stroke="#faf8b2" opacity=".48" fill="none" stroke-width="3"/>
  </g></g>`)
  leaves.push({el:$('plant').lastElementChild,pose,a,x,y,l,w,side,bend:0})
}
const green=['#508239','#719936','#8eb63d','#407742','#a3c64a']
for(const [x,y,l,w,a,s,c] of [
 [350,158,103,66,-73,-1,2],[351,158,105,68,-57,1,4],
 [360,204,151,87,-35,-1,1],[410,173,124,73,-26,1,2],
 [262,260,112,70,-55,-1,2],[458,229,120,72,-58,1,1],
 [368,234,118,88,-8,1,3],[315,251,150,91,-17,-1,0],
 [265,283,142,87,3,-1,1],[460,239,153,95,1,1,2],
 [367,303,122,78,-55,-1,2],[434,302,126,80,2,1,0],
 [303,360,141,82,-15,-1,3],[220,337,108,71,32,-1,2],
 [357,362,138,92,-26,1,1],[355,360,130,80,-7,-1,2],
 [432,361,127,79,-17,1,3],[360,405,136,91,6,1,0],
 [357,425,135,86,8,-1,1],[354,405,93,77,51,-1,2]
])leaf(x,y,l,w,a,s,green[c])

const key='topf-1', statusText=document.querySelector('output')
let garden={schemaVersion:1,gardenId:'prototyp',revision:0,plants:[{id:'b1',species:'basilikum',x:366,y:491}],moisture:Array(17).fill(0),updated:0}
let db,ready=false,backup=null
function failed(){statusText.textContent='Lokales Speichern nicht verfügbar'}
try{
 const request=indexedDB.open('garten-demo',1)
 request.onupgradeneeded=()=>request.result.createObjectStore('states')
 request.onerror=failed
 request.onsuccess=()=>{
   db=request.result
   const read=db.transaction('states').objectStore('states').get(key)
   read.onerror=failed
   read.onsuccess=()=>{
     if(dirty||garden.revision)return failed()
     try {
       const raw=read.result ?? garden
       garden=loadGarden(raw,leaves)
       if(read.result?.schemaVersion===1)backup=read.result
       advanceClock(garden)
       paintSoil();showCuts()
       ready=true
       if(backup || garden.plants[0].shoots.length)save()
     } catch {
       statusText.textContent='Spielstand nicht lesbar. Original bleibt erhalten.'
     }
   }
 }
}catch{failed()}
function save(){
 if(!ready)return
 advanceClock(garden)
 garden.updated=Date.now();garden.revision++
 try{
   const tx=db.transaction('states','readwrite')
   tx.onabort=failed
   const store=tx.objectStore('states')
   if(backup){
     store.put(backup,key+'-original-v1')
     tx.oncomplete=()=>{backup=null}
   }
   store.put(garden,key)
 }catch{failed()}
}
function paintSoil(){
 $('wet').innerHTML=garden.moisture.map((v,i)=>v?`<ellipse cx="${210+i*20}" cy="${497+7*Math.sin(i*4)}" rx="${19+v*17}" ry="${10+v*19}" fill="#382119" opacity="${v*.71}"/>`:'').join('')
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
document.querySelector('button').onclick=e=>{
 sound=!sound;if(gain)gain.gain.value=Number(sound);e.currentTarget.setAttribute('aria-pressed',sound)
 $('waves').setAttribute('d',sound?'M16 8Q20 12 16 16M19 5Q26 12 19 19':'M17 9L23 15M23 9L17 15')
 enableAudio()
}
const can=$('can'),canvas=$('water'),ctx=canvas.getContext('2d')
function resize(){
 canvas.width=innerWidth*devicePixelRatio;canvas.height=innerHeight*devicePixelRatio
 const m=$('scene').getScreenCTM(),r=devicePixelRatio
 ctx.setTransform(m.a*r,0,0,m.d*r,m.e*r,m.f*r)
}
resize();window.addEventListener('resize',resize)
const point=e=>new DOMPoint(e.clientX,e.clientY).matrixTransform($('scene').getScreenCTM().inverse())
let drag=null,x=919,y=591,angle=0,dirty=false,previous=0,drops=[]
can.onpointerdown=e=>{
 if(!ready||cutting||drag||e.button!==0)return
 const p=point(e)
 drag={id:e.pointerId,dx:p.x-x,dy:p.y-y,x,y}
 can.setPointerCapture(e.pointerId);enableAudio()
 requestAnimationFrame(frame)
}
can.onpointermove=e=>{
 if(e.pointerId!==drag?.id)return
 const p=point(e)
 drag.x=p.x-drag.dx;drag.y=p.y-drag.dy
 if(e.clientX<0||e.clientX>=innerWidth||e.clientY<0||e.clientY>=innerHeight)finish()
}
function finish(){
 if(!drag)return
 drag=null
 if(dirty)save()
 dirty=false

}
for(const event of ['pointerup','pointercancel','lostpointercapture'])can.addEventListener(event,e=>{if(e.pointerId===drag?.id)finish()})
window.addEventListener('blur',finish)
document.addEventListener('visibilitychange',()=>{if(document.hidden)finish()})
let running=false
function frame(now){
 if(running&&now===previous)return
 const dt=Math.min(.04,(now-previous)/1000)
 previous=now
 const k=1-Math.exp(-dt*12)
 x+=((drag?.x??919)-x)*k;y+=((drag?.y??591)-y)*k
 const aimed=drag&&x<813&&x>422&&y<526
 angle+=((aimed?-36:0)-angle)*k
 const rad=angle*Math.PI/180
 const lifted=y+angle*3
 const tx=x-247*Math.cos(rad)+117*Math.sin(rad),ty=lifted-247*Math.sin(rad)-117*Math.cos(rad)
 const flow=aimed&&angle<-23&&ty<480
 can.setAttribute('transform',`translate(${x} ${lifted}) rotate(${angle})`)
 $('shadow').style.opacity=drag?.32:1

 if(flow){
   for(let i=0;i<dt*145;i++)drops.push({x:tx+rand()*24-12,y:ty,v:240+rand()*90,u:-60+rand()*56})
   const impact=tx-15
   if(impact>206&&impact<534){
     const index=Math.round((impact-210)/20)
     garden.moisture[index]=Math.min(1,garden.moisture[index]+dt*1.7)
     dirty=true;paintSoil()
   }
 }
 ctx.clearRect(-3000,-3000,7200,6900)
 ctx.lineCap='round'
 for(const d of drops){
   d.x+=dt*d.u;d.y+=dt*d.v;d.v+=dt*1200
   ctx.beginPath();ctx.moveTo(d.x,d.y);ctx.lineTo(d.x+d.u*.018,d.y+d.v*.018)
   ctx.lineWidth=5;ctx.strokeStyle='#398ea9aa';ctx.stroke()
   ctx.lineWidth=2;ctx.strokeStyle='#e5ffff';ctx.stroke()
 }
 if(drops.some(d=>d.y>=(d.x>200&&d.x<540?502:680)))impact()
 drops=drops.filter(d=>d.y<(d.x>200&&d.x<540?502:680))
 for(const b of leaves){
   if(b.el.style.display==="none")continue
   const a=b.a*Math.PI/180
   const bx=b.x+b.side*b.l*.62*Math.cos(a),by=b.y+b.l*.62*Math.sin(a)
   const hit=flow&&ty<by&&Math.abs(tx-12-bx)<b.l*.46
   if(hit && rand()<dt*3){
     const t=a+b.bend*Math.PI/180
     drops.push({x:b.x+b.side*(b.l*Math.cos(t)-b.w*.4*Math.sin(t)),
       y:b.y+b.l*Math.sin(t)+b.w*.4*Math.cos(t),v:15,u:0})
   }
   b.bend+=((hit?9+3*Math.sin(now*.022):0)-b.bend)*k
   b.el.setAttribute('transform',b.pose+' rotate('+(b.a+b.bend)+')')
 }
 running=!!drag||Math.abs(x-919)+Math.abs(y-591)+Math.abs(angle)>.05||drops.length>0
 if(running)requestAnimationFrame(frame)
}

const shears=$('shears'),undo=$('undo')
let cutting=null,selected=null,zoom=false
const ids=['crown-l','crown-r','upper-l','upper-r','shoot-l','shoot-r',
 'inner-r','inner-l','west','east','middle','east-low','west-low','west-tip',
 'front-r','front-l','east-tip','lower-r','lower-l','base']
leaves.forEach((b,i)=>b.id=ids[i])
const shootViews=new Map()
function renderShoots(){
 for(const shoot of garden.plants[0].shoots){
   // Der Ansatz eines jungen Seitentriebs wandert mit seinem Elterntrieb.
   const parent=shootViews.get(shoot.parent)?.pair[0]
   const {x,y}=parent ?? shoot
   const form=shootForm({...shoot,x,y},garden.bioTime)
   let view=shootViews.get(shoot.id)
   if(!view){
     add('plant','<g><path stroke="#405523" stroke-width="7" fill="none"/><path stroke="#9bbd46" stroke-width="4" fill="none"/></g>')
     view={stem:$('plant').lastElementChild,pair:[]}
     for(const part of form.pair){
       leaf(part.x,part.y,part.l,part.w,part.a,part.side,part.color)
       view.pair.push(leaves.at(-1))
     }
     shootViews.set(shoot.id,view)
   }
   const d=`M${x} ${y} Q${form.x} ${y} ${form.x} ${form.y}`
   for(const path of view.stem.children)path.setAttribute('d',d)
   view.pair.forEach((b,i)=>{
     Object.assign(b,form.pair[i])
     b.pose=`translate(${b.x} ${b.y}) scale(${b.side} 1)`
     b.el.setAttribute('transform',b.pose+' rotate('+(b.a+b.bend)+')')
     b.el.firstElementChild.setAttribute('transform',`scale(${b.l/100} ${b.w/60})`)
     b.el.querySelector('path').setAttribute('stroke-width',1.4+form.progress*1.4)
   })
 }
}
function refreshGrowth(){
 if(!ready||cutting||drag)return
 const shoots=garden.plants[0].shoots
 if(!shoots.some(s=>garden.bioTime<s.born+s.duration))return
 const before=garden.bioTime
 advanceClock(garden)
 renderShoots()
 if(shoots.some(s=>before<s.born+s.duration && garden.bioTime>=s.born+s.duration))save()
}
setInterval(refreshGrowth,5000)
document.addEventListener('visibilitychange',refreshGrowth)
window.addEventListener('pageshow',refreshGrowth)
function showCuts(){
 renderShoots()
 const cuts=garden.plants[0].cuts??=[]
 for(const b of leaves)b.el.style.display=cuts.includes(b.id)?'none':''
 undo.hidden=!cuts.length
}
undo.onclick=()=>{
 if(!ready||drag||cutting)return
 garden.plants[0].cuts.pop()
 const shoot=garden.plants[0].shoots.pop()
 const view=shootViews.get(shoot.id)
 view.stem.remove()
 for(const b of view.pair){
   b.el.remove()
   leaves.splice(leaves.indexOf(b),1)
 }
 shootViews.delete(shoot.id)
 showCuts();save()
}
function putBack(){
 shears.setAttribute('transform',zoom?'translate(709 495) scale(.86)':'translate(815 761)')
}
$('tools').onclick=e=>{
 if(e.target!==$('tools')||drag||cutting||running)return
 const p=point(e)
 if(!zoom&&(p.x>610||p.y>750||p.x<95))return
 zoom=!zoom
 for(const id of ['tools','scene'])$(id).setAttribute('viewBox',zoom?'0 0 850 602':'0 0 1200 850')
 can.style.display=zoom?'none':''
 $('shadow').style.display=zoom?'none':''
 putBack();resize()
}
function highlight(b){
 selected?.el.classList.remove('selected')
 selected=b
 selected?.el.classList.add('selected')
}
function moveShears(e){
 if(e.pointerId!==cutting?.id)return
 if(e.clientX<0||e.clientX>innerWidth||e.clientY<0||e.clientY>innerHeight)return endCut()
 const p=point(e)
 // Keep the cutting point clear of the hand.
 const sx=p.x-65,sy=p.y-14
 shears.setAttribute('transform','translate('+sx+' '+sy+') scale(.82)')
 const tip=new DOMPoint(sx-88,sy).matrixTransform($('scene').getScreenCTM())
 highlight([...leaves].reverse().find(b=>{
   if(b.el.style.display==='none')return false
   const path=b.el.querySelector('path')
   return path.isPointInFill(tip.matrixTransform(path.getScreenCTM().inverse()))
 }))
}
shears.onpointerdown=e=>{
 if(!ready||drag||cutting||e.button!==0)return
 cutting={id:e.pointerId}
 shears.setPointerCapture(e.pointerId)
 enableAudio()
}
shears.onpointermove=moveShears
function endCut(e){
 if(!cutting||(e?.pointerId!=null&&e.pointerId!==cutting.id))return
 const b=selected
 cutting=null
 highlight(null);putBack()
 if(!b||e?.type!=='pointerup')return
 const falling=b.el.cloneNode(true)
 const wrapper=document.createElementNS('http://www.w3.org/2000/svg','g')
 wrapper.append(falling)
 $('scene').append(wrapper)
 wrapper.style.transformOrigin=b.x+'px '+b.y+'px'
 const distance=(zoom?590:748)-b.y
 const animation=wrapper.animate([
   {transform:'translate(0,0) rotate(0deg)'},
   {transform:'translate(-42px,'+distance*.4+'px) rotate(-54deg)',offset:.48},
   {transform:'translate(21px,'+distance+'px) rotate(91deg)',opacity:0}
 ],{duration:1250,easing:'ease-in'})
 animation.onfinish=()=>wrapper.remove()
 impact(true)
 advanceClock(garden)
 garden.plants[0].cuts.push(b.id)
 garden.plants[0].shoots.push(newShoot(garden,b))
 showCuts();save()
}
for(const event of ['pointerup','pointercancel','lostpointercapture'])shears.addEventListener(event,endCut)
window.addEventListener('blur',endCut)
document.addEventListener('visibilitychange',()=>{if(document.hidden)endCut()})
