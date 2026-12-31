// What a lizard does, from Loopyla's Little Lizard (kirozeng/cindy-pet#1) on. A cat looks first, a dog is already on its
// way. A lizard holds quite still, then moves all at once: a wave runs through it from the head, and the tail comes last.
// It never lifts a paw to pat, wave or wash. Rows are [ms, ...values] as in clips.ts.
// pupil: −1 shrinks it to a pinprick, 1 opens it all the way; its mood already does the rest.
// curl: −16 unrolls the tail completely, positive rolls it tighter. flick: how far the tongue is out, its angle.
import { greetings, pulses, reactions, type BackBeat, type Beat, type Clip, type Moves } from './clips.ts'
import { list } from './dogClips.ts'
import type { Profile } from '../profile.ts'
import { PONDER_MS } from '../scenes.ts'
import { between } from './math.ts'
import { partyOf } from './party.ts'
import { patience, type Stance } from './stances.ts'

type Flick = NonNullable<Clip['flick']>
type Stray = NonNullable<Clip['stray']>
const FOREVER = Infinity
const flicks = (at: number, angle = 10, times = 2, gap = 230): Flick => [[at, 0, angle],
  ...list(times).flatMap((i): Flick => [[at+i*gap+80, 1, angle + (i % 2 ? -22 : 0)], [at+i*gap+135, .86, angle + (i % 2 ? 6 : 22)], [at+i*gap+205, 0, angle]])]
/** Down, up past its height, and settled: every landing and every little shock ends like this. */
const pop = (at: number, power = 1): BackBeat[] => [[at,0,0], [at+90,0,0,0,1+.08*power,1-.13*power], [at+250,0,0,0,1-.055*power,1+.1*power], [at+410,0,0,0,1+.025*power,1-.03*power], [at+580,0,0]]
/** Up on its arms and down again, head bobbing: how a lizard says hello. Each one a little smaller. */
const pushUps = (times: number, beat = 330, power = 1, from = 0): Partial<Clip> => ({
  back: [[from,0,0], ...list(times).flatMap((i): BackBeat[] => { const p = power*(1-i*.14); return [[from+i*beat+beat*.45,0,0,0,1-.06*p,1+.2*p], [from+i*beat+beat*.95,0,0,0,1+.06*p,1-.13*p]] }), [from+times*beat+150,0,0,0,.98,1.03], [from+times*beat+330,0,0]],
  head: [[from,0,0], ...list(times).flatMap((i): Beat[] => { const p = power*(1-i*.14); return [[from+i*beat+beat*.55,0,-4.4*p,0,0,9*p], [from+i*beat+beat*1.05,0,3.2*p,0,0,-7*p]] }), [from+times*beat+230,0,-1,0,0,3], [from+times*beat+430,0,0]],
})
/** The tongue comes round and wipes one eye. */
const wipeEye = (at = 420): Clip => ({ ms: at+1650, own: [0,at+1300], face: [[0,'soft'],[at+90,'squint'],[at+780,'wide'],[at+1250,'soft']], near: [[at-60,'rest'],[at+760,'wide'],[at+1150,'soft']],
  flick: [[at-120,0,24],[at+60,.8,70],[at+210,1.34,128],[at+330,1.42,150],[at+450,1.3,126],[at+570,1.42,152],[at+700,.7,90],[at+800,0,40]],
  head: [[at-240,0,0],[at-60,-1,1,-3],[at+220,2,0,11,0,5],[at+650,2,0,12,0,6],[at+860,-1,0,-5,0,2],[at+1050,0,0,2],[at+1350,0,0]],
  back: [[at-60,0,0],[at+220,1.4,0],[at+650,1.4,0],[at+860,-.8,0],[at+1200,0,0]], curl: [[at+650,0],[at+860,5],[at+1080,-3],[at+1350,0]] })
/** The tail lets go and springs back into its roll. */
const tailSpring = (at: number, far = -15): Partial<Clip> => ({
  curl: [[at,0],[at+130,4],[at+430,far],[at+640,far*.9],[at+1050,6],[at+1290,-2.5],[at+1520,0]],
  tail: [[at+130,0],[at+430,16],[at+680,12],[at+1050,-5],[at+1500,0]],
})
/** A shot of the long tongue, straight ahead, that hits and is back before you know. */
const shoot = (at: number): Flick => [[at,0,12,.85],[at+80,3.4,12,.85],[at+190,3.298,12,.85],[at+330,0,12,.85]]
/** Both eyes back together. */
const straight = (at: number): Stray[number] => [at,0,0,0,0]

// ————— Now and then, while nothing else goes on —————
const breathe: Clip = { ms: 3400, back: [[0,0,0],[1300,0,0,0,1.04,1.05],[1700,0,0,0,1.04,1.05],[3300,0,0]], head: [[0,0,0],[1350,0,-1.2],[3300,0,0]], curl: [[0,0],[1500,2.4],[3400,0]] }
/** Each eye looks somewhere else, one after the other, and then both at you: oh. */
const wander: Clip = { ms: 3500, pupil: [[200,0],[600,-.35],[2700,-.35],[2850,.4],[3400,0]], head: [[0,0,0],[900,0,0,5],[1900,0,0,-4],[2700,0,0,0],[2860,0,-1.6,0,0,4],[3400,0,0]],
  stray: [[0,0,0,0,0],[240,-3.6,2.6,0,0],[620,-3.6,2.6,0,0],[820,-3.6,2.6,3.4,-2.6],[1500,-3.4,2.4,3.4,-2.6],[1760,3,-2.8,-1.6,3.2],[2600,3,-2.8,-1.6,3.2],straight(2780)],
  face: [[0,'soft'],[2700,'rest'],[2800,'wide'],[3250,'soft']], curl: [[2780,0],[2960,5],[3300,0]] }
const unroll: Clip = { ms: 3000, own: [0,2600], curl: [[0,0],[900,-13],[1450,-13],[2150,6],[2450,-2],[3000,0]], tail: [[0,0],[900,9],[1500,9],[2300,-4],[2900,0]], face: [[0,'wide'],[1500,'soft'],[2100,'smile'],[2900,'open']],
  head: [[200,0,0],[700,2,0,8,16],[1700,2,0,9,16],[2150,0,-1,-2,4],[2800,0,0]] }
const taste: Clip = { ms: 1900, face: [[0,'wide'],[1000,'rest'],[1200,'smile'],[1700,'soft']], flick: flicks(200, 14, 3), head: [[0,0,0],[180,1,-2,5,0,5],[900,1,-2,5,0,5],[1080,0,1,0,0,-3],[1300,0,-.6],[1800,0,0]], back: [[0,0,0],[200,1.2,0],[900,1.2,0],[1300,0,0]] }
/** What is that? The head goes right over to one side, and over to the other. */
const wonder: Clip = { ms: 2900, pupil: [[150,0],[400,.35],[2300,.35],[2800,0]], own: [0,2500], face: [[0,'alert'],[380,'wide'],[2300,'soft']], head: [[150,0,1,-4],[380,1.5,-1,25,6,2],[560,1.5,-1,21,6,2],[1250,1.5,-1,21,6,2],[1520,-1.5,-1,-24,-6,2],[1700,-1.5,-1,-20,-6,2],[2300,-1.5,-1,-20,-6,2],[2800,0,0]],
  back: [[200,0,0],[420,1,0],[1300,1,0],[1560,-1,0],[2300,-1,0],[2800,0,0]], curl: [[400,0],[640,5],[1300,0],[1760,5],[2500,0]] }
