// Goldlaufkäfer (Carabus auratus) in Aufsicht. Körpermasse in Hundertsteln der
// Länge, Kopf nach rechts. Der Boden ist wie das Beet in der Tiefe gestaucht.

// Schichtfarben kippen mit dem Blickwinkel. Im direkten Glanz Gold,
// zur Flanke hin Grün. matt=1 steht für trübes Licht ohne Glanz.
function beetleSheen(angle,matt=0){
  const colors=[[0,255,236,130],[9,232,186,62],[19,164,205,54],[33,62,178,64],[54,20,122,66],[90,10,52,42]]
  let i=1
  while(i<colors.length-1&&colors[i][0]<angle)i++
  const [a,...from]=colors[i-1],[b,...to]=colors[i]
  const u=Math.max(0,Math.min(1,(angle-a)/(b-a)))
  return 'rgb('+from.map((v,k)=>Math.round((v+(to[k]-v)*u)*(1-matt)+[48,88,50][k]*matt)).join(',')+')'
}

// Sonne von Osten (0, links) über Süden (90, hinten) nach Westen (180, rechts).
// Winkel zwischen der quer gewölbten Oberfläche und der Glanzrichtung.
function beetleGloss(heading,sun){
  const a=sun*Math.PI/180,flat=Math.cos(.7)
  const x=-Math.cos(a)*flat,y=-Math.sin(a)*flat+beetleRise,z=Math.sin(.7)+beetleDepth
  const length=Math.hypot(x,y,z)
  const side=(y*Math.cos(heading)-x*Math.sin(heading))/length
  return v=>{
    const tilt=v*1.05
    return Math.acos(Math.max(-1,Math.min(1,Math.sin(tilt)*side+Math.cos(tilt)*z/length)))*180/Math.PI
  }
}

