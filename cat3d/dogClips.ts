// What a dog does. The cat looks first and decides later, a dog is already on its way: everything
// starts at once, goes through the whole body and ends in the tail. Beats as in clips.ts.
import { PONDER_MS } from '../scenes.ts'
import type { Beat, Clip, Moves } from './clips.ts'
import { between } from './math.ts'

export const list = (n: number) => Array.from({ length: n }, (_, i) => i)
/** Both ears alike, the second a breath later. */
export const ears = (beats: [at: number, degrees: number, back?: number][]): Partial<Clip> => ({ ear: beats, otherEar: beats.map(([at, ...rest]) => [at+40, ...rest]) })
/** Front paws in turn, `n` steps of `ms`, each so high and so far ahead. */
export const steps = (at: number, n: number, ms: number, high: number, ahead = 0): Partial<Clip> => {
  const paw = (odd: number): Beat[] => [...list(n).filter(i => i%2 === odd).flatMap((i): Beat[] => [[at+i*ms,0,0],[at+(i+.5)*ms,1,-high,0,0,ahead],[at+(i+1)*ms,0,0]]), [at+n*ms+120,0,0]]
  return { paw: paw(0), otherPaw: paw(1) }
}

/** The rump leads, the tail whips after it, the head sways a little against both. */
const wag = (): Clip => ({ ms: 2700, swish: { at: 170, ms: 2450, power: 4, hz: 3.4 }, face: [[0,'track'],[120,'wide'],[420,'smile'],[2300,'soft']], tongue: [[330,1],[2350,0]],
  back: [[150,0,0,0,1.05,.93],[330,0,0,0,.98,1.03],[2300,0,0,0,.98,1.03],[2650,0,0]], head: [[150,0,2],[340,0,-2,0,0,5],[2200,0,-2,0,0,5],[2650,0,0]], charm: [260,.5] })
/** Looks at you first, then tips its head over. Folded ears flop after it. */
const tilt = (): Clip => ({ ms: 3000, own: [0,2700], face: [[0,'track'],[90,'alert'],[620,'wide'],[1480,'rest'],[1590,'wide'],[2350,'soft']], charm: [640,.35],
  head: [[60,0,0,0,0,0],[300,0,-1.5,0,9,3],[560,-.5,-1.5,-4,9,3],[800,1.5,1,27,9,1],[960,1.5,1,24,9,1],[2150,1.5,1,24,9,1],[2420,0,-.5,-3,9,1],[2620,0,0,0,6,0],[3000,0,0]],
  back: [[560,0,0],[820,-1,0,0,.99,1.02],[2150,-1,0,0,.99,1.02],[2500,0,0]] })
/** Ducks under the hand, ears flat, and pushes up into it, again and again. */
const pat = (): Clip => ({ ms: 3000, own: [0,2700], oneWay: true, turn: [[0,-26],[2650,null]], swish: { at: 380, ms: 2350, power: 2.6, hz: 3 }, ...ears([[60,0],[330,46,.55],[2250,42,.5],[2560,-6],[2850,0]]),
  face: [[0,'alert'],[150,'squint'],[290,'smile'],[2380,'soft']], tongue: [[1180,1],[2420,0]], charm: [420,.5],
  head: [[190,0,6,0,0,-9],[470,1,-4,8,0,11],[820,0,2,-3,0,-2],[1130,-1,-5,-8,0,12],[1500,0,2,3,0,-1],[1830,1,-5,8,0,12],[2300,0,0,2,0,3],[2700,0,-1],[3000,0,0]],
  back: [[190,0,0,0,1.05,.92],[470,1,0,0,.97,1.06],[820,0,0,0,1.02,.97],[1130,-1,0,0,.97,1.06],[1500,0,0,0,1.02,.97],[1830,1,0,0,.97,1.06],[2400,0,0]] })
/** Elbows down, rump up: come on! Two leaps to and fro, and down again. */
const play = (): Clip => {
  const leap = 1430, beat = 360, again = leap+2*beat+60, up = again+820
  return { ms: up+720, own: [0,up+300], oneWay: true, turn: [[0,-46],[leap,-8],[leap+beat,-62],[again,-44],[up+200,null]], pose: [[0,'crouch'],[130,'bow'],[leap-150,'crouch'],[leap-20,'stand'],[again-30,'crouch'],[again+40,'bow'],[up,'crouch'],[up+130,'sit']],
    swish: { at: 280, ms: up-100, power: 4.4, hz: 3.7 }, hop: list(2).map(i => [leap+i*beat,270,9]), face: [[0,'alert'],[180,'wide'],[up,'smile'],[up+420,'soft']], tongue: [[420,1],[leap-120,0],[again+160,1],[up+380,0]], charm: [leap,1],
    ...ears([[90,8],[330,-10],[leap-60,-8],[leap+120,12],[leap+300,-6],[leap+beat+120,12],[again+60,-10],[up+100,-6],[up+400,0]]),
    head: [[110,0,3],[380,0,-2,0,0,10],[720,0,-1,13,0,8],[1060,0,-1,-12,0,8],[leap-80,0,3,0,0,-4],[leap+110,0,-3,0,0,8],[leap+beat,0,3,0,0,-5],[leap+beat+110,0,-3,0,0,8],[again+260,0,-2,-10,0,10],[up-120,0,-2,8,0,9],[up+240,0,-1,0,0,4],[up+640,0,0]],
    back: [[leap-90,0,0,0,1.07,.89],[leap+90,0,0,0,.95,1.07],[leap+beat-20,0,0,0,1.07,.9],[leap+beat+100,0,0,0,.95,1.07],[again,0,0,0,1.07,.9],[again+260,0,0],[up+60,0,0,0,1.06,.92],[up+260,0,0,0,.97,1.05],[up+520,0,0]] }
}
/** On its feet, head down, and the shake runs from the ears back to the rump. */
const shakeOff = (): Clip => ({ ms: 2700, own: [0,2300], oneWay: true, turn: [[0,-40],[2050,null]], pose: [[0,'crouch'],[120,'stand'],[1930,'crouch'],[2060,'sit']],
  shake: { at: 430, ms: 1350, power: 10, hz: 5.6 }, wag: { at: 640, ms: 1250, power: 3.5, hz: 5.6 }, shed: [600,3,1.05,1], charm: [560,1.3],
  face: [[0,'soft'],[330,'squint'],[430,'rest'],[1600,'squint'],[1780,'wide'],[2200,'soft']], tongue: [[1850,1],[2500,0]],
  head: [[150,0,2],[400,0,6,0,0,-14],[1350,0,5,0,0,-10],[1700,0,-3,0,0,8],[2060,0,2],[2300,0,-1],[2700,0,0]], back: [[110,0,0,0,1.05,.93],[330,0,0],[1950,0,0],[2100,0,0,0,1.05,.93],[2300,0,0,0,.98,1.03],[2600,0,0]] })
