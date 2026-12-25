// Bewegung des Feldhasen ohne DOM. Längen in Hundertsteln der Körperlänge, Boden y=0.
// Jede Pfote hat feste Aufsetzpunkte. Der Körper zieht darüber hinweg.
const hareMix=(a,b,k)=>a+(b-a)*k
const hareEase=k=>{k=Math.max(0,Math.min(1,k));return k*k*(3-2*k)}
const hareFoot={hind:21,fore:7}
// Sohle in Ruhe, vorne und hinten, nahes und fernes Bein. Bezug ist die Körpermitte.
const hareRest={hind:[[-22,-2.5,0],[-17,-3.5,0]],fore:[[18,-2.8,0],[23,-3.8,0]]}
const hareBody=['hip','shoulder','head','ears']

function hareBlend(a,b,k){
  const pair=(p,q)=>p.map((v,i)=>hareMix(v,q[i],k)),out={}
  for(const key of hareBody)out[key]=pair(a[key],b[key])
  for(const key of ['arch','nose','tail'])out[key]=hareMix(a[key],b[key],k)
  for(const key of ['hind','fore'])if(a[key]&&b[key])out[key]=a[key].map((p,i)=>pair(p,b[key][i]))
  return out
}

// Rumpf im Sprung: Aufsetzen hinten, Abstoss, Streckflug, Aufsetzen vorn, Sammeln.
const hareCycle=[
  [0,-17,-26,15,-27,12],[.22,-20,-27,20,-33,3],[.35,-24,-31,22,-32,-1],
  [.5,-22,-35,19,-26,4],[.68,-17,-36,15,-28,10],[.85,-15,-32,15,-31,14]]
function hareTrunk(phase,fast){
  const n=hareCycle.length,u=phase-Math.floor(phase)
  let i=n-1
  while(hareCycle[i][0]>u)i--
  const key=j=>{const w=Math.floor(j/n),row=hareCycle[j-w*n];return [row[0]+w,...row.slice(1)]}
  const [a,b,c,d]=[key(i-1),key(i),key(i+1),key(i+2)],h=c[0]-b[0],k=(u-b[0])/h
  const v=[1,2,3,4,5].map(q=>{
    const m=(c[q]-a[q])/(c[0]-a[0])*h,o=(d[q]-b[q])/(d[0]-b[0])*h
    return b[q]+k*(m+k*(3*(c[q]-b[q])-2*m-o+k*(2*(b[q]-c[q])+m+o)))
  })
  // Langsames Hoppeln ist flacher, der Kopf bleibt ruhiger als die Schultern.
  const calm=[-19,-26,15,-29,8],[hx,hy,sx,sy,arch]=v.map((x,q)=>hareMix(calm[q],x,.55+.45*fast))
  return {hip:[hx,hy],shoulder:[sx,sy],arch,head:[sx+hareMix(17,21,fast),hareMix(-45,-41,fast)+.4*(sy+29)],
    nose:hareMix(8,6,fast),ears:[hareMix(128,158,fast),hareMix(113,147,fast)],tail:hareMix(14,32,fast)}
}

