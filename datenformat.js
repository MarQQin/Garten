const ids=['crown-l','crown-r','upper-l','upper-r','shoot-l','shoot-r',
 'inner-r','inner-l','west','east','middle','east-low','west-low','west-tip',
 'front-r','front-l','east-tip','lower-r','lower-l','base']
const green=['#508239','#719936','#8eb63d','#407742','#a3c64a']
const initialLeaves=[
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
].map(([x,y,l,w,a,side,c],i)=>({id:ids[i],x,y,l,w,a,side,color:green[c]}))

const terraceSchema = 11
const soilRadius={topf:166,anzucht:130,glasur:114}
const potRadius={topf:187,anzucht:151,glasur:135}

function addStrawberry(state){
  const pot={id:'glasur',x:996,y:462,reserve:fullReserve,moisture:Array(17).fill(0)}
  state.pots.push(pot)
  state.plants[1]??=null
  state.berryTime=0
  state.plants.push({id:'e1',species:'walderdbeere',x:pot.x,y:pot.y,potId:pot.id,
    runner:{dx:154,dy:40},fruit:[[-93,-126],[58,-194],[104,-88]].map(([dx,dy],i)=>({
      id:'beere-'+i,dx,dy,born:i*18*hour,seenAt:null,round:0
    }))})
  return state
}

