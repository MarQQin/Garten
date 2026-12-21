// Die Topfmitte ist jeweils der Ursprung der Erde. Alle Gesten verwenden Gartenkoordinaten.
let sowing=null, choosingSeed=false, hintTimer
const shields=[]
const soilWidths=[166,130,114]
const packetPose=(x,y,angle=-10)=>'translate('+x+' '+y+') rotate('+angle+')'

function showSeedHint(text,temporary=false) {
  clearTimeout(hintTimer)
  const hint=$('seedHint')
  hint.style.display=text && !zoom ? '':'none'
  if (!text) return
  hint.removeAttribute('display')
  const pot=garden.pots[1]
  hint.setAttribute('transform','translate('+pot.x+' '+(pot.y-61)+')')
  $('hintText').textContent=text
  if (temporary) hintTimer=setTimeout(()=>showSeedHint(''),3600)
}

function placePacket() {
  const bag=garden.objects.find(o=>o.id==='saatgut')
  $('packet').setAttribute('transform',packetPose(bag.x,bag.y))
}

function seedMound(wet) {
  return '<path d="M-47 4Q-40-7-28-6Q-13-20 6-16Q22-17 33-7Q44-5 47 4Q6 19-47 4Z" fill="'+
    (wet?'#58341e':'#aa683e')+'"/><path d="M-32-3l7-2m10-4l10-2m13 4l7 1m8 7l5 1" stroke="#e3ac71" stroke-width="4" opacity=".66"/>'
}

const kresseTargets=[]
function drawFruit(f,x,y){
  const color=(green,brown)=>'rgb('+green.map((n,i)=>Math.round(n+(brown[i]-n)*f.ripe)).join(',')+')'
  const fill=color([154,182,64],[198,151,89])
  const edge=color([66,100,33],[109,66,37])
  const lobes=[0,120,240].map(angle=>`
    <g transform="rotate(${angle})">
      <path d="M0 3Q-12 0-12-12C-14-22-3-28 4-24Q15-22 11-10Q10 0 0 3" fill="${fill}" stroke="${edge}" stroke-width="2.4"/>
      <path d="M-4-3Q-12-13-5-19M2-4Q10-12 5-19M-1-5Q-5-12 0-21" fill="none" stroke="${edge}" stroke-width="1.6" opacity=".72"/>
      <path d="M-8-17Q-5-23 2-22M-6-10L-5-8" stroke="#fff3a9" opacity=".72" stroke-width="2.6" fill="none"/>
    </g>`).join('')
  add('seedling',`<g class="fruit" transform="translate(${x} ${y}) rotate(${f.angle})">
    <path d="M0 5L-25-4L-9-8L-11-24L3-12L18-21L14-4L23 9Z" fill="#83933b" stroke="#536224" stroke-width="2"/>
    <g transform="scale(${.42+.58*f.fruit})">${lobes}<circle r="3" fill="${edge}"/></g>
    <circle class="fruitTarget" r="31" fill="none" stroke="#fff8be" stroke-width="3" stroke-dasharray="6 6"/>
  </g>`)
  kresseTargets.push({id:f.id,x,y,r:34,el:$('seedling').lastElementChild})
}

