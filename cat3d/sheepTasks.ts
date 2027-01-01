// How a sheep stands by a task and how it is pleased with one, see stances.ts and party.ts.
import type { BackBeat, Beat, Clip, Moves } from './clips.ts'
import { ears, list, steps } from './dogClips.ts'
import { between } from './math.ts'
import { partyOf } from './party.ts'
import { baa, bed, fidget, flutter, greetings, jaw, mill, pronk, pulses, reactions } from './sheepClips.ts'
import { patience, type Stance } from './stances.ts'

// ————— While a task goes on. A stance has no end. —————
const FOREVER = Infinity
/** Head a little lower, ears forward, and chews its way through. */
const running = (times: number): Clip => ({ ms: FOREVER, face: [[0,'focus']], tongue: jaw(420, times), head: [[260,0,1.5,0,0,-6],...mill(420, times, 1.5, 0, -6),[420+times*330+150,0,1.5,0,0,-6]], ...ears([[0,0],[260,-10]]), back: [[0,0,0],[300,0,0,0,1.02,.99]], tail: flutter(480+times*330, 5, 15) })
/** Stamps, calls, and then stands there with one hoof up. Well? */
function waiting(pats: number, settled: boolean): Clip {
  const from = settled ? 0 : 240, beat = 300, call = from+200+pats*beat, at = call+(pats ? 560 : 120)
  const stamp = list(pats).flatMap((i): Beat[] => [[from+150+i*beat,1,-13,0,0,8],[from+260+i*beat,1,1,0,0,8]])
  return { ms: FOREVER, own: [0,FOREVER], oneWay: true, pose: [[0,'ask']], turn: [[0,-24]], face: [[0,'wide'],[at+900,'alert']], ...pats ? baa(call, 440) : {},
    head: [[from,0,0],...list(pats).flatMap((i): Beat[] => [[from+150+i*beat,0,-1,0,0,4],[from+270+i*beat,0,2,0,0,-8]]),[call,0,-2,0,0,8],[at-60,0,-2,0,0,7],[at+260,1,-1,16,0,2],[at+460,1,-1,14,0,2]],
    otherPaw: [[from,0,0],...stamp,[call,1,0,0,0,7],[at,1,0,0,0,7],[at+300,2,-11,0,0,9]], ...ears([[from,-10],...list(pats).map((i): [number, number] => [from+270+i*beat,i%2 ? -4 : 7]),[call,-12],[at+260,-9]]), back: [[from,0,0],...list(pats).flatMap((i): BackBeat[] => [[from+150+i*beat,0,0,0,.98,1.03],[from+270+i*beat,0,0,0,1.05,.95]]),[call+120,0,0],[at+260,1,0,0,.99,1.02]] }
}
/** Down on its folded legs, ears hanging, and looks up at you from there. */
const failed = (settled: boolean): Clip => {
  const at = settled ? 0 : 720
  return { ms: FOREVER, own: [0,FOREVER], oneWay: true, pose: settled ? [[0,'mope']] : [[0,'peer'],[380,'mope']], turn: [[0,-30]], face: [[0,'droopy'],[at,'sorry']], worry: [[at*.4,0],[at,1]], eyes: [[at,0,0],[at+420,.3,-1.5]], ...ears([[at*.5,0],[at,21,.35]]), head: [...settled ? [] : [[380,0,0],[520,0,-9]] as Beat[],[at,0,0],[at+320,0,1,5,0,-4]] }
}
const recover = (): Clip => ({ ms: 2400, own: [0,1700], oneWay: true, pose: [[0,'mope'],[380,'peer'],[720,'crouch'],[860,'sit']], turn: [[0,-30],[1400,null]], worry: [[0,1],[300,1],[900,0]], face: [[0,'sorry'],[380,'squint'],[900,'soft']], eyes: [[0,.3,-1.5],[500,0,0]], ...ears([[0,21,.35],[500,21,.35],[1000,-8],[1300,0]]),
  shake: { at: 980, ms: 620, power: 6, hz: 5 }, tail: flutter(1500, 6), head: [[0,0,1,5,0,-4],[500,0,1],[960,0,1,0,0,-4],[1550,0,-2,0,0,5],[2100,0,0]], back: [[720,0,0],[880,0,0,0,1.06,.92],[1080,0,0,0,.98,1.03],[1500,0,0]] })
