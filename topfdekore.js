// Dekore für die drei Gefässe des Topfgartens. Reine Zeichnung ohne Zustand, Auswahl in topfwahl.js.
// Die Gefässformen entsprechen topf.js. Muster entstehen auf einer abgerollten Fläche (X entlang
// des Umfangs, Y ab Unterkante Rand) und werden von map() um die Rundung gelegt.
// Der Schlüssel k steht im Gerätespeicher und bleibt unverändert, auch wenn der Name n wechselt.
const {potDesigns,potGroups,potDefs,drawPot,potPicture}=(()=>{
const potForms=(()=>{
  const lin=(a,b,t)=>a+(b-a)*t
  const cone=(v0,w,y,r)=>v=>{const t=v0+(1-v0)*v;return [lin(...w,t),lin(...y,t),lin(...r,t)]}
  const bez=(a,b,c,d,t)=>{const s=1-t;return s*s*s*a+3*s*s*t*b+3*s*t*t*c+t*t*t*d}
  const belly=v=>{const t=Math.max(-.05,Math.min(1,.4*v)),w=bez(208,196,128,66,t);return [w,bez(6,66,100,102,t),.235*w]}
  return [
    {id:0,soil:[166,39],lip:[187,50,-4],H:157,E:165,R:152,f:1,u:1,prof:cone(.11,[168,134],[30,210],[45,41]),
      rim:{H:48,E:50,R:187,f:1,u:1,prof:cone(0,[187,184],[-4,49],[50,45])},
      body:'M-168 30L-134 210C-128 265 128 265 134 210L168 30Z',
      edge:'M-187-4L-183 49C-166 110 172 109 183 49L187-4Z',
      dark:'M-172 49C-120 128 120 128 172 49L176 90C110 140-110 140-170 90Z',
      gloss:'M-172 28Q-140 76-60 84M-134 112L-116 196M-108 218Q-86 238-20 241',shadow:[40,222,205,36]},
    {id:1,soil:[130,38],lip:[151,47,-4],H:111,E:118,R:124,f:.707,u:.76,prof:cone(.15,[137,111],[26,159],[38,36]),
      rim:{H:41,E:43,R:150,f:.85,u:.8,prof:cone(0,[151,147],[-4,39],[47,45])},
      body:'M-137 26L-111 159C-104 207 104 207 111 159L137 26Z',
      edge:'M-151-4L-147 39C-141 98 140 102 147 39L151-4Z',
      dark:'M-140 38C-100 116 100 118 140 38L142 76C90 128-90 126-138 76Z',
      gloss:'M-140 20Q-112 64-50 74M-112 92L-98 148M-90 166Q-68 182-18 185',shadow:[34,176,150,30]},
    {id:2,soil:[190,42],lip:[213,52,-6],H:51,E:122,R:190,f:.325,u:.52,prof:belly,
      rim:{H:8,E:8,R:212,f:.17,u:.17,prof:cone(0,[213,211],[-6,8],[52,45])},
      foot:'M-88 84L-80 110C-60 120 60 120 80 110L88 84Z',
      body:'M-208 6C-196 66-128 100-66 102Q0 106 66 102C128 100 196 66 208 6Z',
      edge:'M-213-6L-211 8C-190 68 190 68 211 8L213-6Z',
      dark:'M-206 8C-120 72 120 72 206 8L202 24C110 80-110 80-202 24Z',
      gloss:'M-203 14Q-160 48-60 54M-168 62Q-128 88-78 92',shadow:[38,100,205,28]}
  ]
})()

// ---------- Pfade: nur M L C Q Z, absolute Koordinaten ----------
const N=v=>Math.round(v*10)/10
function cmds(d){
  if(Array.isArray(d))return d
  return [...d.matchAll(/([MLCQZ])([^MLCQZ]*)/g)].flatMap(([,c,a])=>{
    const n=(a.match(/-?\d*\.?\d+(?:e-?\d+)?/g)??[]).map(Number),k={M:2,L:2,C:6,Q:4,Z:0}[c]
    if(!k)return [[c]]
    const out=[]
    for(let i=0;i<n.length;i+=k)out.push([c==='M'&&i?'L':c,...n.slice(i,i+k)])
    return out
  })
}
function tf(d,x=0,y=0,s=1,rot=0,fx=1){
  const c=Math.cos(rot*Math.PI/180)*s,n=Math.sin(rot*Math.PI/180)*s
  return cmds(d).map(([k,...a])=>{
    const o=[k]
    for(let i=0;i<a.length;i+=2){const X=a[i]*fx,Y=a[i+1];o.push(x+X*c-Y*n,y+X*n+Y*c)}
    return o
  })
}
const join=(...l)=>l.flatMap(cmds)
const oval=(x,y,a,b=a)=>{const k=.5523;return [['M',x-a,y],['C',x-a,y-b*k,x-a*k,y-b,x,y-b],['C',x+a*k,y-b,x+a,y-b*k,x+a,y],['C',x+a,y+b*k,x+a*k,y+b,x,y+b],['C',x-a*k,y+b,x-a,y+b*k,x-a,y],['Z']]}
const poly=(pts,close=true)=>[...pts.map((p,i)=>[i?'L':'M',...p]),...(close?[['Z']]:[])]
const around=(n,d,r=0,a0=0)=>Array.from({length:n},(_,i)=>{const a=a0+i*360/n;return tf(d,r*Math.sin(a*Math.PI/180),-r*Math.cos(a*Math.PI/180),1,a)}).flat()
const star=(n,a,b)=>poly(Array.from({length:2*n},(_,i)=>{const r=i%2?b:a,t=i*Math.PI/n;return [r*Math.sin(t),-r*Math.cos(t)]}))
function curve(pts,steps=10){
  const out=[]
  for(let i=0;i<pts.length-1;i++){
    const [a,b,c,d]=[pts[i-1]??pts[i],pts[i],pts[i+1],pts[i+2]??pts[i+1]]
    for(let j=0;j<steps;j++){const t=j/steps;out.push([0,1].map(k=>.5*(2*b[k]+(c[k]-a[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t*t+(3*b[k]-a[k]-3*c[k]+d[k])*t*t*t)))}
  }
  out.push(pts.at(-1));return out
}
// Band mit wechselnder Breite, width(t) ist die halbe Breite.
function ribbon(pts,width,steps=10){
  const c=curve(pts,steps),n=c.length-1
  const side=k=>c.map((p,i)=>{const a=c[Math.max(0,i-1)],b=c[Math.min(n,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,w=width(i/n)*k;return [p[0]-(b[1]-a[1])/l*w,p[1]+(b[0]-a[0])/l*w]})
  return {c,L:side(-1),R:side(1),at:k=>side(k),d:poly([...side(-1),...side(1).reverse()])}
}
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16))
const mix=(a,b,t)=>'#'+hex(a).map((v,i)=>Math.round(v+(hex(b)[i]-v)*t).toString(16).padStart(2,'0')).join('')
const dark=(c,t=.35)=>mix(c,'#2a160e',t),light=(c,t=.35)=>mix(c,'#fff6e0',t)
const rng=seed=>()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}

function surface(form){
  const L=form.R*Math.PI/2,out=[];let last=''
  const map=(X,Y)=>{
    const a=Math.max(-1.57,Math.min(1.57,X/form.R)),[w,y,r]=form.prof(Y/form.H)
    return [w*Math.sin(a),y+r*Math.cos(a)]
  }
  const s={
    ...form,L,map,
    p(d,st,x=0,y=0,sc=1,rot=0,fx=1){
      let from=[0,0],res='',start=from,lo=1e9,hi=-1e9,shown=form.id!==2,at=[0,0],first=at
      // Ausgabe relativ zum gerundeten letzten Punkt, in Zehnteln gerechnet.
      const point=(x,y)=>map(x,y).map(v=>Math.round(v*10))
      const emit=(k,pts)=>{res+=k+pts.flatMap(q=>[q[0]-at[0],q[1]-at[1]]).map((v,i)=>(i&&v>=0?' ':'')+v/10).join('');at=pts.at(-1)}
      const straight=to=>{
        const n=Math.max(1,Math.ceil(Math.abs(to[0]-from[0])/24),Math.ceil(Math.abs(to[1]-from[1])/(form.id===2?12:60)))
        for(let i=1;i<=n;i++)emit('l',[point(from[0]+(to[0]-from[0])*i/n,from[1]+(to[1]-from[1])*i/n)])
      }
      for(const [k,...a] of tf(d,x,y,sc,rot,fx)){
        if(k==='Z'){
          if(Math.abs(start[0]-from[0])>24||Math.abs(start[1]-from[1])>30)straight(start)
          res+='z';from=start;at=first;continue
        }
        const pts=[]
        for(let i=0;i<a.length;i+=2){lo=Math.min(lo,a[i]);hi=Math.max(hi,a[i]);pts.push(point(a[i],a[i+1]));const [px,py]=pts.at(-1);shown||=py/10<12+98*Math.sqrt(Math.max(0,1-(px/2080)**4))}
        if(k==='M'){at=[0,0];emit('M',pts);first=at;start=a}
        else if(k==='L')straight(a)
        else emit(k.toLowerCase(),pts)
        from=a.slice(-2)
      }
      if(lo>=L*.96||hi<=-L*.96||!shown)return // nicht sichtbar
      const key=`fill="${st.f??'none'}"${st.s?` stroke="${st.s}" stroke-width="${N((st.w??3)*Math.sqrt(form.u))}" stroke-linecap="round" stroke-linejoin="round"`:''}${st.o?` opacity="${st.o}"`:''}`
      if(key===last&&!st.o)out[out.length-1][1]+=res
      else out.push([key,res])
      last=key
    },
    rep(step,fn,off=0){const n=Math.ceil(L/step)+1;for(let i=-n;i<=n;i++)fn((i+off)*step,i)},
    // Kacheln über die ganze sichtbare Fläche.
    grid(w,h,fn,stagger=0){for(let j=0;j*h<form.E+h;j++)s.rep(w,(x,i)=>fn(x,(j+.5)*h,i,j),j%2?stagger:0)},
    band(y0,y1,st){s.p(poly([[-L,y0],[L,y0],[L,y1],[-L,y1]]),st)},
    line(y,st){s.p(poly([[-L,y],[L,y]],false),st)},
    // Gefüllte Welle bis zur Tiefe to, ohne to nur Linie.
    wave(fn,st,to){const a=[];for(let x=-L;x<=L+1;x+=8)a.push([x,fn(x)]);s.p(to==null?poly(a,false):poly([...a,[L,to],[-L,to]]),st)},
    scatter(rnd,n,fn){for(let i=0;i<n;i++)fn((rnd()*2-1)*L,rnd()*form.E,i)},
    svg:()=>out.map(([k,d])=>`<path ${k} d="${d}"/>`).join('')
  }
  return s
}

// ---------- Motive, etwa 100 Einheiten gross, Mitte bei 0 ----------
const leaf='M0 0C13-14 13-36 0-52C-13-36-13-14 0 0Z'
const drop='M0-14C9-2 11 6 0 12C-11 6-9-2 0-14Z'
const petals5=around(5,'M0 0C-14-8-14-26 0-24C14-26 14-8 0 0Z')
const boteh='M-4 48C-34 44-38 8-18-14C-6-28 6-32 4-46C2-54-8-54-12-48C-10-62 14-66 22-50C34-26 32 10 26 26C20 42 10 49-4 48Z'
const fishBody='M-46 0C-28-24 10-26 34 0C10 26-28 24-46 0Z'
function garland(s,x0,x1,y,sag,col,sc,rnd){
  // Fruchtgirlande als Relief: Schatten, Blätter, Perlen, Glanz.
  const pt=t=>[x0+(x1-x0)*t,y+sag*4*t*(1-t)],n=Math.round(Math.abs(x1-x0)/((s.id===2?15:9)*sc))
  const fat=t=>.55+.75*Math.sin(Math.PI*t)
  s.p(poly(Array.from({length:21},(_,i)=>pt(i/20)),false),{s:dark(col,.55),w:15*sc,o:.45},2,6*sc)
  for(let i=0;i<=n;i++){const t=i/n,[x,yy]=pt(t),k=fat(t)*sc
    s.p(leaf,{f:col,s:dark(col,.5),w:1.6},x,yy,.34*k,150+(i%3)*25);s.p(leaf,{f:col,s:dark(col,.5),w:1.6},x,yy,.34*k,-20+(i%3)*25)}
  for(let i=0;i<=n;i++){const t=i/n,[x,yy]=pt(t),k=fat(t)*sc;s.p(oval(0,0,6),{f:light(col,.22),s:dark(col,.5),w:1.6},x,yy+(i%2?2:-2)*k,k)}
}
function seal(s,x,y,sc,col){
  s.p(oval(2,4,25,28),{f:dark(col,.55),o:.4},x,y,sc)
  s.p(oval(0,0,24,27),{f:light(col,.12),s:dark(col,.5),w:2.4},x,y,sc)
  s.p(oval(0,0,17,20),{s:dark(col,.4),w:1.8},x,y,sc)
  s.p(around(6,'M0 0C-7-4-7-13 0-14C7-13 7-4 0 0Z'),{f:light(col,.35),s:dark(col,.45),w:1.3},x,y,sc)
}
function cicada(s,x,y,sc,rot,c){
  const p=(d,st)=>s.p(d,st,x,y,sc,rot)
  const lite=c.lite||s.f<.5
  if(c.shadow)p(tf('M0-46C26-46 28-26 24-14C44 14 42 46 32 66C18 60 8 48 0 50C-8 48-18 60-32 66C-42 46-44 14-24-14C-28-26-26-46 0-46Z',5,7),{f:c.shadow,o:.4})
  p('M-20-30L-32-36M20-30L32-36M-20-16L-34-14M20-16L34-14',{s:c.line,w:2.6})
  p('M-13-8C-14 14-9 38 0 50C9 38 14 14 13-8Z',{f:c.body,s:c.line,w:2})
  if(!lite)p('M-12 6Q0 11 12 6M-11 16Q0 21 11 16M-9 26Q0 31 9 26M-6 36Q0 40 6 36',{s:c.line,w:1.8})
  for(const f of [1,-1]){
    const w=(d,st)=>s.p(tf(d,0,0,1,0,f),st,x,y,sc,rot)
    w('M3-12C30-20 45 20 28 74C15 64 3 36 1 4Z',{f:c.wing,s:c.line,w:2.2})
    w(lite?'M8-10C16 16 22 44 28 74M11 6L28 14M16 34L33 36':'M8-10C16 16 22 44 28 74M10-10C28 2 35 30 32 56M12 4L24 6M16 20L31 20M10 14L8 30L19 34M20 34L33 38M19 34L16 50L24 54M24 52L31 54',{s:c.vein,w:1.4})
  }
  p('M-22-20C-22-38 22-38 22-20C20-8 9-3 0-3C-9-3-20-8-22-20Z',{f:c.back,s:c.line,w:2})
  p('M-12-14Q-6-24 0-12Q6-24 12-14M-4-6L0-12L4-6',{s:c.mark,w:2})
  p('M-20-30C-18-46 18-46 20-30Q0-24-20-30Z',{f:c.back,s:c.line,w:2})
  p(join(oval(-20,-34,6,5),oval(20,-34,6,5)),{f:c.eye,s:c.line,w:1.6})
  if(!lite)p(join(oval(-4,-36,1.6),oval(4,-36,1.6),oval(0,-40,1.6)),{f:c.mark})
}
const cicadaCols=(body,wing,line,mark='#f4dca0',eye='#b23b28')=>({body,wing,line,back:mix(body,line,.25),vein:line,mark,eye})
function olive(s,x,y,sc,rot,c,fx=1){
  const p=(d,st)=>s.p(d,st,x,y,sc,rot,fx)
  p('M-62 14Q-20-12 62-10',{s:c.stem,w:3})
  ;[[-44,5,-24],[-24,-4,28],[-6,-8,-14],[16,-11,34],[34,-12,6]].forEach(([a,b,r])=>{p(tf(leaf,a,b,.8,r+24),{f:c.leaf});p(tf(leaf,a+6,b,.72,r+150),{f:c.leaf2})})
  p(tf(leaf,60,-10,.8,84),{f:c.leaf})
  p(join(oval(-14,14,8,11),oval(24,10,8,11)),{f:c.fruit});p(join(oval(-17,10,2,3),oval(21,6,2,3)),{f:'#fff6dc',o:.7})
}
function lavender(s,x,y,sc,rot,c){
  s.p('M0 60Q3 10 0-16',{s:c.stem,w:3},x,y,sc,rot);s.p('M0 46Q-14 30-16 14M0 52Q12 38 16 22',{s:c.stem,w:2.6},x,y,sc,rot)
  for(let i=0;i<6;i++){const k=1-i*.09;s.p(join(tf(leaf,-1,-8-i*9,.32*k,-46),tf(leaf,1,-8-i*9,.32*k,46)),{f:i%2?c.a:c.b},x,y,sc,rot)}
  s.p(tf(leaf,0,-56,.3),{f:c.a},x,y,sc,rot)
}
function sunFace(s,x,y,sc,c){
  s.p(around(12,'M-7 0Q-9-14 0-30Q9-14 7 0Z',31),{f:c.ray},x,y,sc);s.p(around(12,'M0 0L0-13',33,15),{s:c.line,w:3},x,y,sc)
  s.p(oval(0,0,31),{f:c.face,s:c.line,w:3},x,y,sc)
  s.p('M-19-7Q-12-15-5-7Q-12-1-19-7M5-7Q12-15 19-7Q12-1 5-7M-20-15Q-12-22-3-15L-2 6Q0 10 5 7M3-15Q12-22 20-15M-11 15Q0 24 11 15M-6 15Q0 11 6 15',{s:c.line,w:2.4},x,y,sc)
  s.p(join(oval(-12,-7,2.6),oval(12,-7,2.6)),{f:c.line},x,y,sc);s.p(join(oval(-19,8,5,4),oval(19,8,5,4)),{f:c.cheek},x,y,sc)
}
const swallow='M-6 2C-22-16-44-20-62-12C-44-10-30 2-18 14C-28 24-36 36-40 50C-28 40-18 34-8 30C-2 34 2 46 2 60C10 46 10 32 8 22C24 12 34-6 34-26C24-14 14-8 6-8C4-18-4-24-14-22C-16-14-12-4-6 2Z'
function lemon(s,x,y,sc,rot,c){
  s.p(tf(leaf,-2,-24,.8,64),{f:c.leaf},x,y,sc,rot);s.p(tf(leaf,-2,-24,.7,-50),{f:c.leaf2},x,y,sc,rot)
  s.p('M0-28C18-26 28-8 24 10C20 24 10 28 5 36C2 41-2 41-5 36C-10 28-20 24-24 10C-28-8-18-26 0-28Z',{f:c.a,s:c.line,w:2},x,y,sc,rot)
  s.p('M-15-10C-18 2-15 12-9 19',{s:'#fff7c9',w:4},x,y,sc,rot)
}
function bird(s,x,y,sc,c,fx=1){ // Fabelvogel auf Terrasse, frei nach dem Moustiers-Motiv
  const p=(d,st)=>s.p(d,st,x,y,sc,0,fx)
  p('M-52 58Q-20 48 10 55T58 54L46 62Q0 66-40 64Z',{f:c.ground});p('M-46 56Q-52 44-60 40M-46 56Q-46 42-50 32M-46 56Q-38 46-34 42M48 54Q50 40 58 34M48 54Q46 42 42 38',{s:c.leaf,w:3})
  p('M-4 26L-8 54L-16 56M-8 54L2 56M10 24L14 40L10 54L2 57M10 54L20 56',{s:c.line,w:2.8})
  p('M-28-2C-46-8-60-24-58-42C-50-32-42-30-34-26C-40-36-40-46-36-54C-30-40-20-28-6-14Z',{f:c.tail,s:c.line,w:2})
  p('M-30-2C-14-22 12-20 18-34C22-46 16-56 26-62C38-66 44-54 38-46C32-36 40-20 30 4C22 26-14 34-30-2Z',{f:c.a,s:c.line,w:2.4})
  p('M-18 0Q-2-14 14 0Q2 16-18 0M-10 2Q0-4 8 2',{f:c.b,s:c.line,w:2});p('M40-54L56-50L39-46Z',{f:c.b,s:c.line,w:2})
  p('M28-62Q24-74 16-76M31-63Q32-76 28-82M34-62Q40-72 42-76',{s:c.line,w:2.4});p(oval(31,-54,2.2),{f:c.line})
}
function octopus(s,x,y,sc,c){
  const arms=[[[-22,20],[-50,30],[-82,10],[-108,24],[-128,6],[-118,-10]],[[-16,26],[-40,56],[-78,46],[-108,70],[-134,58]],[[-8,28],[-16,62],[-46,76],[-52,100],[-34,104]],[[8,28],[18,60],[46,72],[60,96],[42,106]],[[16,26],[44,54],[76,42],[112,66],[136,50]],[[22,20],[52,26],[80,2],[110,14],[126,-8],[112,-20]]]
  for(const a of arms){const r=ribbon(a,t=>10*(1-t)+1.6,6);s.p(r.d,{f:c.a,s:c.line,w:2.2},x,y,sc);const m=r.at(.35);if(s.f>.5)s.p(m.filter((_,i)=>i%3===1).flatMap((q,i,l)=>oval(...q,2.6*(1-i/l.length)+.8)),{f:c.b},x,y,sc)}
  s.p('M-28 20C-22 8-40-10-38-34C-34-64 34-64 38-34C40-10 22 8 28 20C20 36-20 36-28 20Z',{f:c.a,s:c.line,w:2.6},x,y,sc)
  s.p(join(oval(-13,6,8,7),oval(13,6,8,7)),{f:'#fff3d2',s:c.line,w:2},x,y,sc);s.p(join(oval(-13,7,5,2),oval(13,7,5,2)),{f:c.line},x,y,sc)
  s.p(join(oval(-16,-32,5),oval(4,-42,4),oval(18,-28,6),oval(-2,-22,3.4)),{f:c.b},x,y,sc)
}
function gecko(s,x,y,sc,rot,c,fx=1){
  const p=(d,st)=>s.p(d,st,x,y,sc,rot,fx),feet=[[[-8,-22],[-26,-26],[-34,-40]],[[8,-18],[26,-12],[36,-22]],[[-8,16],[-26,14],[-32,30]],[[8,18],[24,26],[36,20]]]
  const spine=ribbon([[4,-56],[0,-36],[-3,-14],[3,10],[4,30],[-8,52],[-6,74],[14,84],[24,72]],t=>t<.1?9+40*t:t<.22?13-32*(t-.1):t<.45?9+3*Math.sin((t-.22)*13):Math.max(.8,9*(1-t)/.55),8)
  p(tf(spine.d,4,6),{f:c.line,o:.3})
  for(const f of feet){p(ribbon(f,()=>3.6,5).d,{f:c.a,s:c.line,w:1.8});const [a,b]=f[2];for(let i=-2;i<=2;i++){const r=(Math.atan2(b-f[1][1],a-f[1][0])*180/Math.PI+90+i*34);p(tf(join('M0 0L0-8',oval(0,-9,2.8)),a,b,1,r),{f:c.a,s:c.line,w:1.4})}}
  p(spine.d,{f:c.a,s:c.line,w:2.2})
  spine.c.forEach((q,i)=>{if(i>8&&i%4===0)p(join(oval(q[0]-3,q[1],2.4),oval(q[0]+4,q[1]+3,1.8)),{f:c.b})})
  p(join(oval(-4,-50,3.4),oval(12,-50,3.4)),{f:'#f7d35c',s:c.line,w:1.4});p(join(oval(-4,-50,.8,2.6),oval(12,-50,.8,2.6)),{f:c.line})
}

// ---------- Drache: liegt als Relief auf der Schale, gezeichnet in Bildkoordinaten ----------
const raw=(d,f='none',st='',w=0,o=1)=>`<path d="${cmds(d).map(([k,...a])=>k+a.map(N).join(' ')).join('')}" fill="${f}"${st?` stroke="${st}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`:''}${o<1?` opacity="${o}"`:''}/>`
// Runder Körper: Der Kamm zeigt im Raum nach oben und wandert deshalb an den Seiten der Schale über den Rücken.
function dragonTube(pts,width,c,from=0,to=1){
  const r=ribbon(pts,width,14),n=r.c.length-1,a=Math.round(from*n),b=Math.round(to*n),D=Math.PI/180
  const F=r.c.map((p,i)=>{const s=r.c[Math.max(0,i-2)],e=r.c[Math.min(n,i+2)],l=Math.hypot(e[0]-s[0],e[1]-s[1])||1,dx=(e[0]-s[0])/l,dy=(e[1]-s[1])/l;return {p,w:width(i/n),nx:dy,ny:-dx,q:dx}})
  const pos=(i,deg)=>{const f=F[i],k=Math.sin(Math.max(-90,Math.min(90,deg))*D)*f.w;return [f.p[0]+f.nx*k,f.p[1]+f.ny*k]}
  const span=fn=>{const o=[];for(let i=a;i<=b;i++)o.push(pos(i,fn(F[i].q)));return o}
  const soft=q=>Math.max(-1,Math.min(1,q*3)),area=(f,g)=>poly([...span(f),...span(g).reverse()])
  const back=[],front=[]
  for(let i=a+1;i<b-1;i+=4){
    const f=F[i],j=Math.min(n,i+4),p=pos(i,f.q*80),e=pos(j,F[j].q*80),h=5+f.w*.62,m=1-Math.abs(f.q)
    ;(Math.abs(f.q)>.8?back:front).push(...poly([p,[(p[0]+e[0])/2+f.nx*f.q*h+(e[0]-p[0])*.4,(p[1]+e[1])/2+f.ny*f.q*h+(e[1]-p[1])*.4-h*m*.55],e]))
  }
  let out=raw(back,c.comb,c.line,2)+raw(area(()=>90,()=>-90),c.a)
  out+=raw(area(q=>-6*q,q=>-90*soft(q)),c.dark,'',0,.42)
  const edge=q=>q>=0?Math.max(-90,q*90-115):Math.min(90,q*90+115)
  out+=raw(area(edge,q=>q>=0?-90:90),c.belly)
  const ribs=[],sc=[]
  for(let i=a+1;i<b;i+=2){const q=F[i].q,e=edge(q);if(Math.abs(e)<84)ribs.push(['M',...pos(i,e)],['L',...pos(Math.min(n,i+1),q>=0?-90:90)])}
  for(const [j,o] of [-100,-75,-50,-25,25,50,75,100].entries())for(let i=a+(j%2);i<b-2;i+=2){
    const d=F[i].q*90+o;if(Math.abs(d)>78||F[i].w<5)continue
    const g=pos(i+2,d),h=pos(i,d);sc.push(['M',...pos(i,d+11)],['Q',...g.map((v,k)=>v+(v-h[k])*.35),...pos(i,d-11)])
  }
  out+=raw(ribs,'none',c.line,1.3,.6)+raw(sc,'none',c.line,1.5,.75)+raw(poly(span(q=>q*35),false),'none',c.shine,3.2,.5)
  return out+raw(poly(span(()=>90),false),'none',c.line,3.4)+raw(poly(span(()=>-90),false),'none',c.line,3.4)+raw(front,c.comb,c.line,2)
}
const tailTip=(x,y,s,a,c)=>raw(tf('M0 8C-12 2-19-8-13-20C-8-16-5-18 0-34C5-18 8-16 13-20C19-8 12 2 0 8Z',x,y,s,a),c.comb,c.line,2.6)+raw(tf('M0 4L0-20',x,y,s,a),'none',c.line,1.6)
function dragonHead(x,y,sc,rot,c,sleep=false,fx=1){
  const p=(d,...a)=>raw(tf(d,x,y,sc,rot,fx),...a)
  return p('M-10-18C-20-38-44-50-72-46C-58-40-44-28-34-8Z',c.horn,c.line,2.8)+p('M-24-31L-31-21M-37-39L-41-28M-50-44L-52-36','none',c.line,1.7)
    +p('M-24 4C-44-4-58 0-70 10C-58 10-54 14-60 24C-48 20-42 24-42 34C-32 26-22 24-14 20Z',c.comb,c.line,2.6)+p('M-28 8L-58 12M-26 14L-44 26','none',c.line,1.6)
    +(sleep?'':p('M4 14L46 12L42 22L10 22Z','#7c2a22',c.line,2)+p('M28 18Q48 16 58 28L70 24L62 32L66 40Q54 34 44 24Q36 22 26 24Z','#c8452f',c.line,1.8))
    +p(sleep?'M-18 14C0 22 30 14 54 11C54 18 44 22 34 23C16 28-6 28-18 14Z':'M-18 14C0 26 20 24 38 27C46 28 48 34 38 36C16 38-8 34-18 14Z',c.belly,c.line,2.8)
    +p('M-34 14C-42-8-24-29 2-26C16-25 20-17 32-16C46-22 60-14 64-2C66 8 58 13 48 12C32 12 18 16 6 15C-6 24-22 26-34 14Z',c.a,c.line,3)
    +p('M-24-10C-18-20-4-22 6-20M36-10C46-15 54-11 57-6','none',c.shine,3,.7)
    +(sleep?'':p('M52 12L49 20L45 12ZM38 13L35 21L31 13ZM24 14L22 20L18 15Z','#fff4d4',c.line,1.4))
    +p('M-24 2Q-19 9-14 3M-14 9Q-9 15-4 9M-28 11Q-23 17-18 12M-4 1Q0 6 5 1','none',c.line,1.6,.75)
    +p(oval(54,-4,3.2,2.2),c.line)
    +(sleep?p('M2-8Q11-1 20-8M5-5L3-1M11-4L11 1M17-5L20-1','none',c.line,2.6):p('M0-9C6-18 18-17 22-7C14-3 6-3 0-9Z','#ffdc55',c.line,2.2)+p(oval(12,-9,1.9,5),'#2a1712')+p('M-6-13C4-24 18-22 27-10','none',c.line,4))
    +p('M58 6C74 2 82 12 80 24C78 32 70 32 70 26','none',c.line,2.2)
}
function claw(x,y,sc,c,fx=1){
  const p=(d,...a)=>raw(tf(d,x,y,sc,0,fx),...a)
  return p('M-14 26C-18 8-10-6 4-10C16-12 24-4 22 8C18 22 8 32-2 34Z',c.a,c.line,3)+p('M-6 14Q0 20 6 14M4 4Q10 10 16 4M-4 0Q2 6 8 0','none',c.line,1.6,.75)
    +[[-2,-10,-34],[8,-14,-6],[18,-10,24]].map(([a,b,r])=>raw(tf(tf('M-5 6C-7-6-4-14 0-16C5-14 7-6 5 6Z',a,b,1,r),x,y,sc,0,fx),c.a,c.line,2.4)+raw(tf(tf('M-4-12Q0-19 0-28Q6-19 4-12Z',a,b,1,r),x,y,sc,0,fx),'#fff0c8',c.line,1.8)).join('')
}
const dragonWake=(()=>{
  const pts=[[-262,-34],[-268,8],[-226,48],[-150,80],[-50,96],[60,96],[160,74],[222,30],[236,-10],[204,-46],[110,-68],[0,-76],[-110,-73],[-196,-60],[-238,-80],[-234,-116],[-200,-116]]
  const w=t=>Math.min(20,3+38*t)-(t>.85?22*(t-.85):0)
  return {under:c=>dragonTube(pts,w,c,.4,1),over:c=>dragonTube(pts,w,c,0,.53)+tailTip(-262,-38,.9,4,c)+claw(-70,72,.8,c)+claw(128,64,.86,c,-1)
    +(c.mane?raw(tf(around(13,'M-8 6C-12-12-6-26 2-40C6-26 14-14 8 6Z',20),-196,-102,.95),c.mane,c.line,2.4):'')+dragonHead(-168,-98,.92,8,c)}
})()
const dragonSleep=(()=>{
  const pts=[[96,40],[160,38],[214,16],[230,-14],[198,-46],[110,-68],[0,-76],[-110,-68],[-198,-46],[-232,-12],[-222,28],[-168,68],[-90,90],[-20,97],[40,96]],w=t=>t<.3?17+8*t:t<.55?19.5:Math.max(3,19.5*(1-t)/.45)
  return {under:c=>dragonTube(pts,w,c,.17,.72),over:c=>dragonTube(pts,w,c,.62,1)+tailTip(44,96,.85,92,c)+dragonTube(pts,w,c,0,.23)+claw(182,48,.72,c,-1)+dragonHead(78,38,.88,-4,c,true,-1)}
})()
const dragonCols=(a,belly,comb,line,horn='#f3dfae')=>({a,belly,comb,line,horn,dark:dark(a,.55),shine:light(a,.6)})

// ---------- Dekore ----------
const W='#f7f1e0',BL='#365d9c',OC='#d8902a',GR='#5e7f4c',MN='#4a3340',TC='#cf7146',CR='#f3e2ba',LV='#8a7bb5',SE='#3f8d95',RD='#b8402e',SU='#f0b83a',OL='#7c8450',NI='#24385f',BR='#5a3220'
const potGroups=['Ruhig und klar','Werkstätten der Provence','Geometrisch','Grafisch','Wild','Bonus: Relief und Fabelwesen']
const speck=(s,rnd,n,cols,a=2.4,o)=>{for(const c of cols)s.scatter(rnd,n/cols.length*s.E/110,(x,y)=>s.p(oval(0,0,1+rnd()*a,.8+rnd()*a*.7),{f:c,o},x,y,Math.sqrt(s.u)))}
const drips=(s,rnd,col,step,len,hi)=>{ // Laufglasur mit runden Nasen
  const pts=[['M',-s.L,-6]];let x=-s.L
  while(x<s.L){const w=step*(.6+rnd()*.8)*s.u,h=s.H*len*(.35+rnd()*.95);pts.push(['L',x,s.H*.08],['C',x+w*.18,s.H*.1,x+w*.14,h*.7,x+w*.18,h],['C',x+w*.22,h+w*.34,x+w*.58,h+w*.34,x+w*.62,h],['C',x+w*.66,h*.7,x+w*.62,s.H*.1,x+w,s.H*.08]);if(hi)s.later?.push([x+w*.3,h]);x+=w}
  pts.push(['L',s.L,-6],['Z']);s.p(pts,{f:col})
}
const flame=(s,rnd,cols,n=46)=>s.scatter(rnd,n,(x)=>{const h=s.E*(.35+rnd()*.7),w=(3+rnd()*7)*s.u,y=-4;s.p(`M${x-w} ${y}C${x-w} ${h*.5} ${x-w*.3} ${h*.8} ${x+rnd()*4} ${h}C${x+w*.6} ${h*.7} ${x+w} ${h*.5} ${x+w} ${y}Z`,{f:cols[Math.floor(rnd()*cols.length)],o:.62})})
const scales=(s,cols,line,size=30)=>{for(let j=Math.ceil(s.E/(size*.5*s.u))+1;j>=-1;j--)s.rep(size*s.u,(x,i)=>s.p('M-15-14L15-14L15 1C14 11 6 15 0 17C-6 15-14 11-15 1Z',{f:cols[((i+j*2)%cols.length+cols.length)%cols.length],s:line,w:2},x,j*size*.5*s.u,size/30*s.u),j%2?.5:0)}
const cracks=(s,rnd,col,n,w,o)=>s.scatter(rnd,n,(x,y)=>{let a=rnd()*6.3,p=[[x,y]];for(let i=0;i<5;i++){a+=(rnd()-.5)*1.7;x+=Math.cos(a)*20*s.u;y+=Math.sin(a)*15*s.u;p.push([x,y])}s.p(poly(p,false),{s:col,w,o})})

const potDesigns=[
  // Die Gefässe bis 2.19.0, Vorgabe ohne eigene Wahl
  {k:'original',n:'Ursprünglich',g:0,art:[`<ellipse cx="40" cy="222" rx="205" ry="36" filter="url(#dkSoft)" fill="#73452b" opacity=".34"/>
      <g transform="translate(-370 -492)">
      <g stroke="#743c29" stroke-width="4">
      <path fill="url(#clay)" d="M202 522L236 702C242 757 498 757 504 702L538 522Z"/>
      <path fill="#703223" opacity=".43" stroke="none" d="M207 549Q330 617 530 565L536 529H203Z"/>
      <path fill="url(#clay)" d="M183 488L187 541C204 602 542 601 553 541L557 488Z"/>
      <ellipse cx="370" cy="488" rx="187" ry="50" fill="#ffa974"/>
      <ellipse cx="370" cy="488" rx="166" ry="39" fill="#693922"/>
      </g>
      <path fill="none" stroke="#ffd299" stroke-width="4" opacity=".65" d="M195 519Q224 547 342 549M238 590L254 674M260 696Q279 720 362 721"/>
      </g>`,
    `<ellipse cx="34" cy="176" rx="150" ry="30" filter="url(#dkSoft)" fill="#73452b" opacity=".35"/>
      <g stroke="#763e29" stroke-width="4">
      <path fill="url(#ochre)" d="M-137 26L-111 159C-104 207 104 207 111 159L137 26Z"/>
      <path fill="#864825" opacity=".56" stroke="none" d="M-134 46C-124 113 120 114 133 49L137 21H-137Z"/>
      <path fill="url(#ochre)" d="M-151-4L-147 39C-141 98 140 102 147 39L151-4Z"/>
      <ellipse cy="-4" rx="151" ry="47" fill="#ffc886"/>
      <ellipse cy="-4" rx="130" ry="38" fill="#673722"/>
      </g>
      <path d="M-143 17Q-119 51-12 52M-119 86L-106 148M-95 162Q-68 180-18 180" stroke="#ffe8ae" opacity=".78" fill="none" stroke-width="4"/>
      <path d="M-120 103C-77 143 78 141 120 103L116 126C73 166-78 165-116 126Z" fill="#367568" stroke="#754430" stroke-width="2.5"/>`,
    `<ellipse cx="38" cy="100" rx="205" ry="28" filter="url(#dkSoft)" fill="#73452b" opacity=".36"/>
      <g stroke="#28474e" stroke-width="4">
      <path fill="url(#glaze)" d="M-88 84L-80 110C-60 120 60 120 80 110L88 84Z"/>
      <path fill="url(#glaze)" d="M-208 6C-196 66-128 100-66 102Q0 106 66 102C128 100 196 66 208 6Z"/>
      <path fill="#1f4650" opacity=".34" stroke="none" d="M-202 24C-110 72 110 72 202 24L206 8H-206Z"/>
      <path fill="url(#glaze)" d="M-213-6L-211 8C-190 68 190 68 211 8L213-6Z"/>
      <ellipse cy="-6" rx="213" ry="52" fill="#b9ddd3"/>
      <ellipse cy="-5" rx="190" ry="42" fill="#5a3322"/>
      </g>
      <path d="M-200 18Q-160 50-50 54M-168 62Q-128 88-78 92" stroke="#e3f6ea" opacity=".75" fill="none" stroke-width="4"/>`]},
  // Ruhig und klar
  {k:'terrakotta',n:'Terrakotta',g:0,b:'#d9794b',m:1,d(s,r){speck(s,r,90,['#a9502f','#f4b383']);s.line(s.H*.16,{s:'#a9502f',w:2.4});s.line(s.H*.2,{s:'#f3ac7c',w:2})}},
  {k:'kalkweiss',n:'Kalkweiss',g:0,b:'#efe6d2',m:1,d(s,r){s.scatter(r,26,(x,y)=>s.p('M-16 0C-12-9 8-10 16-3C20 5 4 9-6 8C-14 8-19 5-16 0Z',{f:'#d58a62',o:.6},x,s.H-(s.H-y)*.45,(.3+r()*.7)*s.u,r()*60-30));speck(s,r,60,['#cdbb9c'])}},
  {k:'olive-getaucht',n:'Olive, getaucht',g:0,b:'#d58a5b',r:'#7f8a55',m:1,d(s){s.wave(x=>s.H*(.58+.035*Math.sin(x/38)+.02*Math.sin(x/13)),{f:'#7f8a55'},-8);s.wave(x=>s.H*(.58+.035*Math.sin(x/38)+.02*Math.sin(x/13)),{s:'#5c6740',w:3})}},
  {k:'honiglasur',n:'Honiglasur',g:0,b:'#c98a50',r:'#e2a431',d(s,r){drips(s,r,'#c07f22',52,.72);drips(s,r,'#e2a431',50,.6)}},
  {k:'lavendelgrau',n:'Lavendelgrau',g:0,b:'#a9a1bd',d(s){s.band(s.H*.72,s.E+9,{f:'#8f86a9'});s.line(s.H*.72,{s:'#ded8e6',w:3})}},
  {k:'meerblau-craquele',n:'Meerblau, Craquelé',g:0,b:'#6fa9ac',d(s,r){cracks(s,r,'#2f666e',70,1.2,.55)}},
  {k:'salz-und-sand',n:'Salz und Sand',g:0,b:'#e3cda4',m:1,d(s,r){speck(s,r,150,['#8a6a48','#fff6e0','#b98d5c'],2)}},
  {k:'ocker-von-roussillon',n:'Ocker von Roussillon',g:0,b:'#e8b866',r:'#edc987',m:1,d(s){[['#dd9546',.22],['#cb7038',.45],['#a94e30',.68],['#7f3a2a',.88]].forEach(([c,y],i)=>s.wave(x=>s.H*(y+.035*Math.sin(x/47+i*2)+.014*Math.sin(x/17+i)),{f:c},s.E+9))}},
  {k:'seladon-gerillt',n:'Seladon, gerillt',g:0,b:'#a9bfa0',d(s){for(let y=.1;y<s.E/s.H;y+=.115){s.line(y*s.H,{s:'#77937a',w:3});s.line(y*s.H+3*s.u,{s:'#d5e2c9',w:2})}},dr(r){r.line(r.H*.5,{s:'#77937a',w:3})}},
  {k:'salbei-und-creme',n:'Salbei und Creme',g:0,b:'#f0e4c6',r:'#93a582',d(s){s.band(s.H*.42,s.H*.5,{f:'#93a582'});s.band(s.H*.56,s.H*.59,{f:'#93a582'})}},
  // Werkstätten
  {k:'anduze-flammiert',n:'Anduze, flammiert',g:1,b:'#c58a3f',r:'#a9562c',d(s,r){flame(s,r,['#4f7a3a','#6b3418','#6b3418','#7c9a45','#e2b25c'],62);const w=150*s.f;s.rep(w*1.35,x=>garland(s,x+20*s.f,x+w*1.35-20*s.f,s.H*.26,s.H*.3,'#cf9d55',s.f*1.05));s.rep(w*1.35,x=>seal(s,x,s.H*.32,s.f*1.05,'#cf9d55'))}},
  {k:'anduze-gruen',n:'Anduze, grün',g:1,b:'#4f8a4e',r:'#3f7644',d(s,r){flame(s,r,['#2f6238','#7bb06a','#2f6238'],36);const w=200*s.f;s.rep(w,x=>garland(s,x+20*s.f,x+w-20*s.f,s.H*.26,s.H*.3,'#69a35e',s.f*1.05),.5);s.rep(w,x=>seal(s,x,s.H*.32,s.f*1.05,'#69a35e'),.5)}},
  {k:'moustiers-berain-blau',n:'Moustiers, Bérain-Blau',g:1,b:W,d(s){const f=s.f;s.line(s.H*.05,{s:BL,w:2.5});s.rep(64*f,(x,i)=>{const h=i%2?1:.72
      s.p(`M-32 6C-26 ${40*h} -14 ${52*h} 0 ${96*h}C14 ${52*h} 26 ${40*h} 32 6Z`,{f:'#dbe4ee',s:BL,w:2.6},x,s.H*.05,f);s.p(`M-20 10C-14 ${34*h}-8 ${44*h} 0 ${66*h}C8 ${44*h} 14 ${34*h} 20 10M-10 12L0 ${30*h}L10 12`,{s:BL,w:2},x,s.H*.05,f)
      s.p(tf(around(5,'M0 0C-6-4-6-12 0-13C6-12 6-4 0 0Z'),0,24*h),{f:BL},x,s.H*.05,f);s.p(join(tf(leaf,0,96*h,.42,180),tf(leaf,0,92*h,.34,130),tf(leaf,0,92*h,.34,230)),{f:BL},x,s.H*.05,f)});s.line(s.H*.94,{s:BL,w:4});s.line(s.H*.89,{s:BL,w:1.6})}
    ,dr(r){r.line(r.H*.8,{s:BL,w:2});r.rep(24*r.f+4,x=>r.p('M-10 5Q0-14 10 5M0 3L0-4',{s:BL,w:2.4},x,r.H*.45,r.f))}},
  {k:'moustiers-ockerblueten',n:'Moustiers, Ockerblüten',g:1,b:W,d(s){const f=s.f;s.wave(x=>s.H*(.5+.13*Math.sin(x/(34*f))),{s:GR,w:2.6});s.rep(53.4*f,(x,i)=>{const y=s.H*(i%2?.3:.7);s.p(petals5,{f:OC,s:'#8e5418',w:1.6},x+26*f,y,f,i*20);s.p(oval(0,0,5),{f:'#f6d35c',s:'#8e5418',w:1.4},x+26*f,y,f);s.p(join(tf(leaf,-20,0,.42,-70),tf(leaf,20,0,.42,70)),{f:GR},x,s.H*.5,f);s.p(join(oval(6,-6,4),oval(-6,6,4)),{f:OC},x,s.H*(i%2?.8:.22),f)})}
    ,dr(r){r.line(r.H*.25,{s:OC,w:4});r.line(r.H*.82,{s:OC,w:2})}},
  {k:'moustiers-fabelvoegel',n:'Moustiers, Fabelvögel',g:1,b:W,d(s){const f=s.f;s.rep(170*f,(x,i)=>{bird(s,x,s.H*.53,f*1.02,{a:'#e9b858',b:'#7f9b62',tail:'#7f9b62',line:MN,ground:'#7f9b62',leaf:GR},i%2?-1:1);s.p(join('M0 26Q3 0 0-20',tf(leaf,0,-14,.6),tf(leaf,0,0,.5,-50),tf(leaf,0,0,.5,50),tf(leaf,0,14,.45,-65),tf(leaf,0,14,.45,65)),{f:GR,s:MN,w:1.6},x+85*f,s.H*.62,f);s.p('M-14 0Q-6-12 0 0Q6-12 14 0Q6-4 0 6Q-6-4-14 0Z',{f:OC,s:MN,w:1.6},x+82*f,s.H*.18,f)})}
    ,dr(r){r.line(r.H*.8,{s:MN,w:2});r.rep(44*r.f+3,x=>r.p(join(tf(petals5,0,0,.5),'M12 4Q22-8 32 2'),{f:'#e9b858',s:MN,w:1.5},x,r.H*.42,r.f))}},
  {k:'apt-marmoriert',n:'Apt, marmoriert',g:1,b:'#dcae6c',r:'#c88a4c',d(s,r){const cs=['#8c4a2c','#f0d6a0','#b8713c','#5e3222','#e5bd7c','#a45a34'];for(let i=0;i<17;i++){const a=r()*6,b=r()*6,k=s.u;s.wave(x=>i*s.E/15-8+k*(11*Math.sin(x/(34*k)+a*.3+i*.35)+7*Math.sin(x/(15*k)+b*.4+i*.6)+3*Math.sin(x/(6*k)+i)),{f:cs[i%6]},s.E+30)}},
    dr(r){const cs=['#8c4a2c','#f0d6a0','#a45a34','#dcae6c'];for(let i=0;i<6;i++)r.wave(x=>i*r.H/5-4+r.u*(5*Math.sin(x/24+i*.5)+3*Math.sin(x/10+i)),{f:cs[i%4]},r.H+20)}},
  {k:'vallauris-jaspe',n:'Vallauris, Jaspé',g:1,b:'#e8c069',r:'#d9a845',d(s,r){s.scatter(r,s.id===2?300:210,(x,y)=>{const c=['#5b321f','#4d8250','#f6e3ac','#a34a28','#c98a35'][Math.floor(r()*5)],a=r()*9,b=6+r()*8;s.p(`M${-14-a} 2C${-8} ${-b}-2 ${-b*.6} 2 -1C8 ${b*.5} 12 ${b*.2} ${15+a} -3C12 ${b*.9} 4 ${b} -2 4C-6 0-10 1 ${-14-a} 2Z`,{f:c},x,y,(.7+r()*.85)*s.u,r()*44-22+18*Math.sin(x/(40*s.u)))});speck(s,r,80,['#5b321f','#f6e3ac'])}},
  {k:'aubagne-zikaden',n:'Aubagne, Zikaden',g:1,b:SU,r:SU,d(s){s.rep(128*s.f,(x,i)=>cicada(s,x,s.H*.5,s.f*1.12,i%2?14:-10,{...cicadaCols('#7a8a4a','#f6e6b4','#40291c'),shadow:'#7b4a12'}))}
    ,dr(r){r.line(r.H*.8,{s:'#7a8a4a',w:4})}},
  {k:'olivenzweig',n:'Olivenzweig',g:1,b:'#f2cf6b',r:'#f2cf6b',d(s){const c={stem:'#5c4a2a',leaf:'#6f8047',leaf2:'#93a062',fruit:'#3d2b3a'};s.rep(132*s.f,(x,i)=>olive(s,x,s.H*.52,s.f,i%2?-6:8,c));s.line(s.H*.96,{s:'#6f8047',w:5})},dr(r){r.band(r.H*.62,r.H*.82,{f:'#6f8047'})}},
  {k:'indienne',n:'Indienne',g:1,b:'#a8352b',r:'#d9992f',d(s){const u=s.u*1.22;s.grid(62*u,66*u,(x,y,i,j)=>{s.p(boteh,{f:SU,s:NI,w:2},x,y,.5*u,12,j%2?-1:1);s.p(boteh,{f:'#3f7a80'},x,y+3*u,.28*u,12,j%2?-1:1);s.p(petals5,{f:W},x+31*u,y+4*u,.3*u);s.p(oval(0,0,2.5),{f:SU},x+31*u,y+4*u,u)},.5)}
    ,dr(r){r.rep(22*r.f+3,x=>r.p(tf(petals5,0,0,.34),{f:'#a8352b'},x,r.H*.5,r.f))}},
  // Geometrisch
  {k:'zickzack',n:'Zickzack',g:2,b:CR,r:SE,d(s){const z=(y,c,h)=>{const a=[],b=[];s.rep(22*s.u,(x,i)=>{const q=(i%2?14:0)*s.u;a.push([x,y+q]);b.unshift([x,y+q+h])});s.p(poly([...a,...b]),{f:c})};[SE,OC,NI].forEach((c,i)=>{for(let y=(8+i*22)*s.u;y<s.E+20;y+=66*s.u)z(y,c,10*s.u)})}},
  {k:'harlekin',n:'Harlekin',g:2,b:'#f1e2bf',r:NI,d(s){const u=s.u;s.grid(44*u,36*u,(x,y,i,j)=>s.p('M0-36L22 0L0 36L-22 0Z',{f:[RD,'#f1e2bf',SU,NI,'#f1e2bf',SE][((i*2+j)%6+6)%6]},x,y-18*u,u),.5)}},
  {k:'schachbrett',n:'Schachbrett',g:2,b:'#f3ead2',r:'#f3ead2',d(s){const u=30*s.u;s.grid(2*u,u,(x,y)=>s.p('M-15-15L15-15L15 15L-15 15Z',{f:'#4f6f8c'},x,y,s.u),.5)},dr(r){r.band(r.H*.6,r.H,{f:'#4f6f8c'})}},
  {k:'dreiecke',n:'Dreiecke',g:2,b:'#efd9ae',r:TC,m:1,d(s){const u=s.u;s.grid(36*u,32*u,(x,y,i,j)=>{s.p('M0-15L17 15L-17 15Z',{f:[TC,OL,'#8b4a35',SU][((i*3+j)%4+4)%4]},x,y,u)},.5)}},
  {k:'dachziegel',n:'Dachziegel',g:2,b:'#c9683f',r:'#a94f31',m:1,d(s){scales(s,['#d67a4b','#c05c38','#e39a66','#b04f33'],'#74331f',34)}},
  {k:'kreise',n:'Kreise',g:2,b:'#e9efe4',r:'#5b8f93',d(s){const u=s.u*(s.id===2?1.35:1);s.grid(46*u,23*u,(x,y)=>{s.p(oval(0,0,31),{f:'#e9efe4'},x,y,u);s.p(oval(0,0,21),{s:'#5b8f93',w:8.5},x,y,u);s.p(oval(0,0,8.5),{f:OC},x,y,u)},.5)}},
  {k:'zementfliese',n:'Zementfliese',g:2,b:'#ece2cb',r:'#5d7886',m:1,d(s){const u=s.u*.95;s.grid(56*u,56*u,(x,y)=>{s.p('M-28-28L28-28L28 28L-28 28Z',{f:'#ece2cb',s:'#b9ad93',w:1.4},x,y,u);for(const r of [0,90,180,270])s.p('M-28-28L-10-28Q-10-10-28-10Z',{f:'#b5573d'},x,y,u,r);s.p(star(8,22,10),{f:'#5d7886'},x,y,u);s.p(star(4,11,4),{f:'#ecc870'},x,y,u)})}},
  {k:'maeander',n:'Mäander',g:2,b:'#c4703f',r:'#2f2422',m:1,d(s){const f=s.f*1.15,m=(y)=>s.rep(56*f,x=>s.p('M-28 22L-28-22L20-22L20 12L-10 12L-10-6L4-6M28 22L-28 22',{s:'#2f2422',w:7*f/Math.sqrt(s.u)},x,y,f));s.line(s.H*.1,{s:'#2f2422',w:3});m(s.H*.47);s.line(s.H*.84,{s:'#2f2422',w:3})}},
  {k:'pyjama',n:'Pyjama',g:2,b:'#fbf3dc',r:SU,d(s){const u=s.u;s.rep(30*u,(x,i)=>s.p(`M${-6*u} -9L${6*u} -9L${5*u} ${s.E+9}L${-5*u} ${s.E+9}Z`,{f:i%2?SU:'#3b6ea5'},x))}},
  {k:'wabe',n:'Wabe',g:2,b:'#d59a2d',r:'#8a5a1c',d(s){const u=s.u;s.grid(42*u,36*u,(x,y,i,j)=>{s.p(poly([0,1,2,3,4,5].map(k=>[21*Math.sin(k*Math.PI/3),-21*Math.cos(k*Math.PI/3)])),{f:['#e9b445','#d59a2d','#f4d077'][((i+j*2)%3+3)%3],s:'#7d4e16',w:3},x,y,u);if((i*5+j*3)%7===0)s.p(oval(0,0,9),{f:'#7d4e16'},x,y,u)},.5)}},
  // Grafisch
  {k:'sonnengesicht',n:'Sonnengesicht',g:3,b:'#5f9fb0',r:'#f2c14e',d(s){s.rep(156*s.f,x=>sunFace(s,x,s.H*.5,s.f*1.08,{ray:SU,face:'#f8d978',line:'#5d3218',cheek:'#e28a4a'}));s.rep(156*s.f,x=>s.p(join(star(4,13,4),tf(star(4,8,3),-8,40),tf(star(4,8,3),8,-40)),{f:W},x,s.H*.5,s.f),.5)}},
  {k:'fischschwarm',n:'Fischschwarm',g:3,b:'#2f6f88',r:'#f0e6cc',d(s){const u=s.u;s.grid(96*u,42*u,(x,y,i,j)=>{const c=[W,SU,'#e88f5c'][((i+j)%3+3)%3],fx=j%2?-1:1,p=(d,st)=>s.p(d,st,x,y,.8*u,0,fx);p('M-40 0L-60-15L-54 0L-60 15Z',{f:c});p(fishBody,{f:c});p('M-24-11Q-17 0-24 11M-12-14Q-4 0-12 14M0-15Q8 0 0 15',{s:'#2f6f88',w:3});p(oval(21,-3,3.6),{f:'#1d3b4d'})},.5)}},
  {k:'zitronen',n:'Zitronen',g:3,b:'#dfe9e6',r:'#4a7fa6',d(s){const u=s.u,c={a:'#f5cf3f',line:'#a8751b',leaf:'#4f7c4b',leaf2:'#79a05c'};s.grid(82*u,68*u,(x,y,i,j)=>{lemon(s,x,y,.84*u,(i%2?24:-20)+j*9,c);s.p(petals5,{f:'#fff',s:'#4a7fa6',w:1.4},x+41*u,y-2*u,.42*u);s.p(oval(0,0,3),{f:SU},x+41*u,y-2*u,u)},.5)}},
  {k:'lavendelfeld',n:'Lavendelfeld',g:3,b:'#f6d79c',r:'#f0c274',d(s){const H=s.H,u=s.u;s.p(oval(0,0,20),{f:'#ef8f4c'},60*u,H*.24,u);s.wave(x=>H*(.36+.07*Math.sin(x/(60*u))),{f:'#b9a6c4'},s.E+9);s.wave(x=>H*(.46+.05*Math.sin(x/(44*u)+2)),{f:'#8f9c62'},s.E+9)
      s.wave(()=>H*.52,{f:'#a8b070'},s.E+9);const n=Math.ceil(s.L/(13*u));for(let i=-n;i<=n;i++){const a=i*13*u,b=i*46*u,w=5*u,v=15*u;s.p(`M${a-w} ${H*.52}L${a+w} ${H*.52}L${b+v} ${s.E+9}L${b-v} ${s.E+9}Z`,{f:i%2?'#7f6db0':'#9583c2'});for(let k=.1;k<1;k+=s.id===2?.3:.16)s.p(oval(0,0,4+7*k,3+4*k),{f:i%2?'#a99ad2':'#6b5a9e'},a+(b-a)*k,H*.52+(s.E-H*.52)*k,u)}}},
  {k:'zypressen',n:'Zypressen',g:3,b:'#cfe0dc',r:'#e0a34c',d(s){const H=s.H,u=s.f;s.wave(x=>H*(.46+.1*Math.sin(x/(70*u)+1)),{f:'#8fb0ae'},s.E+9);s.wave(x=>H*(.62+.07*Math.sin(x/(52*u))),{f:'#e5b45c'},s.E+9);s.wave(x=>H*(.8+.05*Math.sin(x/(38*u)+2)),{f:'#c9793f'},s.E+9)
      s.rep(46*u,(x,i)=>s.p('M0 40C-13 26-10-24 0-58C10-24 13 26 0 40Z',{f:i%3?'#2f5b46':'#45745a'},x+(i%2)*9*u,H*(.6+(i%3)*.05),u*(.72+((i*7%4+4)%4)*.14)));s.rep(170*u,x=>{s.p('M-20 20L-20-2L20-2L20 20Z',{f:'#f7ead0'},x,H*.78,u);s.p('M-25-1L0-17L25-1Z',{f:'#b34f33'},x,H*.78,u);s.p('M-5 20L-5 7L5 7L5 20Z',{f:'#4a7fa6'},x,H*.78,u)},.32)}},
  {k:'zikaden-druck',n:'Zikaden, Druck',g:3,b:'#e8ecd9',r:'#2f5b52',d(s){const u=s.u,c={body:'#2f5b52',back:'#2f5b52',wing:'#a9c4a4',line:'#2f5b52',vein:'#2f5b52',mark:'#e8ecd9',eye:'#e28a4a',lite:true};s.grid(78*u,84*u,(x,y,i,j)=>cicada(s,x,y-6*u,.62*u,(j%2?180:0)+(i%2?16:-16),c),.5)}},
  {k:'scherenschnitt',n:'Scherenschnitt',g:3,b:'#f7eeda',r:'#2d62a3',m:1,d(s){const u=s.u,k='M0 46C-6 30-26 40-34 26C-22 22-14 18-12 8C-28 14-40 4-40-10C-28-6-18-6-12-12C-24-18-28-32-20-42C-12-32-6-28-2-28C-4-40 4-50 14-52C14-40 12-32 8-26C18-28 28-24 34-14C24-10 16-8 10-4C22-2 34 6 34 18C22 16 14 14 8 14C14 22 12 38 0 46Z';s.grid(72*u,82*u,(x,y,i,j)=>s.p(k,{f:['#2d62a3','#e2703d','#2f8f73','#f0b83a','#c7487a'][((i*2+j)%5+5)%5]},x,y,.8*u,i*47+j*30),.5)}},
  {k:'mohn',n:'Mohn',g:3,b:'#f3e6c8',r:'#c9402f',d(s){const f=s.f;s.rep(50*f,(x,i)=>{const y=s.H*[.34,.56,.42][((i%3)+3)%3];s.p(poly(curve([[x,y],[x+7*f,(y+s.H)/2],[x-3*f,s.E+8]],6),false),{s:'#5f7a45',w:3});s.p(tf(leaf,0,0,.8,i%2?38:-38),{f:'#5f7a45'},x,s.H*.96,f);s.p('M0 20C-26 22-36 2-28-14C-18-26-6-20 0-16C8-24 24-24 30-10C34 6 22 22 0 20Z',{f:'#d8432f'},x,y,f);s.p('M0 18C-8 8-8-4 0-16M-26-6C-18 4-8 8 0 8C10 8 20 4 28-6',{s:'#9c2a22',w:2},x,y,f);s.p(oval(0,4,7,6),{f:'#2d1c1c'},x,y,f)})}},
  {k:'schwalben',n:'Schwalben',g:3,b:'#eaf0ec',r:'#27456b',d(s){const u=s.u;s.grid(112*u,72*u,(x,y,i,j)=>{s.p(swallow,{f:'#27456b'},x,y-6*u,.62*u,i%2?-22:12,j%2?-1:1);s.p('M-8-14C-14-18-10-22-14-21Z',{f:'#d06a48'},x,y,u)},.5);s.wave(x=>s.H*.12+4*Math.sin(x/30),{s:'#d06a48',w:3})}},
  {k:'gesichter',n:'Gesichter',g:3,b:'#f4e8cf',r:'#1f1b1c',m:1,d(s){s.rep(106*s.f,(x,i)=>{const f=s.f*1.06,y=s.H*.5,k=i%2?-1:1;s.p(oval(-4,2,36,54),{f:['#e6a27a','#8fb3ac','#efc562'][((i%3)+3)%3]},x,y,f,8*k);s.p('M-34-14C-26-28-12-26-4-16L-6 12C-4 20 6 20 10 14M10-18C18-28 32-26 38-16M-30-6C-22-16-12-14-6-6C-14 2-24 2-30-6ZM12-6C18-16 30-14 34-6C28 2 18 2 12-6ZM-14 34C-6 26 0 32 4 28C10 26 16 28 22 34C12 42-4 44-14 34ZM-14 34Q4 36 22 34',{s:'#1f1b1c',w:3},x,y,f,0,k);s.p(join(oval(-18,-6,3.4),oval(23,-6,3.4)),{f:'#1f1b1c'},x,y,f,0,k)})}},
  // Wild
  {k:'farbspritzer',n:'Farbspritzer',g:4,b:'#fbf4e2',r:'#24282f',d(s,r){const c=['#d8432f','#2d62a3',SU,'#24282f','#2f8f73','#c7487a'];s.scatter(r,s.id===2?56:36,(x,y,i)=>{const k=(.4+r()*1.1)*s.u,f=c[i%6],n=9;s.p([oval(0,0,12,10),...Array.from({length:n-4},(_,q)=>{const a=q*1.26+r(),l=8+r()*4;return oval(Math.cos(a)*l,Math.sin(a)*l,3+r()*5)})].flat(),{f},x,y,k);for(let q=0;q<3;q++){const a=r()*6.3,l=22+r()*20;s.p(oval(Math.cos(a)*l,Math.sin(a)*l,1.5+r()*3.5),{f},x,y,k)}if(i%3===0)s.p(poly([[0,0],[1,40+r()*40]],false),{s:f,w:3.6},x,y,k)})}},
  {k:'mistral',n:'Mistral',g:4,b:'#2c4f86',r:'#e3b23c',d(s){const u=s.u*(s.id===2?1.3:1),cs=['#6fa3c7','#f0d27a','#a9cbd6','#3b6ea5'];s.grid(32*u,13*u,(x,y,i,j)=>s.p('M-13 0Q0-8 14 0',{s:cs[((i+j*3)%4+4)%4],w:4.4},x,y+7*u*Math.sin(x/(26*u)),u,20*Math.cos(x/(26*u))),.5);s.grid(118*u,78*u,(x,y,i,j)=>{s.p(oval(0,0,33),{f:'#2c4f86'},x,y,u);for(let k=0;k<3;k++)s.p([['M',5*Math.cos(k*2.09),5*Math.sin(k*2.09)],...[1,2,3].map(q=>{const at=(a,l)=>[Math.cos(a+k*2.09)*l,Math.sin(a+k*2.09)*l];return ['Q',...at(q*1.45-.72,(q*9.2)*1.12),...at(q*1.45,5+q*9)]})],{s:cs[k],w:5.4},x,y,u);s.p(oval(0,0,6),{f:'#f7e08c'},x,y,u)},.5)}},
  {k:'tiger',n:'Tiger',g:4,b:'#e8923a',r:'#271a17',d(s){const u=s.u;s.grid(66*u,25*u,(x,y,i,j)=>{const w=((i*13+j*7)%5+5)%5;s.p(`M-34 ${w-4}C-18-12 0 ${-4+w} 12-7C20-10 28-6 34 0C22-1 16 5 6 7C-8 9-20 2-34 ${w-4}Z`,{f:'#271a17'},x,y+6*u*Math.sin(i*2.1+j),u,(i%2?10:-10))},.5)}},
  {k:'lava',n:'Lava',g:4,b:'#2b2324',r:'#1f191b',m:1,d(s,r){const u=s.u,g=[];s.grid(48*u,38*u,(x,y)=>g.push([x+(r()-.5)*12*u,y+(r()-.5)*10*u]),.5);s.band(-9,s.E+9,{f:'#ef6a24'});for(const [x,y] of g){const n=7,a=r()*6;const q=[...Array(n)].map((_,i)=>{const t=a+i/n*6.283,l=(18+r()*6);return [Math.cos(t)*l*1.12,Math.sin(t)*l*.88]});s.p(poly(q),{f:'#2b2324',s:'#ffbf3f',w:2},x,y,u);s.p(poly(q),{f:'#463a39',o:.6},x-2*u,y-3*u,.55*u)}}},
  {k:'krake',n:'Krake',g:4,b:'#d7e4dc',r:'#2f6a78',d(s){const u=s.u;s.grid(40*u,26*u,(x,y)=>s.p('M-14 0Q-7-8 0 0T14 0',{s:'#a5c6c2',w:2.4},x,y,u),.5);s.rep(292*s.f,x=>octopus(s,x,s.H*.43,s.f*1.06,{a:'#c9503c',b:'#f3b489',line:'#5a1d1c'}))}},
  {k:'flammen',n:'Flammen',g:4,b:'#3a1d22',r:'#f2b53a',d(s){const f=s.f,F='M0 10C-34 6-32-30-14-52C-14-36-6-34-4-44C-4-66 6-84 18-98C14-76 26-64 30-44C36-20 28 8 0 10Z';[['#a72d25',1.55,36],['#e2622a',1.15,33],['#f7b538',.72,33],['#fff0b0',.36,33]].forEach(([c,k,st])=>s.rep(st*1.25*f,(x,i)=>s.p(F,{f:c},x,(s.id===2?s.H*1.12:s.E)+4*f,f*k*(i%2?1:.8),0,i%3?1:-1),(k*3)%1));if(s.id===2)s.band(s.H*1.12,s.E+9,{f:'#fff0b0'})}},
  {k:'sternennacht',n:'Sternennacht',g:4,b:'#1f2a52',r:'#d7a83e',d(s,r){speck(s,r,140,['#f4e6b0','#8fa3d6'],1.4);s.scatter(r,22,(x,y)=>s.p(star(r()<.5?4:8,12,3),{f:'#f5d572'},x,y,(.4+r()*.8)*s.u));s.rep(220*s.f,x=>{s.p('M10-34C-22-34-36-10-30 12C-22 36 8 42 26 24C4 26-14 14-14-6C-14-20-4-30 10-34Z',{f:'#f5d572',s:'#fff2c0',w:2},x,s.H*.5,s.f)},.15)}},
  {k:'dschungelaugen',n:'Dschungelaugen',g:4,b:'#16342f',r:'#0f2622',d(s,r){const u=s.u,c=['#2f7a4f','#1f5c46','#5fa35a','#8abf5f','#27694f'];s.scatter(r,s.id===2?330:95,(x,y,i)=>{s.p(leaf,{f:c[i%5]},x,y+20*u,(.7+r()*.7)*u,r()*140-70);});s.grid(104*u,72*u,(x,y,i,j)=>{const q=i%2?SU:'#ef7d4b';s.p('M-21 0Q-11-11-1 0Q-11 8-21 0ZM5 0Q15-11 25 0Q15 8 5 0Z',{f:q,s:'#0a1a17',w:3.4},x,y,u);s.p(join(oval(-11,-1,2,5),oval(15,-1,2,5)),{f:'#0a1a17'},x,y,u)},.5)}},
  {k:'kintsugi',n:'Kintsugi',g:4,b:'#27424a',d(s,r){const g=(p,w)=>s.p(poly(p,false),{s:'#e2b54a',w}),f=s.f;s.rep(150*f,(x)=>{let y=-4,p=[[x,y]],q=x;const br=[];while(y<s.E){q+=(r()-.5)*46*f;y+=(16+r()*18)*f;p.push([q,y]);br.push([q,y])}g(p,5);br.forEach(([a,b],i)=>{if(i%2)return;const k=i%4?1:-1,e=[[a,b]];for(let t=0;t<3;t++){a+=k*(16+r()*18)*f;b+=(r()-.35)*30*f;e.push([a,b])}g(e,3.4)})})},dr(r){r.rep(150*r.f+40,x=>r.p(poly([[0,-2],[9,18],[1,30],[7,52]],false),{s:'#e2b54a',w:4},x,0,r.f))}},
  {k:'zebra-welle',n:'Zebra-Welle',g:4,b:'#fbf4e4',r:'#c7487a',d(s){const u=s.u;for(let y=0,i=0;y<s.E+40;y+=17*u,i++)s.p((()=>{const a=[],b=[];for(let x=-s.L;x<=s.L+1;x+=7){const q=y+u*(13*Math.sin(x/(31*u))+6*Math.sin(x/(13*u)+y/(30*u)));a.push([x,q]);b.unshift([x,q+u*(8+3.5*Math.sin(x/(22*u)+i))])}return poly([...a,...b])})(),{f:'#1d1b20'})}},
  // Bonus
  {k:'drache-wach',n:'Drache, wach',g:5,b:'#e9cf97',r:'#d9b673',d(s){if(s.id<2)scales(s,['#4c9a78','#3a8468','#5fae86'],'#1f4a3d',36)},x:dragonWake,c:dragonCols('#46977a','#efd593','#d8683a','#1d4438')},
  {k:'drache-schlafend',n:'Drache, schlafend',g:5,b:'#f3ecdb',r:'#e7dcc3',d(s){if(s.id<2)scales(s,['#4a74ad','#3c639a','#6e94c4'],'#22395f',36)},x:dragonSleep,c:dragonCols('#4f7cb8','#f2e6c6','#e2ab3c','#20365c')},
  {k:'tarasque-von-tarascon',n:'Tarasque von Tarascon',g:5,b:'#7d8a52',r:'#69763f',d(s){const u=s.u;if(s.id<2)s.grid(50*u,46*u,(x,y,i,j)=>{s.p(poly([0,1,2,3,4,5].map(k=>[26*Math.sin(k*Math.PI/3),-26*Math.cos(k*Math.PI/3)])),{f:'#a45a34',s:'#4a2417',w:3},x,y,u);s.p('M-13 6L0-17L13 6L0 13Z',{f:'#e3b05a',s:'#4a2417',w:2},x,y,u);s.p('M0-17L13 6L0 13Z',{f:'#b9762f'},x,y,u)},.5)},x:dragonWake,c:{...dragonCols('#b9642f','#f0cf86','#8a9a4c','#46200f'),mane:'#e9b84e'},flip:1},
  {k:'zikaden-relief',n:'Zikaden, Relief',g:5,b:'#7fb0ac',r:'#6b9f9d',d(s){if(s.id===2)return;[[-.36,.38,-22],[.36,.34,20],[.02,.6,-168]].slice(0,s.id?2:3).forEach(([x,y,r])=>cicada(s,x*s.L,s.H*y,s.f*(s.id?1.05:.74),r,{...cicadaCols('#d79a3c','#f8ecc6','#4a2a18'),shadow:'#1f4a4c'}))},top(form){ // Zikaden sitzen auf dem Schalenrand
      const flat={...surface(form),out:[]};let svg='';flat.p=(d,st,x=0,y=0,sc=1,rot=0,fx=1)=>{svg+=raw(tf(d,x,y,sc,rot,fx),st.f??'none',st.s??'',st.w??0,st.o??1)}
      const c={...cicadaCols('#d79a3c','#f8ecc6','#4a2a18'),shadow:'#1f4a4c'};if(form.id===2){cicada(flat,-118,48,.72,-28,c);cicada(flat,128,46,.72,36,c);cicada(flat,18,62,.72,-8,c)}return svg}},
  {k:'mauergecko',n:'Mauergecko',g:5,b:'#f0dfb8',r:'#d9794b',m:1,d(s,r){speck(s,r,70,['#c9a874']);if(s.id<2){gecko(s,-.2*s.L,s.H*.46,s.f*.92,-18,{a:'#8d9a62',b:'#e8d28c',line:'#3d3a22'});gecko(s,.42*s.L,s.H*.5,s.f*.8,156,{a:'#b0835a',b:'#f0d9a8',line:'#46301f'})}else{gecko(s,-.3*s.L,s.H*.62,.44,82,{a:'#8d9a62',b:'#e8d28c',line:'#3d3a22'});gecko(s,.3*s.L,s.H*.62,.44,-82,{a:'#b0835a',b:'#f0d9a8',line:'#46301f'})}}}
]

// ---------- Zusammenbau ----------
const potDefs=()=>`<linearGradient id="dkShade"><stop stop-color="#2a120a" stop-opacity=".42"/><stop offset=".17" stop-color="#fff4d6" stop-opacity=".34"/><stop offset=".45" stop-color="#fff4d6" stop-opacity="0"/><stop offset=".9" stop-color="#2a120a" stop-opacity=".4"/><stop offset="1" stop-color="#2a120a" stop-opacity=".22"/></linearGradient>
  <linearGradient id="clay"><stop stop-color="#b65a38"/><stop offset=".18" stop-color="#f49c63"/><stop offset=".48" stop-color="#e8804d"/><stop offset=".9" stop-color="#aa492f"/><stop offset="1" stop-color="#c56642"/></linearGradient>
  <linearGradient id="ochre"><stop stop-color="#ae592f"/><stop offset=".23" stop-color="#ffbe71"/><stop offset=".58" stop-color="#efa059"/><stop offset=".91" stop-color="#b66036"/><stop offset="1" stop-color="#cd7944"/></linearGradient>
  <linearGradient id="glaze"><stop stop-color="#3d6f77"/><stop offset=".2" stop-color="#9cc9c2"/><stop offset=".5" stop-color="#6ba5a3"/><stop offset=".9" stop-color="#35636d"/><stop offset="1" stop-color="#4d8389"/></linearGradient>
  <filter id="dkSoft"><feGaussianBlur stdDeviation="8"/></filter>`
  +potForms.map(f=>`<clipPath id="dkBody${f.id}"><path d="${f.body}"/></clipPath><clipPath id="dkEdge${f.id}"><path d="${f.edge}"/></clipPath>`).join('')
function drawPot(index,design,soil='#694029'){
  if(design.art)return {back:design.art[index],front:''}
  const form=potForms[index],rnd=rng(index*97+design.n.length*31+design.b.charCodeAt(2)),s=surface(form),r=surface({...form.rim,id:form.id})
  const rim=design.r??design.b,line=dark(design.b,.62),rimLine=dark(rim,.62)
  design.d?.(s,rnd);design.dr?.(r,rnd)
  const side=z=>design.flip?`<g transform="scale(-1 1)">${z}</g>`:z
  const [sx,sy,srx,sry]=form.shadow,[lx,ly,lc]=form.lip,beast=index===2?design.x:null
  const back=`<ellipse cx="${sx}" cy="${sy}" rx="${srx}" ry="${sry}" filter="url(#dkSoft)" fill="#73452b" opacity=".34"/>
    ${beast?side(beast.under(design.c)):''}
    ${form.foot?`<path d="${form.foot}" fill="${design.b}" stroke="${line}" stroke-width="4"/><path d="${form.foot}" fill="url(#dkShade)"/><path d="M-88 84Q0 116 88 84L86 100Q0 122-86 100Z" fill="#2a120a" opacity=".22"/>`:''}
    <path d="${form.body}" fill="${design.b}"/><g clip-path="url(#dkBody${index})">${s.svg()}<path d="${form.dark}" fill="#2a120a" opacity=".18"/></g>
    <path d="${form.body}" fill="url(#dkShade)" stroke="${line}" stroke-width="4"/>
    <path d="${form.edge}" fill="${rim}"/><g clip-path="url(#dkEdge${index})">${r.svg()}</g><path d="${form.edge}" fill="url(#dkShade)" stroke="${rimLine}" stroke-width="4"/>
    <ellipse cy="${lc}" rx="${lx}" ry="${ly}" fill="${light(rim,.38)}" stroke="${rimLine}" stroke-width="4"/>
    <ellipse cy="${lc}" rx="${form.soil[0]}" ry="${form.soil[1]}" fill="${soil}" stroke="${rimLine}" stroke-width="4"/>`
  const front=`<path d="${form.gloss}" fill="none" stroke="#fffaf0" stroke-width="${design.m?3:5}" stroke-linecap="round" opacity="${design.m?.28:.62}"/>
    ${design.top?.(form)??''}${beast?side(beast.over(design.c)):''}`
  return {back,front}
}
const potPicture=(index,design)=>Object.values(drawPot(index,design)).join('')
return {potDesigns,potGroups,potDefs,drawPot,potPicture}
})()
