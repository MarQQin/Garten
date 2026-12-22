// Purpur-Prunkwinde: ein schlingender Leittrieb, neun Blattknoten.
// Die Tageszeit richtet sich nach der Pflanzenuhr, nie nach dem Himmelsregler.
const vineColors=['#5843c5','#3279db','#913abd','#d33986','#b82c64','#7353e2','#bc86e7']
const vineRhythm=6*hour
const vineNodes=9
function makeVine(){
  return {species:'winde',coveredAt:null,wateredAt:null,germination:10*20000,
    color:vineColors[Math.floor(Math.random()*vineColors.length)],
    lean:Math.random()*14-7,side:Math.random()<.5?-1:1,
    nodes:Array.from({length:vineNodes},()=>({size:.83+Math.random()*.28,angle:Math.random()*24-12})),
    base:0,cutAt:null,day:null,blooms:[],firstSeen:false}
}
function vineLength(p,age){
  if(p.wateredAt===null)return 0
  const start=p.cutAt===null?p.wateredAt+p.germination:p.cutAt+2*hour
  return Math.min(vineNodes,p.base+Math.max(0,age-start)/vineRhythm)
}
function vineDate(clock){
  const local=clock-new Date(clock).getTimezoneOffset()*60000
  const day=Math.floor(local/(24*hour))
  return {day,h:local/hour-day*24}
}
function vinePhase(f,clock){
  const {day,h}=vineDate(clock)
  if(day>f.day||h>=19)return 'spent'
  if(h<6)return 'bud'
  if(h<8)return 'opening'
  return h<16?'open':'closing'
}
function renewVine(e,clock){
  const p=e.plant,n=Math.floor(vineLength(p,e.age))
  const {day,h}=vineDate(clock)
  // Nach einem Tag fallen verwelkte Blüten von selbst. Eine unbemerkte
  // erste Knospe wird erst beim nächsten Morgen wieder angeboten.
  p.blooms=p.blooms.filter(f=>day-f.day<2&&(day===f.day||h<16))
  if(n<5||h<4||p.day===day||(p.day===null&&h>=16))return
  p.day=day
  // Eine bisher ungesehene erste Blüte bleibt für den nächsten Morgen erhalten.
  const held=!p.firstSeen&&p.blooms.find(f=>f.day<day)
  if(held)held.day=day
  const sites=[]
  for(let i=n-1;i>=1;i--)if(!p.blooms.some(f=>f.site===i))sites.push(i)
  const count=n>=8?3:2
  for(let j=held?1:0;j<count&&sites.length;j++){
    const index=Math.floor(Math.random()*Math.min(3,sites.length))
    const site=sites.splice(index,1)[0]
    p.blooms.push({day,site,angle:Math.random()*28-14,size:.89+Math.random()*.18})
  }
}
function seeVine(p,clock){
  if(p.firstSeen||!p.blooms.some(f=>vinePhase(f,clock)==='open'))return false
  p.firstSeen=true
  return true
}
function trimVine(e,hit){
  const p=e.plant
  if(hit.flower){
    p.blooms=p.blooms.filter(f=>f!==hit.flower)
  }else{
    // Der oberste verbleibende Knoten übernimmt die Führung.
    p.base=hit.keep
    p.cutAt=e.age
    p.blooms=p.blooms.filter(f=>f.site<p.base)
  }
}
function validateVine(e,clock){
  const p=e.plant
  fields(p,'species coveredAt wateredAt germination color lean side nodes base cutAt day blooms firstSeen')
  valid([200000,600000].includes(p.germination)&&vineColors.includes(p.color)&&[1,-1].includes(p.side))
  const range=(v,a,b)=>Number.isFinite(v)&&v>=a&&v<=b
  valid(range(p.lean,-7,7)&&typeof p.firstSeen==='boolean')
  valid(Array.isArray(p.nodes)&&p.nodes.length===vineNodes)
  for(const node of p.nodes){
    fields(node,'size angle')
    valid(range(node.size,.83,1.12)&&range(node.angle,-12,12))
  }
  valid(p.coveredAt===null||(count(p.coveredAt)&&p.coveredAt<=e.age))
  valid(p.wateredAt===null||(count(p.wateredAt)&&p.coveredAt!==null&&p.wateredAt>=p.coveredAt&&p.wateredAt<=e.age))
  valid(count(p.base)&&p.base<vineNodes)
  valid(p.cutAt===null?p.base===0:count(p.cutAt)&&p.wateredAt!==null&&p.cutAt<=e.age&&
    p.cutAt>=p.wateredAt+p.germination+p.base*vineRhythm)
  valid(p.day===null||(count(p.day)&&p.wateredAt!==null&&p.day<=vineDate(clock).day+1))
  valid(Array.isArray(p.blooms)&&p.blooms.length<=6)
  const used=new Set()
  for(const f of p.blooms){
    fields(f,'day site angle size')
    valid(p.day!==null&&count(f.day)&&f.day<=p.day&&f.day>=p.day-1)
    valid(count(f.site)&&f.site>=1&&f.site<Math.floor(vineLength(p,e.age))&&!used.has(f.site))
    used.add(f.site)
    valid(range(f.angle,-14,14)&&range(f.size,.89,1.08))
  }
}

