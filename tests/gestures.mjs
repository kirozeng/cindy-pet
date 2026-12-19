// Exercise real local pointer input and normal wall-clock Web Animations, without a desktop shell.
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const browser=await chromium.launch(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{channel:'chrome'})
try{
 const page=await browser.newPage({viewport:{width:1040,height:760},colorScheme:'dark'})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.goto(pathToFileURL(resolve(import.meta.dirname,'../dist/cindy-pet-playground.html')).href)
 const el=page.locator('.stage .winter-mascot')
 const b=await el.boundingBox()
 const pt=(x,y)=>[b.x+x*b.width/38,b.y+y*b.height/37]
 const move=(x,y)=>page.mouse.move(...pt(x,y))
 const event=async name=>{await page.waitForSelector('.stage [data-reaction='+name+']',{timeout:1700});console.log(name)}
 const sleep=t=>page.waitForTimeout(t)
 const reset=()=>page.locator('header button').click()
 // Interrupt a real pointer dwell with three distinct taps on the same cheek.
 // Wait for each new reaction, since the first two share the same name.
 for(const [name,x,y,cheek] of [['stand',35,-10,9],['extend',5,39,24]]){
   await reset();await move(x,y);await event(name)
   for(const expected of ['cheek','cheek','flinch']){
     const previous=await el.evaluateHandle(node=>node.querySelector('.winter-head').getAnimations().find(a=>a.constructor===Animation))
     await page.mouse.click(...pt(cheek,21))
     await page.waitForFunction(a=>a?.playState==='idle',previous,{timeout:1300})
     await previous.dispose();await event(expected)
     assert(await el.evaluate(node=>getComputedStyle(node.querySelector('.stride')).display==='none'))
   }
   await page.waitForSelector('.stage [data-reaction]',{state:'detached',timeout:2200})
 }
 await reset()
 await move(7,15);await sleep(115);await move(13,15);await event('lean');await move(23,15);await event('trust')
 await reset();await move(-12,15);await move(11,15);await event('startle')
 await reset();await move(-2,23);await move(36,23);await event('pass')
 await reset();await move(25,23);await move(32,23);await event('hesitate')
 await reset();await move(25,16);await move(85,21);await event('search');await move(26,16);await event('return')
 for(const side of [-1,1]){
   await reset();await move(19+13*side,16);await move(19+36*side,16);await event('farewell')
   await move(19+10*side,17);await event('return')
   await reset();await move(19+13*side,28);await sleep(340);await move(19+14*side,29);await event('curious')
 }
 await reset();await move(5,4);await move(29,4);await move(19,4);await event('spring');await move(-5,4);await event('brake')
 await reset();await move(5,4);await move(29,4);await move(19,4);await event('spring');await sleep(273);await move(-5,4);await event('miss')
 await reset();await move(5,4);await move(29,4);await move(19,4);await event('caught')
 await reset();await move(20,18);await page.mouse.down();await move(20,4);await event('lift');await sleep(1200);assert(await el.evaluate(e=>e.matches('[data-held]:not([data-grip])') && getComputedStyle(e.querySelector('.hanging-arms')).display==='none'));await page.mouse.up();await page.waitForSelector('.stage [data-reaction=soft]',{timeout:2600})
 await page.locator('[data-scene="1"]').click();await event('shake');await sleep(2450)
 assert.equal(await el.getAttribute('data-reaction'),null)
 for(const i of [1,3,2,16,19,5,3,4,8,6,17,18,9])await page.locator('[data-scene="'+i+'"]').click()
 await reset();await sleep(1100);assert(!await el.evaluate(e=>e.matches('[data-reaction],[data-expression],[data-carry],[data-greeting],[data-napping],[data-play],[data-thinking]')))
 await page.locator('[data-scene="2"]').click();await event('stand')
 await page.evaluate(()=>{Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'))})
 assert.equal(await el.getAttribute('data-reaction'),null);assert(await el.evaluate(e=>e.matches('[data-paused]')))
 assert.deepEqual(errors,[]);console.log('PASS: real pointer events, time, interruption, hide')
}finally{await browser.close()}
