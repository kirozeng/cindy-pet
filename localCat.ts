import {mascot} from './mascot.ts'
import {winterCatCarry} from './winterCatCarry.ts'

// The local stage maps its CSS pixels back into the same 38 × 37 event space.
export function localCat(el:HTMLElement,stage:HTMLElement){
  const player=mascot(el)
  const media=matchMedia('(prefers-reduced-motion: reduce)')
  let lift=0, start=0, startLift=0, pressed=false, dragged=false
  const carry=winterCatCarry(el,{
    gesture:player.carry,look:player.pose,reduced:()=>media.matches,land:()=>0,
    position(_,y,falling){if(falling)lift=-y;el.style.marginBottom=lift*el.offsetHeight/37+'px'},
    onSettle(){lift=0;el.style.removeProperty('margin-bottom');player.rest()}
  })
  function cancel(){pressed=dragged=false;carry.stop();player.reset();player.rest()}
  const update=()=>{if(media.matches && carry.busy())cancel();player.motion(media.matches)}
  update();media.addEventListener('change',update)
  const abort=new AbortController(),opts={signal:abort.signal}
  function point(e:MouseEvent):[number,number]{
    const rect=el.getBoundingClientRect()
    return [(e.clientX-rect.left)*38/rect.width,(e.clientY-rect.top)*37/rect.height]
  }
  function grab(height:number){
    lift=height; carry.grab(0,-height,19,7-height)
  }
  stage.addEventListener('pointerdown',e=>{
    dragged=false
    const [x,y]=point(e)
    if(e.button||!e.isPrimary||x<4||x>36||y<1||y>37)return
    startLift=lift;start=e.clientY;pressed=true;stage.setPointerCapture(e.pointerId)
  },opts)
  stage.addEventListener('pointermove',e=>{
    if(pressed && (dragged || Math.abs(start-e.clientY)>7 && (startLift>0 || start>e.clientY))){
      const h=Math.min(Math.max(0,startLift+(start-e.clientY)*37/el.offsetHeight),Math.max(0,(stage.clientHeight*.70-el.offsetHeight)*37/el.offsetHeight))
      if(!dragged){dragged=true;grab(h)}
      lift=h;carry.point(19,7-h)
    }else if(!carry.busy()) player.move(...point(e))
  },opts)
  function release(roll?:number){pressed=false;if(carry.held())carry.release(0,-lift,roll)}
  stage.addEventListener('pointerup',()=>release(),opts)
  stage.addEventListener('pointercancel',cancel,opts)
  stage.addEventListener('lostpointercapture',()=>{if(pressed)cancel()},opts)
  window.addEventListener('blur',()=>{if(pressed)cancel()},opts)
  stage.addEventListener('pointerleave',()=>{if(!carry.busy())player.leave()},opts)
  stage.addEventListener('click',e=>{if(!dragged||!e.detail)e.detail?player.tap('tap',...point(e)):player.tap('pat')},opts)
  stage.addEventListener('dblclick',()=>{if(!dragged)player.tap('doubletap')},opts)
  return {player,carry,grab,release,visible(on:boolean){if(!on){pressed=dragged=false;carry.stop()}player.visible(on)},
    dispose(){abort.abort();media.removeEventListener('change',update);carry.stop();player.visible(false)}}
}
