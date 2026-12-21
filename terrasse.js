// Gartenkoordinaten bleiben auch bei veränderter Topfreihenfolge erhalten.
const potContents=['basilPot','nursery','berryPlant']
const soilGroups={topf:'wet',anzucht:'seedWet',glasur:'berryWet'}
let arranging=false, repotting=false, moving=null, sourcePot=-1
let basilFit=1

function drawTerrace(){
  for(const [x,y,h] of [[74,379,126],[104,378,95],[494,379,140],[524,378,95],[1165,381,145]]){
    add('trees',`<path transform="translate(${x} ${y}) scale(${h/100})" fill="#587958" d="M0 0Q-21 0 0-100Q25 0 0 0"/>`)
  }
  add('stoneWall','<path fill="#947557" d="M-300 381H1500V558H-300Z"/>')
  const stone=['#c7aa82','#debf93','#d6b38a','#c9ac8c','#e5c9a0','#c6a987']
  for(let row=0;row<3;row++){
    let x=-280+row*67
    while(x<1500){
      const w=101+rand()*140,y=370+row*63
      const r=7+rand()*9
      add('stoneWall',`<g transform="translate(${x} ${y})">
        <path fill="${stone[Math.floor(rand()*stone.length)]}" d="M2 ${r}Q1 3 ${r} 2L${w-15} 1Q${w} 0 ${w-2} 13L${w-1} 48Q${w-2} 62 ${w-17} 61L12 62Q1 59 2 47Z"/>
        <path d="M6 19Q4 5 20 6L${w*.68} 5" stroke="#ffedc9" stroke-width="4" opacity=".45" fill="none"/>
        <path d="M9 53Q${w*.37} 57 ${w-18} 48L${w-4} 34Q${w} 61 ${w-18} 60L19 60Z" fill="#8d654a" opacity=".23"/>
        <path d="M${w*.65} 4l-6 11 5 4-12 9" stroke="#896343" stroke-width="2" fill="none" opacity=".27"/>
      </g>`)
      x+=w
    }
  }
  for(const [x,y,h] of [[20,552,114],[74,560,64],[491,558,86],[849,559,106],[1166,558,119],[26,372,93],[405,370,54],[808,373,91],[1145,373,108]]){
    for(let i=0;i<24;i++){
      const s=x+rand()*55-28,dx=rand()*96-48,dy=h*(.37+.63*rand())
      const c=['#546e3a','#7b9144','#acaf4e','#647b39'][i%4]
      add('stoneWall',`<path fill="${c}" d="M${s-5} ${y}q${dx*.4} ${-dy*.86} ${dx} ${-dy}q${-dx*.48} ${dy*.27} ${-dx+10} ${dy}Z"/>`)
      if(i%7===0)add('stoneWall',`<ellipse cx="${s+dx-4}" cy="${y-dy}" rx="3.4" ry="12" fill="#bf913f" transform="rotate(${dx*.8} ${s+dx-4} ${y-dy})"/>`)
    }
  }
  for(let i=0;i<84;i++)add('berryCrumbs',`<ellipse cx="${rand()*228-114}" cy="${rand()*53-27}" rx="${2+rand()*4}" ry="2" fill="${i%3?'#543023':'#e5b67e'}" opacity=".52"/>`)
}

function positionTerrace(){
  for(const [i,p] of garden.pots.entries()){
    $(p.id).style.display=zoom && i!==0?'none':''
    const clay=p.id==='topf'
    $(p.id).setAttribute('transform',`translate(${p.x-(clay?370:0)} ${p.y-(clay?492:0)})`)
    soilWidths[i]=soilRadius[p.id]
  }
  for(const id of potContents)$('scene').append($(id))
  const [,k,e]=garden.pots
  fitBasil()
  $('basilLabel').setAttribute('transform',`translate(${370+soilWidths[0]*.8} 482) rotate(10)`)
  $('seedLabel').setAttribute('transform',`translate(0 ${{topf:156,anzucht:123,glasur:86}[k.id]}) scale(${Math.min(1,soilWidths[1]/130)})`)
  $('berryPlant').setAttribute('transform',`translate(${e.x} ${e.y})`)
  $('berryHits').setAttribute('transform',`translate(${e.x} ${e.y})`)
  $('sowingArea').setAttribute('rx',soilWidths[1]+16)
  if(zoom)setGardenView()
  if(arranging)drawPlaces()
}

function fitBasil(){
  const p=garden.pots[0]
  basilFit=zoom?1:Math.min(1,(p.x-6)/245,(1194-p.x)/245,(p.y-66)/425,soilRadius[p.id]/140)
  $('basilPot').setAttribute('transform',`translate(${p.x} ${p.y}) scale(${basilFit}) translate(-370 -492)`)
}

function setGardenView(){
  const b=garden.pots[0]
  fitBasil()
  for(const id of ['tools','scene'])$(id).setAttribute('viewBox',zoom?`${b.x-370} ${b.y-492} 850 602`:'0 0 1200 850')
  for(const id of ['can','shadow','nursery','sowingArea','berryPlant','berryHits',...garden.pots.slice(1).map(p=>p.id)]){
    $(id).style.display=zoom?'none':''
  }
  $('arrange').hidden=zoom
  showSowing()
  putBack()
  resize()
}

