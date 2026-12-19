// Real SVG and pointer controller. Pause the page clock to separate dwell from
// animation time and compare geometry in the same local coordinate system.
import {build} from 'esbuild'
import {chromium} from 'playwright-core'
import {resolve} from 'node:path'
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const root=resolve(import.meta.dirname,'..'), out=resolve(root,'dist/vertical')
await mkdir(out,{recursive:true})
const js=await build({stdin:{resolveDir:root,loader:'tsx',contents:
 "import {createRoot} from 'react-dom/client';import {flushSync} from 'react-dom';import {WinterCatArt} from './WinterCatArt';import {mascot} from './mascot';import {presets} from './profile';import './winter.css';"+
 'window.mount=(cell,c,dark)=>{flushSync(()=>createRoot(cell).render(<span className="winter-mascot"><WinterCatArt cat={presets[c]} dark={dark}/></span>));const el=cell.firstChild,player=mascot(el);player.visible(true);return {el,player}}'},bundle:true,jsx:'automatic',write:false,outfile:'probe.js'})
const browser=await chromium.launch(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{channel:'chrome'})
try{
 const page=await browser.newPage({viewport:{width:1080,height:942}}),errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.clock.install({time:new Date(2026,1,1,12)});await page.clock.pauseAt(new Date(2026,1,1,12,0,1))
 await page.setContent('<style>'+js.outputFiles.find(f=>f.path.endsWith('.css')).text+
 'body{margin:0;display:grid;grid-template-columns:repeat(6,1fr);background:#f9f8f5;color:#383842;font:16px system-ui;text-align:center}header{line-height:52px}section{position:relative;height:178px}section.dark{background:#282930}.winter-mascot{width:114px;height:111px;left:33px;top:19px}.small .winter-mascot{width:38px;height:37px;left:71px;top:64px}section:before{content:"";position:absolute;left:10px;right:10px;top:130px;border-top:1px solid #8883}.small:before{top:101px}</style>')
 await page.addScriptTag({content:js.outputFiles.find(f=>f.path.endsWith('.js')).text})
 await page.evaluate(()=>{
  const labels=['抬头','平视','低头','歪头探看','目送甩尾','低头舔爪']
  for(const label of labels){const h=document.createElement('header');h.textContent=label;document.body.append(h)}
  window.rows=[]
  for(const [coat,dark,small] of [[0,false,false],[4,true,false],[3,false,false],[1,true,true],[2,false,true]]){
    const row=[];rows.push(row)
    for(const [i,y] of [0,19,41,28,16,19].entries()){
      const cell=document.createElement('section');document.body.append(cell);cell.classList.toggle('dark',dark);cell.classList.toggle('small',small)
      const c=mount(cell,coat,dark),p=c.player;row.push(c);c.el.getBoundingClientRect()
      if(i===3){p.move(33,y);setTimeout(()=>p.move(34,y-1),450)}
      else if(i===4){p.move(32,y);setTimeout(()=>{p.move(55,y);p.leave()},60)}
      else if(i===5)p.idle('lick')
      else p.move(19,y)
    }
  }
  window.seek=(el,t)=>{
    for(const a of el.getAnimations({subtree:true})){
      a.pause();a.currentTime=a instanceof CSSTransition?400:a instanceof CSSAnimation?0:t
    }
  }
  window.read=el=>{
    const q=s=>el.querySelector(s),m=s=>q(s).getCTM(),head=m('.winter-head'),base=m('.winter-cat-perched'),nose=m('path[data-depth="5.8"]'),bib=m('.muzzle-print')
    const scale=base.a
    return {head:(head.f-base.f)/scale,scale:Math.hypot(head.a,head.b)/scale,eye:(nose.f-head.f)/scale,
      pupil:parseFloat(getComputedStyle(q('.winter-pupil')).cy),muzzle:Math.hypot(nose.e-bib.e,nose.f-bib.f)/scale,
      ear:(m('.ear-left').f-head.f)/scale,feet:m('.paw-right').f,action:el.dataset.reaction}
  }
 })
 await page.clock.runFor(720)
 const rows=await page.evaluate(()=>rows.map(row=>row.map(({el},i)=>{seek(el,i===5?660:650);return read(el)})))
 await page.screenshot({path:resolve(out,'gaze.png')})
 await writeFile(resolve(out,'measurements.json'),JSON.stringify(rows,null,2))
 for(const [up,mid,down,q,f,l] of rows){
   assert(up.head< -4 && down.head>4 && Math.abs(mid.head)<.001)
   assert(up.eye< -2 && down.eye>2 && up.pupil< -2 && down.pupil>2)
   assert.equal(q.action,'curious');assert.equal(f.action,'farewell');assert.equal(l.action,'lick')
   for(const r of [up,mid,down,q,f,l])assert(r.muzzle<.001 && Math.abs(r.scale-1)<.001)
   for(const r of [up,down])assert(Math.abs(r.ear)<.001 && Math.abs(r.feet-mid.feet)<.001)
 }
 const result=await page.evaluate(()=>{
   const cell=document.createElement('section');document.body.append(cell)
   const {el,player:p}=mount(cell,3,false);window.probe={el,p};el.getBoundingClientRect()
   const moves=[-3.9,-5,-3.5,-2,3.9,5,3.5,2,-1,1,0]
   const signs=moves.map(dy=>{p.move(19,37*.52+dy);return Math.sign(+el.style.getPropertyValue('--gaze-pitch'))})
   p.move(19,0);seek(el,0);read(el);p.move(19,41)
   const tracks=el.getAnimations({subtree:true}).filter(a=>a instanceof CSSTransition)
   const trace=[0,50,100,150,200,250].map(t=>{for(const a of tracks){a.pause();a.currentTime=t}return read(el)})
   return {signs,trace}
 })
 await writeFile(resolve(out,'transition.json'),JSON.stringify(result,null,2))
 assert.deepEqual(result.signs,[0,-1,-1,0,0,1,1,0,0,0,0])
 assert(result.trace[0].head< -4 && result.trace.at(-1).head>4)
 for(const [i,r] of result.trace.entries())assert(r.muzzle<.001 && (!i || r.head>result.trace[i-1].head))
 assert(result.trace[2].pupil>2 && result.trace[2].head<4)
 const run=fn=>page.evaluate(fn),wait=t=>page.clock.runFor(t)
 const check=async name=>assert.equal(await run(()=>probe.el.dataset.reaction),name)
 await run(()=>{probe.p.reset(true);probe.p.wake()});await wait(6150);await check('nod')
 await run(()=>probe.p.move(19,19));await wait(6150);await check('lick')
 await run(()=>{probe.p.move(32,28);probe.p.visible(false);probe.p.visible(true)});await wait(850);await check(undefined)
 await run(()=>{probe.p.move(32,28);probe.p.typing({x:17,y:40})});await wait(760);await check(undefined)
 await run(()=>{probe.p.reset();probe.p.move(32,28);probe.p.carry('lift');probe.el.dataset.carry='';probe.p.move(19,-2)})
 await wait(720);assert.equal(await run(()=>probe.el.style.getPropertyValue('--gaze-pitch')),'')
 await run(()=>{delete probe.el.dataset.carry;probe.p.sleep();probe.p.move(19,41)})
 assert(await run(()=>probe.el.hasAttribute('data-napping')&&!probe.el.style.getPropertyValue('--gaze-pitch')))
 await run(()=>{const p=probe.p;p.wake();p.motion(true);p.move(19,0);p.move(33,28);p.idle('lick')});await wait(900);await check(undefined)
 assert.equal(await run(()=>probe.el.style.getPropertyValue('--gaze-pitch')),'')
 assert.deepEqual(errors,[]);console.log('PASS gaze, jitter, transitions, markings, idle alternation, interruption, reduced motion')
}finally{await browser.close()}