function drawBeetle({heading=0,size=30,feet=beetleStance(),feel=0,sweep=0,sun=60,matt=0}){
  const s=size/100,cos=Math.cos(heading),sin=Math.sin(heading)
  const at=([x,y],z=0)=>`${(s*(x*cos-y*sin)).toFixed(2)} ${(s*(beetleDepth*(x*sin+y*cos)-beetleRise*z)).toFixed(2)}`
  const line=(points,width,color)=>`<path d="M${points.join('L')}" stroke="${color}" stroke-width="${(width*s).toFixed(2)}"/>`
  const gloss=beetleGloss(heading,sun)
  const shade=v=>beetleSheen(gloss(v),matt)
  // Das schmale Glanzlicht wandert mit Richtung und Sonne quer über die Decken.
  let crest=0
  for(let v=-.75;v<=.75;v+=.05)if(gloss(v)<gloss(crest))crest=v
  const glint=(cx,half,rx,ry)=>`<ellipse cx="${cx}" cy="${(crest*half).toFixed(1)}" rx="${rx}" ry="${ry}" fill="#fffbd2" stroke="none" opacity="${(.72*(1-matt)).toFixed(2)}"/>`
  const flat=`scale(1 ${beetleDepth}) rotate(${heading*180/Math.PI}) scale(${s})`

  let legs=''
  for(const {i,side,dx,dy,swing} of feet){
    const leg=beetleLegs[i],lift=5*Math.sin(Math.PI*swing)
    const joint=([x,y],share)=>[x+dx*share,y*side+dy*share]
    const hip=at(joint(leg.hip,0),6),knee=at(joint(leg.knee,.4),11+lift*.6)
    const ankle=at(joint(leg.ankle,.8),4+lift),tip=at(joint(leg.tip,1),lift)
    legs+=`<g data-leg="${i}${side<0?'l':'r'}" data-down="${swing===0}">`+
      line([hip,knee,ankle],5.8,'#4c2312')+line([ankle,tip],3,'#2b1b18')+
      line([hip,knee],4,'#a8481d')+line([knee,ankle],3,'#d9752b')+
      `<g class="detail">${line([ankle,tip],1.1,'#6f5140')}</g></g>`
  }

  const turn=feel*sweep*.2
  const head=([x,y])=>[26+(x-26)*Math.cos(turn)-y*Math.sin(turn),(x-26)*Math.sin(turn)+y*Math.cos(turn)]
  let feelers=''
  for(const side of [-1,1]){
    const root=at(head([38,5*side]),8)
    const bend=at(head([46+3*feel,(20-7*feel)*side]),13-5*feel)
    const end=at(head([61+7*feel,(43-19*feel)*side+9*sweep]),9-8*feel*(1-.5*Math.abs(sweep)))
    feelers+=line([root,bend,end],3,'#47291c')+line([root,bend],1.9,'#dd7f33')+
      `<g class="detail">${line([bend,end],1.3,'#8d6b56')}</g>`
  }

  const stops=(id,half,color=shade)=>`<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${-half}" y2="${half}">
    ${[-1,-.75,-.5,-.25,0,.25,.5,.75,1].map(v=>`<stop offset="${(v+1)/2}" stop-color="${color(v)}"/>`).join('')}</linearGradient>`
  // Drei Rippen je Decke in deren Farbe. Die Furche daneben liegt im Schatten.
  let ribs=''
  for(const side of [-1,1])for(const y of [4.6,9.2,13.6]){
    const curve=v=>`M4 ${v*.76}C-6 ${v*1.17} -31 ${v*1.17} -46 ${v*.36}`
    ribs+=`<path d="${curve(side*(y+1.35))}" stroke="#102e22" stroke-width="1.9" opacity=".62"/>
      <path d="${curve(side*y)}" stroke="${beetleSheen(gloss(side*y/19)*.62,matt)}" stroke-width="1.7"/>`
  }
  const shell='M6-9Q4-14-4-16.5C-12-19.5-19-19.6-24-18.8C-38-17-47-9-52 0C-47 9-38 17-24 18.8C-19 19.6-12 19.5-4 16.5Q4 14 6 9Q7 0 6-9Z'
  const neck='M26-8.5Q22-14.5 16-14Q9-13 5.5-10.5Q7.5 0 5.5 10.5Q9 13 16 14Q22 14.5 26 8.5Q24.5 0 26-8.5Z'
  const jaw='M40-4.5Q47-6 49.5.8Q45-1.5 41-.8Z'
  return `<defs>${stops('beetleShell',19)}${stops('beetleNeck',14,v=>beetleSheen(gloss(v),matt).replace(/\d+/,n=>Math.min(255,Number(n)+42)))}</defs>
    <g transform="${flat}"><ellipse cx="-10" rx="46" ry="20" transform="translate(${3*sin} ${3*cos})" fill="#371d13" stroke="none" opacity=".42"/></g>
    ${legs}
    <g transform="translate(0 ${-beetleRise*8*s}) ${flat}">
      <g transform="rotate(${turn*180/Math.PI} 26 0)" stroke="#1d2a20" stroke-width="1.6">
        <path fill="#5b2a17" d="${jaw}"/><path fill="#5b2a17" transform="scale(1 -1)" d="${jaw}"/>
        <path stroke="#c96a2a" stroke-width="1.7" d="M41-5L46-8L50-7M41 5L46 8L50 7"/>
        <path fill="url(#beetleNeck)" d="M25-7Q31-9 36-6.6L41-5Q43 0 41 5L36 6.6Q31 9 25 7Z"/>
        <path stroke="none" fill="#17271f" opacity=".7" d="M25-7L29-8Q27.5 0 29 8L25 7Z"/>
        <circle cx="33" cy="-7.4" r="2.3" fill="#1c1713"/><circle cx="33" cy="7.4" r="2.3" fill="#1c1713"/>
        <path class="detail" stroke="#fff3cf" stroke-width=".8" d="M33.4-8.4h.1M33.4 6.4h.1"/>
      </g>
      <path stroke="#241d15" stroke-width="3.6" d="${shell}"/>
      <path fill="url(#beetleShell)" stroke="${matt>.5?'#6e4c31':'#c07a3f'}" stroke-width="1.5" d="${shell}"/>
      ${ribs}${glint(-15,19,15,1.7)}
      <path stroke="#4f3b1d" stroke-width="1.1" d="M5 0H-51"/>
      <path stroke="#241d15" stroke-width="3" d="${neck}"/>
      <path fill="url(#beetleNeck)" stroke="${matt>.5?'#6e4c31':'#b9743a'}" stroke-width="1.2" d="${neck}"/>
      <path class="detail" stroke="#18382a" stroke-width=".8" d="M24 0H8M9-8.5Q12-7 13-9M9 8.5Q12 7 13 9"/>${glint(16,14,4,1.6)}
    </g>${feelers}`
}