// Ein Blütentrichter mit fünf verwachsenen Kronblättern und hellen Falten.
function trumpet(color){
  const folds=[0,72,144,216,288].map(a=>`<g transform="rotate(${a})">
    <path d="M-5 0Q-1-13-2-26Q1-15 6-2Z" fill="#fff4ff" opacity=".52"/>
    <path d="M0-7Q4-17 11-24M3-9Q12-17 14-21" stroke="#fff0ff" opacity=".28" fill="none"/>
    <path d="M4-4Q10-15 18-18Q9-11 8-3Z" fill="#51105e" opacity=".19"/>
  </g>`).join('')
  return `<path d="M-2-27Q12-33 19-22Q26-21 26-10Q34 2 24 12Q22 25 9 25Q-2 33-12 24Q-26 24-26 11Q-35 1-26-10Q-26-24-15-24Q-9-31-2-27Z" fill="${color}" stroke="#572c64" stroke-width="2.2"/>
   <path d="M-25-9Q-26-20-15-23Q-7-29-1-26Q15-30 18-21" stroke="#fff2fd" stroke-width="2.6" opacity=".62" fill="none"/>
   ${folds}
   <path d="M-26-9Q-23 17-9 19Q12 29 27 2Q22 22 10 24Q-5 33-13 23Q-28 21-26-9" fill="#481351" opacity=".22"/>
   <ellipse rx="21" ry="22" fill="url(#throat)"/>
   <path d="M-1 5L-2-1M0 5L3 1" stroke="#fff9b7" stroke-width="1.5"/>`
}

function vineLeaf(size,angle,color){
  return `<g transform="rotate(${angle}) scale(${size})">
   <path d="M0 0C-10-22 21-30 33-14Q41-4 50 17Q39 14 24 20C1 30-18 12 0 0Z" fill="${color}" stroke="#254b35" stroke-width="2"/>
   <path d="M0 0Q19-10 48 16Q31 6 19 9Z" fill="#d6e676" opacity=".26"/>
   <path d="M0 0Q19-6 48 16M1 0L9-15M12 0Q18-6 23-15M22 3Q28 1 32-5M0 1L6 14M13 0Q14 7 20 15M25 5L32 13" fill="none" stroke="#d1df89" stroke-width="1.35"/>
  </g>`
}