function validateStrawberry(berry,pot,time){
  fields(berry,'id species x y potId runner fruit')
  valid(berry.id==='e1' && berry.species==='walderdbeere' && berry.potId===pot.id &&
    berry.x===pot.x && berry.y===pot.y && count(time))
  fields(berry.runner,'dx dy')
  valid(berry.runner.dx===154 && berry.runner.dy===40)
  valid(Array.isArray(berry.fruit) && berry.fruit.length===3)
  for(const [i,f] of berry.fruit.entries()){
    fields(f,'id dx dy born seenAt round')
    geometry(f.dx,f.dy)
    valid(f.id==='beere-'+i && Math.abs(f.dx)<=135 && f.dy>=-235 && f.dy<0 &&
      count(f.born) && count(f.round) && (f.seenAt===null ||
        (count(f.seenAt) && f.seenAt>=f.born && f.seenAt<=time)))
  }
}
const oldObjects = [
  {id:'topf',x:370,y:492}, {id:'kanne',x:919,y:591}, {id:'schere',x:815,y:761}
]
const sceneObjects = [
  {id:'kanne',x:1025,y:620}, {id:'schere',x:914,y:774}, {id:'saatgut',x:520,y:718}
]
function gardenPots(moisture = Array(17).fill(0)) {
  return [{id:'topf',x:280,y:492,moisture},
    {id:'anzucht',x:659,y:518,moisture:Array(17).fill(0)}]
}
class GardenError extends Error {}
function valid(condition, message = 'Ungültiger Spielstand.') {
  if (!condition) throw new GardenError(message)
}
function fields(value, names) {
  valid(value && typeof value === 'object' && !Array.isArray(value))
  const keys = names.split(' ')
  valid(Object.keys(value).length === keys.length && keys.every(k => Object.hasOwn(value,k)))
}
function count(n) {
  return Number.isSafeInteger(n) && n >= 0 && n < 8640000000000000
}
function geometry(x,y) {
  valid([x,y].every(n => Number.isFinite(n) && Math.abs(n) < 1e7))
}
function blade(side, length, width, angle, color) {
  valid([-1,1].includes(side) && [length,width].every(n => Number.isFinite(n) && n>0 && n<=500))
  valid(Number.isFinite(angle) && Math.abs(angle)<=360 && typeof color==='string' && /^#[0-9a-f]{6}$/i.test(color))
}
function validateObjects(objects, expected) {
  valid(Array.isArray(objects) && objects.length === expected.length)
  for (const item of expected) {
    const saved = objects.find(o => o?.id===item.id)
    fields(saved,'id x y')
    valid(saved.x===item.x && saved.y===item.y)
  }
}
function validateNasturtium(plant,pot,time,basilCuts) {
  fields(plant,'id species potId x y plantedAt coveredAt wateredAt germination leaves flowers vines cuts cycle')
  const cycle=plant.cycle
  fields(cycle,'last credit serial leafIndex nextLeaf')
  valid(Object.values(cycle).every(count) && cycle.last<=time && cycle.credit<=budCost &&
    cycle.leafIndex<9 && cycle.nextLeaf>=192*hour)
  const generations=new Set()
  function partId(id,prefix,i){
    const base=prefix+'-'+i
    if(id===base)return prefix==='schild'||i<4
    const n=Number(typeof id==='string'?id.slice(base.length+1):NaN)
    if(!count(n)||!n||n>cycle.serial||generations.has(n)||id!==base+'-'+n)return false
    generations.add(n)
    return true
  }
  valid(typeof plant.id==='string' && /^[a-z0-9_-]{1,128}$/i.test(plant.id) && plant.id!=='b1')
  valid(plant.species==='kapuzinerkresse' && plant.potId===pot.id)
  geometry(plant.x,plant.y)
  valid(Math.abs(plant.x-pot.x)<=62 && Math.abs(plant.y-pot.y)<=14)
  valid(count(plant.plantedAt) && plant.plantedAt<=time)
  valid(plant.coveredAt===null || (count(plant.coveredAt) && plant.coveredAt>=plant.plantedAt && plant.coveredAt<=time))
  valid(plant.wateredAt===null || (plant.coveredAt!==null && count(plant.wateredAt) &&
    plant.wateredAt>=plant.coveredAt && plant.wateredAt<=time))
  valid(count(plant.germination) && plant.germination>0)
  valid(Array.isArray(plant.vines) && plant.vines.length===2)
  for(const [i,v] of plant.vines.entries()){
    fields(v,'id dx dy delay duration')
    geometry(v.dx,v.dy)
    valid(v.id==='ranke-'+i && Math.abs(v.dx)<=230 && v.dy<0 && v.dy>=-420)
    valid(count(v.delay) && count(v.duration) && v.duration>0)
  }
  valid(Array.isArray(plant.flowers) && plant.flowers.length>=4 && plant.flowers.length<=flowerSites.length)
  for(const [i,f] of plant.flowers.entries()){
    fields(f,'id dx dy angle color radius delay duration seenAt')
    valid(f.seenAt===null || (plant.wateredAt!==null && count(f.seenAt) &&
      f.seenAt>=plant.wateredAt+f.delay+f.duration && f.seenAt<=time))
    valid(partId(f.id,'bluete',i) && count(f.delay) && count(f.duration) && f.duration>0)
    geometry(f.dx,f.dy)
    valid(Math.abs(f.dx)<=230 && f.dy<0 && f.dy>=-440)
    blade(1,f.radius,f.radius,f.angle,f.color)
  }
  valid(Array.isArray(plant.leaves) && plant.leaves.length===9)
  for (const [i,leaf] of plant.leaves.entries()) {
    fields(leaf,'id dx dy radius angle color delay duration')
    valid(partId(leaf.id,'schild',i) && count(leaf.delay) && count(leaf.duration) && leaf.duration>0)
    geometry(leaf.dx,leaf.dy)
    valid(Math.abs(leaf.dx)<=230 && leaf.dy<0 && leaf.dy>=-420)
    blade(1,leaf.radius,leaf.radius,leaf.angle,leaf.color)
  }
  valid(Array.isArray(plant.cuts) && Array.isArray(basilCuts))
  const available=new Map()
  if(plant.wateredAt!==null){
    for(const l of plant.leaves)available.set(l.id,plant.wateredAt+plant.germination+l.delay)
    for(const f of plant.flowers)if(f.seenAt!==null)available.set(f.id,f.seenAt+60*hour)
  }
  let previous=0
  for(const c of plant.cuts){
    fields(c,'id after at')
    valid(count(c.at) && c.at<=time && c.at>=available.get(c.id) && available.delete(c.id) &&
      count(c.after) && c.after>=previous && c.after<=basilCuts.length)
    previous=c.after
  }
}
function validateBasilLife(plant,time){
  const life=plant.life
  fields(life,'since tips trims')
  valid(count(life.since) && life.since<=time && Array.isArray(life.tips) && Array.isArray(life.trims))
  const shoots=new Map([...plant.axes,...plant.shoots].map(s=>[s.id,s]))
  const tips=new Map()
  for(const t of [...life.tips,...life.trims]){
    fields(t,'id start round period lean bud seenAt count nodes')
    valid(shoots.has(t.id) && count(t.start) && t.start>=Math.max(life.since,shoots.get(t.id).born) && t.start<=time)
    valid(count(t.round) && [24,30,36].includes(t.period/hour) && t.bud===t.start+4*t.period)
    valid(Number.isFinite(t.lean) && Math.abs(t.lean)<=32)
    valid(t.seenAt===null || (count(t.seenAt) && t.seenAt>=t.bud+24*hour && t.seenAt<=time))
    valid(count(t.count) && t.count<=(t.round?4:3) && Array.isArray(t.nodes) && t.nodes.length===Math.min(t.count,2))
    for(const [i,node] of t.nodes.entries()){
      fields(node,'number born size angle')
      valid(node.number===t.count-t.nodes.length+i+1 && count(node.born) && node.born<=time &&
        node.born===t.start+(t.round?4*hour:t.period)+(node.number-1)*t.period)
      valid(Number.isFinite(node.size) && node.size>0 && node.size<=100 && [16,34].includes(node.angle))
    }
  }
  for(const t of life.tips){
    valid(!tips.has(t.id))
    tips.set(t.id,t)
  }
  let trims=0
  for(const cut of plant.cuts){
    if(cut.startsWith('trim:')){
      const old=life.trims[trims]
      valid(cut==='trim:'+trims && old && tips.get(old.id)?.round>old.round)
      trims++
    }
    if(cut.startsWith('pick:')){
      const m=/^pick:([^:]+):(0|[1-9]\d*):([1-4]):[lr]$/.exec(cut)
      const t=m && tips.get(m[1])
      valid(t && (Number(m[2])<t.round || (Number(m[2])===t.round && Number(m[3])<=t.count)))
    }
  }
  valid(trims===life.trims.length)
}
function validateTerrace(state, target) {
  fields(state,'schemaVersion gardenId instance revision createdAt updated appVersion bioTime kresseTime berryTime soilRemainder lastSeen lastShoot plants pots objects settings')
  valid(count(state.kresseTime) && count(state.soilRemainder) && state.soilRemainder<soilStep)
  valid(state.schemaVersion === terraceSchema && state.instance === target)
  valid(typeof state.gardenId === 'string' && /^[a-z0-9_-]{1,128}$/i.test(state.gardenId))
  valid(typeof state.appVersion === 'string' && /^\d+\.\d+\.\d+$/.test(state.appVersion))
  valid([state.revision,state.createdAt,state.updated,state.bioTime,state.lastSeen,state.lastShoot].every(count))
  fields(state.settings,'sound')
  valid(typeof state.settings.sound === 'boolean')
  validateObjects(state.objects,sceneObjects)
  valid(Array.isArray(state.pots) && state.pots.length===3 && new Set(state.pots.map(p=>p?.id)).size===3)
  for (const [i,pot] of state.pots.entries()) {
    fields(pot,'id x y moisture reserve')
    valid(count(pot.reserve) && pot.reserve<=fullReserve)
    valid(typeof pot.id==='string' && Object.hasOwn(soilRadius,pot.id))
    geometry(pot.x,pot.y)
    valid(pot.x>=190 && pot.x<=1010 && pot.y>=460 && pot.y<=570)
    valid(Array.isArray(pot.moisture) && pot.moisture.length===17 &&
      pot.moisture.every(n => Number.isFinite(n) && n>=0 && n<=1))
  }
  valid(Array.isArray(state.plants) && state.plants.length===3)
  if (state.plants[1]!==null) {
    validateNasturtium(state.plants[1],state.pots[1],state.kresseTime,state.plants[0]?.cuts)
    valid(state.plants[1].id!=='e1')
  }
  validateStrawberry(state.plants[2],state.pots[2],state.berryTime)
  return validateBasil(state)
}
function validateBasil(state){
  const plant = state.plants[0]
  fields(plant,'id species potId x y plantedAt leaves cuts shoots axes life')
  valid(plant.id==='b1' && plant.species==='basilikum' && plant.potId===state.pots[0].id &&
    plant.x===state.pots[0].x-4 && plant.y===state.pots[0].y-1)
  valid(count(plant.plantedAt) && plant.plantedAt<=state.bioTime)
  valid(Array.isArray(plant.leaves) && plant.leaves.length===ids.length)
  const known = new Map()
  for (const leaf of plant.leaves) {
    fields(leaf,'id x y side l w a color')
    valid(ids.includes(leaf.id) && !known.has(leaf.id))
    geometry(leaf.x,leaf.y)
    blade(leaf.side,leaf.l,leaf.w,leaf.a,leaf.color)
    known.set(leaf.id,plant.id)
  }
  valid(Array.isArray(plant.cuts) && new Set(plant.cuts).size===plant.cuts.length && Array.isArray(plant.shoots))
  valid(Array.isArray(plant.axes) && plant.axes.length>=3)
  const roots=new Map([['a',-1],['b',-1],['c',-1]])
  const generations={a:0,b:0,c:0}
  const stems=new Set()
  for(const [i,id] of plant.cuts.entries()){
    valid(typeof id==='string')
    if(!id.startsWith('stem-'))continue
    const stem=id[5]
    valid(/^[abc]$/.test(stem) && id==='stem-'+stem+'-'+(++generations[stem]))
    for(const side of ['L','R'])roots.set(stem+generations[stem]+side,i)
    stems.add(id)
  }
  const axes=new Map()
  const forks=[]
  for(const axis of plant.axes){
    fields(axis,'id parent x y dx dy born duration pinchedAt pair')
    valid(typeof axis.id==='string' && /^[abc](?:[1-9]\d*[LR])?[lr]{0,2}$/.test(axis.id) && !axes.has(axis.id))
    valid(count(axis.born) && axis.born<=state.bioTime && count(axis.duration) && axis.duration>0)
    geometry(axis.x,axis.y)
    geometry(axis.dx,axis.dy)
    if(roots.has(axis.id))valid(axis.parent==='b1')
    else {
      const parent=axes.get(axis.parent)
      valid(axis.parent===axis.id.slice(0,-1) && parent?.pinchedAt===axis.born)
    }
    valid(Array.isArray(axis.pair) && axis.pair.length===2)
    for(const [i,part] of axis.pair.entries()){
      fields(part,'id side length width angle color')
      valid(part.side===(i?1:-1) && part.id===axis.id+(i?'-r':'-l'))
      blade(part.side,part.length,part.width,part.angle,part.color)
      known.set(part.id,axis.id)
    }
    if(axis.pinchedAt!==null){
      valid(axisDepth(axis.id)<3 && count(axis.pinchedAt) && axis.pinchedAt>=axis.born && axis.pinchedAt<=state.bioTime)
      forks.push(axis.id)
    }
    axes.set(axis.id,axis)
  }
  for(const id of roots.keys())valid(axes.has(id))
  valid(forks.every(id=>axes.has(id+'l') && axes.has(id+'r') && plant.cuts.includes(id)))
  const branches=plant.cuts.filter(id=>id.startsWith('branch:'))
  const leafCuts=plant.cuts.filter(id=>!axes.has(id)&&!stems.has(id)&&!id.includes(':'))
  const seasonal=plant.cuts.filter(id=>id.startsWith('trim:')||id.startsWith('pick:'))
  valid(leafCuts.length===plant.shoots.length && plant.cuts.length===leafCuts.length+forks.length+stems.size+branches.length+seasonal.length)
  for(const [i,id] of plant.cuts.entries()){
    const axis=axes.get(id)??axes.get(known.get(id))
    if(axis)valid((roots.get(axis.id)??plant.cuts.indexOf(axis.parent))<i)
  }
  let previous = 0
  for (const [i,shoot] of plant.shoots.entries()) {
    fields(shoot,'id source parent x y dx dy born duration pair')
    valid(typeof shoot.id==='string' && /^trieb-[1-9]\d*$/.test(shoot.id))
    const number = Number(shoot.id.slice(6))
    valid(number>previous && number<=state.lastShoot)
    previous = number
    valid(shoot.source===leafCuts[i] && known.has(shoot.source) && known.get(shoot.source)===shoot.parent)
    geometry(shoot.x,shoot.y)
    geometry(shoot.dx,shoot.dy)
    valid(count(shoot.duration) && shoot.duration>0 && count(shoot.born) && shoot.born<=state.bioTime)
    valid(Array.isArray(shoot.pair) && shoot.pair.length===2)
    for (const [j,part] of shoot.pair.entries()) {
      fields(part,'id side length width angle color')
      valid(part.side===(j ? 1 : -1) && part.id===shoot.id+(j ? '-r' : '-l'))
      blade(part.side,part.length,part.width,part.angle,part.color)
      known.set(part.id,shoot.id)
    }
  }
  for(const cut of branches){
    const id=cut.slice(7)
    const axis=axes.get(id)
    const source=axis?.parent==='b1' ? roots.get(id) :
      plant.cuts.indexOf(axis?.parent ?? plant.shoots.find(s=>s.id===id)?.source)
    valid((source>=0 || roots.has(id)) && source<plant.cuts.indexOf(cut))
  }
  validateBasilLife(plant,state.bioTime)
  return state
}

function createTerrace(instance,sound) {
  const now = Date.now()
  const pots = gardenPots()
  for(const pot of pots)pot.reserve=fullReserve
  return addStrawberry({
    schemaVersion:terraceSchema, instance, gardenId:crypto.randomUUID(), revision:0,kresseTime:0,soilRemainder:0,
    createdAt:now, updated:now, appVersion:version, bioTime:0, lastSeen:now, lastShoot:0,
    plants:[{id:'b1',species:'basilikum',potId:pots[0].id,x:pots[0].x-4,y:pots[0].y-1,plantedAt:0,
      leaves:structuredClone(initialLeaves),cuts:[],shoots:[],axes:basilAxes(0),life:{since:0,tips:[],trims:[]}}],
    pots, objects:structuredClone(sceneObjects), settings:{sound}
  })
}

function loadTerrace(raw,target,sound) {
  if (raw?.schemaVersion > terraceSchema) throw new GardenError('Neueres Datenformat. Nur Lesen und Export möglich.')
  valid([1,2,3,4,5,6,7,8,9,10,terraceSchema].includes(raw?.schemaVersion))
  valid(raw.instance===target || (raw.schemaVersion<3 && raw.instance===undefined && target==='dev'),
    'Die Datei gehört nicht zur ausgewählten Instanz.')
  const state = structuredClone(raw)
  if(state.schemaVersion===5)state.schemaVersion=6
  if(state.schemaVersion===6)return migrateWater(state,target)
  if(state.schemaVersion===7)return migrateFlowers(state,target)
  if(state.schemaVersion===8)return migrateRenewal(state,target)
  if(state.schemaVersion===9)return migrateBasil(state,target)
  if(state.schemaVersion===10)return migrateTerrace(state,target)
  if (state.schemaVersion===terraceSchema) return validateTerrace(state,target)
  valid(Array.isArray(state.plants) && (state.schemaVersion===4 || state.plants.length===1) && state.plants[0]?.id==='b1')
  const plant = state.plants[0]
  if (state.schemaVersion===1) {
    const base = new Map(initialLeaves.map(b=>[b.id,b]))
    Object.assign(state,{schemaVersion:2,bioTime:0,lastShoot:0,lastSeen:Date.now()})
    if (plant.cuts===undefined) plant.cuts=[]
    valid(Array.isArray(plant.cuts))
    plant.shoots=plant.cuts.map(id=>{
      valid(base.has(id))
      return newShoot(state,base.get(id))
    })
  }
  if (state.schemaVersion===2) {
    if (state.instance===undefined) {
      state.instance=target
      state.gardenId=crypto.randomUUID()
    }
    // Das alte Format kennt nur den Zeitpunkt der letzten Änderung.
    Object.assign(state,{schemaVersion:3,createdAt:state.updated || state.lastSeen,
      appVersion:version,objects:structuredClone(oldObjects),settings:{sound}})
    Object.assign(plant,{plantedAt:0,leaves:structuredClone(initialLeaves)})
  }
  if (state.schemaVersion===3) {
    fields(state,'schemaVersion gardenId instance revision createdAt updated appVersion bioTime lastSeen lastShoot plants moisture objects settings')
    fields(plant,'id species x y plantedAt leaves cuts shoots')
    valid(plant.x===366 && plant.y===491 && Array.isArray(state.moisture))
    validateObjects(state.objects,oldObjects)
    // Blätter und Triebe behalten ihre bisherigen Zeichenkoordinaten im Topf.
    state.pots=gardenPots(state.moisture)
    delete state.moisture
    Object.assign(plant,{potId:state.pots[0].id,x:state.pots[0].x-4,y:state.pots[0].y-1})
    state.objects=structuredClone(sceneObjects)
    state.schemaVersion=4
  }
  if(state.schemaVersion===4){
    fields(plant,'id species potId x y plantedAt leaves cuts shoots')
    plant.axes=basilAxes(state.bioTime)
    state.schemaVersion=6
  }
  return migrateWater(state,target)
}

function migrateWater(state,target){
  valid(Array.isArray(state.pots) && Array.isArray(state.plants))
  for(const pot of state.pots){
    fields(pot,'id x y moisture')
    pot.reserve=fullReserve
  }
  if(state.plants[1]){
    fields(state.plants[1],'id species potId x y plantedAt coveredAt wateredAt germination leaves')
    state.plants[1].flowers=nasturtiumFlowers()
  }
  Object.assign(state,{schemaVersion:7,kresseTime:state.bioTime,soilRemainder:0})
  return migrateFlowers(state,target)
}

function migrateFlowers(state,target){
  valid(Array.isArray(state.plants))
  const plant=state.plants[1]
  if(plant){
    fields(plant,'id species potId x y plantedAt coveredAt wateredAt germination leaves flowers')
    valid(Array.isArray(plant.leaves) && plant.leaves.length===5 &&
      Array.isArray(plant.flowers) && plant.flowers.length===2)
    for(const f of plant.flowers)fields(f,'id dx dy angle color radius delay duration')
    extendNasturtium(plant)
  }
  state.schemaVersion=8
  return migrateRenewal(state,target)
}

function migrateRenewal(state,target){
  valid(Array.isArray(state.plants))
  const p=state.plants[1]
  if(p){
    fields(p,'id species potId x y plantedAt coveredAt wateredAt germination leaves flowers vines cuts')
    valid(Array.isArray(p.cuts) && Array.isArray(p.flowers) && p.flowers.length===4)
    for(const c of p.cuts){
      fields(c,'id after')
      c.at=state.kresseTime
    }
    startRenewal(p,state.kresseTime)
  }
  return migrateBasil(state,target)
}

function migrateBasil(state,target){
  const plant=state.plants?.[0]
  fields(plant,'id species potId x y plantedAt leaves cuts shoots axes')
  plant.life={since:state.bioTime,tips:[],trims:[]}
  return migrateTerrace(state,target)
}

function migrateTerrace(state,target){
  valid(Array.isArray(state.plants) && [1,2].includes(state.plants.length) &&
    (state.plants.length===1 || state.plants[1]) && Array.isArray(state.pots) &&
    state.pots.length===2 && state.pots[0]?.id==='topf' && state.pots[1]?.id==='anzucht')
  addStrawberry(state)
  state.schemaVersion=terraceSchema
  return validateTerrace(state,target)
}

function stamp(state) {
  state.updated=Date.now()
  state.appVersion=version
  state.revision++
}
