// What a fish does, as offsets on top of the way it hangs in the water. Drawn by fishStage.ts, timed by mascot.ts like the other pets.
import type { Reaction } from './reactions.ts'
import type { Greeting } from './clips.ts'
import { patience as pats } from './stances.ts'
import { PONDER_MS } from '../scenes.ts'
import type { Outfit } from './fish.ts'

/** `front` turns the face towards you, never all the way. The angles are in degrees, everything else is what fish.ts calls it. */
export const channels = ['x', 'y', 'yaw', 'pitch', 'roll', 'front', 'amp', 'pace', 'stroke', 'puff', 'stretch', 'fold', 'bend', 'open', 'arc', 'worry', 'jaw', 'smile', 'gx', 'gy'] as const
export type Channel = typeof channels[number]
/** These change sides with the side the move is for. */
export const sided = new Set<Channel>(['x', 'yaw', 'roll', 'bend', 'gx'])
export const angles = new Set<Channel>(['yaw', 'pitch', 'roll'])
export type Move = {
  ms: number
  keys?: Partial<Record<Channel, [ms: number, value: number][]>>
  /** Beats per second, how far, and from when to when. */
  waves?: Partial<Record<Channel, [hz: number, power: number, from: number, to: number]>>
  /** When it lets go of bubbles, and of how many. */
  bubbles?: [ms: number, count: number][]
  /** From when and for how long it blows, if it can. */
  spout?: [from: number, ms: number]
  /** So many times around, how wide, and from when to when. */
  circle?: { turns: number, wide: number, from: number, to: number }
}
type Keys = [number, number][]
/** There, hold, and back again. */
const hold = (value: number, from: number, there: number, until: number, back: number): Keys => [[from,0],[there,value],[until,value],[back,0]]
/** Eyes shut with laughter, mouth open. */
const laugh = (from: number, until: number, jaw = .8) => ({ open: hold(-1,from,from+90,until,until+130), arc: hold(-2,from,from+40,until+100,until+140), jaw: hold(jaw,from,from+130,until-60,until+140) })
/** Eyes shut and content. */
const content = (from: number, until: number) => ({ open: hold(-1,from,from+140,until,until+160), arc: hold(-2,from,from+60,until+130,until+170) })

