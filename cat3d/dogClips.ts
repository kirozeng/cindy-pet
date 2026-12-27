// What a dog does. The cat looks first and decides later, a dog is already on its way: everything
// starts at once, goes through the whole body and ends in the tail. Beats as in clips.ts.
import type { Beat, Clip } from './clips.ts'
import { between } from './math.ts'
import type { Size } from './party.ts'
import type { Stance } from './stances.ts'

const list = (n: number) => Array.from({ length: n }, (_, i) => i)
const FOREVER = Infinity
/** Both ears alike, the second a breath later. */
const ears = (beats: [at: number, degrees: number, back?: number][]): Partial<Clip> => ({ ear: beats, otherEar: beats.map(([at, ...rest]) => [at+40, ...rest]) })

/** The rump leads, the tail whips after it, the head sways a little against both. */
export const wag = (): Clip => ({ ms: 2700, swish: { at: 170, ms: 2450, power: 4, hz: 3.4 }, face: [[0,'track'],[120,'wide'],[2250,'soft'],[2320,'rest'],[2430,'soft']], tongue: [[330,1],[2300,0]],
  back: [[150,0,0,0,1.05,.93],[330,0,0,0,.98,1.03],[2300,0,0,0,.98,1.03],[2650,0,0]], head: [[150,0,2],[340,0,-2,0,0,5],[2200,0,-2,0,0,5],[2650,0,0]], charm: [260,.5] })
/** Looks at you first, then tips its head over. Folded ears flop after it. */
export const tilt = (side: number): Clip => ({ ms: 3000, own: [0,2700], face: [[0,'track'],[90,'alert'],[620,'wide'],[1480,'rest'],[1590,'wide'],[2350,'soft']], charm: [640,.35],
  head: [[60,0,0,0,0,0],[300,0,-1.5,0,9*side,3],[560,-.5,-1.5,-4,9*side,3],[800,1.5,1,27,9*side,1],[960,1.5,1,24,9*side,1],[2150,1.5,1,24,9*side,1],[2420,0,-.5,-3,9*side,1],[2620,0,0,0,6*side,0],[3000,0,0]],
  back: [[560,0,0],[820,-1,0,0,.99,1.02],[2150,-1,0,0,.99,1.02],[2500,0,0]] })
/** Ducks under the hand, ears flat, and pushes up into it, again and again. */
export const pat = (): Clip => ({ ms: 3000, own: [0,2700], oneWay: true, turn: [[0,-26],[2650,null]], swish: { at: 380, ms: 2350, power: 2.6, hz: 3 }, ...ears([[60,0],[330,46,.55],[2250,42,.5],[2560,-6],[2850,0]]),
  face: [[0,'alert'],[150,'squint'],[290,'smile'],[2380,'soft']], tongue: [[1180,1],[2420,0]], charm: [420,.5],
  head: [[190,0,6,0,0,-9],[470,1,-4,8,0,11],[820,0,2,-3,0,-2],[1130,-1,-5,-8,0,12],[1500,0,2,3,0,-1],[1830,1,-5,8,0,12],[2300,0,0,2,0,3],[2700,0,-1],[3000,0,0]],
  back: [[190,0,0,0,1.05,.92],[470,1,0,0,.97,1.06],[820,0,0,0,1.02,.97],[1130,-1,0,0,.97,1.06],[1500,0,0,0,1.02,.97],[1830,1,0,0,.97,1.06],[2400,0,0]] })
