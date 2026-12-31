// How the cat is pleased: about a finished task, or a double click. Everything is
// decided the moment it begins, so nothing flickers while it plays.
import type { BackBeat, Beat, Beats, Clip } from './clips.ts'
import { between, clamp } from './math.ts'

const list = (n: number) => Array.from({ length: n }, (_, i) => i)

/** Drawn once for each party. */
type Draw = {
  /** 0 keeps it to itself, 1 is overjoyed. */
  joy: number
  /** Something in between, by how much joy there is. */
  by(low: number, high: number): number
  /** How long the eyes stay shut or smiling after the big moment, ms. */
  hold: number
}
type Idea = (d: Draw) => Clip

const ideas: Record<string, Idea> = {
  // Gathers itself and shoots up in its seat, once or twice.
  bounce: ({ joy, by, hold }) => {
    const times = joy > .5 ? 2 : 1, beat = 370, end = 230+times*beat, tall = by(.13,.24)
    return { ms: end+hold+420, turn: [[50,between(-40,10)],[end+hold,null]], face: [[0,'alert'],[170,'soft'],[270,'smile'],[end+hold,'soft']], charm: [320,by(.6,1.1)],
      hop: list(times).map(i => [230+i*beat,240,by(2,6)]),
      back: [...list(times).flatMap((i): BackBeat[] => [[150+i*beat,0,0,0,1.07,.87],[340+i*beat,0,0,0,.94,1+tall-i*.04]]), [end,0,0,0,1.03,.96],[end+200,0,0]],
      head: [[150,0,4],[340,1,-by(3,6),by(0,4)],[end,0,1,-2],[end+hold,1,-1,by(2,6)],[end+hold+380,0,0]],
      ear: [[150,8],[360,-6],[600,0]], otherEar: [[180,8],[390,-6],[640,0]],
      tail: [[260,0],[560,-14],[800,13],[1020,-7],[1250,0]], raise: [[120,0],[520,1],[end+hold*.6,1],[end+hold+380,0]] }
  },
  // Off the ground with all four paws.
  hop: ({ joy, by, hold }) => {
    const times = joy > .65 ? 2 : 1, air = by(250,310), beat = air+130, land = 210+times*beat-130, high = by(7,13)
    const side = between(-16,24)
    return { ms: land+hold+560, pose: [[0,'crouch'],[190,'stand'],[land,'crouch'],[land+170,'sit']], turn: [[60,side],[land+hold,null]],
      hop: list(times).map(i => [210+i*beat, air, high*(i ? .7 : 1)]),
      face: [[0,'focus'],[200,'wide'],[land-60,'smile'],[land+hold,'soft']], charm: [land,1.1],
      head: [[180,0,3],[330,0,-3,0,0,8],[land,0,4,0,0,-6],[land+220,0,-1,by(2,6)],[land+hold+420,0,0]],
      back: [[180,0,0,0,1.06,.92],[320,0,0,0,.95,1.06],[land+60,0,0,0,1.09,.85],[land+260,0,0,0,.97,1.05],[land+440,0,0]],
      ear: [[200,-6],[land-40,16],[land+240,0]], otherEar: [[200,-6],[land,16],[land+290,0]],
      tail: [[land,0],[land+170,13],[land+380,-9],[land+600,0]], raise: [[land+60,0],[land+380,1],[land+hold*.7+390,1],[land+hold+540,0]] }
  },
  // Once around on the spot, light-footed.
  twirl: ({ by, hold }) => {
    const step = by(185,150), end = 90+step*4
    return { ms: end+hold+620, spin: true, pose: [[0,'crouch'],[90,'stand'],[end,'crouch'],[end+130,'sit']], turn: list(4).map(i => [90+i*step, (i+1)*90]), lead: [[0,20],[90,42],[end-step*.5,10],[end+60,null]],
      face: [[0,'focus'],[130,'soft'],[end-120,'smile'],[end+hold,'soft']], charm: [end,1],
      head: [[end-60,0,-2],[end+130,0,3,0,0,-6],[end+340,1,-2,by(2,7)],[end+hold+540,0,0]],
      back: [[60,0,0,0,1.05,.92],[260,0,0],[end+90,0,0,0,1.06,.90],[end+300,0,0,0,.97,1.05],[end+500,0,0]],
      ear: [[end,0],[end+130,12],[end+330,0]], otherEar: [[end+70,0],[end+200,12],[end+410,0]],
      raise: [[60,0],[260,.35],[end,.35],[end+340,1],[end+hold+350,1],[end+hold+580,0]], curl: [[60,0],[200,-20],[end-40,-20],[end+200,0]] /* held low, or it hides the face */, tail: [[end+80,0],[end+260,-12],[end+480,9],[end+hold+520,0]] }
  },
  // Patters with its front paws and rocks its head to it.
  patter: ({ joy, by, hold }) => {
    const steps = 3+Math.round(joy*3), beat = by(215,165), end = 120+steps*beat, high = by(15,24), rock = by(5,9)
    const paw = (odd: number) => list(steps).filter(i => i%2 === odd).flatMap((i): Beat[] => [[120+i*beat,1,0],[120+(i+.5)*beat,4,-high,0,0,7],[120+(i+1)*beat,1,0,0,0,2]])
    return { ms: end+hold+400, turn: [[40,between(-26,12)],[end+hold,null]], paw: [...paw(0),[end+200,0,0]], otherPaw: [...paw(1),[end+260,0,0]], pads: [[120,0],[240,.8],[end,.6],[end+200,0]], otherPads: [[120,0],[240,.8],[end,.6],[end+260,0]],
      face: [[0,'wide'],[150,'alert'],[end-60,'smile'],[end+hold,'soft']], charm: [120+beat,by(.6,1)],
      head: [...list(steps).map((i): Beat => [120+(i+.5)*beat, i%2 ? -2 : 2, i%2 ? -1 : 1, i%2 ? -rock : rock]), [end+140,0,-2],[end+hold+360,0,0]],
      back: [...list(steps).map((i): BackBeat => [120+(i+.5)*beat, i%2 ? 1.6 : -1.6, 0, i%2 ? 3 : -3]), [end+180,0,0]],
      tail: [[160,0],[160+beat*2,16],[160+beat*4,-16],[Math.max(160+beat*4,end)+220,0]], curl: [[160,0],[160+beat,8],[end+200,0]] }
  },
  // Sits up tall, chin in the air, eyes shut: of course it worked.
  proud: ({ by, hold }) => {
    const still = 480+hold*1.5, chin = by(9,17)
    return { ms: still+520, turn: [[60,between(-52,-14)],[still,null]], face: [[0,'soft'],[230,'squint'],[340,'rest'],[still,'soft']],
      head: [[140,0,2,0,0,-3],[430,0,-by(2,5),between(-3,3),0,chin],[still,0,-by(2,5),between(-3,3),0,chin-2],[still+460,0,0]],
      back: [[130,0,0,0,1.03,.96],[430,0,0,0,.95,by(1.07,1.13)],[still,0,0,0,.96,by(1.05,1.10)],[still+420,0,0]],
      ear: [[260,0],[430,-9],[still,-5],[still+300,0]], otherEar: [[330,0],[520,-9],[still,-5],[still+360,0]],
      tail: [[300,0],[640,-9],[1020,8],[still+440,0]], curl: [[300,0],[520,9],[still-100,4],[still+400,0]] }
  },
  // One eye, one ear, the tip of the tail. That is all.
  wink: ({ by, hold }) => {
    const shut = 330, open = shut+150+hold*.45, lean = by(8,14)
    return { ms: open+640, turn: [[60,between(4,30)],[open+260,null]], near: [[0,'open'],[shut-90,'soft'],[shut,'smile'],[open,'soft']], far: [[0,'open'],[shut-60,'alert'],[open+160,'soft']],
      head: [[110,-1,1,-2],[shut+40,3,1,lean],[open,3,1,lean-1],[open+520,0,0]], ear: [[shut-40,0],[shut+90,17],[shut+260,-4],[open+200,0]],
      curl: [[shut+60,0],[shut+230,14],[shut+430,-4],[open+500,0]], back: [[140,0,0],[shut+60,1.5,0],[open,1.5,0],[open+460,0,0]], charm: [shut,.35] }
  },
  // Down in front, the rump wags, and up again.
  wiggle: ({ joy, by, hold }) => {
    const wags = 3+Math.round(joy*2), beat = by(150,120), up = 260+wags*beat, wag = by(4,7)
    return { ms: up+hold+560, turn: [[40,-34],[up+hold,null]], pose: [[0,'crouch'],[110,'peer'],[up,'crouch'],[up+110,'sit']],
      face: [[0,'track'],[120,'wide'],[up+90,'smile'],[up+hold,'soft']], charm: [up+80,1],
      back: [[up,0,0],[up+170,0,0,0,.95,by(1.05,1.12)],[up+400,0,0]],
      wag: { at: 200, ms: wags*beat+60, power: wag, hz: 500/beat },
      tail: [...list(wags).map((i): [number, number] => [250+i*beat, i%2 ? 15 : -15]), [up+60,0]], raise: [[up-40,0],[up+260,1],[up+hold*.7+270,1],[up+hold+520,0]],
      head: [[up,0,1],[up+190,0,-by(3,6),0,0,6],[up+420,1,0,by(1,5)],[up+hold+500,0,0]], ear: [[120,-10],[up,-10],[up+160,8],[up+380,0]], otherEar: [[120,-10],[up,-10],[up+210,8],[up+430,0]] }
  },
  // Both front paws up, one a little after the other.
  cheer: ({ joy, by, hold }) => {
    const times = joy > .7 ? 2 : 1, high = by(27,38), wide = by(5,13), late = between(20,130), beat = 390, end = 130+times*beat
    const paw = (lag: number): Beat[] => [...list(times).flatMap((i): Beat[] => [[130+lag+i*beat,0,0],[310+lag+i*beat,wide,-high*(i ? .8 : 1),0,0,6],[beat+lag+i*beat,wide,-high*(i ? .74 : .92),0,0,6]]), [end+lag+200,0,0]]
    return { ms: end+hold+420, turn: [[40,between(-22,10)],[end+hold,null]], paw: paw(0), otherPaw: paw(late), pads: [[180,0],[310,.9],[end,.7],[end+190,0]], otherPads: [[180+late,0],[310+late,.9],[end+late,.7],[end+190+late,0]],
      face: [[0,'wide'],[230,'smile'],[end+hold,'soft']], charm: [320,.9],
      head: [[140,0,2],[330,1,-by(2,5),by(2,6)],[end,-1,1,-3],[end+hold+380,0,0]], back: [[140,0,0,0,1.05,.93],[340,0,0,0,.95,by(1.06,1.12)],[end+60,0,0,0,1.03,.96],[end+300,0,0]],
      ear: [[330,-7],[end+60,0]], otherEar: [[400,-7],[end+130,0]], tail: [[260,0],[520,10],[end+140,-9],[end+hold+360,0]], raise: [[160,0],[540,.8],[end+hold*.5,.8],[end+hold+380,0]] }
  },
}
/** All times of a clip times `slow`. Tail and either ear come in when they like. */
function played(clip: Clip, slow: number, late: Partial<Record<keyof Clip, number>>): Clip {
  const out: Record<string, unknown> = { ...clip, ms: Math.round(clip.ms*slow) }
  for (const key of ['head','back','eyes','ear','otherEar','paw','otherPaw','pads','otherPads','tail','curl','raise','face','near','far','pose','turn','lead'] as const)
    if (clip[key]) out[key] = (clip[key] as Beats).map(([at, ...rest]) => [Math.min(out.ms as number, at!*slow+(late[key] ?? 0)), ...rest])
  if (clip.hop) out.hop = clip.hop.map(([at, ms, high]) => [at*slow, ms*slow, high])
  if (clip.wag) out.wag = { ...clip.wag, at: clip.wag.at*slow, ms: clip.wag.ms*slow, hz: clip.wag.hz/slow }
  out.own = [0, (clip.ms-420)*slow] // to you, not to the pointer
  if (clip.charm) out.charm = [clip.charm[0]*slow, clip.charm[1]]
  return out as Clip
}

