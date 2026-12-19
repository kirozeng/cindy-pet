import { chromium } from 'playwright-core'
import { resolve } from 'node:path'
import { mkdir } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const dir=resolve(import.meta.dirname,'../dist'),out=resolve(dir,'motion')
await mkdir(out,{recursive:true})
const browser=await chromium.launch(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{channel:'chrome'})
const mode=process.argv[2]||'all'
try{
 const page=await browser.newPage({viewport:{width:1040,height:760},colorScheme:'light'})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='warning')console.log(m.text().slice(0,120))})
 await page.clock.install({time:new Date(2026,11,25,12)})
 await page.clock.pauseAt(new Date(2026,11,25,12,0,1))
 await page.goto(pathToFileURL(resolve(dir,'cindy-pet-playground.html')).href)
 await page.waitForSelector('.stage .winter-cat-art')
 const cat=page.locator('.stage .winter-mascot')
 assert.equal(await cat.locator('.winter-cat-art').count(),1,'cat svg present')
 const run=i=>page.evaluate(i=>document.querySelector(i<0?'header button':'[data-scene="'+i+'"]').click(),i)
 const advance=ms=>page.clock.runFor(ms)
 const box=await page.locator('.stage').boundingBox()
 const clip={x:Math.round(box.x+box.width/2-152),y:Math.round(box.y),width:304,height:348}
 const shoot=async(file,t=0,small=false)=>{
   await page.evaluate(t=>{
     for(const a of document.getAnimations()){
       a.pause();a.currentTime=a instanceof CSSTransition?3500:a instanceof CSSAnimation?(a.animationName==='curl-to-sleep'?1800:0):t
     }
   },t)
   await page.screenshot({path:resolve(out,file+'.png'),clip:small?{x:clip.x+114,y:clip.y+186,width:76,height:86}:clip})
 }
 const coat=async i=>page.evaluate(i=>{const s=document.querySelector('select');s.value=i;s.dispatchEvent(new Event('change',{bubbles:true}))},i)
 const check=async expected=>assert.equal(await cat.getAttribute('data-reaction'),expected,expected)
 const sizes=()=>page.evaluate(()=>document.querySelector('.tools button').click())
 // A tilted head changes its bounding box. Test the screen-space basis vectors,
 // including any transforms on the SVG and its ancestors, against seated size.
 const checkHead=async seatedScale=>cat.evaluate((el,base)=>{
   const parts=el.querySelectorAll('.winter-head,.winter-head > [data-depth="1.6"],.winter-cat-ear')
   if(parts.length!==4)throw Error('Missing face or ears')
   const tracks=el.getAnimations({subtree:true}).filter(a=>!(a instanceof CSSAnimation || a instanceof CSSTransition))
   const duration=Math.max(...tracks.map(a=>a.effect.getTiming().duration))
   if(!(duration>0))throw Error('No pose animation')
   for(const a of tracks)a.pause()
   const steps=Math.ceil(duration/(1000/60))
   for(let i=0;i<=steps;i++){
     const t=Math.min(duration-.001,duration*i/steps)
     for(const a of tracks)a.currentTime=t
     for(const part of parts){
       const {a,b,c,d}=part.getScreenCTM()
       if(Math.abs(Math.hypot(a,b)/base-1)>1e-4 || Math.abs(Math.hypot(c,d)/base-1)>1e-4 || Math.abs((a*c+b*d)/(base*base))>1e-4)
         throw Error(el.dataset.reaction+' at '+t+' ms changed '+part.getAttribute('class')+' proportions')
     }
   }
   // Restore paused tracks before the screenshot. Finished effects are omitted by getAnimations().
   for(const a of tracks)a.currentTime=0
 },seatedScale)
 if(['all','poses','quick'].includes(mode)){
  await page.screenshot({path:resolve(dir,'playground.png')})
  for(const small of (mode==='quick'?[false]:[false,true])){
   if(small)await sizes()
   for(const c of (mode==='quick'?[0,2]:[0,1,2,3,4,5])){
    await coat(c)
    let seatedScale
    for(const [id,delay,t] of [[-1,0,0],[2,370,780],[3,370,1080],[19,0,0],[4,330,570],[5,1070,235]]){
      await run(id);await advance(delay+5)
      if(id===2||id===3)await check(id===2?'stand':'extend')
      if(id===-1)seatedScale=await cat.locator('.winter-head').evaluate(e=>Math.hypot(e.getScreenCTM().a,e.getScreenCTM().b))
      if(id===2||id===3)await checkHead(seatedScale)
      await shoot((small?'mini':'pose')+c+'_'+id,t,small)
    }
   }
   if(small)await sizes()
  }
 }
 if(['all','events','film'].includes(mode)){
   for(const [index,selector] of ['.ear-right','.bell','.scarf-end','.bow-loops'].entries()){
      await coat(index);await run(1);await advance(1115);await check('shake')
      const moves=await cat.locator(selector).evaluate(e=>e.getAnimations().some(a=>a.effect.getKeyframes().some(f=>f.transform)))
      assert(moves,'wake rebound '+selector)
   }
   await coat(1);await run(1);await advance(1115);await check('shake')
   for(const at of [0,110,480,900,1180,1310,1495,1730,2020,2370])await shoot('wake'+at,at)
   if(mode==='film'){
     await run(1);await advance(1115);await check('shake')
     for(let i=0;i<73;i++)await shoot('frame'+String(i).padStart(3,'0'),Math.max(0,(i-5)*1000/25))
   }
   for(const [i,name,delay,t] of [[0,'rouse',1115,380],[6,'lean',390,450],[6,'peek',1070,350],[7,'trust',790,450],[8,'flinch',1430,445],[9,'back',330,620],[10,'tail',330,450],[11,'spring',250,255],[11,'caught',630,520],[12,'miss',630,200],[13,'brake',390,270],[14,'soft',1510,380],[15,'firm',1660,1100],[16,'return',860,450],[17,'keys',350,370],[17,'pause',1810,420],[18,'begin',20,280],[18,'wait',1120,650],[18,'done',2760,540],[19,'dream',6910,720]]){
    await run(i);await advance(delay);console.log(i,name,await cat.getAttribute('data-reaction'));await check(name);await shoot(name,t)
   }
   await run(-1);await advance(6140);await check('nod');await run(5);await advance(1060);assert(await cat.evaluate(e=>e.matches('[data-held]:not([data-grip])')))
   await run(-1);await advance(100);await check(null);assert(!await cat.evaluate(e=>e.matches('[data-held],[data-carry],[data-expression],[data-napping]')))
   await page.emulateMedia({reducedMotion:'reduce'});await page.waitForSelector('[data-reduced]');await run(1);await advance(2400);await check(null)
 await cat.evaluate(e=>e.setAttribute('data-paused',''))
 await cat.evaluate(e=>e.removeAttribute('data-paused'))
   await page.emulateMedia({reducedMotion:'no-preference'});
   // Playwright can deliver the matchMedia change one task after emulateMedia.
   // Wait for mascot.motion() to clear data-reduced before starting the
   // wake-up check, otherwise a deep nap is intentionally skipped as reduced
   // motion and the rouse assertion becomes timing-dependent.
   await page.waitForFunction(()=>!document.querySelector('.winter-mascot')?.hasAttribute('data-reduced'));
 await run(19);await advance(20)
 await run(0);await advance(1115);await check('rouse')
 assert.equal(await cat.locator('.winter-cat-art').count(),1,'wake keeps cat svg')
   await page.setViewportSize({width:320,height:880});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 }
 assert.deepEqual(errors,[]);console.log('PASS',mode)
}finally{await browser.close()}
