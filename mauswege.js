// Nur für die Wegwahl und beim Prüfen der Deckung messen.
// Keine SVG-Knoten über drawGarden hinaus behalten.
function voleHabitat(plants,views,world){
  const matrix=world.getScreenCTM()?.inverse()
  const roots=[],leaves=[]
  if(!matrix)return {roots,leaves}
  for(const entry of plants){
    const {x,y,id,slot}=entry
    roots.push({x,y,id})
    const root=views.get(slot)?.root
    if(!root)continue
    for(const leaf of root.querySelectorAll('[data-foliage]')){
      const rect=leaf.getBoundingClientRect()
      const a=new DOMPoint(rect.left,rect.top).matrixTransform(matrix)
      const b=new DOMPoint(rect.right,rect.bottom).matrixTransform(matrix)
      if(b.y<180||b.y>625||b.x-a.x<6||b.y-a.y<4||y-b.y>88)continue
      leaves.push({id,left:a.x,right:b.x,top:a.y,bottom:b.y,rootY:y})
    }
  }
  return {roots,leaves}
}

function voleShelter(p,leaves){
  // Unter dem Rand eines Blatts sitzen. Freie Sicht auf den linken Kopf bevorzugen.
  let cover=null,hidden=false
  for(const leaf of leaves){
    if(leaf.left>p.x+14||leaf.right<p.x-20||leaf.top>p.y||leaf.bottom<p.y-48)continue
    if(leaf.rootY>p.y&&leaf.left<p.x-10&&leaf.right>p.x-10&&
       leaf.top<p.y-18&&leaf.bottom>p.y-18)hidden=true
    if(leaf.right>=p.x-4&&leaf.left<=p.x+10)cover=leaf.id
  }
  return {cover,hidden}
}

function voleVisitDelay(first,random){
  return first?8000+random()*7000:60000+random()*120000
}

// Je drei leicht gebogene Varianten zwischen zwei Bodenpunkten.
// Die gleiche Kurve dient der Hindernisprüfung und der späteren Darstellung.
function voleArc(a,b,bend,u){
  const offset=4*u*(1-u)*bend
  const dx=b.x-a.x,dy=b.y-a.y
  const length=Math.hypot(dx,dy)||1
  return {x:a.x+u*dx-offset*dy/length,y:a.y+u*dy+offset*dx/length}
}

// SVG-Koordinaten: rechts = 0, zum Betrachter = π/2. Die Tangente
// bleibt auch an beiden Enden definiert, wenn die Maus gerade innehält.
function voleHeading(a,b,bend,u){
  const dx=b.x-a.x,dy=b.y-a.y
  return Math.atan2(dy,dx)+Math.atan2(4*bend*(1-2*u),Math.hypot(dx,dy))
}

function voleTurn(from,to,u){
  const delta=to-from
  return from+Math.atan2(Math.sin(delta),Math.cos(delta))*u
}

