// Gang, Wege und Flucht des Goldlaufkäfers. Körpermasse in Hundertsteln der Länge.
const beetleDepth=.77,beetleRise=.64
const beetleLegs=[
  {hip:[17,11],knee:[23,18],ankle:[35,23],tip:[49,35]},
  {hip:[2,10],knee:[0,26],ankle:[-16,32],tip:[-33,46]},
  {hip:[-16,14],knee:[-31,26],ankle:[-54,24],tip:[-76,33]}
]

// Ein Schrittzyklus misst 44 Hundertstel der Körperlänge. Vorder- und Hinterbein
// einer Seite stehen mit dem Mittelbein der anderen, während die übrigen schwingen.
const beetleStride=.44
const beetleOffset=(i,side)=>(i+(side<0?0:1))%2?.5:0
function beetleStance(phase=null){
  const feet=[]
  for(const side of [-1,1])for(const i of [0,1,2]){
    const p=phase===null?.25:(phase+beetleOffset(i,side))%1
    const swing=Math.max(0,2*p-1)
    feet.push({i,side,dx:p<.5?11-44*p:-11+22*swing,dy:0,swing})
  }
  return feet
}

// Strecken und Winkel gelten auf der ungestauchten Erde. from verschiebt den
// Startpunkt, damit auch frühere Fussabdrücke auf der Kurve liegen.
function beetlePath(points,from=0){
  const samples=[]
  let travel=0,angle=0
  for(const [i,p] of points.entries()){
    const a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)]
    if(i)travel+=Math.hypot(p.x-a.x,p.y-a.y)
    const next=p.angle??Math.atan2(b.y-a.y,b.x-a.x)
    angle=i?angle+Math.atan2(Math.sin(next-angle),Math.cos(next-angle)):next
    samples.push({...p,travel,angle})
  }
  return {samples,length:travel-2*from,at(distance){
    const d=distance+from
    let lo=0,hi=samples.length-1
    if(d<=0||d>=travel){
      const p=samples[d<=0?0:hi],rest=d<=0?d:d-travel
      return {x:p.x+rest*Math.cos(p.angle),y:p.y+rest*Math.sin(p.angle),angle:p.angle}
    }
    while(hi-lo>1){
      const mid=(lo+hi)>>1
      if(samples[mid].travel<=d)lo=mid
      else hi=mid
    }
    const a=samples[lo],b=samples[hi],u=(d-a.travel)/(b.travel-a.travel)
    return {x:a.x+u*(b.x-a.x),y:a.y+u*(b.y-a.y),angle:a.angle+u*(b.angle-a.angle)}
  }}
}

// Weiche Kurve durch Beetpunkte, y wird dafür auf die Erde zurückgerechnet.
function beetleCurve(stops){
  const p=stops.map(({x,y})=>({x,y:y/beetleDepth})),points=[p[0]]
  for(let i=0;i<p.length-1;i++){
    const [a,b,c,d]=[p[Math.max(0,i-1)],p[i],p[i+1],p[Math.min(p.length-1,i+2)]]
    for(let k=1;k<=40;k++){
      const u=k/40
      const mix=key=>b[key]+.5*u*(c[key]-a[key]+u*(2*a[key]-5*b[key]+4*c[key]-d[key]+u*(3*(b[key]-c[key])+d[key]-a[key])))
      points.push({x:mix('x'),y:mix('y')})
    }
  }
  return beetlePath(points)
}

// Kurze Läufe mit Anlauf und Bremsweg. Jeder Lauf endet nach ganzen Halbschritten,
// dann stehen beim Halt alle sechs Füsse.
function beetleRoute(path,size,rests,{time=0,travel=0,speed=110,ramp=160}={}){
  const half=size*beetleStride/2,last=Math.floor(path.length/half+1e-6)
  const parts=[]
  for(const {at,wait,feel} of rests){
    const goal=Math.min(last,Math.round(at/half))*half,distance=goal-travel
    if(distance>1e-6){
      const top=Math.min(speed,distance/ramp*1000)
      const ms=distance/top*1000+ramp
      parts.push({start:time,end:time+ms,travel,distance,top,ramp})
      time+=ms
      travel=goal
    }
    parts.push({start:time,end:time+wait,travel,distance:0,feel})
    time+=wait
  }
  return {path,size,rests,parts,duration:time}
}

