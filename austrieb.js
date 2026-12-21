// Spielzeit in Millisekunden. Die Uhr darf nur vorwärts laufen.
const hour = 3600000
const soilStep=5*60000
// Die Erde kann schon hell sein, während die Wurzeln noch Wasser haben.
// 24 Stunden Vorrat, darunter sechs Stunden allmählich sinkende Blattspannung.
const wiltSteps=6*hour/soilStep
const fullReserve=24*hour/soilStep+wiltSteps
const recoveryTime=60000
function droop(pot){
  return Math.max(0,1-pot.reserve/wiltSteps)
}
function moist(pot){
  return pot.moisture.reduce((a,b)=>a+b,0)>=.08
}
function recovering(pot){
  return pot.reserve<wiltSteps && moist(pot)
}

function updateSoil(state,index,size){
  const pot=state.pots[index], cells=pot.moisture
  // Geschlossene Topfränder. Erst verteilen, dann verdunsten und aufnehmen.
  const loss=Math.exp(-(.13+.04*size)*soilStep/hour)
  pot.moisture=cells.map((v,i)=>{
    const spread=v+.026*((cells[i-1]??v)+(cells[i+1]??v)-2*v)
    return Math.max(0,(spread+.022)*loss-.022)
  })
  if(!size)return
  if(!moist(pot))pot.reserve=Math.max(0,pot.reserve-1)
  else if(pot.reserve>=wiltSteps)pot.reserve=Math.min(fullReserve,pot.reserve+30)
}

function advanceTerrace(state, now = Date.now(), speed = 1) {
  let remaining=Math.min(Math.max(0,now-state.lastSeen)*speed,12*hour)
  state.lastSeen = Math.max(state.lastSeen, now)
  while(remaining>0){
    const start=state.soilRemainder
    const dt=Math.min(soilStep-start,remaining)
    // Auch bei vielen kurzen Frames keine Bruchteile der Pflanzenzeit verlieren.
    // Die Blätter richten sich schon zwischen zwei Bodenberechnungen auf.
    // Die Differenz ganzer Schritte bleibt auch bei kurzen Frames exakt.
    const ticks=ms=>Math.floor(ms*wiltSteps/recoveryTime)
    for(const pot of state.pots)if(recovering(pot)){
      pot.reserve=Math.min(wiltSteps,pot.reserve+ticks(start+dt)-ticks(start))
    }
    const growth=pot=>pot.reserve>48 || moist(pot) ? dt : Math.floor((start+dt)/2)-Math.floor(start/2)
    state.bioTime+=growth(state.pots[0])
    state.kresseTime+=growth(state.pots[1])
    state.berryTime+=growth(state.pots[2])
    remaining-=dt
    state.soilRemainder=(start+dt)%soilStep
    if(state.soilRemainder)break
    growBasil(state)
    growCress(state)
    growBerry(state)
  }
}

function growBasil(state){
  const plant=state.plants[0]
  const basil=visibleBasil(plant)
  const base=plant.leaves.filter(l=>!basil.hidden.has(l.id)&&!plant.cuts.includes(l.id)).length
  const pairs=basil.shoots.reduce((n,s)=>n+Math.min(1,(state.bioTime-s.born)/s.duration),0)
  const newPairs=plant.life.tips.reduce((n,t)=>n+(basil.hidden.has(t.id)?0:t.nodes.length),0)
  updateSoil(state,0,Math.min(1,.12+(base+2*pairs+newPairs)/22))
  advanceBasil(state,basil.shoots)
}
function growCress(state){
  renewNasturtium(state.plants[1],state.kresseTime)
  const leaves=growingLeaves(state.plants[1],state.kresseTime).filter(l=>!l.cut)
  updateSoil(state,1,leaves.reduce((n,l)=>n+l.radius**2,0)/16000)
}
function growBerry(state){
  const berry=state.plants[2]
  updateSoil(state,2,.45+.25*Math.min(1,state.berryTime/(48*hour)))
  for(const f of berry.fruit)if(f.seenAt!==null && state.berryTime>=f.seenAt+168*hour)renewBerry(state,f)
}

function resumeTerrace(state,previousSchema) {
  advanceTerrace(state)
  // Abwesenheit vor dem Update zählt nur für schon vorhandene Pflanzenteile.
  if(previousSchema<5)for(const axis of state.plants[0].axes)axis.born=state.bioTime
}

