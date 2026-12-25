import assert from 'node:assert/strict'
// A real mouse, keyboard and task state through the chat box of Cindy: what it sends must be enough for every new scene.
export async function exerciseGestures(page,frame,entry,state){
  const hit=page.locator('[data-pet-hit]'),cat=frame.locator('.winter-mascot'),field=page.locator('textarea')
  const wait=ms=>page.waitForTimeout(ms),reacts=(name,timeout=1500)=>frame.locator(`[data-reaction=${name}]`).waitFor({timeout})
  const box=()=>hit.evaluate(h=>{const a=document.querySelector('#stack').getBoundingClientRect(),b=h.getBoundingClientRect();return {left:b.x-a.x,x:b.x,y:b.y}})
  const log=()=>cat.evaluate(el=>{
    window.names=[];new MutationObserver(()=>{const n=el.dataset.reaction;if(n&&n!==window.names.at(-1))window.names.push(n)}).observe(el,{attributes:true,attributeFilter:['data-reaction']})
  })
  const names=()=>cat.evaluate(()=>window.names.splice(0))
  await log()
  const start=await box(),x=start.x+44,y=start.y+44,saves=state().saves

  // Long press, the hand trembling by less than the host's five pixels.
  await page.mouse.move(x,y);await wait(300);await page.mouse.down();await wait(200);await page.mouse.move(x+2,y+2);await reacts('belly');await reacts('hug',4500)
  await page.mouse.up();await reacts('upright');await wait(1500)
  assert.deepEqual(await names(),['belly','hug','upright'],'the click after a long press counted')
  // Out of the hug straight into a drag, and a drag that starts before the press is long.
  for(const hold of [1500,120]){
    await page.mouse.move(x,y);await page.mouse.down();await wait(hold);await page.mouse.move(x+40,y-20,{steps:5});await frame.locator('[data-held]').waitFor({timeout:400})
    await wait(600);assert.equal(await cat.evaluate(el=>el.matches('[data-reaction=belly]')),false)
    await page.mouse.move(x,y-20,{steps:5});await page.mouse.up();await frame.locator('[data-carry]').waitFor({state:'detached'});await wait(1300)
    assert(Math.abs((await box()).left-start.left)<1,'landed elsewhere')
  }
  assert(state().saves>saves) // an unchanged place is not saved twice
  await names()

  // Three clicks on the tail, above the ledge, where the host lets clicks through to it.
  await wait(1500);const at={x:start.x+25+27,y:start.y+23+33}
  await page.mouse.move(at.x,at.y);await wait(400)
  for(let i=0;i<3;i++){await page.mouse.click(at.x,at.y);await wait(110)}
  await reacts('chase');await reacts('groom',3500);await wait(2000)

  // Typing, a thought, and on.
  await page.mouse.move(15,15);await field.click();await field.pressSequentially('let me think',{delay:70});await reacts('ponder',4000)
  const lying=await box();assert.equal(lying.left,(await box()).left);await wait(900)
  await field.press('a');await frame.locator('[data-reaction=ponder]').waitFor({state:'detached',timeout:200});await wait(1200)

  // A task of half a minute ends.
  const task=activity=>page.evaluate(([entry,activity])=>window.enable(entry,'demo-chat',activity),[entry,activity])
  await task('running');await reacts('begin');await wait(30500);await task('idle');await reacts('done');await reacts('offer',2500);await wait(900)
  await page.mouse.click(x,y);await reacts('clap',300);await wait(2500)
  assert.equal(await cat.evaluate(el=>el.matches('[data-reaction]')),false)
  console.log('PASS long press, drag from either, tail, thinking along and high five from real input')
}