export type Party = { name: string, side: number, clip: Clip }
let before: string[] = []
// An ordinary task and a long one draw from different ideas. A double click may get any.
const pools = { any: Object.keys(ideas), small: ['bounce', 'patter', 'proud', 'wink', 'wiggle'], big: ['hop', 'twirl', 'cheer', 'bounce'] }
export type Size = keyof typeof pools
/** Never the same idea as the last two times. */
export function party(size: Size = 'any'): Party {
  const names = pools[size].filter(name => !before.includes(name)), name = names[Math.floor(between(0, names.length))]
  before = [name, ...before].slice(0, 2)
  const joy = size === 'big' ? between(.7, 1) : size === 'small' ? between(0, .75) : Math.random(), hold = between(120, 450)
  const clip = ideas[name]({ joy, hold, by: (low, high) => low+(high-low)*clamp(joy+between(-.15,.15), 0, 1) })
  const tail = between(0, 110)
  return { name, side: Math.random() < .5 ? -1 : 1, clip: played(clip, between(.92, 1.1), { ear: between(0, 60), otherEar: between(0, 90), tail, raise: tail, curl: tail }) }
}
/** The party of an animal with ideas of its own, each made from how much joy there is and how slow it goes. `base` is for all of
 *  them. Never the same idea twice in a row. */
export function partyOf<Name extends string>(ideas: Record<Name, (joy: number, slow: number) => Clip>, pools: Record<Size, Name[]>, base: Partial<Clip> = {}) {
  let before = ''
  return (size: Size = 'any'): Party => {
    const names = pools[size].filter(name => name !== before), name = names[Math.floor(between(0, names.length))]
    before = name
    const joy = size === 'big' ? between(.6, 1) : size === 'small' ? between(0, .6) : Math.random()
    return { name, side: Math.random() < .5 ? -1 : 1, clip: { ...base, ...ideas[name](joy, between(.94, 1.08)), own: [0, Infinity] } }
  }
}
