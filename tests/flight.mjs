import {mkdirSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
export async function exerciseFlight(page,frame,entry,state,dist){
  const before=process.argv.includes('--dev14'),out=resolve(dist,'flight',before?'before':'after')
  mkdirSync(out,{recursive:true})
  const reports=[],fail=[],cat=frame.locator('.winter-mascot'),hit=page.locator('[data-pet-hit]')
  const wait=t=>page.waitForTimeout(t)
  await page.setViewportSize({width:1100,height:750})
  await page.evaluate(()=>{
    document.querySelector('#stack').style.marginTop='540px'
    const input=document.querySelector('textarea');input.style.width='min(610px, 100%)';input.style.left='50%';input.style.translate='-50% 0'
    const round=n=>Math.round(n*100)/100
    let id=0,prev
    window.pos=()=>{
      const anchor=document.querySelector('#anchor')?.getBoundingClientRect(),h=document.querySelector('[data-pet-hit]')
      if(!anchor||!h)return {}
      const surface=h.parentElement,box=surface.getBoundingClientRect(),b=h.getBoundingClientRect()
      const a=surface.querySelector('iframe'),inner=a?.contentDocument?.querySelector('iframe'),el=inner?.contentDocument?.querySelector('.winter-mascot')
      if(el&&el!==prev){prev=el;id++}
      const c=el?.getBoundingClientRect(),left=box.left-anchor.left,lift=anchor.top-b.bottom
      return {id,x:round(b.x+44),y:round(b.y+43),anchorX:anchor.x,anchorY:anchor.y,max:anchor.width-88,left:round(left),lift:round(lift),
        frameX:box.x,frameY:box.y,hitX:b.x,hitY:b.y,hit:document.elementFromPoint(b.x+44,b.y+43)===h,
        shown:!!c&&el.checkVisibility({visibilityProperty:true,opacityProperty:true})&&getComputedStyle(surface).visibility==='visible',
        svgX:c&&round(box.x+c.x),svgY:c&&round(box.y+c.y),held:el?.hasAttribute('data-held'),falling:el?.hasAttribute('data-falling'),grip:el?.hasAttribute('data-grip'),contact:el?.hasAttribute('data-landed')}
    }
    const t=()=>Date.now()
    window.start=()=>{
      window.log={events:[],frames:[]}
      window.tracePet=(source,{kind,left,lift,settled,maxLeft,x,y})=>window.log.events.push({at:t(),source,kind,left,lift,settled,maxLeft,x,y,id})
      const sample=()=>{window.log.frames.push({at:t(),...window.pos()});window.raf=requestAnimationFrame(sample)};sample()
    }
    for(const key of ['pointerdown','pointerup','pointermove','lostpointercapture','pointercancel','blur','resize'])addEventListener(key,e=>window.log?.events.push({at:t(),source:'DOM',kind:key,x:e.clientX,y:e.clientY}),true)
    window.end=()=>{cancelAnimationFrame(window.raf);window.tracePet=null;const r=window.log;window.log=null;return r}
  })
  await wait(180)
  if(!before){
    const b=await page.evaluate(()=>window.pos())
    let above // The 3D cat turns its head, so only a little is left for the eyes.
    for(const dir of [-1,1]){
      await page.mouse.move(b.svgX+19,b.svgY+19+dir*23)
      await wait(305)
      const gaze=await cat.evaluate(el=>window.drawn.uIris?{iris:window.drawn.uIris[1]}:({
        y:parseFloat(getComputedStyle(el.querySelector('.winter-head')).translate.split(' ')[1]),
        pupil:parseFloat(getComputedStyle(el.querySelector('.winter-pupil')).cy)
      }))
      assert(gaze.iris===undefined?gaze.y*dir>4 && gaze.pupil*dir>2:dir<0?(above=gaze.iris)>.1:gaze.iris<above-.2,JSON.stringify({dir,gaze,b}))
      const now=await page.evaluate(()=>window.pos())
      assert.equal(now.hitX,b.hitX);assert.equal(now.hitY,b.hitY)
      console.log('task pointer',dir,gaze)
    }
  }
  async function run(name,points,action='',grip=false){
    await cat.evaluate((el,grip)=>{Math.random=()=>grip?0:.99},grip)
    const start=state().history.length,writes=state().saves
    const b=await page.evaluate(()=>{window.start();return window.pos()});assert(b.hit,name+' no hit '+JSON.stringify(b))
    await page.mouse.move(b.x,b.y);await page.mouse.down()
    for(const [x,y,delay=0,steps=1] of points){
      await page.mouse.move(b.x-b.left+x,b.y-y,{steps});if(delay)await wait(delay)
    }
    if(action==='hold-resize'){await page.setViewportSize({width:900,height:750});await wait(100)}
    if(action==='replace'){await page.evaluate(entry=>window.enable(entry,'switch',2),entry);await wait(90)}
    if(action==='blur')await page.evaluate(()=>window.dispatchEvent(new Event('blur')))
    await page.mouse.up()
    if(action==='resize'){await wait(38);await page.setViewportSize({width:540,height:750});await wait(110);await page.setViewportSize({width:1100,height:750})}
    if(action==='switch'||action==='remount'){
      if(action==='remount')await page.waitForFunction(()=>window.log.events.some(e=>e.kind==='land'))
      else await wait(55)
      await page.evaluate(({entry,name})=>window.enable(entry,name),{entry,name})
      await wait(650)
    }else if(action==='hidden'){
      await wait(60)
      await page.evaluate(()=>{Object.defineProperty(document,'visibilityState',{configurable:true,value:'hidden'});document.dispatchEvent(new Event('visibilitychange'))})
      await wait(95);await page.evaluate(()=>{delete document.visibilityState;document.dispatchEvent(new Event('visibilitychange'))})
      await wait(1100)
    }else if(action!=='replace'&&action!=='blur')await page.waitForFunction(()=>window.log.events.some(e=>e.kind==='land'),null,{timeout:2700})
    await wait(230)
    const trace=await page.evaluate(()=>window.end()),end=await page.evaluate(()=>window.pos()),kv=state().history.slice(start)
    const {events,frames}=trace, drop=events.find(e=>e.kind==='drop'),land=events.find(e=>e.kind==='land'),posts=events.filter(e=>e.source==='pet')
    const fresh=frames.filter(f=>f.id>b.id&&f.shown),zero=frames.filter(f=>f.shown&&f.held&&f.lift===0)
    const invalid=fresh.filter(f=>Math.abs(f.left-end.left)>1)
    const r={name,b,drop,land,end,writes:state().saves-writes,kv,...trace};reports.push(r)
    console.log(name,'from',b.left,'drop',drop?.left,drop?.lift,'land',land?.left,'end',end.left,end.lift,'early zero',zero.length,'remount jumps',invalid.length,'settled',posts.filter(e=>e.settled).length,'writes',r.writes)
    writeFileSync(resolve(out,'trace.json'),JSON.stringify(reports,null,2))
    const check=(ok,why)=>{if(!ok)fail.push(name+' '+why)}
    check(!invalid.length && end.hit && end.shown && end.lift===0,'visible anchor or hit')
    check(!frames.some(f=>f.shown&&(f.frameX!==f.hitX||f.frameY!==f.hitY)),'frame vs hit')
    if(action==='switch'||action==='hidden'||action==='replace'||action==='blur'){
      check(r.writes===0&&!posts.some(p=>p.settled),'write after cancellation')
      if(action==='switch')check(Math.abs(end.left-b.left)<.1,'unconfirmed drop became a landing')
      if(action==='hidden'){
        const resume=events.find(e=>e.kind==='layout'&&e.lift===0)
        check(resume&&!posts.some(p=>p.at>resume.at+34),'old flight continued')
      }
      if(['blur','replace'].includes(action))check(events.some(e=>e.kind==='cancel'),'no reset')
    }else{
      check(drop&&land&&Math.abs(end.left-land.left)<.1,'last position')
      check(posts.filter(e=>e.settled).length===1&&!posts.some(e=>e.at<drop.at||e.at>land.at&&e.id===b.id),'extra positions')
      check(r.writes===1&&Math.abs(end.left-state().saved.petPerch.ratio*end.max)<.1,'save')
      if(drop?.lift>100){
        const falling=frames.filter(f=>f.at>=drop.at&&f.at<land.at&&f.id===b.id)
        check(falling.some(f=>f.contact),'no touchdown')
        check(!falling.some((f,i)=>f.lift===0&&falling.slice(i).some(next=>next.lift>15)),'ledge flash')
        if(grip)check(falling.some(f=>f.grip),'no grip')
      }
    }
    if(action==='hold-resize'){await page.setViewportSize({width:1100,height:750});await wait(150)}
  }
  await run('slow',[[438,285,300,21]])
  await run('horizontal',[[24,2]])
  await run('reverse',[[505,375,64],[51,350]])
  await run('vertical',[[213,486,38],[213,40,25],[213,410]])
  await run('edge',[[736,435,80]])
  await run('slide',[[-199,412,120]],'',true)
  await run('held-resize',[[240,370,120]],'hold-resize')
  await run('resized',[[502,360,40]],'resize')
  await run('remount',[[416,320,35]],'remount')
  await run('switch',[[115,295,70]],'switch')
  await run('hidden',[[331,322,45]],'hidden')
  await run('blur',[[175,348,85]],'blur')
  await run('anchor',[[286,335,70]],'replace')
  if(!before)assert.deepEqual(fail,[])
}
