// How a dog sits by a task and how it is pleased with one, see stances.ts and party.ts.
import type { BackBeat, Beat, Clip } from './clips.ts'
import { bed, ears, greetings, list, pulses, reactions, steps } from './dogClips.ts'
import { between } from './math.ts'
import type { Moves } from './clips.ts'
import type { Party, Size } from './party.ts'
import { patience, type Stance } from './stances.ts'

// ————— While a task goes on. A stance has no end. —————
const FOREVER = Infinity
/** Sits up straight, ears up, still with you. Now and then the tail says it is glad to help. */
const running = (beats: number): Clip => ({ ms: FOREVER, face: [[0,'track']], ...ears([[0,0],[260,-13]]), head: [[260,0,-2,0,0,3]], back: [[0,0,0],[300,0,0,0,.96,1.05]],
  tail: [[0,0],[260,-9],...list(beats).flatMap((i): [number, number][] => [[420+i*330,-22],[585+i*330,3]]),[420+beats*330,-9]] })
/** One paw up, head to one side: please? */
function waiting(pats: number, settled: boolean): Clip {
  const from = settled ? 0 : 260, at = from+420, beat = 340, lift = 19
  const wave = list(pats).flatMap((i): Beat[] => [[at+i*beat+130,5,-lift-12,0,0,15],[at+i*beat+270,4,-lift+4,0,0,11]])
  return { ms: FOREVER, own: [0,FOREVER], oneWay: true, turn: [[0,-24]], face: [[0,'wide'],[at+900,'alert']], eyes: [[60,0,2.6],[from+220,0,2.6],[from+420,0,0]],
    ...ears([[from,-10]]), head: [[90,0,2,0,0,-9],[from+180,0,2,0,0,-9],[from+520,1,-1,17,0,2],[from+700,1,-1,15,0,2]],
    otherPaw: [[from+120,0,0],[at,4,-lift,0,0,12],...wave,[at+pats*beat+160,4,-lift,0,0,12]], back: [[from+120,0,0],[at,1.4,0,0,.99,1.02]], swish: pats ? { at, ms: 700+pats*500, power: 2, hz: 3.2 } : undefined }
}
/** Flat on the floor, tail tucked in, and only the eyes come up to you. */
const failed = (settled: boolean): Clip => {
  const at = settled ? 0 : 720
  return { ms: FOREVER, own: [0,FOREVER], oneWay: true, pose: [[0,'mope']], turn: [[0,-30]], face: [[0,'droopy'],[at,'alert']], worry: [[at*.4,0],[at,1]], eyes: [[at,0,0],[at+420,.3,-1.7]], ...ears([[at*.5,0],[at,64,.4]]), head: [[at,0,0],[at+300,0,0,4,0,-3]] }
}
const recover = (): Clip => ({ ms: 2300, own: [0,1700], oneWay: true, pose: [[0,'mope'],[420,'crouch'],[600,'sit']], turn: [[0,-30],[1300,null]], worry: [[0,1],[300,1],[900,0]], face: [[0,'alert'],[380,'squint'],[700,'soft']], eyes: [[0,.3,-1.7],[500,0,0]],
  ...ears([[0,64,.4],[500,64,.4],[1000,-6],[1300,0]]), swish: { at: 900, ms: 1200, power: 1.8, hz: 2.9 }, head: [[0,0,0,4,0,-3],[500,0,2],[800,0,-2,0,0,5],[1500,0,0]] })
/** Only without motion: the end of a task as one picture. */
const done = (): Clip => ({ ms: FOREVER, own: [0,FOREVER], oneWay: true, pose: [[0,'ask']], turn: [[0,-14]], face: [[0,'smile']], tongue: [[0,1]], tail: [[0,-16]], head: [[0,0,-1,7,0,5]] })
const stance = (name: Stance, times = 0, settled = false): Clip => name === 'running' ? running(settled ? 3 : 2) : name === 'waiting' ? waiting(times, settled) : name === 'failed' ? failed(settled) : done()