function vineView(root,e,bed,clock){
  const p=e.plant,stage=seedStage(p,e.age),stress=droop(bed)
  const height=vineLength(p,e.age),targets=[]
  const pole=y=>-y*p.lean/270
  let html=`<path d="M-5 1L${p.lean-4}-272l8-1L5 1Z" fill="#c79151" stroke="#71442c" stroke-width="2"/>
    <path d="M-2 0L${p.lean-2}-271" stroke="#ffe09a" stroke-width="2"/>
    <ellipse cx="${p.lean}" cy="-272" rx="4.5" ry="2.6" fill="#ffe1a3" stroke="#78462c"/>`
  for(const y of [-228,-158,-75])html+=`<path d="M${pole(y)-5} ${y}q4 2 10-1" stroke="#845731" stroke-width="3"/>`
  if(stage==='seed')html+=`<g transform="translate(-15 0) rotate(16)">
    <path d="M-12 0Q-3-18 8-8Q16 0 4 9Q-13 11-12 0" fill="#493028" stroke="#edc48b" stroke-width="2"/>
    <path d="M-5-4Q-1-9 5-6" stroke="#ffdda2" stroke-width="2" fill="none"/></g>`
  else html+=`<path d="M-31 5Q-26-6-16-5Q-8-15 5-8Q20-9 28 6Q-2 13-31 5" fill="${moist(bed)?'#593320':'#ae6c42'}"/>`
  const point=t=>{
    const y=-28*t
    return {x:pole(y)+p.side*7*Math.sin(Math.PI*t),y}
  }
  for(let i=0;i<height;i++){
    const start=point(i),end=point(Math.min(height,i+1))
    const side=p.side*(i%2?-1:1)
    const d=`M${start.x} ${start.y}Q${(start.x+end.x)/2+side*13*fraction(height-i)} ${(start.y+end.y)/2} ${end.x} ${end.y}`
    html+=`<path d="${d}" stroke="#24462a" stroke-width="6" fill="none"/><path d="${d}" stroke="#95c54a" stroke-width="3.3" fill="none"/>`
    if(i>=1&&height-i>.3){
      const mid=point(i+.21)
      targets.push({keep:i,...mid,r:15,mark:`<path class="vineCut" d="M-9 4L9-4" stroke="#fff4b4" stroke-width="4"/>`})
    }
  }
  // An jeder zweiten Kreuzung läuft der Stängel hinter dem Bambus.
  for(let i=1;i<height;i+=2){
    const y=-28*i,x=pole(y)
    html+=`<g transform="translate(${x} ${y})">
      <path d="M-4-10H4V10H-4Z" fill="#c79151"/>
      <path d="M-4-10V10M4-10V10" stroke="#71442c" stroke-width="1.8"/>
      <path d="M-2-10V10" stroke="#ffe09a" stroke-width="2"/>
    </g>`
  }
  if(height>0){
    const size=fraction(height*3)*fraction((3-height)/2)
    if(size>0)for(const side of [-1,1])html+=`<g transform="translate(0 ${-Math.min(14,height*22)}) scale(${side*size} ${size})"><path d="M0 0Q-1-20 13-19Q24-25 25-12Q28-2 0 0Z" fill="#a5cd55" stroke="#426727" stroke-width="2"/></g>`
    for(let i=0;i<height;i++){
      const node=p.nodes[i],side=p.side*(i%2?-1:1)
      const at=point(i+.54),s=fraction((height-i-.54)*2)
      if(!s)continue
      html+=`<g transform="translate(${at.x} ${at.y}) scale(${side*s} ${s})">
        <path d="M0 0Q8-7 16-6" fill="none" stroke="#5d903c" stroke-width="4"/>
        <g transform="translate(16 -6)">${vineLeaf(node.size*.87,node.angle+stress*31,i%3===0?'#538c42':i%3===1?'#75a637':'#44884c')}</g></g>`
    }
    const tip=point(height)
    html+=`<g transform="translate(${tip.x} ${tip.y}) scale(${p.side} 1)">${vineLeaf(.36,-68,'#acd056')}</g>`
  }
  for(const f of p.blooms){
    const at=point(f.site+.55),side=p.side*(f.site%2?-1:1)
    const phase=vinePhase(f,clock),h=vineDate(clock).h
    const open=phase==='spent'?0:Math.min(fraction((h-6)/2),fraction((19-h)/3))
    const wilt=phase==='spent'?1:fraction((h-16)/3)
    const x=at.x+side*42,y=at.y-26+41*wilt+stress*6
    html+=`<path d="M${at.x} ${at.y}Q${x-side*9} ${at.y-20} ${x} ${y}" stroke="#456533" stroke-width="3.5" fill="none"/>`
    const blossom=phase==='spent'?`<g transform="rotate(18)">
      <path d="M-5-11L3-6L6 1L0 10L-7 15L-4 22L-14 16L-18 17L-15 8L-8 5Z" fill="#a06765" stroke="#693939" stroke-width="2"/>
      <path d="M1-6Q6 4-11 9L-12 15M-4-4L-6 6" fill="none" stroke="#f1b789" stroke-width="2"/>
      <path d="M-8-17L-1-14L5-16L5-7L9-3L1-6L-7-2Z" fill="#84923c" stroke="#3b5e29" stroke-width="1.5"/>
    </g>`:open>.04?`<g transform="scale(${.17+.83*open} ${.55+.43*open})">${trumpet(p.color)}</g>`:
      `<g transform="rotate(12)"><path d="M-4 8Q-15-10 0-23Q10-13 5 8Z" fill="${p.color}" stroke="#622c44" stroke-width="2"/>
      <path d="M-3 6Q6-7-1-20" fill="none" stroke="#f4bbdd" stroke-width="2"/>
      <path d="M0 14L-9-3L0 5L9-3Z" fill="#78962b" stroke="#385425"/></g>`
    const r=open>.4?29:20
    const squash=.86+f.angle*.008
    if(open>.04)html+=`<path d="M${x-side*26} ${y+20}l${side*13}-23 ${side*16} 12Z" stroke="#7c4661" fill="#ffded7"/>`
    targets.push({flower:f,x,y,r,mark:`<g class="vineFlower ${phase}" transform="rotate(${f.angle}) scale(${f.size} ${squash*f.size})">${blossom}</g>
      <circle class="vineHalo" r="${r+3}" fill="none"/>`})
  }
  root.innerHTML=html+targets.map(t=>`<g transform="translate(${t.x} ${t.y})">${t.mark}</g>`).join('')
  const elements=[...root.children].slice(root.childElementCount-targets.length)
  targets.forEach((t,i)=>t.el=elements[i])
  return tip=>{
    const q=tip.matrixTransform(root.getScreenCTM().inverse())
    return targets.findLast(t=>Math.hypot(q.x-t.x,q.y-t.y)<t.r)
  }
}
