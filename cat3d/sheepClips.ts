// What a sheep does: everything with all four legs at once, and the wool comes a moment later. It gets up hind legs first and lies
// down front legs first, stamps when it wants something, and chews on whatever it has to think about. Beats as in clips.ts.
import { PONDER_MS } from '../scenes.ts'
import type { BackBeat, Beat, Clip, Moves } from './clips.ts'
import { ears, list, steps } from './dogClips.ts'
import { between } from './math.ts'

type Steps = NonNullable<Clip['tongue']>
/** The short tail goes like mad, `n` beats to and fro. */
export const flutter = (at: number, n: number, far = 20): [number, number][] => [[at,0],...list(n).map((i): [number, number] => [at+(i+1)*90,i%2 ? -far : far]),[at+(n+1)*90+70,0]]
/** The jaw goes round, `n` times. */
export const jaw = (at: number, n: number, ms = 330): Steps => list(n).flatMap((i): Steps => [[at+i*ms,.42],[at+(i+.55)*ms,0]])
/** And the head along with it, around `y` down, `roll` and `pitch`. */
export const mill = (at: number, n: number, y = 0, roll = 0, pitch = 0, ms = 330): Beat[] => list(n).flatMap((i): Beat[] => { const side = i%2 ? -1 : 1; return [[at+(i+.3)*ms,1.1*side,y+.8,roll+2.4*side,0,pitch-3],[at+(i+.8)*ms,-.4*side,y-.4,roll-.9*side,0,pitch+2]] })
/** Baa. A wide mouth, and the whole head trembles with it. */
export const baa = (at: number, ms = 620): Partial<Clip> => ({ tongue: [[at,-.85],[at+ms,0]], shake: { at: at-20, ms: ms+80, power: 1, hz: 5.5 } })
/** What the wool does after a landing at `at`. */
const settle = (at: number, much = 1): BackBeat[] => [[at,0,0,0,1+.11*much,1-.16*much],[at+190,0,0,0,1-.05*much,1+.07*much],[at+390,0,0,0,1+.02*much,1-.02*much],[at+600,0,0]]

/** Straight up off all four legs, over and over, for no reason at all. */
export const pronk = (times: number, high: number): Clip => {
  const air = 330, beat = air+120, from = 260, end = from+times*beat
  return { ms: end+760, own: [0,end+400], oneWay: true, turn: [[0,-34],[from+beat,-8],[from+2*beat,-50],[end+120,null]], pose: [[0,'crouch'],[from-30,'stand'],...list(times-1).flatMap((i): [number, 'crouch' | 'stand'][] => [[from+i*beat+air-20,'crouch'],[from+(i+1)*beat-40,'stand']]),[end-beat+air-10,'crouch'],[end+60,'sit']],
    hop: list(times).map(i => [from+i*beat,air,high*(1-i*.1)]), face: [[0,'alert'],[from,'wide'],[from+beat,'smile'],[end+380,'soft']],
    head: [[150,0,4,0,0,-6],...list(times).flatMap((i): Beat[] => [[from+i*beat+air*.45,0,-3,i%2 ? -9 : 9,0,10],[from+i*beat+air+50,0,4,0,0,-7]]),[end+200,0,-2,0,0,5],[end+650,0,0]],
    back: [[180,0,0,0,1.09,.86],...list(times).flatMap((i): BackBeat[] => [[from+i*beat+air*.35,0,0,0,.94,1.09],[from+i*beat+air+40,0,0,0,1.12,.83]]),[end+110,0,0,0,.96,1.06],[end+320,0,0,0,1.02,.98],[end+560,0,0]],
    ...ears([[from,0],...list(times).flatMap((i): [number, number][] => [[from+i*beat+air*.5,-14],[from+i*beat+air+40,16]]),[end+300,-5],[end+560,0]]), charm: [from+beat,1.1] }
}
/** From the ears back to the tail. All that wool goes on swinging. */
const shakeOff = (): Clip => ({ ms: 2100, own: [0,1750], shake: { at: 260, ms: 1150, power: 11, hz: 5 }, wag: { at: 420, ms: 1150, power: 4, hz: 5 }, shed: [520,3,1.1,1.1], charm: [500,1.3],
  face: [[0,'soft'],[190,'squint'],[290,'rest'],[1300,'squint'],[1450,'wide'],[1800,'soft']], head: [[160,0,2],[320,0,4,0,0,-10],[1150,0,3,0,0,-8],[1480,0,-2,0,0,6],[2000,0,0]], back: [[150,0,0,0,1.05,.93],[400,0,0,0,1.03,1],[1300,0,0,0,1.03,1],[1550,0,0,0,.97,1.04],[1900,0,0]] })

// ————— Left to itself —————
/** Chews the cud and looks at nothing in particular. */
const cud = (): Clip => { const n = 5+Math.floor(between(0,3)); return { ms: 500+n*330+400, tongue: jaw(300, n), head: [[200,0,0],...mill(300, n),[500+n*330,0,0]], face: [[0,'soft'],[300+n*330,'open']], ...ears([[700,0],[820,-9],[960,4],[1100,0]]) } }
/** One ear, and the other. Was that a fly? */
const flick = (): Clip => ({ ms: 1300, ear: [[0,0],[90,-15],[210,11],[330,-13],[470,0]], otherEar: [[620,0],[710,-15],[840,10],[980,0]], head: [[600,0,0],[740,0,-.5,-4],[1000,0,0]] })
/** Puts its nose down, finds something, and eats it with its head up. */
const nibble = (): Clip => ({ ms: 3900, own: [0,3500], oneWay: true, turn: [[0,-44],[3250,null]], pose: [[0,'bow'],[1560,'sit']], face: [[0,'track'],[300,'focus'],[1650,'soft']], tongue: [[420,.4],[540,0],[680,.4],[800,0],[940,.4],[1060,0],[1200,.4],[1320,0],...jaw(1950, 4)],
  head: [[380,0,2,0,0,-24],[560,1,1,3,0,-20],[700,0,3,0,0,-26],[860,-1,1,-3,0,-20],[1000,0,3,0,0,-26],[1160,1,1,2,0,-20],[1300,0,3,0,0,-26],[1700,0,-2,0,0,6],...mill(1950, 4),[3600,0,0]], tail: flutter(700, 5, 14), ...ears([[420,8],[1300,8],[1700,-10],[1950,0]]), back: [[1560,0,0],[1760,0,0,0,.97,1.04],[2000,0,0]] })
