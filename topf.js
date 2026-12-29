// Topfansicht für kleine Bildschirme. Zwei Töpfe und eine flache Schale stehen auf einer Ablage vor dem Fenster.
// Im Spielstand ist jeder Topf ein fester Platz im Beet (x, y). Format, Wachstum und
// Wasserhaushalt bleiben dadurch gleich. left und top bezeichnen die Mitte der Erde im Bild.
const shelfPots=[
  {x:400,y:415,left:205,top:560,soil:166,scale:1},
  {x:780,y:415,left:572,top:612,soil:130,scale:.85},
  // Schale. Ihren Ort im Bild bestimmt arrange() nach dem Format des Bildschirms.
  {x:590,y:415,left:380,top:1000,soil:190,scale:.85}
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
    for(const [id,left,shape] of [['seeds',105,'rotate(-12) scale(.73)'],['shovel',275,'rotate(38) scale(.99)'],
      ['shears',450,'rotate(12) scale(.45)'],['can',645,'scale(.35)']]){
      $(id).setAttribute('transform',`translate(${x+left} ${y}) ${shape}`)
    }
    $('seedMenu').setAttribute('transform',wide?'translate(210 0)':'translate(0 160)')
  }
  arrange()
  const free=pot=>!garden.plants.some(e=>potOf(e)===pot)
  return {
    potOf,screen,arrange,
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
  const drawing=`<defs>
    <linearGradient id="wall" x2=".85" y2=".4"><stop stop-color="#fff0cc"/><stop offset="1" stop-color="#e4bc8f"/></linearGradient>
    <linearGradient id="clay"><stop stop-color="#b65a38"/><stop offset=".18" stop-color="#f49c63"/><stop offset=".48" stop-color="#e8804d"/><stop offset=".9" stop-color="#aa492f"/><stop offset="1" stop-color="#c56642"/></linearGradient>
    <linearGradient id="ochre"><stop stop-color="#ae592f"/><stop offset=".23" stop-color="#ffbe71"/><stop offset=".58" stop-color="#efa059"/><stop offset=".91" stop-color="#b66036"/><stop offset="1" stop-color="#cd7944"/></linearGradient>
    <linearGradient id="windowSky" href="#sky" y1="-280" y2="330"/>
    <clipPath id="windowPane"><path d="M350 440V20a180 180 0 0 1 360 0V440Z"/></clipPath>
    <clipPath id="potSoil0"><ellipse rx="166" ry="39"/></clipPath>
    <linearGradient id="glaze"><stop stop-color="#3d6f77"/><stop offset=".2" stop-color="#9cc9c2"/><stop offset=".5" stop-color="#6ba5a3"/><stop offset=".9" stop-color="#35636d"/><stop offset="1" stop-color="#4d8389"/></linearGradient>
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
    <g transform="translate(${shelfPots[0].left} ${shelfPots[0].top})">
      <ellipse cx="40" cy="222" rx="205" ry="36" filter="url(#soft)" fill="#73452b" opacity=".34"/>
      <g transform="translate(-370 -492)">
        <g stroke="#743c29" stroke-width="4">
          <path fill="url(#clay)" d="M202 522L236 702C242 757 498 757 504 702L538 522Z"/>
          <path fill="#703223" opacity=".43" stroke="none" d="M207 549Q330 617 530 565L536 529H203Z"/>
          <path fill="url(#clay)" d="M183 488L187 541C204 602 542 601 553 541L557 488Z"/>
          <ellipse cx="370" cy="488" rx="187" ry="50" fill="#ffa974"/>
          <ellipse cx="370" cy="488" rx="166" ry="39" fill="#693922"/>
        </g>
        <path fill="none" stroke="#ffd299" stroke-width="4" opacity=".65" d="M195 519Q224 547 342 549M238 590L254 674M260 696Q279 720 362 721"/>
      </g>
      <g transform="translate(0 -4)" clip-path="url(#potSoil0)"><ellipse cy="12" rx="172" ry="40" fill="#945b36"/><g id="potWet0"/>${crumbs[0]}</g>
      <ellipse id="potFree0" class="potFree" cy="-4" rx="180" ry="46" fill="#fff6a8" fill-opacity=".3" stroke="#fff3a0" stroke-width="7"/>
    </g>
    <g transform="translate(${shelfPots[1].left} ${shelfPots[1].top})">
      <ellipse cx="34" cy="176" rx="150" ry="30" filter="url(#soft)" fill="#73452b" opacity=".35"/>
      <g stroke="#763e29" stroke-width="4">
        <path fill="url(#ochre)" d="M-137 26L-111 159C-104 207 104 207 111 159L137 26Z"/>
        <path fill="#864825" opacity=".56" stroke="none" d="M-134 46C-124 113 120 114 133 49L137 21H-137Z"/>
        <path fill="url(#ochre)" d="M-151-4L-147 39C-141 98 140 102 147 39L151-4Z"/>
        <ellipse cy="-4" rx="151" ry="47" fill="#ffc886"/>
        <ellipse cy="-4" rx="130" ry="38" fill="#673722"/>
      </g>
      <path d="M-143 17Q-119 51-12 52M-119 86L-106 148M-95 162Q-68 180-18 180" stroke="#ffe8ae" opacity=".78" fill="none" stroke-width="4"/>
      <path d="M-120 103C-77 143 78 141 120 103L116 126C73 166-78 165-116 126Z" fill="#367568" stroke="#754430" stroke-width="2.5"/>
      <g transform="translate(0 -4)" clip-path="url(#potSoil1)"><ellipse cy="12" rx="145" ry="41" fill="#90542f"/><g id="potWet1"/>${crumbs[1]}</g>
      <ellipse id="potFree1" class="potFree" cy="-4" rx="144" ry="44" fill="#fff6a8" fill-opacity=".3" stroke="#fff3a0" stroke-width="7"/>
    </g>
    <g id="pot2">
      <ellipse cx="38" cy="100" rx="205" ry="28" filter="url(#soft)" fill="#73452b" opacity=".36"/>
      <g stroke="#28474e" stroke-width="4">
        <path fill="url(#glaze)" d="M-88 84L-80 110C-60 120 60 120 80 110L88 84Z"/>
        <path fill="url(#glaze)" d="M-208 6C-196 66-128 100-66 102Q0 106 66 102C128 100 196 66 208 6Z"/>
        <path fill="#1f4650" opacity=".34" stroke="none" d="M-202 24C-110 72 110 72 202 24L206 8H-206Z"/>
        <path fill="url(#glaze)" d="M-213-6L-211 8C-190 68 190 68 211 8L213-6Z"/>
        <ellipse cy="-6" rx="213" ry="52" fill="#b9ddd3"/>
        <ellipse cy="-5" rx="190" ry="42" fill="#5a3322"/>
      </g>
      <path d="M-200 18Q-160 50-50 54M-168 62Q-128 88-78 92" stroke="#e3f6ea" opacity=".75" fill="none" stroke-width="4"/>
      <g transform="translate(0 -5)" clip-path="url(#potSoil2)"><ellipse cy="11" rx="202" ry="44" fill="#90542f"/><g id="potWet2"/>${crumbs[2]}</g>
      <ellipse id="potFree2" class="potFree" cy="-5" rx="202" ry="47" fill="#fff6a8" fill-opacity=".3" stroke="#fff3a0" stroke-width="7"/>
    </g>
  </g>`
  $('shade').insertAdjacentHTML('beforebegin',drawing)
  $('shelf').append($('plots'))
  $('windowClouds').append($('clouds'))
  $('clouds').setAttribute('transform','translate(300 -90) scale(.45)')
  for(const id of ['terrain','heavens','glow'])$(id).setAttribute('display','none')
}
