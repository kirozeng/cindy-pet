// Original Cindy source and compiled plugin run in separate documents. No shared cat code or CSS.
import { build } from 'esbuild'
import { readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { resolve } from 'node:path'

const root = import.meta.dirname
const read = file => readFileSync(resolve(root,file),'utf8')
for (const line of read('reference/SHA256SUMS').trim().split('\n')) {
  const [hash,file] = line.split('  ')
  if (createHash('sha256').update(read(file)).digest('hex') !== hash) throw Error('原件已变动 '+file)
}
const original = await build({
  stdin: { resolveDir: root, loader:'tsx', contents: [
    "import {createRoot} from 'react-dom/client'",
    "import {flushSync} from 'react-dom'",
    "import {WinterMascot} from './reference/xmas/WinterMascot'",
    "const root = createRoot(document.getElementById('app'))",
    'flushSync(()=>root.render(<WinterMascot busy={false}/>))',
  ].join('\n') },
  jsx:'automatic', bundle:true, minify:true, write:false,
  plugins:[{name:'desktop-shell',setup(ctx){
    ctx.onResolve({filter:/^(@\/|react-i18next|\.\/(watchWinterPerch|winterReducedMotion))/}, args => ({path:args.path,namespace:'shell'}))
    ctx.onLoad({filter:/.*/, namespace:'shell'},()=>({contents:[
      'export const useTranslation=()=>({t:s=>s}), isWindowHidden=()=>false, isSidebarWindow=()=>false',
      'export const useLimitedAppearanceMascot=()=>({}), useLimitedAppearancePreference=()=>({})',
      'export const DropdownMenu=()=>null, DropdownMenuContent=DropdownMenu, DropdownMenuFixedAnchor=DropdownMenu, DropdownMenuItem=DropdownMenu',
      'export const watchWinterPerch=()=>({dispose(){}}), winterReducedMotion=()=>matchMedia("(prefers-reduced-motion: reduce)")',
    ].join('\n')}))
  }}],
})
const css = read('reference/xmas/winter.css').replace(/^.*winter-brand-logo.*$/gm,'')
const upstream = '<!doctype html><meta charset="utf-8"><style>'+css+'</style><div id="app"></div><script>'+original.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')+'</script>'
const settings = {}
// Only mock the host connection here. smoke.mjs separately exercises the real SDK.
const mock = 'export class App {async connect(){} getHostContext(){return {theme:window.theme}} async callServerTool(){return {structuredContent:{state:{value:'+JSON.stringify(settings)+'}}}}}'
const plugin = read('dist/composer/pet.html').replace('@modelcontextprotocol/ext-apps','data:text/javascript;base64,'+Buffer.from(mock).toString('base64'))
const scenes = ['原尺寸','静坐 ×3','眨眼 · 4.34 s','摸耳 · 360 ms','扑羽毛 · 360 ms','熟睡']
function init(theme) {
  window.theme = theme
  document.documentElement.style.colorScheme = theme
  document.documentElement.classList.toggle('dark', theme==='dark')
  // Advance actual component timers synchronously, leaving unrelated random idle events out of the samples.
  const tasks = new Map()
  let id = 0
  Date.prototype.getHours = () => 15 // by day, the cat goes to bed earlier at night
  window.setTimeout = (fn,ms,...args) => { tasks.set(++id,{ms,fn:()=>fn(...args)}); return id }
  window.clearTimeout = key => tasks.delete(key)
  window.advance = ms => {
    const entry = Array.from(tasks).find(([,task])=>task.ms===ms)
    if (!entry) throw Error('缺少定时器 '+ms)
    tasks.delete(entry[0]); entry[1].fn()
  }
  window.setInterval = ()=>0
}
async function compare(upstream, plugin, scenes) {
  const theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  const frames = []
  for (const [row,html] of [upstream,plugin].entries()) {
    const title = document.createElement('strong')
    title.textContent = row ? 'Cindy Pet' : 'Cindy 原猫'
    document.body.append(title)
    for(const [i,scene] of scenes.entries()) {
      const f = document.createElement('iframe')
      f.title = title.textContent + ' · ' + scene
      const loaded = new Promise(done=>f.onload=done)
      // Keep the same 38 × 37 layout for pointer hit tests and gaze, then enlarge both SVG viewports.
      f.srcdoc = html.replace('<!doctype html>', '<!doctype html><script>('+init.toString()+')('+JSON.stringify(theme)+')</script>')
      document.body.append(f)
      frames.push(loaded.then(async()=>{
        const w = f.contentWindow, doc = f.contentDocument
        const el = doc.querySelector('.winter-mascot')
        if (!el || el.querySelector('svg').getAttribute('viewBox')!=='0 0 86 84') throw Error('缺少原猫 SVG')
        const send = event => w.dispatchEvent(new w.MessageEvent('message',{source:window,origin:location.origin,data:{type:'cindy:composer-pet',version:1,event}}))
        if(row) send({kind:'layout',width:88,height:84,overhang:24,left:0,maxLeft:300,reducedMotion:false})
        Object.assign(el.style,{left:'61px',bottom:'48px'})
        const box = el.getBoundingClientRect()
        if(box.width!==38 || box.height!==37) throw Error('原尺寸错误')
        for (const a of doc.getAnimations()) { a.pause(); a.currentTime=0 }
        if(i===3 || i===4) {
          const x=i===3?7:19, y=i===3?8:19
          if(row) send({kind:'tap',x:el.offsetLeft+x,y:el.offsetTop+y})
          else for(const type of ['pointerdown','pointerup']) el.dispatchEvent(new w.PointerEvent(type,{bubbles:true,isPrimary:true,pointerType:'mouse',clientX:box.left+x,clientY:box.top+y}))
          w.advance(320)
          if(el.dataset.greeting!==(i===3?'nuzzle':'playful')) throw Error('动作未触发 '+f.title)
        }
        if(i===5) {
          w.advance(4800); w.advance(7200); w.advance(860)
          if(!el.hasAttribute('data-napping')) throw Error('未入睡')
        }
        if(i!==0) Object.assign(el.style,{width:'114px',height:'111px',left:'23px'})
        for(const a of doc.getAnimations()) {
          a.pause(); a.currentTime=[0,0,4340,360,360,22000][i]
        }
        if(i===2 && w.getComputedStyle(el.querySelector('.winter-eye-rest')).visibility!=='visible') throw Error('未眨眼')
        if(i===5 && w.getComputedStyle(el.querySelector('.winter-eye-rest')).visibility!=='visible') throw Error('熟睡表情异常')
      }))
    }
  }
  await Promise.all(frames)
  await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))
  document.body.dataset.ready='yes'
}
const args = JSON.stringify([upstream,plugin,scenes]).replaceAll('<','\\u003c')
writeFileSync(resolve(root,'dist/cindy-pet-compare.html'), '<!doctype html><meta charset="utf-8"><title>Cindy Pet · 原猫对照</title><style>'
  +'html{color-scheme:light dark;background:light-dark(#fafbfd,#20232e);color:light-dark(#292936,#eef0fa)}body{margin:auto;width:1072px;font:14px system-ui;display:grid;grid-template-columns:112px repeat(6,160px);text-align:center;align-items:center}b{line-height:52px}iframe{border:0;width:160px;height:192px;display:block;background:linear-gradient(transparent 144px,light-dark(#dfe1ea,#353947) 144px,light-dark(#dfe1ea,#353947) 145px,transparent 145px)}strong{font-size:15px}</style><b></b>'
  +scenes.map(name=>'<b>'+name+'</b>').join('')+'<script>'+init.toString()+';('+compare.toString().replaceAll('</script>', '<\\/script>')+')(...'+args+').catch(e=>{console.error(e);document.body.dataset.ready="no";throw e})</script>')