/** The tail, for no reason. */
const waggle = (): Clip => ({ ms: 1250, tail: flutter(80, 9), wag: { at: 80, ms: 860, power: 1.3, hz: 5.5 } })
export const idles: Record<string, () => Clip> = { chew: cud, ear: flick, nibble, waggle }
export const fidget = () => { const at = Math.random(); return at < .4 ? cud() : at < .68 ? flick() : at < .86 ? waggle() : nibble() }

/** Head down and a stamp, another stamp, two leaps to either side: catch me! */
const play = (): Clip => {
  const leap = 1180, beat = 400, end = leap+3*beat
  return { ms: end+1000, own: [0,end+500], oneWay: true, turn: [[0,-46],[leap,-8],[leap+beat,-62],[leap+2*beat,-20],[end+450,null]], pose: [[0,'bow'],[leap-130,'crouch'],[leap-10,'stand'],[end,'crouch'],[end+150,'sit']], hop: list(3).map(i => [leap+i*beat,300,11-i]), ...steps(380, 3, 210, 5, 6),
    face: [[0,'alert'],[200,'focus'],[leap,'wide'],[leap+beat,'smile'],[end+700,'soft']], tongue: [[leap+80,.6],[end+300,0]], charm: [leap+beat,1.1],
    head: [[320,0,-8,0,0,-16],[560,0,-7,5,0,-20],[800,0,-8,-5,0,-16],[1010,0,-8,0,0,-12],[leap-90,0,0,0,0,-8],...list(3).flatMap((i): Beat[] => [[leap+i*beat+140,0,-3,i%2 ? -8 : 8,0,9],[leap+i*beat+320,0,3,0,0,-6]]),[end+250,0,-2,0,0,5],[end+800,0,0]],
    back: [[leap-90,0,0,0,1.08,.88],...list(3).flatMap((i): BackBeat[] => [[leap+i*beat+120,0,0,0,.94,1.08],[leap+i*beat+320,0,0,0,1.09,.87]]),[end+220,0,0,0,.97,1.05],[end+560,0,0]], ...ears([[320,10],[leap-60,8],...list(3).flatMap((i): [number, number][] => [[leap+i*beat+150,-14],[leap+i*beat+330,14]]),[end+300,-5],[end+600,0]]) }
}
/** Hind legs first, a long stretch with its chin on the ground, a yawn, and then the rest of it. */
const stretch = (asleep: boolean): Clip => ({ ms: 3300, own: [0,2800], oneWay: true, turn: [[0,-50],[2550,null]], pose: [[0,asleep ? 'sleep' : 'crouch'],[asleep ? 340 : 160,'peer'],[1500,'stand'],[2150,'crouch'],[2290,'sit']], tongue: [[1620,-1],[2160,0]],
  face: [[0,asleep ? 'rest' : 'soft'],[200,'squint'],[560,'rest'],[1350,'droopy'],[1600,'rest'],[2200,'squint'],[2420,'wide'],[2800,'soft']], ...ears([[300,0],[640,16,.2],[1400,12],[1700,18],[2200,-10],[2500,0]]), tail: flutter(2350, 7),
  head: [[340,0,1],[760,0,0,-3,0,10],[1300,0,0,-2,0,8],[1560,0,1,0,0,-4],[1850,0,-3,-5,0,15],[2120,0,-2,-3,0,10],[2320,0,2],[2560,0,-1,0,0,4],[3100,0,0]], back: [[340,0,0],[800,0,0,0,.94,1.05],[1400,0,0],[1850,0,0,0,.95,1.06],[2290,0,0,0,1.07,.9],[2480,0,0,0,.97,1.05],[2900,0,0]] })
export const rise = () => stretch(true)
/** Scrapes the ground a few times, goes down on its front legs, then on the others, all wool. */
export const bed = (): Clip => ({ ms: 3000, own: [0,3000], oneWay: true, ...steps(160, 4, 190, 8, 9), pose: [[0,'crouch'],[980,'peer'],[1560,'sleep']], face: [[0,'sleepy'],[1000,'droopy'],[1900,'rest']], head: [[150,0,3,0,0,-12],[820,0,4,0,0,-16],[1150,0,2,0,0,-6],[1700,0,-2,3,0,6],[1980,0,1],[2400,0,0]],
  back: [[1560,0,0],[1860,0,0,0,1.1,.86],[2120,0,0,0,.97,1.04],[2450,0,0]], ...ears([[400,6],[1500,0],[1860,14],[2150,0]]), charm: [1800,.5], tail: [[1700,0],[1850,-16],[2000,14],[2150,0]] })
/** A hind hoof up at the wool, which gives. */
const scratch = (): Clip => ({ ms: 2300, own: [0,2050], turn: [[0,-38],[1900,null]], face: [[0,'track'],[190,'squint'],[430,'rest'],[1650,'wide'],[1950,'soft']], foot: [[110,0,0],[330,12,-8,0,0,9],[1500,12,-8,0,0,9],[1740,0,0]], scratch: { at: 330, ms: 1200, power: 4, hz: 6.2 },
  head: [[130,0,0],[360,2,2,13,0,-5],[1500,2,2,13,0,-5],[1760,0,0,-4],[2050,0,0]], ear: [[250,0],[420,12],[1500,12],[1750,-9],[2000,0]], back: [[110,0,0],[380,-2,0,-4,1.03,.96],[1500,-2,0,-4,1.03,.96],[1750,0,0,0,.97,1.04],[2050,0,0]], charm: [500,.9], shed: [650,2,.9,.8] })

