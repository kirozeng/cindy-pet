// What a duck does. It rolls from one foot to the other, and when it is all too much it holds its head. Beats as in clips.ts.
import type { BackBeat, Beat, Clip, Moves } from './clips.ts'
import { list } from './dogClips.ts'
import { PONDER_MS } from '../scenes.ts'
import { between } from './math.ts'
import { partyOf } from './party.ts'
import { patience, type Stance } from './stances.ts'

// ————— What it is all made of —————
const FOREVER = Infinity
/** Which way it sits while it sleeps. */
export const NAP = -72
/** The same beats for both wings, one of them a little later. */
const wings = (beats: Beat[], late = 0): Partial<Clip> => ({ paw: beats, otherPaw: late ? beats.map(([at, ...rest]) => [at+late, ...rest] as Beat) : beats })
/** Out to the sides, up and down. */
const flaps = (at: number, times: number, beat: number, high: number): Beat[] => [[at,0,0], ...list(times).flatMap((i): Beat[] => [[at+i*beat+beat*.5,20,-26*high,0,0,15],[at+(i+1)*beat,20,2,0,0,13]]), [at+times*beat+240,0,0]]
/** Held a little away from the body, to keep its balance. */
const spread = (from: number, to: number, much = 1): Beat[] => [[from,0,0],[from+150,10*much,-6*much,0,0,7*much],[to,10*much,-6*much,0,0,7*much],[to+260,0,0]]
/** Open and shut, so many times. */
const quack = (at: number, times: number, much: number, gap = 210): [number, number][] => list(times).flatMap((i): [number, number][] => [[at+i*gap,much],[at+i*gap+110,0]])
/** The tail goes from side to side by itself, up in the air. */
const waggle = (at: number, ms: number, power = 4): Partial<Clip> => ({ swish: { at, ms, power, hz: 6 }, raise: [[at-120,0],[at+60,.8],[at+ms-160,.8],[at+ms+200,0]] })
/** Down, up past its height, and settled. */
const pop = (at: number, much: number): BackBeat[] => [[at,0,0],[at+90,0,0,0,1+.08*much,1-.12*much],[at+250,0,0,0,1-.04*much,1+.07*much],[at+420,0,0,0,1+.02*much,1-.02*much],[at+600,0,0]]
/** Left, right, left, on the spot: each foot comes up as the body rolls over the other one. */
const tread = (at: number, times: number, beat: number, much: number): Required<Pick<Clip, 'foot' | 'otherFoot' | 'back'>> => {
  const feet = (odd: number): Beat[] => [[at,0,0], ...list(times).filter(i => i%2 === odd).flatMap((i): Beat[] => [[at+i*beat,0,0],[at+(i+.45)*beat,0,-5*much,0,0,1],[at+(i+.95)*beat,0,0]])]
  return { foot: feet(0), otherFoot: feet(1), back: [[at,0,0], ...list(times).map((i): BackBeat => [at+(i+.45)*beat,(i%2 ? 2 : -2)*much,0,(i%2 ? 6 : -6)*much,1,1.02]), [at+(times+.3)*beat,0,0]] }
}
/** What the head does meanwhile: it stays level, and nods with every step. */
const bobs = (at: number, times: number, beat: number, much: number): Beat[] => [[at,0,0], ...list(times).flatMap((i): Beat[] => [[at+(i+.4)*beat,0,-1.4*much,(i%2 ? -4 : 4)*much,0,3*much],[at+(i+.9)*beat,0,1.6*much,0,0,-4*much]]), [at+(times+.6)*beat,0,0]]
/** Feet up in the air, one against the other. */
function paddle(at: number, times: number, beat: number, much = 1): Pick<Clip, 'foot' | 'otherFoot'> {
  const feet = (odd: number): Beat[] => [[at,0,0], ...list(times).map((i): Beat => [at+(i+.5)*beat,0,(i%2 === odd ? -4.4 : 2.2)*much,0,0,(i%2 === odd ? 2 : -1)*much]), [at+(times+.8)*beat,0,0]]
  return { foot: feet(0), otherFoot: feet(1) }
}
/** One wing out and then the other, in time. */
function bends(at: number, n: number, beat: number): Partial<Clip> {
  const wing = (odd: number): Beat[] => [[at,0,0], ...list(n).map((i): Beat => i%2 === odd ? [at+(i+.5)*beat,18,-18,0,0,13] : [at+(i+.5)*beat,7,-3,0,0,4]), [at+(n+.8)*beat,0,0]]
  return { paw: wing(0), otherPaw: wing(1) }
}

// ————— What it does by itself —————
/** Off to one side and back again, its whole weight on one foot at a time. */
const waddle = (): Clip => {
  const beat = 270, far = 5, n = 4, from = 260, back = from+n*beat+420, end = back+n*beat
  // Step `i` of a walk that begins at `at`: one foot goes ahead, the other stays behind by as much as the body moves on.
  const feet = (odd: number): Beat[] => [from, back].flatMap(at => [[at,0,0] as Beat, ...list(n).flatMap((i): Beat[] => i%2 === odd
    ? [[at+(i+.45)*beat,0,-5.5,0,0,1],[at+(i+1)*beat,0,0,0,0,i === n-1 ? 0 : far*.9]] : [[at+(i+1)*beat,0,0,0,0,i === n-1 ? 0 : -far*.5]]), [at+(n+.8)*beat,0,0] as Beat])
  const roll = [from, back].flatMap(at => [...list(n).map((i): BackBeat => [at+(i+.5)*beat,i%2 ? -2.6 : 2.6,0,i%2 ? -7 : 7,1,1.03]), [at+(n+.6)*beat,0,0] as BackBeat])
  const nod = [from, back].flatMap(at => [...list(n).map((i): Beat => [at+(i+.5)*beat,0,i%2 ? -1 : 0,i%2 ? 6 : -6,0,2]), [at+(n+.6)*beat,0,0] as Beat])
  return { ms: end+700, own: [0,end+300], oneWay: true, turn: [[0,-72],[back-300,72],[end+150,null]], face: [[0,'alert'],[from,'soft'],[back-260,'wide'],[back+60,'smile'],[end+300,'soft']],
    go: [[from,0],...list(n).map((i): [number, number] => [from+(i+1)*beat,-far*(i+1)]),[back,-far*n],...list(n).map((i): [number, number] => [back+(i+1)*beat,-far*(n-i-1)])],
    foot: feet(0), otherFoot: feet(1), back: [[120,0,0,0,1.05,.93],...roll,[end+260,0,0,0,1.05,.93],[end+430,0,0]], head: [[110,0,2],...nod,[end+600,0,0]],
    ...wings([[120,0,0],[from,7,-3,0,0,2],[end,7,-3,0,0,2],[end+300,0,0]]) }
}
/** Both wings to its head, and it turns over what it just heard. To one side, to the other, and it is none the wiser. */
const daze = (): Clip => {
  const hold: Beat = [0,8,-34,0,0,31], at = (ms: number): Beat => [ms, ...hold.slice(1)] as Beat
  return { ms: 4300, own: [0,4000], oneWay: true, turn: [[0,-10],[3700,null]], face: [[0,'wide'],[900,'alert'],[1850,'rest'],[1950,'alert'],[3300,'rest'],[3420,'wide'],[3800,'soft']],
    paw: [[150,0,0],[500,13,-22,0,0,16],at(720),at(3350),[3520,14,-20,0,0,12],[3800,0,0]], otherPaw: [[190,0,0],[540,13,-22,0,0,16],at(760),at(3350),[3520,14,-20,0,0,12],[3840,0,0]],
    head: [[140,0,2],[420,0,-1],[760,0,3.5,0,0,4],[1000,0,3.5,0,0,4],[1500,-1.5,3.5,-15,0,5],[2050,-1.5,3.5,-13,0,5],[2600,1.5,3.5,15,0,5],[3150,1.5,3.5,13,0,5],[3450,0,-2,0,0,4],[3800,0,1],[4200,0,0]],
    back: [[140,0,0,0,1.04,.94],[560,0,0,0,.98,1.03],[1000,0,0],[1500,-1.5,0],[2050,-1.5,0],[2600,1.5,0],[3150,1.5,0],[3450,0,0,0,.97,1.05],[3700,0,0,0,1.03,.97],[4100,0,0]], tongue: [[700,.45],[3400,0]] }
}
// Busy with itself, a head only goes a quarter of the way its body turns. With its back to you that would wring its neck, so the
// yaw in these head beats takes it along: it looks where it stands, and back over a shoulder at most.
/** Water off a duck's back: the shake runs from its head down to its tail, and the tail goes on for a while by itself. */
const shakeOff = (): Clip => ({ ms: 2700, own: [0,2400], oneWay: true, turn: [[0,-40],[980,-116],[2350,null]], pose: [[0,'crouch'],[190,'sit']],
  shake: { at: 260, ms: 860, power: 6.5, hz: 6 }, wag: { at: 420, ms: 800, power: 2, hz: 6 }, swish: { at: 1250, ms: 1050, power: 4, hz: 6 },
  face: [[0,'soft'],[200,'squint'],[290,'rest'],[1180,'wide'],[1330,'smile'],[2350,'soft']], head: [[120,0,3],[330,0,-2,0,0,6],[980,0,-1,0,0,3],[1260,0,2,0,-62,-3],[1450,0,-1,0,-60,3],[1750,0,0,2,-40,2],[2350,0,0,0,-58,1],[2670,0,0]],
  ...wings([[200,0,0],[360,8,-5],[1080,8,-5],[1300,0,0]]), raise: [[1150,0],[1300,.8],[2200,.8],[2500,0]],
  back: [[130,0,0,0,1.07,.9],[330,0,0,0,.97,1.04],[1120,0,0],[1280,0,0,0,1.06,.92],[1470,0,0,0,.98,1.03],[1700,0,0]] })
