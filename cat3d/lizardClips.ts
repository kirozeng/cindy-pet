// What a lizard does that a cat does not, from Loopyla's Little Lizard (kirozeng/cindy-pet#1).
// Everything not listed keeps the cat's timing, see clips.ts. Rows are [ms, ...values] as there.
// curl: −16 unrolls the tail completely, positive rolls it tighter. flick: how far the tongue is out, its angle.
import { greetings, pulses, reactions, type Clip, type Moves } from './clips.ts'
import { ears, list } from './dogClips.ts'
import { party } from './party.ts'
import { patience, type Stance } from './stances.ts'

type Flick = NonNullable<Clip['flick']>
const flicks = (at: number, angle = 10, times = 2, gap = 230): Flick => [[at, 0, angle],
  ...list(times).flatMap((i): Flick => [[at+i*gap+80, 1, angle + (i % 2 ? -22 : 0)], [at+i*gap+135, .86, angle + (i % 2 ? 6 : 22)], [at+i*gap+205, 0, angle]])]
/** Up on its arms and down again, head bobbing: how a lizard says hello. */
const pushUps = (times: number, beat = 330, power = 1): Partial<Clip> => ({
  back: [[0,0,0], ...list(times).flatMap((i): NonNullable<Clip['back']> => [[i*beat+beat*.45,0,0,0,1-.05*power,1+.17*power], [i*beat+beat*.95,0,0,0,1+.05*power,1-.12*power]]), [times*beat+260,0,0]],
  head: [[0,0,0], ...list(times).flatMap((i): NonNullable<Clip['head']> => [[i*beat+beat*.5,0,-3.4*power,0,0,7*power], [i*beat+beat,0,2.6*power,0,0,-6*power]]), [times*beat+320,0,0]],
})
/** The tongue comes round and wipes one eye. */
const wipeEye = (at = 420): Clip => ({ ms: 1750, own: [0,1450], face: [[0,'soft'],[at+120,'squint'],[at+760,'soft']], near: [[at,'rest'],[at+700,'wide'],[at+1050,'soft']],
  flick: [[at-120,0,24],[at+60,.8,70],[at+210,1.34,128],[at+330,1.42,146],[at+450,1.32,130],[at+570,1.4,148],[at+700,.7,90],[at+800,0,40]],
  head: [[at-160,0,0],[at+220,2,1,8,0,3],[at+650,2,0,9,0,4],[at+1050,0,0]], curl: [[at+300,0],[at+620,4],[at+1200,0]] })
/** The tail lets go and springs back into its roll. */
const tailSpring = (at = 0, far = -15): Partial<Clip> => ({
  curl: [[at,0],[at+130,4],[at+430,far],[at+640,far*.9],[at+1050,6],[at+1290,-2.5],[at+1520,0]],
  tail: [[at+130,0],[at+430,16],[at+680,12],[at+1050,-5],[at+1500,0]],
})

// Now and then, while nothing else goes on: it breathes, looks two ways at once, rolls its tail out or tastes the air.
const breathe: Clip = { ms: 3400, back: [[0,0,0],[1300,0,0,0,1.035,1.045],[1700,0,0,0,1.035,1.045],[3300,0,0]], head: [[0,0,0],[1350,0,-.9],[3300,0,0]], curl: [[0,0],[1500,1.6],[3400,0]] }
const wander: Clip = { ms: 3300, head: [[0,0,0],[900,0,0,4],[1900,0,0,-3],[3000,0,0]],
  stray: [[0,0,0,0,0],[240,-3.6,2.6,0,0],[620,-3.6,2.6,0,0],[820,-3.6,2.6,3.4,-2.6],[1500,-3.4,2.4,3.4,-2.6],[1760,3,-2.8,-1.6,3.2],[2600,3,-2.8,-1.6,3.2],[2850,0,0,0,0]] }
const unroll: Clip = { ms: 3000, curl: [[0,0],[900,-13],[1450,-13],[2350,3],[3000,0]], tail: [[0,0],[900,9],[1500,9],[2500,0]], face: [[0,'wide'],[1500,'soft'],[2300,'smile'],[2900,'open']] }
const taste: Clip = { ms: 1500, face: [[0,'wide'],[1150,'open']], flick: flicks(140, 14, 4), head: [[0,0,0],[200,0,-1,4],[1050,0,-1,4],[1450,0,0]] }
const fidget = () => { const roll = Math.random(); return roll < .4 ? breathe : roll < .65 ? wander : roll < .83 ? unroll : taste }