// ————— Pleased. Drawn once when it begins. —————
export type Idea = 'wriggle' | 'leap' | 'whirl' | 'bow' | 'beg' | 'roll'
const ideas: Record<Idea, (joy: number, slow: number) => Clip> = {
  /** Too glad to sit still: the tail wags the dog, the front paws patter. */
  wriggle: (joy, slow) => {
    const n = 4+Math.round(joy*3), beat = 165*slow, end = 200+n*beat
    return { ms: end+800, turn: [[0,-24],[end+400,null]], oneWay: true, swish: { at: 90, ms: end+560, power: 5+1.6*joy, hz: 3.5/slow }, ...steps(200, n, beat, 10+5*joy, 5), face: [[0,'wide'],[230,'smile'],[end+350,'soft']], tongue: [[260,1],[end+420,0]],
      ...ears([[90,8],[280,30,.35],[end,26,.3],[end+300,-6],[end+550,0]]), head: [[110,0,4,0,0,-4],[300,0,-3,0,0,7],[end,0,-3,0,0,7],[end+600,0,0]], back: [[110,0,0,0,1.06,.91],[290,0,0,0,.97,1.05],[end,0,0,0,.98,1.03],[end+500,0,0]], charm: [240,1] }
  },
  /** Up on all fours and off the ground, over and over. */
  leap: (joy, slow) => {
    const times = joy > .6 ? 3 : 2, air = 270*slow, beat = air+110, end = 220+times*beat, high = 8+5*joy
    return { ms: end+820, oneWay: true, turn: [[0,-36],[220+beat,-12],[220+2*beat,-44],[end+300,null]], pose: [[0,'crouch'],[190,'stand'],[end,'crouch'],[end+130,'sit']], hop: list(times).map(i => [220+i*beat,air,high*(1-i*.12)]), swish: { at: 200, ms: end+300, power: 4.6, hz: 3.8 },
      face: [[0,'focus'],[180,'wide'],[420,'smile'],[end+520,'soft']], tongue: [[430,1],[end+560,0]], ...ears([...list(times).flatMap((i): [number, number][] => [[220+i*beat+air*.45,16],[220+(i+1)*beat-60,-14]]),[end+260,6],[end+520,0]]),
      head: [[190,0,4],...list(times).flatMap((i): Beat[] => [[220+i*beat+air*.5,0,-3,i%2 ? -7 : 7,0,9],[220+(i+1)*beat-50,0,3,0,0,-4]]),[end+300,0,-2,0,0,5],[end+780,0,0]],
      back: [[180,0,0,0,1.08,.88],...list(times).flatMap((i): BackBeat[] => [[220+i*beat+air*.4,0,0,0,.95,1.07],[220+(i+1)*beat-40,0,0,0,1.07,.9]]),[end+280,0,0,0,.98,1.04],[end+600,0,0]], charm: [220+beat,1.1] }
  },
  /** Around after its own tail, twice if need be, and down on its seat. */
  whirl: (joy, slow) => {
    const rounds = joy > .8 ? 2 : 1, step = 170*slow, n = rounds*4, end = 130+n*step
    return { ms: end+1250, spin: true, pose: [[0,'crouch'],[130,'stand'],[end,'crouch'],[end+130,'sit']], turn: [...list(n).map((i): [number, number] => [130+i*step,(i+1)*90]),[end,null]], lead: [[0,26],[130,52],[end-step,14],[end+60,null]], hop: list(rounds*2).map(i => [180+i*2*step,230*slow,4]),
      face: [[0,'wide'],[end-150,'smile'],[end+950,'soft']], tongue: [[end-60,1],[end+980,0]], swish: { at: end+40, ms: 1100, power: 5, hz: 3.6 }, ...ears([[end,0],[end+130,18],[end+330,-8],[end+600,0]]),
      head: [[end-60,0,-2],[end+130,0,4,0,0,-7],[end+340,0,-2,6,0,6],[end+900,0,-1,-3,0,4],[end+1200,0,0]], back: [[80,0,0,0,1.06,.91],[260,0,0],[end+100,0,0,0,1.08,.88],[end+320,0,0,0,.97,1.05],[end+650,0,0]], charm: [end,1.1] }
  },
  /** Down in front, rump going like mad, and up with a bounce. */
  bow: (joy, slow) => {
    const up = (900+500*joy)*slow
    return { ms: up+1000, oneWay: true, turn: [[0,-44],[up+500,null]], pose: [[0,'crouch'],[110,'bow'],[up-60,'crouch'],[up+90,'sit']], hop: [[up,230*slow,5+3*joy]], swish: { at: 170, ms: up+600, power: 4.6+joy, hz: 3.8/slow }, face: [[0,'wide'],[300,'smile'],[up,'wide'],[up+220,'smile'],[up+750,'soft']], tongue: [[300,1],[up+760,0]],
      ...ears([[80,8],[280,-10],[up,-8],[up+150,16],[up+360,0]]), head: [[100,0,3],[330,0,-2,12,0,10],[330+up*.4,0,-2,-11,0,10],[up-70,0,2],[up+130,0,-3,0,0,8],[up+320,0,1],[up+950,0,0]], back: [[up-70,0,0,0,1.07,.9],[up+120,0,0,0,.95,1.08],[up+290,0,0,0,1.06,.92],[up+520,0,0]], charm: [up+260,1] }
  },
  /** Up on its haunches, both paws drumming on the air. */
  beg: (joy, slow) => {
    const n = 5+Math.round(joy*3), beat = 150*slow, end = 380+n*beat
    return { ms: end+800, oneWay: true, turn: [[0,-20],[end+350,null]], pose: [[0,'crouch'],[140,'ask'],[end,'crouch'],[end+130,'sit']], ...steps(380, n, beat, 9+4*joy, 3), swish: { at: 200, ms: end+300, power: 2.8, hz: 3.6/slow }, face: [[0,'wide'],[330,'smile'],[end+450,'soft']], tongue: [[340,1],[end+480,0]],
      ...ears([[100,8],[330,-12],[end-60,-8],[end+120,14],[end+350,0]]), head: [[120,0,4],[350,0,-2,6,0,7],[350+n*beat*.5,0,-2,-6,0,7],[end-40,0,-1,4,0,5],[end+150,0,3],[end+380,0,-1],[end+750,0,0]], back: [[120,0,0,0,1.07,.89],[340,0,0,0,.97,1.04],[end-40,0,0],[end+150,0,0,0,1.07,.9],[end+380,0,0]], charm: [330,1] }
  },
  /** Throws itself on its back, wriggles there, and is up again. */
  roll: (joy, slow) => {
    const n = 4+Math.round(joy*2), beat = 210*slow, up = 420+n*beat
    return { ms: up+1250, oneWay: true, pose: [[0,'crouch'],[130,'belly'],[up,'crouch'],[up+190,'sit']], ...steps(420, n, beat, 6, 4), kick: { at: 400, ms: n*beat, power: .55, hz: 500/beat }, face: [[0,'wide'],[260,'smile'],[up+200,'wide'],[up+420,'smile'],[up+1000,'soft']], tongue: [[320,1],[up,0],[up+420,1],[up+1000,0]], swish: { at: up+260, ms: 900, power: 4, hz: 3.6 },
      ...ears([[200,10,.2],[up-40,10,.2],[up+220,-10],[up+450,0]]), back: [...list(n).map((i): BackBeat => [420+(i+.5)*beat,i%2 ? -3 : 3,0]),[up,0,0,0,1.05,.93],[up+240,0,0,0,.95,1.07],[up+500,0,0]], head: [...list(n).map((i): Beat => [420+(i+.5)*beat,i%2 ? 1 : -1,0,i%2 ? -8 : 8]),[up,0,0],[up+300,0,-3,0,0,7],[up+1100,0,0]], charm: [260,1.2] }
  },
}
const pools: Record<Size, Idea[]> = { any: Object.keys(ideas) as Idea[], small: ['wriggle', 'bow', 'beg', 'leap'], big: ['leap', 'whirl', 'roll', 'wriggle'] }
let before = ''
/** Never the same idea twice in a row. */
export function party(size: Size = 'any', wish?: Idea): Party {
  const names = pools[size].filter(name => name !== before), name = wish ?? names[Math.floor(between(0, names.length))]
  before = name
  const joy = size === 'big' ? between(.6, 1) : size === 'small' ? between(0, .6) : Math.random()
  return { name, side: Math.random() < .5 ? -1 : 1, clip: { ...ideas[name](joy, between(.94, 1.08)), own: [0, FOREVER] } }
}

export const moves: Moves = {
  reactions, greetings, pulses, stance, recover, party, bed,
  // While it works along, a few beats of the tail every now and then. A question is repeated ever more rarely, like the cat's.
  patience: (name, times) => name === 'running' ? between(6500, 11_000) : patience(name, times),
}
