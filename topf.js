// Topfansicht für kleine Bildschirme. Zwei Töpfe und eine flache Schale stehen auf einer Ablage vor dem Fenster.
// Im Spielstand ist jeder Topf ein fester Platz im Beet (x, y). Format, Wachstum und
// Wasserhaushalt bleiben dadurch gleich. left und top bezeichnen die Mitte der Erde im Bild.
// wall: halbe Breite, Ober- und Unterkante der sichtbaren Wand für das Antippen.
const shelfPots=[
  {x:400,y:415,left:205,top:560,soil:166,scale:1,rim:-4,wall:[187,36,250]},
  {x:780,y:415,left:572,top:612,soil:130,scale:.85,rim:-4,wall:[151,34,196]},
  // Schale. Ihren Ort im Bild bestimmt arrange() nach dem Format des Bildschirms.
  {x:590,y:415,left:380,top:1000,soil:190,scale:.85,rim:-5,wall:[213,38,120]}
]
// Vergrösserung gegenüber der gezeichneten Pflanze. Niedrige Arten wirken im Topf
// sonst verloren, breite dürfen nicht über den Bildrand ragen.
const shelfSpecies={
  basilikum:.76,kapuzinerkresse:.8,walderdbeere:1.03,winde:1.5,sonnenblume:1.75,
  klatschmohn:2.3,mimose:2.2,farn:1.72,schafgarbe:2.1,feldthymian:1.9,hornklee:1.65,
  kornblume:2.2,lein:2.2,lavendel:2
}