function nasturtiumFlowers(){
  return [[87,-323,16,'#ff9026',24],[-96,-267,-24,'#ef5623',36]].map(([dx,dy,angle,color,h],i)=>({
    id:'bluete-'+i,dx,dy,angle,color,radius:42-i*5,delay:h*hour,duration:6*hour
  }))
}
function extendNasturtium(plant){
  plant.cuts=[]
  plant.vines=[
    {id:'ranke-0',dx:157,dy:-170,delay:48*hour,duration:24*hour},
    {id:'ranke-1',dx:-28,dy:-354,delay:96*hour,duration:30*hour}
  ]
  for(const [dx,dy,r,color,h] of [[135,-97,42,'#84b445',72],[196,-212,50,'#539858',78],
    [-98,-353,43,'#569947',126],[27,-382,38,'#8eba4c',132]]){
    plant.leaves.push({id:'schild-'+plant.leaves.length,dx,dy,radius:r,color,angle:dx%29,
      delay:h*hour,duration:10*hour})
  }
  for(const [dx,dy,angle,color,h] of [[195,-285,24,'#eb5423',84],[-48,-414,-17,'#ffae24',144]]){
    plant.flowers.push({id:'bluete-'+plant.flowers.length,dx,dy,angle,color,radius:39,delay:h*hour,duration:6*hour})
  }
  for(const flower of plant.flowers)flower.seenAt=null
}

// Das Beet bleibt begrenzt. Jeder neue Austrieb erhält eine eigene ID und
// gespeicherte Form. Ein Schnitt gilt nur für die damalige Generation.
const flowerSites=[
  [87,-323],[-96,-267],[195,-285,0],[-48,-414,1],
  [10,-218],[111,-399,1],[196,-119,0],[-117,-116]
]
const budCost=24*hour*16
function startRenewal(plant,time){
  const age=plant.wateredAt===null?0:time-plant.wateredAt
  plant.cycle={last:time,credit:0,serial:0,leafIndex:0,nextLeaf:Math.max(192*hour,age+36*hour)}
}

function replacePart(plant,parts,index,form){
  const old=parts[index]
  if(old)plant.cuts=plant.cuts.filter(c=>c.id!==old.id)
  const prefix=parts===plant.flowers?'bluete':'schild'
  parts[index]={...form,id:prefix+'-'+index+'-'+(++plant.cycle.serial)}
}

function renewNasturtium(plant,time){
  if(plant?.wateredAt==null)return
  const {cycle,leaves,flowers,cuts,wateredAt}=plant
  const age=time-wateredAt
  const elapsed=Math.max(0,time-Math.max(cycle.last,wateredAt+144*hour))
  if(elapsed)cycle.last=time
  // Ein abgeschnittenes Blatt bekommt nach einem Tag einen Nachfolger.
  for(const [i,l] of leaves.entries()){
    const cut=cuts.find(c=>c.id===l.id)
    const turn=i===cycle.leafIndex && age>=cycle.nextLeaf
    if(turn){
      cycle.leafIndex=(i+1)%leaves.length
      cycle.nextLeaf=age+36*hour
    }
    if(cut ? time-cut.at<24*hour : !turn || age-l.delay<72*hour)continue
    const angle=(cycle.serial*37+i*19)%59-29
    replacePart(plant,leaves,i,{...l,angle,delay:age-plant.germination,duration:8*hour})
  }
  if(!elapsed)return
  const free=flowers.findIndex(f=>cuts.some(c=>c.id===f.id))
  let seeds=0,oldest=-1
  for(const [i,f] of flowers.entries()){
    if(f.seenAt===null || time-f.seenAt<60*hour || cuts.some(c=>c.id===f.id))continue
    seeds++
    if(time-f.seenAt>=156*hour && (oldest<0 || f.seenAt<flowers[oldest].seenAt))oldest=i
  }
  // Ganzzahlige Fortschrittseinheiten. Ein Schnitt erhöht sofort die Rate,
  // bereits geleistetes Wachstum bleibt erhalten.
  cycle.credit=Math.min(budCost,cycle.credit+elapsed*(16-seeds))
  if(cycle.credit<budCost)return
  const i=free>=0?free:flowers.length<flowerSites.length?flowers.length:oldest
  if(i<0)return // Nur ungesehene Blüten oder noch unreife Früchte.
  cycle.credit=0
  const [x,y]=flowerSites[i],n=cycle.serial+1
  const colors=['#ff8920','#ed5425','#ffb42a','#e64a1c','#ff7520']
  replacePart(plant,flowers,i,{dx:x+(n*11)%17-8,dy:y+(n*7)%13-6,
    angle:n*29%55-27,radius:34+n%7,color:colors[(i+n)%colors.length],
    delay:age,duration:6*hour,seenAt:null})
}

