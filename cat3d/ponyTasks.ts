// How a pony stands by a task and how it is pleased with one, see stances.ts and party.ts.
import type { BackBeat, Beat, Clip, Moves } from './clips.ts'
import { ears, list, steps } from './dogClips.ts'
import { between } from './math.ts'
import { partyOf } from './party.ts'
import { bed, fidget, greetings, pulses, rap, reactions, settle, swat, toss, whinny } from './ponyClips.ts'
import { patience, type Stance } from './stances.ts'

// ————— While a task goes on. A stance has no end. —————
const FOREVER = Infinity
/** Sits tall, chin on its chest and ears ahead, and marks time with its hooves now and then. */
const running = (times: number): Clip => ({ ms: FOREVER, face: [[0,'track']], ...ears([[0,0],[260,-11]]), ...steps(420, times, 230, 10, 4), back: [[0,0,0],[300,0,0,0,.97,1.04]],
  head: [[260,0,-1,0,0,-3],...list(times).flatMap((i): Beat[] => [[420+(i+.5)*230,0,-1.6,i%2 ? -2 : 2,0,0],[420+(i+1)*230,0,-.6,0,0,-5]]),[420+times*230+160,0,-1,0,0,-3]], tail: swat(520, 3, 12, 300) })
/** On its feet. Raps on the ground, calls, and waits with one hoof on its tip: well? */
function waiting(raps: number, settled: boolean): Clip {
  const from = settled ? 60 : 300, beat = 310, call = from+160+raps*beat, at = call+(raps ? 560 : 120)
  return { ms: FOREVER, own: [0,FOREVER], oneWay: true, pose: [[0,'stand']], turn: [[0,-34]], face: [[0,'wide'],[at+900,'alert']], ...raps ? whinny(call, 440) : {},
    otherPaw: [...rap(from+120, raps, beat, 14),[call,0,0],[at,0,0],[at+300,1,-4,0,0,3]], head: [[from,0,0],...list(raps).flatMap((i): Beat[] => [[from+120+(i+.45)*beat,0,-1,0,0,4],[from+120+(i+.8)*beat,0,1.4,0,0,-9]]),[call,0,-3,0,0,11],[at-60,0,-2,0,0,8],[at+260,1,-1,14,0,3],[at+460,1,-1,12,0,3]],
    ...ears([[from,-11],[call,-12],[at+260,-9]]), back: [[from,0,0],...list(raps).flatMap((i): BackBeat[] => [[from+120+(i+.45)*beat,0,0,0,.99,1.02],[from+120+(i+.8)*beat,0,0,0,1.03,.97]]),[call+120,0,0]], tail: raps ? swat(at, 3, 13, 280) : undefined }
}
/** Down on its folded legs, ears hanging out to the sides, and looks up at you from there. */
const failed = (settled: boolean): Clip => {
  const at = settled ? 0 : 760
  return { ms: FOREVER, own: [0,FOREVER], oneWay: true, pose: settled ? [[0,'mope']] : [[0,'crouch'],[330,'mope']], turn: [[0,-34]], face: [[0,'droopy'],[at,'sorry']], worry: [[at*.4,0],[at,1]], eyes: [[at,0,0],[at+420,.3,-1.5]], ...ears([[at*.5,0],[at,52,.4]]), head: [...settled ? [] : [[330,0,0],[480,0,-7]] as Beat[],[at,0,0],[at+320,0,0,5,0,-3]] }
}
/** Front legs first, and the mane back out of its face. */
const recover = (): Clip => ({ ms: 2600, own: [0,1900], oneWay: true, pose: [[0,'mope'],[420,'sit']], turn: [[0,-34],[1600,null]], worry: [[0,1],[300,1],[900,0]], face: [[0,'sorry'],[380,'squint'],[950,'rest'],[1550,'soft']], eyes: [[0,.3,-1.5],[500,0,0]], ...ears([[0,52,.4],[500,52,.4],[950,-8],[1300,0]]),
  shake: { at: 980, ms: 560, power: 6, hz: 3.8 }, tail: swat(1500, 3, 12), head: [[0,0,0,5,0,-3],[460,0,1],[760,0,-2,0,0,6],[1000,0,1,0,0,-7],[1480,0,1,0,0,-4],[1720,0,-2,0,0,6],[2300,0,0]], back: [[420,0,0],[700,0,0,0,.97,1.05],[1000,0,0]] })