const wiggle: Move = { ms: 1700, spout: [420,520], keys: { front: hold(.8,0,360,1200,1700), y: [[0,0],[420,6],[1150,4],[1700,0]], amp: hold(.9,0,300,1150,1700), pace: hold(.9,0,300,1150,1700), fold: hold(-.4,0,360,1150,1700), ...laugh(200,1200) }, waves: { bend: [1.7,.22,80,1600], roll: [1.7,5,160,1600] } }
const kiss: Move = { ms: 1500, keys: { front: hold(1,0,320,1100,1500), stretch: [[0,0],[330,.07],[430,-.05],[620,.07],[720,-.05],[900,0]], jaw: [[260,0],[350,.62],[440,.1],[560,.1],[650,.66],[750,0]], y: [[0,0],[330,3],[900,2],[1400,0]] }, bubbles: [[400,1],[700,2]] }
const lap: Move = { ms: 2300, circle: { turns: 1, wide: 17, from: 0, to: 2150 }, keys: { y: [[0,0],[1000,7],[2100,0]], amp: hold(.6,60,420,1500,2200), pace: hold(.8,60,420,1500,2200), ...laugh(1500,2000,.5) } }
/** Down, and up again in one long curve. */
const swoop: Move = { ms: 2100, keys: { y: [[0,0],[520,-15],[1240,21],[2100,0]], x: [[0,0],[520,7],[1240,14],[2100,0]], amp: [[0,0],[420,-.3],[620,1.1],[1150,.8],[1600,0]], pace: [[0,0],[420,-.2],[620,1.2],[1150,.8],[1600,0]], fold: [[0,0],[420,.4],[1200,-.5],[2100,0]], ...laugh(1050,1700,.6) }, bubbles: [[640,2],[1240,1]] }
/** Only for those with spines. */
const balloon: Move = { ms: 1900, keys: { puff: [[0,0],[120,-.06],[380,.36],[520,.29],[660,.32],[1350,.32],[1520,.05],[1640,-.04],[1900,0]], front: hold(.7,0,320,1400,1800), jaw: [[1340,0],[1430,.75],[1620,.2],[1760,0]], smile: hold(-1.5,120,300,1300,1500), amp: hold(-.5,120,360,1300,1600), y: [[0,0],[400,6],[1350,5],[1600,0]] }, waves: { roll: [2.2,6,380,1400] }, bubbles: [[1420,4]] }
const nuzzle: Move = { ms: 1200, keys: { roll: hold(13,0,320,760,1200), front: hold(.5,0,320,760,1200), x: hold(6,0,320,760,1200), ...content(120,860) } }
/** Bent like a C and away. */
const flinch: Move = { ms: 1700, keys: { x: [[0,0],[90,2],[380,-15],[1000,-12],[1700,0]], y: [[0,0],[380,5],[1500,0]], puff: [[0,0],[120,.13],[900,.08],[1400,0]], jaw: hold(.6,0,90,560,900), smile: hold(-2,0,90,1000,1500), bend: [[0,0],[100,.34],[320,-.18],[620,0]], amp: hold(1,90,200,460,900), pace: hold(1.6,90,200,460,900), fold: [[0,0],[120,.6],[700,-.3],[1500,0]] }, bubbles: [[90,2]] }
/** A ripple from the head to the tail. */
const shiver = (ms: number, power = 1.3): Move => ({ ms, keys: { fold: hold(-.35,0,220,ms-420,ms), y: [[0,0],[ms*.35,5],[ms,0]], amp: hold(power,0,220,ms*.55,ms*.9), pace: hold(1.7,0,220,ms*.5,ms*.9), open: hold(-.75,0,120,ms*.5,ms*.8) }, waves: { roll: [2.4,5,60,ms*.9] }, bubbles: [[ms*.3,2]] })
const yawn: Move = { ms: 1500, keys: { jaw: hold(1.05,120,460,900,1240), open: hold(-1,160,420,1000,1280), pitch: hold(13,60,460,900,1400), stretch: hold(.09,60,460,900,1400), fold: hold(-.5,60,460,900,1400) }, bubbles: [[1100,1]] }
/** Up in one go, and down again without hurry. */
const leap: Move = { ms: 2700, spout: [700,480], keys: { x: [[0,0],[330,-3],[900,9],[1700,13],[2700,0]], y: [[0,0],[330,-11],[860,38],[2150,-1],[2700,0]], pitch: [[0,0],[300,-6],[620,22],[960,0],[1500,-20],[2150,0]], stretch: [[0,0],[330,-.05],[620,.08],[900,0]], amp: [[260,0],[420,1],[760,1],[1200,.5],[1900,.5],[2500,0]], pace: [[260,0],[420,1.5],[760,1.5],[1200,.6],[1900,.6],[2500,0]], fold: [[200,0],[600,.5],[1000,-.5],[2000,-.2],[2700,0]], ...laugh(620,1900,.9) }, bubbles: [[380,3],[2150,2]] }
const proud: Move = { ms: 2200, spout: [900,700], circle: { turns: 1, wide: 14, from: 0, to: 1800 }, keys: { y: [[0,0],[900,16],[1700,2],[2200,0]], fold: hold(-.7,300,900,1800,2200), amp: hold(.5,100,400,1200,1800), pace: hold(.7,100,400,1200,1800), ...laugh(1100,1950,.9) }, bubbles: [[500,2],[1300,2]] }
/** Up in a wide bow, around at the top and down again. */
const arch: Move = { ms: 2900, spout: [1150,800], circle: { turns: 1, wide: 24, from: 380, to: 2300 }, keys: { y: [[0,0],[340,-12],[1250,39],[2250,-6],[2900,0]], pitch: [[0,0],[340,-6],[760,18],[1250,0],[1800,-16],[2350,0]], amp: hold(.9,280,460,1100,1900), pace: hold(1.4,280,460,1100,1900), fold: [[240,0],[600,.4],[1250,-.7],[2300,-.4],[2900,0]], ...laugh(1150,2600,1) }, bubbles: [[380,3],[1250,2],[2250,4]] }
const spiral: Move = { ms: 3700, spout: [1500,1200], circle: { turns: 2, wide: 17, from: 0, to: 3150 }, keys: { y: [[0,0],[300,-11],[1700,36],[2100,35],[3150,-5],[3700,0]], amp: hold(.7,200,500,2100,3000), pace: hold(1.1,200,500,2100,3000), fold: [[300,0],[1400,-.6],[3100,-.5],[3700,0]], ...laugh(1500,3350,1) }, bubbles: [[330,3],[1100,2],[2000,2],[3100,4]] }