function drawFlower(f,tip,stress,vine){
  const reach=Math.min(1,f.progress*2)
  const open=Math.max(0,2*f.progress-1)
  const fromX=vine?.dx??0,fromY=vine?.dy??tip
  const x=fromX+(f.dx-fromX)*reach,y=fromY+(f.dy-fromY+stress*20)*reach+f.fruit*12
  const stem='M'+fromX+' '+fromY+' Q'+(fromX+(x-fromX)*.42)+' '+(y-15*reach)+' '+x+' '+y
  add('seedling',`<path d="${stem}" stroke="#425823" stroke-width="7" fill="none"/>
    <path d="${stem}" stroke="#bed355" stroke-width="3" fill="none"/>`)
  if(f.fade===1)return drawFruit(f,x,y)
  const petals=[-39,39,-111,111,180].map((angle,i)=>`
    <g opacity="${1-f.fade**4}" transform="translate(${(i-2)*f.fade**3*24} ${f.fade**4*(112+i*32)}) rotate(${angle+f.fade*i*15}) scale(${(i<2?1:.86)*(1-f.fade*.48)} ${i<2?1:.9})">
      <path d="M0 2C-4-10-25-14-23-31Q-22-44-10-42Q-2-50 7-43Q21-46 23-31C25-15 5-10 0 2Z"
        fill="${f.color}" stroke="#aa4119" stroke-width="2.2"/>
      <path d="M0 0Q-3-12-14-24L-5-19L0-34L5-20L14-26Q5-13 0 0" fill="#ffc437"/>
      <path d="M0-6L-3-24M2-8L9-22M-3-9L-12-19" stroke="#b03816" stroke-width="1.6" fill="none"/>
      <path d="M-18-31Q-14-41-7-38Q-2-44 5-39" stroke="#ffda75" stroke-width="3" fill="none" opacity=".72"/>
    </g>`).join('')
  add('seedling',`<g class="blossom" transform="translate(${x} ${y}) rotate(${f.angle}) scale(${reach*f.radius/45})">
      <path d="M-3 4Q-32-8-43 10Q-16 6 0 17" fill="#ee7623" stroke="#a94717" stroke-width="2"/>
      <path d="M0 9Q-22-9-6-28Q14-26 12-7L16-10Q16 6 0 9" fill="#96ae35" stroke="#526021" stroke-width="2"/>
      <g transform="scale(${.18+.82*open} ${.54+.46*open})">${petals}
        <circle r="9" fill="#a73412"/>
        <path d="M-3 5L-6-7M0 5L2-10M3 5L7-5" stroke="#ffe67d" stroke-width="2.5"/>
        <path d="M-7-7h2M1-10h2M6-5h2" stroke="#fff3aa" stroke-linecap="round" stroke-width="4"/>
      </g>
    </g>`)
}

