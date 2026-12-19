// Exercise the committed #19766 surface. Only fault injection and the KV are simulated.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
export async function exerciseDrag(page,frame,entry,state,dist){
  const old=process.argv.includes('--dev4'), out=resolve(dist,'drag',old?'before':'after')
  mkdirSync(out,{recursive:true})
  const hit=page.locator('[data-pet-hit]'),cat=frame.locator('.winter-mascot'),reports=[]
  const box=()=>hit.evaluate(h=>{
    const a=document.querySelector('#stack').getBoundingClientRect(),b=h.getBoundingClientRect()
    return {left:b.x-a.x,max:a.width-b.width,x:b.x+42,y:b.y+42,hit:document.elementFromPoint(b.x+42,b.y+42)===h}
  })
  const snap=name=>page.screenshot({path:resolve(out,name+'.png'),clip:{x:0,y:0,width:700,height:181}})
  const send=e=>cat.evaluate((_,event)=>window.dispatchEvent(new MessageEvent('message',{source:parent,origin:location.origin,data:{type:'cindy:composer-pet',version:1,event}})),e)
  const errors=[]
  async function drag(name,to,{height=40,wait=0,roll=.98,blur=false,late=false,omit=false,resize=false,reverse=false,reduce=false}={}){
    const b=await box(),initial=state().saves
    assert(b.hit,name)
    await hit.evaluate((node,{roll,omit})=>{
      const frame=node.parentElement,cat=frame.querySelector('iframe').contentDocument.querySelector('iframe').contentDocument.querySelector('.winter-mascot')
      cat.ownerDocument.defaultView.Math.random=()=>roll
      if(cat.offsetWidth!==38||cat.offsetHeight!==37)throw Error('wrong size')
      const t=performance.now(),base=frame.getBoundingClientRect().top
      window.omitDrop=omit;window.records={events:[],samples:[]}
      window.tracePet=(source,{left,lift,kind,settled})=>window.records.events.push({ms:performance.now()-t,source,kind,left,lift,settled})
      function sample(){
        const rect=frame.getBoundingClientRect()
        window.records.samples.push({ms:performance.now()-t,left:rect.x-32,lift:base-rect.y,dx:cat.style.translate,held:cat.hasAttribute('data-held'),grip:cat.hasAttribute('data-grip'),contact:cat.hasAttribute('data-landed')})
        window.sampling=requestAnimationFrame(sample)
      }
      sample()
    },{roll,omit})
    await page.mouse.move(b.x,b.y);await page.mouse.down()
    await page.mouse.move(b.x+(reverse?15:to)-b.left,b.y-height)
    if(wait)await page.waitForTimeout(wait)
    if(blur){await snap(name+'-held');await page.evaluate(()=>window.dispatchEvent(new Event('blur')))}
    if(reverse){
      // End the gesture at the opposite edge without any intervening pointermove.
      const cdp=await page.context().newCDPSession(page)
      await cdp.send('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',x:b.x+to-b.left,y:b.y-height,clickCount:1})
      await cdp.detach()
    }
    await page.mouse.up()
    if(reduce){await page.waitForTimeout(72);await page.emulateMedia({reducedMotion:'reduce'})}
    if(late){
      await page.waitForTimeout(55);await send({kind:'land',left:b.left})
    }
    if(resize){await page.waitForTimeout(55);await page.setViewportSize({width:462,height:270})}
    if(name==='grip'){
      await page.waitForTimeout(210);await snap(name+'-sliding')
    }
    await page.waitForFunction(()=>window.records.events.some(e=>e.kind==='land'),null,{timeout:2600})
    await page.waitForTimeout(140)
    if(late){await send({kind:'land',left:b.left});await page.waitForTimeout(90)}
    const trace=await page.evaluate(()=>{cancelAnimationFrame(window.sampling);window.tracePet=null;return window.records})
    const end=await box(),{events,samples}=trace,land=events.find(e=>e.kind==='land'),drop=events.find(e=>e.kind==='drop')
    const settled=events.filter(e=>e.settled),after=events.filter(e=>e.ms>land.ms&&e.source==='pet')
    const saved=state().saved.petPerch,writes=state().saves-initial
    const check=(ok,why)=>{if(!ok)errors.push(name+': '+why)}
    check(end.hit&&await cat.evaluate(el=>!el.style.translate&&!el.hasAttribute('data-carry')),'hit/pose')
    check(Math.abs(end.left-land.left)<.1 && !after.length,'moved after confirmation')
    if(blur){check(writes===0&&!settled.length,'saved on cancel')}
    else {
      check(reduce?settled.length===0:settled.length===1 && Math.abs(settled[0].left-land.left)<.1,'settled count/point')
      check(writes===1 && Math.abs(saved?.ratio*end.max-land.left)<.1,'wrong saved value')
      check(Math.abs(land.left-Math.max(0,Math.min(end.max,drop.left)))<.1,'moved from release')
      if(name==='grip')check(samples.some(r=>r.grip),'no grip')
      if(!resize){
        const lefts=samples.filter(r=>r.ms>=drop.ms).map(r=>r.left)
        check(lefts.every(x=>x>=Math.min(drop.left,land.left)-14&&x<=Math.max(drop.left,land.left)+14),'left trajectory')
      }
    }
    reports.push({name,b,to,drop,land,end,writes,saved,...trace})
    console.log(name,'up',drop?.left,'land',land.left,'final',end.left,'settled',settled.length,'post-land moves',after.map(e=>e.left),'writes',writes)
    writeFileSync(resolve(out,'events.json'),JSON.stringify({errors,reports},null,2))
    await snap(name)
    if(reduce){await page.emulateMedia({reducedMotion:'no-preference'});await page.waitForTimeout(140)}
    if(resize){await page.setViewportSize({width:700,height:270});await page.waitForTimeout(130)}
  }
  await drag('normal',115,{wait:310})
  await drag('blur',467,{wait:65,blur:true})
  await drag('fast',185)
  await drag('right',575,{height:6,wait:16})
  await drag('left',-24,{height:22})
  await drag('grip',378,{roll:0,wait:163})
  await drag('late',88,{late:true})
  await drag('resize',483,{resize:true})
  await drag('reverse',450,{height:72,wait:36,reverse:true})
  await drag('reduce',251,{roll:0,reduce:true})
  await drag('no-drop',171,{omit:true})
  const last=state().saved.petPerch
  const b=await box(),writes=state().saves
  await page.mouse.move(b.x,b.y);await page.mouse.down();await page.mouse.move(b.x+180,b.y-45)
  await frame.locator('[data-held]').waitFor()
  await page.evaluate(entry=>window.enable(entry,'during-drag'),entry)
  await page.mouse.up()
  await frame.locator('.winter-mascot:not([data-paused])').waitFor();await page.waitForTimeout(260)
  const restored=await box()
  if(state().saves!==writes || Math.abs(restored.left-restored.max*last.ratio)>.1||!restored.hit)errors.push('switch during drag')
  await snap('switched')
  await page.evaluate(()=>window.enable(null));await hit.waitFor({state:'detached'})
  await page.evaluate(entry=>window.enable(entry,'another'),entry)
  await frame.locator('.winter-mascot:not([data-paused])').waitFor();await page.waitForTimeout(260)
  const final=await box()
  if(Math.abs(final.left-final.max*last.ratio)>.1||!final.hit)errors.push('remount')
  if(!old){
    // Move the isolated input lower so the real surface permits a high drop.
    await page.setViewportSize({width:700,height:700})
    await page.locator('#stack').evaluate(el=>el.style.marginTop='518px')
    await page.waitForTimeout(120)
    await drag('high',356,{height:340,roll:0,wait:460})
    const high=reports.at(-1),rows=high.samples.filter(r=>r.grip)
    assert(rows.length>10 && rows[0].lift>300 && rows.at(-1).lift<55)
    const moving=rows.filter(r=>r.ms>rows[0].ms+200)
    for(let i=1;i<moving.length;i++)assert(moving[i].lift<=moving[i-1].lift)
    assert(high.samples.some(r=>r.contact) && high.land.ms-high.drop.ms<1800)
    // Interrupt the next slide by changing input scope. Only the first landing survives.
    const next=await box(),count=state().saves
    await page.mouse.move(next.x,next.y);await page.mouse.down();await page.mouse.move(next.x-190,next.y-340)
    await page.waitForTimeout(300);await page.mouse.up();await frame.locator('[data-grip]').waitFor()
    await page.waitForTimeout(240);await page.evaluate(entry=>window.enable(entry,'during-slide'),entry)
    await frame.locator('.winter-mascot:not([data-paused])').waitFor();await page.waitForTimeout(1750)
    const back=await box()
    assert(back.hit && Math.abs(back.left-high.end.left)<.1 && state().saves===count)
    assert(await cat.evaluate(el=>!el.matches('[data-grip],[data-carry],[data-falling]')))
    console.log('high slide',rows.length,'grip frames, remount while sliding',back.left)
  }
  console.log('restored',final.left,'errors',errors)
  if(!old)assert.deepEqual(errors,[])
}