function observeFlowers(plant,time){
  if(plant?.wateredAt==null)return false
  let changed=false
  for(const f of plant.flowers){
    if(f.seenAt===null && time>=plant.wateredAt+f.delay+f.duration){
      f.seenAt=time
      changed=true
    }
  }
  return changed
}

function growingFlowers(plant,time){
  if(seedStage(plant,time)!=='sprout')return []
  const age=time-plant.wateredAt
  return plant.flowers.filter(f=>age>=f.delay && !plant.cuts.some(c=>c.id===f.id)).map(f=>{
    const progress=Math.min(1,(age-f.delay)/f.duration)
    // Erst nach der ersten sichtbaren offenen Blüte beginnt die Blühdauer.
    const h=f.seenAt===null ? 0 : (time-f.seenAt)/hour
    const phase=progress<1?'bud':h<48?'open':h<60?'fading':h<108?'fruit':h<156?'ripening':'ripe'
    const fraction=(start,length)=>Math.max(0,Math.min(1,(h-start)/length))
    return {...f,progress,phase,fade:fraction(48,12),fruit:fraction(60,48),ripe:fraction(108,48)}
  })
}

// Die Reihenfolge der Töpfe entspricht den Pflanzen. Beim Umtopfen
// wechselt das Gefäss mitsamt Erde, die Wasserreserve bleibt in der Pflanze.
function rearrange(state,index,x,y,target=-1,repot=false){
  const {pots,plants}=state
  const offsets=plants.map((p,i)=>p && [p.x-pots[i].x,p.y-pots[i].y])
  const pot=pots[index]
  if(repot){
    const other=pots[target]
    const reserve=pot.reserve
    pot.reserve=other.reserve
    other.reserve=reserve
    pots[index]=other
    pots[target]=pot
  }else{
    if(target>=0){
      const other=pots[target]
      x=other.x
      y=other.y
      other.x=pot.x
      other.y=pot.y
    }
    pot.x=Math.max(190,Math.min(1010,Math.round(x)))
    pot.y=Math.max(460,Math.min(570,Math.round(y)))
    const row=[...pots].sort((a,b)=>a.x-b.x)
    const gap=(a,b)=>potRadius[a.id]+potRadius[b.id]+8
    for(let i=1;i<3;i++)row[i].x=Math.max(row[i].x,row[i-1].x+gap(row[i],row[i-1]))
    row[2].x=Math.min(1010,row[2].x)
    for(let i=1;i>=0;i--)row[i].x=Math.min(row[i].x,row[i+1].x-gap(row[i],row[i+1]))
  }
  for(const [i,p] of plants.entries())if(p){
    p.potId=pots[i].id
    p.x=pots[i].x+offsets[i][0]
    p.y=pots[i].y+offsets[i][1]
  }
}
function renewBerry(state,f){
  f.round++
  f.born=state.berryTime+12*hour
  f.seenAt=null
}
function observeBerries(state){
  let changed=false
  for(const f of state.plants[2].fruit)if(f.seenAt===null && state.berryTime>=f.born){
    f.seenAt=state.berryTime
    changed=true
  }
  return changed
}
function sow(state,x,y) {
  if (state.plants[1]) return
  const pot=state.pots[1]
  const shapes=[
    [-50,-87,36,'#73a946',0,20], [49,-109,42,'#8db644',3,30],
    [-82,-183,57,'#4d9351',65,65], [68,-211,68,'#599e50',110,70],
    [-13,-288,65,'#79ac43',180,90]
  ]
  state.plants[1]={
    id:crypto.randomUUID(),species:'kapuzinerkresse',potId:pot.id,
    x:pot.x+Math.max(-40,Math.min(40,x-pot.x)), y:pot.y+Math.max(-14,Math.min(14,y-pot.y)),
    plantedAt:state.kresseTime,coveredAt:null,wateredAt:null,germination:8*60000,
    flowers:nasturtiumFlowers(),
    leaves:shapes.map(([dx,dy,r,color,start,minutes],i)=>({
      id:'schild-'+i,dx:dx+Math.random()*12-6,dy:dy+Math.random()*12-6,
      radius:r*(.93+Math.random()*.14),angle:Math.random()*42-21,color,
      delay:start*60000,duration:minutes*60000
    }))
  }
  extendNasturtium(state.plants[1])
  startRenewal(state.plants[1],state.kresseTime)
}

