// Hauhechel-Bläuling (Polyommatus icarus). Masse in Hundertsteln der Spannweite.
// Körperachsen: a nach vorn, b zur Seite, c nach oben. Die Szene zeigt sie
// wie das Beet schräg von oben, Tiefe .77 und Höhe .64.
const blueForewing='M3 2C10 11 22 30 28 43C30 48 28 49.5 24 48.500C15 47 7 43 0 38C-3 28-3 14-3 2Z'
const blueForeMargin='M28 43C30 48 28 49.5 24 48.500C15 47 7 43 0 38'
const blueHindwing='M2 2C5 14 6 26 3 34C0 41-9 41-16 37C-25 32-31 23-32 13C-32 7-22 3-8 1Z'
const blueHindMargin='M3 34C0 41-9 41-16 37C-25 32-31 23-32 13'

function blueWingArt(sex,face,hind){
  const shape=hind?blueHindwing:blueForewing,margin=hind?blueHindMargin:blueForeMargin
  const male=sex==='male',upper=face==='up'
  // Punkte am Aussenrand. Weiter innen liegen Randmonde und Fleckenreihe.
  const rim=hind?[[1,36],[-7,38],[-15,35],[-22,30],[-27,23],[-31,15]]:[[25,45],[19,45],[13,43],[7,40],[1,36]]
  const at=([a,b],k)=>[a*k,2+(b-2)*k]
  const dot=([a,b],r,fill)=>`<circle cx="${a.toFixed(1)}" cy="${b.toFixed(1)}" r="${r}" fill="${fill}"/>`
  let art=`<path d="${margin}" stroke="#4b4350" stroke-width="4.4"/>
    <path d="${shape}" fill="${upper?male?'#2b2948':'#3b2a25':male?'#8f8375':'#7f6750'}" stroke="#4b4350" stroke-width="1.3"/>
    <path d="${margin}" stroke="#fffdf3" stroke-width="2.7"/>
    <path d="${shape}" transform="translate(0 .1) scale(.945)" fill="url(#blue-${sex}-${face})"/>`
  if(upper){
    const veins=rim.map(p=>{const [a,b]=at(p,.93);return `M0 6Q${(a*.4).toFixed(1)} ${(b*.62).toFixed(1)} ${a.toFixed(1)} ${b.toFixed(1)}`}).join('')
    art+=`<path class="detail" d="${veins}" stroke="${male?'#3c44a8':'#33241f'}" stroke-width=".7" opacity=".55"/>`
    if(male)art+=`<path class="detail" d="M-1 4l5 7M-2 4l1 9M-3 4l-4 7M0 3l8 5M-4 3l-8 4" stroke="#dfe6ff" stroke-width="1" opacity=".75"/>`
    else for(const p of rim)art+=dot(at(p,.86),2.5,'#ef9136')+dot(at(p,.92),1.3,'#2a1c1c')
  }else{
    // Schwarze Punkte in weissen Höfen, am Hinterflügel kräftige orange Monde.
    const eye=(p,r=1.5)=>dot(p,r+1.2,'#fff8e8')+dot(p,r,'#231d20')
    rim.forEach((p,i)=>{
      art+=dot(at(p,.85),hind?2.7:1.8,'#fff3dc')+dot(at(p,.87),hind?2.3:1.5,'#ef8b30')+dot(at(p,.92),1.1,'#2a2224')
      art+=eye(at(p,hind?.63+.04*(i%2):.69+.03*(i%2)),hind?1.4:1.6)
    })
    if(hind)art+=eye([-1,11],1.1)+eye([-7,9],1.1)+eye([1,18],1.2)+`<path d="M-9 17l-3 4" stroke="#fff8e8" stroke-width="3.2"/><path d="M-9.5 18l-1.5 2" stroke="#231d20" stroke-width="1"/>`
    // Der Punkt in der Zelle des Vorderflügels unterscheidet ihn vom Sonnenröschen-Bläuling.
    else art+=eye([5,13],1.2)+`<path d="M11 22l-5 2" stroke="#fff8e8" stroke-width="4"/><path d="M10.5 22.200l-4 1.6" stroke="#231d20" stroke-width="1.7"/>`
  }
  return `<g data-wing="${hind?'hind':'fore'}">${art}<path class="shade" d="${shape}"/></g>`
}

