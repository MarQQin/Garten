// Flug und Sitzen des Bläulings. Punkte: x und y auf dem Beet, h Höhe darüber.
const blueEase=v=>{const u=Math.max(0,Math.min(1,v));return u*u*(3-2*u)}
const blueTurn=(a,b)=>Math.atan2(Math.sin((b-a)*Math.PI/180),Math.cos((b-a)*Math.PI/180))*180/Math.PI

// Weiche Bahn durch Raumpunkte. closed schliesst sie zum Rundflug.
function blueCurve(points,closed=false){
  const n=points.length,count=closed?n:n-1,samples=[]
  const get=i=>closed?points[(i+n)%n]:points[Math.max(0,Math.min(n-1,i))]
  let travel=0,angle=null
  for(let i=0;i<count;i++)for(let k=i?1:0;k<=40;k++){
    const u=k/40,[a,b,c,d]=[-1,0,1,2].map(j=>get(i+j)),p={}
    for(const key of ['x','y','h'])p[key]=b[key]+.5*u*(c[key]-a[key]+u*(2*a[key]-5*b[key]+4*c[key]-d[key]+u*(3*(b[key]-c[key])+d[key]-a[key])))
    const old=samples.at(-1)
    if(old)travel+=Math.hypot(p.x-old.x,(p.y-old.y)/.77,p.h-old.h)
    samples.push({...p,travel})
  }
  // Richtung am Boden, über Umläufe hinweg fortgezählt.
  samples.forEach((p,i)=>{
    const last=samples.length-1
    const a=samples[i?i-1:closed?last-1:0],b=samples[i<last?i+1:closed?1:last]
    const next=Math.atan2((b.y-a.y)/.77,b.x-a.x)*180/Math.PI
    p.angle=angle=angle===null?next:angle+blueTurn(angle,next)
  })
  return blueTrack(samples)
}
function blueTrack(samples){
  return {length:samples.at(-1).travel,at(distance){
    let lo=0,hi=samples.length-1
    while(hi-lo>1){
      const mid=(lo+hi)>>1
      if(samples[mid].travel<=distance)lo=mid
      else hi=mid
    }
    const a=samples[lo],b=samples[hi]
    const u=Math.max(0,Math.min(1,(distance-a.travel)/(b.travel-a.travel||1))),p={}
    for(const key of ['x','y','h','angle'])p[key]=a[key]+u*(b[key]-a[key])
    return p
  }}
}

// from und to sind die Sitzrichtungen in Grad, null steht für ein offenes Ende
// ausserhalb des Bildes. moving setzt einen laufenden Flug mit vollem Tempo fort.
// Die Dauer umfasst ganze Flügelschläge, an beiden Enden sind die Flügel gehoben.
function blueFlight(points,{from=null,to=null,speed=165,closed=false,moving=false,target=null}={}){
  const curve=Array.isArray(points)?blueCurve(points,closed):points
  const rise=from===null||moving?0:350,brake=to===null?0:750
  const ms=curve.length/speed*1000+(rise+brake)/2
  return {kind:'fly',curve,from,to,closed,moving,target,ms,rise,brake,top:curve.length/(ms-(rise+brake)/2),beats:Math.round(ms/1000*10.5)}
}

function blueCourse({curve,ms,rise,brake,top,from,to},t){
  const time=Math.max(0,Math.min(ms,t)),rest=ms-time
  const travelled=top*(time<rise?time*time/(2*rise):rest<brake?ms-(rise+brake)/2-rest*rest/(2*brake):time-rise/2)
  const p=curve.at(travelled)
  // Die Drehrichtung steht fest, damit sie bei halben Umdrehungen nicht umspringt.
  if(from!==null)p.angle+=(1-blueEase(time/500))*blueTurn(curve.at(0).angle,from)
  if(to!==null)p.angle+=blueEase(1-rest/650)*blueTurn(curve.at(curve.length).angle,to)
  return p
}

function blueFlying(part,t){
  const {curve,ms,beats,from,to,closed,moving}=part
  const swing=hz=>Math.sin(2*Math.PI*Math.round(hz*ms/1000)*t/ms)
  // Nahe der Blüte fliegt er ruhiger und genauer.
  const free=(from===null?1:blueEase(t/450))*(to===null?1:blueEase((ms-t)/700))
  const p=blueCourse(part,t),phase=2*Math.PI*beats*t/ms
  const turning=closed?blueTurn(curve.at(0).angle,curve.at(curve.length/20).angle)/ms*20*60:
    blueTurn(blueCourse(part,t-30).angle,blueCourse(part,t+30).angle)
  const flare=to===null?0:Math.sin(Math.PI*blueEase(1-(ms-t)/600))
  // Der Abschlag hebt den Körper. Dazu taumelt die Bahn langsam.
  return {
    x:p.x+free*(6*swing(.9)+4*swing(2.3)),
    y:p.y+free*4*swing(1.4),
    h:p.h+free*(7*swing(1.7)+3*swing(3.1))-2.4*Math.sin(phase)*Math.min(1,t/120,(ms-t)/120),
    heading:p.angle+free*12*swing(1.9),
    pitch:free*(9+5*Math.sin(phase))+16*flare,
    roll:free*Math.max(-28,Math.min(28,turning*2.2)),
    wing:20+55*Math.cos(phase),fold:0,drink:0,rub:0,
    legs:Math.max(from===null||moving?0:1-blueEase(t/250),to===null?0:blueEase(1-(ms-t)/420)),
    action:to!==null&&ms-t<650?'Landen':'Flug'
  }
}

