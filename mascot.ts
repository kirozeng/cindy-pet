// Adapted from WinterMascot.tsx in Cindy #19766, Copyright 2026 XD Inc., Apache-2.0.
// Host events and preview gestures share the same pose, timing and greeting controller.
import { figure } from './figure.ts'
import { winterCatPet } from './winterCatPet.ts'
import { reactions, sleepFrame, type Reaction } from './reactions.ts'
import { winterLure } from './winterLure.ts'
import { late } from './day.ts'
import { COMFORT_MS, SETTLE_MS, createTask, type Activity } from './task.ts'

const TRANSIENT_PULSES = ['task-start', 'task-done', 'typing', 'affection', 'wake-stretch', 'listening', 'yawn', 'context-menu'] as const;

// The host has no long press and sends a tap after it. Both are told apart here.
const HOLD_MS = 450
const HUSH_MS = 1200 // this long after the last key you are still typing
const PONDER_EVERY_MS = 15_000, PONDER_MS = 8000
// Scenes with a part for the user. A pointer that only passes does not end them.
const SCENE = ['chase','belly','hug','laze','upright'].map(name=>`[data-reaction=${name}]`).join()

export function mascot(el: HTMLElement) {
  const reduced = { matches: false }
  let active = false, busy = false
  const task = createTask()
  // A failure is over for the cat once you typed on, touched it, or time went by.
  let comforted = false, hushed = false, typedAt = -Infinity
  let ending: number|undefined, comfort: number|undefined, hush: number|undefined
  /** Waiting for you, or keeping you company: a posture of its own, nothing idle in between. */
  const holding = () => task.activity==='waiting' || task.activity==='failed' && !comforted
  const hidden = () => !active
  // Vertical gaze has a small dead zone and hysteresis. This keeps a pointer
  // hovering around the brow or chin from making the head change direction on
  // every event while still letting a deliberate up/down move read clearly.
  let verticalLook: -1 | 0 | 1 = 0
  const joints = figure(el);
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
  let lastKey=-Infinity, keys=0, lastKeys=-Infinity
  let hunt: {x:number,y:number,at:number,side:number}|null=null
  let half=0, nextIdle:'nod'|'groom'|'lick'='nod'
  let lastPonder=-Infinity, heldLong=false, tailTaps:Sample[]=[]

  type Point = { x: number; y: number };
  let thought: Point | null = null, toy: Point | null = null, pointer: Point | null = null;
  const aim = () => {
    const point = thought ?? toy ?? (reduced.matches ? null : pointer);
    if (!point) { verticalLook=0; joints.pose(0, 0, 0); return; }
    const b = { left: 0, top: 0, width: 38, height: 37 };
    const dx = point.x - b.left - b.width / 2, dy = point.y - b.top - b.height * .52;
    const nearToy = !thought && Math.abs(dx) <= 66 && dy >= -81 && dy <= 0;
    // Preserve the smaller gaze used by the toy, greetings, typing and tasks.
    if (thought || toy || point!==lastMove || busy || working || el.hasAttribute('data-typing')) {
      verticalLook=0
      joints.pose(Math.tanh(dx / (nearToy ? 57 : 110)), Math.tanh(dx / (nearToy ? 25 : 60)), Math.tanh(dy / (nearToy ? 30 : 85)))
      return
    }
    const enter=4.5, exit=2.5
    if (Math.abs(dy)>=enter) verticalLook=dy<0?-1:1
    else if (dy*verticalLook<=exit) verticalLook=0
    // Blend horizontal gain across the midline to avoid a sideways snap.
    const near=Math.max(0,Math.min(1,(2-dy)/9,(dy+95)/14,(78-Math.abs(dx))/12))
    const pitch=verticalLook*Math.min(1,(Math.abs(dy)-exit)/(15+Math.max(0,Math.abs(dx)-28)*.5))
    joints.pose(Math.tanh(dx/(110-53*near)),Math.tanh(dx/(60-35*near)),pitch,pitch)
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
    if(el.matches('[data-reaction],[data-greeting],[data-napping],[data-carry],[data-play],[data-typing]') || busy || holding() || statusVisible)return
    if(kind==='lick')leave(false)
    react(kind,-1)
    nextIdle=kind==='nod'?'lick':'nod'
  }
  const scheduleNap = () => {
    if (hidden() || busy || holding() || statusVisible || napTimer !== undefined || el.matches('[data-napping], [data-carry]')) return;
    napTimer = window.setTimeout(() => {
      napTimer = undefined;
      if (hidden() || busy || holding() || statusVisible || el.matches('[data-napping], [data-carry]')) return;
      delete el.dataset.brushed;
      el.toggleAttribute('data-bored', true);
      if(late())pulse('yawn',860)
      after('idle',1300,idle)
      after('nest',5500,()=>{if(performance.now()-lastWake<16500)react('nest')})
      napTimer = window.setTimeout(() => {
        napTimer = undefined;
        if (hidden() || busy || holding() || statusVisible || el.matches('[data-napping], [data-carry]')) {
          delete el.dataset.bored;
          return;
        }
        sleep()
      }, late() ? 3_600 : 7_200);
    }, late() ? 3_000 : 4_800);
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
    joints.reach(x, high)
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
      if(!hunt && !busy && !holding() && !statusVisible && !el.dataset.reaction && Math.abs(lastMove.x-19)<55)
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
    if(!free || el.matches('[data-reaction=soft],[data-reaction=firm],'+SCENE))return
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
        pulse('affection', 1650); comfortIt(); return
      }
    } else {strokeStart=null;clear('lean')}
    if(holding())return // it may be stroked, but it does not play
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
            if(!dwell || !pointer || busy || holding() || statusVisible || el.matches('[data-reaction],[data-greeting],[data-napping],[data-play],[data-affection],[data-carry],[data-typing]'))return
            nextListen=performance.now()+4500
            react('curious',side)
          })
        }
      } else if (now >= nextListen && !el.hasAttribute('data-play')) listenTimer = window.setTimeout(() => {
        if (!active || busy || holding() || statusVisible || el.matches('[data-greeting],[data-napping],[data-play],[data-affection],[data-carry],[data-typing]')) return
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
  function greet(x: number, y: number, action: 'tap' | 'doubletap' | 'pat' | 'play') {
    if (!active) return
    const dir=x<19?-1:1, now=performance.now()
    if (el.hasAttribute('data-napping')) { wake(dir,true); return }
    const annoyed=el.dataset.reaction==='flinch'
    reset(); wake(); comfortIt()
    pointer = { x, y }; aim()
    const ear = action === 'tap' && joints.earAt(x, y)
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
    } else if(action==='tap' && joints.tailAt(x,y)){react('tail')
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
  // Lies down towards the caret and thinks along, until the next key.
  function ponder() {
    const now=performance.now()
    if(busy || holding() || statusVisible || now-lastPonder<PONDER_EVERY_MS || el.matches('[data-reaction],[data-greeting],[data-play],[data-affection],[data-napping],[data-carry]'))return
    lastPonder=now; cancelNap(); react('ponder'); after('ponder',PONDER_MS,scheduleNap)
  }
  /** Goes on to the next part of a scene, unless something else came in between. */
  function next(from:Reaction,ms:number,fn:()=>void) { after('next',ms,()=>{if(el.dataset.reaction===from)fn()}) }
  function belly() {
    reset(); wake(); comfortIt(); cancelNap(); heldLong=true
    react('belly'); next('belly',3200,hug)
  }
  /** A few kicks, then it lies there for a while. Some of the times it starts over. */
  function hug(kicks=1+Math.floor(Math.random()*3)) { react('hug'); next('hug',1500+Math.random()*700,()=>kicks>1?hug(kicks-1):laze()) }
  function laze() { react('laze'); next('laze',2400+Math.random()*2800,()=>Math.random()<.65?hug():laze()) }
  function chase() {
    reset(); wake(); react('chase'); next('chase',2700,()=>react('groom'))
  }
  /** Three quick taps on the tail. The second may arrive as a doubletap, and the tail moves in between. */
  function tailTapped(x:number,y:number) {
    const at=performance.now(), last=tailTaps.at(-1)
    if(last && at-last.at>950)tailTaps=[]
    if(!joints.tailAt(x,y) && !(tailTaps.length && Math.hypot(x-last!.x,y-last!.y)<6)){tailTaps=[];return false}
    tailTaps.push({x,y,at})
    if(tailTaps.length<3)return false
    tailTaps=[]
    return true
  }
  function followKeys(caret:Point|null, first:boolean){
    const now=performance.now(), dir=caret && caret.x<19?-1:1
    if(first){cancelDwell();action.cancel();pulse('typing',580)}
    if(keys>=4 && now-lastKeys>1600){lastKeys=now;react('keys',dir)}
    after('pause',680,()=>{if(keys>=3 && !busy && !holding() && !statusVisible){
      react('pause',dir)
      if(caret)after('ponder',1900,ponder)
    };keys=0})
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
  // The posture of a task that is not over. The stage shows it whenever nothing else is going on.
  function stance() {
    const show = active && !hushed && (busy || holding())
    if(!show) delete el.dataset.task
    else if(el.dataset.task!==task.activity) el.dataset.task=task.activity
  }
  function comfortIt() {
    if(task.activity!=='failed' || comforted) return
    comforted=true;window.clearTimeout(comfort);stance();scheduleNap()
  }
  /** Typing comes first. The posture is back a moment after the last key. */
  function quiet() {
    if(!holding()) return
    hushed=true;stance();window.clearTimeout(hush)
    hush=window.setTimeout(()=>{hushed=false;stance()},Math.max(0,typedAt+HUSH_MS-performance.now()))
  }
  function begin() { reset();wake();react('begin');stopPlay();pulse('task-start',1020) }
  function finish(subdued:boolean) {
    const mark=task.settle()
    stance()
    // Asleep, in the air, in the middle of a word or of a cuddle: it is simply over.
    if(!active || waking || performance.now()-typedAt<HUSH_MS || el.matches('[data-napping],[data-carry],[data-typing],[data-greeting],[data-affection],'+SCENE)) return
    if(reduced.matches) {
      // Without motion the end is a posture as well, for as long as a party would take.
      el.dataset.task='done';ending=window.setTimeout(stance,2400);return
    }
    reset();wake()
    if(subdued || mark==='noted') {react('noted');return}
    react(mark);pulse('task-done',1260);pulse('wake-stretch',1120)
  }
  return {
    rest:restoreStatus,
    pose: joints.pose, move, leave, reset, wake, pulse, sleep, idle,
    carry(phase:'lift'|'grip'|'brace'|'soft'|'firm') {
      if(phase==='lift'){wake();reset();comfortIt();cancelNap();delete el.dataset.thinking;delete el.dataset.pawAtStatus}
      if(phase==='soft'||phase==='firm')scheduleNap()
      react(phase)
    },
    visible(value: boolean) {
      active = value
      el.toggleAttribute('data-paused', !active)
      if (active) {task.seen(performance.now());stance();restoreStatus()}
      else {
        task.unseen(performance.now())
        window.clearTimeout(ending);window.clearTimeout(hush);hushed=false;stance()
        reset(true); cancelNap()
        joints.still()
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
      if (heldLong) {heldLong=false;return}
      if (!active || el.hasAttribute('data-carry')) return
      if (action!=='play' && !reduced.matches && tailTapped(x,y)) {chase();return}
      if (action === 'tap') tapTimer = window.setTimeout(() => greet(x, y, action), 320)
      else greet(x, y, action)
    },
    /** The button goes down, or up again with null. */
    press(point: Point | null) {
      clear('hold')
      if (point) {heldLong=false;after('hold',HOLD_MS,belly)}
      else if (el.matches('[data-reaction=belly],[data-reaction=hug],[data-reaction=laze]')) {react('upright');scheduleNap()}
    },
    /** The first stretch of the day. Tells whether there was time for it. */
    morning() {
      if (!active || waking || busy || holding() || statusVisible || el.matches('[data-reaction],[data-greeting],[data-play],[data-typing],[data-carry]')) return false
      reset(); wake(); react('extend')
      return true
    },
    typing(caret: Point | null) {
      if (!active || el.hasAttribute('data-carry')) return
      // A new burst of keys, not the rest of the one it failed under.
      if (performance.now()-typedAt>HUSH_MS) comfortIt()
      typedAt=performance.now(); quiet()
      if (reduced.matches) {wake();return}
      if (waking) {latestCaret=caret;keys++;lastKey=performance.now();return}
      if (el.hasAttribute('data-napping')) {wakeToKeys(caret);return}
      if(el.matches('[data-play],[data-greeting],[data-affection],[data-wake-stretch]'))return
      wake()
      const now=performance.now()
      keys=now-lastKey>680 || el.matches(SCENE)?1:keys+1;lastKey=now
      followKeys(caret,keys===1)
    },
    /** `known` is false when this is how things stood when the page came into view: no begin, no party.
     *  `subdued` is for an end that looks like the user's own doing. */
    activity(next: Activity, known = true, subdued = false) {
      const was=task.activity
      if (next === was) return
      const change=task.change(next,performance.now(),known && active)
      window.clearTimeout(ending);window.clearTimeout(comfort)
      busy = next==='running'; comforted=false
      if(next==='failed')comfort=window.setTimeout(comfortIt,COMFORT_MS)
      if(!active || !known) {
        if(change==='end')task.forget()
        if(active){if(holding())wake();stance();scheduleNap()}
        return
      }
      if(change==='end') {
        // It keeps its posture until the end is certain, then rises from there.
        ending=window.setTimeout(()=>finish(subdued),SETTLE_MS)
        scheduleNap();return
      }
      // Being carried, waking up or typing goes on. The posture waits its turn.
      const engaged=waking || el.hasAttribute('data-carry')
      const show=()=>{
        if(performance.now()-typedAt<HUSH_MS)quiet()
        if(holding() && !hushed && !waking && !el.matches('[data-carry],[data-typing],[data-greeting],[data-affection],'+SCENE)){reset();wake()}
        if(holding())cancelNap()
        if(change==='begin')begin()
        if(holding())el.toggleAttribute('data-knock',true)
        else el.removeAttribute('data-knock')
        stance()
        if(!busy && !holding())scheduleNap()
      }
      if(engaged) {if(holding())el.toggleAttribute('data-knock',true);stance()}
      else if(el.hasAttribute('data-napping') && !reduced.matches)after('activity',100,show)
      else show()
    },
    status(point: Point | null, nextWorking: boolean) {
      const entering=point && !thought
      statusVisible = !!point || nextWorking
      thought = point; working=nextWorking
      if(!active || waking || el.hasAttribute('data-carry'))return
      const apply=()=>{
        if(thought){lure.reset();stopPlay()}
        if(statusVisible){cancelDwell();wake()}
        if(entering && thought && !holding() && !el.hasAttribute('data-greeting'))react('wait',thought.x<19?-1:1)
        restoreStatus()
      }
      if(statusVisible && el.hasAttribute('data-napping') && !reduced.matches)after('status',100,apply)
      else {clear('status');apply()}
    },
  }
}
