// Zeiten in Spielstunden ab der Keimung. Ein Trieb bleibt über seinen
// Platz in der Liste identifizierbar, auch nach einem Rückschnitt.
const meadow={
  sonnenblume:{name:'Sonnenblume',radius:94,minutes:14,grow:30,previousGrow:96,bloom:120,annual:true,water:1,form:[[0,218]]},
  klatschmohn:{name:'Klatschmohn',radius:72,minutes:9,grow:17,previousGrow:52,bloom:30,annual:true,water:.4,form:[[-9,147],[40,110],[-51,97],[15,78]]},
  mimose:{name:'Mimose',radius:86,minutes:12,grow:19,previousGrow:61,bloom:64,water:.7,form:[[0,133],[-51,85],[53,70]]},
  farn:{name:'Farn',radius:90,minutes:20,grow:9,previousGrow:40,bloom:0,water:.95,form:[[6,154],[-43,133],[53,122],[-79,82],[84,67],[-45,55],[23,68]]},
  schafgarbe:{name:'Schafgarbe',radius:76,minutes:10,grow:21,previousGrow:65,bloom:125,water:.35,form:[[5,153],[-45,111],[42,92]]},
  feldthymian:{name:'Feld-Thymian',radius:69,minutes:12,grow:15,previousGrow:48,bloom:100,water:.25,form:[[0,68],[-42,52],[42,49],[-71,32],[69,28],[-18,35],[21,26]]}
}
function makeMeadow(species){
  const type=meadow[species]
  return {species,coveredAt:null,wateredAt:null,germination:type.minutes*20000,
    stems:type.form.map(([x,h],i)=>({
      x:x+Math.random()*14-7,height:h*(.92+Math.random()*.16),
      delay:Math.round(i*type.grow*hour*.13),cutAt:null,seenAt:null
    }))}
}
// Die gespeicherte Keimzeit identifiziert den Wachstumsplan. Alte Pflanzen
// behalten damit auch die Zeitpunkte ihrer Schnitte und ersten Blüten.
function previousMeadowTiming(p){
  return p.germination===meadow[p.species].minutes*60000
}
function meadowGrowthHours(p){
  const type=meadow[p.species]
  return previousMeadowTiming(p)?type.previousGrow:type.grow
}
function stemStart(p,s){
  return s.cutAt===null?p.wateredAt+p.germination+s.delay:s.cutAt+8*hour
}
function meadowStage(p,s,age){
  const type=meadow[p.species]
  const elapsed=(age-stemStart(p,s))/hour
  const grow=meadowGrowthHours(p)*(s.cutAt===null?1:.75)
  const size=Math.min(1,Math.max(0,elapsed/grow))
  if(p.wateredAt===null||elapsed<0)return {size:0,phase:'rest'}
  const earlyBud=p.species==='klatschmohn'&&!previousMeadowTiming(p)
  const bud=earlyBud ? .65 : .8
  if(!type.bloom||size<bud)return {size,phase:'green'}
  if(size<1)return {size,phase:'bud'}
  // Die erste offene Blüte wartet, bis der Garten sichtbar war.
  const since=s.seenAt===null?0:(age-s.seenAt)/hour
  if(type.annual)return {size,phase:since<type.bloom?'open':'seedhead'}
  const cycle=since%(type.bloom+36)
  return {size,phase:cycle<type.bloom?'open':cycle<type.bloom+18?'spent':'bud'}
}
function seeMeadow(e){
  let changed=false
  for(const s of e.plant.stems){
    if(s.seenAt===null&&meadowStage(e.plant,s,e.age).phase==='open'){
      s.seenAt=e.age
      changed=true
    }
  }
  return changed
}
function validateMeadow({plant:p,age}){
  fields(p,'species coveredAt wateredAt germination stems')
  const type=meadow[p.species]
  valid(p.germination===type.minutes*20000||previousMeadowTiming(p))
  const grow=meadowGrowthHours(p)
  valid(p.coveredAt===null||count(p.coveredAt)&&p.coveredAt<=age)
  valid(p.wateredAt===null||count(p.wateredAt)&&p.wateredAt<=age&&p.coveredAt!==null&&p.coveredAt<=p.wateredAt)
  valid(Array.isArray(p.stems)&&p.stems.length===type.form.length)
  for(const [i,s] of p.stems.entries()){
    fields(s,'x height delay cutAt seenAt')
    const [x,h]=type.form[i]
    valid(Number.isFinite(s.x)&&Math.abs(s.x-x)<=7 && Number.isFinite(s.height)&&s.height>=.92*h&&s.height<=1.08*h)
    valid(count(s.delay)&&s.delay<=grow*hour)
    valid(s.cutAt===null||count(s.cutAt)&&s.cutAt<=age&&p.wateredAt!==null&&s.cutAt>=p.wateredAt+p.germination+s.delay)
    valid(s.seenAt===null||count(s.seenAt)&&s.seenAt<=age&&p.wateredAt!==null&&type.bloom>0&&
      s.seenAt>=stemStart(p,s)+grow*hour*(s.cutAt===null?1:.75))
  }
}
