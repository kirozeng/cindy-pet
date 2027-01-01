// Dogs on the cat's skeleton, one round head whose muzzle swells out of the face, put together from ears, hair and markings.
import { contrast, ink } from '../coat.ts'
import type { CatCoat, Profile } from '../profile.ts'
import { moves } from './dogTasks.ts'
import { sceneFs, type Look } from './gl.ts'
import { lookOf, rgb } from './look.ts'
import { DEG, smooth, type V3 } from './math.ts'
import { PAD, SKULL, pose, shell, toppled, type Animal, type Ear as Shape } from './rig.ts'

const HAIR = 13 // and ears, a colour of their own after those of rig.ts
/** `fold`: how far up the inside shows while the ear is down. */
type Ear = Shape & { fold?: number }
/** `floor` and `back`: where it is when lying down and on its back, if it does not just lie there. */
type Tail = Animal['tail'] & { guide: V3[], floor?: V3[], back?: V3[] }
const SIZE = 1.1 // of the head
const ear = (path: Ear['path'], more: Partial<Ear> = {}): Ear => ({ path, root: [15,10], flat: .6, open: [0,50], ...more,
  // As it hangs. What lies over the head belongs to the head.
  hit: (x, y, side, yaw) => Math.hypot(x, y) > 20 && (more.folded && (more.both || side < 0) ? more.folded : path)
    .some(([a, b, c, r]) => Math.hypot(x - (side*a*Math.cos(yaw) + c*Math.sin(yaw))*SIZE, y - b*SIZE) < r*SIZE+1) })
/** Hangs from the side of the head. A quick turn swings it halfway out, never up on end. */
const drop = (folded: Ear['path'], more: Partial<Ear> = {}): Ear => {
  const [[rootX, rootY]] = folded
  let far = 0
  const flung = folded.map(([x, y, z, r], i): Ear['path'][number] => {
    const [a, b] = folded[Math.max(0, i-1)]
    far += Math.hypot(x-a, y-b)
    return [x + (rootX+far*.94-x)*.55, y + (rootY+3+far*.12-y)*.55, z, r*.97]
  })
  return ear(flung, { folded, both: true, swing: .35, ...more })
}
const ears: Record<Profile['dogEars'], Ear> = {
  hanging: drop([[13,13,-3,5.8], [21.6,14,-3.5,7.8], [28.2,4.6,-2.5,10], [28,-7,-1,7.6]], { flat: .66, open: [18,82] }),
  // Long and low, round at the end.
  long: drop([[17,4,-3,5], [23.6,1.5,-3.5,6], [26.6,-12,-2.5,7], [25.6,-25.5,-1,6.6]], { flat: .66, open: [18,82], trails: true }),
  short: drop([[14.5,12,-1,6], [20.5,15.5,0,6.6], [25.4,9.6,1,5.8], [26.6,2.6,2,3]]),
  woolly: drop([[16,12,-1,7], [21.5,10.5,0,9.4], [25.4,4.4,1,10.8], [26,-1,1.5,9.6]], { root: [17,9], flat: .85 }),
  // Up, with the tips tipped over.
  button: ear([[13.6,8,-1,9.4], [15.4,17.5,-1.2,7.6], [17.4,25.5,-1,5], [18.6,32,-.6,2.4]], { folded: [[13.6,9,-1,8.6], [16,19,-1,7.2], [22.5,24,.4,6.4], [28.6,17,1.6,3.4]], both: true, fold: .42, swing: .7 }),
  small: ear([[14.4,9,-1,8.6], [16.4,15.6,-1.2,6.8], [18.8,21.8,-1,4.1], [20.4,26,-.6,1.9]]),
  // As wide as half the head, opening outwards.
  tall: ear([[17,8,-1,13], [19.8,17.5,-1.2,12.8], [22.6,26,-1.1,9.8], [24.6,31.6,-.8,6], [25.5,34.2,-.7,3.4], [25.8,35.2,-.6,.4]]),
  // Two small half rounds close to the head.
  round: ear([-20,0,20,40,60,75,88].map((a): Ear['path'][number] => { const up = 8.4*Math.sin(a*DEG); return [17+.7*up, 13+.71*up, -1, 8.4*Math.cos(a*DEG)] })),
}

