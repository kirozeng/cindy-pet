// A small beagle on the cat's skeleton. Only what makes it a dog is in here.
import { contrast, ink } from '../coat.ts'
import type { Clip } from './clips.ts'
import { lookOf, rgb, type Coat } from './look.ts'
import { BELL, PAD, SKULL, cat, pose, shell, type Animal } from './rig.ts'

/** The other colours follow from the fur, so a dog is dressed with the same few choices as a cat. */
function look(coat: Coat, dark: boolean) {
  const base = lookOf({ ...coat, pattern: 'solid' }, dark), fur = rgb(coat.fur), toward = (hex: string, t: number) => rgb(hex).map((v, i) => fur[i] + (v - fur[i])*t)
  const night = ink(coat.fur) === '#fbf9f4', pale = contrast(coat.fur, '#fbf9f4') < 1.9
  const trim = rgb(night ? '#c98d55' : '#fdf7ec'), nose = rgb('#2b2326'), pal = [...base.coat.uPal as number[]]
  const paint = (at: number, colour: number[]) => pal.splice(at*3, 3, ...colour)
  paint(1, trim); paint(2, night ? trim : fur); paint(PAD, nose)
  paint(3, night ? toward('#000000', .28) : pale ? toward('#b8692c', .48) : toward('#5b2c12', .34))
  paint(4, night ? fur : pale ? toward('#c07a3c', .30) : rgb('#40353a'))
  const { uNose: _, ...rest } = base.coat // a cat paints its nose on
  return { ...base, coat: { ...rest, uPal: pal, uInk: nose } }
}

// A big round puppy head, fullest at the cheeks.
const skull = shell(24, 36, ([x, y, z]) => { const cheek = 1 + .05*Math.exp(-(((y + .35)/.4)**2)); return [x*25*cheek, y*21, z*20*cheek] })
// Short and puffy, low between the eyes.
const muzzle = shell(18, 28, p => {
  const e = 2.25, k = (Math.abs(p[0])**e + Math.abs(p[1])**e + Math.abs(p[2])**e)**(-1/e), [x, y, z] = p.map(v => v*k)
  return [x*11.2, -10.6 + y*7.6, 13.5 + z*14.5]
})
const nose = shell(10, 14, ([x, y, z]) => [x*4.7*(1 + .2*y), -5.6 + y*3.3, 27 + z*2.8])
const glint = shell(5, 8, ([x, y, z]) => [-1.3 + x*1.4, -3.9 + y*.7, 29 + z*.6])

export const dog: Animal = {
  look, shader: '#define DOG\n', arch: 0, paw: 1.16,
  skull: [{ shell: skull, mat: SKULL }, { shell: muzzle, mat: SKULL, detail: 1 }, { shell: nose, mat: PAD }, { shell: glint, mat: BELL }],
  // Set high, wide and rounded at the bottom.
  ear: { path: [[18,10,1,4.6], [24,5.5,2.5,7.2], [27,-4.5,4.5,8.8], [27.2,-13.5,6,7.6]], root: [18.5,10.5], flat: .36, open: [34,78], hangs: true },
  tail: { long: [36,32], radius: u => 5.2 - 2.2*u*u },
  // Dark puppy eyes: the iris fills them but for a thin rim.
  eye: ([wide, upper, lower, open, x, y]) => { const r = 4.2 + (x + y)*.24; return [wide*.86, upper*.86, lower*.84, open, r, r] },
  poses: { ...cat.poses,
    // Tall straight front legs, broad chest, the back a slope down to the rump.
    sit: pose({ hip: [15,-15,15.2], mid: [23.5,-8.5,14], chest: [29.5,1.5,13.8], neck: [40,6,10.8], head: [52,9.5],
      shoulder: [8.6,22.5,6.5,6.8], paw: [8.8,2.6,15], joint: [10.4,13,-10,11], knee: [16.4,10,-2.5,8.6], foot: [16.2,2.8,4],
      tail: [[1,9,-26],[5,11,-32],[11,14.5,-37],[17,20,-41],[21.5,27,-43.5],[24,35,-44.5],[24.5,43,-44],[23,50,-42]] }),
  },
}

export const coats: Coat[] = [
  { fur: '#bd7540', eyes: '#fbf9f4', pattern: 'solid', collar: 'bell' },
  { fur: '#eccb97', eyes: '#fbf9f4', pattern: 'solid', collar: 'bow' },
  { fur: '#332b30', eyes: '#fbf9f4', pattern: 'solid', collar: 'scarf' },
]

/** The rump leads, the tail whips after it, the head sways a little against both. */
export const wag = (): Clip => ({ ms: 2700, swish: { at: 170, ms: 2450, power: 4, hz: 3.4 }, face: [[0,'track'],[120,'wide'],[2250,'soft'],[2320,'rest'],[2430,'soft']], tongue: [[330,1],[2300,0]],
  back: [[150,0,0,0,1.05,.93],[330,0,0,0,.98,1.03],[2300,0,0,0,.98,1.03],[2650,0,0]], head: [[150,0,2],[340,0,-2,0,0,5],[2200,0,-2,0,0,5],[2650,0,0]], charm: [260,.5] })
/** Looks at you first, then tips its head over. The ears have to catch up. */
export const tilt = (side: number): Clip => ({ ms: 3000, own: [0,2700], face: [[0,'track'],[90,'alert'],[620,'wide'],[1480,'rest'],[1590,'wide'],[2350,'soft']], charm: [640,.35],
  head: [[60,0,0,0,0,0],[300,0,-1.5,0,9*side,3],[560,-.5,-1.5,-4,9*side,3],[800,1.5,1,27,9*side,1],[960,1.5,1,24,9*side,1],[2150,1.5,1,24,9*side,1],[2420,0,-.5,-3,9*side,1],[2620,0,0,0,6*side,0],[3000,0,0]],
  back: [[560,0,0],[820,-1,0,0,.99,1.02],[2150,-1,0,0,.99,1.02],[2500,0,0]] })
