// Kleiner Leuchtkäfer (Lamprohiza splendidula). Weibchen leuchten im Randgras, Männchen
// fliegen abends über das Beet. Der Schein liegt über der Nachtabdunklung, der Käfer selbst darunter.
const fireflyColors={
  yellow:{core:'#fbffd0',glow:'#cdf24e'},
  green:{core:'#f0ffd8',glow:'#9fee62'},
  warm:{core:'#fffbd2',glow:'#ecec58'}
}

function fireflyGradients({core,glow}){
  return `<radialGradient id="fireflyHalo"><stop stop-color="${glow}" stop-opacity=".62"/><stop offset=".16" stop-color="${glow}" stop-opacity=".34"/>
      <stop offset=".45" stop-color="${glow}" stop-opacity=".1"/><stop offset="1" stop-color="${glow}" stop-opacity="0"/></radialGradient>
    <radialGradient id="fireflyCore"><stop stop-color="${core}"/><stop offset=".45" stop-color="${core}" stop-opacity=".95"/>
      <stop offset="1" stop-color="${glow}" stop-opacity="0"/></radialGradient>`
}

// x und y bezeichnen das Leuchtorgan. Am Boden streut das Gras den Schein flach.
function fireflyGlow({x,y,female},radius){
  const pool=female?`<ellipse cy="5" rx="${radius*1.35}" ry="${radius*.55}" fill="url(#fireflyHalo)" opacity=".6"/>`:''
  return `<g data-firefly="${female?'female':'male'}" transform="translate(${x} ${y})"><g data-part="halo">${pool}<circle r="${radius}" fill="url(#fireflyHalo)"/></g>
    <circle data-part="core" r="${female?3:2.7}" fill="url(#fireflyCore)"/></g>`
}

// Seitenansicht, Kopf nach rechts, Leuchtorgan im Nullpunkt. 1 mm entspricht 1.2 Einheiten.
function fireflyBody({x,y,female,face=1}){
  const art=female?
    // Flügellos und blass. Der Hinterleib ist nach oben gedreht.
    `<path d="M-6 9Q-7-1-4-14" stroke="#7d9a4a" stroke-width="1.5"/>
     <path d="M-1.4-.6Q-3.4 3-1.5 5.8Q1 8.8 5.6 8.3Q7.4 7.6 6.4 6.2Q2.8 6 1.8 3.4Q1 1.4 1.3-.5Q0-1.6-1.4-.6Z" fill="#d9c79a" stroke="#6b5436" stroke-width=".5"/>
     <path d="M-2.4 2.2L1.3 1.6M-2.2 4.2L1.9 3.5M-.8 6.4L2.8 5.1M2 7.9L3.7 6" stroke="#8d7349" stroke-width=".35"/>
     <path d="M5.6 5.9Q8.6 5.7 8.7 7.5Q7.6 8.8 5.3 8.4Z" fill="#c2a672" stroke="#6b5436" stroke-width=".45"/>
     <path d="M1.4 8L.8 9.6M3.3 8.5L3.2 10M5 8.4L5.6 9.8" stroke="#6b5436" stroke-width=".45"/>`:
    // Deckflügel im Flug angehoben, darunter der Hinterleib mit dem Leuchtorgan.
    `<g data-part="wings"><path d="M5-2.2Q-1-9-6.5-7.5Q-4-3.4 4.6-1.2Z" fill="#cfc7ae" opacity=".55" stroke="#6d6049" stroke-width=".3"/>
     <path d="M6.2-2.3Q4.8-7.4 1.4-8.6Q1.2-5 5.2-1.9Z" fill="#55422e" stroke="#33271b" stroke-width=".5"/></g>
     <path d="M-1.6.4Q-1.4-1.7 1.6-2.2L6.4-2.2Q7 .2 5.8.9Q1.6 1.6-1.6.4Z" fill="#6a5238" stroke="#33271b" stroke-width=".5"/>
     <path data-part="closed" display="none" d="M-1.4-1Q1.4-3.6 6.2-2.6Q6.6-1.2 5.6-.6Q1.6-.2-1.4-1Z" fill="#55422e" stroke="#33271b" stroke-width=".5"/>
     <path d="M5.8-2.4Q9.4-2.6 9.8-.3Q8.4 1.2 5.9.9Z" fill="#a98f64" stroke="#33271b" stroke-width=".5"/>
     <circle cx="8.6" cy=".3" r=".8" fill="#17120d"/>
     <path d="M9.3.3L11.6 1.2M4 1.2L3.4 2.7M5.6 1L5.6 2.6" stroke="#33271b" stroke-width=".4"/>`
  return `<g data-body="${female?'female':'male'}" transform="translate(${x} ${y}) scale(${face} 1)"><g data-part="insect">${art}</g></g>`
}

