const fraction=n=>Math.min(1,Math.max(0,n))
function basilView(root,garden){
 const $=id=>id==='plant'?root:root.querySelector('[data-part="'+id+'"]')
 const add=(id,html)=>$(id).insertAdjacentHTML('beforeend',html)
function stem(d,w,branch){
  const target=branch?'stem-'+branch:'plant'
  if(branch)add('plant',`<g data-part="${target}" data-branch="${branch}"></g>`)
  for(const [color,width] of [['#415325',w+4],['#97ae4d',w],['#d5d878',w/4]])
    add(target,`<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}"/>`)
}
stem('M366 491Q348 391 366 300',14)
stem('M359 423Q320 393 304 361M363 369Q410 333 433 302',9)
stem('M355 401L440 359',6)
stem('M366 300Q384 209 350 137M366 300L311 248M368 235L413 167',12,'a')
stem('M304 361Q273 306 261 249M304 361L218 336',9,'b')
stem('M433 302Q454 250 460 206',9,'c')
const stemTargets=stemNodes.map(node=>{
  add('plant',`<g class="stemTarget" transform="translate(${node.x} ${node.y})">
    <circle r="22" fill="#784830" stroke="#fff6c9" stroke-width="3"/>
    <path d="M0 -15V15" stroke="#c9dc7a" stroke-width="7"/>
    <path d="M-15 5L15-5" stroke="white" stroke-width="4"/></g>`)
  return {...node,el:$('plant').lastElementChild,stem:true}
})
const leaves=[]
function leafAngle(b){
 return b.a+droop(garden.pots[0])*24
}
function poseLeaf(b){
 b.el.setAttribute('transform',b.pose+' rotate('+(leafAngle(b)+b.bend)+')')
}
function leaf(x,y,l,w,a,side,color){
  const veins=[21,39,57,74].map((u,i)=>`M${u} ${-8+i*i*1.7}q3 -13 15 ${-16+i*2}M${u} ${-8+i*i*1.7}q7 12 20 ${17-i}`).join('')
  const pose=`translate(${x} ${y}) scale(${side} 1)`
  const shape='M0 0C5-30 31-42 58-34S92-10 100 25Q92 21 76 24C51 30 10 23 0 0Z'
  add('plant',`<g data-foliage="" transform="${pose} rotate(${a})"><g transform="scale(${l/100} ${w/60})">
    <path d="${shape}" fill="${color}" stroke="#354d23" stroke-width="3"/>
    <path d="M1 0C10-33 34-38 56-33Q83-27 98 21Q53-23 1 0" fill="#ebef85" opacity=".28"/>
    <path d="M0 0Q44-26 98 23" fill="none" stroke="#d8e887" stroke-width="2"/>
    <path d="${veins}" stroke="#dcea90" opacity=".6" stroke-width="1.2" fill="none"/>
    <path d="M14-17Q28-32 48-29" stroke="#faf8b2" opacity=".48" fill="none" stroke-width="3"/>
  </g></g>`)
  leaves.push({el:$('plant').lastElementChild,pose,a,x,y,l,w,side,bend:0})
  poseLeaf(leaves.at(-1))
}
const shootViews=new Map()
let basilScale=.86
function basilSpike(season,time){
 const growth=fraction((time-season.bud)/(24*hour))
 const hours=season.seenAt===null?0:(time-season.seenAt)/hour
 const height=24+69*growth
 const tilt=season.lean*.48
 const mature=fraction((hours-72)/40)
 const stalk=`M0 1Q0 ${-height*.58} ${tilt} ${-height}`
 let html=`<path d="${stalk}" stroke="#435124" stroke-width="7" fill="none"/>
   <path d="${stalk}" stroke="${mature>.5?'#cf9f56':'#b7ce63'}" stroke-width="3" fill="none"/>`
 for(let i=0;i<6;i++){
   const t=.23+i*.15
   const open=season.seenAt===null?0:fraction((hours+4-i*8)/8)*fraction((72+i*5-hours)/18)
   const seed=fraction((hours-60-i*5)/24)
   for(const side of [-1,1]){
     html+=`<g transform="translate(${tilt*t*t} ${-height*t}) scale(${side*(.5+.5*growth)} ${.5+.5*growth})" stroke-width="1.7">
       <path d="M0 3Q5-6 14-8Q13 4 0 3Z" fill="${seed>.55?'#be985a':'#94b84a'}" stroke="#51622d"/>
       <ellipse cx="8" cy="-5" rx="4" ry="6" transform="rotate(38 8 -5)" fill="${seed>.65?'#65402c':'#e1eba0'}" stroke="#697734"/>
       ${open>0?`<g transform="translate(8 -5) scale(${open})">
         <path d="M-3 2Q-6-8 0-12Q5-16 8-10L8-5Q16-9 17-3Q22 2 15 5Q15 12 8 10Q3 11-3 2Z" fill="#fffef4" stroke="#957e88"/>
         <path d="M1 0Q9 0 12 5L6 5Z" fill="#d8b6d2" stroke="none"/>
         <path d="M1 0L9-3M0-2L6-6" stroke="#ad8c70"/><circle cx="9" cy="-3" r="2" fill="#ffd458" stroke="none"/>
       </g>`:''}</g>`
   }
 }
 html+=`<circle class="tipTarget" cx="${tilt*.4}" cy="${-height*.55}" r="27" fill="none" stroke="#fff4b5" stroke-dasharray="5 5"/>`
 return {html,height}
}

function renderBasilSeason(view,shoot,form,season){
 const time=garden.bioTime
 const active=shoot.pinchedAt==null
 // Ein neuer Knoten lässt das vorherige Blattpaar eine Etage tiefer rücken.
 const stamp=[season.round,season.start,season.count,season.bud,season.seenAt,Math.floor(time/soilStep)].join('/')
 if(view.stamp===stamp)return
 view.stamp=stamp
 for(const leaf of view.fresh??[]){
   leaf.el.remove()
   leaves.splice(leaves.indexOf(leaf),1)
 }
 view.fresh=[]
 view.extension?.remove()
 view.tip?.el.remove()
 view.tip=null
 const tag=el=>{
   el.dataset.shoot=shoot.id
   if(view.stem.dataset.branch)el.dataset.branch=view.stem.dataset.branch
 }
 if(!active)return
 const nodes=season.nodes
 const length=nodes.length?Math.min(2,season.count-1+fraction((time-nodes.at(-1).born)/(5*hour))):0
 const x=form.x+Math.max(121-form.x,Math.min(560-form.x,season.lean*1.2))*length/2
 const y=form.y-length*19
 const d=`M${form.x} ${form.y}Q${form.x} ${y} ${x} ${y}`
 add('plant',`<g><path d="${d}" stroke="#405523" stroke-width="7" fill="none"/>
   <path d="${d}" stroke="#aacc56" stroke-width="3.5" fill="none"/></g>`)
 view.extension=$('plant').lastElementChild
 tag(view.extension)
 for(const [i,node] of nodes.entries()){
   const pos=nodes.length===1?1:(i?1:.55)
   const growth=fraction((time-node.born)/(5*hour))
   const age=node.number===(season.round?4:3)?
     (season.seenAt===null?0:fraction((time-season.seenAt-72*hour)/(24*hour))):
     fraction((time-node.born-season.period*1.55)/(.45*season.period))
   if(age===1)continue
   for(const side of [-1,1]){
     const id='pick:'+shoot.id+':'+season.round+':'+node.number+':'+(side<0?'l':'r')
     if(garden.plants[0].cuts.includes(id))continue
     const size=node.size*(.18+.82*growth)*(1-age*.26)
     leaf(form.x+(x-form.x)*pos*pos,form.y+(y-form.y)*pos,size,size*.6,
       -node.angle-36*(1-growth)+age*46,side,age>.65?'#d8b753':age>.3?'#b2b64d':side<0?'#78a935':'#a4c948')
     const b=leaves.at(-1)
     Object.assign(b,{id,seasonal:true})
     tag(b.el)
     view.fresh.push(b)
   }
 }
 if(season.round && time<season.start+4*hour)return
 view.tip=createTip(shoot)
 tag(view.tip.el)
 Object.assign(view.tip,{x,y,height:44})
 view.tip.el.setAttribute('transform',`translate(${x} ${y})`)
 if(time>=season.bud){
   const spike=basilSpike(season,time)
   view.tip.el.innerHTML=spike.html
   view.tip.el.classList.add('basilSpike')
   view.tip.height=spike.height
 }
}
function createTip(axis){
 add('plant',`<g class="tip" stroke="#3c612b" stroke-width="2.5">
   <path d="M0 1V-21" fill="none" stroke-width="6"/>
   <path d="M0-9Q-23-12-19-37Q1-34 0-9" fill="#b8d94b"/>
   <path d="M0-11Q-9-34 11-44Q22-21 0-11" fill="#c9e85c"/>
   <path d="M-14-29L0-12L9-35" stroke="#fff6a6" fill="none" stroke-width="2"/>
   <circle class="tipTarget" cy="-22" r="27" fill="none" stroke="#fff4b5" stroke-dasharray="5 5"/>
 </g>`)
 return {id:axis.id,el:$('plant').lastElementChild,tip:true}
}
function renderShoots(){
 const basil=garden.plants[0]
 const age=(garden.bioTime-basil.life.since)/hour
 basilScale=.86-.14*fraction((age-24)/72)
 $('plant').setAttribute('transform',`translate(0 ${491*(1-basilScale)}) scale(1 ${basilScale})`)
 for(const [i,id] of ['base','lower-l','lower-r'].entries()){
   const b=leaves.find(l=>l.id===id)
   if(!b)continue
   const yellow=fraction((age-120-i*48)/24)
   b.el.querySelector('path').setAttribute('fill',yellow>.65?'#d7af47':yellow>.25?'#abae43':basil.leaves.find(l=>l.id===id).color)
   b.el.style.display=yellow===1 || basil.cuts.includes(id)?'none':''
 }
 let added=false
 for(const shoot of visibleBasil(basil).shoots){
   if(restingStem(shoot,garden.bioTime) && !basil.cuts.some(id=>id===shoot.id+'-l'||id===shoot.id+'-r'))continue
   // Der Ansatz eines jungen Seitentriebs wandert mit seinem Elterntrieb.
   const parent=shootViews.get(shoot.parent)?.pair[0]
   const {x,y}=parent ?? shoot
   const form=shootForm({...shoot,x,y},garden.bioTime)
   let view=shootViews.get(shoot.id)
   if(!view){
     added=true
     add('plant','<g><path stroke="#405523" stroke-width="7" fill="none"/><path stroke="#9bbd46" stroke-width="4" fill="none"/></g>')
     const stem=$('plant').lastElementChild
     view={stem,pair:[],parent:shoot.parent,target:{id:shoot.id,el:stem,stem:true,branch:true}}
     for(const part of form.pair){
       leaf(part.x,part.y,part.l,part.w,part.a,part.side,part.color)
       view.pair.push(leaves.at(-1))
     }
     shootViews.set(shoot.id,view)
     if(shoot.pinchedAt===null && axisDepth(shoot.id)<3)view.tip=createTip(shoot)
     const branch=shoot.source ? leaves.find(b=>b.id===shoot.source)?.el.dataset.branch : shoot.id[0]
     for(const el of [view.stem,...view.pair.map(b=>b.el),view.tip?.el]){
       if(!el)continue
       el.dataset.shoot=shoot.id
       if(branch)el.dataset.branch=branch
     }
   }
   const season=basil.life.tips.find(t=>t.id===shoot.id)
   if(season){
     renderBasilSeason(view,shoot,form,season)
     added=true
   }else if(view.tip){
     Object.assign(view.tip,{x:form.x,y:form.y})
     view.tip.el.setAttribute('transform',`translate(${form.x} ${form.y})`)
   }
   const cy=y+(form.y-y)*.32
   const d=`M${x} ${y} Q${form.x} ${cy} ${form.x} ${form.y}`
   Object.assign(view.target,{x,y,cy,endX:form.x,endY:form.y})
   for(const path of view.stem.children)path.setAttribute('d',d)
   view.pair.forEach((b,i)=>{
     Object.assign(b,form.pair[i])
     b.pose=`translate(${b.x} ${b.y}) scale(${b.side} 1)`
     poseLeaf(b)
     b.el.firstElementChild.setAttribute('transform',`scale(${b.l/100} ${b.w/60})`)
     b.el.querySelector('path').setAttribute('stroke-width',1.4+form.progress*1.4)
   })
 }
 // Die Schere muss auch zwischen überlappenden Blättern die Spitzen erreichen.
 if(added)for(const view of shootViews.values()){
   if(view.tip && view.tip.el.nextSibling)$('plant').append(view.tip.el)
 }
 if(added)for(const target of stemTargets)$('plant').append(target.el)
 for(const target of stemTargets)target.el.style.display=branchParts(target).length?'':'none'
}
function branchParts(node){
 if(node.branch){
   // Eltern stehen vor ihren Kindern, auch bei Austrieb nach einem Blattschnitt.
   const ids=new Set([node.id])
   for(const [id,view] of shootViews)if(ids.has(view.parent))ids.add(id)
   return [...$('plant').children].filter(el=>ids.has(el.dataset.shoot) && el.style.display!=='none')
 }
 return [...$('plant').children].filter(el=>el.dataset.branch===node.id && el.style.display!=='none')
}
function branchAt(point){
 // Dieselbe quadratische Kurve wie im SVG, ohne die gemeinsamen Ansatzpunkte.
 let closest=null,best=18**2
 for(const {target} of shootViews.values()){
   const {x,y,cy,endX,endY}=target
   for(let i=1;i<24;i++){
     const t=i/24,u=1-t
     const px=u*u*x+(1-u*u)*endX,py=u*u*y+2*u*t*cy+t*t*endY
     if((px-x)**2+(py-y)**2<12**2)continue
     const distance=(point.x-px)**2+(point.y-py)**2
     if(distance<best){best=distance;closest=target}
   }
 }
 return closest
}
 const basil=garden.plants[0]
 const {hidden}=visibleBasil(basil)
 for(const node of stemNodes)$('stem-'+node.id).style.display=hidden.has(node.id)?'none':''
 for(const b of garden.plants[0].leaves){
   if(hidden.has(b.id))continue
   leaf(b.x,b.y,b.l,b.w,b.a,b.side,b.color)
   leaves.at(-1).id=b.id
   const branch=stemNodes.find(n=>n.leaves.includes(b.id))
   if(branch)leaves.at(-1).el.dataset.branch=branch.id
 }
 renderShoots()
 for(const b of leaves)if(basil.cuts.includes(b.id))b.el.style.display='none'
 return tip=>{
 const local=tip.matrixTransform($('plant').getScreenCTM().inverse())
 const stem=stemTargets.find(t=>t.el.style.display!=='none' && Math.hypot(local.x-t.x,local.y-t.y)<28)
 if(stem)return (stem)
 let nearest=null,distance=30
 for(const {tip:bud} of shootViews.values()){
   if(!bud)continue
   const delta=bud.height && bud.el.classList.contains('basilSpike')?
     Math.hypot(local.x-bud.x,Math.max(0,local.y-bud.y+10,bud.y-bud.height-local.y)):
     Math.hypot(local.x-bud.x,local.y-bud.y+22)
   if(delta<distance){nearest=bud;distance=delta}
 }
 if(nearest)return (nearest)
 const branch=branchAt(local)
 if(branch)return (branch)
 return ([...leaves].reverse().find(b=>{
   if(b.el.style.display==='none')return false
   const path=b.el.querySelector('path')
   return path.isPointInFill(tip.matrixTransform(path.getScreenCTM().inverse()))
 }))
 }
}
function cressView(root,garden){
 const $=()=>root,add=(id,html)=>root.insertAdjacentHTML('beforeend',html)
function seedMound(wet) {
  return '<path d="M-47 4Q-40-7-28-6Q-13-20 6-16Q22-17 33-7Q44-5 47 4Q6 19-47 4Z" fill="'+
    (wet?'#58341e':'#aa683e')+'"/><path d="M-32-3l7-2m10-4l10-2m13 4l7 1m8 7l5 1" stroke="#e3ac71" stroke-width="4" opacity=".66"/>'
}

const kresseTargets=[]
function drawFruit(f,x,y){
  const color=(green,brown)=>'rgb('+green.map((n,i)=>Math.round(n+(brown[i]-n)*f.ripe)).join(',')+')'
  const fill=color([154,182,64],[198,151,89])
  const edge=color([66,100,33],[109,66,37])
  const lobes=[0,120,240].map(angle=>`
    <g transform="rotate(${angle})">
      <path d="M0 3Q-12 0-12-12C-14-22-3-28 4-24Q15-22 11-10Q10 0 0 3" fill="${fill}" stroke="${edge}" stroke-width="2.4"/>
      <path d="M-4-3Q-12-13-5-19M2-4Q10-12 5-19M-1-5Q-5-12 0-21" fill="none" stroke="${edge}" stroke-width="1.6" opacity=".72"/>
      <path d="M-8-17Q-5-23 2-22M-6-10L-5-8" stroke="#fff3a9" opacity=".72" stroke-width="2.6" fill="none"/>
    </g>`).join('')
  add('seedling',`<g class="fruit" transform="translate(${x} ${y}) rotate(${f.angle})">
    <path d="M0 5L-25-4L-9-8L-11-24L3-12L18-21L14-4L23 9Z" fill="#83933b" stroke="#536224" stroke-width="2"/>
    <g transform="scale(${.42+.58*f.fruit})">${lobes}<circle r="3" fill="${edge}"/></g>
    <circle class="fruitTarget" r="31" fill="none" stroke="#fff8be" stroke-width="3" stroke-dasharray="6 6"/>
  </g>`)
  kresseTargets.push({id:f.id,x,y,r:34,el:$('seedling').lastElementChild})
}

function drawFlower(f,tip,stress,vine){
  const reach=Math.min(1,f.progress*2)
  const open=Math.max(0,2*f.progress-1)
  const fromX=vine?.dx??0,fromY=vine?.dy??tip
  const x=fromX+(f.dx-fromX)*reach,y=fromY+(f.dy-fromY+stress*20)*reach+f.fruit*12
  const stem='M'+fromX+' '+fromY+' Q'+(fromX+(x-fromX)*.42)+' '+(y-15*reach)+' '+x+' '+y
  add('seedling',`<path d="${stem}" stroke="#425823" stroke-width="7" fill="none"/>
    <path d="${stem}" stroke="#bed355" stroke-width="3" fill="none"/>`)
  if(f.fade===1)return drawFruit(f,x,y)
  const petals=[-39,39,-111,111,180].map((angle,i)=>`
    <g opacity="${1-f.fade**4}" transform="translate(${(i-2)*f.fade**3*24} ${f.fade**4*(112+i*32)}) rotate(${angle+f.fade*i*15}) scale(${(i<2?1:.86)*(1-f.fade*.48)} ${i<2?1:.9})">
      <path d="M0 2C-4-10-25-14-23-31Q-22-44-10-42Q-2-50 7-43Q21-46 23-31C25-15 5-10 0 2Z"
        fill="${f.color}" stroke="#aa4119" stroke-width="2.2"/>
      <path d="M0 0Q-3-12-14-24L-5-19L0-34L5-20L14-26Q5-13 0 0" fill="#ffc437"/>
      <path d="M0-6L-3-24M2-8L9-22M-3-9L-12-19" stroke="#b03816" stroke-width="1.6" fill="none"/>
      <path d="M-18-31Q-14-41-7-38Q-2-44 5-39" stroke="#ffda75" stroke-width="3" fill="none" opacity=".72"/>
    </g>`).join('')
  add('seedling',`<g class="blossom" transform="translate(${x} ${y}) rotate(${f.angle}) scale(${reach*f.radius/45})">
      <path d="M-3 4Q-32-8-43 10Q-16 6 0 17" fill="#ee7623" stroke="#a94717" stroke-width="2"/>
      <path d="M0 9Q-22-9-6-28Q14-26 12-7L16-10Q16 6 0 9" fill="#96ae35" stroke="#526021" stroke-width="2"/>
      <g transform="scale(${.18+.82*open} ${.54+.46*open})">${petals}
        <circle r="9" fill="#a73412"/>
        <path d="M-3 5L-6-7M0 5L2-10M3 5L7-5" stroke="#ffe67d" stroke-width="2.5"/>
        <path d="M-7-7h2M1-10h2M6-5h2" stroke="#fff3aa" stroke-linecap="round" stroke-width="4"/>
      </g>
    </g>`)
}

function drawNasturtium() {
  const pot=garden.pots[1], plant=garden.plants[1]
  const stage=seedStage(plant,garden.kresseTime)
  const view=$('seedling')
  kresseTargets.length=0
  view.replaceChildren()
  const fit=1
  view.setAttribute('transform',`translate(${plant.x-pot.x} ${plant.y-pot.y}) scale(${fit})`)
  if (stage==='seed') {
    add('seedling','<ellipse cy="5" rx="28" ry="13" fill="#60331e"/><use href="#grainSeed"/>')
    return
  }
  add('seedling',seedMound(stage!=='covered' && Math.max(...pot.moisture)>.08))
  if (stage!=='sprout') return
  const all=growingLeaves(plant,garden.kresseTime)
  // Der ausgewachsene Haupttrieb bleibt stehen, wenn das oberste Blatt wechselt.
  const tip=(garden.kresseTime-plant.wateredAt>=6*hour ?
    plant.leaves[4].dy : Math.min(...all.slice(0,5).map(leaf=>leaf.dy)))*.56
  const leaves=all.filter(l=>!l.cut)
  const stress=droop(pot)
  for(const leaf of leaves){
    leaf.dy+=stress*leaf.radius*.65
    leaf.angle+=Math.sign(leaf.dx)*stress*19
    if(leaf.yellow>0){
      const rgb=[218,175,57].map((gold,i)=>{
        const green=parseInt(leaf.color.slice(1+2*i,3+2*i),16)
        return Math.round(green+(gold-green)*leaf.yellow)
      })
      leaf.color='rgb('+rgb.join(',')+')'
      leaf.dy+=leaf.radius*.3*leaf.yellow
    }
  }
  const stemX=t=>-12*Math.sin(Math.PI*t)
  const stalk='M0-4 Q-22 '+(tip*.65)+' 0 '+tip
  add('seedling',`<path d="${stalk}" stroke="#3c5827" stroke-width="10" fill="none"/>
    <path d="${stalk}" stroke="#9fbc4b" stroke-width="6" fill="none"/>`)
  for(const v of plant.vines){
    const t=Math.min(1,(garden.kresseTime-plant.wateredAt-v.delay)/v.duration)
    if(t<=0)continue
    const x=v.dx*t,y=tip+(v.dy-tip)*t+36*Math.sin(t*Math.PI)
    const d=`M0 ${tip} Q${x*.72+22*t} ${tip+55*t} ${x} ${y}`
    add('seedling',`<path d="${d}" fill="none" stroke="#405b25" stroke-width="9"/>
      <path d="${d}" fill="none" stroke="#97b94c" stroke-width="5"/>
      <path d="M${x} ${y}q16-24 26-9t-9 10" stroke="#608035" stroke-width="4" fill="none"/>`)
  }
  for (const {id,dx,dy} of leaves) {
    const i=plant.leaves.findIndex(l=>l.id===id)
    const v=plant.vines[Math.floor((i-5)/2)]
    const t=(i+1)/6
    const d=v ? `M${v.dx} ${v.dy} Q${v.dx} ${dy} ${dx} ${dy}` :
      'M'+stemX(t)+' '+(tip*t)+' Q'+(dx*.25)+' '+(dy*.87)+' '+dx+' '+dy
    add('seedling',`<path d="${d}" stroke="#3f602b" stroke-width="8" fill="none"/>
      <path d="${d}" stroke="#b1c958" stroke-width="4" fill="none"/>`)
  }
  for (const {id,dx,dy,radius,angle,color,progress} of leaves) {
    const scale=radius/50
    add('seedling',`<g data-foliage="" transform="translate(${dx} ${dy})"><use href="#shieldLeaf" fill="${color}" transform="rotate(${angle}) scale(${scale} ${scale*(.63+.37*progress)})"/></g>`)
    kresseTargets.push({id,x:dx,y:dy,r:radius,el:view.lastElementChild})
  }
  for(const f of growingFlowers(plant,garden.kresseTime)){
    const site=flowerSites[plant.flowers.findIndex(item=>item.id===f.id)]
    drawFlower(f,tip,stress,plant.vines[site[2]])
  }
}

 drawNasturtium()
 return tip=>{
   const pt=tip.matrixTransform(root.getScreenCTM().inverse())
   return kresseTargets.findLast(b=>Math.hypot(pt.x-b.x,pt.y-b.y)<=b.r)
 }
}
function strawberryLeaf(x,y,scale,angle){
  const leaflets=[-60,60,0].map((a,i)=>`<g transform="rotate(${a}) scale(${i===2?1:.89})">
    <path d="M0 1Q-19-5-22-17L-18-17L-26-26L-21-27L-25-37L-19-35L-20-45L-14-43L-11-54L-6-50L0-59L7-51L11-54L14-43L19-46L18-35L25-38L22-27L27-27L19-16L23-17Q15-3 0 1Z" fill="${['#58934c','#367c47','#71a54c'][i]}" stroke="#294f32" stroke-width="2.5"/>
    <path d="M0 0V-54M0-12L-17-24M0-20L17-32M0-27L-14-40M0-34L11-46" stroke="#c3d97e" stroke-width="1.8" fill="none"/>
    <path d="M-4-9Q-24-32-4-49" opacity=".24" fill="#e7ed84"/>
  </g>`).join('')
  return `<g data-foliage="" transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})">${leaflets}</g>`
}

