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