function createBlueFigure(sex='male'){
  const root=document.createElementNS('http://www.w3.org/2000/svg','g')
  root.id='blue'
  root.setAttribute('fill','none')
  root.setAttribute('stroke-linecap','round')
  root.setAttribute('stroke-linejoin','round')
  const paint=(face,stops)=>`<radialGradient id="blue-${sex}-${face}" gradientUnits="userSpaceOnUse" cx="-2" cy="2" r="52">
    ${stops.map(([at,color])=>`<stop offset="${at}" stop-color="${color}"/>`).join('')}</radialGradient>`
  const fill=sex==='male'?
    paint('up',[[0,'#a4bdf5'],[.25,'#6f87ee'],[.7,'#6a70e6'],[1,'#7f72dc']])+paint('under',[[0,'#8fb0bd'],[.22,'#c3bdb0'],[1,'#d8cebc']]):
    paint('up',[[0,'#7f8ccb'],[.3,'#6b5049'],[1,'#6d4c38']])+paint('under',[[0,'#a5aaa2'],[.22,'#c2a683'],[1,'#cbb08b']])
  // Von oben deckt der Vorderflügel den Hinterflügel, von unten ist es umgekehrt.
  const wings=side=>`<g data-side="${side}">
    <g data-face="up">${blueWingArt(sex,'up',true)}${blueWingArt(sex,'up',false)}</g>
    <g data-face="under">${blueWingArt(sex,'under',false)}${blueWingArt(sex,'under',true)}</g></g>`
  const fur=sex==='male'?['#6b78b4','#a9b8e6','#5d68a0']:['#77655c','#a99b94','#6b5549']
  root.innerHTML=`<defs>${fill}</defs>
    ${wings(-1)}<g class="body"><path data-part="legs" stroke="#5c5450" stroke-width="1.3"/>
      <path data-part="abdomen" stroke="#322b3c" stroke-width="8.5"/><path data-part="abdomen" stroke="${fur[2]}" stroke-width="6.3"/>
      <path data-part="rings" class="detail" stroke="${fur[1]}" stroke-width="1" opacity=".7"/>
      <path data-part="thorax" stroke="#322b3c" stroke-width="12"/><path data-part="thorax" stroke="${fur[0]}" stroke-width="9.8"/>
      <path data-part="hair" stroke="${fur[1]}" stroke-width="2.6"/>
      <path data-part="feelers" stroke="#2b2527" stroke-width="1.3"/>
      <path data-part="feelers" class="detail" stroke="#f6eedd" stroke-width="1" stroke-dasharray=".8 2.2" stroke-linecap="butt"/>
      <path data-part="clubs" stroke="#2b2527" stroke-width="2.6"/>
      <path data-part="head" stroke="#322b3c" stroke-width="8.3"/><path data-part="head" stroke="#d9d8dc" stroke-width="6"/>
      <path data-part="eyes" stroke="#241f2b" stroke-width="3.4"/>
      <path data-part="tongue" stroke="#4a3527" stroke-width="1"/></g>${wings(1)}`
  const one=(from,selector)=>from.querySelector(selector)
  const body=one(root,'.body')
  // Eigenes Element, damit der Schatten unter den Pflanzen liegen kann.
  const shadow=document.createElementNS('http://www.w3.org/2000/svg','g')
  shadow.setAttribute('class','blueShadow')
  shadow.setAttribute('fill','#2c170f')
  shadow.setAttribute('opacity','.28')
  shadow.innerHTML=[-1,1].map(side=>`<path data-ground="hind${side}" d="${blueHindwing}"/><path data-ground="fore${side}" d="${blueForewing}"/>`).join('')
  const parts={}
  for(const el of body.children)(parts[el.dataset.part]??=[]).push(el)
  const sides=[-1,1].map(side=>{
    const el=one(root,`[data-side="${side}"]`)
    return {side,el,ground:['fore','hind'].map(w=>one(shadow,`[data-ground="${w}${side}"]`)),
      faces:['up','under'].map(face=>{
        const group=one(el,`[data-face="${face}"]`)
        return {group,fore:one(group,'[data-wing=fore]'),hind:one(group,'[data-wing=hind]'),shades:group.querySelectorAll('.shade')}
      })}
  })
  let order=''

  // wing: Winkel der Flügel über der Waagrechten in Grad. fold schiebt den
  // Vorderflügel in Ruhe nach hinten, rub reibt die Hinterflügel gegeneinander.
  // x und y in der Szene. lift: Fusspunkt über der Erde, null ohne Schatten.
  function pose({heading=0,pitch=0,roll=0,x=0,y=0,size=36,wing=15,fold=0,legs=1,drink=0,rub=0,lift=null,sun=60,matt=0}){
    const rad=Math.PI/180,s=size/100
    root.setAttribute('transform',`translate(${x.toFixed(2)} ${y.toFixed(2)})`)
    const [ch,sh,cp,sp,cr,sr]=[heading,pitch,roll].flatMap(v=>[Math.cos(v*rad),Math.sin(v*rad)])
    const f=[ch*cp,sh*cp,sp],side0=[-sh,ch,0],up0=[-ch*sp,-sh*sp,cp]
    const r=side0.map((v,i)=>v*cr-up0[i]*sr),u=up0.map((v,i)=>v*cr+side0[i]*sr)
    const mix=(a,b,c)=>f.map((v,i)=>v*a+r[i]*b+u[i]*c)
    const flat=([x,y,z])=>[x*s,(y*.77-z*.64)*s]
    const at=(a,b,c)=>flat(mix(a,b,c+8)).map(v=>v.toFixed(2)).join(' ')
    const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
    const camera=[0,.64,.77],azimuth=(180-sun)*rad
    const light=[Math.cos(azimuth)*.62,-.32*Math.sin(azimuth),.72]
    const covering=[]
    for(const {side,el,faces,ground} of sides){
      const c=Math.cos(wing*rad),n=Math.sin(wing*rad)
      const out=mix(0,side*c,n),normal=mix(0,-side*n,c)
      const seen=dot(normal,camera)>=0?0:1
      const matrix=(turn,project)=>{
        const ct=Math.cos(turn*rad),st=Math.sin(turn*rad)
        const x=f.map((v,i)=>v*ct+out[i]*st),y=f.map((v,i)=>-v*st+out[i]*ct)
        return `matrix(${[...project(x),...project(y),...project(mix(4,side*1.5,10))].map(v=>v.toFixed(4)).join(' ')})`
      }
      faces.forEach(({group,fore,hind,shades},i)=>{
        group.setAttribute('display',i===seen?'inline':'none')
        if(i!==seen)return
        fore.setAttribute('transform',matrix(fold,flat))
        hind.setAttribute('transform',matrix(rub*side,flat))
        // Schuppen schillern im direkten Licht, abgewandte Flächen werden dunkler.
        const face=dot(normal,light)*(i?-1:1)
        const gloss=i?0:Math.max(0,face-.55)*.75*(1-matt)
        const dark=Math.max(0,.5-face)*(i?.16:.42)+matt*.22
        for(const shade of shades){
          shade.setAttribute('fill',gloss>dark?'#d6dcff':'#2a2145')
          shade.setAttribute('opacity',Math.abs(gloss-dark).toFixed(3))
        }
      })
      if(seen)covering.push({side,el})
      if(lift!==null){
        const drop=([x,y])=>[x*s,y*.77*s]
        ground[0].setAttribute('transform',matrix(fold,drop))
        ground[1].setAttribute('transform',matrix(0,drop))
      }
    }
    shadow.setAttribute('display',lift===null?'none':'inline')
    if(lift!==null)shadow.setAttribute('transform',`translate(${x.toFixed(2)} ${(y+lift*.64).toFixed(2)})`)
    // Ein Flügel, dessen Unterseite zur Kamera zeigt, liegt vor dem Körper.
    const depth=({side})=>dot(mix(0,side,0),camera)
    const front=covering.map(({side})=>sides.find(v=>v.side===side)).sort((a,b)=>depth(a)-depth(b))
    const back=sides.filter(v=>!front.includes(v)).sort((a,b)=>depth(a)-depth(b))
    const key=[...back.map(v=>v.side),'k',...front.map(v=>v.side)].join()
    if(key!==order){
      order=key
      root.append(...back.map(v=>v.el),body,...front.map(v=>v.el))
    }
    const line=(...points)=>'M'+points.map(p=>at(...p)).join('L')
    const both=draw=>draw(-1)+draw(1)
    const d={
      abdomen:`M${at(0,0,0)}Q${at(-14,0,1)} ${at(-25,0,-2)}`,
      rings:[-10,-14,-18,-22].map(a=>line([a,-2.5,1.5],[a-.5,0,3],[a,2.5,1.5])).join(''),
      thorax:line([2,0,0],[9,0,0]),
      hair:both(b=>line([1,b*2,3],[9,b*1.5,3])),
      head:line([16,0,0],[16.5,0,0]),
      eyes:both(b=>line([17,b*3,.5],[17.2,b*3,.5])),
      feelers:both(b=>`M${at(18,b*1.5,2)}Q${at(26,b*4,8)} ${at(36,b*11,11)}`),
      clubs:both(b=>line([34,b*9.5,10.7],[37,b*11.8,11.2])),
      // In der Luft liegen die Beine am Körper, zum Landen strecken sie sich.
      legs:both(b=>[[10,17],[6,6],[2,-5]].map(([a,foot])=>{
        const mix=(p,q)=>p.map((v,k)=>v+legs*(q[k]-v))
        return line([a,b*2,-3],mix([a-3,b*3,-5],[(a+foot)/2,b*8,-2.5]),mix([a-6,b*3,-5.5],[foot,b*8.5,-8]))
      }).join('')),
      tongue:drink>.02?`M${at(19,0,-1)}Q${at(19+5*drink,0,-1+drink)} ${at(19+4*drink,0,-1-9*drink)}`:''
    }
    for(const [name,path] of Object.entries(d))for(const el of parts[name]){
      el.setAttribute('d',path)
      if(!el.dataset.width)el.dataset.width=el.getAttribute('stroke-width')
      el.setAttribute('stroke-width',(el.dataset.width*s).toFixed(3))
    }
  }
  return {root,shadow,pose}
}