function seedStage(plant,time) {
  if (!plant) return 'empty'
  if (plant.coveredAt===null) return 'seed'
  if (plant.wateredAt===null) return 'covered'
  return time-plant.wateredAt<plant.germination ? 'watered' : 'sprout'
}

function waterPot(state,index,cell,amount,speed=1) {
  advanceTerrace(state,Date.now(),speed)
  const pot=state.pots[index]
  pot.moisture[cell]=Math.min(1,pot.moisture[cell]+amount)
  const plant=state.plants[index]
  if (plant?.species==='kapuzinerkresse' && plant.coveredAt!==null && plant.wateredAt===null) {
    plant.wateredAt=state.kresseTime
    return true
  }
  return false
}

function growingLeaves(plant,time) {
  if (seedStage(plant,time)!=='sprout') return []
  const age=time-plant.wateredAt-plant.germination
  return plant.leaves.filter(leaf=>age>=leaf.delay).map(leaf=>{
    const progress=Math.min(1,(age-leaf.delay)/leaf.duration)
    const reach=.32+.68*Math.sqrt(progress)
    const index=plant.leaves.indexOf(leaf)
    const vine=plant.vines[Math.floor((index-5)/2)]
    const x=vine?.dx??0,y=vine?.dy??0
    const until=plant.cycle.nextLeaf-age-plant.germination
    const yellow=index===plant.cycle.leafIndex && age-leaf.delay>=48*hour ?
      Math.max(0,Math.min(1,1-until/(24*hour))) : 0
    return {...leaf,progress,yellow,cut:plant.cuts.some(c=>c.id===leaf.id),
      dx:x+(leaf.dx-x)*reach,dy:y+(leaf.dy-y)*reach,radius:leaf.radius*(.28+.72*Math.sqrt(progress))}
  })
}

// Drei Schnittstellen oberhalb der unteren Blattpaare. Frühere Generationen
// bleiben für Rückgängig erhalten, einschliesslich ihrer eigenen Schnitte.
const stemNodes=[
  {id:'a',x:366,y:300,leaves:['crown-l','crown-r','upper-l','upper-r','inner-r','inner-l','middle']},
  {id:'b',x:304,y:361,leaves:['shoot-l','west','west-low','west-tip']},
  {id:'c',x:433,y:302,leaves:['shoot-r','east','east-low']}
]
// Die ersten 15 Minuten der drei Stunden bleiben die neuen Knospen unsichtbar.
function restingStem(shoot,time) {
  return /^[abc]\d+[LR]$/.test(shoot.id) && shoot.pinchedAt===null && time-shoot.born<15*60000
}
function axisDepth(id){return id.replace(/\d+[LR]/,'').length}
function stemGeneration(plant,id){
  return plant.cuts.filter(c=>c.startsWith('stem-'+id+'-')).length
}
function cutStem(state,node) {
  const plant=state.plants[0]
  const generation=stemGeneration(plant,node.id)+1
  plant.cuts.push('stem-'+node.id+'-'+generation)
  for(const side of [-1,1]){
    const id=node.id+generation+(side<0?'L':'R')
    // Die drei Stiele fächern sich auch nach gemeinsamem Rückschnitt auf.
    const [dx,dy]={
      a:[[-66,-176],[39,-215]],b:[[-115,-175],[-43,-123]],c:[[22,-126],[112,-172]]
    }[node.id][side<0?0:1]
    plant.axes.push(basilAxis(id,'b1',node.x,node.y,dx,dy+Math.random()*14-7,state.bioTime,3*hour,76))
  }
}
function visibleBasil(plant){
  const hidden=new Set()
  for(const cut of plant.cuts)if(cut.startsWith('branch:'))hidden.add(cut.slice(7))
  for(const node of stemNodes){
    const generation=stemGeneration(plant,node.id)
    if(!generation)continue
    for(const id of node.leaves)hidden.add(id)
    for(const a of plant.axes){
      if(a.id[0]===node.id && Number(a.id.match(/\d+/)?.[0]??0)!==generation)hidden.add(a.id)
    }
  }
  const shoots=[...plant.axes,...plant.shoots].filter(s=>{
    if(hidden.has(s.id)||hidden.has(s.parent)||hidden.has(s.source)){
      hidden.add(s.id)
      return false
    }
    return true
  })
  return {hidden,shoots}
}