const lizardReactions: Moves['reactions'] = {
  ...reactions,
  nod: () => ({ ms: 1500, ...pushUps(3), face: [[0,'soft'],[180,'smile'],[1150,'soft']] }),
  lick: () => wipeEye(),
  groom: () => wipeEye(300),
  nest: () => ({ ms: 1900, curl: [[0,0],[420,-7],[1150,7],[1900,0]], face: [[0,'sleepy'],[900,'rest'],[1500,'sleepy']], back: [[300,0,0,0,.97,1.05],[900,0,0,0,1.05,.93],[1700,0,0]] }),
  curious: () => ({ ms: 1500, head: [[160,1,0,5],[420,4,-1,13,0,3],[1050,4,-1,12,0,3],[1450,0,0]], face: [[0,'track'],[260,'wide'],[1150,'soft']], flick: flicks(520, 14, 2) }),
  search: () => ({ ...reactions.search(), flick: flicks(360, 16, 2) }),
  tail: () => ({ ms: 1650, own: [0,1300], ...tailSpring(60), face: [[0,'wide'],[700,'smile'],[1400,'soft']], head: [[160,2,-1,8,14],[900,2,0,6,12],[1500,0,0]] }),
  // Lunges and lets the tongue go at whatever moved.
  spring: () => ({ ...reactions.spring(), flick: [[90,0,18],[190,1.35,18],[270,1.2,14],[380,0,10]] }),
  caught: () => ({ ...reactions.caught(), flick: flicks(520, 30, 1) }),
  pause: () => ({ ...reactions.pause(), flick: flicks(260, 8, 1) }),
  begin: (nap, low) => ({ ...reactions.begin(nap, low), curl: [[0,0],[260,-6],[700,5],[1200,0]] }),
}
const lizardGreetings: Moves['greetings'] = {
  ...greetings,
  playful: { ...greetings.playful, flick: [[170,0,40],[265,1.3,46],[350,1.15,38],[470,0,30]] },
  sniff: { ...greetings.sniff, ms: 1250, flick: flicks(240, 12, 3, 235) },
  knead: { ms: 1500, own: [0,1300], ...pushUps(3, 340, 1.05), face: [[0,'soft'],[150,'smile'],[1250,'soft']] },
}
const lizardPulses: Moves['pulses'] = { ...pulses, work: { ...pulses.work, curl: [[0,0],[500,-6],[1100,4],[1640,0]] } }

function stance(state: Stance, knocks = 0, again = false): Clip {
  const FOREVER = Infinity
  // Eyes on the work. Now and then it rolls its tail and tastes the air.
  if (state === 'running') return { ms: FOREVER, face: [[0,'focus']], ear: [[0,0],[300,-9]], otherEar: [[60,0],[360,-9]], raise: [[0,0],[480,1]], back: [[0,0,0],[420,0,0,0,.97,1.06]],
    curl: again ? [[0,0],[500,-9],[1100,4],[1700,0]] : [[0,0],[420,5],[900,0]], ...again ? { flick: flicks(700, 8, 2) } : {} }
  if (state === 'waiting') {
    // Up with its hands together, and it waves one at you.
    const t = again ? 0 : 420, waves = list(knocks).map(i => t+140+i*330)
    return { ms: FOREVER, own: [0,FOREVER], oneWay: true, pose: [[0,'ask']], turn: [[0,-20]], face: [[0,'alert']], eyes: [[t,0,1.6]],
      head: [[t,0,0,4,0,3], ...waves.flatMap((l): NonNullable<Clip['head']> => [[l+130,0,-1,8,0,5],[l+300,0,0,4,0,3]])],
      otherPaw: [[t,0,0], ...waves.flatMap((l): NonNullable<Clip['paw']> => [[l+110,11,-17,0,0,4],[l+230,4,-12,0,0,5],[l+325,8,-15,0,0,4]]), ...knocks ? [[waves.at(-1)!+640,0,0] as [number, number, number]] : []],
      curl: [[t,0],[t+500,2]] }
  }
  if (state === 'failed') {
    // Flat on the ground, tail unrolled.
    const t = again ? 0 : 620
    return { ms: FOREVER, own: [0,FOREVER], oneWay: true, pose: [[0,'mope']], turn: [[0,-34]], face: [[0,'droopy'],[t,'sorry']], worry: [[t*.4,0],[t,1]], eyes: [[t,0,-1.2]],
      ...ears([[t*.4,0],[t,74,.5]]), head: [[t,0,0,5,0,-4]] }
  }
  // Done, while motion is reduced: a still smile.
  return { ms: FOREVER, own: [0,FOREVER], oneWay: true, turn: [[0,-30]], face: [[0,'smile']], tongue: [[0,.8]], head: [[0,0,-1,5,0,4]] }
}
const recover = (): Clip => ({ ms: 2200, own: [0,1500], oneWay: true, pose: [[0,'mope'],[460,'sit']], turn: [[0,-34],[900,null]], worry: [[0,1],[700,0]],
  face: [[0,'sorry'],[320,'rest'],[620,'sleepy'],[1250,'soft']], ...ears([[0,74,.5],[1100,0,0]]), curl: [[500,-4],[1100,5],[1700,0]], flick: flicks(1300, 8, 1) })

export const moves: Moves = {
  reactions: lizardReactions, greetings: lizardGreetings, pulses: lizardPulses, stance, recover, fidget,
  patience: (state, knocks) => state === 'running' ? 9000 + Math.random()*5000 : patience(state, knocks),
  // The cat's celebrations, with the tail flung open on top.
  party: size => {
    const won = party(size), at = 160
    return { ...won, clip: { ...won.clip, ...size === 'small' ? { curl: tailSpring(at, -11).curl } : tailSpring(at), tongue: [[at+120,1],[won.clip.ms-380,0]] } }
  },
}