/** A hind leg up behind the ear, and it cannot stop. */
const scratch = (): Clip => ({ ms: 2500, own: [0,2250], turn: [[0,-34],[2050,null]], face: [[0,'track'],[190,'squint'],[430,'smile'],[1750,'rest'],[2050,'soft']], tongue: [[900,1],[1720,0]],
    foot: [[110,0,0],[330,20,-35,0,0,3],[1720,20,-35,0,0,3],[1960,0,0]], scratch: { at: 330, ms: 1420, power: 6, hz: 6.4 }, head: [[130,0,0],[360,3,4,20,0,-4],[1720,3,4,20,0,-4],[1960,0,0,-4],[2200,0,0]],
    ear: [[250,0],[420,-12],[1720,-12],[1950,8],[2200,0]], back: [[110,0,0],[380,-5,0,-9,1.02,.97],[1720,-5,0,-9,1.02,.97],[2000,0,0]], tail: [[300,0],[500,12],[1700,12],[2100,0]], charm: [500,.9], shed: [700,2,.9,.8] })
/** Once around its own bed, nose to the ground, before it drops. */
export const bed = (): Clip => {
  const step = 270, end = 140+4*step
  return { ms: end+1500, own: [0,end+1500], spin: true, pose: [[0,'crouch'],[140,'stand'],[end,'crouch'],[end+260,'sleep']], turn: [...list(4).map((i): [number, number] => [140+i*step,(i+1)*90]),[end,null]], lead: [[0,24],[140,38],[end-100,12],[end+80,null]],
    face: [[0,'sleepy'],[end+200,'droopy'],[end+620,'rest']], head: [[140,0,3,0,0,-8],[460,0,7,0,0,-18],[end-60,0,7,0,0,-18],[end+240,0,2,0,0,-4],[end+640,0,-2,3,0,5],[end+860,0,1],[end+1200,0,0]],
    back: [[end+300,0,0],[end+520,0,0,0,1.07,.9],[end+760,0,0,0,.98,1.03],[end+1050,0,0]], charm: [end+480,.5] }
}
/** A long stretch and a yawn. From its sleep, or the first one of the day. */
const stretch = (asleep: boolean): Clip => ({ ms: 3100, own: [0,2600], turn: [[0,-50],[2350,null]], pose: [[0,asleep?'sleep':'crouch'],[asleep?330:160,'bow'],[1550,'stand'],[1770,'crouch'],[1900,'sit']], tongue: [[600,-1],[1270,0],[2100,1],[2850,0]],
  swish: { at: 1500, ms: 1400, power: 3.2, hz: 3.3 }, face: [[0,asleep?'rest':'soft'],[170,'squint'],[430,'droopy'],[580,'rest'],[1340,'squint'],[1600,'soft'],[1950,'wide'],[2200,'smile'],[2750,'soft']], ...ears([[120,-12],[300,0],[580,24,.4],[1240,20,.3],[1500,0]]),
  head: [[170,0,-2,3],[420,0,0],[720,0,-3,-3,0,15],[1190,0,-3,-2,0,13],[1480,0,1,0,0,-4],[1800,0,2],[2050,0,-2,0,0,5],[2650,0,-1,0,0,3],[3050,0,0]], back: [[330,0,0],[900,0,0,0,.95,1.05],[1420,0,0],[1900,0,0,0,1.05,.93],[2100,0,0,0,.98,1.04],[2500,0,0]] })
export const rise = () => stretch(true)

/** Sits down hard, lets everything swing out, and shakes it off. */
const thud: Partial<Clip> = { back: [[70,0,0,0,1.15,.7],[260,0,0,0,.93,1.12],[450,0,0,0,1.03,.96],[640,0,0]], ...ears([[60,20,.3],[260,-12],[460,6],[650,0]]) }
/** Lies on its back, all paws in the air, and wriggles. */
const paddling = (at: number, n: number): Partial<Clip> => ({ ...steps(at, n, 260, 5, 3), pads: [[150,0],[400,.6]], otherPads: [[150,0],[400,.6]] })

