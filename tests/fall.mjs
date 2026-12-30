// Deterministic high/low throws and interruption tests. No browser or client required.
import {winterCatCarry} from '../winterCatCarry.ts'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
const out=resolve(import.meta.dirname,'../dist/physics');mkdirSync(out,{recursive:true})
let id=0,time=0,raf=new Map(), timers=new Map(), rows=[]
Object.defineProperty(globalThis,'performance',{value:{now:()=>time}})
globalThis.requestAnimationFrame=f=>{raf.set(++id,f);return id}
globalThis.cancelAnimationFrame=i=>raf.delete(i)
globalThis.window={setTimeout(f,d){timers.set(++id,{f,end:time+d});return id},clearTimeout:i=>timers.delete(i)}
function step(dt){
  time+=dt
  for(const [i,{end,f}] of timers)if(time>=end){timers.delete(i);f()}
  const work=[...raf.values()];raf.clear();for(const f of work)f(time)
}
const flags=new Set(),el={style:{setProperty(){},removeProperty(){}},toggleAttribute:k=>flags.add(k),removeAttribute:k=>flags.delete(k)}
let left,top,target,landed,settles=0,phase='',reduced=false,swims=false
const carry=winterCatCarry(el,{
  look(){},gesture:p=>{phase=p;if(p==='soft'||p==='firm')landed++},land:x=>target=Math.max(0,Math.min(500,x)),
  inBounds:x=>x>=-100&&x<=600,reduced:()=>reduced,swims:()=>swims,climbs:()=>!swims,deferredPosition:false,position(x,y,f){left=x+(f?target:0);top=y},onSettle(){settles++;top=0}
})
let max=0,count=0
for(const fps of [60,20,120]) for(const h of [-40,0,3,8,22,70,340,1200]) for(const speed of [-1000,0,980]) for(const roll of [.1,.92]){
  const dt=1000/fps, x=140
  carry.grab(x,-h-speed*.1,x+19,7.4-h-speed*.1)
  for(let k=0;k<12;k++){carry.point(x+19,7.4-h-speed*.1*(11-k)/11);step(dt);assert.equal(phase,'lift');assert(!flags.has('data-grip'))}
  settles=landed=0;const start=time,trace=[]
  carry.release(x,-h,roll);assert(Math.abs(top+h)<.001);assert(!flags.has('data-grip'))
  while(carry.busy() && time-start<1800){
    step(dt);trace.push([+(time-start).toFixed(2),+left.toFixed(2),+(-top).toFixed(3),phase,landed,settles]);assert(Number.isFinite(top))
  }
  assert.equal(settles,1);assert.equal(landed,1);assert.equal(top,0)
  assert.equal(trace.some(r=>r[3]==='grip'),roll<.33 && h>=8)
  if(h>0){
    const contact=trace.findIndex(r=>r[4]);assert(contact>0);assert.equal(trace[contact][2],0)
    assert(trace.slice(contact+1).some(r=>r[2]>0))
    for(let i=1;i<contact;i++)assert(trace[i][2]>0 && trace[i][2]<=trace[i-1][2])
    const catchIndex=trace.findIndex(r=>r[3]==='grip')
    if(catchIndex>=0){
      // After the initial load, keep one continuous speed through paw changes
      // and the release of both claws. Exclude only the partial contact frame.
      const glide=trace.slice(catchIndex,contact).filter(r=>r[0]>=trace[catchIndex][0]+170)
      const speeds=glide.slice(1).map((r,i)=>(glide[i][2]-r[2])/(r[0]-glide[i][0]))
      const ratio=Math.max(...speeds)/Math.min(...speeds)
      assert(glide.some(r=>r[3]==='brace'))
      assert(Math.min(...speeds)>0 && ratio<1.1,'uneven descent '+JSON.stringify({fps,h,speed,ratio}))
      assert(glide.at(-1)[2]<=Math.max(...speeds)*dt+.01,'jump on contact')
    }
  }
  max=Math.max(max,time-start);count++
  if(fps===60)rows.push({h,speed,roll,trace})
}
for(const how of ['stop','regrab','land','stall','reduce','edge']){
  const x=how==='edge'?-125:210
  carry.grab(x,-90,x+19,-82.6);step(17);carry.landed();assert(carry.held());carry.release(x,-90,0);step(150)
  assert.equal(flags.has('data-grip'),how!=='edge')
  if(how==='stop')carry.stop()
  if(how==='land')carry.landed()
  if(how==='regrab'){
    const old=[...raf.values()];carry.grab(left,top,left+19,top+7);old[0](time+800);assert(carry.held());assert(!flags.has('data-grip'));carry.release(left,top,1)
  }
  if(how==='reduce')reduced=true
  if(how==='stall')step(1180)
  for(let k=0;k<90;k++)step(16)
  reduced=false;assert(!carry.busy());assert.equal(raf.size,0);assert.equal(flags.size,0)
}
// A fish swims down: slower than a fall, never up again, slow at the end, and there before Cindy forces land.
swims=true
let longest=0
for(const fps of [60,20,120]) for(const h of [-40,0,3,8,22,70,110,340,1200]) for(const speed of [-1000,0,980]){
  const dt=1000/fps,x=140,trace=[]
  carry.grab(x,-h-speed*.1,x+19,7.4-h-speed*.1)
  for(let k=0;k<12;k++){carry.point(x+19,7.4-h-speed*.1*(11-k)/11);step(dt)}
  settles=landed=0;const start=time
  carry.release(x,-h,.1)
  while(carry.busy() && time-start<1800){step(dt);trace.push([time-start,-top]);assert(!flags.has('data-landed')&&!flags.has('data-grip'))}
  assert.equal(settles,1);assert.equal(landed,1);assert.equal(top,0);assert(!carry.busy())
  if(h>0)for(let i=1;i<trace.length;i++)assert(trace[i][1]>=0 && trace[i][1]<=trace[i-1][1])
  const took=trace.at(-1)[0],fall=1000*Math.sqrt(2*Math.max(h,0)/2600)
  assert(took<=1600);if(h>=22 && h<=340)assert(took>1.8*fall,`${h} px in ${took} ms`)
  if(h>=70 && fps===60){const speeds=trace.slice(1).map((r,i)=>trace[i][1]-r[1]);assert(speeds.at(-3)<.35*Math.max(...speeds))}
  longest=Math.max(longest,took)
}
for(const how of ['stop','land','regrab']){
  carry.grab(210,-90,229,-82.6);step(17);carry.release(210,-90);step(150)
  if(how==='stop')carry.stop()
  if(how==='land'){carry.landed();assert(!flags.has('data-landed'))}
  if(how==='regrab'){carry.grab(left,top,left+19,top+7);assert(carry.held());carry.release(left,top)}
  for(let k=0;k<110;k++)step(16)
  assert(!carry.busy());assert.equal(raf.size,0);assert.equal(flags.size,0)
}
writeFileSync(resolve(out,'fall.json'),JSON.stringify({columns:['ms','left','lift','phase','contacts','settles'],rows}))
console.log(count,'drops at 20, 60, 120 Hz, max settle',Math.round(max),'ms. Cancel, regrab, forced land, stall, reduce, edge passed. A fish swims down in up to',Math.round(longest),'ms')