function drawNasturtium() {
  const pot=garden.pots[1], plant=garden.plants[1]
  const stage=seedStage(plant,garden.kresseTime)
  const view=$('seedling')
  shields.length=0
  kresseTargets.length=0
  view.replaceChildren()
  if (!plant) {
    if (choosingSeed) add('seedling','<ellipse rx="84" ry="26" fill="#ffe3a5" fill-opacity=".16" stroke="#ffe4a6" stroke-dasharray="9 9" stroke-width="3"/><use href="#grainSeed" opacity=".8"/>')
    return
  }
  const fit=stage==='sprout'?Math.min(1,(1196-plant.x)/255,(plant.y-67)/460):1
  view.setAttribute('transform',`translate(${plant.x-pot.x} ${plant.y-pot.y}) scale(${fit})`)
  if (stage==='seed') {
    add('seedling','<ellipse cy="5" rx="28" ry="13" fill="#60331e"/><use href="#grainSeed"/><g id="coverPreview" opacity="0">'+seedMound(false)+'</g>')
    return
  }
  add('seedling',seedMound(stage!=='covered' && Math.max(...pot.moisture)>.08))
  if (stage!=='sprout') return
  showSeedHint('')
  const all=growingLeaves(plant,garden.kresseTime)
  // Der ausgewachsene Haupttrieb bleibt stehen, wenn das oberste Blatt wechselt.
  const tip=(garden.kresseTime-plant.wateredAt>=6*hour ?
    plant.leaves[4].dy : Math.min(...all.slice(0,5).map(leaf=>leaf.dy)))*.56
  const leaves=all.filter(l=>!l.cut)
  const stress=droop(pot)
  for(const leaf of leaves){
    leaf.dy+=stress*leaf.radius*.65
    leaf.angle+=Math.sign(leaf.dx)*stress*19
    if(leaf.yellow>0){
      const rgb=[218,175,57].map((gold,i)=>{
        const green=parseInt(leaf.color.slice(1+2*i,3+2*i),16)
        return Math.round(green+(gold-green)*leaf.yellow)
      })
      leaf.color='rgb('+rgb.join(',')+')'
      leaf.dy+=leaf.radius*.3*leaf.yellow
    }
  }
  const stemX=t=>-12*Math.sin(Math.PI*t)
  const stalk='M0-4 Q-22 '+(tip*.65)+' 0 '+tip
  add('seedling',`<path d="${stalk}" stroke="#3c5827" stroke-width="10" fill="none"/>
    <path d="${stalk}" stroke="#9fbc4b" stroke-width="6" fill="none"/>`)
  for(const v of plant.vines){
    const t=Math.min(1,(garden.kresseTime-plant.wateredAt-v.delay)/v.duration)
    if(t<=0)continue
    const x=v.dx*t,y=tip+(v.dy-tip)*t+36*Math.sin(t*Math.PI)
    const d=`M0 ${tip} Q${x*.72+22*t} ${tip+55*t} ${x} ${y}`
    add('seedling',`<path d="${d}" fill="none" stroke="#405b25" stroke-width="9"/>
      <path d="${d}" fill="none" stroke="#97b94c" stroke-width="5"/>
      <path d="M${x} ${y}q16-24 26-9t-9 10" stroke="#608035" stroke-width="4" fill="none"/>`)
  }
  for (const {id,dx,dy} of leaves) {
    const i=plant.leaves.findIndex(l=>l.id===id)
    const v=plant.vines[Math.floor((i-5)/2)]
    const t=(i+1)/6
    const d=v ? `M${v.dx} ${v.dy} Q${v.dx} ${dy} ${dx} ${dy}` :
      'M'+stemX(t)+' '+(tip*t)+' Q'+(dx*.25)+' '+(dy*.87)+' '+dx+' '+dy
    add('seedling',`<path d="${d}" stroke="#3f602b" stroke-width="8" fill="none"/>
      <path d="${d}" stroke="#b1c958" stroke-width="4" fill="none"/>`)
  }
  for (const {id,dx,dy,radius,angle,color,progress} of leaves) {
    const scale=radius/50
    add('seedling',`<g transform="translate(${dx} ${dy})"><use href="#shieldLeaf" fill="${color}" transform="rotate(${angle}) scale(${scale} ${scale*(.63+.37*progress)})"/></g>`)
    shields.push({el:view.lastElementChild,x:plant.x+dx*fit,y:plant.y+dy*fit,dx,dy,radius:radius*fit,bend:0})
    kresseTargets.push({id,x:dx,y:dy,r:radius,el:view.lastElementChild})
  }
  for(const f of growingFlowers(plant,garden.kresseTime)){
    const site=flowerSites[plant.flowers.findIndex(item=>item.id===f.id)]
    drawFlower(f,tip,stress,plant.vines[site[2]])
  }
}

function sprinkleShields(flow,streamX,streamY,dt,k,now) {
  for (const leaf of shields) {
    const hit=flow && streamY<leaf.y && Math.abs(streamX-leaf.x)<leaf.radius
    leaf.bend+=((hit?5+2*Math.sin(now*.023):0)-leaf.bend)*k
    const direction=Math.sign(leaf.dx)
    leaf.el.setAttribute('transform',`translate(${leaf.dx} ${leaf.dy+leaf.bend*.5}) rotate(${leaf.bend*direction})`)
    if (hit && rand()<dt*3) {
      drops.push({x:leaf.x+direction*leaf.radius*.87,y:leaf.y+leaf.radius*.32,v:15,u:0})
    }
  }
}

function showSowing() {
  const stage=seedStage(garden.plants[1],garden.kresseTime)
  const pot=garden.pots[1]
  $('nursery').setAttribute('transform','translate('+pot.x+' '+pot.y+')')
  $('sowingArea').setAttribute('cx',pot.x)
  $('sowingArea').setAttribute('cy',pot.y)
  $('packet').style.display=stage==='empty' && !zoom ? '' : 'none'
  $('seedLabel').style.display=stage==='empty' ? 'none' : 'inline'
  $('seedling').removeAttribute('transform')
  placePacket()
  drawNasturtium()
  showSeedHint(({empty:choosingSeed?'Auf die Erde tippen':'',seed:'Erde darüberstreichen',covered:'Jetzt angiessen'})[stage])
}

