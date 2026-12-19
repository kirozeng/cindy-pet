// Render real sleep, click and first-key reactions. Only the time spent waiting
// to fall asleep is skipped. All dimensions here are CSS px, at deviceScaleFactor 1.
import {build} from 'esbuild'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
const root=resolve(import.meta.dirname,'..'),out=resolve(root,'dist/ruffle')
await mkdir(resolve(out,'frames'),{recursive:true})
const files=(await build({stdin:{resolveDir:root,loader:'tsx',contents:
  "import {createRoot} from 'react-dom/client'; import {flushSync} from 'react-dom'; import {WinterCatArt} from './WinterCatArt'; import {mascot} from './mascot'; import {presets} from './profile'; import './winter.css';\n" +
  'window.mount=(node,index,dark)=>{flushSync(()=>createRoot(node).render(<span className="winter-mascot"><WinterCatArt cat={presets[index]} dark={dark}/></span>));const el=node.firstChild;const p=mascot(el);p.visible(true);return {p,el}}'} ,write:false,bundle:true,jsx:'automatic',outfile:'test.js'})).outputFiles
const browser=await chromium.launch(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{channel:'chrome'})
try{
  const page=await browser.newPage({viewport:{width:900,height:656}})
  const errors=[];page.on('pageerror',e=>errors.push(e.message))
  await page.clock.install({time:new Date(2026,11,16,13)})
  await page.clock.pauseAt(new Date(2026,11,16,13,0,1))
  await page.setContent('<style>'+files.find(x=>x.path.endsWith('.css')).text+
    'body{margin:0;font:16px system-ui;color:#45444c}main{display:grid;grid-template-columns:repeat(3,300px)}section{height:328px;display:grid;position:relative;justify-items:center;background:#f7f6f2}section.dark{color:#efede7;background:#26262c}b{font-weight:500;margin-top:15px;position:absolute;letter-spacing:.1em}article{position:absolute;width:88px;height:84px;overflow:hidden;top:210px;left:106px}article.big{top:0;left:18px;width:264px;height:252px}article .winter-mascot{left:25px;bottom:24px}article.big .winter-mascot{width:114px;height:111px;left:75px;bottom:72px}article:before{content:"";position:absolute;bottom:23px;width:100%;border-top:1px solid #85858461}article.big:before{bottom:71px;width:80%;left:10%}section small{position:absolute;bottom:18px;font-size:12px;opacity:.6}</style><main></main>')
  await page.addScriptTag({content:files.find(x=>x.path.endsWith('.js')).text})
  await page.evaluate(()=>{
    window.cats=[]
    for(const dark of [false,true])for(const i of [1,0,2]){
      const section=document.createElement('section');if(dark)section.classList.add('dark')
      document.querySelector('main').append(section)
      section.innerHTML='<b>'+['黑猫 · 银铃','橘猫 · 围巾','白猫 · 领结'][i]+'</b><small>上 3×　　 下 38 × 37</small>'
      for(const big of [true,false]){
        const art=document.createElement('article');section.append(art);if(big)art.className='big'
        cats.push({...window.mount(art,i,dark),big,art})
      }
    }
    window.start=(stage,dir)=>{
      for(const {el,p} of cats){
        p.sleep({shake:5600,rouse:3300,deep:5800,dream:6800,light:3150,dozing:100}[stage])
        for(const a of el.getAnimations({subtree:true}))if(a instanceof CSSTransition || (a instanceof CSSAnimation && a.animationName==='curl-to-sleep'))a.finish()
        if(['shake','rouse'].includes(stage))p.tap('tap',dir===1?27:10,15)
      }
    }
    window.freeze=()=>{for(const cat of cats){cat.tracks=cat.el.getAnimations({subtree:true});for(const a of cat.tracks)a.pause()}}
    window.seek=t=>{for(const c of cats)for(const a of c.tracks)a.currentTime=t}
  })
  const shot=name=>page.screenshot({path:resolve(out,name+'.png')})
  const report=[]
  for(const [stage,dir,duration] of [['shake',-1,2400],['shake',1,2400],['rouse',1,1230],['dozing',1,1050],['light',-1,1100],['deep',1,1210],['dream',-1,1270]]){
    const key=!['shake','rouse'].includes(stage)
    await page.evaluate(([stage,dir])=>start(stage,dir),[stage,dir]);await page.clock.runFor(321)
    if(key)await page.evaluate(dir=>cats.forEach(({p})=>p.typing({x:19+dir*20,y:40})),dir)
    await page.evaluate(()=>freeze())
    const result=await page.evaluate(({duration,key})=>{
      const sample=cats[1], head=sample.el.querySelector('.winter-head'), paths=[...sample.el.querySelectorAll('.loose-fur circle')]
      const base=sample.art.getBoundingClientRect(), amplitude=[],seen=new Set()
      let first=Infinity,last=0,peak=0
      for(let t=0;t<=duration+20;t+=1000/60){
        for(const a of sample.tracks)a.currentTime=t
        const m=new DOMMatrix(getComputedStyle(head).transform)
        if(Math.abs(Math.hypot(m.a,m.b)-1)>.001||Math.abs(Math.hypot(m.c,m.d)-1)>.001)throw Error('head ratio at '+t)
        amplitude.push(m.b)
        let visible=0
        for(const path of paths){
          if(+getComputedStyle(path).opacity<.05)continue
          first=Math.min(first,t);last=t;seen.add(path);visible++
          const rect=path.getBoundingClientRect()
          if(rect.width>1.6||rect.height>1.6)throw Error('oversized fleck')
          if(rect.x<base.x||rect.y<base.y||rect.right>base.right||rect.bottom>base.bottom)throw Error('outside frame '+t)
        }
        peak=Math.max(peak,visible)
      }
      return {reaction:sample.el.dataset.reaction,count:seen.size,peak,first:Math.round(first),last:Math.round(last),swing:Math.round((Math.max(...amplitude)-Math.min(...amplitude))*57.3)}
    },{duration,key})
    console.log(stage,dir,JSON.stringify(result));report.push({stage,dir,...result})
    assert.equal(result.count,key?2:stage==='shake'?3:1);assert(result.last<=duration);if(stage==='shake')assert(result.swing>=10&&result.swing<=14)
    const first=stage==='shake'&&dir===-1
    for(const t of first?[1000,1190,1320,1460,1600,1840,2070,2230]:[stage==='shake'?1500:stage==='rouse'?875:stage==='dream'?820:stage==='deep'?775:655]){
      await page.evaluate(t=>seek(t),t);await shot(stage+(dir>0?'R':'L')+'-'+t)
    }
    if(first&&process.argv.includes('--film')){
      for(let n=0;n<90;n++){
        await page.evaluate(t=>seek(t),Math.max(0,(n-6)*1000/30))
        await shot('frames/f'+String(n).padStart(3,'0'))
      }
    }
    if(key){
      for(let i=0;i<10;i++){
        await page.clock.runFor(100);await page.evaluate(()=>cats.forEach(({p})=>p.typing({x:41,y:50})))
      }
      assert(await page.evaluate(()=>cats.every(c=>c.el.dataset.reaction==='keyWake' && c.el.querySelector('.loose-fur circle').getAnimations().length===1)))
      await page.clock.runFor(duration-999)
      assert(await page.evaluate(()=>cats.every(c=>c.el.dataset.reaction==='keys')))
    }
    await page.evaluate(()=>{
      const clean=el=>[...el.querySelectorAll('.loose-fur circle')].every(n=>!n.getAnimations().length&&getComputedStyle(n).opacity==='0')
      cats.forEach(({el,p},i)=>{
        if(i%3===0){p.visible(false);p.visible(true)}else if(i%3===1)p.carry('lift');else {p.motion(true);p.motion(false)}
        if(!clean(el))throw Error('strand remained after interruption')
        p.reset(true)
      })
    })
  }
  assert.deepEqual(errors,[]);await writeFile(resolve(out,'timings.json'),JSON.stringify(report,null,2))
}finally{await browser.close()}
