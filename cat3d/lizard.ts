// The lizard, put together from parts like the dog: a head (gecko, chameleon or bearded dragon), eyes, a back,
// a tail, markings and five colours. The first one came from Loopyla's Little Lizard (kirozeng/cindy-pet#1).
import type { Look } from './gl.ts'
import { DEG, add, clamp, mix, scale, smooth, unit, type V3 } from './math.ts'
import { rgb, rims } from './look.ts'
import { lizardPatterns, type Profile } from '../profile.ts'
import { lizardFs } from './lizardShader.ts'
import { movesOf } from './lizardClips.ts'
import { TAIL as POINTS, pose, shell, type Animal, type PoseName, type Sketch } from './rig.ts'

// 0 skin, 1 face, 2 spikes, 3 legs, 4 tail, 13 tongue. The rest are the collars'.
const FACE = 1, SPIKE = 2

// A cone with a closed root and a soft point.
const thorn = shell(6, 8, ([x, y, z]) => {
  const t = (y + 1) / 2, round = Math.sqrt(Math.max(1e-6, 1 - y*y)), r = Math.min(round*1.7, (1-t)*1.1 + .06*round) / round
  return [x*r, t, z*r]
})
/** Heads, eyes and face are drawn at this size, bigger than the rest of the body: the cute proportions of a young animal. */
const BIG = 1.36
type Head = { wide: number, high: number, low: number, back: number, front: number, taper: number, casque: number, jowl: number, chin: number }
// Head space: x across, y up, z ahead.
const heads: Record<Profile['lizardHead'], Head> = {
  // All of them round and tall with a short snout, the way a baby animal's head is.
  gecko: { wide: 17.4, high: 12.4, low: 10.4, back: 12, front: 18.4, taper: .36, casque: 0, jowl: .1, chin: 1 },
  // A little narrower, with a tall helmet that rises towards the back.
  chameleon: { wide: 16.4, high: 12.2, low: 10.4, back: 12, front: 19, taper: .42, casque: 13, jowl: .08, chin: .5 },
  // Wide at the cheeks, a beard of spikes under the jaw.
  dragon: { wide: 17.6, high: 11.8, low: 10.4, back: 12.4, front: 19.6, taper: .42, casque: 0, jowl: .16, chin: 1 },
}
/** A point on the head in the direction of `p`, which runs over the unit sphere. */
function surface(h: Head, p: V3): V3 {
  const k = (Math.abs(p[0])**2.1 + Math.abs(p[1])**2.1 + Math.abs(p[2])**2.1)**(-1/2.1), [x, y, z] = scale(p, k)
  const cheek = 1 + h.jowl*Math.exp(-(((z+.4)/.4)**2) - (((y+.35)/.45)**2))
  // The snout comes to a soft point: narrower, and lower on top and higher below towards its tip.
  const top = y > 0 ? y*h.high*(1 - .5*smooth(.15, .95, z)) + h.casque*y**1.5*smooth(.2, -.85, z) : y*h.low*(1 - .22*smooth(.2, 1, z))
  return scale([x*h.wide*(1 - h.taper*smooth(-.3, 1, z))*cheek, top - 1.5, z > 0 ? z*h.front : z*h.back], BIG)
}
const skulls = new Map<Head, ReturnType<typeof shell>>()
const skullOf = (h: Head) => skulls.get(h) ?? skulls.set(h, shell(30, 44, p => surface(h, p))).get(h)!
/** Where the neck meets it. */
const roundOf = (h: Head): Animal['round'] => [h.wide*BIG*.94, h.low*BIG*1.05, h.back*BIG, 2.1]
/** Spikes and bumps that belong to a head. */
function crownOf(kind: Profile['lizardHead']): NonNullable<Animal['crown']> {
  const h = heads[kind], out: NonNullable<Animal['crown']> = []
  const put = (dir: V3, long: number, r: number, lean: V3 = [0, 0, 0], puffs = false) => {
    const at = scale(surface(h, unit(dir)), .97)
    out.push({ shell: thorn, at, tip: add(add(at, unit(dir), long), lean, long), r, mat: SPIKE, puffs })
  }
  // Along the ridge of the helmet, tallest at its peak.
  if (kind === 'chameleon') for (let i = 0; i < 8; i++) { const a = (14 + i*13)*DEG; put([0, Math.cos(a), -Math.sin(a)], 4.2 + 2.6*Math.sin(Math.PI*i/7), 2.9, [0, 0, -.35]) }
  if (kind === 'dragon') for (const m of [-1, 1]) {
    // Along the jaw, behind the corner of the mouth, and two behind the eyes.
    for (let i = 0; i < 5; i++) { const a = (-35 - i*16)*DEG; put([m*Math.cos(a)*1.1, -.55 + i*.06, Math.sin(a)*.9 + .25], 5 + i*.5, 2.6, [m*.3, -.3, -.2], true) }
    for (const [y, z] of [[.55, -.55], [.3, -.8]]) put([m*.7, y, z], 5.6, 2.8, [m*.2, 0, -.5])
  }
  return out
}
// Every lizard has the same big eyes, close together and high, bulging over the top of the head. Only the pupils differ,
// see `look` and `eye`. `ball` is the whole eye, `r` its opening.
const EYE = { at: scale([7.5, 4.2, 6.8], BIG), ball: 7.6*BIG, r: 6.5*BIG }
let balls: ReturnType<typeof shell>[] | undefined
const eyeballs = () => balls ??= [-1, 1].map(side => shell(16, 24, p => add([side*EYE.at[0], EYE.at[1], EYE.at[2]], p, EYE.ball)))

