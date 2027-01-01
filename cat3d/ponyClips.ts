// What a pony does. It speaks with its hooves, its ears and its head, and the mane has the last word. It gets up front legs first,
// stamps when it wants something and has a mouth only while that is open: to call, to yawn and to nibble. Beats as in clips.ts.
import { PONDER_MS } from '../scenes.ts'
import type { BackBeat, Beat, Clip, Moves } from './clips.ts'
import { ears, list, steps } from './dogClips.ts'
import { between } from './math.ts'

type Steps = [number, number][]
/** What the round body does after a landing at `at`. */
export const settle = (at: number, much = 1): BackBeat[] => [[at,0,0,0,1+.09*much,1-.13*much],[at+170,0,0,0,1-.04*much,1+.06*much],[at+350,0,0,0,1+.02*much,1-.02*much],[at+540,0,0]]
/** The long tail swings to one side and the other, `n` times. */
export const swat = (at: number, n = 3, far = 15, ms = 260): Steps => [[at,0],...list(n).map((i): [number, number] => [at+(i+1)*ms,(i%2 ? -far : far)*(1-.12*i)]),[at+(n+1)*ms+60,0]]
/** The lips pick at something, `n` times. */
const nibble = (at: number, n: number, ms = 210): Steps => list(n).flatMap((i): Steps => [[at+i*ms,.34],[at+(i+.5)*ms,0]])
/** Calls, and the whole head trembles with it. */
export const whinny = (at: number, ms: number): Partial<Clip> => ({ tongue: [[at,-.9],[at+ms,0]], shake: { at: at-20, ms: ms+80, power: 1.3, hz: 5.6 } })
/** One hoof raps on the ground, `n` times. */
export const rap = (at: number, n: number, beat: number, high = 12): Beat[] => list(n).flatMap((i): Beat[] => [[at+i*beat,0,0],[at+(i+.45)*beat,1,-high,0,0,7],[at+(i+.75)*beat,0,0,0,0,3],[at+(i+1)*beat-10,0,0]])
/** One hoof scrapes the ground towards itself, `n` times. */
const scrape = (at: number, n: number, beat = 330): Beat[] => list(n).flatMap((i): Beat[] => [[at+i*beat,0,0,0,0,2],[at+i*beat+110,0,-10,0,0,9],[at+i*beat+200,0,0,0,0,8],[at+i*beat+300,0,0,0,0,-3]])

/** Nose down, and up with a swing: the mane flies over and falls back into place. Once to each side. */
export const toss = (slow: number): Clip => ({ ms: 2900*slow, own: [0,2500*slow], face: [[0,'soft'],[200*slow,'squint'],[420*slow,'rest'],[1500*slow,'smile'],[2450*slow,'soft']],
  head: ([[240,-2,4,8,14,-20],[330,-2,4,8,14,-20],[620,3,-4,-14,-26,20],[820,2,-2,-8,-14,8],[1020,2,4,-10,-16,-19],[1330,-3,-4,14,26,20],[1560,-1,-1,4,6,5],[1900,0,-1.5,0,0,8],[2700,0,0]] as Beat[]).map(([at, ...rest]): Beat => [at*slow, ...rest]),
  ...ears([[240*slow,26,.3],[600*slow,-8],[1020*slow,24,.3],[1320*slow,-10],[1800*slow,0]]), back: [[240*slow,0,0,0,1.03,.95],[600*slow,0,0,0,.97,1.05],[1020*slow,0,0,0,1.03,.95],[1330*slow,0,0,0,.97,1.05],[1800*slow,0,0]],
  tail: swat(300*slow, 4, 16, 320*slow), charm: [520*slow,1.1] })

// ————— Left to itself —————
/** One ear turns, and the other. Was that something? */
const flick = (): Clip => ({ ms: 1500, ear: [[0,0],[110,20],[330,16],[460,-10],[640,0]], otherEar: [[640,0],[760,-14],[900,18],[1160,14],[1320,0]], head: [[640,0,0],[800,0,-.6,-4,-4],[1250,0,-.4,-3,-3],[1480,0,0]] })
/** A fly. The tail goes after it, and a shiver over the flank. */
const fly = (): Clip => ({ ms: 1700, tail: swat(60, 4, 20, 230), wag: { at: 420, ms: 420, power: 1.3, hz: 8 }, ear: [[300,0],[400,18],[520,-8],[660,0]], face: [[0,'soft'],[420,'squint'],[820,'soft']], head: [[300,0,0],[480,0,.8,3,0,-3],[800,0,0]] })
/** Blows through its nose, and the head goes with it. */
const snort = (): Clip => ({ ms: 1500, face: [[0,'soft'],[220,'squint'],[700,'soft']], shake: { at: 330, ms: 300, power: 1.4, hz: 6 }, head: [[220,0,-2,0,0,6],[390,0,3,0,0,-12],[620,0,1.6,0,0,-7],[900,0,-.8,0,0,3],[1400,0,0]], back: [[220,0,0,0,1.02,1.03],[420,0,0,0,1.01,.95],[800,0,0]], ...ears([[220,-6],[400,14],[700,0]]), charm: [380,.4] })
/** Head down to the ledge, picks at what grows there, and looks up with its mouth full. */
const graze = (): Clip => ({ ms: 4300, own: [0,3900], oneWay: true, turn: [[0,-46],[3500,null]], pose: [[0,'crouch'],[130,'bow'],[1950,'stand'],[3250,'crouch'],[3390,'sit']], face: [[0,'track'],[300,'focus'],[900,'sleepy'],[2000,'soft']], tongue: [...nibble(620, 6),...nibble(2250, 4, 250)],
  head: [[130,0,2],[520,0,0,0,0,-4],...list(3).flatMap((i): Beat[] => [[640+i*420,1,0,3,0,-6],[850+i*420,-1,-.6,-3,0,-2]]),[1950,0,0,0,0,-4],[2200,0,-2,0,0,6],...list(4).map((i): Beat => [2340+i*250,i%2 ? -.6 : .6,-1,i%2 ? -2 : 2,0,3]),[3390,0,1.5],[3650,0,-.6],[4100,0,0]],
  ...ears([[420,10],[1900,8],[2150,-9],[3300,0]]), tail: swat(900, 4, 15, 300), back: [[2000,0,0],[2200,0,0,0,.98,1.03],[3300,0,0],[3430,0,0,0,1.05,.93],[3620,0,0,0,.98,1.03],[3900,0,0]] })
export const idles: Record<string, () => Clip> = { ears: flick, fly, snort, graze, toss: () => toss(1.06) }
export const fidget = () => { const at = Math.random(); return at < .3 ? flick() : at < .56 ? fly() : at < .76 ? snort() : at < .88 ? graze() : toss(1.06) }