// Leuchtplätze im Randgras und Männchen im Tiefflug über Beet und Saum.
const fireflyStill={
  year:[{x:690,y:646,female:true},{x:806,y:432,face:-1}],
  summer:[{x:690,y:646,female:true},{x:176,y:612,female:true,face:-1},{x:1046,y:216,female:true,face:-1},
    {x:806,y:432,face:-1},{x:318,y:420},{x:520,y:306},{x:640,y:560},{x:932,y:352,face:-1}]
}

// Feste Zeiten in Cham. Der Vollmond steht im Dezember am höchsten und macht den Garten am hellsten.
const fireflyLights={day:'2027-07-04T10:00:00Z',dusk:'2027-06-30T20:30:00Z',new:'2027-07-04T22:30:00Z',full:'2026-12-23T23:20:00Z'}

const fireflySpots=[{x:690,y:646},{x:176,y:612,face:-1},{x:1046,y:216,face:-1},{x:136,y:207}]

// 0 übers Jahr, 1 im Juni und Juli. Dazwischen je rund zwei Wochen Übergang.
function fireflySeason(night){
  const year=new Date(night*86400000).getUTCFullYear()
  const day=(month,date)=>Date.UTC(year,month,date)/86400000
  return Math.max(0,Math.min(1,(night-day(4,16))/16,(day(7,16)-night)/16))
}
// Dieselbe Nacht hat immer dieselben Weibchen, auch nach Neustart oder Drehen an der Uhr.
function fireflyFemales(night,season){
  let state=Math.imul(night,2654435761)>>>0
  const random=()=>{
    state=(Math.imul(1664525,state)+1013904223)>>>0
    return state/4294967296
  }
  random()
  const count=1+Math.round(season*(random()<.5?1:2))
  const spots=[...fireflySpots]
  return Array.from({length:count},()=>({...spots.splice(Math.floor(random()*spots.length),1)[0],female:true}))
}
// Sie gehen abends nacheinander an. Nur das erste leuchtet über Mitternacht hinaus.
function fireflyDue(i,{alt,az}){
  if(az<=180)return i===0&&alt<-10
  return alt<-6-.8*i&&(i===0||az<360-10*i)
}

