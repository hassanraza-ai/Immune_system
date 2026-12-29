// Small, local-only QA fixtures. The test server runs on the GitHub runner.
// Each browser context gets a fresh profile. No production account or save is used.
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
module.exports=async function visuals(browser) {
  const page=await browser.newPage({viewport:{width:1180,height:774},hasTouch:true,reducedMotion:'no-preference'})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',message=>{
    if(message.type()==='error' && /SHADER|WebGLProgram/.test(message.text())) errors.push(message.text())
  })
  const click=a=>page.locator('button[data-act="'+a+'"]').first().click()
  async function frame(name) {
    await page.waitForTimeout(420)
    const data=await page.screenshot({type:'jpeg',quality:72})
    const small=await page.evaluate(async bytes=>{
      const pic=new Image()
      pic.src='data:image/jpeg;base64,'+bytes
      await pic.decode()
      const canvas=document.createElement('canvas')
      canvas.width=Math.min(innerWidth,760)
      canvas.height=Math.round(canvas.width*innerHeight/innerWidth)
      const ctx=canvas.getContext('2d')
      ctx.drawImage(pic,0,0,canvas.width,canvas.height)
      return canvas.toDataURL('image/jpeg',.56).split(',')[1]
    },data.toString('base64'))
    assert.ok(small.length>2500,'Unexpected blank frame')
    if(process.env.RUNNER_TEMP) {
      const out=path.join(process.env.RUNNER_TEMP,'scene-checks')
      fs.mkdirSync(out,{recursive:true})
      fs.writeFileSync(path.join(out,name+'.jpg'),data)
    }
    const stats=await page.evaluate(async()=>{
      const {renderer}=await import('./graphics.js')
      const {calls,triangles}=renderer.info.render
      return {calls,triangles}
    })
    assert.ok(stats.calls>0 && stats.triangles>0,'Missing scene geometry')
    assert.ok(stats.calls<400 && stats.triangles<650000,'Fixture exceeded the software renderer budget')
    console.log(name+' WebGL workload',stats)
    const timing=await page.evaluate(async()=>{
      const samples=[]
      for(let i=0;i<8;i++) samples.push(await new Promise(ok=>requestAnimationFrame(ok)))
      return Math.round(7000/(samples[7]-samples[0]))
    })
    console.log(name+' paused callback sample '+timing+' fps')
  }
  await page.goto('http://127.0.0.1:8188/')
  const rig=await page.evaluate(async()=>{
    const {create,expose}=await import('./simulation.js')
    const s=create(888,false)
    s.routine='work'
    s.story.stage=2
    s.story.craft=620
    s.next=1400
    s.time=42*1440+800
    s.next=s.time+600
    expose(s,4,'flu','Respiratory particles reach the lungs.')
    Object.assign(s.regions[4],{load:48,inflammation:48,latent:0,prime:0})
    localStorage.setItem('immune-continuous-v3',JSON.stringify(s))
    const b=await (await fetch('./assets/sami.glb')).arrayBuffer()
    const length=new DataView(b).getUint32(12,true)
    const asset=JSON.parse(new TextDecoder().decode(new Uint8Array(b,20,length)))
    return [asset.nodes.map(n=>n.name),asset.meshes.map(m=>[m.name,m.extras?.targetNames]),asset.materials.map(m=>m.name)]
  })
  for (const bone of ['jaw','head','eye_L','eye_R']) assert.ok(rig[0].includes(bone))
  await click('start')
  await click('pause')
  const wait=()=>page.waitForFunction(()=>document.querySelector('#wait')?.hidden)
  await wait()
  await frame('body')
  const scene=await page.locator('#stage').getAttribute('data-scene')
  assert.ok(scene)
  // Set off toward the hand, then turn back while the long flight is underway.
  const mini=await page.locator('#mini').boundingBox()
  const destination=await page.evaluate(async()=>{
    const {places,toMini}=await import('./geography.js')
    return toMini(places[6])
  })
  await page.mouse.click(mini.x+destination[0]*mini.width,mini.y+destination[1]*mini.height)
  await page.keyboard.press('Home')
  await page.waitForFunction(()=>+document.querySelector('#stage').dataset.center.split(',')[2]>560)
  assert.equal(await page.locator('#stage').getAttribute('data-scene'),scene)
  await page.mouse.move(590,390)
  await page.mouse.wheel(0,-265)
  await page.waitForFunction(()=>+document.querySelector('#stage').dataset.center.split(',')[2]<380)
  await page.keyboard.press('Home')
  await page.waitForFunction(()=>+document.querySelector('#stage').dataset.center.split(',')[2]>577)
  const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('immune-continuous-v3')).orders)
  const dock=page.locator('#draft [data-unit="0"]')
  const marker=page.locator('.pin[data-act="area:4"]')
  const count=(await read()).length
  await dock.dragTo(marker)
  assert.equal((await read()).length,count+1)
  assert.equal((await read()).at(-1).to,4)
  await click('area:4')
  const clock=await page.locator('#clock').innerText()
  await click('view:tissue')
  await page.waitForSelector('#shell[data-view=tissue]')
  await page.waitForFunction(()=>+document.querySelector('#stage').dataset.center.split(',')[2]<16)
  await frame('tissue')
  await click('lenses')
  await click('lens:binding')
  await page.waitForSelector('#caption:has-text("Binding")')
  await page.waitForFunction(()=>+document.querySelector('#stage').dataset.center.split(',')[2]<4)
  assert.equal(await page.locator('#stage').getAttribute('data-scene'),scene)
  await frame('binding')
  await click('view:life')
  await page.waitForSelector('#shell[data-view=life]')
  await wait()
  await click('diary')
  await page.waitForSelector('dialog:has-text("boatbuilder")')
  await click('close')
  await click('expand')
  await frame('life')
  await click('view:map')
  await page.waitForSelector('#stage[data-scene]')
  await wait()
  await page.waitForFunction(()=>+document.querySelector('#stage').dataset.center.split(',')[2]<4)
  await click('view:map')
  await page.waitForFunction(()=>+document.querySelector('#stage').dataset.center.split(',')[2]>535)
  await frame('overview')
  await page.setViewportSize({width:390,height:844})
  await page.locator('#mini').waitFor()
  await marker.waitFor()
  await frame('phone')
  const cdp=await page.context().newCDPSession(page)
  const start=await dock.boundingBox(),end=await marker.boundingBox()
  const center=b=>({x:b.x+b.width/2,y:b.y+b.height/2})
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[center(start)]})
  await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[center(end)]})
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  await page.waitForFunction(n=>JSON.parse(localStorage.getItem('immune-continuous-v3')).orders.length===n,count+2)
  assert.equal((await read()).at(-1).to,4)
  assert.equal(await page.locator('#clock').innerText(),clock)
  const beforePinch=await page.locator('#stage').getAttribute('data-scene')
  const pinch=(type,width)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:width?
    [{id:1,x:195-width,y:445},{id:2,x:195+width,y:445}]:[]})
  await pinch('touchStart',30)
  await pinch('touchMove',80)
  await pinch('touchEnd',0)
  await page.waitForFunction(()=>+document.querySelector('#stage').dataset.center.split(',')[2]<420)
  assert.equal(await page.locator('#stage').getAttribute('data-scene'),beforePinch)
  await page.keyboard.press('Space')
  await page.waitForFunction(()=>document.querySelector('[data-act="pause"]').title==='Pause simulation')
  await page.keyboard.press('Space')
  await page.waitForFunction(()=>document.querySelector('[data-act="pause"]').title==='Resume simulation')
  assert.deepEqual(errors,[])
  await page.close()
}