/** From the ears back to the tail, standing square. The mane flies. */
const shakeOff = (): Clip => ({ ms: 2600, own: [0,2200], oneWay: true, turn: [[0,-44],[1950,null]], pose: [[0,'crouch'],[120,'stand'],[1830,'crouch'],[1960,'sit']], shake: { at: 420, ms: 1150, power: 6.5, hz: 3.4 }, wag: { at: 680, ms: 1040, power: 2, hz: 3.4 }, charm: [520,1.3],
  face: [[0,'soft'],[330,'squint'],[430,'rest'],[1480,'squint'],[1650,'wide'],[2050,'soft']], head: [[130,0,2],[400,0,3,0,0,-12],[1350,0,2.4,0,0,-9],[1620,0,-3,0,0,8],[1960,0,2],[2200,0,-1],[2550,0,0]], back: [[110,0,0,0,1.05,.93],[330,0,0],[1850,0,0],...settle(1970,.5)], tail: [[1500,0],[1700,-14],[1900,10],[2100,0]] })
/** Turns its neck and nibbles itself on the shoulder, where no hoof gets to. */
const itch = (): Clip => ({ ms: 2500, own: [0,2200], oneWay: true, turn: [[0,-20],[2050,null]], face: [[0,'track'],[260,'squint'],[520,'rest'],[1750,'soft']], tongue: nibble(560, 6, 190), head: [[140,0,-1],[460,3,4,10,34,-14],...list(6).map((i): Beat => [560+i*190,3+(i%2 ? .8 : -.8),4+(i%2 ? 1 : 0),10+(i%2 ? 3 : -2),34,-14-(i%2 ? 4 : 0)]),[1800,1,-1,2,8,3],[2350,0,0]],
  ear: [[300,0],[480,18,.2],[1700,14,.2],[1950,0]], otherEar: [[300,0],[480,8],[1700,8],[1950,0]], back: [[260,0,0],[480,-1.6,0,-2],[1700,-1.6,0,-2],[2050,0,0]], tail: swat(900, 3, 12, 280), charm: [500,.6] })

/** Stamps, springs to one side and the other, and stops with its head thrown up: now you! */
const play = (): Clip => {
  const leap = 1060, beat = 420, end = leap+3*beat
  return { ms: end+1300, own: [0,end+800], oneWay: true, turn: [[0,-46],[leap,-12],[leap+beat,-64],[leap+2*beat,-26],[end+700,null]], pose: [[0,'crouch'],[130,'stand'],[leap-130,'crouch'],[leap-10,'stand'],[end+420,'crouch'],[end+560,'sit']], hop: list(3).map(i => [leap+i*beat,310,10-i]), paw: [...scrape(280, 2),[960,0,0]],
    face: [[0,'alert'],[200,'focus'],[leap,'wide'],[leap+beat,'smile'],[end+900,'soft']], charm: [leap+beat,1.1], tail: swat(260, 9, 15, 250),
    head: [[130,0,2],[330,0,3,0,0,-14],[900,0,2.4,0,0,-12],[leap-80,0,2,0,0,-6],...list(3).flatMap((i): Beat[] => [[leap+i*beat+150,0,-3,i%2 ? -7 : 7,0,10],[leap+i*beat+340,0,2,0,0,-6]]),[end+190,0,-4,-6,-10,16],[end+420,0,-1,3,4,4],[end+600,0,1.6],[end+1150,0,0]],
    back: [[leap-90,0,0,0,1.08,.89],...list(3).flatMap((i): BackBeat[] => [[leap+i*beat+120,0,0,0,.96,1.06],[leap+i*beat+335,0,0,0,1.07,.9]]),[end+180,0,0,0,.97,1.04],[end+420,0,0],...settle(end+570,.6)], ...ears([[300,16,.2],[leap-60,10],...list(3).flatMap((i): Steps => [[leap+i*beat+150,-10],[leap+i*beat+340,12]]),[end+200,-10],[end+700,0]]) }
}
/** One long stretch of neck and back, and a yawn. */
const stretch = (): Clip => ({ ms: 3500, own: [0,3000], oneWay: true, turn: [[0,-52],[2700,null]], pose: [[0,'crouch'],[150,'sit'],[760,'stand'],[1180,'bow'],[1950,'stand'],[2480,'crouch'],[2620,'sit']], tongue: [[2060,-1],[2500,0]],
  face: [[0,'soft'],[200,'squint'],[700,'sleepy'],[1250,'rest'],[1900,'droopy'],[2040,'rest'],[2560,'wide'],[3000,'soft']], ...ears([[300,0],[560,-8],[1200,24,.3],[1850,18,.2],[2060,22,.3],[2560,-9],[2900,0]]), tail: [[760,0],[1200,10],[1700,-12],[2100,8],[2500,0]],
  head: [[320,0,2],[620,0,-2,0,0,6],[1180,0,0],[1450,0,0,0,0,2],[1850,0,0,0,0,0],[2200,0,-3,-4,0,16],[2480,0,-2,-2,0,10],[2660,0,2],[2900,0,-1,0,0,4],[3400,0,0]], back: [[320,0,0],[560,0,0,0,.96,1.05],[900,0,0],[1500,0,0,0,.95,1.05],[1950,0,0],[2200,0,0,0,.97,1.04],...settle(2620,.7)] })
/** Scrapes its bed together, once around on it, and down on folded legs. */
export const bed = (): Clip => {
  const from = 980, step = 290, end = from+4*step
  return { ms: end+1500, own: [0,end+1500], spin: true, pose: [[0,'crouch'],[130,'stand'],[end,'crouch'],[end+320,'sleep']], turn: [...list(4).map((i): [number, number] => [from+i*step,(i+1)*90]),[end,null]], lead: [[from-80,18],[from,30],[end-100,10],[end+80,null]], paw: [...scrape(230, 2),[900,0,0]],
    face: [[0,'sleepy'],[end+200,'droopy'],[end+640,'rest']], head: [[130,0,2],[330,0,3,0,0,-13],[880,0,2.4,0,0,-12],[end-60,0,2.4,0,0,-12],[end+240,0,0,0,0,-2],[end+400,0,-7],[end+660,0,-6,3,0,4],[end+1000,0,0],[end+1250,0,0]], back: [[end+320,0,0],[end+600,0,0,0,1.06,.92],[end+840,0,0,0,.98,1.03],[end+1150,0,0]], ...ears([[300,8],[end+400,6],[end+640,18,.2],[end+1100,0]]), charm: [end+500,.5] }
}