// Verdeckt eine Pflanze den Bildpunkt x,y? Es zählen nur Pflanzen, die näher stehen als ground.
// Umrisse werden je Pflanzenbild erst beim ersten Bedarf gesammelt.
const fireflyLeaves=new WeakMap()
function fireflyLeaf(root){
  let known=fireflyLeaves.get(root)
  if(known)return known
  const base=$('plots').getCTM().inverse()
  const place=element=>{
    const box=element.getBBox(),matrix=base.multiply(element.getCTM())
    const corners=[[box.x,box.y],[box.x+box.width,box.y],[box.x,box.y+box.height],[box.x+box.width,box.y+box.height]]
      .map(([x,y])=>new DOMPoint(x,y).matrixTransform(matrix))
    const xs=corners.map(p=>p.x),ys=corners.map(p=>p.y)
    return {element,box,inverse:matrix.inverse(),x0:Math.min(...xs),x1:Math.max(...xs),y0:Math.min(...ys),y1:Math.max(...ys)}
  }
  known={...place(root),shapes:null,list(){
    return known.shapes??=[...root.querySelectorAll('path:not(.cutMark),circle,ellipse,use')]
      .filter(e=>e.localName==='use'||getComputedStyle(e).fill!=='none').map(place)
  }}
  fireflyLeaves.set(root,known)
  return known
}
function fireflyCovered(x,y,ground){
  const hits=s=>x>=s.x0&&x<=s.x1&&y>=s.y0&&y<=s.y1
  for(const {root,y:foot} of views.values()){
    if(foot<=ground)continue
    const plant=fireflyLeaf(root)
    if(!hits(plant))continue
    for(const s of plant.list()){
      if(!hits(s))continue
      const p=new DOMPoint(x,y).matrixTransform(s.inverse)
      if(s.element.localName==='use'){
        const {box}=s
        if(Math.hypot((p.x-box.x)/box.width-.5,(p.y-box.y)/box.height-.5)<.45)return true
      }else {
        const q=$('scene').createSVGPoint()
        q.x=p.x
        q.y=p.y
        if(s.element.isPointInFill(q))return true
      }
    }
  }
  return false
}
// Anteil des sichtbaren Lichts. Ein Blatt verdeckt den Punkt, der Schein dringt am Rand vorbei.
function fireflySeen({x,y},ground){
  const core=!fireflyCovered(x,y,ground)
  let open=0
  for(const [dx,dy] of [[-9,0],[9,0],[0,-9],[0,9]])if(!fireflyCovered(x+dx,y+dy,ground))open++
  return {core:Number(core),halo:.22+.58*open/4+.2*core}
}