// Sprungfolge von Ruhe zu Ruhe. strides enthält [Länge, Dauer] je Sprung.
// open lässt sie im vollen Lauf enden.
function hareRun(x,strides,{from,to=from,open=false}){
  const times=[0],places=[x]
  for(const [length,ms] of strides){times.push(times.at(-1)+ms);places.push(places.at(-1)+length)}
  const n=strides.length,duration=times[n],speed=strides.map(([l,ms])=>l/ms)
  const pace=places.map((_,i)=>i===0?0:i===n?(open?speed[n-1]:0):2*speed[i-1]*speed[i]/(speed[i-1]+speed[i]))
  const fast=strides.map(([l])=>hareEase((l-60)/170))
  const index=ms=>{let i=0;while(i<n-1&&ms>=times[i+1])i++;return i}
  const at=ms=>{
    const i=index(ms),h=times[i+1]-times[i],k=(ms-times[i])/h
    if(k>1)return places[i+1]+pace[i+1]*(ms-times[i+1])
    const a=places[i],b=places[i+1],m=pace[i]*h,o=pace[i+1]*h
    return a+k*(m+k*(3*(b-a)-2*m-o+k*(2*(a-b)+m+o)))
  }
  const windows=[
    ['hind',0,k=>[0,hareMix(.34,.2,k)],-15],['hind',1,k=>[hareMix(.02,.04,k),hareMix(.36,.24,k)],-11],
    ['fore',0,k=>[hareMix(.44,.42,k),hareMix(1.06,.6,k)],23],['fore',1,k=>[hareMix(.52,.5,k),hareMix(1.12,.68,k)],26]]
  const feet=windows.map(([kind,side,window,reach])=>{
    const length=hareFoot[kind],[rx,ry]=hareRest[kind][side],plants=[]
    // Anfangs steht die Pfote. Vorn hebt sie beim ersten Abstoss zuerst ab.
    plants.push({toe:x+rx+length,on:-1e6,off:strides[0][1]*(kind==='fore'?.18+.05*side:window(fast[0])[1])})
    for(let i=kind==='hind'?1:0;i<n;i++){
      const [a,b]=window(fast[i]),on=times[i]+a*strides[i][1]
      if(kind==='fore'&&i===n-1&&!open)break
      const off=b>1&&i<n-1?times[i+1]+(b-1)*strides[i+1][1]:times[i]+b*strides[i][1]
      plants.push({toe:at((on+off)/2)+reach,on,off})
    }
    if(!open)plants.push({toe:places[n]+rx+length,on:kind==='hind'?duration-12+12*side:times[n-1]+window(fast[n-1])[0]*strides[n-1][1],off:1e6})
    else {
      const [a,b]=window(fast[n-1]),ms=strides[n-1][1],on=duration+a*ms
      plants.push({toe:at(on+(b-a)*ms/2)+reach,on,off:on+(b-a)*ms})
    }
    return {kind,side,length,ry,plants}
  })
  const planted=(foot,plant,ms)=>{
    // Zum Abstoss rollt der Fuss über die Zehen ab, die Zehen bleiben stehen.
    const span=Math.min(plant.off-Math.max(0,plant.on),150),k=hareEase((ms-plant.off+span*.7)/(span*.7))
    const angle=(foot.kind==='hind'?46:48)*k,a=angle*Math.PI/180
    return [plant.toe-foot.length*Math.cos(a),foot.ry-foot.length*Math.sin(a),angle]
  }
  const footAt=(foot,ms)=>{
    const {plants,kind,ry,length}=foot
    let i=plants.length-1
    while(i&&ms<plants[i].on)i--
    if(ms<=plants[i].off||i===plants.length-1)return planted(foot,plants[i],Math.min(ms,plants[i].off))
    const a=plants[i],b=plants[i+1],v=(ms-a.off)/(b.on-a.off)
    const quick=hareEase((b.toe-a.toe-60)/170),start=planted(foot,a,a.off),end=planted(foot,b,b.on)
    const high=kind==='hind'?hareMix(62,150,quick):hareMix(75,140,quick)
    const angle=v<.3?hareMix(start[2],high,hareEase(v/.3)):hareMix(high,0,hareEase((v-.3)/.62))
    const rise=(kind==='hind'?hareMix(9,18,quick):hareMix(9,20,quick))*4*v*(1-v)
    const y=hareMix(start[1],end[1],hareEase(v))-rise
    return [hareMix(start[0],end[0],hareEase(v)),Math.min(y,ry-Math.max(0,Math.sin(angle*Math.PI/180))*length-4*Math.sin(Math.PI*v)),angle]
  }
  function frame(ms){
    const i=index(ms),local=(ms-times[i])/strides[i][1],body=at(ms)
    // Tempo der Sprünge weich überblenden, am Anfang und Ende aus der Ruhehaltung.
    const before=fast[Math.max(0,i-1)],after=fast[Math.min(n-1,i+1)]
    const quick=local<.5?hareMix((before+fast[i])/2,fast[i],hareEase(local*2)):hareMix(fast[i],(fast[i]+after)/2,hareEase(local*2-1))
    let pose=hareTrunk(local,quick)
    const enter=i?1:hareEase(local/.3),leave=open||i<n-1?1:hareEase((1-local)/.45)
    if(enter<1)pose=hareBlend(from,pose,enter)
    if(leave<1)pose=hareBlend(to,pose,leave)
    for(const key of ['hind','fore'])pose[key]=[]
    for(const foot of feet){
      const [px,py,angle]=footAt(foot,ms)
      let rx=px-body,ry=py
      const joint=foot.kind==='hind'?[pose.hip[0]+foot.side*3,pose.hip[1]]:[pose.shoulder[0]+foot.side*3,pose.shoulder[1]+4]
      const dx=rx-joint[0],dy=ry-joint[1],d=Math.hypot(dx,dy),far=foot.kind==='hind'?44.5:34.5
      // Nur in der Luft darf eine zu weit gestreckte Pfote nachgeben.
      const air=!foot.plants.some(p=>ms>=p.on&&ms<=p.off)
      if(air&&d>far){rx=joint[0]+dx*far/d;ry=joint[1]+dy*far/d}
      pose[foot.kind].push([rx,ry,angle])
    }
    return {x:body,pose,action:quick>.5?'Rennt':'Hoppelt',
      air:feet.every(f=>!f.plants.some(p=>ms>=p.on&&ms<=p.off))}
  }
  return {duration,frame,end:places[n],feet}
}

