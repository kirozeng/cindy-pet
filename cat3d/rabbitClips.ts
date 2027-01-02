// What a rabbit does. Its ears say it first and its nose never rests. What it does not like it answers with a thump of a hind foot, and
// when it is happy it throws itself about in the air. It hops and never walks. Beats as in clips.ts.
import { PONDER_MS } from '../scenes.ts'
import type { BackBeat, Beat, Clip, Moves } from './clips.ts'
import { ears, list, steps } from './dogClips.ts'
import { between } from './math.ts'

type Steps = [number, number][]
/** What the round body does after a landing at `at`. */
export const settle = (at: number, much = 1): BackBeat[] => [[at,0,0,0,1+.10*much,1-.15*much],[at+170,0,0,0,1-.05*much,1+.07*much],[at+350,0,0,0,1+.02*much,1-.02*much],[at+540,0,0]]
/** The nose goes, `n` times. That is too little to open the mouth, see the shader. */
export const twitch = (at: number, n = 4, ms = 190): Steps => [...list(n).flatMap((i): Steps => [[at+i*ms,0],[at+(i+.3)*ms,.05]]),[at+n*ms,0]]
/** Chews, quick and small. */
const munch = (at: number, n: number, ms = 170): Steps => list(n).flatMap((i): Steps => [[at+i*ms,.34],[at+(i+.5)*ms,0]])
/** The ball of a tail, `n` beats to and fro. */
export const bob = (at: number, n = 4, far = 16): Steps => [[at,0],...list(n).map((i): [number, number] => [at+(i+1)*95,i%2 ? -far : far]),[at+(n+1)*95+60,0]]
/** A hind foot up and down hard, `n` times. */
export const thump = (at: number, n = 1, beat = 340): Beat[] => list(n).flatMap((i): Beat[] => [[at+i*beat,0,0],[at+i*beat+150,1,-9,0,0,5],[at+i*beat+205,0,0]])
/** What that does to the rest of it. */
export const jolt = (at: number, n = 1, beat = 340): BackBeat[] => [[at,0,0],...list(n).flatMap((i): BackBeat[] => [[at+i*beat+150,0,0,0,.98,1.05],[at+i*beat+225,0,0,0,1.06,.9]]),[at+n*beat+60,0,0]]
/** Types on a board only it can see, one front paw after the other and high enough to be seen from afar. */
export const taps = (at: number, n: number, ms = 150): Partial<Clip> => steps(at, n, ms, 16, 9)
/** Both front paws dig, quick as anything, `n` strokes. */
export const dig = (at: number, n: number, ms = 105): Partial<Clip> => steps(at, n, ms, 9, 12)

/** For joy: straight up with a kick of both hind legs, turning in the air, and again the other way. */
export const binky = (times = 2, high = 15): Clip => {
  const air = 400, beat = air+210, from = 280, end = from+times*beat, way = (i: number) => i%2 ? -66 : 2
  return { ms: end+900, own: [0,end+500], oneWay: true, turn: [[0,-34],...list(times).map((i): [number, number] => [from+i*beat+20,way(i)]),[end+260,null]],
    pose: [[0,'crouch'],...list(times).flatMap((i): [number, 'fall' | 'crouch'][] => [[from+i*beat-10,'fall'],[from+i*beat+air-50,'crouch']]),[end-20,'sit']],
    hop: list(times).map(i => [from+i*beat,air,high*(1-.12*i)]), kick: { at: from, ms: times*beat, power: .5, hz: 2.6 },
    foot: list(times).flatMap((i): Beat[] => [[from+i*beat+30,0,0],[from+i*beat+190,8,-3,0,0,-14],[from+i*beat+air-40,0,0]]),
    face: [[0,'focus'],[from-40,'wide'],[from+200,'smile'],[end+500,'soft']],
    ...ears([[120,16],[from-20,20],[from+120,-6],...list(times).flatMap((i): [number, number][] => [[from+i*beat+air-20,0],[from+i*beat+air+120,10],[from+i*beat+air+260,-4]]),[end+500,0]]),
    head: [[200,0,4,0,0,-7],...list(times).flatMap((i): Beat[] => [[from+i*beat+150,0,-3,i%2 ? 9 : -9,0,10],[from+i*beat+air,0,3,0,0,-7]]),[end+120,0,-2,5,0,5],[end+700,0,0]],
    back: [[110,0,0,0,1.08,.88],[240,0,0,0,1.1,.85],...list(times).flatMap((i): BackBeat[] => [[from+i*beat+110,0,0,i%2 ? 9 : -9,.93,1.1],[from+i*beat+air-30,0,0],...settle(from+i*beat+air+50).slice(0, i === times-1 ? 4 : 2)])], charm: [from+air,1.1] }
}
/** Up on its haunches. Both paws over the face, and then one ear pulled down between them and smoothed from root to tip. */
export const wash = (): Clip => {
  const rub = 620, pull = rub+1060, stroke = 560, end = pull+2*stroke+200
  const face_ = (at: number): Beat[] => [[at,-1.5,-9,0,0,5],[at+130,-1.5,-21,0,0,5],[at+260,-1.5,-9,0,0,5]]
  const along = (i: number): Beat[] => [[pull+i*stroke+110,23,-31,0,0,-4],[pull+i*stroke+stroke-90,26,-10,0,0,2]]
  return { ms: end+1000, own: [0,end+650], oneWay: true, turn: [[0,-22],[end+300,null]], pose: [[0,'crouch'],[130,'ask'],[end,'crouch'],[end+140,'sit']],
    paw: [[380,0,0],...list(3).flatMap(i => face_(rub-60+i*300)),...list(2).flatMap(along),[end-40,0,0]], otherPaw: [[420,0,0],...list(3).flatMap(i => face_(rub-30+i*300)),...list(2).flatMap((i): Beat[] => along(i).map(([at, x, y, , , z]) => [at, x === 23 ? -27 : -31, y+4, 0, 0, z])),[end-40,0,0]],
    face: [[0,'soft'],[460,'squint'],[rub,'rest'],[pull-60,'squint'],[pull+120,'soft'],[end-160,'smile'],[end+620,'soft']],
    ear: [[pull-160,0],[pull+90,92,-.45],[end-120,88,-.45],[end+60,-10],[end+260,0]], otherEar: [[120,-4],[pull,-8],[pull+120,-10],[end,-4],[end+200,0]],
    head: [[140,0,3],[360,0,0],...list(3).flatMap((i): Beat[] => [[rub+i*300,0,2,-2,0,-9],[rub+130+i*300,0,0,2,0,-3]]),[pull+90,2,1,13,8,-4],[pull+stroke,2,3,16,8,-8],[end-120,2,1,13,8,-4],[end+180,0,1,0,0,-3],[end+420,0,-2,0,0,5],[end+900,0,0]],
    back: [[110,0,0,0,1.07,.9],[360,0,0,0,.97,1.03],[end-20,0,0],...settle(end+170,.6)], charm: [end,.6] }
}
/** What was that? First one ear, then the other, each by itself, and the nose goes all the while. */
export const listen = (): Clip => ({ ms: 3600, own: [0,3300], face: [[0,'alert'],[420,'wide'],[2300,'alert'],[3000,'soft']],
  ear: [[120,-10],[700,-8],[860,64],[1500,58],[1640,-10],[2900,-8],[3300,0]], otherEar: [[160,-10],[1700,-8],[1860,70,-.2],[2050,48,-.1],[2200,70,-.2],[2600,62],[2760,-10],[3000,-6],[3300,0]],
  head: [[120,0,-2,0,0,3],[300,0,-3,0,0,4],[820,0,-3],[980,2,-2,8,10,3],[1560,2,-2,8,10,3],[1900,-2,-2,-8,-12,3],[2640,-2,-2,-8,-12,3],[3000,0,-1],[3500,0,0]],
  back: [[140,0,0],[340,0,0,0,.96,1.06],[2700,0,0,0,.97,1.05],[3200,0,0]], charm: [300,.4] })

