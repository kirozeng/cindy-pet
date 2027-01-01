// Gestures as beats, ported from reactions.ts and winterCatPet.ts: milliseconds,
// x and y in cat units (y down, like the SVG source), roll in degrees. x and
// roll are mirrored by the side of the touch. Sideways head travel also turns
// the skull and vertical travel nods it, which the flat cat could not do.
import type { Reaction } from './reactions.ts'
import { PONDER_MS } from '../scenes.ts'
import { between } from './math.ts'
import type { Party, Size } from './party.ts'
import type { PoseName } from './rig.ts'
import type { Stance } from './stances.ts'

export type Beat = [at: number, x: number, y: number, roll?: number, yaw?: number, pitch?: number]
/** Any list of beats: the time first, then its columns. */
export type Beats = readonly (readonly (number | undefined)[])[]
export type BackBeat = [at: number, x: number, y: number, roll?: number, w?: number, h?: number]
export type Mood = 'open' | 'soft' | 'alert' | 'wide' | 'focus' | 'track' | 'sleepy' | 'squint' | 'droopy' | 'rest' | 'smile' | 'sorry'
export type Expression = [at: number, mood: Mood]
type Angle = [at: number, degrees: number, back?: number]
export type Wave = { at: number, ms: number, power: number, hz: number }
export type Clip = {
  ms: number
  head?: Beat[]; back?: BackBeat[]; eyes?: Beat[]
  ear?: Angle[]; otherEar?: Angle[]
  /** x outwards, y down, last value reaches forward. Front paws only. */
  paw?: Beat[]; otherPaw?: Beat[]
  /** A hind paw, in the same terms. `scratch` sets it going wherever it is by then. */
  foot?: Beat[]; scratch?: Wave
  /** The other one, for walking. */
  otherFoot?: Beat[]
  /** The whole pet moves this far aside, in cat units. It must come back. */
  go?: [at: number, x: number][]
  pads?: [number, number][]; otherPads?: [number, number][]
  tail?: Angle[]; curl?: Angle[]
  /** 0 lets the tail hang, 1 holds it up. */
  raise?: Angle[]
  face?: Expression[]; near?: Expression[]; far?: Expression[]
  /** Body targets. The springs do the travelling. */
  pose?: [number, PoseName][]
  /** Turn towards the side of the touch, degrees from the front. */
  turn?: [number, number | null][]
  shake?: Wave
  shed?: [number, number, number, number]   // start, count, scale, life
  charm?: [number, number]                   // time and strength of the push on bell, bow or scarf
  /** 1 shows the tongue, -1 opens the mouth wide. */
  tongue?: [number, number][]
  /** 1 draws the brows of an animal that has any up in the middle. */
  worry?: [number, number][]
  /** The paw goes for the spot that was touched. Beats are written for 20 out, 34 up. */
  bat?: boolean
  /** Turn the same way whichever side was touched. */
  oneWay?: boolean
  /** How far the head runs ahead of the shoulders in a spin, degrees. */
  lead?: [number, number | null][]
  /** Faces the text cursor instead of the pointer. */
  caret?: boolean
  /** From when to when the cat minds its own business. Head and eyes stay with
   *  the body then, wherever the pointer goes. */
  own?: [from: number, to: number]
  /** Hind paws kick in turn. */
  kick?: Wave
  /** The rump goes from side to side. */
  wag?: Wave
  /** Wags from the hips, which drag the tail along. The feet stay put. */
  swish?: Wave
  /** Leaves the ground: when, how long, how high. */
  hop?: [at: number, ms: number, high: number][]
  /** Turns count from where the cat was facing, on around the side of the touch. */
  spin?: boolean
  /** The tongue of an animal that flicks one: how far out, its angle in degrees (0 down, 140 to the eye). */
  flick?: [at: number, long: number, angle: number, ahead?: number][]
  /** A bearded dragon stands the spikes of its beard out, 0 to 1. */
  puff?: [number, number][]
  /** Pupils of a lizard, on top of what its mood makes of them: −1 a pinprick, 1 all the way open. */
  pupil?: [number, number][]
  /** The head goes out on its neck, further ahead and up, in no hurry. */
  crane?: [at: number, ahead: number, up: number][]
  /** Each eye on its own: near eye x, y, far eye x, y. */
  stray?: [at: number, nx: number, ny: number, fx: number, fy: number][]
}

// width, upper lid, lower lid, openness, pupil radii
export const moods: Record<Mood, number[]> = {
  open: [7.1,7.8,7.8,1,2.02,3.22], soft: [7.4,6.4,7,1,2.45,3.15], alert: [7.9,8.1,8.1,1,2.85,3.55],
  wide: [7.9,8.3,8.3,1,3.8,4.3], focus: [7,4.7,6.2,1,1.3,3.65], track: [7.4,6.4,7,1,1.5,3.8],
  sleepy: [6.9,4.4,4.8,1,1.9,3.1], squint: [6.4,4.2,3,1,2,2.9], droopy: [6.8,3,3.4,1,1.9,2.9],
  rest: [6.6,3.2,3.2,0,1.8,3], smile: [6.6,4,2.4,0,2.35,3.1],
  sorry: [7.2,5.2,7,1,3.2,3.7], // big pupils under a round lid. A flat one looks cross
}

