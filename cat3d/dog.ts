// A small dog on the cat's skeleton, told by its outline alone: a blunt muzzle, one ear folded over, a brush of a tail.
import { ink } from '../coat.ts'
import type { Clip } from './clips.ts'
import { lookOf, rgb, type Coat } from './look.ts'
import { PAD, SKULL, cat, pose, shell, type Animal } from './rig.ts'
import type { V3 } from './math.ts'

function look(coat: Coat, dark: boolean) {
  const base = lookOf(coat, dark), { uNose: _, ...rest } = base.coat // a cat paints its nose on
  const uPal = [...rest.uPal as number[]]
  // On a black dog the nose is the lighter one.
  uPal.splice(PAD*3, 3, ...rgb(ink(coat.fur) === '#fbf9f4' ? '#5a5764' : '#2b2326'))
  return { ...base, coat: { ...rest, uPal } }
}

const boxy = ([x, y, z]: V3, e: number): V3 => { const k = (Math.abs(x)**e + Math.abs(y)**e + Math.abs(z)**e)**(-1/e); return [x*k, y*k, z*k] }
const skull = shell(24, 36, p => { const [x, y, z] = boxy(p, 2.6); return [x*22.5, y*19.5, z*19] })
// Short, and a little turned up.
const muzzle = shell(18, 28, p => { const [x, y, z] = boxy(p, 2.5); return [x*9.4, -9 + y*(7.8 - .6*z) + 1.2*z, 12.2 + z*14] })
const nose = shell(10, 14, ([x, y, z]) => [x*4.8, -4.4 + y*3.7, 24.2 + z*2.9])

const upright: Pick<Animal['ear'], 'path' | 'root' | 'flat' | 'open'> = { path: [[14.5,9,-1,8], [16,18,-1,7.2], [17.2,25.5,-1,5.8], [17.8,31.5,-1,3.8]], root: [15,10], flat: .6, open: [0,50] }
const tip: Animal['ear']['path'] = [[14.5,9,-1,8], [16.5,19,-1,7.4], [23,24.5,0,6.6], [29,17.5,1,4.8]]
/** Every breed can wear its own. */
export const ears = {
  tipped: { ...upright, folded: tip },
  button: { ...upright, folded: tip, both: true },
  upright,
  hanging: { ...upright, folded: [[15.5,11,-1,6], [23.5,11,0,7.4], [28,1,1.5,8.4], [28,-10,2.5,7]], both: true },
} satisfies Record<string, Animal['ear']>

export const dog: Animal = {
  look, shader: '#define DOG\n', arch: 0, paw: 1,
  skull: [{ shell: skull, mat: SKULL }, { shell: muzzle, mat: SKULL, detail: 1 }, { shell: nose, mat: PAD, detail: 1 }],
  // It runs ahead of the face, so the profile shows while both eyes still look at you.
  muzzle: yaw => yaw + Math.tanh(yaw*8)*Math.cos(yaw),
  ear: ears.tipped,
  tail: { long: [38,34], radius: u => 4 + 3.4*Math.sin(Math.PI*u**1.3) - 3*u**3 },
  // Round, and so are the pupils.
  eye: ([wide, upper, lower, open, x, y]) => { const r = 2.1 + (x + y)*.27; return [wide*.86, upper*.84, lower*.84, open, r, r] },
  poses: { ...cat.poses,
    // Straight front legs, the back one slope from the ears down to the rump.
    sit: pose({ hip: [14.5,-15,15], mid: [23,-8.5,14.4], chest: [29,0,14.4], neck: [38,3.5,14.4], head: [50,7.5],
      shoulder: [7.6,21.5,5.5,6.6], paw: [7.4,2.6,13], joint: [9.4,13,-10,10.8], knee: [14.8,10,-2.5,8.2], foot: [14.4,2.8,4],
      tail: [[1,9,-26],[5,11,-32],[11,14.5,-37],[17,20,-41],[21.5,27,-43.5],[24,35,-44.5],[24.5,43,-44],[23,50,-42]] }),
  },
}

export const coats: Coat[] = [
  { fur: '#1c1b21', eyes: '#fbf9f4', pattern: 'solid', collar: 'none' },
  { fur: '#e6b06a', eyes: '#fbf9f4', pattern: 'solid', collar: 'bell' },
  { fur: '#f9eee0', eyes: '#fbf9f4', pattern: 'bib', collar: 'scarf' },
]

/** The rump leads, the tail whips after it, the head sways a little against both. */
export const wag = (): Clip => ({ ms: 2700, swish: { at: 170, ms: 2450, power: 4, hz: 3.4 }, face: [[0,'track'],[120,'wide'],[2250,'soft'],[2320,'rest'],[2430,'soft']], tongue: [[330,1],[2300,0]],
  back: [[150,0,0,0,1.05,.93],[330,0,0,0,.98,1.03],[2300,0,0,0,.98,1.03],[2650,0,0]], head: [[150,0,2],[340,0,-2,0,0,5],[2200,0,-2,0,0,5],[2650,0,0]], charm: [260,.5] })
/** Looks at you first, then tips its head over, always a little aside to keep its profile. The folded ear flops after it. */
export const tilt = (side: number): Clip => ({ ms: 3000, own: [0,2700], face: [[0,'track'],[90,'alert'],[620,'wide'],[1480,'rest'],[1590,'wide'],[2350,'soft']], charm: [640,.35],
  head: [[60,0,0,0,0,0],[300,0,-1.5,0,-4,3],[560,-.5,-1.5,-4,-4,3],[800,1.5,1,27,-4,1],[960,1.5,1,24,-4,1],[2150,1.5,1,24,-4,1],[2420,0,-.5,-3,-4,1],[2620,0,0,0,-3,0],[3000,0,0]],
  back: [[560,0,0],[820,-1,0,0,.99,1.02],[2150,-1,0,0,.99,1.02],[2500,0,0]] })