function planVoleVisit(places,habitat,random,previous,exploreOnly=false){
  const {A,B,D,E}=places
  const roots=habitat.roots.filter(p=>p.x<260&&p.y>350)
  const leaves=habitat.leaves.filter(p=>p.left<275&&p.bottom>376&&p.top<565)
  const peek={kind:'peek',duration:3200+Math.round(random()*1400)}
  const roll=random()
  if(!exploreOnly&&previous&&previous!=='peek'&&roll<.16)return peek
  const trail=previous&&previous!=='trail'&&roll<.34
  const clear=p=>roots.every(r=>Math.hypot(r.x-p.x,1.3*(r.y-p.y))>13)
  function segment(a,b){
    let best=null
    for(const bend of [0,-12,12]){
      let score=random()*1.5-Math.abs(bend)*.04
      let free=true
      for(let i=0;i<=16;i++){
        const p=voleArc(a,b,bend,i/16)
        if(!clear(p)){free=false;break}
        if(i%2===0&&voleShelter(p,leaves).cover)score+=.6
      }
      if(free&&(!best||best.score<score))best={bend,score}
    }
    return best
  }
  // Die ersten Schritte aus dem Durchlass bleiben kurz und überschaubar.
  const starts=[{x:A.x+30,y:B.y-5},{x:A.x+15,y:B.y+9},{x:A.x+16,y:B.y-20}]
  const first=Math.floor(random()*starts.length)
  const available=starts.slice(first).concat(starts.slice(0,first))
    .filter(p=>[.25,.5,.75,1].every(u=>clear(voleArc({x:A.x-4,y:A.y+3},p,0,u))))
  if(!available.length)return peek
  if(exploreOnly||previous==='seed'||(!previous&&roll<.53)||
     (previous!=='explore'&&!trail&&roll<.76)){
    for(const start of available){
      const walk=voleExploration(places,start,habitat,random)
      if(walk)return walk
    }
    if(exploreOnly)return peek
  }
  const stops=[D,{x:88,y:492},{x:110,y:530}]
  for(const leaf of leaves){
    const x=Math.max(86,Math.min(166,(leaf.left+leaf.right)/2))
    const y=Math.max(482,Math.min(531,leaf.bottom+27))
    if(!stops.some(p=>Math.hypot(p.x-x,p.y-y)<12))stops.push({x,y})
  }
  const seats=[]
  for(const seat of stops){
    const out=segment(seat,E)
    if(!out)continue
    const {cover,hidden}=voleShelter(seat,leaves)
    const score=(cover?13:0)-(hidden?18:0)+out.score+random()*2
    seats.push({seat,cover,out,score})
  }
  for(const start of available){
    const plan=fromStart(start)
    if(plan)return plan
  }
  return peek
  function fromStart(start){
    let best=null
    for(const dx of (trail?[0,16,31]:[0,26,55,-10])){
      for(const dy of [0,-22,13]){
        const turn={x:(trail?125:151)+dx+18*(random()-.5),y:(trail?458:465)+dy+25*(random()-.5)}
        const approach=segment(start,turn)
        if(!approach)continue
        for(const stop of seats){
          const {seat,cover,out}=stop
          if(seat.x>turn.x-12)continue
          const carry=segment(turn,seat)
          if(!carry)continue
          const score=stop.score+approach.score+carry.score+random()*4
            -Math.hypot(turn.x-start.x,turn.y-start.y)*.026
            -(voleShelter(turn,leaves).hidden?6:0)
          if(!best||best.score<score){
            best={kind:trail?'trail':'seed',duration:trail?11500:20000,
              start,turn,seat,cover,approach,carry,out,score}
          }
        }
      }
    }
    return best
  }
}