export const reactions: Moves['reactions'] = {
  // Up on its haunches to whatever is above it.
  stand: () => ({ ms: 2150, oneWay: true, pose: [[0,'crouch'],[130,'ask'],[1600,'crouch'],[1740,'sit']], turn: [[90,-24],[1650,null]], swish: { at: 240, ms: 1450, power: 2.2, hz: 3.4 }, face: [[90,'track'],[300,'wide'],[1500,'soft']], tongue: [[520,1],[1500,0]],
    ...steps(430, 6, 190, 6, 2), head: [[110,0,3],[330,0,-3,0,0,8],[1500,0,-2,0,0,6],[1760,0,2],[2150,0,0]], back: [[110,0,0,0,1.06,.9],[330,0,0,0,.97,1.04],[1500,0,0],[1780,0,0,0,1.05,.93],[2050,0,0]], ...ears([[100,6],[330,-12],[1450,-8],[1800,5],[2050,0]]), charm: [320,.7] }),
  extend: () => stretch(false),
  // Woken from its depths: shakes itself from the ears to the tail.
  shake: () => ({ ms: 2450, own: [0,1900], oneWay: true, turn: [[0,-48],[1850,null]], pose: [[0,'sleep'],[280,'crouch'],[430,'stand'],[1600,'crouch'],[1730,'sit']], shake: { at: 620, ms: 950, power: 10, hz: 5.8 }, wag: { at: 760, ms: 860, power: 3.2, hz: 5.8 }, shed: [760,3,1,1], charm: [700,1.3],
    face: [[0,'rest'],[180,'squint'],[430,'sleepy'],[620,'rest'],[1420,'squint'],[1620,'wide'],[1950,'smile'],[2300,'soft']], tongue: [[1750,1],[2300,0]], swish: { at: 1650, ms: 780, power: 3, hz: 3.4 },
    head: [[180,0,-2,3,0,4],[420,0,2],[620,0,6,0,0,-13],[1260,0,5,0,0,-10],[1560,0,-3,0,0,8],[1760,0,2],[2050,0,-1],[2450,0,0]], back: [[430,0,0],[1600,0,0],[1780,0,0,0,1.06,.92],[1980,0,0,0,.98,1.03],[2300,0,0]] }),
  // Only dozing: up in one go, wide awake, there you are.
  rouse: () => ({ ms: 1500, own: [0,500], pose: [[0,'sleep'],[90,'crouch'],[210,'sit']], face: [[0,'rest'],[100,'squint'],[230,'wide'],[520,'smile'],[1250,'soft']], tongue: [[560,1],[1280,0]], swish: { at: 330, ms: 1100, power: 3.4, hz: 3.5 }, ...ears([[60,0],[200,20,.3],[380,-14],[640,0]]),
    head: [[90,0,2],[270,0,-5,0,0,9],[480,0,1],[760,0,-1,6,0,4],[1100,0,-1,-4,0,4],[1450,0,0]], back: [[90,0,0,0,1.05,.92],[290,0,0,0,.94,1.1],[500,0,0,0,1.03,.97],[750,0,0]], charm: [280,.9] }),
  // Digs itself a hollow in the floor.
  nest: () => ({ ms: 1500, own: [0,1500], pose: [[0,'crouch']], face: [[0,'track'],[200,'focus'],[1100,'sleepy']], ...steps(170, 7, 130, 10, 9), ...ears([[120,0],[260,14],[1050,10],[1350,0]]), wag: { at: 170, ms: 950, power: 1.6, hz: 3.85 },
    head: [[180,0,6,0,0,-15],[1050,0,6,0,0,-15],[1250,0,1,4,0,-3],[1500,0,0]], back: [[150,0,0],[320,0,0,0,1.02,1.05],[1050,0,0,0,1.02,1.05],[1300,0,0]], tail: [[150,0],[400,-14],[700,10],[1000,-12],[1350,0]] }),
  // The head sinks until it wakes itself up. Was that you?
  nod: () => ({ ms: 1750, own: [0,1050], face: [[0,'sleepy'],[420,'droopy'],[640,'rest'],[1010,'wide'],[1500,'soft']], head: [[320,0,2,2,0,-4],[640,0,6,4,0,-12],[900,0,9,6,0,-17],[1060,0,-4,-3,0,9],[1230,0,1],[1750,0,0]],
    ...ears([[600,0],[960,10],[1080,-16],[1280,6],[1500,0]]), back: [[500,0,0],[890,0,0,0,1.04,.94],[1070,0,0,0,.96,1.07],[1320,0,0]], tail: [[1060,0],[1180,-14],[1330,8],[1500,0]] }),
  groom: () => Math.random() < .7 ? scratch() : shakeOff(),
  // Runs in its sleep, and the tail beats the floor.
  dream: () => {
    const { paw, otherPaw } = steps(200, 13, 115, 3, 3)
    return { ms: 3100, paw, otherPaw, kick: { at: 260, ms: 1600, power: .4, hz: 4.3 }, ear: [[60,0],[190,-16],[300,5],[430,0],[1150,0],[1260,-16],[1400,0]], otherEar: [[560,0],[680,-14],[800,4],[930,0]],
      head: [[250,0,0],[420,0,-1.5,2],[700,0,0],[1050,0,-1.5,-2],[1400,0,0]], tail: [[1700,0],[1820,-17],[1960,0],[2120,-17],[2260,0],[2420,-13],[2600,0]] }
  },
  // Licks its nose, twice, and is quite content.
  lick: () => ({ ms: 1750, own: [0,1450], face: [[0,'soft'],[230,'squint'],[1050,'rest'],[1300,'soft']], tongue: [[280,2],[520,0],[700,2],[960,0]], head: [[280,0,-2,2,0,7],[500,0,1,1,0,-3],[660,0,-2,-2,0,8],[900,0,1,0,0,-4],[1250,0,0,3,0,3],[1700,0,0]], ...ears([[880,0],[1010,9],[1200,0]]), tail: [[950,0],[1120,-10],[1300,7],[1500,0]] }),
  // Leans into the hand that has begun.
  lean: () => ({ ms: 910, face: [[60,'soft'],[260,'squint']], head: [[200,4,-1,10,0,5],[710,5,-1,12,0,5],[910,0,0]], ear: [[180,30,.4],[760,26,.35],[900,0]], back: [[240,2,0],[720,2.4,0],[910,0,0]], swish: { at: 260, ms: 640, power: 1.8, hz: 3 } }),
  // Why did it stop? Nudges with its nose.
  peek: () => ({ ms: 1450, head: [[0,5,-1,12,0,5],[230,1,0,0,0,3],[480,2,-5,5,0,14],[640,2,-1,4,0,5],[860,2,-5,6,0,14],[1080,0,0,3],[1450,0,0]], face: [[0,'squint'],[160,'wide'],[1100,'soft']], ...ears([[160,-10],[1000,-6],[1300,0]]), tail: [[500,0],[620,-14],[760,9],[900,-12],[1100,0]] }),
  // It goes on! Melts.
  trust: () => ({ ms: 2000, own: [0,1750], face: [[0,'squint'],[140,'smile'],[1700,'soft']], tongue: [[420,1],[1600,0]], swish: { at: 160, ms: 1650, power: 3, hz: 3.1 }, ...ears([[140,44,.5],[1450,40,.45],[1750,0]]),
    head: [[0,3,-1,8],[330,5,-3,14,0,10],[720,2,1,6,0,3],[1100,5,-3,15,0,11],[1500,2,0,5,0,3],[1950,0,0]], back: [[330,2,0,0,.97,1.06],[720,0,0],[1100,2,0,0,.97,1.06],[1700,0,0]], charm: [340,.5] }),
  // Poked too often. Not cross, only a little hurt, and it says so with its brows.
  flinch: () => ({ ms: 1900, head: [[140,-6,4,-7],[420,-4,3,-5,0,-6],[1150,-3,2,-4,0,-3],[1500,0,0]], back: [[130,-2,0,0,1.07,.86],[380,-1,0,0,1.04,.92],[1150,-1,0,0,1.03,.94],[1600,0,0]], ...ears([[100,52,.5],[1100,44,.45],[1550,0]]), worry: [[180,0],[420,1],[1200,1],[1550,0]],
    face: [[0,'rest'],[240,'alert'],[1500,'soft']], eyes: [[380,0,0],[560,0,-1.4],[1200,0,-1.4],[1500,0,0]], tail: [[120,20],[1200,14],[1600,0]] }),
  // A cheek is for leaning on.
  cheek: () => ({ ms: 1700, own: [120,1450], face: [[0,'alert'],[130,'smile'],[1450,'soft']], tongue: [[420,1],[1350,0]], swish: { at: 200, ms: 1300, power: 3, hz: 3.3 }, head: [[120,-2,0,-5],[340,6,-1,17,0,6],[650,4,0,12,0,4],[950,6,-1,18,0,7],[1350,3,0,7],[1700,0,0]], ear: [[200,34,.4],[1200,28,.35],[1500,0]], back: [[330,2.4,0],[1200,2,0],[1600,0,0]], charm: [330,.6] }),
  // Right there! The rump comes up, one hind leg drums along by itself.
  back: () => ({ ms: 2250, own: [0,1900], oneWay: true, turn: [[0,-58],[1950,null]], pose: [[0,'crouch'],[110,'bow'],[1750,'crouch'],[1880,'sit']], face: [[0,'alert'],[130,'squint'],[330,'smile'],[1800,'soft']], tongue: [[480,1],[1700,0]], swish: { at: 230, ms: 1600, power: 4.2, hz: 3.4 },
    head: [[130,0,2],[400,0,-3,6,0,12],[900,0,-2,-6,0,9],[1400,0,-3,6,0,12],[1780,0,1],[2200,0,0]], foot: [[420,0,0],[540,2,-5],[1500,2,-5],[1650,0,0]], scratch: { at: 520, ms: 1050, power: 4.5, hz: 7 }, ...ears([[130,0],[360,30,.4],[1600,26,.35],[1850,0]]), charm: [300,.8] }),
  // Who was that? Ah. Wags it, now that everyone is looking.
  tail: () => ({ ms: 2100, own: [0,1500], face: [[0,'wide'],[600,'alert'],[1050,'smile'],[1800,'soft']], oneWay: true, turn: [[60,-56],[1500,null]], lead: [[60,94],[1080,null]], head: [[70,0,-2],[330,0,2,4,0,-9],[900,0,2,8,0,-9],[1250,0,-1],[2050,0,0]], tail: [[40,-18],[230,14],[430,-6],[640,0]], swish: { at: 760, ms: 1300, power: 4, hz: 3.6 },
    tongue: [[1080,1],[1850,0]], ...ears([[80,-14],[500,-8],[900,6],[1200,0]]), back: [[80,0,0,0,.95,1.07],[330,1,0],[1150,0,0,0,1.04,.95],[1500,0,0]], charm: [90,.8] }),
  // A jump backwards, front down: oh, a game?
  startle: () => ({ ms: 1500, pose: [[0,'crouch'],[150,'peer'],[960,'crouch'],[1080,'sit']], hop: [[40,170,5]], face: [[0,'wide'],[700,'alert'],[1000,'soft']], head: [[70,-5,-3,-5,0,5],[260,-3,2,0,0,-3],[560,0,-1,14],[920,0,-1,14],[1200,0,0]], ...ears([[60,-16],[200,18,.3],[420,-10],[900,-8],[1250,0]]), swish: { at: 480, ms: 850, power: 3, hz: 3.8 }, back: [[60,-3,0,0,.96,1.06],[230,-1,0,0,1.06,.92],[520,0,0]], charm: [200,.8] }),
  // The head whips after it, then the rest of the dog.
  pass: () => ({ ms: 1150, pose: [[0,'crouch'],[620,'sit']], face: [[0,'wide'],[560,'alert'],[950,'soft']], head: [[70,-2,1],[250,6,1,9,12],[560,4,0,6,8],[820,0,-1],[1150,0,0]], ...ears([[60,-12],[260,-14],[700,5],[950,0]]), swish: { at: 260, ms: 750, power: 2.6, hz: 3.8 }, back: [[220,3,0,0,1.03,.94],[560,2,0],[900,0,0]] }),
  // Gone. The nose looks for it along the ground.
  search: () => ({ ms: 1900, own: [0,1500], pose: [[0,'crouch'],[1330,'sit']], face: [[0,'track'],[200,'focus'],[1050,'alert'],[1600,'soft']], head: [[230,4,7,5,10,-16],[330,4,8,5,10,-20],[430,4,7,4,8,-16],[560,2,8,0,0,-20],[680,-1,7,-3,-8,-16],[790,-3,8,-4,-12,-20],[1050,-3,7,-4,-12,-16],[1280,0,-3,0,0,8],[1600,0,-1],[1900,0,0]], ...ears([[180,8],[1050,8],[1280,-12],[1700,0]]), tail: [[200,0],[420,-9],[640,7],[860,-9],[1080,7],[1400,0]] }),
  // Looks after you, and its ears go down with every step you take.
  farewell: () => ({ ms: 1900, face: [[0,'track'],[200,'wide'],[1500,'soft']], head: [[180,5,-2,3,14,4],[760,6,-1,5,15,2],[1250,4,2,8,8,-6],[1900,0,0]], ...ears([[130,-12],[520,-10],[1050,30,.3],[1500,24,.2],[1850,0]]), worry: [[760,0],[1100,.8],[1500,.8],[1800,0]], back: [[200,2,0,0,.97,1.05],[760,2,0],[1250,0,0,0,1.03,.95],[1800,0,0]], tail: [[120,0],[260,-13],[420,9],[620,-9],[860,4],[1200,12],[1800,0]] }),
  curious: tilt,
  // You are back!! After all this time!
  return: () => ({ ms: 1900, own: [0,1200], oneWay: true, turn: [[0,-24],[1350,null]], face: [[0,'wide'],[260,'smile'],[1500,'soft']], tongue: [[240,1],[1550,0]], swish: { at: 60, ms: 1750, power: 5, hz: 3.8 }, hop: [[120,210,4],[400,210,4]], ...steps(150, 6, 150, 12, 4), ...ears([[80,8],[240,30,.35],[1150,26,.3],[1450,-5],[1700,0]]),
    head: [[90,0,4,0,0,-4],[250,0,-4,0,0,9],[1150,0,-3,0,0,7],[1700,0,0]], back: [[90,0,0,0,1.07,.89],[250,0,0,0,.95,1.07],[1100,0,0],[1500,0,0]], charm: [150,1.1] }),
  // Is it coming or not? Shifts from one paw to the other.
  hesitate: () => ({ ms: 1450, face: [[0,'alert'],[350,'wide'],[1150,'soft']], ...steps(230, 4, 190, 6), head: [[200,1,-1,8],[480,-1,0,-9],[780,1,-1,8],[1080,0,-1],[1450,0,0]], back: [[230,1.2,0,2],[480,-1.2,0,-2],[780,1.2,0,2],[1100,0,0]], ...ears([[120,-12],[900,-10],[1250,0]]), tail: [[300,0],[430,-13],[580,9],[730,-13],[900,0]] }),
  // Down in front, rump up: throw it already! mascot.ts needs an answer after 380 ms.
  spring: () => ({ ms: 440, oneWay: true, turn: [[0,-40]], pose: [[0,'crouch'],[60,'bow']], face: [[0,'wide']], head: [[90,0,2],[260,1,-3,5,0,9],[440,1,-3,5,0,9]], ...ears([[60,8],[220,-14],[440,-14]]), wag: { at: 90, ms: 350, power: 3, hz: 6 }, back: [[80,0,0,0,1.06,.9],[260,0,0],[440,0,0]] }),
  // Both paws on it. Proud of it.
  caught: () => ({ ms: 1900, own: [150,1500], pose: [[0,'bow'],[70,'stand'],[330,'peer'],[1250,'crouch'],[1360,'sit']], hop: [[60,270,9]], paw: [[0,0,0],[160,2,-12,0,0,8],[330,-3,0,0,0,4],[1200,-3,0,0,0,4],[1400,0,0]], otherPaw: [[0,0,0],[160,2,-12,0,0,8],[330,-3,0,0,0,4],[1200,-3,0,0,0,4],[1400,0,0]],
    face: [[0,'wide'],[340,'focus'],[600,'smile'],[1650,'soft']], tongue: [[640,1],[1600,0]], swish: { at: 380, ms: 1350, power: 4.2, hz: 3.7 }, head: [[150,0,-2,0,0,6],[370,0,4,0,0,-12],[640,0,-1,8,0,6],[1050,0,-1,-7,0,6],[1400,0,-1],[1900,0,0]], ...ears([[150,14],[360,-12],[600,0]]), back: [[180,0,0,0,.95,1.06],[380,0,0,0,1.09,.86],[600,0,0]], charm: [370,1.1] }),
  // Past it, onto its seat. Funny, where did it go?
  miss: () => ({ ms: 2000, oneWay: true, turn: [[0,-40],[330,-58],[900,null]], pose: [[0,'bow'],[70,'stand'],[340,'crouch'],[470,'catch'],[1250,'sit']], hop: [[60,280,10]], face: [[0,'wide'],[340,'rest'],[560,'wide'],[1500,'soft']], paw: [[0,0,0],[190,5,-22,0,0,9],[400,0,0]], otherPaw: [[0,0,0],[190,5,-22,0,0,9],[420,0,0]],
    head: [[180,2,-3,4,0,8],[380,0,5,0,0,-9],[680,5,0,6,14],[960,-5,0,-6,-14],[1250,0,-1,15],[1700,0,0]], ...ears([[180,14],[390,-16],[600,8],[800,0]]), back: [[180,0,0,0,.95,1.06],[400,0,0,0,1.1,.84],[620,0,0,0,.97,1.04],[850,0,0]], tail: [[900,0],[1060,-12],[1240,8],[1420,0]], charm: [390,1.2] }),
  // Nearly went. Rocks back and tips its head: well?
  brake: () => ({ ms: 1250, pose: [[0,'bow'],[90,'crouch'],[330,'sit']], face: [[0,'wide'],[950,'soft']], head: [[70,3,1,3],[250,-4,1,-6],[470,1,0,19],[850,1,0,18],[1200,0,0]], back: [[70,3,0,0,1.05,.92],[260,-3,0,0,.98,1.03],[520,0,0]], ...ears([[80,16],[270,-12],[850,-8],[1100,0]]), tail: [[400,0],[540,-14],[700,9],[860,0]] }),
  // Oh! Up we go. It rather likes it.
  lift: () => ({ ms: 1100, face: [[0,'wide'],[620,'smile'],[1000,'soft']], tongue: [[640,1],[1050,0]], ...ears([[80,24,.4],[380,-10],[650,0]]), charm: [65,1] }),
  // Four paws on a wall that will not hold them.
  grip: () => ({ ms: 1050, head: [[140,0,4,-5],[300,0,0,5],[460,0,3,-5],[620,0,0,4],[780,0,2,-3],[1050,0,0]], ...ears([[140,24,.4],[380,-10],[640,8],[900,0]]), face: [[0,'wide']], worry: [[120,0],[300,.8],[1050,.8]], charm: [100,.9] }),
  brace: () => ({ ms: 510, face: [[0,'wide'],[240,'alert']], ...ears([[140,-14],[510,-10]]) }),
  soft: () => ({ ms: 1500, back: [[70,0,0,0,1.08,.84],[260,0,0,0,.95,1.07],[450,0,0,0,1.02,.98],[650,0,0]], head: [[90,0,5],[280,0,-3,0,0,6],[480,0,0],[1100,0,-1,0,0,3],[1450,0,0]], face: [[0,'track'],[190,'smile'],[1250,'soft']], tongue: [[260,1],[1250,0]], swish: { at: 230, ms: 1200, power: 3.4, hz: 3.4 }, ...ears([[60,14],[260,-10],[500,0]]), charm: [60,.7] }),
  // Flat for a moment. Then it shakes that off too.
  firm: () => ({ ms: 2650, ...thud, own: [500,2150], oneWay: true, turn: [[560,-40],[1950,null]], pose: [[0,'crouch'],[170,'catch'],[560,'crouch'],[680,'stand'],[1750,'crouch'],[1880,'sit']], shake: { at: 860, ms: 880, power: 9, hz: 5.8 }, wag: { at: 1000, ms: 800, power: 3, hz: 5.8 }, shed: [980,3,1,1],
    face: [[0,'rest'],[260,'squint'],[430,'wide'],[830,'rest'],[1700,'wide'],[2050,'smile'],[2450,'soft']], tongue: [[1900,1],[2450,0]], head: [[90,0,6,0,0,-8],[280,0,-3,0,0,6],[520,0,0],[850,0,6,0,0,-12],[1500,0,5,0,0,-9],[1800,0,-2,0,0,6],[2200,0,0]], charm: [70,1.2] }),
  // Woken by your keys. The deeper it slept, the higher it flies.
  keyWake: (nap = 'light') => {
    const deep = nap === 'dream' || nap === 'deep', early = nap === 'dozing', hold = nap === 'dream' ? 130 : deep ? 95 : early ? 30 : 55, peak = hold+(deep ? 170 : 135), high = deep ? 1.18 : early ? 1.06 : 1.11, ms = deep ? 1000 : early ? 760 : 860
    return { ms, pose: [[0,'sleep'],[hold,'crouch'],[hold+80,'sit']], hop: deep ? [[hold+30,190,6]] : undefined, face: [[0,'rest'],[hold,'squint'],[hold+45,'wide'],[peak+330,'track']], swish: { at: peak+120, ms: ms-peak-120, power: 2.4, hz: 3.8 }, shed: deep ? [peak+110,2,.83,.68] : undefined, charm: [peak-50,deep ? .9 : .5],
      head: [[hold,0,2],[peak,0,deep ? -7 : -4,nap === 'dream' ? 9 : 3,0,9],[peak+150,0,3,-3,0,-5],[peak+330,0,-1,0,0,2],[ms,0,0]], back: [[hold,0,0,0,1.05,.92],[peak,0,0,0,.93,high],[peak+160,0,0,0,1.06,.9],[peak+360,0,0]], ...ears([[hold,0],[peak,-20],[peak+140,18],[peak+330,-6],[ms,0]]), tail: [[peak,0],[peak+90,-16],[peak+240,0]] }
  },
  // So many keys. Follows them with its nose.
  keys: () => ({ ms: 1230, face: [[0,'track'],[400,'alert'],[900,'track']], head: [[230,2,3,6,4,-5],[460,-2,3,-6,-4,-5],[690,2,3,6,4,-5],[920,-1,2,-3,0,-3],[1230,0,0]], ...ears([[120,-10],[900,-8],[1150,0]]), tail: [[250,0],[430,-12],[640,8],[850,-9],[1100,0]] }),
  // Why did you stop? Head to one side.
  pause: () => ({ ms: 1500, face: [[0,'track'],[180,'alert'],[420,'wide'],[1200,'soft']], head: [[160,0,-2,-4,0,5],[420,2,0,22,0,3],[1080,2,0,20,0,3],[1250,0,-1,-3],[1500,0,0]], ...ears([[150,-12],[1000,-8],[1300,0]]), tail: [[560,0],[700,-12],[860,8],[1020,0]] }),
  // On its feet in a flash: what are we doing?
  begin: () => ({ ms: 1500, oneWay: true, turn: [[40,-30],[1150,null]], pose: [[0,'crouch'],[120,'stand'],[1000,'crouch'],[1110,'sit']], hop: [[150,220,6],[430,190,4]], face: [[0,'wide'],[1050,'track']], tongue: [[380,1],[1000,0]], swish: { at: 170, ms: 1200, power: 4, hz: 3.8 }, ...ears([[90,8],[250,-16],[420,8],[620,-14],[1150,-8],[1450,0]]),
    head: [[100,0,4],[250,0,-3,0,0,8],[430,0,2,0,0,-3],[560,0,-2,0,0,7],[950,0,-2,0,0,5],[1150,0,2],[1450,0,0]], back: [[100,0,0,0,1.08,.88],[250,0,0,0,.95,1.06],[430,0,0,0,1.05,.94],[600,0,0],[1110,0,0,0,1.05,.93],[1350,0,0]], charm: [160,1] }),
  // Seen it. One nod and a few beats of the tail, for work that took no time.
  noted: () => ({ ms: 1300, oneWay: true, turn: [[40,-24],[950,null]], face: [[0,'track'],[130,'soft'],[300,'smile'],[1000,'soft']], tongue: [[420,1],[1000,0]], swish: { at: 300, ms: 900, power: 2.6, hz: 3.4 }, head: [[130,0,-4,0,0,9],[320,0,5,0,0,-16],[540,0,-2,0,0,5],[1250,0,0]], ...ears([[130,-8],[330,12],[560,0]]), charm: [300,.5] }),
  // There is a question on the card. A paw goes up as if in school.
  wait: () => ({ ms: 1580, face: [[0,'alert'],[300,'wide'],[1250,'soft']], paw: [[180,0,0],[420,3,-15,0,0,10],[1040,3,-13,0,0,10],[1300,0,0]], head: [[180,0,0],[440,1,-1,14,0,2],[1050,1,-1,13,0,2],[1400,0,0]], ...ears([[150,-12],[1000,-8],[1350,0]]), tail: [[450,0],[580,-13],[730,8],[880,-10],[1050,0]] }),
  // Lies down in front of the cursor and waits for it to move, as dogs do with a ball.
  ponder: () => ({ ms: PONDER_MS, caret: true, pose: [[0,'crouch'],[140,'peer'],[7350,'crouch'],[7480,'sit']], face: [[0,'track'],[320,'alert'],[2500,'wide'],[4200,'alert'],[5400,'sleepy'],[6000,'wide'],[7500,'soft']], tail: [[300,0],[620,-10],[900,8],[1200,0],[3000,0],[3300,-10],[3600,7],[3900,0],[6000,0],[6220,-14],[6440,10],[6660,-12],[6900,0]],
    head: [[2300,0,0],[2550,2,0,19],[4200,2,0,18],[4450,-2,1,-17],[5300,-2,1,-16],[5800,0,3,0,0,-6],[6050,0,-1,0,0,3],[7300,0,0]], ...ears([[1300,0],[1450,-14],[1700,0],[4300,0],[4450,-12],[4750,0],[5950,0],[6080,-16],[6500,0]]) }),
  // Its own tail! Nearly. Twice around, dizzy, and down on its seat.
  chase: () => {
    const step = 128, n = 8, end = 150+n*step
    return { ms: 3000, own: [0,2850], spin: true, pose: [[0,'crouch'],[150,'stand'],[end,'crouch'],[end+120,'catch'],[2350,'sit']], turn: [...list(n).map((i): [number, number] => [150+i*step,(i+1)*90]),[end+60,null]], lead: [[0,45],[150,72],[end-step,24],[end+60,null]], hop: [[220,190,4],[740,190,4]],
      face: [[0,'wide'],[end,'rest'],[end+260,'droopy'],[end+640,'wide'],[2300,'smile'],[2800,'soft']], tongue: [[end+320,1],[2700,0]], head: [[end,0,3],[end+150,4,3,10,0,-6],[end+430,-4,1,-13,0,3],[end+710,3,0,9],[end+940,0,0,-4],[2400,0,-1],[2900,0,0]],
      back: [[60,0,0,0,1.06,.92],[250,0,0],[end+120,1,0,0,1.09,.87],[end+430,-2.4,0,-4],[end+710,1.6,0,3],[end+1000,0,0]], ...ears([[end,0],[end+140,18],[end+360,-10],[end+620,0]]), swish: { at: 2150, ms: 750, power: 3, hz: 3.4 }, charm: [end+100,1.2] }
  },
  // Over it goes. Four paws in the air, and it paddles for as long as the finger stays.
  belly: () => ({ ms: 4200, pose: [[0,'crouch'],[90,'belly']], face: [[0,'wide'],[230,'smile']], tongue: [[480,1]], charm: [330,1], ...paddling(560, 9), kick: { at: 900, ms: 2700, power: .3, hz: 1.7 },
    back: [[420,0,0],[700,2.4,0],[1050,-2.4,0],[1400,2.4,0],[1750,-2.4,0],[2400,0,0]], head: [[420,0,0],[700,-1,1,7],[1050,1,-1,-7],[1400,-1,1,7],[1750,1,-1,-6],[2500,0,1,3],[4200,0,1,3]], ...ears([[150,10,.2],[4200,10,.2]]), tail: [[300,0],[480,-20],[680,16],[880,-20],[1080,16],[1280,-20],[1480,16],[1680,-20],[1900,12],[2300,0]] }),
  // That is the spot! One hind leg drums by itself. mascot.ts strings these together.
  hug: () => {
    const at = between(120,320), ms = between(900,1450)
    return { ms: 2600, pose: [[0,'belly']], face: [[0,'smile'],[at+60,'rest'],[at+ms+250,'smile']], tongue: [[0,1]], foot: [[at-80,0,0],[at+70,2,-3,0,0,5],[at+ms,2,-3,0,0,5],[at+ms+250,0,0]], scratch: { at, ms, power: 7, hz: between(6,7) }, pads: [[0,.6]], otherPads: [[0,.6]], ...ears([[0,10,.2],[2600,10,.2]]),
      head: [[0,0,1,3],[at+120,2,2,10,0,8],[at+ms,2,2,10,0,8],[at+ms+350,0,1,2],[2600,0,1,2]], back: [[at,0,0],[at+200,2,0,3],[at+ms,2,0,3],[at+ms+300,0,0]], tail: [[at,0],[at+200,-18],[at+500,10],[at+800,-16],[at+ms+300,0]] }
  },
  // The best moment of the day. Paws limp, tongue out of the side.
  laze: () => {
    const how = Math.floor(between(0,2)), at = between(500,1100), slow = between(900,1300)
    return { ms: 5400, pose: [[0,'belly']], pads: [[0,.6]], otherPads: [[0,.6]], face: how ? [[0,'smile'],[at+1700,'droopy'],[at+2300,'rest'],[at+3300,'smile']] : [[0,'smile'],[at,'wide'],[at+900,'smile']], tongue: [[0,1]], ...ears([[0,10,.2],[5400,10,.2]]),
      head: [[0,0,1,2],[at,-1,2,-8],[at+slow*1.4,1,1,7],[at+slow*2.8,-1,2,-5],[5400,0,1,2]], back: [[300,0,0],[300+slow,2,0],[300+slow*2,-2,0],[300+slow*3,0,0]], paw: [[300,0,0],[300+slow,3,4,0,0,3],[300+slow*2,1,-3,0,0,4],[300+slow*3,0,0]], otherPaw: [[450,0,0],[450+slow*1.2,2,5,0,0,2],[450+slow*2.4,0,0]],
      tail: [[200,0],[420,-18],[640,14],[860,-16],[1100,0],[at+2400,0],[at+2620,-16],[at+2860,12],[at+3100,0]] }
  },
  // Up again, one good shake, all smiles.
  upright: () => ({ ms: 1700, own: [0,1000], pose: [[0,'crouch'],[210,'sit']], face: [[0,'squint'],[250,'wide'],[420,'rest'],[880,'smile'],[1450,'soft']], tongue: [[900,1],[1500,0]], shake: { at: 400, ms: 620, power: 7, hz: 4.8 }, swish: { at: 820, ms: 850, power: 3.2, hz: 3.4 }, shed: [520,2,.9,.7], charm: [440,.8],
    head: [[210,0,0],[400,0,-3,2],[880,0,1],[1100,0,-2,0,0,5],[1650,0,0]], back: [[190,0,0,0,1.06,.9],[400,0,0,0,.96,1.06],[700,0,0]] }),
}