// Haltungen beim Sitzen als Folge [Millisekunden, Werte]. Dazwischen weich.
const blueRest={wing:75,fold:0,drink:0,rub:0,pitch:0}
const blueVisit=[[0,blueRest],[260,{wing:90,fold:22}],[800,{}],[1150,{drink:1}],[1700,{rub:1}],[2900,{rub:1}],[3300,{rub:0}],
  [4400,{wing:14,fold:0}],[6400,{wing:14}],[7000,{wing:90,fold:22}],[7500,{}],[7900,{wing:55,fold:6}],[8400,{wing:90,fold:22}],[8800,{drink:0}],[9050,blueRest]]
const blueShortVisit=[[0,blueRest],[260,{wing:90,fold:22}],[600,{drink:1}],[1800,{}],[2150,{drink:0}],[2350,blueRest]]

function blueSit(point,heading,keys,target=null){
  let values={}
  const track=keys.map(([at,change])=>({at,values:values={...values,...change}}))
  return {kind:'sit',point:{x:point.x,y:point.y,h:point.h},heading,target,track,ms:track.at(-1).at}
}

function blueSitting({point,heading,track},t){
  const i=Math.max(0,track.findLastIndex(k=>k.at<=t))
  const a=track[i],b=track[i+1]??a,u=b===a?0:blueEase((t-a.at)/(b.at-a.at))
  const v={}
  for(const key of Object.keys(blueRest))v[key]=a.values[key]+u*(b.values[key]-a.values[key])
  const opening=b.values.wing<a.values.wing&&a.values.wing>80
  // Geschlossen reibt er die Hinterflügel gegeneinander.
  return {...point,heading,roll:0,legs:1,...v,rub:5*v.rub*Math.sin(t/150),
    action:v.pitch<-60?'Schlafen':v.rub>.1?'Flügelreiben':opening?'Öffnen':v.wing<30?'Sonnen':v.drink>.5?'Trinken':'Sitzen'}
}

function blueScene(parts){
  let time=0
  return {parts:parts.map(part=>({...part,start:time,end:time+=part.ms})),duration:time}
}
function blueFrame({parts,duration},ms){
  const now=Math.max(0,Math.min(duration,ms))
  const part=parts.find(p=>now<p.end)??parts.at(-1),t=now-part.start
  const view=part.kind==='fly'?blueFlying(part,t):blueSitting(part,t)
  // Nach einem Schreck klingt die vorherige Haltung im neuen Flug rasch aus.
  if(part.carry&&t<260)for(const [key,value] of Object.entries(part.carry))view[key]+=value*(1-blueEase(t/260))
  return view
}
function blueInterrupt(view,parts){
  const [first,...rest]=parts,start=blueFrame(blueScene([first]),0),carry={}
  for(const [key,value] of Object.entries(start))if(typeof value==='number'){
    carry[key]=key==='heading'?blueTurn(value,view[key]):view[key]-value
  }
  return blueScene([{...first,carry},...rest])
}

// Flugraum im Beet. x und y begrenzen Zwischenziele, edge liegt ausserhalb des Bildes.
const blueBed={x:[50,1150],y:[225,630],edge:[-60,1260],from:{y:260,h:150},spread:{y:190,h:70},top:110}