function createShelf(){
  document.body.classList.add('shelf')
  drawShelf()
  $('seedMenu').innerHTML=`<rect x="30" y="30" width="700" height="860" rx="24" fill="#f9e7bc" stroke="#875737" stroke-width="4"/>
    <rect x="39" y="39" width="682" height="842" rx="16" fill="none" stroke="#d8ac70" stroke-width="2"/>
    <text id="seedTitle" x="370" y="82">In einen Topf ziehen oder antippen</text>
    <path d="M684 62l20 20m0-20l-20 20" stroke="#825332" stroke-width="4"/>
    <g id="seedChoices"></g>`
  // Fünftes Werkzeug, nur hier: ein bemalter Topf öffnet die Dekore.
  $('can').insertAdjacentHTML('afterend',`<g id="pots" class="object" stroke="#743c29" stroke-width="3">
    <title>Töpfe gestalten</title>
    <circle class="hit" r="61" fill="transparent" stroke="none"/>
    <path fill="#f3e2ba" d="M-34-16L-25 36Q0 47 25 36L34-16Z"/>
    <path fill="none" stroke="#3f8d95" stroke-width="6" d="M-28 6L-18 15L-9 7L0 17L9 7L18 15L28 6"/>
    <path fill="none" stroke="#d8902a" stroke-width="5" d="M-24 25Q0 35 24 25"/>
    <path fill="#dd7a4b" d="M-42-31L-39-13Q0 3 39-13L42-31Z"/>
    <ellipse cy="-31" rx="42" ry="11" fill="#f3a77c"/><ellipse cy="-31" rx="33" ry="7" fill="#693922"/>
    <path fill="none" stroke="#ffd299" d="M-33-18Q-22-11-8-10"/>
  </g>`)
  const potOf=e=>shelfPots.reduce((a,b)=>Math.abs(b.x-e.x)<Math.abs(a.x-e.x)?b:a)
  const bowl=shelfPots[2]
  let wide=false
  // Sichtbarer Ausschnitt ohne Zoom in Bildeinheiten.
  function screen(){
    const inverse=$('scene').getScreenCTM().inverse(),box=$('scene').getBoundingClientRect()
    const a=new DOMPoint(box.left,box.top).matrixTransform(inverse),b=new DOMPoint(box.right,box.bottom).matrixTransform(inverse)
    return {left:a.x,right:b.x,top:a.y,bottom:b.y}
  }
  // Im Hochformat steht die Schale vor den Töpfen, im Querformat daneben.
  function arrange(){
    wide=innerWidth>innerHeight
    Object.assign(bowl,wide?{left:955,top:708}:{left:380,top:1000})
    $('pot2').setAttribute('transform',`translate(${bowl.left} ${bowl.top})`)
    for(const id of ['scene','tools'])$(id).setAttribute('viewBox',wide?'0 0 1180 1000':'0 -40 760 1330')
    // Auf hohen Bildschirmen rücken die Werkzeuge näher an den unteren Rand.
    const x=wide?210:0,y=wide?915:Math.max(1205,Math.min(1315,screen().bottom-125))
    for(const [id,left,shape] of [['seeds',78,'rotate(-12) scale(.73)'],['shovel',214,'rotate(38) scale(.99)'],
      ['shears',354,'rotate(12) scale(.45)'],['can',535,'scale(.35)'],['pots',690,'scale(.96)']]){
      $(id).setAttribute('transform',`translate(${x+left} ${y}) ${shape}`)
    }
    $('seedMenu').setAttribute('transform',wide?'translate(210 0)':'translate(0 160)')
  }
  arrange()
  const picker=createPotPicker((i,design)=>{
    const {back,front}=drawPot(i,design)
    $('potBack'+i).innerHTML=back
    $('potFront'+i).innerHTML=front
  })
  const free=pot=>!garden.plants.some(e=>potOf(e)===pot)
  return {
    potOf,screen,arrange,pots:()=>picker.chosen,
    // Nach der Sortenwahl leuchten die freien Töpfe.
    choose(mode){
      document.body.classList.toggle('choosing',Number.isInteger(mode))
      if(!garden)return
      shelfPots.forEach((pot,i)=>$('potFree'+i).classList.toggle('free',free(pot)))
      $('seedTitle').textContent=shelfPots.some(free)?'Tüte antippen, dann den Topf':'Alle Töpfe sind besetzt'
    },
    // Erdrand vor der Pflanze, dort landet der Bläuling auch ohne Blüten.
    perches:()=>shelfPots.flatMap(({left,top,soil})=>[-.6,.62].map(k=>({x:left+k*soil,y:top+16,h:4,weight:.6}))),
    airspace(){
      const {left,right}=screen()
      return {x:[50,wide?1130:710],y:[480,wide?740:1040],edge:[left-60,right+60],from:{y:560,h:200},spread:{y:80,h:350},top:-120}
    },
    // Vier Spalten, die letzten beiden Tüten stehen in der Mitte.
    seedPlace:i=>({x:125+170*(i%4)+(i>11?170:0),y:180+195*Math.floor(i/4)}),
    // Topf unter einem Bildpunkt. Auch die Pflanze darüber gehört dazu.
    potAt(p){
      // Vor den Töpfen beginnt der Bereich der Schale.
      const front=!wide&&p.y>835
      if(p.y<40||p.y>(front?1140:835))return null
      return shelfPots.filter(pot=>wide||(pot===bowl)===front)
        .filter(pot=>Math.abs(p.x-pot.left)<=pot.soil+24)
        .sort((a,b)=>Math.abs(a.left-p.x)-Math.abs(b.left-p.x))[0]??null
    },
    openPots:()=>picker.open(undefined,true),
    // Antippen der Topfwand mit freier Hand öffnet die Dekore für dieses Gefäss.
    touchWall(p){
      const i=[2,1,0].find(i=>{
        const {left,top,wall:[width,upper,lower]}=shelfPots[i]
        return Math.abs(p.x-left)<=width&&p.y>=top+upper&&p.y<=top+lower
      })
      if(i!==undefined)picker.open(i,true)
    },
    pose(e,sprouted){
      const pot=potOf(e)
      const size=sprouted?shelfSpecies[e.plant.species]:1.3
      return {x:pot.left,y:pot.top,factor:size*pot.scale}
    },
    paintSoil(){
      shelfPots.forEach((pot,i)=>{
        const entry=garden.plants.find(e=>potOf(e)===pot)
        const spot=garden.wet.find(w=>Math.hypot(w.x-pot.x,w.y-pot.y)<16)
        // Ohne Pflanze gibt es keinen Wurzelbereich, dann zählt der sichtbare Fleck.
        const cells=entry?garden.beds[entry.slot].moisture:Array(17).fill(spot?.amount??0)
        const step=(pot.soil-6)/8
        $('potWet'+i).innerHTML=cells.map((v,j)=>v?`<ellipse cx="${(j-8)*step}" cy="${5+7*Math.sin(j*4)}" rx="${19+v*17}" ry="${10+v*19}" fill="#382119" opacity="${v*.71}"/>`:'').join('')
      })
    }
  }
}

