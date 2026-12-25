// Besuchsuhr und Bildtakt für kleine Tiere. Wartezeit läuft nur bei sichtbarem
// Garten, danach wird nichts nachgeholt. Tiere speichern nichts im Spielstand.
function createVisits({visible,delay,begin,frame}){
  let state=crypto.getRandomValues(new Uint32Array(1))[0]
  function random(){
    state=(Math.imul(1664525,state)+1013904223)>>>0
    return state/4294967296
  }
  const paused=()=>document.hidden||$('settings').open
  let remaining=delay(true,random),request=null,last=null
  function tick(now){
    // Ein langer Bildabstand stammt aus einer Pause und wird gekürzt.
    const ms=last===null||paused()?0:Math.min(100,now-last)
    last=now
    if(frame(ms))request=requestAnimationFrame(tick)
    else {request=null;remaining=delay(false,random)}
  }
  function start(){
    if(request!==null)return
    if(!begin(random)){remaining=20000;return}
    last=null
    request=requestAnimationFrame(tick)
  }
  setInterval(()=>{
    if(request!==null||!ready||paused()||!visible())return
    remaining=Math.max(0,remaining-1000)
    if(!remaining&&!drag&&!localState.restoring)start()
  },1000)
  return {start,random,active:()=>request!==null,stop(first=false){
    if(request!==null)cancelAnimationFrame(request)
    request=null
    remaining=delay(first,random)
  }}
}

// Rahmen und Schaltflächen der lokalen Tiervorschau.
function animalPanel(id,title,content){
  const panel=document.createElement('details')
  panel.id=id
  panel.className='animalPreview'
  panel.open=true
  const buttons=(key,entries)=>entries.map(([value,label,name])=>
    `<button data-key="${key}" value="${value}"${name?` aria-label="${name}"`:''}>${label}</button>`).join('')
  panel.innerHTML=`<style>
      .animalPreview{position:fixed;top:18px;right:18px;width:330px;max-width:calc(100vw - 32px);max-height:54vh;overflow:auto;
        border:1px solid #74563155;border-radius:18px;background:#fff5deef;
        color:#60452f;font:14px system-ui,sans-serif;box-shadow:0 3px 10px #44271326}
      #growthControls:not([hidden])~.animalPreview{top:78px}
      .animalPreview summary{padding:9px 14px;cursor:pointer;font:18px Georgia,serif}
      .animalPreview details summary{padding-top:5px;font:inherit}
      .animalPreview div{display:flex;gap:6px;padding:0 10px 9px;align-items:center;flex-wrap:wrap}
      .animalPreview button{font:inherit;cursor:pointer;color:inherit;
        background:#fffaf1;border-radius:12px;border:1px solid #cbb38e;padding:6px 9px;min-height:36px}
      .animalPreview button[aria-pressed=true]{background:#345f50;color:#fff8e9;border-color:#345f50}
      .animalPreview button:disabled,.animalPreview input:disabled{opacity:.45;cursor:default}
      .animalPreview input[type=range]{flex:1;min-width:90px}
      .animalPreview input{accent-color:#345f50;vertical-align:middle}
      .silhouette [fill]:not([fill="none"]){fill:#2b211c}
      .silhouette [stroke]:not([stroke="none"]){stroke:#2b211c}
    </style><summary>${title}</summary>${content(buttons)}`
  document.body.append(panel)
  return panel
}

// Abspielen, Regler und Einzelbild einer Vorschau. Jede Zeit ergibt ein festes Bild.
function animalPlayer(prefix,{duration,rate,draw}){
  const at=name=>$(prefix+name)
  let playing=false,frame=null,last=null
  const player={time:0,load(){
    at('Time').max=Math.floor(duration())
    player.time=Math.min(player.time,duration())
    play(playing)
    paint()
  }}
  function paint(){
    draw()
    at('Time').value=player.time
    at('Clock').textContent=(player.time/1000).toFixed(2).replace('.',',')+' s'
  }
  function play(on){
    playing=on&&duration()>0
    if(frame!==null)cancelAnimationFrame(frame)
    frame=last=null
    if(playing)frame=requestAnimationFrame(tick)
    for(const name of ['Play','Time','Prev','Next'])at(name).disabled=!duration()
    at('Play').textContent=playing?'Pause':'Abspielen'
  }
  function tick(now){
    // Nach einer Pause im Hintergrund weiterlaufen, ohne Zeit nachzuholen.
    player.time+=last===null?0:Math.min(100,now-last)*rate()
    last=now
    if(player.time>=duration()){
      if(!at('Loop').checked){player.time=duration();play(false);paint();return}
      player.time%=duration()
    }
    paint()
    frame=requestAnimationFrame(tick)
  }
  function seek(ms){
    play(false)
    player.time=Math.max(0,Math.min(duration(),ms))
    paint()
  }
  at('Play').onclick=()=>{
    if(!playing&&player.time>=duration())player.time=0
    play(!playing)
  }
  at('Time').oninput=e=>seek(e.target.valueAsNumber)
  at('Prev').onclick=()=>seek(player.time-1000/60)
  at('Next').onclick=()=>seek(player.time+1000/60)
  return player
}