/** The bill goes through its own feathers: the breast first, then under a wing that makes room. */
const preen = (): Clip => {
  const nibble = (at: number, yaw: number, y: number, pitch: number, roll = 0): Beat[] => list(4).map((i): Beat => [at+i*95,0,y+(i%2 ? -1.2 : 1.2),roll,yaw+(i%2 ? -3 : 3),pitch+(i%2 ? 3 : -3)])
  return { ms: 3300, own: [0,2900], turn: [[0,-20],[1020,14],[2650,null]], face: [[0,'soft'],[260,'squint'],[420,'rest'],[1150,'squint'],[1400,'rest'],[2350,'smile'],[2900,'soft']],
    head: [[200,0,-1,0,0,4],...nibble(430,0,3,-34),[1080,0,-3,0,20,2],...nibble(1420,60,2,-26,4),...nibble(1800,65,3,-28,4),[2420,0,-3,0,10,6],[2650,0,1,0,0,-2],[3150,0,0]],
    tongue: [...quack(430,3,.35,130),...quack(1430,6,.35,130)], paw: [[1000,0,0],[1300,13,-9,0,0,11],[2250,13,-9,0,0,11],[2550,0,0]],
    back: [[250,0,0],[450,0,0,0,1.03,.96],[1000,0,0],[1400,-1.4,0,-2],[2200,-1.4,0,-2],[2600,0,0]], ...waggle(2420,560,3.4) }
}
/** Dips its bill, then tips it up to swallow. Twice. */
const sip = (): Clip => ({ ms: 2900, own: [0,2500], oneWay: true, turn: [[0,-28],[2350,null]], pose: [[0,'crouch'],[120,'peer'],[620,'sit'],[1180,'peer'],[1680,'sit']], face: [[0,'track'],[520,'soft'],[720,'smile'],[1130,'track'],[1600,'soft'],[1780,'smile'],[2450,'soft']],
  head: [[120,0,0],[330,0,1,0,0,-24],[520,0,1,0,0,-22],[800,0,-3,0,0,24],[1040,0,-3,0,0,22],[1390,0,1,0,0,-24],[1580,0,1,0,0,-22],[1860,0,-3,0,0,25],[2150,0,-3,0,0,23],[2450,0,1,0,0,-3],[2800,0,0]],
  tongue: [[290,.3],[360,0],[440,.3],[510,0],...quack(820,2,.25,130),[1350,.3],[1420,0],[1500,.3],[1570,0],...quack(1890,2,.25,130)], ...waggle(2080,620,3) })
/** A wing and the foot below it stretched out behind, then both wings up over its back. */
const stretch = (): Clip => ({ ms: 3100, own: [0,2700], oneWay: true, turn: [[0,-52],[2450,null]], pose: [[0,'sit'],[1500,'stand'],[2200,'crouch'],[2350,'sit']], face: [[0,'soft'],[260,'squint'],[420,'rest'],[1300,'squint'],[1620,'rest'],[2250,'wide'],[2450,'soft']],
  paw: [[160,0,0],[520,13,6,0,0,-13],[1150,14,7,0,0,-14],[1420,0,0],[1560,3,-4],[1850,12,-46,0,0,2],[2150,11,-44,0,0,0],[2450,0,0]], otherPaw: [[1450,0,0],[1590,3,-4],[1880,12,-46,0,0,2],[2150,11,-44,0,0,0],[2480,0,0]],
  foot: [[160,0,0],[520,4,-2.4,0,0,-13],[1150,4,-2.4,0,0,-14],[1400,0,0]], head: [[150,0,2],[520,-2,-1,-5,0,3],[1150,-2,-1,-6,0,4],[1480,0,2,0,0,-3],[1850,0,-2,0,0,12],[2150,0,-2,0,0,10],[2400,0,2,0,0,-3],[2900,0,0]],
  back: [[160,0,0],[520,-2,0,-5],[1150,-2,0,-6],[1450,0,0,0,1.05,.93],[1850,0,0,0,.97,1.03],[2150,0,0],...pop(2250,.8)], tongue: [[1640,-1],[2120,0]], ...waggle(2420,500,3) })
/** Up on one foot, for no reason at all. */
const oneLeg = (): Clip => ({ ms: 3600, own: [0,3100], face: [[0,'soft'],[500,'smile'],[2500,'wide'],[2950,'soft']], turn: [[0,-14],[3050,null]], foot: [[200,0,0],[480,-2,-9,0,0,2],[2450,-2,-9,0,0,2],[2640,0,0]],
  back: [[200,0,0],[500,-3,0,-5],[1100,-2.4,0,-3],[1700,-3.2,0,-6],[2300,-2,0,-2],[2480,-4,0,-9],[2650,0,0],...pop(2660,.7).slice(1)], head: [[200,0,0],[520,1,-1,5],[1100,0,-1,2],[1700,1,-1,6],[2300,0,-1],[2480,2,-2,10],[2700,0,2],[3200,0,0]], ...wings(spread(2300,2640,1.6)) })
/** Here is my tail, and look what it can do. */
const tailShow = (): Clip => ({ ms: 2500, own: [0,2200], oneWay: true, turn: [[0,-118],[1950,null]], face: [[0,'soft'],[420,'smile'],[1950,'soft']], head: [[60,0,0],[420,0,0,0,-62,2],[720,0,0,0,-60,2],[1000,0,-1,3,-38,3],[1560,0,-1,3,-38,3],[1950,0,0,0,-58],[2280,0,1],[2460,0,0]], ...waggle(520,1250,4.4), back: [[420,0,0],[620,0,0,0,1.04,.95],[1700,0,0,0,1.04,.95],[2050,0,0]], ...wings(spread(480,1650,.6)) })
/** Neck up, one way, the other way. All quiet. */
const lookout = (): Clip => ({ ms: 2700, own: [0,2300], turn: [[0,-20],[2250,null]], face: [[0,'alert'],[2000,'soft']], head: [[160,0,2],[420,0,-5,0,-34,4],[1000,0,-5,0,-34,4],[1300,0,-5,0,36,4],[1900,0,-5,0,36,4],[2200,0,1,0,0,-3],[2600,0,0]], back: [[160,0,0,0,1.04,.94],[420,0,0,0,.97,1.05],[1900,0,0,0,.97,1.05],[2250,0,0]], tongue: quack(2000,2,.6,190) })
const fidget = (): Clip => {
  const roll = Math.random()
  return roll < .13 ? waddle() : roll < .25 ? preen() : roll < .37 ? sip() : roll < .48 ? shakeOff() : roll < .6 ? tailShow() : roll < .71 ? stretch() : roll < .82 ? lookout() : roll < .93 ? oneLeg() : daze()
}