// Flacher Stein über einem dunklen Spalt, zum Beet hin offen.
function beetleStone({x,y,dir}){
  return `<g transform="translate(${x} ${y}) scale(${dir} 1)">
    <path fill="#371d13" opacity=".36" d="M-36 8Q-8 1 34 6Q30 15-6 15Q-34 15-36 8Z"/>
    <path fill="#2b1a14" d="M-22 3Q8-9 27-3L30 7Q8 13-20 11Z"/>
    <path fill="#a98560" stroke="#5f412b" stroke-width="1.5" d="M-33 5Q-37-9-22-17Q-6-25 13-21Q28-18 31-7Q32 2 24 1Q12-1 4 4Q-8 12-22 11Q-32 11-33 5Z"/>
    <path fill="#cfaa7c" d="M-28-3Q-28-12-17-15Q-3-21 12-18Q23-16 26-9Q8-14-6-8Q-18-3-28-3Z"/>
    <path fill="none" stroke="#7c5a3d" stroke-width="1.1" d="M-7-8Q-4 0-9 7M13-12Q19-9 21-3M-23 3Q-18 1-14 3"/>
    <path fill="#8c9b45" stroke="#5d6b30" stroke-width=".8" d="M-31 1Q-30-7-23-9Q-19-6-22-2Q-25 4-31 1Z"/>
    <path fill="#a6b852" stroke="#5d6b30" stroke-width=".9" d="M-30 13Q-34-1-43-9Q-34-6-28 3Q-28-8-33-18Q-23-8-23 5Q-19-1-13-3Q-20 5-20 14Z"/>
  </g>`
}