export const reactions: Moves['reactions'] = {
  // Up on its toes to whatever is above it.
  stand: () => ({ ms: 2150, oneWay: true, pose: [[0,'crouch'],[130,'ask'],[1600,'crouch'],[1740,'sit']], turn: [[90,-24],[1650,null]], hop: [[150,240,5],[620,220,4]], face: [[90,'track'],[300,'wide'],[1500,'soft']], ...baa(960, 420), tail: flutter(300, 10),
    head: [[110,0,3],[330,0,-3,0,0,8],[1500,0,-2,0,0,6],[1760,0,2],[2150,0,0]], back: [[110,0,0,0,1.07,.9],[330,0,0,0,.95,1.06],[460,0,0,0,1.06,.93],[700,0,0,0,.97,1.04],[1500,0,0],[1780,0,0,0,1.06,.92],[2050,0,0]], ...ears([[100,6],[330,-13],[1450,-8],[1800,7],[2050,0]]), charm: [320,.7] }),
  extend: () => stretch(false),
  // Woken from its depths: hind legs, front legs, and all that wool has to be put in order.
  shake: () => ({ ms: 2700, own: [0,2150], oneWay: true, turn: [[0,-44],[2100,null]], pose: [[0,'sleep'],[280,'peer'],[620,'stand'],[1900,'crouch'],[2020,'sit']], shake: { at: 820, ms: 1000, power: 10.5, hz: 5 }, wag: { at: 960, ms: 950, power: 4, hz: 5 }, shed: [980,3,1,1], charm: [900,1.3],
    face: [[0,'rest'],[180,'squint'],[430,'sleepy'],[800,'rest'],[1700,'squint'],[1900,'wide'],[2300,'soft']], head: [[280,0,1],[600,0,0],[850,0,4,0,0,-10],[1650,0,3,0,0,-8],[1900,0,-3,0,0,7],[2080,0,2],[2350,0,-1],[2700,0,0]], back: [[620,0,0],[900,0,0,0,1.03,1],[1750,0,0,0,1.03,1],...settle(2020,.7)], tail: flutter(2050, 5) }),
  // Only dozing: a hop, and it is as if nothing had been.
  rouse: () => ({ ms: 1500, own: [0,560], pose: [[0,'sleep'],[90,'crouch'],[200,'sit']], hop: [[190,220,5]], face: [[0,'rest'],[100,'squint'],[220,'wide'],[620,'soft']], ...ears([[60,0],[220,14],[330,-14],[480,10],[700,0]]), tail: flutter(560, 7),
    head: [[90,0,2],[280,0,-4,0,0,9],[450,0,3,0,0,-5],[700,0,-1,5,0,3],[1100,0,0,-3],[1450,0,0]], back: [[90,0,0,0,1.06,.91],[290,0,0,0,.94,1.09],...settle(430,.8)], charm: [300,.9] }),
  // Scrapes itself a bed with one front hoof and the other.
  nest: () => ({ ms: 1500, own: [0,1500], pose: [[0,'crouch']], face: [[0,'track'],[200,'focus'],[1100,'sleepy']], ...steps(150, 6, 160, 6, 16), ...ears([[120,0],[260,9],[1050,8],[1350,0]]), wag: { at: 170, ms: 950, power: 1.2, hz: 3.1 }, head: [[180,0,4,0,0,-16],[1050,0,4,0,0,-16],[1250,0,1,3,0,-3],[1500,0,0]], back: [[150,0,0],[320,0,0,0,1.03,1],[1050,0,0,0,1.03,1],[1300,0,0]] }),
  // Counts, loses count, and its head goes down until it wakes from it.
  nod: () => ({ ms: 1750, own: [0,1050], face: [[0,'sleepy'],[380,'droopy'],[640,'rest'],[1010,'wide'],[1500,'soft']], head: [[320,0,2,2,0,-5],[640,0,5,4,0,-13],[900,0,8,5,0,-19],[1060,0,-3,-3,0,9],[1230,0,1],[1750,0,0]], ...ears([[500,0],[950,14],[1080,-15],[1280,8],[1500,0]]), back: [[500,0,0],[890,0,0,0,1.07,.91],[1070,0,0,0,.95,1.07],[1320,0,0]] }),
  groom: () => Math.random() < .6 ? shakeOff() : scratch(),
  // Leaps over something in its sleep, and chews.
  dream: () => {
    const { paw, otherPaw } = steps(200, 6, 150, 2, 4)
    return { ms: 3100, paw, otherPaw, kick: { at: 260, ms: 900, power: .35, hz: 3.3 }, ear: [[60,0],[190,-13],[300,9],[430,0],[1500,0],[1610,-13],[1750,0]], otherEar: [[560,0],[680,-12],[800,7],[930,0]], tongue: jaw(1700, 3), head: [[250,0,0],[420,0,-1.5,2],[700,0,0],...mill(1700, 3),[2850,0,0]], tail: [[1200,0],[1300,-15],[1400,15],[1500,-12],[1620,0]] }
  },
  // Brings something up and chews it over.
  lick: () => ({ ms: 2150, own: [0,1850], face: [[0,'soft'],[180,'squint'],[420,'rest'],[1650,'soft']], tongue: [[170,.8],[330,0],...jaw(480, 4, 300)], head: [[170,0,-2,0,0,8],[360,0,2,0,0,-6],...mill(480, 4, 0, 0, 0, 300),[1850,0,0]], ...ears([[170,-8],[400,8],[700,0]]), tail: flutter(1100, 5, 14) }),
  // Leans its wool into the hand that has begun.
  lean: () => ({ ms: 910, face: [[60,'soft'],[260,'squint']], head: [[200,3,-1,9,0,4],[710,4,-1,11,0,4],[910,0,0]], ear: [[180,16,.2],[760,13,.15],[900,0]], back: [[240,2.6,0,2,1.02,.99],[720,3,0,2,1.02,.99],[910,0,0]], tail: flutter(300, 5, 14) }),
  // Why did it stop? A push with the crown.
  peek: () => ({ ms: 1450, head: [[0,4,-1,11,0,4],[230,1,1,0,0,-12],[420,2,-3,3,0,4],[620,1,1,0,0,-14],[820,2,-4,4,0,6],[1080,0,0,3],[1450,0,0]], face: [[0,'squint'],[160,'wide'],[1100,'soft']], ...ears([[160,-10],[420,8],[620,-8],[820,8],[1200,0]]), back: [[230,-1,0],[420,1.5,0,0,.97,1.04],[620,-1,0],[820,1.5,0,0,.97,1.04],[1250,0,0]] }),
  // It goes on! Shuts its eyes and leans in with its whole weight.
  trust: () => ({ ms: 2000, own: [0,1750], face: [[0,'squint'],[140,'rest'],[1500,'smile'],[1800,'soft']], tail: flutter(200, 14), ...ears([[140,18,.2],[1450,16,.15],[1750,0]]), head: [[0,3,-1,8],[330,4,-3,13,0,8],[720,2,1,6,0,2],[1100,4,-3,14,0,9],[1500,2,0,5,0,2],[1950,0,0]], back: [[330,3,0,3,.97,1.05],[720,2,0,1,1.03,.97],[1100,3,0,3,.97,1.05],[1700,0,0]], charm: [340,.5] }),
  // Poked too often. Turns its face away and stamps, once.
  flinch: () => ({ ms: 1900, otherPaw: [[700,0,0],[840,1,-9,0,0,4],[960,0,0]], head: [[140,-5,3,-6],[420,-4,1,-4,-18,-4],[1250,-3,1,-3,-18,-3],[1600,0,0]], back: [[130,-2,0,0,1.09,.87],[380,-1,0,0,1.02,.97],[960,-1,0,0,1.05,.94],[1150,0,0],[1600,0,0]], ...ears([[100,20,.3],[1200,16,.25],[1550,0]]), worry: [[180,0],[420,.8],[1200,.8],[1550,0]], face: [[0,'rest'],[240,'alert'],[620,'focus'],[1300,'soft']] }),
  // A cheek is for leaning on, and for chewing.
  cheek: () => ({ ms: 1700, own: [120,1450], face: [[0,'alert'],[130,'squint'],[340,'rest'],[1300,'smile'],[1500,'soft']], tongue: jaw(560, 3, 260), head: [[120,-2,0,-5],[340,5,-1,15,0,4],[650,3,0,11,0,2],[950,5,-1,16,0,5],[1350,2,0,6],[1700,0,0]], ear: [[200,17,.2],[1200,14,.2],[1500,0]], back: [[330,2.6,0],[1200,2,0],[1600,0,0]], charm: [330,.6] }),
  // Right there, under all that wool! It shivers from front to back.
  back: () => ({ ms: 2250, own: [0,1900], oneWay: true, turn: [[0,-62],[1950,null]], pose: [[0,'crouch'],[160,'sit']], face: [[0,'alert'],[130,'squint'],[330,'rest'],[1650,'smile'],[2000,'soft']], tail: flutter(260, 16, 22), wag: { at: 260, ms: 1450, power: 2.6, hz: 5.2 }, head: [[130,0,2],[400,0,-3,5,0,11],[900,0,-2,-5,0,9],[1400,0,-3,5,0,11],[1780,0,1],[2200,0,0]],
    back: [[130,0,0,0,1.07,.9],[400,0,0,0,.97,1.05],[1500,0,0,0,.98,1.03],[1900,0,0]], ...ears([[130,0],[360,14,.2],[1600,12,.15],[1850,0]]), charm: [300,.8] }),
  // Its little tail! Skips forward with the rump, and looks who that was.
  tail: () => ({ ms: 2100, own: [0,1500], face: [[0,'wide'],[700,'alert'],[1250,'soft']], oneWay: true, turn: [[60,-56],[1500,null]], lead: [[240,92],[1080,null]], hop: [[40,230,6]], head: [[70,0,-2],[290,0,2],[520,0,0,4,0,-5],[950,0,1,7,0,-6],[1300,0,-1],[2050,0,0]], tail: [[40,-22],[160,20],...flutter(620, 8).slice(1)], ...ears([[80,-14],[290,14],[520,-6],[900,0]]), back: [[60,0,0,0,.94,1.08],...settle(280,.8)], charm: [90,.8] }),
  // Straight up in the air, legs stiff, and down again on all four.
  startle: () => ({ ms: 1500, pose: [[0,'stand'],[330,'crouch'],[520,'sit']], hop: [[30,300,13]], face: [[0,'wide'],[800,'alert'],[1100,'soft']], head: [[100,-2,-3,-3,0,8],[340,-2,4,0,0,-6],[560,0,-1,10],[950,0,-1,9],[1250,0,0]], ...ears([[120,-16],[340,18],[520,-10],[900,-8],[1250,0]]), back: [[140,-1,0,0,.92,1.1],...settle(345,1.2)], charm: [330,1.1] }),
  // The head goes after it, the rest stays where the grass is.
  pass: () => ({ ms: 1150, face: [[0,'wide'],[560,'alert'],[950,'soft']], head: [[70,-2,1],[260,5,0,7,16],[620,4,0,5,12],[860,0,-1],[1150,0,0]], ...ears([[60,-13],[260,-11],[700,6],[950,0]]), back: [[240,2.4,0,0,1.03,.95],[600,1.4,0],[900,0,0]], tail: flutter(300, 5) }),
  // Gone. Calls for it, one way and the other.
  search: () => ({ ms: 1900, own: [0,1500], face: [[0,'alert'],[220,'wide'],[1550,'soft']], tongue: [[330,-.8],[620,0],[920,-.8],[1230,0]], shake: { at: 320, ms: 920, power: 1, hz: 7 }, head: [[240,3,-2,3,20,7],[640,3,-1,3,20,4],[860,-3,-2,-3,-20,7],[1240,-3,-1,-3,-20,4],[1550,0,-1],[1900,0,0]], ...ears([[180,-12],[620,-6],[900,-12],[1250,-4],[1600,0]]), back: [[240,1.5,0,0,.97,1.04],[860,-1.5,0,0,.97,1.04],[1500,0,0]] }),
  // Baa after you, and its ears go down.
  farewell: () => ({ ms: 1900, ...baa(360, 440), face: [[0,'track'],[200,'wide'],[1500,'soft']], head: [[180,4,-2,3,14,5],[760,5,-1,5,15,2],[1250,3,2,6,8,-6],[1900,0,0]], ...ears([[130,-12],[620,-8],[1050,17,.2],[1500,14,.15],[1850,0]]), worry: [[760,0],[1100,.8],[1500,.8],[1800,0]], back: [[200,2,0,0,.97,1.05],[760,2,0],[1250,0,0,0,1.04,.95],[1800,0,0]] }),
  // Head over to one side, and chews on it.
  curious: () => ({ ms: 3000, own: [0,2600], face: [[0,'alert'],[260,'wide'],[2350,'soft']], tongue: jaw(900, 4), head: [[140,0,-1,-4,0,4],[460,1,0,20,6,2],[700,1,0,17,6,2],...mill(900, 4, 0, 17, 2),[2450,0,-1,-3],[2850,0,0]], ear: [[300,0],[460,16],[2300,12],[2550,0]], otherEar: [[160,0],[330,-16],[2300,-12],[2600,0]], back: [[460,0,0],[700,-1,0,0,.99,1.02],[2300,-1,0],[2600,0,0]], charm: [450,.35] }),
  // You are back!! On all fours into the air, twice, and it tells everybody.
  return: () => ({ ms: 2000, own: [0,1300], oneWay: true, turn: [[0,-24],[1450,null]], hop: [[130,270,10],[500,250,7]], ...baa(880, 480), face: [[0,'wide'],[260,'smile'],[860,'rest'],[1380,'smile'],[1700,'soft']], tail: flutter(860, 10), ...ears([[80,8],[260,-15],[410,14],[620,-12],[770,11],[1000,0]]),
    head: [[100,0,4,0,0,-5],[260,0,-4,6,0,9],[420,0,3,0,0,-5],[620,0,-3,-6,0,9],[780,0,2],[930,0,-3,0,0,11],[1350,0,-2,0,0,8],[1850,0,0]], back: [[100,0,0,0,1.09,.87],[260,0,0,0,.94,1.08],[420,0,0,0,1.09,.87],[620,0,0,0,.95,1.07],...settle(760,.9)], charm: [420,1.1] }),
  // Shall I? One hoof forward, and back. The other, and back.
  hesitate: () => ({ ms: 1450, face: [[0,'alert'],[350,'wide'],[1150,'soft']], ...steps(200, 4, 220, 6, 6), head: [[200,0,1,3,0,-5],[420,0,-1,0,0,3],[640,0,1,-3,0,-5],[860,0,-1,0,0,3],[1450,0,0]], back: [[230,0,0,0,1.04,.96],[450,0,0],[670,0,0,0,1.04,.96],[900,0,0]], ...ears([[120,-12],[900,-9],[1250,0]]) }),
  // Backs up with its head down. mascot.ts needs an answer after 380 ms.
  spring: () => ({ ms: 440, oneWay: true, turn: [[0,-46]], pose: [[0,'bow']], face: [[0,'focus']], head: [[120,0,0,0,0,-10],[300,0,1,0,0,-22],[440,0,1,0,0,-22]], ...ears([[120,8],[300,12],[440,12]]), back: [[120,0,0,0,1.04,.95],[300,-1,0,0,1.08,.9],[440,-1,0,0,1.08,.9]] }),
  // Bump! Got it. Very proud of that head.
  caught: () => ({ ms: 1900, own: [150,1500], pose: [[0,'bow'],[60,'peer'],[620,'crouch'],[780,'sit']], hop: [[50,220,5]], face: [[0,'focus'],[230,'rest'],[560,'wide'],[820,'smile'],[1650,'soft']], head: [[60,0,0,0,0,-22],[240,0,1,0,0,-38],[420,0,0,0,0,-24],[640,0,1,0,0,-8],[860,0,-3,7,0,9],[1200,0,-2,-5,0,7],[1650,0,0]], tail: flutter(820, 9), ...ears([[150,-12],[300,16],[560,-8],[820,0]]), back: [[60,0,0],[240,0,0,0,.94,1.06],[420,0,0,0,1.06,.93],[640,0,0],...settle(760,.5)], charm: [240,1.1] }),
  // Right past it. Funny, where did it go?
  miss: () => ({ ms: 2100, own: [0,1650], oneWay: true, turn: [[0,-36],[1250,null]], pose: [[0,'bow'],[60,'peer'],[480,'stand'],[1000,'crouch'],[1150,'sit']], hop: [[60,280,8]], face: [[0,'focus'],[340,'rest'],[560,'wide'],[1700,'soft']], head: [[60,0,0,0,0,-22],[260,0,1,0,0,-38],[420,0,2,0,0,-30],[700,3,-5,5,9,0],[980,-3,-5,-5,-9,0],[1250,0,-1,12],[1600,0,-1,13],[2000,0,0]], ...ears([[180,-10],[390,12],[600,-5],[800,0]]), back: [[180,0,0,0,.94,1.06],[400,0,0,0,1.1,.85],[620,0,0,0,.97,1.04],[850,0,0]], charm: [390,1.2] }),
  // Stops on all four, stiff. Chews, as if nothing had been the matter.
  brake: () => ({ ms: 1400, pose: [[0,'bow'],[90,'sit']], face: [[0,'wide'],[700,'soft']], tongue: jaw(620, 2, 300), head: [[70,2,1,2,0,-8],[250,-3,0,-4,0,6],[470,0,0],...mill(620, 2, 0, 0, 0, 300),[1350,0,0]], back: [[70,2.6,0,0,1.06,.92],[260,-3,0,0,.97,1.04],[520,0,0]], ...ears([[80,15],[270,-12],[500,0]]) }),
  // The ground is gone. All four legs look for it.
  lift: () => ({ ms: 1100, face: [[0,'wide'],[800,'alert']], ...baa(300, 420), ...ears([[80,16],[300,-10],[650,0]]), charm: [65,1] }),
  grip: () => reactions.brace(),
  brace: () => ({ ms: 510, face: [[0,'wide'],[240,'alert']], ...ears([[140,-16],[510,-12]]) }),
  // Soft as it is, it bounces a little.
  soft: () => ({ ms: 1500, back: settle(70,1.3), head: [[90,0,4],[280,0,-3,0,0,6],[480,0,1],[1100,0,-1,0,0,3],[1450,0,0]], face: [[0,'track'],[190,'soft'],[500,'smile'],[1250,'soft']], tail: flutter(420, 7), ...ears([[60,14],[260,-10],[460,5],[650,0]]), charm: [60,.7] }),
  // Flat as a rug on the ground. Gets up, and shakes itself into shape.
  firm: () => ({ ms: 2850, own: [500,2300], oneWay: true, turn: [[620,-40],[2150,null]], pose: [[0,'sleep'],[520,'peer'],[800,'stand'],[1950,'crouch'],[2080,'sit']], shake: { at: 980, ms: 950, power: 10, hz: 5 }, wag: { at: 1120, ms: 880, power: 3.6, hz: 5 }, shed: [1100,3,1,1], face: [[0,'rest'],[260,'squint'],[430,'wide'],[950,'rest'],[1900,'wide'],[2300,'soft']],
    back: [[70,0,0,0,1.16,.74],[260,0,0,0,.95,1.08],[460,0,0,0,1.03,.97],[700,0,0],[1000,0,0,0,1.03,1],[1850,0,0,0,1.03,1],...settle(2080,.7)], ...ears([[60,19],[260,-12],[460,6],[650,0]]), head: [[90,0,3,0,0,-6],[280,0,-2,0,0,5],[480,0,0],[610,0,-5],[780,0,0],[1000,0,4,0,0,-10],[1750,0,3,0,0,-8],[1980,0,-2,0,0,6],[2400,0,0]], charm: [70,1.2] }),
  // Woken by your keys. The deeper it slept, the higher it goes, legs and all.
  keyWake: (nap = 'light') => {
    const deep = nap === 'dream' || nap === 'deep', early = nap === 'dozing', hold = nap === 'dream' ? 130 : deep ? 95 : early ? 30 : 55, air = deep ? 290 : early ? 190 : 240, land = hold+60+air, ms = deep ? 1000 : early ? 760 : 860
    return { ms, pose: [[0,'sleep'],[hold,'crouch'],[hold+60,'stand'],[land,'crouch'],[land+110,'sit']], hop: [[hold+60,air,deep ? 11 : early ? 4 : 7]], face: [[0,'rest'],[hold,'squint'],[hold+45,'wide'],[land+200,'track']], shed: deep ? [hold+160,2,.83,.68] : undefined, charm: [hold+80,deep ? .9 : .5],
      head: [[hold,0,2],[hold+150,0,deep ? -4 : -3,nap === 'dream' ? 7 : 3,0,9],[land,0,3,-2,0,-6],[land+180,0,-1,0,0,2],[ms,0,0]], back: [[hold,0,0,0,1.06,.91],[hold+150,0,0,0,.93,deep ? 1.1 : 1.06],[land+20,0,0,0,1.1,.86],[land+190,0,0,0,.97,1.04],[ms,0,0]], ...ears([[hold,0],[hold+130,-16],[land+30,17],[land+190,-5],[ms,0]]) }
  },
  // So many keys. Its jaw goes along with them.
  keys: () => ({ ms: 1230, face: [[0,'track'],[400,'alert'],[900,'track']], tongue: jaw(60, 6, 180), head: [[200,1,2,4,3,-5],[420,-1,2,-4,-3,-5],[640,1,2,4,3,-5],[860,-1,2,-3,-2,-4],[1230,0,0]], ...ears([[120,-10],[900,-8],[1150,0]]) }),
  // Stops chewing. Why did you stop?
  pause: () => ({ ms: 1600, face: [[0,'track'],[180,'alert'],[420,'wide'],[1300,'soft']], tongue: [[0,.42],[420,0],...jaw(1120, 1)], head: [[160,0,-2,0,0,5],[460,1,0,15,0,3],[1080,1,0,14,0,3],[1350,0,-1,-2],[1600,0,0]], ear: [[150,-13],[460,8],[1000,8],[1300,0]], otherEar: [[150,-13],[1000,-12],[1350,0]] }),
  // Off we go! A hop on the spot, head first.
  begin: () => ({ ms: 1500, oneWay: true, turn: [[40,-30],[1150,null]], pose: [[0,'crouch'],[120,'stand'],[410,'crouch'],[540,'sit']], hop: [[130,270,9]], face: [[0,'wide'],[700,'focus'],[1050,'track']], ...ears([[90,8],[260,-15],[420,15],[620,-10],[1150,-6],[1450,0]]), tail: flutter(560, 7), ...steps(700, 2, 200, 9, 5),
    head: [[100,0,4],[250,0,-3,0,0,8],[420,0,3,0,0,-6],[700,0,0,0,0,-10],[1050,0,0,0,0,-10],[1300,0,-1],[1450,0,0]], back: [[100,0,0,0,1.09,.87],[260,0,0,0,.94,1.07],...settle(420)], charm: [160,1] }),
  // Seen it. A nod with that heavy head.
  noted: () => ({ ms: 1300, oneWay: true, turn: [[40,-24],[950,null]], face: [[0,'track'],[130,'soft'],[330,'rest'],[620,'smile'],[1000,'soft']], tail: flutter(480, 6, 16), head: [[130,0,-3,0,0,8],[340,0,5,0,0,-18],[580,0,-2,0,0,5],[1250,0,0]], ...ears([[130,-9],[340,14],[560,-4],[750,0]]), back: [[130,0,0],[340,0,0,0,1.04,.95],[600,0,0]], charm: [320,.5] }),
  // There is a question on the card. Stamps: here!
  wait: () => ({ ms: 1580, face: [[0,'alert'],[300,'wide'],[1250,'soft']], paw: [[160,0,0],[300,1,-12,0,0,7],[400,1,1,0,0,7],[560,1,-12,0,0,7],[660,1,1,0,0,7],[1050,1,0,0,0,6],[1300,0,0]], head: [[180,0,0],[300,0,-1,4,0,4],[420,0,2,2,0,-10],[560,0,-1,4,0,4],[680,0,2,2,0,-10],[900,1,-1,12,0,2],[1200,1,-1,11,0,2],[1500,0,0]], back: [[300,0,0],[420,0,0,0,1.05,.95],[560,0,0],[680,0,0,0,1.05,.95],[900,0,0]], ...ears([[150,-12],[420,8],[560,-8],[680,8],[900,-9],[1350,0]]) }),
  // Lies down in front of the cursor and chews it over, for as long as it takes.
  ponder: () => ({ ms: PONDER_MS, caret: true, pose: [[0,'crouch'],[850,'mope'],[7200,'crouch'],[7420,'sit']], face: [[0,'track'],[320,'alert'],[2600,'soft'],[4300,'wide'],[5300,'sleepy'],[6150,'wide'],[7500,'soft']], tongue: [...jaw(1100, 5),...jaw(3000, 3),...jaw(4900, 3, 420)],
    head: [[0,0,0],[90,0,-4],[260,0,0],[700,0,0],...mill(1100, 5),[2850,0,0],...mill(3000, 3, 0, 9),[4150,0,-1,9],[4400,0,-1,-10],...mill(4900, 3, 0, -9, 0, 420),[6150,0,-1,0,0,4],[7200,0,0]], ...ears([[1300,0],[1420,-12],[1560,7],[1700,0],[4300,0],[4420,-12],[4750,0],[6050,0],[6160,-14],[6500,0]]), tail: [[2600,0],[2700,-14],[2800,14],[2920,0],[6200,0],[6300,-14],[6420,14],[6540,-10],[6680,0]] }),
  // Round and round in little leaps, and then the world goes on turning.
  chase: () => {
    const step = 150, n = 8, end = 150+n*step
    return { ms: 3100, own: [0,2950], spin: true, pose: [[0,'crouch'],[150,'stand'],[end,'crouch'],[end+140,'sit']], turn: [...list(n).map((i): [number, number] => [150+i*step,(i+1)*90]),[end+60,null]], lead: [[0,30],[150,46],[end-step,16],[end+60,null]], hop: list(4).map(i => [180+i*2*step,250,7]), face: [[0,'wide'],[300,'smile'],[end,'rest'],[end+260,'droopy'],[end+760,'wide'],[2500,'soft']], tongue: [[250,.6],[end,0],...jaw(2300, 2, 300)],
      head: [[end,0,3],[end+170,4,2,9,0,-5],[end+470,-4,1,-10,0,3],[end+760,2,0,6],[end+980,0,0,-3],[2300,0,0],[2950,0,0]], back: [[60,0,0,0,1.07,.9],[250,0,0],[end+120,1,0,0,1.1,.87],[end+440,-2.4,0,-4],[end+730,1.6,0,3],[end+1000,0,0]], ...ears([[end,0],[end+140,17],[end+360,-10],[end+620,0]]), charm: [end+100,1.2] }
  },
  // Over it goes, all wool underneath. The legs go on walking for as long as the finger stays.
  belly: () => ({ ms: 4200, pose: [[0,'crouch'],[200,'hug'],[370,'belly']], turn: [[0,0]], lead: [[0,6],[500,null]], face: [[0,'wide'],[360,'smile']], tongue: [[480,.6]], charm: [330,1], ...steps(560, 9, 260, 4, 3), kick: { at: 700, ms: 2900, power: .35, hz: 1.9 }, back: [[420,0,0,0,1.08,.94],[700,2,0],[1050,-2,0],[1400,2,0],[1750,-2,0],[2400,0,0]], head: [[130,0,0],[260,0,-18],[330,0,-18],[440,0,0],[700,-1,1,6],[1050,1,-1,-6],[1400,-1,1,6],[1750,1,-1,-5],[2500,0,1,3],[4200,0,1,3]], ...ears([[150,10],[4200,10]]) }),
  // That is the spot! One hind leg goes by itself. mascot.ts strings these together.
  hug: () => {
    const at = between(120,320), ms = between(900,1450)
    return { ms: 2600, pose: [[0,'belly']], face: [[0,'smile'],[at+60,'rest'],[at+ms+250,'smile']], tongue: [[0,.6]], foot: [[at-80,0,0],[at+70,2,-3,0,0,5],[at+ms,2,-3,0,0,5],[at+ms+250,0,0]], scratch: { at, ms, power: 6, hz: between(6,7) }, ...ears([[0,10],[2600,10]]), head: [[0,0,1,3],[at+120,2,2,9,0,7],[at+ms,2,2,9,0,7],[at+ms+350,0,1,3],[2600,0,1,3]], back: [[at,0,0],[at+200,2,0,3],[at+ms,2,0,3],[at+ms+300,0,0]], tail: flutter(at+100, 10) }
  },
  // The best moment of the day, and something to chew with it.
  laze: () => {
    const at = between(500,1100), slow = between(900,1300)
    return { ms: 5400, pose: [[0,'belly']], face: [[0,'smile'],[at,'droopy'],[at+1900,'rest'],[at+3300,'smile']], tongue: [[0,.6],[at,0],...jaw(at+200, 5),[at+3300,.6]], ...ears([[0,10],[5400,10]]), head: [[0,0,1,3],[at,-1,2,-7],[at+slow*1.4,1,1,6],[at+slow*2.8,-1,2,-5],[5400,0,1,3]], back: [[300,0,0],[300+slow,2,0],[300+slow*2,-2,0],[300+slow*3,0,0]], paw: [[300,0,0],[300+slow,2,3,0,0,3],[300+slow*2,1,-3,0,0,3],[300+slow*3,0,0]], otherPaw: [[450,0,0],[450+slow*1.2,2,4,0,0,2],[450+slow*2.4,0,0]] }
  },
  // Up again, and the wool back where it belongs.
  upright: () => ({ ms: 1800, own: [0,1100], pose: [[0,'hug'],[130,'crouch'],[300,'sit']], face: [[0,'squint'],[250,'wide'],[420,'rest'],[1050,'smile'],[1500,'soft']], shake: { at: 400, ms: 760, power: 7.5, hz: 4.8 }, wag: { at: 500, ms: 720, power: 3, hz: 5 }, shed: [520,2,.9,.7], charm: [440,.8], tail: flutter(1100, 5), head: [[210,0,0],[400,0,1,0,0,-5],[1050,0,1],[1250,0,-2,0,0,5],[1750,0,0]], back: [[190,0,0,0,1.07,.89],[400,0,0,0,.97,1.05],[700,0,0,0,1.03,1],[1150,0,0]] }),
}