// Out to the side and up, clear of long ears.
const up: V3[] = [[1,9,-26],[6,8.5,-33],[14,9,-38],[23,11.5,-41],[31.5,16,-42.5],[38.5,22,-43],[43,29.5,-43],[45.5,37.5,-42]]
/** Lying on the floor, and pulled in around the side. */
const flat: V3[] = [[2,9,-30],[7,6.5,-37],[14,5,-42],[22,4.5,-45],[31,4.5,-46],[40,4.5,-45],[48,4.5,-42],[55,4.5,-38]]
/** On its back, the tail over the edge. */
const aside: V3[] = [[32,11,-8],[40,10,-7],[48,7,-5],[53,2,-3],[55,-4,0],[54,-9,3],[50,-13,5],[44,-15,7]]
const tucked: V3[] = [[2,9,-28],[9,6,-30],[17,4,-27],[23,3.6,-21],[26,3.6,-14],[27,3.6,-7],[26,3.6,0],[24,3.6,6]]
/** Where the tail is with the hips at y and z. */
const behind = (guide: V3[], y: number, z: number) => guide.map(([a, b, c]): V3 => [a, b+y-14.5, c+z+15])
// A ring beside the body, so that the hole in it shows. It stays one lying down.
const ring: V3[] = [[2,10,-26],[10,10.5,-32.5],[20.4,11.7,-40.9],[25.5,20.2,-45.1],[22.2,29.3,-42.4],[15.3,30,-36.6],[12.2,23.2,-34.1],[14.9,17.1,-36.3]]
const tails: Record<Profile['dogTail'], Tail> = {
  short: { guide: up, long: [30,28], radius: u => 5.6 - 1.4*u },
  thin: { guide: up, long: [46,40], radius: u => 3.6 - 1.4*u*u },
  curl: { guide: ring, floor: behind(ring, 13.5,-18), back: [[27,12,-8],[33,6,-5],[39.3,-3.2,0],[50,-3.7,0],[54.5,5,0],[49.2,12.4,0],[41.2,11.5,0],[38.5,4.4,0]], long: [58,42], radius: u => 4.6 - 1.4*u*u },
  pompon: { guide: up, long: [26,24], radius: u => 2.6 + 6.8*Math.max(0, Math.sin(Math.PI*Math.max(0, u-.42)/.75)) },
  plume: { guide: up, long: [46,40], radius: u => 4.4 + 7*Math.sin(Math.PI*u**1.2) - 3.2*u**3 },
}

