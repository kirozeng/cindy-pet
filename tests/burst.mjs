import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
// Chrome pointer capture in #19766. Only cases marked 'inject' add messages.
export async function exerciseBurst(page,frame,entry,state,dist){
  const old=process.argv.includes('--dev7'),dir=resolve(dist,'fast',old?'before':'after')
  mkdirSync(dir,{recursive:true})
  const hit=page.locator('[data-pet-hit]'),cat=frame.locator('.winter-mascot'),report=[],fail=[]
  const box=async()=>hit.evaluate(h=>{
    const a=document.querySelector('#stack').getBoundingClientRect(),b=h.getBoundingClientRect()
    return {left:b.x-a.x,max:a.width-b.width,x:b.x+44,y:b.y+32,hit:document.elementFromPoint(b.x+44,b.y+32)===h}
  })
  const send=event=>cat.evaluate((_,event)=>window.dispatchEvent(new MessageEvent('message',{source:parent,origin:location.origin,data:{type:'cindy:composer-pet',version:1,event}})),event)
  const snap=name=>page.screenshot({path:resolve(dir,name+'.png'),clip:{x:0,y:0,width:700,height:175}})
  async function run(name,{turn=false,wait=0,inject='',dx=38,dy=50,grip=false}={}){
    const b=await box();assert(b.hit,name)
    const dir=b.left>290?-1:1
    const target=b.left+dx*dir, count=state().saves
    await hit.evaluate((h,grip)=>{
      const el=h.parentElement.querySelector('iframe').contentDocument.querySelector('iframe').contentDocument.querySelector('.winter-mascot')
      el.ownerDocument.defaultView.Math.random=()=>grip?0:.99
      const start=performance.now(),base=h.getBoundingClientRect().top,events=[],samples=[]
      window.tracePet=(source,{kind,left,lift,settled})=>events.push({t:performance.now()-start,source,kind,left,lift,settled})
      let frame
      const sample=()=>{
        const box=h.getBoundingClientRect()
        samples.push({t:performance.now()-start,left:box.left-32,lift:base-box.top,held:el.hasAttribute('data-held'),translate:el.style.translate})
        frame=requestAnimationFrame(sample)
      }
      sample();window.finish=()=>{cancelAnimationFrame(frame);window.tracePet=null;return {events,samples}}
      window.landed=()=>events.some(e=>e.kind==='land')
    },grip)
    if(name==='reverse')await snap(name+'-start')
    await page.mouse.move(b.x,b.y);await page.mouse.down()
    if(turn){await page.mouse.move(b.x+dir*228,b.y-dy);await page.waitForTimeout(105)}
    await page.mouse.move(b.x+dir*dx,b.y-dy)
    if(wait)await page.waitForTimeout(wait)
    if(inject==='oldDrop'){
      await frame.locator('[data-held]').waitFor()
      await send({kind:'drop',left:b.left,lift:0,x:44,y:32});await page.waitForTimeout(85)
    }
    if(inject==='stall')await cat.evaluate(()=>{
      window.resumeRAF=window.requestAnimationFrame
      window.requestAnimationFrame=fn=>{window.staleRAF=fn;return 0}
    })
    await page.mouse.up()
    if(inject==='oldLand'){
      await page.waitForTimeout(80);await send({kind:'land',left:target});await send({kind:'land',left:b.left})
    }
    if(inject==='visibility'){
      await page.waitForTimeout(65)
      await cat.evaluate((_,left)=>{
        for(const hidden of [true,false]){
          Object.defineProperty(document,'hidden',{value:hidden,configurable:true});document.dispatchEvent(new Event('visibilitychange'))
        }
        delete document.hidden
        window.dispatchEvent(new MessageEvent('message',{source:parent,origin:location.origin,data:{type:'cindy:composer-pet',version:1,event:{kind:'layout',left,lift:43,width:88,height:84,maxLeft:548,maxLift:78}}}))
      },target)
    }
    if(name==='reverse')await snap(name+'-up')
    await page.waitForFunction(()=>window.landed(),null,{timeout:2700});await page.waitForTimeout(125)
    if(inject==='stall'){
      await cat.evaluate(()=>{window.requestAnimationFrame=window.resumeRAF;window.staleRAF?.(performance.now())})
      await page.waitForTimeout(70)
    }
    const {samples,events}=await page.evaluate(()=>window.finish()),end=await box()
    const drop=events.find(e=>e.kind==='drop'),land=events.find(e=>e.kind==='land'),posts=events.filter(e=>e.source==='pet')
    assert(drop&&land)
    const delta=Math.round(100*(end.left-drop.left))/100
    const during=posts.filter(e=>e.t<drop.t).length,settled=posts.filter(e=>e.settled).length
    const frames=samples.filter(e=>e.t>=drop.t),jump=Math.max(...frames.map(f=>Math.abs(f.left-drop.left)))
    report.push({name,inject,b,drop,land,end,delta,jump,during,settled,writes:state().saves-count,events,samples})
    console.log(name,'start',Math.round(b.left),'drop',Math.round(drop.left),'end',Math.round(end.left),'delta',delta,'max delta',jump.toFixed(1),'premature',during,'settled',settled)
    if(Math.abs(delta)>.1||jump>1||during||!end.hit||settled!==(inject==='stall'?0:1)||
        state().saves-count!==1||Math.abs(state().saved.petPerch?.ratio*end.max-drop.left)>.1||
        posts.some(e=>e.t>land.t))fail.push(name)
    writeFileSync(resolve(dist,'fast',old?'before':'after','trace.json'),JSON.stringify({report,fail},null,2))
    await snap(name)
  }
  await run('reverse',{turn:true,wait:38})
  await run('straight',{dx:110,wait:20})
  await run('quick',{dx:14,dy:8})
  await run('turn-fast',{turn:true,wait:16,dx:24})
  await run('turn-grip',{turn:true,wait:40,grip:true})
  await run('same-coordinate',{inject:'oldLand',dx:137})
  await run('old-drop',{inject:'oldDrop',dx:170})
  await run('visibility',{inject:'visibility',dx:105})
  if(!old){
    await run('forced-land',{inject:'stall',dx:94,wait:70})
    const expected=report.at(-1).end.left
    await page.evaluate(entry=>window.enable(entry,'after-timeout'),entry)
    await frame.locator('.winter-mascot:not([data-paused])').waitFor();await page.waitForTimeout(320)
    const restored=await box()
    assert(restored.hit && Math.abs(restored.left-expected)<.1)
    console.log('remount',restored.left)
  }
  if(!old)assert.deepEqual(fail,[])
}