function berryHead(hours){
  if(hours<36){
    const petals=Array.from({length:5},(_,i)=>`<path transform="rotate(${72*i})" d="M-3 0Q-22-20-8-25Q0-29 7-25Q22-19 3 1Z" fill="#fffcdf" stroke="#ad8a55" stroke-width="1.6"/>`).join('')
    return `<g transform="scale(${.9-.5*fraction((hours-30)/6)})">${petals}<circle r="9" fill="#f4bc31" stroke="#9f6924" stroke-width="2"/>
      <path d="M-4-3l2-1m6 2l-1 3m-7 2l2 1" stroke="#fff09c" stroke-width="3"/></g>`
  }
  const t=fraction((hours-36)/48)
  const seeds=[[-12,12],[0,10],[12,13],[-7,21],[6,22],[0,31],[-14,27],[12,29],[2,40]].map(([x,y])=>
    `<ellipse cx="${x}" cy="${y}" rx="1.9" ry="3" fill="#ffe793" stroke="#9e511e" stroke-width=".9"/>`).join('')
  return `<g transform="scale(${.36+.64*t})">
    <path d="M0 1Q-28-2-20 23Q-11 48 0 48Q12 48 21 22Q28-3 0 1Z" fill="rgb(${145+92*t},${181-131*t},${73-31*t})" stroke="${t>.65?'#902d24':'#62742d'}" stroke-width="3"/>
    <path d="M-16 18Q-13 7-5 10" stroke="#ffedbd" opacity=".65" stroke-width="4" fill="none"/>
    ${seeds}<path d="M0-4Q-14-8-25 3L-9 2L-5 11L2 4L13 10L11 2L23 5Q13-8 0-4Z" fill="#699c39" stroke="#375324" stroke-width="2"/>
  </g>`
}

