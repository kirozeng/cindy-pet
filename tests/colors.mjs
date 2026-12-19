// Standalone SVG contact sheets. No SDK, desktop shell or network.
import { build } from 'esbuild'
import { chromium } from 'playwright-core'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'
const root = resolve(import.meta.dirname,'..')
const out = resolve(root,'dist')
const bundle = await build({stdin:{resolveDir:root,loader:'tsx',contents:`
import {createRoot} from 'react-dom/client'
import {flushSync} from 'react-dom'
import {WinterCatArt} from './WinterCatArt'
import {mascot} from './mascot'
import {winterCatCarry} from './winterCatCarry'
import {presets,initial} from './profile'
import './winter.css'
const cats = [...presets,...[
  ['#ffffff','#ffffff','solid'],['#fffbe5','#fff8ee','bib'],['#000000','#111111','solid'],
  ['#ff1964','#500031','tabby'],['#0cfaca','#fffef0','calico'],['#5106c5','#bcabff','bib']
].map(([fur,eyes,pattern])=>({...initial,fur,eyes,pattern}))]
const labels=['黑猫','橘猫','白猫','奶牛猫','三花猫','极白','浅奶','纯黑','莓红','薄荷','紫罗兰']
const poses=['静坐','左看','右看','眨眼','眯笑','抬爪','拎起','入睡']
const dark=matchMedia('(prefers-color-scheme: dark)').matches
const root=createRoot(document.getElementById('app'))
flushSync(()=>root.render(<><div/>{poses.map(p=><b key={p}>{p}</b>)}{cats.map((cat,i)=><section key={i}><b>{labels[i]}</b>{poses.map(p=><div key={p}><span className="winter-mascot" data-pose={p}><WinterCatArt cat={cat} dark={dark}/></span></div>)}</section>)}</>))
const raf=window.requestAnimationFrame
for(const el of document.querySelectorAll('.winter-mascot')){
  const p=el.dataset.pose, player=mascot(el)
  player.visible(true)
  if(p==='左看'||p==='右看')player.pose(p==='左看'?-1:1,p==='左看'?-1:1,0)
  if(p==='眯笑')player.tap('pat')
  if(p==='抬爪')player.tap('play')
  if(p==='入睡')el.dataset.napping=''
  if(p==='拎起'){
    let tick
    window.requestAnimationFrame=fn=>{tick=fn;return 1}
    const carry=winterCatCarry(el,{position(){},look:player.pose,reduced:()=>false})
    carry.grab(0,0,19,7.4)
    const now=performance.now()
    for(let i=1;i<=42;i++)tick(now+i*1000/60)
    window.requestAnimationFrame=raf
  }
  for(const a of el.getAnimations({subtree:true})){
    a.pause();a.currentTime=p==='眨眼'?4340:p==='入睡'?22000:p==='抬爪'?360:p==='眯笑'?460:800
  }
}
`},jsx:'automatic',bundle:true,write:false,outfile:'colors.js'})
const browser=await chromium.launch(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{channel:'chrome'})
try {
  const page=await browser.newPage()
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  for(const colorScheme of ['light','dark']) {
    await page.emulateMedia({colorScheme})
    await page.goto('about:blank')
    await page.setContent('<style>'+bundle.outputFiles.find(o=>o.path.endsWith('.css')).text+`
    html{color-scheme:light dark;background:light-dark(#f5f5f7,#202127);color:light-dark(#545464,#cccdd5)}body{margin:0;font:14px system-ui}
    #app{display:grid;grid-template-columns:80px repeat(8,1fr);text-align:center;align-items:center}section{display:contents}b{line-height:42px;font-weight:500}section div{position:relative;box-sizing:border-box;height:180px;border-top:1px solid #89899a20}
    .winter-mascot{left:50%;bottom:auto;top:8px;translate:-50% 0}body.large .winter-mascot{width:106px;height:103px}body:not(.large) section div{height:68px}
    </style><div id="app"></div>`)
    await page.addScriptTag({content:bundle.outputFiles.find(o=>o.path.endsWith('.js')).text})
    for(const [size,width] of [['large',1200],['small',720]]) {
      await page.evaluate(size=>document.body.className=size,size)
      await page.setViewportSize({width,height:size==='large'?2022:790})
      await page.screenshot({fullPage:true,path:resolve(out,'poses-'+size+'-'+colorScheme+'.png')})
    }
    assert.equal(await page.locator('.winter-cat-art').count(),88)
    assert(await page.locator('[data-pose="眯笑"] .winter-eye-smile:visible').count()>=22)
    // Measure the rendered apertures in their own axes, independent of the
    // opposite tilts, and check that the full gaze stays inside the eye.
    const eyes=await page.locator('[data-pose="静坐"] .winter-eye-open').evaluateAll(nodes=>nodes.map(n=>{
      const lid=n.querySelector('.winter-lid'), pupil=n.querySelector('.winter-pupil')
      const {width:w,height:h}=lid.getBBox()
      const tilt=new DOMMatrix(getComputedStyle(lid).transform)
      const width=w*Math.hypot(tilt.a,tilt.b)
      return [width/h,pupil.getBBox().width/width,pupil.getBBox().height/h]
    }))
    for(const [aspect,w,h] of eyes){
      assert(aspect>.83 && aspect<.97 && w>.27 && w<.30 && h>.40 && h<.43,'眼形或瞳孔偏离调整后的比例')
    }
    const proportions=await page.locator('[data-pose="静坐"] svg').evaluateAll(nodes=>nodes.every(svg=>{
      const inv=svg.getScreenCTM().inverse()
      const [a,b]=[...svg.querySelectorAll('.winter-pupil')].map(p=>inv.multiply(p.getScreenCTM()))
      const h=svg.querySelector('.winter-lid').getBBox().height*Math.hypot(a.c,a.d)
      return b.e-a.e>22 && b.e-a.e<24 && h>16.7 && h<18
    }))
    assert(proportions,'眼距应介于前两版之间，静坐时眼睛略微放大')
    const turns=await page.locator(':is([data-pose="左看"],[data-pose="右看"]) .winter-eye-open').evaluateAll(nodes=>nodes.every(n=>{
      const pupil=n.querySelector('.winter-pupil'),lid=n.querySelector('.winter-lid')
      const m=new DOMMatrix(getComputedStyle(lid).transform).inverse()
      const x=pupil.cx.baseVal.value, y=pupil.cy.baseVal.value
      const side=n.closest('[data-pose]').dataset.pose==='左看'?-1:1
      return x*side>0 && [-1,1].every(i=>[-1,1].every(j=>lid.isPointInFill(
        new DOMPoint(x+i*pupil.rx.baseVal.value,y+j*pupil.ry.baseVal.value).matrixTransform(m))))
    }))
    assert(turns,'侧看时瞳孔方向或裁切异常')
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
