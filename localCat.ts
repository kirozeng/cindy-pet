import {mascot} from './cat3d/mascot.ts'
import {winterCatCarry} from './cat3d/winterCatCarry.ts'

// The local stage maps its CSS pixels back into the same 38 × 37 event space.
export function localCat(el:HTMLElement,stage:HTMLElement,turn?:(by?:number)=>void){
  const player=mascot(el)
  const media=matchMedia('(prefers-reduced-motion: reduce)')
  let lift=0, start=0, from=0, startLift=0, pressed=false, dragged=false, turning=false, aimed=false
  const carry=winterCatCarry(el,{
    gesture:player.carry,look:player.pose,reduced:()=>media.matches,land:()=>0,
    position(_,y,falling){if(falling)lift=-y;el.style.marginBottom=lift*el.offsetHeight/37+'px'},
    onSettle(){lift=0;el.style.removeProperty('margin-bottom');player.rest()}
  })
  function cancel(){if(turning)turn!();pressed=dragged=aimed=turning=false;carry.stop();player.reset();player.rest()}
  const update=()=>{if(media.matches && carry.busy())cancel();player.motion(media.matches)}
  update();media.addEventListener('change',update)
  const abort=new AbortController(),opts={signal:abort.signal}
  function point(e:MouseEvent):[number,number]{
    const rect=el.getBoundingClientRect()
    return [(e.clientX-rect.left)*38/rect.width,(e.clientY-rect.top)*37/rect.height]
  }
  // On the turntable it may go up to the top of the stage.
  const room=()=>turn?el.offsetTop*37/el.offsetHeight+lift:(stage.clientHeight*.70-el.offsetHeight)*37/el.offsetHeight
  function grab(height:number){
    lift=height; carry.grab(0,-height,19,7-height)
  }
  stage.addEventListener('pointerdown',e=>{
    dragged=false
    const [x,y]=point(e)
    if(e.button||!e.isPrimary)return
    from=e.clientX;start=e.clientY
    if(x<4||x>36||y<1||y>37){if(!turn)return}else{startLift=lift;pressed=true;player.press({x,y})}
    aimed=true;stage.setPointerCapture(e.pointerId)
  },opts)
  stage.addEventListener('pointermove',e=>{
    if(pressed && Math.hypot(e.clientX-from,e.clientY-start)>5)player.press(null)
    if(turn && aimed && !carry.busy() && (turning || Math.abs(e.clientX-from)>5 && Math.abs(e.clientX-from)>Math.abs(e.clientY-start))){
      if(turning)turn((e.clientX-from)*.55/el.offsetWidth*Math.PI)
      from=e.clientX;turning=dragged=true;return
    }
    if(pressed && (dragged || Math.abs(start-e.clientY)>7 && (startLift>0 || start>e.clientY))){
      const h=Math.min(Math.max(0,startLift+(start-e.clientY)*37/el.offsetHeight),Math.max(0,room()))
      if(!dragged){dragged=true;grab(h)}
      lift=h;carry.point(19,7-h)
    }else if(!carry.busy()) player.move(...point(e))
  },opts)
  function release(roll?:number){if(turning)turn!();if(pressed)player.press(null);pressed=aimed=turning=false;if(carry.held())carry.release(0,-lift,roll)}
  stage.addEventListener('pointerup',()=>release(),opts)
  stage.addEventListener('pointercancel',cancel,opts)
  stage.addEventListener('lostpointercapture',()=>{if(aimed)cancel()},opts)
  window.addEventListener('blur',()=>{if(aimed)cancel()},opts)
  stage.addEventListener('pointerleave',()=>{if(!carry.busy())player.leave()},opts)
  stage.addEventListener('click',e=>{if(!dragged||!e.detail)player.tap(!e.detail?'pat':e.detail===2?'doubletap':'tap',...e.detail?point(e):[])},opts)
  return {player,carry,grab,release,point,visible(on:boolean){if(!on){pressed=dragged=false;carry.stop()}player.visible(on)},
    dispose(){abort.abort();media.removeEventListener('change',update);carry.stop();player.visible(false)}}
}