/** A chameleon rocks like a leaf in the wind, and stops short. */
const rock: Clip = { ms: 3400, back: [[0,0,0], ...list(4).flatMap((i): BackBeat[] => [[300+i*650,2.8,0,-3],[625+i*650,-2.8,0,3]]), [2900,1,0,-1],[3250,0,0]],
  head: [[0,0,0], ...list(4).flatMap((i): Beat[] => [[360+i*650,2.2,0,-5],[685+i*650,-2.2,0,5]]), [2960,.6,0,-1],[3300,0,0]], face: [[0,'soft'],[600,'sleepy'],[2700,'wide'],[3200,'soft']],
  curl: list(9).map((i): [number, number] => [i*330, i % 2 ? 3 : -2]).concat([[3200,0]]) }
/** Before a pounce a gecko freezes, and only the end of its tail cannot. */
const wag: Clip = { ms: 2500, pupil: [[100,0],[500,-.5],[1300,-.5],[1750,.6],[2400,0]], own: [0,2100], face: [[0,'focus'],[1900,'smile'],[2300,'soft']], pose: [[150,'peer'],[1850,'sit']], tail: [[300,0], ...list(8).map((i): [number, number] => [420+i*150, (i % 2 ? -1 : 1)*(6+i*1.2)]), [1800,0]],
  wag: { at: 900, ms: 800, power: 2.4, hz: 3.6 }, head: [[150,0,0],[400,0,1,0,0,-3],[1750,0,1,0,0,-3],[2000,0,-1.5,3,0,4],[2400,0,0]], back: [[1850,0,0],...pop(1880,.6)] }
/** A bearded dragon lies with its head up and its mouth wide open, warming itself. */
const gape: Clip = { ms: 3200, own: [0,2800], face: [[0,'soft'],[420,'rest'],[2350,'smile'],[2900,'soft']], tongue: [[380,-1],[2250,0]],
  head: [[0,0,0],[260,0,1.5,0,0,-3],[600,0,-1.5,-3,0,13],[2200,0,-1.5,3,0,13],[2450,0,1,0,0,-2],[3000,0,0]], back: [[260,0,0,0,1.04,.95],[600,0,0,0,1.02,1.06],[2200,0,0,0,1.02,1.06],[2500,0,0,0,1.03,.96],[3000,0,0]], curl: [[500,0],[1200,-4],[2400,3],[3000,0]] }
const bob: Clip = { ms: 1750, ...pushUps(3, 330, 1.25), face: [[0,'alert'],[1000,'smile'],[1550,'soft']], puff: [[0,0],[250,.5],[1000,.5],[1300,0]] }
/** It makes itself as big as it can, and looks round to see whether anyone noticed. */
const beard: Clip = { ms: 3000, own: [0,2600], puff: [[0,0],[380,1],[1500,1],[1900,0]], face: [[0,'alert'],[1650,'wide'],[2400,'soft']], head: [[0,0,0],[200,0,2,0,0,-4],[430,0,-2.5,0,0,10],[1500,0,-2.5,0,0,10],[1750,0,0,-3,-26],[2150,0,0,3,24],[2700,0,0]],
  back: [[180,0,0,0,.98,.94],[430,0,0,0,1.07,1.09],[1500,0,0,0,1.07,1.09],[1800,0,0,0,1,.98],[2100,0,0]] }
/** A chameleon goes still, both eyes ahead, shoots its tongue out at something only it saw, and chews. */
const fly: Clip = { ms: 2500, pupil: [[0,0],[300,-.7],[620,-.7],[760,.5],[1300,.3],[2400,0]], own: [0,2200], face: [[0,'focus'],[640,'wide'],[1000,'smile'],[2200,'soft']], stray: [[0,2.6,-2,-3,2.4],[220,2.6,-2,-3,2.4],[330,-1.4,0,1.4,0],[1000,-1.4,0,1.4,0],straight(1200)],
  head: [[0,0,0],[300,0,0,0,-55,-3],[620,-2,.6,0,-55,-5],[700,2,0,0,-55,1],[980,-1,0,0,-55,2],[1200,0,1.6,0,-30,-3],[1340,0,-.6,0,-24,1],[1480,0,1.6,0,-18,-3],[1620,0,-.6,0,-10,1],[1760,0,1.4,0,0,-3],[2000,0,-1,4,0,4],[2450,0,0]],
  back: [[300,0,0],[620,1.8,0,0,1.04,.95],[720,-2,0,0,.98,1.02],[1000,0,0]], flick: shoot(660), curl: [[620,0],[740,-9],[1050,6],[1350,0]] }
/** Flat out in the sun: the body spreads and sinks, eyes shut, and a sigh goes through it. */
const bask: Clip = { ms: 5000, own: [0,4400], pose: [[0,'crouch'],[260,'mope'],[4200,'sit']], face: [[200,'sleepy'],[800,'smile'],[3900,'sleepy'],[4350,'soft']],
  back: [[300,0,0],[800,0,0,0,1.1,.84],[1700,0,0,0,1.12,.9],[2300,0,0,0,1.13,.82],[3900,0,0,0,1.1,.85],[4300,0,0,0,.98,1.04],[4700,0,0]], curl: [[300,0],[1000,-7],[2600,-3],[4000,-6],[4600,2],[5000,0]], head: [[900,0,0],[1800,1,-.5,4,0,3],[3200,1,.5,6],[4300,0,0]] }
/** Still. Then a dash to one side, body snaking, and still again. What was that? */
const scoot: Clip = { ms: 2300, pupil: [[250,0],[420,-.8],[1300,-.8],[1600,.2],[2200,0]], own: [0,1900], back: [[0,0,0],[300,0,0],[400,-1.4,0,0,1.05,.93],[540,7,0,0,.97,1.03],[620,6,0,0,1.05,.94],[760,6,0],[1500,6,0],[1650,-1,0],[1780,0,0]], swish: { at: 360, ms: 420, power: 5, hz: 5 }, turn: [[380,26],[1480,null]],
  tail: [[380,0],[500,-14],[720,9],[900,0]], head: [[300,0,0],[400,-1,1],[540,3,0,0,0,-2],[700,2,0],[960,2,-1,14,8,3],[1400,2,-1,12,8,3],[1700,0,0]], face: [[0,'focus'],[640,'wide'],[1500,'soft']], flick: flicks(1720, 10, 1) }
type Kind = Profile['lizardHead']
/** The things it does by itself, by name, so that the development page can ask for one. */
export const idles: Record<string, Clip> = { breathe, wander, unroll, taste, wonder, rock, wag, gape, bob, beard, fly, bask, scoot, eye: wipeEye(260) }
const own: Record<Kind, () => Clip> = {
  chameleon: () => Math.random() < .45 ? rock : fly,
  gecko: () => Math.random() < .5 ? wag : wipeEye(260),
  dragon: () => { const roll = Math.random(); return roll < .38 ? gape : roll < .7 ? bob : beard },
}
const fidgetOf = (kind: Kind) => () => {
  const roll = Math.random()
  return roll < .14 ? breathe : roll < .27 ? wander : roll < .36 ? unroll : roll < .45 ? taste : roll < .55 ? wonder : roll < .64 ? bask : roll < .72 ? scoot : own[kind]()
}

