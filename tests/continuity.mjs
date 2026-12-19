// Sample the actual SVG, after the local controller's dwell/tap delay. A CSS
// bounding box grows on rotation, so check points in each path's own space.
import { chromium } from 'playwright-core'
import { mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'

const dist = resolve(import.meta.dirname,'../dist'), out = resolve(dist,'continuity')
const before = process.argv.includes('before'), round = before ? 'baseline' : 'fixed'
const source = before ? resolve(out,'baseline.html') : resolve(dist,'cindy-pet-playground.html')
const shots = resolve(out,round)
await mkdir(shots,{recursive:true})
const browser = await chromium.launch(process.env.CHROME_PATH ? {executablePath:process.env.CHROME_PATH} : {channel:'chrome'})
const summary=[], errors=[]
const samples = {
  stand:[0,150,250,333,450,733,1150,1583,1717,1900,2083],
  extend:[0,150,250,333,450,783,1200,1783,1900,2083,2267],
  left:[0,100,200,317,433,600,820,1000,1217],
  right:[0,100,200,317,433,600,820,1000,1217],
  'flinch-left':[0,83,167,317,583,800,1050,1317],
  'flinch-right':[0,83,167,317,583,800,1050,1317]
}
function measure(el,{base,before}) {
  const q=s=>el.querySelector(s), figure=q('.winter-figure'), svg=q('svg')
  const face=q('.winter-head > [data-depth="1.6"] > path'), trunk=q('.winter-cat-flank > .spine')
  const legs=[...el.querySelectorAll('.stride .foot,.reaching path')], ears=[q('.ear-left'),q('.ear-right')]
  const all=el.getAnimations({subtree:true}), active=all.filter(a=>!(a instanceof CSSAnimation || a instanceof CSSTransition))
  const duration=Math.max(...active.map(a=>a.effect.getComputedTiming().endTime))
  if(!(duration>0))throw Error('missing animation')
  for(const a of all)a.pause()
  const steps=Math.ceil(duration*60/1000), result={duration,frames:steps+1,errors:[],minOverlap:1000,top:1000,left:1000}
  const check=(ok,msg,t)=>{if(!ok&&result.errors.length<6)result.errors.push([Math.round(t),msg])}
  function overlap(path,target){
    const m=target.getScreenCTM().inverse().multiply(path.getScreenCTM()), n=path.getTotalLength()
    let count=0
    for(let i=0;i<48;i++)if(target.isPointInFill(path.getPointAtLength(n*i/48).matrixTransform(m)))count++
    return count
  }
  for(let i=0;i<=steps;i++){
    const t=Math.min(i*duration/steps,duration-.001)
    for(const a of all)a.currentTime=a instanceof CSSTransition?500:t
    const inv=svg.getScreenCTM().inverse()
    for(const part of [q('.winter-head'),face,...ears]){
      const {a,b,c,d}=part.getScreenCTM()
      check(Math.abs(Math.hypot(a,b)/base-1)<.0001&&Math.abs(Math.hypot(c,d)/base-1)<.0001,'head scale',t)
    }
    for(const ear of ears){
      const m=inv.multiply(ear.getScreenCTM()),len=ear.getTotalLength()
      const n=overlap(ear,face);result.minOverlap=Math.min(result.minOverlap,n)
      check(n>=6,'ear root '+ear.getAttribute('class')+' '+n,t)
      for(let j=0;j<32;j++){
        const p=ear.getPointAtLength(j*len/32).matrixTransform(m)
        result.left=Math.min(result.left,p.x); result.top=Math.min(result.top,p.y)
      }
    }
    const filter=q(getComputedStyle(figure).filter.includes('-wide')?'filter[id$="-wide"]':'filter')
    const img=filter.querySelector('feImage')
    check(result.left>=+img.getAttribute('x')+1.35 && result.top>=+img.getAttribute('y')+1.35,'ear rim clipped',t)
    check(overlap(face,trunk)>=3,'neck',t)
    if(!['stand','extend'].includes(el.dataset.reaction))continue
    const tip=q('.winter-perch-tail')
    check(overlap(tip,trunk)>0,'tail',t)
    if(!before){
      check(tip.getTotalLength()>34,'tail pinched',t)
      check(tip.getBBox().x+tip.getBBox().width+6+1.35<120,'tail rim clipped',t)
    }
    for(const leg of legs){
      if(!leg.getClientRects().length||getComputedStyle(leg).display==='none'||getComputedStyle(leg.closest('.stride,.reaching')).display==='none')continue
      if(before&&+getComputedStyle(leg.closest('.stride,.reaching')).opacity<.01)continue
      const m=trunk.getScreenCTM().inverse().multiply(leg.getScreenCTM())
      // The start of the leg centreline must be buried inside the moving shoulder or hip.
      const root=leg.getPointAtLength(0).matrixTransform(m)
      check(trunk.isPointInFill(root),'exposed leg '+leg.getAttribute('class'),t)
      if(before)continue
      const paw=leg.matches('.foot-0')?'.paw-left':leg.matches('.foot-1')?'.paw-right':null
      if(paw){
        const pad=q(paw+' > g > path'), end=leg.getPointAtLength(leg.getTotalLength())
        const at=end.matrixTransform(pad.getScreenCTM().inverse().multiply(leg.getScreenCTM()))
        check(pad.isPointInFill(at)&&Math.hypot(at.x,at.y-3)<.02,'detached paw '+paw,t)
      }
    }
  }
  for(const a of all)a.currentTime=a instanceof CSSTransition?500:0
  return result
}
try{
  const page=await browser.newPage({viewport:{width:1040,height:800},colorScheme:'light'})
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='warning')errors.push(m.text())})
  await page.clock.install({time:new Date(2026,1,1,12)})
  await page.clock.pauseAt(new Date(2026,1,1,12,0,1))
  await page.goto(pathToFileURL(source).href)
  const cat=page.locator('.stage .winter-mascot');await cat.waitFor()
  const advance=t=>page.clock.runFor(t)
  const click=s=>page.evaluate(s=>document.querySelector(s).click(),s)
  for(const size of [4,1]){
    if(size===1)await click('.tools button')
    for(const c of [1,5,0,3,2,4]){
      await page.emulateMedia({colorScheme:[3,0].includes(c)?'dark':'light'})
      await page.locator('select').selectOption(String(c));await advance(20)
      const box=await cat.boundingBox();assert.equal(box.width,38*size)
      const clip={x:Math.round(box.x-10*size),y:Math.round(box.y-9*size),width:size*66,height:size*60}
      const reset=async()=>{await click('header button');await advance(25)}
      await reset()
      const base=await cat.locator('.winter-head').evaluate(n=>Math.hypot(n.getScreenCTM().a,n.getScreenCTM().b))
      async function record(name,save=true){
        const expected=name.startsWith('flinch')?'flinch':['left','right'].includes(name)?'cheek':name
        assert.equal(await cat.getAttribute('data-reaction'),expected,name)
        const data=await cat.evaluate(measure,{base,before})
        summary.push({size,c,name,...data})
        if(save){
          const times=[1,5].includes(c)?samples[name]:[name.startsWith('flinch')?167:317]
          for(const ms of times){
            await cat.evaluate((el,t)=>{for(const a of el.getAnimations({subtree:true}))a.currentTime=a instanceof CSSTransition?500:t},ms)
            assert.equal(await cat.getAttribute('data-reaction'),expected)
            await page.screenshot({clip,path:resolve(shots,[size,c,name,ms].join('-')+'.png')})
          }
        }
      }
      for(const [name,id] of [['stand',2],['extend',3]]){
        await click('[data-scene="'+id+'"]');await advance(377);await record(name)
      }
      for(const [name,x] of [['left',9],['right',24]]){
        await reset()
        for(let poke=1;poke<=3;poke++){
          await page.mouse.click(box.x+size*x,box.y+size*21);await advance(340)
          await record(poke===3?'flinch-'+name:name,poke!==1)
          await cat.evaluate(el=>{for(const a of el.getAnimations({subtree:true}))a.currentTime=400})
          await advance(60)
        }
      }
      console.log(round,size,c,summary.slice(-8).map(s=>s.name+' '+(s.errors[0]?.join(':')||'OK')).join(', '))
    }
  }
  await writeFile(resolve(out,round+'.json'),JSON.stringify(summary,null,2))
  console.log(summary.reduce((n,s)=>n+s.frames,0),'frames, min ear overlap',Math.min(...summary.map(s=>s.minOverlap)))
  assert.deepEqual(errors,[])
  if(!before)assert.deepEqual(summary.flatMap(s=>s.errors).slice(0,8),[])
}finally{await browser.close()}
