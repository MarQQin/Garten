// Feldhase (Lepus europaeus) von der Seite. Masse in Hundertsteln der Körperlänge,
// Kopf nach rechts, Boden bei y=0, oben negativ.
const hareBones={femur:20,shin:25,upper:16,lower:19}
const hareColor={line:'#4b3323',coat:'#b98a55',far:'#8d6440',back:'#8a6039',flank:'#cf9a5e',pale:'#f4e8d2',ear:'#d9b79a',tip:'#2b2220'}

// Gelenke der Haltungen. Winkel in Grad: nose senkt den Kopf, ears zeigt von
// der Kopfachse aus nach oben und hinten, tail von der Kruppe aus nach hinten.
const harePoses={
  sit:{hip:[-20,-21],shoulder:[12,-35],arch:7,head:[25,-55],nose:6,ears:[110,93],tail:12,
    hind:[[-22,-2.5,0],[-17,-3.5,0]],fore:[[18,-2.8,0],[23,-3.8,0]]},
  crouch:{hip:[-19,-15],shoulder:[17,-14.5],arch:6,head:[35,-20],nose:4,ears:[172,166],tail:4,
    hind:[[-22,-2.5,0],[-17,-3.5,0]],fore:[[18,-2.8,0],[23,-3.8,0]]},
  alert:{hip:[-14,-24],shoulder:[-5,-59],arch:4,head:[4,-81],nose:-2,ears:[97,80],tail:20,
    hind:[[-22,-2.5,0],[-17,-3.5,0]],fore:[[7,-46,60],[10,-49,55]]},
  feed:{hip:[-20,-22],shoulder:[14,-24],arch:9,head:[31,-15],nose:44,ears:[140,122],tail:10,
    hind:[[-22,-2.5,0],[-17,-3.5,0]],fore:[[18,-2.8,0],[23,-3.8,0]]},
  stretch:{hip:[-25,-24],shoulder:[22,-29],arch:-1,head:[44,-41],nose:4,ears:[158,146],tail:30,lift:17,
    hind:[[-60,-13,158],[-55,-18,162]],fore:[[50,-14,-6],[53,-20,-10]]},
  gather:{hip:[-17,-30],shoulder:[17,-27],arch:13,head:[36,-41],nose:12,ears:[140,126],tail:34,lift:9,
    hind:[[13,-9,-10],[19,-12,-14]],fore:[[-6,-4,150],[0,-7,145]]}
}

