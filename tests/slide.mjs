// No host: exercise the production drag handler with a controlled draw and a real pointer.
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
const dist=resolve(import.meta.dirname,'../dist')
const browser=await chromium.launch(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{channel:'chrome'})
try {
  const page=await browser.newPage({viewport:{width:1040,height:760},colorScheme:'light'})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const out=resolve(dist,'slide')
  await mkdir(out,{recursive:true})
  await page.clock.install({time:new Date(2026,1,1,12)})
  await page.clock.pauseAt(new Date(2026,1,1,12,0,1))
  const advance=t=>page.clock.runFor(t)
  for(const file of ['playground','preview']){
    await page.goto(pathToFileURL(resolve(dist,'cindy-pet-'+file+'.html')).href)
    const body=page.locator(file==='playground'?'.stage .winter-mascot':'.portrait')
    const b=await body.boundingBox()
    const sample=()=>body.evaluate(e=>({grip:e.hasAttribute('data-grip'),held:e.hasAttribute('data-held'),carry:e.hasAttribute('data-carry'),lift:parseFloat(e.style.marginBottom)||0,react:e.dataset.reaction}))
    async function drag(dy,roll){
      await page.mouse.move(b.x+b.width/2,b.y+b.height*.5)
      await page.mouse.down();await page.mouse.move(b.x+b.width/2,b.y+b.height*.5-dy*b.height/37)
      await advance(680);assert((await sample()).held)
      await page.evaluate(v=>{window.savedRandom=Math.random;Math.random=()=>v},roll)
      await page.mouse.up()
      await page.evaluate(()=>{Math.random=window.savedRandom})
    }
    await drag(12,.32);assert(!(await sample()).grip);await advance(32);assert(!(await sample()).grip)
    let prev=Infinity
    for(let k=0;k<9;k++){
      await advance(100)
      const state=await sample()
      assert(state.lift<=prev && state.lift>0 && state.grip && !state.held)
      prev=state.lift
    }
    await advance(1600);assert(!(await sample()).carry);assert.equal((await sample()).lift,0)
    await drag(12,.34);assert(!(await sample()).grip);await advance(1300)
    await drag(4,0);assert(!(await sample()).grip);await advance(1300)
    await drag(12,0);await advance(220)
    const during=await body.boundingBox()
    await page.mouse.move(during.x+during.width/2,during.y+during.height*.4);await page.mouse.down();await page.mouse.move(during.x+during.width/2,during.y+during.height*.4-14)
    await advance(80);assert((await sample()).held);assert(!(await sample()).grip)
    await page.evaluate(()=>document.querySelector('[data-held]').parentElement.dispatchEvent(new PointerEvent('pointercancel',{bubbles:true})))
    await page.mouse.up();assert(!(await sample()).carry)
    await page.emulateMedia({reducedMotion:'reduce'});await body.evaluate(e=>e.offsetWidth);await advance(60)
    await drag(12,0);assert(!(await sample()).carry)
    await page.emulateMedia({reducedMotion:'no-preference'});await advance(60)
    console.log(file,'PASS: one draw, gentle drop, monotone descent, regrab, cancel, reduced motion')
  }
  await page.goto(pathToFileURL(resolve(dist,'cindy-pet-playground.html')).href)
  const stage=page.locator('.stage'), box=await stage.boundingBox()
  const clip={x:Math.round(box.x+box.width/2-143),y:Math.round(box.y),width:286,height:348}
  await page.evaluate(()=>document.querySelector('[data-scene="20"]').click())
  // Sample local SVG animations against the same clock as the carry physics.
  await page.evaluate(()=>{
    const start=new WeakMap()
    window.freezeAtCurrentTime=()=>{
      for(const a of document.getAnimations()){
        if(!start.has(a))start.set(a,performance.now())
        a.pause();a.currentTime=performance.now()-start.get(a)
      }
    }
  })
  for(let i=0;i<=68;i++){
    await page.evaluate(()=>window.freezeAtCurrentTime())
    await page.screenshot({clip,path:resolve(out,'slide'+String(i).padStart(2,'0')+'.png')})
    await advance(40)
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
