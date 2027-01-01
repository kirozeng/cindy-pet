// What a turtle does. It takes its time over everything but one: getting back into its shell. Head and neck do the
// talking, the shell only ever tips and rocks as one hard thing, and no paw is ever lifted to pat or wash.
// Rows are [ms, ...values] as in clips.ts. crane: how far the head goes out ahead and up, in no hurry.
import { reactions, type BackBeat, type Beat, type Clip, type Moves } from './clips.ts'
import { list } from './dogClips.ts'
import { PONDER_MS } from '../scenes.ts'
import { between } from './math.ts'
import { partyOf } from './party.ts'
import { patience, type Stance } from './stances.ts'

type Crane = NonNullable<Clip['crane']>
type Face = NonNullable<Clip['face']>
const FOREVER = Infinity
/** The shell rocks from side to side, a little less each time. */
const rock = (at: number, power: number, times = 5, beat = 190, calm = .66): BackBeat[] => [[at,0,0],
  ...list(times).map((i): BackBeat => [at + (i+.6)*beat, 0, 0, (i % 2 ? -1 : 1)*power*calm**i]), [at + (times+.6)*beat,0,0]]
/** Down on its legs, up again, and settled. */
const sink = (at: number, power = 1): BackBeat[] => [[at,0,0],[at+130,0,0,0,1,1-.16*power],[at+360,0,0,0,1,1+.07*power],[at+620,0,0]]
/** The head ducks, and is in before the legs are. */
const duck = (at: number, out: number): Crane => [[at,0,0],[at+70,-5,-9],[at+190,-3,-.5],[out,0,0]]
/** And out the same way: ahead along the ground first, up only when it is clear of the edge. */
const pop = (at: number, ahead: number, up: number): Crane => [[at-170,0,0],[at-40,5,0],[at+110,8,-1],[at+240,6,-5],[at+430,ahead,up]]
/** Out and up, held there, and back. */
const out = (at: number, ahead: number, up: number, ms: number, hold: number, back = ms): Crane => [[at,0,0],[at+ms,ahead,up],[at+ms+hold,ahead,up],[at+ms+hold+back,0,0]]
/** Shut and open again, slower than anybody else. */
const blinks = (at: number, open: Face[number][1] = 'soft', ms = 260): Face => [[at,'sleepy'],[at+90,'rest'],[at+90+ms,'sleepy'],[at+180+ms,open]]
/** Chews: nothing in particular, and with great care. */
const chew = (at: number, times: number, beat = 250): Pick<Clip, 'tongue'> & { head: Beat[] } => ({
  tongue: [[at,0], ...list(times).flatMap((i): [number, number][] => [[at+i*beat+40,.7],[at+i*beat+beat*.55,0]])],
  head: list(times).flatMap((i): Beat[] => [[at+i*beat+60,i % 2 ? -.8 : .8,1.6,i % 2 ? -2 : 2,0,-3],[at+i*beat+beat*.7,0,-.4,0,0,1]]) })
/** One foot after the other, on the spot. */
const plod = (at: number, steps: number, beat: number, high = 8): Pick<Clip, 'paw' | 'otherPaw' | 'foot'> & { back: BackBeat[] } => {
  const walk = (odd: number): Beat[] => [[at,0,0], ...list(steps).filter(i => i % 2 === odd).flatMap((i): Beat[] => [[at+i*beat,0,0],[at+(i+.5)*beat,0,-high,0,0,3],[at+(i+1)*beat,0,0]])]
  return { paw: walk(0), otherPaw: walk(1), foot: walk(1), back: [[at,0,0], ...list(steps).map((i): BackBeat => [at+(i+.5)*beat,0,0,i % 2 ? 4 : -4]), [at+(steps+.4)*beat,0,0]] }
}


// ————— Now and then, while nothing else goes on —————
const gaze: Clip = { ms: 4200, crane: out(0, 2, 7, 1300, 1500), face: [[0,'soft'], ...blinks(1900)], head: [[1000,0,0],[1600,0,0,-6,-12],[2200,0,0,-6,-12],[2900,0,0,7,14],[3300,0,0,7,14],[4100,0,0]] }
const munch: Clip = { ms: 2700, face: [[0,'soft'],[1900,'smile'],[2400,'soft']], ...chew(250, 6) }
const slowBlink: Clip = { ms: 1500, face: blinks(200, 'soft', 620), crane: out(0, -1, -2, 520, 200) }
/** Something itches under there. The shell is shrugged until it sits right. */
const shrug: Clip = { ms: 2100, own: [0,1800], back: [...rock(150, 6, 6, 170, .86), [1400,0,0,0,1,1.07],[1900,0,0]], face: [[0,'squint'],[1250,'smile'],[1800,'soft']], crane: out(50, -3, -3, 300, 850, 500), tail: [[200,0],[400,14],[600,-14],[800,12],[1000,-10],[1250,0]] }
/** Nods off on its feet, lower and lower, and says it was not asleep. */
const drowse: Clip = { ms: 4600, own: [0,4100], crane: [[0,0,0],[1200,1,-4],[1700,1,-3],[2900,2,-10],[3050,0,3],[3700,0,0]], face: [[0,'sleepy'],[800,'droopy'],[1500,'rest'],[2980,'wide'],[3700,'soft']],
  head: [[600,0,0],[2800,0,2,4,0,-10],[3060,0,-1,0,0,6],[3600,0,0]], back: [[2900,0,0],...sink(2950,.5)] }