// Umriss einer Kette von Punkten mit wechselnder Dicke und runden Enden.
function hareTaper(points,radii){
  const spine=[]
  for(let i=0;i<points.length-1;i++)for(let k=i?1:0;k<=8;k++){
    const u=k/8,get=j=>points[Math.max(0,Math.min(points.length-1,j))]
    const [a,b,c,d]=[get(i-1),get(i),get(i+1),get(i+2)]
    const mix=q=>b[q]+.5*u*(c[q]-a[q]+u*(2*a[q]-5*b[q]+4*c[q]-d[q]+u*(3*(b[q]-c[q])+d[q]-a[q])))
    const ease=u*u*(3-2*u)
    spine.push([mix(0),mix(1),radii[i]+ease*(radii[i+1]-radii[i])])
  }
  const last=spine.length-1
  const normal=i=>{
    const a=spine[Math.max(0,i-1)],b=spine[Math.min(last,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1
    return [(a[1]-b[1])/l,(b[0]-a[0])/l]
  }
  const side=sign=>spine.map(([x,y,r],i)=>{const [nx,ny]=normal(i);return `${(x+sign*nx*r).toFixed(1)} ${(y+sign*ny*r).toFixed(1)}`})
  const end=spine[last][2].toFixed(1),start=spine[0][2].toFixed(1)
  return `M${side(-1).join('L')}A${end} ${end} 0 0 1 ${side(1).reverse().join('L')}A${start} ${start} 0 0 1 ${side(-1)[0]}Z`
}

// Zwei Knochen fester Länge zwischen a und b. bend wählt die Seite des Gelenks.
function hareJoint(a,b,first,second,bend){
  const dx=b[0]-a[0],dy=b[1]-a[1],d=Math.max(1,Math.hypot(dx,dy))
  const reach=Math.min(first+second-.1,Math.max(Math.abs(first-second)+.1,d))
  const along=(first*first-second*second+reach*reach)/(2*reach),out=Math.sqrt(Math.max(0,first*first-along*along))
  return [a[0]+(dx*along-bend*dy*out)/d,a[1]+(dy*along+bend*dx*out)/d]
}

function drawHare(pose){
  const {hip,shoulder,arch,head,nose,ears,tail,hind,fore}=pose,c=hareColor
  const paint=(paths,width=1.8)=>`<g stroke="${c.line}" stroke-width="${width*2}">${paths.map(([d])=>`<path d="${d}"/>`).join('')}</g>`+
    paths.map(([d,fill])=>`<path d="${d}" fill="${fill}"/>`).join('')
  const turn=(p,angle,[x,y])=>{
    const a=angle*Math.PI/180
    return [p[0]+x*Math.cos(a)-y*Math.sin(a),p[1]+x*Math.sin(a)+y*Math.cos(a)]
  }
  // Ferse und Pfote stehen als Punkt mit Fusswinkel, 0 liegt flach auf dem Boden.
  const hindLeg=([x,y,angle],near)=>{
    const from=[hip[0]+(near?0:3),hip[1]],knee=hareJoint(from,[x,y],hareBones.femur,hareBones.shin,-1)
    const foot=turn([x,y],angle,[21,0])
    const coat=near?c.coat:c.far
    return {knee,paths:[[hareTaper([from,knee],[near?13:11,8]),coat],[hareTaper([knee,[x,y]],[7.5,3.2]),coat],
      [hareTaper([[x,y],turn([x,y],angle,[10,-.6]),foot],[3.2,3.2,2.5]),coat]]}
  }
  const foreLeg=([x,y,angle],near)=>{
    const from=[shoulder[0]+(near?0:3),shoulder[1]+4],elbow=hareJoint(from,[x,y],hareBones.upper,hareBones.lower,1)
    // Geduckt liegt der Ellbogen seitlich am Körper, nicht unter dem Boden.
    elbow[1]=Math.min(elbow[1],-5.5)
    const coat=near?c.coat:c.far
    return [[hareTaper([from,elbow],[near?8:7,5]),coat],[hareTaper([elbow,[x,y]],[4.6,2.7]),coat],
      [hareTaper([[x,y],turn([x,y],angle,[7,.3])],[2.9,2.4]),coat]]
  }
  const middle=[(hip[0]+shoulder[0])/2,(hip[1]+shoulder[1])/2]
  const length=Math.hypot(shoulder[0]-hip[0],shoulder[1]-hip[1]),ux=(shoulder[0]-hip[0])/length,uy=(shoulder[1]-hip[1])/length
  const up=[uy,-ux],bow=[middle[0]+up[0]*arch*.6,middle[1]+up[1]*arch*.6]
  const shift=(p,k)=>[p[0]+up[0]*k,p[1]+up[1]*k]
  const nape=turn(head,nose,[-5,1])
  const torso=hareTaper([hip,bow,shoulder],[15,14,12])
  const neck=hareTaper([shoulder,[(shoulder[0]+nape[0])/2-1,(shoulder[1]+nape[1])/2],nape],[11,8.5,7])
  // Die Blume ist oben schwarz und unten weiss.
  const base=[hip[0]-ux*12-up[0]*-2,hip[1]-uy*12-up[1]*-2]
  const back=Math.atan2(-uy,-ux)*180/Math.PI
  const tailEnd=turn(base,back+tail,[11,0]),tailLow=turn(base,back+tail,[5.5,-3])
  const h=hindLeg(hind[0],true),far=hindLeg(hind[1],false)
  const ear=(angle,near)=>{
    const root=turn(head,nose,near?[-4,-6]:[-1.5,-6.5])
    return `<g data-part="ear" transform="translate(${root.map(v=>v.toFixed(1)).join(' ')}) rotate(${(nose-angle).toFixed(1)})">
      <path d="M-1-2.6C6-6.2 19-5.6 28 0C19 4.8 7 5.2-1 2.8Z" fill="${near?c.coat:c.far}" stroke="${c.line}" stroke-width="1.8"/>
      ${near?`<path d="M3-.6C9-3 17-2.8 23-.2C17 2.8 9 3 3 1.4Z" fill="${c.ear}"/>`:''}
      <path d="M21-3.3C24-2.4 26.5-1.2 28 0C26.5 1.2 24 2.3 21.5 3.2Q23 0 21-3.3Z" fill="${c.tip}" stroke="${c.tip}" stroke-width="1.2"/></g>`
  }
  const grizzle=(points,spread)=>points.map(([x,y],i)=>`M${(x+Math.sin(i*5)*spread).toFixed(1)} ${(y+Math.cos(i*3)*spread*.5).toFixed(1)}l-3.5 ${(1+Math.sin(i)).toFixed(1)}`).join('')
  const along=(k,off)=>{
    const u=k<.5?k*2:(k-.5)*2,[a,b]=k<.5?[hip,bow]:[bow,shoulder]
    return shift([a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u],off)
  }
  const flecks=[0,.12,.24,.36,.48,.6,.72,.84,.96]
  return `<g data-part="far">${paint([...far.paths,...foreLeg(fore[1],false)],1.5)}${ear(ears[1],false)}</g>
    <g data-part="tail">${paint([[hareTaper([base,tailLow,tailEnd],[4,4.5,2]),c.pale]],1.5)}<path d="${hareTaper([shift(base,2.2),shift(tailLow,1.7),tailEnd],[2,2.4,1.1])}" fill="${c.tip}"/></g>
    <g data-part="body">${paint([[torso,c.coat],[neck,c.coat]])}
      <path d="${hareTaper([shift(hip,8),shift(bow,7.5),shift(shoulder,6)],[5,5.5,4])}" fill="${c.back}" opacity=".6"/>
      <path d="${hareTaper([shift(hip,-6),shift(middle,-5.5+arch*.2),shift(shoulder,-3)],[5,5.5,6])}" fill="${c.flank}"/>
      <path d="${hareTaper([shift(hip,-11),shift(middle,-10.5+arch*.4),shift(shoulder,-9)],[2.5,3,2.2])}" fill="${c.pale}"/>
      <path class="detail" d="${grizzle(flecks.map(k=>along(k,9)),1.5)}${grizzle(flecks.map(k=>along(k,5)),2.5)}" stroke="#5d3f28" stroke-width="1" opacity=".7"/>
      <path class="detail" d="${grizzle(flecks.map(k=>along(k,7)),2.5)}" stroke="#ecc88f" stroke-width=".9" opacity=".8"/></g>
    <g data-part="fore">${paint(foreLeg(fore[0],true),1.4)}<circle cx="${shoulder[0]}" cy="${shoulder[1]+3}" r="9" fill="${c.coat}"/></g>
    <g data-part="hind">${paint(h.paths,1.4)}<circle cx="${hip[0]}" cy="${hip[1]}" r="14.2" fill="${c.coat}"/>
      <path d="${hareTaper([hip,h.knee],[9,4])}" fill="${c.flank}" opacity=".55"/>
      <path class="detail" d="${grizzle([[hip[0]-4,hip[1]-6],[hip[0]+3,hip[1]-7],[hip[0]-6,hip[1]],[hip[0]+1,hip[1]-1],[hip[0]+7,hip[1]-3]],2)}" stroke="#5d3f28" stroke-width="1" opacity=".6"/></g>
    ${ear(ears[0],true)}
    <g data-part="head" transform="translate(${head[0]} ${head[1]}) rotate(${nose})">
      <path d="M-9-3C-8-8.5-1-9.5 4-7.5C9.5-5.6 14.5-2.8 15.5.4C15.9 3.6 13 5.4 8.5 6C2 8-5 8-8.5 5C-10.5 3-10-1-9-3Z" fill="${c.coat}" stroke="${c.line}" stroke-width="1.8"/>
      <path d="M-8 4C-3 8 4 7 8.5 5C12.5 4.7 14.9 3.2 14.7 1.4Q9 3.4 3 3.2Q-3 3-8 4Z" fill="${c.pale}"/>
      <path d="M-6-5.5Q-1-8 4-6Q8-4.5 10-2.5Q3-4.5-6-3Z" fill="${c.back}" opacity=".6"/>
      <ellipse cx="1.5" cy="-2.2" rx="3.7" ry="3.4" fill="#ecd3a6"/><circle cx="1.7" cy="-2.2" r="2.7" fill="#d08a24" stroke="#33231a" stroke-width=".9"/>
      <circle cx="2" cy="-2.2" r="1.45" fill="#1d1613"/><circle cx="2.7" cy="-3" r=".6" fill="#fff"/>
      <path d="M13.4-1.3Q15.8-1 15.6.8Q14.5 1.6 13.2.6Z" fill="#6d4238"/><path d="M14.3 1.2Q13.5 3 11 3.3" stroke="${c.line}" stroke-width=".9"/>
      <path class="detail" d="M11.5 2.2l9-1.8M11.5 2.8l9 1M11 3.3l7.5 3.4M11 1.8l8-4" stroke="#fff4e0" stroke-width=".5"/></g>`
}

// Futterbüschel in beiden Wiesenecken. Sie gehören fest zur Landschaft.
function hareTufts(){
  return [[17,9,'#6f9147'],[58,10,'#86a451'],[88,11,'#7d9c4b']].flatMap(([edge,h,fill])=>[edge,1200-edge].map(cx=>{
    const cy=208
    return `<path d="M${cx-5} ${cy}Q${cx-6} ${cy-h*.5} ${cx-9} ${cy-h*.7}Q${cx-3} ${cy-h*.5} ${cx-2} ${cy-h*.25}Q${cx-1} ${cy-h*.7} ${cx+1} ${cy-h}Q${cx+2} ${cy-h*.5} ${cx+3} ${cy-h*.25}Q${cx+5} ${cy-h*.6} ${cx+9} ${cy-h*.75}Q${cx+5} ${cy-h*.3} ${cx+5} ${cy}Z" fill="${fill}"/>`
  })).join('')
}

function createHare(){
  const query=new URLSearchParams(location.search)
  const dev=buildInfo?.channel==='dev'&&instanceId==='dev'
  // Die Mausvorschau zeigt nur die Maus.
  if(dev&&query.get('maus')==='1')return
  // Die Ebene liegt hinter Beet und Randgras.
  $('hareGround').innerHTML='<g id="hareStage"></g><g id="hareGrass">'+hareTufts()+'</g>'
  const stage=$('hareStage')
  let dusk=false,scene=null,elapsed=0,view=null,wish=null,wary=0,fled=false,homing=false,called=false,held=false,rate=1,outline=false

  // Zustand im Bild: x, dir, face (Breite mit Blickrichtung) und Haltung. null blendet aus.
  function paint(next,size=64){
    view=next
    if(!view){stage.innerHTML='';return}
    if(!$('hare')){
      stage.innerHTML='<ellipse id="hareShadow" fill="#26331b"/><g id="hare" fill="none" stroke-linecap="round" stroke-linejoin="round"></g>'
      zoomed()
    }
    const s=size/100,{x,face,pose}=view,y=harePath(x),lift=view.lift??0
    // Der Weg führt schräg in die Tiefe. Der Hase bleibt dabei aufrecht.
    const lean=Math.atan((harePath(x+12)-harePath(x-12))/24)*180/Math.PI
    $('hare').setAttribute('transform',`translate(${x.toFixed(2)} ${y.toFixed(2)}) skewY(${lean.toFixed(2)}) scale(${(s*face).toFixed(4)} ${s}) translate(0 ${(-lift).toFixed(2)})`)
    $('hare').innerHTML=drawHare(pose)
    $('hare').classList.toggle('silhouette',outline)
    const high=lift+Math.max(0,-pose.hip[1]-24)
    for(const [name,value] of Object.entries({cx:x,cy:y,rx:(34+high*.6)*s*Math.max(.6,Math.abs(face)),ry:6*s,opacity:lift||view.air?.24:.34})){
      $('hareShadow').setAttribute(name,value.toFixed(2))
    }
  }
  const zoomed=()=>$('hare')?.classList.toggle('close',typeof camera==='object'&&camera.z>=2)

  const visits=createVisits({
    // Die eingestellte Himmelszeit zählt, nicht die Uhrzeit des Geräts.
    visible:()=>!held&&dusk&&camera.y<260,
    delay:(first,random)=>{
      if(first)return 8000+random()*8000
      return (fled?70000:40000)+random()*70000
    },
    begin(random){
      scene=hareScene(planHare(harePoses,64,random))
      elapsed=wary=0
      wish=null
      fled=homing=false
      return true
    },
    frame(ms){
      elapsed+=ms*rate
      wary=Math.max(0,wary-ms*rate)
      if(wish&&elapsed>=wish.at){
        // Sätze und Drehungen beendet er zuerst, damit keine Pfote springt.
        const {at,plan}=wish
        follow(plan(hareFrame(scene,at-.01)),elapsed-at)
      }
      if(elapsed>=scene.duration){end();return false}
      paint(hareFrame(scene,elapsed))
      return true
    }
  })
  function end(){
    scene=wish=null
    called=false
    paint(null)
  }
  const part=()=>scene?.parts.find(p=>elapsed<p.end)??scene?.parts.at(-1)
  const leaving=()=>['leave','flee'].includes(part()?.kind)
  function follow(parts,at=0){
    scene=hareScene(parts)
    elapsed=at
    wish=null
  }
  // Im Stand sofort, sonst nach dem laufenden Satz.
  function react(plan){
    const now=part()
    if(now.kind==='stay')follow(plan(view))
    else wish={at:now.end,plan}
  }
  // Nur abgeschlossene Handlungen in Gartenkoordinaten.
  function notice(point,kind){
    if(!view||held||!scene||leaving()||fled)return
    const [far,near]={water:[300,120],cut:[260,110],dig:[340,140]}[kind]
    const distance=Math.hypot(point.x-view.x,point.y-harePath(view.x)+18)
    if(distance>far)return
    const random=visits.random
    if(distance<near||wary>0){
      fled=true
      react(from=>planHareFlight(harePoses,64,from,point,random))
    }else {
      // Eine zweite Störung in dieser Zeit vertreibt ihn.
      wary=12000
      react(from=>planHareDuck(harePoses,64,from,random))
    }
  }
  function reset(){
    visits.stop(true)
    if(!held)end()
  }
  window.addEventListener('garden-light',({detail:{alt}})=>{
    dusk=alt<4
    // Wird es hell, beendet er den Besuch ruhig.
    if(alt>6&&scene&&!held&&!called&&!leaving()&&!fled&&!homing){
      homing=true
      react(from=>{
        const trip=hareTrip(harePoses,64,from)
        trip.sit(320,300)
        hareLeave(trip,visits.random,false)
        return trip.parts
      })
    }
  })
  window.addEventListener('garden-camera',zoomed)
  if(dev&&query.get('tier')==='hase')harePanel({paint,
    hold(on){held=on;visits.stop();end()},
    next(){visits.stop();end();called=true;visits.start()},
    scare(){if(view)notice({x:view.x+(view.x<600?200:-200),y:harePath(view.x)},'water')},
    tempo(value){rate=value},
    shade(on){outline=on;if(view)paint(view)},
    report:()=>scene&&view?view.action:'Ausser Sicht'})
  return {redraw(){},notice,reset}
}

// Lokale Vorschau unter ?tier=hase.
function harePanel({paint,hold,next,scare,tempo,shade,report}){
  const state={pose:'auto',rate:1,face:1,size:64,place:'left'}
  const scenes=hareScenes(harePoses)
  const panel=animalPanel('harePreview','Feldhase',button=>`
    <div>${button('pose',[['auto','Freie Besuche'],['graze','Hoppeln und Fressen'],['alert','Aufrichten'],['turn','Umdrehen'],['flee','Ducken und Flucht'],['travel','Hoppeln'],['run','Sprunglauf']])}</div>
    <div><button id="hareCall">Nächster</button><button id="hareScare">Stören</button><span id="hareAction"></span></div>
    <div><button id="harePlay">Abspielen</button><label><input type="checkbox" id="hareLoop" checked> Schleife</label></div>
    <div>Tempo ${button('rate',[[1,'1×'],[.5,'½×'],[.25,'¼×'],[.1,'⅒×']])}</div>
    <div><button id="harePrev" aria-label="Ein Bild zurück">−</button>
      <input type="range" id="hareTime" min="0" step="1" value="0" aria-label="Zeit der Szene in Millisekunden">
      <button id="hareNext" aria-label="Ein Bild weiter">+</button><span id="hareClock"></span></div>
    <div><button id="hareWide">Übersicht</button><button id="hareNear">Nahansicht</button><label><input type="checkbox" id="hareOutline"> Silhouette</label></div>
    <details><summary>Standbilder und Aussehen</summary>
    <div>${button('pose',[['still-sit','Sitzen'],['still-crouch','Geduckt'],['still-alert','Aufgerichtet'],['still-feed','Fressen']])}</div>
    <div>Sprung ${button('pose',[['still-stretch','Gestreckt'],['still-gather','Gesammelt']])}</div>
    <div>Blick ${button('face',[[-1,'←','Blick nach links'],[1,'→','Blick nach rechts']])} Ecke ${button('place',[['left','Links'],['right','Rechts']])}</div>
    <div>Körperlänge ${button('size',[[48,'48'],[56,'56'],[64,'64']])}</div></details>`)
  // Die rechte Wiesenecke bleibt neben der Tafel sichtbar.
  panel.style.top='36vh'
  let scene=null
  const player=animalPlayer('hare',{duration:()=>scene?.duration??0,rate:()=>state.rate,draw:()=>draw()})
  const auto=()=>state.pose==='auto'
  const wide=()=>['auto','flee','travel','run'].includes(state.pose)
  // Beim Grasen hoppelt er zum Beet hin und beginnt deshalb weiter aussen.
  const start=()=>{
    const edge=state.pose==='graze'?24:44
    return (wide()?state.face>0:state.place==='left')?edge:1200-edge
  }
  function draw(){
    if(auto())return
    const still=harePoses[state.pose.replace('still-','')]
    const now=scene?hareFrame(scene,player.time):{x:0,pose:still,lift:still.lift??0,action:''}
    paint({...now,x:start()+now.x*state.size/100*state.face,face:state.face*(now.face??now.turn??1)},state.size)
    $('hareAction').textContent=now.action
  }
  function choose(){
    for(const button of panel.querySelectorAll('[data-key]')){
      button.setAttribute('aria-pressed',String(state[button.dataset.key])===button.value)
    }
    scene=scenes[state.pose]?.()??null
    $('hareCall').disabled=$('hareScare').disabled=!auto()
    player.load()
  }
  for(const button of panel.querySelectorAll('[data-key]'))button.onclick=()=>{
    const {key}=button.dataset,before=auto()
    state[key]=['pose','place'].includes(key)?button.value:Number(button.value)
    if(key==='pose')player.time=0
    if(key!=='pose'&&key!=='rate'&&auto())state.pose='still-sit'
    if(before!==auto())hold(!auto())
    tempo(state.rate)
    choose()
  }
  $('hareCall').onclick=next
  $('hareScare').onclick=scare
  $('hareOutline').onchange=e=>shade(e.target.checked)
  $('hareWide').onclick=()=>moveCamera({x:0,y:0},{x:0,y:0},1)
  $('hareNear').onclick=()=>{
    // Bei freien Besuchen folgt die Nahansicht der Ecke, in der er gerade ist.
    const x=auto()?($('hare')?.transform.baseVal.getItem(0).matrix.e??0)<600?60:1140:start()
    if(auto())moveCamera({x,y:harePath(x)-22},{x:460,y:400},4)
    else if(wide())moveCamera({x:state.face>0?230:970,y:175},{x:460,y:400},2.6)
    else moveCamera({x:x+(state.pose==='graze'?22*state.face:0),y:harePath(x)-22},{x:460,y:400},5)
  }
  setInterval(()=>{if(auto())$('hareAction').textContent=report()},200)
  choose()
}
