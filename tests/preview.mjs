// Local plugin files only. Use a temporary, in-memory profile for the settings page.
import { chromium } from 'playwright-core'
import { resolve } from 'node:path'

import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const dist=resolve(import.meta.dirname,'../dist')
const browser=await chromium.launch(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{channel:'chrome'})
try {
  const page=await browser.newPage({viewport:{width:824,height:800},deviceScaleFactor:1})
  const errors=[]
  page.setDefaultTimeout(4000)
  page.on('pageerror',e=>errors.push(e.message))
  let data={},fail=false
  await page.route('http://pet.test/**',async route=>{
    const req=route.request(), path=new URL(req.url()).pathname
    if(path==='/app-context')return route.fulfill({json:{context:{uiLocale:'zh-CN'}}})
    if(path==='/kv'){
      if(req.method()==='GET')return route.fulfill({json:data})
      if(!fail)data=req.postDataJSON()
      return route.fulfill({status:fail?500:204})
    }
    if(!['/settings.js','/settings.css','/settings.html'].includes(path))return route.abort()
    return route.fulfill({path:resolve(dist,'local',path.slice(1))})
  })
  const open=async()=>{await page.goto('http://pet.test/settings.html');await page.waitForSelector('fieldset:enabled')}
  await open()
  const text=t=>page.getByText(t,{exact:true})
  const shot=async name=>page.locator('main').screenshot({path:resolve(dist,name+'.png')})
  for(const colorScheme of ['light','dark']){
    await page.emulateMedia({colorScheme})
    for(const width of [824,656,462,320]){
      await page.setViewportSize({width,height:800})
      await page.waitForTimeout(100)
      const size=await page.evaluate(()=>[document.documentElement.scrollWidth,document.body.offsetHeight])
      console.log(colorScheme,width,size)
      assert(size[0]<=width && size[1]<=800)
      await shot('ui-'+colorScheme+'-'+width)
    }
    if(colorScheme==='light') {await text('白猫').click();await page.fill('#nickname','米糕');await page.locator('#nickname').blur();await page.mouse.move(0,0)}
  }
  await page.setViewportSize({width:320,height:800})
  const bottom=async()=>(await page.locator('footer').boundingBox()).y
  const y=await bottom()
  fail=true;await text('保存').click();await text('保存失败，已保留修改').waitFor()
  assert.equal(await bottom(),y)
  const hide=async hidden=>page.evaluate(hidden=>{
    Object.defineProperty(document,'hidden',{configurable:true,value:hidden});document.dispatchEvent(new Event('visibilitychange'))
  },hidden)
  await hide(true);await page.waitForSelector('.portrait[data-paused]');await hide(false)
  await text('保存失败，已保留修改').waitFor();assert.equal(await page.inputValue('#nickname'),'米糕')
  fail=false;await text('保存').click();await text('已保存').waitFor();await open();assert.equal(await page.inputValue('#nickname'),'米糕')
  await hide(true);await page.waitForSelector('.portrait[data-paused]');data.nickname='奶糖';await hide(false)
  await page.waitForFunction(()=>document.querySelector('#nickname').value==='奶糖')
  await page.fill('#nickname','小雪');await text('撤销').click();assert.equal(await page.inputValue('#nickname'),'奶糖')
  const preview=pathToFileURL(resolve(dist,'cindy-pet-preview.html')).href
  await page.setViewportSize({width:898,height:660})
  await page.goto(preview);await page.waitForSelector('fieldset:enabled')
  for (const preset of ['橘猫','三花猫','奶牛猫','黑猫','白猫']) await text(preset).click()
  const body=page.locator('.portrait')
  const b=await body.boundingBox()
  const move=(x,y)=>page.mouse.move(b.x+x*b.width/38,b.y+y*b.height/37)
  const state=attr=>page.waitForSelector('.portrait[data-'+attr+']')
  await move(3,15);await state('listening');await page.waitForTimeout(430);await shot('curious')
  await move(7,15);await page.waitForTimeout(190);await move(24,15);await state('affection');await page.waitForTimeout(510);await shot('smile')
  assert.equal(await page.getByText(/摸摸头|逗一逗/).count(),0)
  await page.reload();await page.waitForSelector('fieldset:enabled')
  await page.clock.install();await text('白猫').click();await move(13,16);await page.mouse.move(0,0)
  await page.clock.runFor(12500);await state('napping');await move(17,15);await state('napping')
  await page.waitForTimeout(2900);await shot('sleep')
  await page.mouse.click(b.x+b.width*.45,b.y+b.height*.55);await page.clock.runFor(350);await state('wake-stretch');await page.waitForTimeout(480);await shot('stretch')
  await page.emulateMedia({reducedMotion:'reduce'});await state('reduced');await page.mouse.click(b.x+b.width*.45,b.y+b.height*.55);await page.clock.runFor(350);await state('greeting=delighted')
  assert.equal(await body.evaluate(e=>e.getAnimations({subtree:true}).length),0)
  await page.setViewportSize({width:320,height:860})
  for(const [i,v] of ['#eb3a6d','#f9ffff'].entries()){
    await page.locator('.picker').nth(i).click();await page.fill('.hex-row input',v);await page.keyboard.press('Enter')
  }
  await text('虎斑').click();await text('围巾').click();await text('保存').click();await text('已保存').waitFor()
  await page.goto(preview+'#en');await page.reload();await page.waitForSelector('fieldset:enabled')
  assert.deepEqual(await page.locator('.picker').evaluateAll(inputs=>inputs.map(i=>i.dataset.color)),['#eb3a6d','#f9ffff'])
  assert.deepEqual(await page.locator('.options [aria-pressed=true]').allTextContents(),['Tabby','Scarf'])
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  assert.deepEqual(errors,[])
  console.log('PASS: local layout, persistence, retry, resume, gestures, nap, wake, reduced motion')
} finally {await browser.close()}