// ————— What it answers with —————
const lizardReactions = (kind: Kind): Moves['reactions'] => ({
  ...reactions,
  // Up on its front legs to whatever is above it, one eye on that and one on you.
  stand: () => ({ ms: 2150, pupil: [[150,0],[380,.35],[1500,.35],[1900,0]], oneWay: true, pose: [[0,'crouch'],[150,'stand'],[1600,'crouch'],[1760,'sit']], turn: [[90,-30],[1600,null]], face: [[0,'alert'],[260,'wide'],[1500,'soft']], stray: [[600,0,0,0,0],[720,0,0,3,2],[1200,0,0,3,2],straight(1350)],
    head: [[120,0,3],[360,0,-3,0,0,10],[560,0,-1,5,0,8],[1450,0,-1,-5,0,8],[1700,0,2],[2100,0,0]], back: [[110,0,0,0,1.07,.89],[340,0,0,0,.95,1.07],[560,0,0],[1600,0,0],...pop(1660,.7).slice(1)], curl: [[200,0],[450,-8],[900,3],[1700,5],[2100,0]] }),
  nod: () => ({ ms: 1800, own: [0,1100], face: [[0,'sleepy'],[420,'droopy'],[660,'rest'],[1010,'wide'],[1500,'soft']], head: [[320,0,2,2,0,-4],[640,0,5,4,0,-11],[900,0,8,6,0,-16],[1060,0,-4,-3,0,10],[1230,0,1],[1750,0,0]],
    back: [[500,0,0],[890,0,0,0,1.05,.92],[1070,0,0,0,.95,1.08],[1320,0,0]], curl: [[600,0],[950,-7],[1090,7],[1300,-2],[1600,0]] }),
  lick: () => wipeEye(),
  groom: () => wipeEye(300),
  /** Turns its hips into the ground until it fits. */
  nest: () => ({ ms: 2100, own: [0,2000], pose: [[0,'crouch'],[1500,'sit']], wag: { at: 200, ms: 1150, power: 3, hz: 2.4 }, curl: [[0,0],[420,-7],[1250,8],[2000,0]], face: [[0,'focus'],[900,'sleepy'],[1400,'smile'],[1800,'sleepy']],
    head: [[200,0,3,0,0,-6],[600,0,3,8,0,-6],[1000,0,3,-8,0,-6],[1450,0,0,0,0,3],[2000,0,0]], back: [[200,0,0,0,1.03,.95],[1300,0,0,0,1.06,.9],...pop(1420,.5).slice(2)] }),
  curious: () => ({ ms: 1900, pupil: [[150,-.3],[420,.4],[1300,.4],[1700,0]], head: [[130,-1,1,-4],[400,4,-1,25,4,3],[560,4,-1,21,4,3],[1250,4,-1,21,4,3],[1480,0,0,-3],[1850,0,0]], back: [[130,-1,0],[420,2.4,0],[1250,2.4,0],[1600,0,0]], face: [[0,'track'],[230,'wide'],[1400,'soft']], flick: flicks(680, 14, 2), curl: [[250,0],[520,6],[1300,4],[1800,0]] }),
  /** Where did you go? One eye left, one eye right. */
  search: () => ({ ms: 1700, face: [[0,'alert'],[1150,'soft']], stray: [[60,0,0,0,0],[190,-3.6,1.6,3.6,1.6],[620,-3.6,1.6,3.6,1.6],[740,-3,-2.4,3,-2.4],[1050,-3,-2.4,3,-2.4],straight(1200)], head: [[120,0,0],[330,0,-3,0,0,6],[1050,0,-3,0,0,6],[1250,0,1,-4],[1650,0,0]], flick: flicks(1180, 16, 2), back: [[120,0,0],[340,0,0,0,.97,1.06],[1050,0,0,0,.97,1.06],[1400,0,0]] }),
  tail: () => ({ ms: 1800, own: [0,1400], ...tailSpring(60), back: pop(20,.8), face: [[0,'wide'],[800,'smile'],[1500,'soft']], head: [[70,0,-3],[240,2,-1,9,40,-2],[900,2,0,8,40,-3],[1300,0,-1,-3],[1700,0,0]] }),
  // At whatever moved: a chameleon shoots its tongue, the others lunge and flick it. mascot.ts cuts it short at the catch.
  spring: () => ({ ms: 440, pupil: [[0,-.4],[90,-.4],[220,.6],[440,.6]], turn: [[0,22]], pose: [[0,'crouch']], face: [[0,'focus'],[200,'wide']], head: kind === 'chameleon' ? [[60,-3,1],[140,4,-1,3,0,2],[440,1,0]] : [[90,-2,2],[230,5,-1,5,0,2],[440,5,0,5]],
    back: kind === 'chameleon' ? [[60,-1.6,0,0,1.06,.92],[150,1.8,0,0,.98,1.02],[440,0,0]] : [[100,-3,0,0,1.08,.87],[250,8,0,0,.95,1.06],[440,8,0,0,1.02,.98]], ...kind === 'chameleon' ? {} : { swish: { at: 100, ms: 330, power: 4, hz: 5 } },
    flick: kind === 'chameleon' ? shoot(80) : [[190,0,18],[270,1.35,18],[350,1.2,14],[430,0,10]] }),
  // Got it! Chews, and looks very pleased.
  caught: () => ({ ms: 1900, pupil: [[0,.6],[300,.6],[1500,.3],[1850,0]], own: [0,1500], face: [[0,'wide'],[150,'smile'],[1500,'soft']], back: [[0,kind === 'chameleon' ? 0 : 8,0],[260,2,0,0,1.05,.92],[460,0,0,0,.97,1.05],[700,0,0]], head: [[0,3,0],...list(4).flatMap((i): Beat[] => [[180+i*190,0,2.4,i % 2 ? -3 : 3,0,-4],[275+i*190,0,-1,0,0,2]]),[1060,0,-3,7,0,9],[1450,0,-2,6,0,7],[1850,0,0]],
    flick: flicks(1080, 30, 1), curl: [[150,0],[420,8],[900,8],[1250,-3],[1600,0]] }),
  // Missed. Stares at the spot, and then pretends it was a stretch.
  miss: () => ({ ms: 1900, pupil: [[0,.6],[260,-.9],[900,-.9],[1300,0]], turn: [[0,22],[900,null]], face: [[0,'wide'],[420,'rest'],[540,'wide'],[640,'rest'],[760,'alert'],[1150,'soft']], back: [[0,8,0],[260,7,0,0,1.06,.92],[800,7,0],[1100,-1,0],[1300,0,0]], head: [[0,4,0],[260,3,3,0,0,-7],[760,3,3,4,0,-7],[1100,-2,-2,-7,-14,5],[1500,-1,-1,-5,-10,3],[1850,0,0]], curl: [[200,0],[500,-9],[1200,4],[1700,0]], flick: flicks(1300, 8, 1) }),
  brake: () => ({ ms: 1000, head: [[0,3,3],[170,-4,-1,-5,0,6],[380,-1,2],[900,0,0]], face: [[0,'open'],[120,'rest'],[330,'wide'],[700,'soft']], back: [[0,3,0],[90,2,0,0,1.09,.86],[280,-3,0,0,.96,1.05],[520,0,0,0,1.02,.98],[800,0,0]], tail: [[60,0],[210,-14],[430,8],[700,0]], curl: [[60,0],[220,-6],[520,5],[850,0]] }),
  pause: () => ({ ms: 1300, face: [[0,'track'],[270,'sleepy'],[520,'wide'],[1000,'soft']], head: [[320,1,-1,15],[800,1,-1,14],[1000,0,.6,-2],[1300,0,0]], flick: flicks(560, 8, 1), stray: [[500,0,0,0,0],[620,0,0,2.4,-2],[900,0,0,2.4,-2],straight(1040)] }),
  keys: () => ({ ms: 1230, face: [[150,'track'],[430,'wide'],[900,'focus']], head: [[200,0,3,4,0,-3],[380,0,-1],[560,0,3,-4,0,-3],[740,0,-1],[920,0,2.4,3,0,-2],[1230,0,0]], curl: [[150,0],[400,4],[700,-3],[1100,0]] }),
  begin: (nap, low) => ({ ...reactions.begin(nap, low), back: pop(60,.8), curl: [[0,0],[260,-8],[640,6],[900,-2],[1200,0]], flick: flicks(760, 8, 1) }),
  noted: () => ({ ms: 1100, pupil: [[100,0],[300,.4],[800,.4],[1050,0]], oneWay: true, turn: [[40,-30],[760,null]], ...pushUps(1, 330, 1.1, 120), face: [[0,'track'],[200,'smile'],[850,'soft']] }),
  wait: () => ({ ms: 1580, stray: [[200,0,0,0,0],[330,0,3.2,2.6,-1.6],[1000,0,3.2,2.6,-1.6],straight(1160)], face: [[0,'alert'],[1200,'soft']], head: [[250,0,0],[480,1,1,8,0,-5],[1050,1,1,8,0,-5],[1500,0,0]], tail: [[500,0],[640,-8],[780,8],[920,-8],[1100,0]] }),
  // Poked too often: it puffs itself up, a dragon with all its spikes. Then the air goes out again.
  flinch: () => ({ ms: 1900, pupil: [[60,0],[180,-.5],[1100,-.5],[1350,.2],[1800,0]], own: [0,1500], face: [[0,'rest'],[180,'focus'],[1150,'droopy'],[1550,'soft']], head: [[90,-3,3,-5],[330,-2,-2,-4,0,7],[1100,-2,-2,-4,0,7],[1350,0,2,0,0,-4],[1850,0,0]], worry: [[1050,0],[1250,.6],[1500,.6],[1800,0]],
    puff: [[120,0],[320,1],[1100,1],[1350,0]], back: [[110,-3,0,0,1.02,.9],[340,-2,0,0,1.11,1.12],[720,-2,0,0,1.09,1.09],[1100,-2,0,0,1.11,1.12],[1330,0,0,0,1.04,.9],[1650,0,0]], tail: [[150,0],[340,-12],[1100,-10],[1500,0]], curl: [[150,0],[340,8],[1100,8],[1500,0]] }),
  // Startled it darts aside in one go, snaking, and freezes there. Only the eyes move.
  startle: () => ({ ms: 1700, pupil: [[0,0],[60,-1],[850,-1],[1150,.2],[1600,0]], own: [0,1350], face: [[0,'wide'],[1200,'soft']], back: [[30,0,0,0,1.06,.9],[150,-9,0,0,.95,1.04],[240,-8,0,0,1.06,.92],[400,-8,0],[1200,-8,0],[1360,1,0],[1500,0,0]], swish: { at: 40, ms: 300, power: 5.5, hz: 6 }, turn: [[30,-25],[1150,null]],
    head: [[30,0,1],[140,-3,-2,0,0,4],[400,-3,0],[1200,-3,0],[1450,0,0]], stray: [[480,0,0,0,0],[570,3.4,0,3.4,0],[780,3.4,0,3.4,0],[870,-3.4,0,-3.4,0],[1060,-3.4,0,-3.4,0],straight(1150)], tail: [[30,0],[150,-16],[320,8],[480,0]], curl: [[40,0],[150,8],[1100,7],[1500,0]], puff: [[60,0],[200,.8],[900,.8],[1200,0]] }),
  // The head follows whatever goes by, a moment too late, in little jerks.
  pass: () => ({ ms: 1100, face: [[60,'track'],[300,'wide'],[800,'soft']], head: [[130,0,0],[220,3,-1,4,12],[380,3,-1,4,12],[460,5,-1,6,26],[760,5,-1,6,26],[1050,0,0]], curl: [[400,0],[600,5],[1000,0]] }),
  hesitate: () => ({ ms: 1300, stray: [[150,0,0,0,0],[260,3,0,-3,0],[700,3,0,-3,0],straight(820)], face: [[0,'alert'],[820,'wide'],[1100,'soft']], head: [[300,1,1,8],[700,1,1,8],[860,-1,-1,-5],[1300,0,0]], back: [[200,0,0],[420,-1.6,0,0,1.03,.96],[1100,0,0]] }),
  farewell: () => ({ ms: 1500, face: [[95,'track'],[700,'soft']], eyes: [[105,2.6,-.25],[840,2.2,0],[1270,0,0]], head: [[200,5,-1,5,16],[760,5,-2,8,18,3],[1100,1,0,-3],[1450,0,0]], curl: [[465,0],[690,-9],[1000,6],[1400,0]] }),
  return: () => ({ ms: 1600, pupil: [[100,0],[300,.5],[1200,.5],[1500,0]], own: [0,1200], ...pushUps(2, 300, 1.2, 160), face: [[0,'alert'],[150,'wide'],[500,'smile'],[1300,'soft']], curl: [[100,0],[330,-12],[760,7],[1100,-2],[1450,0]] }),
  // Leans in slowly and shuts its eyes.
  lean: () => ({ ms: 910, face: [[60,'soft'],[260,'squint']], head: [[240,5,-1,12,0,5],[710,5.5,-1,14,0,5],[910,0,0]], back: [[260,2.6,0],[720,3,0],[910,0,0]], curl: [[200,0],[600,5],[900,0]] }),
  // Why did it stop? Pushes its snout after the hand.
  peek: () => ({ ms: 1450, pupil: [[260,0],[480,.4],[1100,.4],[1400,0]], far: [[0,'rest'],[480,'wide'],[1200,'soft']], near: [[0,'squint'],[190,'wide'],[1200,'soft']], head: [[0,5,-1,12,0,5],[260,1,0,0,0,3],[470,3,-5,5,0,13],[640,2,-1,3,0,4],[850,3,-5,6,0,13],[1100,0,0,2],[1450,0,0]], curl: [[400,0],[600,5],[850,-3],[1200,0]] }),
  trust: () => ({ ms: 2000, own: [0,1750], face: [[0,'squint'],[140,'smile'],[1700,'soft']], head: [[0,3,-1,8],[330,5,-3,15,0,9],[720,2,1,5,0,2],[1100,5,-3,16,0,10],[1500,2,0,5,0,3],[1950,0,0]], back: [[330,2.4,0,0,.97,1.06],[720,0,0,0,1.03,.96],[1100,2.4,0,0,.97,1.06],[1700,0,0]], curl: [[200,0],[600,-9],[1300,7],[1900,0]], tongue: [[1150,1],[1700,0]] }),
  // Pushes its cheek into the hand.
  cheek: () => ({ ms: 1700, own: [120,1450], head: [[120,-2,0,-5],[360,6,-1,17,0,5],[650,4,0,12,0,3],[950,6,-1,18,0,6],[1350,3,0,6],[1700,0,0]], back: [[330,2.6,0],[650,1.6,0],[950,2.8,0],[1550,0,0]], face: [[0,'soft'],[200,'smile'],[1450,'soft']], curl: [[250,0],[650,7],[1000,-3],[1500,0]] }),
  // A scratch on the back: it sinks, the hips sway along, and up comes the tail.
  back: () => ({ ms: 2100, own: [100,1800], swish: { at: 300, ms: 1300, power: 2.4, hz: 1.9 }, back: [[160,0,0,0,1.05,.92],[500,0,0,0,1.08,.86],[1000,0,0,0,1.06,.9],[1400,0,0,0,1.08,.86],[1750,0,0,0,.98,1.04],[2050,0,0]], face: [[0,'alert'],[180,'squint'],[450,'smile'],[1750,'soft']],
    raise: [[250,0],[650,.7],[1500,.7],[1900,0]], tail: [[300,0],[700,9],[1100,-6],[1500,8],[1950,0]], head: [[200,0,0],[600,0,-1,7,0,8],[1100,0,-1,-7,0,8],[1600,0,-1,4,0,5],[2050,0,0]] }),
  // Woken up: up on its front legs, a gape as wide as it goes, a smack of the lips, down again.
  extend: () => ({ ms: 2700, own: [0,2300], pose: [[0,'crouch'],[160,'bow'],[720,'stand'],[2000,'sit']], tongue: [[820,-1],[1620,0]], face: [[0,'sleepy'],[200,'rest'],[780,'squint'],[950,'rest'],[1650,'squint'],[1850,'wide'],[2300,'soft']],
    head: [[160,0,1,0,0,-3],[600,0,1,0,0,2],[950,0,-2,-5,0,15],[1550,0,-2,5,0,15],[1750,0,2,0,0,-4],[1900,0,-1],[2100,0,1],[2600,0,0]], back: [[160,0,0],[600,0,0,0,1.05,.9],[950,0,0,0,.95,1.08],[1550,0,0,0,.95,1.08],...pop(1960,.7)], curl: [[200,0],[900,-14],[1600,-12],[2050,7],[2300,-2],[2600,0]], flick: flicks(1950, 14, 1) }),
  // Woken lightly: one eye, a taste of the air, there you are.
  rouse: () => ({ ms: 1500, own: [0,1000], pose: [[0,'sleep'],[330,'sit']], near: [[0,'rest'],[90,'wide'],[1200,'soft']], far: [[0,'rest'],[420,'wide'],[1200,'soft']], head: [[0,0,0],[300,0,1,4],[520,0,-3,0,0,8],[760,0,.6],[1300,0,0]], back: [[330,0,0],...pop(330,.8).slice(1)], flick: flicks(860, 10, 2), curl: [[330,0],[600,-6],[1000,3],[1400,0]] }),
  // Woken from deep sleep: one eye, the other, up, and a shiver from the head to the tip of the tail.
  shake: () => ({ ms: 2400, own: [0,2000], pose: [[0,'sleep'],[700,'crouch'],[960,'sit']], near: [[0,'rest'],[250,'sleepy'],[520,'rest'],[900,'wide'],[2000,'soft']], far: [[0,'rest'],[1000,'rest'],[1080,'wide'],[2000,'soft']], shake: { at: 1100, ms: 420, power: 6, hz: 7 }, swish: { at: 1180, ms: 560, power: 4, hz: 4.4 },
    head: [[300,0,1,3,0,2],[900,0,-2,0,0,6],[1100,0,1],[1650,0,-2,0,0,5],[2200,0,0]], back: [[700,0,0],[860,0,0,0,1.05,.92],[1050,0,0,0,.96,1.06],[1300,0,0]], tail: [[1300,0],[1450,-14],[1600,12],[1750,-8],[1950,0]], flick: flicks(1800, 10, 2) }),
  dream: () => ({ ms: 2100, near: [[0,'rest'],[1100,'smile'],[1800,'rest']], head: [[250,0,0],[420,0,-1.6,3],[640,0,.6],[860,0,-1.6,-3],[1200,0,0]], flick: flicks(520, 20, 1), curl: [[300,0],[520,-7],[760,5],[1000,-5],[1350,0]], tail: [[420,0],[620,-10],[800,8],[1000,-8],[1300,0]], back: [[1100,0,0],[1500,0,0,0,1.04,1.06],[2000,0,0]] }),
  // A long press: it does not roll over, it flattens out as if in the sun. mascot.ts moves on to the next part
  // only while one is still playing, so each lasts as long as the cat's.
  belly: () => ({ ms: 4200, own: [0,4000], pose: [[0,'crouch'],[200,'mope']], face: [[0,'wide'],[300,'squint'],[700,'smile']],
    back: [[90,0,0,0,.98,1.05],[330,0,0,0,1.15,.76],[560,0,0,0,1.07,.9],[900,0,0,0,1.1,.85],[2000,0,0,0,1.13,.9],[2900,0,0,0,1.1,.84],[4200,0,0,0,1.1,.85]], head: [[300,0,1],[800,1,0,5,0,3],[2000,-1,0,-5,0,3],[3200,1,0,4,0,2],[4200,0,0]], tail: [[400,0],[1400,9],[2400,2],[3400,0]], curl: [[200,0],[700,-9],[2400,-3],[4200,-6]] }),
  // Wriggles into it, hips first.
  hug: () => ({ ms: 2400, own: [0,2300], pose: [[0,'mope']], face: [[0,'smile']], swish: { at: 150, ms: 1300, power: 3, hz: 2.1 }, back: [[0,0,0,0,1.1,.85],[500,1.4,0,0,1.12,.88],[1000,-1.4,0,0,1.12,.84],[1600,0,0,0,1.1,.88],[2400,0,0,0,1.1,.85]], curl: [[0,-6],[900,3],[1800,-6]], head: [[0,0,0],[400,1.5,0,7,0,3],[900,-1.5,0,-7,0,3],[1500,0,-.6,0,0,2],[2300,0,0]] }),
  laze: () => ({ ms: 5400, own: [0,5300], pose: [[0,'mope']], near: [[1900,'wide'],[2900,'smile']], face: [[0,'smile'],[1800,'rest'],[2900,'smile']], back: [[0,0,0,0,1.1,.85],[1300,0,0,0,1.12,.91],[2300,0,0,0,1.1,.84],[3600,0,0,0,1.12,.91],[5400,0,0,0,1.1,.85]], curl: [[0,-6],[1500,2],[2800,-8],[5400,-6]],
    head: [[0,0,0],[1200,2,0,6,0,4],[2800,2,0,6,0,4],[3700,-1,0,-4],[5000,0,0]], tail: [[0,0],[1600,11],[3000,3],[4400,0]], tongue: [[3300,1],[4700,0]] }),
  upright: () => ({ ms: 1500, own: [0,1000], pose: [[0,'crouch'],[200,'sit']], face: [[0,'sleepy'],[240,'wide'],[700,'smile'],[1250,'soft']], back: pop(120), head: [[200,0,2],[420,0,-3,0,0,7],[700,0,1],[1300,0,0]], swish: { at: 320, ms: 480, power: 3, hz: 4 }, flick: flicks(760, 10, 1) }),
  // Three quick taps on the tail: it looks round, the tip twitches, it stalks its own tail, and snaps its tongue at it.
  chase: () => ({ ms: 2700, own: [0,2400], turn: [[0,40],[2100,null]], face: [[0,'wide'],[450,'focus'],[1500,'smile'],[2300,'soft']], back: [[60,0,0,0,1.05,.93],[300,-1.5,0],[1150,-1.5,0],[1320,-4,0,0,1.06,.92],[1450,1,0,0,.97,1.04],[1900,-1.5,0],[2400,0,0]], wag: { at: 700, ms: 560, power: 2.2, hz: 4 },
    head: [[100,0,-2],[420,4,0,6,80,-8],[1250,3,2,6,76,-11],[1420,6,0,8,86,-5],[1650,4,0,6,80,-8],[1900,4,-1,12,60,3],[2500,0,0]], tail: [[200,0], ...list(7).map((i): [number, number] => [360+i*135, i % 2 ? -11 : 13]), [1420,0],[1560,20],[1760,-8],[2050,0]],
    flick: [[1320,0,20,.75],[1420,1.6,24,.75],[1530,1.5,22,.75],[1650,0,20,.75]], curl: [[1440,0],[1580,-12],[1900,7],[2300,0]] }),
  // Both eyes on what you write, now and then one of them on you.
  ponder: () => { const { raise: _, ...rest } = reactions.ponder(); return { ...rest, ms: PONDER_MS, stray: [[2400,0,0,0,0],[2560,0,0,-3.4,-2],[3000,0,0,-3.4,-2],straight(3150),[5000,0,0,0,0],[5150,3,1,0,0],[5600,3,1,0,0],straight(5750)], flick: flicks(3500, 10, 2), curl: [[600,0],[1800,5],[3400,-4],[5200,4],[7000,0]] } },
  // In the air it goes stiff, eyes wide, and the tail searches for a branch.
  lift: () => ({ ms: 1000, pupil: [[0,0],[70,-1],[450,-.8],[950,0]], face: [[0,'wide'],[600,'alert'],[850,'soft']], head: [[80,0,-3,0,0,5],[300,0,1,6],[520,0,0,-5],[950,0,0]], tail: [[60,0],[240,-20],[470,16],[700,-8],[950,0]], curl: [[60,0],[260,-12],[620,5],[950,0]], charm: [65,1] }),
  grip: () => ({ ...reactions.grip(), tail: [[100,0],[300,-14],[520,12],[760,-8],[1000,0]] }),
  brace: () => ({ ms: 510, face: [[0,'wide'],[240,'squint']], curl: [[100,0],[300,8],[510,0]] }),
  soft: () => ({ ms: 1300, back: [[60,0,0,0,1.13,.76],[250,0,0,0,.95,1.09],[440,0,0,0,1.03,.96],[650,0,0]], head: [[80,0,6,0,0,-6],[290,0,-4,0,0,8],[500,0,1],[800,0,0]], face: [[0,'rest'],[160,'wide'],[450,'smile'],[1000,'soft']], curl: [[200,0],[400,-10],[720,7],[950,-2],[1200,0]], tail: [[60,0],[200,14],[420,-8],[700,0]], flick: flicks(720, 10, 1), charm: [60,.7] }),
  // Flat as a pancake. One eye, the other eye, all still there.
  firm: () => ({ ms: 2300, pupil: [[0,-1],[1100,-1],[1500,.3],[2200,0]], own: [0,1900], pose: [[0,'mope'],[1150,'crouch'],[1300,'sit']], back: [[70,0,0,0,1.24,.58],[260,0,0,0,1.06,.92],[430,0,0,0,1.14,.8],[1100,0,0,0,1.12,.82],[1330,0,0,0,.94,1.11],[1530,0,0,0,1.03,.96],[1800,0,0]], face: [[0,'rest'],[1750,'soft']], near: [[0,'rest'],[520,'wide'],[1750,'soft']], far: [[0,'rest'],[840,'wide'],[1750,'soft']],
    head: [[70,0,3,0,0,-4],[500,0,2],[1100,0,2,5],[1350,0,-3,0,0,7],[1600,0,1],[2000,0,0]], swish: { at: 1350, ms: 480, power: 4, hz: 4.6 }, tail: [[60,0],[180,11],[420,-6],[700,0]], curl: [[70,0],[240,-6],[1100,-5],[1500,6],[1900,0]], charm: [70,1.2] }),
})

