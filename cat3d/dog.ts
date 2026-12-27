// Dogs on the cat's skeleton, one round head whose muzzle swells out of the face. A breed is one set of measures.
import { ink } from '../coat.ts'
import type { Clip } from './clips.ts'
import { lookOf, rgb, type Coat } from './look.ts'
import { smooth, type V3 } from './math.ts'
import { PAD, SKULL, cat, pose, shell, type Animal } from './rig.ts'

/** `fold`: how far up the inside shows while the ear is down. */
type Ear = Animal['ear'] & { fold?: number }
type Tail = Animal['tail'] & { guide: V3[] }
export type Breed = {
  /** Half width, height and depth of the head. */
  head?: V3
  /** Width of the muzzle as a share of the head's, and how far it swells out. */
  muzzle?: [wide: number, reach: number]
  ear?: Ear, tail?: Tail
  /** Shorter legs carry everything lower. `stout` scales the body. */
  low?: number, stout?: number
  /** Curly tufts on the head: x y z radius. */
  curls?: [number, number, number, number][]
  /** Colours of single parts, the fur's own by default. */
  colour?: { white?: string, brow?: string, ear?: string, back?: string, tail?: string, muzzle?: string, eye?: string }
  /** Reach of the markings, see `uMark` and `uTrim` in gl.ts. */
  mark?: [blaze: number, mask: number, belly: number, saddle: number], trim?: [socks: number, tip: number, spots: number, patch: number], ruff?: number
}

const ear = (path: Ear['path'], more: Partial<Ear> = {}): Ear => ({ path, root: [15,10], flat: .6, open: [0,50], ...more })
const upright: Ear['path'] = [[13.6,8,-1,9.4], [15.4,17.5,-1.2,7.6], [17.4,25.5,-1,5], [18.6,32,-.6,2.4]]
const tip: Ear['path'] = [[13.6,9,-1,8.6], [16,19,-1,7.2], [22.5,24,.4,6.4], [28.6,17,1.6,3.4]]
export const ears = {
  tipped: ear(upright, { folded: tip, fold: .42 }),
  button: ear(upright, { folded: tip, both: true, fold: .42 }),
  small: ear([[13.2,9,-1,9.6], [14.8,16.5,-1.2,7.4], [16.6,23.5,-1,4.4], [17.6,28.4,-.6,2]]),
  tall: ear([[13.2,8,-1,10.4], [16,18.5,-1.2,9.4], [19.2,28.5,-1,6.4], [21.2,36,-.6,2.6]]),
  bat: ear([[15,8,-1,8.4], [17.2,15.5,-1.1,8], [19,21.5,-1,6.9], [20.2,26,-.7,5]]),
  // Only the tips tip over.
  half: ear(upright, { folded: [[13.6,8,-1,9.4], [15.8,18.5,-1.2,7.6], [20,25.6,0,5.8], [25.8,23,1.6,3.6]], both: true, fold: .55 }),
  hanging: ear(upright, { flat: .5, open: [18,82], folded: [[13,13,-3,5.8], [21.6,14,-3.5,7.8], [28.2,4.6,-2.5,10], [28,-7,-1,7.6]], both: true }),
  // Long and low, round at the end.
  long: ear(upright, { flat: .46, open: [18,82], folded: [[15,7,-3,5.4], [22.6,6,-3.5,7.4], [27,-5,-2.5,9.2], [26.2,-17,-1,8.6]], both: true }),
  // Short, close to the cheek, down to a soft point.
  close: ear(upright, { flat: .5, open: [18,82], folded: [[13.5,13,-3,6.4], [21,13,-3,8], [25.6,4.5,-2,8], [25.4,-5,-.5,4.4]], both: true }),
  // High and thin, a narrow leaf.
  leaf: ear(upright, { flat: .5, open: [14,70], folded: [[11.5,15,-2,5.6], [19.5,17.5,-2,6.8], [25.8,9,-1,7], [27,-2,.5,3.4]], both: true }),
  short: ear(upright, { folded: [[14.5,12,-1,6], [20.5,15.5,0,6.6], [25.4,9.6,1,5.8], [26.6,2.6,2,3]], both: true }),
  woolly: ear(upright, { root: [17,9], flat: .85, folded: [[17,9,-1,7], [22.5,5,0,8.6], [25,-3,1,9.6], [25,-9,1.5,8.4]], both: true }),
} satisfies Record<string, Ear>

const up: V3[] = [[1,9,-26],[5,11,-32],[11,14.5,-37],[17,20,-41],[21.5,27,-43.5],[24,35,-44.5],[24.5,43,-44],[23,50,-42]]
export const tails = {
  short: { guide: up, long: [30,28], radius: u => 5.6 - 1.4*u },
  brush: { guide: up, long: [38,34], radius: u => 4 + 3.4*Math.sin(Math.PI*u**1.3) - 3*u**3 },
  plume: { guide: up, long: [46,40], radius: u => 4.4 + 5*Math.sin(Math.PI*u**1.2) - 3.2*u**3 },
  thin: { guide: up, long: [40,36], radius: u => 4.4 - 2.2*u*u },
  curl: { guide: [[2,10,-26],[8,17,-33],[13,26,-36],[17,34,-33],[19,37,-26],[18,33,-20],[16,27,-20],[15,24,-24]], long: [46,40], radius: u => 6 - 1.6*u*u },
  stub: { guide: up, long: [10,10], radius: u => 5.4 - 1.4*u },
  pompon: { guide: up, long: [24,22], radius: u => 2.6 + 6.4*Math.max(0, Math.sin(Math.PI*Math.max(0, u-.42)/.75)) },
} satisfies Record<string, Tail>