/** Elbows down, rump up: come on! Two leaps to and fro, and down again. */
export const play = (): Clip => {
  const leap = 1430, beat = 360, again = leap+2*beat+60, up = again+820
  return { ms: up+720, own: [0,up+300], oneWay: true, turn: [[0,-46],[leap,-8],[leap+beat,-62],[again,-44],[up+200,null]], pose: [[0,'crouch'],[130,'bow'],[leap-150,'crouch'],[leap-20,'stand'],[again-30,'crouch'],[again+40,'bow'],[up,'crouch'],[up+130,'sit']],
    swish: { at: 280, ms: up-100, power: 4.4, hz: 3.7 }, hop: list(2).map(i => [leap+i*beat,270,9]), face: [[0,'alert'],[180,'wide'],[up,'smile'],[up+420,'soft']], tongue: [[420,1],[leap-120,0],[again+160,1],[up+380,0]], charm: [leap,1],
    ...ears([[90,8],[330,-10],[leap-60,-8],[leap+120,12],[leap+300,-6],[leap+beat+120,12],[again+60,-10],[up+100,-6],[up+400,0]]),
    head: [[110,0,3],[380,0,-2,0,0,10],[720,0,-1,13,0,8],[1060,0,-1,-12,0,8],[leap-80,0,3,0,0,-4],[leap+110,0,-3,0,0,8],[leap+beat,0,3,0,0,-5],[leap+beat+110,0,-3,0,0,8],[again+260,0,-2,-10,0,10],[up-120,0,-2,8,0,9],[up+240,0,-1,0,0,4],[up+640,0,0]],
    back: [[leap-90,0,0,0,1.07,.89],[leap+90,0,0,0,.95,1.07],[leap+beat-20,0,0,0,1.07,.9],[leap+beat+100,0,0,0,.95,1.07],[again,0,0,0,1.07,.9],[again+260,0,0],[up+60,0,0,0,1.06,.92],[up+260,0,0,0,.97,1.05],[up+520,0,0]] }
}
/** On its feet, head down, and the shake runs from the ears back to the rump. */
export const shakeOff = (): Clip => ({ ms: 2700, own: [0,2300], oneWay: true, turn: [[0,-40],[2050,null]], pose: [[0,'crouch'],[120,'stand'],[1930,'crouch'],[2060,'sit']],
  shake: { at: 430, ms: 1350, power: 10, hz: 5.6 }, wag: { at: 640, ms: 1250, power: 3.5, hz: 5.6 }, shed: [600,3,1.05,1], charm: [560,1.3],
  face: [[0,'soft'],[330,'squint'],[430,'rest'],[1600,'squint'],[1780,'wide'],[2200,'soft']], tongue: [[1850,1],[2500,0]],
  head: [[150,0,2],[400,0,6,0,0,-14],[1350,0,5,0,0,-10],[1700,0,-3,0,0,8],[2060,0,2],[2300,0,-1],[2700,0,0]], back: [[110,0,0,0,1.05,.93],[330,0,0],[1950,0,0],[2100,0,0,0,1.05,.93],[2300,0,0,0,.98,1.03],[2600,0,0]] })
/** Once around its own bed, nose to the ground, before it drops. */
export const bed = (): Clip => {
  const step = 270, end = 140+4*step
  return { ms: end+1500, own: [0,end+1500], spin: true, pose: [[0,'crouch'],[140,'stand'],[end,'crouch'],[end+260,'sleep']], turn: [...list(4).map((i): [number, number] => [140+i*step,(i+1)*90]),[end,null]], lead: [[0,24],[140,38],[end-100,12],[end+80,null]],
    face: [[0,'sleepy'],[end+200,'droopy'],[end+620,'rest']], head: [[140,0,3,0,0,-8],[460,0,7,0,0,-18],[end-60,0,7,0,0,-18],[end+240,0,2,0,0,-4],[end+640,0,-2,3,0,5],[end+860,0,1],[end+1200,0,0]],
    back: [[end+300,0,0],[end+520,0,0,0,1.07,.9],[end+760,0,0,0,.98,1.03],[end+1050,0,0]], charm: [end+480,.5] }
}
/** Runs in its sleep, and the tail beats the floor. */
export const dream = (): Clip => {
  const paddle = (lag: number): Beat[] => [[200+lag,0,0],...list(6).flatMap((i): Beat[] => [[300+lag+i*230,0,-3,0,0,5],[415+lag+i*230,0,0,0,0,-3]]),[1850+lag,0,0]]
  return { ms: 3100, paw: paddle(0), otherPaw: paddle(115), kick: { at: 260, ms: 1600, power: .4, hz: 4.3 }, ear: [[60,0],[190,-16],[300,5],[430,0],[1150,0],[1260,-16],[1400,0]], otherEar: [[560,0],[680,-14],[800,4],[930,0]],
    head: [[250,0,0],[420,0,-1.5,2],[700,0,0],[1050,0,-1.5,-2],[1400,0,0]], tail: [[1700,0],[1820,-17],[1960,0],[2120,-17],[2260,0],[2420,-13],[2600,0]] }
}
/** A long stretch, a yawn, and it is pleased to find you there. */
export const rise = (): Clip => ({ ms: 3500, own: [0,3000], oneWay: true, turn: [[0,-50],[2650,null]], pose: [[0,'sleep'],[330,'bow'],[1650,'stand'],[1870,'crouch'],[2000,'sit']], tongue: [[640,-1],[1330,0],[2250,1],[3200,0]], swish: { at: 1950, ms: 1300, power: 3.2, hz: 3.3 },
  face: [[0,'rest'],[170,'squint'],[430,'droopy'],[620,'rest'],[1400,'squint'],[1700,'soft'],[2050,'wide'],[2350,'smile'],[3100,'soft']], ...ears([[120,-12],[300,0],[620,24,.4],[1300,20,.3],[1600,0]]),
  head: [[170,0,-2,3],[420,0,0],[760,0,-3,-3,0,15],[1250,0,-3,-2,0,13],[1560,0,1,0,0,-4],[1900,0,2],[2150,0,-2,0,0,5],[2900,0,-1,0,0,3],[3400,0,0]], back: [[330,0,0],[950,0,0,0,.95,1.05],[1500,0,0],[2000,0,0,0,1.05,.93],[2200,0,0,0,.98,1.04],[2700,0,0]] })