// ————— Going to sleep and waking —————
// Its head rests on its shoulder, above the wing, and the whole face is to be seen. It comes down there from above.
/** A yawn, one look round, and down it goes. */
const bed = (): Clip => ({ ms: 3300, own: [0,FOREVER], oneWay: true, pose: [[0,'crouch'],[900,'sleep']], turn: [[0,-50],[900,NAP]], face: [[0,'droopy'],[190,'rest']], tongue: [[150,-1],[640,0]],
  head: [[150,0,2],[380,0,-4,-4,0,16],[640,0,-3,3,0,12],[900,0,-4,0,0,16],[1250,0,-7,0,0,20],[2050,0,-5,0,0,16],[2950,0,0]], back: [[150,0,0,0,1.04,.95],[380,0,0,0,.98,1.03],[900,0,0]], ...wings([[900,0,0],[1200,5,2,0,0,2],[2100,5,2,0,0,2],[3050,0,0]]) })
/** The first `ms` of waking: the head comes up from the wing before it turns. */
const out = (ms: number): { head: Beat[], paw: Beat[] } => ({ head: [[0,0,0],[ms,0,-6,0,0,18],[ms+260,0,-4,0,0,9]], paw: [[0,0,0],[ms*.6,5,2,0,0,2],[ms+260,4,0,0,0,2]] })

