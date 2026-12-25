// Embedded composer settings on an isolated origin. No host connection.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {readFile, mkdir} from 'node:fs/promises'
const dist=resolve(import.meta.dirname,'../dist'),dir=resolve(dist,process.argv.includes('--3d')?'composer-3d':'composer'),out=resolve(dist,'settings-revision')
await mkdir(out,{recursive:true})
const manifest=JSON.parse(await readFile(resolve(dir,'ghost.json')))
assert.deepEqual(manifest.mcpApps.host.composerPet.menu.map(x=>x.id),['wardrobe'])
const browser=await chromium.launch(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{channel:'chrome'})
try {
 const page=await browser.newPage(),errors=[]
 page.setDefaultTimeout(3500);page.on('pageerror',e=>errors.push(e.message))
 let data={nickname:'',untouched:true},writes=0
 await page.route('http://pet.test/**',r=>{
   const req=r.request(),path=new URL(req.url()).pathname
   if(path==='/app-context')return r.fulfill({json:{context:{uiLocale:'zh-CN'}}})
   if(path==='/kv'){
     if(req.method()==='GET')return r.fulfill({json:data})
     data=req.postDataJSON();writes++;return r.fulfill({status:204})
   }
   if(!['/settings.html','/settings.css','/settings.js'].includes(path))return r.abort()
   return r.fulfill({path:resolve(dir,path.slice(1))})
 })
 for(const [colorScheme,width,height,index] of [['light',760,450,0],['dark',656,450,1],['light',320,600,1],['dark',320,600,0]]){
  await page.emulateMedia({colorScheme});await page.setViewportSize({width,height})
  await page.goto('http://pet.test/settings.html');await page.waitForSelector('fieldset:enabled')
  await page.addStyleTag({content:'body.detail{background:var(--page)}'})
  assert.equal(await page.locator('.actions,[type=color]').count(),0)
  const trigger=page.locator('.picker').nth(index), panel=page.getByRole('dialog'), hex=panel.locator('input[type=text]')
  await trigger.click();await panel.waitFor();assert.equal(await panel.getByRole('slider').count(),3)
  await hex.fill(index?'#82c7a9':'#926747');await page.keyboard.press('Tab');await page.mouse.move(0,0)
  if(!await panel.isVisible())await trigger.click()
  await page.waitForTimeout(220)
  const pos=await panel.boundingBox()
  assert(pos.x>=0&&pos.y>=0&&pos.x+pos.width<=width&&pos.y+pos.height<=height)
  await page.screenshot({path:resolve(out,colorScheme+'-'+width+'.png')})
  const before=await trigger.getAttribute('data-color')
  const slider=panel.locator('.cindy-slider').first(),box=await slider.boundingBox()
  await page.mouse.move(box.x+box.width*.3,box.y+box.height/2);await page.mouse.down();await page.mouse.move(box.x+box.width*.6,box.y+box.height/2,{steps:5});await page.mouse.up()
  assert.notEqual(await trigger.getAttribute('data-color'),before)
  const moved=await trigger.getAttribute('data-color')
  await panel.getByRole('slider').last().press('ArrowLeft');assert.notEqual(await trigger.getAttribute('data-color'),moved)
  const color=await trigger.getAttribute('data-color')
  await hex.fill('FC');await page.keyboard.press('Escape');await panel.waitFor({state:'hidden'})
  assert.equal(await trigger.getAttribute('data-color'),color)
  await trigger.click();await hex.fill('AABBDC');await page.keyboard.press('Enter');await panel.waitFor({state:'hidden'})
  assert.equal(await trigger.getAttribute('data-color'),'#aabbdc');assert.equal(writes,0)
  await page.getByText('撤销',{exact:true}).click();assert.equal(await trigger.getAttribute('data-color'),index?'#fbf9f4':'#1c1b21')
  console.log(colorScheme,width,'OK')
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