function seedFeedback() {
  const plant=garden.plants[1]
  if (seedStage(plant,garden.kresseTime)==='watered') {
    const seconds=Math.ceil((plant.germination+plant.wateredAt-garden.kresseTime)/(1000*growthSpeed))
    showSeedHint('Keimt in etwa '+(seconds<60 ? seconds+' Sek.' : Math.ceil(seconds/60)+' Min.'),true)
  }
}

function inBed(p) {
  const pot=garden.pots[1]
  return ((p.x-pot.x)/(soilWidths[1]+16))**2+((p.y-pot.y)/65)**2<=1
}

function beginSowing(e) {
  if (!ready || zoom || drag || cutting || sowing || localState.restoring || e.button!==0) return
  const p=point(e)
  const packet=e.currentTarget===$('packet')
  const stage=seedStage(garden.plants[1],garden.kresseTime)
  const action=packet?'bag':stage==='seed'?'cover':'tap'
  sowing={id:e.pointerId,start:p,action,previousChoice:choosingSeed,distance:0}
  e.currentTarget.setPointerCapture(e.pointerId)
  if (packet) {
    choosingSeed=true
    showSowing()
    showSeedHint('Zum Topf ziehen')
  }
}

function moveSeed(e) {
  if (e.pointerId!==sowing?.id) return
  if (e.clientX<0 || e.clientY<0 || e.clientX>=innerWidth || e.clientY>=innerHeight) return cancelSowing()
  const p=point(e)
  const {start,action}=sowing
  sowing.distance=Math.max(sowing.distance,Math.hypot(p.x-start.x,p.y-start.y))
  if (action==='bag' && sowing.distance>10) {
    $('packet').setAttribute('transform',packetPose(p.x-46,p.y-80,inBed(p)?-54:-19))
    showSeedHint(inBed(p)?'Hier loslassen':'Zum Topf ziehen')
  }
  if (action==='cover') {
    const plant=garden.plants[1]
    const crosses=Math.min(start.x,p.x)<=plant.x+28 && Math.max(start.x,p.x)>=plant.x-28
    const amount=crosses && Math.abs(p.y-plant.y)<68 ? Math.abs(p.x-start.x)/54 : 0
    sowing.covered=amount>=1
    $('coverPreview').setAttribute('opacity',Math.min(1,amount))
  }
}

function cancelSowing() {
  if (!sowing) return
  choosingSeed=sowing.previousChoice
  sowing=null
  showSowing()
}

function endSowing(e) {
  if (e.pointerId!==sowing?.id) return
  if (e.type!=='pointerup') return cancelSowing()
  moveSeed(e)
  if (!sowing) return
  const {action,distance,covered}=sowing
  const p=point(e)
  sowing=null
  let changed=false
  if (action==='cover' && covered) {
    advanceGardenTime()
    garden.plants[1].coveredAt=garden.kresseTime
    changed=true
  } else if (!garden.plants[1]) {
    if (choosingSeed && inBed(p) && (action==='bag' || distance<20)) {
      advanceGardenTime()
      sow(garden,p.x,p.y)
      changed=true
      choosingSeed=false
    } else choosingSeed=distance<=10
  }
  showSowing()
  if (changed) save()
  else if (action==='tap') seedFeedback()
}

function setupSowing() {
  for (let i=0;i<105;i++) {
    add('seedCrumbs',`<ellipse cx="${rand()*260-130}" cy="${rand()*70-31}" rx="${1+rand()*5}" ry="${1+rand()*2}" fill="${rand()<.5?'#ffdc9c':'#4c2418'}" opacity=".42"/>`)
  }
  for (let i=-4;i<=4;i++) {
    add('potPattern',`<path transform="translate(${i*25} ${142-i*i*1.25}) rotate(${-i*6})" d="M-8 0L0-7L8 0L0 7Z"/>`)
  }
  for (const el of [$('packet'),$('sowingArea')]) {
    el.onpointerdown=beginSowing
    el.onpointermove=moveSeed
    for (const type of ['pointerup','pointercancel','lostpointercapture']) el.addEventListener(type,endSowing)
  }
  window.addEventListener('blur',cancelSowing)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelSowing()})
}
