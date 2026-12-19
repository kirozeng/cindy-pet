import test from 'node:test'
import assert from 'node:assert/strict'
import {createPerch} from '../perch.ts'
import {winterCatCarry} from '../winterCatCarry.ts'
function setup(){
  const moves=[],writes=[]
  const p=createPerch(x=>moves.push(x),async value=>{writes.push(value)})
  const saved={ratio:.28,at:1}
  p.visible(true);p.layout(140,500);p.sync(saved)
  return {p,moves,writes,saved}
}
test('blur: cancel → forced land → poll and layout never request the old point',()=>{
  const {p,moves,writes,saved}=setup()
  p.press(140);p.drag();p.cancel();p.land(417);p.sync(saved);p.layout(417,500)
  assert.deepEqual(moves,[]);assert.deepEqual(writes,[])
  p.visible(false);p.visible(true);p.sync(saved);assert.deepEqual(moves,[])
  p.layout(0,300);assert.deepEqual(moves,[.28*300])
})
test('late land while dragging cannot terminate a second drag',()=>{
  const {p,moves,writes}=setup()
  p.press(140);p.drag();p.land(140);p.up();p.drop();p.land(432)
  assert.deepEqual(writes.map(w=>w.ratio),[432/500]);assert.deepEqual(moves,[])
})
test('up after drag suffices if the redundant drop never arrives',()=>{
  const {p,moves,writes}=setup()
  p.press(140);p.drag();p.up();p.land(500);p.land(140)
  assert.deepEqual(writes.map(w=>w.ratio),[1]);assert.deepEqual(moves,[])
})
test('late old confirmation during second flight, then duplicate after landing',()=>{
  const {p,moves,writes}=setup()
  p.press(140);p.drag();p.up();p.drop();p.expect(460);p.land(140);p.land(460);p.land(140)
  assert.deepEqual(writes.map(w=>w.ratio),[.92]);assert.deepEqual(moves,[])
})
test('same-frame reversal must not throw back towards the previous frame',()=>{
  let time=0,raf,id=0
  Object.defineProperty(globalThis,'performance',{value:{now:()=>time}})
  globalThis.requestAnimationFrame=f=>{raf=f;return ++id};globalThis.cancelAnimationFrame=()=>{raf=null}
  globalThis.window={setTimeout(){},clearTimeout(){}}
  const el={style:{setProperty(){},removeProperty(){}},toggleAttribute(){},removeAttribute(){}}
  const traces=[]
  for(const hz of [20,60,120])for(const roll of [0,1]){
    let target
    const xs=[]
    const c=winterCatCarry(el,{look(){},land:x=>target=Math.min(500,Math.max(0,x)),reduced:()=>false,
      position(x,y,f){if(f)xs.push(target+x)},onSettle(){}})
    c.grab(140,-220,159,-212.6);c.point(32,-212.6);raf(time+=1000/hz)
    c.point(419,-212.6);c.release(400,-220,roll)
    while(c.busy()&&xs.length<300)raf(time+=1000/hz)
    traces.push({hz,roll,target,min:Math.min(...xs),max:Math.max(...xs)})
  }
  console.table(traces)
  for(const row of traces)assert.equal(row.target,400)
})
test('one release, clamped host confirmation and a retry after a hidden write',async()=>{
  const first=Promise.withResolvers(),moves=[],writes=[]
  const p=createPerch(x=>moves.push(x),async value=>{writes.push(value);if(writes.length===1)await first.promise})
  p.visible(true);p.layout(90,500);p.press(90);p.drag()
  assert(p.up());assert(!p.drop());p.expect(430);p.layout(301,300)
  assert(!p.land(90));assert(p.land(299.8));assert(!p.land(300))
  p.press(299.8);p.drag();assert(p.drop());assert(!p.up());p.expect(64)
  p.sync({ratio:.28,at:10});assert(!p.land(299.8));assert(p.land(64))
  p.visible(false);p.land(299.8);first.resolve();await new Promise(r=>setImmediate(r))
  p.visible(true);p.sync(writes[0]);assert.deepEqual(moves,[])
  p.layout(0,600);assert.deepEqual(moves,[128]);assert.deepEqual(writes.map(w=>w.ratio),[299.8/300,64/300])
})
test('zero width, incomplete flight, hidden drag and stale echo do not write',()=>{
  const {p,moves,writes}=setup()
  p.press(140);p.drag();p.up();p.expect(420);p.layout(0,0);p.land(0);p.layout(0,500)
  p.press(140);p.drag();p.up();p.expect(370);p.visible(false);p.land(370)
  p.visible(true);p.layout(0,250);p.land(370)
  p.press(70);p.drag();p.visible(false);p.up();p.drop();p.visible(true);p.layout(0,250);p.land(220)
  assert.deepEqual(writes,[]);assert.deepEqual(moves,[140,70,70])
})