function strawberryLeaf(x,y,scale,angle){
  const leaflets=[-60,60,0].map((a,i)=>`<g transform="rotate(${a}) scale(${i===2?1:.89})">
    <path d="M0 1Q-19-5-22-17L-18-17L-26-26L-21-27L-25-37L-19-35L-20-45L-14-43L-11-54L-6-50L0-59L7-51L11-54L14-43L19-46L18-35L25-38L22-27L27-27L19-16L23-17Q15-3 0 1Z" fill="${['#58934c','#367c47','#71a54c'][i]}" stroke="#294f32" stroke-width="2.5"/>
    <path d="M0 0V-54M0-12L-17-24M0-20L17-32M0-27L-14-40M0-34L11-46" stroke="#c3d97e" stroke-width="1.8" fill="none"/>
    <path d="M-4-9Q-24-32-4-49" opacity=".24" fill="#e7ed84"/>
  </g>`).join('')
  return `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})">${leaflets}</g>`
}

function berryHead(hours){
  if(hours<36){
    const petals=Array.from({length:5},(_,i)=>`<path transform="rotate(${72*i})" d="M-3 0Q-22-20-8-25Q0-29 7-25Q22-19 3 1Z" fill="#fffcdf" stroke="#ad8a55" stroke-width="1.6"/>`).join('')
    return `<g transform="scale(${.9-.5*fraction((hours-30)/6)})">${petals}<circle r="9" fill="#f4bc31" stroke="#9f6924" stroke-width="2"/>
      <path d="M-4-3l2-1m6 2l-1 3m-7 2l2 1" stroke="#fff09c" stroke-width="3"/></g>`
  }
  const t=fraction((hours-36)/48)
  const seeds=[[-12,12],[0,10],[12,13],[-7,21],[6,22],[0,31],[-14,27],[12,29],[2,40]].map(([x,y])=>
    `<ellipse cx="${x}" cy="${y}" rx="1.9" ry="3" fill="#ffe793" stroke="#9e511e" stroke-width=".9"/>`).join('')
  return `<g transform="scale(${.36+.64*t})">
    <path d="M0 1Q-28-2-20 23Q-11 48 0 48Q12 48 21 22Q28-3 0 1Z" fill="rgb(${145+92*t},${181-131*t},${73-31*t})" stroke="${t>.65?'#902d24':'#62742d'}" stroke-width="3"/>
    <path d="M-16 18Q-13 7-5 10" stroke="#ffedbd" opacity=".65" stroke-width="4" fill="none"/>
    ${seeds}<path d="M0-4Q-14-8-25 3L-9 2L-5 11L2 4L13 10L11 2L23 5Q13-8 0-4Z" fill="#699c39" stroke="#375324" stroke-width="2"/>
  </g>`
}

function drawStrawberry(){
  const berry=garden.plants[2],stress=droop(garden.pots[2])
  const growth=fraction(garden.berryTime/(36*hour))
  let html='',hits=''
  const stalk=(x,y,dx=0)=>`<path d="M0 1Q${dx} ${y*.86-15} ${x} ${y}" stroke="#475e28" fill="none" stroke-width="6"/><path d="M0 1Q${dx} ${y*.86-15} ${x} ${y}" stroke="#b0bd52" fill="none" stroke-width="2.8"/>`
  for(const [x,y,a,s] of [[-65,-97,-32,1.13],[10,-156,-14,1.27],[88,-99,28,1.03],[-7,-60,12,1.16],[-95,-45,-30,.88],[65,-40,25,.86]]){
    const dy=y*(.79+growth*.21)+stress*21
    html+=stalk(x,dy,x*.27)+strawberryLeaf(x,dy,s*(.8+.2*growth),a+stress*Math.sign(x)*12)
  }
  const reach=fraction((garden.berryTime/hour-12)/36)
  if(reach){
    const x=berry.runner.dx*reach,y=berry.runner.dy*reach
    html+=`<path d="M0 0Q${x*.97} ${-66*reach} ${x} ${y}" fill="none" stroke="#914d35" stroke-width="5"/>
      <path d="M0 0Q${x*.97} ${-66*reach} ${x} ${y}" fill="none" stroke="#e59060" stroke-width="2"/>`
    html+=strawberryLeaf(x,y,.65*reach,31)
  }
  for(const f of berry.fruit){
    if(garden.berryTime<f.born)continue
    const h=f.seenAt===null?0:(garden.berryTime-f.seenAt)/hour
    const y=f.dy+stress*24+fraction((h-36)/48)*33
    html+=stalk(f.dx,y,f.dx*.5)+`<g transform="translate(${f.dx} ${y}) rotate(${Math.sign(f.dx)*9})">${berryHead(h)}</g>`
    if(h>=84)hits+=`<circle cx="${f.dx}" cy="${y+22}" r="34" fill="transparent" data-fruit="${f.id}"/>`
  }
  const tagY={topf:155,anzucht:123,glasur:83}[berry.potId]
  $('berryPlant').innerHTML=html+`<g transform="translate(0 ${tagY})"><path d="M-89-19Q0-8 89-19L86 19Q0 30-86 19Z" fill="#ffedbd" stroke="#7f5331" stroke-width="3"/>
    <text y="10" text-anchor="middle" fill="#573c27" font-family="Georgia,serif" font-style="italic" font-size="23">Walderdbeere</text></g>`
  if($('berryHits').dataset.hits!==hits){
    $('berryHits').dataset.hits=hits
    $('berryHits').innerHTML=hits
  }
}
function drawPlaces(){
  $('places').innerHTML=garden.pots.map((p,i)=>{
    const r=potRadius[p.id],h={topf:250,anzucht:194,glasur:158}[p.id]
    return `<rect data-index="${i}" x="${p.x-r}" y="${p.y-54}" width="${r*2}" height="${h+54}" rx="48" class="${sourcePot===i?'chosen':''}"/>`
  }).join('')
  $('gardenHint').textContent=!repotting?'Ziehe einen Topf an seinen neuen Platz oder auf einen anderen Topf zum Tauschen.':
    sourcePot<0?'Tippe auf den Topf der Pflanze.':'Zieltopf antippen. Ist er belegt, tauschen die Pflanzen.'
}
function arrangeMode(on,repot=false){
  if(!ready||zoom||drag||cutting||sowing||moving||localState.restoring)return
  arranging=on
  repotting=repot
  sourcePot=-1
  document.body.classList.toggle('arranging',on)
  $('arrange').setAttribute('aria-pressed',on)
  $('gardenBar').hidden=!on
  $('moveMode').setAttribute('aria-pressed',!repot)
  $('repotMode').setAttribute('aria-pressed',repot)
  choosingSeed=false
  showSowing()
  if(on)drawPlaces()
}