// ————— Left to itself —————
/** Sniffs the air, a little this way and a little that way. */
const sniff = (): Clip => ({ ms: 2100, tongue: [...twitch(60, 5),...twitch(1180, 4)], head: [[120,0,-1,0,0,4],[700,.6,-1.4,3,4,5],[1060,.6,-1.4,3,4,5],[1260,-.6,-1,-3,-4,4],[1800,0,0]], ...ears([[120,-6],[1700,-4],[1950,0]]) })
/** One ear turns, then the other. */
const turn = (): Clip => ({ ms: 1900, ear: [[0,0],[140,30],[520,26],[660,-7],[860,0]], otherEar: [[820,0],[960,34,-.15],[1420,28,-.1],[1560,-7],[1760,0]], tongue: twitch(200, 7), head: [[800,0,0],[980,0,-.6,-4,-5],[1450,0,-.5,-4,-5],[1750,0,0]] })
/** Something to eat! Munches it sitting up. */
const nibble = (): Clip => ({ ms: 3900, own: [0,3500], oneWay: true, turn: [[0,-44],[3200,null]], pose: [[0,'crouch'],[130,'bow'],[1150,'crouch'],[1290,'sit']], face: [[0,'track'],[260,'focus'],[1350,'soft'],[1700,'rest'],[2900,'soft']], tongue: [...twitch(150, 3),...munch(720, 2),...munch(1480, 9)],
  paw: [[1250,0,0],[1480,-2,-13,0,0,3],[3000,-2,-13,0,0,3],[3250,0,0]], otherPaw: [[1270,0,0],[1500,-2,-13,0,0,3],[3020,-2,-13,0,0,3],[3270,0,0]],
  head: [[420,0,0,0,0,-3],[720,1,1,3,0,-6],[900,-1,0,-3,0,-3],[1290,0,1],[1480,0,-1],...list(9).map((i): Beat => [1560+i*170,i%2 ? -.5 : .5,i%2 ? -.8 : .2,0,0,i%2 ? 1 : -2]),[3250,0,0]], ...ears([[300,20,.5],[1100,16,.4],[1350,-8],[3200,0]]), back: [[1150,0,0],...settle(1300,.5)], tail: bob(800, 3) })
export const idles: Record<string, () => Clip> = { sniff, ears: turn, nibble, wash, listen }
export const fidget = () => { const at = Math.random(); return at < .42 ? sniff() : at < .72 ? turn() : at < .84 ? nibble() : at < .94 ? listen() : wash() }

/** Digs itself a hollow, pats it flat, and melts into a loaf. */
export const bed = (): Clip => ({ ms: 3300, own: [0,3300], oneWay: true, turn: [[0,-40]], ...dig(260, 8), pose: [[0,'crouch'],[1750,'sit'],[2050,'sleep']], face: [[0,'sleepy'],[1300,'droopy'],[2350,'rest']],
  head: [[200,0,1.5,0,0,-8],[1100,0,1.5,0,0,-8],[1500,0,0],[1900,0,-2,3,0,6],[2350,0,1],[2800,0,0]], back: [[2050,0,0],[2330,0,0,0,1.09,.87],[2570,0,0,0,.98,1.04],[2900,0,0]], tail: bob(1300, 4), tongue: twitch(1900, 3), ...ears([[240,10,.3],[1200,8,.2],[1500,-6],[2050,0]]), charm: [2300,.5] })

/** Two hops to one side, two to the other, and down in front of you: catch me! */
const play = (): Clip => {
  const leap = 300, beat = 340, n = 4, end = leap+n*beat
  return { ms: end+1500, own: [0,end+900], oneWay: true, turn: [[0,-54],[leap+beat,-62],[leap+2*beat,-6],[end-60,-36],[end+850,null]], pose: [[0,'crouch'],[leap-20,'stand'],[end-40,'bow'],[end+720,'crouch'],[end+860,'sit']],
    go: [[leap,0],[leap+beat*.8,4.5],[leap+2*beat,4.5],[leap+2.8*beat,-4.5],[leap+3.1*beat,-4.5],[end,0]], hop: list(n).map(i => [leap+i*beat,250,i%2 ? 7 : 10]), wag: { at: end+80, ms: 600, power: 4, hz: 3.4 }, face: [[0,'focus'],[leap,'wide'],[leap+beat,'smile'],[end,'wide'],[end+900,'soft']],
    head: [[200,0,2,0,0,-5],...list(n).flatMap((i): Beat[] => [[leap+i*beat+110,0,-2,i < 2 ? 4 : -4,0,7],[leap+i*beat+270,0,2,0,0,-5]]),[end+200,0,-1,6,0,10],[end+460,0,-1,-6,0,10],[end+720,0,0],[end+1300,0,0]],
    back: [[200,0,0,0,1.07,.89],...list(n).flatMap((i): BackBeat[] => [[leap+i*beat+110,0,0,0,.95,1.06],[leap+i*beat+270,0,0,0,1.06,.92]]),[end+60,0,0],[end+720,0,0],...settle(end+880,.6)], ...ears([[180,18,.3],...list(n).flatMap((i): Steps => [[leap+i*beat+110,10],[leap+i*beat+270,-6]]),[end+160,-10],[end+400,12],[end+620,-10],[end+1000,0]]), tail: bob(end+60, 6), charm: [leap+beat,1.1] }
}
/** Long in front, then long behind with one foot left standing, and a yawn with all its teeth. */
const stretch = (asleep: boolean): Clip => ({ ms: 3500, own: [0,3000], oneWay: true, turn: [[0,-54],[2700,null]], pose: [[0,asleep ? 'sleep' : 'crouch'],[asleep ? 320 : 170,'bow'],[1450,'stand'],[2420,'crouch'],[2560,'sit']], tongue: [[640,-1],[1180,0],...twitch(2650, 3)],
  face: [[0,asleep ? 'rest' : 'soft'],[180,'squint'],[500,'rest'],[1300,'squint'],[1650,'rest'],[2250,'squint'],[2600,'wide'],[3050,'soft']], ...ears([[260,10,.3],[600,26,1],[1180,22,.8],[1500,-10],[2250,18,.6],[2560,-10],[2900,0]]),
  head: [[300,0,0],[700,0,-2,-3,0,18],[1150,0,-1,-2,0,13],[1450,0,1],[1800,1,-2,0,0,8],[2200,1,-2,0,0,8],[2500,0,2],[2750,0,-1,0,0,4],[3300,0,0]], back: [[300,0,0],[700,0,0,0,.95,1.05],[1300,0,0],[1800,2,0,0,.95,1.04],[2250,2,0,0,.95,1.04],[2420,0,0],...settle(2570,.7)], foot: [[1500,0,0],[1800,2,-5,0,0,-9],[2200,2,-5,0,0,-9],[2400,0,0]], tail: bob(1750, 5) })
