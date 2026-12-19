// Use the live SVG, CSS and sleep/wake handlers. Only the clock is advanced.
import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import {resolve} from 'node:path'
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const root=resolve(import.meta.dirname,'..'),out=resolve(root,'dist/breath')
await mkdir(out,{recursive:true})
const {outputFiles}=await build({stdin:{resolveDir:root,loader:'tsx',contents:
  "import {createRoot} from 'react-dom/client';import {flushSync} from 'react-dom';import {WinterCatArt} from './WinterCatArt';import {mascot} from './mascot';import {presets} from './profile';import './winter.css';"+
  'window.mount=(n,i,dark)=>{const cat=presets[i]??{...presets[0],collar:"none"};flushSync(()=>createRoot(n).render(<span className="winter-mascot"><WinterCatArt cat={cat} dark={dark}/></span>));const el=n.firstChild,p=mascot(el);p.visible(true);return {el,p}}'},write:false,bundle:true,jsx:'automatic',outfile:'sleep.js'})
const browser=await chromium.launch(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{channel:'chrome'})
try{
  const page=await browser.newPage({viewport:{width:720,height:656}})
  await page.clock.install({time:new Date(2026,11,16,13)})
  await page.clock.pauseAt(new Date(2026,11,16,13,0,1))
  await page.setContent('<style>'+outputFiles.find(x=>x.path.endsWith('.css')).text+
    'body{margin:0;display:grid;grid-template-columns:repeat(3,1fr);font:14px system-ui}section{height:328px;background:#f9f7f3;color:#59554f;text-align:center;position:relative}.dark{color:#d4d4da;background:#26272f}article{position:absolute;inset:0}article:before{content:"";position:absolute;top:175px;width:78%;left:11%;border-top:1px solid #90909050}article .winter-mascot{bottom:152px;left:44px;width:152px;height:148px}article.small .winter-mascot{left:101px;bottom:28px;width:38px;height:37px}.small:before{top:299px;width:34%;left:33%}p{margin:18px 0 0}</style>')
  await page.addScriptTag({content:outputFiles.find(x=>x.path.endsWith('.js')).text})
  await page.evaluate(()=>{
    window.cats=[]
    for(const i of [0,1,5,2,4,3]){
      const s=document.createElement('section'),dark=cats.length>=6
      if(dark)s.className='dark';s.innerHTML='<p>'+['黑猫 · 银铃','橘猫 · 围巾','白猫 · 领结','奶牛猫','三花 · 银铃','黑猫 · 无项圈'][i]+'</p>';document.body.append(s)
      for(const scale of [4,1]){
        const a=document.createElement('article');s.append(a);if(scale===1)a.className='small'
        const {el,p}=mount(a,i,dark);el.getBoundingClientRect();p.sleep(5600)
        const animations=el.getAnimations({subtree:true})
        for(const t of animations){
          if(t instanceof CSSTransition || t.animationName==='curl-to-sleep')t.finish()
          else t.pause()
        }
        const breath=animations.filter(t=>t.animationName?.endsWith('-breathe'))
        if(!breath.length)throw Error('No active breath')
        cats.push({i,scale,el,p,breath})
      }
    }
    window.sample=ms=>cats.map(({i,scale,el,breath})=>{
      if(ms!=null)for(const a of breath)a.currentTime=ms+a.effect.getTiming().delay
      const q=s=>el.querySelector(s),back=q('.spine'),b=back.getBoundingClientRect()
      const fixed=[...el.querySelectorAll('.winter-head,.winter-tucked-paws,.bell,.bow-loops,.scarf-end,.winter-tail-sweep')].flatMap(e=>{
        const r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height]})
      if([...el.querySelectorAll('.spine')].some(e=>getComputedStyle(e).d!==getComputedStyle(back).d))throw Error('coat clip lag')
      return {i,scale,top:b.top,fixed:[b.x,b.right,b.bottom,...fixed]}
    })
  })
  const trace=await page.evaluate(()=>Array.from({length:289},(_,f)=>sample(f*1000/60)))
  const rows=trace[0].map(({i,scale,top,fixed},n)=>{
    const rise=trace.map(r=>(top-r[n].top)/scale),peak=Math.max(...rise)
    const drift=Math.max(...trace.flatMap(r=>r[n].fixed.map((v,j)=>Math.abs(v-fixed[j]))))
    return {i,scale,peak,drift,rise}
  })
  await writeFile(resolve(out,'trace.json'),JSON.stringify({hz:60,rows}))
  console.table(rows.map(({i,scale,peak,drift})=>({i,scale,peak,drift})))
  for(const [name,t] of [['rest',0],['inhale',1872],['exhale',3450]]){
    await page.evaluate(t=>sample(t),t);await page.screenshot({path:resolve(out,name+'.png')})
  }
  for(const {peak,drift,rise} of rows){
    assert(peak>.7&&peak<1.25&&drift<.01)
    assert(Math.abs(rise.at(-1))<.01&&Math.abs(rise[112]-peak)<.01)
    for(let f=1;f<rise.length;f++){
      const d=rise[f]-rise[f-1];assert(Math.abs(d)<.03&&(f<=112?d>=-.001:d<=.001))
    }
  }
  if(process.argv.includes('--film')){
    await mkdir(resolve(out,'frames'),{recursive:true})
    for(let f=0;f<120;f++){
      await page.evaluate(t=>sample(t),40*f)
      await page.screenshot({path:resolve(out,'frames',String(f).padStart(3,'0')+'.png')})
    }
  }
  const result=await page.evaluate(()=>{
    const peak=sample(1872)
    const {el,p}=cats[0];p.visible(false)
    const paused=getComputedStyle(el.querySelector('.spine')).animationPlayState
    p.visible(true);p.motion(true)
    const reduced=el.getAnimations({subtree:true}).some(a=>a.animationName?.endsWith('-breathe'))
    return {paused,reduced,wake:cats.slice(1).map(({el,p},i)=>{
      if(i%2)p.typing({x:80,y:20});else p.tap('pat',26,13)
      return {name:el.dataset.reaction,delta:Math.abs(el.querySelector('.spine').getBoundingClientRect().top-peak[i+1].top)}
    })}
  })
  console.log(result);assert.equal(result.paused,'paused');assert(!result.reduced)
  assert(result.wake.every(({name,delta},i)=>name===(i%2?'keyWake':'shake')&&delta<.01))
  await page.emulateMedia({reducedMotion:'reduce'})
  assert(await page.evaluate(()=>cats.every(({el,p})=>{p.sleep();return getComputedStyle(el.querySelector('.spine')).animationName==='none'})))
}finally{await browser.close()}