/** In for a moment. Still there? Still there. */
const peekaboo: Clip = { ms: 2900, own: [0,2500], pose: [[100,'catch'],[1100,'mope'],[1360,'sit']], crane: [...duck(60,500),...pop(1250,0,0)], face: [[0,'soft'],[120,'rest'],[820,'alert'],[1700,'smile'],[2500,'soft']], back: rock(260, 5, 3), eyes: [[850,0,0],[950,-2.4,0],[1200,-2.4,0],[1400,0,0]] }
/** Legs out flat in the sun, chin on the ground. */
const bask: Clip = { ms: 5600, own: [0,5000], pose: [[200,'mope'],[4700,'sit']], crane: [[300,0,0],[1700,7,0],[4200,7,0],[4900,0,0]], face: [[0,'sleepy'],[900,'smile'],[3900,'sleepy'],[4800,'soft']], foot: [[700,0,0],[1400,3,0,0,0,-6],[4300,3,0,0,0,-6],[4800,0,0]], tail: [[1600,0],[2300,9],[3000,-5],[3700,0]] }
/** A few steps, for the exercise. They lead nowhere. */
const stroll: Clip = { ms: 3000, ...plod(200, 6, 400), turn: [[200,-30],[2500,null]], oneWay: true, face: [[0,'soft'],[2500,'smile'],[2900,'soft']], crane: out(100, 3, 2, 500, 1600) }
/** The things it does by itself, by name, so that the development page can ask for one. */
export const idles: Record<string, Clip> = { gaze, munch, slowBlink, shrug, drowse, peekaboo, bask, stroll }
function fidget() {
  const roll = Math.random()
  return roll < .2 ? gaze : roll < .34 ? munch : roll < .48 ? slowBlink : roll < .6 ? shrug : roll < .7 ? drowse : roll < .8 ? peekaboo : roll < .9 ? bask : stroll
}

