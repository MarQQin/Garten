import assert from 'node:assert/strict'
import {test} from 'node:test'
import {audioFrameError,launch,serve,until,withoutPour} from './browser.mjs'

test('Gartenton · Scherenschnitt und einmalige Mausgeräusche während der Wiedergabe',async t=>{
  const chrome=await launch(t)
  const js=chrome.evaluate
  await chrome.visit(await serve(t,{channel:'dev',handle(req,res){res.writeHead(404).end()}}),true)
  assert.equal(await js('!!audio'),false)
  await chrome.mouse('Pressed',400,400)
  await chrome.mouse('Released',400,400)
  await until(()=>js("audio?.state==='running'&&Object.keys(soundBuffers).length===6"),'Ton freigegeben')
  assert.ok(await audioFrameError(js,'rustle',3.6)<=1)
  assert.ok(await audioFrameError(js,'cut',.6)<=1)
  await js(`window.heard=[];const effect=gardenEffect
    gardenEffect=(...args)=>{
      const source=effect(...args)
      if(source)heard.push([args[0]==='rustle'?'run':args[0],source,args[2]])
      return source
    }
    cutSound();$('voleScene').value='seed';$('voleScene').onchange()`)
  const sounds=()=>js('heard.map(([name])=>name)')
  const expected=['cut']
  for(const [ms,name] of [[0,'shelter'],[4100,'run'],[7920,'run'],[9970,'eat'],[11960,'eat'],[14050,'eat'],[15630,'eat'],[17480,'run'],[4100,'run']]){
    await js(`$('voleTime').value=${ms};$('voleTime').oninput();drawGarden()`)
    assert.deepEqual(await sounds(),expected)
    await js("$('volePlay').click()")
    expected.push(name)
    await until(()=>js('heard.length>='+expected.length),name)
    await js("$('volePlay').click()")
    assert.deepEqual(await sounds(),expected)
  }
  assert.equal(await js(`new Set(heard.filter(([name])=>name==='run').map(([,src,offset])=>
    src.buffer===soundBuffers.run?'leaves':offset)).size`),4)
  await js('setSound(false);cutSound()')
  assert.deepEqual(await sounds(),expected)
})