// Alles folgt aus der Abspielzeit, damit der Regler auch rückwärts dasselbe Bild zeigt.
function beetleFrame({path,size,parts,duration},ms){
  const now=Math.max(0,Math.min(duration,ms))
  const part=parts.find(p=>now<p.end)??parts.at(-1)
  const t=Math.max(0,now-part.start),total=part.end-part.start
  let travel=part.travel,feel=.25,sweep=.12*Math.sin(now/70),action='Halt'
  if(part.distance){
    const {top,ramp}=part,rest=total-t
    travel+=top/1000*(t<ramp?t*t/(2*ramp):rest<ramp?total-ramp-rest*rest/(2*ramp):t-ramp/2)
    action='Lauf'
  }else if(part.feel){
    const ease=v=>{const u=Math.max(0,Math.min(1,v));return u*u*(3-2*u)}
    const amount=ease((t-120)/260)*ease((total-t)/220)
    feel+=.75*amount
    sweep=sweep*(1-amount)+amount*Math.sin((t-120)/210)
    action='Tasten'
  }
  const pose=path.at(travel),stride=size*beetleStride,s=size/100
  const cos=Math.cos(pose.angle),sin=Math.sin(pose.angle)
  // Ein Fuss setzt dort auf, wo er in der Mitte seiner Standphase neutral steht.
  const plant=(leg,side,step,offset)=>{
    const p=path.at((step+.25-offset)*stride),[x,y]=leg.tip
    const c=Math.cos(p.angle),n=Math.sin(p.angle)
    return {x:p.x+s*(x*c-side*y*n),y:p.y+s*(x*n+side*y*c)}
  }
  const feet=[]
  for(const side of [-1,1])for(const [i,leg] of beetleLegs.entries()){
    const offset=beetleOffset(i,side)
    // Rundungsreste dürfen einen gerade aufgesetzten Fuss nicht anheben.
    const q=Math.round((travel/stride+offset)*1e6)/1e6,step=Math.floor(q),p=q-step
    const swing=p<=.5?0:2*p-1,u=swing*swing*(3-2*swing)
    const a=plant(leg,side,step,offset),b=swing?plant(leg,side,step+1,offset):a
    const foot={x:a.x+u*(b.x-a.x),y:a.y+u*(b.y-a.y)}
    const x=(foot.x-pose.x)/s,y=(foot.y-pose.y)/s
    feet.push({i,side,swing,foot,dx:x*cos+y*sin-leg.tip[0],dy:y*cos-x*sin-side*leg.tip[1]})
  }
  return {x:pose.x,y:pose.y*beetleDepth,heading:pose.angle,travel,feet,feel,sweep,action}
}


// Verstecke unter flachen Steinen am Saum. dir zeigt ins Beet.
function beetleHides(){
  function edge(y,dir){
    let a=dir>0?0:1200,b=588
    for(let i=0;i<14;i++){
      const x=(a+b)/2
      if(ground(x,y)<1)b=x
      else a=x
    }
    return {x:b-6*dir,y,dir}
  }
  return [edge(300,1),edge(345,-1),edge(560,-1)]
}