// ————— What it answers with —————
const turtleReactions: Moves['reactions'] = {
  ...reactions,
  // Out comes the neck, longer and longer, a look round, and slowly back.
  stand: () => ({ ms: 5600, oneWay: true, turn: [[0,-38],[4700,null]], own: [0,4700], pose: [[250,'stand'],[3900,'sit']],
    crane: [[0,0,0],[260,-3,-3],[1700,3,13],[3500,3,13],[4700,0,0]], face: [[0,'soft'],[400,'sleepy'],[1500,'alert'],[2450,'rest'],[2600,'alert'],[3500,'smile'],[4900,'soft']],
    head: [[1500,0,0],[1900,0,0,-9,-10],[2450,0,0,-9,-10],[2950,0,0,10,16],[3500,0,0,10,16],[4100,0,0]], eyes: [[1700,-1.6,0],[2450,-1.6,0],[2700,1.6,0],[3500,1.6,0],[3900,0,0]] }),
  // Gone, all at once. Then two eyes in the dark, left, right, and out again bit by bit.
  startle: () => ({ ms: 5300, own: [0,4800], oneWay: true, turn: [[0,-20],[4400,null]], pose: [[60,'catch'],[2500,'mope'],[3800,'sit']], crane: duck(40,700),
    face: [[0,'wide'],[90,'rest'],[950,'alert'],[1950,'rest'],[2060,'alert'],[3850,'rest'],[4000,'smile'],[4800,'soft']],
    back: rock(200, 8, 5), eyes: [[1050,0,0],[1200,-3,0],[1580,-3,0],[1720,3,0],[2150,3,0],[2350,0,0]],
    head: [[2700,0,0],[2950,-1,0,-6,-14],[3250,-1,0,-6,-14],[3450,1,0,6,12],[3750,1,0,6,12],[4100,0,0,0,0,6],[4900,0,0]] }),
  // Down with a thud: everything in, and the shell rocks until it has settled.
  firm: () => ({ ms: 3000, own: [0,2600], oneWay: true, turn: [[0,-20],[2400,null]], pose: [[0,'catch'],[1350,'mope'],[2000,'sit']], crane: duck(0,600),
    back: rock(40, 13, 6, 200), face: [[0,'rest'],[1150,'wide'],[2050,'rest'],[2200,'soft']], head: [[1500,0,0],[1750,0,0,7,8],[2100,0,0]], charm: [70,1.2] }),
  // The morning stretch: the neck as far ahead as it goes, one hind leg the other way, and a yawn with the chin up.
  extend: () => ({ ms: 3900, own: [0,3400], oneWay: true, turn: [[0,-52],[3300,null]], pose: [[0,'crouch'],[250,'bow'],[1750,'stand'],[3000,'sit']], crane: [[0,0,0],[1100,6,1],[1600,6,1],[2200,1,8],[2800,1,8],[3600,0,0]],
    foot: [[450,0,0],[900,2,-3,0,0,-9],[1450,2,-3,0,0,-9],[1750,0,0]], tongue: [[2000,-1],[2750,0]], face: [[0,'sleepy'],[500,'rest'],[1650,'sleepy'],[1950,'rest'],[2850,'squint'],[3100,'smile'],[3600,'soft']],
    head: [[1700,0,0],[2150,0,-1,-4,0,13],[2700,0,-1,4,0,13],[3050,0,1],[3500,0,0]], back: [[3000,0,0],...sink(3050,.7)] }),
  // One eye, the other, and out it comes.
  rouse: () => ({ ms: 2300, own: [0,1900], pose: [[0,'sleep'],[650,'mope'],[1250,'sit']], near: [[0,'rest'],[200,'alert'],[1700,'soft']], far: [[0,'rest'],[620,'sleepy'],[900,'alert'],[1700,'soft']], head: [[700,0,0],[1000,0,0,5,8],[1400,0,0]], back: [[1300,0,0],...sink(1330,.6)] }),
  // Out of a deep sleep: what, where, who. Then everything shakes itself into place.
  shake: () => ({ ms: 3100, own: [0,2700], pose: [[0,'sleep'],[800,'mope'],[1500,'sit']], near: [[0,'rest'],[350,'sleepy'],[700,'rest'],[1050,'sleepy'],[1700,'rest'],[2250,'wide'],[2700,'soft']], far: [[0,'rest'],[1150,'sleepy'],[1700,'rest'],[2250,'wide'],[2700,'soft']],
    head: [[800,0,0],[1150,0,1,-5,-8,-4],[1500,0,0]], shake: { at: 1720, ms: 430, power: 5, hz: 6 }, back: rock(1750, 7, 5, 150), crane: [[1600,0,0],[2250,1,6],[2700,1,6],[3050,0,0]], tail: [[1700,0],[1850,-16],[2000,14],[2150,-10],[2350,0]], charm: [1750,1] }),
  // Turns on the spot until the shell lies as it should.
  nest: () => ({ ms: 2100, own: [0,2000], pose: [[0,'crouch'],[900,'mope'],[1750,'sit']], back: rock(250, 6, 6, 200, .9), face: [[0,'soft'],[700,'sleepy'],[1300,'smile'],[1800,'sleepy']], head: [[300,0,1,5],[700,0,1,-5],[1100,0,1,4],[1500,0,0]] }),
  nod: () => ({ ms: 1900, own: [0,1400], crane: [[0,0,0],[1000,2,-9],[1160,0,2],[1700,0,0]], face: [[0,'sleepy'],[420,'droopy'],[700,'rest'],[1060,'wide'],[1550,'soft']], head: [[300,0,0],[980,0,1,4,0,-10],[1170,0,-1,0,0,5],[1600,0,0]] }),
  // It cannot reach its face. A hind leg does what it can at the edge of the shell.
  groom: () => ({ ms: 2300, own: [0,2000], crane: out(0, -2, 1, 350, 1250, 500), face: [[0,'soft'],[350,'squint'],[1500,'smile'],[2000,'soft']], head: [[350,2,0,9,16],[1500,2,0,9,16],[2000,0,0]], foot: [[250,0,0],[480,3,-9,0,0,3],[1450,3,-9,0,0,3],[1700,0,0]], scratch: { at: 480, ms: 950, power: 3.4, hz: 5 }, back: [[400,0,0,4],[1450,0,0,4],...rock(1600,4,3)], tail: [[400,0],[700,10],[1100,-6],[1600,0]] }),
  // Runs in its sleep. Only the shell shows it.
  dream: () => ({ ms: 2100, near: [[0,'rest'],[1100,'smile'],[1800,'rest']], back: rock(250, 3.4, 7, 190, .9), head: [[400,0,0],[620,0,-1.2,2],[840,0,.4],[1060,0,-1.2,-2],[1400,0,0]] }),
  lick: () => ({ ms: 2100, own: [0,1800], face: [[0,'soft'],[250,'squint'],[1500,'smile'],[1900,'soft']], ...chew(200, 5) }),
  // The neck grows towards the hand.
  lean: () => ({ ms: 910, crane: [[0,0,0],[420,2,4],[910,0,0]], face: [[60,'soft'],[260,'squint']], head: [[260,4,0,11],[710,4.6,0,13],[910,0,0]] }),
  peek: () => ({ ms: 1600, crane: [[0,1,3],[620,5,7],[950,5,7],[1500,0,0]], head: [[0,4,0,11],[350,3,0,6,0,6],[950,3,-1,8,0,10],[1500,0,0]], near: [[0,'squint'],[240,'alert'],[1300,'soft']], far: [[0,'rest'],[520,'alert'],[1300,'soft']] }),
  trust: () => ({ ms: 2300, own: [0,2000], crane: [[0,1,3],[700,2,9],[1700,2,9],[2250,0,0]], face: [[0,'squint'],[180,'smile'],[1950,'soft']], head: [[0,3,0,8],[500,5,-1,15,0,7],[1000,1,0,4,0,5],[1500,5,-1,15,0,8],[2200,0,0]], tail: [[300,0],[600,12],[900,-10],[1200,12],[1500,-8],[1800,0]], charm: [340,.5] }),
  // Poked too often: halfway in, and there it stays for a while, looking out from under the edge.
  flinch: () => ({ ms: 2500, own: [0,2100], pose: [[40,'mope'],[1750,'sit']], crane: [[0,0,0],[130,-9,-4],[1500,-9,-4],[2200,0,0]], face: [[0,'rest'],[300,'alert'],[1650,'rest'],[1800,'soft']], worry: [[200,0],[420,1],[1500,1],[1900,0]], eyes: [[400,0,0],[600,.6,-1.6],[1500,.6,-1.6],[1800,0,0]], back: rock(120, 5, 4), tail: [[60,0],[180,-10],[1500,-8],[1800,0]] }),
  cheek: () => ({ ms: 1900, own: [120,1650], crane: out(0, 1, 3, 500, 800, 500), face: [[0,'alert'],[160,'smile'],[1600,'soft']], head: [[380,5,0,15,0,3],[750,3,0,9],[1100,5,0,16,0,4],[1500,2,0,5],[1850,0,0]], back: [[350,0,0],[550,1.4,0,3],[1100,1.4,0,3],[1600,0,0]], charm: [330,.6] }),
  // Somebody knocks. The shell booms, and the head comes round to see who it is.
  back: () => ({ ms: 2700, own: [0,2300], oneWay: true, turn: [[60,-58],[2200,null]], lead: [[350,58],[1900,null]], crane: [[0,0,0],[90,-6,-4],[350,-6,-4],[1000,3,6],[1800,3,6],[2500,0,0]], face: [[0,'rest'],[330,'alert'],[1000,'wide'],[1500,'smile'],[2300,'soft']], back: rock(20, 9, 6, 165, .72), tail: [[60,0],[200,10],[400,-8],[650,0]], charm: [90,.8] }),
  tail: () => ({ ms: 2600, own: [0,2200], oneWay: true, turn: [[80,-62],[2000,null]], lead: [[200,72],[1750,null]], tail: [[30,-24],[240,20],[460,-14],[700,0],[1400,0],[1550,14],[1700,-14],[1850,12],[2050,0]], crane: out(150, 2, 6, 700, 700), face: [[0,'wide'],[900,'alert'],[1350,'smile'],[2200,'soft']], back: sink(20,.8) }),
  // The head comes round after whatever that was, when it has long gone by.
  pass: () => ({ ms: 1900, crane: out(150, 2, 3, 600, 500, 600), face: [[0,'track'],[700,'alert'],[1250,'sleepy'],[1600,'soft']], head: [[250,0,0],[1000,5,0,6,24],[1300,5,0,6,24],[1850,0,0]] }),
  search: () => ({ ms: 2500, own: [0,2100], crane: out(0, 4, 5, 550, 1100, 750), face: [[0,'alert'],[1700,'sleepy'],[2100,'soft']], head: [[350,0,0],[800,3,0,5,18],[1100,3,0,5,18],[1550,-3,0,-5,-18],[1750,-3,0,-5,-18],[2300,0,0]], eyes: [[500,1.6,0],[1100,1.6,0],[1350,-1.6,0],[1750,-1.6,0],[2000,0,0]] }),
  farewell: () => ({ ms: 2100, crane: [[0,0,0],[700,5,8],[1300,5,8],[2050,0,0]], face: [[0,'track'],[300,'alert'],[1350,'droopy'],[1700,'soft']], head: [[300,4,0,4,12],[1200,4,0,4,14],[1600,1,1,0,4,-4],[2050,0,0]], worry: [[900,0],[1250,.8],[1600,.8],[1950,0]] }),
  curious: () => ({ ms: 2100, crane: out(60, 5, 4, 550, 850, 600), head: [[150,0,0],[650,3,0,22,4,2],[1400,3,0,22,4,2],[2000,0,0]], face: [[0,'track'],[350,'wide'],[1500,'soft']], charm: [500,.4] }),
  // You again! Up on all its toes.
  return: () => ({ ms: 2300, own: [0,1700], oneWay: true, turn: [[0,-26],[1700,null]], crane: [[0,0,0],[90,-3,-3],[620,3,10],[1300,3,10],[2100,0,0]], ...plod(300, 5, 210, 7), face: [[0,'wide'],[420,'smile'],[1900,'soft']], tongue: [[500,.8],[1600,0]], tail: [[200,0],[350,16],[550,-16],[750,16],[950,-14],[1200,0]], charm: [250,1] }),
  hesitate: () => ({ ms: 1900, crane: [[0,0,0],[420,4,2],[700,-5,-3],[1100,-5,-3],[1700,0,0]], face: [[0,'alert'],[620,'rest'],[820,'alert'],[1500,'soft']], eyes: [[820,0,0],[920,2,0],[1100,2,0],[1300,0,0]] }),
  // Low, the neck drawn in like a spring. mascot.ts needs an answer after 380 ms.
  spring: () => ({ ms: 440, turn: [[0,22]], pose: [[0,'crouch']], face: [[0,'focus'],[250,'wide']], crane: [[0,0,0],[140,-8,-2],[300,-7,-2],[440,6,6]], back: [[140,0,0,0,1,.9],[440,0,0]] }),
  // The one quick thing a turtle can do: snap. And then it chews.
  caught: () => { const { tongue, head } = chew(620, 5, 210); return { ms: 2400, own: [0,1900], crane: [[0,6,6],[90,9,8],[420,3,4],[1500,3,4],[2200,0,0]], face: [[0,'wide'],[120,'squint'],[600,'smile'],[2000,'soft']], tongue: [[0,1],[100,0],...tongue!], head: [[0,0,-1,0,0,6],[110,0,1,0,0,-3],[400,0,0],...head,[1750,0,-1,7,0,6],[2000,0,-1,7,0,6],[2350,0,0]], back: [[0,0,0,0,1,1.04],...sink(120,.7)], charm: [100,1] } },
  // Snaps at nothing, and the shell carries on without it.
  miss: () => ({ ms: 2600, turn: [[0,22],[1500,null]], pose: [[80,'peer'],[1250,'sit']], crane: [[0,6,6],[90,9,7],[500,4,-2],[1100,4,-2],[1900,0,0]], face: [[0,'wide'],[90,'rest'],[520,'wide'],[760,'rest'],[900,'alert'],[1500,'sleepy'],[2100,'soft']], tongue: [[0,1],[95,0]], back: rock(200, 9, 5, 170), head: [[500,0,0],[800,0,1,-5,-10],[1100,0,1,5,10],[1600,0,0]], charm: [200,1] }),
  brake: () => ({ ms: 1400, crane: [[0,6,5],[120,-8,-4],[520,-8,-4],[1250,0,0]], face: [[0,'rest'],[380,'alert'],[1000,'soft']], back: rock(60, 5, 4, 150) }),
  // Whoops. In first, then a look down, and then it swims.
  lift: () => ({ ms: 1600, crane: [[0,0,0],[90,-14,-11],[620,-14,-11],[1350,0,0]], face: [[0,'wide'],[80,'rest'],[560,'alert'],[1250,'soft']], head: [[650,0,0],[950,0,0,-6,-6],[1400,0,0]], back: rock(60, 5, 4, 170), charm: [65,1] }),
  brace: () => ({ ms: 510, crane: [[0,0,0],[260,-13,-9],[510,-13,-9]], face: [[0,'wide'],[200,'rest']] }),
  // Set down gently: a tip to one side, one to the other. All there.
  soft: () => ({ ms: 1900, crane: [[0,-6,-4],[250,-6,-4],[900,1,3],[1700,0,0]], back: [...rock(40, 6, 4, 180),[950,0,0,0,1,1.05],[1400,0,0]], face: [[0,'rest'],[420,'alert'],[900,'smile'],[1600,'soft']], charm: [60,.7] }),
  // Somebody types on top of its dream: one look out of the door.
  keyWake: (nap = 'light') => {
    const deep = nap === 'deep' || nap === 'dream', hold = nap === 'dozing' ? 30 : deep ? 140 : 70, peak = hold+(deep ? 300 : 220)
    return { ms: deep ? 1250 : 980, pose: [[0,'sleep'],[hold,'catch'],[hold+120,'mope']], face: [[0,'rest'],[hold+60,'squint'],[peak,deep ? 'wide' : 'alert'],[peak+330,'sleepy'],[peak+470,'track']], back: rock(hold+40, deep ? 8 : 4, 4, 150), head: [[hold,0,0],[peak,0,-1,deep ? 7 : 3,0,5],[peak+400,0,0]], charm: [peak-50,deep ? .7 : .45] }
  },
  keys: () => ({ ms: 1230, crane: out(0, 2, -2, 350, 500, 350), face: [[150,'track'],[700,'focus']], head: [[250,0,1,3,-7,-3],[600,0,1,-3,7,-3],[1000,0,1,2],[1230,0,0]] }),
  pause: () => ({ ms: 1800, crane: out(100, 1, 7, 600, 500, 550), face: [[0,'track'],[300,'sleepy'],[650,'alert'],[1350,'soft']], head: [[350,0,0],[750,1,0,12],[1200,1,0,12],[1700,0,0]] }),
  // A task! It rises to it, all the way, and nods.
  begin: () => ({ ms: 1900, oneWay: true, turn: [[60,-26],[1400,null]], crane: [[0,0,0],[140,-3,-4],[750,2,9],[1100,2,9],[1800,0,0]], back: [[0,0,0],[150,0,0,0,1,.88],[620,0,0,0,1,1.1],[1200,0,0,0,1,1.06],[1700,0,0]], face: [[0,'track'],[350,'wide'],[950,'rest'],[1150,'focus'],[1600,'track']], head: [[750,0,0],[930,0,3,0,0,-12],[1150,0,0,0,0,3],[1500,0,0]], charm: [340,.8] }),
  noted: () => ({ ms: 1400, oneWay: true, turn: [[40,-30],[1000,null]], face: [[0,'track'], ...blinks(260, 'smile', 200), [1100,'soft']], head: [[150,0,-1,0,0,5],[480,0,3,0,0,-13],[800,0,-1,0,0,3],[1300,0,0]], charm: [300,.5] }),
  wait: () => ({ ms: 1900, crane: out(0, 4, 3, 600, 600, 600), face: [[0,'alert'], ...blinks(800, 'alert'), [1600,'soft']], head: [[250,0,0],[650,1,0,8,0,-5],[1200,1,0,8,0,-5],[1800,0,0]] }),
  // Right down to what you write, line by line, and a good think in between.
  ponder: () => ({ ms: PONDER_MS, caret: true, pose: [[0,'crouch'],[200,'peer'],[7350,'sit']], crane: [[200,0,0],[1100,4,1],[3100,4,1],[3900,0,9],[4900,0,9],[5700,4,1],[6900,4,1],[7700,0,0]],
    face: [[0,'track'],[500,'focus'], ...blinks(2400, 'focus'), [3600,'sleepy'],[4200,'alert'],[5600,'focus'],[7200,'smile'],[7700,'soft']], head: [[1000,0,0],[1400,-2,0,-3,-8],[2900,2,0,3,8],[3800,0,-1,10,0,6],[4900,0,-1,10,0,6],[5600,-2,0,-3,-8],[6900,2,0,3,8],[7500,0,0]], tail: [[1500,0],[2000,9],[2600,-7],[3200,0],[5800,0],[6200,8],[6800,0]] }),
  // So there is something back there. Left: gone. Right: gone again. Never mind.
  chase: () => ({ ms: 3900, oneWay: true, own: [0,3500], turn: [[60,-62],[1500,62],[3000,null]], lead: [[200,62],[1400,-20],[1750,-62],[2850,null]], crane: out(100, 1, 6, 500, 2300, 800), face: [[0,'wide'],[1200,'focus'],[1500,'wide'],[2700,'rest'],[3000,'smile'],[3600,'soft']],
    tail: [[200,0],[500,18],[800,-14],[1150,0],[1700,0],[1950,-18],[2250,14],[2600,0]], back: [[1450,0,0],...sink(1480,.5),[2950,0,0],...sink(2980,.6)] }),
  // A long press: the legs give way one after the other and it lies there like a stone in the sun. mascot.ts moves on to
  // the next part only while one is still playing, so each lasts as long as the cat's.
  belly: () => ({ ms: 4200, own: [0,4000], pose: [[0,'crouch'],[350,'mope']], face: [[0,'wide'],[420,'squint'],[900,'smile']], crane: [[300,0,0],[1700,8,0],[4200,8,0]], back: rock(450, 4, 4, 220), foot: [[500,0,0],[1200,4,0,0,0,-7],[4200,4,0,0,0,-7]], head: [[1700,0,0],[2300,0,0,7],[3100,0,0,-5],[4200,0,0]], tail: [[1000,0],[1500,12],[2100,-10],[2700,12],[3300,-8],[4200,0]] }),
  hug: () => ({ ms: 2600, own: [0,2500], pose: [[0,'mope']], face: [[0,'smile']], crane: [[0,8,0],[2600,8,0]], foot: [[0,4,0,0,0,-7],[2600,4,0,0,0,-7]], back: [[0,0,0],...list(6).map((i): BackBeat => [200+i*360,0,0,i % 2 ? -5 : 5]),[2500,0,0]], head: [[0,0,0],[500,1,0,6],[1200,-1,0,-6],[1900,1,0,5],[2600,0,0]] }),
  laze: () => ({ ms: 5400, own: [0,5300], pose: [[0,'mope']], crane: [[0,8,0],[2000,8,0],[2700,3,4],[3900,3,4],[4700,8,0],[5400,8,0]], foot: [[0,4,0,0,0,-7],[5400,4,0,0,0,-7]], near: [[1900,'alert'],[4200,'smile']], face: [[0,'smile'],[1700,'rest'],[2500,'sleepy'],[4200,'smile']], head: [[2000,0,0],[2700,1,0,9],[3900,1,0,9],[4700,0,0]], tail: [[300,0],[1100,10],[2000,-6],[3000,0]] }),
  upright: () => ({ ms: 1900, own: [0,1400], pose: [[0,'mope'],[250,'crouch'],[650,'sit']], crane: [[0,8,0],[600,0,0],[1000,0,5],[1750,0,0]], foot: [[0,4,0,0,0,-7],[300,0,0]], face: [[0,'sleepy'],[600,'alert'], ...blinks(900, 'smile', 200), [1600,'soft']], back: [[650,0,0],...rock(680, 5, 4, 160)], charm: [600,.7] }),
}

