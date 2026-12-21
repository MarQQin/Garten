const $ = id => document.getElementById(id)
const add = (id, html) => $(id).insertAdjacentHTML('beforeend', html)
let seed = 42
function rand(){ seed = seed * 16807 % 2147483647; return seed / 2147483647 }
for(const [x,y,h] of [[794,385,95],[827,378,122],[1047,379,101],[1075,375,142],[1156,417,159],[1108,430,125]]){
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

function stem(d,w,branch){
  const target=branch?'stem-'+branch:'plant'
  if(branch)add('plant',`<g id="${target}" data-branch="${branch}"></g>`)
  for(const [color,width] of [['#415325',w+4],['#97ae4d',w],['#d5d878',w/4]])
    add(target,`<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}"/>`)
}
stem('M366 491Q348 391 366 300',14)
stem('M359 423Q320 393 304 361M363 369Q410 333 433 302',9)
stem('M355 401L440 359',6)
stem('M366 300Q384 209 350 137M366 300L311 248M368 235L413 167',12,'a')
stem('M304 361Q273 306 261 249M304 361L218 336',9,'b')
stem('M433 302Q454 250 460 206',9,'c')
const stemTargets=stemNodes.map(node=>{
  add('plant',`<g class="stemTarget" transform="translate(${node.x} ${node.y})">
    <circle r="22" fill="#784830" stroke="#fff6c9" stroke-width="3"/>
    <path d="M0 -15V15" stroke="#c9dc7a" stroke-width="7"/>
    <path d="M-15 5L15-5" stroke="white" stroke-width="4"/></g>`)
  return {...node,el:$('plant').lastElementChild,stem:true}
})
const leaves=[]
function leafAngle(b){
 return b.a+droop(garden.pots[0])*24
}
function poseLeaf(b){
 b.el.setAttribute('transform',b.pose+' rotate('+(leafAngle(b)+b.bend)+')')
}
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
  poseLeaf(leaves.at(-1))
}
function drawGarden(){
 positionTerrace()
 drawStrawberry()
 choosingSeed=false
 showSowing()
 for(const b of leaves)b.el.remove()
 for(const view of shootViews.values()){
   view.stem.remove()
   view.extension?.remove()
   view.tip?.el.remove()
 }
 leaves.length=0
 shootViews.clear()
 const basil=garden.plants[0]
 const {hidden}=visibleBasil(basil)
 for(const node of stemNodes)$('stem-'+node.id).style.display=hidden.has(node.id)?'none':''
 for(const b of garden.plants[0].leaves){
   if(hidden.has(b.id))continue
   leaf(b.x,b.y,b.l,b.w,b.a,b.side,b.color)
   leaves.at(-1).id=b.id
   const branch=stemNodes.find(n=>n.leaves.includes(b.id))
   if(branch)leaves.at(-1).el.dataset.branch=branch.id
 }
 paintSoil()
 showCuts()
 $('soundOption').checked=garden.settings.sound
 setSound(garden.settings.sound)
}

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
function paintSoil(){
 garden.pots.forEach((pot,index)=>{
   const step=(soilWidths[index]-6)/8
   const cx=pot.id==='topf'?370:0,cy=pot.id==='topf'?492:0
   $(soilGroups[pot.id]).innerHTML=pot.moisture.map((v,i)=>v?`<ellipse cx="${cx+(i-8)*step}" cy="${cy+5+7*Math.sin(i*4)}" rx="${19+v*17}" ry="${10+v*19}" fill="#382119" opacity="${v*.71}"/>`:'').join('')
 })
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
const can=$('can'),canvas=$('water'),ctx=canvas.getContext('2d')
function resize(){
 canvas.width=innerWidth*devicePixelRatio;canvas.height=innerHeight*devicePixelRatio
 const m=$('scene').getScreenCTM(),r=devicePixelRatio
 ctx.setTransform(m.a*r,0,0,m.d*r,m.e*r,m.f*r)
}
resize();window.addEventListener('resize',resize)
const point=e=>new DOMPoint(e.clientX,e.clientY).matrixTransform($('scene').getScreenCTM().inverse())
const canHome=sceneObjects.find(o=>o.id==='kanne')
let drag=null,x=canHome.x,y=canHome.y,angle=0,dirty=false,previous=0,drops=[]
can.onpointerdown=e=>{
 if(!ready||cutting||drag||sowing||localState.restoring||e.button!==0)return
 if(choosingSeed){choosingSeed=false;showSowing()}
 const p=point(e)
 drag={id:e.pointerId,dx:Math.max(-30,Math.min(30,p.x-x)),dy:Math.max(-40,Math.min(40,p.y-y)),x,y}
 can.setPointerCapture(e.pointerId);enableAudio()
 requestAnimationFrame(frame)
}
can.onpointermove=e=>{
 if(e.pointerId!==drag?.id)return
 const p=point(e)
 drag.x=p.x-drag.dx+Math.max(0,p.x-915)*.89;drag.y=p.y-drag.dy
 if(e.clientX<0||e.clientX>=innerWidth||e.clientY<0||e.clientY>=innerHeight)finish()
}
function finish(){
 if(!drag)return
 const watered=drag.watered
 drag=null
 if(dirty){
   save()
   paintSoil()
   renderShoots()
   for(const b of leaves)poseLeaf(b)
   if(garden.plants[1]?.wateredAt!=null)drawNasturtium()
   drawStrawberry()
 }
 dirty=false
 if(watered)seedFeedback()
}
for(const event of ['pointerup','pointercancel','lostpointercapture'])can.addEventListener(event,e=>{if(e.pointerId===drag?.id)finish()})
window.addEventListener('blur',finish)
document.addEventListener('visibilitychange',()=>{if(document.hidden)finish()})
let running=false
function potAt(px,margin=0){
 return garden.pots.findIndex((pot,i)=>Math.abs(px-pot.x)<=soilWidths[i]+margin)
}
function landing(d){
 const index=potAt(d.x)
 return index===-1?710:garden.pots[index].y+10
}
function frame(now){
 if(running&&now===previous)return
 const dt=Math.min(.04,(now-previous)/1000)
 previous=now
 const k=1-Math.exp(-dt*12)
 x+=((drag?.x??canHome.x)-x)*k;y+=((drag?.y??canHome.y)-y)*k
 const aimed=drag&&potAt(x-217,42)>=0&&y<543&&Math.abs(drag.x-x)<75
 angle+=((aimed?-36:0)-angle)*k
 const rad=angle*Math.PI/180
 const scale=.75
 const lifted=y+angle*3*scale
 const tx=x+scale*(-247*Math.cos(rad)+117*Math.sin(rad)),ty=lifted-scale*(247*Math.sin(rad)+117*Math.cos(rad))
 const target=potAt(tx-15)
 const flow=aimed&&angle<-23&&ty<(garden.pots[target]?.y??510)-12
 const rest=drag?0:Math.max(0,1-(Math.abs(x-canHome.x)+Math.abs(y-canHome.y)+Math.abs(angle))/180)
 can.setAttribute('transform',`translate(${x+rest*50} ${lifted+rest*104}) rotate(${angle}) scale(${scale-rest*.25})`)
 $('shadow').style.opacity=drag?.1:.34

 if(flow){
   for(let i=0;i<dt*145;i++)drops.push({x:tx+rand()*24-12,y:ty,v:240+rand()*90,u:-60+rand()*56})
   if(target!==-1){
     const cell=Math.round(8+8*(tx-15-garden.pots[target].x)/soilWidths[target])
     if(waterPot(garden,target,cell,dt*1.7,growthSpeed)){
       drag.watered=true
       showSowing()
     }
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
 if(drops.some(d=>d.y>=landing(d)))impact()
 drops=drops.filter(d=>d.y<landing(d))
 sprinkleShields(flow,tx-12,ty,dt,k,now)
 for(const b of leaves){
   if(b.el.style.display==="none")continue
   const a=leafAngle(b)*Math.PI/180
   const baseX=(b.x-370)*basilFit+garden.pots[0].x,baseY=((b.y-491)*basilScale-1)*basilFit+garden.pots[0].y
   const bx=baseX+b.side*b.l*.62*Math.cos(a)*basilFit,by=baseY+basilScale*b.l*.62*Math.sin(a)*basilFit
   const hit=flow&&ty<by&&Math.abs(tx-12-bx)<b.l*.46*basilFit
   if(hit && rand()<dt*3){
     const t=a+b.bend*Math.PI/180
     drops.push({x:baseX+b.side*(b.l*Math.cos(t)-b.w*.4*Math.sin(t))*basilFit,
       y:baseY+basilScale*(b.l*Math.sin(t)+b.w*.4*Math.cos(t))*basilFit,v:15,u:0})
   }
   b.bend+=((hit?9+3*Math.sin(now*.022):0)-b.bend)*k
   poseLeaf(b)
 }
 running=!!drag||Math.abs(x-canHome.x)+Math.abs(y-canHome.y)+Math.abs(angle)>.05||drops.length>0
 if(running)requestAnimationFrame(frame)
}

const shears=$('shears'),undo=$('undo')
let cutting=null,selected=null,zoom=false

const shootViews=new Map()
let basilScale=.86
const fraction=n=>Math.min(1,Math.max(0,n))
function basilSpike(season,time){
 const growth=fraction((time-season.bud)/(24*hour))
 const hours=season.seenAt===null?0:(time-season.seenAt)/hour
 const height=24+69*growth
 const tilt=season.lean*.48
 const mature=fraction((hours-72)/40)
 const stalk=`M0 1Q0 ${-height*.58} ${tilt} ${-height}`
 let html=`<path d="${stalk}" stroke="#435124" stroke-width="7" fill="none"/>
   <path d="${stalk}" stroke="${mature>.5?'#cf9f56':'#b7ce63'}" stroke-width="3" fill="none"/>`
 for(let i=0;i<6;i++){
   const t=.23+i*.15
   const open=season.seenAt===null?0:fraction((hours+4-i*8)/8)*fraction((72+i*5-hours)/18)
   const seed=fraction((hours-60-i*5)/24)
   for(const side of [-1,1]){
     html+=`<g transform="translate(${tilt*t*t} ${-height*t}) scale(${side*(.5+.5*growth)} ${.5+.5*growth})" stroke-width="1.7">
       <path d="M0 3Q5-6 14-8Q13 4 0 3Z" fill="${seed>.55?'#be985a':'#94b84a'}" stroke="#51622d"/>
       <ellipse cx="8" cy="-5" rx="4" ry="6" transform="rotate(38 8 -5)" fill="${seed>.65?'#65402c':'#e1eba0'}" stroke="#697734"/>
       ${open>0?`<g transform="translate(8 -5) scale(${open})">
         <path d="M-3 2Q-6-8 0-12Q5-16 8-10L8-5Q16-9 17-3Q22 2 15 5Q15 12 8 10Q3 11-3 2Z" fill="#fffef4" stroke="#957e88"/>
         <path d="M1 0Q9 0 12 5L6 5Z" fill="#d8b6d2" stroke="none"/>
         <path d="M1 0L9-3M0-2L6-6" stroke="#ad8c70"/><circle cx="9" cy="-3" r="2" fill="#ffd458" stroke="none"/>
       </g>`:''}</g>`
   }
 }
 html+=`<circle class="tipTarget" cx="${tilt*.4}" cy="${-height*.55}" r="27" fill="none" stroke="#fff4b5" stroke-dasharray="5 5"/>`
 return {html,height}
}

function renderBasilSeason(view,shoot,form,season){
 const time=garden.bioTime
 const active=shoot.pinchedAt==null
 // Ein neuer Knoten lässt das vorherige Blattpaar eine Etage tiefer rücken.
 const stamp=[season.round,season.start,season.count,season.seenAt,Math.floor(time/soilStep)].join('/')
 if(view.stamp===stamp)return
 view.stamp=stamp
 for(const leaf of view.fresh??[]){
   leaf.el.remove()
   leaves.splice(leaves.indexOf(leaf),1)
 }
 view.fresh=[]
 view.extension?.remove()
 view.tip?.el.remove()
 view.tip=null
 const tag=el=>{
   el.dataset.shoot=shoot.id
   if(view.stem.dataset.branch)el.dataset.branch=view.stem.dataset.branch
 }
 if(!active)return
 const nodes=season.nodes
 const length=nodes.length?Math.min(2,season.count-1+fraction((time-nodes.at(-1).born)/(5*hour))):0
 const x=form.x+Math.max(121-form.x,Math.min(560-form.x,season.lean*1.2))*length/2
 const y=form.y-length*19
 const d=`M${form.x} ${form.y}Q${form.x} ${y} ${x} ${y}`
 add('plant',`<g><path d="${d}" stroke="#405523" stroke-width="7" fill="none"/>
   <path d="${d}" stroke="#aacc56" stroke-width="3.5" fill="none"/></g>`)
 view.extension=$('plant').lastElementChild
 tag(view.extension)
 for(const [i,node] of nodes.entries()){
   const pos=nodes.length===1?1:(i?1:.55)
   const growth=fraction((time-node.born)/(5*hour))
   const age=node.number===(season.round?4:3)?
     (season.seenAt===null?0:fraction((time-season.seenAt-72*hour)/(24*hour))):
     fraction((time-node.born-season.period*1.55)/(.45*season.period))
   if(age===1)continue
   for(const side of [-1,1]){
     const id='pick:'+shoot.id+':'+season.round+':'+node.number+':'+(side<0?'l':'r')
     if(garden.plants[0].cuts.includes(id))continue
     const size=node.size*(.18+.82*growth)*(1-age*.26)
     leaf(form.x+(x-form.x)*pos*pos,form.y+(y-form.y)*pos,size,size*.6,
       -node.angle-36*(1-growth)+age*46,side,age>.65?'#d8b753':age>.3?'#b2b64d':side<0?'#78a935':'#a4c948')
     const b=leaves.at(-1)
     Object.assign(b,{id,seasonal:true})
     tag(b.el)
     view.fresh.push(b)
   }
 }
 if(season.round && time<season.start+4*hour)return
 view.tip=createTip(shoot)
 tag(view.tip.el)
 Object.assign(view.tip,{x,y,height:44})
 view.tip.el.setAttribute('transform',`translate(${x} ${y})`)
 if(time>=season.bud){
   const spike=basilSpike(season,time)
   view.tip.el.innerHTML=spike.html
   view.tip.el.classList.add('basilSpike')
   view.tip.height=spike.height
 }
}
function createTip(axis){
 add('plant',`<g class="tip" stroke="#3c612b" stroke-width="2.5">
   <path d="M0 1V-21" fill="none" stroke-width="6"/>
   <path d="M0-9Q-23-12-19-37Q1-34 0-9" fill="#b8d94b"/>
   <path d="M0-11Q-9-34 11-44Q22-21 0-11" fill="#c9e85c"/>
   <path d="M-14-29L0-12L9-35" stroke="#fff6a6" fill="none" stroke-width="2"/>
   <circle class="tipTarget" cy="-22" r="27" fill="none" stroke="#fff4b5" stroke-dasharray="5 5"/>
 </g>`)
 return {id:axis.id,el:$('plant').lastElementChild,tip:true}
}
function renderShoots(){
 const basil=garden.plants[0]
 const age=(garden.bioTime-basil.life.since)/hour
 basilScale=.86-.14*fraction((age-24)/72)
 $('plant').setAttribute('transform',`translate(0 ${491*(1-basilScale)}) scale(1 ${basilScale})`)
 for(const [i,id] of ['base','lower-l','lower-r'].entries()){
   const b=leaves.find(l=>l.id===id)
   if(!b)continue
   const yellow=fraction((age-120-i*48)/24)
   b.el.querySelector('path').setAttribute('fill',yellow>.65?'#d7af47':yellow>.25?'#abae43':basil.leaves.find(l=>l.id===id).color)
   b.el.style.display=yellow===1 || basil.cuts.includes(id)?'none':''
 }
 let added=false
 for(const shoot of visibleBasil(basil).shoots){
   if(restingStem(shoot,garden.bioTime) && !basil.cuts.some(id=>id===shoot.id+'-l'||id===shoot.id+'-r'))continue
   // Der Ansatz eines jungen Seitentriebs wandert mit seinem Elterntrieb.
   const parent=shootViews.get(shoot.parent)?.pair[0]
   const {x,y}=parent ?? shoot
   const form=shootForm({...shoot,x,y},garden.bioTime)
   let view=shootViews.get(shoot.id)
   if(!view){
     added=true
     add('plant','<g><path stroke="#405523" stroke-width="7" fill="none"/><path stroke="#9bbd46" stroke-width="4" fill="none"/></g>')
     const stem=$('plant').lastElementChild
     view={stem,pair:[],parent:shoot.parent,target:{id:shoot.id,el:stem,stem:true,branch:true}}
     for(const part of form.pair){
       leaf(part.x,part.y,part.l,part.w,part.a,part.side,part.color)
       view.pair.push(leaves.at(-1))
     }
     shootViews.set(shoot.id,view)
     if(shoot.pinchedAt===null && axisDepth(shoot.id)<3)view.tip=createTip(shoot)
     const branch=shoot.source ? leaves.find(b=>b.id===shoot.source)?.el.dataset.branch : shoot.id[0]
     for(const el of [view.stem,...view.pair.map(b=>b.el),view.tip?.el]){
       if(!el)continue
       el.dataset.shoot=shoot.id
       if(branch)el.dataset.branch=branch
     }
   }
   const season=basil.life.tips.find(t=>t.id===shoot.id)
   if(season){
     renderBasilSeason(view,shoot,form,season)
     added=true
   }else if(view.tip){
     Object.assign(view.tip,{x:form.x,y:form.y})
     view.tip.el.setAttribute('transform',`translate(${form.x} ${form.y})`)
   }
   const cy=y+(form.y-y)*.32
   const d=`M${x} ${y} Q${form.x} ${cy} ${form.x} ${form.y}`
   Object.assign(view.target,{x,y,cy,endX:form.x,endY:form.y})
   for(const path of view.stem.children)path.setAttribute('d',d)
   view.pair.forEach((b,i)=>{
     Object.assign(b,form.pair[i])
     b.pose=`translate(${b.x} ${b.y}) scale(${b.side} 1)`
     poseLeaf(b)
     b.el.firstElementChild.setAttribute('transform',`scale(${b.l/100} ${b.w/60})`)
     b.el.querySelector('path').setAttribute('stroke-width',1.4+form.progress*1.4)
   })
 }
 // Die Schere muss auch zwischen überlappenden Blättern die Spitzen erreichen.
 if(added)for(const view of shootViews.values()){
   if(view.tip && view.tip.el.nextSibling)$('plant').append(view.tip.el)
 }
 if(added)for(const target of stemTargets)$('plant').append(target.el)
 for(const target of stemTargets)target.el.style.display=branchParts(target).length?'':'none'
}
let growthSpeed=1
let growthTimer=setInterval(refreshGrowth,5000)
// Nur während der Erholung braucht die normale Ansicht häufigere Updates.
setInterval(()=>{
 if(ready && growthSpeed===1 && garden.pots.some(recovering))refreshGrowth()
},500)
// Vor der 12-Stunden-Grenze einen veränderten Wasserstand sichern.
// Sonst könnte ein Neustart ausgetrocknete Erde wieder feucht machen.
function waterCheckpoint(saved){
 return garden.lastSeen-saved.lastSeen>=6*hour && garden.pots.some((pot,i)=>
   pot.reserve!==saved.pots[i].reserve || pot.moisture.some((v,j)=>v!==saved.pots[i].moisture[j]))
}
function refreshGrowth(switching=false){
 if(!ready||cutting||drag||sowing||moving||localState.restoring)return
 const plant=garden.plants[1]
 const growing=plant && plant.wateredAt!==null && (
   plant.leaves.some(l=>garden.kresseTime<plant.wateredAt+plant.germination+l.delay+l.duration) ||
   plant.flowers.some(f=>f.seenAt===null || garden.kresseTime<f.seenAt+156*hour))
 const soil=garden.pots[0].moisture
 const angles=garden.pots.map(droop)
 const before=growthMilestone(garden)
 advanceGardenTime()
 const seenBasil=!document.hidden && observeBasil(garden)
 const observed=(!zoom && !document.hidden && observeFlowers(plant,garden.kresseTime)) || seenBasil
 const berrySeen=!zoom && !document.hidden && !arranging && observeBerries(garden)
 const changed=soil!==garden.pots[0].moisture
 const matured=growthMilestone(garden)!==before
 if(changed || matured || visibleBasil(garden.plants[0]).shoots.some(s=>garden.bioTime<s.born+s.duration))renderShoots()
 const lifted=i=>angles[i]!==droop(garden.pots[i])
 if(changed)paintSoil()
 if(changed || lifted(0))for(const b of leaves)poseLeaf(b)
 if(growing || ((changed || matured || lifted(1)) && plant?.wateredAt!=null))drawNasturtium()
 if(changed || matured || berrySeen || lifted(2))drawStrawberry()
 if(matured)undo.hidden=!garden.plants[0].cuts.length && !plant?.cuts.length
 const saved=localState.saved
 if(saved && (observed || berrySeen || matured || waterCheckpoint(saved) ||
   (growthSpeed>1 && (switching || garden.bioTime-saved.bioTime>=6*hour))))save()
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
   if($('growthControls').hidden||document.hidden||!ready||cutting||drag||sowing||localState.restoring)return
   setGrowthSpeed(Number(button.value))
   seedFeedback()
 }
}
function showCuts(){
 const cuts=garden.plants[0].cuts??=[]
 for(const b of leaves)b.el.style.display=cuts.includes(b.id)?'none':''
 renderShoots()
 undo.hidden=!cuts.length && !garden.plants[1]?.cuts.length
}
undo.onclick=()=>{
 if(!ready||drag||cutting||sowing)return
 const [basil,kresse]=garden.plants
 if(kresse?.cuts.at(-1)?.after===basil.cuts.length)kresse.cuts.pop()
 else if(basil.cuts.length)undoBasilCut(basil)
 drawGarden();save()
}
function putBack(){
 const home=sceneObjects.find(o=>o.id==='schere')
 const p=garden.pots[0]
 shears.setAttribute('transform',zoom?`translate(${620+p.x-280} ${495+p.y-492}) scale(.86)`:`translate(${home.x-95} ${home.y})`)
}
$('tools').onclick=e=>{
 if(!ready||arranging||e.target!==$('tools')||drag||cutting||sowing||running)return
 if(choosingSeed){choosingSeed=false;showSowing();return}
 const p=point(e)
 const basil=garden.pots[0]
 if(!zoom&&(Math.abs(p.x-basil.x)>230||p.y>basil.y+255))return
 zoom=!zoom
 setGardenView()
}
function highlight(b){
 if(selected===b)return
 if(selected?.stem)for(const el of branchParts(selected))el.classList.remove('prunePreview')
 selected?.el.classList.remove('selected','branchSelected')
 selected=b
 selected?.el.classList.add(b.branch?'branchSelected':'selected')
 if(b?.stem)for(const el of branchParts(b))el.classList.add('prunePreview')
}
function branchParts(node){
 if(node.branch){
   // Eltern stehen vor ihren Kindern, auch bei Austrieb nach einem Blattschnitt.
   const ids=new Set([node.id])
   for(const [id,view] of shootViews)if(ids.has(view.parent))ids.add(id)
   return [...$('plant').children].filter(el=>ids.has(el.dataset.shoot) && el.style.display!=='none')
 }
 return [...$('plant').children].filter(el=>el.dataset.branch===node.id && el.style.display!=='none')
}
function branchAt(point){
 // Dieselbe quadratische Kurve wie im SVG, ohne die gemeinsamen Ansatzpunkte.
 let closest=null,best=18**2
 for(const {target} of shootViews.values()){
   const {x,y,cy,endX,endY}=target
   for(let i=1;i<24;i++){
     const t=i/24,u=1-t
     const px=u*u*x+(1-u*u)*endX,py=u*u*y+2*u*t*cy+t*t*endY
     if((px-x)**2+(py-y)**2<12**2)continue
     const distance=(point.x-px)**2+(point.y-py)**2
     if(distance<best){best=distance;closest=target}
   }
 }
 return closest
}
function moveShears(e){
 if(e.pointerId!==cutting?.id)return
 if(e.clientX<0||e.clientX>innerWidth||e.clientY<0||e.clientY>innerHeight)return endCut()
 const p=point(e)
 // Keep the cutting point clear of the hand.
 const sx=p.x-65+(zoom?0:Math.max(0,p.x-950)*.74),sy=p.y-14
 shears.setAttribute('transform','translate('+sx+' '+sy+') scale(.82)')
 const tip=new DOMPoint(sx-88,sy).matrixTransform($('scene').getScreenCTM())
 if(!zoom && kresseTargets.length){
   const pt=tip.matrixTransform($('seedling').getScreenCTM().inverse())
   const hit=kresseTargets.findLast(b=>Math.hypot(pt.x-b.x,pt.y-b.y)<=b.r)
   if(hit)return highlight(hit)
 }
 const local=tip.matrixTransform($('plant').getScreenCTM().inverse())
 const stem=stemTargets.find(t=>t.el.style.display!=='none' && Math.hypot(local.x-t.x,local.y-t.y)<28)
 if(stem)return highlight(stem)
 let nearest=null,distance=30
 for(const {tip:bud} of shootViews.values()){
   if(!bud)continue
   const delta=bud.height && bud.el.classList.contains('basilSpike')?
     Math.hypot(local.x-bud.x,Math.max(0,local.y-bud.y+10,bud.y-bud.height-local.y)):
     Math.hypot(local.x-bud.x,local.y-bud.y+22)
   if(delta<distance){nearest=bud;distance=delta}
 }
 if(nearest)return highlight(nearest)
 const branch=branchAt(local)
 if(branch)return highlight(branch)
 highlight([...leaves].reverse().find(b=>{
   if(b.el.style.display==='none')return false
   const path=b.el.querySelector('path')
   return path.isPointInFill(tip.matrixTransform(path.getScreenCTM().inverse()))
 }))
}
shears.onpointerdown=e=>{
 if(!ready||drag||cutting||sowing||localState.restoring||e.button!==0)return
 cutting={id:e.pointerId}
 $('plant').classList.add('pruning')
 $('seedling').classList.add('pruning')
 shears.setPointerCapture(e.pointerId)
 enableAudio()
}
shears.onpointermove=moveShears
function endCut(e){
 if(!cutting||(e?.pointerId!=null&&e.pointerId!==cutting.id))return
 const b=selected
 cutting=null
 $('plant').classList.remove('pruning')
 $('seedling').classList.remove('pruning')
 highlight(null);putBack()
 if(!b||e?.type!=='pointerup')return
 const wrapper=document.createElementNS('http://www.w3.org/2000/svg','g')
 for(const el of b.stem?branchParts(b):[b.el])wrapper.append(el.cloneNode(true))
 for(const el of wrapper.querySelectorAll('[id]'))el.removeAttribute('id')
 const kresse=kresseTargets.includes(b)
 if(kresse){
   const plant=garden.plants[1]
   const layer=document.createElementNS('http://www.w3.org/2000/svg','g')
   layer.setAttribute('transform',`translate(${plant.x} ${plant.y})`)
   $('scene').append(layer)
   layer.append(wrapper)
 }else $('plant').append(wrapper)
 wrapper.style.transformOrigin=b.x+'px '+b.y+'px'
 const distance=kresse?748-garden.plants[1].y-b.y:491+((zoom?590:748)-491)/basilScale-b.y
 const animation=wrapper.animate([
   {transform:'translate(0,0) rotate(0deg)'},
   {transform:'translate(-42px,'+distance*.4+'px) rotate(-54deg)',offset:.48},
   {transform:'translate(21px,'+distance+'px) rotate(91deg)',opacity:0}
 ],{duration:1250,easing:'ease-in'})
 animation.onfinish=()=>kresse?wrapper.parentNode?.remove():wrapper.remove()
 impact(true)
 advanceGardenTime()
 if(kresse){
   const plant=garden.plants[1]
   // Im Zeitraffer kann der gewählte Teil während der Geste bereits abfallen.
   if([...plant.flowers,...plant.leaves].some(p=>p.id===b.id)){
     plant.cuts.push({id:b.id,after:garden.plants[0].cuts.length,at:garden.kresseTime})
   }
   drawNasturtium()
   showCuts()
 }else if(b.tip||b.stem){
   if(b.branch)garden.plants[0].cuts.push('branch:'+b.id)
   else if(b.stem)cutStem(garden,b)
   else cutBasilTip(garden,b.id)
   drawGarden()
 }else{
   garden.plants[0].cuts.push(b.id)
   if(!b.seasonal)garden.plants[0].shoots.push(newShoot(garden,b))
   showCuts()
 }
 save()
}
for(const event of ['pointerup','pointercancel','lostpointercapture'])shears.addEventListener(event,endCut)
window.addEventListener('blur',endCut)
document.addEventListener('visibilitychange',()=>{if(document.hidden)endCut()})
setupSowing()
setupTerrace()
// Erst die laufende Geste beenden, dann das beschleunigte Wachstum sichern.
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)setGrowthSpeed(1)
 else refreshGrowth()
})
window.addEventListener('pagehide',()=>setGrowthSpeed(1))
window.addEventListener('pageshow',()=>refreshGrowth())