// ————— What it answers with —————
const duckReactions: Moves['reactions'] = {
  // On its toes for whatever is up there, wings helping.
  stand: () => ({ ms: 2100, pose: [[0,'crouch'],[150,'stand'],[1450,'crouch'],[1620,'sit']], oneWay: true, turn: [[100,-28],[1500,null]], face: [[0,'alert'],[260,'wide'],[1250,'alert'],[1650,'soft']],
    head: [[130,0,3],[360,0,-2,0,0,12],[800,1,-2,5,0,12],[1300,-1,-2,-4,0,10],[1560,0,2],[2000,0,0]], ...wings(flaps(300,5,170,.8)), back: [[120,0,0,0,1.07,.9],[350,0,0,0,.97,1.04],[600,0,0],...pop(1540,.7)] }),
  extend: stretch,
  shake: () => ({ ms: 2500, own: [0,2200], oneWay: true, pose: [[0,'sleep'],[420,'crouch'],[620,'sit']], turn: [[420,-44],[2000,null]], face: [[0,'rest'],[330,'squint'],[700,'soft'],[940,'rest'],[1700,'wide'],[1900,'smile'],[2300,'soft']],
    head: [...out(330).head,[800,0,1],[1000,0,-2,0,0,6],[1650,0,-1],[1800,0,2,0,0,-3],[2050,0,-1],[2400,0,0]], shake: { at: 940, ms: 720, power: 6.5, hz: 6 }, ...waggle(1660,640), paw: [...out(330).paw,[860,0,0],[1000,8,-5],[1560,8,-5],[1780,0,0]], otherPaw: [[860,0,0],[1000,8,-5],[1560,8,-5],[1780,0,0]],
    back: [[700,0,0],[860,0,0,0,1.06,.92],[1000,0,0,0,.98,1.03],[1600,0,0],...pop(1640,.6).slice(1)] }),
  rouse: () => ({ ms: 1500, own: [0,1200], oneWay: true, pose: [[0,'sleep'],[250,'sit']], face: [[0,'rest'],[240,'squint'],[460,'wide'],[700,'rest'],[790,'alert'],[1150,'soft']],
    head: [...out(210).head,[640,0,1,0,0,-2],[850,0,0,9],[1100,0,0,7],[1420,0,0]], paw: [...out(210).paw,[700,0,0]], shake: { at: 620, ms: 300, power: 3.4, hz: 6.4 }, back: [[250,0,0],[520,0,0,0,.97,1.05],[760,0,0,0,1.03,.97],[1000,0,0]], ...waggle(900,420,3) }),
  // Treads the ground until it fits, and sinks into it.
  nest: () => ({ ms: 1900, own: [0,1800], ...tread(120,5,210,.8), pose: [[1150,'crouch']], face: [[0,'soft'],[700,'sleepy'],[1300,'squint'],[1700,'sleepy']], head: [[120,0,0],[500,0,2,0,-12,-12],[950,0,2,0,12,-12],[1250,0,-1,0,0,3],[1480,0,2],[1850,0,0]], ...waggle(1200,460,2.6) }),
  nod: () => ({ ms: 1900, own: [0,1400], face: [[0,'sleepy'],[420,'droopy'],[660,'rest'],[1010,'wide'],[1500,'soft']], head: [[320,0,2,2,0,-5],[640,0,5,4,0,-13],[940,0,7,6,0,-20],[1080,0,-3,-3,0,10],[1300,0,1],[1750,0,0]], back: [[500,0,0],[930,0,0,0,1.04,.94],[1080,0,0,0,.96,1.06],[1320,0,0]], tongue: [[1040,.6],[1180,0]], ...wings([[1000,0,0],[1110,9,-7,0,0,6],[1420,0,0]]) }),
  groom: () => Math.random() < .5 ? shakeOff() : preen(),
  // Off it swims, in its sleep.
  dream: () => ({ ms: 1700, tail: [[250,0],[420,8],[560,-7],[700,7],[840,-5],[1100,0]], otherPaw: [[300,0,0],[480,2,-2],[640,0,0],[800,2,-1.6],[1000,0,0]], back: [[200,0,0],[500,0,0,0,1.02,1.02],[900,0,0]] }),
  lick: sip,
  lean: () => ({ ms: 910, face: [[180,'soft'],[520,'smile']], head: [[260,4,-2,9],[710,4,-2,9],[910,0,0]], back: [[260,1.4,0,3],[710,1.4,0,3],[900,0,0]] }),
  peek: () => ({ ms: 1100, head: [[0,4,-2,9],[390,1,-1,15],[800,1,-1,13],[1080,0,0]], far: [[0,'rest'],[500,'squint'],[850,'soft']], near: [[0,'squint'],[190,'wide'],[850,'soft']], tongue: quack(460,1,.5) }),
  // Chin up, eyes shut: there, exactly there.
  trust: () => ({ ms: 1750, own: [0,1450], head: [[0,3,-1,6],[420,4,-3,10,0,9],[900,-1,-2,-5,0,9],[1250,0,1],[1700,0,0]], face: [[0,'squint'],[215,'smile'],[1400,'soft']], back: [[300,0,0],[620,0,0,0,.98,1.05],[1250,0,0]], ...waggle(520,760,3) }),
  // That is enough. It puffs up and turns away, and looks back out of the corner of an eye.
  flinch: () => ({ ms: 1700, own: [0,1400], face: [[0,'rest'],[200,'squint'],[520,'focus'],[1350,'soft']], turn: [[60,-46],[1150,null]], head: [[150,-5,3,-8],[420,-4,0,-5,-16,6],[900,-3,0,-4,18,4],[1250,-2,0],[1650,0,0]], back: [[140,-3,0,0,1.06,.9],[380,-2,0,0,1.07,1.02],[1050,-2,0,0,1.05,1],[1450,0,0]], ...wings([[60,0,0],[190,12,-10,0,0,8],[420,7,-3,0,0,3],[1000,7,-3,0,0,3],[1350,0,0]]), tongue: quack(460,2,.7,220) }),
  cheek: () => ({ ms: 1350, own: [160,1000], head: [[300,5,-1,12],[520,3,0,8],[740,5,0,13],[1000,3,0,6],[1300,0,0]], face: [[0,'soft'],[170,'smile'],[1050,'soft']], back: [[200,0,0],[420,2,0,2],[900,2,0,2],[1250,0,0]], ...waggle(560,420,2.6) }),
  // The wing on that side comes up: under here, please.
  back: () => ({ ms: 1800, own: [120,1450], face: [[120,'wide'],[460,'smile'],[1400,'soft']], head: [[130,1,1],[400,1,-1,5,42,2],[1150,1,-1,7,38,2],[1500,0,0,0,8],[1780,0,0]], back: [[250,0,0],[520,-1.6,0,-4,.98,1.05],[1150,-1.6,0,-4,1,1.02],[1500,0,0]], paw: [[180,0,0],[480,17,-24,0,0,12],[700,18,-19,0,0,12],[920,17,-25,0,0,12],[1150,17,-20,0,0,12],[1500,0,0]], ...waggle(1180,420,3) }),
  // A whole row of little swings, and a look at who did that.
  tail: () => ({ ms: 1700, own: [120,1400], face: [[60,'wide'],[640,'smile'],[1400,'soft']], ...waggle(150,980,4.4), head: [[90,0,-3],[420,1,-1,5,44,0],[1000,1,-1,5,42,0],[1350,0,0],[1680,0,0]], back: [[60,0,0],[200,0,0,0,.97,1.07],[420,0,0,0,1.03,.97],[620,0,0]], tongue: quack(240,1,.7) }),
  // Straight up, all feathers.
  startle: () => ({ ms: 1250, face: [[60,'wide'],[700,'alert'],[1000,'soft']], hop: [[130,190,5]], head: [[80,0,2],[220,-3,-4,-5,0,8],[560,-2,-2,-4,0,4],[900,0,1],[1200,0,0]], back: [[80,0,0,0,1.06,.9],[210,-1,0,0,.95,1.08],[380,0,0,0,1.06,.92],[560,0,0,0,.98,1.03],[900,0,0]], ...wings([[60,0,0],[190,21,-25,0,0,14],[330,20,-4,0,0,13],[470,17,-16,0,0,11],[640,9,-4,0,0,6],[1000,0,0]]), tongue: [[110,.9],[330,0]] }),
  pass: () => ({ ms: 1050, face: [[80,'track'],[380,'wide'],[720,'soft']], head: [[120,-2,0,-3],[330,4,-1,10],[620,3,0,7],[1000,0,0]], back: [[140,0,0],[340,2,0,3],[620,1.4,0,2],[950,0,0]], tongue: quack(420,1,.55) }),
  search: () => ({ ms: 1700, face: [[0,'alert'],[1250,'soft']], eyes: [[145,1.8,0],[520,1.8,0],[780,-1.8,0],[1150,-1.6,0],[1400,0,0]], head: [[140,0,2],[360,3,-5,4,16,4],[640,3,-5,4,16,4],[900,-3,-5,-4,-16,4],[1180,-3,-5,-4,-16,4],[1420,0,1],[1680,0,0]], back: [[140,0,0,0,1.04,.94],[360,0,0,0,.97,1.05],[1180,0,0,0,.97,1.05],[1500,0,0]], tongue: quack(1240,1,.6) }),
  // Lies down and looks: what have you got there?
  curious: () => ({ ms: 2000, face: [[150,'wide'],[1450,'soft']], head: [[150,-1,1,-4],[400,4,-1,24,0,2],[560,4,-1,20,0,2],[950,4,-1,20,0,2],[1180,-1,-1,-17,0,2],[1450,-1,-1,-15,0,2],[1700,0,1],[1950,0,0]], back: [[150,-1,0],[420,2,0,4],[950,2,0,4],[1200,-1,0,-3],[1450,-1,0,-3],[1800,0,0]], tongue: quack(620,1,.45) }),
  // There you are! One wing in the air.
  return: () => ({ ms: 1500, face: [[60,'wide'],[420,'smile'],[1200,'soft']], paw: [[140,0,0],[330,19,-34,0,0,14],[480,26,-26,0,0,14],[630,17,-36,0,0,14],[780,26,-26,0,0,14],[930,18,-34,0,0,14],[1250,0,0]], head: [[140,0,2],[330,-2,-2,-6,0,5],[900,-2,-2,-5,0,5],[1200,0,1],[1450,0,0]], back: [[140,0,0,0,1.04,.95],[330,-1.4,0,-2,.98,1.04],[900,-1.4,0,-2],[1250,0,0]], tongue: quack(380,2,.8,230) }),
  farewell: () => ({ ms: 1550, face: [[80,'track'],[620,'soft'],[1000,'smile'],[1350,'soft']], eyes: [[105,2.4,0],[900,2,0],[1250,0,0]], head: [[260,3,-1,5,10],[900,3,-1,4,10],[1250,0,1],[1500,0,0]], otherPaw: [[200,0,0],[430,18,-32,0,0,14],[600,25,-25,0,0,14],[770,18,-32,0,0,14],[940,25,-25,0,0,14],[1250,0,0]], back: [[200,0,0],[450,1.4,0,3],[940,1.4,0,3],[1300,0,0]] }),
  hesitate: () => ({ ms: 1400, face: [[150,'alert'],[420,'wide'],[1050,'soft']], ...tread(140,3,230,.7), head: [[200,1,2,6],[480,-1,0,-6],[760,1,1,5],[1050,0,-1],[1350,0,0]] }),
  // mascot.ts cuts this short at the catch. Wings back, neck out.
  spring: () => ({ ms: 440, turn: [[0,22]], pose: [[0,'crouch']], face: [[0,'focus'],[260,'wide']], head: [[120,-1,2,0,0,-3],[270,5,-3,5,0,6],[440,5,-3,5,0,6]], back: [[110,-1.6,0,0,1.08,.86],[280,4,0,0,.96,1.05],[440,4,0]], ...wings([[80,0,0],[250,18,-22,0,0,10],[440,17,-20,0,0,10]]), tongue: [[240,.7]] }),
  // Snap. And what a chew that is.
  caught: () => ({ ms: 1900, own: [200,1500], face: [[0,'wide'],[170,'smile'],[1500,'soft']], ...wings([[0,17,-20,0,0,10],[220,14,-4,0,0,8],[460,0,0]]), head: [[0,5,-3,5,0,6],[200,2,4,0,0,-16],...list(4).map((i): Beat => [340+i*130,0,i%2 ? 0 : 2.4,i%2 ? 3 : -3,0,i%2 ? 0 : -6]),[960,0,-3,5,0,12],[1300,0,-2,5,0,10],[1600,0,1],[1880,0,0]], back: [[0,4,0],[210,1,0,0,1.08,.88],[420,0,0,0,.98,1.03],[700,0,0]], tongue: [[0,.7],[150,0],...quack(340,3,.4,150),...quack(1000,1,.7)], ...waggle(840,760) }),
  // Too far. Both wings go round to stay on its feet, and then it has to think about that.
  miss: () => ({ ms: 2100, turn: [[0,22],[900,null]], face: [[0,'wide'],[820,'rest'],[920,'alert'],[1500,'soft']], head: [[0,5,-3,5,0,6],[200,5,2,12,0,-8],[440,-3,-1,-9,0,5],[680,2,0,7],[950,0,1],[1250,0,-1,-11],[1600,0,-1,-9],[2050,0,0]], back: [[0,4,0],[200,7,0,12],[440,-3,0,-8],[680,2,0,4],[900,0,0]],
    paw: [[0,17,-20,0,0,10],[180,21,2,0,0,13],[330,20,-26,0,0,14],[480,21,2,0,0,13],[630,19,-22,0,0,13],[780,12,0,0,0,8],[1050,0,0]], otherPaw: [[0,17,-20,0,0,10],[150,20,-28,0,0,14],[300,21,2,0,0,13],[450,20,-26,0,0,14],[600,21,0,0,0,13],[780,14,-10,0,0,9],[1050,0,0]], otherFoot: [[120,0,0],[280,2,-6],[560,0,0]], tongue: [[0,.7],[120,.9],[420,0]] }),
  brake: () => ({ ms: 1050, head: [[0,3,-1],[170,-4,1,-6,0,7],[400,-1,2,0,0,-3],[950,0,0]], face: [[0,'wide'],[420,'rest'],[540,'alert'],[850,'soft']], back: [[0,3,0],[110,-3,0,-6,1.06,.9],[330,-1,0,0,.97,1.04],[700,0,0]], ...wings([[0,10,-10,0,0,8],[130,18,-14,0,0,20],[330,17,-10,0,0,18],[700,0,0]]), tongue: [[60,.7],[260,0]] }),
  // Off the ground: a flap or two before it gives in.
  lift: () => ({ ms: 1150, face: [[0,'wide'],[600,'alert'],[950,'soft']], ...wings([[190,0,0],[300,8,-30,0,0,4],[420,8,4,0,0,2],[540,8,-26,0,0,4],[670,6,4,0,0,2],[800,4,-12,0,0,2],[1050,0,0]]), head: [[120,0,-2],[400,0,1],[700,0,0]], tongue: quack(90,2,.85,230) }),
  grip: () => ({ ms: 1050, face: [[0,'wide'],[700,'alert']], ...wings([[100,0,0],[240,8,-24],[380,8,2],[520,8,-20],[800,0,0]]), head: [[160,0,2,-4],[380,0,0,4],[700,0,0]] }),
  brace: () => ({ ms: 510, face: [[0,'wide'],[240,'focus']], head: [[140,0,-2,0,0,5],[510,0,0]], ...wings([[0,0,0],[110,4,-10],[230,4,4],[350,3,-8],[510,0,0]]) }),
  soft: () => ({ ms: 1250, back: [[70,0,0,0,1.09,.84],[270,0,0,0,.97,1.05],[470,0,0,0,1.02,.98],[700,0,0]], head: [[90,0,3],[290,0,-2,0,0,4],[500,0,1],[720,0,0]], face: [[0,'wide'],[240,'smile'],[950,'soft']], ...wings([[0,10,-12,0,0,8],[220,8,-4,0,0,6],[460,0,0]]), ...waggle(440,520,3.4) }),
  // Plump. It sits there for a moment, and shakes itself back into shape.
  firm: () => ({ ms: 2500, own: [0,2200], pose: [[0,'crouch'],[240,'sit']], face: [[0,'rest'],[210,'wide'],[800,'rest'],[1500,'smile'],[2200,'soft']], back: [[80,0,0,0,1.15,.72],[300,0,0,0,.95,1.08],[500,0,0,0,1.03,.96],[700,0,0]], head: [[90,0,5,0,0,-6],[310,0,-3,0,0,6],[540,0,1],[780,0,-1,0,0,4],[1480,0,1],[1750,0,-1],[2300,0,0]],
    ...wings([[0,12,-14,0,0,9],[110,20,4,0,0,12],[330,12,-8,0,0,8],[560,0,0],[740,0,0],[880,8,-5],[1350,8,-5],[1560,0,0]]), shake: { at: 800, ms: 680, power: 6, hz: 6 }, ...waggle(1480,640), tongue: [[40,.8],[230,0]] }),
  keyWake: (nap = 'light') => {
    const deep = nap === 'dream' || nap === 'deep', hold = deep ? 190 : 130, up = hold+190, ms = deep ? 1250 : 1000
    return { ms, pose: [[0,'sleep'],[hold,'sit']], face: [[0,'rest'],[hold,'squint'],[hold+70,deep ? 'wide' : 'alert'],[up+330,'rest'],[up+410,'track']], head: [...out(hold).head,[up+260,0,2,0,0,-4],[up+440,0,-1],[ms-40,0,0]], paw: [...out(hold).paw,[up+300,0,0]], back: [[hold,0,0],[up,0,0,0,.96,1.07],[up+180,0,0,0,1.04,.95],[up+380,0,0]], shake: { at: up+180, ms: 320, power: deep ? 5 : 3.4, hz: 6.4 }, tongue: [[hold+60,.7],[up+60,0]] }
  },
  // So fast! Its head goes along, up and down.
  keys: () => ({ ms: 1300, face: [[0,'track'],[500,'wide'],[1000,'track']], head: [[100,0,-2,0,0,4],[220,0,3,3,0,-5],[340,0,-2,0,0,4],[460,0,3,-3,0,-5],[580,0,-2,0,0,4],[700,0,3,3,0,-5],[840,0,-2,0,0,4],[1000,0,1],[1280,0,0]], ...wings(spread(150,820,.7)), ...waggle(300,620,3) }),
  pause: () => ({ ms: 1450, face: [[0,'track'],[270,'sleepy'],[520,'wide'],[1100,'soft']], head: [[300,1,-1,16],[460,1,-1,13],[900,1,-1,13],[1150,0,1],[1400,0,0]], back: [[300,1,0,3],[900,1,0,3],[1200,0,0]], tongue: quack(620,1,.5) }),
  // On it: up tall, left, right, left, and a firm nod.
  begin: (_, low) => { const at = low ? 420 : 180; return { ms: at+1550, oneWay: true, turn: [[60,-14],[at+1100,null]], face: [[0,'track'],[at-60,'wide'],[at+820,'focus'],[at+1200,'track']], ...tread(at,3,210,.9),
    head: [[at-60,0,3],[at+120,0,-3,3,0,6],[at+340,0,-1,-3,0,4],[at+560,0,-3,3,0,6],[at+760,0,4,0,0,-14],[at+980,0,-2,0,0,4],[at+1400,0,0]], ...wings([[at,0,0],[at+170,9,-7,0,0,4],[at+650,9,-7,0,0,4],[at+820,0,0]]), ...waggle(at+800,480,3.2) } },
  noted: () => ({ ms: 1050, oneWay: true, turn: [[40,-22],[700,null]], face: [[0,'track'],[150,'soft'],[300,'smile'],[750,'soft']], head: [[130,0,-3,0,0,7],[330,0,4,0,0,-14],[560,0,-1,0,0,3],[1000,0,0]], back: [[330,0,0,0,1.03,.96],[600,0,0]], tongue: quack(420,1,.6) }),
  wait: () => ({ ms: 1580, face: [[120,'wide'],[1100,'soft']], eyes: [[200,0,1.6],[900,0,1.6],[1200,0,0]], head: [[160,0,-1],[360,1,2,8,0,-9],[900,1,2,8,0,-9],[1200,0,-1],[1540,0,0]], ...wings(spread(300,800,.6)) }),
  // Lies down towards the cursor and thinks along. Halfway through it all gets too much for a moment.
  ponder: () => ({ ms: PONDER_MS, caret: true, pose: [[0,'crouch'],[140,'peer'],[3300,'crouch'],[6050,'peer'],[PONDER_MS-500,'sit']], face: [[0,'track'],[320,'alert'],[3400,'wide'],[3900,'alert'],[4600,'rest'],[4700,'alert'],[5750,'soft'],[6400,'alert'],[7400,'soft']],
    head: [[900,0,0],[1200,2,-1,13],[2000,2,-1,13],[2300,-2,-1,-12],[3100,-2,-1,-12],[3400,0,0],[3900,0,2],[4400,-1.5,2,-12],[5000,1.5,2,12],[5600,1.5,2,11],[5950,0,0],[6400,0,0],[6700,1,-1,9],[7200,1,-1,9],[PONDER_MS-120,0,0]],
    ...wings([[3350,0,0],[3650,13,-22,0,0,16],[3880,8,-34,0,0,31],[5550,8,-34,0,0,31],[5750,13,-18,0,0,12],[6050,0,0]], 50), tail: [[500,0],[900,10],[1500,-10],[2200,8],[3000,0],[6300,0],[6700,10],[7200,0]], tongue: [[3900,.4],[5500,0],...quack(6900,1,.45)] }),
  // Twice round after its own tail. It gets dizzy, and the tail is still behind it.
  chase: () => { const step = 170, n = 8, end = 130+n*step
    return { ms: end+1550, oneWay: true, spin: true, own: [0,end+1400], pose: [[0,'crouch'],[130,'crouch'],[end+120,'sit']], turn: [...list(n).map((i): [number, number] => [130+i*step,(i+1)*90]),[end,null]], lead: [[0,24],[130,46],[end-step,12],[end+60,null]], face: [[0,'wide'],[end-80,'alert'],[end+420,'rest'],[end+520,'alert'],[end+950,'smile'],[end+1350,'soft']],
      ...wings([[90,0,0],[280,13,-9,0,0,8],[end,13,-9,0,0,8],[end+330,0,0]]), head: [[end-60,0,-1],[end+120,3,2,11],[end+360,-3,1,-10],[end+600,2,1,7],[end+820,-1,0,-4],[end+1050,0,0]], back: [[90,0,0,0,1.05,.93],[300,0,0],[end+100,3,0,7,1.04,.95],[end+340,-3,0,-7],[end+580,2,0,4],[end+850,0,0]], tongue: [...quack(200,4,.6,230),[end+120,.4],[end+700,0]] } },
  // Over it goes, onto its behind, both feet in the air. They paddle as long as the finger stays.
  belly: () => ({ ms: 4300, own: [0,4100], oneWay: true, pose: [[0,'crouch'],[120,'catch']], turn: [[0,-12]], face: [[0,'wide'],[420,'smile'],[2500,'soft'],[2800,'smile']], ...wings([[100,0,0],[260,18,-20,0,0,12],[440,12,-2,0,0,8],[2000,12,-4,0,0,8],[4200,10,-2,0,0,6]]), ...paddle(620,12,270), head: [[120,0,3],[340,0,-3,0,0,6],[620,0,1],[1100,-1,0,-6],[1700,1,0,6],[2300,-1,0,-5],[2900,1,0,4],[3500,0,0]], back: [[120,0,0,0,1.06,.9],[340,0,0,0,.97,1.05],[560,0,0],[1100,-1.4,0,-2],[1700,1.4,0,2],[2300,-1.4,0,-2],[2900,0,0]], tongue: [[200,.8],[420,0],[900,.5],[2400,0]] }),
  hug: () => { const at = between(160,360), n = 4+Math.floor(between(0,3)), beat = between(150,185)
    return { ms: 2700, own: [0,2600], oneWay: true, pose: [[0,'catch']], turn: [[0,-12]], face: [[0,'smile'],[at+n*beat+300,'soft'],[at+n*beat+800,'smile']], ...wings([[0,10,-2,0,0,6],[at+100,16,-12,0,0,10],[at+300,13,0,0,0,9],[at+500,16,-12,0,0,10],[at+700,12,-2,0,0,8],[2600,10,-2,0,0,6]]), ...paddle(at,n,beat,1.25), head: [[at,0,0],[at+200,1,-2,7,0,6],[at+n*beat,1,-1,6,0,5],[at+n*beat+350,0,0]], back: [[at,0,0],[at+200,1,0,2],[at+450,-1,0,-2],[at+700,0,0]], tongue: [[at,.6],[at+n*beat,0]] } },
  // Sits there on its behind, feet up, warm and pleased.
  laze: () => { const how = Math.floor(between(0,3)), at = between(500,1000), slow = between(900,1250)
    return { ms: 5500, own: [0,5400], oneWay: true, pose: [[0,'catch']], turn: [[0,-12]], ...wings([[0,10,-2,0,0,6],[700,12,4,0,0,8],[5300,10,-2,0,0,6]]),
      face: how === 0 ? [[0,'soft'],[at,'droopy'],[at+200,'rest'],[at+1250,'sleepy'],[at+2600,'soft']] : how === 1 ? [[0,'smile'],[at+2200,'soft'],[at+2800,'smile']] : [[0,'soft'],[at,'wide'],[at+1300,'smile'],[at+2600,'soft']],
      tongue: how === 0 ? [[at+240,-1],[at+900,0]] : how === 2 ? quack(at+200,2,.5,240) : undefined,
      head: how === 0 ? [[300,0,0],[at+380,0,-2,-5,0,15],[at+850,0,-2,-4,0,11],[at+1300,0,2,3,0,-3],[at+2600,0,1,-3],[5300,0,0]] : how === 1 ? [[400,0,0],[400+slow,-1,0,-8,0,4],[400+slow*2,1,0,8,0,4],[400+slow*3,-1,0,-6,0,3],[5300,0,0]] : [[300,0,0],[at+200,1,-1,14],[at+1000,1,-1,14],[at+1400,-1,0,-6],[5300,0,0]],
      foot: [[300,0,0],[300+slow,1,-2],[300+slow*1.5,0,1],[300+slow*2.4,1,-2],[5200,0,0]], otherFoot: [[500,0,0],[500+slow,1,-2],[500+slow*1.8,0,1],[5200,0,0]], back: [[300,0,0],[300+slow,1.2,0,2],[300+slow*2.4,-1.2,0,-2],[5200,0,0]] } },
  // Rocks forward onto its feet.
  upright: () => ({ ms: 1700, own: [0,1400], pose: [[0,'crouch'],[260,'sit']], face: [[0,'wide'],[420,'rest'],[1000,'smile'],[1400,'soft']], ...wings([[0,10,-2,0,0,6],[170,18,-18,0,0,12],[360,7,-4],[860,7,-4],[1080,0,0]]), head: [[130,0,3,0,0,-5],[340,0,-2,0,0,5],[600,0,0],[1050,0,1],[1400,0,0]], back: [[130,0,0,0,1.07,.9],[340,0,0,0,.97,1.05],[600,0,0]], shake: { at: 420, ms: 560, power: 5, hz: 6 }, ...waggle(980,460,3.4) }),
}

