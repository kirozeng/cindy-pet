import {useEffect,useRef,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {WinterCatArt} from './WinterCatArt.tsx'
import {presets,initial} from './profile.ts'
import {localCat} from './localCat.ts'
import {useDark} from './useDark.ts'
import { playgroundFor, resolveLocale, type LocaleCode } from './locale.ts'
import './winter.css'
import './playground.css'

const cats=[{...initial,fur:'#101014',collar:'none' as const},...presets]
const locale: LocaleCode = resolveLocale(new URLSearchParams(location.search).get('locale') ?? (location.hash.length>1 ? location.hash.slice(1) : 'zh-CN'))
const copy=playgroundFor(locale)
document.documentElement.lang=locale
document.title=copy.title
const durations:Record<number,number>={0:1970,1:3170,2:1890,3:2150,7:1620,12:1410,14:1660,15:2050,26:1840,27:1195,28:1655}
function Playground(){
  const [coat,setCoat]=useState(1),[choice,set]=useState(-1),[small,resize]=useState(false),[frame,setFrame]=useState(0),[playing,setPlaying]=useState(false)
  const ref=useRef<HTMLSpanElement>(null), cat=useRef<ReturnType<typeof localCat>|null>(null)
  const queue=useRef<number[]>([])
  const clear=()=>{queue.current.forEach(window.clearTimeout);queue.current=[]}
  const duration=durations[choice]??0
  const applyFrame=(ms:number)=>{
    if(!ref.current)return
    for(const animation of ref.current.getAnimations({subtree:true})){
      animation.pause()
      animation.currentTime=Math.max(0,Math.min(ms,Number(animation.effect?.getTiming().duration)||ms))
    }
  }
  useEffect(()=>{
    if(!playing||!duration)return
    let raf=0,last=performance.now()
    const tick=(now:number)=>{
      const next=Math.min(duration,frame+(now-last)*.42)
      last=now;setFrame(next);applyFrame(next)
      if(next<duration)raf=requestAnimationFrame(tick);else setPlaying(false)
    }
    raf=requestAnimationFrame(tick)
    return()=>cancelAnimationFrame(raf)
  },[playing,duration])
  useEffect(()=>{
    const local=localCat(ref.current!,ref.current!.parentElement!)
    cat.current=local
    function visibility(){clear();local.visible(!document.hidden)}
    visibility();document.addEventListener('visibilitychange',visibility)
    return ()=>{clear();local.dispose();document.removeEventListener('visibilitychange',visibility)}
  },[])
  function run(i:number){
    clear();set(i);setFrame(0);setPlaying(false)
    const c=cat.current!,p=c.player
    c.carry.stop();p.status(null,false);p.activity('idle');p.wake();p.reset(true)
    const at=(ms:number,fn:()=>void)=>queue.current.push(window.setTimeout(fn,ms))
    const point=(ms:number,x:number,y:number)=>at(ms,()=>p.move(x,y))
    const finishNap=()=>{
      for(const a of ref.current!.getAnimations({subtree:true}))if(a instanceof CSSTransition || (a instanceof CSSAnimation && a.animationName==='curl-to-sleep'))a.finish()
    }
    switch(i){
      case 0:case 1:case 19:
        p.sleep(i===1?5600:0)
        if(i!==19){
          // Start the demonstration already asleep, without speeding up the reaction.
          finishNap()
          at(1110,()=>p.tap('pat',8,9))
        }
        break
      case 2:p.move(35,-10);break
      case 3:p.move(5,39);break
      case 4:p.tap('tap',10,34);break
      case 5:case 14:case 15:c.grab(i===15?22:i===5?12:4);at(i===5?2750:1350,()=>c.release(1));break
      case 20:c.grab(22);at(780,()=>c.release(0));break
      case 21:case 22:case 23:case 24:
        p.sleep([0,3100,5600,6700][i-21])
        if(i!==21)finishNap()
        for(let k=0;k<(i===23?19:1);k++)at(820+95*k,()=>p.typing({x:5+2*k,y:43}))
        break
      case 6:case 7:p.move(7,15);point(170,13,15);if(i===7)point(780,24,15);break
      case 8:for(const t of [0,550,1100])at(t,()=>p.tap('tap',9,21));break
      case 9:p.tap('tap',31,28);break
      case 10:p.tap('tap',32,43);break
      case 11:case 12:case 13:p.move(4,3);point(120,30,3);point(240,21,3);if(i!==11)point(i===12?535:370,-12,3);break
      case 16:p.move(30,15);at(210,()=>p.leave());point(850,30,17);break
      case 17:for(let k=0;k<12;k++)at(100*k,()=>p.typing({x:4+k*3,y:44}));break
      case 25:p.move(19,0);point(780,19,19);point(1320,19,40);point(2200,19,19);break
      case 26:p.idle('lick');break
      case 27:p.move(32,16);point(65,57,16);at(100,()=>p.leave());break
      case 28:p.move(33,28);break
      case 18:p.activity('running');at(1100,()=>p.status({x:55,y:-9},false));at(2750,()=>{p.status(null,false);p.activity('idle')});break
    }
  }
  return <main lang={locale}>
    <header><h1>{copy.title}</h1><button onClick={()=>run(-1)}>{copy.reset}</button></header>
    <div className="book">
    <section><div className={'stage'+(small?' small':'')} onPointerDown={()=>{if(!cat.current?.carry.held())clear()}}>
      <span ref={ref} className="winter-mascot"><WinterCatArt cat={cats[coat]} dark={useDark()}/></span>
    </div>
    <div className="tools"><select aria-label={copy.title} value={coat} onChange={e=>setCoat(+e.target.value)}>{copy.coats.map((c,i)=><option key={c} value={i}>{c}</option>)}</select>
    <button aria-pressed={small} onClick={()=>resize(!small)}>{small?copy.zoom:copy.original}</button></div></section>
    <section><p aria-live="polite">{choice===-1?copy.intro:copy.scenes[choice][1]}</p>
    {duration>0&&<div className="frame-controls" data-demo-controls>
      <div className="frame-row"><b>{copy.frame}</b><output>{Math.round(frame)} {copy.ms}</output></div>
      <input aria-label={copy.frame} type="range" min="0" max={duration} step="10" value={frame} onChange={e=>{setPlaying(false);const ms=Number(e.target.value);setFrame(ms);applyFrame(ms)}}/>
      <div className="frame-buttons"><button onClick={()=>{setPlaying(false);const ms=Math.max(0,frame-80);setFrame(ms);applyFrame(ms)}}>{copy.previous}</button><button onClick={()=>setPlaying(!playing)}>{playing?copy.pause:copy.slow}</button><button onClick={()=>{setPlaying(false);const ms=Math.min(duration,frame+80);setFrame(ms);applyFrame(ms)}}>{copy.next}</button><button onClick={()=>{setFrame(0);applyFrame(0)}}>{copy.start}</button></div>
    </div>}
    <nav>{copy.scenes.map(([label],i)=><button key={label} data-scene={i} aria-pressed={choice===i} onClick={()=>run(i)}>{label}</button>)}</nav></section>
    </div><footer>{copy.footer}</footer>
  </main>
}
createRoot(document.getElementById('app')!).render(<Playground/>)