function createBeetle(){
  const query=new URLSearchParams(location.search)
  const dev=buildInfo?.channel==='dev'&&instanceId==='dev'
  // Die Mausvorschau zeigt nur die Maus.
  if(dev&&query.get('maus')==='1')return
  const hides=beetleHides()
  $('beetleCover').innerHTML=hides.map(beetleStone).join('')
  const beetle=document.createElementNS('http://www.w3.org/2000/svg','g')
  beetle.id='beetle'
  beetle.setAttribute('pointer-events','none')
  beetle.setAttribute('fill','none')
  const light={up:false,sun:90,matt:0}
  let visit=null,elapsed=0,view=null,depth=null
  let alarms=0,alarmed=0,roots='',held=false,rate=1
  const rootKey=()=>garden.plants.map(e=>e.id).join()

  function place(){
    const next=[...views.values()].find(({y})=>y>depth)?.group??null
    if(!beetle.parentNode||beetle.nextElementSibling!==next)$('plots').insertBefore(beetle,next)
  }
  function paint(next,look=light){
    view=next
    if(!view){beetle.remove();depth=null;return}
    beetle.setAttribute('transform',`translate(${view.x.toFixed(2)} ${view.y.toFixed(2)})`)
    beetle.innerHTML=drawBeetle({...look,...view})
    // Kleine Schwankungen am Fusspunkt sollen die Ebenen nicht vertauschen.
    if(depth===null||Math.abs(view.y-depth)>1){depth=view.y;place()}
  }
  const visits=createVisits({
    // Die eingestellte Himmelszeit zählt, nicht die Uhrzeit des Geräts.
    visible:()=>!held&&light.up&&hides.some(h=>{
      const x=h.x*camera.z+camera.x,y=h.y*camera.z+camera.y
      return x>=0&&x<1200&&y>=0&&y<850
    }),
    delay:(first,random)=>first?6000+random()*8000:50000+random()*90000,
    begin(random){
      const habitat=voleHabitat(garden.plants,views,$('world'))
      const plan=planBeetleVisit(hides,habitat,random,vole?.position())
      if(!plan)return false
      visit=beetleRoute(plan.path,30,plan.rests)
      elapsed=alarms=alarmed=0
      roots=rootKey()
      return true
    },
    frame(ms){
      elapsed+=ms*rate
      if(elapsed>=visit.duration){end();return false}
      paint(beetleFrame(visit,elapsed))
      const mouse=vole?.position()
      if(mouse&&exposed()&&!visit.fleeing&&away(mouse)<2.5)flee(mouse)
      return true
    }
  })
  function end(){
    visit=null
    paint(null)
  }
  const away=p=>Math.hypot(p.x-view.x,(p.y-view.y)/beetleDepth)/30
  const exposed=()=>visit&&view&&view.travel>18&&visit.path.length-view.travel>22
  function flee(threat){
    visit=fleeBeetle(visit,elapsed,hides,garden.plants,threat)??visit
  }
  // Nur abgeschlossene Handlungen in Gartenkoordinaten, Abstand in Körperlängen.
  function notice(point,kind){
    if(!exposed()||visit.fleeing)return
    const distance=away(point)
    const [run,stop]={water:[1.5,3.5],dig:[3,5],cut:[0,2]}[kind]
    if(distance>stop)return
    alarms=elapsed-alarmed<1500?alarms+1:1
    alarmed=elapsed
    if(distance<run||alarms>6)flee(point)
    else visit=pauseBeetle(visit,elapsed,900)
  }
  function redraw(){
    if(view)place()
    if(!visit||visit.fleeing||rootKey()===roots)return
    // Neue Pflanze oder Rückgängig auf dem weiteren Weg. In Ruhe ausweichen.
    roots=rootKey()
    const clear=beetleClear(hides,garden.plants,7)
    if(visit.path.samples.some(p=>p.travel>view.travel+14&&!clear(p.x,p.y)))flee(null)
  }
  function reset(){
    visits.stop(true)
    if(!held)end()
  }
  window.addEventListener('garden-light',({detail:{alt,az,day}})=>{
    light.up=alt>0
    light.sun=Math.max(0,Math.min(180,az-90))
    light.matt=.85*(1-day)
  })
  window.addEventListener('garden-camera',()=>beetle.classList.toggle('close',camera.z>=2))
  if(dev&&query.get('tier')==='kaefer')beetlePanel({beetle,paint,
    hold(on){held=on;visits.stop();end()},
    next(){visits.stop();end();visits.start()},
    tempo(value){rate=value},
    report:()=>visit&&view?(visit.fleeing?'Flucht':view.action):'Unter dem Stein'})
  return {notice,redraw,reset}
}