/** Only without motion: the end of a task as one picture. */
const done = (): Clip => ({ ms: FOREVER, own: [0,FOREVER], oneWay: true, pose: [[0,'ask']], turn: [[0,-34]], face: [[0,'smile']], tail: [[0,-12]], head: [[0,0,-2,5,0,9]], ...ears([[0,-10]]) })
const stance = (name: Stance, times = 0, settled = false): Clip => name === 'running' ? running(settled ? 6 : 4) : name === 'waiting' ? waiting(times, settled) : name === 'failed' ? failed(settled) : done()

// ————— Pleased. Drawn once when it begins. —————
type Idea = 'toss' | 'yes' | 'neigh' | 'trot' | 'leap' | 'rear' | 'buck' | 'whirl'
const ideas: Record<Idea, (joy: number, slow: number) => Clip> = {
  toss: (_, slow) => ({ ...toss(.86*slow), oneWay: true, turn: [[0,-30],[2000*slow,null]] }),
  /** Yes, yes, yes! With the whole neck, and a hoof to each. */
  yes: (joy, slow) => {
    const n = 2+Math.round(joy*2), beat = 400*slow, end = 200+n*beat
    return { ms: end+850, oneWay: true, turn: [[0,-28],[end+400,null]], ...steps(200, n, beat, 11+3*joy, 5), face: [[0,'wide'],[240,'smile'],[end+450,'soft']], head: [[140,0,-2,0,0,8],...list(n).flatMap((i): Beat[] => [[200+(i+.4)*beat,0,3,i%2 ? -3 : 3,0,-14],[200+(i+.9)*beat,0,-3,i%2 ? 3 : -3,0,12]]),[end+230,0,1,0,0,-5],[end+460,0,-1,0,0,4],[end+800,0,0]],
      back: [...list(n).flatMap((i): BackBeat[] => [[200+(i+.4)*beat,0,0,0,1.04,.95],[200+(i+.9)*beat,0,0,0,.97,1.05]]),[end+300,0,0]], ...ears([...list(n).flatMap((i): [number, number][] => [[200+(i+.4)*beat,14],[200+(i+.9)*beat,-9]]),[end+350,0]]), tail: swat(160, 2*n, 14, beat*.5), charm: [200+beat*.5,1] }
  },
  /** Chin up: the whole stable is to know. Once, or twice. */
  neigh: (joy, slow) => {
    const times = joy > .45 ? 2 : 1, beat = 700*slow, end = 300+times*beat
    return { ms: end+850, oneWay: true, turn: [[0,-34],[end+450,null]], pose: [[0,'crouch'],[150,'stand'],[end,'crouch'],[end+130,'sit']], tongue: list(times).flatMap((i): [number, number][] => [[300+i*beat,-.95],[300+i*beat+520*slow,0]]), shake: { at: 290, ms: times*beat-140, power: 1.3, hz: 5.6 }, face: [[0,'wide'],[290,'rest'],[end-120,'smile'],[end+500,'soft']],
      head: [[150,0,2,0,0,-7],...list(times).flatMap((i): Beat[] => [[300+i*beat,0,-3,i%2 ? -4 : 4,0,16],[300+i*beat+520*slow,0,-2,i%2 ? -3 : 3,0,12],[300+(i+.88)*beat,0,.6,0,0,-4]]),[end+160,0,1.6],[end+380,0,-1,4,0,4],[end+800,0,0]], back: [[150,0,0,0,1.06,.91],...list(times).flatMap((i): BackBeat[] => [[300+i*beat,0,0,0,.96,1.05],[300+(i+.88)*beat,0,0,0,1.02,.98]]),...settle(end+140,.6)], ...ears([[150,10],[300,-12],[end-60,-9],[end+140,12],[end+380,0]]), tail: swat(300, 3*times, 15, 240), charm: [300,.8] }
  },
  /** On the spot, knees high and the head carried proudly, off the ground a little with every pair. */
  trot: (joy, slow) => {
    const n = 4+2*Math.round(joy*2), beat = 210*slow, from = 220, end = from+n*beat
    const hind = (odd: number): Beat[] => list(n).filter(i => i%2 === odd).flatMap((i): Beat[] => [[from+i*beat,0,0],[from+(i+.5)*beat,0,-8,0,0,-1],[from+(i+1)*beat,0,0]])
    return { ms: end+900, own: [0,end+400], oneWay: true, turn: [[0,-50],[end+300,null]], pose: [[0,'crouch'],[130,'stand'],[end,'crouch'],[end+130,'sit']], ...steps(from, n, beat, 15, 6), foot: hind(1),
      hop: list(n).map(i => [from+i*beat+20,beat-30,3+1.4*joy]), face: [[0,'wide'],[260,'smile'],[end+450,'soft']], ...ears([[120,10],[260,-10],[end,-8],[end+140,12],[end+380,0]]),
      head: [[130,0,3,0,0,-6],...list(n).map((i): Beat => [from+(i+.5)*beat,0,i%2 ? -3.4 : -2.2,i%2 ? 4 : -4,0,i%2 ? 11 : 6]),[end+150,0,3,0,0,-6],[end+380,0,-1,0,0,4],[end+850,0,0]],
      back: [[120,0,0,0,1.07,.9],...list(n).map((i): BackBeat => [from+(i+.5)*beat,0,0,i%2 ? 2 : -2,.98,1.03]),...settle(end+110,.8)], tail: [...list(n).map((i): [number, number] => [from+i*beat,i%2 ? 10 : -10]),[end+200,0]], charm: [from+beat,1] }
  },
  /** Over a fence that only it can see, and over the next. */
  leap: (joy, slow) => {
    const times = joy >= .6 ? 3 : 2, air = 330*slow, beat = air+170, from = 260, end = from+times*beat, high = (9+5*joy)/slow
    return { ms: end+900, oneWay: true, turn: [[0,-54],[end+350,null]], pose: [[0,'crouch'],...list(times).flatMap((i): [number, 'stand' | 'crouch'][] => [[from+i*beat-20,'stand'],[from+i*beat+air-10,'crouch']]),[end+120,'sit']], hop: list(times).map(i => [from+i*beat,air,high*(1-.05*i)]), face: [[0,'focus'],[from,'wide'],[from+beat,'smile'],[end+550,'soft']],
      paw: [[from-20,0,0],...list(times).flatMap((i): Beat[] => [[from+i*beat+air*.35,0,-7,0,0,8],[from+i*beat+air-20,0,0]])], otherPaw: [[from-20,0,0],...list(times).flatMap((i): Beat[] => [[from+i*beat+air*.35,0,-7,0,0,8],[from+i*beat+air-10,0,0]])],
      head: [[170,0,3,0,0,-8],...list(times).flatMap((i): Beat[] => [[from+i*beat+air*.45,0,-3,i%2 ? -4 : 4,0,11],[from+i*beat+air+60,0,2.4,0,0,-7]]),[end+200,0,-1.6,0,0,6],[end+800,0,0]], back: [[170,0,0,0,1.08,.89],...list(times).flatMap((i): BackBeat[] => [[from+i*beat+air*.4,0,0,0,.95,1.06],[from+i*beat+air+60,0,0,0,1.08,.89]]),[end+150,0,0,0,.97,1.05],[end+420,0,0]],
      ...ears([[160,14],...list(times).flatMap((i): [number, number][] => [[from+i*beat+air*.4,-11],[from+i*beat+air+40,14]]),[end+280,-5],[end+560,0]]), tail: list(2*times).map((i): [number, number] => [from+i*beat/2,i%2 ? 15 : -15]).concat([[end+300,0]]), charm: [from+beat,1.1] }
  },
  /** Gathers itself and goes up on its hind legs, forelegs treading the air, and comes down on all four. */
  rear: (joy, slow) => {
    const n = 3+Math.round(joy*2), up = 330, beat = 190*slow, down = up+360+n*beat-20
    return { ms: down+1090, own: [0,down+800], oneWay: true, turn: [[0,-58],[down+600,null]], lead: [[up,30],[down+500,null]], pose: [[0,'crouch'],[up,'ask'],[down,'stand'],[down+190,'crouch'],[down+330,'sit']],
      ...steps(up+360, n, beat, 6+2*joy, 2), face: [[0,'focus'],[up,'wide'],[up+420,'smile'],[down,'wide'],[down+300,'smile'],[down+900,'soft']],
      ...ears([[200,22,.3],[up+160,-10],[down,-6],[down+220,16,.2],[down+460,0]]), head: [[200,0,3,0,0,-12],[up+220,0,-3,-4,0,14],[up+560,0,-2,5,0,10],[down+140,0,-4,-3,0,12],[down+360,0,2.4,0,0,-8],[down+600,0,-1.6,0,0,5],[down+1000,0,0]],
      back: [[200,0,0,0,1.08,.89],[up+160,0,0,0,.97,1.05],[down-100,0,0],...settle(down+170)], tail: [[up,0],[up+400,-12],[down,10],[down+400,0]], charm: [down+150,1.1] }
  },
  /** Front down and both heels in the air, and the other way round. */
  buck: (joy, slow) => {
    const n = joy >= .6 ? 3 : 2, beat = 560*slow, end = 200+n*beat
    return { ms: end+870, oneWay: true, turn: [[0,-60],[end+400,null]], pose: [[0,'crouch'],...list(n).flatMap((i): [number, 'bow' | 'ask'][] => [[200+i*beat,'bow'],[200+(i+.5)*beat,'ask']]),[end,'crouch'],[end+150,'sit']], hop: list(n).flatMap((i): [number, number, number][] => [[200+i*beat,280*slow,5+4*joy],[200+(i+.5)*beat,220*slow,3]]), face: [[0,'focus'],[190,'wide'],[480,'smile'],[end+550,'soft']],
      foot: [[190,0,0],...list(n).flatMap((i): Beat[] => [[200+(i+.25)*beat,1,-12,0,0,-9],[200+(i+.48)*beat,0,0]])], head: [[180,0,2,0,0,-5],...list(n).flatMap((i): Beat[] => [[200+(i+.25)*beat,0,0,i%2 ? 3 : -3,0,-5],[200+(i+.72)*beat,0,-2,i%2 ? -4 : 4,0,8]]),[end+90,0,2.4,0,0,-6],[end+340,0,-1.6,0,0,6],[end+850,0,0]],
      back: [[180,0,0,0,1.07,.9],...list(n).flatMap((i): BackBeat[] => [[200+(i+.25)*beat,0,0,0,.96,1.05],[200+(i+.5)*beat,0,0,0,1.05,.93],[200+(i+.75)*beat,0,0,0,.97,1.04]]),...settle(end+110)], ...ears([...list(n).flatMap((i): [number, number][] => [[200+(i+.25)*beat,18],[200+(i+.75)*beat,-11]]),[end+110,14],[end+380,0]]), tail: list(2*n+1).map((i): [number, number] => [200+i*beat/2,i === 2*n ? 0 : i%2 ? 16 : -16]), charm: [200+beat,1.2] }
  },
  /** Around on the spot in little leaps, mane and tail flying, and the head thrown up at the end. */
  whirl: (joy, slow) => {
    const rounds = joy >= .6 ? 2 : 1, step = 165*slow, n = rounds*4, end = 130+n*step
    return { ms: end+1290, spin: true, pose: [[0,'crouch'],[130,'stand'],[end+430,'crouch'],[end+570,'sit']], turn: [...list(n).map((i): [number, number] => [130+i*step,(i+1)*90]),[end,null]], lead: [[0,24],[130,40],[end-step,12],[end+60,null]], hop: list(rounds*2).map(i => [150+i*2*step,260*slow,6+3*joy]), face: [[0,'wide'],[end-150,'smile'],[end+1050,'soft']], tail: swat(end, 3, 15, 260), ...ears([[end,0],[end+120,12],[end+300,-10],[end+700,0]]),
      head: [[end-60,0,-1],[end+110,0,2,0,0,-8],[end+330,0,-3,-5,-10,16],[end+560,0,0,2,4,3],[end+760,0,1],[end+1250,0,0]], back: [[80,0,0,0,1.07,.9],[260,0,0],...settle(end+90,.9),[end+640,0,0],[end+700,0,0,0,1.05,.94],[end+950,0,0]], charm: [end,1.1] }
  },
}
const party = partyOf(ideas, { any: Object.keys(ideas) as Idea[], small: ['toss', 'yes', 'neigh', 'trot'], big: ['leap', 'rear', 'buck', 'whirl'] })

export const moves: Moves = {
  reactions, greetings, pulses, stance, recover, party, bed, fidget,
  // While it works along it marks time, every now and then. A question is repeated ever more rarely, like the cat's.
  patience: (name, times) => name === 'running' ? between(8000, 13_000) : patience(name, times),
}