// Grashalm mit Ähre. Am Saum dient er dem Falter als Schlafplatz.
function blueStalk(x,y){
  return `<g transform="translate(${x} ${y})"><path d="M-24 3Q-3-6 25 2Q3 9-24 3" fill="#442715" opacity=".32"/>
    ${twig('M0 0Q5-45 0-104',1.8,'#a9b65a')}${twig('M0 0Q-9-24-24-38',1.5)}${twig('M0 0Q10-19 21-27',1.5)}
    ${cluster(9,i=>`<path d="M0 ${-88-i*4}q${i%2?-7:7}-2 ${i%2?-6:6}-9q${i%2?6:-6} 2 ${i%2?6:-6} 9" fill="#c9b777" stroke="#6b6335" stroke-width=".9"/>`)}</g>`
}

// Oberkante offener Nektarblüten. y liegt knapp vor der Pflanze.
const blueNectar={lavendel:[3.5,.06],hornklee:[4,.25],kornblume:[1,.3],feldthymian:[3,.12],schafgarbe:[2.5,.3],sonnenblume:[1,.4]}
function blueFlowers(root,species,y){
  const matrix=$('world').getScreenCTM()?.inverse(),[weight,share]=blueNectar[species]??[]
  if(!matrix||!weight)return []
  return [...root.querySelectorAll('use[href^="#bloom-"]')].map(bloom=>{
    const rect=bloom.getBoundingClientRect()
    const a=new DOMPoint(rect.left,rect.top).matrixTransform(matrix)
    const b=new DOMPoint(rect.right,rect.bottom).matrixTransform(matrix)
    const top=a.y+share*(b.y-a.y)
    return {x:(a.x+b.x)/2,y:y+1,h:(y+1-top)/.64,weight,plant:true}
  }).filter(p=>p.x>40&&p.x<1160&&p.h>8&&p.y-p.h*.64>(shelf?20:150))
}
function blueDaisies(){
  return [...$('meadow').querySelectorAll('circle[r="5"]')].map(c=>({x:+c.getAttribute('cx'),y:+c.getAttribute('cy')+16}))
    .filter(({x,y})=>x>20&&x<1180&&y>198&&y<640&&ground(x,y)>1.04).map(p=>({...p,h:19/.64,weight:.7}))
}