// Poses are written for a cat's build. A lizard is lower and broader: a short thick neck, round belly,
// and legs that stand out to the sides, feet planted wide.
const SLIM = { hip: 1, mid: 1.02, chest: .98, neck: .9, shoulder: .96, joint: .9, knee: .92 }
const SHORT = .8
const SPREAD = { paw: 3.6, foot: 3, knee: 3.4 }
function slim(s: Sketch) {
  // Short from chest to rump, the way a young one is: everything behind the head moves up towards it.
  const near = (z: number) => z < 6 ? 6 + (z-6)*SHORT : z, out: Sketch = { ...s }
  for (const part of ['hip', 'mid', 'chest'] as const) out[part] = [s[part][0], near(s[part][1]), s[part][2]] as never
  for (const part of ['joint', 'knee', 'foot'] as const) out[part] = s[part].map((n, i) => i === 2 ? near(n) : n) as never
  const root = s.tail[0][2]
  out.tail = s.tail.map(([x, y, z]): V3 => [x, y, z + near(root) - root])
  for (const part of Object.keys(SLIM) as (keyof typeof SLIM)[]) out[part] = out[part].map((n, i, all) => i === all.length-1 ? n*SLIM[part] : n) as never
  for (const part of Object.keys(SPREAD) as (keyof typeof SPREAD)[]) out[part] = out[part].map((n, i) => i ? n : n + SPREAD[part]) as never
  return pose(out)
}

type Curve = { y: number, z: number, heading: number, drop?: number, base: number, rise: number, bend: number, turns?: number, outer?: number, inner?: number, out?: number }
/** The tail in its own plane, u back from the body, v up: off the rump, up, and into a spiral. `drop` first runs it
 *  straight along its heading this far, the way it hangs down. */
