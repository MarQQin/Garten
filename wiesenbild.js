// Lokale Koordinaten, Boden bei y=0.
function cluster(n,draw){
  return Array.from({length:n},(_,i)=>draw(i)).join('')
}
function tuft(x,y,angle,scale,content){
  return `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})">${content}</g>`
}
function twig(d,width=3,color='#8cb444'){
  return `<path d="${d}" fill="none" stroke="#39562c" stroke-width="${width+1.7}"/><path class="stalk" d="${d}" fill="none" stroke="${color}" stroke-width="${width}"/>`
}
function sunflower(){
  return cluster(28,i=>tuft(0,0,i*360/28,i%2?1:.83,
    `<path d="M-4-15Q-12-34 1-49Q11-33 4-15Z" fill="${i%2?'#ffcf27':'#ffab12'}" stroke="#b56614" stroke-width="1.4"/>
     <path d="M0-21L1-41" stroke="#ffe670" stroke-width="1.6"/>`))+
    `<circle r="24" fill="#b56523" stroke="#773a19" stroke-width="2"/><circle r="19" fill="#61331b"/>`+
    cluster(85,i=>{
      const d=Math.sqrt(i)*2.4,a=i*2.4
      return `<circle cx="${Math.cos(a)*d}" cy="${Math.sin(a)*d}" r="1.55" fill="${d>18?'#ffb521':i%3?'#955323':'#ce8636'}"/>`
    })
}
function poppy(){
  return cluster(4,i=>tuft(0,0,17+i*91,i%2?.92:1,
    `<path d="M0 3Q-27-7-21-22Q-5-36 3-32Q22-35 22-19Q21-5 0 3Z" stroke="#932616" stroke-width="1.7" fill="${['#dc331f','#ee4422','#ff5a32','#f3371d'][i]}"/>
     <path d="M-3-6L-12-23M2-7L7-27M6-9L15-19" stroke="#ff9071" opacity=".68" stroke-width="1.5"/>
     <path d="M0 1L-9-8Q1-16 8-8Z" fill="#4f212a"/>`))+
    cluster(14,i=>tuft(0,0,26*i,1,'<circle cy="-9" r="1.4" fill="#ede2a4"/>'))+
    `<circle r="6" stroke="#422427" stroke-width="2" fill="#acb456"/><path d="M0-4V4M-4 0H4M-3-3L3 3M-3 3L3-3" stroke="#5f5721" stroke-width="1.4"/>`
}
function silkBall(){
  return `<circle r="13" fill="#ce5998" stroke="#993e64" stroke-width="2"/>`+
    cluster(38,i=>tuft(0,0,i*137.5,.64+(i%6)*.085,
      `<path d="M0-2L1-19" stroke="${i%2?'#ffbdd4':'#f781b4'}" stroke-width="1.8"/><circle cx="1" cy="-19" r="1.6" fill="#fff2d0"/>`))
}
function florets(thyme){
  const petals=cluster(5,i=>`<circle cx="${Math.cos(i*1.257)*3}" cy="${Math.sin(i*1.257)*3}" r="2.7"/>`)
  return `<g stroke="${thyme?'#803963':'#a77e4a'}" stroke-width="1.9" paint-order="stroke" fill="${thyme?'#cc80bf':'#fff9db'}">${petals}</g>
    <circle r="1.8" fill="${thyme?'#86235b':'#f4ac26'}"/>`
}
// Schmetterlingsblüte von der Seite: Fahne oben, Flügel und Schiffchen vorn.
function peaFloret(){
  return `<path d="M3-1Q-7-9-3-17Q6-22 11-14Q12-6 6-1Z" fill="#ffd21f" stroke="#a96a12" stroke-width="1.5"/>
    <path d="M3-5L0-14M5-5L5-16" stroke="#e8742a" stroke-width="1.2"/>
    <path d="M1 1Q8-9 18-6Q21-1 14 3Q7 5 1 1Z" fill="#ffc21a" stroke="#a96a12" stroke-width="1.5"/>
    <path d="M7-1Q12-4 16-3" fill="none" stroke="#fff08a" stroke-width="1.4"/>
    <path d="M-5 2Q-3-4 4-3L3 3Q-1 5-5 2Z" fill="#8fae4a" stroke="#46622f" stroke-width="1.2"/>`
}
function trefoil(){
  return [[-1,22],[1,22],[-1,-22],[1,-22],[1,-66]].map(([side,angle])=>
    `<g transform="scale(${side} 1) rotate(${angle}) translate(5 0)"><use href="#peaFloret"/></g>`).join('')
}
// Hüllkelch der Kornblume mit dachziegelartigen Schuppen.
function scales(dry){
  return `<path d="M-6 21Q-14 12-7 0H7Q14 12 6 21Q0 25-6 21Z" fill="${dry?'#cdae6c':'#87a05a'}" stroke="${dry?'#75562c':'#40572f'}" stroke-width="1.8"/>
    <path d="M-9 8L-5 12L0 7L5 12L9 8M-9 14L-4 18L0 13L4 18L9 14" fill="none" stroke="${dry?'#8b6733':'#4b4a2c'}" stroke-width="1.3"/>`
}
function cornflower(){
  return scales()+`<g transform="translate(0 -4) scale(.9 .76)">`+
    cluster(9,i=>tuft(0,0,i*40+6*Math.sin(i*5),i%2?.93:1.04,
      `<path d="M-2-7Q-4-17-11-26L-6-25L-6-33L-1-28L3-34L5-27L11-29Q5-17 2-7Z" fill="${['#3f62d6','#5479ea','#3556c4'][i%3]}" stroke="#223a8c" stroke-width="1.4"/>
       <path d="M0-10L-1-25M1-12L5-24" stroke="#a5bdff" stroke-width="1.2"/>`))+
    cluster(13,i=>tuft(0,0,i*137.5,.6+i%4*.13,
      `<path d="M0 0L1-13" stroke="${i%2?'#7a3fa6':'#5a2f8c'}" stroke-width="2.4"/><circle cx="1" cy="-13" r="1.7" fill="#e6c9f2"/>`))+'</g>'
}
// Eine Leinblüte hält nur einen Tag. Darum stehen Blüte, Knospe und junge Kapsel zugleich am Trieb.
function flaxBloom(){
  return cluster(5,i=>tuft(0,0,i*72+4*Math.sin(i*3),i%2?.96:1.03,
    `<path d="M-2-2Q-14-12-12-20Q-7-27 0-24Q8-27 12-19Q13-11 2-2Z" fill="${['#8dbbf2','#a3ccf8','#7fb0ec'][i%3]}" stroke="#4169ad" stroke-width="1.4"/>
     <path d="M0-5V-21M-2-6L-7-18M2-6L7-18" fill="none" stroke="#5078c2" stroke-width="1"/>`))+
    '<circle r="5" fill="#f4f3cf"/>'+
    cluster(5,i=>tuft(0,0,36+i*72,1,'<path d="M0 0V-6" stroke="#dfe7f5" stroke-width="1.3"/><circle cy="-7" r="1.8" fill="#3c55a0"/>'))+
    '<circle r="1.7" fill="#9bb04a"/>'
}
function flaxBud(open){
  return (open?'<path d="M-4-12Q-4-22 1-25Q6-20 4-12Z" fill="#8dbbf2" stroke="#4169ad" stroke-width="1.4"/>':'')+
    '<path d="M0 1Q-9-4-5-12L0-18L5-12Q9-4 0 1Z" fill="#8fae5c" stroke="#435f35" stroke-width="1.6"/><path d="M0-1V-14" stroke="#d2dd96" stroke-width="1.2"/>'
}
function flaxCapsule(dry){
  const [fill,line,light]=dry?['#c99a4e','#73502a','#ecd092']:['#9db65c','#4b6536','#d6e09c']
  return `<path d="M0 1Q-10-2-9-10Q-7-18 0-21Q7-18 9-10Q10-2 0 1Z" fill="${fill}" stroke="${line}" stroke-width="1.6"/>
    <path d="M-1-1Q-5-10-1-18M2-1Q6-9 2-17" fill="none" stroke="${light}" stroke-width="1.2"/>
    <path d="M-8-4L-6-12L-2-4L0-13L3-4L7-12L8-4Q4 2 0 2Q-4 2-8-4Z" fill="${dry?'#a87a3c':'#7f9d50'}" stroke="${line}" stroke-width="1"/>`
}
// Lockerer Blütenstand mit nickenden Knospen.
function flaxHead(phase){
  const dry=phase==='seedhead',color=dry?'#c2a062':'#a0b96c'
  const branches=twig('M0 20Q-15 14-21 0',1.3,color)+twig('M0 13Q14 8 22-5',1.3,color)
  if(dry)return branches+tuft(-21,0,-14,.86,flaxCapsule(true))+tuft(22,-5,16,.92,flaxCapsule(true))+flaxCapsule(true)
  const nod=twig('M0 24Q17 21 21 13Q23 8 26 13',1.2,color)
  if(phase==='bud')return branches+nod+tuft(26,13,168,.66,flaxBud())+tuft(-21,0,-24,.8,flaxBud())+
    tuft(22,-5,22,.85,flaxBud())+flaxBud(true)
  return branches+nod+tuft(26,13,168,.66,flaxBud())+tuft(22,-5,18,.8,flaxCapsule())+
    tuft(-21,0,-16,.52,'<use href="#flaxBloom"/>')+tuft(0,-5,0,.74,'<use href="#flaxBloom"/>')
}
// Lippenblüten in Quirlen übereinander, oben schliesst die Ähre mit Knospen.
function lavenderHead(phase){
  const [calyx,line]={spent:['#a3927f','#66574a'],bud:['#8d86b5','#4d4672']}[phase]??['#7a62b8','#41306f']
  return twig('M0 6V-44',1.6,'#9db287')+cluster(7,i=>{
    const y=2-i*8,w=1-.09*i
    return tuft(0,y,0,w,[-1,1,0].map(side=>
      `<path d="M${side*3} 2Q${side*12-4}-3 ${side*9}-10Q${side*8+5}-4 ${side*3} 2Z" fill="${calyx}" stroke="${line}" stroke-width="1.3"/>`+
      (phase==='open'&&i<6?`<path d="M${side*9}-9q-5-1-4-5q3-2 4 1q2-4 5-1q1 4-5 5Z" fill="${(i+side)%2?'#b79cf0':'#9c7ce2'}" stroke="#5a3fa0" stroke-width=".9"/>`:'')).join(''))
  })
}
function meadowFlower(species){
  if(species==='lavendel')return lavenderHead('open')
  if(species==='lein')return flaxHead('open')
  if(species==='hornklee')return trefoil()
  if(species==='kornblume')return cornflower()
  if(species==='sonnenblume')return sunflower()
  if(species==='klatschmohn')return poppy()
  if(species==='mimose')return silkBall()
  if(species==='feldthymian')return cluster(10,i=>tuft(Math.sin(i*2.4)*8,9-i*2,37*i,.77+i%3*.1,'<use href="#pinkFloret"/>'))
  if(species==='schafgarbe'){
    let stems='',heads=''
    for(const x of [-29,-14,0,15,30]){
      const y=-13+Math.abs(x)*.26
      stems+=twig(`M0 13Q${x*.74} 7 ${x} ${y}`,1.5)
      heads+=cluster(4,i=>tuft(x+Math.cos(i*1.63)*6,y+Math.sin(i*1.63)*4,i*40,.8+i%2*.17,'<use href="#creamFloret"/>'))
    }
    return stems+heads
  }
  return ''
}
function sunLeaf(){
  return `<path d="M0 0Q-4-22 19-21L22-24L31-20L35-22L43-15L46-16L53-8L65-3Q48 5 42 13L40 11L31 19L28 16L19 20L18 17Q-2 19 0 0Z" fill="#76a440" stroke="#315326" stroke-width="2"/>
    <path d="M0 0Q28-5 60-3M9-1L21-16M22-2L34-15M35-3L44-11M11-1L20 12M23-3L32 12M36-3L44 5" fill="none" stroke="#c8dc75" stroke-width="1.6"/>`
}
function mimosaLeaf(){
  const pairs=cluster(10,i=>{
    const y=-5-i*4
    return `<path d="M0 ${y}q-12-1-9-6Q-6 ${y-8} 0 ${y}q12-1 9-6Q6 ${y-8} 0 ${y}" fill="${i%2?'#83b54d':'#6a9e44'}" stroke="#315734" stroke-width=".85"/>`
  })
  return `<g class="fan">${[-51,-16,19,54].map(a=>tuft(0,0,a,1,`<g class="pinna">${pairs}</g><path d="M0 0V-42" stroke="#507734" stroke-width="1.6"/>`)).join('')}</g>`
}
function dividedLeaf(yarrow){
  const n=yarrow?13:6
  const d=cluster(n,i=>{
    const x=4+i*43/n,w=(yarrow?9:12)*Math.sin(.45+2.55*i/n)
    return `M${x} 0q-1 ${-w*.7} 8 ${-w}l-2 ${w*.55} 3 -1L${x+3} 0q7 ${w*.5} 6 ${w}Q${x} ${w*.75} ${x} 0`
  })
  return `<path d="${d}" fill="${yarrow?'#779944':'#749b57'}" stroke="#37542a" stroke-width="${yarrow?.85:1.4}"/>
    <path d="M0 0H51" stroke="#aec565" stroke-width="2"/>`
}
function fernBlade(size){
  const reach=125*size
  let blade=twig(`M0 0Q-5 ${-reach*.63} 0 ${-reach}`,3.3)
  for(let i=0;i<13;i++){
    const t=(i+1)/13,unfold=Math.min(1,(size-t)*6+1)
    if(unfold<=0)continue
    const l=(.24+.8*Math.sin(Math.PI*(t+.09)*.87))*unfold
    for(const side of [-1,1]){
      blade+=`<g data-foliage="" transform="translate(-2 ${-16-8*i}) scale(${side*l} ${l}) rotate(${-12-32*t})">
        <path d="M0 0Q3-8 10-6L9-8L18-6L18-8L25-5L26-7L36-3Q26 5 20 3L21 5L12 4L14 6Q6 7 0 0" fill="${i%3===0?'#4f8a47':'#74ab4d'}" stroke="#264c2c" stroke-width="1.45"/>
        <path d="M0 0L31-3M9-1L15-5M15-1L21 2" fill="none" stroke="#bad878" stroke-width="1.3"/></g>`
    }
  }
  if(size<.98)blade+=tuft(0,-reach,0,Math.min(1,(1-size)*4),twig('M0 0C-8-24 21-26 19-10C18 2 4 0 7-9Q9-14 13-10',5,'#b7cf56'))
  return blade
}
function meadowHead(species,phase){
  if(phase==='green')return ''
  if(phase==='open')return `<use href="#bloom-${species}"/>`
  if(species==='lein')return flaxHead(phase)
  if(species==='lavendel')return lavenderHead(phase)
  if(species==='hornklee'){
    // Die gespreizten Hülsen erinnern an einen Vogelfuss.
    if(phase==='spent')return cluster(4,i=>tuft(0,0,[-104,-38,30,98][i],.74,
      `<path d="M-1.6 0Q-3-14 0-27Q3-14 1.6 0Z" fill="${i%2?'#94603a':'#7c4b30'}" stroke="#472a1c" stroke-width="1.3"/><path d="M0-26V-31" stroke="#472a1c" stroke-width="1.2"/>`))
    return cluster(4,i=>tuft(0,0,[-72,-26,24,70][i],1,
      `<path d="M-2 0Q-6-9 0-17Q6-9 2 0Z" fill="${i%2?'#e2562c':'#f0922a'}" stroke="#8d3a1c" stroke-width="1.4"/><path d="M-3 1L-2-6L0-3L2-6L3 1Z" fill="#8fae4a" stroke="#46622f"/>`))
  }
  if(species==='kornblume'){
    if(phase==='seedhead')return cluster(9,i=>tuft(0,3,-52+13*i,1,
      '<path d="M0 0V-14" stroke="#75562c" stroke-width="3"/><path d="M0 0V-14" stroke="#f0dcaa" stroke-width="1.6"/>'))+scales(true)
    return '<path d="M-5 3L-7-9L-3-5L0-13L3-5L7-9L5 3Z" fill="#456ade" stroke="#223a8c" stroke-width="1.4"/>'+scales()
  }
  if(phase==='seedhead'){
    if(species==='sonnenblume')return `<g transform="rotate(28) scale(1 .73)">
      <circle r="34" fill="#885226" stroke="#655126" stroke-width="6"/>
      ${cluster(72,i=>`<circle cx="${3.45*Math.sqrt(i)*Math.cos(i*2.4)}" cy="${3.45*Math.sqrt(i)*Math.sin(i*2.4)}" r="2.6" fill="#372b1d" stroke="#d6a555"/>`)}</g>`
    return `<path d="M-10-14Q-16 2 0 10Q16 2 10-14Z" fill="#9c9956" stroke="#52522d" stroke-width="2"/>
      <path d="M-5-13Q-6 1 0 7Q6 1 5-13" stroke="#dfc180" fill="none" stroke-width="2"/>
      <ellipse cy="-14" rx="13" ry="4" fill="#c59856" stroke="#6e4d2b" stroke-width="2"/>`
  }
  if(phase==='spent')return cluster(5,i=>tuft(0,0,36*i-70,1,
    '<path d="M0 0V-10" stroke="#786333" stroke-width="2"/><circle cy="-10" r="3.5" fill="#c49154"/>'))
  const bud=`<path d="M0 5Q-20-8-1-22Q19-10 0 5Z" fill="#8ea849" stroke="#416039" stroke-width="2"/><path d="M0 2Q-5-12-1-20" fill="none" stroke="#dbd980" stroke-width="2"/>`
  if(species==='klatschmohn')return twig('M0 1C1-20 19-22 19-4',2)+tuft(19,-4,174,.9,bud)
  return tuft(0,0,4,species==='sonnenblume'?1.6:.7,bud)
}
function meadowLeaf(species){
  if(species==='sonnenblume')return sunLeaf()
  if(species==='mimose')return twig('M0 0L22-10',2)+tuft(22,-10,54,.83,mimosaLeaf())
  if(species==='feldthymian')return `<path d="M0 0Q6-17 17-10Q21 1 0 0" fill="#6b9754" stroke="#355535" stroke-width="1.7"/><path d="M0 0L13-8" stroke="#bad584"/>`
  if(species==='hornklee')return `<g fill="#6fa348" stroke="#33562c" stroke-width="1.3">
    ${[[0,-62,.8],[0,42,.8],[9,-52,1],[9,30,1],[10,-10,1.12]].map(([x,angle,scale])=>
      tuft(x,-x*.25,angle,scale,'<path d="M0 0Q6-7 13-4Q16 0 13 3Q6 6 0 0Z"/>')).join('')}</g>
    <path d="M0 0L18-4" stroke="#c0d884" stroke-width="1.2"/>`
  if(species==='lavendel')return '<path d="M0-1Q17-6 36-1Q17 4 0 1Z" fill="#94ab8c" stroke="#4c6650" stroke-width="1.3"/><path d="M2 0H28" stroke="#dbe6cb" stroke-width="1"/>'
  if(species==='kornblume')return `<path d="M0-2Q26-10 54-3Q27 3 0 3Z" fill="#8ba683" stroke="#435c40" stroke-width="1.5"/><path d="M2 0Q26-5 45-3" fill="none" stroke="#d3e0c0" stroke-width="1.2"/>`
  if(species==='lein')return '<path d="M0-1Q15-6 31-1Q15 4 0 1Z" fill="#86a869" stroke="#3f5f3a" stroke-width="1.3"/><path d="M2 0H24" stroke="#cbdcab" stroke-width="1"/>'
  return dividedLeaf(species==='schafgarbe')
}
function meadowShoot(species,i,size,phase,x,h,stress){
  const sun=species==='sonnenblume',thyme=species==='feldthymian'
  const clover=species==='hornklee',corn=species==='kornblume',low=thyme||clover
  const lavender=species==='lavendel',flax=species==='lein',poppy=species==='klatschmohn',sensitive=species==='mimose'
  const width=sun?7:poppy||flax?1.8:low||corn||lavender?2.1:3
  const bend=low?x*.91:x*.32
  let art=twig(`M0 0Q${bend} ${-h*.36} ${x} ${-h}`,width,thyme?'#a78950':corn||lavender?'#9db287':flax?(phase==='seedhead'?'#bfa765':'#a0b96c'):'#98b751')
  const count=sun?7:flax?11:sensitive?2:poppy?3:5
  const leaf=meadowLeaf(species)
  for(let j=0;j<count;j++){
    const t=(j+1)/(count+1)*(lavender?.5:poppy?.58:flax?.84:.92)
    const a=x*t*t+2*(1-t)*t*bend,b=-h*(t*t+2*(1-t)*t*.36)
    const scale=Math.min(1,size*2)*(1-.36*t)*(i&&!low?.8:1)
    for(const side of [-1,1]){
      if(!thyme&&!lavender&&j>0&&(j+i)%2===(side===1?1:0))continue
      const angle=(sun?8:sensitive?-8:corn?-52:lavender?-50:flax?-48:-27)+stress*46-14*Math.sin(i+side+j*2)
      art+=`<g ${low?'data-foliage=""':''} transform="translate(${a} ${b}) scale(${side*scale} ${scale}) rotate(${angle})">${leaf}</g>`
    }
  }
  return art+tuft(x,-h,x*.18,i?.86:1,meadowHead(species,phase))
}
function seedlingPair(size){
  const blade='<path d="M0 0C0-22 28-20 20-8Q15 0 0 0Z" fill="#a6ca51" stroke="#3b652b" stroke-width="2"/><path d="M2-2L15-10" stroke="#e1ec87" stroke-width="1.6"/>'
  return twig('M0 0Q-3-7 0-13',3)+tuft(0,-12,0,size,blade+'<g transform="scale(-1 1)">'+blade+'</g>')
}
function meadowView(root,e,bed){
  const p=e.plant,stage=seedStage(p,e.age),stress=droop(bed)
  if(stage!=='sprout'){
    root.innerHTML=stage==='seed'?p.species==='farn'?
      cluster(12,i=>`<circle cx="${Math.sin(i*4)*13}" cy="${Math.cos(i*2)*5}" r="2" fill="#ffdc8f" stroke="#77532f"/>`):
      '<use href="#grainSeed"/>':
      `<path d="M-25 4Q-18-16 1-10Q21-11 25 5Q-3 10-25 4" fill="${moist(bed)?'#593320':'#ae6c42'}"/>`
    return ()=>null
  }
  const targets=[]
  let html=''
  // Frühe Blätter und Wedel werden rasch erkennbar. Die Blütenphase
  // bleibt an die artspezifische Wachstumszeit gebunden.
  const displayGrowth=Math.sqrt
  const first=p.stems[0]
  const progress=displayGrowth(meadowStage(p,first,e.age).size)
  if(first.cutAt===null&&progress<.23&&p.species!=='farn'){
    html=seedlingPair(Math.min(1,(.23-progress)*9))
  }
  for(const [i,s] of p.stems.entries()){
    const stage=meadowStage(p,s,e.age)
    const size=displayGrowth(stage.size),phase=stage.phase
    const fern=p.species==='farn',sun=p.species==='sonnenblume'
    const lateral=sun&&s.cutAt!==null
    if(phase==='rest'&&!lateral)continue
    // Beim Köpfen der Sonnenblume bleiben untere Blattpaare stehen.
    const reach=lateral?.35+.53*size:fern?.09+.91*size:.06+.94*size
    const h=s.height*reach*(1-stress*.23)
    const x=(s.x+(lateral?29:0))*size*(1+stress*.22)
    const art=fern?tuft(0,0,Math.atan2(x,h)*180/Math.PI,Math.hypot(x,h)/(125*reach),fernBlade(reach)):
      meadowShoot(p.species,i,lateral?reach:size,phase,x,h,stress)
    const mark=`<path class="cutMark" d="M${x*.75-7} ${-h*.75+3}l14-6" stroke="#fff2a5" stroke-width="3"/>`
    if(stage.size<.08||sun&&stage.size<.36){
      html+=art
      continue
    }
    html+=`<g data-stem="${i}">${art}${mark}</g>`
    targets.push({i,x,h,r:sun?46:{feldthymian:14,hornklee:18}[p.species]??24})
  }
  if(!html)html=twig('M0 0L1-7',3)
  root.innerHTML=html
  const shoots=root.querySelectorAll('[data-stem]')
  targets.forEach((t,i)=>t.el=shoots[i])
  if(folded.has(e.id))root.classList.add('folded')
  return tip=>{
    const q=tip.matrixTransform(root.getScreenCTM().inverse())
    let best,dist=1
    for(const t of targets){
      const f=Math.max(.18,Math.min(1,-q.y/t.h))
      const d=Math.min(Math.hypot(q.x-t.x*f,q.y+t.h*f)/15,Math.hypot(q.x-t.x,q.y+t.h)/t.r)
      if(d<dist){best=t;dist=d}
    }
    return best
  }
}
// Kurzzeitige Berührungsreaktion, unabhängig von Zeitraffer und Spielstand.
const folded=new Map()
function touchMimosa(e,root){
  clearTimeout(folded.get(e.id))
  folded.set(e.id,setTimeout(()=>{
    folded.delete(e.id)
    if(entryAt(e.slot)?.id===e.id)views.get(e.slot)?.root.classList.remove('folded')
  },12000))
  root.classList.add('folded')
}
function makePackets(){
  const defs=document.getElementById('meadowPackets')
  let html=`<g id="pinkFloret">${florets(true)}</g><g id="creamFloret">${florets(false)}</g><g id="peaFloret">${peaFloret()}</g><g id="flaxBloom">${flaxBloom()}</g>`
  for(const [species,type] of Object.entries(meadow)){
    const i=speciesNames.indexOf(species)
    const icon=species==='farn'?tuft(-10,36,16,.56,fernBlade(1)):
      species==='mimose'?tuft(-5,30,3,.91,mimosaLeaf())+tuft(14,-14,0,.93,silkBall()):
      twig('M0 34Q-8 14 0-3',3)+tuft(0,23,-7,.49,meadowLeaf(species))+
      tuft(0,-5,0,{feldthymian:1.76,hornklee:1.3,lein:1.25,sonnenblume:.76,lavendel:1.1}[species]??1,`<use href="#bloom-${species}"/>`)
    html+=`<g id="bloom-${species}">${meadowFlower(species)}</g>
      <g id="packet-${i}"><title>${type.name}</title>
      <path d="M-54-65L54-67L54 70L-54 69Z" fill="url(#bag)" stroke="#805333" stroke-width="3"/>
      <path d="M-53-65L52-66L44-50L-45-49Z" fill="#fff2c5" stroke="#cda26a" stroke-width="2"/>
      <path d="M-48 58L49 57" stroke="#ba884c" stroke-width="2" stroke-dasharray="4 3"/>
      <path d="M-53-39Q0-30 53-40V42Q0 53-53 42Z" fill="${['#eed48b','#ffc4a0','#dbd5a1','#b7d6aa','#c5d4ba','#e2c6d7','#cfe0a8','#f0dcb0','#f3dfc0','#e3dcc0'][i-4]}"/>
      ${icon}</g>`
  }
  defs.innerHTML=html
}