export const rise = () => stretch(true)
/** From the ears back to the tail. */
const shakeOff = (): Clip => ({ ms: 2100, own: [0,1750], shake: { at: 240, ms: 820, power: 11, hz: 5.4 }, wag: { at: 420, ms: 860, power: 3, hz: 5.4 }, tail: bob(900, 6), charm: [420,1.3], shed: [480,3,1,1], face: [[0,'soft'],[180,'squint'],[270,'rest'],[1050,'squint'],[1250,'wide'],[1700,'soft']],
  head: [[160,0,2],[300,0,3,0,0,-9],[980,0,2.4,0,0,-7],[1260,0,-2,0,0,6],[1900,0,0]], back: [[150,0,0,0,1.05,.93],[380,0,0],[1150,0,0],[1350,0,0,0,.97,1.05],[1750,0,0]], ...ears([[150,8],[1100,0],[1280,-9],[1600,0]]) })

export const reactions: Moves['reactions'] = {
  // As tall as it gets, for whatever is above it.
  stand: () => ({ ms: 2250, oneWay: true, pose: [[0,'crouch'],[130,'ask'],[1600,'crouch'],[1740,'sit']], turn: [[90,-28],[1650,null]], face: [[90,'track'],[300,'wide'],[1500,'soft']], tongue: twitch(460, 6), head: [[110,0,3],[330,0,-3,0,0,8],[1500,0,-2,0,0,6],[1760,0,2],[2200,0,0]],
    paw: [[300,0,0],[520,1,-3],[760,0,0],[980,1,-3],[1220,0,0]], otherPaw: [[420,0,0],[640,1,-3],[880,0,0],[1100,1,-3],[1340,0,0]], back: [[110,0,0,0,1.08,.89],[330,0,0,0,.96,1.05],[1500,0,0],...settle(1750,.7)], ...ears([[100,16,.3],[330,-10],[1450,-7],[1800,8],[2100,0]]), charm: [320,.8] }),
  extend: () => stretch(false),
  // Woken from its depths: shakes until the ears have sorted themselves out.
  shake: () => ({ ms: 2500, own: [0,2000], oneWay: true, turn: [[0,-38],[1900,null]], pose: [[0,'sleep'],[280,'crouch'],[430,'stand'],[1650,'crouch'],[1790,'sit']], shake: { at: 620, ms: 820, power: 11, hz: 5.2 }, wag: { at: 780, ms: 800, power: 3.4, hz: 5.2 }, tail: bob(1500, 6), shed: [760,3,1,1], charm: [700,1.3],
    face: [[0,'rest'],[170,'squint'],[430,'sleepy'],[600,'rest'],[1450,'squint'],[1620,'wide'],[2100,'soft']], head: [[280,0,2],[480,0,-2,0,0,5],[650,0,3,0,0,-9],[1380,0,2.4,0,0,-7],[1620,0,-3,0,0,8],[1820,0,2],[2050,0,-1],[2450,0,0]], back: [[260,0,0],[450,0,0,0,.96,1.05],[650,0,0],[1660,0,0],...settle(1800,.7)], ...ears([[120,0],[300,20,.4],[560,0],[1450,0],[1640,-12],[2000,0]]) }),
  // Only dozing. Both ears are up before the eyes are.
  rouse: () => ({ ms: 1700, own: [0,600], pose: [[0,'sleep'],[140,'sit']], face: [[0,'rest'],[150,'squint'],[320,'wide'],[700,'smile'],[1400,'soft']], tongue: twitch(520, 5), tail: bob(420, 4), ...ears([[40,0],[150,-14],[420,-10],[620,12],[800,-6],[1100,0]]),
    head: [[130,0,2],[340,0,-4,0,0,10],[560,0,1,0,0,-4],[900,0,-1,6,0,3],[1200,0,-1,5,0,3],[1600,0,0]], back: [[110,0,0,0,1.06,.92],[330,0,0,0,.95,1.08],[560,0,0,0,1.02,.98],[800,0,0]], charm: [300,.9] }),
  // Digs. Nobody has ever found out what for.
  nest: () => ({ ms: 1700, own: [0,1700], pose: [[0,'crouch']], oneWay: true, turn: [[0,-44]], ...dig(200, 9), face: [[0,'track'],[160,'focus'],[1200,'sleepy']], tongue: twitch(1180, 2), ...ears([[150,14,.4],[1100,12,.3],[1400,0]]), head: [[180,0,1.5,0,0,-9],[1120,0,1.5,0,0,-9],[1400,0,0,4,0,-2],[1700,0,0]], back: [[220,1,0,0,1.03,.98],[1120,1,0,0,1.03,.98],[1350,0,0]], wag: { at: 220, ms: 900, power: 1.4, hz: 4.7 }, tail: bob(300, 7, 12) }),
  // The head sinks until one ear falls over its eyes.
  nod: () => ({ ms: 1850, own: [0,1100], face: [[0,'sleepy'],[420,'droopy'],[640,'rest'],[1080,'wide'],[1550,'soft']], head: [[320,0,2,1,0,-5],[660,0,4,3,0,-11],[940,0,5,4,0,-15],[1110,0,-3,-3,0,9],[1300,0,1,0,0,-3],[1800,0,0]], ear: [[350,0],[940,52,-.5],[1100,-13],[1330,6],[1550,0]], otherEar: [[350,0],[940,26,-.35],[1120,-13],[1350,6],[1570,0]], back: [[500,0,0],[930,0,0,0,1.05,.93],[1110,0,0,0,.95,1.07],[1360,0,0]], tongue: twitch(1250, 3), charm: [1100,.5] }),
  groom: () => Math.random() < .6 ? wash() : shakeOff(),
  // Runs in its sleep, and the nose has found something.
  dream: () => ({ ms: 2600, ear: [[60,0],[180,16],[300,-5],[430,0],[1250,0],[1360,18],[1500,0]], otherEar: [[560,0],[680,18],[800,-4],[930,0]], ...steps(260, 8, 130, 1.8, 2), kick: { at: 300, ms: 950, power: .3, hz: 3.8 }, tongue: [...twitch(1400, 5, 130),...munch(2080, 2, 180)], head: [[250,0,0],[420,0,-1,2],[700,0,0],[1050,0,-1,-2],[1400,0,0]], tail: bob(900, 4, 10) }),
  // Was there something on the nose? Both paws over it, once.
  lick: () => ({ ms: 1750, own: [0,1450], pose: [[0,'crouch'],[100,'ask'],[1180,'crouch'],[1310,'sit']], face: [[0,'track'],[280,'squint'],[420,'rest'],[1150,'wide'],[1400,'soft']], paw: [[260,0,0],[430,-1.5,-9,0,0,5],[560,-1.5,-21,0,0,5],[700,-1.5,-9,0,0,5],[830,-1.5,-21,0,0,5],[960,-1.5,-9,0,0,5],[1150,0,0]], otherPaw: [[290,0,0],[460,-1.5,-9,0,0,5],[590,-1.5,-21,0,0,5],[730,-1.5,-9,0,0,5],[860,-1.5,-21,0,0,5],[990,-1.5,-9,0,0,5],[1170,0,0]],
    head: [[110,0,2],[420,0,1,0,0,-4],[560,0,2,-2,0,-8],[700,0,0,2,0,-3],[830,0,2,-2,0,-8],[1100,0,-1,0,0,4],[1350,0,1],[1700,0,0]], back: [[110,0,0,0,1.06,.91],[300,0,0],[1180,0,0],...settle(1310,.5)], tongue: twitch(1330, 2), ...ears([[100,10,.2],[400,16,.3],[1100,-8],[1450,0]]) }),
  // Its chin into the hand that has begun.
  lean: () => ({ ms: 910, face: [[60,'soft'],[260,'squint']], head: [[210,3,0,8,0,4],[710,4,0,10,0,4],[910,0,0]], ear: [[180,24,.5],[760,20,.4],[900,0]], back: [[240,2,0,1],[720,2.4,0,1],[910,0,0]] }),
  // Why did it stop? A push with the nose, as rabbits do when they want to be stroked.
  peek: () => ({ ms: 1500, head: [[0,4,0,10,0,4],[220,1,1,0,0,-5],[420,3.4,-2,3,0,10],[600,1,1,1,0,-5],[800,3.4,-2,4,0,10],[1040,0,0,2],[1420,0,0]], face: [[0,'squint'],[160,'wide'],[1100,'soft']], tongue: twitch(1000, 2), ...ears([[160,-9],[1000,-6],[1250,0]]), back: [[220,-1,0],[420,1.4,0,0,.98,1.04],[600,-1,0],[800,1.4,0,0,.98,1.04],[1200,0,0]], tail: bob(520, 4) }),
  // It goes on! Goes flat like butter in the sun, and grinds its teeth, very softly.
  trust: () => ({ ms: 2100, own: [0,1750], pose: [[0,'crouch'],[1500,'sit']], face: [[0,'squint'],[140,'rest'],[1550,'smile'],[1800,'soft']], ...ears([[180,16,1.1],[1450,14,1],[1700,-6],[1950,0]]), tongue: twitch(460, 8, 110), head: [[0,3,-1,8],[330,1,1,4,0,-2],[900,1,1,5,0,-3],[1400,1,1,4,0,-2],[1650,0,-1],[2000,0,0]], back: [[330,0,0,0,1.06,.94],[1400,0,0,0,1.06,.94],...settle(1520,.3)], charm: [340,.5] }),
  // Poked too often. Turns away and thumps.
  flinch: () => ({ ms: 1900, foot: thump(560, 2, 300), head: [[140,-5,3,-5],[400,-3.5,1,-3,-20,-3],[1250,-3,1,-3,-20,-2],[1650,0,0]], back: [[130,-2,0,0,1.08,.9],[360,0,0],...jolt(560, 2, 300),[1600,0,0]], ...ears([[90,18,1.2],[1200,16,1],[1600,0]]), worry: [[180,0],[420,.8],[1200,.8],[1550,0]], face: [[0,'rest'],[220,'alert'],[520,'focus'],[1300,'soft']] }),
  // A cheek is for marking what is hers or his: you, now.
  cheek: () => ({ ms: 1550, own: [120,1200], face: [[0,'alert'],[130,'squint'],[320,'rest'],[1080,'smile'],[1300,'soft']], head: [[120,-2,0,-4],[330,5,0,13,0,7],[560,2,1,5,0,4],[790,5,0,14,0,7],[1020,2,0,6,0,3],[1500,0,0]], ear: [[180,30,.6],[950,24,.5],[1250,0]], otherEar: [[200,10,.3],[950,8,.2],[1250,0]], tongue: twitch(1150, 2), back: [[330,2.2,0],[1000,1.8,0],[1350,0,0]], charm: [330,.6] }),
  // The back sinks under the hand, and comes up behind it.
  back: () => ({ ms: 2000, own: [0,1500], pose: [[0,'crouch'],[420,'stand'],[1320,'crouch'],[1450,'sit']], oneWay: true, turn: [[0,-50],[1500,null]], face: [[0,'alert'],[130,'squint'],[340,'rest'],[1300,'smile'],[1600,'soft']], tongue: twitch(500, 6, 110), head: [[130,0,2],[420,0,0,4,0,2],[900,0,-1,-4,0,4],[1350,0,1],[1900,0,0]], back: [[200,0,0,0,1.07,.9],[620,0,0,0,.97,1.09],[1250,0,0,0,.98,1.06],...settle(1460,.6)], ...ears([[130,18,1.1],[1250,16,1],[1500,-6],[1800,0]]), tail: bob(560, 7), charm: [300,.8] }),
  // Nobody touches that. A hop round, and a stare at whoever it was.
  tail: () => ({ ms: 2100, own: [0,1600], oneWay: true, turn: [[40,-64],[1550,null]], lead: [[90,80],[1150,null]], pose: [[0,'crouch'],[90,'stand'],[420,'sit']], hop: [[80,250,8]], face: [[0,'wide'],[600,'alert'],[1200,'focus'],[1700,'soft']], tail: bob(40, 8, 20), foot: thump(860, 1), head: [[70,0,-2],[330,0,1,4,0,-4],[950,0,1,5,0,-4],[1350,0,-1],[2000,0,0]], ...ears([[70,18,.9],[420,-9],[1200,-7],[1600,0]]), back: [[80,0,0,0,.96,1.06],[330,0,0,0,1.07,.9],[520,0,0],...jolt(860, 1),[1500,0,0]], charm: [90,.8] }),
  // Straight up, ears back, lands wide and sits like a stone.
  startle: () => ({ ms: 1700, pose: [[0,'crouch'],[30,'fall'],[300,'crouch'],[980,'sit']], hop: [[30,300,13]], face: [[0,'wide'],[1150,'alert'],[1400,'soft']], head: [[100,-2,-3,-3,0,10],[330,-1,2,0,0,-5],[500,0,0,0,0,2],[950,0,0,0,0,2],[1120,0,-2],[1600,0,0]], tongue: twitch(780, 4, 130), ...ears([[80,14,1.1],[330,10,1],[620,8,.9],[800,-13],[1200,-9],[1500,0]]), back: [[140,-1,0,0,.94,1.08],...settle(340,1),[980,0,0],...settle(1000,.3)], charm: [330,1.1] }),
  // Both ears go after it, and the head a moment later.
  pass: () => ({ ms: 1150, face: [[0,'wide'],[560,'alert'],[950,'soft']], head: [[70,-2,1],[280,4,-1.5,6,16,4],[620,3,-1,4,12,3],[860,0,0],[1150,0,0]], ear: [[50,34],[420,28],[700,-6],[950,0]], otherEar: [[50,-24],[420,-20],[700,-6],[950,0]], tongue: twitch(560, 2, 150), back: [[240,2,0,0,1.02,.97],[600,1.4,0],[900,0,0]] }),
  // Gone. Up, and looks: one way, and the other, each ear ahead of its eyes.
  search: () => ({ ms: 2250, own: [0,1800], pose: [[0,'crouch'],[110,'ask'],[1600,'crouch'],[1740,'sit']], face: [[0,'alert'],[220,'wide'],[1850,'soft']], tongue: [...twitch(460, 3, 150),...twitch(1150, 3, 150)], head: [[110,0,2],[360,2,-2,3,20,6],[820,2,-2,3,20,6],[1060,-2,-2,-3,-20,6],[1500,-2,-2,-3,-20,6],[1750,0,1],[2200,0,0]], ear: [[230,-10],[760,-8],[900,40],[1400,34],[1600,-6],[1900,0]], otherEar: [[230,40],[700,34],[860,-10],[1500,-8],[1700,-6],[1900,0]], back: [[110,0,0,0,1.07,.9],[330,0,0,0,.97,1.03],[1580,0,0],...settle(1750,.6)] }),
  // Goes up to see you longer, and one ear goes down.
  farewell: () => ({ ms: 2050, face: [[0,'track'],[200,'wide'],[1000,'soft'],[1250,'sleepy'],[1800,'soft']], tongue: twitch(450, 3), head: [[200,3,-3,3,14,7],[860,4,-2,4,15,5],[1350,2,2,4,8,-7],[2000,0,0]], ear: [[130,-10],[820,-8],[1250,58,-.3],[1700,46,-.3],[2000,0]], otherEar: [[130,-10],[820,-8],[1250,16],[1700,10],[2000,0]], worry: [[900,0],[1200,.8],[1600,.8],[1900,0]], back: [[200,2,0,0,.96,1.06],[860,2,0],[1350,0,0,0,1.03,.95],[1900,0,0]] }),
  // Head to one side, and the ear on that side falls over.
  curious: () => ({ ms: 2700, own: [0,2400], face: [[0,'alert'],[260,'wide'],[1380,'rest'],[1480,'wide'],[2200,'soft']], head: [[140,0,-1,-4,0,3],[460,1,1,17,6,2],[700,1,1,15,6,2],[1500,1,1,15,6,2],[1700,1,0,17,9,5],[2050,1,0,16,9,4],[2300,0,-1,-3],[2650,0,0]], ear: [[300,0],[480,62,-.35],[1650,54,-.3],[1800,-9],[2150,-6],[2400,0]], otherEar: [[160,0],[330,-12],[2150,-8],[2450,0]], tongue: [...twitch(620, 4),...twitch(1800, 2)], back: [[460,0,0],[700,-1,0,0,.99,1.03],[2100,-1,0],[2400,0,0]], charm: [450,.4] }),
  // You are back!! Cannot keep its feet on the ground.
  return: () => ({ ms: 2200, oneWay: true, own: [0,1600], turn: [[0,-30],[420,10],[800,-44],[1250,-20],[1650,null]], pose: [[0,'crouch'],[110,'stand'],[1380,'crouch'],[1500,'sit']], hop: [[120,270,10],[500,260,9],[880,250,7]], face: [[0,'wide'],[300,'smile'],[1750,'soft']], ...ears([[90,16,.3],[240,-6],[390,10],[620,-6],[760,10],[1000,-6],[1180,8],[1500,0]]), tail: bob(140, 13),
    head: [[90,0,3,0,0,-5],[250,0,-3,5,0,9],[400,0,2,0,0,-5],[630,0,-3,-5,0,9],[780,0,2,0,0,-5],[1000,0,-3,4,0,8],[1150,0,2,0,0,-5],[1550,0,1.4],[1750,0,-1,0,0,3],[2150,0,0]], back: [[90,0,0,0,1.08,.89],[250,0,0,0,.95,1.07],[400,0,0,0,1.07,.9],[630,0,0,0,.95,1.07],[780,0,0,0,1.07,.9],[1000,0,0,0,.96,1.05],...settle(1150,.8)], charm: [180,1.1] }),
  // Shall I? Goes long in front, hind feet where they were, and back.
  hesitate: () => ({ ms: 1500, face: [[0,'alert'],[300,'focus'],[820,'wide'],[1200,'soft']], tongue: twitch(380, 3, 140), head: [[280,3,2,0,0,-5],[720,3,2,0,0,-5],[880,-2,-2,0,0,7],[1100,0,0],[1450,0,0]], back: [[280,2.4,0,0,1.04,.95],[720,2.4,0,0,1.04,.95],[880,-2,0,0,.97,1.05],[1150,0,0]], ...ears([[200,-10],[720,-10],[860,18,.8],[1100,-5],[1350,0]]) }),
  // All of it drawn together over its hind feet. mascot.ts needs an answer after 380 ms.
  spring: () => ({ ms: 440, oneWay: true, turn: [[0,-46]], pose: [[0,'crouch']], face: [[0,'focus']], head: [[140,0,1,0,0,-4],[440,0,2,0,0,-7]], ...ears([[120,-9],[440,12,.5]]), back: [[140,0,0,0,1.04,.95],[440,-1,0,0,1.08,.89]], wag: { at: 90, ms: 330, power: 1.4, hz: 6 } }),
  // Both paws on it, and a look: now what?
  caught: () => ({ ms: 2000, own: [150,1550], oneWay: true, turn: [[0,-46],[1450,null]], pose: [[0,'crouch'],[40,'stand'],[330,'bow'],[1200,'crouch'],[1330,'sit']], hop: [[50,280,9]], face: [[0,'wide'],[400,'focus'],[700,'smile'],[1750,'soft']], tongue: twitch(520, 4, 150), head: [[170,0,-3,0,0,8],[360,0,1,0,0,-4],[650,0,0,7,0,5],[950,0,0,-6,0,5],[1330,0,1],[1550,0,-1],[1950,0,0]], ...ears([[150,16,.8],[400,-9],[900,10],[1200,0]]), back: [[170,0,0,0,.95,1.06],...settle(340,.9),[1200,0,0],...settle(1340,.5)], tail: bob(480, 7), charm: [360,1.1] }),
  // Over it in one bound. It looks under itself.
  miss: () => ({ ms: 2100, own: [0,1750], oneWay: true, turn: [[0,-46],[1400,null]], pose: [[0,'crouch'],[40,'fall'],[330,'crouch'],[1250,'sit']], hop: [[50,300,13]], face: [[0,'wide'],[360,'rest'],[520,'wide'],[1700,'soft']], head: [[180,0,-3,0,0,9],[380,0,2,0,0,-6],[700,2,2,6,16,-6],[1000,-2,2,-6,-16,-6],[1280,0,-1,0,0,4],[1520,0,0,10,0,2],[1800,0,0,9,0,2],[2080,0,0]], ear: [[150,14,.9],[400,-9],[1350,-6],[1520,54,-.3],[1800,44,-.3],[2050,0]], otherEar: [[150,14,.9],[400,-9],[1800,-6],[2050,0]], tongue: twitch(620, 4, 150), back: [[180,0,0,0,.95,1.06],...settle(350,1),[1250,0,0],...settle(1270,.4)], charm: [350,1.1] }),
  // All four feet out in front, and the ears go on without it.
  brake: () => ({ ms: 1350, pose: [[0,'crouch'],[120,'sit']], face: [[0,'wide'],[800,'soft']], head: [[90,2,1,2,0,-5],[290,-2,-2,-3,0,8],[520,0,0],[800,0,-1],[1300,0,0]], back: [[70,2.4,0,0,1.07,.91],[260,-3,0,0,.97,1.06],[520,0,0]], ...ears([[70,-16,-.5],[260,18,.8],[520,-6],[800,0]]), tongue: twitch(640, 3, 150) }),
  // The ground is gone. Its hind legs look for it.
  lift: () => ({ ms: 1100, face: [[0,'wide'],[800,'alert']], tongue: twitch(400, 4, 130), ...ears([[80,16,.9],[420,10,.5],[800,0]]), charm: [65,1] }),
  // Never climbs, see the pose of that name.
  grip: () => reactions.brace(),
  brace: () => ({ ms: 510, face: [[0,'wide'],[240,'alert']], ...ears([[140,14,.6],[510,8,.3]]) }),
  soft: () => ({ ms: 1450, back: settle(70,1.1), head: [[90,0,4],[280,0,-3,0,0,6],[480,0,1,0,0,-3],[1000,0,-1,0,0,3],[1400,0,0]], face: [[0,'track'],[190,'soft'],[460,'smile'],[1150,'soft']], tail: bob(260, 5), tongue: twitch(640, 3), ...ears([[60,14],[260,-8],[500,0]]), charm: [60,.7] }),
  // Flat as a rug, one ear over its eyes. Up, shakes it off, and thumps at the floor: what was that for?
  firm: () => ({ ms: 2950, own: [500,2500], oneWay: true, turn: [[450,-30],[2350,null]], pose: [[0,'mope'],[560,'crouch'],[700,'sit']], shake: { at: 820, ms: 620, power: 10, hz: 5.4 }, wag: { at: 920, ms: 560, power: 2.4, hz: 5.4 }, foot: thump(1750, 2, 320), face: [[0,'rest'],[260,'squint'],[460,'droopy'],[780,'rest'],[1450,'wide'],[1700,'focus'],[2400,'soft']],
    back: [[70,0,0,0,1.13,.82],[260,0,0,0,.96,1.06],[460,0,0],[700,0,0,0,.97,1.05],[900,0,0],...jolt(1750, 2, 320),[2600,0,0]], ear: [[60,40,.3],[260,64,-.4],[560,54,-.3],[780,0],[1450,0],[1620,10,.8],[2300,8,.6],[2550,0]], otherEar: [[60,40,.3],[260,-6],[560,0],[1450,0],[1620,10,.8],[2300,8,.6],[2550,0]], head: [[90,0,1,0,0,-4],[280,0,-1,0,0,4],[560,0,0],[820,0,2.4,0,0,-8],[1400,0,2,0,0,-6],[1650,0,-1,0,0,3],[2400,0,0]], charm: [70,1.2] }),
  // Woken by your keys. The deeper it slept, the higher it goes.
  keyWake: (nap = 'light') => {
    const deep = nap === 'dream' || nap === 'deep', early = nap === 'dozing', hold = nap === 'dream' ? 130 : deep ? 95 : early ? 30 : 55, air = deep ? 290 : early ? 180 : 230, land = hold+60+air, ms = deep ? 1050 : early ? 780 : 880
    return { ms, pose: [[0,'sleep'],[hold,'crouch'],[land+40,'sit']], hop: [[hold+60,air,deep ? 10 : early ? 3 : 6]], face: [[0,'rest'],[hold,'squint'],[hold+45,'wide'],[land+230,'track']], charm: [hold+80,deep ? .9 : .5], tongue: twitch(land+150, 2, 140),
      head: [[hold,0,2],[hold+150,0,-4,nap === 'dream' ? 7 : 3,0,11],[land,0,2,-2,0,-5],[land+190,0,-1,0,0,3],[ms,0,0]], back: [[hold,0,0,0,1.05,.92],[hold+150,0,0,0,.95,deep ? 1.08 : 1.05],[land+20,0,0,0,1.08,.88],[land+190,0,0,0,.97,1.04],[ms,0,0]], ...ears([[hold,0],[hold+110,12,.5],[land+30,-12],[land+220,-6],[ms,0]]), tail: bob(land, 3) }
  },
  // So many keys. Both paws fly.
  keys: () => ({ ms: 1300, face: [[0,'track'],[400,'alert'],[900,'track']], ...taps(60, 10, 105), head: [[170,1,1.2,3,2,-4],[380,-1,1.2,-3,-2,-4],[590,1,1.2,3,2,-4],[800,-1,1.2,-3,-2,-4],[1010,1,1,2,1,-3],[1250,0,0]], ear: [[170,12],[380,-8],[590,12],[800,-8],[1010,10],[1200,0]], otherEar: [[170,-8],[380,12],[590,-8],[800,12],[1010,-6],[1200,0]], tail: bob(700, 4) }),
  // Why did you stop? One paw is still in the air.
  pause: () => ({ ms: 1600, face: [[0,'track'],[180,'alert'],[420,'wide'],[1300,'soft']], paw: [[80,0,0],[220,1,-10,0,0,6],[1050,1,-9,0,0,6],[1250,0,0]], head: [[160,0,-2,-3,0,5],[460,1,0,14,0,3],[1080,1,0,13,0,3],[1350,0,-1,-2],[1600,0,0]], ear: [[150,-10],[460,56,-.3],[1000,48,-.3],[1300,0]], otherEar: [[150,-12],[1000,-9],[1350,0]], tongue: twitch(600, 3) }),
  // On it! Two hops on the spot and its paws at the ready.
  begin: () => ({ ms: 1750, oneWay: true, turn: [[40,-34],[1250,null]], pose: [[0,'crouch'],[110,'ask'],[1120,'crouch'],[1250,'sit']], hop: [[120,240,8],[480,220,6]], paw: [[620,0,0],[800,-1,-5],[900,-2,1],[1000,-1,-5],[1100,0,0]], otherPaw: [[620,0,0],[800,-1,-5],[900,-2,1],[1000,-1,-5],[1100,0,0]], face: [[0,'wide'],[640,'focus'],[1250,'track']], ...ears([[90,16,.3],[250,-4],[380,10],[600,-10],[1250,-7],[1550,0]]), tail: bob(160, 8),
    head: [[100,0,3],[250,0,-3,0,0,8],[390,0,2,0,0,-4],[600,0,-3,0,0,7],[780,0,1,0,0,-7],[1000,0,-1,0,0,3],[1260,0,1.6],[1600,0,0]], back: [[100,0,0,0,1.08,.89],[250,0,0,0,.95,1.06],[390,0,0,0,1.06,.92],[600,0,0,0,.96,1.05],[760,0,0],[1120,0,0],...settle(1260,.6)], charm: [160,1] }),
  // Seen it. A nod, and both ears fall forward with it.
  noted: () => ({ ms: 1250, oneWay: true, turn: [[40,-26],[950,null]], face: [[0,'track'],[130,'soft'],[330,'rest'],[580,'smile'],[1000,'soft']], head: [[130,0,-2,0,0,7],[340,0,3,0,0,-12],[570,0,-1.6,0,0,5],[800,0,0],[1200,0,0]], ...ears([[120,-9],[340,10,-.7],[580,-4],[780,0]]), back: [[130,0,0],[340,0,0,0,1.04,.95],[580,0,0]], tail: bob(480, 3), charm: [330,.5] }),
  // There is a question on the card. Thumps twice: here!
  wait: () => ({ ms: 1650, face: [[0,'alert'],[300,'wide'],[1250,'soft']], foot: thump(150, 2, 300), back: [...jolt(150, 2, 300),[1000,0,0]], head: [[170,0,-1,0,0,4],[380,0,1,0,0,-4],[470,0,-1,0,0,4],[680,0,1,0,0,-4],[900,1,0,12,0,3],[1200,1,0,11,0,3],[1550,0,0]], ear: [[120,-10],[780,-8],[930,50,-.3],[1200,44,-.3],[1450,0]], otherEar: [[120,-10],[1200,-8],[1450,0]], tongue: twitch(950, 2) }),
  // Strokes its chin with a paw, one ear down, and then the other. Ah!
  ponder: () => ({ ms: PONDER_MS, caret: true, pose: [[0,'crouch'],[150,'ask'],[6950,'crouch'],[7090,'sit']], face: [[0,'track'],[320,'alert'],[1100,'focus'],[2500,'sleepy'],[3300,'focus'],[4700,'droopy'],[5600,'wide'],[6000,'smile'],[7300,'soft']],
    paw: [[700,0,0],[1000,-1,-5,0,0,1],...list(3).flatMap((i): Beat[] => [[1250+i*420,-2,-8,0,0,2],[1460+i*420,-1,-3,0,0,2]]),[2650,0,0],[3000,0,0],[5560,0,0],[5760,-2,-5,0,0,1],[5860,-3,0],[5960,-2,-5,0,0,1],[6060,-3,0],[6250,0,0]], otherPaw: [[3100,0,0],[3400,-1,-5,0,0,1],...list(3).flatMap((i): Beat[] => [[3650+i*420,-2,-8,0,0,2],[3860+i*420,-1,-3,0,0,2]]),[5050,0,0],[5560,0,0],[5760,-2,-5,0,0,1],[5860,-3,0],[5960,-2,-5,0,0,1],[6060,-3,0],[6250,0,0]],
    head: [[120,0,2],[400,0,-1,0,0,3],[950,1,0,11,0,-2],[2600,1,0,10,0,-2],[2900,0,0],[3350,-1,0,-11,0,-2],[4950,-1,0,-10,0,-2],[5350,0,1,0,0,-4],[5600,0,-3,0,0,10],[5960,0,-1,0,0,3],[6800,0,0],[7110,0,1.6],[7350,0,-.6],[7700,0,0]], ear: [[300,-8],[800,0],[1050,58,-.35],[2500,54,-.35],[2750,-8],[5300,-4],[5560,-12],[6400,-6],[7100,6],[7400,0]], otherEar: [[300,-8],[3200,-6],[3450,58,-.35],[4900,54,-.35],[5300,40,-.3],[5560,-12],[6400,-6],[7100,6],[7400,0]],
    tongue: [...twitch(1900, 4),...twitch(4300, 4),...twitch(6300, 3)], back: [[120,0,0,0,1.06,.92],[400,0,0],[5350,0,0],[5600,0,0,0,.95,1.06],[5900,0,0],[6950,0,0],...settle(7100,.6)], tail: bob(5650, 6), charm: [5600,.7] }),
  // Round and round, flat out. Then the world goes on turning.
  chase: () => {
    const step = 125, n = 8, end = 150+n*step
    return { ms: 3000, own: [0,2800], spin: true, pose: [[0,'crouch'],[150,'stand'],[end,'crouch'],[end+150,'sit']], turn: [...list(n).map((i): [number, number] => [150+i*step,(i+1)*90]),[end+60,null]], lead: [[0,26],[150,40],[end-step,14],[end+60,null]], hop: list(4).map(i => [170+i*2*step,215,6]), face: [[0,'wide'],[300,'smile'],[end,'rest'],[end+260,'droopy'],[end+860,'wide'],[2450,'soft']],
      head: [[end,0,2],[end+170,3,1,8,0,-4],[end+470,-3,1,-9,0,3],[end+760,2,0,6],[end+980,0,0,-3],[2200,0,0],[2900,0,0]], back: [[60,0,0,0,1.07,.9],[250,0,0],[end+120,1,0,0,1.07,.9],[end+440,-2,0,-3],[end+660,0,0,0,1.04,.95],[end+900,0,0]], ...ears([[100,14,.9],[end-60,12,.8],[end+160,20,-.3],[end+380,-8],[end+640,0]]), tongue: twitch(end+950, 4), tail: bob(end+900, 4), charm: [end+100,1.2] }
  },
  // So happy it simply falls over. There it lies with its feet in the air for as long as the finger stays.
  belly: () => ({ ms: 4200, pose: [[0,'crouch'],[200,'belly']], turn: [[0,0]], lead: [[0,6],[460,null]], face: [[0,'wide'],[330,'smile']], charm: [330,1], ...steps(620, 9, 260, 4, 3), kick: { at: 700, ms: 2900, power: .35, hz: 1.9 }, back: [[420,0,0],[700,2,0],[1050,-2,0],[1400,2,0],[1750,-2,0],[2400,0,0]], head: [[540,0,0],[700,-1,1,6],[1050,1,-1,-6],[1400,-1,1,6],[1750,1,-1,-5],[2500,0,0,3],[4200,0,0,3]], tongue: twitch(2500, 5), ...ears([[150,12,.3],[500,18],[4200,18]]) }),
  // That is the spot! One hind leg goes by itself. mascot.ts strings these together.
  hug: () => {
    const at = between(120,320), ms = between(900,1450)
    return { ms: 2600, pose: [[0,'belly']], face: [[0,'smile'],[at+60,'rest'],[at+ms+250,'smile']], tongue: twitch(at+100, Math.floor(ms/120), 120), foot: [[at-80,0,0],[at+70,2,-3,0,0,5],[at+ms,2,-3,0,0,5],[at+ms+250,0,0]], scratch: { at, ms, power: 5, hz: between(5.5,6.5) }, ...ears([[0,18],[at+100,26],[at+ms,26],[2600,18]]), head: [[0,0,0,3],[at+120,2,1,8,0,5],[at+ms,2,1,8,0,5],[at+ms+350,0,0,3],[2600,0,0,3]], back: [[at,0,0],[at+200,2,0,3],[at+ms,2,0,3],[at+ms+300,0,0]] }
  },
  // Stays there, paws folded on its chest.
  laze: () => {
    const at = between(500,1100), slow = between(900,1300), yawns = Math.random() < .4
    return { ms: 5400, pose: [[0,'belly']], face: [[0,'smile'],[at,'droopy'],[at+1900,'rest'],[at+3300,'smile']], tongue: yawns ? [[at+300,-.9],[at+950,0]] : twitch(at+300, 6, 210), ear: [[0,18],[at+1200,18],[at+1320,2],[at+1460,26],[at+1600,18],[5400,18]], otherEar: [[0,18],[at+2400,18],[at+2520,4],[at+2660,24],[at+2800,18],[5400,18]], head: [[0,0,0,3],[at,-1,1,-7],[at+slow*1.4,1,0,6],[at+slow*2.8,-1,1,-5],[5400,0,0,3]], back: [[300,0,0],[300+slow,2,0],[300+slow*2,-2,0],[300+slow*3,0,0]], paw: [[300,0,0],[300+slow,2,3,0,0,1],[300+slow*2,1,-1,0,0,1],[300+slow*3,0,0]], otherPaw: [[450,0,0],[450+slow*1.2,2,4,0,0,2],[450+slow*2.4,0,0]] }
  },
  // Up, and the ears put straight.
  upright: () => ({ ms: 1700, own: [0,1150], pose: [[0,'crouch'],[230,'sit']], face: [[0,'squint'],[250,'wide'],[420,'rest'],[1000,'smile'],[1400,'soft']], shake: { at: 430, ms: 560, power: 9, hz: 5.4 }, charm: [430,.8], head: [[230,0,0],[440,0,2,0,0,-6],[950,0,1,0,0,-4],[1150,0,-2,0,0,5],[1600,0,0]], back: [[200,0,0,0,1.06,.91],[400,0,0,0,.97,1.05],[700,0,0]], tail: bob(950, 5), ...ears([[0,12],[400,0],[1000,0],[1160,-8],[1450,0]]) }),
}

