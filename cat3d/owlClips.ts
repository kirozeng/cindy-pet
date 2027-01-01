// What an owl does. Its body sits like a stone while its head goes wherever it likes: right round, and right over to one
// side. Its feathers say the rest: fluffed up when it is at ease or cross, pressed flat when it is startled. What has to
// be said loudly it says with its wings. Rows are [ms, ...values] as in clips.ts: a paw is a wing here, x how far out
// and y how high (up is negative), and tongue 1 opens the beak.
import { type BackBeat, type Beat, type Clip, type Expression, type Moves } from './clips.ts'
import { PONDER_MS } from '../scenes.ts'
import { between } from './math.ts'
import { partyOf } from './party.ts'
import { patience, type Stance } from './stances.ts'

const FOREVER = Infinity
const list = (n: number) => Array.from({ length: n }, (_, i) => i)
/** Down, up past its height, and settled. */
const pop = (at: number, power = 1): BackBeat[] => [[at,0,0], [at+90,0,0,0,1+.08*power,1-.13*power], [at+250,0,0,0,1-.05*power,1+.09*power], [at+410,0,0,0,1+.02*power,1-.03*power], [at+580,0,0]]
/** All feathers out from `at` to `until`, and then they lie down again. */
const fluff = (at: number, until: number, power = 1): BackBeat[] => [[at,0,0], [at+70,0,0,0,1-.03*power,1+.03*power], [at+260,0,0,0,1+.11*power,1+.05*power], [until,0,0,0,1+.09*power,1+.04*power], [until+260,0,0,0,1-.015*power,1], [until+420,0,0]]

/** Both wings up and down, `times` over. */
const beats = (at: number, times: number, ms: number, high = 1): Beat[] => [[at,0,0], ...list(times).flatMap((i): Beat[] => [[at+i*ms+ms*.45,25*high,-44*high,0,0,4], [at+(i+.95)*ms,21*high,-8*high,0,0,4]]), [at+times*ms+260,0,0]]
/** Both wings alike, but for the far one folding a little later. */
const both = (wing: Beat[], late = 0) => ({ paw: wing, otherPaw: wing.map((beat, i): Beat => i < wing.length-1 ? beat : [beat[0]+late, ...beat.slice(1)] as Beat) })
const flap = (at: number, times: number, ms: number, high = 1) => both(beats(at, times, ms, high))
/** Wings out to here, and there they stay until they fold. */
const held = (at: number, until: number, x: number, y: number, ahead = 4): Beat[] => [[at,0,0], [at+190,x*1.06,y*1.08,0,0,ahead], [at+310,x,y,0,0,ahead], [until,x,y,0,0,ahead], [until+280,0,0]]
const spread = (at: number, until: number, x: number, y: number, ahead?: number) => ({ paw: held(at, until, x, y, ahead), otherPaw: held(at+30, until+40, x, y, ahead) })
/** Hu-hu. */
const hoot = (...at: number[]): [number, number][] => at.flatMap((t): [number, number][] => [[t,1],[t+190,0]])
const blink = (at: number, mood: Expression[1] = 'open'): Expression[] => [[at,'rest'],[at+110,mood]]

// ————— Now and then, while nothing else goes on —————
/** Once all the way round. Halfway, with only the back of its head to see, it stops. */
const swivel: Clip = { ms: 3500, own: [0,3300], face: [[0,'alert'],[1900,'wide'],[2600,'rest'],[2720,'soft'],[3100,'open']],
  head: [[0,0,0],[190,0,1.4,0,-16,-3],[1000,0,-1,0,180,0],[1500,0,-1,0,180,0],[2250,0,0,0,360,0],[3500,0,0,0,360,0]], back: [[1880,0,0],...pop(1900,.45).slice(1)] }
/** What is that? The head goes over until one eye is above the other, and then over to the other side. */
const tilt: Clip = { ms: 2900, own: [0,2600], face: [[0,'alert'],[260,'wide'],[2300,'soft']],
  head: [[0,0,0],[110,0,1,-8],[430,3,-9,56,4],[560,3,-8,51,4],[1180,3,-8,51,4],[1600,-2,-12,-54,-2],[1730,-2,-11,-49,-2],[2280,-2,-11,-49,-2],[2640,0,0,4],[2900,0,0]], back: [[110,0,0],[430,1,0],[1180,1,0],[1560,-1,0],[2280,-1,0],[2700,0,0]] }
/** Up on its wings, and down again with all its weight. */
const flutter: Clip = { ms: 2300, own: [0,1900], pose: [[0,'crouch'],[190,'stand'],[1130,'crouch'],[1330,'sit']], face: [[0,'focus'],[200,'wide'],[1130,'rest'],[1290,'smile'],[2000,'soft']],
  hop: [[210,930,25]], ...flap(120, 4, 230), back: pop(1130, .95), head: [[0,0,0],[150,0,3],[330,0,-2],[1130,0,0],[1220,0,5],[1420,0,-2],[1700,0,0]] }
/** Nobody there, nobody there either. */
const watch: Clip = { ms: 3300, own: [0,3000], face: [[0,'alert'],...blink(1180,'wide'),[2500,'soft']],
  head: [[0,0,0],[160,0,0,0,-74,0],[1100,0,0,0,-74,0],[1310,0,-1,0,82,2],[2300,0,-1,0,82,2],[2540,0,0],[3300,0,0]] }
/** Fluffs itself up, gives itself a shake and lets everything fall back into place. */
const ruffle: Clip = { ms: 2200, own: [0,1900], face: [[0,'soft'],[240,'rest'],[1250,'soft'],[1500,'smile'],[1950,'soft']], back: fluff(60, 1150, 1.15), shake: { at: 380, ms: 700, power: 2.3, hz: 5.4 }, shed: [620,1,.8,.8],
  ...spread(180, 1080, 5, -3, 0), head: [[60,0,0],[300,0,3,0,0,-5],[1100,0,3,0,0,-5],[1350,0,-2,0,0,5],[1700,0,0]] }