// ————— While a task goes on, see stances.ts. A stance has no end. —————
/** Lies down at the door and minds it, head up. It still follows the pointer. */
const running = (): Clip => ({ ms: FOREVER, pose: [[0,'crouch'],[170,'peer']], oneWay: true, turn: [[0,-40]], face: [[0,'track']], ...ears([[0,0],[480,-10]]), tail: [[300,0],[620,-12],[860,8],[1100,0]] })
/** One paw up, head to one side: please? */
function waiting(pats: number, settled: boolean): Clip {
  const from = settled ? 0 : 260, at = from+420, beat = 340, way = Math.random() < .5 ? -1 : 1, lift = 19
  const wave = list(pats).flatMap((i): Beat[] => [[at+i*beat+130,5,-lift-12,0,0,15],[at+i*beat+270,4,-lift+4,0,0,11]])
  return { ms: FOREVER, own: [0,FOREVER], oneWay: true, turn: [[0,-24]], face: [[0,'wide'],[at+900,'alert']], eyes: [[60,0,2.6],[from+220,0,2.6],[from+420,0,0]],
    ...ears([[from,-10]]), head: [[90,0,2,0,0,-9],[from+180,0,2,0,0,-9],[from+520,1,-1,17*way,0,2],[from+700,1,-1,15*way,0,2]],
    otherPaw: [[from+120,0,0],[at,4,-lift,0,0,12],...wave,[at+pats*beat+160,4,-lift,0,0,12]], back: [[from+120,0,0],[at,1.4,0,0,.99,1.02]], swish: pats ? { at, ms: 700+pats*500, power: 2, hz: 3.2 } : undefined }
}
/** Flat on the floor, tail tucked in, and only the eyes come up to you. */
const failed = (settled: boolean): Clip => {
  const at = settled ? 0 : 720
  return { ms: FOREVER, own: [0,FOREVER], oneWay: true, pose: [[0,'mope']], turn: [[0,-30]], face: [[0,'droopy'],[at,'alert']], worry: [[at*.4,0],[at,1]], eyes: [[at,0,0],[at+420,.3,-1.7]], ...ears([[at*.5,0],[at,64,.4]]), head: [[at,0,0],[at+300,0,0,4,0,-3]] }
}
export const recover = (): Clip => ({ ms: 2300, own: [0,1700], oneWay: true, pose: [[0,'mope'],[420,'crouch'],[600,'sit']], turn: [[0,-30],[1300,null]], worry: [[0,1],[300,1],[900,0]], face: [[0,'alert'],[380,'squint'],[700,'soft']], eyes: [[0,.3,-1.7],[500,0,0]],
  ...ears([[0,64,.4],[500,64,.4],[1000,-6],[1300,0]]), swish: { at: 900, ms: 1200, power: 1.8, hz: 2.9 }, head: [[0,0,0,4,0,-3],[500,0,2],[800,0,-2,0,0,5],[1500,0,0]] })
/** Only without motion: the end of a task as one picture. */
const done = (): Clip => ({ ms: FOREVER, own: [0,FOREVER], oneWay: true, turn: [[0,-14]], face: [[0,'smile']], tongue: [[0,1]], tail: [[0,-16]], head: [[0,0,-3,7,0,5]], back: [[0,0,0,0,.97,1.05]] })
export const stance = (name: Stance, pats = 0, settled = false): Clip => name === 'running' ? running() : name === 'waiting' ? waiting(pats, settled) : name === 'failed' ? failed(settled) : done()

