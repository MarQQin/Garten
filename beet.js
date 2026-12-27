// Ab Schema 16 bleibt jeder Garten lesbar. Eine Änderung am Format oder an den
// geprüften Pflanzenzeiten erhöht schemaVersion und ergänzt hier einen Schritt
// unter der bisherigen Nummer. Der Schritt verändert die übergebene Kopie.
// Veröffentlichte Schritte und Gärten in tests/gaerten bleiben unverändert.
const oldestSchema=16
const schemaVersion=18
const migrations={
  // 17 ergänzt Hornklee und Kornblume. Vorhandene Pflanzen bleiben gleich.
  16:()=>{},
  // 18 ergänzt Lein. Vorhandene Pflanzen bleiben gleich.
  17:()=>{}
}
const speciesNames=['basilikum','kapuzinerkresse','walderdbeere','winde',...Object.keys(meadow)]
const bedCount=15

function createGarden(instance,sound){
  const now=Date.now()
  return {schemaVersion,instance,gardenId:crypto.randomUUID(),revision:0,
    createdAt:now,updated:now,appVersion:version,bioTime:0,calendar:now,lastSeen:now,soilRemainder:0,
    beds:Array.from({length:bedCount},()=>({reserve:fullReserve,moisture:Array(17).fill(0)})),
    wet:[],plants:[],settings:{sound}}
}

function ground(x,y){
  const u=(x-588)/534,v=(y-410)/249
  return Math.abs(u)**4+Math.abs(v)**4+.065*Math.sin(x/72+y/67)+.035*Math.cos(x/31-y/44)
}
function spacing(species){
  return .35 * (meadow[species]?.radius??[78,85,70,78][speciesNames.indexOf(species)])
}
function roomFor(state,{x,y},species,ignore){
  const radius=spacing(species)
  return Number.isFinite(x)&&Number.isFinite(y)&&y>=209&&y<=622&&ground(x,y)<.88 &&
    state.plants.every(e=>e===ignore||Math.hypot(x-e.x,(y-e.y)*1.29)>=radius+spacing(e.plant.species))
}

function plantAt(state,point,species){
  const free=state.beds.findIndex((_,i)=>!state.plants.some(p=>p.slot===i))
  const slot=free<0?state.beds.length:free
  const i=speciesNames.indexOf(species)
  if(i<0||slot>=64||!roomFor(state,point,species))return
  state.beds[slot]={reserve:fullReserve,moisture:Array(17).fill(0)}
  const plant=meadow[species]?makeMeadow(species):[createBasil,createNasturtium,createStrawberry,makeVine][i]()
  const entry={id:crypto.randomUUID(),slot,x:point.x,y:point.y,age:0,lastShoot:0,plant}
  state.plants.push(entry)
  return entry
}

function specimen(state,entry){
  const i=speciesNames.indexOf(entry.plant.species)
  const plants=[],pots=[]
  plants[i]=entry.plant
  pots[i]={...state.beds[entry.slot],x:[280,659,996][i],y:[492,518,462][i]}
  return {plants,pots,bioTime:entry.age,kresseTime:entry.age,berryTime:entry.age,lastShoot:entry.lastShoot}
}

function validateGarden(state,target){
  fields(state,'schemaVersion gardenId instance revision createdAt updated appVersion bioTime calendar soilRemainder lastSeen wet plants beds settings')
  valid(state.schemaVersion===schemaVersion && state.instance===target)
  valid(typeof state.gardenId==='string' && /^[a-z0-9_-]{1,128}$/i.test(state.gardenId))
  valid(typeof state.appVersion==='string' && /^\d+\.\d+\.\d+$/.test(state.appVersion))
  valid([state.revision,state.createdAt,state.updated,state.bioTime,state.calendar,state.lastSeen,state.soilRemainder].every(count))
  valid(state.soilRemainder<soilStep)
  fields(state.settings,'sound')
  valid(typeof state.settings.sound==='boolean')
  valid(Array.isArray(state.beds) && state.beds.length>=bedCount && state.beds.length<=64)
  valid(Array.isArray(state.wet)&&state.wet.length<=400)
  for(const w of state.wet){
    fields(w,'x y amount')
    valid(Number.isFinite(w.x)&&Number.isFinite(w.y)&&ground(w.x,w.y)<=1 && w.amount>0 && Number.isFinite(w.amount)&&w.amount<=1)
  }
  for(const bed of state.beds){
    fields(bed,'reserve moisture')
    valid(count(bed.reserve) && bed.reserve<=fullReserve)
    valid(Array.isArray(bed.moisture) && bed.moisture.length===17 &&
      bed.moisture.every(n=>Number.isFinite(n)&&n>=0&&n<=1))
  }
  valid(Array.isArray(state.plants) && state.plants.length<=state.beds.length)
  const slots=new Set(),identities=new Set()
  for(const e of state.plants){
    fields(e,'id slot x y age lastShoot plant')
    valid(typeof e.id==='string' && /^[a-z0-9_-]{1,128}$/i.test(e.id) && !identities.has(e.id))
    valid(count(e.slot) && e.slot<state.beds.length && !slots.has(e.slot))
    valid(count(e.age) && e.age<=state.bioTime && count(e.lastShoot))
    identities.add(e.id)
    slots.add(e.slot)
    const i=speciesNames.indexOf(e.plant?.species)
    valid(i!==-1 && !Object.hasOwn(e.plant,'potId'))
    valid(roomFor(state,e,e.plant.species,e))
    if(meadow[e.plant.species]){validateMeadow(e);continue}
    if(e.plant.species==='winde'){validateVine(e,state.calendar);continue}
    if(i===0)validateBasil(specimen(state,e))
    if(i===1)validateNasturtium(e.plant,e.age)
    if(i===2){
      const {pruned,...original}=e.plant
      validateStrawberry(original,e.age)
      valid(pruned && typeof pruned==='object' && !Array.isArray(pruned))
      for(const [id,at] of Object.entries(pruned)){
        valid(/^(blatt-[0-5]|auslaeufer)$/.test(id) && count(at) && at<=e.age)
      }
    }
  }
  return state
}