const parties = { small: [leap, proud, wiggle], big: [arch, spiral] }
let last: Move | null = null
/** Never the same one twice in a row. */
export function party(size?: 'small' | 'big') {
  const pool = (size ? parties[size] : [...parties.small, ...parties.big]).filter(move => move !== last)
  return last = pool[Math.floor(Math.random()*pool.length)]
}

const greetings: Record<Exclude<Greeting, 'delighted'>, Move> = { cheek: wiggle, sniff: kiss, knead: lap, playful: swoop, nuzzle }
/** Only for those with a blowhole: a deep breath, and out with it. */
const blow: Move = { ms: 2100, spout: [560,760], keys: { puff: [[0,0],[440,.09],[600,-.04],[1100,0]], stretch: [[0,0],[440,-.05],[640,.05],[1200,0]], y: [[0,0],[440,-7],[760,5],[1500,3],[2100,0]], pitch: [[0,0],[440,-7],[760,8],[1500,6],[2100,0]], fold: hold(-.4,300,640,1400,2100), ...laugh(620,1560,.6) } }
const special: Partial<Record<Outfit['extra'], typeof greetings>> = { spines: { ...greetings, knead: balloon }, spout: { ...greetings, cheek: blow, sniff: blow } }
export const greetingsOf = (extra: Outfit['extra']) => special[extra] ?? greetings

