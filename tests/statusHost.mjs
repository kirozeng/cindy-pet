import assert from 'node:assert/strict'
// The state of the task, handed down by Cindy's own components, with a real mouse and keyboard around it.
export async function exerciseStatus(page,frame,entry,saves){
  const hit=page.locator('[data-pet-hit]'),cat=frame.locator('.winter-mascot'),field=page.locator('textarea'),wait=ms=>page.waitForTimeout(ms)
  const watch=()=>cat.evaluate(el=>{window.names=[];new MutationObserver(rs=>{for(const {attributeName:a} of rs){if(a==='data-reaction'&&el.dataset.reaction)window.names.push(el.dataset.reaction);if(a==='data-knock'&&el.hasAttribute(a))window.names.push('knock')}}).observe(el,{attributes:true})})
  const names=()=>cat.evaluate(()=>window.names.splice(0)),stance=()=>cat.evaluate(el=>el.dataset.task??''),skip=ms=>cat.evaluate((_,ms)=>window.skip(ms),ms)
  let scope='demo-chat'
  const is=async activity=>{await page.evaluate(([entry,scope,activity])=>window.enable(entry,scope,activity),[entry,scope,activity]);await wait(60)}
  const open=async(chat,activity)=>{const old=await page.locator('iframe').first().elementHandle();scope=chat;await is(activity);await old.waitForElementState('hidden');await frame.locator('.winter-mascot:not([data-paused])').waitFor();await watch();await wait(1600)}
  const box=()=>hit.evaluate(h=>{const a=document.querySelector('#stack').getBoundingClientRect(),b=h.getBoundingClientRect();return {left:b.x-a.x,x:b.x,y:b.y}})
  const end=list=>list.filter(n=>['noted','done','triumph'].includes(n))
  await watch();const start=await box(),saved=saves()

  // Work, a question, more work, the end. Three sizes.
  await is('running');await wait(1500);assert.deepEqual(await names(),['begin']);assert.equal(await stance(),'running')
  await skip(3*60_000);await is('waiting');await wait(1800);assert.deepEqual(await names(),['knock']);assert.equal(await stance(),'waiting')
  await skip(9*60_000);await is('running');await wait(700);assert.deepEqual(await names(),[]);await is('idle');await wait(700);assert.deepEqual(end(await names()),['done'],'nine minutes of waiting are not work');await wait(2200)
  await is('running');await wait(1500);await is('idle');await wait(700);assert.deepEqual(end(await names()),['noted']);await wait(1200)
  await is('running');await wait(1500);await skip(6*60_000);await is('idle');await wait(700);assert.deepEqual(end(await names()),['triumph']);await wait(3600)

  // The error is there at once. Typing on gets the cat up.
  await is('running');await wait(1500);await skip(20_000);await names();await is('failed');await wait(1500);assert.deepEqual(end(await names()),[]);assert.equal(await stance(),'failed')
  await field.click();await field.pressSequentially('try again',{delay:60});await wait(1600);assert.equal(await stance(),'')

  // Waiting, with a hand in between: typing, a click, a drag.
  await is('running');await wait(1200);await is('waiting');await wait(1500);await names()
  await field.pressSequentially('hm',{delay:90});assert.equal(await stance(),'');await wait(1600);assert.equal(await stance(),'waiting')
  const b=await box(),x=b.x+42,y=b.y+40
  await page.mouse.click(x,y);await frame.locator('[data-greeting]').waitFor({timeout:1200});await wait(3200);assert.equal(await stance(),'waiting')
  await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+50,y-40,{steps:5});await frame.locator('[data-held]').waitFor()
  await is('running');await wait(300);await is('waiting');await wait(300);await page.mouse.up();await frame.locator('[data-carry]').waitFor({state:'detached'});await wait(1300)
  assert.equal(await stance(),'waiting');assert.deepEqual(end(await names()),[])
  await is('idle');await wait(1000);assert.equal(await stance(),'');assert.deepEqual(end(await names()),[],'answered with no')

  // Stopped by hand, at the end of the box where the button is.
  const r=await field.boundingBox()
  await is('running');await wait(1500);await skip(30_000);await page.mouse.move(r.x+r.width-30,r.y+r.height-25,{steps:4});await wait(200);await names();await is('idle');await wait(800)
  assert.deepEqual(end(await names()),['noted'],'a stop is no party');await wait(1500)

  // Other chats, already in the middle of something.
  await page.mouse.move(15,15)
  for(const activity of ['waiting','failed','running','idle']){await open('chat-'+activity,activity);assert.deepEqual(await names(),[],activity);assert.equal(await stance(),activity==='idle'?'':activity)}
  assert.equal(saves(),saved+1,'only the drag moved it');assert(Math.abs((await box()).left-start.left-50)<2)
  console.log('PASS work, question, failure, three ends, stop and chats already under way, from the real components')
}