function curve({ y, z, heading, drop = 0, base, rise, bend, turns = 1.12, outer = 10.4, inner = 3.6, out = 13 }: Curve): V3[] {
  const path = [[0, 0]], step = .5
  let angle = heading*DEG, u = 0, v = 0
  const go = (length: number, turn: number | ((t: number) => number)) => {
    const n = Math.max(1, Math.round(length/step))
    for (let i = 0; i < n; i++) {
      angle += (typeof turn === 'function' ? turn(i/n) : turn)*step
      u += Math.cos(angle)*step; v += Math.sin(angle)*step
      path.push([u, v])
    }
  }
  if (drop) go(drop, 0)
  go(base, -heading*DEG/Math.max(1, base)); go(bend, rise*DEG/bend)
  // The radius falls evenly with the angle, so the coil stays open all the way in.
  go(turns*2*Math.PI*(outer+inner)/2, t => 1/Math.sqrt(outer*outer + (inner*inner - outer*outer)*t))
  // Joints sit closer where the curve is tight.
  const weight = [0]
  for (let i = 1; i < path.length; i++) weight.push(weight[i-1] + 1 + 1.5*smooth(.35, 1, i/path.length))
  const end = weight.at(-1)!
  return Array.from({ length: POINTS }, (_, i) => {
    const [pu, pv] = path[Math.max(0, weight.findIndex(w => w >= end*i/(POINTS-1)))]
    return [out*smooth(.45, 1, i/(POINTS-1)), y + pv, z - pu]
  })
}
/** The same tail as one that does not roll up: a gecko's lies almost straight, a dragon's sweeps up at the end. */
function shaped(kind: Profile['lizardTail'], c: Curve): Curve {
  if (kind === 'fat') return { ...c, y: c.y + 1.5, heading: c.heading + 9, base: c.base*.8, rise: Math.min(c.rise, 24), bend: 12, turns: .03, out: 6.5 }
  if (kind === 'long') return { ...c, base: c.base*1.25, rise: c.rise*.42, bend: c.bend*1.5, turns: .06, outer: 40, inner: 30, out: 10.4 }
  return c
}
function posesFor(kind: Profile['lizardTail']): Record<PoseName, Float64Array> {
  const curve_ = (c: Curve) => curve(shaped(kind, c))
  const sitTail = curve_({ y: 7, z: -25, heading: -16, base: 17, rise: 76, bend: 24 })
  // Flat on the ground, the tail unrolled.
  const mope = slim({ hip: [11.4,-16,12.8], mid: [12.4,-5,12], chest: [10.8,7.6,10.2], neck: [12.6,15,8.4], head: [18.6,23],
    shoulder: [9,9.4,11,4.8], paw: [14,1.7,25], joint: [10,10,-14,8.6], knee: [19,7.6,-7,5.8], foot: [18.6,2,1],
    tail: curve_({ y: 7, z: -24, heading: -16, base: 26, rise: 30, bend: 18, turns: .72, outer: 9.4, inner: 5 }) })
  return {
  // At rest a lizard lies: belly on the ground, propped on its front legs, head up, back legs splayed out behind.
  sit: slim({ hip: [12,-17,13.6], mid: [14,-5.5,13], chest: [17,5.4,11.4], neck: [23.5,10.5,9.4], head: [33.5,15.5],
    shoulder: [8.6,16,7.6,5.2], paw: [12.4,2,18.5], joint: [9.4,11,-15,8.8], knee: [18.6,7.4,-9.5,6.2], foot: [18.2,2.1,-3], tail: sitTail }),
  // Up on its front legs, hips and back legs still on the ground: a lizard looking over something.
  stand: slim({ hip: [11.8,-17,13], mid: [14,-6,12.4], chest: [20,4.5,10.8], neck: [28,9.5,8.6], head: [38,14],
    shoulder: [8.4,21,6,4.9], paw: [11.6,2,15], joint: [9.4,11,-15,8.8], knee: [18.6,7.4,-9.5,6.2], foot: [18.2,2.1,-3], tail: sitTail }),
  crouch: slim({ hip: [13,-15,12.8], mid: [15,-4,12], chest: [13.5,8,10.6], neck: [21,14,8.6], head: [31.5,18],
    shoulder: [8.6,14,9,4.9], paw: [12.4,2,17], joint: [9,12,-13,8.6], knee: [18,9.6,-7,5.8], foot: [17,2.1,-5],
    tail: curve_({ y: 8, z: -23, heading: -20, base: 16, rise: 74, bend: 24 }) }),
  // The same flat out, front legs stretched far ahead.
  bow: slim({ hip: [11.6,-17,13.2], mid: [11.8,-5.5,12.6], chest: [11.4,6,11], neck: [13.5,13.5,8.8], head: [18,22],
    shoulder: [9,10,10.5,4.8], paw: [13,1.8,27], joint: [9.4,11,-15,8.8], knee: [18.6,7.4,-9.5,6.2], foot: [18.2,2.1,-3], tail: sitTail }),
  // Chin down near the ground, looking hard at something. The rump stays down: no cat's bottom in the air.
  peer: slim({ hip: [11.6,-17,13.2], mid: [11.8,-5.5,12.6], chest: [11.4,6,11], neck: [13.5,13.5,8.8], head: [18,21],
    shoulder: [9,10,9.5,4.8], paw: [13.4,1.8,20], joint: [9.4,11,-15,8.8], knee: [18.6,7.4,-9.5,6.2], foot: [18.2,2.1,-3], tail: sitTail }),
  // Waiting on you: front up high on straight arms, head raised to you, the rest of it lying.
  ask: slim({ hip: [11.8,-18,13], mid: [15,-8,12.4], chest: [23,1,10.8], neck: [31,5,8.6], head: [41.5,9],
    shoulder: [8,24,3,4.9], paw: [11,2,12], joint: [9.4,11,-15,8.8], knee: [18.6,7.4,-9.5,6.2], foot: [18.2,2.1,-3], tail: sitTail }),
  // It never rolls over, and catches with its tongue.
  mope, belly: mope, hug: mope, catch: mope,
  // Rolled up tight beside it.
  sleep: slim({ hip: [12,-16,13.4], mid: [14.4,-5,12.8], chest: [12,7,10.8], neck: [13.4,14.4,8.8], head: [18.6,21.5],
    shoulder: [9,9.6,11,4.8], paw: [12.6,1.7,22], joint: [9.8,10.6,-14,8.8], knee: [18.6,8,-7,5.8], foot: [18,2,1.6],
    tail: curve_({ y: 7, z: -24, heading: -16, base: 17, rise: 66, bend: 18, turns: 1.6, outer: 11, inner: 2.4 }) }),
  // Dangling: all four legs spread wide, reaching for something to hold.
  held: slim({ hip: [-7,1,11], mid: [8,-2,10.4], chest: [23.5,-1,10], neck: [33.5,2,8.4], head: [44,7.6],
    shoulder: [8,24.5,4,4.9], paw: [19,11,9], joint: [7,-9,1,7.6], knee: [17,-13,4,5.2], foot: [19.5,-21,6],
    // Lifted, the tail hangs down and back, clear of the feet and of the bottom of the picture, and its end rolls up behind.
    tail: curve_({ y: -12, z: -10, heading: -38, drop: 11, base: 9, rise: 150, bend: 10, turns: 1, outer: 10, inner: 4.2 }) }),
  fall: slim({ hip: [17,-13,11.6], mid: [22,-5,11], chest: [23.5,6,10.4], neck: [31.5,11,8.4], head: [42,14],
    shoulder: [8.6,20,7.6,4.9], paw: [17.4,4,17], joint: [8.4,15,-13,7.8], knee: [16.6,9,-9,5.4], foot: [18.4,-1,-9],
    tail: curve_({ y: 17, z: -22, heading: 34, base: 14, rise: 66, bend: 22 }) }),
  // Climbing down backwards, hands high: seen from behind.
  grip: slim({ hip: [2,-2,11.8], mid: [16,-3,11], chest: [30,0,10.4], neck: [40,3,8.6], head: [50,4],
    shoulder: [9,35.6,4,5], paw: [18,66,13], joint: [8.6,1,-1,8], knee: [18,-1,6,5.6], foot: [18.6,-12,13],
    tail: curve_({ y: -4, z: -11, heading: -64, base: 15, rise: 92, bend: 20, turns: 1.3, outer: 10.6 }) }),
}
}