// Haltungswechsel und Verweilen am Platz. Kleine Regungen laufen weich ein und aus.
function hareStay(x,from,to,change,hold,action,stir){
  const duration=change+hold
  return {duration,end:x,frame(ms){
    const pose=hareBlend(from,to,hareEase(ms/change))
    const calm=hareEase((ms-change*.8)/250)*hareEase((duration-ms)/250),t=ms/1000
    pose.shoulder[1]-=.35*calm*Math.sin(t*7)
    if(stir==='feed'){
      // Rasches Kauen, dazwischen ein Rupfen zur Seite.
      const pull=Math.max(0,Math.sin(t*2.6))**6
      pose.nose+=calm*(1.6*Math.sin(t*23)-7*pull)
      pose.head[1]-=calm*2.5*pull
      pose.ears[1]-=calm*9*Math.max(0,Math.sin(t*1.7+1))**8
    }
    if(stir==='listen'){
      pose.ears[0]+=calm*13*Math.max(0,Math.sin(t*2.3))**4
      pose.ears[1]-=calm*15*Math.max(0,Math.sin(t*2.3+2))**4
      pose.nose+=calm*(.9*Math.sin(t*19)+3*Math.sin(t*1.9))
    }
    if(stir==='freeze')pose.shoulder[1]+=calm*.25*Math.sin(t*7)
    return {x,pose,action,air:false}
  }}
}

function hareScene(parts){
  let end=0
  const list=parts.map(part=>({...part,start:end,end:end+=part.duration}))
  return {parts:list,duration:end}
}
function hareFrame(scene,ms){
  const at=Math.max(0,Math.min(scene.duration,ms))
  const part=scene.parts.find(p=>at<p.end)??scene.parts.at(-1)
  return part.frame(at-part.start)
}