function loadGarden(raw,target){
  if(raw?.schemaVersion>schemaVersion)throw new GardenError('Neueres Datenformat. Nur Lesen und Export möglich.')
  if(raw?.schemaVersion<oldestSchema)throw new GardenError('Älteres Datenformat. Original bleibt erhalten.')
  const state=structuredClone(raw)
  while(state?.schemaVersion<schemaVersion){
    migrations[state.schemaVersion](state)
    state.schemaVersion++
  }
  return validateGarden(state,target)
}

// Der erste Guss schwemmt Erde über den Samen. Ein vorheriger Tipp bleibt optional.
function startGermination({plant,age},bed){
  if(plant.wateredAt!==null || !moist(bed))return
  plant.coveredAt??=age
  plant.wateredAt=age
}

function advanceClock(state,now=Date.now(),speed=1){
  // Samen in feuchter Erde angiessen, bevor sie trocknet.
  for(const e of state.plants)startGermination(e,state.beds[e.slot])
  let remaining=Math.min(Math.max(0,now-state.lastSeen)*speed,12*hour)
  // Der Tageswechsel folgt der Ortszeit auch nach längerer Abwesenheit.
  // Nur das Wachstum ist auf zwölf Stunden pro Aufruf begrenzt.
  state.calendar+=speed===1?Math.max(0,now-state.lastSeen):remaining
  state.lastSeen=Math.max(state.lastSeen,now)
  const ticks=ms=>Math.floor(ms*wiltSteps/recoveryTime)
  while(remaining>0){
    const start=state.soilRemainder,dt=Math.min(soilStep-start,remaining)
    state.bioTime+=dt
    remaining-=dt
    state.soilRemainder=(start+dt)%soilStep
    if(!state.soilRemainder)state.wet=state.wet.filter(w=>(w.amount=w.amount*.988-.001)>.01)
    for(const e of state.plants){
      const bed=state.beds[e.slot]
      if(recovering(bed))bed.reserve=Math.min(wiltSteps,bed.reserve+ticks(start+dt)-ticks(start))
      e.age+=bed.reserve>48||moist(bed)?dt:Math.floor((start+dt)/2)-Math.floor(start/2)
      if(state.soilRemainder)continue
      if(e.plant.stems){
        const type=meadow[e.plant.species]
        const size=meadowStage(e.plant,e.plant.stems[0],e.age).size
        updateSoil({pots:state.beds},e.slot,type.water*(.2+.8*size))
        continue
      }
      if(e.plant.species==='winde'){
        const size=vineLength(e.plant,e.age)/vineNodes
        updateSoil({pots:state.beds},e.slot,size)
        continue
      }
      const g=specimen(state,e),i=speciesNames.indexOf(e.plant.species)
      const grow=[growBasil,growCress,growBerry][i]
      grow(g)
      bed.moisture=g.pots[i].moisture
      bed.reserve=g.pots[i].reserve
    }
    if(!state.soilRemainder)state.beds.forEach((bed,i)=>{
      if(bed.moisture.some(v=>v>0) && !state.plants.some(e=>e.slot===i))updateSoil({pots:state.beds},i,0)
    })
  }
  for(const e of state.plants)if(e.plant.species==='winde')renewVine(e,state.calendar)
}

// Die Krone bleibt intakt. Jeder entfernte Blattstiel und der Ausläufer
// treiben unabhängig voneinander nach einer Ruhezeit wieder aus.
function berryReach(plant,id,age){
  const runner=id==='auslaeufer',cut=plant.pruned[id]
  if(cut===undefined&&!runner)return 1
  const elapsed=(age-(cut??0))/hour
  return Math.min(1,Math.max(0,runner?(elapsed-12)/36:(elapsed-6)/24))
}

function growthMilestone(state){
  return state.plants.map(({plant:p,age})=>{
    if(p.stems)return [seedStage(p,age),...p.stems.map(s=>{
      const {phase,size}=meadowStage(p,s,age)
      return size===1?'full-'+phase:phase
    })]
    if(p.species==='winde')return [seedStage(p,age),Math.floor(vineLength(p,age)),p.day,
      ...p.blooms.map(f=>vinePhase(f,state.calendar))]
    if(p.fruit)return p.fruit.map(f=>[f.round,f.seenAt===null?0:age-f.seenAt<36*hour?1:age-f.seenAt<84*hour?2:3])
    if(p.life)return [visibleBasil(p).shoots.filter(s=>age>=s.born+s.duration).length,
      ...p.life.tips.map(t=>[t.round,t.count,t.bud,age>=t.bud,t.seenAt])]
    return [seedStage(p,age),p.cycle.serial,growingLeaves(p,age).map(l=>l.progress===1),growingFlowers(p,age).map(f=>f.phase)]
  }).join('|')
}
