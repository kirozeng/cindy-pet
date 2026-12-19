// Load the installed settings files in a separate Electron profile. No access to real plugin data.
const {app, BrowserWindow, protocol, session, nativeTheme} = require('electron')
const {readFileSync,writeFileSync,mkdtempSync} = require('node:fs')
const {resolve} = require('node:path')
const assert=require('node:assert/strict')
const dir=resolve(process.argv[2])
const manifest=JSON.parse(readFileSync(resolve(dir,'ghost.json')))
assert.equal(manifest.id,'cindy-pet')
const out=resolve(__dirname,'../dist')
const profile=mkdtempSync(resolve(app.getPath('temp'),'pet-check-'))
app.setPath('userData',profile)
app.setPath('sessionData',profile)
app.dock?.hide()
protocol.registerSchemesAsPrivileged([{scheme:'cindy-ghost',privileges:{standard:true,secure:true,supportFetchAPI:true,corsEnabled:true}}])
app.whenReady().then(async()=>{
  const {createGhostPageHandler}=require(resolve(out,'test-host.cjs'))
  const ghost={manifest,dir,instanceKey:'_ns__local__cindy-pet',namespace:'local',enabled:true}
  let settings={}
  const handle=createGhostPageHandler({ghost,isCurrent:()=>true,log:console,
    ghostKvStore:{read:()=>settings,write:(_,s)=>{settings=s}},ghostAppContextProvider:()=>({ok:true,context:{uiLocale:'zh-CN'}})})
  session.defaultSession.protocol.handle('cindy-ghost',handle)
  nativeTheme.themeSource='dark'
  const win=new BrowserWindow({show:false,width:824,height:560,webPreferences:{sandbox:true,backgroundThrottling:false}})
  const wc=win.webContents
  await win.loadURL('cindy-ghost://cindy-pet/'+manifest.settingsHtml)
  await wc.insertCSS(':root{color-scheme:dark;--text-primary:#eee;--text-secondary:#ccc}html,body{height:auto!important;width:100%!important;max-width:100%!important;overflow-x:hidden!important;}*,*::before,*::after{box-sizing:border-box!important;min-width:0!important;max-width:100%!important;}')
  await new Promise(r=>setTimeout(r,900))
  const measure=await wc.executeJavaScript('({fields:!!document.querySelector("fieldset:enabled"),presets:document.querySelectorAll(".presets button").length, h:document.body.offsetHeight})')
  console.log('Electron',process.versions.electron,manifest.version,measure)
  assert(measure.fields && measure.presets===5 && measure.h<800)
  const picture=await wc.capturePage({x:0,y:0,width:824,height:measure.h},{stayHidden:true})
  assert(!picture.isEmpty())
  writeFileSync(resolve(out,'installed-detail.png'),picture.resize({width:824}).toPNG())
  win.destroy();app.exit(0)
}).catch(err=>{console.error(err);app.exit(1)})