/** Turns its head under its wing and puts a feather in order. */
const preen = (): Clip => {
  const n = 4, t = 520, end = t+n*210
  return { ms: end+1150, own: [0,end+750], face: [[0,'track'],[260,'sleepy'],[t,'rest'],[end+60,'sleepy'],[end+420,'wide'],[end+900,'soft']], paw: [[180,0,0],[420,11,-9,0,0,3],[end,11,-9,0,0,3],[end+280,0,0]], back: [[200,0,0],[460,-1.4,0,0,1.03,.99],[end,-1.4,0,0,1.03,.99],[end+350,0,0]],
    head: [[0,0,0],[140,0,-1,0,-10],[440,1,2,4,98,-15],...list(n).flatMap((i): Beat[] => [[t+i*210,1,4,6,102+i%2*6,-24],[t+i*210+105,1,1.5,2,98,-13]]),[end+120,0,0,0,92,-6],[end+420,0,-1,0,0,4],[end+700,0,0]] }
}
/** Stretches one wing as far as it goes, then the other. */
const limber: Clip = { ms: 3000, own: [0,2600], face: [[0,'soft'],[260,'squint'],[1250,'soft'],[1450,'squint'],[2300,'soft']], paw: held(160, 950, 22, -14, -2), otherPaw: held(1260, 2050, 22, -14, -2),
  back: [[160,0,0],[420,-2.4,0,-3],[950,-2.4,0,-3],[1560,2.4,0,3],[2050,2.4,0,3],[2400,0,0]], head: [[160,0,0],[440,-1,0,-9,-22,5],[950,-1,0,-9,-22,5],[1560,1,0,9,22,5],[2050,1,0,9,22,5],[2450,0,0]] }
/** Shuts one eye, and the other one keeps watch. */
const half: Clip = { ms: 3600, near: [[0,'sleepy'],[520,'rest'],[1900,'droopy'],[3200,'wide'],[3450,'soft']], far: [[0,'sleepy'],[3200,'wide'],[3450,'soft']], back: [[200,0,0],[900,0,0,0,1.05,1.01],[2900,0,0,0,1.05,1.01],[3300,0,0]], head: [[300,0,0],[900,0,2,5],[2950,0,2.6,6],[3200,0,-1,0,0,4],[3500,0,0]] }
/** Says what an owl says. Nobody answers. */
const call: Clip = { ms: 2900, own: [0,2500], face: [[0,'soft'],[300,'squint'],[1500,'wide'],[2500,'soft']], tongue: hoot(420, 760, 1000), back: [[200,0,0],[420,0,0,0,1.07,.99],[620,0,0,0,1.02,1],[760,0,0,0,1.07,.99],[1000,0,0,0,1.08,.98],[1250,0,0]],
  head: [[200,0,0],[420,0,-2.4,0,0,7],[630,0,0],[760,0,-2.4,0,0,7],[880,0,-.6,0,0,2],[1000,0,-3,0,0,9],[1300,0,0],[1500,0,-1,22,16],[2300,0,-1,22,16],[2650,0,0]] }
/** A little to the left, a little back again. Better. */
const shuffle: Clip = { ms: 1900, face: [[0,'track'],[900,'soft']], wag: { at: 120, ms: 900, power: 3, hz: 2.3 }, back: [[120,0,0],[1020,0,0,0,1.03,.98],[1300,0,0]], head: [[120,0,0],[330,1,1,5],[560,-1,1,-5],[780,1,1,5],[1000,0,1],[1300,0,0]] }
const idles = { swivel, tilt, watch, ruffle, limber, half, call, shuffle }
/** Its habits and its big moves by name, for the development page and the tests. */
export const owlActs: Record<string, Clip> = { ...idles, flutter, preen: preen() }
const fidget = (): Clip => {
  const roll = Math.random()
  return roll < .1 ? swivel : roll < .25 ? tilt : roll < .41 ? watch : roll < .54 ? ruffle : roll < .67 ? preen() : roll < .77 ? limber : roll < .87 ? half : roll < .94 ? call : shuffle
}

