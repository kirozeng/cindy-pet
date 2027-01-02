// How a rabbit stands by a task and how it is pleased with one, see stances.ts and party.ts.
import type { BackBeat, Beat, Clip, Moves } from './clips.ts'
import { ears, list, steps } from './dogClips.ts'
import { between } from './math.ts'
import { partyOf } from './party.ts'
import { bed, binky, bob, fidget, greetings, jolt, pulses, reactions, settle, taps, thump, twitch } from './rabbitClips.ts'
import { patience, type Stance } from './stances.ts'

// ————— While a task goes on. A stance has no end. —————
const FOREVER = Infinity
/** Types along with both front paws, ears ahead, `strokes` of them, and looks at what has come of it. */
const running = (strokes: number): Clip => ({ ms: FOREVER, face: [[0,'focus']], ...taps(420, strokes), tongue: twitch(520+strokes*150, 4), back: [[0,0,0],[300,0,0,0,1.02,.99]],
  head: [[260,0,1,0,0,-4],...list(strokes).map((i): Beat => [420+(i+.5)*150,i%2 ? -.6 : .6,1.4,i%2 ? -1.6 : 1.6,0,-6]),[420+strokes*150+160,0,1,0,0,-4]], ...ears([[0,0],[260,-8]]) })
/** Up on its hind legs. Thumps, looks out one way and the other, and then at you: well? */
function waiting(thumps: number, settled: boolean): Clip {
  const from = settled ? 60 : 380, look = from+80+thumps*300, at = look+(thumps ? 1500 : 120)
  return { ms: FOREVER, own: [0,FOREVER], oneWay: true, pose: settled ? [[0,'ask']] : [[0,'crouch'],[130,'ask']], turn: [[0,-22]], face: [[0,'wide'],[at+900,'alert']], foot: thump(from, thumps, 300),
    head: [[from,0,0],...thumps ? [[look+220,1,-1.6,3,24,5],[look+640,1,-1.6,3,24,5],[look+900,-1,-1.6,-3,-24,5],[look+1320,-1,-1.6,-3,-24,5]] as Beat[] : [],[at+260,1,0,12,0,2],[at+460,1,0,10,0,2]],
    ear: [[from,-8],...thumps ? [[look+80,-9],[look+700,-8],[look+820,38],[look+1300,32]] as [number, number][] : [],[at+120,-8],[at+300,50,-.3]], otherEar: [[from,-8],...thumps ? [[look+80,38],[look+600,32],[look+760,-9]] as [number, number][] : [],[at+260,-9]],
    tongue: [...thumps ? [...twitch(look+300, 3, 130),...twitch(look+960, 3, 130)] : [],...twitch(at+420, 4)], back: [[from,0,0],...thumps ? jolt(from, thumps, 300) : [],[at+260,0,0,0,.99,1.02]] }
}
/** Flat on the ground, both ears slid off to the sides, and looks up at you from there. */
const failed = (settled: boolean): Clip => {
  const at = settled ? 0 : 760
  return { ms: FOREVER, own: [0,FOREVER], oneWay: true, pose: settled ? [[0,'mope']] : [[0,'crouch'],[330,'mope']], turn: [[0,-28]], face: [[0,'droopy'],[at,'sorry']], worry: [[at*.4,0],[at,1]], eyes: [[at,0,0],[at+420,.3,-1.5]], ear: [[at*.4,0],[at,64,.1]], otherEar: [[at*.7,0],[at*1.4,60,.1]], head: [...settled ? [] : [[330,0,0],[480,0,-4]] as Beat[],[at,0,0],[at+320,0,0,5,0,-2]] }
}
/** Up, one ear first. */
const recover = (): Clip => ({ ms: 2400, own: [0,1700], oneWay: true, pose: [[0,'mope'],[420,'crouch'],[620,'sit']], turn: [[0,-28],[1400,null]], worry: [[0,1],[300,1],[900,0]], face: [[0,'sorry'],[380,'squint'],[900,'rest'],[1400,'soft']], eyes: [[0,.3,-1.5],[500,0,0]], ear: [[0,64,.1],[300,64,.1],[620,-8],[1450,-6],[1800,0]], otherEar: [[0,60,.1],[700,60,.1],[900,30],[1400,0],[1560,-9],[1850,0]],
  shake: { at: 860, ms: 520, power: 8, hz: 5.4 }, tail: bob(1450, 5), tongue: twitch(1650, 3), head: [[0,0,0,5,0,-2],[460,0,1],[700,0,-1,0,0,4],[900,0,2,0,0,-6],[1320,0,1.4,0,0,-4],[1560,0,-1.6,0,0,5],[2200,0,0]], back: [[620,0,0],[800,0,0,0,.97,1.05],[1050,0,0]] })