export const greetings: Moves['greetings'] = {
  playful: play(),
  // An ear rub. The ear lies down in the hand.
  nuzzle: { ms: 1500, own: [120,1250], ear: [[80,30,.2],[260,74,-.3],[1000,66,-.3],[1300,0]], otherEar: [[200,10,.3],[1000,8,.2],[1300,0]], head: [[110,1,1,3],[330,4,0,13,0,3],[620,3,1,9,0,1],[900,4,0,14,0,4],[1150,2,0,5],[1450,0,0]], face: [[0,'soft'],[150,'squint'],[330,'rest'],[1050,'smile'],[1300,'soft']], tongue: twitch(420, 5, 120), back: [[330,2,0],[950,2,0],[1350,0,0]], tail: bob(900, 4) },
  // Hello! Up on its hind legs, both paws going.
  cheek: { ms: 2300, own: [0,1900], oneWay: true, turn: [[0,-18],[1800,null]], pose: [[0,'crouch'],[120,'ask'],[1650,'crouch'],[1780,'sit']], face: [[0,'wide'],[300,'smile'],[1950,'soft']], tongue: twitch(1300, 3), tail: bob(200, 12),
    paw: [[200,0,0],...list(3).flatMap((i): Beat[] => [[380+i*340,6,-13,0,0,3],[550+i*340,2,-9,0,0,3]]),[1500,0,0]], otherPaw: [[240,0,0],...list(3).flatMap((i): Beat[] => [[420+i*340,2,-9,0,0,3],[590+i*340,6,-13,0,0,3]]),[1540,0,0]],
    head: [[110,0,3],[330,0,-2,6,0,5],[670,0,-1,-6,0,4],[1010,0,-2,6,0,5],[1350,0,-1,-4,0,4],[1800,0,2],[2200,0,0]], back: [[110,0,0,0,1.08,.89],[330,0,0,0,.97,1.04],[1630,0,0],...settle(1790,.6)], ear: [[110,14],[330,-8],[500,14],[670,-8],[840,14],[1010,-8],[1500,-6],[1900,0]], otherEar: [[110,14],[330,14],[500,-8],[670,14],[840,-8],[1010,14],[1500,-6],[1900,0]], charm: [330,.9] },
  // Comes as near as its nose reaches, and the nose does the rest.
  sniff: { ms: 2100, head: [[160,3,0,3,0,2],[420,4,.4,4,0,-2],[700,4,-.6,3,0,3],[1000,4,.4,5,0,-2],[1300,4,0,4,0,1],[1520,0,-1,0,0,4],[2050,0,0]], tongue: [...twitch(220, 8, 130),...munch(1340, 1)], ...ears([[120,-10],[1300,-7],[1520,10],[1800,0]]), face: [[0,'track'],[150,'focus'],[1250,'wide'],[1750,'soft']], back: [[250,1.8,0,0,1.02,.98],[1250,2,0],[1500,0,0]] },
  // Digs at your finger: go on, go on!
  knead: { ms: 1900, own: [0,1500], ...dig(220, 9), face: [[0,'track'],[160,'focus'],[1250,'smile'],[1600,'soft']], head: [[150,1,1,0,0,-5],[1150,1,1,0,0,-5],[1380,0,-1,8,0,4],[1800,0,0]], ...ears([[120,-10],[1100,-7],[1300,12],[1600,0]]), back: [[200,1.4,0,0,1.02,.99],[1150,1.4,0],[1400,0,0]], tail: bob(1150, 5), tongue: twitch(1330, 2) },
}