// Zielpunkte mit begrenztem Lenkeinschlag anlaufen. Ohne freien Weg null.
function beetleWalk(start,targets,clear){
  const step=2,turn=step/30
  let {x,y,angle}=start,left=0
  const points=[{x,y,angle}],marks=[]
  for(const [i,goal] of targets.entries()){
    const reach=i===targets.length-1?3:12
    left=1.7*Math.hypot(goal.x-x,goal.y-y)+90
    while(Math.hypot(goal.x-x,goal.y-y)>reach){
      const want=Math.atan2(goal.y-y,goal.x-x)-angle
      const error=Math.atan2(Math.sin(want),Math.cos(want))
      angle+=Math.max(-turn,Math.min(turn,error*.2))
      x+=step*Math.cos(angle)
      y+=step*Math.sin(angle)
      left-=step
      if(left<0||!clear(x,y,points.length*step))return null
      points.push({x,y,angle})
    }
    marks.push(points.length-1)
  }
  return {points,marks:marks.map(i=>i*step)}
}

function beetleClear(hides,roots,gap=11){
  const stems=roots.map(({x,y})=>({x,y:y/beetleDepth}))
  return (x,y)=>stems.every(p=>Math.hypot(p.x-x,p.y-y)>gap)&&
    (ground(x,y*beetleDepth)<.99||hides.some(h=>Math.hypot(h.x-x,h.y/beetleDepth-y)<46))
}

// Die letzten Schritte führen waagrecht unter den Stein und etwas darüber hinaus.
const beetleDoor=h=>[{x:h.x+36*h.dir,y:h.y/beetleDepth},{x:h.x-5*h.dir,y:h.y/beetleDepth}]

function beetleHem(angle,share){
  const dx=534*Math.cos(angle),dy=249*Math.sin(angle)
  let lo=0,hi=1.6
  for(let i=0;i<12;i++){
    const r=(lo+hi)/2
    if(ground(588+dx*r,410+dy*r)<1)lo=r
    else hi=r
  }
  return {x:588+dx*lo*share,y:410+dy*lo*share}
}

// Am Saum entlang, mit Abstechern zu Pflanzenfüssen. Blattdeckung zählt mehr
// als ein kurzer Weg, freie Erde wird zügig überquert.
function planBeetleVisit(hides,{roots,leaves},random,threat){
  const starts=hides.filter(h=>!threat||Math.hypot(h.x-threat.x,h.y-threat.y)>160)
  if(!starts.length)return null
  const bearing=p=>Math.atan2((p.y-410)/249,(p.x-588)/534)
  let best=null,found=0
  for(let attempt=0;attempt<90&&found<7;attempt++){
    // Bei dichter Bepflanzung näher am Rand suchen und dünner Stiele wegen enger gehen.
    const tight=attempt>45
    const clear=beetleClear(hides,roots,tight?8:11)
    const from=starts[Math.floor(random()*starts.length)]
    const to=random()<.45?from:hides[Math.floor(random()*hides.length)]
    const share=()=>tight?.93+.05*random():.66+.27*random()
    const targets=[beetleDoor(from)[0]]
    const a=bearing(from),side=random()<.5?-1:1
    let sweep=from===to?0:bearing(to)-a
    if(from!==to){
      while(sweep*side<=0)sweep+=2*Math.PI*side
      if(Math.abs(sweep)>4)continue
      const count=Math.max(1,Math.round(Math.abs(sweep)/.42)-1)
      for(let i=1;i<=count;i++)targets.push(beetleHem(a+sweep*i/(count+1),share()))
    }else{
      // Ausflug: aussen am Saum entlang, weiter innen zurück.
      const turn=side*(.28+.4*random())
      targets.push(beetleHem(a+turn*.55,share()),beetleHem(a+turn,share()),
        beetleHem(a+turn*.55,tight?.96:.5+.14*random()))
    }
    for(let i=1;i<targets.length;i++){
      if(tight||random()<.4)continue
      const near=roots.filter(p=>Math.hypot(p.x-targets[i].x,p.y-targets[i].y)<110)
      const plant=near[Math.floor(random()*near.length)]
      if(plant)targets[i]={x:plant.x+(random()<.5?-1:1)*(22+16*random()),y:plant.y-6+16*random()}
    }
    const goals=targets.map(({x,y},i)=>i?{x,y:y/beetleDepth}:{x,y})
    const walk=beetleWalk({x:from.x,y:from.y/beetleDepth,angle:from.dir>0?0:Math.PI},
      [...goals,...beetleDoor(to)],clear)
    if(!walk)continue
    const path=beetlePath(walk.points)
    if(path.length>1500)continue
    found++
    const covered=targets.filter(p=>voleShelter(p,leaves).cover).length
    const score=covered*2+random()*4-path.length/600
    if(best&&best.score>=score)continue
    const rests=[{at:24,wait:500+700*random(),feel:true}]
    for(const mark of walk.marks.slice(1,-2)){
      const roll=random()
      if(roll<.5)rests.push({at:mark,wait:1000+1500*random(),feel:true})
      else if(roll<.8)rests.push({at:mark,wait:250+350*random()})
    }
    rests.push({at:path.length,wait:0})
    best={score,path,rests}
  }
  return best
}