const ink = rgb('#1d1a21')
/** Colours of one lizard. */
function look({ lizardSkin, lizardBelly, lizardMark, lizardIris, lizardPupil, lizardPattern, lizardHead }: Profile, dark: boolean): Look {
  const skin = rgb(lizardSkin) as V3, belly = rgb(lizardBelly) as V3, head = heads[lizardHead]
  const marks = rgb(lizardMark) as V3, spikes = mix(skin, belly, lizardHead === 'chameleon' ? .75 : .55), lids = mix(skin, ink as V3, .1)
  return {
    fur: marks,
    coat: {
      uPal: [skin, belly, marks, spikes, lids, ...['#d83a43', '#d83a43', '#cf4d3c', '#8b67bd', '#e3e6ec', '#6b7280', '#bb98db', '#5a2a38', '#e88a9c'].map(rgb)].flat(),
      uPattern: lizardPatterns.indexOf(lizardPattern),
      uEyeAt: EYE.at, uBall: EYE.ball, uEyeR: EYE.r, uSnout: head.front*BIG, uBig: BIG, uChin: head.chin, uCasque: head.casque,
      uEye: rgb(lizardIris), uPupil: rgb(lizardPupil),
    },
    edge: rims(dark),
  }
}

type Tail = Animal['tail']
const tails: Record<Profile['lizardTail'], Omit<Tail, 'points' | 'links' | 'tube' | 'coils'>> = {
  // `lead`: it swings aside sooner than the body turns, so that its shape is seen.
  curl: { lead: 40, long: [104, 90], radius: u => 5.6*(1-u)**2.6 + 2.15 - .55*u, raised: curve({ y: 9, z: -21, heading: -20, base: 15, rise: 88, bend: 34, turns: 1.35, outer: 11.4 }) },
  // Narrow where it begins, then a fat bulb that ends in a point: a gecko's larder.
  fat: { lead: 40, roll: .25, long: [58, 52], radius: u => 3.2 + 9.4*Math.sin(Math.PI*Math.min(1, .04 + u*.96)**.8)**1.3*(1-u*.3) - 1.6*u, raised: curve(shaped('fat', { y: 12, z: -21, heading: 10, base: 14, rise: 40, bend: 20 })) },
  // Long, thin at the tip, sweeping up.
  long: { lead: 12, roll: .3, sweep: .55, long: [74, 65], radius: u => 5.2*(1-u)**1.5 + 1, raised: curve(shaped('long', { y: 9, z: -21, heading: -10, base: 15, rise: 100, bend: 34 })) },
}
const ridges: Record<Profile['lizardBack'], Animal['ridge']> = {
  smooth: undefined,
  // A few big thorns, well apart, the biggest over the shoulders.
  spikes: { shell: thorn, mat: SPIKE, count: 10, from: .12, to: 1.75, high: u => 15*(1 - .62*smooth(.7, 1.75, u)), wide: u => 5.4*(1 - .5*smooth(.7, 1.75, u)) },
  // One unbroken sail with a toothed edge, highest behind the middle of the back, where the head does not hide it.
  crest: { shell: thorn, mat: SPIKE, count: 26, from: .06, to: 1.5, high: u => 2.6 + 11.5*smooth(0, .6, u)*(1 - smooth(.82, 1.3, u)), wide: u => 5.6*(1 - .5*smooth(.9, 1.35, u)) },
}