// ————— What it answers with —————
const owlReactions: Moves['reactions'] = {
  // Grows as tall and thin as it can to see over there.
  stand: () => ({ ms: 2150, oneWay: true, pose: [[0,'crouch'],[130,'stand'],[1600,'crouch'],[1760,'sit']], turn: [[90,-26],[1600,null]], face: [[0,'track'],[250,'wide'],...blink(1000,'wide'),[1600,'soft']],
    head: [[120,0,3],[350,0,-3,0,0,9],[700,0,-2,20,8,8],[1150,0,-2,20,8,8],[1450,0,-2,0,0,6],[1720,0,2],[2100,0,0]], back: [[110,0,0,0,1.07,.9],[340,0,0,0,.96,1.05],[560,0,0],[1600,0,0],...pop(1680,.45).slice(1)] }),
  // The first thing in the morning: both wings up as far as they go, and a yawn.
  extend: () => ({ ms: 2900, own: [0,2500], pose: [[0,'crouch'],[260,'stand'],[1850,'crouch'],[2020,'sit']], face: [[0,'sleepy'],[330,'squint'],[620,'rest'],[1700,'squint'],[1950,'wide'],[2350,'soft']], tongue: [[640,1],[1480,0]],
    paw: [[220,0,0],[620,23,-36,0,0,2],[1000,25,-43,0,0,0],[1560,25,-43,0,0,0],[1850,21,-8,0,0,4],[2150,0,0]], otherPaw: [[260,0,0],[680,23,-36,0,0,2],[1060,25,-43,0,0,0],[1560,25,-43,0,0,0],[1850,21,-8,0,0,4],[2180,0,0]],
    head: [[220,0,2,0,0,-4],[700,0,-3,-5,0,13],[1450,0,-3,5,0,13],[1800,0,1,0,0,-3],[2050,0,-1],[2500,0,0]], back: [[220,0,0,0,1.05,.93],[700,0,0,0,.97,1.05],[1550,0,0,0,.97,1.05],...pop(1860,.9).slice(1)] }),
  // Woken from its depths: one eye, the head comes up and goes all the way round to see where it is, and a good shake.
  shake: () => ({ ms: 2950, own: [0,2600], pose: [[0,'sleep'],[520,'sit']], near: [[0,'rest'],[180,'sleepy'],[430,'rest'],[700,'wide'],[1560,'rest'],[2250,'smile'],[2700,'soft']], far: [[0,'rest'],[640,'squint'],[800,'wide'],[1560,'rest'],[2250,'smile'],[2700,'soft']],
    head: [[200,0,0],[520,0,-2,5,0,6],[700,0,-1,0,-12],[1380,0,-1,0,360,0],[1620,0,3,0,360,-6],[2200,0,3,0,360,-6],[2400,0,-2,0,360,5],[2950,0,0,0,360,0]], back: [[0,0,0],...fluff(1500, 2200, 1.1)], shake: { at: 1700, ms: 620, power: 2, hz: 4.8 }, ...spread(1560, 2180, 7, -5, 0), shed: [1780,2,1,1] }),
  // Only dozing: one eye, the other, up.
  rouse: () => ({ ms: 1500, own: [0,1000], pose: [[0,'sleep'],[310,'sit']], near: [[0,'rest'],[90,'wide'],[1200,'soft']], far: [[0,'rest'],[430,'wide'],[1200,'soft']], head: [[0,0,0],[280,0,1,5],[520,0,-3,-4,0,8],[760,0,.6,0],[1300,0,0]], back: [[310,0,0],...pop(310,.9).slice(1)] }),
  // Treads from one foot to the other until it sits right, and lets its feathers down over its toes.
  nest: () => ({ ms: 2100, own: [0,2000], pose: [[0,'crouch']], wag: { at: 150, ms: 1100, power: 3.4, hz: 2.3 }, face: [[0,'track'],[850,'sleepy'],[1500,'droopy']], head: [[180,0,2,0,0,-6],[420,0,2,7,0,-6],[860,0,2,-7,0,-6],[1300,0,0,0,0,3],[2000,0,2]], back: [[180,0,0],[1200,0,0,0,1.03,.97],[1480,0,0,0,1.1,1.04],[2050,0,0,0,1.04,1]] }),
  // The head sinks into its chest until it wakes itself up. I was not asleep.
  nod: () => ({ ms: 1850, own: [0,1150], face: [[0,'sleepy'],[420,'droopy'],[660,'rest'],[1020,'wide'],[1550,'soft']], head: [[320,0,2,3,0,-4],[640,0,5,8,0,-11],[900,0,8,13,0,-17],[1060,0,-4,-4,0,10],[1230,0,1],[1750,0,0]], back: [[400,0,0],[890,0,0,0,1.08,.96],[1070,0,0,0,.93,1.1],[1320,0,0]] }),
  groom: () => Math.random() < .6 ? preen() : ruffle,
  // Flies in its sleep, without leaving.
  dream: () => ({ ms: 2100, paw: [[260,0,0],[380,5,-7,0,0,2],[500,1,0],[620,6,-8,0,0,2],[760,0,0]], otherPaw: [[300,0,0],[420,5,-7,0,0,2],[540,1,0],[660,6,-8,0,0,2],[800,0,0]], tongue: hoot(1180), ear: [[60,0],[190,-14],[330,5],[460,0]], head: [[250,0,0],[420,0,-1.5,4],[700,0,0],[1160,0,-1.5,-3,0,4],[1450,0,0]], back: [[1120,0,0],[1260,0,0,0,1.04,1.01],[1600,0,0]] }),
  // Smooths the feathers on its chest.
  lick: () => ({ ms: 2000, own: [0,1600], face: [[0,'soft'],[220,'squint'],[460,'rest'],[1300,'soft']], back: [[200,0,0],[460,0,0,0,1.06,1.02],[1250,0,0,0,1.06,1.02],[1600,0,0]], head: [[240,0,1,0,0,-8],[480,1,5,7,8,-24],[620,1,2,5,8,-15],[760,0,5,0,0,-25],[900,0,2,0,0,-15],[1040,-1,5,-7,-8,-24],[1180,-1,2,-5,-8,-15],[1450,0,-2,0,0,5],[1900,0,0]] }),
  // Leans into the hand that has begun.
  lean: () => ({ ms: 910, face: [[60,'soft'],[260,'squint']], head: [[240,5,-1,15,0,4],[710,5.5,-1,18,0,4],[910,0,0]], back: [[260,2.4,0,0,1.03,1],[720,2.8,0,0,1.04,1],[910,0,0]] }),
  // Why did it stop? Turns its face up to the hand, upside down if need be.
  peek: () => ({ ms: 1600, own: [0,1250], head: [[0,5,-1,15,0,4],[230,1,0,0,0,2],[520,3,-8,48,6,8],[1050,3,-8,48,6,8],[1350,0,0,3],[1600,0,0]], face: [[0,'squint'],[190,'wide'],...blink(760,'wide'),[1300,'soft']] }),
  // It goes on! Everything fluffs up.
  trust: () => ({ ms: 2000, own: [0,1750], face: [[0,'squint'],[140,'smile'],[1700,'soft']], head: [[0,3,-1,8],[330,5,-2,20,0,8],[720,2,1,8,0,2],[1100,5,-2,22,0,9],[1500,2,0,6,0,3],[1950,0,0]], back: fluff(160, 1400, .8) }),
  // Poked too often: twice its size, wings half out, and that look. Then the air goes out again.
  flinch: () => ({ ms: 2100, own: [0,1650], face: [[0,'rest'],[170,'focus'],[1250,'droopy'],[1700,'soft']], head: [[90,-4,3,-6],[330,-2,2,-5,0,-5],[1150,-2,2,-5,0,-5],[1450,0,1],[1950,0,0]], ...spread(110, 1120, 16, -6, 8), tongue: hoot(520), worry: [[1200,0],[1400,.5],[1600,.5],[1900,0]],
    back: [[100,-3,0,0,1.03,.9],[330,-2,0,0,1.14,1.06],[720,-2,0,0,1.11,1.03],[1120,-2,0,0,1.13,1.06],[1380,0,0,0,1.01,.95],[1700,0,0]] }),
  // A cheek is for leaning on.
  cheek: () => ({ ms: 1700, own: [120,1450], head: [[120,-2,0,-5],[360,5,-1,24,0,4],[650,4,0,17,0,2],[950,5,-1,26,0,5],[1350,3,0,9],[1700,0,0]], back: [[330,2.4,0,0,1.04,1.01],[650,1.6,0,0,1.03,1],[950,2.6,0,0,1.05,1.01],[1550,0,0]], face: [[0,'soft'],[200,'smile'],[1450,'soft']] }),
  // Right between the wings! They slide open by themselves.
  back: () => ({ ms: 2200, own: [0,1900], face: [[0,'alert'],[170,'squint'],[420,'smile'],[1800,'soft']], ...spread(260, 1500, 12, -5, 0), swish: { at: 320, ms: 1150, power: 1.6, hz: 2.2 }, back: [[160,0,0,0,1.05,.93],[460,0,0,0,1.09,.96],[1500,0,0,0,1.09,.96],[1800,0,0,0,.98,1.03],[2100,0,0]], head: [[170,0,1],[520,0,-2,8,0,11],[1000,0,-2,-8,0,11],[1500,0,-2,4,0,8],[2050,0,0]] }),
  // Who was that? Only the head turns round to look.
  tail: () => ({ ms: 2200, own: [0,2000], face: [[0,'wide'],[1500,'wide'],[1850,'soft']], head: [[70,0,-2],[330,0,0,0,176,-4],[520,0,0,0,170,-4],[1150,0,0,0,170,-4],[1480,0,-1,0,0,3],[2000,0,0]], tail: [[40,-16],[230,10],[430,0]], back: pop(20,.6) }),
  // All feathers flat, tall and thin: I am a branch. Only the eyes move.
  startle: () => ({ ms: 1900, own: [0,1550], pose: [[0,'crouch'],[90,'stand'],[1330,'sit']], hop: [[60,180,4]], ...both([[30,0,0],[130,18,-24,0,0,4],[260,0,0]]), face: [[0,'wide'],[1400,'soft']], eyes: [[480,0,0],[570,3,0],[780,3,0],[870,-3,0],[1080,-3,0],[1170,0,0]],
    head: [[70,-3,0,-3],[250,0,0],[1300,0,0],[1450,0,2],[1850,0,0]], back: [[60,0,0,0,1.05,.9],[220,0,0,0,.92,1.04],[1280,0,0,0,.92,1.04],[1420,0,0,0,1.06,.96],[1750,0,0]] }),
  // There it goes! And the head with it, as far as it goes and a bit.
  pass: () => ({ ms: 1300, own: [0,1050], face: [[0,'track'],[220,'wide'],[850,'soft']], head: [[120,0,0,0,-5],[360,0,0,0,104,2],[760,0,0,0,104,2],[1000,0,0],[1300,0,0]], back: [[200,0,0],[360,1.4,0],[800,1.4,0],[1100,0,0]] }),
  // Gone. Left, right, and behind?
  search: () => ({ ms: 2100, own: [0,1900], face: [[0,'alert'],...blink(820,'wide'),[1700,'soft']], head: [[120,0,0],[290,0,-2,0,-80,3],[640,0,-2,0,-80,3],[840,0,-2,0,76,3],[1180,0,-2,0,76,3],[1420,0,0,38,0,3],[1700,0,0,38,0,3],[2050,0,0]], back: [[120,0,0],[300,0,0,0,.97,1.05],[1200,0,0,0,.97,1.05],[1500,0,0]] }),
  // One wing up, and it waves until you are round the corner.
  farewell: () => ({ ms: 1900, face: [[0,'track'],[200,'soft'],[700,'smile'],[1500,'soft']], head: [[200,4,-1,6,14,2],[1300,4,-1,10,16,2],[1800,0,0]], paw: [[140,0,0],[340,23,-34,0,0,5],[490,15,-41,0,0,5],[640,24,-32,0,0,5],[790,15,-41,0,0,5],[940,24,-32,0,0,5],[1120,17,-38,0,0,5],[1420,0,0]], back: [[200,0,0],[360,-1,0,-2],[1150,-1,0,-2],[1500,0,0]] }),
  curious: () => tilt,
  // You are back! Wings up before it knows it.
  return: () => ({ ms: 2000, own: [0,1400], face: [[0,'wide'],[300,'smile'],[1600,'soft']], ...flap(110, 3, 250, .95), hop: [[130,220,4],[390,220,4]], tongue: hoot(300, 620), head: [[90,0,4,0,0,-4],[250,0,-3,0,0,8],[1000,0,-2,10,0,6],[1400,0,-1,-6],[1900,0,0]], back: [[90,0,0,0,1.07,.89],[250,0,0,0,.96,1.06],[900,0,0],...pop(920,.6).slice(1)] }),
  // This way, or that way?
  hesitate: () => ({ ms: 1500, face: [[0,'alert'],[350,'wide'],[1200,'soft']], head: [[200,1,-2,24,8],[520,1,-2,24,8],[740,-1,-2,-24,-8],[1060,-1,-2,-24,-8],[1450,0,0]], back: [[200,1,0],[740,-1,0],[1200,0,0]] }),
  // Low, wings back: now! mascot.ts wants to know the outcome after 380 ms.
  spring: () => ({ ms: 440, turn: [[0,22]], pose: [[0,'crouch'],[120,'peer']], face: [[0,'focus'],[200,'wide']], head: [[90,0,2],[260,2,0,4,0,5],[440,2,0,4,0,5]], ...both([[60,0,0],[300,20,-30,0,0,-2],[440,24,-40,0,0,0]]), back: [[80,0,0,0,1.07,.9],[260,0,0,0,.97,1.04],[440,0,0]] }),
  // Got it, under both feet, and its wings over it like a tent. Mine.
  caught: () => ({ ms: 2200, own: [150,1800], pose: [[0,'stand'],[300,'crouch'],[1500,'sit']], hop: [[20,300,10]], face: [[0,'wide'],[320,'focus'],[700,'smile'],[1850,'soft']], ...both([[0,24,-40],[180,25,-44,0,0,4],[340,19,-10,0,0,10],[1350,17,-6,0,0,10],[1650,0,0]], 30),
    head: [[150,0,-2,0,0,6],[400,0,4,0,0,-15],[760,0,3,0,0,-12],[960,0,-2,0,-60,3],[1200,0,-2,0,58,3],[1480,0,-1],[2100,0,0]], back: [[180,0,0,0,.95,1.06],[...pop(330,1)[1]],[...pop(330,1)[2]],[760,0,0]] }),
  // Past it. Looks between its feet, and then behind itself.
  miss: () => ({ ms: 2400, own: [0,2100], turn: [[0,22],[900,null]], pose: [[0,'stand'],[310,'crouch'],[1250,'sit']], hop: [[20,300,10]], face: [[0,'wide'],[320,'rest'],[520,'wide'],[2000,'soft']], ...both([[0,24,-40],[160,25,-44,0,0,4],[320,21,-8,0,0,4],[560,0,0]], 20),
    head: [[150,0,-2],[400,0,4,0,0,-16],[900,0,4,8,0,-18],[1180,0,-1,0,172,0],[1600,0,-1,0,172,0],[1880,0,0],[2350,0,0]], back: [[180,0,0,0,.95,1.06],[400,0,0,0,1.1,.85],[620,0,0,0,.97,1.04],[850,0,0]] }),
  // Wings out to stop. Just in time.
  brake: () => ({ ms: 1250, pose: [[0,'peer'],[110,'crouch'],[360,'sit']], face: [[0,'wide'],...blink(620,'wide'),[1000,'soft']], ...both([[0,20,-20],[150,25,-30,0,0,6],[420,22,-26,0,0,6],[700,0,0]], 20), head: [[0,2,1],[150,-3,0,-4,0,7],[400,-1,1],[900,0,0]], back: [[0,2,0],[150,-3,0,0,1.02,.96],[420,0,0]] }),
  // Up already? But that is what it has wings for. A few beats, and it lets itself be carried.
  lift: () => ({ ms: 1500, face: [[0,'wide'],[900,'soft'],[1250,'open']], ...flap(60, 4, 190, .62), head: [[80,0,-2,0,0,4],[500,0,0,7],[850,0,0,-5],[1300,0,0]] }),
  grip: () => owlReactions.brace(), // never climbs
  brace: () => ({ ms: 510, face: [[0,'wide'],[300,'squint']] }),
  // Let down gently: two beats of its wings to break the fall, and seated.
  soft: () => ({ ms: 1500, ...both([[0,20,-26],[140,21,-4,0,0,4],[300,20,-22,0,0,4],[440,18,-2,0,0,4],[700,0,0]], 20), back: [[70,0,0,0,1.08,.86],[260,0,0,0,.96,1.06],[450,0,0,0,1.02,.98],[650,0,0]], head: [[90,0,4,0,0,-4],[280,0,-3,0,0,6],[500,0,1],[1000,0,0]], face: [[0,'wide'],[220,'smile'],[1200,'soft']] }),
  // Thud. A ball of feathers, and the head goes round after the rest of it has stopped.
  firm: () => ({ ms: 2800, own: [0,2500], pose: [[0,'mope'],[420,'crouch'],[1750,'sit']], back: [[70,0,0,0,1.17,.7],[260,0,0,0,.95,1.08],[450,0,0,0,1.1,1],[1500,0,0,0,1.08,1.01],[1780,0,0,0,.97,1.03],[2100,0,0]], face: [[0,'rest'],[330,'wide'],[1500,'rest'],[1680,'wide'],[2300,'soft']], shed: [90,3,1,1],
    ...both([[0,20,-20],[90,24,-4,0,0,2],[500,21,0,0,0,2],[900,0,0]], 40), eyes: [[420,0,0],[560,2,0],[700,0,2],[840,-2,0],[980,0,-2],[1120,2,0],[1260,0,2],[1400,0,0]], shake: { at: 1520, ms: 420, power: 2.8, hz: 5.4 },
    head: [[80,0,6,0,0,-6],[300,0,-1],[500,2,1,16,6],[720,0,2,0,0,-8],[940,-2,1,-16,-6],[1160,0,0,0,0,7],[1350,1,1,9,3],[1520,0,0],[2700,0,0]] }),
  // Woken by your keys. The deeper it slept, the more of it goes up.
  keyWake: (nap = 'light') => {
    const deep = nap === 'dream' || nap === 'deep', early = nap === 'dozing', hold = nap === 'dream' ? 130 : deep ? 95 : early ? 30 : 55, peak = hold+(deep ? 170 : 135), ms = deep ? 1150 : early ? 760 : 900, high = deep ? 1 : .55
    return { ms, pose: [[0,'sleep'],[hold,'crouch'],[hold+80,'sit']], hop: deep ? [[hold+30,190,6]] : undefined, face: [[0,'rest'],[hold,'wide'],[ms-220,'track']], head: [[hold,0,1.5],[peak,0,deep ? -5 : -3,deep ? 7 : 3,0,8],[peak+190,0,2,0,0,-4],[ms,0,0]],
      back: [[hold,0,0,0,1.04,.95],[peak,0,0,0,.94,deep ? 1.12 : 1.06],[peak+170,0,0,0,1.05,.94],[ms-80,0,0]], ...early ? {} : { paw: [[hold,0,0],[peak,24*high,-36*high,0,0,4],[peak+220,0,0]], otherPaw: [[hold,0,0],[peak+20,24*high,-36*high,0,0,4],[peak+240,0,0]] }, shed: deep ? [peak,2,.9,.7] : undefined }
  },
  // So fast! Its head bobs from side to side to keep up.
  keys: () => ({ ms: 1230, face: [[0,'track'],[200,'wide'],[950,'focus']], head: [[150,2,1,7],[330,-2,1,-7],[510,2,1,7],[690,-2,1,-7],[870,1,1,4],[1230,0,0]] }),
  // And? Go on.
  pause: () => ({ ms: 1500, own: [0,1150], face: [[0,'track'],[300,'wide'],...blink(800,'wide'),[1200,'soft']], head: [[120,0,1,-5],[400,2,-5,36,3,2],[1000,2,-5,36,3,2],[1250,0,0,-3],[1500,0,0]] }),
  // On it: down for a breath, tall, and one firm nod.
  begin: () => ({ ms: 1350, oneWay: true, turn: [[70,-16],[850,null]], face: [[0,'track'],[130,'wide'],[620,'focus'],[950,'track']], back: [[130,0,0,0,1.08,.86],[350,0,0,0,.94,1.1],[560,0,0,0,.96,1.07],[700,0,0,0,1.05,.95],[1200,0,0]], ...both([[120,0,0],[330,13,-12,0,0,2],[520,0,0]]), head: [[130,0,4],[350,0,-4,0,0,8],[520,0,-4,0,0,8],[690,0,5,0,0,-15],[900,0,-1,0,0,3],[1250,0,0]] }),
  // Looks at the card, and then at you.
  wait: () => ({ ms: 1700, own: [0,1400], face: [[0,'alert'],...blink(760,'wide'),[1400,'soft']], eyes: [[150,0,0],[260,0,2.6],[700,0,2.6],[820,0,0]], head: [[250,0,2,0,0,-14],[700,0,2,0,0,-14],[920,1,-2,22,0,4],[1300,1,-2,22,0,4],[1650,0,0]] }),
  // Seen it. A slow blink and a nod.
  noted: () => ({ ms: 1100, oneWay: true, turn: [[40,-22],[760,null]], face: [[0,'track'],[200,'smile'],[820,'soft']], head: [[130,0,-2,0,0,6],[350,0,4,0,0,-15],[590,0,-1,0,0,2],[1000,0,0]], back: [[130,0,0],[350,0,0,0,1.04,.97],[650,0,0]] }),
  // Both eyes on what you write, and thinks with its head on one side.
  ponder: () => ({ ms: PONDER_MS, caret: true, face: [[0,'track'],[320,'alert'],[2200,'wide'],...blink(3900,'alert'),[5600,'sleepy'],[6300,'alert'],[7500,'soft']], head: [[1900,0,0],[2300,2,-4,32],[3800,2,-4,32],[4250,-2,-4,-30],[5900,-2,-4,-30],[6400,0,0]], back: [[5400,0,0],[5800,0,0,0,1.05,1.01],[6900,0,0,0,1.05,1.01],[7300,0,0]] }),
  // Three quick taps behind: twice round, it must be there somewhere. mascot.ts gives it 2.7 s.
  chase: () => ({ ms: 2700, own: [0,2500], face: [[0,'wide'],[1500,'rest'],[1660,'wide'],[2300,'soft']], head: [[100,0,0,0,-18],[560,0,0,0,180],[700,0,0,0,180],[1220,0,0,0,540],[1420,0,0,0,720],[1620,1,1,12,720],[1900,-1,0,-8,720],[2200,0,0,0,720],[2700,0,0,0,720]], back: [[1300,0,0],[1480,1.6,0,0,1.02,.98],[1700,-1.4,0],[1950,.6,0],[2200,0,0]], tail: [[60,0],[200,-14],[380,10],[560,0]] }),
  // A long press. Goes flat, the way young owls sleep, wings on the floor. mascot.ts moves on only while one is still
  // playing, so each lasts as long as the cat's.
  belly: () => ({ ms: 4200, own: [0,4000], pose: [[0,'crouch'],[180,'mope']], face: [[0,'wide'],[300,'squint'],[700,'smile']], ...spread(240, 4200, 13, 1, 6), back: [[90,0,0,0,.97,1.06],[330,0,0,0,1.14,.82],[560,0,0,0,1.06,.93],[900,0,0,0,1.09,.9],[2000,0,0,0,1.11,.94],[2900,0,0,0,1.09,.89],[4200,0,0,0,1.09,.9]], head: [[300,0,1],[800,1,0,8,0,3],[2000,-1,0,-8,0,3],[3200,1,0,7,0,2],[4200,0,0]] }),
  hug: () => ({ ms: 2600, own: [0,2500], pose: [[0,'mope']], face: [[0,'smile']], ...both([[0,13,1,0,0,6],[2600,13,1,0,0,6]]), swish: { at: 150, ms: 1300, power: 2.4, hz: 2 }, back: [[0,0,0,0,1.09,.9],[500,1.2,0,0,1.11,.93],[1000,-1.2,0,0,1.11,.89],[1600,0,0,0,1.09,.92],[2600,0,0,0,1.09,.9]], head: [[0,0,0],[400,2,0,15,0,3],[950,-2,0,-15,0,3],[1550,0,-.6,0,0,2],[2500,0,0]] }),
  laze: () => ({ ms: 5400, own: [0,5300], pose: [[0,'mope']], near: [[0,'smile'],[1900,'sleepy'],[2900,'smile']], far: [[0,'smile'],[1800,'rest'],[2900,'smile']], paw: [[0,13,1,0,0,6],[3000,13,1,0,0,6],[3250,16,-5,0,0,6],[3600,13,1,0,0,6],[5400,13,1,0,0,6]], otherPaw: [[0,13,1,0,0,6],[5400,13,1,0,0,6]], back: [[0,0,0,0,1.09,.9],[1300,0,0,0,1.11,.95],[2300,0,0,0,1.09,.89],[3600,0,0,0,1.11,.95],[5400,0,0,0,1.09,.9]], head: [[0,0,0],[1200,2,0,12,0,4],[2800,2,0,12,0,4],[3700,-1,0,-7],[5000,0,0]] }),
  // Up again, and every feather back in its place.
  upright: () => ({ ms: 1700, own: [0,1200], pose: [[0,'crouch'],[200,'sit']], face: [[0,'sleepy'],[240,'wide'],[430,'rest'],[950,'smile'],[1450,'soft']], ...both([[0,10,0],[300,0,0]], 20), back: fluff(300, 850, .9), shake: { at: 440, ms: 440, power: 2.8, hz: 5.4 }, head: [[200,0,2],[400,0,-2,0,0,5],[1000,0,1],[1600,0,0]], shed: [560,1,.9,.7] }),
}