export const greetings: Moves['greetings'] = {
  playful: play(),
  // An ear rub. Pushes the ear into the hand.
  nuzzle: { ms: 1450, own: [120,1200], ear: [[80,24,.2],[260,40,.5],[1000,34,.4],[1300,0]], otherEar: [[200,16,.2],[1000,14,.2],[1300,0]], head: [[110,1,1,3],[330,5,0,17,0,4],[620,4,1,12,0,2],[900,5,0,18,0,5],[1150,2,0,6],[1450,0,0]], swish: { at: 240, ms: 1100, power: 2.6, hz: 3.2 }, face: [[0,'soft'],[150,'smile'],[1200,'soft']], tongue: [[640,1],[1150,0]], back: [[330,2,0],[950,2,0],[1350,0,0]] },
  // Where a cat rubs its cheek on you, a dog wags.
  cheek: wag(),
  // Reads your finger with its nose. Ah, it is you.
  sniff: { ms: 1650, head: [[140,3,0,3,0,3],[260,4,1,4,0,-1],[370,4,-1,3,0,4],[480,5,1,5,0,-1],[600,5,-1,4,0,4],[800,2,-1,0,0,3],[1100,0,-2,6,0,6],[1600,0,0]], ...ears([[100,-10],[700,-8],[950,6],[1150,0]]), face: [[0,'track'],[150,'focus'],[760,'wide'],[950,'smile'],[1450,'soft']], tongue: [[980,1],[1450,0]], swish: { at: 820, ms: 800, power: 3.4, hz: 3.5 }, back: [[250,1.6,0],[620,2,0],[950,0,0]] },
  // Lays a paw in your hand and leaves it there for a while.
  knead: { ms: 1900, own: [0,1500], oneWay: true, turn: [[0,-24],[1500,null]], face: [[0,'track'],[160,'wide'],[620,'smile'],[1600,'soft']], tongue: [[700,1],[1500,0]], otherPaw: [[110,0,0],[330,3,-22,0,0,12],[450,3,-16,0,0,13],[1200,3,-16,0,0,13],[1450,0,0]], head: [[110,0,1],[360,1,-1,-9,0,3],[1200,1,-1,-8,0,3],[1600,0,0]], ...ears([[120,-10],[520,16,.2],[1200,12,.2],[1500,0]]), swish: { at: 480, ms: 1200, power: 2.6, hz: 3.2 }, back: [[330,1.4,0],[1200,1.4,0],[1500,0,0]] },
}