const wash = (at: number): Partial<Clip> => ({
  paw: [[at,0,0],[at+300,2,-19,0],[at+540,5,-27,0],[at+740,2,-20,0],[at+950,5,-27,0],[at+1370,0,0]],
  pads: [[at+230,0],[at+410,.8],[at+1050,.8],[at+1310,0]],
  head: [[at,0,0],[at+340,3,5,8],[at+570,3,2,12],[at+810,3,5,8],[at+1060,3,1,12],[at+1520,0,0]],
})
/** `low`: still lying there after a failure. */
export type Reactions = Record<Exclude<Reaction, 'done' | 'triumph'>, (nap?: string, low?: boolean) => Clip>
const table: Reactions = {
  stand: () => ({ ms: 1890, pose: [[0,'crouch'],[150,'stand'],[1330,'crouch'],[1520,'sit']], oneWay: true, turn: [[120,-30],[1400,null]],
    head: [[175,0,2],[345,-2,-1,-2],[590,0,-3,0,0,8],[860,0,-3,4],[1290,0,-3,3],[1630,0,0,1],[1890,0,0]],
    face: [[180,'track'],[490,'alert'],[820,'alert'],[1170,'track'],[1440,'soft']], ear: [[500,0],[810,10],[1020,-3],[1200,0]],
    tail: [[1150,0],[1330,-8],[1520,5],[1780,0]], charm: [600,.6] }),
  extend: () => ({ ms: 2150, own: [0,1800], pose: [[0,'crouch'],[210,'bow'],[1430,'stand'],[1640,'sit']], turn: [[90,-58],[1640,null]],
    head: [[140,0,1],[400,0,1,0,0,-4],[720,0,-5,-4,0,16],[980,0,-4,-4,0,13],[1260,0,3,4,0,-12],[1560,0,-3,0,0,8],[1900,0,1],[2150,0,0]],
    back: [[250,0,0],[900,0,0,0,.95,1.05],[1500,0,0,0,1.04,.95],[1800,0,0]],
    face: [[0,'soft'],[190,'squint'],[320,'rest'],[1560,'squint'],[1700,'soft']], tongue: [[430,-1],[1080,0]], tail: [[700,0],[1000,9],[1300,-7],[1600,0]], raise: [[120,0],[260,1],[420,1],[760,0]] }),
  shake: () => ({ ms: 1970, own: [0,1750], pose: [[0,'sleep'],[430,'crouch'],[760,'sit']],
    ear: [[0,0],[100,19],[230,-6],[355,8],[520,0]], shake: { at: 1090, ms: 640, power: 13, hz: 7.4 },
    head: [[0,0,0],[320,0,4,3],[600,1,6,5,0,-8],[865,0,-5,2,0,9],[1040,0,2,2],[1740,0,0],[1820,0,2],[1970,0,0]],
    near: [[0,'rest'],[290,'squint'],[610,'soft'],[930,'alert'],[1080,'rest'],[1650,'squint'],[1820,'soft']],
    far: [[0,'rest'],[670,'squint'],[900,'alert'],[1080,'rest'],[1650,'squint'],[1820,'soft']],
    paw: [[480,0,0],[700,-1,0,0,0,9],[960,-1,0,0,0,10],[1180,0,0]], otherPaw: [[580,0,0],[820,1,0,0,0,9],[1000,1,0,0,0,9],[1200,0,0]],
    back: [[560,0,0],[910,0,0,0,.95,1.10],[1100,0,0,0,1.05,.92],[1300,0,0]], curl: [[1500,0],[1720,7],[1890,-3],[1970,0]],
    charm: [1300,1.1], shed: [1240,3,1,1] }),
  rouse: () => ({ ms: 1110, own: [0,900], pose: [[0,'sleep'],[125,'sit']],
    ear: [[0,0],[100,19],[230,-6],[355,8],[500,0]], shake: { at: 600, ms: 330, power: 8, hz: 7.6 },
    head: [[0,0,0],[230,0,5,4,0,-6],[550,0,-3,3,0,6],[665,0,1],[1110,0,0]],
    near: [[0,'rest'],[135,'squint'],[380,'soft'],[510,'alert'],[620,'rest'],[900,'squint'],[1010,'soft']],
    far: [[0,'rest'],[320,'squint'],[460,'alert'],[620,'rest'],[900,'squint'],[1010,'soft']],
    paw: [[240,0,0],[430,0,-1,0,0,10],[640,0,0,0,0,9],[860,0,0]],
    back: [[0,0,0],[270,0,0,0,1.06,.90],[520,0,0,0,.96,1.07],[800,0,0]], curl: [[700,0],[880,5],[1050,0]], charm: [680,.7], shed: [700,1,.83,.62] }),
  nest: () => ({ ms: 1250, own: [0,1250], pose: [[250,'crouch']], face: [[320,'sleepy'],[905,'squint']],
    paw: [[250,-1,-6,0],[430,-1,0],[610,-1,-5],[820,0,0]], otherPaw: [[370,0,0],[560,1,-6],[710,1,0],[880,1,-5],[1130,0,0]],
    head: [[780,0,5,-3],[1250,0,0]], curl: [[170,0],[390,7],[640,-2],[900,0]] }),
  nod: () => ({ ms: 1460, own: [0,980], head: [[300,0,2,1],[640,0,7,3,0,-12],[820,0,9,4,0,-16],[995,0,-2,-2,0,6],[1460,0,0]],
    paw: [[780,0,0],[960,0,0,0,0,2],[1330,0,0]], face: [[0,'open'],[470,'squint'],[640,'rest'],[980,'alert']],
    ear: [[850,0],[1080,-12],[1410,0]], otherEar: [[850,0],[1080,-12],[1410,0]], back: [[500,0,0],[820,0,0,0,1.03,.95],[1000,0,0,0,.98,1.05],[1300,0,0]] }),
  groom: () => ({ ms: 1650, own: [0,1450], ...wash(40), face: [[0,'soft'],[250,'squint'],[470,'rest'],[1110,'squint']], charm: [960,.4], tail: [[300,0],[700,10],[1200,6],[1650,0]] }),
  dream: () => ({ ms: 1500, ear: [[0,0],[370,16],[530,-6],[930,0]], paw: [[385,1,-1.6,0,0,1],[540,0,0],[720,-1,-1.2],[1200,0,0]], tail: [[420,0],[720,-9],[980,4],[1500,0]] }),
  lick: () => ({ ms: 1840, own: [0,1500], face: [[160,'soft'],[430,'squint'],[560,'rest'],[1190,'rest'],[1430,'soft']],
    head: [[240,1,2,1],[490,3,5,5,0,-8],[660,4,9,6,0,-14],[845,3,5,5,0,-8],[1060,4,9,6,0,-14],[1350,3,5,4],[1580,1,1],[1800,0,0]],
    paw: [[150,0,1],[455,-3,-9,0,0,1],[600,-4,-13,0,0,3],[1140,-4,-13,0,0,3],[1350,-3,-8],[1650,0,0]], pads: [[300,0],[500,.5],[1200,.5],[1500,0]],
    tongue: [[530,0],[600,1],[720,1],[810,0],[920,0],[1000,1],[1120,1],[1200,0]], ear: [[1070,0],[1250,11],[1690,0]] }),
  lean: () => ({ ms: 910, face: [[210,'soft'],[620,'sleepy']], head: [[260,4,-2,7],[710,4,-2,7],[910,0,0]], ear: [[290,-11],[820,0]] }),
  peek: () => ({ ms: 1100, head: [[0,4,-2,7],[390,2,0,10],[1100,0,0]], far: [[0,'rest'],[550,'squint']], near: [[0,'squint'],[190,'track'],[490,'alert']] }),
  trust: () => ({ ms: 1620, own: [0,1400], head: [[0,3,-1,5],[460,5,-3,9],[940,-2,1,-4],[1170,0,2],[1620,0,0]], face: [[0,'squint'],[215,'smile'],[1000,'rest'],[1330,'squint']], back: [[300,0,0],[660,0,0,0,.97,1.08],[1310,0,0]], charm: [840,.5] }),
  flinch: () => ({ ms: 1470, ear: [[155,34,.7],[860,28,.6],[1460,0]], otherEar: [[260,24,.6],[820,20,.5],[1300,0]], head: [[200,-6,3,-9],[780,-5,2,-5],[1470,0,0]], back: [[160,0,0],[300,-3,0,0,1.04,.92],[900,-2,0],[1300,0,0]],
    face: [[0,'open'],[105,'rest'],[440,'squint'],[690,'focus'],[1030,'focus']], tail: [[345,18],[690,-8],[1260,0]] }),
  cheek: () => ({ ms: 1280, own: [180,900], head: [[365,5,-1,11],[560,3,0,8],[730,5,1,11],[1280,0,0]], near: [[0,'open'],[180,'smile'],[820,'squint']], far: [[285,'soft'],[710,'soft']], ear: [[310,19],[950,0]], back: [[200,0,0],[420,2,0],[800,2,0],[1200,0,0]], charm: [510,.4] }),
  // Look over the shoulder first, then arch into the hand.
  back: () => ({ ms: 1560, face: [[140,'alert'],[530,'soft'],[930,'sleepy']], head: [[130,2,1,0,14],[380,3,0,6,40,-8],[760,2,-2,8,34,-6],[1330,0,0]], back: [[380,0,0],[610,0,0,0,.93,1.22],[950,0,0,0,.97,1.12],[1460,0,0]], tail: [[220,0],[560,-14],[960,-20],[1500,0]], raise: [[250,0],[640,1],[1080,1],[1520,0]] }),
  tail: () => ({ ms: 1620, own: [150,1300], face: [[150,'wide'],[500,'track'],[970,'focus']], curl: [[5,0],[110,-6],[300,0]], raise: [[90,0],[350,1],[980,1],[1420,0]], tail: [[150,-14],[420,16],[680,-14],[920,10],[1250,0]], head: [[230,0,0],[535,4,2,5,42,-9],[1000,3,2,5,38,-9],[1620,0,0]], ear: [[810,0],[1010,18],[1340,0]] }),
  startle: () => ({ ms: 990, face: [[95,'wide'],[340,'wide'],[550,'alert']], head: [[95,0,0],[230,-4,3,-6],[610,-2,1,-3],[990,0,0]], ear: [[160,30,.5],[850,0]], back: [[80,0,0],[255,-2,0,0,1.06,.88],[620,-1,0,0,.99,1.03],[1000,0,0]] }),
  pass: () => ({ ms: 980, face: [[95,'track'],[380,'track'],[540,'alert']], head: [[120,0,0],[360,4,0,8],[620,2,0,5],[980,0,0]], otherEar: [[410,-21],[860,0]] }),
  search: () => ({ ms: 1360, face: [[180,'focus'],[490,'focus'],[770,'alert'],[970,'soft']], eyes: [[145,1.8,0],[520,1.8,.6],[740,-1.6,1],[1190,0,0]], head: [[350,4,1,6],[620,4,2,6],[960,-3,0,-4],[1360,0,0]], paw: [[300,0,0],[540,2,-6],[1090,0,0]] }),
  farewell: () => ({ ms: 1195, face: [[95,'track'],[510,'track'],[790,'soft']], eyes: [[105,2.6,-.25],[640,2.2,0],[1070,0,0]], head: [[270,5,-1,5,14],[620,5,-1,4,14],[880,1,0,2],[1150,0,0]], ear: [[145,0],[380,14],[990,0]], curl: [[465,0],[690,12],[930,-4],[1190,0]] }),
  curious: () => ({ ms: 1530, face: [[190,'alert'],[530,'wide'],[1010,'alert'],[1230,'soft']], head: [[225,-1,-1,-2],[570,5,3,13],[1000,5,3,12],[1290,1,0,3],[1530,0,0]], back: [[225,0,0],[625,2,0,0,1.02,.95],[950,2,0,0,1.02,.95],[1450,0,0]], ear: [[350,0],[620,17],[1170,0]], otherEar: [[280,0],[485,8],[1280,0]], charm: [715,.3] }),
  return: () => ({ ms: 1150, face: [[120,'alert'],[410,'wide'],[720,'soft']], paw: [[260,17,-36,0,0,6],[400,23,-33,0,0,6],[540,16,-37,0,0,6],[680,22,-33,0,0,6],[960,0,0]], pads: [[120,0],[260,1],[700,1],[860,0]], head: [[245,-2,-3,-6],[680,-2,-2,-5],[1150,0,0]], back: [[260,-1,0,0,.97,1.06],[700,-1,0,0,.98,1.04],[1000,0,0]], curl: [[350,0],[570,-6],[810,2],[1000,0]] }),
  hesitate: () => ({ ms: 1300, ear: [[175,-15],[510,12],[1060,0]], otherEar: [[330,-18],[950,0]], head: [[375,1,2,7],[710,-1,1,-5],[1300,0,0]], far: [[0,'open'],[440,'squint'],[770,'open']], near: [[315,'alert'],[695,'alert']] }),
  spring: () => ({ ms: 440, turn: [[0,22]], pose: [[0,'crouch']], face: [[85,'focus'],[165,'focus'],[315,'wide'],[405,'wide']], head: [[165,0,1],[285,1,-2,4],[375,3,-6,6],[440,3,-6,6]], paw: [[220,0,0],[380,6,-16],[440,6,-18]], back: [[210,0,0,0,1.05,.86],[350,0,0,0,.95,1.12],[440,0,0]] }),
  caught: () => ({ ms: 1410, own: [250,900], paw: [[0,6,-18],[230,-3,-23,0,0,13],[660,-3,-21,0,0,13],[880,-1,-8],[1390,0,0]], otherPaw: [[210,-3,-23,0,0,13],[760,-3,-21,0,0,13],[920,-1,-6],[1290,0,0]], pads: [[0,0],[300,.5],[1050,.4],[1250,0]], head: [[380,0,6,0,0,-14],[890,1,4,5,0,-10],[1410,0,0]], face: [[0,'wide'],[150,'alert'],[320,'smile'],[780,'squint'],[920,'track'],[1050,'track']], curl: [[550,0],[770,9],[1010,-3],[1280,0]] }),
  miss: () => ({ ms: 1410, turn: [[0,22],[640,null]], face: [[0,'wide'],[235,'alert'],[455,'squint'],[655,'track'],[865,'focus'],[1100,'focus']], paw: [[0,6,-18],[130,22,-36,0,0,6],[330,21,-33,0,0,6],[705,2,-6],[1180,0,0]], pads: [[0,0],[140,.9],[450,.7],[700,0]], head: [[160,4,-2,9],[540,3,4,8],[820,-4,0,-8],[1120,-3,1,-6],[1410,0,0]], eyes: [[230,1,1],[630,-2,0],[1030,-2,0],[1280,0,0]], tail: [[360,-19],[760,11],[1210,0]], back: [[130,4,0],[500,3,0],[900,0,0]], charm: [310,.6] }),
  brake: () => ({ ms: 900, head: [[0,0,5],[170,-3,2,-7],[380,-2,4,-3],[850,0,0]], ear: [[240,27],[850,0]], face: [[0,'open'],[140,'rest'],[360,'squint'],[585,'focus']], back: [[60,0,0,0,1.07,.86],[300,-2,0],[700,0,0]] }),
  lift: () => ({ ms: 830, face: [[60,'wide'],[350,'alert'],[680,'soft']], ear: [[90,16,.35],[420,-5],[700,0]], otherEar: [[120,16,.35],[450,-5],[720,0]], charm: [65,1] }),
  grip: () => ({ ms: 1050, head: [[160,0,4,-6],[340,0,2,4],[540,0,3,-4],[720,0,1,3],[1050,0,0]], ear: [[180,25,.5],[430,-12],[690,9],[930,0]], face: [[0,'wide'],[260,'wide'],[520,'alert'],[760,'track'],[850,'squint']], charm: [100,.9] }),
  brace: () => ({ ms: 510, face: [[120,'alert'],[240,'focus']], ear: [[160,14],[510,0]], otherEar: [[160,14],[510,0]] }),
  soft: () => ({ ms: 1080, paw: [[130,1,0],[470,0,0]], back: [[70,0,0,0,1.09,.82],[270,0,0,0,.95,1.08],[470,0,0,0,1.02,.98],[700,0,0]], head: [[90,0,5],[290,0,-3],[500,0,1],[720,0,0]], face: [[0,'track'],[170,'soft'],[340,'smile'],[710,'squint']], curl: [[330,0],[550,6],[790,-2],[1000,0]], charm: [60,.7] }),
  firm: () => ({ ms: 2135, own: [615,1850], back: [[80,0,0,0,1.17,.66],[300,0,0,0,.91,1.15],[500,0,0,0,1.03,.96],[680,0,0]], tail: [[310,-25],[610,12],[1150,0]], ...wash(615), pose: [[0,'crouch'],[150,'sit']], face: [[0,'alert'],[125,'rest'],[345,'squint'],[520,'track'],[825,'squint'],[1045,'rest'],[1685,'squint']], ear: [[60,22,.4],[300,-8],[520,0]], otherEar: [[80,22,.4],[320,-8],[540,0]], charm: [70,1.2] }),
  keyWake: (nap = 'light') => {
    const dream = nap === 'dream', deep = dream || nap === 'deep', early = nap === 'dozing'
    const hold = dream ? 145 : deep ? 105 : early ? 30 : 60, peak = hold + (deep ? 185 : 145), ms = deep ? 930 : early ? 665 : 770
    const rise = deep ? -9 : early ? -4 : -6, shake = peak + 145
    return { ms, pose: [[0,'sleep'],[hold,'sit']],
      head: [[0,0,0],[hold,0,1.5],[peak,0,rise,dream?9:3,0,9],[shake,0,3,-2,0,-5],[shake+260,0,-1],[ms,0,0]],
      back: [[0,0,0],[hold,0,0,0,1.03,.96],[peak+30,0,0,0,.92,deep?1.2:1.12],[peak+175,0,0,0,1.05,.91],[shake+215,0,0]],
      ear: [[70,-14],[peak,6],[peak+135,-4],[ms,0]], otherEar: [[hold,14],[peak+40,-4],[ms,0]],
      face: [[0,'rest'],[hold,'squint'],[hold+45,'alert'],[peak,deep?'wide':'alert'],[peak+110,'alert'],[peak+175,'squint'],[peak+255,'track']],
      shake: { at: shake, ms: 300, power: deep ? 9 : 5, hz: 7.8 }, tail: [[peak,0],[peak+175,deep?-22:-11],[shake+180,5],[ms,0]],
      shed: [shake+106,2,.83,.68], charm: [peak-50,deep?.7:.45] }
  },
  keys: () => ({ ms: 1230, face: [[150,'track'],[430,'track'],[760,'focus']], head: [[380,0,3,6],[780,0,2,-6],[1230,0,0]] }),
  pause: () => ({ ms: 1130, face: [[0,'track'],[270,'sleepy'],[565,'alert'],[780,'soft']], paw: [[270,3,-17,0,0,5],[700,3,-17,0,0,5],[1080,0,0]], ear: [[420,-18],[970,0]], head: [[320,1,3,15],[710,1,-3,12],[1130,0,0]] }),
  // On it: down for a breath, up tall with both ears, one firm nod.
  begin: (_, low) => ({ ms: 1300, oneWay: true, turn: [[70,-14],[820,null]], face: [[0,'track'],[130,'wide'],[520,'focus'],[900,'track']], ear: [[110,14],[300,-13],[900,-9],[1250,0]], otherEar: [[110,14],[340,-13],[900,-9],[1280,0]],
    back: [[130,0,0,0,1.08,.84],[350,0,0,0,.93,1.17],[540,0,0,0,.95,1.11],[680,0,0,0,1.05,.93],[880,0,0,0,.99,1.02],[1200,0,0]],
    head: [[130,0,4],[350,0,-6,0,0,9],[500,0,-6,0,0,9],[670,0,6,0,0,-15],[880,0,-2,0,0,4],[1200,0,0]],
    raise: low ? [[120,0],[620,1],[900,1],[1200,0]] /* the tail has twice as far to go */ : [[90,0],[300,1],[760,1],[1200,0]], tail: [[300,0],[480,-13],[700,11],[1000,0]], charm: [340,.9] }),
  // Seen it. One nod, for work that took no time.
  noted: () => ({ ms: 900, oneWay: true, turn: [[40,-22],[620,null]], face: [[0,'track'],[150,'soft'],[300,'smile'],[600,'soft']], head: [[130,0,-3,0,0,7],[330,0,5,0,0,-15],[560,0,-1,0,0,2],[900,0,0]], ear: [[150,-6],[340,8],[640,0]], otherEar: [[150,-6],[360,8],[680,0]], charm: [300,.5] }),
  wait: () => ({ ms: 1580, near: [[310,'alert'],[930,'alert']], far: [[350,'sleepy'],[940,'track']], paw: [[540,2,-9],[1040,2,-9],[1580,0,0]], ear: [[320,14],[970,-8],[1420,0]] }),
  ponder: () => ({ ms: PONDER_MS, caret: true, pose: [[0,'crouch'],[140,'peer'],[7450,'sit']], raise: [[7250,0],[7450,1],[7550,1],[PONDER_MS,0]], face: [[0,'track'],[320,'alert'],[2500,'soft'],[3100,'alert'],[5400,'sleepy'],[6000,'alert'],[7500,'soft']],
    head: [[2300,0,0],[2650,2,0,11],[4300,2,0,11],[4650,-2,1,-9],[6200,-2,1,-9],[6600,0,0]], ear: [[1300,0],[1450,-16],[1650,0],[4900,0],[5050,18],[5250,0]], tail: [[300,0],[900,14],[1700,-12],[2500,10],[3300,-6],[3900,0],[5600,0],[6200,12],[6900,0]] }),
  // Once around after its own tail and a pounce. Either the tail is under both
  // paws or it got away. Then as if nothing had happened.
  chase: () => {
    const caught = Math.random() < .5
    return { ms: 2900, oneWay: true, own: [0,2700], pose: [[0,'crouch'],[170,'stand'],[960,'crouch'],[1100,caught?'catch':'crouch'],[1720,'sit']], turn: [[130,65],[330,170],[540,250],[740,342],[1780,null]], lead: [[0,55],[130,80],[960,30],[1120,null]],
      face: [[0,'wide'],[900,'focus'],[1130,caught?'smile':'wide'],[1700,'wide'],[1920,'soft'],[2150,'droopy'],[2700,'soft']], raise: [[60,0],[240,.6],[820,.6],[980,caught?0:1],[1700,caught?0:1],[2100,0]],
      paw: [[900,0,0],[1030,3,-15,0,0,3],[1140,0,0]], otherPaw: [[900,0,0],[1030,3,-15,0,0,3],[1140,0,0]],
      head: [[940,0,-4],[1140,0,4,0,0,-10],[1330,0,caught?1:3,caught?9:-8,0,-8],[1650,0,caught?1:3,caught?9:-8,0,-8],[1900,0,-3],[2200,-3,-3,-3,-26,8],[2650,-3,-3,-3,-26,8],[2900,0,0]], back: [[900,0,0,0,.95,1.08],[1140,0,0,0,1.08,.88],[1380,0,0]],
      curl: [[200,0],[420,-17],[800,-17],[960,0]], // held low, or it hides the face
      tail: [[1080,0],[1200,caught?0:16],[1440,caught?0:-14],[1700,0]], charm: [1130,1] }
  },
  // Rolled over. It wriggles and kneads the air for as long as the finger stays.
  belly: () => ({ ms: 4200, pose: [[0,'crouch'],[90,'belly']], face: [[0,'alert'],[260,'smile'],[2500,'soft'],[2800,'smile']], charm: [330,1],
    paw: [[520,0,0],[760,2,-5,0,0,4],[1000,-1,3],[1300,2,-5,0,0,4],[1560,-1,3],[1900,2,-5,0,0,4],[2200,-1,3],[2600,2,-5,0,0,4],[2950,0,0]], otherPaw: [[640,0,0],[1000,3,-5,0,0,4],[1300,0,3],[1560,3,-5,0,0,4],[1900,0,3],[2200,3,-5,0,0,4],[2600,0,3],[2950,0,0]], pads: [[200,0],[450,.6]], otherPads: [[200,0],[450,.6]],
    back: [[420,0,0],[760,2,0],[1200,-2,0],[1700,2,0],[2200,-2,0],[2700,0,0]], head: [[420,0,0],[800,-1,1,6],[1300,1,-1,-5],[1900,-1,1,6],[2500,1,-1,-4],[3000,0,0]], tail: [[300,0],[800,-16],[1400,12],[2000,-14],[2600,10],[3100,0]] }),
  // One bout of kicks around whatever it holds. mascot.ts strings them together.
  hug: () => {
    const at = between(180,420), ms = between(650,1250)
    return { ms: 2600, pose: [[0,'hug']], face: [[0,'wide'],[230,'focus'],[at+ms,'squint'],[at+ms+between(250,600),'focus']], kick: { at, ms, power: between(.75,1.1), hz: between(3.9,5) }, pads: [[0,.6],[200,.3]], otherPads: [[0,.6],[200,.3]],
      ear: [[90,18],[1200,12],[1900,18]], otherEar: [[90,18],[1200,12],[1900,18]], head: [[120,2,1,-4],[at,3,3,3],[at+ms,3,3,3],[at+ms+300,2,1,-3]], tail: [[100,-18],[420,16],[760,-16],[1100,12],[1500,-6],[2000,-18]] }
  },
  // Lets go and lies there. A yawn, a long look at you, or just warm in the sun.
  laze: () => {
    const how = Math.floor(between(0,3)), at = between(500,1100), slow = between(900,1300), swing = between(8,14)
    return { ms: 5400, pose: [[0,'belly']], pads: [[0,.4],[300,.6]], otherPads: [[0,.4],[300,.6]], charm: [200,.3],
      face: how === 0 ? [[0,'squint'],[at,'droopy'],[at+200,'rest'],[at+1150,'squint'],[at+1500,'sleepy'],[at+2600,'soft']] : how === 1 ? [[0,'soft'],[at,'squint'],[at+160,'rest'],[at+620,'squint'],[at+800,'soft'],[at+2300,'rest'],[at+2700,'soft']] : [[0,'squint'],[at*.6,'smile'],[at+2400,'sleepy'],[at+3000,'smile']],
      tongue: how === 0 ? [[at+240,-1],[at+900,0]] : undefined,
      head: how === 0 ? [[300,0,0],[at+380,0,-3,-5,0,14],[at+850,0,-2,-4,0,10],[at+1300,1,1,3],[at+2600,0,0,-3],[5200,0,0]] : how === 1 ? [[400,0,0,0],[at+300,1,0,7,8],[at+1900,1,0,7,8],[at+2700,-1,1,-4],[5200,0,0]] : [[500,-1,2,-7],[500+slow*1.5,1,1,5],[500+slow*3,-1,2,-6],[5200,0,0]],
      paw: [[300,0,0],[300+slow,3,4,0,0,3],[at+slow*1.6,3,4,0,0,3],[at+slow*1.6+240,1,-3,0,0,5],[at+slow*1.6+520,3,3,0,0,3],[5200,0,0]], otherPaw: [[450,0,0],[450+slow*1.2,2,5,0,0,2],[at+slow*2.4,1,3],[5200,0,0]],
      back: [[300,0,0],[300+slow,1.5,0,0,1.02,.98],[300+slow*2.4,-1.5,0,0,.99,1.02],[5200,0,0]], tail: [[300,0],[300+slow,-swing],[300+slow*2,swing*.8],[300+slow*3.2,-swing*.7],[5200,0]] }
  },
  upright: () => ({ ms: 1150, own: [0,850], pose: [[0,'crouch'],[230,'sit']], face: [[0,'squint'],[260,'alert'],[430,'rest'],[800,'soft']], shake: { at: 430, ms: 400, power: 7, hz: 7.4 }, shed: [520,1,.83,.62], charm: [440,.7],
    head: [[230,0,0],[420,0,-3,2],[850,0,1],[1150,0,0]], back: [[200,0,0,0,1.05,.92],[420,0,0,0,.96,1.06],[700,0,0]], curl: [[760,0],[920,5],[1100,0]] }),
}
export type Greeting = 'playful' | 'nuzzle' | 'cheek' | 'sniff' | 'knead' | 'delighted'
export type Pulse = 'yawn' | 'typing' | 'listening' | 'affection' | 'context-menu' | 'bored' | 'stalk' | 'brushed' | 'work'
/** Everything mascot.ts and winterCatCarry.ts can ask of a pet. */
export type Moves = {
  reactions: Reactions
  greetings: Record<Exclude<Greeting, 'delighted'>, Clip>
  pulses: Record<Pulse, Clip>
  /** While a task goes on, see stances.ts. `patience`: how long until it stirs again, if ever. */
  stance(name: Stance, times?: number, settled?: boolean): Clip
  recover(): Clip
  patience(name: Stance, times: number): number
  party(size?: Size): Party
  /** What it does before it sleeps. */
  bed?(): Clip
  /** Something to do now and then while nothing else goes on. */
  fidget?(): Clip
}
export const reactions = table
export const greetings: Moves['greetings'] = {
  // Eyes on the spot, gather, two quick bats at it, then check the paw.
  playful: { ms: 1050, bat: true, turn: [[40,24],[760,null]],
    head: [[150,-1,4,-3],[300,4,-2,7],[410,2,1,3],[540,5,-2,9],[720,2,4,4,0,-8],[1050,0,0]], ear: [[110,-8],[255,5],[440,-2],[690,0]], otherEar: [[110,-8],[300,4],[690,0]],
    tail: [[130,0],[300,22],[480,-8],[660,14],[860,-3],[1040,0]], curl: [[150,0],[380,6],[700,3],[1000,0]],
    paw: [[130,-1,2],[270,20,-34,0,0,8],[320,19,-33,0,0,8],[410,9,-20,0,0,6],[520,21,-31,0,0,8],[570,20,-28,0,0,8],[760,4,-9],[930,0,0]],
    pads: [[190,0],[270,1],[580,1],[760,0]], face: [[0,'wide'],[620,'track'],[840,'soft']], back: [[140,-1,0,0,1.07,.88],[300,3,0,0,.95,1.10],[410,1,0,0,1.02,.98],[530,3,0,0,.97,1.06],[800,0,0]], charm: [270,.6] },
  nuzzle: { ms: 1050, own: [190,820], ear: [[90,12],[260,5],[490,-1.5],[680,0]], head: [[126,1,0,1],[359,4,-1,7],[533,4,1,8],[708,3,2,5],[970,0,0]], tail: [[230,0],[600,-6],[840,-3],[1050,0]], face: [[0,'soft'],[190,'smile'],[820,'soft']] },
  cheek: { ms: 1310, own: [328,1109], ear: [[124,5],[361,11],[684,-1.5],[950,0]], head: [[164,1,0,1],[466,5,-1,10],[600,3,1,7],[740,5,0,11],[920,3,2,5],[1260,0,0]], tail: [[288,0],[747,-6],[1048,-3],[1310,0]], face: [[0,'soft'],[328,'rest'],[1109,'soft']], back: [[300,1,0],[600,2,0],[1100,0,0]] },
  sniff: { ms: 1110, head: [[244,3,-1,3],[377,4,-1,4,0,-4],[500,3,-1,3],[644,4,-1,4,0,-4],[800,4,-1,4],[1110,0,0]], otherEar: [[170,0],[290,12],[440,-4],[600,0]], face: [[0,'open'],[170,'focus'],[480,'focus'],[690,'wide'],[910,'soft']] },
  knead: { ms: 1460, own: [200,1200], head: [[180,-2,2,-4],[480,2,3,4],[840,-2,2,-4],[1140,2,3,4],[1460,0,0]], face: [[0,'soft'],[200,'smile'],[1200,'soft']],
    paw: [[170,4,-13,0,0,7],[331,2,0,0,0,5],[680,0,0],[842,4,-13,0,0,7],[1010,2,0,0,0,5],[1380,0,0]], otherPaw: [[320,0,0],[490,4,-13,0,0,7],[660,2,0,0,0,5],[980,0,0],[1140,4,-12,0,0,7],[1310,0,0]], back: [[180,-1,0,-3],[480,1,0,3],[840,-1,0,-3],[1140,1,0,3],[1420,0,0]], tail: [[250,-9],[620,9],[980,-9],[1300,0]] },
}