function createFirefly(){
  const query=new URLSearchParams(location.search)
  const dev=buildInfo?.channel==='dev'&&instanceId==='dev'
  // Die Mausvorschau zeigt nur die Maus.
  if(dev&&query.get('maus')==='1')return
  let females=[],night=null,light=null,held=false,season=null,shown='',rate=1
  let males=[],meeting=false
  $('glow').innerHTML='<defs id="fireflyDefs"></defs><g id="fireflyGlow"></g><g id="fireflyLights"></g>'
  $('fireflyGround').innerHTML='<g id="fireflySitting"></g><g id="fireflyFlying"></g>'
  const share=()=>season??(night===null?0:fireflySeason(night))
  const evening=()=>!!light&&light.az>180&&light.alt<-6.5
  $('fireflyDefs').innerHTML=fireflyGradients(fireflyColors.yellow)

  function fade(element,on,ms){
    element.style.transition=ms?`opacity ${ms}ms ease-in-out`:'none'
    element.style.opacity=on?1:0
  }
  // Dauerlicht braucht keinen Bildtakt. Übergänge rechnet der Browser.
  function update(ms){
    females.forEach((f,i)=>{
      const due=fireflyDue(i,light),lit=due&&!f.wait&&!f.mated
      if(!due)f.wait=0
      if(lit!==f.lit){
        f.lit=lit
        fade(f.glow,lit,ms??(lit?6000:2500))
      }
      if(due!==f.due){
        f.due=due
        fade(f.body,due,ms??2500)
      }
    })
  }
  function settle(){
    if(held||!light)return
    const chosen=fireflyFemales(night,share())
    const key=JSON.stringify(chosen),first=!shown
    if(key!==shown){
      shown=key
      $('fireflyGlow').innerHTML=chosen.map(f=>fireflyGlow(f,34)).join('')
      $('fireflySitting').innerHTML=chosen.map(fireflyBody).join('')
      females=chosen.map((f,i)=>({...f,wait:0,lit:false,due:false,
        glow:$('fireflyGlow').children[i],body:$('fireflySitting').children[i]}))
      for(const f of females){fade(f.glow,false);fade(f.body,false)}
      // Ausgangswert festhalten, sonst entfällt das langsame Angehen.
      $('fireflyGlow').getBoundingClientRect()
      for(const f of females)getComputedStyle(f.glow).opacity
    }
    // Wer den Garten nachts öffnet, findet sie schon leuchtend.
    update(first?0:undefined)
    if(key!==shownCover){shownCover=key;shade()}
  }
  let shownCover=''
  function show({glow,body},seen){
    glow.querySelector('[data-part=halo]').setAttribute('opacity',seen.halo.toFixed(3))
    glow.querySelector('[data-part=core]').setAttribute('opacity',seen.core.toFixed(3))
    body.querySelector('[data-part=insect]').setAttribute('opacity',seen.core.toFixed(3))
  }
  // Weibchen sitzen fest. Ihre Verdeckung ändert sich nur mit den Pflanzen.
  function shade(){
    for(const f of females)show(f,fireflySeen(f,f.y+9))
  }

  const visits=createVisits({
    visible:()=>!held&&evening()&&camera.y<260,
    delay(first,random){
      if(first)return 8000+random()*8000
      const s=share()
      return 1000*(60-45*s+random()*(90-60*s))
    },
    begin(random){
      if(held||!evening())return false
      const s=share(),count=1+Math.floor(random()*2)+Math.round(s*(3+random()))
      const bride=(meeting||random()<.12)&&females.find(f=>f.lit&&!f.mated)
      for(let i=0;i<Math.min(6,count);i++){
        // Das Männchen landet hinter ihr, Kopf zum Weibchen.
        const face=bride?.face??1,target=i===0&&bride?bride:null
        const land=target&&{x:target.x-15*face,y:target.y+7}
        const stops=target?3:4+Math.floor(random()*4)
        launch(createFireflyFlight(planFireflyRoute({land,stops},random),
          {pace:.85+random()*.3,delay:i*(1500+random()*3500),phase:random()*6}),target)
        males.at(-1).fly.landing=!!target
      }
      meeting=false
      return true
    },
    frame(ms){
      // Bei schnellem Tempo in kleinen Schritten, damit keine Bahn übersprungen wird.
      for(let left=ms*rate;left>0;left-=50)for(const m of males)move(m,Math.min(50,left))
      for(const m of males)paint(m)
      for(const m of males.filter(m=>m.gone))remove(m)
      return males.length>0
    }
  })
  function launch(fly,target){
    $('fireflyLights').insertAdjacentHTML('beforeend',fireflyGlow({x:0,y:0},34))
    $('fireflyFlying').insertAdjacentHTML('beforeend',fireflyBody({x:0,y:0}))
    const m={fly,target,glow:$('fireflyLights').lastElementChild,body:$('fireflyFlying').lastElementChild,
      power:0,face:Math.sign(1190-2*fly.x)||1,turn:null,sit:null,check:0,seen:{core:1,halo:1},want:{core:1,halo:1},gone:false}
    m.turn=m.face
    males.push(m)
    paint(m)
  }
  function remove(m){
    m.glow.remove()
    m.body.remove()
    males=males.filter(other=>other!==m)
  }
  function clear(){
    for(const m of [...males])remove(m)
  }
  const near=(value,goal,change)=>value+Math.max(-change,Math.min(change,goal-value))
  function depart(m,options={}){
    const {x,y,h,dx,dy}=m.fly
    const from={x,y,h,dx:m.sit===null?dx:-m.face,dy:m.sit===null?dy:-.6}
    m.target=null
    m.sit=null
    m.fly.follow(planFireflyRoute({from,stops:2,...options},visits.random),{hurry:options.away?1:0})
  }
  function move(m,ms){
    const {fly}=m
    // Geht ihr Licht vorher aus, sucht er weiter. Nach der Paarung bleibt er noch sitzen.
    if(m.target&&(!females.includes(m.target)||!m.target.lit&&!m.target.mated))depart(m)
    let goal=1
    if(m.sit===null){
      fly.step(ms)
      if(Math.abs(fly.dx)>.35*Math.hypot(fly.dx,fly.dy))m.face=Math.sign(fly.dx)
      if(fly.done){
        if(m.target){m.sit=0;m.face=m.target.face??1;m.stay=9000+visits.random()*6000}
        else m.gone=true
      }
      // Am Bildrand taucht das Licht aus der Wiese auf und verliert sich dort wieder.
      goal=Math.min(1,fly.flown()/90)*(m.target?1:Math.min(1,fly.remaining()/90))
    }else{
      m.sit+=ms
      if(m.sit>m.stay)goal=0
      if(m.sit>m.stay+3500&&!m.target.mated){
        // Für diese Nacht ist ihre Suche beendet.
        m.target.mated=true
        m.target.lit=false
        fade(m.target.glow,false,4000)
      }
      if(m.sit>m.stay+12000)m.gone=true
    }
    if(!light||light.alt>-5){
      goal=0
      if(m.power===0)m.gone=true
    }
    m.power=near(m.power,goal,ms/(m.sit===null?900:3000))
    m.turn=near(m.turn,m.face,ms/160)
    m.check-=ms
    if(m.check<=0){
      m.check=60
      m.want=fireflySeen(fireflyShown(fly),fly.y+(m.sit===null?0:2))
    }
    for(const part of ['core','halo'])m.seen[part]=near(m.seen[part],m.want[part],ms/140)
  }
  function paint(m){
    const {x,y}=fireflyShown(m.fly),still=m.sit!==null
    m.glow.setAttribute('transform',`translate(${x.toFixed(2)} ${y.toFixed(2)})`)
    m.glow.setAttribute('opacity',m.power.toFixed(3))
    show(m,m.seen)
    if(camera.z<2)return
    m.body.setAttribute('opacity',(still?Math.max(0,Math.min(1,(m.stay+12000-m.sit)/2500)):m.power).toFixed(3))
    m.body.setAttribute('transform',`translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${m.turn.toFixed(3)} 1)`)
    m.body.querySelector('[data-part=wings]').setAttribute('display',still?'none':'inline')
    m.body.querySelector('[data-part=closed]').setAttribute('display',still?'inline':'none')
  }
  // Nur abgeschlossene Handlungen in Gartenkoordinaten. Sie bleibt sitzen und löscht das Licht.
  function notice(point,kind){
    if(held)return
    const radius={water:95,cut:75,dig:120}[kind]
    for(const f of females){
      if(!f.due||f.mated||Math.hypot(point.x-f.x,point.y-f.y)>radius)continue
      f.wait=20000+Math.random()*20000
      if(f.lit){f.lit=false;fade(f.glow,false,500)}
    }
    // Fliegende Männchen drehen ab, ein gelandetes startet wieder.
    for(const m of males){
      const p=fireflyShown(m.fly)
      const distance=Math.min(Math.hypot(point.x-p.x,point.y-p.y),Math.hypot(point.x-m.fly.x,point.y-m.fly.y))
      if(distance<=radius&&m.power>.05&&!m.target?.mated)depart(m,{away:point})
    }
  }
  // Die Dunkelzeit läuft nur bei sichtbarem Garten.
  setInterval(()=>{
    if(document.hidden||$('settings').open||!females.some(f=>f.wait))return
    for(const f of females)f.wait=Math.max(0,f.wait-1000*rate)
    update()
  },1000)
  function reset(){
    visits.stop(true)
    clear()
    for(const f of females){f.wait=0;f.mated=false}
    if(light&&!held)update(0)
  }
  // In der Übersicht wäre der Körper nur ein Fleck.
  const zoomed=()=>$('fireflyGround').setAttribute('visibility',camera.z>=2?'visible':'hidden')
  window.addEventListener('garden-camera',zoomed)
  $('fireflyGround').setAttribute('visibility','hidden')
  window.addEventListener('garden-light',({detail})=>{
    light=detail
    night=detail.night
    settle()
  })
  if(dev&&query.get('tier')==='leuchtkaefer')fireflyPanel({
    hold(on){
      held=on
      visits.stop()
      clear()
      shown=shownCover=''
      females=[]
      settle()
    },
    next(meet){
      visits.stop()
      clear()
      if(meet)for(const f of females)f.mated=false
      update(0)
      meeting=meet
      visits.start()
    },
    male:()=>males.find(m=>m.power>.3)??males[0],
    chase(){const m=males.find(m=>m.power>.3);if(m)notice({x:m.fly.x+30*m.face,y:m.fly.y},'water')},
    season(value){season=value;settle()},
    tempo(value){rate=value},
    scare(){const f=females.find(f=>f.lit);if(f)notice(f,'water')},
    first:()=>females[0],
    report:()=>females.filter(f=>f.due).map(f=>f.mated?'gepaart':f.lit?'leuchtet':`dunkel, noch ${Math.ceil(f.wait/1000)} s`).join(' · ')+
      (males.length?` / ${males.length} im Flug`:'')||'Ausser Sicht'})
  return {redraw(){if(!held)shade()},notice,reset}
}