const owlGreetings: Moves['greetings'] = {
  playful: flutter,
  // Rubbed by the ears: the head goes round and round in the hand.
  nuzzle: { ms: 1700, own: [120,1450], head: [[130,1,1,4],[340,4,-1,24,0,4],[620,3,2,14,0,-4],[900,4.5,-1,27,0,5],[1200,3,1,11],[1650,0,0]], face: [[0,'soft'],[170,'smile'],[1450,'soft']], back: [[330,2,0,0,1.04,1.01],[900,2.2,0,0,1.05,1.01],[1500,0,0]] },
  // Glad to see you: bobs up and down, and says so.
  cheek: { ms: 2000, own: [0,1650], face: [[0,'wide'],[230,'smile'],[1700,'soft']], tongue: hoot(330, 720), back: [[90,0,0,0,1.05,.93],[300,0,0,0,.97,1.05],[500,0,0,0,1.05,.94],[700,0,0,0,.97,1.05],[900,0,0,0,1.04,.95],[1200,0,0]], head: [[90,0,2],[300,2,-2,16,0,5],[500,0,2],[700,-2,-2,-16,0,5],[900,0,2],[1150,1,-1,9,0,4],[1600,0,0]], ...both([[120,0,0],[300,9,-8,0,0,2],[500,2,0],[700,9,-8,0,0,2],[950,0,0]]) },
  // Measures your finger: left eye, right eye, up, down. An owl has to, its eyes do not move.
  sniff: { ms: 1900, face: [[0,'track'],[150,'wide'],[1350,'smile'],[1650,'soft']], head: [[150,4,0,0],[330,4,0,8],[500,-3,0,-8],[680,1,-4,0,0,2],[860,1,5,0,0,-2],[1040,4,0,10],[1250,0,0,0,0,4],[1800,0,0]], back: [[150,1,0],[330,1.4,0],[500,-1,0],[1040,1.2,0],[1400,0,0]] },
  // Lays a wing in your hand.
  knead: { ms: 2000, own: [0,1600], face: [[0,'track'],[200,'wide'],[560,'smile'],[1650,'soft']], paw: [[120,0,0],[330,23,-25,0,0,13],[470,22,-19,0,0,13],[760,22,-24,0,0,13],[920,22,-19,0,0,13],[1300,22,-19,0,0,13],[1600,0,0]], back: [[120,0,0],[360,-1.4,0,-2],[1300,-1.4,0,-2],[1650,0,0]], head: [[120,0,1],[380,2,-1,13,10,2],[1300,2,-1,13,10,2],[1700,0,0]] },
}
const owlPulses: Moves['pulses'] = {
  yawn: { ms: 1250, own: [0,1050], face: [[0,'droopy'],[190,'rest'],[1250,'rest']], tongue: [[170,1],[780,0]], head: [[160,0,2,0,0,-3],[380,0,-2,-7,0,14],[700,0,-2,5,0,12],[960,0,2,0,0,-4],[1250,0,0]], back: [[160,0,0],[420,0,0,0,1.07,1.02],[720,0,0,0,1.07,1.02],[1050,0,0]] },
  typing: { ms: 620, face: [[0,'track']], head: [[160,1,2,5,0,-3],[320,0,0],[480,-1,2,-5,0,-3],[620,0,0]] },
  listening: { ms: 1700, own: [0,1400], face: [[60,'wide'],...blink(900,'wide'),[1400,'soft']], head: [[120,0,1,-5],[380,2,-5,38,3],[1200,2,-5,38,3],[1420,0,0,-2],[1700,0,0]] },
  // Sinks under the hand, all feathers out, and comes up into it again.
  affection: { ms: 2700, own: [80,2400], face: [[0,'soft'],[150,'squint'],[300,'smile'],[2400,'soft']], head: [[170,0,3,0,0,-6],[460,2,-1,14,0,7],[850,0,2,-2,0,-2],[1200,-2,-1,-14,0,8],[1600,0,2,3,0,-1],[1950,2,-1,13,0,7],[2650,0,0]],
    back: [[170,0,0,0,1.08,.94],[460,1,0,0,1.06,1.02],[850,0,0,0,1.09,.97],[1200,-1,0,0,1.06,1.02],[1600,0,0,0,1.09,.97],[1950,1,0,0,1.06,1.02],[2600,0,0]] },
  'context-menu': { ms: 620, face: [[0,'wide']], head: [[170,0,-1,-15],[360,0,0,8],[620,0,0]] },
  // Sinks into its feathers, and now and then the head turns to see whether anything has changed.
  bored: { ms: 6400, own: [0,6400], face: [[0,'sleepy'],[3000,'droopy'],[4900,'sleepy']], back: [[300,0,0],[900,0,0,0,1.06,.98],[6400,0,0,0,1.06,.98]], head: [[400,0,0],[1000,0,3,6],[1700,0,3,6],[2050,0,3,0,-62],[3100,0,3,0,-62],[3500,0,3,0,58],[4700,0,3,0,58],[5100,0,3,-6],[6400,0,3,-6]] },
  // The toy is out. Low, and the head draws circles to find out how far away it is.
  stalk: { ms: 900, face: [[0,'wide']], pose: [[0,'crouch'],[760,'sit']], head: [[140,3,0,7],[280,0,-3],[420,-3,0,-7],[560,0,3],[700,2,0,5],[900,0,0]] },
  brushed: { ms: 430, near: [[0,'rest'],[220,'soft']], ear: [[110,-14],[250,8],[430,0]], head: [[110,-1.4,1,-6],[280,.5,0,2],[430,0,0]] },
  // Helps: reads it line by line, its whole head going along.
  work: { ms: 1800, face: [[0,'track'],...blink(700,'track'),[1500,'soft']], head: [[200,-1,2,0,-20,-11],[620,1,2,0,20,-11],[780,-1,3,0,-20,-15],[1200,1,3,0,20,-15],[1450,0,-1,0,0,3],[1800,0,0]] },
}