// Feste Szenen der Vorschau.
function hareScenes(poses){
  const {sit,crouch,alert,feed}=poses
  const rest=(x,a,b,change,hold,action,stir)=>hareStay(x,a,b,change,hold,action,stir)
  const hop=(x,length,ms,a,b=a)=>hareRun(x,[[length,ms]],{from:a,to:b})
  const start=[[70,330],[150,360],[225,380]],full=[260,400]
  return {
    graze:()=>hareScene([rest(0,feed,feed,1,2300,'Frisst','feed'),rest(0,feed,sit,320,500,'Kaut','listen'),
      hop(0,34,480,sit),rest(34,sit,sit,1,260,'Lauscht','listen'),hop(34,36,480,sit),
      rest(70,sit,feed,420,2300,'Frisst','feed')]),
    alert:()=>hareScene([rest(0,feed,feed,1,900,'Frisst','feed'),rest(0,feed,sit,260,450,'Lauscht','listen'),
      rest(0,sit,alert,430,2600,'Sichert','listen'),rest(0,alert,sit,420,700,'Lauscht','listen'),rest(0,sit,feed,420,900,'Frisst','feed')]),
    turn:()=>{
      const back=part=>({...part,frame:ms=>{const v=part.frame(ms);return {...v,face:-(v.turn??1)}}})
      return hareScene([rest(0,sit,sit,1,700,'Lauscht','listen'),hareTurn(sit,sit,430),
        back(rest(0,sit,sit,1,900,'Lauscht','listen')),back(hareTurn(sit,sit,430)),rest(0,sit,sit,1,300,'Lauscht','listen')])
    },
    flee:()=>hareScene([rest(0,sit,sit,1,800,'Lauscht','listen'),rest(0,sit,crouch,190,1700,'Drückt sich','freeze'),
      hareRun(0,[...start,...Array(7).fill(full)],{from:crouch,open:true})]),
    travel:()=>hareScene([rest(0,sit,sit,1,400,'Lauscht','listen'),hareRun(0,[[45,420],[80,430],[85,430],[80,430],[60,430],[34,450]],{from:sit}),
      rest(384,sit,sit,1,600,'Lauscht','listen')]),
    run:()=>hareScene([hareRun(0,[...start,...Array(7).fill(full)],{from:crouch,open:true})])
  }
}

// Umdrehen in einem kleinen Satz. Alle Pfoten sind dabei kurz in der Luft und
// der Körper aufgerichtet und schmal, deshalb genügt die Seitenansicht.
function hareTurn(from,to,duration){
  const tucked={hip:[-9,-29],shoulder:[4,-46],arch:9,head:[15,-64],nose:6,ears:[122,106],tail:18,
    hind:[[-15,-9,18],[-11,-10,18]],fore:[[9,-24,70],[13,-26,66]]}
  return {duration,end:0,frame(ms){
    const k=Math.max(0,Math.min(1,ms/duration)),up=hareEase(k/.36),down=hareEase((k-.62)/.38)
    const pose=down?hareBlend(tucked,to,down):hareBlend(from,tucked,up)
    const wide=Math.cos(Math.PI*hareEase((k-.22)/.56))
    // Ganz schmal wäre er nur ein Strich.
    return {x:0,pose,action:'Dreht um',turn:wide<0?Math.min(-.34,wide):Math.max(.34,wide),
      air:k>.12&&k<.9,lift:6*Math.sin(Math.PI*Math.max(0,Math.min(1,(k-.12)/.78)))}
  }}
}

// Weg der Besuche im Bild. Er führt aus einer Wiesenecke hinter das Beet und drüben wieder vor.
const harePath=x=>163+42*hareEase((Math.abs(x-600)-340)/216)

// Setzt eine Bewegung an einen Ort im Bild. dir ist die Laufrichtung.
function harePlace(part,x,dir,size){
  const s=size/100
  return {...part,to:x+dir*s*part.end,frame(ms){
    const view=part.frame(ms)
    return {...view,x:x+dir*s*view.x,dir,face:dir*(view.turn??1)}
  }}
}