function terraceMilestone(state) {
  const plant=state.plants[1]
  const leaves=growingLeaves(plant,state.kresseTime)
  const stages=['bud','open','fading','fruit','ripening','ripe']
  const flowers=growingFlowers(plant,state.kresseTime)
  const basil=state.plants[0]
  const berry=state.plants[2]
  return berry.fruit.reduce((n,f)=>n+4*f.round+(f.seenAt===null?0:state.berryTime-f.seenAt<36*hour?1:state.berryTime-f.seenAt<84*hour?2:3),0)+
    (plant?.cycle.serial??0)*100+basil.life.tips.reduce((n,t)=>
    n+10*t.round+t.count+Number(state.bioTime>=t.bud)+Number(t.seenAt!==null),0)+
    visibleBasil(basil).shoots.filter(s=>state.bioTime>=s.born+s.duration).length+
    leaves.length+leaves.filter(l=>l.progress===1).length+
    flowers.reduce((n,f)=>n+1+stages.indexOf(f.phase),0)
}

// Gegenständige Blattpaare und endständige Blüten. Die beiden obersten
// Knoten bleiben in der Krone, ältere werden beim Austrieb abgelöst.
function basilSeason(shoot,start,round=0){
  const id=shoot.id
  const offset=Array.from(id).reduce((n,c)=>n+c.charCodeAt(0),0)-97
  const period=(24+6*((offset+round)%3))*hour
  const lean=(id.startsWith('b')?-1:id.startsWith('c')?1:round%2?1:-1)*(13+offset%13)
  return {id,start,round,period,lean,bud:start+4*period,seenAt:null,count:0,nodes:[]}
}
function advanceBasil(state,shoots){
  const life=state.plants[0].life,time=state.bioTime
  for(const shoot of shoots){
    if(shoot.pinchedAt!=null)continue
    let tip=life.tips.find(t=>t.id===shoot.id)
    if(!tip){
      const start=Math.max(life.since,shoot.born)
      if(time<start+24*hour)continue
      tip=basilSeason(shoot,start)
      life.tips.push(tip)
    }
    if(tip.seenAt!==null && time>=tip.seenAt+120*hour){
      Object.assign(tip,basilSeason(shoot,tip.seenAt+120*hour,tip.round+1))
    }
    while(tip.count<(tip.round?4:3)){
      const born=tip.start+(tip.round?4*hour:tip.period)+tip.count*tip.period
      if(time<born)break
      const number=++tip.count
      const size=Math.min(67,shoot.pair[0].length*.83)*(number%2?1:.78)
      tip.nodes.push({number,born,size,angle:number%2?16:34})
      if(tip.nodes.length>2)tip.nodes.shift()
    }
  }
}
function observeBasil(state){
  const plant=state.plants[0]
  const active=new Set(visibleBasil(plant).shoots.filter(s=>s.pinchedAt==null).map(s=>s.id))
  let changed=false
  for(const t of plant.life.tips){
    if(active.has(t.id) && t.seenAt===null && state.bioTime>=t.bud+24*hour){
      t.seenAt=state.bioTime
      changed=true
    }
  }
  return changed
}
function cutBasilTip(state,id){
  const plant=state.plants[0]
  const shoot=visibleBasil(plant).shoots.find(s=>s.id===id)
  if(!shoot || shoot.pinchedAt!=null)return
  if(!shoot.source && axisDepth(id)<3)return pinchTip(state,id)
  // Am Rand der Krone geht es mit einem neuen Seitentrieb am selben Ansatz weiter.
  const life=plant.life
  const old=life.tips.find(t=>t.id===id)
  if(!old)return
  plant.cuts.push('trim:'+life.trims.length)
  life.trims.push(structuredClone(old))
  Object.assign(old,basilSeason(shoot,state.bioTime,old.round+1))
}