export const pulses: Moves['pulses'] = {
  yawn: { ms: 1350, own: [0,1150], face: [[0,'droopy'],[190,'rest'],[1350,'rest']], tongue: [[170,-1],[860,0]], head: [[380,0,-2,-4,0,14],[780,0,-1,-3,0,10],[1050,0,1,2],[1350,0,0]], ...ears([[320,22,.8],[780,20,.7],[1150,0]]) },
  // Types along, one paw after the other.
  typing: { ms: 640, face: [[0,'track']], ...taps(0, 4, 140), head: [[140,.7,1,2,0,-3],[280,-.7,1,-2,0,-3],[420,.7,1,2,0,-3],[640,0,0]], ear: [[140,8],[280,-6],[420,6],[620,0]], otherEar: [[140,-6],[280,8],[420,-6],[620,0]] },
  listening: { ms: 1700, head: [[120,0,-1,-3],[340,1,-1,10,6,4],[1250,1,-1,9,6,4],[1450,0,-1,-2],[1700,0,0]], ear: [[130,-12],[1200,-9],[1500,0]], otherEar: [[200,52,-.1],[620,44,-.1],[760,-10],[1000,40],[1250,-8],[1500,0]], tongue: twitch(480, 4), face: [[60,'wide'],[1400,'soft']] },
  // Goes flat under the hand, ears along its back, and grinds its teeth with pleasure. Comes up into it once more at the end.
  affection: { ms: 3100, own: [0,2800], pose: [[0,'crouch'],[2450,'sit']], ...ears([[80,0],[300,16,1.15],[2350,14,1.05],[2620,-8],[2900,0]]), face: [[0,'alert'],[150,'squint'],[320,'rest'],[2400,'smile'],[2800,'soft']], tongue: twitch(700, 13, 115), charm: [420,.5], tail: bob(2400, 6),
    head: [[190,0,1,0,0,-4],[560,1,0,4,0,2],[1100,-1,.6,-3,0,-1],[1640,1,0,4,0,2],[2180,0,.6,-2,0,-1],[2500,0,-2,0,0,7],[3050,0,0]], back: [[190,0,0,0,1.07,.92],[560,0,0,0,1.03,.98],[1100,0,0,0,1.07,.94],[1640,0,0,0,1.03,.98],[2180,0,0,0,1.06,.95],[2500,0,0,0,.97,1.05],[2900,0,0]] },
  'context-menu': { ms: 520, face: [[0,'wide']], head: [[150,0,-2,-4,0,5],[340,0,0,4],[520,0,0]], ear: [[110,-12],[300,10],[520,0]], otherEar: [[110,30],[300,-6],[520,0]] },
  // Flat on the ground. First one ear slides off, then the other.
  bored: { ms: 6400, own: [0,6400], pose: [[300,'crouch'],[560,'mope']], face: [[0,'sleepy']], eyes: [[1680,-1.4,0],[2940,-1.4,0],[3720,1.4,0],[4980,1.4,0],[6000,0,0]], ear: [[600,0],[1400,0],[1750,62,.1],[6400,58,.1]], otherEar: [[600,0],[3050,-6],[3400,62,.1],[4300,58,.1],[4420,30],[4560,62,.1],[6400,58,.1]], head: [[1300,0,0],[1700,0,0,3,0,1],[2900,0,0,3,0,1],[3250,0,-1,0,0,4],[3500,0,0,0,0,-2],[3900,0,0,-3],[5000,0,0,-3],[5600,0,0],[6400,0,0]], tongue: [...twitch(2200, 3),[3230,.34],[3420,0],...twitch(4700, 3)], back: [[3150,0,0],[3300,0,0,0,1.03,1.04],[3650,0,0,0,1.01,.97],[4400,0,0]] },
  // The toy is out. Down, and the rump cannot keep still.
  stalk: { ms: 950, face: [[0,'wide'],[200,'focus']], pose: [[0,'crouch'],[820,'sit']], wag: { at: 180, ms: 600, power: 2.6, hz: 4.4 }, head: [[250,0,0,3,0,-3],[600,0,0,-3,0,-3],[950,0,0]], ...ears([[100,-10],[750,-8],[930,0]]), tail: bob(200, 6) },
  brushed: { ms: 450, ear: [[110,34],[260,-10],[450,0]] },
  // Helps: types on the card.
  work: { ms: 1550, face: [[0,'track'],[250,'focus'],[1350,'soft']], ...taps(200, 7), head: [[250,0,1.2,-2,0,-6],[550,0,1.6,2,0,-7],[850,0,1.2,-2,0,-6],[1150,0,1.6,2,0,-7],[1400,0,-1],[1550,0,0]], ...ears([[200,-8],[1100,-6],[1400,0]]) },
}