export const reactions: Moves['reactions'] = {
  // Up on its hind legs to whatever is above it.
  stand: () => ({ ms: 2330, oneWay: true, pose: [[0,'crouch'],[150,'ask'],[1600,'crouch'],[1760,'sit']], turn: [[90,-34],[1700,null]], face: [[90,'track'],[300,'wide'],[1500,'soft']], ...steps(520, 4, 230, 5, 2), tail: swat(400, 4, 11, 280),
    head: [[120,0,3,0,0,-4],[360,0,-3,0,0,10],[1480,0,-2,0,0,7],[1780,0,2],[2250,0,0]], back: [[120,0,0,0,1.07,.9],[360,0,0,0,.97,1.04],[1480,0,0],...settle(1770,.6)], ...ears([[100,12],[330,-11],[1450,-8],[1800,10],[2100,0]]), charm: [330,.8] }),
  extend: stretch,
  // Woken from its depths: front legs, hind legs, and a shake that sends the mane flying.
  shake: () => ({ ms: 2900, own: [0,2400], oneWay: true, turn: [[0,-46],[2150,null]], pose: [[0,'sleep'],[260,'sit'],[620,'stand'],[2050,'crouch'],[2180,'sit']], shake: { at: 830, ms: 1000, power: 7.5, hz: 3.8 }, wag: { at: 980, ms: 960, power: 3, hz: 3.8 }, charm: [900,1.3], tail: [[1850,0],[2000,-14],[2200,10],[2400,0]],
    face: [[0,'rest'],[180,'squint'],[480,'sleepy'],[760,'rest'],[1750,'squint'],[1950,'wide'],[2450,'soft']], head: [[260,0,2],[500,0,-2,0,0,6],[820,0,3,0,0,-12],[1680,0,2.4,0,0,-9],[1930,0,-3,0,0,8],[2190,0,2],[2450,0,-1],[2850,0,0]], back: [[260,0,0],[480,0,0,0,.97,1.04],[760,0,0],[2060,0,0],...settle(2190,.6)], ...ears([[150,0],[330,16],[560,-6],[800,0]]) }),
  // Only dozing: front legs up, ears up, there you are.
  rouse: () => ({ ms: 1700, own: [0,600], pose: [[0,'sleep'],[110,'sit']], face: [[0,'rest'],[120,'squint'],[280,'wide'],[700,'smile'],[1400,'soft']], tail: swat(500, 3, 13), ...ears([[60,0],[200,20,.3],[400,-12],[900,0]]),
    head: [[110,0,2],[330,0,-4,0,0,10],[560,0,1,0,0,-4],[800,0,-2,0,0,6],[1020,0,1,0,0,-4],[1600,0,0]], back: [[110,0,0,0,1.05,.93],[330,0,0,0,.95,1.08],[560,0,0,0,1.02,.98],[800,0,0]], charm: [300,.9] }),
  // Scrapes a place for itself.
  nest: () => ({ ms: 1700, own: [0,1700], pose: [[0,'crouch'],[120,'stand'],[1380,'crouch']], oneWay: true, turn: [[0,-46]], face: [[0,'track'],[200,'focus'],[1200,'sleepy']], paw: [...scrape(200, 3, 340),[1300,0,0]], ...ears([[120,0],[260,12],[1150,8],[1450,0]]), head: [[200,0,3,0,0,-13],[1180,0,3,0,0,-13],[1400,0,1,3,0,-3],[1700,0,0]], back: [[250,0,0,0,1.02,.99],[1180,0,0],[1420,0,0,0,1.05,.93],[1680,0,0]], tail: swat(300, 3, 11, 300) }),
  // Nods off where it is, as horses can, until its own head wakes it.
  nod: () => ({ ms: 1850, own: [0,1100], face: [[0,'sleepy'],[420,'droopy'],[660,'rest'],[1050,'wide'],[1550,'soft']], head: [[340,0,1.4,2,0,-5],[680,0,3,3,0,-12],[940,0,4,4,0,-17],[1100,0,-3,-3,0,10],[1290,0,1,0,0,-3],[1800,0,0]], ...ears([[300,0],[950,24,.3],[1110,-12],[1320,6],[1550,0]]), back: [[500,0,0],[930,0,0,0,1.04,.94],[1110,0,0,0,.96,1.06],[1360,0,0]], tail: [[1080,0],[1210,-13],[1380,8],[1560,0]], charm: [1100,.5] }),
  groom: () => Math.random() < .55 ? shakeOff() : itch(),
  // Gallops in its sleep, and calls someone, very quietly.
  dream: () => {
    const { paw, otherPaw } = steps(200, 10, 135, 2.4, 3)
    return { ms: 3200, paw, otherPaw, kick: { at: 260, ms: 1250, power: .35, hz: 3.7 }, ear: [[60,0],[190,18],[320,-5],[450,0],[1250,0],[1360,18],[1500,0]], otherEar: [[560,0],[680,16],[800,-4],[930,0]], tongue: [[1900,.34],[2080,0],[2180,.34],[2330,0]], shake: { at: 1880, ms: 480, power: .6, hz: 8 }, head: [[250,0,0],[420,0,-1,2],[700,0,0],[1050,0,-1,-2],[1400,0,0],[1900,0,-1,0,0,3],[2400,0,0]], tail: [[1000,0],[1150,-12],[1320,8],[1500,0]] }
  },
  // Chin up, upper lip up, eyes shut. What a remarkable smell.
  lick: () => ({ ms: 2150, own: [0,1800], face: [[0,'track'],[200,'squint'],[440,'rest'],[1450,'soft']], tongue: [[460,.55],[1250,0],[1500,.34],[1600,0]], head: [[200,0,1,0,0,-5],[560,0,-3,3,0,19],[860,0,-3,-3,0,17],[1200,0,-3,2,0,18],[1480,0,1,0,0,-5],[1750,0,0,0,0,2],[2100,0,0]], ...ears([[200,0],[520,20,.2],[1250,16,.2],[1500,-7],[1800,0]]), back: [[500,0,0,0,.98,1.03],[1250,0,0,0,.98,1.03],[1600,0,0]] }),
  // Leans its big cheek into the hand that has begun.
  lean: () => ({ ms: 910, face: [[60,'soft'],[260,'squint']], head: [[210,3,-1,9,0,4],[710,4,-1,11,0,4],[910,0,0]], ear: [[180,18,.2],[760,15,.2],[900,0]], back: [[240,2.4,0,1],[720,2.8,0,1],[910,0,0]] }),
  // Why did it stop? A push with the nose.
  peek: () => ({ ms: 1600, head: [[0,4,-1,11,0,4],[230,1,1,0,0,-6],[460,2,-4,4,0,13],[660,1,1,1,0,-5],[880,2,-4,5,0,13],[1120,0,0,2],[1480,0,0]], face: [[0,'squint'],[160,'wide'],[1150,'soft']], ...ears([[160,-10],[1000,-7],[1300,0]]), back: [[230,-1,0],[460,1.4,0,0,.98,1.03],[660,-1,0],[880,1.4,0,0,.98,1.03],[1300,0,0]], tail: swat(560, 3, 12, 240) }),
  // It goes on! The neck grows long and the eyes fall shut.
  trust: () => ({ ms: 2180, own: [0,1800], face: [[0,'squint'],[140,'rest'],[1550,'smile'],[1850,'soft']], ...ears([[140,24,.3],[1500,20,.25],[1800,0]]), tongue: nibble(620, 4, 220), head: [[0,3,-1,8],[330,4,-3,12,0,9],[720,2,1,6,0,2],[1100,4,-3,13,0,10],[1500,2,0,5,0,2],[2000,0,0]], back: [[330,2.4,0,2,.98,1.04],[720,1,0,0,1.02,.98],[1100,2.4,0,2,.98,1.04],[1750,0,0]], tail: swat(300, 5, 11, 300), charm: [340,.5] }),
  // Poked too often. Ears flat, looks away, stamps once.
  flinch: () => ({ ms: 1950, otherPaw: [[680,0,0],[830,1,-12,0,0,5],[940,0,0]], head: [[140,-5,2,-6],[420,-4,1,-4,-18,-3],[1250,-3,1,-3,-18,-2],[1650,0,0]], back: [[130,-2,0,0,1.07,.9],[380,-1,0,0,1.02,.97],[940,-1,0,0,1.04,.95],[1150,0,0],[1600,0,0]], ...ears([[100,34,.4],[1200,28,.35],[1600,0]]), worry: [[180,0],[420,.8],[1200,.8],[1550,0]], face: [[0,'rest'],[240,'alert'],[620,'focus'],[1300,'soft']], tail: [[120,18],[460,-12],[940,16],[1300,-6],[1600,0]] }),
  // A cheek is for leaning on. The lips look for something while it is there.
  cheek: () => ({ ms: 1800, own: [120,1500], face: [[0,'alert'],[130,'squint'],[340,'rest'],[1350,'smile'],[1550,'soft']], tongue: nibble(560, 4, 200), head: [[120,-2,0,-5],[340,5,-1,14,0,4],[650,3,0,10,0,2],[950,5,-1,15,0,5],[1350,2,0,6],[1780,0,0]], ear: [[200,20,.2],[1200,16,.2],[1500,0]], back: [[330,2.4,0],[1200,2,0],[1600,0,0]], charm: [330,.6] }),
  // Right there, on the withers! The neck stretches out and the lip begins to quiver.
  back: () => ({ ms: 2610, own: [0,2050], oneWay: true, turn: [[0,-58],[2100,null]], pose: [[0,'crouch'],[130,'stand'],[1900,'crouch'],[2040,'sit']], face: [[0,'alert'],[130,'squint'],[360,'rest'],[1800,'smile'],[2150,'soft']], tongue: nibble(560, 9, 140), crane: [[130,0,0],[520,6,-3],[1650,6,-3],[1950,0,0]], head: [[130,0,2],[480,0,-2,5,0,9],[900,0,-2,-5,0,8],[1350,0,-2,5,0,9],[1800,0,1],[2350,0,0]],
    back: [[130,0,0,0,1.06,.92],[400,0,0,0,.97,1.03],[1600,0,0,0,.97,1.03],...settle(2050,.5)], wag: { at: 420, ms: 1300, power: 1.8, hz: 4.6 }, ...ears([[130,0],[380,26,.3],[1650,22,.3],[1950,0]]), tail: swat(500, 5, 13, 270), charm: [300,.8] }),
  // Who was that? One whisk of the tail across whoever it was, and a look back.
  tail: () => ({ ms: 2200, own: [0,1600], face: [[0,'wide'],[700,'alert'],[1300,'soft']], oneWay: true, turn: [[60,-58],[1600,null]], lead: [[120,84],[1150,null]], head: [[70,0,-2],[330,0,1,4,0,-5],[950,0,1,6,0,-5],[1350,0,-1],[2100,0,0]], tail: [[40,-22],[200,26],[420,-24],[640,18],[860,-10],[1100,0]], ...ears([[80,18,.3],[420,20,.3],[900,-8],[1300,0]]), otherPaw: [[880,0,0],[1020,1,-11,0,0,5],[1130,0,0]], back: [[80,0,0,0,.96,1.06],[330,1,0],[1130,0,0,0,1.04,.95],[1500,0,0]], charm: [90,.8] }),
  // Off the ground on all four, lands with its legs apart, and blows.
  startle: () => ({ ms: 1750, oneWay: true, turn: [[0,-46],[1250,null]], pose: [[0,'stand'],[1050,'crouch'],[1180,'sit']], hop: [[30,290,11]], face: [[0,'wide'],[820,'alert'],[1250,'soft']], head: [[100,-2,-4,-3,0,12],[330,-2,2,0,0,-4],[520,0,-3,0,0,9],[780,0,-3,0,0,8],[880,0,2,0,0,-9],[1180,0,1],[1600,0,0]], shake: { at: 830, ms: 260, power: 1.4, hz: 6 }, ...ears([[90,-14],[330,16],[500,-12],[1000,-9],[1350,0]]), back: [[140,-1,0,0,.95,1.07],...settle(335,.9),[1060,0,0],...settle(1190,.4)], tail: [[60,0],[200,-16],[420,12],[700,0]], charm: [330,1.1] }),
  // The head goes after it, and both ears.
  pass: () => ({ ms: 1150, face: [[0,'wide'],[560,'alert'],[950,'soft']], head: [[70,-2,1],[260,4,-2,6,16,4],[620,3,-1,4,12,3],[860,0,0],[1150,0,0]], ...ears([[60,-12],[260,-14],[700,5],[950,0]]), back: [[240,2.2,0,0,1.02,.97],[600,1.4,0],[900,0,0]], tail: swat(260, 2, 13, 240) }),
  // Gone. Up with the head, and calls: one way, and the other.
  search: () => ({ ms: 2150, own: [0,1700], face: [[0,'alert'],[220,'wide'],[1750,'soft']], tongue: [[330,-.8],[720,0],[1030,-.8],[1420,0]], shake: { at: 320, ms: 1120, power: 1.1, hz: 5.6 }, head: [[260,3,-3,3,20,10],[720,3,-2,3,20,6],[960,-3,-3,-3,-20,10],[1420,-3,-2,-3,-20,6],[1750,0,-1],[2100,0,0]], ...ears([[180,-12],[720,-6],[1000,-12],[1420,-4],[1750,0]]), back: [[260,1.4,0,0,.97,1.04],[960,-1.4,0,0,.97,1.04],[1700,0,0]] }),
  // A call after you, and the ears go down.
  farewell: () => ({ ms: 2050, ...whinny(380, 520), face: [[0,'track'],[200,'wide'],[1600,'soft']], head: [[200,3,-3,3,14,9],[860,4,-2,4,15,5],[1350,3,1.6,5,8,-7],[2000,0,0]], ...ears([[130,-12],[820,-9],[1200,26,.3],[1650,20,.25],[2000,0]]), worry: [[900,0],[1200,.8],[1600,.8],[1900,0]], back: [[200,2,0,0,.97,1.05],[860,2,0],[1350,0,0,0,1.03,.95],[1900,0,0]], tail: swat(900, 2, 9, 320) }),
  // Head to one side. One ear to you, and one somewhere else.
  curious: () => ({ ms: 2900, own: [0,2600], face: [[0,'alert'],[260,'wide'],[1380,'rest'],[1480,'wide'],[2300,'soft']], head: [[140,0,-1,-4,0,4],[460,1,0,19,6,2],[700,1,0,16,6,2],[1500,1,0,16,6,2],[1700,1,-1,18,9,5],[2150,1,-1,17,9,4],[2400,0,-1,-3],[2800,0,0]], ear: [[300,0],[460,20],[1450,18],[1600,-8],[2200,-6],[2500,0]], otherEar: [[160,0],[330,-13],[2200,-10],[2550,0]], back: [[460,0,0],[700,-1,0,0,.99,1.02],[2200,-1,0],[2500,0,0]], tail: swat(1650, 2, 10), charm: [450,.4] }),
  // You are back!! Dances from one hoof to the other and tells everybody.
  return: () => ({ ms: 2300, oneWay: true, own: [0,1600], turn: [[0,-26],[1700,null]], ...whinny(260, 620), ...steps(140, 8, 160, 11, 4), hop: [[140,230,5],[460,230,5]], face: [[0,'wide'],[260,'rest'],[900,'smile'],[1900,'soft']], ...ears([[80,10],[260,-12],[900,-8],[1300,8],[1600,0]]), tail: swat(100, 7, 17, 220),
    head: [[90,0,3,0,0,-6],[270,0,-3,0,0,13],[880,0,-2,0,0,9],[1080,0,2,-4,0,-9],[1300,0,-2,4,0,9],[1520,0,1.4,-2,0,-6],[1800,0,-1,0,0,3],[2250,0,0]], back: [[90,0,0,0,1.06,.91],[250,0,0,0,.96,1.06],[1100,0,0],[1500,0,0]], charm: [180,1.1] }),
  // Shall I? One hoof forward, and back. The other, and back.
  hesitate: () => ({ ms: 1500, face: [[0,'alert'],[350,'wide'],[1200,'soft']], ...steps(200, 4, 230, 7, 6), head: [[200,0,1,3,0,-6],[430,0,-1,0,0,4],[660,0,1,-3,0,-6],[890,0,-1,0,0,4],[1450,0,0]], back: [[230,0,0,0,1.03,.97],[460,0,0],[690,0,0,0,1.03,.97],[920,0,0]], ear: [[120,-12],[460,12],[700,-10],[1250,0]], otherEar: [[120,-10],[460,-12],[700,14],[1250,0]] }),
  // Hindquarters under it, ears ahead. mascot.ts needs an answer after 380 ms.
  spring: () => ({ ms: 440, oneWay: true, turn: [[0,-44]], pose: [[0,'crouch']], face: [[0,'focus']], head: [[140,0,1,0,0,-6],[440,0,2,0,0,-9]], ...ears([[120,-10],[440,-13]]), back: [[140,0,0,0,1.04,.95],[440,-1,0,0,1.07,.91]], tail: [[120,-8],[440,12]] }),
  // Up, and both hooves come down in front of it. There.
  caught: () => ({ ms: 2100, own: [150,1650], oneWay: true, turn: [[0,-40],[1500,null]], pose: [[0,'crouch'],[40,'ask'],[400,'peer'],[1150,'crouch'],[1290,'sit']], hop: [[60,260,4]], face: [[0,'wide'],[400,'focus'],[720,'smile'],[1800,'soft']], head: [[170,0,-3,0,0,9],[440,0,-1,0,0,-5],[700,0,-2,7,0,7],[1000,0,-2,-6,0,7],[1300,0,1],[1500,0,-2,0,0,6],[2000,0,0]], ...ears([[160,16,.2],[420,-12],[700,0]]), back: [[180,0,0,0,.96,1.05],...settle(430,.9),[1160,0,0],...settle(1300,.5)], tail: swat(560, 4, 15, 240), charm: [420,1.1] }),
  // Right over it. It was here a moment ago.
  miss: () => ({ ms: 2250, own: [0,1800], oneWay: true, turn: [[0,-44],[1450,null]], pose: [[0,'crouch'],[50,'stand'],[420,'crouch'],[560,'stand'],[1300,'crouch'],[1440,'sit']], hop: [[60,320,12]], face: [[0,'wide'],[380,'rest'],[560,'wide'],[1800,'soft']], head: [[190,0,-3,0,0,9],[420,0,2,0,0,-6],[760,3,2,5,12,-10],[1060,-3,2,-5,-12,-10],[1340,0,-2,0,0,5],[1560,0,-1,11,0,2],[1850,0,-1,10,0,2],[2200,0,0]], ...ears([[180,14],[410,-12],[640,10],[850,-8],[1200,8],[1450,0]]), back: [[190,0,0,0,.96,1.06],...settle(400,.9),[1310,0,0],...settle(1450,.4)], tail: swat(500, 3, 12, 280), charm: [390,1.2] }),
  // All four hooves into the ground. Blows.
  brake: () => ({ ms: 1500, pose: [[0,'crouch'],[120,'sit']], face: [[0,'wide'],[800,'soft']], shake: { at: 640, ms: 260, power: 1.3, hz: 6 }, head: [[90,1.4,1,2,0,-5],[290,-2,-2,-3,0,9],[520,0,-1,0,0,4],[690,0,2,0,0,-9],[950,0,0],[1400,0,0]], back: [[70,2.4,0,0,1.06,.92],[260,-3,0,0,.97,1.05],[520,0,0]], ...ears([[80,16],[270,-12],[800,-6],[1100,0]]), tail: [[80,0],[260,-14],[460,9],[640,0]] }),
  // The ground is gone. All four legs look for it, and it says so.
  lift: () => ({ ms: 1200, face: [[0,'wide'],[900,'alert']], ...whinny(280, 480), ...ears([[80,18,.3],[300,-10],[800,0]]), charm: [65,1] }),
  // Never climbs, see the pose of that name.
  grip: () => reactions.brace(),
  brace: () => ({ ms: 510, face: [[0,'wide'],[240,'alert']], ...ears([[140,-14],[510,-10]]) }),
  soft: () => ({ ms: 1550, back: settle(70,1.1), head: [[90,0,3],[280,0,-3,0,0,7],[480,0,1,0,0,-3],[1000,0,-1,0,0,4],[1500,0,0]], face: [[0,'track'],[190,'soft'],[500,'smile'],[1250,'soft']], tail: swat(260, 3, 13, 250), ...ears([[60,16],[260,-10],[500,0]]), charm: [60,.7] }),
  // Down on folded legs, flat for a moment. Up front first, and shakes the dust off.
  firm: () => ({ ms: 3100, own: [500,2550], oneWay: true, turn: [[520,-44],[2350,null]], pose: [[0,'mope'],[560,'sit'],[860,'stand'],[2200,'crouch'],[2330,'sit']], shake: { at: 1120, ms: 920, power: 7.5, hz: 3.8 }, wag: { at: 1260, ms: 860, power: 2.8, hz: 3.8 }, face: [[0,'rest'],[260,'squint'],[460,'wide'],[1080,'rest'],[2000,'wide'],[2450,'soft']],
    back: [[70,0,0,0,1.12,.8],[260,0,0,0,.96,1.06],[460,0,0],[2210,0,0],...settle(2340,.6)], ...ears([[60,26,.3],[260,-10],[460,6],[650,0]]), head: [[90,0,1,0,0,-4],[280,0,-2,0,0,5],[560,0,0],[800,0,-2,0,0,6],[1110,0,3,0,0,-11],[1950,0,2.4,0,0,-8],[2160,0,-2,0,0,7],[2360,0,1],[2950,0,0]], charm: [70,1.2] }),
  // Woken by your keys. The deeper it slept, the higher it goes.
  keyWake: (nap = 'light') => {
    const deep = nap === 'dream' || nap === 'deep', early = nap === 'dozing', hold = nap === 'dream' ? 130 : deep ? 95 : early ? 30 : 55, air = deep ? 280 : early ? 180 : 230, land = hold+60+air, ms = deep ? 1050 : early ? 780 : 880
    return { ms, pose: [[0,'sleep'],[hold,'crouch'],[land+40,'sit']], hop: [[hold+60,air,deep ? 9 : early ? 3 : 6]], face: [[0,'rest'],[hold,'squint'],[hold+45,'wide'],[land+230,'track']], charm: [hold+80,deep ? .9 : .5],
      head: [[hold,0,2],[hold+150,0,-4,nap === 'dream' ? 7 : 3,0,11],[land,0,2,-2,0,-5],[land+190,0,-1,0,0,3],[ms,0,0]], back: [[hold,0,0,0,1.05,.92],[hold+150,0,0,0,.95,deep ? 1.08 : 1.05],[land+20,0,0,0,1.08,.88],[land+190,0,0,0,.97,1.04],[ms,0,0]], ...ears([[hold,0],[hold+130,-14],[land+30,16],[land+190,-7],[ms,0]]), tail: [[hold+60,0],[land,-15],[land+180,8],[ms,0]] }
  },
  // So many keys. Keeps time with its hooves.
  keys: () => ({ ms: 1300, face: [[0,'track'],[400,'alert'],[900,'track']], ...steps(80, 6, 170, 9, 4), head: [[200,1,1.4,4,3,-6],[420,-1,1.4,-4,-3,-6],[640,1,1.4,4,3,-6],[860,-1,1.4,-3,-2,-5],[1250,0,0]], ...ears([[120,-11],[900,-8],[1200,0]]) }),
  // Why did you stop? One ear stays with the keys.
  pause: () => ({ ms: 1600, face: [[0,'track'],[180,'alert'],[420,'wide'],[1300,'soft']], head: [[160,0,-2,-3,0,6],[460,1,0,16,0,3],[1080,1,0,15,0,3],[1350,0,-1,-2],[1600,0,0]], ear: [[150,-12],[460,18],[1000,14],[1300,0]], otherEar: [[150,-12],[1000,-10],[1350,0]], tail: swat(640, 2, 11) }),
  // Off we go! Up on its feet, a stamp to either side, chin on its chest.
  begin: () => ({ ms: 1880, oneWay: true, turn: [[40,-44],[1350,null]], pose: [[0,'crouch'],[120,'stand'],[1180,'crouch'],[1310,'sit']], hop: [[130,230,6]], ...steps(420, 4, 180, 14, 6), face: [[0,'wide'],[420,'focus'],[1250,'track']], ...ears([[90,10],[260,-13],[1250,-8],[1600,0]]), tail: swat(160, 5, 14, 230), head: [[100,0,3],[250,0,-3,0,0,11],[460,0,0,0,0,-7],[640,0,-1,3,0,-3],[820,0,0,-3,0,-7],[1100,0,-3,0,0,10],[1320,0,1.6],[1650,0,0]], back: [[100,0,0,0,1.07,.9],[250,0,0,0,.96,1.05],[400,0,0,0,1.04,.95],[600,0,0],[1190,0,0],...settle(1320,.6)], charm: [160,1] }),
  // Seen it. A deep nod, and the forelock falls over it.
  noted: () => ({ ms: 1350, oneWay: true, turn: [[40,-30],[1000,null]], face: [[0,'track'],[130,'soft'],[330,'rest'],[620,'smile'],[1050,'soft']], head: [[140,0,-3,0,0,10],[370,0,3,0,0,-16],[620,0,-2,0,0,7],[850,0,.6,0,0,-3],[1300,0,0]], ...ears([[130,-9],[360,14],[600,-4],[800,0]]), back: [[140,0,0],[370,0,0,0,1.03,.96],[620,0,0]], charm: [330,.5] }),
  // There is a question on the card. Raps twice: here!
  wait: () => ({ ms: 1760, face: [[0,'alert'],[300,'wide'],[1300,'soft']], paw: [...rap(150, 2, 290),[900,0,0]], head: [[180,0,-1,3,0,4],[380,0,1,2,0,-8],[520,0,-1,3,0,4],[670,0,1,2,0,-8],[930,1,-1,12,0,3],[1250,1,-1,11,0,3],[1600,0,0]], back: [[280,0,0],[380,0,0,0,1.03,.97],[520,0,0],[670,0,0,0,1.03,.97],[900,0,0]], ...ears([[150,-12],[1250,-9],[1500,0]]), tail: swat(900, 2, 10) }),
  // Counts it out on the ground with one hoof, like that famous horse. Thinks. Counts again, and nods: that is right.
  ponder: () => ({ ms: PONDER_MS, caret: true, face: [[0,'track'],[320,'alert'],[900,'focus'],[2300,'wide'],[4300,'focus'],[5500,'sleepy'],[6300,'wide'],[6700,'smile'],[7500,'soft']], paw: [...rap(950, 3, 420, 11),[2300,0,0],...rap(4400, 2, 420, 11),[5400,0,0]],
    head: [[300,0,-1,0,0,4],[900,0,1,0,0,-7],...list(3).flatMap((i): Beat[] => [[950+(i+.45)*420,0,0,i%2 ? -2 : 2,0,-4],[950+(i+.8)*420,0,1.4,i%2 ? -2 : 2,0,-10]]),[2350,0,0],[2700,1,0,16,0,3],[4000,1,0,15,0,3],[4350,0,1,0,0,-7],...list(2).flatMap((i): Beat[] => [[4400+(i+.45)*420,0,0,i%2 ? -2 : 2,0,-4],[4400+(i+.8)*420,0,1.4,i%2 ? -2 : 2,0,-10]]),[5500,-1,0,-13,0,2],[6200,-1,0,-12,0,2],[6400,0,-2,0,0,8],[6650,0,3,0,0,-15],[6900,0,-1.6,0,0,6],[7150,0,1,0,0,-6],[7600,0,0]],
    ear: [[2400,0],[2600,18],[3300,16],[3500,-8],[4000,0],[5500,0],[5650,-12],[6900,0]], otherEar: [[800,-9],[2300,-9],[2600,-12],[4000,0],[5500,0],[5650,18],[6150,14],[6350,-10],[6900,0]], tail: [[2600,0],[2860,12],[3120,-10],[3400,0],[5600,0],[5860,-12],[6120,9],[6400,0]], charm: [6620,.5] }),
  // Round and round at a trot, mane and tail flying. Then the world goes on turning.
  chase: () => {
    const step = 150, n = 8, end = 150+n*step
    return { ms: 3200, own: [0,3000], spin: true, pose: [[0,'crouch'],[150,'stand'],[end+500,'crouch'],[end+640,'sit']], turn: [...list(n).map((i): [number, number] => [150+i*step,(i+1)*90]),[end+60,null]], lead: [[0,28],[150,44],[end-step,16],[end+60,null]], hop: list(4).map(i => [180+i*2*step,250,5]), face: [[0,'wide'],[300,'smile'],[end,'rest'],[end+260,'droopy'],[end+760,'wide'],[2600,'soft']],
      head: [[end,0,2],[end+170,3,1.4,9,0,-5],[end+470,-3,1,-10,0,3],[end+760,2,0,6],[end+980,0,0,-3],[2400,0,0],[2560,0,2,0,0,-9],[2760,0,-1,0,0,5],[3150,0,0]], shake: { at: 2500, ms: 260, power: 1.3, hz: 6 }, back: [[60,0,0,0,1.06,.92],[250,0,0],[end+120,1,0,0,1.06,.92],[end+440,-2,0,-3],[end+660,0,0,0,1.05,.93],[end+900,0,0]], ...ears([[end,0],[end+140,20,.2],[end+360,-8],[end+620,0]]), charm: [end+100,1.2] }
  },
  // A horse does not show its belly. It folds its legs, lies down by the hand that stays, and leans its head into it.
  belly: () => ({ ms: 4200, own: [0,4200], oneWay: true, pose: [[0,'crouch'],[330,'mope']], turn: [[0,-34]], face: [[0,'wide'],[300,'rest'],[900,'smile']], charm: [760,1], back: [[330,0,0],[620,0,0,0,1.06,.93],[880,0,0,0,.98,1.03],[1200,0,0]],
    head: [[120,0,1,0,0,-4],[330,0,0],[480,0,-7],[860,0,-6,0,0,5],[1300,1.5,-6,9,0,6],[2000,-.5,-6.5,5,0,8],[2700,1.5,-6,10,0,5],[3400,0,-6.5,6,0,7],[4200,1,-6,8,0,6]], ...ears([[150,10],[480,-4],[1000,20,.2],[4200,20,.2]]), tail: swat(1300, 4, 9, 340) }),
  // That is the spot! Its neck grows longer and the lip quivers. mascot.ts strings these together.
  hug: () => {
    const at = between(120,320), ms = between(900,1450)
    return { ms: 2600, own: [0,2600], oneWay: true, pose: [[0,'mope']], turn: [[0,-34]], face: [[0,'smile'],[at+60,'rest'],[at+ms+250,'smile']], tongue: nibble(at+100, Math.floor(ms/190), 180), ...ears([[0,20,.2],[at+200,30,.3],[at+ms,30,.3],[at+ms+350,20,.2],[2600,20,.2]]),
      head: [[0,1,-6,8,0,6],[at+260,2,-8.5,13,0,13],[at+ms*.5,1,-8,10,0,11],[at+ms,2,-8.5,13,0,13],[at+ms+400,1,-6,8,0,6],[2600,1,-6,8,0,6]], back: [[at,0,0],[at+260,1,0,1.5,.98,1.03],[at+ms,1,0,1.5,.98,1.03],[at+ms+350,0,0]], tail: swat(at+100, 4, 10) }
  },
  // Nods off under the hand, lower and lower, until an ear twitches and the head comes up again.
  laze: () => {
    const at = between(400,900), yawns = Math.random() < .4, up = at+2500
    return { ms: 5400, own: [0,5400], oneWay: true, pose: [[0,'mope']], turn: [[0,-34]], face: [[0,'smile'],[at,'droopy'],[at+900,'rest'],[up+500,'smile']], tongue: yawns ? [[up+250,-.9],[up+900,0]] : undefined, ...ears([[0,20,.2],[at+1200,26,.3],[up-160,26,.3],[up-60,2],[up+80,24,.2],[up+300,20,.2],[5400,20,.2]]),
      head: [[0,1,-6,8,0,6],[at,1,-6,8,0,5],[at+1100,.5,-3.5,6,0,1],[at+1300,.5,-4,6,0,2],[up-60,0,-1.5,4,0,-2],[up+300,1,-7,5,0,9],[up+900,1,-7,6,0,9],[up+1400,1,-6,8,0,6],[5400,1,-6,8,0,6]], back: [[at,0,0],[at+1200,0,0,0,1.03,.97],[up-60,0,0,0,1.03,.97],[up+300,0,0]], tail: swat(at+1400, 3, 9, 340) }
  },
  // Up again, front legs first, and the mane back where it belongs.
  upright: () => ({ ms: 1910, own: [0,1250], oneWay: true, pose: [[0,'mope'],[200,'crouch'],[380,'sit']], turn: [[0,-34],[1250,null]], face: [[0,'rest'],[250,'wide'],[520,'rest'],[1150,'smile'],[1600,'soft']], shake: { at: 540, ms: 560, power: 6, hz: 3.8 }, charm: [460,.8], head: [[0,1,-6,8,0,6],[240,0,-7,0,0,7],[520,0,1,0,0,-7],[1080,0,1,0,0,-4],[1300,0,-2,0,0,6],[1800,0,0]],
    back: [[190,0,0,0,1.06,.93],[400,0,0,0,.97,1.05],[700,0,0]], ...ears([[0,20,.2],[260,-8],[600,8],[1200,0]]), tail: swat(1050, 2, 12) }),
}