const cuddle: Move = { ms: 60000, keys: { roll: [[0,0],[500,11]], front: [[0,0],[500,.5]], y: [[0,0],[700,-3]], amp: [[0,0],[500,-.45]], pace: [[0,0],[500,-.4]], fold: [[0,0],[600,-.3]], open: [[120,0],[380,-1]], arc: [[120,0],[260,-2]] } }
const look = (ms: number, gx: number, gy = 0): Move => ({ ms, keys: { gx: hold(gx,0,90,ms-220,ms), gy: hold(gy,0,90,ms-220,ms) } })
const deep = (nap?: string) => nap === 'deep' || nap === 'dream'
export const reactions: Record<Exclude<Reaction, 'done' | 'triumph'>, (nap?: string) => Move> = {
  stand: () => ({ ms: 1500, keys: { y: hold(13,0,320,1050,1500), pitch: hold(20,0,320,1000,1500), stretch: hold(.05,0,320,1000,1500) } }),
  extend: () => ({ ...yawn, ms: 1700 }),
  rouse: nap => deep(nap) ? shiver(1500) : { ms: 1200, keys: { y: [[0,0],[260,6],[1000,0]], front: hold(.5,120,420,880,1200), fold: hold(-.4,60,300,700,1100) } },
  shake: () => shiver(1700, 1.7),
  nest: () => ({ ms: 2300, circle: { turns: 1, wide: 11, from: 0, to: 2200 }, keys: { y: hold(-9,0,1200,1900,2300), open: hold(-.3,200,500,1700,2200) } }),
  nod: () => ({ ms: 2300, keys: { open: [[0,0],[700,-.8],[1250,-.95],[1400,0]], y: [[0,0],[1250,-11],[1450,3],[1900,0]], pitch: [[0,0],[1250,-19],[1430,5],[1900,0]], amp: hold(-.7,0,700,1250,1500), pace: hold(-.6,0,700,1250,1500) } }),
  groom: () => shiver(1300),
  dream: () => ({ ms: 2600, keys: { pace: hold(1.1,200,500,1500,2300), amp: hold(.7,200,500,1500,2300), jaw: [[600,0],[720,.4],[900,0],[1300,0],[1420,.4],[1600,0]] }, bubbles: [[700,1],[1400,1]] }),
  lean: () => ({ ms: 900, keys: { roll: hold(12,0,220,600,900), x: hold(3,0,220,600,900) } }),
  peek: () => ({ ms: 900, keys: { front: hold(.8,0,240,600,900) } }),
  trust: () => nuzzle, cheek: () => nuzzle,
  flinch: () => flinch,
  back: () => wiggle,
  tail: () => ({ ms: 1200, keys: { bend: [[0,0],[220,.34],[560,-.26],[860,.10],[1200,0]], amp: hold(.6,0,220,600,1200), gx: hold(1.4,0,120,700,1050) }, bubbles: [[240,1]] }),
  startle: () => ({ ms: 1000, keys: { x: [[0,0],[100,-9],[600,-7],[1000,0]], y: [[0,0],[110,6],[600,0]], puff: [[0,0],[110,.11],[500,.06],[900,0]], fold: hold(-.6,0,100,500,900), jaw: hold(.45,0,90,420,640) }, bubbles: [[90,2]] }),
  return: () => ({ ms: 1100, spout: [240,380], keys: { y: [[0,0],[240,9],[520,-2],[900,0]], front: hold(.6,0,260,760,1100), ...laugh(200,700,.5) } }),
  search: () => ({ ms: 2300, keys: { yaw: [[0,0],[520,12],[1000,12],[1650,-14],[1900,-14],[2300,0]], x: [[0,0],[620,9],[1000,9],[1650,-10],[1900,-10],[2300,0]], gx: [[0,0],[240,1.2],[1000,1],[1250,-1.2],[1900,-1],[2300,0]] } }),
  pass: () => look(700, 1.3), hesitate: () => look(620, .8, -.6),
  spring: () => ({ ms: 620, keys: { y: [[0,0],[130,-8],[400,24],[620,16]], pitch: [[0,0],[130,-10],[360,34],[620,16]], stretch: [[0,0],[130,-.07],[360,.10],[620,0]], jaw: [[200,0],[380,.8],[620,.5]] } }),
  caught: () => ({ ms: 1300, keys: { y: [[0,14],[800,0]], jaw: [[0,.6],[120,0],[260,.4],[380,0],[520,.4],[640,0]], ...content(150,900) } }),
  miss: () => ({ ms: 1300, keys: { y: [[0,14],[760,-2],[1150,0]], roll: hold(15,200,460,900,1300), worry: hold(.5,200,460,900,1300) } }),
  brake: () => ({ ms: 800, keys: { x: [[0,0],[160,7],[600,0]], pitch: [[0,0],[140,16],[600,0]], fold: hold(-.7,0,110,400,800) } }),
  lift: () => ({ ms: 420, keys: { jaw: hold(.3,0,90,240,420), puff: [[0,0],[110,.06],[400,0]] }, bubbles: [[60,3]] }),
  grip: () => ({ ms: 200 }), brace: () => ({ ms: 200 }),
  soft: () => ({ ms: 700, keys: { fold: hold(-.4,0,120,400,700), open: hold(-.8,0,60,190,330) }, bubbles: [[40,2]] }),
  firm: () => ({ ms: 1500, keys: { fold: hold(-.6,0,120,500,900), open: hold(-1,0,60,320,520) }, waves: { bend: [2.2,.2,500,1400], roll: [2.2,5,560,1440] }, bubbles: [[30,5]] }),
  keyWake: () => ({ ms: 1050, keys: { y: [[0,0],[200,8],[800,0]], fold: hold(-.5,0,150,500,900), jaw: hold(.35,0,90,300,460) }, bubbles: [[60,2]] }),
  keys: () => ({ ms: 1100, keys: { amp: hold(.6,0,160,800,1100), pace: hold(.9,0,160,800,1100) }, waves: { y: [1.8,3,60,1080] } }),
  pause: () => look(900, .3, .9),
  begin: () => ({ ms: 1020, keys: { stretch: [[0,0],[170,-.09],[390,.09],[700,0]], y: [[0,0],[170,-5],[420,8],[1020,0]], amp: hold(1.2,120,260,640,1020), pace: hold(1.4,120,260,640,1020) }, bubbles: [[190,3]] }),
  wait: () => ({ ms: 900, keys: { pitch: hold(-13,0,240,560,900), gy: hold(-1.2,0,120,560,900) } }),
  noted: () => ({ ms: 1150, keys: { pitch: [[0,0],[190,-21],[380,5],[570,-17],[800,0]], y: [[0,0],[190,-3],[380,2],[570,-3],[800,0]], front: hold(.45,0,200,800,1150), ...content(160,800) } }),
  lick: () => ({ ms: 1100, keys: { jaw: [[100,0],[220,.45],[360,.05],[520,.45],[660,0]], front: hold(.5,0,240,760,1100) }, bubbles: [[240,1],[540,1]] }),
  farewell: () => ({ ms: 1300, keys: { stroke: hold(1.8,0,160,900,1300), roll: hold(-9,0,220,900,1300), gx: hold(1.2,0,120,900,1300) } }),
  curious: () => ({ ms: 1500, keys: { roll: hold(12,0,380,1050,1500), front: hold(.55,0,380,1050,1500), stretch: hold(.03,0,260,1100,1500) } }),
  ponder: () => ({ ms: PONDER_MS, keys: { gy: hold(1.1,0,400,7400,8000), pitch: hold(9,0,600,7300,8000), pace: hold(-.4,0,600,7300,8000), roll: hold(5,0,900,7300,8000) }, bubbles: [[1500,1],[3600,1],[5900,1]] }),
  chase: () => ({ ms: 2700, circle: { turns: 1, wide: 7, from: 0, to: 2500 }, keys: { bend: hold(.30,120,520,2000,2500), amp: hold(.4,120,400,2000,2600), pace: hold(1.3,120,400,2000,2600), jaw: hold(.5,160,460,1900,2300) }, bubbles: [[500,1],[1100,1],[1700,1]] }),
  // Held under a finger it leans into the hand, shuts its eyes and lets itself drift.
  belly: () => cuddle, hug: () => cuddle, laze: () => cuddle,
  upright: () => ({ ms: 1200, spout: [300,380], keys: { y: [[0,0],[420,7],[1200,0]], amp: hold(.7,0,200,560,1200), pace: hold(.8,0,200,560,1200), fold: hold(-.4,0,300,700,1200) }, bubbles: [[200,2]] }),
}

