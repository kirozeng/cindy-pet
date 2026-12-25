import { stride } from './stride.ts'

// One finite gesture at a time. No frame loop while resting.
// Beats are milliseconds, SVG x/y, angle and optional scale around the local joint.
// All articulated motion goes through this hose joint. Each caller supplies an
// anticipation beat, a contact/overshoot beat and a settling beat. Keeping the
// transform grammar here prevents actions from inventing conflicting pivots.
type Beat = [number, number, number, number?, number?, number?]
// Lid silhouette, pupil radii. Keep the gaze coordinates independent of both.
const expressions = {
  open: ['relaxed',2.02,3.22], soft:['watch',2.45,3.15], alert:['round',2.85,3.55],
  wide:['round',3.8,4.02], focus:['intent',1.15,3.65], track:['watch',1.35,3.8],
  sleepy:['bored',1.72,3.15], squint:['squint',1.65,3],
  rest:['closed',1.8,3], smile:['closed',2.35,3.1],
} as const
type Mood = keyof typeof expressions
type Expression = [number, Mood]
export type Reaction = 'stand'|'extend'|'rouse'|'shake'|'nest'|'nod'|'groom'|'dream'|'lean'|'peek'|'trust'|'flinch'|'cheek'|'back'|'tail'|
  'startle'|'return'|'search'|'pass'|'hesitate'|'spring'|'caught'|'miss'|'brake'|'lift'|'grip'|'brace'|'soft'|'firm'|
  'keyWake'|'keys'|'pause'|'begin'|'wait'|'noted'|'done'|'triumph'|'lick'|'farewell'|'curious'|
  'ponder'|'chase'|'belly'|'hug'|'laze'|'upright'