test('Rötelmaus · nur lokale Vorschau, keine zusätzlichen Speicherungen',async t=>{
  const chrome=await launch(t)
  const js=chrome.evaluate
  const writes=[]
  const remote=channel=>({channel,handle(req,res){
    if(req.method!=='GET')writes.push(req.method)
    res.writeHead(404).end()
  }})
  for(const channel of ['test','prod']){
    await chrome.visit(await serve(t,remote(channel)),true)
    assert.equal(await js("!!$('volePreview')||!!$('vole')"),false)
  }
  const dev=await serve(t,remote('dev'))
  await chrome.visit(dev)
  assert.equal(await js("!!$('volePreview')||!!$('vole')"),false)
  await chrome.visit(dev,true)
  await js(`document.querySelector('[data-pose="peek"]').click()`)
  assert.equal(await js("!!$('volePreview')&&!!$('vole')"),true)
  assert.equal(await js("['vole','voleBank','voleCover'].every(id=>getComputedStyle($(id)).pointerEvents==='none')"),true)
  const pose=name=>js(`document.querySelector('[data-pose="${name}"]').click()`)
  const snapshot=()=>js('[garden.revision,localState.saved,localState.sync,previous,localState.pending]')
  const initial=await snapshot()
  const angles=[0,45,90,135,180,225,270,315]
  const heading=()=>js("Number($('vole').querySelector('[data-heading]').dataset.heading)")
  for(const angle of angles){
    await js(`document.querySelector('[data-angle="${angle}"]').click()`)
    assert.equal(await heading(),angle)
  }
  await js("$('voleScene').value='circle';$('voleScene').onchange()")
  for(const [i,angle] of angles.entries()){
    await js(`$('voleTime').value=${1250*i};$('voleTime').oninput()`)
    assert.equal(await heading(),angle)
    assert.equal(await js("!!$('vole').querySelector('[fill=\"#bc7869\"]')"),angle!==270)
  }
  await js("document.querySelector('[data-angle=\"0\"]').click()")
  assert.deepEqual(await snapshot(),initial)
  await js(`$('voleNear').click();$('voleOutline').click();$('volePoints').click();
    $('voleSize').value='38';$('voleSize').dispatchEvent(new Event('change',{bubbles:true}))`)
  assert.equal(await js("camera.z===5&&$('vole').classList.contains('silhouette')"),true)
  for(const name of ['run','eat','hide','peek']){
    await pose(name)
    await js('drawGarden();drawGarden()')
    assert.equal(await js("document.querySelectorAll('#plots #vole').length"),name==='hide'?0:1)
    if(name!=='hide'){
      assert.equal(await js("!!$('vole').querySelector('[clip-path]')"),name==='peek')
      assert.ok(await js("$('vole').getBBox().width>10"))
      assert.ok(await js(`(()=>{
        const {x,y,width,height}=$('vole').getBoundingClientRect()
        const bottom=new DOMPoint(x+width,y+height).matrixTransform(tools.getScreenCTM().inverse())
        return y>0&&x>0&&bottom.y<640&&bottom.x<1200
      })()`))
    }
  }
  await js("$('voleWide').click();$('voleOutline').click();$('volePoints').click()")
  assert.deepEqual(await snapshot(),initial)
  assert.equal(await js('camera.z'),1)
  assert.ok(await js("Object.values(volePlaces()).every(({x,y})=>ground(x,y)<1.001)"))
  await pose('run')
  await js(`plantAt(garden,{x:175,y:408},'basilikum')
    plantAt(garden,{x:175,y:525},'farn')
    for(let i=0;i<13;i++)plantAt(garden,{x:310+140*(i%5),y:270+130*Math.floor(i/5)},'walderdbeere')
    drawGarden();window.firstMouse=$('vole');void 0`)
  assert.equal(await js("views.size"),15)
  assert.equal(await js("views.get(0).group.nextElementSibling===firstMouse&&views.get(1).group.previousElementSibling===firstMouse"),true)
  await js("$('voleFront').click()")
  assert.equal(await js("$('plots').lastElementChild===firstMouse"),true)
  await js("$('voleFront').click()")
  async function tap(x,y){
    await chrome.touch('Start',x,y)
    await chrome.touch('End')
  }
  await tap(1040,740)
  assert.equal(await js('mode'),'can')
  await withoutPour(js,async()=>{
    await chrome.touch('Start',170,454)
    await chrome.touch('Cancel')
  })
  assert.deepEqual(await snapshot(),initial)
  await tap(170,454)
  await until(()=>js('!localState.pending&&!!localState.saved'),'Guss gesichert')
  assert.equal(await js('localState.saved.revision'),initial[0]+1)
  assert.equal(await js("firstMouse===$('vole')&&garden.wet.length===1&&views.size===15"),true)
  const watered=await snapshot()
  await pose('eat')
  await pose('hide')
  assert.deepEqual(await snapshot(),watered)
  assert.deepEqual(writes,[])
})

test('Rötelmaus · zehn Sekunden, Wende, Pause und Wiederholung',async t=>{
  const chrome=await launch(t)
  const js=chrome.evaluate
  await chrome.visit(await serve(t,{channel:'dev',handle(req,res){res.writeHead(404).end()}}),true)
  const seek=ms=>js(`$('voleTime').value=${ms};$('voleTime').oninput()`)
  const time=()=>js("$('voleTime').valueAsNumber")
  const image=()=>js("[$('voleBlade').getAttribute('transform'),$('vole')?.innerHTML]")
  const nose=()=>js(`(()=>{
    const x=node=>{const box=node.getBoundingClientRect();return box.x+box.width/2}
    return x($('vole').querySelector('[fill="#bc7869"]'))-x($('vole').querySelector('ellipse'))
  })()`)
  await js("$('voleScene').value='short';$('voleScene').onchange()")
  await js("$('voleNear').click();$('volePlay').click()")
  await until(async()=>await time()>200,'Abspielen')
  await js("$('volePlay').click()")
  const paused=await time()
  await js("$('voleNext').click()")
  assert.equal(await time(),paused+40)
  await js("$('volePrev').click()")
  assert.equal(await time(),paused)
  await seek(4550)
  const outbound=await image()
  await js('drawGarden();drawGarden()')
  assert.deepEqual(await image(),outbound)
  await seek(6950)
  assert.ok(await nose()>0)
  await seek(7230)
  assert.ok(await nose()<0)
  await seek(8050)
  assert.ok(await nose()<0)
  await seek(4550)
  assert.deepEqual(await image(),outbound)
  await js("$('voleRate').value='0.25';$('volePlay').click();window.dispatchEvent(new Event('pagehide'))")
  await js("new Promise(resolve=>setTimeout(resolve,150))")
  assert.equal(await time(),4550)
  await js("window.dispatchEvent(new Event('pageshow'))")
  await until(async()=>await time()>4550,'Fortsetzen')
  await seek(9900)
  await js("$('voleRate').value='1';$('voleLoop').click();$('volePlay').click()")
  await until(async()=>await time()<1000,'Schleife')
  await js("$('voleLoop').click();$('voleRestart').click()")
  await until(async()=>await time()===10000,'vollständiger Besuch',400)
  assert.equal(await js("!!$('vole')"),false)
  assert.equal(await js("$('volePlay').textContent"),'Wiederholen')
  assert.deepEqual(await js('[garden.revision,localState.saved,localState.sync,previous]'),[0,null,null,null])
  await js("$('volePlay').click()")
  await until(async()=>await time()<1000,'Neustart')
  await js('garden=structuredClone(garden);drawGarden()')
  assert.equal(await time(),0)
  assert.equal(await js("$('volePlay').textContent"),'Abspielen')
})