// Bis zum nächsten Halbschritt weiter, dann stehen alle Füsse. Erst dort halten
// oder abbiegen, damit kein aufgesetzter Fuss verrutscht.
function beetleBreak(visit,ms){
  const {path,size}=visit,half=size*beetleStride/2
  const {travel}=beetleFrame(visit,ms)
  const speed=(travel-beetleFrame(visit,ms-8).travel)/8*1000
  const cut=Math.min(Math.floor(path.length/half+1e-6),Math.ceil(travel/half-1e-6))*half
  const parts=[]
  let time=ms
  if(cut-travel>1e-6){
    const top=Math.max(60,speed),end=time+(cut-travel)/top*1000
    parts.push({start:time,end,travel,distance:cut-travel,top,ramp:0})
    time=end
  }
  return {parts,time,travel:cut}
}

function pauseBeetle(visit,ms,wait){
  const {parts,time,travel}=beetleBreak(visit,ms)
  const rests=[{at:travel,wait},...visit.rests.filter(r=>r.at>travel+visit.size*beetleStride)]
  const next=beetleRoute(visit.path,visit.size,rests,{time,travel})
  return {...visit,...next,parts:[...parts,...next.parts]}
}

function fleeBeetle(visit,ms,hides,roots,threat){
  const {parts,time,travel}=beetleBreak(visit,ms)
  const start=visit.path.at(travel)
  let best=null
  // Erst freie Wege, notfalls unter dichtem Laub zwischen den Stielen hindurch.
  for(const gap of [9,0]){
    const free=beetleClear(hides,roots,gap)
    const clear=(x,y,walked)=>walked<24||free(x,y)
    for(const hide of hides)for(const bow of [0,-60,60,-130,130]){
      const door=beetleDoor(hide)
      const dx=door[0].x-start.x,dy=door[0].y-start.y,length=Math.hypot(dx,dy)||1
      const via=bow?[{x:start.x+dx/2-bow*dy/length,y:start.y+dy/2+bow*dx/length}]:[]
      const walk=beetleWalk(start,[...via,...door],clear)
      if(!walk)continue
      const risk=threat?walk.points.reduce((sum,p,i)=>
        sum+(i>8&&Math.hypot(p.x-threat.x,p.y*beetleDepth-threat.y)<50?30:0),0):0
      const score=walk.points.length*2+risk
      if(!best||best.score>score)best={score,walk}
    }
    if(best)break
  }
  if(!best)return null
  const past=visit.path.samples.filter(p=>p.travel<travel-1e-6)
  const path=beetlePath([...past,...best.walk.points])
  const next=beetleRoute(path,visit.size,[{at:travel,wait:threat?70:350},{at:path.length,wait:0}],
    {time,travel,speed:threat?210:130,ramp:threat?90:160})
  return {...visit,...next,parts:[...parts,...next.parts],fleeing:true}
}