const dash = (at: number, x: number): BackBeat[] => [[at,0,0],[at+80,-x*.2,0,0,1.06,.91],[at+210,x,0,0,.95,1.05],[at+290,x*.9,0,0,1.05,.93]]
const lizardGreetings: Moves['greetings'] = {
  // Catch me: a dash to one side, freeze, a dash to the other, freeze, and a quick push-up. Well?
  playful: { ms: 2500, pupil: [[0,0],[150,-.7],[330,.4],[700,-.6],[930,.4],[1900,.4],[2400,0]], own: [0,2000], pose: [[0,'crouch'],[100,'peer'],[1420,'sit']], turn: [[60,30],[800,-30],[1400,null]], swish: { at: 200, ms: 1000, power: 4.6, hz: 4.6 }, face: [[0,'wide'],[220,'focus'],[480,'wide'],[1500,'smile'],[2200,'soft']],
    back: [...dash(180,7),[760,6,0],...dash(780,-7).slice(1).map(([at, x, ...rest]): BackBeat => [at, x+(at < 900 ? 5 : 0), ...rest]),[1340,-6,0],[1500,0,0,0,.95,1.15],[1700,0,0,0,1.06,.9],[1900,0,0,0,.97,1.08],[2100,0,0,0,1.03,.96],[2350,0,0]],
    head: [[180,0,2],[400,3,0,9],[740,3,0,9],[980,-3,0,-9],[1340,-3,0,-9],[1540,0,-4,0,0,8],[1720,0,3,0,0,-5],[1920,0,-2,0,0,5],[2400,0,0]], tail: [[180,0],[390,-15],[620,8],[960,15],[1200,-8],[1400,0]], curl: [[1400,0],[1600,-10],[1950,7],[2350,0]], flick: [[1960,0,20],[2050,1.3,26],[2130,1.15,18],[2240,0,14]] },
  // Reads your finger with its tongue. Ah, it is you.
  sniff: { ms: 1750, pupil: [[100,0],[300,-.4],[900,-.4],[1120,.5],[1700,0]], head: [[120,-1,1,-2],[320,5,0,5,0,-1],[920,5,0,6,0,-1],[1120,-1,-3,-3,0,7],[1350,0,-1,5],[1700,0,0]], back: [[320,2,0],[920,2,0],[1120,0,0,0,.97,1.05],[1500,0,0]], face: [[0,'track'],[200,'focus'],[950,'wide'],[1120,'smile'],[1550,'soft']], flick: flicks(340, 12, 3, 210), curl: [[950,0],[1150,-7],[1450,4],[1700,0]] },
  knead: { ms: 2000, own: [0,1650], ...pushUps(4, 320, 1.3, 60), face: [[0,'soft'],[150,'smile'],[1650,'soft']], puff: [[0,0],[250,.6],[1200,.6],[1500,0]], curl: [[0,0],...list(4).flatMap((i): [number, number][] => [[210+i*320,-5],[370+i*320,4]]),[1700,0]] },
  // Rubbed by the eyes: it leans its head right into it, round and round.
  nuzzle: { ms: 1700, own: [120,1450], head: [[130,1,1,3],[340,5,-1,17,0,5],[620,4,2,11,0,-4],[900,5.5,-1,19,0,6],[1200,3,1,8],[1650,0,0]], face: [[0,'soft'],[170,'smile'],[1450,'soft']], back: [[330,2.4,0],[620,1.8,0,0,1.03,.96],[900,2.6,0],[1500,0,0]], curl: [[200,0],[600,7],[1000,-3],[1500,0]] },
  // Glad to see you: it sways all the way down to its tail.
  cheek: { ms: 2100, own: [0,1750], swish: { at: 120, ms: 1650, power: 3.6, hz: 2 }, back: pop(20,.7), head: [[90,0,2],[300,2,-2,8,0,6],[620,-2,-1,-8,0,4],[950,2,-2,8,0,6],[1300,-1,-1,-5,0,4],[1650,0,0,2],[2050,0,0]], face: [[0,'wide'],[230,'smile'],[1800,'soft']], tongue: [[420,1],[1700,0]], curl: [[200,0],[500,-1],[950,6],[1400,1],[1950,0]] },
}
const lizardPulses: Moves['pulses'] = {
  ...pulses,
  yawn: { ms: 1250, own: [0,1050], face: [[0,'droopy'],[190,'rest'],[1250,'rest']], tongue: [[150,-1],[780,0]], head: [[160,0,2,0,0,-3],[380,0,-3,-5,0,15],[700,0,-3,4,0,13],[960,0,1.6,0,0,-3],[1250,0,0]], back: [[160,0,0,0,1.04,.94],[400,0,0,0,.97,1.06],[720,0,0,0,.97,1.06],[1000,0,0]], curl: [[200,0],[500,-10],[950,4],[1200,0]] },
  // One eye on each hand of yours.
  typing: { ms: 620, face: [[0,'track']], stray: [[60,0,0,0,0],[150,-1.6,.8,1.6,.8],[460,-1.6,.8,1.6,.8],straight(560)], head: [[160,.6,2.4,3,0,-2],[320,0,0],[480,-.6,2.4,-3,0,-2],[620,0,0]] },
  listening: { ms: 1500, pupil: [[100,0],[360,.35],[1100,.35],[1450,0]], head: [[120,0,1,-3],[360,2,-1,25,0,2],[520,2,-1,21,0,2],[1050,2,-1,21,0,2],[1200,0,0,-2],[1500,0,0]], near: [[60,'wide'],[1300,'soft']], far: [[60,'alert'],[1300,'soft']], curl: [[300,0],[520,5],[1300,0]] },
  // Sinks under the hand and comes up into it again, and the tail rolls and unrolls with it.
  affection: { ms: 2700, own: [80,2400], face: [[0,'soft'],[150,'squint'],[300,'smile'],[2400,'soft']], head: [[170,0,4,0,0,-6],[460,2,-2,9,0,9],[850,0,2,-2,0,-2],[1200,-2,-2,-9,0,10],[1600,0,2,3,0,-1],[1950,2,-2,8,0,9],[2650,0,0]],
    back: [[170,0,0,0,1.07,.89],[460,1.6,0,0,.97,1.06],[850,0,0,0,1.04,.94],[1200,-1.6,0,0,.97,1.06],[1600,0,0,0,1.04,.94],[1950,1.4,0,0,.97,1.05],[2600,0,0]], curl: [[200,0],[700,-8],[1300,7],[1900,-6],[2600,0]], tongue: [[1250,1],[2300,0]] },
  // Chin down. The eyes go about on their own.
  bored: { ms: 6400, own: [0,6400], pose: [[300,'crouch'],[600,'mope']], face: [[0,'sleepy']], head: [[700,0,0],[1200,0,1,5],[3200,0,1,5],[3450,0,-1.4,4,0,3],[3900,0,1.4,-4],[6400,0,1,-3]], stray: [[1400,0,0,0,0],[1560,-3.4,1,0,0],[2300,-3.4,1,3.4,-1],[2900,-3.4,1,3.4,-1],straight(3300),[4300,0,0,0,0],[4460,0,0,-3.2,2],[5300,3,2,-3.2,2],straight(5700)],
    back: [[700,0,0,0,1.06,.92],[3250,0,0,0,1.06,.92],[3480,0,0,0,1.09,1.02],[3950,0,0,0,1.1,.85],[6400,0,0,0,1.06,.92]], curl: [[600,0],[1500,-8],[3500,2],[4600,-7],[6400,-4]], tail: [[4000,0],[4200,-10],[4400,0]] },
  // The toy is out: flat, still, and only the tip of the tail gives it away.
  stalk: { ms: 900, pupil: [[0,0],[120,-.9],[420,-.9],[640,.3],[900,0]], face: [[0,'wide']], pose: [[0,'crouch'],[80,'peer'],[760,'sit']], head: [[250,0,1,3],[600,0,1,-3],[900,0,0]], wag: { at: 260, ms: 440, power: 2.4, hz: 4.6 }, tail: [[120,0],[230,-14],[350,14],[470,-16],[600,14],[760,0]] },
  brushed: { ms: 520, near: [[0,'rest'],[260,'soft']], head: [[110,-1.6,1,-5],[300,.6,0,2],[520,0,0]] },
  // Helps: follows it line by line and checks it with its tongue.
  work: { ms: 1640, face: [[0,'focus'],[250,'track'],[1300,'smile'],[1550,'soft']], head: [[200,-2,2,-5,-8,-4],[640,3,2,4,12,-4],[760,-2,3,-5,-8,-6],[1150,3,3,4,12,-6],[1350,0,-1.6,0,0,4],[1640,0,0]], flick: flicks(1180, 8, 1), curl: [[0,0],[500,-6],[1100,5],[1640,0]] },
}