// Zwischenziele mit begrenztem Lenkeinschlag anfliegen, dadurch entstehen keine Spitzkehren.
function blueHop(from,to,random,area=blueBed){
  const limit=(x,y)=>({x:Math.max(area.x[0],Math.min(area.x[1],x)),y:Math.max(area.y[0],Math.min(area.y[1],y))})
  const dx=to.x-from.x,dy=(to.y-from.y)/.77,distance=Math.hypot(dx,dy)
  const angle=distance>1?Math.atan2(dy,dx):2*Math.PI*random(),side=random()<.5?-1:1
  const via=(along,across)=>limit(from.x+along*Math.cos(angle)-side*across*Math.sin(angle),
    from.y+.77*(along*Math.sin(angle)+side*across*Math.cos(angle)))
  // Nahe Ziele erreicht er über einen Bogen, ferne mit leichten Schlenkern.
  const goals=distance<170?[via(distance/2,100+60*random())]:
    distance<420?[via(distance/2,20+60*random())]:[via(distance*.33,20+60*random()),via(distance*.68,-20-50*random())]
  goals.push(to)
  let {x,y}=from,course=from.heading===undefined?Math.atan2((goals[0].y-y)/.77,goals[0].x-x):from.heading*Math.PI/180
  const step=4,points=[{x,y,angle:course}]
  goals.forEach((goal,i)=>{
    const reach=i===goals.length-1?5:35
    for(let k=0;k<700&&Math.hypot(goal.x-x,(goal.y-y)/.77)>reach;k++){
      const want=Math.atan2((goal.y-y)/.77,goal.x-x)-course,error=Math.atan2(Math.sin(want),Math.cos(want))
      // Mit der Zeit enger lenken, damit er kein nahes Ziel umkreist.
      const most=step/38*(1+k/90)
      course+=Math.max(-most,Math.min(most,error*.16))
      x+=step*Math.cos(course)
      y+=.77*step*Math.sin(course)
      points.push({x,y,angle:course})
    }
  })
  // Der kleine Rest zum Ziel verteilt sich auf das letzte Stück.
  const last=points.length-1,tail=Math.min(last,12),rest={x:to.x-x,y:to.y-y}
  const rise=25+35*random()+Math.min(25,distance/12)
  let travel=0
  const samples=points.map((p,i)=>{
    const u=i/last,late=blueEase((i-last+tail)/tail)
    const y=p.y+late*rest.y,h=from.h+blueEase(u)*(to.h-from.h)+rise*Math.sin(Math.PI*Math.min(1,u))
    return {x:p.x+late*rest.x,y,h:Math.min(h,Math.max((y-area.top)/.64,from.h+(to.h-from.h)*u)),angle:p.angle*180/Math.PI}
  })
  samples.forEach((p,i)=>{
    const old=samples[i-1]
    if(old)travel+=Math.hypot(p.x-old.x,(p.y-old.y)/.77,p.h-old.h)
    p.travel=travel
  })
  let end=null
  if(to.seat){
    // Am Halm zeigt er dem Betrachter immer die volle Flügelseite.
    end=to.stalk?180*Math.round(samples.at(-1).angle/180):samples.at(-1).angle
    // Genau von hinten oder vorn wären geschlossene Flügel nur ein Strich.
    if(!to.stalk&&Math.abs(Math.sin(end*Math.PI/180))>.88)end+=(Math.sin(2*end*Math.PI/180)>=0?-1:1)*30
  }
  return blueFlight(blueTrack(samples),{from:from.heading??null,to:end,moving:from.moving,target:to.seat?to:null})
}

function blueStay(random){
  const keys=[[0,blueRest],[260,{wing:90,fold:22}]]
  let time=500+400*random()
  const add=(ms,change)=>keys.push([time+=ms,change])
  add(0,{})
  add(300,{drink:1})
  add(1300+1800*random(),{})
  if(random()<.45){add(500,{rub:1});add(900+600*random(),{});add(350,{rub:0})}
  if(random()<.6){
    add(500,{})
    add(1000,{wing:12+14*random(),fold:0})
    add(1500+2200*random(),{})
    add(500,{wing:90,fold:22})
  }
  add(350,{drink:0})
  add(250,blueRest)
  return keys
}
const blueSleep=[[0,blueRest],[260,{wing:90,fold:22}],[900,{}],[2100,{pitch:-90,fold:32}],[2600,{}]]
const blueWake=[[0,{...blueRest,wing:90,fold:32,pitch:-90}],[1200,{pitch:0,fold:22}],[1700,{}],[2700,{wing:14,fold:0}],[4600,{}],[5100,{wing:90,fold:22}],[5350,blueRest]]

// Von from aus zu einigen Blüten, dann aus dem Bild oder zum Schlafplatz.
// Ohne from kommt er seitlich herein.
function planBlueTour({from=null,targets,stops,home=null,area=blueBed},random){
  const [left,right]=area.edge
  const parts=[],outside=x=>({x,y:area.from.y+area.spread.y*random(),h:area.from.h+area.spread.h*random()})
  let here=from??outside(random()<.5?left:right),previous=null
  for(let i=0;i<stops;i++){
    const choices=targets.filter(t=>t!==previous&&Math.hypot(t.x-here.x,t.y-t.h*.64-here.y+here.h*.64)>25)
    if(!choices.length)break
    // Nahe Blüten sind wahrscheinlicher, beliebte Arten ebenso.
    const share=t=>t.weight/(180+Math.hypot(t.x-here.x,t.y-here.y))
    let pick=random()*choices.reduce((sum,t)=>sum+share(t),0)
    const target=choices.find(t=>(pick-=share(t))<=0)??choices.at(-1)
    const flight=blueHop(here,{...target,seat:true},random,area)
    const seat={...flight,target}
    parts.push(seat,blueSit(target,flight.to,blueStay(random),target))
    here={x:target.x,y:target.y,h:target.h,heading:flight.to}
    previous=target
  }
  if(home){
    const flight=blueHop(here,{...home,seat:true},random,area)
    parts.push({...flight,target:home},blueSit(home,flight.to,blueSleep,home))
  }else parts.push(blueHop(here,outside(here.x<(left+right)/2?left:right),random,area))
  return parts
}