// Die jüngsten gegenständigen Blätter sitzen direkt unter der Endknospe.
function basilAxis(id,parent,x,y,dx,dy,born,duration,length) {
  return {id,parent,x,y,dx,dy,born,duration,pinchedAt:null,
    pair:[-1,1].map(side=>{
      const size=length*(.86+Math.random()*.14)
      return {id:id+(side<0?'-l':'-r'),side,length:size,width:size*(.56+Math.random()*.1),
        angle:-(side*dx>0?16:32)-Math.random()*9,color:side<0?'#81ac37':'#a1c949'}
    })}
}

function basilAxes(time) {
  return [
    basilAxis('a','b1',350,148,6,-86,time,2*hour,82),
    basilAxis('b','b1',261,249,-67,-114,time,4*hour,76),
    basilAxis('c','b1',460,206,63,-99,time,6*hour,72)
  ]
}

function pinchTip(state,id) {
  const plant=state.plants[0]
  const axis=plant.axes.find(a=>a.id===id)
  if(!axis || axis.pinchedAt!==null || axisDepth(id)>=3)return
  axis.pinchedAt=state.bioTime
  const {x,y}=shootForm(axis,state.bioTime)
  plant.cuts.push(id)
  for(const side of [-1,1]){
    const spread=axisDepth(id)===1?64:38
    const dx=Math.max(151-x,Math.min(558-x,side*spread+axis.dx*.16))
    const dy=-Math.min(69+Math.random()*22,Math.max(0,y-36))
    plant.axes.push(basilAxis(id+(side<0?'l':'r'),id,x,y,dx,dy,state.bioTime,2*hour,spread))
  }
}

function undoBasilCut(plant) {
  const id=plant.cuts.pop()
  if(id.startsWith('pick:'))return
  if(id.startsWith('trim:')){
    const old=plant.life.trims.pop()
    Object.assign(plant.life.tips.find(t=>t.id===old.id),old)
    return
  }
  if(id.startsWith('branch:'))return
  if(id.startsWith('stem-')){
    const [,stem,generation]=id.split('-')
    plant.axes=plant.axes.filter(a=>a.id!==stem+generation+'L' && a.id!==stem+generation+'R')
    plant.life.tips=plant.life.tips.filter(t=>plant.axes.some(a=>a.id===t.id)||plant.shoots.some(s=>s.id===t.id))
    return
  }
  const axis=plant.axes.find(a=>a.id===id)
  if(axis){
    axis.pinchedAt=null
    plant.axes=plant.axes.filter(a=>a.parent!==id)
  }else plant.shoots.pop()
  plant.life.tips=plant.life.tips.filter(t=>plant.axes.some(a=>a.id===t.id)||plant.shoots.some(s=>s.id===t.id))
}

function newShoot(state, source) {
  const id = 'trieb-' + (++state.lastShoot)
  const length = 69 + Math.random() * 17
  return {
    id, source: source.id, parent: source.parent ?? 'b1',
    x: source.x, y: source.y,
    dx: source.side * (32 + Math.random() * 16),
    dy: -Math.min(38, Math.max(0, source.y - 92)),
    born: state.bioTime, duration: 2 * hour,
    pair: [-1, 1].map(side => ({
      id: id + (side < 0 ? '-l' : '-r'), side,
      length: length * (side === source.side ? 1 : .81),
      width: length * (.51 + Math.random() * .09),
      angle: -(side === source.side ? 21 : 36) - Math.random() * 9,
      color: side < 0 ? '#8db73b' : '#a3c84b'
    }))
  }
}

function shootForm(shoot, time) {
  const progress = Math.min(1, Math.max(0, (time - shoot.born) / shoot.duration))
  const growth = Math.sqrt(progress)
  // Nach dem Entspitzen bleibt der Knoten stehen. Die Blätter entfalten sich weiter.
  const extension=shoot.pinchedAt==null?growth:Math.sqrt(Math.min(1,(shoot.pinchedAt-shoot.born)/shoot.duration))
  const reach = .19 + .81 * extension
  const x = shoot.x + shoot.dx * reach
  const y = shoot.y + shoot.dy * reach
  return {
    x, y, progress,
    pair: shoot.pair.map(part => ({
      id: part.id, parent: shoot.id, x, y, side: part.side,
      l: part.length * (.25 + .75 * growth),
      w: part.width * (.17 + .83 * growth),
      a: -68 + (part.angle + 68) * growth, color: part.color
    }))
  }
}