// ————— Pleased, see party.ts. Drawn once when it begins. —————
const ideas: Record<string, (joy: number, slow: number) => Clip> = {
  /** Too glad to sit still: the tail wags the dog, the front paws patter. */
  wriggle: (joy, slow) => {
    const steps = 4+Math.round(joy*3), beat = 165*slow, end = 200+steps*beat
    const paw = (odd: number) => list(steps).filter(i => i%2 === odd).flatMap((i): Beat[] => [[200+i*beat,0,0],[200+(i+.5)*beat,3,-10-5*joy,0,0,5],[200+(i+1)*beat,0,0]])
    return { ms: end+800, turn: [[0,-24],[end+400,null]], oneWay: true, swish: { at: 90, ms: end+560, power: 5+1.6*joy, hz: 3.5/slow }, paw: [...paw(0),[end+120,0,0]], otherPaw: [...paw(1),[end+120,0,0]], face: [[0,'wide'],[230,'smile'],[end+350,'soft']], tongue: [[260,1],[end+420,0]],
      ...ears([[90,8],[280,30,.35],[end,26,.3],[end+300,-6],[end+550,0]]), head: [[110,0,4,0,0,-4],[300,0,-3,0,0,7],[end,0,-3,0,0,7],[end+600,0,0]], back: [[110,0,0,0,1.06,.91],[290,0,0,0,.97,1.05],[end,0,0,0,.98,1.03],[end+500,0,0]], charm: [240,1] }
  },
  /** Up on all fours and off the ground, over and over. */
  leap: (joy, slow) => {
    const times = joy > .6 ? 3 : 2, air = 270*slow, beat = air+110, end = 220+times*beat, high = 8+5*joy
    return { ms: end+820, oneWay: true, turn: [[0,-36],[220+beat,-12],[220+2*beat,-44],[end+300,null]], pose: [[0,'crouch'],[190,'stand'],[end,'crouch'],[end+130,'sit']], hop: list(times).map(i => [220+i*beat,air,high*(1-i*.12)]), swish: { at: 200, ms: end+300, power: 4.6, hz: 3.8 },
      face: [[0,'focus'],[180,'wide'],[420,'smile'],[end+520,'soft']], tongue: [[430,1],[end+560,0]], ...ears([...list(times).flatMap((i): [number, number][] => [[220+i*beat+air*.45,16],[220+(i+1)*beat-60,-14]]),[end+260,6],[end+520,0]]),
      head: [[190,0,4],...list(times).flatMap((i): Beat[] => [[220+i*beat+air*.5,0,-3,i%2 ? -7 : 7,0,9],[220+(i+1)*beat-50,0,3,0,0,-4]]),[end+300,0,-2,0,0,5],[end+780,0,0]],
      back: [[180,0,0,0,1.08,.88],...list(times).flatMap((i): [number, number, number, number, number, number][] => [[220+i*beat+air*.4,0,0,0,.95,1.07],[220+(i+1)*beat-40,0,0,0,1.07,.9]]),[end+280,0,0,0,.98,1.04],[end+600,0,0]], charm: [220+beat,1.1] }
  },
  /** Around after its own tail, twice if need be, and down on its seat. */
  whirl: (joy, slow) => {
    const rounds = joy > .8 ? 2 : 1, step = 170*slow, n = rounds*4, end = 130+n*step
    return { ms: end+1250, spin: true, pose: [[0,'crouch'],[130,'stand'],[end,'crouch'],[end+130,'sit']], turn: [...list(n).map((i): [number, number] => [130+i*step,(i+1)*90]),[end,null]], lead: [[0,26],[130,52],[end-step,14],[end+60,null]], hop: list(rounds*2).map(i => [180+i*2*step,230*slow,4]),
      face: [[0,'wide'],[end-150,'smile'],[end+950,'soft']], tongue: [[end-60,1],[end+980,0]], swish: { at: end+40, ms: 1100, power: 5, hz: 3.6 }, ...ears([[end,0],[end+130,18],[end+330,-8],[end+600,0]]),
      head: [[end-60,0,-2],[end+130,0,4,0,0,-7],[end+340,0,-2,6,0,6],[end+900,0,-1,-3,0,4],[end+1200,0,0]], back: [[80,0,0,0,1.06,.91],[260,0,0],[end+100,0,0,0,1.08,.88],[end+320,0,0,0,.97,1.05],[end+650,0,0]], charm: [end,1.1] }
  },
}
const pools: Record<Size, string[]> = { any: Object.keys(ideas), small: ['wriggle', 'leap'], big: ['leap', 'whirl', 'wriggle'] }
let before = ''
/** Never the same idea twice in a row. */
export function party(size: Size = 'any', wish?: string) {
  const names = pools[size].filter(name => name !== before), name = wish ?? names[Math.floor(between(0, names.length))]
  before = name
  const joy = size === 'big' ? between(.6, 1) : size === 'small' ? between(0, .6) : Math.random()
  return { name, side: Math.random() < .5 ? -1 : 1, clip: { ...ideas[name](joy, between(.94, 1.08)), own: [0, FOREVER] as [number, number] } }
}
