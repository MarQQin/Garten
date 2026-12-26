// Flugbahnen der Leuchtkäfermännchen, ohne DOM. x und y liegen am Boden, h ist die Höhe.
// Im Bild steht das Licht bei y-h*.64, wie beim Bläuling.
const fireflySpeed=46
const fireflyInside=({x,y})=>((x-590)/465)**4+((y-418)/178)**4<1
function fireflyShown(p){return {x:p.x,y:p.y-p.h*.64}}

// Weiche Kurve durch alle Punkte, alle paar Einheiten abgetastet. lead gibt die Anfangsrichtung.
// Die Tangenten berücksichtigen die Abstände, damit kurze neben langen Stücken keine Spitzen bilden.
function fireflyPath(points,lead){
  const axes=['x','y','h'],gap=(a,b)=>Math.max(1e-3,Math.hypot(b.x-a.x,b.y-a.y,b.h-a.h))
  const tangents=points.map((p,i)=>{
    const a=points[i-1]??lead,b=points[i+1]
    if(!a||!b){
      const [from,to]=a?[a,p]:[p,b]
      return Object.fromEntries(axes.map(q=>[q,(to[q]-from[q])/gap(from,to)]))
    }
    const before=gap(a,p),after=gap(p,b)
    return Object.fromEntries(axes.map(q=>[q,((p[q]-a[q])/before*after+(b[q]-p[q])/after*before)/(before+after)]))
  })
  const line=[{...points[0],s:0}]
  for(let i=0;i<points.length-1;i++){
    const a=points[i],b=points[i+1],length=gap(a,b),steps=Math.max(2,Math.ceil(length/4))
    for(let k=1;k<=steps;k++){
      const u=k/steps,v=1-u,p={}
      for(const q of axes)p[q]=v*v*(1+2*u)*a[q]+u*u*(3-2*u)*b[q]+u*v*length*(v*tangents[i][q]-u*tangents[i+1][q])
      p.h=Math.max(0,p.h)
      // Räumliche Länge. Steigt er vom Betrachter weg, scheint er kurz zu schweben statt zu knicken.
      const last=line.at(-1)
      line.push({...p,s:last.s+Math.hypot(p.x-last.x,p.y-last.y,(p.h-last.h)*.64)})
    }
  }
  return line
}
function fireflyAt(line,s){
  let lo=0,hi=line.length-1
  if(s>=line[hi].s)return {...line[hi]}
  while(hi-lo>1){
    const mid=lo+hi>>1
    if(line[mid].s<=s)lo=mid
    else hi=mid
  }
  const a=line[lo],b=line[hi],u=Math.max(0,s-a.s)/Math.max(1e-6,b.s-a.s)
  return {x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u,h:a.h+(b.h-a.h)*u,s}
}

// Ein Suchflug mit flachen Bögen. from setzt einen laufenden Flug in seiner Richtung fort,
// away dreht ihn von einer Störung weg, land führt ihn an einen Platz am Boden.
function planFireflyRoute({from,away,land,stops=6},random){
  const points=[]
  let lead,heading
  if(from){
    const l=Math.hypot(from.dx,from.dy)||1,dx=from.dx/l,dy=from.dy/l
    lead={x:from.x-dx*30,y:from.y-dy*30,h:from.h}
    points.push({x:from.x,y:from.y,h:from.h},{x:from.x+dx*22,y:from.y+dy*22,h:from.h+4})
    heading=Math.atan2(dy,dx)
    if(away){
      const flee=Math.atan2(from.y-away.y,from.x-away.x)
      const turn=Math.atan2(Math.sin(flee-heading),Math.cos(flee-heading))
      // Gleichmässiger Bogen aus kurzen Stücken, danach geradeaus weg.
      const parts=Math.max(1,Math.ceil(Math.abs(turn)/.5))
      for(let i=1;i<=parts+1;i++){
        const last=points.at(-1),angle=heading+turn*Math.min(1,i/parts),length=i>parts?60:22
        points.push({x:last.x+Math.cos(angle)*length,y:last.y+Math.sin(angle)*length,h:Math.min(130,last.h+4)})
      }
      heading=flee
    }
  }else{
    const left=random()<.5
    points.push({x:left?-70:1250,y:270+random()*270,h:45+random()*35})
    heading=left?0:Math.PI
  }
  for(let i=0;i<stops;i++){
    const last=points.at(-1),options=[]
    for(let k=0;k<12;k++){
      const angle=heading+(random()-.5)*1.9,length=110+random()*120
      options.push({x:last.x+Math.cos(angle)*length,y:last.y+Math.sin(angle)*length*.6,h:32+random()*75})
    }
    // Am Rand zurück zur Mitte.
    const inward=Math.atan2((418-last.y)*1.7,590-last.x)
    const back=heading+Math.max(-1.1,Math.min(1.1,Math.atan2(Math.sin(inward-heading),Math.cos(inward-heading))))
    const next=options.find(fireflyInside)??{x:last.x+Math.cos(back)*120,y:last.y+Math.sin(back)*72,h:60}
    heading=Math.atan2((next.y-last.y)/.6,next.x-last.x)
    points.push(next)
  }
  if(land){
    // Aus der Anflugrichtung heran und dann schräg hinunter.
    const last=points.at(-1),dx=land.x-last.x,dy=land.y-last.y,far=Math.hypot(dx,dy)||1
    const before=way=>({x:land.x-dx/far*Math.min(way,.4*far),y:land.y-dy/far*Math.min(way,.4*far)})
    points.push({...before(75),h:50},{...before(24),h:15},{x:land.x,y:land.y,h:0})
  }else{
    const last=points.at(-1),right=Math.abs(Math.cos(heading))<.3?last.x>590:Math.cos(heading)>0
    const edge=right?1270:-90
    points.push({x:(last.x+edge)/2,y:Math.max(260,Math.min(560,last.y+(random()-.5)*60)),h:60},{x:edge,y:Math.max(260,Math.min(570,last.y)),h:70})
  }
  return fireflyPath(points,lead)
}

// Ein Männchen im Flug. step rechnet nur mit der übergebenen Zeit.
function createFireflyFlight(line,{pace=1,delay=0,phase=0}={}){
  const end=()=>line.at(-1).s
  const flight={x:line[0].x,y:line[0].y,h:line[0].h,dx:1,dy:0,done:false,landing:false,
    remaining:()=>end()-dist,flown:()=>total,
    follow(next,{hurry=0,landing=false}={}){line=next;dist=0;if(hurry)since=0;rush=Math.max(rush,hurry);flight.landing=landing;flight.done=false},
    step(ms){
      if(delay>0){delay-=ms;return}
      time+=ms
      since+=ms
      rush*=Math.exp(-ms/1400)
      // Leicht schwankendes Tempo. Beim Ausweichen erst wenden, dann beschleunigen. Vor der Landung langsamer.
      let speed=fireflySpeed*pace*(1+.16*Math.sin(time/1300+phase))*(1+1.6*rush*(1-Math.exp(-since/500)))
      if(flight.landing)speed=Math.min(speed,7+.7*flight.remaining())
      const way=speed*ms/1000
      dist+=way
      total+=way
      const p=fireflyAt(line,dist),q=fireflyAt(line,dist+4)
      if(q.x!==p.x||q.y!==p.y){flight.dx=q.x-p.x;flight.dy=q.y-p.y}
      Object.assign(flight,{x:p.x,y:p.y,h:p.h,done:dist>=end()})
    }}
  let dist=0,total=0,rush=0,since=0,time=0
  return flight
}