export const greetings: Moves['greetings'] = {
  playful: play(),
  // An ear rub. Pushes the ear into the hand.
  nuzzle: { ms: 1450, own: [120,1200], ear: [[80,9],[260,18,.3],[1000,15,.25],[1300,0]], otherEar: [[200,8],[1000,6],[1300,0]], head: [[110,1,1,3],[330,4,0,15,0,3],[620,3,1,10,0,1],[900,4,0,16,0,4],[1150,2,0,5],[1450,0,0]], tail: flutter(300, 9), face: [[0,'soft'],[150,'squint'],[330,'rest'],[1050,'smile'],[1250,'soft']], back: [[330,2.4,0],[950,2.4,0],[1350,0,0]] },
  // Where a cat rubs its cheek on you, a sheep says hello. Chin up, mouth wide: baa! And the tail says the same.
  cheek: { ms: 2300, own: [0,1900], oneWay: true, turn: [[0,-26],[1900,null]], ...baa(430, 760), face: [[0,'wide'],[400,'rest'],[1180,'smile'],[1950,'soft']], tail: flutter(520, 12), ...ears([[140,-12],[420,10],[1160,8],[1320,-10],[1600,0]]),
  head: [[170,0,3,0,0,-7],[430,0,-3,0,0,13],[1160,0,-3,2,0,11],[1380,0,1,7,0,-2],[1750,0,0,5],[2200,0,0]], back: [[170,0,0,0,1.06,.92],[430,0,0,0,.95,1.07],[1160,0,0,0,.97,1.04],[1400,0,0,0,1.02,.98],[1700,0,0]], charm: [420,.7] },
  // Is that to eat? Tries it with its lips.
  sniff: { ms: 2000, head: [[140,3,0,3,0,2],[260,4,1,4,0,-2],[370,4,-1,3,0,3],[480,5,1,5,0,-2],[600,5,0,4,0,2],[1000,4,0,4,0,0],[1250,0,-1],...mill(1300, 2, 0, 0, 0, 280),[1950,0,0]], tongue: [[560,.4],[660,0],[760,.4],[860,0],[960,.4],[1060,0],...jaw(1300, 2, 280)], ...ears([[100,-11],[700,-8],[1050,7],[1250,0]]), face: [[0,'track'],[150,'focus'],[1050,'wide'],[1300,'soft']], back: [[250,1.6,0],[1000,2,0],[1250,0,0]] },
  // Scrapes with one hoof: go on, do that again.
  knead: { ms: 1900, own: [0,1500], oneWay: true, turn: [[0,-24],[1500,null]], face: [[0,'track'],[160,'wide'],[900,'smile'],[1600,'soft']], otherPaw: [[110,0,0],...list(3).flatMap((i): Beat[] => [[240+i*350,1,-10,0,0,10],[370+i*350,1,1,0,0,9],[450+i*350,0,0,0,0,-1]]),[1300,0,0]], head: [[110,0,1],[360,0,2,-3,0,-9],[1150,0,2,-3,0,-9],[1400,0,-2,4,0,6],[1800,0,0]], ...ears([[120,-10],[360,8],[1150,8],[1400,-6],[1600,0]]), tail: flutter(1200, 5), back: [[360,0,0,0,1.03,.97],[1150,0,0,0,1.03,.97],[1500,0,0]] },
}