const turtleGreetings: Moves['greetings'] = {
  // Now you see it. Now you do not.
  playful: { ms: 2500, own: [0,2100], pose: [[60,'catch'],[850,'mope'],[1110,'sit']], crane: [...duck(40,600),...pop(1000,4,9),[1750,4,9],[2350,0,0]], face: [[0,'wide'],[130,'rest'],[620,'alert'],[1050,'wide'],[1300,'smile'],[2100,'soft']], eyes: [[640,0,0],[720,-2.6,0],[860,2.6,0],[1000,0,0]], back: rock(180, 7, 4, 150), tongue: [[1250,1],[2000,0]], head: [[1000,0,0],[1350,0,-1,9,0,6],[1750,0,-1,-7,0,6],[2350,0,0]], charm: [1100,.8] },
  sniff: { ms: 2100, crane: out(0, 7, 1, 600, 700, 700), face: [[0,'track'],[300,'focus'],[1150,'wide'],[1400,'smile'],[1900,'soft']], head: [[500,2,0,3],[680,2,-1.2,4,0,4],[820,2,.4,3],[960,2,-1.2,4,0,4],[1100,2,.4,3],[1400,0,0,-4],[2000,0,0]] },
  knead: { ms: 2400, own: [0,2000], ...plod(150, 7, 230, 7), face: [[0,'soft'],[200,'smile'],[2000,'soft']], crane: out(0, 1, 4, 450, 1100, 600), tail: list(8).map((i): [number, number] => [150+i*230, i % 2 ? 12 : -12]).concat([[2100,0]]) },
  // Rubbed on the crown of its head: that is where the neck comes from.
  nuzzle: { ms: 2100, own: [120,1800], crane: [[0,0,0],[160,-2,-3],[900,2,8],[1450,2,8],[2000,0,0]], face: [[0,'soft'],[170,'smile'],[1750,'soft']], head: [[160,1,1,2],[600,4,0,13],[1050,2,0,5],[1450,4,0,13],[2000,0,0]] },
  cheek: { ms: 2200, own: [0,1900], crane: out(0, 1, 5, 500, 950, 600), face: [[0,'wide'],[240,'smile'],[1900,'soft']], tongue: [[420,.9],[1650,0]], head: [[300,2,0,9],[700,-2,0,-9],[1100,2,0,9],[1500,-1,0,-5],[2000,0,0]], back: rock(200, 4, 7, 210, .95) },
}
const turtlePulses: Moves['pulses'] = {
  yawn: { ms: 2000, own: [0,1700], crane: [[0,0,0],[650,0,6],[1200,0,6],[1850,0,0]], face: [[0,'droopy'],[250,'rest'],[1700,'sleepy']], tongue: [[350,-1],[1350,0]], head: [[300,0,1,0,0,-3],[700,0,-1,-4,0,13],[1200,0,-1,4,0,12],[1600,0,1],[1950,0,0]] },
  typing: { ms: 620, face: [[0,'track']], head: [[160,.5,1.6,2,0,-3],[320,0,0],[480,-.5,1.6,-2,0,-3],[620,0,0]] },
  listening: { ms: 1900, crane: out(0, 2, 5, 550, 750, 550), head: [[150,0,0],[600,2,0,16],[1250,2,0,16],[1800,0,0]], near: [[60,'wide'],[1500,'soft']], far: [[60,'alert'],[1500,'soft']] },
  affection: { ms: 2900, own: [80,2600], crane: [[0,0,0],[180,-1,-3],[900,2,8],[2200,2,8],[2850,0,0]], face: [[0,'soft'],[150,'squint'],[320,'smile'],[2600,'soft']], head: [[500,3,0,11],[1100,-3,0,-11],[1700,3,0,11],[2300,-1,0,-4],[2850,0,0]], tail: [[300,0],[550,13],[850,-12],[1150,13],[1450,-12],[1750,10],[2100,0]], tongue: [[1200,.8],[2400,0]] },
  'context-menu': { ms: 560, face: [[0,'alert']], crane: [[0,0,0],[160,-4,-2],[560,0,0]] },
  // Chin on the ground. Something goes by, slowly. Or not.
  bored: { ms: 6400, own: [0,6400], pose: [[300,'mope']], crane: [[500,0,0],[1900,6,0],[6400,6,0]], face: [[0,'sleepy'],[3300,'rest'],[3900,'sleepy']], eyes: [[1400,0,0],[1900,-2.4,0],[2800,-2.4,0],[4300,2.4,0],[5400,2.4,0],[6000,0,0]], head: [[1500,0,0],[2300,0,0,-5,-6],[3200,0,0,-5,-6],[4500,0,0,5,8],[6400,0,0,4]], tail: [[4000,0],[4300,-10],[4700,0]] },
  stalk: { ms: 900, face: [[0,'focus'],[500,'wide']], pose: [[0,'crouch'],[720,'sit']], crane: [[0,0,0],[420,5,-1],[640,-4,0],[900,0,0]], tail: [[120,0],[260,-12],[420,12],[580,-12],[760,0]] },
  brushed: { ms: 620, near: [[0,'rest'],[320,'soft']], crane: [[0,0,0],[140,-4,-3],[620,0,0]] },
  // Goes over it line by line, and agrees.
  work: { ms: 2300, crane: out(0, 5, -1, 500, 1100, 600), face: [[0,'focus'], ...blinks(1300, 'focus', 160), [2000,'soft']], head: [[450,-2,0,-3,-9,-4],[1100,2,0,3,10,-4],[1400,0,2,0,0,-9],[1600,0,-1,0,0,2],[2200,0,0]] },
}