const duckGreetings: Moves['greetings'] = {
  // Come on, then! From one foot to the other with its wings out.
  playful: { ms: 1750, own: [0,1400], turn: [[40,20],[1150,null]], face: [[0,'wide'],[260,'smile'],[1400,'soft']], ...tread(160,4,220,1.15), head: bobs(160,4,220,1.2), ...wings([[80,0,0],[250,19,-20,0,0,13],[380,19,-4,0,0,12],[510,19,-22,0,0,13],[640,19,-4,0,0,12],[770,19,-20,0,0,13],[900,17,-4,0,0,11],[1200,0,0]]), tongue: quack(220,3,.8,270), ...waggle(1060,440,3.4) },
  // Pushes its head up into the hand.
  nuzzle: { ms: 1400, own: [120,1150], head: [[120,0,2],[340,3,-3,9,0,7],[620,-1,-2,-5,0,6],[880,2,-3,7,0,7],[1100,0,1],[1360,0,0]], face: [[0,'soft'],[170,'smile'],[1150,'soft']], back: [[120,0,0,0,1.04,.95],[340,1,0,0,.98,1.04],[880,0,0,0,.98,1.03],[1200,0,0]], ...waggle(520,560,2.8) },
  // Against your hand with a cheek, and its whole body follows.
  cheek: { ms: 1600, own: [200,1300], head: [[160,-1,1,-3],[440,5,-1,14],[700,3,1,8],[950,5,-1,14],[1250,1,0,2],[1560,0,0]], face: [[0,'soft'],[260,'smile'],[1300,'soft']], back: [[160,-1,0],[440,2.2,0,5],[700,1.4,0,3],[950,2.2,0,5],[1300,0,0]], otherPaw: [[300,0,0],[520,9,-7,0,0,5],[1000,9,-7,0,0,5],[1300,0,0]], ...waggle(820,460,2.8) },
  // Nibbles at the finger: is that something to eat?
  sniff: { ms: 1500, head: [[130,-1,1],[330,5,1,4,0,-7],...list(6).map((i): Beat => [420+i*80,5+(i%2 ? .8 : -.8),1+(i%2 ? -1 : 1),4,0,-7+(i%2 ? 3 : -3)]),[1080,-1,-2,-5,0,6],[1460,0,0]], face: [[0,'track'],[200,'focus'],[920,'wide'],[1120,'soft']], back: [[330,2,0,2],[860,2,0,2],[1080,0,0]], tongue: [...quack(390,4,.4,130),...quack(1080,1,.6)] },
  // Treads in place for joy.
  knead: { ms: 1950, own: [0,1650], ...tread(120,6,210,1), head: bobs(120,6,210,1), face: [[0,'soft'],[170,'smile'],[1600,'soft']], ...wings(spread(120,1300)), ...waggle(1360,420,3) },
}
const duckPulses: Moves['pulses'] = {
  yawn: { ms: 1250, own: [0,1050], face: [[0,'droopy'],[190,'rest'],[1250,'rest']], tongue: [[150,-1],[760,0]], head: [[150,0,2,0,0,-3],[400,0,-3,-4,0,16],[700,0,-3,3,0,13],[980,0,1],[1240,0,0]], back: [[150,0,0,0,1.04,.95],[400,0,0,0,.98,1.04],[1000,0,0]], ...wings([[200,0,0],[440,7,-6,0,0,4],[720,7,-6,0,0,4],[1050,0,0]]) },
  typing: { ms: 620, face: [[0,'track'],[560,'track']], head: [[90,0,-1.4,0,0,2],[200,0,2.6,3,0,-4],[330,0,-1.2,0,0,2],[450,0,2.6,-3,0,-4],[610,0,0]] },
  listening: { ms: 1500, head: [[130,-1,1,-3],[360,2,-2,21,0,2],[520,2,-2,18,0,2],[1050,2,-2,18,0,2],[1250,0,0,-2],[1480,0,0]], face: [[60,'wide'],[1200,'soft']], back: [[130,0,0],[380,1.2,0,3],[1050,1.2,0,3],[1350,0,0]] },
  // Melts under the hand, comes up into it again, and the tail cannot keep still.
  affection: { ms: 2300, own: [80,2000], face: [[0,'soft'],[150,'squint'],[300,'smile'],[2000,'soft']], head: [[160,0,3,0,0,-4],[460,3,-2,10,0,7],[900,-1,1,-2],[1250,-3,-2,-10,0,7],[1700,0,1],[2250,0,0]], back: [[160,0,0,0,1.05,.92],[460,1.6,0,3,.98,1.04],[900,0,0,0,1.04,.94],[1250,-1.6,0,-3,.98,1.04],[1700,0,0,0,1.03,.96],[2200,0,0]], ...wings([[200,0,0],[500,6,1,0,0,3],[1500,6,1,0,0,3],[2000,0,0]]), ...waggle(700,1000,2.8) },
  'context-menu': { ms: 520, face: [[0,'wide'],[400,'soft']], head: [[120,0,-2,-5],[280,0,0,3],[500,0,0]], tongue: quack(70,1,.5) },
  // Down on its belly. Looks left, looks right, sighs. One foot taps.
  bored: { ms: 6400, own: [0,6400], pose: [[300,'crouch'],[650,'mope']], face: [[0,'sleepy'],[3000,'rest'],[3120,'sleepy']], eyes: [[1300,-2,0],[2500,-2,0],[3300,2,0],[4700,2,0],[5400,0,0]], head: [[800,0,0],[1300,-1,0,-5,-8],[2600,-1,0,-5,-8],[3300,1,0,5,8],[4700,1,0,5,8],[5300,0,0]], back: [[900,0,0],[2700,0,0],[2950,0,0,0,1.03,1.06],[3500,0,0,0,1.06,.9],[4300,0,0]], tail: [[4300,0],[4450,10],[4600,-9],[4750,8],[4950,0]], tongue: [[3350,.3],[3650,0]] },
  // There is something! Low, neck out, tail quivering.
  stalk: { ms: 900, face: [[0,'wide'],[800,'wide']], pose: [[0,'crouch'],[80,'peer'],[740,'sit']], head: [[250,1,1,3],[560,1,1,-3],[880,0,0]], wag: { at: 260, ms: 440, power: 2.2, hz: 5 }, tail: [[120,0],[230,-10],[350,10],[470,-10],[600,9],[760,0]] },
  brushed: { ms: 460, near: [[0,'rest'],[240,'soft']], head: [[110,-1.6,1,-5],[290,.5,0,2],[450,0,0]] },
  // Checks the work with its bill: peck, peck, and a look.
  work: { ms: 1640, face: [[0,'focus'],[1000,'wide'],[1400,'soft']], head: [[180,0,-2,0,0,4],[330,0,5,0,0,-20],[460,0,0,0,0,-4],[600,0,5,0,0,-20],[760,0,0,0,0,-4],[900,0,5,0,0,-20],[1120,1,-2,8,0,4],[1600,0,0]], back: [[330,0,0,0,1.03,.96],[1100,0,0]], tongue: quack(560,2,.4,300) },
}