const W = 22.8, H = 21.4, D = 20.8, MUZZLE = .68, REACH = 10 // half the head, how wide the muzzle is and how far it swells out
// Narrow on top, full in the cheeks and the chin. The muzzle is part of the same surface, so it holds from every side.
const face = ([x, y, z]: V3): V3 => {
  const cheek = 1 + .08*smooth(.35, -.45, y) + .15*smooth(-.25, -.85, y), rise = Math.abs(y + .36)/(y > -.36 ? .32 : .64) // a step below the forehead
  const swell = Math.max(0, z)**.6*Math.exp(-((x/MUZZLE)**4) - rise**3)
    *smooth(.25, .52, Math.hypot(Math.abs(x) - .5, y - .1)) // level around the eyes, or they would stretch
  return [x*W*cheek, y*H, z*D*(1 + .6*(cheek-1)) + REACH*swell]
}
const tip = face([0, -.2, .98])
const skull: Animal['skull'] = [{ shell: shell(30, 44, face), mat: SKULL }, { shell: shell(12, 16, ([x, y, z]) => [x*4*(1 + .14*y), tip[1] + 2.4 + y*2.9, tip[2] - .7 + z*1.9]), mat: PAD }]
type P4 = [x: number, y: number, z: number, r: number]
/** Curls melted into one soft mass around the first of them: they show as swellings, with no gap between one and the next. */
const puff = (...curls: P4[]) => {
  const [middle] = curls, SOFT = 1.05
  const from = (p: V3) => -SOFT*Math.log(curls.reduce((sum, [x, y, z, r]) => sum + Math.exp((r-Math.hypot(p[0]-x, p[1]-y, p[2]-z))/SOFT), 0))
  return { mat: HAIR, shell: shell(40, 68, way => {
    let inside = 0, beyond = 40
    const at = (far: number) => way.map((v, k) => middle[k] + v*far) as V3
    for (let i = 0; i < 24; i++) { const far = (inside+beyond)/2; if (from(at(far)) < 0) inside = far; else beyond = far }
    return at(inside)
  }) }
}
/** A short hair on the crown, bending over to the side as it gets thinner. */
const strand = (x: number, lean: number, high: number, wide: number) => ({ mat: SKULL, shell: shell(10, 12, ([a, b, c]) => {
  const t = (b+1)/2, w = wide*(1 - .55*t)
  return [x + lean*t*t + a*w, 18 + (3.4+high)*t, c*w]
}) })
const hairs: Record<Profile['dogHair'], Animal['skull']> = {
  none: [],
  // One big puff all over the crown, with a row of small curls along the forehead.
  curls: [puff([0,16,-4,16.4], ...[-1.1,-.55,0,.55,1.1].map((a): P4 => [17*Math.sin(a), 15+16*Math.cos(a), -2-7*a*a, 6.6]), // the outline from the front
    ...[-1,1].flatMap((m): P4[] => [[m*6.4,25,6,6.6], [m*13.6,19.5,3,5.4], [m*6.6,25.5,-13,7], [m*13.6,16,-13.5,6.8], [m*6.8,14,-18.5,7]]),
    ...[-10.5,-3.6,3.6,10.5].map((x): P4 => [x, 17-.02*x*x, 13.6-.035*x*x, 4.8]))],
  // Just a wisp that stands up a little, as if slept on.
  tuft: [strand(-1.6,1.5,3.4,1.8), strand(.8,3,4.6,2)],
}

type Marks = { white?: boolean, brow?: boolean, muzzle?: boolean, patched?: boolean,
  /** Reach of the markings, see `uMark` and `uTrim` in gl.ts. */
  mark?: [blaze: number, mask: number, belly: number, saddle: number], trim?: [socks: number, tip: number, spots: number, patch: number] }
const marks: Record<Profile['dogPattern'], Marks> = {
  solid: {},
  patch: { trim: [0,0,0,8.6] },
  mask: { white: true, brow: true, mark: [0,.74,.24,0], trim: [.34,.3,0,0] },
  blaze: { white: true, mark: [3.4,.5,.34,0], trim: [.62,.3,0,0] },
  muzzle: { muzzle: true },
  saddle: { white: true, mark: [3.2,.3,.34,.55], trim: [.9,.36,0,0] },
  spots: { trim: [0,0,.34,0] },
  patches: { patched: true },
}
const WHITE = '#fdf4e6'
function look({ dogFur: fur, dogAccent: accent, dogPattern, dogEars }: Profile, dark: boolean): Look {
  const { white, brow, muzzle, patched, mark = [0,0,0,0], trim = [0,0,0,0] } = marks[dogPattern], coat: CatCoat = { fur, eyes: WHITE, pattern: 'solid', collar: 'none' }
  const base = lookOf(coat, dark), { uNose: _, uInk: _ink, uEye: _eye, uEyeRim: _rim, ...rest } = base.coat // its face is drawn differently
  const uPal = [...rest.uPal as number[]], paint = (at: number, color: number[]) => uPal.splice(at*3, 3, ...color), own = rgb(fur), second = rgb(accent)
  const blend = (to: number[], k: number) => own.map((v, i) => v + (to[i]-v)*k)
  // Markings always show: in a shade of its own where both colours are alike, and never white on white.
  const spot = dogPattern !== 'solid' && contrast(fur, accent) < 1.25 ? blend(rgb(contrast(fur, '#000000') < 3 ? '#d9995a' : '#64402e'), .35) : second, pale = contrast(fur, WHITE) < 1.35 ? blend(spot, .4) : rgb(WHITE)
  paint(1, white ? pale : own); paint(2, brow ? pale : own); paint(3, spot)
  paint(4, white && !mark[3] ? own : spot); paint(6, muzzle ? spot : white ? pale : own)
  // On a black muzzle the nose is the lighter one.
  const NOSE = '#2b2326'; paint(PAD, rgb(contrast(muzzle ? accent : white ? WHITE : fur, NOSE) < 1.6 ? '#5a5764' : NOSE)); paint(HAIR, second)
  return { ...base, coat: { ...rest, uPal, uPattern: patched ? 4 : 0, uMark: mark, uTrim: trim, uIrisRim: rgb('#faf5eb'), uFold: ears[dogEars].fold ?? -1, uShade: ink(fur) === '#fbf9f4' ? .70 : .87,
    uLining: (lookOf({ ...coat, fur: accent }, dark).coat.uPal as number[]).slice(18, 21) } }
}