const head='.winter-head', back='.winter-cat-flank', tail='.winter-tail-sweep', ears='.winter-cat-ear'
const eyes='.winter-iris', paws='.winter-cat-paw'
const rest:Beat=[0,0,0]
export type NapStage = 'dozing'|'light'|'deep'|'dream'
// Freeze the visible pose before removing the sleep CSS, including a half-finished curl.
export function sleepFrame(el:HTMLElement,stage:NapStage) {
  // Solid coats intentionally omit the optional marking layers. Capture a
  // neutral fallback from the mascot itself so waking a solid black cat does
  // not dereference a missing back-print or chest-print node.
  const read=(selector:string)=>getComputedStyle(el.querySelector(selector) ?? el)
  return {stage, head:read('.winter-head').transform, spine:read('.spine').getPropertyValue('d'),
    back:read('.back-print').transform, chest:read('.chest-print').transform,
    left:read('.paw-left').translate, right:read('.paw-right').translate,
    tucked:read('.winter-tucked-paws').getPropertyValue('--winter-tuck'), fold:read('.winter-tucked-paws').transform,
    tail:read('.winter-perch-tail').getPropertyValue('d')}
}
export function reactions(el: HTMLElement) {
  const tracks: Animation[]=[]
  // A reaction can read the same computed CSS several times while assembling
  // its tracks. Cache the declaration object for that one play call. The cache
  // is intentionally local to play so a later coat or pose render gets a fresh
  // computed style without retaining DOM nodes.
  let computed = new Map<Element, CSSStyleDeclaration>()
  const styleFor = (node:Element) => {
    let style=computed.get(node)
    if(!style){ style=getComputedStyle(node); computed.set(node,style) }
    return style
  }
  function cancel(){
    for(const a of tracks) a.cancel()
    tracks.length=0
    delete el.dataset.reaction; delete el.dataset.expression
  }
  function play(name:Reaction, side=1, nap?:ReturnType<typeof sleepFrame>) {
    computed = new Map()
    cancel()
    if (el.matches('[data-reduced],[data-paused]')) return
    el.dataset.reaction=name
    const near=side<0?'left':'right', far=side<0?'right':'left'
    const ear='.ear-'+near, otherEar='.ear-'+far, paw='.paw-'+near, otherPaw='.paw-'+far
    let end=0, last:Animation|undefined
    function track(selector:string, frames:Keyframe[], ms:number) {
      for(const node of el.querySelectorAll(selector)) {
        const a=node.animate(frames,{duration:ms})
        tracks.push(a)
        if(ms>end){last=a;end=ms}
      }
    }
    function hoseJoint(selector:string, ms:number, ...beats:Beat[]) {
      const points:Beat[]=[...(beats[0][0]===0?[]:[rest]),...beats,[ms,0,0]]
      track(selector,points.map(([at,x,y,r=0,w=1,h=1])=>({offset:at/ms,
        transform:'translate('+x*side+'px,'+y+'px) rotate('+r*side+'deg) scale('+w+','+h+')',
        easing:'cubic-bezier(.2,.82,.24,1)'})),ms)
    }
    const joint = hoseJoint
    // Launch from the outside of each shoulder, just after the corresponding
    // change of direction. Use the same finite timeline as the joints: a grab,
    // a hidden view or a new gesture cancels the whole arc, including its delay.
    function shed(start:number, kind:'full'|'light'|'quick') {
      const full=kind==='full', quick=kind==='quick'
      const count=full?3:quick?2:1
      // Direction, delay, travel, rise, descent, lifetime. The final dot drifts.
      const arcs=[[-1,0,25,23,16,640],[1,118,29,18,16,590],[-1,288,22,13,26,790]]
      for(let i=0;i<count;i++) {
        const [direction,lag,reach,rise,fall,life]=arcs[i]
        const dir=direction*side, x=dir>0?70:14, y=dir>0?55:48
        const k=full?1:.83
        const at=start+lag*(full?1:.64), duration=full?life:quick?398:360
        const end=at+duration
        const frame=(t:number,dx:number,dy:number,opacity:number)=>({
          offset:(at+t*duration)/end,opacity,
          transform:'translate('+(x+dir*dx*k)+'px,'+(y+dy*k)+'px)', easing:'ease-out'
        })
        track('.loose-fur circle:nth-child('+(i+1)+')',[
          {offset:0,opacity:0},frame(0,0,0,0),frame(.13,reach*.56,-rise*.66,.62),
          frame(.33,reach*.88,-rise,.73),frame(.57,reach,-rise*.72,.66),
          frame(.79,reach-4,fall*.25,.44),frame(1,reach-2,fall,0)
        ],end)
      }
    }
    // Path morphs use the same timing vocabulary as hose joints. The repeated
    // contact shape is the hold, the next shape is the overshoot, and the last
    // shape is the follow-through back toward rest.
    const curveEase='cubic-bezier(.2,.82,.24,1)'
    function hosePath(selector:string, ms:number, shapes:string[], offsets:number[] = [0,.18,.45,.78,1]) {
      const raw = (shape:string) => shape.replace(/^path\((['"])([\s\S]*)\1\)$/, '$2')
      const values = shapes.map((shape,i)=>({offset:offsets[i] ?? i/(shapes.length-1), d:'path("'+raw(shape)+'")', easing:curveEase}))
      track(selector,values,ms)
    }
    // A wake can interrupt the curl or a breath. Hold the exact sampled
    // geometry and start each marking on the same beat/easing as the spine.
    function unfoldBack(hold:number, end:number) {
      const spine=el.querySelector('.spine')!.getAttribute('d')!
      const resting=nap?.spine ?? styleFor(el).getPropertyValue('--sleep-back').trim()
      const offsets=[0,hold/end,1]
      hosePath('.spine',end,[resting,resting,spine],offsets)
      if(nap) for(const region of ['back','chest'] as const) {
        track('.'+region+'-print',offsets.map(offset=>({offset,transform:offset===1?'none':nap[region],easing:curveEase})),end)
      }
    }
    function face(which:number,ms:number,...beats:Expression[]) {
      el.dataset.expression=''
      const group=which?'[data-side="'+which+'"] ':''
      const closed=(s:Mood)=>s==='rest'||s==='smile'
      // Animate the outline and clip together. The pupil widens a fraction
      // after the lid lifts and remains centred on the live pointer/caret.
      const lids:Keyframe[]=[], pupils:Keyframe[]=[], visible:Expression[]=[]
      for(const [i,[at,state]] of beats.entries()) {
        const [shape,rx,ry]=expressions[state]
        const prev=beats[i-1]
        const start=prev && closed(prev[1]) && !closed(state) ? Math.max(prev[0],at-85) : at
        if(start<at) lids.push({offset:start/ms,d:'var(--closed)'})
        visible.push([start,state])
        lids.push({offset:at/ms,d:'var(--'+shape+')',easing:'ease-in-out'})
        const lag=at===0?0:Math.min(45,((beats[i+1]?.[0]??ms)-at)/3)
        pupils.push({offset:(at+lag)/ms,rx:rx+'px',ry:ry+'px',easing:'ease-in-out'})
      }
      // Omitted endpoints inherit the underlying state (e.g. held/typing).
      track(group+'.winter-lid',lids,ms)
      track(group+'.winter-pupil',pupils,ms)
      if(!beats.some(([,s])=>closed(s)))return
      if(visible[0][0]>0)visible.unshift([0,'open'])
      visible.push([ms,'open'])
      const opacity=(selector:string,test:(s:Mood)=>boolean)=>track(group+selector,visible.map(([at,s])=>({offset:at/ms,opacity:test(s)?1:0,easing:'steps(1,end)'})),ms)
      opacity('.winter-eye-open',s=>!closed(s))
      opacity('.winter-eye-rest',s=>s==='rest');opacity('.winter-eye-smile',s=>s==='smile')
    }
    function flutter(start:number, strength=1) {
      if(el.querySelector('.bell')) joint('.bell',start+850,[start,0,0],[start+155,0,0,44*strength],[start+375,0,0,-29*strength],[start+545,0,0,15*strength],[start+705,0,0,-6*strength])
      else if(el.querySelector('.bow-loops')) joint('.bow-loops',start+530,[start,0,0],[start+110,0,0,16*strength,1,.66],[start+270,0,0,-9*strength,1,1.14],[start+410,0,0,4])
      else if(el.querySelector('.scarf-end')) joint('.scarf-end',start+940,[start,0,0],[start+240,0,0,-36*strength,1,.86],[start+560,0,0,13*strength],[start+740,0,0,-5])
      else joint(otherEar,start+590,[start,0,0],[start+180,0,0,-17*strength],[start+380,0,0,6])
    }
    // Change only the free end of the resting curve, leaving the root fixed.
    function curl(at:number, amount:number) {
      const bend=(k:number)=>'path("M69 69 C84 68 88 83 81 92 C78 97 72 '+(99-k*.18)+' 67 '+(99-k*.35)+' C62 '+(99-k*.58)+' 60 '+(98-k)+' 58 '+(97-k)+'")'
      const ms=at+730
      const delay=name==='shake'?910:name==='rouse'?475:0
      const frames=[[delay,0],[at,0],[at+220,amount],[at+460,-amount*.38],[ms,0]].map(([t,k])=>({offset:(t-delay)/(ms-delay),d:bend(k),easing:'ease-in-out'}))
      const a=el.querySelector('.winter-perch-tail')!.animate(frames,{delay,duration:ms-delay})
      tracks.push(a)
      if(ms>end){last=a;end=ms}
    }
    // The paw joints still drive the push. An independent translation brings
    // the opaque legs out of the captured sleep pose, even mid-tuck.
    function unfoldPaws(start:number,end:number){
      if(!nap)return
      for(const leg of ['left','right'] as const){
        const tucked=nap[leg]
        const offset=start/end
        track('.paw-'+leg+',.leg-'+leg,[{translate:tucked},{offset,translate:tucked,easing:'ease-in-out'},{translate:'none'}],end)
      }
      track('.winter-tucked-paws',[{transform:nap.fold,'--winter-tuck':nap.tucked,easing:'steps(1,end)'},
        {offset:start/end,transform:nap.fold,'--winter-tuck':0},{transform:'none','--winter-tuck':0}],end)
    }
    function groom(at:number){
      joint(paw,at+1370,[at,0,0],[at+300,2,-17,22],[at+540,4,-23,19],[at+740,1,-18,18],[at+950,3,-22,18])
      track(paw+' .winter-paw-pads',[[0,0],[at+230,0],[at+410,.92],[at+1050,.92],[at+1310,0]].map(([t,opacity])=>({offset:t/(at+1310),opacity})),at+1310)
      joint(paw+' .winter-paw-pads',at+1310,[at,0,0],[at+410,0,-4],[at+1050,0,-4])
      if(name==='groom'){
        joint(back,1650,[420,-2,0,0,.9,1.23],[1050,-2,0,0,.9,1.23])
        const tailPath=styleFor(el).getPropertyValue('--curve')
        const up='M63 77 C77 76 85 55 84 42 C84 36 83 32 82 29 C82 27 82 26 82 24'
        // Lead with the base and arc the tip out to the side. A direct
        // rest-to-upright morph collapses the tail behind the rump halfway.
        const low='M68 69 C85 67 95 76 95 87 C95 96 89 101 82 103 C79 104 75 104 72 103'
        const out='M65 72 C77 72 87 69 93 63 C102 57 106 60 108 65 C111 70 110 75 108 79'
        const high='M63 75 C79 74 87 61 88 48 C89 39 94 36 98 35 C102 34 105 35 107 37'
        const poses=[tailPath,low,out,high,up,up,high,out,low,tailPath]
        const times=[0,.085,.17,.24,.34,.67,.77,.84,.92,1]
        track('.winter-perch-tail',poses.map((d,i)=>({offset:times[i],
          d:d===tailPath?d:'path("'+d+'")',easing:i===0||i===5?'ease-in':i===3||i===8?'ease-out':'linear'})),1650)
      }
      joint(head,at+1520,[at,0,0],[at+340,2,6,8],[at+570,2,3,10],[at+810,2,6,8],[at+1060,2,2,10])
      const beforeWash:Expression[]=name==='firm'?[[0,'alert'],[125,'rest'],[345,'squint'],[520,'track']]:[[0,'soft']]
      face(0,at+1450,...beforeWash,[at+210,'squint'],[at+430,'rest'],[at+1070,'squint'])
      flutter(at+920,.38)
    }
    switch(name){
      case 'stand': case 'extend': {
        const long=name==='extend', ms=long?2150:1890
        stride(el,long,ms,track)
        if(long){
          joint(head,ms,[140,0,1],[470,-11*side,1,-5*side],[920,-13*side,4,-9*side],[1420,-13*side,3,-8*side],[1750,-7*side,1,-4*side])
          face(0,ms,[0,'open'],[280,'soft'],[520,'squint'],[880,'rest'],[1580,'squint'],[1840,'soft'])
        }else{
          joint(head,ms,[175,0,2],[345,-4*side,-3,-2*side],[590,-9*side,-14,-3*side],[860,-9*side,-14,4*side],[1290,-9*side,-14,3*side],[1630,-4*side,-4,side],[1780,0,1])
          face(0,ms,[180,'track'],[490,'alert'],[820,'alert'],[1170,'track'],[1440,'soft'])
          joint(eyes,ms,[220,.65,0],[1090,.65,0],[1360,-1,0]);joint(ear,ms,[500,0,0],[810,0,0,10],[1020,0,0,-3]);flutter(570,.56)
        }
        break
      }
      case 'shake': case 'rouse': {
        const deep=name==='shake', bell=!!el.querySelector('.bell')
        const ms=deep?1970:1110
        joint(ear,deep?1830:970,[100,0,0,19],[230,0,0,-6],[355,0,0,8],...(deep?
          [[1100,0,0],[1240,0,0,9],[1360,0,0,-11],[1470,0,0,7],[1600,0,0,-4],[1710,0,0,2]]:
          [[575,0,0],[715,0,0,6],[810,0,0,-3]]) as Beat[])
        face(side,ms,[0,'rest'],[deep?290:135,'squint'],[deep?610:380,'soft'],[deep?930:510,'alert'],[deep?1080:620,'rest'],[deep?1590:820,'squint'])
        face(-side,ms,[0,'rest'],[deep?670:320,'squint'],[deep?900:460,'alert'],[deep?1080:620,'rest'],[deep?1590:820,'squint'])
        const span=deep?870:470
        const shape=(property:string)=>styleFor(el).getPropertyValue('--'+property).trim()
        unfoldBack(span*.2,span*.5)
        const hook=nap?.tail ?? shape('hook')
        hosePath('.winter-perch-tail',span,[hook,hook,shape('unfold'),shape('curve')],[0,.24,.62,1])
        const low:Beat=[0,-12*side,14,-3*side]
        unfoldPaws(deep?440:125,deep?690:380)
        if(!deep){
          joint(head,1110,low,[230,0,10,4],[550,1,-2,3],[665,-1.5,1,-4],[775,1,-1,3],[910,0,1,-1])
          joint(paw,995,[420,0,6],[680,0,5])
          joint(back,985,[0,0,0,0,1,.96],[270,0,2,0,1.08,.88],[520,0,0,0,1.09,.94],[720,-1,0,-2.5],[820,1,0,2])
          joint(tail,1180,[695,0,0],[865,0,0,-5],[1030,0,0,2]);curl(495,3)
          shed(700,'light');break
        }
        joint(head,1970,low,[320,0,12,3],[600,1,10,5],[865,1,-3,2],[1040,1,3,2],[1100,1,3,2],
          [1200,-2,-1,-7],[1320,2,0,6],[1430,-1.5,-.5,-5],[1540,1,0,3],[1650,-.5,.5,-1.5],[1740,0,0],[1820,0,bell?2:0])
        joint(paw,1450,[500,0,0],[790,2,7,-5],[1040,2,6,-5],[1180,1,2])
        joint(otherPaw,1510,[610,0,0],[900,-2,7,6],[1140,-1,4,4])
        joint(back,1830,[560,0,0],[910,0,0,0,.98,1.14],[1100,0,0,0,1.04,.93],
          [1260,-1.5,0,-4,.99,1.09],[1370,1.5,0,4,1.02,.97],[1490,-1,0,-3,.99,1.06],[1610,.5,0,2],[1720,0,0,-1])
        joint(tail,2180,[1220,0,0],[1340,-1,0,-9],[1470,1,0,7],[1610,-.5,0,-6],[1770,0,0,4],[1950,0,0,-2]);curl(1570,4)
        flutter(1340,.55);shed(1240,'full')
        if(bell)joint(eyes,2390,[1610,0,0],[1840,-.5,1.85],[2150,0,1.7]);break
      }
      case 'nod':
        joint(head,1460,[640,0,7,3],[820,0,9,4],[995,0,-2,-2]); joint(paws,1330,[780,0,0],[960,0,3])
        face(0,1300,[0,'open'],[470,'squint'],[640,'rest'],[980,'alert']);joint(ears,1410,[850,0,0],[1080,0,0,-12]);break
      case 'nest':
        face(0,1250,[320,'sleepy'],[905,'squint']);
        joint(paw,920,[250,-3,-4,16],[610,-5,-2,8]);joint(otherPaw,1130,[370,0,0],[710,4,-5,-12]);joint(head,1250,[780,0,5,-3]);curl(170,6);break
      case 'dream':
        joint('.winter-tucked-paws',1200,[385,2,-3],[540,0,0],[720,1,-2]);joint(ear,930,[370,0,0,16],[530,0,0,-6]);joint(tail,1500,[420,0,0],[720,0,0,-9],[980,0,0,4]);break
      case 'groom':groom(40);break
      case 'lick':
        // Bring one paw under the chin. Two short dips, then set it down.
        face(0,1840,[160,'soft'],[430,'squint'],[560,'rest'],[1190,'rest'],[1430,'soft'])
        joint(eyes,520,[185,0,1.75],[390,0,1.75])
        joint(head,1800,[240,1,2,1],[490,3,5,5],[660,4,9,6],[845,3,5,5],[1060,4,9,6],[1350,3,5,4],[1580,1,1])
        joint(paw,1650,[150,0,1],[455,-7,-9,-17],[600,-10,-11,-22],[1140,-10,-11,-22],[1350,-7,-7,-14])
        track(paw+' .winter-paw-pads',[{opacity:0},{offset:.36,opacity:.9},{offset:.76,opacity:.9},{opacity:0}],1510)
        track('.winter-tongue',[[0,0],[530,0],[600,1],[720,1],[810,0],[920,0],[1000,1],[1120,1],[1200,0]].map(([t,v])=>({offset:t/1200,opacity:v,translate:'0 '+(v?0:-3)+'px'})),1200)
        joint(ear,1690,[1070,0,0],[1250,0,0,11]);break
      case 'lean':
        face(0,900,[210,'soft'],[620,'sleepy']);
        joint(head,900,[260,4,-2,7],[710,4,-2,7]);joint(ear,820,[290,0,0,-11]);joint(eyes,910,[180,1.4,-1],[700,1.4,-1]);break
      case 'peek':
        joint(head,1100,[0,4,-2,7],[390,2,0,10]);face(-side,990,[0,'rest'],[550,'squint']);face(side,850,[0,'squint'],[190,'track'],[490,'alert']);joint(eyes,1070,[350,1.5,-.8]);break
      case 'trust':
        joint(head,1620,[0,3,-1,5],[460,5,-3,9],[940,-2,1,-4],[1170,0,2]);face(0,1550,[0,'squint'],[215,'smile'],[1000,'rest'],[1330,'squint']);joint(back,1310,[660,0,0,0,1,1.12]);flutter(840,.48);break
      case 'flinch':
        joint(ear,1460,[155,0,0,42],[860,0,0,32]);joint(otherEar,1300,[260,0,0,-23],[820,0,0,-20]);joint(head,1470,[200,-5,3,-9],[780,-4,2,-5]);face(0,1320,[0,'open'],[105,'rest'],[440,'squint'],[690,'focus'],[1030,'focus']);joint(tail,1260,[345,0,0,18],[690,0,0,-8]);break
      case 'cheek':
        joint(head,1280,[365,4,-1,10],[730,3,2,7]);face(side,1130,[0,'open'],[180,'smile'],[820,'squint']);face(-side,1150,[285,'soft'],[710,'soft']);joint(ear,950,[310,0,0,19]);flutter(510,.4);break
      case 'back':
        face(0,1360,[140,'alert'],[530,'soft'],[930,'sleepy']);
        joint(eyes,1080,[130,2,1],[740,2,0]);joint(head,1330,[380,2,0,9],[760,2,-2,7]);joint(back,1460,[610,0,0,-4,.97,1.24],[950,0,0,-2,1,1.13]);joint(tail,1560,[220,0,0],[840,0,0,-20]);curl(820,6);break
      case 'tail':
        face(0,1530,[150,'wide'],[500,'track'],[970,'focus']);
        curl(5,-10);joint(tail,1150,[180,0,0,-22],[510,0,0,9]);joint(eyes,1430,[225,2,1.2],[905,2,1]);joint(head,1620,[230,0,0],[535,3,2,13],[1000,2,2,10]);joint(ear,1340,[810,0,0,18]);break
      case 'startle':
        face(0,960,[95,'wide'],[340,'wide'],[550,'alert']);
        joint(head,990,[95,0,0],[230,-3,4,-7],[610,-2,1,-3]);joint(ear,850,[160,0,0,30]);joint(back,1000,[255,0,0,0,1,.87]);break
      case 'pass':
        face(0,910,[95,'track'],[380,'track'],[540,'alert']);
        joint(eyes,620,[120,1.7,0],[380,1.5,0]);joint(head,980,[120,0,0],[360,4,0,10],[620,2,0,7]);joint(otherEar,860,[410,0,0,-21]);break
      case 'search':
        face(0,1260,[180,'focus'],[490,'focus'],[770,'alert'],[970,'soft']);
        joint(eyes,1190,[145,1.6,0],[520,1.6,.6],[740,-1.4,1]);joint(head,1360,[350,3,1,8],[620,3,2,8],[960,-1,0,-4]);joint(paw,1090,[300,0,0],[540,2,-5,10]);break
      case 'farewell':
        face(0,1120,[95,'track'],[510,'track'],[790,'soft'])
        joint(eyes,1070,[105,2.4,-.25],[640,2.1,0]);joint(head,1150,[270,4,-1,8],[620,4,-1,6],[880,1,0,2])
        joint(ear,990,[145,0,0],[380,0,0,14]);curl(465,13);break
      case 'curious':
        face(0,1470,[190,'alert'],[530,'wide'],[1010,'alert'],[1230,'soft'])
        joint(back,1450,[225,0,0],[625,1,0,2,1,.91],[950,1,0,2,1,.91])
        joint(head,1530,[225,-1,-1,-2],[570,4,3,13],[1000,4,3,12],[1290,1,0,3])
        joint(ear,1170,[350,0,0],[620,0,0,17]);joint(otherEar,1280,[280,0,0],[485,0,0,8]);flutter(715,.29);break
      case 'return':
        face(0,1100,[120,'alert'],[410,'wide'],[720,'soft']);
        joint(paw,990,[220,1,-9,20],[480,3,-12,30],[680,2,-5,8]);joint(head,1150,[245,2,-3,4],[620,1,0,3]);curl(350,-6);break
      case 'hesitate':
        joint(ear,1060,[175,0,0,-15],[510,0,0,12]);joint(otherEar,950,[330,0,0,-18]);joint(head,1300,[375,1,2,9],[710,-1,1,-6]);face(-side,1130,[0,'open'],[440,'squint'],[770,'open']);face(side,1050,[315,'alert'],[695,'alert']);break
      case 'spring':
        face(0,440,[85,'focus'],[165,'focus'],[315,'wide'],[405,'wide']);
        joint(head,410,[165,0,7],[285,1,9,4],[375,3,0,6]);joint(back,420,[210,0,0,0,1,.81],[350,0,0,0,1,1.13]);joint(paw,430,[220,0,0],[380,6,-14,27]);break
      case 'caught':
        track('.winter-paw-pads',[{opacity:0},{opacity:.84,offset:.53},{opacity:1,offset:.71},{opacity:0}],1250);joint(paw,1390,[0,6,-14,27],[230,-10,-10,-24],[660,-10,-10,-22],[880,-4,-9,-10]);joint(otherPaw,1290,[210,10,-9,20],[760,10,-10,20],[920,4,-7]);joint(head,1410,[380,0,7],[890,1,4,5]);joint(eyes,1250,[285,0,1.8],[960,0,1.8]);face(0,1310,[0,'wide'],[150,'alert'],[320,'smile'],[780,'squint'],[920,'track'],[1050,'track']);curl(550,8);break
      case 'miss':
        face(0,1350,[0,'wide'],[235,'alert'],[455,'squint'],[655,'track'],[865,'focus'],[1100,'focus']);
        track(paw+' .winter-paw-pads',[{opacity:0},{opacity:1,offset:.15},{opacity:.84,offset:.44},{opacity:0}],960);joint(paw,1180,[0,6,-14,27],[130,14,-21,44],[440,12,-17,34],[705,2,-5]);joint(head,1410,[160,4,3,9],[540,3,6,10],[820,-2,0,-8],[1120,-2,1,-6]);joint(eyes,1280,[230,1,1],[630,-2,0],[1030,-2,0]);joint(tail,1210,[360,0,0,-19],[760,0,0,11]);flutter(310,.6);break
      case 'brake':
        joint(head,850,[0,0,7],[170,-3,2,-7],[380,-2,4,-3]);joint(paws,680,[180,0,4]);joint(ear,850,[240,0,0,27]);face(0,900,[0,'open'],[140,'rest'],[360,'squint'],[585,'focus']);break
      case 'lift':
        face(0,830,[160,'wide'],[350,'alert'],[680,'soft']);
        // The original scruff pendulum owns the head, paws and legs while held.
        if(el.querySelector('.bell,.bow-loops,.scarf-end'))flutter(65,.8)
        break
      case 'grip':
        // Sink into the catch, then recover gradually while the paws slide.
        // A fast upward head snap can visually cancel the last part of a glide.
        track(head,[[0,0,0,0],[.15,1,13,-10],[.32,0,11,5],[.51,-2,11,-6],
          [.69,1,9,5],[.85,0,5,-3],[1,0,0,0]].map(([offset,x,y,r])=>({offset,
          transform:'translate('+x*side+'px,'+y+'px) rotate('+r*side+'deg)',easing:'ease-in-out'})),1050)
        joint(ear,930,[180,0,0,25],[430,0,0,-12],[690,0,0,9])
        face(0,950,[0,'open'],[130,'rest'],[260,'wide'],[520,'alert'],[760,'track'],[850,'squint'])
        flutter(100,.82);break
      case 'brace':
        face(0,470,[120,'alert'],[240,'focus']);
        joint(paws,420,[90,0,6],[280,0,5]);joint(ears,510,[160,0,0,14]);break
      case 'soft':
        joint(paw,840,[130,0,4],[470,1,1]);joint(otherPaw,1020,[320,0,3],[640,0,1]);joint(back,980,[190,0,0,0,1,.91],[530,0,0,0,1,1.11]);face(0,1080,[0,'track'],[170,'soft'],[340,'smile'],[710,'squint']);curl(330,5);break
      case 'firm':
        joint(back,780,[140,0,0,0,1.06,.76],[360,0,0,0,.95,1.18]);joint(tail,1150,[310,0,0,-25],[610,0,0,12]);joint(otherPaw,740,[180,-3,3,-15]);groom(615);break
      case 'keyWake': {
        if(!nap) break
        const dream=nap.stage==='dream', deep=dream||nap.stage==='deep', early=nap.stage==='dozing'
        const hold=dream?145:deep?105:early?30:60, peak=hold+(deep?185:145)
        const ms=deep?930:early?665:770, rise=deep?-11:early?-4:-7
        const shake=peak+145, amplitude=deep?4.5:early?2:3
        const turn=(dt:number,r:number)=>({offset:(shake+dt)/ms,
          transform:'translateX('+r*side*.34+'px) rotate('+r*side+'deg)',easing:'ease-in-out'})
        const shape=(key:string)=>styleFor(el).getPropertyValue('--'+key)
        const first={transform:nap.head,easing:'ease-in'}
        track(head,[first,{...first,offset:hold/ms,easing:'cubic-bezier(.19,.74,.28,1)'},
          {offset:peak/ms,transform:'translate(0px,'+rise+'px) rotate('+side*(dream?9:4)+'deg)',easing:'ease-in-out'},
          {offset:shake/ms,transform:'translateY(2px) rotate('+(-2*side)+'deg)',easing:'ease-out'},
          turn(82,-amplitude),turn(174,amplitude*.85),turn(255,-amplitude*.38),
          {transform:'translateY(0px)'}],ms)
        joint(ear,ms,[70,0,0,-14],[peak,0,0,6],[peak+135,0,0,-4],[shake+115,0,0,7],[shake+210,0,0,-5])
        joint(otherEar,ms,[hold,0,0,14],[peak+40,0,0,-4])
        face(0,ms,[0,'rest'],[hold,'squint'],[hold+55,'alert'],[peak,deep?'wide':'alert'],[peak+100,'alert'],[peak+165,'squint'],[peak+245,'track'])

        unfoldBack(hold,peak+80)
        joint(back,ms,[hold,0,0],[peak+30,0,0,0,.96,deep?1.28:1.16],[peak+175,0,0,0,1.04,.9],
          [shake+127,-1,0,-amplitude*.8,1,1.05],[shake+215,1,0,amplitude*.6],[shake+300,0,0,-1])
        unfoldPaws(hold,peak)
        joint(paw,ms,[hold,0,0],[peak,0,dream?-8:4],[peak+160,0,3])
        joint(otherPaw,ms,[hold+60,0,0],[peak+55,0,5])
        hosePath('.winter-perch-tail',peak+180,[nap.tail,shape('unfold'),shape('curve')],[0,.5,1])
        joint(tail,ms+80,[peak,0,0],[peak+175,0,0,deep?-18:-9],[shake+180,0,0,5],[shake+310,0,0,-3])
        shed(shake+106,'quick')
        if(el.querySelector('.bell,.bow-loops,.scarf-end'))flutter(peak-50,deep?.48:.32)
        break
      }
      case 'keys':
        face(0,1100,[150,'track'],[430,'track'],[760,'focus']);
        joint(paw,1090,[170,0,-4],[345,0,1],[690,0,-3],[840,0,0]);joint(otherPaw,1090,[170,0,0],[370,0,-4],[570,0,1],[800,0,-3]);joint(head,1230,[380,0,2,3],[780,0,1,-3]);break
      case 'pause':
        face(0,1040,[0,'track'],[270,'sleepy'],[565,'alert'],[780,'soft']);
        joint(paw,1080,[270,0,-6,12],[700,0,-6,10]);joint(ear,970,[420,0,0,-12]);joint(head,1130,[320,0,2,5],[710,0,-2,4]);joint(eyes,930,[300,0,1],[590,0,-1]);break
      case 'begin':
        face(0,1070,[170,'alert'],[410,'focus'],[800,'track']);joint(back,1150,[490,0,0,0,1,1.14]);curl(295,-6);break
      case 'wait':
        face(side,1440,[310,'alert'],[930,'alert']);face(-side,1390,[350,'sleepy'],[940,'track'])
        joint(paw,1580,[540,2,-6,18],[1040,2,-6,18]);joint(ear,1420,[320,0,0,14],[970,0,0,-8]);break
      case 'noted':
        face(0,860,[0,'track'],[180,'soft'],[330,'squint'],[620,'soft']);joint(head,900,[150,0,-2],[360,0,5],[600,0,-1]);break
      case 'done': case 'triumph':face(0,1200,[0,'track'],[190,'soft'],[275,'smile'],[760,'squint']);joint(back,1110,[600,0,0,0,1,.88]);flutter(325,.57);break
    }
    if(last) last.onfinish=()=>{ if(tracks.includes(last!)) cancel() }
    else cancel()
  }
  return { play, cancel }
}