// ————— While a task goes on —————
function stance(state: Stance, knocks = 0, again = false): Clip {
  // Off it goes, one foot after the other. It is not fast, but it does not stop either: now and then a few more steps.
  if (state === 'running') {
    const steps = again ? 4 : 6, at = again ? 0 : 420
    return { ms: FOREVER, face: [[0,'focus'], ...blinks(at+steps*380-200, 'focus')], crane: [[0,...(again ? [4,3] as const : [0,0] as const)],[at+500,4,3]], ...plod(at, steps, 380) }
  }
  if (state === 'waiting') {
    // The neck comes all the way over to you and stays. Each time it asks again the shell knocks on the ground.
    const t = again ? 0 : 520, asks = list(knocks).map(i => t+420+i*480)
    return { ms: FOREVER, own: [0,FOREVER], oneWay: true, pose: [[0,'ask']], turn: [[0,-18]], face: [[0,'wide'],[t+900,'alert']], eyes: [[t,0,1]], crane: again ? [[0,3,6]] : [[0,0,0],[t+300,3,6]],
      head: [[t,0,0,again ? 13 : 0],[t+380,1,0,13,0,2], ...asks.flatMap((l): Beat[] => [[l+110,1,2,11,0,-6],[l+300,1,-1,13,0,4],[l+420,1,0,13,0,2]])],
      back: [[t,0,0], ...asks.flatMap((l): BackBeat[] => [[l,0,0],[l+90,0,0,0,1,1.1],[l+200,0,0,0,1,.84],[l+330,0,0,0,1,1.03],[l+450,0,0]])], charm: knocks ? [t+620,.9] : undefined }
  }
  if (state === 'failed') {
    // Gone. After a while two sorry eyes, no further out than they have to be.
    const t = again ? 0 : 1500
    return { ms: FOREVER, own: [0,FOREVER], oneWay: true, pose: again ? [[0,'mope']] : [[0,'catch'],[t-300,'mope']], turn: [[0,-26]], crane: again ? [[0,-10,0]] : [...duck(30,420),[t-300,0,0],[t+400,-10,0]], back: again ? undefined : rock(160, 7, 5),
      face: again ? [[0,'sorry']] : [[0,'rest'],[t,'sorry']], worry: [[t,again ? 1 : 0],[t+300,1]], eyes: [[t,0,0],[t+500,0,1.9]], head: [[t,0,0],[t+400,0,0,5,0,-3]] }
  }
  // Done, while motion is reduced: a still smile.
  return { ms: FOREVER, own: [0,FOREVER], oneWay: true, turn: [[0,-28]], face: [[0,'smile']], tongue: [[0,.9]], crane: [[0,2,8]], head: [[0,0,0,8,0,4]] }
}
const recover = (): Clip => ({ ms: 2700, own: [0,2000], oneWay: true, pose: [[0,'mope'],[700,'crouch'],[1000,'sit']], turn: [[0,-26],[1700,null]], worry: [[0,1],[500,1],[1100,0]], face: [[0,'sorry'],[500,'rest'],[1000,'alert'],[1900,'soft']],
  crane: [[0,-10,0],[900,0,0],[1400,1,5],[2400,0,0]], head: [[0,0,0,5,0,-3],[700,0,0],[1400,0,-1,0,0,4],[2200,0,0]], back: [[1000,0,0],...rock(1050, 4, 3)] })