export const pulses: Moves['pulses'] = {
  yawn: { ms: 1250, own: [0,1050], face: [[0,'droopy'],[190,'rest'],[1250,'rest']], tongue: [[150,-1],[780,0]], head: [[340,0,-5,-5,0,15],[700,0,-4,-4,0,12],[960,0,1,2],[1250,0,0]], ...ears([[320,22,.4],[720,20,.35],[1050,0]]) },
  typing: { ms: 620, face: [[0,'track']], head: [[160,1,3,3,0,-3],[320,0,1],[480,-1,3,-3,0,-3],[620,0,0]], ...ears([[140,-12],[420,-6],[620,0]]) },
  listening: { ms: 1700, head: [[120,0,-1,-3],[340,2,0,24,0,2],[1250,2,0,23,0,2],[1450,0,-1,-2],[1700,0,0]], ...ears([[130,-14],[1200,-10],[1500,0]]), face: [[60,'wide'],[1400,'soft']], tail: [[600,0],[740,-11],[900,7],[1060,0]] },
  affection: pat(),
  'context-menu': { ms: 520, face: [[0,'wide']], head: [[150,0,-1,-6],[340,0,0,5],[520,0,0]], ...ears([[120,-12],[300,5],[520,0]]) },
  // Sinks onto its paws and sighs.
  bored: { ms: 6400, own: [0,6400], pose: [[300,'crouch'],[620,'peer']], face: [[0,'sleepy']], eyes: [[1680,-1.4,0],[2940,-1.4,0],[3720,1.4,0],[4980,1.4,0],[6000,0,0]], head: [[700,0,0],[1200,0,6,3,0,-7],[3300,0,6,3,0,-7],[3500,0,4,2,0,-5],[3900,0,7,4,0,-8],[6000,0,6,3,0,-7],[6400,0,6,3,0,-7]], ...ears([[700,0],[1300,16],[6400,16]]), back: [[3250,0,0],[3480,0,0,0,1.04,1.04],[3900,0,0,0,1,.97],[4600,0,0]], tail: [[1500,0],[1650,-10],[1850,0],[4300,0],[4450,-9],[4650,0]] },
  // The toy is out. Rump up, eyes on it.
  stalk: { ms: 900, face: [[0,'wide']], pose: [[0,'crouch'],[80,'bow'],[720,'crouch'],[820,'sit']], head: [[250,0,-2,5,0,8],[600,0,-2,-5,0,8],[900,0,0]], wag: { at: 120, ms: 600, power: 3, hz: 4.6 }, ...ears([[100,-10],[700,-8],[880,0]]) },
  brushed: { ms: 430, ear: [[110,-16],[250,9],[430,0]] },
  // Helps. Taps the card, one paw after the other.
  work: { ms: 1500, face: [[0,'track'],[250,'alert'],[1300,'soft']], ...steps(250, 4, 230, 11, 5), head: [[250,-1,3,-4,0,-8],[480,1,3,4,0,-8],[710,-1,3,-4,0,-8],[940,1,3,4,0,-8],[1250,0,-1],[1500,0,0]], ...ears([[200,-8],[1100,-6],[1400,0]]), tail: [[300,0],[430,-12],[600,8],[770,-12],[950,0]] },
}