export const pulses: Moves['pulses'] = {
  yawn: { ms: 1250, own: [0,1050], face: [[0,'droopy'],[190,'rest'],[1250,'rest']], tongue: [[150,-1],[780,0]], head: [[340,0,-4,-4,0,14],[700,0,-3,-3,0,11],[960,0,1,2],[1250,0,0]], ...ears([[320,16],[720,14],[1050,0]]) },
  typing: { ms: 660, face: [[0,'track']], tongue: jaw(60, 2, 280), head: [[150,.7,2,2,0,-3],[300,0,1],[450,-.7,2,-2,0,-3],[660,0,0]], ...ears([[140,-9],[420,-5],[620,0]]) },
  listening: { ms: 1700, head: [[120,0,-1,-3],[340,1,0,17,0,2],[1250,1,0,16,0,2],[1450,0,-1,-2],[1700,0,0]], ear: [[130,-15],[1200,-12],[1500,0]], otherEar: [[200,9],[1200,8],[1500,0]], face: [[60,'wide'],[1400,'soft']] },
  // Ducks under the hand, comes up into it, and its eyes fall shut. The tail cannot keep still.
  affection: { ms: 3000, own: [0,2700], oneWay: true, turn: [[0,-26],[2650,null]], ...ears([[80,0],[330,20,.2],[2250,18,.2],[2560,-7],[2850,0]]), tail: flutter(520, 20), face: [[0,'alert'],[150,'squint'],[300,'rest'],[2350,'smile'],[2750,'soft']], charm: [420,.5],
  head: [[190,0,5,0,0,-9],[520,1,-3,7,0,9],[900,0,2,-2,0,-3],[1260,-1,-3,-7,0,9],[1660,0,2,2,0,-3],[2020,1,-3,7,0,9],[2450,0,0],[3000,0,0]], back: [[190,0,0,0,1.08,.89],[520,1,0,0,.96,1.06],[900,0,0,0,1.05,.94],[1260,-1,0,0,.96,1.06],[1660,0,0,0,1.05,.94],[2020,1,0,0,.96,1.06],[2500,0,0]] },
  'context-menu': { ms: 520, face: [[0,'wide']], head: [[150,0,-1,-5],[340,0,0,4],[520,0,0]], ...ears([[120,-14],[300,7],[520,0]]) },
  // Down on folded legs. Chews, looks left, chews, looks right.
  bored: { ms: 6400, own: [0,6400], pose: [[300,'peer'],[760,'mope']], face: [[0,'sleepy']], tongue: [...jaw(1300, 4, 400),...jaw(4000, 4, 400)], eyes: [[1680,-1.4,0],[2940,-1.4,0],[3720,1.4,0],[4980,1.4,0],[6000,0,0]], head: [[1100,0,0],...mill(1300, 4, 0, 3, 0, 400),[3300,0,0,3],[3500,0,-1,2,0,3],[3800,0,0],...mill(4000, 4, 0, -3, 0, 400),[6000,0,0],[6400,0,0]], ...ears([[2900,0],[3010,-13],[3150,8],[3300,0]]), back: [[3250,0,0],[3480,0,0,0,1.04,1.04],[3900,0,0,0,1,.97],[4600,0,0]] },
  // The toy is out. Head down, a stamp.
  stalk: { ms: 900, face: [[0,'wide'],[200,'focus']], pose: [[0,'bow'],[760,'sit']], head: [[250,0,0,0,0,-14],[600,0,1,0,0,-18],[900,0,0]], ...steps(260, 2, 210, 3, 9), ...ears([[100,-10],[300,9],[700,8],[880,0]]) },
  brushed: { ms: 430, ear: [[110,-16],[250,11],[430,0]] },
  // Helps. Scrapes at the card, one front hoof after the other.
  work: { ms: 1500, face: [[0,'track'],[250,'focus'],[1300,'soft']], ...steps(250, 4, 230, 9, 9), head: [[250,0,2,-2,0,-10],[480,0,3,2,0,-13],[710,0,2,-2,0,-10],[940,0,3,2,0,-13],[1250,0,-1],[1500,0,0]], ...ears([[200,8],[1100,6],[1400,0]]), tail: flutter(700, 5, 15) },
}
