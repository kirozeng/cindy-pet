import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import { createPerch, type Perch } from './perch.ts'
import { bridge } from './bridge.ts'
import { initial, type Profile } from './profile.ts'
import { createProfileReader, sameProfile } from './profileSync.ts'
import { WinterCatArt } from './WinterCatArt.tsx'
import { useDark } from './useDark.ts'
import { mascot } from './mascot.ts'
import { winterCatCarry } from './winterCatCarry.ts'
import { copyFor, type LocaleCode } from './locale.ts'
import { early, today } from './day.ts'
import { activityOf } from './task.ts'
import './winter.css'
import './pet.css'

function Cat({ cat }: { cat: Profile }) {
  return <span className="winter-mascot"><WinterCatArt cat={cat} dark={useDark()}/></span>
}
const mount = document.getElementById('app')!
// The surface is initially at 28% and has no idle-position acknowledgement.
// Never paint the default cat while a different perch is being read.
mount.style.opacity='0'
let snapshotReady=false, firstPaint=0, movingToPerch=false
function reveal() {
  cancelAnimationFrame(firstPaint)
  firstPaint=0
  movingToPerch=false
  mount.style.removeProperty('opacity')
}
function present() {
  if (!active || !origin || !snapshotReady || !mount.style.opacity || firstPaint) return
  if (!movingToPerch) { reveal(); return }
  // The parent consumes the posted position in its next animation frame.
  // Yield that frame, then present. No change to input or drag timing.
  firstPaint=requestAnimationFrame(()=>{firstPaint=requestAnimationFrame(reveal)})
}
const root = createRoot(mount)
flushSync(() => root.render(<Cat cat={initial}/>))
const body = mount.querySelector<HTMLElement>('.winter-mascot')!
const label = document.createElement('span')
label.id = 'pet-status'
document.body.append(label)
const player = mascot(body)
player.visible(false)
const reader = createProfileReader<{value:Profile,perch:Perch|null,morning:string|null}>()
let cat = initial, locale: LocaleCode = 'en', active = false
let stretched: string | null | undefined // the last day it did, once that has been read
let lastRead = -Infinity, poll: number | undefined
let origin: string | undefined
let left = 0, lift = 0, maxLeft = 0, composerHeight = 0, reduced = false
let target: number | null = null
let lastDrag: {left:number,lift:number} | null = null
let suspended=false, resumeLayout=false, anchored=false
let down: {x:number,y:number} | null = null
let dx=0, dy=0, releaseAt=0, offsetX=0, offsetY=0
let airborne=false
// #19766 forces land after 1800 ms even if the iframe missed its last RAF.
const HOST_LAND_MS=1800
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)')
let minX=0, maxX=0, minY=0, maxY=0
// The host reports a stop by hand just like a finished task. What gives it away
// is a pointer that has only now come to the corner with the stop button.
const STOP_WIDTH=120, STOP_MS=3000
let nearStop=-Infinity, floor=60, wide=88
// The first layout after the page came into view tells how things stand, not what just happened.
let caughtUp=false
function activity(state: unknown) {
  player.activity(activityOf(state), caughtUp, performance.now()-nearStop<STOP_MS)
}
const clamp=(n:number,min:number,max:number)=>Math.max(min,Math.min(max,n))
// Idle position messages move both the iframe and the host-owned hit polygon.
// Unlike animated drops this one-shot restoration is valid in reduced motion too.
const perch=createPerch(x=>{
  if(!active || !origin)return
  left=x
  movingToPerch=!!mount.style.opacity
  window.parent.postMessage({type:'cindy:pet-position',left:x,lift:0},origin)
},value=>host.land(value))
function refresh() {
  if (!active) return
  void reader.refresh(() => {
    lastRead = performance.now()
    return host.snapshot()
  }, ({value:saved,perch:position,morning}) => {
    perch.sync(position)
    stretched = morning
    const previous = cat
    cat = saved
    if (!sameProfile(previous, saved)) flushSync(() => root.render(<Cat cat={saved}/>))
    snapshotReady=true; present()
  },()=>{snapshotReady=true; present()})
}
function greetDay() {
  if (!early() || stretched === undefined || stretched === today() || !player.morning()) return
  stretched = today()
  void host.morning().catch(() => {})
}
function place(x: number, y: number, settled = false) {
  if (!active || !origin || reduced || reducedMotion.matches || !Number.isFinite(x) || !Number.isFinite(y)) return
  const nextLift=clamp(-y,minY,maxY)
  if(nextLift===0)airborne=false // A zero layout during contact or rebound is normal.
  window.parent.postMessage({ type: 'cindy:pet-position', left: settled ? clamp(x,0,maxLeft) : clamp(x,minX,maxX), lift: nextLift, settled }, origin)
}
const carry = winterCatCarry(body, {
  look: player.pose, gesture:player.carry, deferredPosition:true,
  reduced: () => reduced,
  inBounds: x => x >= minX && x <= maxX,
  land() {
    // The host owns the frame. Moving the scruff or rotating the SVG must
    // never change the horizontal coordinate chosen by the pointer.
    target=clamp(left,0,maxLeft)
    anchored=target===left
    airborne=lift!==0
    return target
  },
  position(x, y, falling) {
    if (falling && target !== null) {
      // The frame is moved by the parent on its next RAF. Hand off the painted
      // scruff offset over several frames, including the change of rotation pivot.
      if (!releaseAt) {
        releaseAt = performance.now()
        offsetX = target+x-left; offsetY = y+lift
      }
      const remain = Math.max(0, 1-(performance.now()-releaseAt)/85)
      dx = anchored ? x : offsetX*remain; dy = offsetY*remain
      place(anchored ? target : target+x-dx, y-dy)
    } else {
      // 宿主拖动整个 iframe，内部只补偿抓点移向后颈的偏移。
      dx = clamp(x-left,-12,12); dy = clamp(y+lift,-10,0)
    }
    body.style.translate = dx+'px '+dy+'px'
  },
  onSettle(completed) {
    if (completed && target !== null) {
      const finalLeft=clamp(target,0,maxLeft)
      perch.expect(finalLeft)
      place(finalLeft, 0, true)
    }
    target = null; airborne=false; dx=dy=releaseAt=0
    if (active) player.rest()
  },
})
function stopCarry() { suspended=resumeLayout=false; lastDrag=null; down = target = null; carry.stop() }
function resumeDrop() {
  // The SDK visibility notice and the surface layout use separate channels.
  if (!active || !suspended || !resumeLayout) return
  suspended=resumeLayout=false
  if (target!==null && lift!==0 && !reduced && performance.now()-releaseAt<HOST_LAND_MS &&
      (!anchored || Math.abs(left-clamp(target,minX,maxX))<.5)) carry.resume()
  else {perch.cancel();stopCarry()}
}
// Without WebGL nothing is drawn. The host then stops catching clicks for the
// cat, until it is back. A reconnected host has forgotten, so each layout repeats it.
let away = false
function announce(repeat = false) {
  const absent = body.hasAttribute('data-absent')
  if (!active || !origin || absent === away && !(absent && repeat)) return
  away = absent
  window.parent.postMessage({ type: 'cindy:pet-visibility', visible: !absent }, origin)
}
body.addEventListener('presence', () => announce())
function setVisible(next: boolean) {
  if (next === active) return
  active = next
  if (!active) {
    caughtUp=false; nearStop=-Infinity
    cancelAnimationFrame(firstPaint);firstPaint=0
    suspended=carry.suspend();resumeLayout=false
  }
  perch.visible(active,suspended)
  window.clearInterval(poll)
  if (!active) { reader.invalidate(); if(!suspended)stopCarry(); label.textContent = '' }
  player.visible(active)
  if (active) {
    announce()
    resumeDrop()
    void refresh()
    poll = window.setInterval(refresh, 5000)
  }
}
const host = bridge(true, (visible, nextLocale) => { locale = nextLocale; setVisible(visible) }, () => {
  setVisible(false); stopCarry(); root.unmount(); label.remove()
})
function status(value?: { state: string, x: number, y: number }) {
  const look = value?.state === 'waiting' && Number.isFinite(value.x) && Number.isFinite(value.y)
    ? { x: value.x - left - body.offsetLeft, y: value.y + 37 + lift } : null
  player.status(look, value?.state === 'working')
}
window.addEventListener('message', message => {
  const { source, data } = message
  if (source !== window.parent || data?.type !== 'cindy:composer-pet' || data.version !== 1) return
  const event = data.event
  if (!event || (origin !== undefined && message.origin !== origin)) return
  if (event.kind === 'layout') {
    // The host reports the rendered surface size. Main chat, partner DM and
    // compact layouts can apply a CSS scale, so the values are not always the
    // manifest's nominal 88×84. Coordinates are already local to that
    // rendered surface. Reject only malformed or unusably small layouts.
    if (!Number.isFinite(event.width) || !Number.isFinite(event.height) ||
        event.width < 24 || event.height < 24 || !Number.isFinite(event.left)) return
    origin = message.origin
    left = event.left
    lift = Number.isFinite(event.lift) ? event.lift : 0
    maxLeft = Number.isFinite(event.maxLeft) ? Math.max(0,event.maxLeft) : 0
    perch.layout(left,maxLeft,lift)
    minX = Number.isFinite(event.minDragLeft) ? event.minDragLeft : 0
    maxX = Number.isFinite(event.maxDragLeft) ? event.maxDragLeft : maxLeft
    minY = Number.isFinite(event.minLift) ? event.minLift : 0
    maxY = Number.isFinite(event.maxLift) ? event.maxLift : Infinity
    // A hidden parent resets capture and lands locally, but live() suppresses
    // cancel/land. Its next grounded layout supersedes an airborne RAF. Do not
    // let the old flight send further positions to an already idle surface.
    if (airborne && event.lift===0 && maxY>0 && minY<0 && !event.reducedMotion) {
      perch.cancel();stopCarry()
    }
    if (target!==null && anchored && maxLeft>0) {
      // A narrower drag area may have clamped the real iframe. Never send it
      // back to an off-screen target when the area grows again.
      target=clamp(target,minX,maxX)
    }
    composerHeight = Number.isFinite(event.composerHeight) ? event.composerHeight : 0
    reduced = event.reducedMotion === true
    if(suspended)resumeLayout=true
    resumeDrop()
    if (reduced && !carry.held()) stopCarry()
    player.motion(reduced)
    floor=event.height-(Number.isFinite(event.overhang) ? event.overhang : 0); wide=event.width
    activity(event.activity); caughtUp=true
    status(event.status)
    present()
    announce(true)
    return
  }
  if (event.kind === 'activity') { activity(event.state); return }
  if (!origin || !active) return
  // Validate before touching coordinates or the flight. v1 has no gesture id.
  // The host can end a flight early if the user turns reduced motion on.
  if (event.kind === 'land') {
    if(suspended && performance.now()-releaseAt<HOST_LAND_MS-50 && !reducedMotion.matches)return
    const forced=carry.busy() && !carry.held() && (reduced || reducedMotion.matches ||
      performance.now()-releaseAt>=HOST_LAND_MS-50)
    if ((carry.busy() && !forced) || !perch.land(event.left,forced)) return
    suspended=resumeLayout=false
    left=event.left; lift=0; carry.landed()
    return
  }
  if (event.kind==='up' || event.kind==='drop') {
    // The surface emits one last drag before up/drop. A mismatched release
    // must not consume the current press, even if its coordinates are valid.
    if (!carry.held()) {
      if(event.kind==='up'){down=null;perch.up();player.press(null)}
      return
    }
    if (!lastDrag || !Number.isFinite(event.left) || !Number.isFinite(event.lift) ||
        Math.abs(event.left-lastDrag.left)>.5 || Math.abs(event.lift-lastDrag.lift)>.5) return
    down=null
    if (!(event.kind==='up' ? perch.up() : perch.drop())) return
    left=lastDrag.left; lift=lastDrag.lift; lastDrag=null
    if (reduced) perch.expect(clamp(left,0,maxLeft))
    carry.release(left+dx,-lift+dy)
    return
  }
  if (event.kind==='drag' && !carry.held()) return
  if (Number.isFinite(event.left)) left = event.left
  if (Number.isFinite(event.lift)) lift = event.lift
  const x = Number.isFinite(event.x) ? event.x - body.offsetLeft : 19
  const y = Number.isFinite(event.y) ? event.y - body.offsetTop : 19
  switch (event.kind) {
    case 'enter':
      if (performance.now() - lastRead > 1000) void refresh()
      player.move(x, y); greetDay(); break
    case 'pointer':
      if (event.y>=floor && event.y<=floor+composerHeight && left+event.x>=maxLeft+wide-STOP_WIDTH) nearStop=performance.now()
      player.move(x, y); greetDay(); break
    case 'exit': label.textContent = ''; break
    case 'cancel': perch.cancel(); stopCarry(); player.reset(); break
    case 'leave': label.textContent = ''; if (!carry.busy()) player.leave(); break
    case 'down':
      reveal()
      if (carry.busy()) stopCarry()
      perch.press(left); down = {x,y}; if (!body.hasAttribute('data-napping')) player.wake(); player.press(down); break
    case 'tap': case 'doubletap': player.tap(event.kind, x, y); break
    case 'contextmenu': player.pulse('context-menu', 420); break
    case 'menu':
      if (event.id === 'wardrobe') void host.open().catch(() => {
        if (active) label.textContent = copyFor(locale).openSettings
      })
      break
    case 'dragstart':
      lastDrag=null
      perch.drag()
      label.textContent = ''
      // dragstart already crossed the movement threshold, but its iframe has not moved.
      target = null; releaseAt=0
      carry.grab(left, -lift, left + (down?.x ?? x), (down?.y ?? y) - lift)
      down=null
      break
    case 'drag': lastDrag={left,lift}; carry.point(left + x, y - lift); break
    case 'typing': player.typing(Number.isFinite(event.caret)
      ? { x: event.caret - left - body.offsetLeft, y: 37 + composerHeight * .25 } : null); break
    case 'status': status(event.status); break
  }
}, { signal: host.signal })
void host.connect().catch(() => { label.textContent = copyFor(locale).offline })