export const greetings: Moves['greetings'] = {
  playful: play(),
  // An ear rub. Pushes the ear into the hand.
  nuzzle: { ms: 1500, own: [120,1250], ear: [[80,12],[260,24,.3],[1000,20,.25],[1300,0]], otherEar: [[200,10],[1000,8],[1300,0]], head: [[110,1,1,3],[330,4,0,15,0,3],[620,3,1,10,0,1],[900,4,0,16,0,4],[1150,2,0,5],[1450,0,0]], face: [[0,'soft'],[150,'squint'],[330,'rest'],[1050,'smile'],[1300,'soft']], back: [[330,2,0],[950,2,0],[1350,0,0]], tail: swat(400, 3, 11) },
  // Hello, hello! Nods with its whole neck, and the mane bounces along.
  cheek: { ms: 2500, own: [0,2050], oneWay: true, turn: [[0,-28],[2050,null]], face: [[0,'wide'],[300,'smile'],[2050,'soft']], ...whinny(1300, 460), tail: swat(160, 7, 16, 250), ...ears([[140,-11],[360,8],[560,-10],[780,8],[980,-10],[1700,-8],[1950,0]]),
    head: [[150,0,-3,0,0,12],[370,0,3,0,0,-13],[570,0,-3,3,0,12],[790,0,3,0,0,-13],[990,0,-3,-3,0,12],[1180,0,1.4,0,0,-5],[1320,0,-3,0,0,13],[1740,0,-2,0,0,9],[2000,0,.6],[2400,0,0]], back: [[150,0,0,0,.98,1.03],[370,0,0,0,1.03,.96],[570,0,0,0,.98,1.03],[790,0,0,0,1.03,.96],[990,0,0,0,.98,1.03],[1300,0,0]], charm: [360,.8] },
  // Blows at your finger and tries it with its lips. An apple? No.
  sniff: { ms: 2100, head: [[140,3,0,3,0,2],[260,4,.6,4,0,-3],[370,4,-1,3,0,3],[480,4,.6,5,0,-3],[620,4,0,4,0,1],[1100,4,0,4,0,0],[1350,0,-2,0,0,6],[1560,0,2,0,0,-9],[1750,0,0],[2050,0,0]], tongue: nibble(640, 3), shake: { at: 1500, ms: 240, power: 1.2, hz: 6 }, ...ears([[100,-11],[1100,-8],[1350,8],[1700,0]]), face: [[0,'track'],[150,'focus'],[1150,'wide'],[1500,'squint'],[1750,'soft']], back: [[250,1.6,0],[1100,2,0],[1350,0,0]] },
  // Gives you its hoof, and leaves it there for a while.
  knead: { ms: 2000, own: [0,1600], oneWay: true, turn: [[0,-26],[1600,null]], face: [[0,'track'],[160,'wide'],[620,'smile'],[1700,'soft']], otherPaw: [[110,0,0],[340,2,-17,0,0,11],[480,2,-13,0,0,12],[1250,2,-13,0,0,12],[1500,0,0]], head: [[110,0,1],[360,1,-1,-8,0,4],[1250,1,-1,-7,0,4],[1700,0,0]], ...ears([[120,-10],[520,12],[1250,10],[1550,0]]), back: [[340,1.4,0],[1250,1.4,0],[1550,0,0]], tail: swat(620, 3, 12) },
}

