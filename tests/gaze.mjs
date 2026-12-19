// Inspect the same expression and joint tracks used by the pet. This harness
// supplies the action and phase directly. gestures.mjs tests pointer triggers.
import { build } from 'esbuild'
import { chromium } from 'playwright-core'
import { resolve } from 'node:path'
import { mkdir, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
const root=resolve(import.meta.dirname,'..'), out=resolve(root,'dist/gaze')
await mkdir(out,{recursive:true})
const {outputFiles}=await build({stdin:{resolveDir:root,loader:'tsx',contents:
  "import {createRoot} from 'react-dom/client';import {flushSync} from 'react-dom';import {WinterCatArt} from './WinterCatArt';import {reactions,sleepFrame} from './reactions';import {presets} from './profile';import './winter.css';"+
  'window.mount=(n,c,dark)=>{flushSync(()=>createRoot(n).render(<span className="winter-mascot"><WinterCatArt dark={dark} cat={presets[c]}/></span>));const el=n.firstChild;return {el,action:reactions(el),sleepFrame}}'},
  bundle:true,write:false,jsx:'automatic',outfile:'gaze.js'})
const cases={still:0,stand:1080,extend:1150,rouse:370,shake:505,keyWake:330,nest:590,nod:1050,dream:380,groom:515,
  lean:610,peek:390,trust:650,flinch:830,cheek:510,back:230,tail:800,startle:260,return:440,search:360,pass:310,hesitate:440,
  spring:160,caught:460,miss:960,brake:390,lift:230,grip:310,brace:275,soft:540,firm:1110,keys:550,pause:600,begin:500,wait:720,done:530,lick:660,farewell:600,curious:680}
const browser=await chromium.launch(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{channel:'chrome'})
try{
 const errors=[]
 const page=await browser.newPage({viewport:{width:1080,height:1533}})
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='warning')errors.push(m.text())})
 const css=outputFiles.find(x=>x.path.endsWith('.css')).text
 for(const dark of [false,true]){
  await page.goto('about:blank');await page.emulateMedia({colorScheme:dark?'dark':'light'})
  await page.setContent('<style>'+css+'body{margin:0;display:grid;grid-template-columns:repeat(6,180px);font:14px system-ui;background:'+ (dark?'#222329;color:white':'#faf9f6;color:#51515a')+'}section{position:relative;height:219px;text-align:center}b{position:absolute;left:0;bottom:5px;width:100%}.winter-mascot{width:114px;height:111px;top:20px;left:33px}</style>')
  await page.addScriptTag({content:outputFiles.find(x=>x.path.endsWith('.js')).text})
  const report=await page.evaluate(({cases,dark})=>{
    const report={}
    for(const [i,[name,t]] of Object.entries(cases).entries()){
      const node=document.createElement('section');document.body.append(node)
      const {el,action,sleepFrame}=mount(node,dark?i%5:0,dark)
      const b=document.createElement('b');b.textContent=name;node.append(b)
      const tail=el.querySelector('.winter-perch-tail')
      let nap
      if(['rouse','shake','keyWake','dream'].includes(name)){
        el.dataset.napping=''
        for(const a of el.getAnimations({subtree:true}))if(a instanceof CSSTransition||a.animationName==='curl-to-sleep')a.finish()
        nap=sleepFrame(el,'deep');if(name!=='dream')delete el.dataset.napping
      }
      if(['grip','lift','brace'].includes(name)){
        el.dataset.carry='';el.style.setProperty('--hind-show','1');el.dataset[name==='lift'?'held':'falling']='';if(name==='grip')el.dataset.grip=''
      }
      if(name!=='still')action.play(name,1,nap)
      const tracks=el.getAnimations({subtree:true});for(const a of tracks)a.pause()
      const frozen=ms=>{for(const a of tracks)a.currentTime=a instanceof CSSTransition?3500:a instanceof CSSAnimation?(a.animationName==='curl-to-sleep'?1500:ms):ms}
      const eyes=Array.from(el.querySelectorAll('.winter-eye-open'))
      const read=n=>{
        const p=getComputedStyle(n.querySelector('.winter-pupil')), lids=n.querySelectorAll('.winter-lid')
        if(lids.length>1&&getComputedStyle(lids[0]).d!==getComputedStyle(lids[1]).d)throw Error(name+' mismatched lid and rim')
        const {height}=lids[0].getBBox(),style=getComputedStyle(n)
        return {rx:parseFloat(p.rx),ry:parseFloat(p.ry),height,open:style.opacity!=='0'&&style.visibility==='visible'}
      }
      frozen(t)
      report[name]={eyes:eyes.map(read),length:tail.getTotalLength(),thickness:parseFloat(getComputedStyle(tail).strokeWidth)}
      if(name==='groom'){
        const lengths=[]
        for(let time=0;time<1650;time+=1000/60){frozen(time);lengths.push(tail.getTotalLength())}
        report[name].minLength=Math.min(...lengths);frozen(t)
      }
      if(name!=='still'&&el.dataset.reaction!==name)throw Error(name+' not active')
    }
    return report
  },{cases,dark})
  const theme=dark?'dark':'light'
  await page.screenshot({path:resolve(out,theme+'.png')});await writeFile(resolve(out,theme+'.json'),JSON.stringify(report,null,2))
  assert(report.groom.minLength>45,'洗脸时尾巴收得太短')
  const eye=key=>report[key].eyes[0]
  for(const [key,r] of Object.entries(report)){
    assert(r.length>30 && r.thickness>=9 && r.thickness<11,key+' tail')
    for(const p of r.eyes)assert(p.rx>=1 && p.rx<4.1 && p.ry>2.8 && p.height>0 && p.height<17,key+' eye')
  }
  assert(eye('spring').rx<1.3 && eye('spring').height<12 && eye('startle').rx>3.5 && eye('startle').height>eye('still').height)
  assert(!eye('peek').open && report.peek.eyes[1].open && !eye('dream').open && !eye('trust').open)
  assert(eye('miss').rx<eye('still').rx && eye('pause').rx>eye('keys').rx)
  console.log(theme,Object.keys(report).length,'expressions checked')
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
