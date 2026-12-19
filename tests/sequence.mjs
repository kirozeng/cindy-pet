// Chrome frames of the same localCat and gesture paths used in the plugin.
import {chromium} from 'playwright-core'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
const dist=resolve(import.meta.dirname,'../dist'),out=resolve(dist,'physics')
await mkdir(out,{recursive:true})
const browser=await chromium.launch(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{channel:'chrome'})
try{
 const page=await browser.newPage({viewport:{width:1050,height:830},colorScheme:'light'})
 const errors=[];page.on('pageerror',e=>errors.push(e.message))
 await page.clock.install({time:new Date(2026,1,1,12)})
 await page.clock.pauseAt(new Date(2026,1,1,12,0,1))
 await page.goto(pathToFileURL(resolve(dist,'cindy-pet-playground.html')).href)
 const clip=await page.locator('.stage').boundingBox(),images=[]
 await page.evaluate(()=>{
   const starts=new WeakMap()
   window.freeze=()=>{
     const el=document.querySelector('.stage .winter-mascot')
     for(const a of el.getAnimations({subtree:true})){
       if(a.playState==='finished')continue
       if(!starts.has(a))starts.set(a,performance.now())
       a.pause();a.currentTime=performance.now()-starts.get(a)
     }
     const head=new DOMMatrix(getComputedStyle(el.querySelector('.winter-head')).transform)
     return {pose:el.dataset.reaction,head:head.f,scale:Math.hypot(head.a,head.b),napping:el.hasAttribute('data-napping'),grip:el.hasAttribute('data-grip'),held:el.hasAttribute('data-held'),height:parseFloat(el.style.marginBottom)||0}
   }
 })
 const times=[[-120,0,64,160,304,475,760,1310],[-120,0,90,260,470,820,1090,1270]]
 for(const [id,coat,offset,samples] of [[15,2,1350,[-400,-20,65,116,153,220,315,525]],[20,1,780,times[1]],[23,2,820,times[0]],[24,3,820,times[0]],[21,0,820,times[0]],[22,5,820,times[0]],[23,4,820,times[0]]]){
   await page.emulateMedia({colorScheme:id===24||coat===0?'dark':'light'})
   await page.evaluate(([id,c])=>{document.querySelector('header button').click();const s=document.querySelector('select');s.value=c;s.dispatchEvent(new Event('change',{bubbles:true}));document.querySelector('[data-scene="'+id+'"]').click()},[id,coat])
   let time=0
   await page.evaluate(()=>window.freeze())
   const row=[]
   for(const ms of samples){
     const to=offset+ms
     while(time<to){
       const step=Math.min(16,to-time);await page.clock.runFor(step);time+=step
       await page.evaluate(()=>window.freeze())
     }
     const info=await page.evaluate(()=>window.freeze())
     assert(Math.abs(info.scale-1)<.001)
     if(id>20 && ms>=0 && ms<470)assert.equal(info.pose,'keyWake')
     if(id<=20 && ms<0)assert(info.held && !info.grip)
     const png=await page.screenshot({clip:{x:Math.floor(clip.x+clip.width/2-109),y:Math.floor(clip.y),width:218,height:335}})
     row.push({ms,...info,src:'data:image/png;base64,'+png.toString('base64')})
   }
   images.push(row);console.log(id,coat,row.map(e=>e.pose||'-').join(' '))
   if(id===23){assert.equal(row.at(-1).pose,'keys');assert.notEqual(row[0].pose,'dream')}
   if(id===24)assert.equal(row[0].pose,'dream')
   if(id===20)assert(row[3].grip && !row[1].grip)
 }
 const run=async id=>page.evaluate(i=>{document.querySelector('header button').click();document.querySelector('[data-scene="'+i+'"]').click()},id)
 await run(23);await page.clock.runFor(890)
 assert.equal((await page.evaluate(()=>window.freeze())).pose,'keyWake')
 await run(5);await page.clock.runFor(1300)
 assert(await page.evaluate(()=>document.querySelector('.stage .winter-mascot').matches('[data-held]:not([data-grip]):not([data-typing])')))
 await run(23);await page.clock.runFor(930)
 await page.evaluate(()=>{Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'))})
 await page.clock.runFor(2200);assert.equal((await page.evaluate(()=>window.freeze())).pose,undefined)
 await page.evaluate(()=>{delete document.hidden;document.dispatchEvent(new Event('visibilitychange'))})
 await page.emulateMedia({reducedMotion:'reduce'});await page.waitForSelector('[data-reduced]')
 await run(23);await page.clock.runFor(980)
 const quiet=await page.evaluate(()=>window.freeze());assert.equal(quiet.pose,undefined);assert(!quiet.napping)
 console.log('PASS interrupted wake, hold, hidden, reduced motion')
 assert.deepEqual(errors,[])
 await writeFile(resolve(out,'poses.json'),JSON.stringify(images,(k,v)=>k==='src'?undefined:v))
 const legends=[['普通下落','提后颈','松手前','落下','撑爪','触地','回弹','缓冲','站稳'],['偶尔抓墙','提后颈','松手','上探','抓住','换爪','滑下','松爪','轻弹'],['熟睡时连打','熟睡','首键','竖耳','睁眼','撑起','回落','收尾','接连打'],['梦中按键','入梦','首键','竖耳','试探','抬爪','回落','收尾','看光标'],['尚未睡稳'],['浅睡按键'],['奶牛猫连打']]
 for(const [name,from,to] of [['drop',0,2],['wake',2,4],['coats',4,7]]){
   const panel=await browser.newPage({viewport:{width:1440,height:390*(to-from)}})
   await panel.setContent('<style>body{margin:0;font:18px system-ui;color:#24242c}section{height:390px;padding:20px 24px;box-sizing:border-box}header{display:flex;align-items:center;justify-content:space-between;margin:0 3px 12px;font-size:24px;font-weight:600}small{font-size:15px;color:#767680;font-weight:400}main{display:flex;gap:8px;text-align:center}img{display:block;width:167px;border-radius:9px;margin-bottom:8px}</style>'+images.slice(from,to).map((row,r)=>'<section><header>'+legends[from+r][0]+'<small>Cindy Pet　/　'+(from===0?'松手':'首键')+'为 0 ms</small></header><main>'+row.map((im,j)=>'<div><img src="'+im.src+'">'+(legends[from+r][j+1]||'')+' <small>'+im.ms+'</small></div>').join('')+'</main></section>').join(''))
   await panel.screenshot({path:resolve(out,name+'.png')});await panel.close()
 }
}finally{await browser.close()}