export const pulses: Moves['pulses'] = {
  yawn: { ms: 1350, own: [0,1150], face: [[0,'droopy'],[190,'rest'],[1350,'rest']], tongue: [[170,-1],[860,0]], head: [[380,0,-3,-4,0,16],[780,0,-2,-3,0,12],[1050,0,1,2],[1350,0,0]], ...ears([[320,20,.3],[780,18,.25],[1150,0]]) },
  typing: { ms: 640, face: [[0,'track']], head: [[160,.8,1.4,2,0,-5],[320,0,0],[480,-.8,1.4,-2,0,-5],[640,0,0]], ...ears([[140,-11],[420,-6],[620,0]]) },
  listening: { ms: 1700, head: [[120,0,-1,-3],[340,1,-1,16,0,4],[1250,1,-1,15,0,4],[1450,0,-1,-2],[1700,0,0]], ear: [[130,-14],[1200,-11],[1500,0]], otherEar: [[200,18],[620,15],[760,-10],[1200,-8],[1500,0]], face: [[60,'wide'],[1400,'soft']] },
  // Lowers its head for the hand, comes up into it again and again, and its eyes fall shut.
  affection: { ms: 3100, own: [0,2800], oneWay: true, turn: [[0,-28],[2750,null]], ...ears([[80,0],[330,26,.3],[2300,22,.3],[2620,-8],[2900,0]]), tail: swat(520, 7, 12, 300), face: [[0,'alert'],[150,'squint'],[320,'rest'],[2400,'smile'],[2800,'soft']], tongue: nibble(1300, 4, 230), charm: [420,.5],
    head: [[190,0,3,0,0,-10],[520,1,-3,7,0,9],[900,0,1.4,-2,0,-5],[1260,-1,-3,-7,0,9],[1660,0,1.4,2,0,-5],[2020,1,-3,7,0,9],[2500,0,0],[3050,0,0]], back: [[190,0,0,0,1.05,.93],[520,1,0,0,.97,1.05],[900,0,0,0,1.03,.96],[1260,-1,0,0,.97,1.05],[1660,0,0,0,1.03,.96],[2020,1,0,0,.97,1.05],[2500,0,0]] },
  'context-menu': { ms: 520, face: [[0,'wide']], head: [[150,0,-2,-4,0,6],[340,0,0,4],[520,0,0]], ...ears([[120,-13],[300,8],[520,0]]) },
  // Down on folded legs. Sighs, looks left, looks right.
  bored: { ms: 6400, own: [0,6400], pose: [[300,'crouch'],[560,'mope']], face: [[0,'sleepy']], eyes: [[1680,-1.4,0],[2940,-1.4,0],[3720,1.4,0],[4980,1.4,0],[6000,0,0]], head: [[1300,0,0],[1700,0,-1,3,0,2],[2900,0,-1,3,0,2],[3250,0,-2,0,0,6],[3500,0,0,0,0,-4],[3900,0,-1,-3],[5000,0,-1,-3],[5600,0,0],[6400,0,0]], tongue: [[3330,.34],[3480,0]], shake: { at: 3300, ms: 260, power: 1, hz: 6 }, ...ears([[700,0],[1300,16,.2],[3200,16,.2],[3400,-8],[3800,12],[6400,14,.2]]), back: [[3150,0,0],[3300,0,0,0,1.03,1.04],[3650,0,0,0,1.01,.97],[4400,0,0]], tail: [[1900,0],[2150,10],[2420,-7],[2700,0],[4500,0],[4750,9],[5050,0]] },
  // The toy is out. Head low, one hoof scrapes.
  stalk: { ms: 950, face: [[0,'wide'],[200,'focus']], pose: [[0,'crouch'],[820,'sit']], head: [[250,0,-1,3,0,-3],[600,0,-1,-3,0,-3],[950,0,0]], paw: [...scrape(180, 2, 300),[860,0,0]], ...ears([[100,-12],[750,-9],[930,0]]), tail: swat(120, 2, 14, 230) },
  brushed: { ms: 450, ear: [[110,20],[260,-9],[450,0]] },
  // Helps. Raps on the card, one hoof after the other.
  work: { ms: 1550, face: [[0,'track'],[250,'focus'],[1350,'soft']], ...steps(230, 4, 240, 12, 8), head: [[250,0,1.4,-2,0,-9],[490,0,2,2,0,-11],[730,0,1.4,-2,0,-9],[970,0,2,2,0,-11],[1280,0,-1],[1550,0,0]], ...ears([[200,-9],[1100,-7],[1400,0]]), tail: swat(600, 2, 11) },
}