// ————— While a task goes on —————
function stance(state: Stance, knocks = 0, again = false): Clip {
  // Up a little, eyes on the work. Now and then it reads a line, tastes the air or rolls its tail.
  if (state === 'running') {
    const now = Math.random(), base: Clip = { ms: FOREVER, face: [[0,'focus']], raise: [[0,0],[480,1]], back: [[0,0,0],[420,0,0,0,.97,1.06]] }
    if (!again) return { ...base, curl: [[0,0],[420,6],[900,0]] }
    return now < .36 ? { ...base, face: [[0,'focus'],[300,'wide'],[1500,'focus']], stray: [[200,0,0,0,0],[330,-3,1.4,-3,1.4],[620,3,1.4,3,1.4],[760,-3,2.4,-3,2.4],[1150,3,2.4,3,2.4],straight(1350)], head: [[1350,0,0],[1500,0,1.6,0,0,-4],[1700,0,0]] }
      : now < .7 ? { ...base, flick: flicks(500, 8, 2), head: [[250,0,0],[480,1,-1,8,0,3],[1000,1,-1,8,0,3],[1350,0,0]], curl: [[0,0],[500,5],[1300,0]] }
      : { ...base, curl: [[0,0],[500,-12],[1100,6],[1400,-2],[1700,0]], tail: [[100,0],[500,10],[1100,-5],[1600,0]] }
  }
  if (state === 'waiting') {
    // Its front up on straight arms, head to one side, looking at you. Each time it asks again: up and down, and a
    // flick of the tongue.
    const t = again ? 0 : 420, asks = list(knocks).map(i => t+260+i*430)
    return { ms: FOREVER, own: [0,FOREVER], oneWay: true, pose: [[0,'ask']], turn: [[0,-20]], face: [[0,'wide']], eyes: [[t,0,1.2]], pupil: [[t,0],[t+300,.4]],
      head: [[t,0,0,4,0,3],[t+240,1,-1,14,0,3], ...asks.flatMap((l): Beat[] => [[l+120,0,-3.4,4,0,9],[l+270,0,2.4,8,0,-3],[l+400,1,-1,14,0,3]])],
      back: [[t,0,0], ...asks.flatMap((l): BackBeat[] => [[l+110,0,0,0,.96,1.08],[l+260,0,0,0,1.04,.94],[l+400,0,0]])],
      tail: [[t,0], ...asks.flatMap((l): [number, number][] => [[l+90,10],[l+210,-9],[l+360,0]])],
      ...knocks ? { flick: asks.flatMap((l): Flick => [[l+230,0,12],[l+300,1,12],[l+385,0,12]]) } : {},
      curl: [[t,0],[t+500,3]] }
  }
  if (state === 'failed') {
    // The air goes out of it: flat on the ground, tail unrolled, the corners of its mouth down.
    const t = again ? 0 : 620
    return { ms: FOREVER, own: [0,FOREVER], oneWay: true, pose: [[0,'mope']], turn: [[0,-34]], face: [[0,'droopy'],[t,'alert']], worry: [[t*.4,0],[t,1]], eyes: [[t,0,0],[t+420,.3,-1.7]], pupil: [[t,0],[t+500,.5]],
      back: again ? [[0,0,0,0,1.05,.92]] : [[60,0,0,0,.98,1.05],[420,0,0,0,1.1,.82],[t+200,0,0,0,1.05,.92]], curl: [[0,again ? -9 : 0],[t,-9]], head: [[t,0,0,7,0,-4]] }
  }
  // Done, while motion is reduced: a still smile.
  return { ms: FOREVER, own: [0,FOREVER], oneWay: true, turn: [[0,-30]], face: [[0,'smile']], tongue: [[0,.8]], head: [[0,0,-1,7,0,5]] }
}
const recover = (): Clip => ({ ms: 2300, own: [0,1600], oneWay: true, pose: [[0,'mope'],[460,'crouch'],[640,'sit']], turn: [[0,-34],[1100,null]], worry: [[0,1],[300,1],[800,0]], back: [[0,0,0,0,1.05,.92],...pop(560,.8)],
  face: [[0,'alert'],[320,'rest'],[620,'wide'],[1500,'soft']], curl: [[0,-9],[500,-9],[1000,7],[1300,-2],[1700,0]], head: [[0,0,0,7,0,-4],[500,0,2],[820,0,-3,0,0,7],[1100,0,1],[1600,0,0]], flick: flicks(1400, 8, 2) })