// Lokale Vorschau unter ?tier=leuchtkaefer.
function fireflyPanel({hold,season,tempo,scare,first,report,next,male,chase}){
  const state={mode:'auto',light:'dusk',season:'summer',color:'yellow',size:34,rate:1}
  const panel=animalPanel('fireflyPreview','Kleiner Leuchtkäfer',button=>`
    <div>${button('mode',[['auto','Freie Besuche'],['still','Standbilder']])}</div>
    <div>${button('light',[['day','Tag'],['dusk','Dämmerung'],['new','Neumond'],['full','Vollmond']])}</div>
    <div>${button('season',[['year','Übers Jahr'],['summer','Hochsommer']])}</div>
    <div><button id="fireflyCall">Flug</button><button id="fireflyMeet">Begegnung</button></div>
    <div>Stören <button id="fireflyScare">Weibchen</button><button id="fireflyChase">Männchen</button></div>
    <div>Tempo ${button('rate',[[1,'1×'],[3,'3×'],[10,'10×']])}</div>
    <div><span id="fireflyAction"></span></div>
    <div><button id="fireflyWide">Übersicht</button><button id="fireflyFemale">Weibchen nah</button><button id="fireflyMale">Männchen nah</button></div>
    <details><summary>Farbe und Grösse der Standbilder</summary>
    <div>Farbe ${button('color',[['yellow','Gelbgrün'],['green','Grün'],['warm','Warm']])}</div>
    <div>Schein ${button('size',[[24,'24'],[34,'34'],[44,'44']])}</div></details>`)
  const still=()=>state.mode==='still'
  function draw(){
    for(const button of panel.querySelectorAll('[data-key]')){
      button.setAttribute('aria-pressed',String(state[button.dataset.key])===button.value)
    }
    for(const name of ['Call','Meet','Scare','Chase'])$('firefly'+name).disabled=still()
    $('fireflyDefs').innerHTML=fireflyGradients(fireflyColors[still()?state.color:'yellow'])
    if(!still())return
    const all=fireflyStill[state.season]
    $('fireflySitting').innerHTML=all.map(fireflyBody).join('')
    $('fireflyGlow').innerHTML=all.map(f=>fireflyGlow(f,state.size)).join('')
  }
  const sky=()=>window.dispatchEvent(new CustomEvent('garden-sky-preview',{detail:Date.parse(fireflyLights[state.light])}))
  const near=female=>{
    const {x,y}=still()?fireflyStill[state.season].find(f=>!!f.female===female):female?first():fireflyShown(male()?.fly??{x:600,y:420,h:60})
    moveCamera({x,y},{x:460,y:400},5)
  }
  for(const button of panel.querySelectorAll('[data-key]'))button.onclick=()=>{
    const {key}=button.dataset
    if(['color','size'].includes(key)&&!still()){state.mode='still';hold(true)}
    state[key]=['size','rate'].includes(key)?Number(button.value):button.value
    if(key==='mode')hold(still())
    if(key==='season')season(Number(state.season==='summer'))
    if(key==='light')sky()
    tempo(state.rate)
    draw()
  }
  $('fireflyScare').onclick=scare
  $('fireflyChase').onclick=chase
  $('fireflyCall').onclick=()=>next(false)
  $('fireflyMeet').onclick=()=>next(true)
  $('fireflyWide').onclick=()=>moveCamera({x:0,y:0},{x:0,y:0},1)
  $('fireflyFemale').onclick=()=>near(true)
  $('fireflyMale').onclick=()=>near(false)
  setInterval(()=>{$('fireflyAction').textContent=still()?'':report()},200)
  season(1)
  // himmel.js wird erst nach garten.js geladen.
  window.addEventListener('load',sky)
  draw()
}