const grown = new Map<string, Animal>()
/** The lizard of a profile, made once for each set of parts. */
export function lizardOf({ lizardHead, lizardEyes, lizardBack, lizardTail }: Profile): Animal {
  const key = [lizardHead, lizardEyes, lizardBack, lizardTail].join(), had = grown.get(key)
  if (had) return had
  const animal: Animal = {
    look, shader: lizardFs, jaw: true, poses: posesFor(lizardTail), moves: movesOf(lizardHead), climbs: true, arch: .3, size: 1.08, paw: 1, hand: [3.9, 2.8],
    // Lifted, it spreads its legs, rolls up the end of its tail and turns side on, its face less so, eyes on you.
    clings: 1.5, carried: [-64, -30],
    darts: true, rest: [-62, -24], tones: lizardHead === 'chameleon', mouth: [-8.6, 15.6], lag: 2.4, wiggle: 9, elbow: [1.05, .3, -.3], ridge: ridges[lizardBack], round: roundOf(heads[lizardHead]),
    skull: [{ shell: skullOf(heads[lizardHead]), mat: FACE }, ...eyeballs().map(shell => ({ shell, mat: FACE }))],
    // What answers to a touch where a cat has its ears: the top of either eye.
    ear: { hit: (x, y, side, yaw) => Math.hypot(x - side*EYE.at[0]*Math.cos(yaw), y - EYE.at[1]) < 13 && y > 6 },
    crown: crownOf(lizardHead),
    tail: { ...tails[lizardTail], points: POINTS, links: 30, tube: [78, 12, [0, 1, .02]], coils: true },
    // The cat's moods: how far the lids are from the middle, and the pupil, round or slit.
    eye: ([r, up, low, open, wide], pupil = 0) => {
      const lids = [r, (13 + (up-7.8)*2.2)/1.12, (13 + (low-7.8)*2)/1.12, open]
      // Narrow while it concentrates, wide open when it is startled, curious or pleased.
      const wake = clamp(smooth(.9, 3.3, wide) + pupil, 0, 1)
      if (lizardEyes === 'slit') return [...lids, (2.2 + 4.6*wake)/1.14, 8.8/1.14]
      const round = (3.8 + 4.7*wake)/1.14
      return [...lids, round, round]
    },
  }
  grown.set(key, animal)
  return animal
}