// Ein Erkundungsgang besteht aus kurzen Läufen und eigenen Schnupperpausen.
// Nur freie Bögen verwenden. Falls der Rückweg versperrt ist, kann sie
// auf den bereits geprüften Teilstrecken zurück zur Wurzel laufen.
function voleExploration({A,E},start,{roots,leaves},random){
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
  const between=(a,b)=>a+random()*(b-a)
  const shelters=[]
  for(const leaf of leaves){
    const x=(leaf.left+leaf.right)/2,y=leaf.bottom+between(15,36)
    if(x<120||x>1040||y<230||y>600)continue
    if(!shelters.some(p=>dist(p,{x,y})<32))shelters.push({x,y,id:leaf.id})
  }
  function arc(a,b){
    const steps=Math.ceil(dist(a,b)/6)
    const bend=between(-28,28)
    for(const curve of [bend,-bend,0]){
      let clear=true
      for(let i=1;i<=steps;i++){
        const p=voleArc(a,b,curve,i/steps)
        if(ground(p.x,p.y)>1.015||roots.some(r=>Math.hypot(r.x-p.x,1.3*(r.y-p.y))<15)){
          clear=false
          break
        }
      }
      if(clear)return {from:a,to:b,bend:curve}
    }
  }
  const path=[]
  let here=start
  const target=between(360,1020)
  const preference=between(265,550)
  function advance(sign){
    const options=shelters.filter(p=>(p.x-here.x)*sign>50&&dist(p,here)<255)
    for(let i=0;i<12;i++){
      const x=here.x+sign*between(75,225)
      const y=Math.max(235,Math.min(591,here.y+between(-143,143)))
      if(x>106&&x<1050)options.push({x,y})
    }
    const ranked=options.map(p=>({p,score:random()*5+(p.id?6:0)
      -(path.some(leg=>dist(leg.to,p)<70||p.id&&leg.to.id===p.id)?8:0)
      -Math.abs(p.y-(sign>0?preference:exit.y))*.016}))
    ranked.sort((a,b)=>b.score-a.score)
    for(const {p} of ranked){
      const leg=arc(here,p)
      if(!leg)continue
      path.push(leg)
      here=p
      return true
    }
    return false
  }
  let exit=random()<.5?A:E
  while(here.x<target&&path.length<7&&advance(1)){}
  if(!path.length)return null
  const outward=path.length
  while(here.x>265&&path.length<outward+7&&advance(-1)){}
  let last=here.x<290&&arc(here,exit)
  if(!last){
    exit=exit===A?E:A
    last=here.x<290&&arc(here,exit)
  }
  if(last)path.push(last)
  else{
    exit=A
    path.length=outward
    for(const {from,to,bend} of path.slice().reverse())path.push({from:to,to:from,bend:-bend})
    path.push({from:start,to:A,bend:0})
  }

  return voleTimedPath(A,start,path,exit,between)
}

// Zum ausgelegten Kern darf die Maus auch weit ins Beet laufen. Nur wenn
// der direkte Weg blockiert ist, Umwege um die Pflanzenbasen suchen.
function voleFoodTrip({A},food,{roots,leaves},random){
  const dist=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y)
  const between=(a,b)=>a+(b-a)*random()
  const clear=p=>ground(p.x,p.y)<=1.01&&roots.every(r=>Math.hypot(p.x-r.x,1.3*(p.y-r.y))>15)
  function free(a,b,bend=0){
    const steps=Math.ceil(dist(a,b)/5)
    for(let i=1;i<=steps;i++)if(!clear(voleArc(a,b,bend,i/steps)))return false
    return true
  }
  const goals=[1,-1].map(sign=>({x:food.x-sign*20.65,y:food.y+1,face:sign===1?0:Math.PI}))
    .filter(p=>clear(p)&&p.x>A.x+10)
  if(!goals.length)return null
  const start=[0,28,-28,48,-48].map(dy=>({x:A.x+36,y:A.y+dy}))
    .find(p=>goals.every(g=>dist(g,p)>8)&&free({x:A.x+8,y:A.y+3},p))
  if(!start)return null
  const nodes=[start,...goals]
  for(const root of roots){
    for(const dx of [-21,21])for(const dy of [-18,18]){
      const p={x:root.x+dx,y:root.y+dy}
      if(clear(p))nodes.push(p)
    }
  }
  const pending=new Set(nodes)
  start.cost=0
  let goal
  while(pending.size){
    let best
    for(const p of pending)if(p.cost<(best?.cost??Infinity))best=p
    if(!best)break
    if(goals.includes(best)){goal=best;break}
    pending.delete(best)
    for(const p of pending){
      const cost=best.cost+dist(best,p)+10
      if(cost<(p.cost??Infinity)&&free(best,p)){
        p.cost=cost
        p.via=best
      }
    }
  }
  if(!goal)return null
  const path=[]
  for(let to=goal;to.via;to=to.via){
    const from=to.via,count=Math.ceil(dist(from,to)/185)
    let b=to
    for(let j=count-1;j>=0;j--){
      const a=j?voleArc(from,to,0,j/count):from
      const bend=between(-22,22)
      path.unshift({from:a,to:b,bend:free(a,b,bend)?bend:0})
      b=a
    }
  }
  // Auf dem geprüften Rückweg am ersten geschützten Punkt fressen.
  const back=path.slice().reverse().map(({from,to,bend})=>({from:to,to:from,bend:-bend}))
  const seat=back.find(l=>voleShelter(l.to,leaves).cover)?.to??back[0].to
  path.push(...back,{from:start,to:A,bend:0})
  const trip=voleTimedPath(A,start,path,A,between,goal,seat)
  trip.food=food
  return trip
}

