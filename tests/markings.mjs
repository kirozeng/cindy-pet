// Same instant, same coat. Changing the coat during a gesture must match a
// cat that started in it, including the clip, socks, muzzle and breath phase.
import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
const root=resolve(import.meta.dirname,'..'),out=resolve(root,'dist/markings')
await mkdir(out,{recursive:true})
const bundle=await build({stdin:{resolveDir:root,loader:'tsx',contents:
  `import {createRoot} from 'react-dom/client'
  import {flushSync} from 'react-dom'
  import {WinterCatArt} from './WinterCatArt'
  import {mascot} from './mascot'
  import {reactions} from './reactions'
  import {initial} from './profile'
  import './winter.css'
  window.mount=(node,pattern,dark)=>{
    const root=createRoot(node)
    const change=pattern=>flushSync(()=>root.render(<span className="winter-mascot"><WinterCatArt cat={{...initial,pattern}} dark={dark}/></span>))
    change(pattern)
    const el=node.firstChild,p=mascot(el),action=reactions(el)
    p.visible(true)
    return {el,p,action,change,dispose(){p.visible(false);action.cancel();root.unmount()}}
  }`},bundle:true,jsx:'automatic',write:false,outfile:'markings.js'})
const browser=await chromium.launch(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{channel:'chrome'})
try {
  const page=await browser.newPage({viewport:{width:824,height:520}}),errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.clock.install({time:new Date(2026,1,1,12)})
  await page.clock.pauseAt(new Date(2026,1,1,12,0,1))
  // Reproduce the original wardrobe issue. Freeze the cat between breaths.
  await page.goto(pathToFileURL(resolve(root,'dist/cindy-pet-preview.html')).href)
  const choose=name=>page.getByRole('button',{name,exact:true}).click()
  await choose('奶牛');await page.clock.runFor(12300)
  const portrait=page.locator('.portrait')
  assert.notEqual(await portrait.getAttribute('data-napping'),null)
  await portrait.evaluate(el=>{for(const a of el.getAnimations({subtree:true})){
    if(a instanceof CSSTransition)a.finish();else {a.pause();a.currentTime=2830}
  }})
  const clip=await page.locator('.landscape').boundingBox()
  for(const name of ['三花','奶牛','虎斑','纯色','三花']){
    await choose(name)
    const start=await page.screenshot({clip})
    await portrait.evaluate(el=>{for(const a of el.getAnimations({subtree:true}))if(a instanceof CSSTransition)a.finish()})
    assert(start.equals(await page.screenshot({clip})),name+' moved after selection')
  }
  await page.goto('about:blank')
  await page.setContent('<style>'+bundle.outputFiles.find(f=>f.path.endsWith('.css')).text+
    'body{margin:0;display:flex}article{width:240px;position:relative;height:250px}.winter-mascot{left:50px;top:36px;width:152px;height:148px}</style>')
  await page.addScriptTag({content:bundle.outputFiles.find(f=>f.path.endsWith('.js')).text})
  const result=await page.evaluate(()=>{
    const failures=new Set(), patterns=['solid','tabby','bib','calico']
    let checks=0
    for(const scene of ['stand','extend','sleep','shake','rouse','keyWake','left','right','back','groom']){
      const cats=patterns.map(pattern=>{
        const node=document.createElement('article');document.body.append(node)
        const cat=mount(node,pattern,false),{el,p,action}=cat
        el.getBoundingClientRect()
        if(['sleep','shake','rouse','keyWake'].includes(scene)){
          p.sleep(scene==='rouse'?100:5800)
          if(scene!=='sleep'){
            for(const a of el.getAnimations({subtree:true}))if(a instanceof CSSTransition)a.finish()
            if(scene==='keyWake')p.typing({x:4,y:43});else p.tap('pat')
          }
        }else if(scene==='left'||scene==='right')p.pose(scene==='left'?-1:1,0,0)
        else action.play(scene)
        const tracks=el.getAnimations({subtree:true});tracks.forEach(a=>a.pause())
        return {...cat,seek(t){for(const a of tracks)a.currentTime=t}}
      })
      function sample(el){
        const q=s=>el.querySelector(s), node=s=>q(s), style=s=>getComputedStyle(node(s)??el), spine=style('.spine').d
        const m=q('.winter-head').getScreenCTM().inverse()
        const x=selector=>m.multiply(q(selector).getScreenCTM()).e
        const face=x('.winter-head > [data-depth="1.6"]')
        const box=el.getBoundingClientRect()
        return {spine,face,box:[box.x,box.y,box.width,box.height],back:style('.back-print').transform,chest:style('.chest-print').transform,
          paw:style('.paw-left > g > path').d,tucked:style('.winter-tucked-paws').opacity}
      }
      const frames=scene==='sleep'?460:scene==='extend'?130:scene==='stand'?115:scene==='left'||scene==='right'?12:60
      for(let i=0;i<=frames;i++){
        const t=i*1000/60
        cats.forEach(c=>c.seek(t))
        const [live,...references]=cats,index=i%3,pattern=patterns[index+1]
        const before=sample(live.el)
        live.change(pattern)
        const actual=sample(live.el),expected=sample(references[index].el)
        for(const [key,value] of actual.box.entries())if(Math.abs(value-before.box[key])>.01)failures.add(scene+' '+pattern+' box')
        if(i%4===0)live.change('solid')
        checks++
      }
      cats.forEach(c=>c.dispose());document.body.replaceChildren()
    }
    return {checks,failures:[...failures]}
  })
  console.log(result);assert.deepEqual(result.failures,[]);assert.deepEqual(errors,[])
}finally{await browser.close()}