function berryView(root,garden){
  const berry=garden.plants[2],stress=droop(garden.pots[2]),age=garden.berryTime
  const growth=fraction(age/(36*hour)),hits=[]
  let html=''
  // Je ein SVG-Element pro vollständigem Schnittziel, inklusive Stiel.
  function part(id,x,y,cx,cy,head,f=null,h=0){
    const runner=id==='auslaeufer'
    const d=`M0 0Q${cx} ${cy} ${x} ${y}`
    html+=`<g data-part="${id}">
      <path d="${d}" stroke="${runner?'#914d35':'#475e28'}" fill="none" stroke-width="6"/>
      <path d="${d}" stroke="${runner?'#e59060':'#b0bd52'}" fill="none" stroke-width="2.8"/>
      ${head}</g>`
    hits.push({id,x,y,cx,cy,f,h})
  }
  const forms=[[-65,-97,-32,1.13],[10,-156,-14,1.27],[88,-99,28,1.03],[-7,-60,12,1.16],[-95,-45,-30,.88],[65,-40,25,.86]]
  for(const [i,[x,y,a,s]] of forms.entries()){
    const id='blatt-'+i,reach=berryReach(berry,id,age)
    if(!reach)continue
    const dx=x*reach,dy=(y*(.79+growth*.21)+stress*21)*reach
    part(id,dx,dy,dx*.27,dy*.86-15*reach,
      strawberryLeaf(dx,dy,s*(.8+.2*growth)*reach,a+stress*Math.sign(x)*12))
  }
  const reach=berryReach(berry,'auslaeufer',age)
  if(reach){
    const x=berry.runner.dx*reach,y=berry.runner.dy*reach
    part('auslaeufer',x,y,x*.97,-66*reach,strawberryLeaf(x,y,.65*reach,31))
  }
  for(const f of berry.fruit){
    if(age<f.born)continue
    const h=f.seenAt===null?0:(age-f.seenAt)/hour
    const y=f.dy+stress*24+fraction((h-36)/48)*33
    part(f.id,f.dx,y,f.dx*.5,y*.86-15,
      `<g transform="translate(${f.dx} ${y}) rotate(${Math.sign(f.dx)*9})">${berryHead(h)}</g>`,f,h)
  }
  root.innerHTML=html
  hits.forEach((hit,i)=>hit.el=root.children[i])
  return (tip,harvest)=>{
    const pt=tip.matrixTransform(root.getScreenCTM().inverse())
    if(harvest)return hits.find(b=>b.f&&b.h>=84&&Math.hypot(b.x-pt.x,b.y+22-pt.y)<40)
    // Vorderste sichtbare Blattfläche oder Frucht vor verdeckten Stielen.
    for(let i=hits.length-1;i>=0;i--){
      const b=hits[i]
      if(b.f){
        if(Math.hypot(b.x-pt.x,b.y+(b.h<36?0:16)-pt.y)<30)return b
      }else{
        const head=b.el.lastElementChild
        for(const leaflet of head.children){
          const path=leaflet.firstElementChild
          if(path.isPointInFill(tip.matrixTransform(path.getScreenCTM().inverse())))return b
        }
        if(Math.hypot(b.x-pt.x,b.y-pt.y)<12)return b
      }
    }
    // Distanz zur gezeichneten quadratischen Kurve. Die gemeinsame Basis aussparen.
    if(Math.hypot(pt.x,pt.y)<12)return
    let nearest,best=12
    for(const b of hits){
      for(let i=1;i<=32;i++){
        const t=i/32,k=2*t*(1-t)
        const d=Math.hypot(b.cx*k+b.x*t*t-pt.x,b.cy*k+b.y*t*t-pt.y)
        if(d<best){best=d;nearest=b}
      }
    }
    return nearest
  }
}