function drawShelf(){
  let crumbs=['','',''],flecks='',leaves=''
  for(let i=0;i<360;i++){
    const pot=shelfPots[i%3]
    crumbs[i%3]+=`<ellipse cx="${(rand()*2-1)*pot.soil}" cy="${rand()*62-26}" rx="${1+rand()*5}" ry="${1+rand()*2}" fill="${rand()<.5?'#fff0bc':'#522e20'}" opacity=".36"/>`
  }
  for(let i=0;i<330;i++)flecks+=`<ellipse cx="${rand()*1700-470}" cy="${745+rand()*760}" rx="${1+rand()*5}" ry="${1+rand()*2}" fill="${rand()<.5?'#fff0bc':'#522e20'}" opacity=".14"/>`
  for(let i=0;i<60;i++)leaves+=`<ellipse rx="62" ry="21" transform="translate(${rand()*420-160} ${rand()*620-300}) rotate(${rand()*110-80})"/>`
  const drawing=`<defs>${potDefs()}
    <linearGradient id="wall" x2=".85" y2=".4"><stop stop-color="#fff0cc"/><stop offset="1" stop-color="#e4bc8f"/></linearGradient>
    <linearGradient id="windowSky" href="#sky" y1="-280" y2="330"/>
    <clipPath id="windowPane"><path d="M350 440V20a180 180 0 0 1 360 0V440Z"/></clipPath>
    <clipPath id="potSoil0"><ellipse rx="166" ry="39"/></clipPath>
    <clipPath id="potSoil2"><ellipse rx="190" ry="42"/></clipPath>
    <clipPath id="potSoil1"><ellipse rx="130" ry="38"/></clipPath>
  </defs>
  <g id="shelf">
    <path fill="url(#wall)" d="M-2000-1500H3200V760H-2000Z"/>
    <g fill="#846941" opacity=".19" filter="url(#soft)">${leaves}</g>
    <path d="M326 440V20a204 204 0 0 1 408 0V440" fill="#ffebbf" stroke="#b28157" stroke-width="3"/>
    <g clip-path="url(#windowPane)">
      <path fill="url(#windowSky)" d="M340-220H720V450H340Z"/>
      <g id="windowClouds"></g>
      <path fill="#93aaa0" d="M340 250Q420 190 500 222T720 180V450H340Z"/>
      <path fill="#c1bd74" d="M340 318Q540 230 720 268V450H340Z"/>
      <path fill="#8b9a56" d="M340 300Q520 300 720 372V450H340Z"/>
      <path fill="#657f53" d="M340 400Q580 322 720 330V450H340Z"/>
      <g fill="#405f47">${[[412,318,74],[438,312,98],[618,322,82],[646,326,120],[676,346,92]].map(([x,y,h])=>
        `<path transform="translate(${x} ${y}) scale(${h/100})" d="M0 0Q-22 0 0-100Q23 0 0 0"/>`).join('')}</g>
    </g>
    <path fill="#ffdfaa" stroke="#bc946d" stroke-width="3" d="M350 432H710L756 462H304Z"/>
    <path fill="#c29265" d="M304 463H756V482H304Z"/>
    <path fill="#f5dfba" d="M-2000 735H3200V2600H-2000Z"/>
    <path fill="#dcba92" d="M-2000 735H3200V750H-2000Z"/>
    <path fill="none" stroke="#bd9874" stroke-width="3" d="M-900 1010L370 1002L2000 1012M150 750L20 1006M610 750L735 1006M370 1002L372 1500"/>
    ${flecks}
    ${shelfPots.map((pot,i)=>`<g id="pot${i}" transform="translate(${pot.left} ${pot.top})">
      <g id="potBack${i}"/>
      <g transform="translate(0 ${pot.rim})" clip-path="url(#potSoil${i})"><ellipse cy="12" rx="${pot.soil+12}" ry="44" fill="#90542f"/><g id="potWet${i}"/>${crumbs[i]}</g>
      <g id="potFront${i}" pointer-events="none"/>
      <ellipse id="potFree${i}" class="potFree" cy="${pot.rim}" rx="${pot.soil+13}" ry="46" fill="#fff6a8" fill-opacity=".3" stroke="#fff3a0" stroke-width="7"/>
    </g>`).join('')}
  </g>`
  $('shade').insertAdjacentHTML('beforebegin',drawing)
  $('shelf').append($('plots'))
  $('windowClouds').append($('clouds'))
  $('clouds').setAttribute('transform','translate(300 -90) scale(.45)')
  for(const id of ['terrain','heavens','glow'])$(id).setAttribute('display','none')
}