// Attributes set by mascot.ts for ambient states. Most last as long as here.
export const pulses: Moves['pulses'] = {
  yawn: { ms: 1150, own: [0,1000], face: [[0,'droopy'],[190,'rest'],[1150,'rest']], tongue: [[150,-1],[720,0]], head: [[340,0,-6,-6,0,16],[640,0,-5,-5,0,13],[900,0,1,2],[1150,0,0]], ear: [[340,-14],[640,-12],[1000,0]], otherEar: [[340,-14],[640,-12],[1000,0]] },
  typing: { ms: 620, face: [[0,'track'],[560,'track']], head: [[223,0,3.5,-3],[446,0,3.5,-3],[620,0,0]], ear: [[198,-14],[409,3],[620,0]], otherEar: [[198,-14],[409,3],[620,0]] },
  listening: { ms: 1360, head: [[354,2,-2,19],[980,2,-2,19],[1360,0,0]], ear: [[462,-26],[925,-16],[1360,0]], near: [[60,'alert'],[1200,'soft']] },
  affection: { ms: 1650, own: [120,1350], head: [[429,4,-2,8],[1023,-3,1,-6],[1650,0,0]], face: [[120,'droopy'],[346,'smile'],[1138,'droopy'],[1400,'soft']], back: [[430,2,0],[1020,-2,0],[1650,0,0]] },
  'context-menu': { ms: 420, face: [[0,'alert'],[380,'alert']], head: [[160,0,0,-4],[302,0,0,2],[420,0,0]], ear: [[147,-5],[286,3],[420,0]] },
  bored: { ms: 6400, face: [[0,'sleepy'],[6300,'sleepy']], eyes: [[1680,-1.4,0],[2940,-1.4,0],[3720,1.4,0],[4980,1.4,0],[6000,0,0]], tail: [[600,0],[1560,11],[2400,-3],[3000,0]] },
  stalk: { ms: 900, face: [[0,'wide'],[800,'wide']], pose: [[0,'crouch'],[720,'sit']], head: [[252,0,1],[468,4,2],[666,-4,0],[900,0,0]], tail: [[225,-17],[387,10],[576,-17],[702,10],[900,0]] },
  brushed: { ms: 430, ear: [[120,-14],[267,4],[430,0]] },
  work: { ms: 1640, face: [[0,'focus'],[250,'sleepy'],[570,'focus'],[820,'sleepy'],[1150,'focus'],[1500,'focus']], paw: [[410,2,-12,0,0,4],[656,1,-7,0,0,4],[902,2,-12,0,0,4],[1148,1,-6,0,0,2],[1476,0,0]], pads: [[300,0],[420,.6],[1100,.5],[1400,0]], head: [[410,-2,3,-5],[656,0,0,-3],[902,-2,3,-5],[1230,0,0,-3],[1640,0,0]] },
}