// ————— While a task goes on —————
function stance(state: Stance, knocks = 0, again = false): Clip {
  // On watch: tall, eyes on the work. Now and then it looks to the left and to the right, or nods at what it sees.
  if (state === 'running') {
    const base: Clip = { ms: FOREVER, face: [[0,'track']], back: [[0,0,0],[420,0,0,0,.96,1.06]] }
    if (!again) return { ...base, head: [[0,0,0],[420,0,-1]] }
    return Math.random() < .6 ? { ...base, face: [[0,'track'],[560,'rest'],[660,'track']], head: [[0,0,-1],[200,0,-1,0,-58],[560,0,-1,0,-58],[780,0,-1,0,62],[1200,0,-1,0,62],[1420,0,-1]] }
      : { ...base, head: [[0,0,-1],[220,1,-2,22],[700,1,-2,22],[900,0,3,0,0,-12],[1100,0,-1]] }
  }
  // One wing up and its head on one side: may I? Each time it asks again it waves and hoots.
  if (state === 'waiting') {
    const t = again ? 0 : 200, at = t+380, asks = list(knocks).map(i => at+i*420)
    return { ms: FOREVER, own: [0,FOREVER], oneWay: true, turn: [[0,-14]], face: [[0,'wide']], tongue: hoot(...asks.map(l => l+60)), head: [[t,0,1,-4],[t+330,1,-2,20,6,3],...asks.flatMap((l): Beat[] => [[l+130,1,-3,26,6,6],[l+300,1,-2,20,6,3]])],
      paw: [...again ? [] : [[t,0,0] as Beat],[t+(again ? 0 : 260),23,-35,0,0,5],...asks.flatMap((l): Beat[] => [[l+130,14,-43,0,0,5],[l+290,24,-33,0,0,5],[l+400,23,-35,0,0,5]])], back: [[t,0,0],[t+330,-1,0,-2]] }
  }
  // The air goes out of it: low, wings hanging, the head between its shoulders.
  if (state === 'failed') {
    const t = again ? 0 : 620
    return { ms: FOREVER, own: [0,FOREVER], oneWay: true, pose: [[0,'mope']], turn: [[0,-26]], face: [[0,'droopy'],[t,'sorry']], worry: [[t*.4,0],[t,1]], eyes: [[t,0,0],[t+420,.3,-1.5]], ear: [[t*.5,0],[t,34]], otherEar: [[t*.5,0],[t,34]],
      ...both([[t*.5,0,0],[t,5,0,0,0,7]]), back: again ? [[0,0,0,0,1.04,.94]] : [[60,0,0,0,.97,1.05],[420,0,0,0,1.09,.87],[t+200,0,0,0,1.04,.94]], head: [[t,0,0,9,0,-4]] }
  }
  // Done, while motion is reduced: one picture with both wings up.
  return { ms: FOREVER, own: [0,FOREVER], oneWay: true, turn: [[0,-12]], face: [[0,'smile']], ...both([[0,24,-38,0,0,4]]), head: [[0,0,-2,6,0,5]], back: [[0,0,0,0,.97,1.04]] }
}
// Pulls itself together, shakes it off and is there again.
const recover = (): Clip => ({ ms: 2400, own: [0,1800], oneWay: true, pose: [[0,'mope'],[460,'crouch'],[640,'sit']], turn: [[0,-26],[1300,null]], worry: [[0,1],[300,1],[800,0]], ear: [[0,34],[400,34],[750,-6],[1000,0]], otherEar: [[0,34],[440,34],[800,-6],[1050,0]], ...both([[0,5,0,0,0,7],[500,0,0]], 20),
  eyes: [[0,.3,-1.5],[400,0,0]], face: [[0,'sorry'],[320,'rest'],[640,'wide'],[820,'rest'],[1400,'soft']], back: [[0,0,0,0,1.04,.94],[480,0,0],...fluff(700, 1200, .9).slice(1)], shake: { at: 840, ms: 420, power: 2.3, hz: 5.4 }, head: [[0,0,0,9,0,-4],[500,0,2],[760,0,-2,0,0,6],[1300,0,1],[1800,0,0]] })