// ————— While a task goes on —————
function duckStance(state: Stance, knocks = 0, again = false): Clip {
  if (state === 'running') {
    // Tail up, eyes on the work. Now and then it pecks at it, marches on the spot for a few steps or shakes its tail.
    const base: Clip = { ms: FOREVER, face: [[0,'focus']], raise: [[0,0],[480,.6]], back: [[0,0,0],[420,0,0,0,.98,1.03]] }
    if (!again) return base
    const now = Math.random(), still: BackBeat[] = [[0,0,0,0,.98,1.03]], held: [number, number][] = [[0,.6]]
    if (now < .4) return { ...base, raise: held, back: still, face: [[0,'focus'],[1000,'wide'],[1500,'focus']], head: [[120,0,-2,0,0,4],[260,0,5,0,0,-18],[390,0,0,0,0,-3],[530,0,5,0,0,-18],[660,0,0,0,0,-3],[800,0,5,0,0,-18],[1050,1,-1,9,0,2],[1400,1,-1,8,0,2],[1750,0,0]] }
    if (now < .75) { const march = tread(100,6,230,.9); return { ...base, raise: held, ...march, back: [...march.back.map(([at, x, y, roll]): BackBeat => [at,x,y,roll,.98,1.03])], head: bobs(100,6,230,.9), ...wings(spread(100,1500,.7)) } }
    return { ...base, raise: held, back: still, swish: { at: 200, ms: 900, power: 3.6, hz: 6 }, face: [[0,'focus'],[240,'smile'],[1100,'focus']] }
  }
  if (state === 'waiting') {
    // Over the edge, a look at the card, a look at you. To ask again it taps the card with its bill.
    const t = again ? 0 : 420, asks = list(knocks).map(i => t+240+i*360), end = t+240+knocks*360
    return { ms: FOREVER, own: [0,FOREVER], oneWay: true, pose: [[0,'ask']], turn: [[0,-18]], face: [[0,'wide']], eyes: [[0,0,0],[t,0,knocks ? 2.4 : 0],[end,0,knocks ? 2.4 : 0],[end+160,0,0]],
      head: [[t,0,0,7,0,-4], ...asks.flatMap((at): Beat[] => [[at+110,0,-2,3,0,4],[at+215,0,6,2,0,-26],[at+330,0,1,4,0,-10]]), [end+200,1,-1,13,0,2]],
      back: [[t,0,0], ...asks.flatMap((at): BackBeat[] => [[at+110,0,0,0,.99,1.02],[at+215,0,0,0,1.03,.96],[at+340,0,0]])], tongue: knocks ? quack(end+160,1,.6) : undefined,
      ...wings([[t,0,0],[t+200,6,-3,0,0,5]]) }
  }
  if (state === 'failed') {
    // Both wings to its head first. Then it sinks down flat, and they slide to the ground beside it.
    if (again) return { ms: FOREVER, own: [0,FOREVER], oneWay: true, pose: [[0,'mope']], turn: [[0,-24]], face: [[0,'sorry']], worry: [[0,1]], eyes: [[0,0,-.9]], head: [[0,0,0,5,0,-4]] }
    return { ms: FOREVER, own: [0,FOREVER], oneWay: true, pose: [[0,'sit'],[2250,'crouch'],[2450,'mope']], turn: [[0,-10],[2250,-24]], face: [[0,'wide'],[900,'alert'],[1500,'rest'],[1600,'alert'],[2200,'rest'],[2600,'sorry']], worry: [[400,0],[900,1]], eyes: [[2600,0,0],[3000,0,-.9]],
      ...wings([[120,0,0],[400,13,-22,0,0,16],[600,8,-34,0,0,31],[2100,8,-34,0,0,31],[2350,13,-14,0,0,10],[2750,0,0]], 40), head: [[140,0,2],[560,0,3,0,0,4],[1000,-1.5,3.5,-12,0,4],[1600,1.5,3.5,12,0,4],[2050,0,3],[2350,0,-1,0,0,3],[2800,0,1,5,0,-7],[3200,0,0,5,0,-4]], tongue: [[420,.5],[2100,0]], back: [[140,0,0,0,1.04,.94],[560,0,0],[2250,0,0],[2420,0,0,0,.98,1.03],[2780,0,0,0,1.06,.92],[3150,0,0]] }
  }
  return { ms: FOREVER, own: [0,FOREVER], oneWay: true, turn: [[0,-20]], face: [[0,'smile']], tongue: [[0,.6]], raise: [[0,.8]], ...wings([[0,18,-24,0,0,14]]), head: [[0,0,-2,5,0,5]] }
}
const duckRecover = (): Clip => ({ ms: 2500, own: [0,1900], oneWay: true, pose: [[0,'mope'],[420,'crouch'],[620,'sit']], turn: [[0,-24],[1700,null]], worry: [[0,1],[300,1],[800,0]], face: [[0,'sorry'],[330,'rest'],[700,'rest'],[1400,'wide'],[1700,'soft']], eyes: [[0,0,-.9],[500,0,0]],
  head: [[0,0,0,5,0,-4],[420,0,2],[700,0,-2,0,0,6],[1350,0,1],[1650,0,-1],[2300,0,0]], shake: { at: 760, ms: 620, power: 5.4, hz: 6 }, ...wings([[620,0,0],[780,7,-4],[1280,7,-4],[1500,0,0]]), back: [[420,0,0,0,1.05,.93],[700,0,0,0,.98,1.03],[1000,0,0]], ...waggle(1400,520,3.4) })

