// Auswahl der Topfdekore. Die Wahl ist eine Einstellung dieses Geräts und gehört nicht zum Spielstand.
function createPotPicker(dress){
  const key='garten:toepfe:'+instanceId
  const names=['Linker Topf','Rechter Topf','Schale']
  const frames=['-212 -66 440 344','-176 -64 364 290','-290 -166 580 312']
  const byKey=new Map(potDesigns.map(design=>[design.k,design]))
  let stored
  try{stored=JSON.parse(localStorage.getItem(key))}catch{}
  // Unbekannte Schlüssel zeigen das ursprüngliche Gefäss, etwa nach einem Rückwechsel der Version.
  const chosen=names.map((_,i)=>byKey.has(stored?.[i])?stored[i]:'original')
  chosen.forEach((name,i)=>dress(i,byKey.get(name)))

  const dialog=document.createElement('dialog')
  dialog.id='potDialog'
  dialog.lang='de'
  dialog.setAttribute('aria-labelledby','potTitle')
  dialog.innerHTML=`<header><h1 id="potTitle">Töpfe gestalten</h1><button id="closePots" aria-label="Schliessen" autofocus>×</button>
    <div id="potTabs" role="group" aria-label="Gefäss">${names.map((name,i)=>`<button value="${i}">${name}</button>`).join('')}</div></header>
    <p id="potNote" role="status" hidden>Die Wahl gilt nur bis zum Neuladen.</p><div id="potChoices"></div>`
  document.body.append(dialog)
  const list=dialog.querySelector('#potChoices'),tabs=[...dialog.querySelector('#potTabs').children]

  // Gezeichnet wird erst kurz vor dem Einblenden. Verläufe und Ausschnitte stehen schon in der Szene.
  const lazy=new IntersectionObserver(entries=>{
    for(const {isIntersecting,target} of entries)if(isIntersecting){
      lazy.unobserve(target)
      target.innerHTML=potPicture(pot,byKey.get(target.parentElement.value))
    }
  },{root:dialog,rootMargin:'250px'})
  let pot=0,openedAt=-Infinity
  const mark=()=>{for(const tile of list.querySelectorAll('button'))tile.setAttribute('aria-pressed',tile.value===chosen[pot])}
  function show(i){
    pot=i
    lazy.disconnect()
    tabs.forEach((tab,n)=>tab.setAttribute('aria-pressed',n===i))
    list.innerHTML=potGroups.map((group,g)=>`<h2>${group}</h2><div class="potTiles">${potDesigns.map((design,n)=>design.g===g?
      `<button value="${design.k}"><svg viewBox="${frames[i]}" style="aspect-ratio:${frames[i].split(' ').slice(2).join('/')}" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"></svg><span>${n?n+' · ':''}${design.n}</span></button>`:'').join('')}</div>`).join('')
    mark()
    for(const image of list.querySelectorAll('svg'))lazy.observe(image)
    if(chosen[i]==='original')dialog.scrollTop=0
    else list.querySelector('[aria-pressed=true]').scrollIntoView({block:'center'})
  }
  function open(i=pot,touched=false){
    if(dialog.open)return
    openedAt=touched?performance.now():-Infinity
    dialog.showModal()
    show(i)
  }
  dialog.onclick=e=>{
    // Safari liefert nach dem Antippen noch einen Klick, der sonst eine Kachel träfe.
    if(performance.now()-openedAt<400)return
    const hit=e.target.closest('button')
    if(e.target===dialog||hit?.id==='closePots')return dialog.close()
    if(!hit)return
    if(tabs.includes(hit))return show(Number(hit.value))
    chosen[pot]=hit.value
    dress(pot,byKey.get(hit.value))
    mark()
    try{localStorage.setItem(key,JSON.stringify(chosen));dialog.querySelector('#potNote').hidden=true}
    catch{dialog.querySelector('#potNote').hidden=false}
  }
  // Die Kacheln enthalten viele Pfade, geschlossen braucht sie niemand.
  dialog.onclose=()=>{lazy.disconnect();list.replaceChildren()}
  return {open,chosen}
}