// ————— Pleased. Drawn once when it begins, as in party.ts —————
type Idea = 'beat' | 'soar' | 'round' | 'song' | 'sway' | 'bow'
const owlIdeas: Record<Idea, (joy: number, slow: number) => Clip> = {
  /** Cannot sit still: wings up and down, hopping along with them. */
  beat: (joy, slow) => {
    const n = 2+Math.round(joy*2), ms = 300*slow, end = 130+n*ms
    return { ms: end+1000, turn: [[0,-20],[end+450,null]], ...flap(130, n, ms), hop: list(n).map(i => [150+i*ms,ms*.8,4+4*joy]), face: [[0,'wide'],[240,'smile'],[end+650,'soft']], tongue: hoot(...list(n).map(i => 200+i*ms)),
      head: [[110,0,3],...list(n).map((i): Beat => [130+(i+.5)*ms,0,-2,i % 2 ? -9 : 9,0,7]),[end+150,0,3],[end+380,0,-1,7,0,4],[end+900,0,0]], back: [[110,0,0,0,1.07,.9],[290,0,0,0,.98,1.03],[end-40,0,0],...pop(end,.8).slice(1)] }
  },
  /** Right off the ground, a turn of the head up there, and down with a thump. */
  soar: (joy, slow) => {
    const n = 4+Math.round(joy), ms = 225*slow, up = 210, land = up+n*ms, high = 20+5*joy
    return { ms: land+1250, turn: [[0,-20],[land+500,null]], pose: [[0,'crouch'],[190,'stand'],[land,'crouch'],[land+200,'sit']], ...flap(120, n, ms), hop: [[up,n*ms,high]], face: [[0,'focus'],[200,'wide'],[land-200,'smile'],[land+850,'soft']], tongue: hoot(land+330),
      head: [[150,0,3],[330,0,-2,0,0,6],[land,0,0],[land+90,0,5,0,0,-6],[land+300,0,-2,0,0,6],[land+620,1,-1,17,0,3],[land+1150,0,0]], back: pop(land,1.1) }
  },
  /** The head goes all the way round, and the wings go up when it is back. Ta-da. */
  round: (joy, slow) => {
    const turns = joy > .8 ? 2 : 1, end = 200+turns*620*slow, far = turns*360, shut = end+500+300*joy
    return { ms: shut+750, turn: [[0,-16],[shut+100,null]], face: [[0,'focus'],[180,'wide'],[end,'smile'],[shut+350,'soft']], head: [[0,0,0],[170,0,2,0,-26,-3],[end,0,-2,0,far,7],[end+200,0,-1,8,far,5],[shut,0,-1,-6,far,5],[shut+500,0,0,0,far],[shut+750,0,0,0,far]], ...spread(end-130, shut, 24, -38), tongue: hoot(end+120),
      back: [[150,0,0,0,1.06,.92],[end-150,0,0,0,.98,1.02],[end+60,0,0,0,.95,1.08],[shut,0,0,0,.97,1.04],...pop(shut+60,.5).slice(1)] }
  },
  /** Hu, hu, hu-hu: a song, chest out, eyes shut. */
  song: (joy, slow) => {
    const n = 3+Math.round(joy*2), ms = 330*slow, end = 220+n*ms, at = list(n).map(i => 220+i*ms)
    return { ms: end+900, turn: [[0,-24],[end+350,null]], face: [[0,'soft'],[190,'smile'],[end+500,'soft']], tongue: hoot(...at), head: [[130,0,2],...at.flatMap((t, i): Beat[] => [[t+90,0,-3,i % 2 ? -12 : 12,0,10],[t+250,0,.6,i % 2 ? -7 : 7,0,1]]),[end+200,0,-1,0,0,4],[end+800,0,0]],
      back: [[130,0,0,0,1.02,.96],...at.flatMap((t): BackBeat[] => [[t+90,0,0,0,1.09,1.02],[t+250,0,0,0,1.02,.99]]),[end+350,0,0]], ...both([[150,0,0],...at.flatMap((t): Beat[] => [[t+90,10,-9,0,0,2],[t+250,4,-2,0,0,2]]),[end+250,0,0]], 30) }
  },
  /** From one foot to the other, a wing out on each side in turn. */
  sway: (joy, slow) => {
    const n = 4+Math.round(joy*2), ms = 330*slow, end = 150+n*ms
    const wing = (odd: number) => [[150,0,0] as Beat, ...list(n).map((i): Beat => i%2 === odd ? [150+(i+.5)*ms,24,-30-6*joy,0,0,4] : [150+(i+.5)*ms,3,-1,0,0,2]), [end+260,0,0] as Beat]
    return { ms: end+850, turn: [[0,-14],[end+350,null]], paw: wing(0), otherPaw: wing(1), face: [[0,'wide'],[230,'smile'],[end+500,'soft']], wag: { at: 150, ms: n*ms, power: 2.6, hz: 500/ms }, head: [[110,0,2],...list(n).map((i): Beat => [150+(i+.5)*ms, i % 2 ? 2 : -2, -1, i % 2 ? 17 : -17, 0, 4]),[end+200,0,-1,0,0,4],[end+780,0,0]],
      back: [[110,0,0,0,1.06,.92],...list(n).map((i): BackBeat => [150+(i+.5)*ms, i % 2 ? 1.6 : -1.6, 0, i % 2 ? 3 : -3, .98, 1.03]),...pop(end,.6).slice(1)] }
  },
  /** A bow, one wing out and one across its chest. At your service. */
  bow: (joy, slow) => {
    const deep = 430*slow, up = deep+(420+260*joy)*slow
    return { ms: up+1100, turn: [[0,-18],[up+550,null]], pose: [[0,'sit'],[190,'peer'],[up,'sit']], face: [[0,'soft'],[230,'smile'],[up+750,'soft']], paw: held(170, up, 24, -20, 2), otherPaw: [[170,0,0],[deep,2,-7,0,0,24],[up,2,-7,0,0,24],[up+300,0,0]],
      head: [[150,0,-3,0,0,8],[deep,0,2,7,0,-13],[up,0,2,7,0,-13],[up+260,0,-3,0,0,8],[up+520,0,0,9,0,3],[up+1000,0,0]], back: [[150,0,0,0,.97,1.05],[deep,0,0,0,1.05,.9],[up,0,0,0,1.05,.9],[up+260,0,0,0,.96,1.07],[up+460,0,0,0,1.02,.98],[up+700,0,0]] }
  },
}
for (const [name, idea] of Object.entries(owlIdeas)) owlActs['glad-'+name] = { oneWay: true, ...idea(1, 1), own: [0, FOREVER] }
const party = partyOf(owlIdeas, { any: Object.keys(owlIdeas) as Idea[], small: ['song', 'sway', 'bow', 'beat'], big: ['soar', 'round', 'beat', 'sway'] }, { oneWay: true })

export const owlMoves: Moves = {
  reactions: owlReactions, greetings: owlGreetings, pulses: owlPulses, stance, recover, party, fidget,
  // While it works along, a look round every now and then. A question is repeated ever more rarely, like the cat's.
  patience: (state, knocks) => state === 'running' ? between(8000, 13_000) : patience(state, knocks),
}
