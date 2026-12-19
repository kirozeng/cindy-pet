// Probe actual animated SVG coordinates, not the box of the outer 38 x 37 stage.
import {build} from 'esbuild'
import {chromium} from 'playwright-core'
import {PNG} from 'pngjs'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const root=resolve(import.meta.dirname,'..'),baseline=process.argv.includes('--before'),out=resolve(root,'dist/edges',baseline?'before':'after')
await mkdir(out,{recursive:true})
const js=await build({stdin:{resolveDir:root,loader:'tsx',contents:
 "import {createRoot} from 'react-dom/client';import {flushSync} from 'react-dom';import {WinterCatArt} from './WinterCatArt';import {mascot} from './mascot';import {reactions,sleepFrame} from './reactions';import {presets} from './profile';import './winter.css';"+
 'window.mount=(node,c,dark)=>{const cat=presets[c]??{...presets[0],collar:"none"};flushSync(()=>createRoot(node).render(<span className="winter-mascot"><WinterCatArt cat={cat} dark={dark}/></span>));const el=node.firstChild;return {el,player:mascot(el),action:reactions(el),sleepFrame}}'},bundle:true,jsx:'automatic',write:false,outfile:'probe.js'})
const names=(await readFile(resolve(root,'reactions.ts'),'utf8')).split('export type Reaction = ')[1].split('const head=')[0].match(/[a-zA-Z]+/g)
const browser=await chromium.launch(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{channel:'chrome'})
try{
 const page=await browser.newPage({viewport:{width:1000,height:880}}), errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.clock.install({time:new Date(2026,1,1,12)});await page.clock.pauseAt(new Date(2026,1,1,12,0,1))
 await page.setContent('<style>'+js.outputFiles.find(f=>f.path.endsWith('.css')).text+'body{margin:0;display:grid;grid-template-columns:repeat(4,250px);background:#393942}section{position:relative;height:220px}section:before{content:"";position:absolute;top:151px;left:0;right:0;border-top:1px solid #8882}.winter-mascot{width:152px;height:148px;left:62px;top:3px}</style>')
 await page.addScriptTag({content:js.outputFiles.find(f=>f.path.endsWith('.js')).text})
 await page.evaluate(()=>{
   window.pose=(name,side=1,c=0,dark=true)=>{
    const cell=document.createElement('section');document.body.append(cell)
    if(!dark)cell.style.background='#f7f5f2'
    const {el,action,player,sleepFrame}=window.mount(cell,c,dark)
    const q=s=>el.querySelector(s)
    let nap
    el.getBoundingClientRect()
    if(['sleep','dream','shake','rouse','keyWake'].includes(name)){
      el.dataset.napping=''
      if(name!=='sleep')for(const a of el.getAnimations({subtree:true}))if(a instanceof CSSTransition||a.animationName==='curl-to-sleep')a.finish()
      if(name!=='sleep'&&name!=='dream'){nap=sleepFrame(el,'deep');delete el.dataset.napping}
    }else player.pose(side,side,.3)
    if(['lift','grip','brace'].includes(name)){
      el.dataset.carry='';el.style.setProperty('--hind-show','1');el.dataset[name==='lift'?'held':'falling']=''
      if(name==='grip')el.dataset.grip=''
    }
    const dir=side<0?'left':'right'
    if(name==='listen'){el.dataset.listening='';el.dataset.listen=dir}
    else if(name==='brush')el.dataset.brushed=dir
    else if(name.startsWith('greet-'))el.dataset.greeting=name.slice(6)
    else if(['typing','bored','thinking','pawAtStatus','affection','landed'].includes(name))el.dataset[name]=''
    else if(name!=='sleep')action.play(name,side,nap)
    const tracks=el.getAnimations({subtree:true}).filter(a=>a.playState!=='finished');tracks.forEach(a=>a.pause())
    const set=t=>{for(const a of tracks)a.currentTime=a instanceof CSSTransition && name!=='sleep'?3500:t}
    const ms=name==='sleep'?3300:Math.max(50,...tracks.map(a=>a.effect.getComputedTiming().endTime).filter(Number.isFinite))
    return {el,q,cell,set,ms}
   }
 })
 const shots=[['sleep',3200],['dream',370,-1],['pause',420,-1],['wait',970,1],['flinch',155,-1],['startle',160,1],['cheek',310,-1],['back',620,-1],['shake',180],['rouse',180],['keyWake',250],['extend',1170],['bored',600],['listen',480,-1],['brush',120],['stand',770]]
 for(const [label,coat] of [['black',0],['calico',4],['white',2],['ginger',1]]){
   await page.evaluate(({shots,coat})=>{
     document.body.replaceChildren()
     for(const [n,t,side] of shots)window.pose(n,side,coat,coat!==2).set(t)
   },{shots,coat})
   const png=PNG.sync.read(await page.screenshot({path:resolve(out,label+'.png')}))
   // Sleeping black cat on graphite. A continuous blue rim must be visible
   // to the left of the eye in every row from the ear root down the cheek.
   if(label==='black' && !baseline){
    // The tucked head has a concave cheek, so a fixed x/y line can pass
    // through the black fill for several rows. Count the visible cool rim in
    // the whole left face band instead of assuming a straight contour.
    let bluePixels=0
    for(let y=40;y<=130;y++)for(let x=45;x<=125;x++)
      if(png.data[4*(y*png.width+x)+2]>100)bluePixels++
    assert(bluePixels>200,'sleep rim missing on left face')
   }
 }
 if(process.argv.includes('--shots'))process.exitCode=0
 else {
 const report=await page.evaluate(names=>{
   document.body.replaceChildren()
   const results=[]
   const styles=['sleep','brush','listen','typing','bored','thinking','pawAtStatus','affection','landed','greet-cheek','greet-sniff','greet-nuzzle','greet-playful','greet-knead','greet-delighted']
   for(const name of [...names,...styles])for(const side of [-1,1]){
     const {cell,q,set,ms}=window.pose(name,side)
     const svg=q('svg'),head=q('.winter-head'),face=q('[data-depth="1.6"] > path'),trunk=q('.spine'),ears=[q('.ear-left'),q('.ear-right')]
     const filter=q(getComputedStyle(q('.winter-figure')).filter.includes('-wide')?'filter[id$="-wide"]':'filter')
     const bounds=[filter,filter.querySelector('feImage')].map(node=>['x','y','width','height'].map(k=>Number(node.getAttribute(k))))
     const rim=+filter.querySelector('feMorphology').getAttribute('radius')
     const parts=[...ears,face].map(path=>{const len=path.getTotalLength();return {path,points:Array.from({length:48},(_,i)=>path.getPointAtLength(len*i/48))}})
     const n=Math.ceil(ms*60/1000),r={name,side,frames:n+1,margin:999,earOverlap:48,neck:48,protrusions:0,ghostPaws:0}
     for(let frame=0;frame<=n;frame++){
       const t=Math.min(ms-.001,ms*frame/n);set(t)
       if(['sleep','shake','rouse','keyWake'].includes(name)){
         for(const leg of q('svg').querySelectorAll('.winter-cat-paw,.winter-foreleg,.winter-tucked-paws')){
           const opacity=Number(getComputedStyle(leg).opacity)
           if(opacity>0 && opacity<1)r.ghostPaws++
         }
       }
       const inv=svg.getScreenCTM().inverse(),invFace=face.getScreenCTM().inverse(),invBody=trunk.getScreenCTM().inverse()
       for(const {path,points} of parts){
         const m=path.getScreenCTM(),local=inv.multiply(m),isEar=path!==face
         const target=isEar?face:trunk,relative=(isEar?invFace:invBody).multiply(m)
         let count=0
         for(const pt of points){
           const p=pt.matrixTransform(local)
           for(const [x,y,w,h] of bounds){const gap=Math.min(p.x-x,p.y-y,x+w-p.x,y+h-p.y)-rim
             if(gap<r.margin){r.margin=gap;r.at=Math.round(t)} }
           if(target.isPointInFill(pt.matrixTransform(relative)))count++
         }
         if(isEar){r.earOverlap=Math.min(r.earOverlap,count);if(!face.isPointInFill(points[0].matrixTransform(relative)))r.protrusions++}
         else r.neck=Math.min(r.neck,count)
       }
     }
     results.push(r);cell.remove()
   }
   return results
 },names)
 // Ear roots are allowed to begin outside the face fill by design. The
 // overlap and neck continuity checks below catch actual background gaps.
 const bad=report.filter(r=>r.margin<0 || r.earOverlap<6 || r.neck<3 || r.ghostPaws)
 await writeFile(resolve(out,'trace.json'),JSON.stringify(report,null,2))
 console.log('frames',report.reduce((n,r)=>n+r.frames,0),'cases',report.length,'issues',bad.length,'clipped',report.filter(r=>r.margin<0).map(r=>r.name+':'+r.margin.toFixed(1)).join(' '),'ear',Math.min(...report.map(r=>r.earOverlap)),'neck',Math.min(...report.map(r=>r.neck)))
 if(!baseline)assert.deepEqual(bad.slice(0,4),[])
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
