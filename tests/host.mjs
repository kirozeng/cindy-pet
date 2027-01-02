// Optional host integration. Compile the selected Cindy checkout in memory, never edit it.
import { build } from 'esbuild'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { readFileSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'
import { runInNewContext } from 'node:vm'
import { spy } from './spy.mjs'

const repo = resolve(process.argv[2])
const src = resolve(repo,'apps/desktop/src')
const dist = resolve(import.meta.dirname,'../dist')
if (process.argv.includes('--perch')) (await import('node:fs')).mkdirSync(resolve(dist,'perch'),{recursive:true})
const read = path=>readFileSync(path,'utf8')
const commit = '59ac8f8fd2b00bb0ba69cc447acd696a03ec24b0'
for (const path of ['renderer/cindy-brain/composerPetSurface.ts','renderer/cindy-brain/ComposerPet.tsx',
  'renderer/cindy-brain/ComposerPetSlot.tsx','renderer/components/settings/pluginSettingsNavigation.ts',
  'main/mcp-apps/sandboxBridge.ts','main/cindy-brain/runtime/ghostKvEndpoint.ts','shared/ghost.ts']) {
  const actual = execFileSync('git',['--no-lazy-fetch','-C',repo,'show',commit+':apps/desktop/src/'+path],{encoding:'utf8'})
  assert.equal(read(resolve(src,path))===actual,true,path)
}
// Load the installed release's bridge and task composer from immutable Git blobs.
// The checked-out #19766 tree supplies the test-only KV and dependencies.
const release='d6a8a4fec7afce00da3d056dfaa16a92351df7e3'
const sourceAtRelease={name:'cindy-release',setup(b){
  b.onLoad({filter:/(sandboxBridge|[Cc]omposerPet(Slot|Surface)?|winter(WindowShown|ReducedMotion|Typing))\.tsx?$/},({path})=>({
    loader:path.endsWith('tsx')?'tsx':'ts',contents:execFileSync('git',['--no-lazy-fetch','-C',repo,'show',release+':apps/desktop/src/'+path.slice(src.length+1)],{encoding:'utf8'})
  }))
}}
const flight=process.argv.includes('--flight'),history=[]
const {outputFiles} = await build({stdin:{resolveDir:src,contents:[
  "export { validateGhostManifest, getApprovedGhostHostUi } from './shared/ghost'",
  "export { evaluateGhostInstallConsent } from './shared/ghostInstallConsent'",
  "export { composerPetApproval } from '@cindy/plugin-protocol'",
  "export { createGhostPageHandler } from './main/cindy-brain/runtime/ghostPageHandler'",
  "export { mcpAppDirectSandboxDocument } from './main/mcp-apps/sandboxBridge'",
  "export { buildPluginSettingsPages } from './renderer/components/settings/pluginSettingsNavigation'",
].join('\n')},alias:{'@':resolve(src,'renderer'),'@cindy/plugin-protocol':resolve(repo,'packages/plugin-protocol/src')},plugins:[sourceAtRelease,{name:'raw',setup(b){
  b.onLoad({filter:/settingsSearchCatalog.ts$/},()=>({contents:'export const normalizeSettingsSearchText = s=>s'}))
  b.onResolve({filter:/\?raw$/},args=>({path:resolve(args.resolveDir,args.path.slice(0,-4)),namespace:'raw'}))
  b.onLoad({namespace:'raw',filter:/.*/},args=>({loader:'text',contents:read(args.path)}))
}}],bundle:true,write:false,platform:'node',format:'cjs',logLevel:'warning'})
if (process.argv.includes('--electron')) writeFileSync(resolve(dist,'test-host.cjs'),outputFiles[0].text)
const mod={exports:{}}
new Function('module','exports','require',outputFiles[0].text)(mod,mod.exports,createRequire(resolve(repo,'package.json')))
const api=mod.exports
const instanceKey='_ns__local__cindy-pet'
const load=file=>JSON.parse(read(file))
const installed=manifest=>({manifest,instanceKey,namespace:'local',namespaceState:'confirmed',enabled:true,uiCapabilityApproved:true,approval:{state:'approved',revision:'test'}})
const old=installed(load(resolve(import.meta.dirname,'manifest-0.1.2.json')))
const shipped=resolve(dist,'official')
const next=installed(load(resolve(shipped,'ghost.json')))
for (const ghost of [old,next]) {
  const parsed=api.validateGhostManifest(ghost.manifest)
  assert(parsed.ok,parsed.reason)
  console.log(ghost.manifest.version,'global settings',api.buildPluginSettingsPages([ghost]).map(p=>p.title))
}
assert.equal(api.buildPluginSettingsPages([old]).length,2)
assert.equal(api.buildPluginSettingsPages([next]).length,0)
console.log('Chat build requires separate approval:',api.evaluateGhostInstallConsent(old,next.manifest).added.map(x=>x.key))
assert(!api.getApprovedGhostHostUi(next).composerPet)
next.approvedComposerPet=api.composerPetApproval(next.manifest.mcpApps.host)
assert(api.getApprovedGhostHostUi(next).composerPet)
assert(!api.getApprovedGhostHostUi({...next,enabled:false}))
if (process.argv.includes('--electron')) process.exit(0)
if(process.argv.includes('--perch')){
  // 0.8.0 widened the hit area, which Cindy counts as part of the chat pet. That one grant is all an update asks for.
  for(const file of ['manifest-dev14.json','manifest-0.1.4.json','manifest-0.2.0.json']){
    const prior=installed(load(resolve(import.meta.dirname,file)))
    prior.approvedComposerPet=api.composerPetApproval(prior.manifest.mcpApps.host)
    assert.deepEqual(api.evaluateGhostInstallConsent(prior,next.manifest).added.map(x=>x.key),['ui:host:composerPet'])
    console.log(prior.manifest.version,'→',next.manifest.version,'asks for the chat pet again')
  }
}
const renderer=resolve(src,'renderer')
const chat=(await build({stdin:{resolveDir:renderer,loader:'tsx',contents:read(resolve(import.meta.dirname,flight?'taskChat.tsx':'chat.tsx'))},
  alias:{'@':renderer,react:resolve(import.meta.dirname,'../node_modules/react'),'react-dom':resolve(import.meta.dirname,'../node_modules/react-dom')},
  plugins:[sourceAtRelease,{name:'shell',setup(b){
    b.onResolve({filter:/^(react-i18next|\.\/(PluginUiView|PluginUiContributions|pluginUiVisibility)|@\/components\/ui\/.*)$/},()=>({path:resolve(import.meta.dirname,'shell.tsx')}))
  }}],bundle:true,write:false,jsx:'automatic',minify:true})).outputFiles[0].text
const html='<!doctype html><meta charset="utf-8"><style>html{color-scheme:dark}body{margin:0;background:#20222b;color:#c4c6d2;font:14px system-ui}section{padding:20px 32px 30px}main{position:relative;margin-top:104px}.absolute{position:absolute;z-index:1}.bottom-full{bottom:100%}.inset-0{inset:0}.pointer-events-none{pointer-events:none}.overflow-hidden{overflow:hidden}iframe{border:none;width:100%;height:100%}textarea{display:block;box-sizing:border-box;width:100%;border:1px solid #50515a;border-radius:20px;background:#30313a;color:white;padding:20px;height:102px;font:inherit;resize:none}#menu{position:absolute;right:0;bottom:110%;z-index:2}</style><section data-pet-bounds>聊天输入框挂载测试 · Cindy #19766<div id="stack" style="position:relative;margin-top:98px"><div id="mount" style="position:relative;height:102px"></div><textarea style="position:absolute;top:0" placeholder="输入消息"></textarea></div></section><script src="/chat.js"></script>'
const base='http://pet.test'
const wrapper=api.mcpAppDirectSandboxDocument(base+'/pet',base+'/bridge','dark')
const sdk=read(createRequire(import.meta.url).resolve('@modelcontextprotocol/ext-apps/app-with-deps'))
// Lets minutes of work go by at once, for the cat alone.
const later='<script>{const now=performance.now.bind(performance),paint=requestAnimationFrame.bind(window);let ahead=0;performance.now=()=>now()+ahead;window.requestAnimationFrame=fn=>paint(t=>fn(t+ahead));window.skip=ms=>{ahead+=ms}}</script>'
const pet=read(process.argv.includes('--dev14')?resolve(dist,'flight/dev14.html'):process.argv.includes('--dev7')?resolve(dist,'fast/dev7.html'):process.argv.includes('--dev4')?resolve(dist,'drag/dev4.html'):resolve(shipped,'pet.html')).replace('@modelcontextprotocol/ext-apps','data:text/javascript;base64,'+Buffer.from(sdk).toString('base64')).replace('<head>','<head><script>Date.prototype.getHours=()=>15</script>'+(process.argv.includes('--status')?later:'')+spy)
let saves=0,saved={}
const handler=api.createGhostPageHandler({ghost:{...next,dir:shipped},origin:base, isCurrent:()=>true,log:console,
  ghostAppContextProvider:()=>({ok:true,context:{uiLocale:'zh-CN'}}),
  ghostKvStore:{read(id){assert.equal(id,instanceKey);return saved},write(id,data){assert.equal(id,instanceKey);saved=data;saves++;if(flight)history.push({at:Date.now(),kind:"put",value:data.petPerch})}}})
let onHostMessage, toolResult
runInNewContext(read(resolve(shipped,'main.js')),{
  cindy:{onHostMessage:fn=>{onHostMessage=fn},send:r=>{toolResult=r}},AbortSignal,
  fetch:(path,init)=>handler(new Request(base+path,init)),
})
// Exercise the right-click editor's private tool against the same KV used by the detail page.
saved={nickname:'小麦',collar:'bell',privateKey:'keep'}
async function editProfile(patch) {
  await onHostMessage({type:'tool-call',tool:'pet_profile',callId:'edit',args:{operation:'update',patch}})
  return toolResult
}
const edited=await editProfile({collar:'bow'})
assert.equal(edited.ok,true)
assert.equal(edited.result.structuredContent.state.value.nickname,'小麦')
assert(!Object.hasOwn(edited.result.structuredContent.state.value,'privateKey'))
assert.equal((await editProfile({privateKey:'overwrite'})).ok,false)
assert.equal((await editProfile({collar:'invalid'})).ok,false)
assert.deepEqual(saved,{nickname:'小麦',collar:'bow',privateKey:'keep'})
saved={}
let absent=false,seq=0,queue=[],reads=0,opened=0,holder
// Without a mode the lease of a page that is gone has to run out. With one it is let go, those are about something else.
const letGo=process.argv.length>3
async function rpc(input) {
  if(input.op==='poll') return queue.splice(0)
  const {id,method,params}=input.message
  let result
  if(method==='ui/initialize' && letGo && holder) await onHostMessage({type:'tool-call',tool:'pet_profile',callId:'gone',args:{operation:'release',clientId:holder}})
  if(method==='ui/initialize') result={protocolVersion:params.protocolVersion,hostInfo:{name:'test',version:'1.0'},hostCapabilities:{serverTools:{}},hostContext:{theme:'dark',locale:'zh-CN'}}
  if(method==='tools/call') {
    if(params.name==='cindy.ui.open'){opened++;result={content:[]}}
    else {
      if(params.arguments.operation==='get'){reads++;holder=params.arguments.clientId}
      if(flight)history.push({at:Date.now(),kind:params.arguments.operation,ratio:params.arguments.ratio,stored:saved.petPerch})
      await onHostMessage({type:'tool-call',tool:params.name,callId:id,args:params.arguments})
      assert.equal(toolResult.ok,true);result=toolResult.result
    }
  }
  if(result) queue.push({seq:++seq,message:{jsonrpc:'2.0',id,result}})
  return {}
}
const {chromium}=await import('playwright-core')
const browser=await chromium.launch(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{channel:'chrome'})
try {
  const context=await browser.newContext({colorScheme:'dark',viewport:{width:840,height:580}})
  const errors=[]
  context.on('page',page=>{page.setDefaultTimeout(7000);page.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})})
  await context.route('**/*',async route=>{
    const request=route.request(),url=new URL(request.url()),path=url.pathname
    if(url.origin!==base)return route.abort()
    if(path==='/bridge') return route.fulfill({json:await rpc(request.postDataJSON())})
    if(path==='/chat.js')return route.fulfill({contentType:'text/javascript',body:chat})
    if(['/sandbox','/pet','/chat'].includes(path))return route.fulfill({contentType:'text/html; charset=utf-8',body:path==='/sandbox'?wrapper:path==='/pet'?(absent?pet.replace('<div id="app">','<script>noWebGL(true)</script><div id="app">'):pet):html})
    const response=await handler(new Request(request.url(),{method:request.method(),body:request.postData()}))
    await route.fulfill({status:response.status,headers:Object.fromEntries(response.headers),body:Buffer.from(await response.arrayBuffer())})
  })
  const page=await context.newPage()
  await page.setViewportSize({width:700,height:270})
  await page.goto(base+'/chat')
  const entry={ghost:next,instanceId:instanceKey,pet:api.getApprovedGhostHostUi(next).composerPet}
  const enable=async()=>{
    await page.evaluate(entry=>window.enable(entry),entry)
    await page.waitForSelector('#ready[data-active=true]',{state:'attached'})
    // A page that was simply taken away has not let go of the lease. The next one waits until it runs out.
    const asked=Date.now()
    await page.waitForSelector('[data-pet-hit]',{timeout:12_000})
    console.log('shown after',Date.now()-asked,'ms')
    const frame=page.frameLocator('iframe').frameLocator('iframe')
    await frame.locator('.winter-cat-art, canvas.cat3d').waitFor({state:'attached'})
    return frame
  }
  const frame=await enable()
  await frame.locator('.winter-mascot:not([data-paused])').waitFor()
  assert.equal(await frame.locator('#name').count(),0)
  await page.waitForTimeout(200)
  if(flight){
    await (await import('./flight.mjs')).exerciseFlight(page,frame,entry,()=>({saves,saved,history}),dist)
    assert.deepEqual(errors,[])
  }else if(process.argv.includes('--burst')){
    await (await import('./burst.mjs')).exerciseBurst(page,frame,entry,()=>({saves,saved}),dist)
    assert.deepEqual(errors,[])
  }else if(process.argv.includes('--gestures')){
    await (await import('./gestureHost.mjs')).exerciseGestures(page,frame,entry,()=>({saves,saved}))
    assert.deepEqual(errors,[])
  }else if(process.argv.includes('--status')){
    await (await import('./statusHost.mjs')).exerciseStatus(page,frame,entry,()=>saves)
    assert.deepEqual(errors,[])
  }else if(process.argv.includes('--absent')){
    await exerciseAbsence(page,frame,entry,()=>saves)
    assert.deepEqual(errors,[])
  }else if(process.argv.includes('--drag')){
    await (await import('./dragHost.mjs')).exerciseDrag(page,frame,entry,()=>({saves,saved}),dist)
    assert.deepEqual(errors,[])
  }else{
  await page.screenshot({path:resolve(dist,'chat-isolated.png')})
  if(process.argv.includes('--perch')){
    await exercisePerch(page,entry,frame,()=>({saves,saved}))
    const kept=saved.petPerch
    assert((await editProfile({nickname:'小麦'})).ok)
    assert.deepEqual(saved.petPerch,kept)
    await onHostMessage({type:'tool-call',tool:'pet_profile',callId:'late',args:{operation:'land',ratio:.04,at:kept.at-1}})
    assert.deepEqual(saved.petPerch,kept)
    await onHostMessage({type:'tool-call',tool:'pet_profile',callId:'invalid',args:{operation:'land',ratio:1.4,at:kept.at+1}})
    assert.equal(toolResult.ok,false);assert.deepEqual(saved.petPerch,kept)
  }
  await page.locator('textarea').pressSequentially('hello')
  await frame.locator('[data-typing]').waitFor()
  if(process.argv.includes('--physics')) {
    const hit=page.locator('[data-pet-hit]'), cat=frame.locator('.winter-mascot')
    // Exercise the real parent surface with pointer capture and asynchronous position messages.
    const traces=[]
    for(const [dy,roll,hold] of [[64,.9,1280],[54,0,470],[7,.12,90],[42,.8,50],[30,.1,320],[58,.1,0]]){
      const box=await hit.boundingBox(), x=box.x+41, y=box.y+45
      await cat.evaluate((el,r)=>{Math.random=()=>r},roll)
      await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x,y-dy,{steps:4})
      await frame.locator('[data-held]').waitFor()
      assert(await cat.evaluate(el=>{const arms=el.querySelector('.hanging-arms');return !arms||getComputedStyle(arms).display==='none'})) // only the flat cat has them
      if(hold>1000)await page.locator('textarea').dispatchEvent('input')
      await page.waitForTimeout(hold)
      await hit.evaluate(node=>{
        const frame=node.parentElement,el=frame.querySelector('iframe').contentDocument.querySelector('iframe').contentDocument.querySelector('.winter-mascot')
        const now=performance.now();window.samples=[]
        function sample(){
          const t=performance.now()-now, top=frame.getBoundingClientRect().top
          window.samples.push({t,top,dx:el.style.translate,phase:el.dataset.reaction,held:el.hasAttribute('data-held'),grip:el.hasAttribute('data-grip'),landed:el.hasAttribute('data-landed')})
          if((node.style.pointerEvents==='none'||el.hasAttribute('data-carry')) && t<2200)requestAnimationFrame(sample)
        }
        sample()
      })
      if(hold===0)await page.evaluate(()=>window.dispatchEvent(new Event('blur')))
      await page.mouse.up()
      await frame.locator('[data-carry]').waitFor({state:'detached'})
      await page.waitForTimeout(110)
      const trace=await page.evaluate(()=>window.samples)
      const rows=trace.map(r=>({...r,lift:Math.round((box.y-r.top)*100)/100}))
      traces.push({dy,roll,hold,rows});writeFileSync(resolve(dist,'physics/surface.json'),JSON.stringify(traces))
      const end=rows.at(-1),contact=rows.findIndex(r=>r.landed)
      console.log('surface',dy,roll,'ms',Math.round(end.t),'frames',rows.length,'grip',rows.some(r=>r.grip),'contact',contact,'final lift',end.lift)
      assert(!rows.some(r=>r.held&&r.grip));assert(Math.abs(end.lift)<.1)
      if(hold){
        assert.equal(rows.some(r=>r.grip),dy>=8&&roll<.33)
        assert(contact>0 && end.t<1770)
        assert(!rows.slice(0,contact-2).some(r=>r.lift<=0))
        assert(Math.abs(rows[contact].lift)<.2, 'compression above ledge')
        assert(rows.slice(contact).some(r=>r.lift>.25))
      }
    }
    await page.mouse.move(15,15)
    await frame.locator('[data-napping]').waitFor({timeout:15500})
    await page.waitForTimeout(6000)
    // Queue a layout/status change during the wake. The real input event remains the trigger.
    await page.locator('textarea').pressSequentially('a')
    await frame.locator('[data-reaction=keyWake]').waitFor({timeout:1300})
    await cat.evaluate(el=>{
      const send=event=>window.dispatchEvent(new MessageEvent('message',{source:parent,origin:location.origin,data:{type:'cindy:composer-pet',version:1,event}}))
      send({kind:'activity',state:'running'});send({kind:'status',status:{state:'waiting',x:45,y:15}})
      send({kind:'layout',width:88,height:84,left:150,maxLeft:450,composerHeight:105,activity:'idle'})
      if (el.dataset.reaction!=='keyWake')throw Error('interrupted')
    })
    await page.locator('textarea').pressSequentially('bbbbb',{delay:85})
    assert.equal(await cat.getAttribute('data-reaction'),'keyWake')
    await page.locator('textarea').pressSequentially('cccccccccccc',{delay:90})
    assert.equal(await cat.getAttribute('data-reaction'),'keys')
    assert.equal(await cat.getAttribute('data-napping'),null)
    console.log('PASS deep sleep, first key, sustained keys with real field listeners')
  }
  const preview=await context.newPage()
  // The detail page uses Cindy's own CSP, file handler and KV endpoint with a test-only store.
  saved={nickname:'小麦',fur:'#e69a50',eyes:'#9cdd85',pattern:'tabby',collar:'scarf',privateKey:'retain'}
  const openDetail=async()=>{
    await preview.goto(base+'/settings.html')
    await preview.waitForSelector('fieldset:enabled')
    await preview.addStyleTag({content:'html,body{width:100%!important;max-width:100%!important;overflow-x:hidden!important;}*,*::before,*::after{box-sizing:border-box!important;min-width:0!important;max-width:100%!important;}html,body{height:auto!important;min-height:0!important;}'})
  }
  await openDetail()
  assert.equal(await preview.inputValue('#nickname'),'小麦')
  await preview.getByText('黑猫',{exact:true}).click()
  await preview.fill('#nickname','团子')
  saved.privateKey='changed'
  await preview.click('[type=submit]');await preview.getByText('已保存').waitFor()
  assert.equal(saved.privateKey,'changed');assert.equal(saved.nickname,'团子');assert.equal(saved.pattern,'solid')
  await openDetail();assert.equal(await preview.inputValue('#nickname'),'团子')
  for(const colorScheme of ['dark','light']) {
    await preview.emulateMedia({colorScheme})
    await preview.setViewportSize({width:colorScheme==='dark'?840:462,height:800}) // The host's limit
    assert(await preview.evaluate(()=>document.body.offsetHeight<=800 && document.documentElement.scrollWidth<=innerWidth))
    await preview.waitForTimeout(180)
    assert.equal(await preview.locator('main > header').count(),1)
    assert(await preview.evaluate(()=>document.querySelector('footer').getBoundingClientRect().bottom<=innerHeight))
    await preview.screenshot({path:resolve(dist,'detail-'+colorScheme+'.png')})
  }
  await page.bringToFront()
  const solid=()=>frame.locator('.winter-mascot').evaluate(async el=>{
    for(let i=0;i<60;i++){if(el.querySelector('[data-pattern=solid]')||window.drawn.uPattern?.[0]===0)return;await new Promise(r=>setTimeout(r,50))}
    throw Error('the saved coat is not worn')
  })
  const hit=page.locator('[data-pet-hit]')
  await hit.hover({position:{x:40,y:42}})
  await solid()
  assert.equal(await frame.getByText('团子').count(),0)
  await hit.click({position:{x:40,y:42},button:'right'})
  // The chat fixture renders the host's dropdown items as plain buttons, titled by the manifest.
  await page.getByRole('button',{name:entry.pet.menu[0].title,exact:true}).click()
  await new Promise(done=>setTimeout(done,350));assert.equal(opened,1)
  await page.evaluate(()=>window.enable(null))
  await hit.waitFor({state:'detached'});assert.equal(await page.locator('iframe').count(),0)
  await enable();await hit.hover({position:{x:40,y:42}})
  await solid()
  assert.equal(await frame.getByText('团子').count(),0)
  assert(reads>=2);assert.deepEqual(errors,[])
  console.log('PASS: first enable, empty KV, typing, existing data, save/reopen, right-click, sync, disable and re-enable')
  }
}finally{await browser.close()}