/** Only without motion: the end of a task as one picture. */
const done = (): Clip => ({ ms: FOREVER, own: [0,FOREVER], oneWay: true, pose: [[0,'ask']], turn: [[0,-14]], face: [[0,'smile']], paw: [[0,6,-13,0,0,3]], otherPaw: [[0,6,-13,0,0,3]], head: [[0,0,-1,6,0,5]], ...ears([[0,-9]]) })
const stance = (name: Stance, times = 0, settled = false): Clip => name === 'running' ? running(settled ? 8 : 6) : name === 'waiting' ? waiting(times, settled) : name === 'failed' ? failed(settled) : done()

// ————— Pleased. Drawn once when it begins. —————
export type Idea = 'sway' | 'clap' | 'skip' | 'drum' | 'binky' | 'twirl' | 'zoom' | 'flop'
export const ideas: Record<Idea, (joy: number, slow: number) => Clip> = {
  /** From side to side on the spot, and the ears always one beat behind. */
  sway: (joy, slow) => {
    const n = 4+2*Math.round(joy*2), beat = 250*slow, end = 180+n*beat
    return { ms: end+800, oneWay: true, turn: [[0,-16],[end+400,null]], face: [[0,'wide'],[240,'smile'],[end+400,'soft']], head: [...list(n).map((i): Beat => [180+(i+.5)*beat,i%2 ? -2 : 2,i%2 ? -1 : 0,i%2 ? -9-3*joy : 9+3*joy,0,4]),[end+200,0,-2,0,0,5],[end+700,0,0]], ...steps(180, n, beat, 7+3*joy, 2),
      back: [...list(n).map((i): BackBeat => [180+(i+.6)*beat,i%2 ? 2.2 : -2.2,0,i%2 ? 4 : -4,1.01,1.01]),[end+220,0,0,0,.97,1.04],[end+560,0,0]], ear: list(n+1).map((i): [number, number] => [180+(i+.9)*beat,i === n ? 0 : i%2 ? -10 : 26]), otherEar: list(n+1).map((i): [number, number] => [180+(i+.9)*beat,i === n ? 0 : i%2 ? 26 : -10]), tail: bob(end-100, 6), charm: [180+beat,1] }
  },
  /** Up on its hind legs, and claps its paws before its chest. */
  clap: (joy, slow) => {
    const n = 3+Math.round(joy*4), beat = 210*slow, from = 330, end = from+n*beat
    const paw: Beat[] = [[from-120,3,-5,0,0,1],...list(n).flatMap((i): Beat[] => [[from+(i+.45)*beat,-3.4,-5,0,0,1],[from+(i+1)*beat-10,3,-6,0,0,1]]),[end+160,0,0]]
    return { ms: end+1050, oneWay: true, turn: [[0,-16],[end+500,null]], pose: [[0,'crouch'],[120,'ask'],[end+220,'crouch'],[end+350,'sit']], hop: joy > .5 ? [[end-10,210*slow,5]] : undefined, paw, otherPaw: paw, face: [[0,'wide'],[300,'smile'],[end+650,'soft']], tail: bob(from, 2*n),
      head: [[120,0,3],[320,0,-2,0,0,5],...list(n).map((i): Beat => [from+(i+.5)*beat,0,0,i%2 ? -6 : 6,0,2]),[end+80,0,-3,0,0,7],[end+360,0,2],[end+600,0,-1],[end+1000,0,0]], back: [[110,0,0,0,1.08,.89],[320,0,0,0,.97,1.04],...list(n).flatMap((i): BackBeat[] => [[from+(i+.45)*beat,0,0,0,1.02,.97],[from+(i+.95)*beat,0,0,0,.98,1.02]]),...settle(end+360,.7)],
      ear: [[110,14],...list(n).map((i): [number, number] => [from+(i+.5)*beat,i%2 ? 16 : -8]),[end+100,-10],[end+700,0]], otherEar: [[110,14],...list(n).map((i): [number, number] => [from+(i+.5)*beat,i%2 ? -8 : 16]),[end+100,-10],[end+700,0]], charm: [from,.9] }
  },
  /** Hops to one side and back, light as anything. */
  skip: (joy, slow) => {
    const n = joy > .35 ? 4 : 2, beat = 330*slow, from = 220, end = from+n*beat, far = 4+joy
    return { ms: end+850, oneWay: true, turn: [[0,-46],[from+n/2*beat,4],[end+350,null]], pose: [[0,'crouch'],[from-20,'stand'],[end-50,'crouch'],[end+90,'sit']], go: n > 2 ? [[from,0],[from+1.8*beat,far],[from+2.05*beat,far],[end-.2*beat,0]] : [[from,0],[from+.8*beat,far],[from+1.05*beat,far],[end-.2*beat,0]], hop: list(n).map(i => [from+i*beat,245*slow,7+4*joy]), face: [[0,'alert'],[from,'smile'],[end+450,'soft']], tail: bob(end, 6),
      head: [[150,0,2.4,0,0,-5],...list(n).flatMap((i): Beat[] => [[from+i*beat+110,0,-2.6,i%2 ? -5 : 5,0,8],[from+i*beat+270,0,2,0,0,-5]]),[end+250,0,-1,0,0,4],[end+800,0,0]], back: [[150,0,0,0,1.07,.89],...list(n).flatMap((i): BackBeat[] => [[from+i*beat+110,0,0,0,.95,1.07],[from+i*beat+270,0,0,0,1.07,.9]]),...settle(end+100,.6)], ...ears([[150,14,.2],...list(n).flatMap((i): [number, number][] => [[from+i*beat+110,10],[from+i*beat+270,-6]]),[end+300,0]]), charm: [from+beat,1] }
  },
  /** Drums with a hind foot, ears straight up: hear, hear! */
  drum: (joy, slow) => {
    const n = 3+Math.round(joy*3), beat = 230*slow, end = 260+n*beat
    return { ms: end+900, oneWay: true, turn: [[0,-34],[end+400,null]], foot: thump(260, n, beat), face: [[0,'wide'],[240,'focus'],[260+beat,'smile'],[end+500,'soft']], head: [[140,0,-2,0,0,6],...list(n).flatMap((i): Beat[] => [[260+(i+.5)*beat,0,-1.4,i%2 ? -3 : 3,0,4],[260+(i+.95)*beat,0,1.4,i%2 ? -3 : 3,0,-4]]),[end+220,0,-2,5,0,6],[end+800,0,0]],
      back: [[140,0,0,0,.97,1.05],...jolt(260, n, beat),[end+230,0,0,0,.97,1.05],[end+600,0,0]], ...ears([[140,-11],...list(n).flatMap((i): [number, number][] => [[260+(i+.6)*beat,-10],[260+(i+.98)*beat,8]]),[end+200,-10],[end+600,0]]), tail: bob(end+100, 7), charm: [260+beat,1.1] }
  },
  binky: joy => binky(joy > .8 ? 3 : joy > .35 ? 2 : 1, 11+5*joy),
  /** Around on the spot in little leaps, ears flying, and up on its hind legs at the end. */
  twirl: (joy, slow) => {
    const rounds = joy > .8 ? 2 : 1, step = 160*slow, n = rounds*4, end = 130+n*step
    return { ms: end+1500, spin: true, pose: [[0,'crouch'],[130,'stand'],[end,'crouch'],[end+120,'ask'],[end+800,'crouch'],[end+930,'sit']], turn: [...list(n).map((i): [number, number] => [130+i*step,(i+1)*90]),[end,null]], lead: [[0,24],[130,40],[end-step,12],[end+60,null]], hop: list(rounds*2).map(i => [150+i*2*step,265*slow,8+3*joy]), face: [[0,'wide'],[end-150,'smile'],[end+1150,'soft']], tail: bob(end+150, 8), ...ears([[100,14],[end,8],[end+130,16,.3],[end+330,-9],[end+800,-6],[end+1000,8],[end+1250,0]]),
      paw: [[end+150,0,0],[end+380,6,-13,0,0,3],[end+700,6,-12,0,0,3],[end+850,0,0]], otherPaw: [[end+190,0,0],[end+420,6,-13,0,0,3],[end+720,6,-12,0,0,3],[end+870,0,0]], head: [[end-60,0,-1],[end+110,0,3,0,0,-7],[end+340,0,-2,6,0,7],[end+760,0,-1,4,0,5],[end+940,0,2],[end+1400,0,0]], back: [[80,0,0,0,1.08,.89],[260,0,0],[end+90,0,0,0,1.1,.87],[end+320,0,0,0,.96,1.05],[end+780,0,0],...settle(end+940,.6)], charm: [end,1.1] }
  },
  /** Cannot keep it in: flat out in a circle, one way, and then a leap. */
  zoom: (joy, slow) => {
    const step = 110*slow, n = joy > .75 ? 12 : 8, end = 130+n*step, leap = end+200
    return { ms: leap+1250, spin: true, pose: [[0,'crouch'],[130,'stand'],[end+20,'crouch'],[leap-10,'fall'],[leap+330,'crouch'],[leap+450,'sit']], turn: [...list(n).map((i): [number, number] => [130+i*step,(i+1)*90]),[end,null]], lead: [[0,24],[130,40],[end-step,10],[end+60,null]], hop: [...list(n/2).map((i): [number, number, number] => [145+i*2*step,190*slow,5]),[leap,370,12+4*joy]], face: [[0,'focus'],[200,'wide'],[end-100,'smile'],[leap+850,'soft']],
      head: [[end-60,0,0],[leap-30,0,3,0,0,-6],[leap+160,0,-3,8,0,9],[leap+370,0,3,0,0,-6],[leap+600,0,-1.6,0,0,5],[leap+1150,0,0]], back: [[70,0,0,0,1.08,.89],[250,0,0],[leap-30,0,0,0,1.1,.86],[leap+150,0,0,7,.94,1.09],[leap+340,0,0],...settle(leap+385,1)], ...ears([[90,14,1],[end-60,12,.9],[leap-30,16],[leap+150,-5],[leap+380,12],[leap+620,-5],[leap+900,0]]), tail: bob(leap+450, 7), charm: [leap+370,1.2] }
  },
  /** Happy beyond standing: falls over, feet in the air, and is up again with a hop. */
  flop: (joy, slow) => {
    const n = 4+Math.round(joy*2), beat = 230*slow, fall = 300, on = fall+430, up = on+n*beat
    return { ms: up+1100, oneWay: true, pose: [[0,'crouch'],[fall,'belly'],[up,'crouch'],[up+340,'sit']], hop: [[fall-90,170,4],[up+110,240,7]], turn: [[0,0],[up+60,null]], lead: [[0,6],[fall+300,null]], ...steps(on, n-1, beat, 5, 3), kick: { at: on-20, ms: n*beat, power: .5, hz: 500/beat }, face: [[0,'wide'],[fall+130,'smile'],[up+100,'wide'],[up+420,'smile'],[up+850,'soft']], ...ears([[fall-60,12],[fall+200,20],[up-40,18],[up+220,8],[up+380,-9],[up+650,0]]), tail: bob(up+350, 6),
      back: [[fall-110,0,0,0,1.07,.9],[on-100,0,0],...list(n).map((i): BackBeat => [on+(i+.5)*beat,i%2 ? -3 : 3,0]),[up,0,0],[up+90,0,0,0,1.06,.91],[up+220,0,0,0,.95,1.07],...settle(up+370,.8)], head: [[on-40,0,0],...list(n).map((i): Beat => [on+(i+.5)*beat,i%2 ? 1 : -1,0,i%2 ? -7 : 7]),[up-60,0,0],[up+90,0,2],[up+230,0,-2,0,0,7],[up+400,0,2,0,0,-4],[up+1000,0,0]], charm: [fall+130,1.2] }
  },
}
const party = partyOf(ideas, { any: Object.keys(ideas) as Idea[], small: ['sway', 'clap', 'skip', 'drum'], big: ['binky', 'twirl', 'zoom', 'flop'] })

export const moves: Moves = {
  reactions, greetings, pulses, stance, recover, party, bed, fidget,
  // While it works along it types on, every now and then. A question is repeated ever more rarely, like the cat's.
  patience: (name, times) => name === 'running' ? between(8000, 13_000) : patience(name, times),
}