function createButterfly(){
  const query=new URLSearchParams(location.search)
  const dev=buildInfo?.channel==='dev'&&instanceId==='dev'
  // Die Mausvorschau zeigt nur die Maus.
  if(dev&&query.get('maus')==='1')return
  // Ohne Blüten saugt er im Topfgarten an der Erde. Dort ist immer Tag, er schläft nie.
  const daisies=shelf?[]:blueDaisies(),home={x:1160,y:486,h:60/.64,stalk:true}
  const area=()=>shelf?.airspace()
  if(!shelf)$('blueGround').innerHTML=blueStalk(home.x,home.y)
  const light={day:false,night:false,sun:90,matt:0}
  let figure=null,view=null,above=null,panel=null
  let scene=null,elapsed=0,pending=null,asleep=false,homing=false,held=false,rate=1,alarms=0,sex='male'

  function place(){
    const y=view.ground??view.y
    const next=[...views.values(),...panel?[panel.stage]:[]].filter(v=>v.y>y).sort((a,b)=>a.y-b.y)[0]?.group??null
    if(figure.root.parentNode&&next===above)return
    above=next
    $('plots').insertBefore(figure.root,next?.parentNode?next:null)
  }
  // Punkte in Beetkoordinaten mit Höhe h, null blendet den Falter aus.
  function paint(next,look={},kind=sex){
    view=next
    if(!view){figure?.root.remove();figure?.shadow.remove();return}
    if(figure?.sex!==kind){
      figure?.root.remove()
      figure?.shadow.remove()
      figure={...createBlueFigure(kind),sex:kind}
      figure.root.setAttribute('pointer-events','none')
      zoomed()
    }
    if(!figure.shadow.parentNode)$('blueGround').append(figure.shadow)
    figure.pose({...light,...look,...view,y:view.y-(view.h??0)*.64,lift:shelf?null:view.h??null,...shelf&&{size:72}})
    place()
  }
  const zoomed=()=>figure?.root.classList.toggle('close',typeof camera==='object'&&camera.z>=2)

  const targets=()=>[...shelf?shelf.perches():daisies,...panel?panel.flowers():[],
    ...garden.plants.flatMap(e=>blueFlowers(views.get(e.slot)?.root??document.createElement('g'),e.plant.species,shelf?shelf.potOf(e).top:e.y))]
  const visits=createVisits({
    // Die eingestellte Himmelszeit zählt, nicht die Uhrzeit des Geräts.
    visible:()=>!held&&light.day&&(shelf||camera.y<300),
    delay:(first,random)=>asleep?1500+random()*3000:first?9000+random()*9000:45000+random()*80000,
    begin(random){
      const start=asleep?{...home,heading:view.heading}:null
      const waking=start?[blueSit(home,view.heading,blueWake)]:[]
      if(!asleep)sex=random()<.35?'female':'male'
      scene=pending??blueScene([...waking,...planBlueTour({from:start,targets:targets(),stops:2+Math.floor(3*random()),area:area()},random)])
      pending=null
      asleep=homing=false
      elapsed=alarms=0
      return true
    },
    frame(ms){
      elapsed+=ms*rate
      const done=elapsed>=scene.duration
      if(done&&!homing){end();return false}
      paint(blueFrame(scene,elapsed))
      if(done){asleep=true;homing=false;scene=null;return false}
      return true
    }
  })
  function end(){
    scene=null
    asleep=homing=false
    paint(null)
  }
  function settle(){
    // Nachts schläft er schon, wenn man den Garten öffnet.
    visits.stop()
    end()
    asleep=true
    paint(blueFrame(blueScene([blueSit(home,180,blueSleep)]),Infinity))
    visits.stop()
  }
  const part=()=>scene?.parts.find(p=>elapsed<p.end)??scene?.parts.at(-1)
  const near=(p,q)=>Math.min(Math.hypot(p.x-q.x,p.y-q.y),Math.hypot(p.x-q.x,p.y-p.h*.64-q.y))
  // Neuer Weg von hier aus. Die Haltung geht weich in den Flug über.
  function away(threat){
    const flying=part()?.kind==='fly',random=visits.random
    const free=targets().filter(p=>!threat||near(p,threat)>150)
    const parts=planBlueTour({from:{x:view.x,y:view.y,h:view.h,heading:view.heading,moving:flying},targets:free,
      stops:!light.day||alarms>2?0:1+Math.floor(2*random()),home:light.day?null:home,area:area()},random)
    const next=blueInterrupt(view,parts)
    if(visits.active()){scene=next;elapsed=0}
    else {pending=next;visits.start()}
    homing=!light.day
  }
  // Nur abgeschlossene Handlungen in Gartenkoordinaten.
  function notice(point,kind){
    if(!view||held)return
    const now=part(),radius={water:70,dig:95,cut:60}[kind]
    if(now?.kind==='fly'){
      if(homing||!now.target||near(now.target,point)>radius)return
    }else if(near(view,point)>radius)return
    alarms++
    away(point)
  }
  function redraw(){
    above=undefined
    panel?.place()
    if(view)place()
    if(!scene)return
    // Eine geschnittene, verblühte oder ausgegrabene Blüte trägt ihn nicht mehr.
    const blooms=targets()
    const lost=p=>p.target?.plant&&p.end>elapsed&&!blooms.some(b=>Math.hypot(b.x-p.target.x,b.y-b.h*.64-p.target.y+p.target.h*.64)<9)
    if(scene.parts.some(lost))away(null)
  }
  function reset(){
    visits.stop(true)
    if(held)return
    end()
    if(light.night)settle()
  }
  window.addEventListener('garden-light',({detail:{alt,az,day}})=>{
    Object.assign(light,{day:alt>3,night:alt<0,sun:Math.max(0,Math.min(180,az-90)),matt:.85*(1-day)})
    if(held)return
    if(scene){if(!light.day&&!homing)away(null)}
    else if(asleep)paint(view)
    else if(light.night)settle()
  })
  window.addEventListener('garden-camera',zoomed)
  if(dev&&query.get('tier')==='blaeuling')panel=bluePanel({paint,
    hold(on){
      held=on
      visits.stop()
      end()
      if(!on&&light.night)settle()
    },
    next(){visits.stop();end();visits.start()},
    scare(){if(view)notice({x:view.x,y:view.y},'dig')},
    tempo(value){rate=value},
    report:()=>asleep?'Schlafen':scene&&view?view.action:'Ausser Sicht'})
  return {notice,redraw,reset}
}

