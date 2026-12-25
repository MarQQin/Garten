// Die Kante der gezeichneten Erde liegt bei 1, unabhängig vom Pflanzabstand.
function volePlaces(){
  function edge(y,offset=0){
    let left=0,right=588
    for(let i=0;i<14;i++){
      const x=(left+right)/2
      if(ground(x,y)<1)right=x
      else left=x
    }
    return {x:right+offset,y}
  }
  return {A:edge(410),B:edge(430,35),C:edge(465,110),D:edge(515,35),E:edge(555)}
}

function createVole(){
  const places=volePlaces()
  const {A,C,D,E}=places
  const translate=({x,y})=>`translate(${x} ${y})`
  const bank=$('voleBank'),cover=$('voleCover')
  const leaf=(x,y,angle,color)=>`
    <g transform="translate(${x} ${y}) rotate(${angle})" stroke="#724529" stroke-width=".9">
      <path fill="${color}" d="M-12 0Q-7-6-1-5L-2-3Q5-5 12 0Q7 4 2 4L3 2Q-4 6-12 0Z"/>
      <path fill="none" d="M-15 1Q-5-1 8 0M-4 0L0-3M0 0L4 2"/>
    </g>`
  bank.innerHTML=`
    <clipPath id="volePassage"><path d="M-4 10Q-14-5-6-21L5-50H220V210H-4Z"/></clipPath>
    <clipPath id="voleExit"><path d="M-80-180H220V60H-5L-5 0Q4-18-12-29L-80-35Z"/></clipPath>
    <g transform="${translate(A)}">
      <path fill="#523616" opacity=".34" d="M-51 4Q-42-15 5-17L43 2Q28 13-18 10Z"/>
      <path fill="#513023" d="M-35 2Q-24-30 12-26L30-8Q19-9 3 3L-15 6Z"/>
      <path fill="#301e18" d="M-23 0Q-14-20 12-18L-3 0Z"/>
      ${leaf(-36,-10,45,'#c39751')}${leaf(22,6,-15,'#d4a253')}
      <path d="M-35-12Q-41-32-49-35Q-41-33-35-24L-37-43Q-31-39-30-22Q-23-36-17-35L-29-11"
            fill="#87973f" stroke="#55652f" stroke-width="1.2"/>
    </g>
    <g transform="${translate(D)}" stroke="#495b2f" stroke-width="1.4">
      <path fill="#4f3d1b" opacity=".22" stroke="none" d="M-65 2Q-30-15 27-4Q33 3-9 5Q-49 11-65 2"/>
      <path fill="none" stroke-width="3" d="M-53 4Q-48-35-17-44M-46-20Q-55-34-68-33"/>
      <path fill="#829741" d="M-46-20Q-49-49-78-39Q-75-27-59-26L-61-29Z"/>
      <path fill="#67813c" d="M-39-31Q-41-54-24-65Q-13-48-39-31Z"/>
      <path fill="#99aa4a" d="M-35-36Q-13-67 20-42Q11-42 4-38L5-41Q-12-33-35-36Z"/>
      <path fill="none" stroke-width="1" d="M-34-36Q-13-48 14-43M-21-42L-13-49M-13-44L-6-40M-38-33L-26-59M-47-20L-71-36"/>
      <path fill="none" stroke="#d2d576" d="M-30-41Q-14-54 6-47M-37-44L-32-54"/>
    </g>
    <g transform="${translate(E)}">${leaf(-15,-5,24,'#9f693d')}${leaf(-2,3,-18,'#dab067')}</g>`

  cover.innerHTML=`
    <g transform="${translate(A)}">
      <g stroke="#573824" stroke-width="1.5">
        <path fill="#94603f" d="M-50 3Q-36-2-30-17Q-23-35 1-32Q19-31 27-24Q32-20 40-19
          Q34-15 22-20Q12-24 4-19Q-5-18-7-6L-18 4Q-26 8-34 6L-25 1Q-38 5-50 3Z"/>
        <path fill="#b68150" d="M-40 0Q-28-9-25-20Q-19-31 3-32Q-5-36-7-42Q1-36 8-35
          Q18-34 24-26L33-23L23-22Q4-32-14-18Q-25-6-26-3Z"/>
        <path fill="#865537" d="M-32 6Q-21-1-18-11Q-13-22 3-22Q-3-18-3-12
          Q-2-1 7 3L15 8Q8 9 1 6Q-7 2-14 7L-8 1Q-22 8-32 6Z"/>
      </g>
      <g fill="none" stroke-linecap="round">
        <path stroke="#e1ad70" stroke-width="1.8" d="M-29-11Q-19-30 1-29M-17-6Q-11-17-6-18M11-32L18-29"/>
        <path stroke="#684127" stroke-width="1.1" d="M-36 1Q-28-1-22-9M-19-20Q-12-26-5-26M-12-4L-8-11M13-24Q19-24 27-21"/>
      </g>
      ${leaf(-29,5,-16,'#b5763e')}${leaf(-9,9,13,'#ce995e')}
      <g stroke="#58662d" stroke-width=".95">
        <path fill="#a6ba54" d="M-12 10Q-11-11-24-20Q-16-8-16 9Z"/>
        <path id="voleBlade" fill="#809138" d="M-13 9Q-11-13 1-23Q-6-12-9 10Z"/>
        <path fill="#c2c95a" d="M-9 9Q-1-5 8-6Q1-5-5 10Z"/>
      </g>
    </g>
    <g transform="${translate(D)}">${leaf(-44,2,12,'#c28c50')}</g>`

  const preview=buildInfo?.channel==='dev'&&instanceId==='dev'&&
    new URLSearchParams(location.search).get('maus')==='1'

  cover.insertAdjacentHTML('beforeend',`<g transform="${translate(E)}">
    ${leaf(-13,-17,53,'#bd8849')}${leaf(-10,-6,36,'#b5763e')}${leaf(-5,1,-16,'#d5a45b')}
  </g>`)
  // Ein einziger Kern wechselt zwischen Erde, Schnauze und Pfoten.
  const grain=document.createElementNS(bank.namespaceURI,'g')
  grain.id='voleGrain'
  grain.setAttribute('stroke','#653c22')
  grain.setAttribute('stroke-width','.8')
  grain.innerHTML=kernel()
  const poses={
    peek:{x:A.x+10,y:A.y+3,draw:peek},
    run:{...C,draw:run},
    eat:{...D,draw:eat}
  }
  const mouse=document.createElementNS(bank.namespaceURI,'g')
  mouse.id='vole'
  mouse.setAttribute('pointer-events','none')
  const panel=preview?document.createElement('details'):null
  const markers=preview?document.createElementNS(bank.namespaceURI,'g'):null
  if(preview){
    panel.id='volePreview'
    panel.open=true
    panel.innerHTML=`
      <style>
        #volePreview{position:fixed;top:18px;right:18px;max-width:calc(100vw - 32px);max-height:54vh;overflow:auto;
          border:1px solid #74563155;border-radius:18px;background:#fff5deef;
          color:#60452f;font:14px system-ui,sans-serif;box-shadow:0 3px 10px #44271326}
        #growthControls:not([hidden])~#volePreview{top:78px}
        #volePreview summary{padding:9px 14px;cursor:pointer;font:18px Georgia,serif}
        #volePreview div{display:flex;gap:6px;padding:0 10px 9px;align-items:center;flex-wrap:wrap}
        #volePreview button,#volePreview select{font:inherit;cursor:pointer;color:inherit;
          background:#fffaf1;border-radius:12px;border:1px solid #cbb38e;padding:6px 9px;min-height:36px}
        #volePreview button[aria-pressed=true]{background:#345f50;color:#fff8e9;border-color:#345f50}
        #volePreview input{accent-color:#345f50;vertical-align:middle}
        #voleTime{width:115px;flex:1;cursor:pointer}
        #voleClock{font-variant-numeric:tabular-nums;min-width:60px}
        #volePlay{background:#345f50!important;color:#fff8e9!important;min-width:92px}
        #volePreview details{border-top:1px solid #74563133}
        #volePreview details summary{font:inherit}
        #vole.silhouette .fur [fill]:not([fill="none"]){fill:#392b25}
        #vole.silhouette .fur [stroke]:not([stroke="none"]),#vole.silhouette .fur{stroke:#392b25}
        #vole.silhouette .detail{display:none}
      </style>
      <summary>Rötelmaus</summary>
      <div><select id="voleScene" aria-label="Begegnung">
        <option value="auto">Freie Besuche</option>
        <option value="explore">Erkundungsgang</option>
        <option value="seed">Fest · Samenfund</option>
        <option value="circle">Rundlauf · 8 Richtungen</option>
        <option value="short">Fest · Kurzbesuch</option>
      </select><span id="voleAction"></span></div>
      <div><button id="volePlay">Abspielen</button><button id="voleRestart">Von vorn</button>
        <label><input type="checkbox" id="voleLoop">Schleife</label>
        <select id="voleRate" aria-label="Tempo der Begegnung">
          <option value="1">1×</option><option value="0.5">½×</option><option value="0.25">¼×</option>
        </select></div>
      <div><button id="volePrev" aria-label="Ein Bild zurück">−</button>
        <input type="range" id="voleTime" min="0" max="10000" step="1" value="0" aria-label="Zeit der Begegnung in Millisekunden">
        <button id="voleNext" aria-label="Ein Bild weiter">+</button><span id="voleClock"></span></div>
      <div><button id="voleWide">Übersicht</button><button id="voleNear">Nahansicht 5×</button>
      <label><input type="checkbox" id="voleFront">Vor Pflanzen</label></div>
      <details open><summary>Standbilder und Zeichnung</summary>
      <div><button data-pose="hide">Versteckt</button><button data-pose="peek">Hervorschauen</button>
        <button data-pose="run">Lauf</button><button data-pose="eat">Knabbern</button></div>
      <div>${['→','↘','↓','↙','←','↖','↑','↗'].map((arrow,i)=>
        `<button data-angle="${45*i}" title="Lauf ${45*i}°">${arrow}</button>`).join('')}</div>
      <div><label>Grösse <select id="voleSize">
        <option>38</option><option>46</option><option selected>50</option><option>54</option>
      </select></label>
      <label><input type="checkbox" id="voleOutline">Silhouette</label>
      <label><input type="checkbox" id="volePoints">Wegpunkte</label></div></details>`
    document.body.append(panel)
    markers.innerHTML=Object.entries(places).map(([name,p])=>`
      <g data-waypoint="${name}" transform="${translate(p)}" fill="#fff5de" stroke="#345f50">
        <circle r="3"/><text x="-4" y="17" font-size="13" stroke-width="2" paint-order="stroke">${name}</text>
      </g>`).join('')+'<path id="voleFeet" d="M-5 0H5M0-5V5" stroke="#ffef96" stroke-width="1.5"/>'
    cover.append(markers)
  }
  let sampleAngle=0
  const circle={x:310,y:414}
  let pose='hide',animatedPoint,route=null,depth=null
  let food=null
  function nearFood(p,radius){
    return food&&Math.hypot(p.x-food.x,p.y-food.y)<=radius
  }
  function showFood(item){
    food=item
    food.node.id='voleFood'
    food.node.setAttribute('transform',`${translate(food)} rotate(62) scale(1.12)`)
    $('foodLayer').replaceChildren(food.node)
  }
  function pickFood(){
    if(!route?.food||food!==route.food||drag?.kind==='feed')return
    route.taken=true
    food.node.remove()
    food.node.id='carriedKernel'
    food=null
  }
  function dropFood({x,y}){
    // Ein einziger loser Kern. Ein Verschieben macht das bisherige Ziel
    // ungültig, auch wenn die Maus bereits auf dem Weg dorthin ist.
    const node=document.createElementNS(bank.namespaceURI,'g')
    node.innerHTML='<use href="#sunKernel"/>'
    showFood({x,y,node})
    if(preview&&!automatic()){
      scene.value='auto'
      rest()
    }
    if(!route){
      cancelWait()
      syncClock()
    }
  }
  const scene=$('voleScene'),feet=$('voleFeet')
  const automatic=()=>!preview||scene.value==='auto'||scene.value==='explore'
  const finding=()=>automatic()||scene.value==='seed'
  const size=()=>automatic()?50:Number($('voleSize').value)
  const duration=()=>route?.duration??(finding()?20000:10000)
  const inFront=()=>preview&&$('voleFront').checked
  function place(){
    const point=pose==='visit'?animatedPoint:poses[pose]
    if(!point){mouse.remove();depth=null;return}
    // Kleine Schwankungen am Wurzelpunkt sollen die Ebenen nicht vertauschen.
    if(depth===null||Math.abs(point.y-depth)>1)depth=point.y
    let next=null
    if(!inFront()){
      for(const {group,y} of views.values()){
        if(y>depth){
          next=group
          break
        }
      }
    }
    if(!mouse.parentNode||mouse.nextElementSibling!==next)$('plots').insertBefore(mouse,next)
  }
  function update(){
    if(preview){
      for(const button of panel.querySelectorAll('[data-pose]')){
        button.setAttribute('aria-pressed',button.dataset.pose===pose)
      }
      for(const button of panel.querySelectorAll('[data-angle]')){
        button.setAttribute('aria-pressed',pose==='run'&&Number(button.dataset.angle)===sampleAngle)
      }
      markers.setAttribute('display',$('volePoints').checked?'inline':'none')
      if(!route?.path)markers.querySelector('.walk')?.remove()
      for(const marker of markers.querySelectorAll('[data-waypoint]')){
        const key=marker.dataset.waypoint
        const point=route?.turn?({B:route.start,C:route.turn,D:route.seat})[key]:null
        marker.setAttribute('transform',translate(point??places[key]))
        marker.setAttribute('display',route?.path||route?.kind==='peek'&&key!=='A'?'none':'inline')
      }
      mouse.classList.toggle('silhouette',$('voleOutline').checked)
      controls()
    }
    if(pose==='visit'){drawVisit();return}
    grain.remove()
    $('voleBlade').removeAttribute('transform')
    const point=poses[pose]
    feet?.setAttribute('display',point?'inline':'none')
    if(point){
      const scale=Number($('voleSize').value)/50
      $('voleFeet').setAttribute('transform',translate(point))
      mouse.setAttribute('transform',translate(A))
      mouse.innerHTML=`<g ${pose==='peek'?'clip-path="url(#volePassage)"':''}>
        <g transform="translate(${point.x-A.x} ${point.y-A.y}) scale(${scale})">
          <ellipse rx="${pose==='eat'?18:pose==='run'?shadowRadius(sampleAngle*Math.PI/180):24}" ry="3.3" fill="#371d13" opacity=".38"/>
          <g class="fur" fill="none" stroke="#50382d" stroke-width=".85">${point.draw()}</g>
        </g></g>`
    }
    place()
  }
  // Nur die explizite Nahansicht folgt der Pose, bis die Kamera von Hand bewegt wird.
  let closeUp=false
  window.addEventListener('garden-camera',()=>{
    closeUp=false
    mouse.classList.toggle('close',camera.z>=2)
  })
  function focusPose(){
    if(route?.path){
      const points=route.path.map(leg=>leg.to)
      const top=Math.min(...points.map(p=>p.y))-70
      const bottom=Math.max(...points.map(p=>p.y))+40
      const right=Math.max(...points.map(p=>p.x))+60
      moveCamera({x:0,y:top},{x:0,y:80},Math.max(1,Math.min(3,550/(bottom-top),810/right)))
    }else if(preview&&pose==='visit'&&scene.value==='circle')moveCamera(circle,{x:440,y:450},3.6)
    else if(automatic()||pose==='visit'&&finding())moveCamera(A,{x:480,y:158},3)
    else moveCamera(poses[pose]??A,{x:480,y:pose==='visit'?449:470},5)
    closeUp=true
  }
  if(preview){
    for(const button of panel.querySelectorAll('[data-pose]')){
      button.onclick=()=>{
        cancelWait()
        if(automatic())scene.value='seed'
        route=null
        stop()
        reaction=null
        elapsed=0
        pose=button.dataset.pose
        update()
        if(closeUp)focusPose()
      }
    }
    for(const button of panel.querySelectorAll('[data-angle]')){
      button.onclick=()=>{
        sampleAngle=Number(button.dataset.angle)
        panel.querySelector('[data-pose="run"]').click()
      }
    }
    for(const name of ['voleFront','voleSize','volePoints','voleOutline'])$(name).onchange=update
    $('voleWide').onclick=()=>moveCamera({x:0,y:0},{x:0,y:0},1)
    $('voleNear').onclick=focusPose
  }
  // Abspielzeit bleibt unabhängig von Pflanzenzeit, Kalender und Himmelsregler.
  const slider=$('voleTime'),play=$('volePlay')
  let elapsed=0,playing=false,frame=null,last=null,away=false,reaction=null
  function controls(){
    if(!preview)return
    const waiting=automatic()&&!route
    play.textContent=playing?'Pause':elapsed===duration()?'Wiederholen':elapsed?'Weiter':'Abspielen'
    if(waiting)play.textContent='Jetzt starten'
    $('voleRestart').textContent=automatic()?'Nächster':'Von vorn'
    $('voleLoop').disabled=automatic()
    $('voleSize').disabled=automatic()
    slider.disabled=$('volePrev').disabled=$('voleNext').disabled=waiting
    const fitPath=route?.path||pose==='visit'&&scene.value==='circle'
    $('voleNear').textContent=fitPath?'Weg einpassen':automatic()||pose==='visit'&&finding()?'Nahansicht 3×':'Nahansicht 5×'
    slider.max=duration()
    if(pose!=='visit'||!finding())$('voleAction').textContent=''
    if(waiting)$('voleAction').textContent='In Deckung'
    slider.value=Math.floor(elapsed)
    $('voleClock').textContent=(elapsed/1000).toFixed(2).replace('.',',')+' s'
  }
  // Nur beim Vorwärtslaufen auslösen. Zeichnen, Spulen und Kamerafahrten
  // bleiben stumm. Die Ausschnitte folgen den vier Bissfolgen in drawForaging.
  const bites=[[10060,0,1.37],[12050,1.45,.46],[14150,2.18,.63],[15730,3.06,.69]]
  // 0 = Blätter, 1–3 = trockenes Gras, 4–6 = streifende Gräser.
  // Die Tonwahl darf die Zufallsfolge der Wege nicht verändern.
  const recentRuns=[]
  let voice
  function silence(){
    if(voice){voice.stop();voice.disconnect();voice=null}
  }
  function visitSounds(previous,leg){
    if(!playing||preview&&scene.value==='circle')return
    const time=reaction?reaction.age:elapsed
    const crossed=at=>previous<at&&time>=at&&time-at<150
    function play(...args){
      silence()
      voice=gardenEffect(...args)
    }
    function rustle(ms,covered=false,flight=false){
      const loaded=[0,1,2,3,4,5,6].filter(i=>soundBuffers[i?'rustle':'run'])
      if(!loaded.length)return gardenEffect('rustle',0)
      // Fehlt eine Aufnahme, darf sich die andere wiederholen.
      const fresh=loaded.filter(i=>!recentRuns.includes(i)),available=fresh.length?fresh:loaded
      const grass=available.filter(i=>i>=4)
      const choices=covered&&grass.length&&Math.random()<.75?grass:available
      const clip=choices[Math.floor(Math.random()*choices.length)]
      const rate=(flight?1.13:.93)+Math.random()*.16
      const length=Math.min(.6,Math.max(.28,ms*.001*rate))
      const level=(flight?1.18:ms<400?.64:.87)*(.83+Math.random()*.3)
      play(clip?'rustle':'run',level,clip?(clip-1)*.6:0,length,rate)
      if(voice){
        recentRuns.push(clip)
        if(recentRuns.length>3)recentRuns.shift()
      }
    }
    if(reaction){
      const start=route?.path?460:440
      if(reaction.flight&&crossed(start))rustle(reaction.end-start,false,true)
      return
    }
    if(crossed(80))play('shelter',.62)
    if(leg){
      if(route.taken){
        for(const [at,offset,length] of bites)
          if(crossed(route.eatAt+at-9480))play('eat',.12,offset,length)
      }
      if(leg===route.path[0])return
      const ms=leg.end-leg.start
      if(crossed(leg.start))rustle(ms,!!leg.from.id)
      if(ms>1100&&crossed(leg.start+ms*.62)&&(leg.to.id||Math.random()<.5)){
        rustle(ms*.38,!!leg.to.id)
      }
      return
    }
    if(route?.kind==='peek')return
    const runs=finding()?[4200,8020,route?.kind==='trail'?9400:17580]:[4200,7500]
    if(runs.some(crossed))rustle(600,!!route?.cover&&time>8000)
    if(finding()&&(!route||route.kind==='seed')){
      for(const [at,offset,length] of bites)if(crossed(at))play('eat',.12,offset,length)
    }
  }
  function suspend(){
    silence()
    if(frame!==null)cancelAnimationFrame(frame)
    frame=last=null
  }
  function stop(){
    playing=false
    suspend()
  }
  function schedule(){
    if(automatic()&&playing&&($('settings').open||!saumVisible()))return
    if(playing&&!away&&!document.hidden&&frame===null)frame=requestAnimationFrame(tick)
  }
  function tick(now){
    frame=null
    const priorReaction=reaction
    const previous=reaction?.age??elapsed
    const delta=last===null?0:(now-last)*(preview?Number($('voleRate').value):1)
    last=now
    if(reaction){
      reaction.age+=delta
      if(reaction.flight&&reaction.age>=reaction.end)elapsed=duration()
      if(!reaction.flight&&reaction.age>=1800)reaction=null
    }else elapsed+=delta
    if(elapsed>=duration()){
      if(automatic()){rest();return}
      if($('voleLoop').checked){elapsed%=duration();reaction=null}
      else {elapsed=duration();stop()}
    }
    if(route?.food&&!reaction){
      if(previous<route.pick&&elapsed>=route.pick)pickFood()
      // Nach dem Verschieben schnuppert sie am alten Platz, frisst aber nicht.
      if(!route.taken&&elapsed>=route.eatAt&&elapsed<route.eatAt+7900)elapsed=route.eatAt+7900
    }
    const leg=drawVisit()
    if(reaction===priorReaction)visitSounds(previous,leg)
    controls()
    schedule()
  }
  function seek(time,resume=false,keepReaction=false){
    stop()
    if(!keepReaction)reaction=null
    const entering=pose!=='visit'
    pose='visit'
    elapsed=Math.max(0,Math.min(duration(),time))
    if(route?.food&&!reaction){
      if(elapsed>=route.pick)pickFood()
      else if(route.taken){
        route.taken=false
        if(!food)showFood(route.food)
      }
    }
    playing=resume
    if(entering){
      if(closeUp)focusPose()
      if(resume&&preview)panel.querySelector('details').open=false
    }
    update()
    schedule()
  }
  if(preview){
    scene.onchange=()=>{
      cancelWait()
      route=null
      if(automatic()){begin();return}
      seek(0,playing)
      if(closeUp)focusPose()
    }
    play.onclick=()=>automatic()&&!route?begin():seek(elapsed===duration()?0:elapsed,!playing,elapsed!==duration())
    $('voleRestart').onclick=()=>automatic()?begin():seek(0,true)
    slider.oninput=()=>seek(slider.valueAsNumber)
    $('volePrev').onclick=()=>seek(elapsed-40)
    $('voleNext').onclick=()=>seek(elapsed+40)
  }
  if(preview)update()
  // Wartezeiten zählen nur im Vordergrund mit sichtbarem Eingang. Keine
  // Aufholbesuche nach einer Pause und kein Verbrauch des Landschafts-Zufalls.
  let randomState=crypto.getRandomValues(new Uint32Array(1))[0]
  function random(){
    randomState=(Math.imul(1664525,randomState)+1013904223)>>>0
    return randomState/4294967296
  }
  let timer=null,due=0,remaining=null,previousRoute=null,loaded=false
  function cancelWait(){
    if(timer!==null)clearTimeout(timer)
    timer=null
    remaining=null
  }
  function entranceVisible(){
    return [A,food].some(p=>{
      if(!p)return false
      const x=p.x*camera.z+camera.x,y=p.y*camera.z+camera.y
      return x>=0&&x<1200&&y>=0&&y<850
    })
  }
  function saumVisible(){
    if(route?.path)return camera.y+680*camera.z>0&&camera.y+170*camera.z<850
    return camera.x+270*camera.z>0&&camera.y+570*camera.z>0&&camera.y+365*camera.z<850
  }
  function syncClock(){
    if(document.hidden||away||(automatic()&&playing&&($('settings').open||!saumVisible())))suspend()
    else schedule()
    if(!loaded||!automatic()||route)return
    if(document.hidden||away||!entranceVisible()||$('settings').open){
      if(timer!==null){
        remaining=Math.max(0,due-performance.now())
        clearTimeout(timer)
        timer=null
      }
      return
    }
    if(timer!==null)return
    remaining??=food?6000+random()*6000:voleVisitDelay(previousRoute===null,random)
    due=performance.now()+remaining
    timer=setTimeout(()=>{
      timer=null
      remaining=1200
      if(!ready||drag||localState.restoring||document.hidden||away||!entranceVisible()||$('settings').open){
        syncClock()
        return
      }
      begin()
    },remaining)
  }
  function begin(){
    cancelWait()
    const habitat=voleHabitat(garden.plants,views,$('world'))
    // Auch mit Futter bleibt ein gewöhnlicher Erkundungsgang möglich.
    route=food&&random()<.75?voleFoodTrip(places,food,habitat,random):null
    route??=planVoleVisit(places,habitat,random,previousRoute,!!food||scene?.value==='explore')
    if(preview){
      markers.querySelector('.walk')?.remove()
      if(route.path){
        const line=route.path.map(({from,to,bend})=>{
          const middle=voleArc(from,to,bend,.5)
          return `M${from.x} ${from.y}Q${2*middle.x-(from.x+to.x)/2} ${2*middle.y-(from.y+to.y)/2} ${to.x} ${to.y}`
        }).join('')
        markers.insertAdjacentHTML('afterbegin',`<path class="walk" d="${line}" stroke="#fff4a8" stroke-width="2" stroke-dasharray="5 4" fill="none"/>`)
      }
    }
    previousRoute=route.kind
    seek(0,true)
    if(closeUp)focusPose()
  }
  function rest(){
    stop()
    route=reaction=animatedPoint=null
    elapsed=0
    pose='hide'
    update()
    syncClock()
  }
  document.addEventListener('visibilitychange',syncClock)
  window.addEventListener('pagehide',()=>{away=true;syncClock()})
  window.addEventListener('pageshow',()=>{away=false;syncClock()})
  window.addEventListener('garden-camera',syncClock)
  new MutationObserver(syncClock).observe($('settings'),{attributes:true,attributeFilter:['open']})
  function redraw(){
    place()
    if(!loaded){loaded=true;syncClock()}
    if(route?.cover&&!reaction?.flight){
      const {leaves}=voleHabitat(garden.plants,views,$('world'))
      const shelter=voleShelter(route.seat,leaves)
      if(!shelter.cover){
        route.cover=null
        if(animatedPoint&&elapsed<17400)notice(animatedPoint,'dig')
      }else route.cover=shelter.cover
    }
  }
  return {redraw,notice,silence,position:()=>animatedPoint,nearFood,dropFood,reset(){
    food=null
    $('foodLayer').replaceChildren()
    loaded=false
    cancelWait()
    previousRoute=null
    rest()
  }}

  // Alle Werte aus der Abspielposition ableiten. Auch rückwärts beim Ziehen
  // des Reglers müssen Schwanz, Halm und Pfoten genau dieselbe Lage haben.
  function drawVisit(){
    if(route?.path)return drawExploration()
    const seconds=(reaction?.at??elapsed)/1000
    const t=route?.kind==='peek'?Math.min(2.3,seconds*1.65,(duration()/1000-seconds)*1.85):seconds
    const scale=size()/50
    if(preview&&scene.value==='circle'){
      grain.remove()
      $('voleBlade').removeAttribute('transform')
      const angle=t*Math.PI/5,r=14*28/(2*Math.PI)
      animatedPoint={x:circle.x+r*Math.sin(angle),y:circle.y-r*Math.cos(angle)}
      feet.setAttribute('display','inline')
      feet.setAttribute('transform',translate(animatedPoint))
      $('voleAction').textContent=(Math.round(angle*4/Math.PI)%8)*45+'°'
      renderMouse(A,scale,walking((t*1.4)%1,1,0,0,angle,angle-.09,0),shadowRadius(angle),false)
      place()
      return
    }
    const clamp=v=>Math.min(1,Math.max(0,v))
    const step=(a,b)=>{
      const u=clamp((t-a)/(b-a))
      return u*u*(3-2*u)
    }
    const pulse=(a,b,c)=>step(a,b)-step(b,c)
    const grass=17*pulse(.08,.33,.65)-6*pulse(.46,.66,.93)+9*pulse(1.38,1.83,2.41)
      +(finding()?0:-13*pulse(8.55,8.93,9.35)+8*pulse(9.2,9.46,9.71)-3*pulse(9.59,9.76,10))
    $('voleBlade').setAttribute('transform',`rotate(${grass} -11 9)`)

    const start=-44+28*step(.57,1.22)+26*step(1.43,2.18)-14*step(2.4,2.88)+34*step(3,4.16)
    const emerging=step(.58,.82)-step(1.16,1.28)+step(1.43,1.6)-step(2.03,2.18)
      +step(2.4,2.51)-step(2.73,2.88)+step(3,3.23)-step(3.93,4.16)
    const sniffing=pulse(1.16,1.26,1.34)+pulse(1.34,1.4,1.51)+pulse(2.13,2.2,2.34)
    if(finding())return drawForaging(t,scale,{start,emerging,sniffing,step,pulse})
    grain.remove()
    const x=start+98*step(4.2,5)-142*step(7.5,8.98)-54*step(8.98,9.53)
    const y=3+Math.max(0,x-12)*.16
    animatedPoint=x<(t<5?-36:-62)?null:{x:A.x+x*scale,y:A.y+y*scale}
    $('voleFeet').setAttribute('display',animatedPoint?'inline':'none')
    if(animatedPoint){
      $('voleFeet').setAttribute('transform',translate(animatedPoint))
      const sniff=sniffing+pulse(5.71,5.8,5.92)+pulse(6.04,6.12,6.2)+pulse(6.42,6.55,6.68)
      const tilt=-16*pulse(5.05,5.39,6.78)-7*sniff+8*pulse(6.25,6.65,6.95)
      const turn=step(6.72,7.46)
      const direction=turn>.5?-1:1
      const angle=Math.PI*turn
      const speed=emerging+step(4.2,4.3)-step(4.89,5)+step(7.5,7.64)
      const travel=direction===1?x:256-x
      const phase=((travel/28)%1+1)%1
      const lag=Math.PI*step(6.91,7.63)
      renderMouse(A,scale,walking(phase,speed,tilt,sniff,angle,lag,x),shadowRadius(angle))
    }
    place()
  }

  // Nur abgeschlossene Handlungen in Gartenkoordinaten. Die Tropfen sind rein optisch.
  function notice(point,kind){
    if(!finding()||pose!=='visit'||!animatedPoint||reaction?.flight||
       (!route?.path&&elapsed>=(route?.kind==='trail'?9400:17400)))return
    const distance=Math.hypot(point.x-animatedPoint.x,point.y-animatedPoint.y)/size()
    if(distance>(kind==='water'?2.5:1.5))return
    // Mehrere ähnliche Treffer verlängern das Sichern, ohne die Haltung neu anzusetzen.
    if(reaction&&(kind==='cut'||(distance>reaction.distance-.35&&distance>=1))){
      reaction.age=Math.min(reaction.age,850)
      return
    }
    const flight=kind!=='cut'&&(distance<1||!!reaction)
    const exit=animatedPoint.y>480?E:A
    const end=flight?Math.max(950,650+Math.hypot(animatedPoint.x-exit.x,animatedPoint.y-exit.y)*8):1800
    silence()
    reaction={age:0,distance,flight,exit,end,at:elapsed,origin:animatedPoint}
    if(flight&&route?.path){
      const {travel}=voleWalkFrame(route,elapsed)
      reaction.reverse=travel<route.length/2
      reaction.end=470+Math.min(travel,route.length-travel)/.29
    }
  }

  function mealPose(t,alert,raise){
    const step=(a,b)=>{
      const u=Math.max(0,Math.min(1,(t-a)/(b-a)))
      return u*u*(3-2*u)
    }
    const pulse=(a,b,c)=>step(a,b)-step(b,c)
    raise??=1-step(9.48,9.98)+step(17.1,17.4)
    // Kurze Serien mit Pausen. Beim Umgreifen bleibt der Kern an den Pfoten.
    const chewing=pulse(10,10.4,11.65)+pulse(11.9,12.3,13.4)+pulse(14,14.5,15.5)+pulse(15.6,16,17)
    const bite=chewing*(1+Math.sin(29*t))*.8-2*alert
    const grip=1.3*pulse(11.58,11.75,12.1)+pulse(13.45,13.7,14.03)-.6*chewing+alert
    const turn=-38*raise+45*step(11.57,11.93)-76*step(13.51,13.94)+22*step(15.32,15.72)
    const remaining=1-.23*step(10,11.6)-.23*step(12,13.5)-.54*step(14,17)
    return `<g transform="scale(-1 1)">${eat({bite,raise,grip,turn,remaining})}</g>`
  }

  function drawExploration(){
    grain.remove()
    const flight=reaction?.flight?reaction:null
    const {point,travel,angle,speed,sniff,leg}=voleWalkFrame(route,elapsed,flight)
    const exit=travel<route.length/2?A:route.exit
    const hidden=travel<7||route.length-travel<5
    const near=(leg===route.path[0]||leg===route.path.at(-1))||
      point.x<exit.x+58&&Math.abs(point.y-exit.y)<50
    animatedPoint=hidden?null:point
    const grass=elapsed<800?13*Math.sin(Math.PI*elapsed/800):0
    $('voleBlade').setAttribute('transform',`rotate(${grass} -11 9)`)
    if(preview)$('voleAction').textContent=flight?'Flucht':reaction?'Sichern':speed?'Erkunden':leg.from.id?'In Deckung':'Schnuppern'
    feet?.setAttribute('display',hidden?'none':'inline')
    if(!hidden){
      feet?.setAttribute('transform',translate(point))
      const phase=(travel/28)%1
      const sincePick=elapsed-route.pick
      const eatingTime=9.48+(elapsed-route.eatAt)/1000
      const sitting=route.taken&&!flight&&eatingTime>=9.48&&eatingTime<17.4
      const carry=route.taken&&sincePick>=0&&eatingTime<17
      const reaching=route.food&&(food===route.food||route.taken)&&!reaction&&sincePick>=-520&&sincePick<360
      const tilt=reaching?15*(1-Math.abs(sincePick)/(sincePick<0?520:360)):reaction&&!flight?-14:carry?-6:sniff*10
      const lag=flight?voleWalkFrame(route,elapsed,{...flight,age:Math.max(0,flight.age-140)}).angle
        :voleWalkFrame(route,Math.max(0,elapsed-140)).angle
      const body=sitting?mealPose(eatingTime,reaction?1:0):
        walking(phase,speed,tilt,reaching?0:sniff,angle,lag,point.x-A.x,carry)
      renderMouse(exit,1,body,sitting?18:shadowRadius(angle),near)
      if(carry){
        const node=route.food.node
        node.setAttribute('transform','scale(.78)')
        mouse.querySelector('[data-seed-at]').append(node)
      }
      if(preview&&!reaction&&(sitting||carry||reaching))
        $('voleAction').textContent=sitting?'Knabbern':carry?'Tragen':'Schnuppern'
    }
    place()
    return leg
  }

  function drawForaging(t,scale,{start,emerging,sniffing,step,pulse}){
    const mix=(a,b,u)=>a+(b-a)*u
    const smooth=v=>{const u=Math.max(0,Math.min(1,v));return u*u*(3-2*u)}
    const out=step(4.2,5.26),search=step(5.5,6.25)
    const trail=route?.kind==='trail',withSeed=!route||route.kind==='seed'
    const departure=trail?9.4:17.58
    const back=step(8.02,9.28),leave=step(departure,departure+1.98)
    // Bei 15° Kopfneigung liegt die Schnauze rund 21 Einheiten vor den Pfoten.
    const findX=route?.turn?.x??C.x-20.65*scale
    const pick=t>=6.7,finished=t>=17
    const exitX=E.x-63*scale
    let exit=t>=departure-.18?E:A
    let x=mix(A.x+start*scale,findX-9*scale,out)+9*scale*search
    let y=mix(A.y+3*scale+Math.max(0,start-12)*.4,C.y,out)
    x=mix(mix(x,D.x,back),exitX,leave)
    y=mix(mix(y,D.y,back),E.y,1-(1-leave)**3)
    let travel=(x-A.x)/scale
    if(t>=8.02)travel=(findX-A.x+back*Math.hypot(findX-D.x,D.y-C.y)+leave*Math.hypot(exitX-D.x,E.y-D.y))/scale
    if(route?.turn&&t<4.16){
      const u=step(3,4.16)
      x=A.x+start+(route.start.x-A.x-30)*u
      y=A.y+3+(route.start.y-A.y-3)*u
      travel=x-A.x
    }else if(route?.turn){
      const {start:edge,turn,seat,approach,carry,out:retreat}=route
      const u=.88*out+.12*search
      const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
      const last=distance(seat,E),under=E.x-exitX
      const run=leave*(last+under)
      const pos=run>last?{x:E.x-(run-last),y:E.y}
        :leave?voleArc(seat,E,retreat.bend,run/last)
        :back?voleArc(turn,seat,carry.bend,back)
        :voleArc(edge,turn,approach.bend,u)
      x=pos.x
      y=pos.y
      travel=edge.x-A.x+distance(edge,turn)*u+distance(turn,seat)*back+run
    }
    const sniff=sniffing+pulse(5.3,5.46,5.6)+pulse(5.8,5.9,6.04)
    let tilt=15*step(5.18,6.65)-23*step(6.7,7.21)-6*sniff+8*step(9.3,9.52)
    // Beim Aufnehmen und Absetzen muss die Schnauze den Kern treffen.
    function heading(time){
      const ramp=(a,b)=>smooth((time-a)/(b-a))
      if(time<7.28){
        const heading=route?.turn
          ?voleHeading(route.start,route.turn,route.approach.bend,.88*ramp(4.2,5.26)+.12*ramp(5.5,6.25))
          :Math.atan2(C.y-A.y-3*scale-7.2,findX-A.x-39*scale)
        return voleTurn(0,heading,ramp(4,4.3)-ramp(5.26,5.65))
      }
      if(time<departure-.25){
        const heading=route?.turn?voleHeading(route.turn,route.seat,route.carry.bend,ramp(8.02,9.28))
          :Math.atan2(D.y-C.y,D.x-findX)
        return voleTurn(voleTurn(0,heading,ramp(7.28,8.02)),Math.PI,ramp(9.24,9.48))
      }
      const u=ramp(departure,departure+1.98)
      const progress=route?.turn?u*(1+(E.x-exitX)/Math.hypot(E.x-route.seat.x,E.y-route.seat.y)):u
      const retreat=route?.turn?voleHeading(route.seat,E,route.out.bend,Math.min(1,progress))
        :Math.atan2(3*(E.y-D.y)*(1-u)**2,exitX-D.x)
      return voleTurn(Math.PI,retreat,ramp(departure-.25,departure)-smooth((progress-.9)/.1))
    }
    let angle=heading(t),lag=heading(t-.14)
    let speed=emerging+step(4.2,4.37)-step(5.09,5.26)+.45*(step(5.5,5.7)-step(6.08,6.25))
      +step(8.02,8.18)-step(9.12,9.28)+step(departure,departure+.18)
    let sitting=withSeed&&t>=9.48&&t<17.4
    let raise=1-step(9.48,9.98)+step(17.1,17.4)
    let action=t<4.2?'Hervorschauen':!pick?'Suchen':t<9.48?'Tragen':sitting?'Knabbern':'Rückzug'
    if(trail&&t>=4.2)action=t<departure?'Am Saum':'Rückzug'
    let alert=0
    if(reaction){
      const {age,flight,origin,end}=reaction
      alert=smooth(age/150)*(1-smooth((age-(flight?220:1440))/(flight?190:360)))
      tilt-=13*alert
      action='Sichern'
      if(flight){
        exit=reaction.exit
        const nearRoot=exit===A&&origin.x<A.x+23*scale
        const u=smooth((age-440)/(end-440))
        const goal=exit.x-(nearRoot?43:63)*scale
        x=mix(origin.x,goal,u)
        y=mix(origin.y,exit.y+3,1-(1-u)**3)
        if(age>220)action='Flucht'
        if(sitting){
          raise=mix(raise,1,smooth((age-200)/205))
          sitting=age<405
        }
        const facing=nearRoot?0:Math.atan2(3*(exit.y+3-origin.y)*(1-u)**2,goal-origin.x)
        angle=voleTurn(angle,facing,smooth((age-180)/260))
        lag=voleTurn(lag,facing,smooth((age-240)/320))
        travel+=u*Math.hypot(goal-origin.x,exit.y-origin.y)/scale
        speed=mix(speed,0,smooth(age/95))+smooth((age-440)/100)
        tilt=mix(tilt,0,smooth((age-220)/220))
      }
    }

    const hidden=elapsed>=duration()||t>=19.56||(x<A.x-37*scale&&t<4)||x<exit.x-60*scale
    animatedPoint=hidden?null:{x,y}
    if(preview)$('voleAction').textContent=hidden?'':action
    feet?.setAttribute('display',hidden?'none':'inline')
    if(!hidden){
      feet?.setAttribute('transform',translate(animatedPoint))
      let body
      if(sitting){
        body=mealPose(t,alert,raise)
      }else{
        const phase=((travel/28)%1+1)%1
        body=walking(phase,speed,tilt,sniff,angle,lag,(x-A.x)/scale,withSeed&&pick&&!finished)
      }
      renderMouse(exit,scale,body,sitting?18:shadowRadius(angle))
    }
    if(!withSeed)grain.remove()
    else if(!pick){
      const layer=inFront()?cover:bank
      if(grain.parentNode!==layer)layer.append(grain)
      grain.setAttribute('transform',`translate(${findX+20.65*scale} ${(route?.turn?.y??C.y)-scale}) scale(${scale}) rotate(68)`)
    }else if(!hidden&&!finished){
      grain.removeAttribute('transform')
      mouse.querySelector('[data-seed-at]').append(grain)
    }else grain.remove()
    place()
  }

  function shadowRadius(angle){return 23-10*Math.abs(Math.sin(angle))}
  function renderMouse(exit,scale,body,radius,clip=true){
    mouse.setAttribute('transform',translate(exit))
    mouse.innerHTML=`<g clip-path="${clip?'url(#'+(exit===A?'volePassage':'voleExit')+')':'none'}">
      <g transform="translate(${animatedPoint.x-exit.x} ${animatedPoint.y-exit.y}) scale(${scale})">
        <ellipse rx="${radius}" ry="${3+(23-radius)*.3}" fill="#371d13" opacity=".38"/>
        <g class="fur" fill="none" stroke="#50382d" stroke-width=".85">${body}</g>
      </g></g>`
  }
  function walking(phase,speed,tilt,sniff,angle,lag,x,carry=false){
    const sector=(Math.round(angle*4/Math.PI)%8+8)%8
    const mirror=sector>=3&&sector<=5?-1:1
    const rear=sector>4,straight=sector===2||sector===6
    const bob=speed*Math.sin(phase*Math.PI*2)
    const side=sector===0||sector===4
    const hip=side?-21:straight?0:-14
    const root=rear?-6:side?-7:-16
    const dx=-27*Math.cos(lag)*mirror
    const dy=-1-15*Math.sin(lag)+speed*Math.sin(phase*2*Math.PI-.8)
    const curl=straight?9:3
    const train=tail(`M${hip} ${root-bob} C${hip+dx*.4} ${root+6} ${hip+dx*.48+curl} ${dy-4} ${hip+dx*.64} ${dy-1} S${hip+dx*.9} ${dy+1} ${hip+dx} ${dy}`)
    const body=side?stride(phase,speed,bob,tilt,sniff,mirror,x,carry):
      foreshortened(phase,speed,bob,tilt,sniff,straight,rear,carry)
    return `<g data-heading="${sector*45}" transform="scale(${mirror} 1)">${rear?body+train:train+body}</g>`
  }

  // Vorder- und Hinterpfoten treten diagonal versetzt auf. In der Tiefe
  // verkürzt sich der Schritt, die abgehobene Pfote bleibt sichtbar.
  function foreshortened(phase,speed,bob,tilt,sniff,straight,rear,carry){
    const sign=rear?-1:1
    function paw(front,far){
      const p=(phase+(front===far?0:.5))%1
      const swing=Math.max(0,2*p-1)
      const step=speed*(p<.5?7-28*p:-7+14*swing)
      const x=straight?(far?-1:1)*(front?5:9):(front?9:-9)+sign*(far?5:-5)
      const y=(front===rear?-5:1)+(straight?0:far?-3:1)
      const dx=straight?0:step*.72
      const dy=sign*step*.47-speed*3*Math.sin(swing*Math.PI)
      const dark=straight?front===rear:far
      return `<g transform="translate(${x} ${y})">
        <path fill="${dark?'#8f705b':'#ad896c'}" d="M-3 ${front&&rear?-15:-10}Q-4 -5 ${dx-2} ${dy-1}h4Q4 -5 3 ${front&&rear?-15:-10}"/>
        <g transform="translate(${dx} ${dy}) rotate(${straight?0:-sign*37})">
          <path fill="${dark?'#c4987c':'#edc3a2'}" d="M-2 -2Q-3 1 0 1Q3 1 2 -2Z"/>
          <path class="detail" stroke-width=".45" d="M-.7 1v-1.4M.7 1v-1.4"/>
        </g></g>`
    }
    const head=rear?backHead(straight,carry):frontHead(straight,carry)
    const neck=`<g transform="translate(0 ${-bob*.6+sign*(tilt*.14-sniff*.5)})">${head}</g>`
    const torso=straight?`
      <path fill="#8b7461" d="M-12 -6C-16 -18 -8 -27 0 -27S16 -18 12 -6Q10 -2 0 -3Q-10 -2 -12 -6Z"/>
      <path fill="#a35735" stroke="none" d="M-11 -12Q-11 -26 0 -26.5Q11 -26 11 -12L7 -15L8 -10L3 -13L0 -9L-4 -13L-6 -10L-6 -15Z"/>
      <path class="detail" stroke="#d89861" d="M-6 -19l1 3M-2 -18l2 4M5 -20l-1 4"/>
      ${rear?'<path d="M-8 -12Q-11 -8 -8 -4M8 -12Q11 -8 8 -4M-2 -7l2 2 2 -2" stroke="#73513d"/>':
        '<path fill="#ded0b9" stroke="none" d="M-9 -13Q-9 -3 0 -3Q9 -3 9 -13Z"/>'}`:rear?`
      <path fill="#8b7461" d="M-18 -8C-20 -19 -4 -27 7 -26Q18 -24 14 -13Q8 -4 -6 -3Q-16 -2 -18 -8Z"/>
      <path fill="#a35735" stroke="none" d="M-17 -10Q-16 -20 5 -25L12 -20L6 -15L7 -18L-2 -11L-1 -14L-10 -9L-8 -12Z"/>
      <path class="detail" stroke="#d89861" d="M-10 -15l4 -3M-4 -16l4 -3M2 -18l3 -3"/>
      <path d="M-4 -13Q1 -7 -6 -3M-16 -8l2 2 2 -3" stroke="#73513d"/>`:`
      <path fill="#8b7461" d="M-19 -12C-21 -25 -6 -29 6 -21Q16 -15 12 -6Q5 0 -9 -6Q-18 -6 -19 -12Z"/>
      <path fill="#a35735" stroke="none" d="M-18 -14C-20 -23 -7 -29 6 -20L8 -12L0 -15L1 -12L-8 -16L-6 -13L-14 -16Z"/>
      <path fill="#ded0b9" stroke="none" d="M-10 -8L-5 -9L-7 -11L12 -9Q9 1 -10 -6Z"/>
      <path class="detail" stroke="#d89861" d="M-13 -20l4 -1M-7 -21l4 1M-3 -18l3 1"/>`
    return paw(rear,true)+paw(rear,false)+(straight?'':paw(!rear,true))+(rear?neck:'')+
      `<g transform="translate(0 ${-bob})">${torso}</g>`+
      (straight?paw(!rear,true):'')+paw(!rear,false)+(rear?'':neck)
  }

  function frontHead(straight,carry){
    const nose=straight?0:5
    return `<g transform="translate(${straight?0:10} -12)">
      ${straight?'':ear(5,-7)}
      <path fill="#946d55" d="M-11 1Q-11 -10 0 -10Q10 -10 11 1Q11 8 1 8Q-11 8 -11 1Z"/>
      <path fill="#a35735" stroke="none" d="M-10 -1Q-7 -10 0 -9.5Q8 -9 10 -1L6 -3L${nose} 1L-2 -3Z"/>
      <path fill="#e1d3bd" stroke="none" d="M-10 2Q-6 5 ${nose} 2Q9 4 10 2Q10 8 1 7.5Q-8 8 -10 2"/>
      ${ear(-7,-6)}${straight?ear(7,-6):''}
      ${eye(straight?-5:0,-1)}${eye(straight?5:8,-1,straight?1.65:1.25)}
      <path class="detail" stroke-width=".36" transform="translate(${nose} 0)" d="M-2 4Q-8 1 -13 2M-2 5Q-10 4 -14 6M-2 5L-11 9"/>
      ${muzzle(nose,4)}${carry?mouth(nose,7):''}</g>`
  }

  function backHead(straight,carry){
    const pinna='<path fill="#986144" d="M-3 1C-6 -6 4 -6 3 1L0 3Z"/><path stroke="#cd895e" d="M-2 -1Q-1 -4 1 -2"/>'
    return `<g transform="translate(${straight?0:11} -22)">
      ${carry?mouth(straight?0:11,1):''}
      <g transform="translate(7 -5)">${pinna}</g>
      <path fill="#a35735" d="M-10 4Q-12 -8 0 -8Q8 -8 ${straight?'10 0Q11 6 6 8':'13 -1Q14 4 6 7'}L-6 7Z"/>
      ${straight?'':`<path fill="#d9ceb7" stroke="none" d="M5 2L12 -1Q12 5 4 6Z"/>${eye(7,-3,1.4)}${muzzle(13,-1)}`}
      <g transform="translate(${straight?-7:-2} -5)">${pinna}</g>
      <path class="detail" stroke="#d89861" d="M-5 -3l2 2M1 -5l1 2"/></g>`
  }

  // Ein Schritt umfasst 28 Einheiten. Die Stützpfote bewegt sich um die
  // zurückgelegte Strecke zurück, die freie Pfote beschreibt einen Bogen.
  function stride(phase,speed,bob,tilt,sniff,mirror,x,carry){
    const back=[-21,-22,-23,-22,-21,-20,-20,-21][Math.floor(phase*8)]
    const arch=-21+(back+21)*speed
    function leg(front,far){
      const p=(phase+(front ? .5 : 0)+(far ? .5 : 0))%1
      const swing=Math.max(0,2*p-1)
      const hip=front?10:-14
      const foot=hip+(front?3:0)+speed*(p<.5?7-28*p:-7+14*swing)
      const lift=(far?-1.4:0)-speed*4*Math.sin(Math.PI*swing)
        +(x>12?mirror*.16*(foot-hip-(front?3:0)):0)
      const knee=(hip+foot)/2+(front?-2:4)
      return `<g fill="${far?'#a17c66':front?'#b18e72':'#91725b'}">
        <path d="M${hip-3} ${-9-bob} Q${knee-4} -6 ${foot-2} ${lift-1}
          L${foot+2} ${lift-1} Q${knee+4} -6 ${hip+3} ${-9-bob}"/>
        <path fill="${far?'#c4987c':'#edc3a2'}" d="M${foot-2} ${lift-2}q5-1 6 2h-6Z"/>
      </g>`
    }
    const head=`<g transform="translate(0 ${-bob*.6}) rotate(${tilt} 7 -12)">
        <path fill="#946d55" d="M5-18Q17-23 24-12Q28-6 18-5Q10-3 6-7"/>
        <path fill="#a35735" stroke="none" d="M4-17Q15-23 23-13L17-14L13-10L13-12L6-10Z"/>
        <path fill="#e1d3bd" stroke="none" d="M7-8L14-9L13-10L21-11L24-9Q23-6 17-5.5Q10-4 7-8"/>
        <g transform="rotate(${sniff*15} 9 -15)">${ear(9,-17)}</g>
        ${eye(18,-12)}${muzzle(24,-8.4-sniff*.6)}
        ${carry?mouth(23,-5):''}
      </g>`
    return `${leg(true,true)}${leg(false,true)}
      <g>
      <path fill="#8b7461" d="M-23 -6 Q-26 ${arch} -7 ${arch} Q12 ${arch} 16 -11
        L12 -5 Q2 -2 -12 -4 Q-21 -2-23 -6Z"/>
      <path fill="#a35735" stroke="none" d="M-23 -9 Q-23 ${arch+.5} -7 ${arch+.5}
        Q10 ${arch+.5} 14 -12 L4 -10 L5 -12 L-5 -10 L-3 -12 L-14 -11 L-12 -13Z"/>
      <path fill="#d9ceb7" stroke="none" d="M-14 -6L-6 -7L-8 -8L2 -6L0 -8L13 -8L11 -5Q2 -3 -14 -5Z"/>
      <path class="detail" stroke="#d89861" d="M-16 -16l4 -2M-8 -17l4 -1M0 -15l3 -1"/>
      </g>${leg(false,false)}${leg(true,false)}${head}`
  }

  function tail(d){
    return `<path d="${d}" stroke-width="2.5"/><path d="${d}" stroke="#bd896c" stroke-width="1.25"/>`
  }
  function eye(x,y,r=1.65){
    return `<g transform="translate(${x} ${y})" stroke="none">
      <circle cy="0.2" r="${r+.45}" fill="#cc9d73"/>
      <circle r="${r}" fill="#241915"/><circle cx=".35" cy="-.53" r=".48" fill="#fff6de"/>
    </g>`
  }
  function ear(x,y){
    return `<g transform="translate(${x} ${y})">
      <path fill="#916147" d="M3 2C5-3 0-6-3-3Q-5 0-1 3"/>
      <path fill="#d79a83" stroke-width=".53" d="M2 1Q2-3-1-2Q-3-1 0 2"/>
      <path d="M-2 3L0 1.5M.5 3L2 2" stroke="#c78a63" stroke-width=".7"/>
    </g>`
  }
  function muzzle(x,y){
    return `<g transform="translate(${x} ${y})">
      <path fill="#bc7869" stroke-width=".65" d="M-1.6-.6Q-.4-1.7 1-.8Q1.6 0 .1 1.1Q-1 .9-1.6-.6Z"/>
      <path d="M0 1Q-.5 2-2 2" stroke-width=".5"/>
      <path class="detail" stroke-width=".36" stroke="#51362a" d="M-4 0Q2-3 7-2M-4 .5Q3-1 8 1M-4 1Q2 1 6 4"/>
    </g>`
  }
  function run(){
    const angle=sampleAngle*Math.PI/180
    return walking(.1,.65,0,0,angle,angle,0)
  }
  function peek(){
    return `
      <path fill="#cd9c80" d="M11-6L12-2Q16-1 18-2Q18-4 15-4L16-7"/>
      <path fill="#926d57" d="M-25-4Q-23-20-5-20L9-20Q17-21 23-13Q27-8 22-6
        Q17-3 12-4L3-3L-13-2Z"/>
      <path fill="#aa5a36" stroke="none" d="M-22-11Q-18-21 6-19Q15-22 22-13L16-14
        L12-10L11-12L6-10L6-12L-2-9L-1-11L-8-8Z"/>
      <path fill="#e1d3bd" stroke="none" d="M-5-5L4-7L3-9L10-7L14-9L13-10L21-11
        L24-9Q22-5 16-4.6Q11-5 5-3.8Z"/>
      <path fill="#a58469" d="M-2-9Q1-3 6-1L9-3Q6-5 5-8"/>
      <path fill="#ecc2a1" d="M5-2Q8-5 12-2Q14-1 13 0H7Z"/>
      ${ear(6,-17)}${eye(16,-13.2,1.8)}${muzzle(23.6,-9.4)}
      <path class="detail" stroke="#df9a60" d="M-5-16L-.5-17M11-17L14-17M-2-13L1-14"/>
      <path class="detail" stroke-width=".5" d="M9-1.6L10 0M11-1.7L12 0M3-12L0-11M14-10L12-9"/>`
  }
  function kernel(){
    return `<path fill="#efbd56" d="M0-4Q6 0 0 4Q-5-1 0-4Z"/>
      <path d="M0-2L-.6 2" stroke="#995623" stroke-width=".65"/>`
  }
  function mouth(x,y){
    return `<g data-seed-at="mouth" transform="translate(${x} ${y}) rotate(-38)"/>`
  }
  function eat(motion){
    const {bite=0,raise=0,grip=0,turn=0,remaining=1}=motion??{}
    return `
      ${tail('M-14-6Q-19-1-29-2Q-35-3-39-6')}
      <path fill="#deb294" d="M5-6L12-4Q16-2 14-1L5-1Z"/>
      <path fill="#8b7461" d="M-16-4C-22-10-19-23-10-28Q1-35 11-24L13-16Q14-7 7-3Q-3 1-16-4Z"/>
      <path fill="#a35735" stroke="none" d="M-18-10Q-20-23-9-28L0-30L3-16L-4-15L-3-17L-11-13L-9-16Z"/>
      <path fill="#dbd0bd" stroke="none" d="M-4-13L1-17L10-18Q15-9 7-4Q4-2-3-2Z"/>
      <path fill="#917560" d="M-16-10Q-11-17-5-11Q-1-6-8-3L-14-3"/>
      <path fill="#edc3a2" d="M-10-3Q-6-4-2-3Q3-2 2 0L-7-.2Z"/>
      <g transform="translate(${raise*8} ${raise*6+bite}) rotate(${bite*2} 0 -22)">
      ${ear(13,-31)}
      <path fill="#99735a" d="M-6-20Q-7-30 3-32Q13-34 17-25Q21-16 13-14Q8-12 2-15L-2-17"/>
      <path fill="#ac5a34" stroke="none" d="M-5-23Q-1-33 8-31.6Q15-30 16-25L12-26L13-21
        L9-22L8-25L5-24L3-26L-1-23Z"/>
      <path fill="#e0d0bc" stroke="none" d="M-2-19L2-18L1-20L6-18L10-20Q16-21 18-20
        Q17-14 11-14Q5-13 0-17Z"/>
      ${ear(-4,-28)}${eye(6.5,-23.3,1.8)}${eye(16,-24,1.24)}
      <path d="M13-16Q15-15 14-13M9-16L11-14" stroke-width=".6"/>
      <path fill="#bf7d73" d="M10-18Q12-20 14.5-18Q14-16 12-16Z"/>
      <path class="detail" stroke-width=".38" d="M8-18Q1-20-4-18M9-17Q1-18-3-15M14-18Q20-21 25-20M15-17L24-16M15-16L21-13"/>
      <path class="detail" stroke="#d6935c" d="M2-28L4-29M7-30L10-29"/>
      </g>
      <g transform="translate(${raise*9} ${raise*5+grip}) rotate(${grip*3} 11 -11)">
      <path fill="#926d56" d="M12-6Q18-7 17-13L13-13M-3-14Q-2-9 6-8L7-11L2-14"/>
      <path fill="#eabe9c" d="M16-9Q19-12 16-15Q14-16 12-13L13-10Z"/>
      <g data-seed-at="paws" transform="translate(11.5 -11) rotate(${turn}) scale(${remaining})">${motion?'':kernel()}</g>
      <path fill="#f0c5a3" d="M4-11Q5-14 9-14Q12-14 11-12L9-9Q6-8 4-11Z"/>
      <path stroke-width=".55" d="M7-12L10.5-13M8-11L10-11M15-13L16-12M15-12L16-11"/>
      </g>
      <path stroke-width=".55" d="M-2-2L0 0M-4-1.6L-3 0"/>
      <path class="detail" stroke="#d6935c" d="M-15-17L-13-20M-12-21L-10-23"/>
      <path class="detail" stroke="#684831" stroke-width=".6" d="M-12-10L-10-11M0-21L2-22M-10-17L-8-19"/>`
  }
}