const shader = sceneFs.replace('\n', '\n#define DOG\n')
function dog(ear: Ear, tail: Tail, hair: Animal['skull']): Animal {
  // On its back, all four paws in the air, bent and limp.
  const belly = toppled({ hip: [-5,0,14], mid: [8,-2,14.4], chest: [21,-1,13.8], neck: [31,2,13.4], head: [44,7],
    shoulder: [9,20,6,6.2], paw: [17,12,23], joint: [8.4,-4,3,10.4], knee: [17.6,-6,11,7.6], foot: [19,-17,18], tail: tail.back ?? aside })
  return {
    look,
    shader, jaw: true, arch: 0, paw: 1, size: SIZE, round: [25, 21.2, 22, 2.3], ear, tail: { ...tail, inward: .3, apart: true },
    skull: [...skull, ...hair],
    // Small and dark, nearly round.
    eye: ([wide, upper, lower, open, x, y]) => [wide*.52, upper*.49, lower*.48, open, x, y],
    moves, paddle: 1, trots: true,
    poses: {
      // Straight front legs, the back one slope from the ears down to the rump.
      sit: pose({ hip: [14.5,-15,15], mid: [23,-8.5,14.4], chest: [29,0,14.4], neck: [38,3.5,14.4], head: [52,7],
        shoulder: [7,24,7.5,6.4], paw: [7.4,2.6,13], joint: [9.4,16.5,-8,11.6], knee: [14.8,10,-2.5,8.2], foot: [14.4,2.8,4], tail: tail.guide }),
      stand: pose({ hip: [29,-19,12.8], mid: [29.5,-6,13], chest: [30,7,13.4], neck: [39,13,12.6], head: [53,18],
        shoulder: [7,26,8,6.4], paw: [7,2.6,10], joint: [7.4,25,-18,9], knee: [8.4,14,-16,6.4], foot: [7.6,2.6,-19], tail: behind(tail.guide, 29,-19) }),
      crouch: pose({ hip: [17,-15,14.2], mid: [20,-4,14], chest: [17.5,8,13], neck: [26,13,12.8], head: [37,17],
        shoulder: [8,17,9,6.4], paw: [8.4,2.6,15], joint: [9.4,15,-13,10.8], knee: [14.4,10,-6,8], foot: [13,2.7,-6], tail: behind(tail.guide, 17,-15) }),
      // Down on the elbows, rump up: an invitation.
      bow: pose({ hip: [33,-19,13], mid: [26,-7,12.8], chest: [15.5,8,12.6], neck: [21,15,12.2], head: [31,22],
        shoulder: [8,13,11,6.2], paw: [9.4,2.4,34], joint: [7.8,29,-19,9.2], knee: [8.8,16,-16,6.4], foot: [8,2.6,-20], tail: behind(tail.guide, 33,-19) }),
      // Lying at the door, head up.
      peer: pose({ hip: [13.5,-18,14.4], mid: [16.5,-6,14], chest: [19,6,13.2], neck: [28,10,13], head: [42,14],
        shoulder: [9,14,10,6.4], paw: [9.6,2.4,34], joint: [10.8,11.5,-15,11], knee: [16.4,8.8,-6,8.6], foot: [15.4,2.6,4], tail: tail.floor ?? flat }),
      // Dropped flat, chin on its front paws, hind legs left lying behind.
      sleep: pose({ hip: [11.5,-19,13], mid: [13.5,-6,13.6], chest: [13,7,13], neck: [15,15,12.2], head: [23.5,22],
        shoulder: [10,9,12,6.2], paw: [9,2.4,43], joint: [11.6,9.6,-19,10.4], knee: [16,5.4,-27,6.8], foot: [16,2.6,-37], tail: tail.floor ?? flat }),
      // Flat as well, but ready to get up as soon as someone says so.
      mope: pose({ hip: [13.5,-17,14.4], mid: [14.5,-5,14], chest: [12.5,8,13], neck: [14.5,15,12.2], head: [23,22],
        shoulder: [9.6,10,12,6.2], paw: [9.6,2.2,42], joint: [10.8,11.5,-15,10.8], knee: [16,8.8,-6,8.4], foot: [15,2.6,4], tail: tucked }),
      // Up on its haunches, the front paws hanging in front of its chest.
      ask: pose({ hip: [15,-12,15.2], mid: [26,-8.5,14.4], chest: [37,-4.5,14], neck: [46,-2,13.8], head: [60,1.5],
        shoulder: [8,32,3,6.2], paw: [7.4,23,17], joint: [9.6,16,-7,11.6], knee: [15,9.8,1,8.2], foot: [14.4,2.8,8], tail: tail.guide }),
      // Landed on its seat, front paws apart.
      catch: pose({ hip: [13.4,-15,15.4], mid: [21,-9.5,14.6], chest: [27,-2,14.2], neck: [36,1,14], head: [49,4.5],
        shoulder: [8.4,22,6,6.4], paw: [12.4,2.6,13], joint: [10,14.5,-7,11.6], knee: [17,8.6,2,8.2], foot: [17.6,4,11], tail: behind(tail.guide, 13.4,-15) }),
      belly, hug: belly,
      // Picked up under the chest: the legs hang from it and run on.
      held: pose({ hip: [14,-14,13.2], mid: [21,-5,13.2], chest: [27,4,13.6], neck: [37,7,13], head: [50,11],
        shoulder: [7.6,23,6,6.4], paw: [8.4,5,10], joint: [8.4,10,-14,10], knee: [10.6,0,-11,7.2], foot: [9.2,-10,-13], tail: behind(tail.guide, 14,-14) }),
      // Flies with everything stretched out.
      fall: pose({ hip: [21,-15,13], mid: [27,-5,13], chest: [28.5,6,13.4], neck: [38,10,12.8], head: [51,14],
        shoulder: [8.4,23,9,6.4], paw: [14.4,8,23], joint: [9,17,-15,9.6], knee: [13.4,9,-20,7], foot: [15,2,-27], tail: behind(tail.guide, 21,-15) }),
      // Dogs do not climb. Only for a cat that turns into one halfway down.
      get grip() { return this.fall } },
  }
}
const grown = new Map<string, Animal>()
/** The dog of a profile, made once for each set of parts. */
export function dogOf({ dogEars, dogTail, dogHair }: Profile): Animal {
  const key = dogEars+dogTail+dogHair, animal = grown.get(key) ?? dog(ears[dogEars], tails[dogTail], hairs[dogHair])
  grown.set(key, animal)
  return animal
}