function voleTimedPath(A,start,path,exit,between,goal,seat){
  const entry={x:A.x-44,y:A.y+3}
  path.unshift({from:entry,to:{x:A.x+8,y:A.y+3},bend:0},
    {from:{x:A.x+8,y:A.y+3},to:start,bend:0})
  path.push({from:exit,to:{x:exit.x-62,y:exit.y},bend:0})
  let time=0,length=0,angle=0,pick,eatAt
  for(const [i,leg] of path.entries()){
    const next=voleHeading(leg.from,leg.to,leg.bend,0)
    let pause=i===0?520:i===1?between(500,1250):leg.from===exit?0:
      leg.from.id?between(950,2200):between(180,1050)
    if(leg.from===goal){
      pick=time+940
      pause=1350
      leg.face=goal.face
    }else if(pick&&leg.from===seat){
      eatAt=time+450
      pause=8500
      leg.face=Math.PI
    }
    leg.begin=time
    leg.arrival=angle
    angle=leg.face??angle
    leg.turnTime=Math.abs(voleTurn(angle,next,1)-angle)*190
    leg.start=time+pause+leg.turnTime
    leg.offset=length
    leg.before=angle
    angle=voleHeading(leg.from,leg.to,leg.bend,1)
    leg.length=Math.hypot(leg.to.x-leg.from.x,leg.to.y-leg.from.y)
    length+=leg.length
    time=leg.end=leg.start+(i===0?1250:leg.length*between(4.8,7.2))
  }
  return {kind:'explore',path,exit,duration:Math.ceil(time),length,pick,eatAt}
}

function voleWalkFrame(route,ms,flight){
  const smooth=v=>{const u=Math.max(0,Math.min(1,v));return u*u*(3-2*u)}
  let leg=route.path.find(l=>ms<l.end)??route.path.at(-1)
  let u=smooth((ms-leg.start)/(leg.end-leg.start))
  let travel=leg.offset+leg.length*u
  const heading=()=>voleHeading(leg.from,leg.to,leg.bend,u)
  let angle=ms>=leg.start?heading():
    voleTurn(leg.before,heading(),smooth(1+(ms-leg.start)/Math.max(1,leg.turnTime)))
  if(leg.face!==undefined&&ms<leg.begin+420)
    angle=voleTurn(leg.arrival,leg.face,smooth((ms-leg.begin)/420))
  let speed=smooth((ms-leg.start)/90)*smooth((leg.end-ms)/90)
  let sniff=ms<leg.start?Math.max(0,Math.sin(ms*.023)):0
  if(flight){
    const {age,reverse}=flight
    const distance=Math.max(0,age-460)*.29
    travel=Math.max(0,Math.min(route.length,travel+(reverse?-distance:distance)))
    leg=route.path.find(l=>travel<l.offset+l.length)??route.path.at(-1)
    u=(travel-leg.offset)/leg.length
    const facing=heading()+(reverse?Math.PI:0)
    angle=voleTurn(angle,facing,smooth((age-120)/330))
    speed=smooth((age-460)/80)
    sniff=0
  }
  return {point:voleArc(leg.from,leg.to,leg.bend,u),travel,angle,speed,sniff,leg}
}
