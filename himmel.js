// Die Himmelsuhr verschiebt nur die Darstellung, nie Date.now oder den Spielstand.
;(()=>{
 const key=prefKey+':himmel'
 const prefs=readOption(key)
 const latitude=$('latitude'),longitude=$('longitude')
 const figures=$('figures'),slider=$('skyShift'),panel=$('skyPanel')
 const clock=$('skyClock'),freezeDuration=3*60*60*1000
 const valid=(n,bound)=>Number.isFinite(n)&&Math.abs(n)<=bound
 const cham={lat:47.2026,lon:8.44803}
 latitude.value=valid(prefs.lat,90)?prefs.lat:cham.lat
 longitude.value=valid(prefs.lon,180)?prefs.lon:cham.lon
 figures.checked=prefs.lines===true
 const names={And:'Andromeda',Aqr:'Wassermann',Aql:'Adler',Ari:'Widder',Aur:'Fuhrmann',
   Boo:'Bärenhüter',Cnc:'Krebs',CMa:'Grosser Hund',CMi:'Kleiner Hund',Cap:'Steinbock',
   Cas:'Kassiopeia',CrB:'Nördliche Krone',Crv:'Rabe',Cyg:'Schwan',Del:'Delfin',
   Gem:'Zwillinge',Her:'Herkules',Leo:'Löwe',Lep:'Hase',Lib:'Waage',Lyr:'Leier',
   Oph:'Schlangenträger',Ori:'Orion',Peg:'Pegasus',Per:'Perseus',Psc:'Fische',
   Sgr:'Schütze',Sco:'Skorpion',Tau:'Stier',Tri:'Dreieck',UMa:'Grosser Bär',Vir:'Jungfrau'}
 const time=new Intl.DateTimeFormat('de-CH',{hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
 const date=new Intl.DateTimeFormat('de-CH',{weekday:'short',day:'2-digit',month:'2-digit'})
 let sky,pan=0,frame
 let frozenAt=null
 // Feste Himmelszeit der lokalen Tiervorschau. Der Regler hebt sie auf.
 let previewAt=null
 function tint(a,b,t){
   return a.map((v,i)=>Math.round(v+(b[i]-v)*t))
 }
 function illuminate(){
   const {day,dusk,moon}=sky
   const color=(night,twilight,bright)=>'rgb('+tint(tint(night,bright,day),twilight,dusk)+')'
   $('zenith').setAttribute('stop-color',color([5,12,38],[35,43,88],[65,144,192]))
   $('skyMid').setAttribute('stop-color',color([13,30,70],[142,92,133],[142,197,200]))
   $('skyLow').setAttribute('stop-color',color([24,51,95],[255,158,92],[255,237,194]))
   $('clouds').style.opacity=.05+.95*day
   const glow=moon.fraction*Math.max(0,moon.up)
   const light=.32+.68*day+(1-day)*(.11*glow+.12*dusk)
   $('shade').setAttribute('fill',color([1,36,100],[111,51,77],[238,173,99]))
   $('shade').setAttribute('opacity',1-light)
   $('objects').style.filter=day===1?'':`brightness(${.38+.62*light}) saturate(${.58+.42*day})`
   document.body.style.backgroundColor=color([18,41,74],[119,98,77],[161,182,107])
 }
 function lunarDisc(x,y){
   const {fraction,angle}=sky.moon
   if(fraction<.005)return ''
   const radius=15
   const arc=radius*(1-2*fraction)
   return `<g transform="translate(${x} ${y}) rotate(${angle})">
    <circle r="45" fill="url(#moonAura)" opacity="${fraction}"/>
    <circle r="15" fill="#506485" opacity="${.75*(1-sky.day)}"/>
    <path fill="#fff4ce" d="M0 -15A15 15 0 0 1 0 15A${Math.abs(arc)} 15 0 0 ${arc<0?1:0} 0 -15Z"/>
   </g>`
 }
 function render(){
   frame=0
   const {sun,moon,lights,stars}=sky
   const expanded=pan>180,opening=firmament.fade(0,520,pan)
   const place=v=>firmament.project(v,opening)
   const positions=stars.map(place)
   const labels=[]
   let html=''
   function label(x,y,text,planet=false){
     if(x<45||x>1155||y>81||y+pan<60||labels.some(p=>Math.abs(p.x-x)<95&&Math.abs(p.y-y)<21))return
     labels.push({x,y})
     html+=`<text x="${x}" y="${y}" fill="${planet?'#fff3bd':'#b4cfea'}" stroke="#152343" stroke-width="2" paint-order="stroke" font-size="${planet?16:14}" text-anchor="middle">${text}</text>`
   }
   if(figures.checked && sun.alt< -5){
     for(const [id,paths] of Object.entries(starFigures)){
       let d='',points=[]
       for(const path of paths){
         let prev
         for(const i of path){
           const p=positions[i]
           if(p&&prev){
             d+=`M${prev.x} ${prev.y}L${p.x} ${p.y}`
             points.push(prev,p)
           }
           prev=p
         }
       }
       if(!d)continue
       html+=`<path d="${d}" stroke="#a5cafa" opacity="${.36*firmament.fade(-5,-12,sun.alt)}" stroke-width=".9" fill="none"/>`
       if(expanded&&points.length>=4){
         const x=points.reduce((n,p)=>n+p.x,0)/points.length
         label(x,Math.max(...points.map(p=>p.y))+19,names[id])
       }
     }
   }
   positions.forEach(({x,y},i)=>{
     const {opacity,mag}=stars[i]
     const r=Math.max(.62,1.9-.31*mag)
     if(mag<1.6)html+=`<circle cx="${x}" cy="${y}" r="${r*3}" fill="url(#moonAura)" opacity="${opacity}"/>`
     html+=`<circle cx="${x}" cy="${y}" r="${r}" fill="#fffae5" opacity="${opacity}"/>`
   })
   for(const v of lights){
     const {x,y}=place(v)
     html+=`<g opacity="${v.opacity}"><circle cx="${x}" cy="${y}" r="10" fill="url(#moonAura)"/><circle cx="${x}" cy="${y}" r="${2.8-v.mag*.24}" fill="${v.name==='Mars'?'#ffb28a':'#fff1bf'}"/></g>`
     if(expanded&&v.opacity>.55)label(x,y-12,v.label,true)
   }
   if(sun.visible){
     const {x,y}=place(sun)
     html+=`<circle cx="${x}" cy="${y}" r="92" fill="url(#sunAura)"/><circle cx="${x}" cy="${y}" r="23" fill="#fff7cf"/>`
   }
   if(moon.visible){
     const {x,y}=place(moon)
     html+=lunarDisc(x,y)
   }
   if(expanded){
     for(const [x,t] of [[46,'O'],[600,'S'],[1154,'W']]){
       html+=`<text x="${x}" y="79" font-size="17" text-anchor="middle" fill="${sky.day>.5?'#486775':'#fff0cf'}">${t}</text>`
     }
   }
   $('heavens').innerHTML=html
   $('skyView').textContent=expanded?'Zum Garten':'Mehr Himmel'
 }
 function refresh(){
   const now=Date.now()
   if(frozenAt!==null&&now-frozenAt>=freezeDuration){
     frozenAt=null
     slider.value=0
   }
   const frozen=frozenAt!==null
   const shift=slider.valueAsNumber
   // Im Topfgarten ist immer ein heller Sommertag.
   const moment=new Date(shelf?Date.UTC(2026,5,21,10):previewAt??(frozenAt??now)+shift*60000)
   clock.classList.toggle('frozen',frozen)
   clock.setAttribute('aria-label',shelf?'Wartung':`Himmelszeit einstellen (${frozen?'eingefroren':'Echtzeit'})`)
   $('skyDate').textContent=date.format(moment)+' · '+time.format(moment)
   const m=Math.abs(shift)
   const delta=frozen?'Eingefroren · '+(shift<0?'−':'+')+Math.floor(m/60)+' h '+String(m%60).padStart(2,'0')+' min':'Echtzeit'
   $('skyOffset').textContent=delta
   slider.setAttribute('aria-valuetext',delta)
   sky=firmament.observe(moment,site.lat,site.lon)
   illuminate()
   // Tage seit 1970, gewechselt am mittleren Mittag des Orts. Eine Nacht behält so ihre Nummer.
   const night=Math.floor((moment/3600000+site.lon/15-12)/24)
   window.dispatchEvent(new CustomEvent('garden-light',{detail:{alt:sky.sun.alt,az:sky.sun.az,day:sky.day,night}}))
   if(!frame)frame=requestAnimationFrame(render)
 }
 function toggle(open){
   panel.hidden=!open
   clock.setAttribute('aria-expanded',open)
   if(open)refresh()
   else $('skyMore').open=false
 }
 const site={lat:latitude.valueAsNumber,lon:longitude.valueAsNumber}
 function saveSite(){
   if(!latitude.reportValidity()||!longitude.reportValidity())return false
   Object.assign(site,{lat:latitude.valueAsNumber,lon:longitude.valueAsNumber})
   remember(key,{...site,lines:figures.checked})
   refresh()
   return true
 }
 $('cham').onclick=()=>{
   latitude.value=cham.lat
   longitude.value=cham.lon
   saveSite()
 }
 latitude.onchange=longitude.onchange=figures.onchange=saveSite
 $('openSky').onclick=()=>{if(saveSite()){settings.close();toggle(true)}}
 clock.onclick=()=>shelf?openMaintenance():toggle(panel.hidden)
 $('openMaintenance').onclick=()=>{if(openMaintenance())toggle(false)}
 settings.addEventListener('close',()=>clock.focus())
 $('skyClose').onclick=()=>toggle(false)
 $('skyNow').onclick=()=>{slider.value=0;slider.oninput()}
 $('skyView').onclick=()=>moveCamera({x:0,y:0},{x:0,y:pan>180?0:520},1)
 slider.oninput=()=>{
   previewAt=null
   frozenAt=slider.valueAsNumber===0?null:Date.now()
   refresh()
 }
 window.addEventListener('garden-camera',e=>{
   if(pan===e.detail)return
   pan=e.detail
   if(!frame)frame=requestAnimationFrame(render)
 })
 if(buildInfo?.channel==='dev')window.addEventListener('garden-sky-preview',e=>{
   previewAt=e.detail
   refresh()
 })
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()})
 window.addEventListener('pageshow',()=>{if(!document.hidden)refresh()})
 setInterval(()=>{if(!document.hidden)refresh()},15000)
 refresh()
})()