// ————— Pleased. Drawn once when it begins —————
type Idea = 'stomp' | 'proud' | 'peekaboo' | 'sway' | 'top' | 'hop'
const ideas: Record<Idea, (joy: number, slow: number) => Clip> = {
  /** All four feet, the head to the beat. */
  stomp: (joy, slow) => {
    const n = 6+2*Math.round(joy), beat = 210*slow, end = 200+n*beat
    return { ms: end+1000, turn: [[0,-30],[end+450,null]], ...plod(200, n, beat, 8+4*joy), face: [[0,'wide'],[260,'smile'],[end+600,'soft']], tongue: [[340,1],[end+480,0]], crane: [[0,0,0],[120,-2,-3],[520,2,6+3*joy],[end,2,6+3*joy],[end+850,0,0]],
      head: [...list(n).map((i): Beat => [200+(i+.5)*beat, i % 2 ? -1.6 : 1.6, 0, i % 2 ? -9 : 9]),[end+300,0,-1,5,0,5],[end+900,0,0]], tail: [...list(n).map((i): [number, number] => [200+(i+.5)*beat, i % 2 ? 15 : -15]),[end+250,0]], charm: [260,1] }
  },
  /** Taller and taller, eyes shut. Of course it got there. */
  proud: (joy, slow) => {
    const hold = (700+700*joy)*slow
    return { ms: hold+2000, turn: [[0,-40],[hold+1400,null]], pose: [[200,'stand'],[hold+1000,'sit']], crane: [[0,0,0],[160,-3,-4],[900,0,9+4*joy],[900+hold,0,9+4*joy],[hold+1800,0,0]], face: [[0,'soft'],[420,'smile'],[hold+1500,'soft']], head: [[300,0,0],[900,0,-1,-3,0,11],[900+hold,0,-1,4,0,11],[hold+1700,0,0]], back: [[hold+1000,0,0],...sink(hold+1040,.8)], charm: [800,.7] }
  },
  /** In. And out, twice as glad. */
  peekaboo: (joy, slow) => {
    const up = 900*slow
    return { ms: up+1700, turn: [[0,-22],[up+1100,null]], pose: [[50,'catch'],[up-150,'mope'],[up+110,'sit']], crane: [...duck(30,500),...pop(up,3,8+4*joy),[up+850,3,8+4*joy],[up+1550,0,0]], back: [...rock(170, 8, 4, 150),[up,0,0],...sink(up+60,1.1)], face: [[0,'wide'],[110,'rest'],[up-280,'wide'],[up+120,'smile'],[up+1300,'soft']], tongue: [[up+80,1],[up+1150,0]],
      head: [[up,0,0],[up+320,0,-1,-10,0,7],[up+600,0,-1,10,0,7],[up+880,0,-1,-7,0,6],[up+1500,0,0]], tail: [[up,0],[up+150,16],[up+300,-16],[up+450,16],[up+650,0]], charm: [up+100,1.1] }
  },
  /** The shell swings like a boat, and it sings along. */
  sway: (joy, slow) => {
    const n = 4+Math.round(joy*2), beat = 400*slow, end = 200+n*beat
    return { ms: end+1000, turn: [[0,-28],[end+400,null]], face: [[0,'wide'],[280,'smile'],[end+550,'soft']], tongue: [[360,1],[end+350,0]], crane: [[0,0,0],[500,1,5],[end,1,5],[end+800,0,0]],
      back: [[150,0,0],...list(n).map((i): BackBeat => [200+(i+.5)*beat, i % 2 ? -1.5 : 1.5, 0, (i % 2 ? -1 : 1)*(6+3*joy)]),...rock(end+150, 4, 3)], head: [[150,0,0],...list(n).map((i): Beat => [260+(i+.5)*beat, i % 2 ? 2.5 : -2.5, 0, i % 2 ? 13 : -13]),[end+850,0,0]], charm: [300,.9] }
  },
  /** Everything in, and round it goes like a top. Then it has to see where it is. */
  top: (joy, slow) => {
    const n = (joy > .8 ? 3 : 2)*4, step = 108*slow, end = 380+n*step
    return { ms: end+1700, spin: true, pose: [[40,'catch'],[end+150,'mope'],[end+410,'sit']], crane: [...duck(20,500),...pop(end+300,2,6),[end+1150,2,6],[end+1660,0,0]], turn: [...list(n).map((i): [number, number] => [340+i*step,(i+1)*90]),[end,null]], lead: [[300,0],[end,null]],
      face: [[0,'wide'],[100,'rest'],[end+260,'droopy'],[end+850,'smile'],[end+1480,'soft']], back: [[end-40,0,0],...rock(end, 11, 6, 180)], head: [[end+300,0,0],[end+480,2,0,10],[end+680,-2,0,-9],[end+880,1.5,0,7],[end+1080,0,-1,0,0,5],[end+1620,0,0]], tongue: [[end+850,1],[end+1380,0]], charm: [end,1.3] }
  },
  /** Off the ground! All of it! A little. */
  hop: (joy, slow) => {
    const times = joy > .75 ? 3 : 2, air = 230*slow, beat = air+190, end = 260+times*beat
    return { ms: end+1300, turn: [[0,-34],[end+600,null]], hop: list(times).map(i => [260+i*beat,air,(6+4*joy)*(1-i*.12)]), face: [[0,'focus'],[240,'wide'],[460,'smile'],[end+900,'soft']], tongue: [[420,1],[end+700,0]], crane: [[0,0,0],[220,-4,-5],[420,1,6],[end,1,6],[end+1000,0,0]],
      back: [[60,0,0],[220,0,0,0,1,.84],...list(times).flatMap((i): BackBeat[] => [[260+i*beat+air*.5,0,0,0,1,1.06],[260+i*beat+air+50,0,0,i % 2 ? -5 : 5,1,.84],[260+(i+1)*beat-20,0,0,0,1,.95]]),...rock(end+40, 6, 4)], head: [...list(times).map((i): Beat => [260+i*beat+air*.5,0,-2,i % 2 ? -7 : 7,0,8]),[end+150,0,1],[end+500,0,-1,5,0,5],[end+1200,0,0]], charm: [300,1.2] }
  },
}
const party = partyOf(ideas, { any: Object.keys(ideas) as Idea[], small: ['stomp', 'proud', 'peekaboo', 'sway'], big: ['top', 'hop', 'stomp'] }, { oneWay: true })

export const turtleMoves: Moves = {
  reactions: turtleReactions, greetings: turtleGreetings, pulses: turtlePulses, stance, recover, party, fidget,
  // A slow look round, and the door is shut.
  bed: () => ({ ms: 2600, crane: [[0,0,0],[220,3,-9],[620,0,-5],[1300,0,0]], face: [[0,'sleepy'],[700,'rest'],[1150,'sleepy'],[1800,'rest']], head: [[200,0,0],[700,0,0,4,6],[1300,0,0,-2,-4],[1900,0,0]] }),
  // While it works, a few more steps every now and then. A question is repeated ever more rarely, like the cat's.
  patience: (state, knocks) => state === 'running' ? between(8000, 13_000) : patience(state, knocks),
}
