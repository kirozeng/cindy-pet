import test from 'node:test'
import assert from 'node:assert/strict'
import {createPerch,parsePerch} from '../perch.ts'
const settle=()=>new Promise(r=>setImmediate(r))
function fixture(write=async()=>{}){
  const moves=[],writes=[]
  const p=createPerch(left=>moves.push(left),value=>{writes.push(value);return write(value)})
  const drop=left=>{p.press(0);p.drag();p.up();p.drop();p.land(left)}
  p.visible(true)
  return {p,moves,writes,drop}
}
test('initial layout never writes, late restore uses current width and host land wins',()=>{
  const {p,moves,writes,drop}=fixture()
  p.layout(28,100);p.layout(56,200);p.sync({ratio:.75,at:1});p.layout(150,200)
  assert.deepEqual(moves,[150]);assert.equal(writes.length,0)
  p.press(150);p.drag();p.sync({ratio:.6,at:2});p.layout(13,320);p.up();p.drop();p.layout(93,400)
  assert.deepEqual(moves,[150]);p.land(80);p.sync({ratio:.7,at:3});assert.deepEqual(moves,[150])
  assert.equal(writes[0].ratio,.2);p.layout(0,0);drop(0);p.layout(0,300)
  assert.deepEqual(moves,[150,60]);assert.equal(writes.length,1)
})
test('hidden, cancelled or unsolicited land cannot overwrite a valid saved ratio',()=>{
  const {p,writes,moves}=fixture()
  p.sync({ratio:.5,at:1});p.layout(0,0);p.layout(28,100);p.press(28);p.up()
  assert.deepEqual(moves,[50,50]);p.press(50);p.drag();p.cancel();p.land(3)
  p.press(50);p.drag();p.drop();p.visible(false);p.land(5);p.sync({ratio:0,at:2});p.visible(true)
  p.layout(0,200);assert.equal(moves.at(-1),100);assert.deepEqual(writes,[])
})
test('ordered saves coalesce rapid releases, invalid data ignored, failures retry on sync',async()=>{
  const delay=Promise.withResolvers()
  let n=0
  const {p,writes,drop}=fixture(async()=>{if(++n===1)await delay.promise;else if(n===2)throw Error('offline')})
  p.layout(0,100);drop(0);drop(50);drop(100);assert.equal(writes.length,1)
  delay.resolve();await settle();assert.deepEqual(writes.map(w=>w.ratio),[0,1]);assert(writes[1].at>writes[0].at)
  p.sync(writes[0]);await settle();assert.deepEqual(writes.map(w=>w.ratio),[0,1,1]);assert.deepEqual(writes[1],writes[2])
  for(const ratio of [NaN,-1,2,'0',null,Infinity])assert.equal(parsePerch({ratio,at:1}),null)
})