/** Only without motion: the end of a task as one picture. */
const done = (): Clip => ({ ms: FOREVER, own: [0,FOREVER], oneWay: true, pose: [[0,'ask']], turn: [[0,-14]], face: [[0,'smile']], tongue: [[0,.7]], head: [[0,0,-1,7,0,6]], ...ears([[0,-14]]) })
const stance = (name: Stance, times = 0, settled = false): Clip => name === 'running' ? running(settled ? 5 : 4) : name === 'waiting' ? waiting(times, settled) : name === 'failed' ? failed(settled) : done()

// ————— Pleased. Drawn once when it begins. —————
export type Idea = 'sway' | 'baa' | 'toss' | 'pronk' | 'buck' | 'twirl' | 'roll'
const ideas: Record<Idea, (joy: number, slow: number) => Clip> = {
  /** From one side to the other on the spot, hoof by hoof, and the wool a little late. */
  sway: (joy, slow) => {
    const n = 4+2*Math.round(joy*2), beat = 270*slow, end = 180+n*beat
    return { ms: end+800, oneWay: true, turn: [[0,-20],[end+400,null]], ...steps(180, n, beat, 7+4*joy, 2), face: [[0,'wide'],[240,'smile'],[end+400,'soft']], head: [...list(n).map((i): Beat => [180+(i+.5)*beat,i%2 ? -2 : 2,i%2 ? -1 : 0,i%2 ? -9-3*joy : 9+3*joy,0,4]),[end+200,0,-2,0,0,5],[end+700,0,0]],
      back: [...list(n).map((i): BackBeat => [180+(i+.65)*beat,i%2 ? 2.2 : -2.2,0,i%2 ? 4 : -4,1.01,1.01]),[end+220,0,0,0,.97,1.04],[end+560,0,0]], ear: list(n+1).map((i): [number, number] => [180+(i+.6)*beat,i === n ? 0 : i%2 ? -11 : 11]), otherEar: list(n+1).map((i): [number, number] => [180+(i+.6)*beat,i === n ? 0 : i%2 ? 11 : -11]), tail: flutter(end-100, 7), charm: [180+beat,1] }
  },
  /** Chin up: it is to be known all over the meadow. Once, or twice. */
  baa: (joy, slow) => {
    const times = joy > .45 ? 2 : 1, beat = 720*slow, end = 300+times*beat
    return { ms: end+800, oneWay: true, turn: [[0,-24],[end+400,null]], pose: [[0,'crouch'],[150,'ask'],[end,'crouch'],[end+120,'sit']], tongue: list(times).flatMap((i): [number, number][] => [[300+i*beat,-.9],[300+i*beat+480*slow,0]]), shake: { at: 290, ms: times*beat-120, power: 1.1, hz: 7 }, face: [[0,'wide'],[290,'rest'],[end-120,'smile'],[end+500,'soft']],
      head: [[150,0,3,0,0,-6],...list(times).flatMap((i): Beat[] => [[300+i*beat,0,-3,i%2 ? -4 : 4,0,14],[300+i*beat+480*slow,0,-2,i%2 ? -3 : 3,0,11],[300+(i+.85)*beat,0,1]]),[end+150,0,2],[end+360,0,-1,5,0,4],[end+750,0,0]], back: [[150,0,0,0,1.07,.9],...list(times).flatMap((i): BackBeat[] => [[300+i*beat,0,0,0,.95,1.07],[300+(i+.85)*beat,0,0,0,1.03,.97]]),[end+340,0,0,0,.98,1.03],[end+650,0,0]], ...ears([[150,8],[300,-13],[end-60,-10],[end+140,12],[end+380,0]]), tail: flutter(320, Math.round(times*8)), charm: [300,.8] }
  },
  /** Tosses its head up and down and springs off its front legs. */
  toss: (joy, slow) => {
    const n = 2+Math.round(joy*2), beat = 360*slow, end = 160+n*beat
    return { ms: end+800, oneWay: true, turn: [[0,-38],[end+400,null]], pose: [...list(n).flatMap((i): [number, 'bow' | 'ask'][] => [[i ? 160+i*beat-130 : 0,'bow'],[160+i*beat+40,'ask']]),[end,'crouch'],[end+130,'sit']], hop: list(n).map(i => [160+i*beat+40,210*slow,4+3*joy]), face: [[0,'focus'],[220,'smile'],[end+500,'soft']],
      head: [...list(n).flatMap((i): Beat[] => [[160+i*beat-30,0,1,0,0,-16],[160+i*beat+160,0,-3,i%2 ? -8 : 8,0,13]]),[end+60,0,2,0,0,-4],[end+300,0,-1,0,0,4],[end+750,0,0]], back: [...list(n).flatMap((i): BackBeat[] => [[160+i*beat-30,0,0,0,1.06,.92],[160+i*beat+160,0,0,0,.95,1.06]]),[end+60,0,0,0,1.08,.89],[end+280,0,0,0,.97,1.04],[end+600,0,0]], ...ears([...list(n).flatMap((i): [number, number][] => [[160+i*beat-20,12],[160+i*beat+150,-13]]),[end+80,12],[end+350,0]]), tail: flutter(end+100, 6), charm: [300,1] }
  },
  pronk: (joy, slow) => { const clip = pronk(joy > .75 ? 4 : joy > .4 ? 3 : 2, (9+7*joy)/slow); return { ...clip, tongue: [[420,.6],[clip.ms-600,0]] } },
  /** Front down, hind legs out behind, and the other way round. */
  buck: (joy, slow) => {
    const n = joy > .8 ? 3 : 2, beat = 560*slow, end = 200+n*beat
    return { ms: end+850, oneWay: true, turn: [[0,-58],[200+beat,-30],[200+2*beat,-62],[end+400,null]], pose: [[0,'crouch'],...list(n).flatMap((i): [number, 'peer' | 'ask'][] => [[200+i*beat,'peer'],[200+(i+.55)*beat,'ask']]),[end,'crouch'],[end+140,'sit']], hop: list(n).flatMap((i): [number, number, number][] => [[200+i*beat,270*slow,6+5*joy],[200+(i+.55)*beat,210*slow,4+2*joy]]), face: [[0,'focus'],[190,'wide'],[480,'smile'],[end+550,'soft']], tongue: [[300,.6],[end+300,0]],
      foot: [[190,0,0],...list(n).flatMap((i): Beat[] => [[200+(i+.25)*beat,2,-10,0,0,-9],[200+(i+.5)*beat,0,0]])], head: [[180,0,3],...list(n).flatMap((i): Beat[] => [[200+(i+.25)*beat,0,0,0,0,-12],[200+(i+.75)*beat,0,-3,i%2 ? -8 : 8,0,12]]),[end+80,0,3,0,0,-5],[end+330,0,-2,0,0,5],[end+800,0,0]],
      back: [[180,0,0,0,1.08,.88],...list(n).flatMap((i): BackBeat[] => [[200+(i+.25)*beat,0,0,0,.95,1.06],[200+(i+.5)*beat,0,0,0,1.06,.92],[200+(i+.75)*beat,0,0,0,.96,1.05]]),[end+80,0,0,0,1.1,.86],[end+300,0,0,0,.97,1.05],[end+620,0,0]], ...ears([...list(n).flatMap((i): [number, number][] => [[200+(i+.25)*beat,-14],[200+(i+.5)*beat,14],[200+(i+.75)*beat,-12]]),[end+100,15],[end+380,0]]), tail: flutter(end+150, 7), charm: [200+beat,1.2] }
  },
  /** Around on the spot in leaps, and a flourish of the head at the end. */
  twirl: (joy, slow) => {
    const rounds = joy > .85 ? 2 : 1, step = 175*slow, n = rounds*4, end = 130+n*step
    return { ms: end+1250, spin: true, pose: [[0,'crouch'],[130,'stand'],[end,'crouch'],[end+140,'sit']], turn: [...list(n).map((i): [number, number] => [130+i*step,(i+1)*90]),[end,null]], lead: [[0,24],[130,42],[end-step,12],[end+60,null]], hop: list(rounds*2).map(i => [150+i*2*step,290*slow,8+3*joy]), face: [[0,'wide'],[end-150,'smile'],[end+950,'soft']], tongue: [[end-60,.7],[end+800,0]], tail: flutter(end+200, 9), ...ears([[end,0],[end+130,16],[end+330,-9],[end+600,0]]),
      head: [[end-60,0,-2],[end+130,0,4,0,0,-8],[end+340,0,-3,7,0,10],[end+800,0,-1,-3,0,4],[end+1200,0,0]], back: [[80,0,0,0,1.08,.89],[260,0,0],[end+100,0,0,0,1.11,.86],[end+320,0,0,0,.96,1.06],[end+650,0,0]], charm: [end,1.1] }
  },
  /** Throws itself on its woolly back, rocks there, and is up again. */
  roll: (joy, slow) => {
    // It faces you before it falls, and keeps its legs drawn in until it lies: they would sweep across its face on the way.
    const n = 4+Math.round(joy*2), beat = 230*slow, fall = 280, on = fall+400, up = on+n*beat
    return { ms: up+990, oneWay: true, pose: [[0,'crouch'],[fall,'hug'],[fall+170,'belly'],[up-150,'hug'],[up,'crouch'],[up+190,'sit']], turn: [[0,0],[up+60,null]], lead: [[0,6],[fall+300,null]], ...steps(on, n-1, beat, 5, 3),
      kick: { at: on-20, ms: n*beat, power: .5, hz: 500/beat }, face: [[0,'wide'],[fall+130,'smile'],[up+200,'wide'],[up+420,'smile'],[up+800,'soft']], tongue: [[fall+190,.7],[up,0]], tail: flutter(up+300, 7), ...ears([[fall+70,10],[up-40,10],[up+220,-12],[up+450,0]]),
      back: [[on-100,0,0],...list(n).map((i): BackBeat => [on+(i+.5)*beat,i%2 ? -3 : 3,0]),[up,0,0,0,1.07,.91],[up+240,0,0,0,.95,1.07],[up+500,0,0]], head: [[fall-70,0,0],[fall+60,0,-18],[fall+130,0,-18],[fall+240,0,0],[on-100,0,0],...list(n).map((i): Beat => [on+(i+.5)*beat,i%2 ? 1 : -1,0,i%2 ? -7 : 7]),[up-80,0,0],[up+20,0,-6],[up+90,0,-6],[up+300,0,-3,0,0,7],[up+900,0,0]], charm: [fall+130,1.2] }
  },
}
const party = partyOf(ideas, { any: Object.keys(ideas) as Idea[], small: ['sway', 'baa', 'toss', 'pronk'], big: ['pronk', 'buck', 'twirl', 'roll'] })

export const moves: Moves = {
  reactions, greetings, pulses, stance, recover, party, bed, fidget,
  // While it works along it chews on, every now and then. A question is repeated ever more rarely, like the cat's.
  patience: (name, times) => name === 'running' ? between(8000, 13_000) : patience(name, times),
}
