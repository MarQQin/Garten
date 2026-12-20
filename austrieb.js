// Spielzeit in Millisekunden. Die Uhr darf nur vorwärts laufen.
const hour = 3600000
const soilStep=5*60000
function droop(pot){
  return Math.max(0,1-pot.reserve/72)
}

function updateSoil(state,index,size){
  const pot=state.pots[index], cells=pot.moisture
  // Geschlossene Topfränder. Erst verteilen, dann verdunsten und aufnehmen.
  const loss=Math.exp(-(.115+.055*size)/12)
  pot.moisture=cells.map((v,i)=>{
    const spread=v+.045*((cells[i-1]??v)+(cells[i+1]??v)-2*v)
    return Math.max(0,(spread+.055)*loss-.055)
  })
  if(!size)return
  const water=pot.moisture.reduce((a,b)=>a+b,0)
  pot.reserve=water>=.12 ? Math.min(120,pot.reserve+20) : Math.max(0,pot.reserve-1)
}

function advanceClock(state, now = Date.now(), speed = 1) {
  let remaining=Math.min(Math.max(0,now-state.lastSeen)*speed,12*hour)
  state.lastSeen = Math.max(state.lastSeen, now)
  let basil
  while(remaining>0){
    const start=state.soilRemainder
    const dt=Math.min(soilStep-start,remaining)
    // Auch bei vielen kurzen Frames keine Bruchteile der Pflanzenzeit verlieren.
    const growth=pot=>pot.reserve>48 ? dt : Math.floor((start+dt)/2)-Math.floor(start/2)
    state.bioTime+=growth(state.pots[0])
    state.kresseTime+=growth(state.pots[1])
    remaining-=dt
    state.soilRemainder=(start+dt)%soilStep
    if(state.soilRemainder)break
    const plant=state.plants[0]
    basil??=visibleBasil(plant)
    const base=plant.leaves.filter(l=>!basil.hidden.has(l.id)&&!plant.cuts.includes(l.id)).length
    const pairs=basil.shoots.reduce((n,s)=>n+Math.min(1,(state.bioTime-s.born)/s.duration),0)
    updateSoil(state,0,Math.min(1,.12+(base+2*pairs)/22))
    const leaves=growingLeaves(state.plants[1],state.kresseTime)
    updateSoil(state,1,leaves.reduce((n,l)=>n+l.radius**2,0)/16000)
  }
}

function resumeGarden(state,previousSchema) {
  advanceClock(state)
  // Abwesenheit vor dem Update zählt nur für schon vorhandene Pflanzenteile.
  if(previousSchema<5)for(const axis of state.plants[0].axes)axis.born=state.bioTime
}

function nasturtiumFlowers(){
  return [[87,-323,16,'#ff9026',24],[-96,-267,-24,'#ef5623',36]].map(([dx,dy,angle,color,h],i)=>({
    id:'bluete-'+i,dx,dy,angle,color,radius:42-i*5,delay:h*hour,duration:6*hour
  }))
}
function growingFlowers(plant,time){
  if(seedStage(plant,time)!=='sprout')return []
  const age=time-plant.wateredAt
  return plant.flowers.filter(f=>age>=f.delay).map(f=>({...f,progress:Math.min(1,(age-f.delay)/f.duration)}))
}

// Die individuelle Form und das Spieltempo stehen schon bei der Aussaat fest.
function sow(state,x,y) {
  if (state.plants.length!==1) return
  const pot=state.pots[1]
  const shapes=[
    [-50,-87,36,'#73a946',0,20], [49,-109,42,'#8db644',3,30],
    [-82,-183,57,'#4d9351',65,65], [68,-211,68,'#599e50',110,70],
    [-13,-288,65,'#79ac43',180,90]
  ]
  state.plants.push({
    id:crypto.randomUUID(),species:'kapuzinerkresse',potId:pot.id,
    x:pot.x+Math.max(-40,Math.min(40,x-pot.x)), y:pot.y+Math.max(-14,Math.min(14,y-pot.y)),
    plantedAt:state.kresseTime,coveredAt:null,wateredAt:null,germination:8*60000,
    flowers:nasturtiumFlowers(),
    leaves:shapes.map(([dx,dy,r,color,start,minutes],i)=>({
      id:'schild-'+i,dx:dx+Math.random()*12-6,dy:dy+Math.random()*12-6,
      radius:r*(.93+Math.random()*.14),angle:Math.random()*42-21,color,
      delay:start*60000,duration:minutes*60000
    }))
  })
}

function seedStage(plant,time) {
  if (!plant) return 'empty'
  if (plant.coveredAt===null) return 'seed'
  if (plant.wateredAt===null) return 'covered'
  return time-plant.wateredAt<plant.germination ? 'watered' : 'sprout'
}

function waterPot(state,index,cell,amount,speed=1) {
  advanceClock(state,Date.now(),speed)
  const pot=state.pots[index]
  pot.moisture[cell]=Math.min(1,pot.moisture[cell]+amount)
  const plant=state.plants.find(p=>p.potId===pot.id)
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
    return {...leaf,progress,dx:leaf.dx*reach,dy:leaf.dy*reach,radius:leaf.radius*(.28+.72*Math.sqrt(progress))}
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

function growthMilestone(state) {
  const plant=state.plants[1]
  const leaves=[...growingLeaves(plant,state.kresseTime),...growingFlowers(plant,state.kresseTime)]
  const basil=state.plants[0]
  return visibleBasil(basil).shoots.filter(s=>state.bioTime>=s.born+s.duration).length+
    leaves.length+leaves.filter(l=>l.progress===1).length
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
  if(id.startsWith('branch:'))return
  if(id.startsWith('stem-')){
    const [,stem,generation]=id.split('-')
    plant.axes=plant.axes.filter(a=>a.id!==stem+generation+'L' && a.id!==stem+generation+'R')
    return
  }
  const axis=plant.axes.find(a=>a.id===id)
  if(axis){
    axis.pinchedAt=null
    plant.axes=plant.axes.filter(a=>a.parent!==id)
  }else plant.shoots.pop()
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