export function breed({ head: [w, h, d] = [22.8,21.4,20.8], muzzle: [wide, reach] = [.68,10], ear = ears.hanging, tail = tails.short, low = 0, stout = 1, curls = [], colour = {}, mark = [0,0,0,0], trim = [0,0,0,0], ruff = 0 }: Breed = {}): Animal {
  // Narrow on top, full in the cheeks and the chin. The muzzle is part of the same surface, so it holds from every side.
  const face = ([x, y, z]: V3): V3 => {
    const cheek = 1 + .08*smooth(.35, -.45, y) + .15*smooth(-.25, -.85, y), rise = Math.abs(y + .36)/(y > -.36 ? .32 : .64) // a step below the forehead
    const swell = Math.max(0, z)**.6*Math.exp(-((x/wide)**4) - rise**3)
      *smooth(.25, .52, Math.hypot(Math.abs(x) - .5, y - .1)) // level around the eyes, or they would stretch
    return [x*w*cheek, y*h, z*d*(1 + .6*(cheek-1)) + reach*swell]
  }
  const tip = face([0, -.2, .98]), nose = shell(12, 16, ([x, y, z]) => [x*4*(1 + .14*y), tip[1] + 2.4 + y*2.9, tip[2] - .7 + z*1.9])
  return {
    look(coat, dark) {
      const base = lookOf(coat, dark), { uNose: _, uInk: _ink, uEye: _eye, uEyeRim: _rim, uGloss: _gloss, ...rest } = base.coat // its face is drawn differently
      const uPal = [...rest.uPal as number[]], paint = (at: number, hex: string) => uPal.splice(at*3, 3, ...rgb(hex)), patched = rest.uPattern as number >= 3
      if (colour.white) paint(1, colour.white)
      paint(2, colour.brow ?? coat.fur)
      if (!patched || colour.ear) paint(3, colour.ear ?? coat.fur)
      if (!patched) paint(4, colour.back ?? colour.tail ?? coat.fur)
      paint(6, colour.muzzle ?? coat.fur)
      // On a black muzzle the nose is the lighter one.
      paint(PAD, ink(colour.muzzle ?? coat.fur) === '#fbf9f4' ? '#5a5764' : '#2b2326')
      return { ...base, coat: { ...rest, uPal, uMark: mark, uTrim: trim, uRuff: ruff, uIrisRim: rgb(colour.eye ?? '#faf5eb'), uFold: ear.fold ?? -1,
        uLining: (lookOf({ ...coat, fur: colour.ear ?? coat.fur }, dark).coat.uPal as number[]).slice(18, 21) } }
    },
    shader: '#define DOG\n', arch: 0, paw: 1, size: 1.1, ear, tail,
    skull: [{ shell: shell(30, 44, face), mat: SKULL }, { shell: nose, mat: PAD },
      ...curls.map(([x, y, z, r]) => ({ shell: shell(9, 14, p => [x + p[0]*r, y + p[1]*r, z + p[2]*r]), mat: SKULL }))],
    // Small and dark, nearly round.
    eye: ([wide, upper, lower, open, x, y]) => [wide*.52, upper*.49, lower*.48, open, x, y],
    poses: { ...cat.poses,
      // Straight front legs, the back one slope from the ears down to the rump.
      sit: pose({ hip: [14.5,-15,15*stout], mid: [23-low*.5,-8.5,14.4*stout], chest: [29-low,0,14.4*stout], neck: [38-low,3.5,14.4], head: [52-low,7],
        shoulder: [7*stout,24-low,7.5,6.4], paw: [7.4*stout,2.6,13], joint: [9.4*stout,16.5-low*.4,-8,11.6], knee: [14.8*stout,10,-2.5,8.2], foot: [14.4*stout,2.8,4], tail: tail.guide }) },
  }
}

/** The rump leads, the tail whips after it, the head sways a little against both. */
export const wag = (): Clip => ({ ms: 2700, swish: { at: 170, ms: 2450, power: 4, hz: 3.4 }, face: [[0,'track'],[120,'wide'],[2250,'soft'],[2320,'rest'],[2430,'soft']], tongue: [[330,1],[2300,0]],
  back: [[150,0,0,0,1.05,.93],[330,0,0,0,.98,1.03],[2300,0,0,0,.98,1.03],[2650,0,0]], head: [[150,0,2],[340,0,-2,0,0,5],[2200,0,-2,0,0,5],[2650,0,0]], charm: [260,.5] })
/** Looks at you first, then tips its head over. Folded ears flop after it. */
export const tilt = (side: number): Clip => ({ ms: 3000, own: [0,2700], face: [[0,'track'],[90,'alert'],[620,'wide'],[1480,'rest'],[1590,'wide'],[2350,'soft']], charm: [640,.35],
  head: [[60,0,0,0,0,0],[300,0,-1.5,0,9*side,3],[560,-.5,-1.5,-4,9*side,3],[800,1.5,1,27,9*side,1],[960,1.5,1,24,9*side,1],[2150,1.5,1,24,9*side,1],[2420,0,-.5,-3,9*side,1],[2620,0,0,0,6*side,0],[3000,0,0]],
  back: [[560,0,0],[820,-1,0,0,.99,1.02],[2150,-1,0,0,.99,1.02],[2500,0,0]] })