// Nur auf dem Entwicklungsserver unter ?tier=kaefer. Besuche, feste Läufe und Standbilder.
function beetlePanel({beetle,paint,hold,next,tempo,report}){
  const spot={x:330,y:470}
  const state={pose:'auto',heading:-25,size:30,sun:60,matt:0,rate:1}
  const poses={stand:{},step1:{feet:beetleStance(.2)},step2:{feet:beetleStance(.7)},feel:{feel:1,sweep:1}}
  const scenes={
    run:size=>{
      const path=beetleCurve([{x:215,y:505},{x:272,y:478},{x:345,y:480},{x:412,y:450},{x:492,y:462}]),l=path.length
      return beetleRoute(path,size,[{at:0,wait:500},{at:.3*l,wait:1900,feel:true},{at:.62*l,wait:450},{at:l,wait:2100,feel:true}])
    },
    circle:size=>{
      const length=30*size*beetleStride,radius=length/(2*Math.PI),points=[]
      for(let i=-40;i<=280;i++){
        const a=i*Math.PI/120
        points.push({x:spot.x+radius*Math.sin(a),y:spot.y/beetleDepth-radius*Math.cos(a)})
      }
      const path=beetlePath(points,length/6),ms=length/60*1000
      return {path:{...path,length},size,duration:ms,parts:[{start:0,end:ms,travel:0,distance:length,top:60,ramp:0}]}
    }
  }
  const panel=document.createElement('details')
  panel.id='beetlePreview'
  panel.open=true
  const buttons=(key,entries)=>entries.map(([value,label,title])=>
    `<button data-key="${key}" value="${value}"${title?` aria-label="${title}"`:''}>${label}</button>`).join('')
  panel.innerHTML=`
    <style>
      #beetlePreview{position:fixed;top:18px;right:18px;width:330px;max-width:calc(100vw - 32px);max-height:54vh;overflow:auto;
        border:1px solid #74563155;border-radius:18px;background:#fff5deef;
        color:#60452f;font:14px system-ui,sans-serif;box-shadow:0 3px 10px #44271326}
      #growthControls:not([hidden])~#beetlePreview{top:78px}
      #beetlePreview summary{padding:9px 14px;cursor:pointer;font:18px Georgia,serif}
      #beetlePreview details summary{padding-top:5px;font:inherit}
      #beetlePreview div{display:flex;gap:6px;padding:0 10px 9px;align-items:center;flex-wrap:wrap}
      #beetlePreview button{font:inherit;cursor:pointer;color:inherit;
        background:#fffaf1;border-radius:12px;border:1px solid #cbb38e;padding:6px 9px;min-height:36px}
      #beetlePreview button[aria-pressed=true]{background:#345f50;color:#fff8e9;border-color:#345f50}
      #beetlePreview button:disabled,#beetlePreview input:disabled{opacity:.45;cursor:default}
      #beetlePreview input{accent-color:#345f50;vertical-align:middle}
      #beetleSun,#beetleTime{flex:1;min-width:90px}
      #beetlePlay{min-width:88px}
      #beetleClock{font-variant-numeric:tabular-nums;min-width:52px}
      #beetle.silhouette [fill]:not([fill="none"]){fill:#2b211c}
      #beetle.silhouette [stroke]:not([stroke="none"]){stroke:#2b211c}
    </style>
    <summary>Goldlaufkäfer</summary>
    <div>${buttons('pose',[['auto','Freie Besuche'],['run','Lauf'],['circle','Rundlauf']])}<span id="beetleAction"></span></div>
    <div><button id="beetlePlay">Abspielen</button><label><input type="checkbox" id="beetleLoop" checked> Schleife</label></div>
    <div>Tempo ${buttons('rate',[[1,'1×'],[.5,'½×'],[.25,'¼×'],[.1,'⅒×']])}</div>
    <div><button id="beetlePrev" aria-label="Ein Bild zurück">−</button>
      <input type="range" id="beetleTime" min="0" step="1" value="0" aria-label="Zeit des Laufs in Millisekunden">
      <button id="beetleNext" aria-label="Ein Bild weiter">+</button><span id="beetleClock"></span></div>
    <div><button id="beetleWide">Übersicht</button><button id="beetleNear">Nahansicht</button>
      <label><input type="checkbox" id="beetleOutline"> Silhouette</label></div>
    <details><summary>Standbilder und Licht</summary>
    <div>${buttons('pose',[['stand','Stand'],['step1','Schritt 1'],['step2','Schritt 2'],['feel','Tasten']])}</div>
    <div>${['→','↘','↓','↙','←','↖','↑','↗'].map((arrow,i)=>buttons('heading',[[45*i,arrow,`Richtung ${45*i} Grad`]])).join('')}</div>
    <div>Grösse ${buttons('size',[[22,'22'],[26,'26'],[30,'30']])}</div>
    <div><label for="beetleSun">Sonne O–S–W</label><input type="range" id="beetleSun" min="0" max="180" value="${state.sun}">
      <label><input type="checkbox" id="beetleMatt"> Trüb</label></div></details>`
  document.body.append(panel)

  let route=null,elapsed=0,playing=false,frame=null,last=null
  const auto=()=>state.pose==='auto'
  function draw(){
    if(auto())return
    const view=route?beetleFrame(route,elapsed):{...spot,...poses[state.pose],heading:state.heading*Math.PI/180}
    paint(view,state)
    $('beetleAction').textContent=view.action??''
    $('beetleTime').value=elapsed
    $('beetleClock').textContent=(elapsed/1000).toFixed(2).replace('.',',')+' s'
  }
  function controls(){
    for(const button of panel.querySelectorAll('[data-key]')){
      button.setAttribute('aria-pressed',String(state[button.dataset.key])===button.value)
    }
    for(const id of ['beetleTime','beetlePrev','beetleNext'])$(id).disabled=!route
    $('beetlePlay').disabled=!route&&!auto()
    $('beetlePlay').textContent=auto()?'Nächster':playing?'Pause':'Abspielen'
  }
  function play(on){
    playing=on&&!!route
    if(frame!==null)cancelAnimationFrame(frame)
    frame=last=null
    if(playing)frame=requestAnimationFrame(tick)
    controls()
  }
  function tick(now){
    // Nach einer Pause im Hintergrund weiterlaufen, ohne Zeit nachzuholen.
    elapsed+=last===null?0:Math.min(100,now-last)*state.rate
    last=now
    if(elapsed>=route.duration){
      if($('beetleLoop').checked)elapsed%=route.duration
      else {elapsed=route.duration;draw();play(false);return}
    }
    draw()
    frame=requestAnimationFrame(tick)
  }
  function show(){
    route=scenes[state.pose]?.(state.size)??null
    if(route)$('beetleTime').max=Math.floor(route.duration)
    elapsed=route?Math.min(elapsed,route.duration):0
    play(playing)
    draw()
  }
  function seek(ms){
    play(false)
    elapsed=Math.max(0,Math.min(route.duration,ms))
    draw()
  }
  for(const button of panel.querySelectorAll('[data-key]'))button.onclick=()=>{
    const {key}=button.dataset
    state[key]=key==='pose'?button.value:Number(button.value)
    if(key==='pose'){elapsed=0;hold(!auto())}
    if(key==='heading'&&(route||auto())){state.pose='stand';hold(true)}
    tempo(state.rate)
    show()
  }
  $('beetlePlay').onclick=()=>{
    if(auto()){next();return}
    if(!playing&&elapsed>=route.duration)elapsed=0
    play(!playing)
  }
  $('beetleTime').oninput=e=>seek(e.target.valueAsNumber)
  $('beetlePrev').onclick=()=>seek(elapsed-1000/60)
  $('beetleNext').onclick=()=>seek(elapsed+1000/60)
  $('beetleSun').oninput=e=>{state.sun=e.target.valueAsNumber;draw()}
  $('beetleMatt').onchange=e=>{state.matt=e.target.checked?.85:0;draw()}
  $('beetleOutline').onchange=e=>beetle.classList.toggle('silhouette',e.target.checked)
  $('beetleWide').onclick=()=>moveCamera({x:0,y:0},{x:0,y:0},1)
  $('beetleNear').onclick=()=>auto()?beetle.isConnected&&moveCamera(new DOMPoint(0,0).matrixTransform(beetle.transform.baseVal.getItem(0).matrix),{x:560,y:400},3):state.pose==='run'?moveCamera({x:353,y:475},{x:450,y:430},2.7):moveCamera(spot,{x:440,y:330},5)
  setInterval(()=>{if(auto())$('beetleAction').textContent=report()},200)
  show()
}
