// Reproducible browser-side performance probe for the local action playground.
// It measures the same scenarios before and after optimization.
import { chromium } from 'playwright-core'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { mkdir, writeFile } from 'node:fs/promises'

const root=resolve(import.meta.dirname,'..')
const out=resolve(root,'dist/perf')
await mkdir(out,{recursive:true})
const browser=await chromium.launch(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{channel:'chrome'})

const scenarios=[
  ['idle',async()=>{await new Promise(r=>setTimeout(r,700))}],
  ['pointer',async page=>{
    await page.locator('[data-scene="25"]').click()
    const box=await page.locator('.stage').boundingBox()
    for(let i=0;i<180;i++){
      const x=box.x+box.width*(.08+.84*(i%60)/59)
      const y=box.y+box.height*(.14+.72*((i/30)%2))
      await page.mouse.move(x,y)
    }
    await new Promise(r=>setTimeout(r,350))
  }],
  ['typing',async page=>{await page.locator('[data-scene="23"]').click();await new Promise(r=>setTimeout(r,2500))}],
  ['sleep',async page=>{await page.locator('[data-scene="19"]').click();await new Promise(r=>setTimeout(r,3000))}],
  ['drag',async page=>{await page.locator('[data-scene="14"]').click();await new Promise(r=>setTimeout(r,2300))}],
  ['grip-slide',async page=>{await page.locator('[data-scene="20"]').click();await new Promise(r=>setTimeout(r,3300))}],
  ['wake',async page=>{await page.locator('[data-scene="1"]').click();await new Promise(r=>setTimeout(r,2600))}],
  ['coat-switch',async page=>{
    const select=page.locator('select')
    for(let i=0;i<30;i++){await select.selectOption(String(i%6));await new Promise(r=>setTimeout(r,12))}
    await new Promise(r=>setTimeout(r,300))
  }],
  ['hidden',async page=>{
    await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'))})
    await new Promise(r=>setTimeout(r,600))
    await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:false});document.dispatchEvent(new Event('visibilitychange'))})
    await new Promise(r=>setTimeout(r,350))
  }],
]

const init=String.raw`(()=>{
  const state={scheduled:0,executed:0,callbackMs:0,maxCallbackMs:0,longFrames:0,frameTimes:[],styleWrites:0,attrWrites:0,computed:0,animations:0,posts:0,longTasks:0}
  const raf=window.requestAnimationFrame.bind(window)
  window.requestAnimationFrame=cb=>{state.scheduled++;return raf(ts=>{const t=performance.now();cb(ts);const d=performance.now()-t;state.executed++;state.callbackMs+=d;state.maxCallbackMs=Math.max(state.maxCallbackMs,d);state.frameTimes.push(d);if(d>16.7)state.longFrames++})}
  const set=CSSStyleDeclaration.prototype.setProperty, remove=CSSStyleDeclaration.prototype.removeProperty
  CSSStyleDeclaration.prototype.setProperty=function(...args){state.styleWrites++;return set.apply(this,args)}
  CSSStyleDeclaration.prototype.removeProperty=function(...args){state.styleWrites++;return remove.apply(this,args)}
  const attr=Element.prototype.setAttribute
  Element.prototype.setAttribute=function(name,...args){state.attrWrites++;return attr.call(this,name,...args)}
  const computed=window.getComputedStyle.bind(window)
  window.getComputedStyle=(...args)=>{state.computed++;return computed(...args)}
  const animations=Element.prototype.getAnimations
  Element.prototype.getAnimations=function(...args){state.animations++;return animations.apply(this,args)}
  const post=window.postMessage.bind(window)
  window.postMessage=(...args)=>{state.posts++;return post(...args)}
  if(window.PerformanceObserver){try{new PerformanceObserver(list=>{state.longTasks+=list.getEntries().length}).observe({type:'longtask',buffered:true})}catch{}}
  window.__perf={state,reset(){for(const k of Object.keys(state))if(k!=='frameTimes')state[k]=0;state.frameTimes=[]},read(){const s={...state};s.frameTimes=[...state.frameTimes];return s}}
})()`

try {
  const page=await browser.newPage({viewport:{width:1040,height:760},colorScheme:'light'})
  await page.addInitScript({content:init})
  await page.goto(pathToFileURL(resolve(root,'dist/cindy-pet-playground.html')).href)
  await page.waitForSelector('.stage .winter-cat-art')
  const results=[]
  for(const [name,run] of scenarios){
    await page.evaluate(()=>window.__perf.reset())
    const before=await page.evaluate(()=>({nodes:document.querySelectorAll('*').length,svg:document.querySelectorAll('svg *').length,animations:document.getAnimations({subtree:true}).length}))
    const start=performance.now()
    await run(page)
    const elapsed=performance.now()-start
    const counters=await page.evaluate(()=>window.__perf.read())
    const after=await page.evaluate(()=>({nodes:document.querySelectorAll('*').length,svg:document.querySelectorAll('svg *').length,animations:document.getAnimations({subtree:true}).length}))
    results.push({name,elapsedMs:Math.round(elapsed),fps:+(counters.executed*1000/Math.max(1,elapsed)).toFixed(2),rafScheduled:counters.scheduled,rafExecuted:counters.executed,callbackMs:+counters.callbackMs.toFixed(3),maxCallbackMs:+counters.maxCallbackMs.toFixed(3),longFrames:counters.longFrames,longTasks:counters.longTasks,styleWrites:counters.styleWrites,attrWrites:counters.attrWrites,computed:counters.computed,animationsCalls:counters.animations,posts:counters.posts,nodesBefore:before.nodes,nodesAfter:after.nodes,svgBefore:before.svg,svgAfter:after.svg,activeAnimations:after.animations})
  }
  const label=process.argv[2]||'run'
  const file=resolve(out,'perf-'+label+'.json')
  await writeFile(file,JSON.stringify({label,generatedAt:new Date().toISOString(),results},null,2)+'\n')
  console.log(JSON.stringify({label,file,results},null,2))
} finally { await browser.close() }