// Nur auf dem Entwicklungsserver unter ?tier=blaeuling. Besuche, feste Szenen und Standbilder.
function bluePanel({paint,hold,next,scare,tempo,report}){
  const stage=document.createElementNS('http://www.w3.org/2000/svg','g')
  stage.id='blueStage'
  stage.setAttribute('pointer-events','none')
  const depth=470
  // Eigener blühender Thymian, der nie in den Garten oder Spielstand gelangt.
  const thyme=makeMeadow('feldthymian')
  Object.assign(thyme,{coveredAt:0,wateredAt:0,stems:meadow.feldthymian.form.map(([x,height])=>({x,height,delay:0,cutAt:null,seenAt:null}))})
  stage.innerHTML=`<g transform="translate(330 ${depth})"><path d="M-68 3Q-37-15-7-9Q42-34 65-1Q21 17-68 3" fill="#442715" opacity=".32"/><g id="blueThyme" class="meadow"></g></g>
    ${blueStalk(480,depth)}`
  meadowView(stage.querySelector('#blueThyme'),{id:'vorschau',age:40*hour,plant:thyme},{reserve:fullReserve,moisture:Array(17).fill(1)})
  const flower={x:330,y:depth-80}
  const height=(depth-flower.y)/.64
  const A={x:flower.x,y:depth,h:height},B={x:372,y:depth,h:58/.64}
  const scenes={
    visit:()=>blueScene([
      blueSit(A,-45,blueVisit),
      blueFlight([A,{x:352,y:462,h:178},{x:440,y:430,h:190},{x:545,y:455,h:150},{x:520,y:515,h:135},{x:430,y:505,h:160},B],{from:-45,to:-150}),
      blueSit(B,-150,blueShortVisit),
      blueFlight([B,{x:345,y:455,h:165},{x:250,y:425,h:185},{x:165,y:455,h:150},{x:190,y:510,h:145},{x:275,y:500,h:180},A],{from:-150,to:-45})]),
    circle:()=>blueScene([blueFlight(Array.from({length:12},(_,i)=>({x:400+120*Math.sin(i*Math.PI/6),y:455-92*Math.cos(i*Math.PI/6),h:150})),{speed:150,closed:true})]),
    wings:()=>blueScene([blueSit(A,-45,blueVisit)])
  }
  const poses={
    bask:{...flower,wing:14},
    half:{...flower,wing:50,drink:1},
    closed:{...flower,wing:90,fold:22,drink:1},
    sleep:{x:481,y:depth-60,pitch:-90,wing:90,fold:32,legs:1,turn:0},
    up:{x:400,y:depth-85,wing:68,pitch:12,legs:0,lift:115},
    glide:{x:400,y:depth-85,wing:8,pitch:8,legs:0,lift:115},
    down:{x:400,y:depth-85,wing:-38,pitch:16,legs:0,lift:115}
  }
  const state={pose:'auto',rate:1,heading:-45,size:36,sex:'male',sun:60,matt:0}
  const panel=animalPanel('bluePreview','Hauhechel-Bläuling',button=>`
    <div>${button('pose',[['auto','Freie Besuche'],['visit','Blütenbesuch'],['circle','Rundflug'],['wings','Flügelöffnen']])}</div>
    <div><button id="blueCall">Nächster</button><button id="blueScare">Aufscheuchen</button><span id="blueAction"></span></div>
    <div><button id="bluePlay">Abspielen</button><label><input type="checkbox" id="blueLoop" checked> Schleife</label></div>
    <div>Tempo ${button('rate',[[1,'1×'],[.5,'½×'],[.25,'¼×'],[.1,'⅒×']])}</div>
    <div><button id="bluePrev" aria-label="Ein Bild zurück">−</button>
      <input type="range" id="blueTime" min="0" step="1" value="0" aria-label="Zeit der Szene in Millisekunden">
      <button id="blueNext" aria-label="Ein Bild weiter">+</button><span id="blueClock"></span></div>
    <div><button id="blueWide">Übersicht</button><button id="blueNear">Nahansicht</button><label><input type="checkbox" id="blueOutline"> Silhouette</label></div>
    <details><summary>Standbilder, Aussehen und Licht</summary>
    <div>${button('pose',[['bask','Sonnen'],['half','Halb offen'],['closed','Trinken'],['sleep','Schlafen']])}</div>
    <div>Flug ${button('pose',[['up','Oben'],['glide','Mitte'],['down','Unten']])}</div>
    <div>${button('sex',[['male','Männchen'],['female','Weibchen']])}</div>
    <div>${['→','↘','↓','↙','←','↖','↑','↗'].map((arrow,i)=>button('heading',[[i<5?45*i:45*i-360,arrow,`Richtung ${45*i} Grad`]])).join('')}</div>
    <div>Spannweite ${button('size',[[30,'30'],[36,'36'],[42,'42']])}</div>
    <div><label for="blueSun">Sonne O–S–W</label><input type="range" id="blueSun" min="0" max="180" value="${state.sun}"><label><input type="checkbox" id="blueMatt"> Trüb</label></div></details>`)
  let scene=null
  const player=animalPlayer('blue',{duration:()=>scene?.duration??0,rate:()=>state.rate,draw:()=>draw()})
  const auto=()=>state.pose==='auto'
  function place(){
    const next=[...views.values()].filter(v=>v.y>depth).sort((a,b)=>a.y-b.y)[0]?.group??null
    $('plots').insertBefore(stage,next)
  }
  function draw(){
    if(auto())return
    const {turn,...still}=poses[state.pose]??{}
    let view={...still,heading:turn??state.heading}
    if(scene)view=blueFrame(scene,player.time)
    else if(view.lift!==undefined){view.h=view.lift;view.y+=view.h*.64}
    paint({...view,ground:depth+1},{size:state.size,sun:state.sun,matt:state.matt},state.sex)
    $('blueAction').textContent=view.action??''
    $('blue').classList.toggle('silhouette',$('blueOutline').checked)
  }
  function choose(){
    for(const button of panel.querySelectorAll('[data-key]')){
      button.setAttribute('aria-pressed',String(state[button.dataset.key])===button.value)
    }
    scene=scenes[state.pose]?.()??null
    $('blueCall').disabled=$('blueScare').disabled=!auto()
    player.load()
  }
  for(const button of panel.querySelectorAll('[data-key]'))button.onclick=()=>{
    const {key}=button.dataset
    state[key]=['pose','sex'].includes(key)?button.value:Number(button.value)
    if(key==='pose')player.time=0
    if(key!=='pose'&&key!=='rate'&&auto()||key==='heading'&&scene)state.pose='bask'
    hold(!auto())
    tempo(state.rate)
    choose()
  }
  $('blueCall').onclick=next
  $('blueScare').onclick=scare
  $('blueSun').oninput=e=>{state.sun=e.target.valueAsNumber;draw()}
  $('blueMatt').onchange=e=>{state.matt=e.target.checked?.85:0;draw()}
  $('blueOutline').onchange=draw
  $('blueWide').onclick=()=>moveCamera({x:0,y:0},{x:0,y:0},1)
  $('blueNear').onclick=()=>auto()||state.pose==='visit'?moveCamera({x:355,y:400},{x:450,y:380},2.6):
    state.pose==='circle'?moveCamera({x:400,y:360},{x:470,y:360},2.6):moveCamera(poses[state.pose]??flower,{x:440,y:360},5)
  setInterval(()=>{if(auto())$('blueAction').textContent=report()},200)
  choose()
  return {place,stage:{y:depth,group:stage},flowers:()=>blueFlowers(stage.querySelector('#blueThyme'),'feldthymian',depth)}
}