export const pulses = {
  yawn, bored: { ms: 6400, keys: { pace: hold(-.45,0,900,5600,6400), amp: hold(-.35,0,900,5600,6400), open: hold(-.28,0,900,5600,6400), gx: [[0,0],[1400,.7],[2600,.7],[3400,-.8],[5000,-.8],[6000,0]] } },
  typing: look(620, 0, -.7), listening: { ms: 1360, keys: { front: hold(.5,0,240,1000,1360), roll: hold(9,0,240,1000,1360) } },
  /** Stroked. */
  affection: { ms: 1650, keys: { roll: hold(12,0,380,1200,1650), front: hold(.45,0,380,1200,1650), ...content(160,1300) }, waves: { x: [.9,4,100,1600] } },
  startle: { ms: 420, keys: { fold: hold(-.4,0,90,240,420) } },
} satisfies Record<string, Move>

/** While a task goes on, now and then: a turn of the tank while working, a tap on the card, a sigh. */
export const reminders: Record<'running' | 'waiting' | 'failed', Move> = {
  running: { ms: 2500, circle: { turns: 1, wide: 18, from: 0, to: 2350 }, keys: { y: [[0,0],[1200,7],[2400,0]] }, bubbles: [[500,1],[1400,1]] },
  // Two taps with the nose, then a look at you.
  waiting: { ms: 2500, keys: { y: [[0,0],[190,9],[310,-4],[480,7],[600,-4],[860,5],[2050,5],[2500,0]], pitch: [[0,0],[190,8],[310,-3],[480,7],[600,-3],[860,22],[2050,22],[2500,0]], stretch: [[190,0],[310,-.08],[450,0],[490,0],[600,-.08],[760,0]], front: hold(.62,640,930,2020,2500), gy: hold(1.1,620,800,2050,2400) }, bubbles: [[320,1],[610,1]] },
  failed: { ms: 2600, keys: { puff: [[0,0],[900,.07],[1500,-.04],[2600,0]], jaw: hold(.35,860,1040,1400,1700), open: hold(-.45,900,1200,1900,2500), y: [[0,0],[900,3],[1600,0]] }, bubbles: [[1050,1]] },
}
/** Up from the bottom again. */
export const recover: Move = { ms: 1200, keys: { fold: hold(-.4,100,360,800,1200), front: hold(.4,0,300,800,1200) }, waves: { bend: [1.8,.16,60,1150] }, bubbles: [[160,2]] }
/** How long until the next reminder. A question is repeated as rarely as the cat does it. */
export const patience = (task: keyof typeof reminders, times: number) =>
  task === 'waiting' ? pats('waiting', times) : task === 'running' ? 20_000 + Math.random()*15_000 : Math.min(120_000, 12_000*1.6**times)*(.8+Math.random()*.4)