test('Rötelmaus · ein Kern, Sicherung und Flucht beim Giessen',async t=>{
  const chrome=await launch(t)
  const js=chrome.evaluate
  await chrome.visit(await serve(t,{channel:'dev',handle(req,res){res.writeHead(404).end()}}),true)
  const seek=ms=>js(`$('voleTime').value=${ms};$('voleTime').oninput()`)
  const action=()=>js("$('voleAction').textContent")
  const time=()=>js("$('voleTime').valueAsNumber")
  const tap=async(x,y)=>{
    await chrome.touch('Start',x,y)
    await chrome.touch('End')
  }
  const water=async offset=>{
    const [x,y]=await js(`(()=>{
      const d=volePlaces().D
      return [camera.x+(d.x+${offset})*camera.z,camera.y+d.y*camera.z]
    })()`)
    await tap(x,y)
    await until(()=>js('!localState.pending'),'Guss gespeichert')
  }
  await js("$('voleScene').value='seed';$('voleScene').onchange()")
  await seek(0)
  await js("window.kernelNode=$('voleGrain');void 0")
  for(const [ms,owner] of [[5300,'voleBank'],[6690,'voleBank'],[6700,'mouth'],[7600,'mouth'],
      [8450,'mouth'],[9480,'paws'],[12000,'paws'],[16400,'paws'],[8000,'mouth'],[100,'voleBank']]){
    await seek(ms)
    assert.equal(await js("document.querySelectorAll('#voleGrain').length"),1)
    assert.equal(await js("kernelNode===$('voleGrain')"),true)
    assert.equal(await js("kernelNode.parentNode.dataset.seedAt||kernelNode.parentNode.id"),owner)
  }
  await seek(16900)
  await js("$('volePlay').click()")
  await until(async()=>await action()==='Rückzug','Fressplatz verlassen')
  assert.equal(await js("!!$('voleGrain')"),false)
  await until(async()=>await time()===20000,'Zweiter Ausgang')
  assert.equal(await js("!!$('vole')"),false)
  assert.deepEqual(await js('[garden.revision,localState.saved,localState.sync]'),[0,null,null])

  await tap(1040,740)
  assert.equal(await js('mode'),'can')
  await seek(10500)
  await js("$('volePlay').click()")
  await water(165)
  assert.equal(await action(),'Knabbern')
  await water(80)
  await until(async()=>await action()==='Sichern','Aufmerken')
  const still=await time()
  await js('drawGarden();drawGarden()')
  assert.equal(await time(),still)
  assert.equal(await js("kernelNode.parentNode.dataset.seedAt"),'paws')
  await until(async()=>await action()==='Knabbern'&&await time()>still,'Weiterfressen')
  await js("$('voleNear').click()")
  assert.equal(await js('camera.z'),3)
  await water(80)
  await until(async()=>await action()==='Sichern','Aufmerken mit Zoom')
  await water(12)
  await until(async()=>await action()==='Flucht','Rückzug zum zweiten Ausgang')
  await until(async()=>await time()===20000,'Versteckt')
  assert.equal(await js("!!$('vole')||!!$('voleGrain')"),false)
  assert.equal(await js('localState.saved.revision'),4)
  await js("$('voleRestart').click()")
  await until(async()=>await time()<1000,'Wiederholung nach Flucht')
  assert.equal(await js("kernelNode.parentNode.id"),'voleBank')
  await seek(5400)
  await js("$('voleWide').click();$('volePlay').click()")
  await tap(155,465)
  await until(async()=>await action()==='Flucht','Flucht vor der Aufnahme')
  await until(async()=>await time()===20000,'Zurück unter der Wurzel')
  assert.equal(await js("kernelNode.parentNode.id"),'voleBank')
})