// ————— Pleased. Drawn once when it begins, as in party.ts —————
type Idea = 'parade' | 'flutter' | 'whirl' | 'hurray' | 'dance' | 'splash' | 'song'
const ideas: Record<Idea, (joy: number, slow: number) => Clip> = {
  /** A round of the stage. */
  parade: () => ({ ...waddle(), ...waggle(2960,420,3.4) }),
  /** Off the ground, wings going, over and over. */
  flutter: (joy, slow) => {
    const times = joy > .6 ? 3 : 2, air = 330*slow, beat = air+150, end = 230+times*beat, tuck: Beat[] = [[230,0,0],...list(times).flatMap((i): Beat[] => [[230+i*beat+air*.5,1,-3],[230+i*beat+air,0,0]])]
    return { ms: end+1000, turn: [[0,-24],[end+450,null]], pose: [[0,'crouch'],[200,'sit']], hop: list(times).map(i => [230+i*beat,air,(7+4*joy)*(1-i*.12)]), face: [[0,'focus'],[190,'wide'],[420,'smile'],[end+650,'soft']], tongue: [...list(times).flatMap((i): [number, number][] => [[250+i*beat,.9],[250+i*beat+air*.7,0]])],
      ...wings([[130,0,0],[220,9,4,0,0,5],...list(times).flatMap((i): Beat[] => { const t = 230+i*beat; return [[t+air*.28,20,-28,0,0,15],[t+air*.52,20,0,0,0,13],[t+air*.78,20,-26,0,0,15],[t+air,18,2,0,0,12]] }),[end+250,0,0]]), foot: tuck, otherFoot: tuck,
      head: [[190,0,4,0,0,-4],...list(times).flatMap((i): Beat[] => [[230+i*beat+air*.5,0,-2,i%2 ? -7 : 7,0,8],[230+(i+1)*beat-60,0,3,0,0,-4]]),[end+260,0,-1,4,0,5],[end+900,0,0]], back: [[180,0,0,0,1.09,.86],...list(times).flatMap((i): BackBeat[] => [[230+i*beat+air*.4,0,0,0,.95,1.06],[230+(i+1)*beat-60,0,0,0,1.09,.86]]),[end+170,0,0,0,.97,1.05],[end+380,0,0]], ...waggle(end+160,560) }
  },
  /** Once around on its heels with both wings out. */
  whirl: (joy, slow) => {
    const n = (joy > .8 ? 2 : 1)*4, step = 175*slow, end = 130+n*step
    return { ms: end+1150, spin: true, pose: [[0,'crouch'],[130,'sit'],[end,'crouch'],[end+130,'sit']], turn: [...list(n).map((i): [number, number] => [130+i*step,(i+1)*90]),[end,null]], lead: [[0,20],[130,40],[end-step,12],[end+60,null]], face: [[0,'wide'],[end-150,'smile'],[end+850,'soft']], tongue: [[end-40,.8],[end+500,0]],
      ...wings([[80,0,0],[260,22,-15,0,0,15],[end,22,-15,0,0,15],[end+170,20,-26,0,0,15],[end+480,0,0]]), head: [[end-60,0,-1],[end+120,0,3,0,0,-5],[end+330,0,-2,7,0,7],[end+800,0,-1,-3,0,3],[end+1100,0,0]], back: [[80,0,0,0,1.06,.91],[260,0,0],...pop(end,.9)], ...waggle(end+420,540) }
  },
  /** Both wings up, left and right. Hurray! */
  hurray: (joy, slow) => {
    const n = 3+Math.round(joy*2), beat = 250*slow, end = 200+n*beat, way = tread(200,n,beat,1.1)
    return { ms: end+1000, turn: [[0,-20],[end+450,null]], ...way, face: [[0,'wide'],[230,'smile'],[end+600,'soft']], tongue: quack(240,n,.85,beat), ...wings([[110,0,0],[260,18,-34,0,0,16],...list(n).map((i): Beat => [200+(i+.95)*beat,i%2 ? 16 : 24,i%2 ? -38 : -26,0,0,16]),[end+300,0,0]]), head: [[110,0,3],[300,0,-2,0,0,7],...list(n).map((i): Beat => [200+(i+.95)*beat,0,-1,i%2 ? -7 : 7,0,6]),[end+260,0,1],[end+900,0,0]], ...waggle(end+120,620) }
  },
  /** Shoulders, hips, tail, eyes shut. */
  dance: (joy, slow) => {
    const n = 4+Math.round(joy*2), beat = 290*slow, end = 160+n*beat
    return { ms: end+850, turn: [[0,-24],[end+400,null]], ...tread(160,n,beat,.9), swish: { at: 140, ms: end+120, power: 3.4, hz: 500/beat }, raise: [[100,0],[400,.8],[end,.8],[end+500,0]], face: [[0,'wide'],[230,'smile'],[end+500,'soft']], ...bends(160,n,beat), head: [[110,0,3],...list(n).map((i): Beat => [160+(i+.5)*beat,i%2 ? -2.6 : 2.6,i%2 ? -1 : 0,i%2 ? -12 : 12,0,5]),[end+160,0,-2,0,0,7],[end+750,0,0]], tongue: quack(end+60,2,.8,200) }
  },
  /** The shake, because why not. */
  splash: () => shakeOff(),
  /** Chest out, bill up, and everyone may hear it. */
  song: (joy, slow) => {
    const n = 3+Math.round(joy*2), gap = 260*slow, end = 420+n*gap
    return { ms: end+900, turn: [[0,-34],[end+350,null]], face: [[0,'soft'],[200,'squint'],[330,'rest'],[end,'smile'],[end+550,'soft']], tongue: quack(420,n,.95,gap), head: [[150,0,3,0,0,-4],[370,0,-3,0,0,15],...list(n).flatMap((i): Beat[] => [[430+i*gap,0,-4,i%2 ? -4 : 4,0,19],[430+(i+.55)*gap,0,-2,0,0,12]]),[end+200,0,1,0,0,-2],[end+800,0,0]], back: [[150,0,0,0,1.05,.93],[370,0,0,0,1,1.06],...list(n).flatMap((i): BackBeat[] => [[430+i*gap,0,0,0,.98,1.08],[430+(i+.55)*gap,0,0,0,1.02,1.02]]),[end+250,0,0]], ...wings([[200,0,0],[400,8,-5,0,0,1],[end,8,-5,0,0,1],[end+300,0,0]]), ...waggle(end+80,560) }
  },
}
const party = partyOf(ideas, { any: Object.keys(ideas) as Idea[], small: ['parade', 'dance', 'splash', 'song', 'hurray'], big: ['flutter', 'whirl', 'hurray', 'dance'] }, { oneWay: true })

/** Its habits and its ways of being pleased by name, for the development pages. */
export const duckActs: Record<string, () => Clip> = { waddle, daze, shakeOff, preen, sip, stretch, oneLeg, tailShow, lookout,
  ...Object.fromEntries(Object.entries(ideas).map(([name, idea]) => [name, () => idea(.9, 1)])) }

export const duckMoves: Moves = { reactions: duckReactions, greetings: duckGreetings, pulses: duckPulses, stance: duckStance, recover: duckRecover, party, bed, fidget,
  patience: (state, knocks) => state === 'running' ? between(7000, 12_000) : patience(state, knocks) }