function previewPlace(e){
  if(e.pointerId!==moving?.id)return
  const {index,start}=moving,p=point(e)
  const dx=p.x-start.x,dy=p.y-start.y
  moving.distance=Math.max(moving.distance,Math.hypot(dx,dy))
  if(repotting)return
  for(const el of moving.layers)el.setAttribute('transform',`translate(${dx} ${dy}) ${moving.transforms.get(el)}`)
}
function finishPlace(e){
  if(!moving || (e?.pointerId!=null && moving.id!==e.pointerId))return
  const {index,start,distance,layers,transforms}=moving
  moving=null
  for(const el of layers)el.setAttribute('transform',transforms.get(el))
  if(e?.type!=='pointerup'||localState.restoring)return
  const p=point(e)
  if(p.x<0||p.x>1200||p.y<0||p.y>850)return
  if(repotting){
    if(distance>18)return
    if(sourcePot===index)sourcePot=-1
    else if(sourcePot===-1){
      if(!garden.plants[index]){
        $('gardenHint').textContent='Der Topf ist leer. Wähle zuerst eine Pflanze.'
        return
      }
      sourcePot=index
    }else{
      advanceGardenTime()
      rearrange(garden,sourcePot,0,0,index,true)
      sourcePot=-1
      drawGarden()
      save()
    }
    drawPlaces()
    return
  }
  if(distance<8)return
  const pot=garden.pots[index],x=pot.x+p.x-start.x,y=pot.y+p.y-start.y
  const target=garden.pots.findIndex((other,i)=>i!==index && Math.abs(other.x-x)<potRadius[other.id])
  const old=garden.pots.map(o=>[o.x,o.y])
  rearrange(garden,index,x,y,target)
  drawGarden()
  if(garden.pots.some((o,i)=>o.x!==old[i][0]||o.y!==old[i][1]))save()
}
function setupTerrace(){
  drawTerrace()
  $('arrange').onclick=()=>arrangeMode(!arranging)
  $('moveMode').onclick=()=>arrangeMode(true)
  $('repotMode').onclick=()=>arrangeMode(true,true)
  $('gardenDone').onclick=()=>arrangeMode(false)
  $('places').onpointerdown=e=>{
    if(!arranging||moving||e.button!==0||localState.restoring)return
    const index=Number(e.target.dataset.index)
    if(!Number.isInteger(index))return
    const layers=[$(garden.pots[index].id),$(potContents[index]),e.target]
    moving={id:e.pointerId,index,layers,start:point(e),distance:0,
      transforms:new Map(layers.map(el=>[el,el.getAttribute('transform')||'']))}
    $('places').setPointerCapture(e.pointerId)
  }
  $('places').onpointermove=previewPlace
  for(const event of ['pointerup','pointercancel','lostpointercapture'])$('places').addEventListener(event,finishPlace)
  window.addEventListener('blur',finishPlace)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)finishPlace()})
  $('berryHits').onclick=e=>{
    if(!ready||drag||cutting||sowing||zoom||arranging||localState.restoring)return
    const berry=garden.plants[2],f=berry.fruit.find(item=>item.id===e.target.dataset.fruit)
    if(!f||f.seenAt===null||garden.berryTime-f.seenAt<84*hour)return
    renewBerry(garden,f)
    drawStrawberry()
    save()
  }
}
