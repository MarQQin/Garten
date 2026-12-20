// Die Topfmitte ist jeweils der Ursprung der Erde. Alle Gesten verwenden Gartenkoordinaten.
let sowing=null, choosingSeed=false, hintTimer
const shields=[]
const soilWidths=[166,130]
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

function drawNasturtium() {
  const pot=garden.pots[1], plant=garden.plants[1]
  const stage=seedStage(plant,garden.bioTime)
  const view=$('seedling')
  shields.length=0
  view.replaceChildren()
  if (!plant) {
    if (choosingSeed) add('seedling','<ellipse rx="84" ry="26" fill="#ffe3a5" fill-opacity=".16" stroke="#ffe4a6" stroke-dasharray="9 9" stroke-width="3"/><use href="#grainSeed" opacity=".8"/>')
    return
  }
  view.setAttribute('transform','translate('+(plant.x-pot.x)+' '+(plant.y-pot.y)+')')
  if (stage==='seed') {
    add('seedling','<ellipse cy="5" rx="28" ry="13" fill="#60331e"/><use href="#grainSeed"/><g id="coverPreview" opacity="0">'+seedMound(false)+'</g>')
    return
  }
  add('seedling',seedMound(stage!=='covered'))
  if (stage!=='sprout') return
  showSeedHint('')
  const leaves=growingLeaves(plant,garden.bioTime)
  const tip=Math.min(...leaves.map(leaf=>leaf.dy))*.56
  const stemX=t=>-12*Math.sin(Math.PI*t)
  const stalk='M0-4 Q-22 '+(tip*.65)+' 0 '+tip
  add('seedling',`<path d="${stalk}" stroke="#3c5827" stroke-width="10" fill="none"/>
    <path d="${stalk}" stroke="#9fbc4b" stroke-width="6" fill="none"/>`)
  for (const [i,{dx,dy}] of leaves.entries()) {
    const t=(i+1)/6
    const d='M'+stemX(t)+' '+(tip*t)+' Q'+(dx*.25)+' '+(dy*.87)+' '+dx+' '+dy
    add('seedling',`<path d="${d}" stroke="#3f602b" stroke-width="8" fill="none"/>
      <path d="${d}" stroke="#b1c958" stroke-width="4" fill="none"/>`)
  }
  for (const {dx,dy,radius,angle,color,progress} of leaves) {
    const scale=radius/50
    add('seedling',`<g transform="translate(${dx} ${dy})"><use href="#shieldLeaf" fill="${color}" transform="rotate(${angle}) scale(${scale} ${scale*(.63+.37*progress)})"/></g>`)
    shields.push({el:view.lastElementChild,x:plant.x+dx,y:plant.y+dy,dx,dy,radius,bend:0})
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
  const stage=seedStage(garden.plants[1],garden.bioTime)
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
  if (seedStage(plant,garden.bioTime)==='watered') {
    const seconds=Math.ceil((plant.germination+plant.wateredAt-garden.bioTime)/(1000*growthSpeed))
    showSeedHint('Keimt in etwa '+(seconds<60 ? seconds+' Sek.' : Math.ceil(seconds/60)+' Min.'),true)
  }
}

function inBed(p) {
  const pot=garden.pots[1]
  return ((p.x-pot.x)/154)**2+((p.y-pot.y)/65)**2<=1
}

function beginSowing(e) {
  if (!ready || zoom || drag || cutting || sowing || localState.restoring || e.button!==0) return
  const p=point(e)
  const packet=e.currentTarget===$('packet')
  const stage=seedStage(garden.plants[1],garden.bioTime)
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
    garden.plants[1].coveredAt=garden.bioTime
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
