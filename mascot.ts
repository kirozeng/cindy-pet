// Adapted from WinterMascot.tsx in Cindy #19766, Copyright 2026 XD Inc., Apache-2.0.
// Host events and preview gestures share the same pose, timing and greeting controller.
import { winterCatPet } from './winterCatPet.ts'
import { reactions, sleepFrame, type Reaction } from './reactions.ts'
import { winterLure } from './winterLure.ts'

const TRANSIENT_PULSES = ['task-start', 'task-done', 'typing', 'affection', 'wake-stretch', 'listening', 'yawn', 'context-menu'] as const;

export function mascot(el: HTMLElement) {
  const reduced = { matches: false }
  let active = false, busy = false
  const hidden = () => !active
  // Vertical gaze has a small dead zone and hysteresis. This keeps a pointer
  // hovering around the brow or chin from making the head change direction on
  // every event while still letting a deliberate up/down move read clearly.
  let verticalLook: -1 | 0 | 1 = 0
  let layers = Array.from(el.querySelectorAll<SVGElement>('[data-depth]'));
  let pupils = Array.from(el.querySelectorAll<SVGEllipseElement>('.winter-pupil'));
  // Pointer moves can arrive in bursts. Keep the last serialized values so a
  // move that lands in the same visible pixel does not trigger another style
  // or SVG attribute mutation. The two-decimal quantization is below a pixel
  // at the 38 × 37 mascot size and keeps the gaze visually unchanged.
  const layerCache = new WeakMap<SVGElement, { offset?: string; width?: string }>();
  const pupilCache = new WeakMap<SVGEllipseElement, { cx?: string; cy?: string }>();
  let gazePitchValue: string | undefined;
  const pet = winterCatPet(el);
  const action = reactions(el)
  const timers = new Map<string,number>()
  function clear(key:string) { window.clearTimeout(timers.get(key)); timers.delete(key) }
  function after(key:string,ms:number,fn:()=>void) {
    clear(key)
    timers.set(key,window.setTimeout(()=>{timers.delete(key); if(active && !reduced.matches) fn()},ms))
  }
  function react(name:Reaction,side=1,nap?:ReturnType<typeof sleepFrame>) {
    if(!active || reduced.matches) return
    window.clearTimeout(listenTimer);delete el.dataset.listening;delete el.dataset.brushed
    action.play(name,side,nap)
  }
  let asleepAt=0, lastWake=-Infinity, lastPoke=-Infinity, pokeX=0, pokeY=0, pokes=0
  type Sample={x:number,y:number,at:number}
  let lastLeft=-Infinity, alertAfter=0, lastMove:Sample|null=null
  let dwell:Point|null=null, departure:Sample|null=null
  let lastPitch=0
  let lastKey=-Infinity, keys=0, lastKeys=-Infinity
  let hunt: {x:number,y:number,at:number,side:number}|null=null
  let half=0, nextIdle:'nod'|'groom'|'lick'='nod'

  function pose(t: number, x: number, y: number, pitch=0) {
    if(pitch!==lastPitch){
      lastPitch=pitch
      if(pitch){
        const value=String(pitch)
        if(value!==gazePitchValue){ el.style.setProperty('--gaze-pitch',value); gazePitchValue=value }
      } else if(gazePitchValue!==undefined){ el.style.removeProperty('--gaze-pitch'); gazePitchValue=undefined }
    }
    if (el && (!pupils[0]?.isConnected || !layers[0]?.isConnected)) {
      layers = Array.from(el.querySelectorAll<SVGElement>('[data-depth]'));
      pupils = Array.from(el.querySelectorAll<SVGEllipseElement>('.winter-pupil'));
    }
    for (const layer of layers) {
      const side = Number(layer.dataset.side) || 0;
      const offset = `${(Number(layer.dataset.depth) * t - side * 2 * t * t).toFixed(2)}px`;
      const width = (1 - Math.max(0, side * t) * .26).toFixed(3);
      const previous=layerCache.get(layer) ?? {};
      if(previous.offset!==offset){ layer.style.setProperty('--offset',offset); previous.offset=offset }
      if(previous.width!==width){ layer.style.setProperty('--width',width); previous.width=width }
      layerCache.set(layer,previous);
    }
    const n = Math.max(1, Math.hypot(x, y));
    for (const pupil of pupils) {
      const cx = (1.65 * x / n).toFixed(2);
      const cy = ((pitch ? 2.35 : .92) * y / n).toFixed(2);
      const previous=pupilCache.get(pupil) ?? {};
      if(previous.cx!==cx){ pupil.setAttribute('cx',cx); previous.cx=cx }
      if(previous.cy!==cy){ pupil.setAttribute('cy',cy); previous.cy=cy }
      pupilCache.set(pupil,previous);
    }
  }
  type Point = { x: number; y: number };
  let thought: Point | null = null, toy: Point | null = null, pointer: Point | null = null;
  const aim = () => {
    const point = thought ?? toy ?? (reduced.matches ? null : pointer);
    if (!point) { verticalLook=0; pose(0, 0, 0); return; }
    const b = { left: 0, top: 0, width: 38, height: 37 };
    const dx = point.x - b.left - b.width / 2, dy = point.y - b.top - b.height * .52;
    const nearToy = !thought && Math.abs(dx) <= 66 && dy >= -81 && dy <= 0;
    // Preserve the smaller gaze used by the toy, greetings, typing and tasks.
    if (thought || toy || point!==lastMove || busy || working || el.hasAttribute('data-typing')) {
      verticalLook=0
      pose(Math.tanh(dx / (nearToy ? 57 : 110)), Math.tanh(dx / (nearToy ? 25 : 60)), Math.tanh(dy / (nearToy ? 30 : 85)))
      return
    }
    const enter=4.5, exit=2.5
    if (Math.abs(dy)>=enter) verticalLook=dy<0?-1:1
    else if (dy*verticalLook<=exit) verticalLook=0
    // Blend horizontal gain across the midline to avoid a sideways snap.
    const near=Math.max(0,Math.min(1,(2-dy)/9,(dy+95)/14,(78-Math.abs(dx))/12))
    const pitch=verticalLook*Math.min(1,(Math.abs(dy)-exit)/(15+Math.max(0,Math.abs(dx)-28)*.5))
    pose(Math.tanh(dx/(110-53*near)),Math.tanh(dx/(60-35*near)),pitch,pitch)
  };

  let statusVisible = false, working = false
  let waking = false, latestCaret:Point|null=null
  function restoreStatus(){
    el.toggleAttribute('data-thinking', !!thought)
    el.toggleAttribute('data-paw-at-status', working)
    aim(); scheduleNap()
  }
  const transientTimers = new Map<string, number>();
  const pulse = (name: string, duration: number) => {
    const previous = transientTimers.get(name);
    if (previous !== undefined) window.clearTimeout(previous);
    el.setAttribute(`data-${name}`, '');
    transientTimers.set(name, window.setTimeout(() => {
      el.removeAttribute(`data-${name}`);
      transientTimers.delete(name);
    }, duration));
  };
  const clearPulses = () => {
    for (const timer of transientTimers.values()) window.clearTimeout(timer);
    transientTimers.clear();
    for (const name of TRANSIENT_PULSES) {
      el.removeAttribute('data-' + name);
    }
  };
  let listenTimer: number | undefined, typingTimer: number | undefined;
  let napTimer: number | undefined;
  const cancelNap = () => {
    window.clearTimeout(napTimer); napTimer = undefined; clear('idle'); clear('nest'); clear('dream')
    delete el.dataset.bored;
  };
  function idle(kind:typeof nextIdle=nextIdle) {
    if(el.matches('[data-reaction],[data-greeting],[data-napping],[data-carry],[data-play],[data-typing]') || busy || statusVisible)return
    if(kind==='lick')leave(false)
    react(kind,-1)
    nextIdle=kind==='nod'?'lick':'nod'
  }
  const scheduleNap = () => {
    if (hidden() || busy || statusVisible || napTimer !== undefined || el.matches('[data-napping], [data-carry]')) return;
    napTimer = window.setTimeout(() => {
      napTimer = undefined;
      if (hidden() || busy || statusVisible || el.matches('[data-napping], [data-carry]')) return;
      delete el.dataset.brushed;
      el.toggleAttribute('data-bored', true);
      after('idle',1300,idle)
      after('nest',5500,()=>{if(performance.now()-lastWake<16500)react('nest')})
      napTimer = window.setTimeout(() => {
        napTimer = undefined;
        if (hidden() || busy || statusVisible || el.matches('[data-napping], [data-carry]')) {
          delete el.dataset.bored;
          return;
        }
        sleep()
      }, 7_200);
    }, 4_800);
  };
  function sleep(elapsed=0) {
    reset(); cancelNap(); delete el.dataset.bored
    asleepAt=performance.now()-elapsed
    pulse('yawn',860);el.toggleAttribute('data-napping',true)
    after('dream',Math.max(0,6900-elapsed),()=>{if(el.hasAttribute('data-napping'))react('dream',-1)})
  }
  const wake = (side=1, touched=false) => {
    const wasNapping = el.hasAttribute('data-napping');
    const nap=wasNapping && touched && !reduced.matches
      ? sleepFrame(el,performance.now()-asleepAt>=5500?'deep':'light') : undefined
    if (wasNapping) { action.cancel(); delete el.dataset.yawn; clear('dream'); pointer=null; aim() }
    cancelNap(); el.removeAttribute('data-napping'); scheduleNap();
    if (nap) {
      lastWake=performance.now()
      const deep=nap.stage==='deep'
      pulse('wake-stretch',deep?2400:1230);react(deep?'shake':'rouse',side,nap)
    }
  };
  let playTimer: number | undefined, earTimer: number | undefined;
  let nextLeft = true, nextGreeting = 0;
  const greetings = ['playful', 'cheek', 'sniff', 'knead'] as const;
  const stopEar = () => { window.clearTimeout(earTimer); delete el.dataset.petted; };
  const stopPlay = () => { window.clearTimeout(playTimer); delete el.dataset.play; delete el.dataset.feather; toy = null; };
  const swat = (x:number, high:number, clicked = false) => {
    if ((!clicked && (thought || el.dataset.greeting)) || reduced.matches || el.hasAttribute('data-no-room') || el.dataset.play) return;
    wake(); stopEar();
    if (clicked) {
      const b = { left: 0, top: 0, width: 38, height: 37 };
      toy = {x: b.left + b.width * (x < 0 ? .08 : .92), y: b.top + b.height * .46};
      el.dataset.feather = x < 0 ? 'left' : 'right'; aim();
    }
    el.style.setProperty('--lure-side', `${(x * 5).toFixed(2)}px`);
    el.style.setProperty('--lure-rise', `${(-15 - high * 7).toFixed(2)}px`);
    el.dataset.play = x < 0 ? 'left' : 'right';
    playTimer = window.setTimeout(() => { stopPlay(); aim(); }, clicked ? 1050 : 900);
  };
  // A reversal above the brow starts a chase. The target remains live during takeoff.
  const lure = winterLure(x=>{
    if(hunt || !pointer || performance.now()<alertAfter && el.dataset.reaction==='miss')return
    hunt={...pointer,at:performance.now(),side:x<0?-1:1}
    react('spring',hunt.side)
    after('hunt',380,()=>{
      if(!hunt)return
      const {x,y,side}=hunt
      const caught=pointer && Math.hypot(pointer.x-x,pointer.y-y)<9 && y>=-9 && x>=-6 && x<=44
      hunt=null; react(caught?'caught':'miss',side);alertAfter=performance.now()+1500
    })
  });
  let tapTimer: number | undefined
  let strokeStart: Point | null = null, strokeAt = 0, nextStroke = 0, nextListen = 0
  function cancelDwell(){
    dwell=departure=null
    clear('curious');window.clearTimeout(listenTimer)
  }
  function leave(search=true) {
    if(search && active && lastMove && !el.matches('[data-carry],[data-napping],[data-greeting],[data-play],[data-affection]')){
      const now=performance.now(), side=lastMove.x<19?-1:1
      lastLeft=now
      if(!hunt && !busy && !statusVisible && !el.dataset.reaction && Math.abs(lastMove.x-19)<55)
        react('search',side)
    }
    cancelDwell();lastMove=null;clear('lean');clear('peek');verticalLook=0;half=0
    strokeStart = pointer = null
    delete el.dataset.brushed; delete el.dataset.listen
    lure.reset(); aim()
  }
  function reset(fresh=false) {
    waking=false;latestCaret=null
    if(fresh){nextListen=nextStroke=alertAfter=pokes=0;lastPoke=lastWake=-Infinity;nextIdle='nod';lure.restart()}
    window.clearTimeout(tapTimer)
    window.clearTimeout(typingTimer)
    pet.stop(); stopPlay(); stopEar(); clearPulses(); leave(false);action.cancel()
    for(const id of timers.values())window.clearTimeout(id)
    timers.clear();hunt=null;lastLeft=lastKey=lastKeys=-Infinity;keys=0;verticalLook=0
  }
  function move(x: number, y: number) {
    if (!active || waking || reduced.matches || el.hasAttribute('data-carry')) return
    // Passing motion must not wake a sleeping cat or override an explicit gesture.
    if (el.matches('[data-napping],[data-wake-stretch],[data-affection]')) return
    const now = performance.now()
    const prev=lastMove,side=x<19?-1:1
    lastMove={x,y,at:now};pointer=lastMove;aim()
    if(hunt){
      if(now-hunt.at<245 && Math.abs(x-hunt.x)>16){const dir=hunt.side;hunt=null;clear('hunt');react('brake',dir)}
      return
    }
    const free = !busy && !statusVisible && !el.matches('[data-greeting],[data-play],[data-typing]')
    if (x >= 0 && x <= 38 && y >= 0 && y <= 37) wake()
    if(!free || el.matches('[data-reaction=soft],[data-reaction=firm]'))return
    if(el.matches('[data-reaction=nod],[data-reaction=nest],[data-reaction=lick]'))action.cancel()
    if(dwell && Math.hypot(x-dwell.x,y-dwell.y)>2.5){dwell=null;clear('curious')}
    if(x>4 && x<29 && y>8 && y<19 && half && strokeStart && (x-strokeStart.x)*half>=8){
      clear('peek');clear('lean');half=0;strokeStart=null;nextStroke=now+2400;react('trust',side);return
    }
    if (x > 4 && x < 29 && y > 8 && y < 19) {
      if (!strokeStart || now - strokeAt > 900) { strokeStart = {x,y}; strokeAt = now }
      const dx = x - strokeStart.x
      if(now>=nextStroke && !half && Math.abs(dx)>=4 && Math.abs(dx)<9 && now-strokeAt>55){
        const dir=Math.sign(dx)
        after('lean',195,()=>{
          half=dir;react('lean',dir)
          after('peek',690,()=>{half=0;strokeStart=null;react('peek',dir)})
        })
      }
      if (now >= nextStroke && now - strokeAt >= 130 && Math.abs(dx) >= 9 && Math.abs(y - strokeStart.y) < 5) {
        clear('lean');clear('peek');half=0;action.cancel();pokes=0
        window.clearTimeout(listenTimer); lure.reset(); strokeStart = null; nextStroke = now + 2700
        el.style.setProperty('--rub', dx < 0 ? '-1' : '1')
        pulse('affection', 1650); return
      }
    } else {strokeStart=null;clear('lean')}
    if(y<=8 && lure.move(x-19,y,now)) wake()
    if(y>8)lure.reset()
    if(hunt || half || el.hasAttribute('data-affection'))return
    if(now-lastLeft<1050 && Math.abs(x-19)<24 && Math.abs(y-19)<32){
      lastLeft=-Infinity;alertAfter=now+1500;react('return',side);return
    }
    // Measure the whole outward stroke, not the last pair of events. The
    // host keeps forwarding pointer moves far beyond the 38 px hit area.
    if(Math.abs(x-19)<=16 && y>=9 && y<=30)departure=lastMove
    if(departure && Math.abs(x-19)>=33){
      const start=departure
      departure=null
      if(now>=alertAfter && !el.dataset.reaction && now-start.at<125 &&
          (start.x-19)*side>=-2 && Math.abs(y-start.y)<16 && (x-start.x)*side>=17){
        lastLeft=now;alertAfter=now+2300;react('farewell',side);return
      }
    }
    const near=Math.abs(x-19)<34 && y>-10 && y<44
    if(prev && near && now>=alertAfter && now-prev.at<170 && !el.dataset.reaction){
      const dx=x-prev.x, distance=Math.hypot(dx,y-prev.y)
      if(distance>26 && (prev.x-19)*(x-19)<0 && Math.abs(x-19)>12)react('pass',side)
      else if(distance>21 && Math.abs(prev.x-19)>26)react('startle',side)
      else if(y>19 && Math.abs(dx)>4 && (prev.x-19)*dx>0 && Math.abs(prev.x-19)<15)react('hesitate',side)
      if(el.dataset.reaction)alertAfter=now+2400
    }
    if(el.dataset.reaction)return
    window.clearTimeout(listenTimer)
    if (x >= -26.6 && x <= 64.6 && y >= -25.9 && y <= 55.5) {
      el.dataset.listen = x < 19 ? 'left' : 'right'
      if(y>=25 && y<=33 && Math.abs(x-19)>=10 && Math.abs(x-19)<=23 && now>=nextListen){
        if(!dwell){
          dwell={x,y}
          after('curious',690,()=>{
            if(!dwell || !pointer || busy || statusVisible || el.matches('[data-reaction],[data-greeting],[data-napping],[data-play],[data-affection],[data-carry],[data-typing]'))return
            nextListen=performance.now()+4500
            react('curious',side)
          })
        }
      } else if (now >= nextListen && !el.hasAttribute('data-play')) listenTimer = window.setTimeout(() => {
        if (!active || busy || statusVisible || el.matches('[data-greeting],[data-napping],[data-play],[data-affection],[data-carry],[data-typing]')) return
        if (el.dataset.reaction)return
        nextListen = performance.now() + 4500
        if(y>33 && x<15){wake();react('extend');return}
        if(y < -6 && Math.abs(x-19)<33){wake();react('stand',side);return}
        pulse('listening', 1360)
      }, 360)
    } else { delete el.dataset.listen; delete el.dataset.listening }
    const ear = y > 0 && y < 14.43 ? (x > 38 * .08 && x < 38 * .37 ? 'left' : x > 38 * .66 && x < 38 * .94 ? 'right' : '') : ''
    if (ear) el.dataset.brushed = ear
    else delete el.dataset.brushed
  }
  function earAt(x: number, y: number) {
    const box = el.getBoundingClientRect()
    for (const side of ['left', 'right'] as const) {
      const path = el.querySelector<SVGPathElement>('.ear-' + side)
      const matrix = path?.getScreenCTM()
      if (!path || !matrix) continue
      for (const [dx,dy] of [[0,0],[1.4,0],[-1.4,0],[0,1.4],[0,-1.4]]) {
        const p = new DOMPoint(box.left + (x + dx) * box.width / 38, box.top + (y + dy) * box.height / 37)
        if (path.isPointInFill(p.matrixTransform(matrix.inverse()))) return side
      }
    }
    return null
  }
  function greet(x: number, y: number, action: 'tap' | 'doubletap' | 'pat' | 'play') {
    if (!active) return
    const dir=x<19?-1:1, now=performance.now()
    if (el.hasAttribute('data-napping')) { wake(dir,true); return }
    const annoyed=el.dataset.reaction==='flinch'
    reset(); wake()
    pointer = { x, y }; aim()
    const ear = action === 'tap' && earAt(x, y)
    const left = x < 15.2 || (x <= 22.8 && nextLeft)
    if(action==='tap'){
      pokes=now-lastPoke<950 && Math.hypot(x-pokeX,y-pokeY)<6?pokes+1:1
      lastPoke=now; pokeX=x; pokeY=y
    } else pokes=0
    if (reduced.matches) {
      el.dataset.greeting = 'delighted'
      tapTimer = window.setTimeout(() => { delete el.dataset.greeting }, 1100)
    } else if(action==='tap' && pokes>=3){
      pokes=0;react('flinch',dir)
    } else if(annoyed && action==='pat'){react('trust',dir)
    } else if(action==='tap' && x>23 && (y>36 || x>35)){react('tail')
    } else if(action==='tap' && x>=26 && y>=20){react('back')
    } else if(action==='tap' && y>=18 && y<26 && (x<13||x>21)){react('cheek',dir)
    } else if(action==='tap' && y>=30 && x<26){react('groom',dir)
    } else if (ear || action === 'pat') {
      const side = ear || 'left'
      el.dataset.petted = side
      pet.play(side === 'left' ? -1 : 1, 'nuzzle')
      earTimer = window.setTimeout(stopEar, 680)
    } else if (action === 'doubletap') {
      pet.play(nextLeft ? -1 : 1, 'delighted')
    } else {
      const greeting = action === 'play' ? 'playful' : greetings[nextGreeting]
      if (action === 'tap') nextGreeting = (nextGreeting + 1) % greetings.length
      nextLeft = !left
      if (greeting === 'knead')nextIdle='groom'
      if (greeting === 'playful') swat(left ? -.85 : .85, .65, true)
      pet.play(left ? -1 : 1, greeting)
    }
  }
  function followKeys(caret:Point|null, first:boolean){
    const now=performance.now(), dir=caret && caret.x<19?-1:1
    if(first){cancelDwell();action.cancel();pulse('typing',580)}
    if(keys>=4 && now-lastKeys>1600){lastKeys=now;react('keys',dir)}
    after('pause',680,()=>{if(keys>=3 && !busy && !statusVisible)react('pause',dir);keys=0})
    if (!caret) return
    window.clearTimeout(typingTimer)
    pointer=caret; aim()
    typingTimer=window.setTimeout(()=>{if(pointer===caret){pointer=lastMove;aim()}},720)
  }
  function wakeToKeys(caret:Point|null) {
    const elapsed=performance.now()-asleepAt
    const stage=el.dataset.reaction==='dream'?'dream':elapsed>=5500?'deep':elapsed<2820?'dozing':'light'
    const nap=sleepFrame(el,stage)
    reset(); wake(); cancelNap()
    lastWake=lastKey=performance.now(); keys=1;latestCaret=caret;waking=true
    action.play('keyWake',caret && caret.x<19?-1:1,nap)
    // Hold the first beat through layout/status chatter. Keys are coalesced,
    // never replayed. Aim at the most recent caret once the shoulders settle.
    after('keyWake',stage==='dream'?1270:stage==='deep'?1210:stage==='light'?1100:1050,()=>{
      waking=false;restoreStatus()
      if(!statusVisible && !busy) followKeys(latestCaret,false)
      latestCaret=null
    })
  }
  function taskChange(){
    reset();wake();react(busy?'begin':'done')
    if(busy) {stopPlay();pulse('task-start',1020)}
    else {pulse('task-done',1260);pulse('wake-stretch',1120)}
  }
  return {
    rest:restoreStatus,
    pose, move, leave, reset, wake, pulse, sleep, idle,
    carry(phase:'lift'|'grip'|'brace'|'soft'|'firm') {
      if(phase==='lift'){wake();reset();cancelNap();delete el.dataset.thinking;delete el.dataset.pawAtStatus}
      if(phase==='soft'||phase==='firm')scheduleNap()
      react(phase)
    },
    visible(value: boolean) {
      active = value
      el.toggleAttribute('data-paused', !active)
      if (active) restoreStatus()
      else {
        reset(true); cancelNap()
        for (const a of el.getAnimations({ subtree: true })) if (!('animationName' in a)) a.cancel()
      }
    },
    motion(value: boolean) {
      if (reduced.matches === value) return
      reduced.matches = value
      el.toggleAttribute('data-reduced', value)
      reset(); restoreStatus()
    },
    tap(action: 'tap' | 'doubletap' | 'pat' | 'play', x = 19, y = 19) {
      window.clearTimeout(tapTimer)
      if (!active || el.hasAttribute('data-carry')) return
      if (action === 'tap') tapTimer = window.setTimeout(() => greet(x, y, action), 320)
      else greet(x, y, action)
    },
    typing(caret: Point | null) {
      if (!active || el.hasAttribute('data-carry')) return
      if (reduced.matches) {wake();return}
      if (waking) {latestCaret=caret;keys++;lastKey=performance.now();return}
      if (el.hasAttribute('data-napping')) {wakeToKeys(caret);return}
      if(el.matches('[data-play],[data-greeting],[data-affection],[data-wake-stretch]'))return
      wake()
      const now=performance.now()
      keys=now-lastKey>680?1:keys+1;lastKey=now
      followKeys(caret,keys===1)
    },
    activity(next: boolean) {
      if (next === busy) return
      busy = next
      if(!active || waking || el.hasAttribute('data-carry'))return
      if(el.hasAttribute('data-napping') && !reduced.matches)after('activity',100,taskChange)
      else taskChange()
    },
    status(point: Point | null, nextWorking: boolean) {
      const entering=point && !thought
      statusVisible = !!point || nextWorking
      thought = point; working=nextWorking
      if(!active || waking || el.hasAttribute('data-carry'))return
      const apply=()=>{
        if(thought){lure.reset();stopPlay()}
        if(statusVisible){cancelDwell();wake()}
        if(entering && thought && !el.hasAttribute('data-greeting'))react('wait',thought.x<19?-1:1)
        restoreStatus()
      }
      if(statusVisible && el.hasAttribute('data-napping') && !reduced.matches)after('status',100,apply)
      else {clear('status');apply()}
    },
  }
}