// Baut Besuche aus abgeschlossenen Bewegungen. from ist der letzte sichtbare Zustand.
function hareTrip(poses,size,from){
  const {sit,crouch,alert,feed}=poses,parts=[],trip={parts,x:from.x,dir:from.dir,pose:from.pose??sit}
  const add=(part,kind,pose)=>{
    const placed=harePlace(part,trip.x,trip.dir,size)
    parts.push({...placed,kind})
    trip.x=placed.to
    trip.pose=pose
  }
  const units=px=>Math.abs(px)*100/size
  Object.assign(trip,{
    stay(to,change,hold,action,stir){add(hareStay(0,trip.pose,poses[to],change,hold,action,stir),'stay',poses[to])},
    sit(change=320,hold=350){trip.stay('sit',change,hold,'Lauscht','listen')},
    hop(px){
      const d=units(px)
      if(d>110){
        const n=Math.max(1,Math.round((d-78)/72))
        add(hareRun(0,[[44,420],...Array(n).fill([(d-78)/n,430]),[34,450]],{from:trip.pose,to:sit}),'hop',sit)
      }else for(let n=Math.ceil(d/37),i=0;i<n;i++){
        add(hareRun(0,[[d/n,480]],{from:trip.pose,to:sit}),'hop',sit)
        trip.stay('sit',1,160,'Lauscht','listen')
      }
    },
    // Kurzer Antritt vor dem Haken.
    dash(){add(hareRun(0,[[58,270],[34,250]],{from:trip.pose,to:crouch}),'dash',crouch)},
    turn(ms=430){
      add(hareTurn(trip.pose,trip.pose===crouch?crouch:sit,ms),'turn',trip.pose===crouch?crouch:sit)
      trip.dir*=-1
    },
    // Hinaus aus dem Bild in Blickrichtung, gemächlich oder in voller Flucht.
    out(flee){
      const goal=units((trip.dir>0?1272:-72)-trip.x),strides=flee?[[70,330],[150,360],[225,380]]:[[44,420],[85,430]]
      let sum=strides.reduce((a,[l])=>a+l,0)
      while(sum<goal){const next=flee?[260,400]:[125,410];strides.push(next);sum+=next[0]}
      add(hareRun(0,strides,{from:trip.pose,open:true}),flee?'flee':'leave',null)
    }
  })
  return trip
}

// Abstand vom Bildrand der Ecke und ob er zum Beet schaut.
const hareCorner=(x,dir)=>({edge:x<600?x:1200-x,inward:x<600?dir>0:dir<0})
const hareRange={in:[28,62],out:[45,75]}

function hareLeave(trip,random,cross=random()<.3){
  if(trip.pose.nose>20)trip.sit()
  if(hareCorner(trip.x,trip.dir).inward!==cross)trip.turn()
  trip.out(false)
}
function hareGraze(trip,stops,random){
  for(let i=0;i<stops;i++){
    trip.stay('feed',400,2200+2600*random(),'Frisst','feed')
    if(i===stops-1)break
    trip.sit(320,300+500*random())
    const {edge,inward}=hareCorner(trip.x,trip.dir),pick=random()
    const [min,max]=hareRange[inward?'in':'out'],[low,high]=hareRange[inward?'out':'in']
    const step=18+5*random(),after=edge+(inward?step:-step)
    if(pick<.35){
      trip.stay('alert',430,1700+1500*random(),'Sichert','listen')
      trip.sit(420,300)
    }else if(pick<.7&&after>=min&&after<=max)trip.hop(step)
    else if(edge>=low&&edge<=high)trip.turn()
    else if(after>=min&&after<=max)trip.hop(step)
  }
}
// Ein ganzer Besuch: herein, grasen, sichern, umdrehen und wieder hinaus.
function planHare(poses,size,random){
  const left=random()<.5,trip=hareTrip(poses,size,{x:left?-72:1272,dir:left?1:-1})
  trip.hop(72+34+8*random())
  trip.sit(1,500+500*random())
  hareGraze(trip,3+Math.floor(3*random()),random)
  hareLeave(trip,random)
  return trip.parts
}
// Er drückt sich flach und grast erst nach einer ruhigen Weile weiter.
function planHareDuck(poses,size,view,random){
  const trip=hareTrip(poses,size,view)
  trip.stay('crouch',190,2600+1800*random(),'Drückt sich','freeze')
  trip.sit(520,900)
  hareGraze(trip,1+Math.floor(2*random()),random)
  hareLeave(trip,random)
  return trip.parts
}
// Flucht: nach aussen direkt, sonst mit einem Haken oder hinter dem Beet hindurch.
function planHareFlight(poses,size,view,threat,random){
  const trip=hareTrip(poses,size,view)
  trip.stay('crouch',130,60,'Erschrickt','')
  if(hareCorner(trip.x,trip.dir).inward){
    const ahead=(threat.x-trip.x)*trip.dir
    if(ahead>0&&ahead<260||random()<.6){
      if(random()<.6)trip.dash()
      trip.turn(260)
    }
  }
  trip.out(true)
  return trip.parts
}