// The graphics card goes away under the real chat box, for a moment and for good.
async function exerciseAbsence(page,frame,entry,saves){
  const hit=page.locator('[data-pet-hit]'),cat=frame.locator('.winter-mascot'),canvas=frame.locator('canvas.cat3d')
  const box=()=>hit.evaluate(h=>{
    const a=document.querySelector('#stack').getBoundingClientRect(),b=h.getBoundingClientRect()
    return {left:b.x-a.x,x:b.x+42,y:b.y+42,catches:document.elementFromPoint(b.x+42,b.y+42)===h,shown:h.parentElement.querySelector('iframe').checkVisibility({visibilityProperty:true})}
  })
  const wait=ms=>page.waitForTimeout(ms),call=name=>cat.evaluate((_,name)=>window[name](),name)
  await canvas.waitFor({state:'attached'})
  // Mid-drag, through a real pointer: gone, moved on, back, dropped.
  const start=await box(),before=saves();assert(start.catches)
  await page.mouse.move(start.x,start.y);await page.mouse.down();await page.mouse.move(start.x+60,start.y-30,{steps:6});await wait(120)
  await call('lose');await page.mouse.move(start.x+140,start.y-40,{steps:8});await wait(120)
  assert(await cat.evaluate(el=>el.matches('[data-held]')));await call('restore');await wait(200);await page.mouse.up()
  await frame.locator('[data-carry]').waitFor({state:'detached'});await wait(200)
  const landed=await box()
  assert(Math.abs(landed.left-start.left-140)<1,'landed at '+landed.left);assert(landed.catches);assert.equal(saves(),before+1)
  // For good: the host stops catching clicks, also after the chat is switched.
  await cat.evaluate(()=>{window.noWebGL(true);window.lose()});await wait(3500)
  const gone=await box();assert(!gone.catches&&!gone.shown,JSON.stringify(gone))
  await page.screenshot({path:resolve(dist,'absent.png')})
  await cat.evaluate(()=>window.noWebGL(false));await call('restore');await wait(500)
  const back=await box();assert(back.catches&&back.shown,JSON.stringify(back));assert.equal(back.left,landed.left)
  // Never there: a browser without WebGL.
  await page.evaluate(()=>window.enable(null));await hit.waitFor({state:'detached'})
  absent=true;await page.evaluate(entry=>window.enable(entry,'no-webgl'),entry)
  await frame.locator('[data-absent]').waitFor({state:'attached'});await wait(700)
  const none=await box();assert(!none.catches&&!none.shown,JSON.stringify(none));assert.equal(saves(),before+1)
  await page.locator('textarea').click();await page.locator('textarea').pressSequentially('hello');assert.equal(await page.locator('textarea').inputValue(),'hello')
  console.log('PASS: drag through a reset, step aside without WebGL, return in place',{start:start.left,landed:landed.left,back:back.left})
}
async function exercisePerch(page,entry,frame,state){
  const out=resolve(dist,'perch'),report=[]
  const hit=page.locator('[data-pet-hit]'),cat=frame.locator('.winter-mascot')
  const box=async()=>hit.evaluate(h=>{
    const a=document.querySelector('#stack').getBoundingClientRect(),b=h.getBoundingClientRect()
    return {left:b.x-a.x,max:a.width-b.width,x:b.x+42,y:b.y+42,hit:document.elementFromPoint(b.x+42,b.y+42)===h}
  })
  const snap=async(name,expected)=>{
    await page.waitForFunction(r=>{
      const h=document.querySelector('[data-pet-hit]'),a=document.querySelector('#stack').getBoundingClientRect()
      if(!h)return false
      const b=h.getBoundingClientRect()
      return Math.abs(b.x-a.x-r*(a.width-b.width))<.1
    },expected,{timeout:3000})
    const b=await box()
    assert(b.hit);assert(await cat.evaluate(el=>!el.style.translate && el.offsetLeft===25))
    report.push({name,expected,...b,writes:state().saves})
    await page.screenshot({path:resolve(out,name+'.png')})
    console.log(name,b.left,'/',b.max,'hit',b.hit)
  }
  const drag=async ratio=>{
    const b=await box(),count=state().saves
    await page.mouse.move(b.x,b.y);await page.mouse.down()
    await page.mouse.move(b.x+ratio*b.max-b.left,b.y-12,{steps:6})
    await frame.locator('[data-held]').waitFor()
    await page.waitForTimeout(370);await page.mouse.up()
    await frame.locator('[data-carry]').waitFor({state:'detached'})
    for(let i=0;i<100 && state().saves===count;i++)await page.waitForTimeout(15)
    assert.equal(state().saves,count+1)
    const r=state().saved.petPerch.ratio
    assert(Math.abs(r-ratio)<.02)
    return r
  }
  const switchTo=async scope=>{
    const previous=await page.locator('iframe').first().elementHandle()
    await page.evaluate(({entry,scope})=>window.enable(entry,scope),{entry,scope})
    await previous.waitForElementState('hidden')
    await frame.locator('.winter-mascot:not([data-paused])').waitFor()
  }
  const initial=state().saves
  await snap('start',.28)
  const first=await drag(.76)
  await snap('landed',first)
  await switchTo('chat-b');await snap('chat-b',first)
  await switchTo('demo-chat');await snap('back-a',first)
  await page.setViewportSize({width:394,height:270});await snap('narrow',first)
  await page.setViewportSize({width:152,height:270});await page.waitForTimeout(100)
  assert.equal((await box()).max,0)
  await switchTo('narrow-chat');await page.waitForTimeout(160)
  await page.setViewportSize({width:700,height:270});await snap('after-zero',first)
  assert.equal(state().saves,initial+1)
  const second=await drag(.16)
  await switchTo('chat-b');await snap('second',second)
  await page.emulateMedia({reducedMotion:'reduce'})
  await frame.locator('[data-reduced]').waitFor()
  const third=await drag(.62)
  await page.evaluate(()=>window.enable(null));await hit.waitFor({state:'detached'})
  await page.evaluate(entry=>window.enable(entry),entry)
  await frame.locator('.winter-mascot:not([data-paused])').waitFor()
  await snap('enabled',third)
  await page.emulateMedia({reducedMotion:'no-preference'})
  await page.evaluate(entry=>{window.enable(entry,'quick-1');setTimeout(()=>window.enable(entry,'quick-2'),30);setTimeout(()=>window.enable(entry,'demo-chat'),55)},entry)
  await page.waitForTimeout(650);await snap('quick',third)
  const b=await box();await page.mouse.dblclick(b.x,b.y)
  await frame.locator('[data-greeting=delighted]').waitFor()
  assert.equal(state().saves,initial+3)
  await frame.locator('[data-greeting]').waitFor({state:'detached'}) // keys do not count while it celebrates
  await page.waitForTimeout(300)
  writeFileSync(resolve(out,'positions.json'),JSON.stringify(report,null,2))
}