// ————— Pleased. Drawn once when it begins, as in party.ts —————
type Idea = 'dance' | 'bounce' | 'whirl' | 'zigzag' | 'pushups'
const ideas: Record<Idea, (joy: number, slow: number) => Clip> = {
  /** Sways from its head to the tip of its tail, eyes shut. */
  dance: (joy, slow) => {
    const n = 4+Math.round(joy*2), beat = 300*slow, end = 160+n*beat
    return { ms: end+900, turn: [[0,-30],[end+400,null]], swish: { at: 120, ms: end+200, power: 4.4+joy, hz: 500/beat }, face: [[0,'wide'],[230,'smile'],[end+500,'soft']], tongue: [[320,1],[end+420,0]],
      head: [[110,0,3],...list(n).map((i): Beat => [160+(i+.5)*beat, i % 2 ? -2.4 : 2.4, i % 2 ? -2 : 0, i % 2 ? -11 : 11, 0, 6]),[end+160,0,-3,0,0,8],[end+800,0,0]],
      back: [[110,0,0,0,1.07,.9],...list(n).map((i): BackBeat => [160+(i+.5)*beat, i % 2 ? -1.6 : 1.6, 0, 0, i % 2 ? .97 : 1.03, i % 2 ? 1.06 : .96]),...pop(end,.8).slice(1)], ...tailSpring(end-200, -7) }
  },
  /** Off the ground with all four feet, over and over, tail like a spring. */
  bounce: (joy, slow) => {
    const times = joy > .6 ? 3 : 2, air = 260*slow, beat = air+120, end = 220+times*beat
    return { ms: end+1050, turn: [[0,-34],[220+beat,-10],[end+400,null]], hop: list(times).map(i => [220+i*beat,air,(8+5*joy)*(1-i*.14)]), face: [[0,'focus'],[190,'wide'],[430,'smile'],[end+650,'soft']], tongue: [[430,1],[end+560,0]],
      head: [[190,0,4,0,0,-4],...list(times).flatMap((i): Beat[] => [[220+i*beat+air*.5,0,-3,i % 2 ? -8 : 8,0,9],[220+(i+1)*beat-60,0,3,0,0,-5]]),[end+260,0,-2,5,0,6],[end+950,0,0]],
      back: [[180,0,0,0,1.1,.84],...list(times).flatMap((i): BackBeat[] => [[220+i*beat+air*.4,0,0,0,.93,1.1],[220+(i+1)*beat-50,0,0,0,1.1,.84]]),[end+170,0,0,0,.95,1.08],[end+340,0,0,0,1.03,.97],[end+560,0,0]],
      curl: [[180,0],...list(times).flatMap((i): [number, number][] => [[220+i*beat+air*.5,-5],[220+(i+1)*beat-20,7]]),[end+260,-4],[end+600,0]] }
  },
  /** Once around after its own tail. */
  whirl: (joy, slow) => {
    const n = (joy > .85 ? 2 : 1)*4, step = 175*slow, end = 130+n*step
    return { ms: end+1250, spin: true, pose: [[0,'crouch'],[end,'crouch'],[end+130,'sit']], turn: [...list(n).map((i): [number, number] => [130+i*step,(i+1)*90]),[end,null]], lead: [[0,26],[130,52],[end-step,14],[end+60,null]], face: [[0,'wide'],[end-150,'smile'],[end+950,'soft']], tongue: [[end-60,1],[end+980,0]],
      swish: { at: 120, ms: end+300, power: 3.4, hz: 3.4 }, head: [[end-60,0,-2],[end+130,0,4,0,0,-6],[end+340,0,-2,8,0,7],[end+900,0,-1,-3,0,4],[end+1200,0,0]], back: [[80,0,0,0,1.06,.91],[260,0,0],...pop(end,1.1)], curl: [[60,0],[200,-9],[end-40,-9],[end+240,7],[end+500,-2],[end+800,0]] }
  },
  /** Left, right, left, too fast to follow, and stops dead with a grin. */
  zigzag: (joy, slow) => {
    const n = 3+Math.round(joy), beat = 330*slow, end = 160+n*beat
    return { ms: end+1050, pose: [[0,'crouch'],[90,'peer'],[end,'sit']], turn: [...list(n).map((i): [number, number] => [160+i*beat, i % 2 ? -34 : 30]),[end,null]], swish: { at: 140, ms: n*beat, power: 4.2, hz: 3.4 }, face: [[0,'focus'],[200,'wide'],[end,'smile'],[end+750,'soft']], tongue: [[end+60,1],[end+720,0]],
      back: [[150,0,0,0,1.08,.88],...list(n).flatMap((i): BackBeat[] => { const x = i % 2 ? -7 : 7; return [[160+i*beat+130,x,0,0,.95,1.05],[160+i*beat+210,x*.92,0,0,1.05,.93],[160+(i+.95)*beat,x*.9,0]] }),[end+160,0,0,0,.94,1.1],[end+330,0,0,0,1.04,.95],[end+560,0,0]],
      head: [[150,0,2],...list(n).map((i): Beat => [160+i*beat+190, i % 2 ? -3 : 3, 0, i % 2 ? -9 : 9]),[end+190,0,-3,0,0,8],[end+430,0,0,8,0,4],[end+980,0,0]], ...tailSpring(end-60, -8) }
  },
  /** Push-ups, faster and faster, and a big breath. */
  pushups: (joy, slow) => {
    const n = 3+Math.round(joy*2), beat = 260*slow, end = 60+n*beat, up = pushUps(n, beat, 1.35, 60)
    return { ms: end+1150, turn: [[0,-30],[end+650,null]], ...up, back: [...up.back!.slice(0,-2),[end+260,0,0,0,1.05,1.12],[end+600,0,0,0,1.05,1.12],[end+800,0,0,0,1.03,.95],[end+1050,0,0]], head: [...up.head!.slice(0,-2),[end+280,0,-3,0,0,12],[end+620,0,-3,0,0,12],[end+1050,0,0]],
      puff: [[0,0],[200,.6],[end,.6],[end+260,1],[end+640,1],[end+900,0]], face: [[0,'alert'],[180,'wide'],[end+100,'smile'],[end+850,'soft']], curl: [[end,0],[end+260,-10],[end+700,7],[end+1050,0]] }
  },
}
const party = partyOf(ideas, { any: Object.keys(ideas) as Idea[], small: ['dance', 'pushups', 'zigzag', 'bounce'], big: ['bounce', 'whirl', 'dance', 'zigzag'] }, { oneWay: true })

const made = new Map<Kind, Moves>()
/** What a lizard of one kind does. Most of it is shared, the idle habits are not. */
export const movesOf = (kind: Kind): Moves => made.get(kind) ?? made.set(kind, {
  reactions: lizardReactions(kind), greetings: lizardGreetings, pulses: lizardPulses, stance, recover, fidget: fidgetOf(kind), party,
  patience: (state, knocks) => state === 'running' ? between(7000, 12_000) : patience(state, knocks),
}).get(kind)!
