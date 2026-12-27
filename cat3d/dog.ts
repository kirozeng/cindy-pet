// Dogs on the cat's skeleton, one round head whose muzzle swells out of the face. A breed is one set of measures.
import { ink } from '../coat.ts'
import { moves } from './dogTasks.ts'
import { lookOf, rgb, type Coat } from './look.ts'
import { smooth, type V3 } from './math.ts'
import { PAD, SKULL, pose, shell, toppled, type Animal, type Sketch } from './rig.ts'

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

const SIZE = 1.1 // of the head
const ear = (path: Ear['path'], more: Partial<Ear> = {}): Ear => ({ path, root: [15,10], flat: .6, open: [0,50], ...more,
  // As it hangs. What lies over the head belongs to the head.
  hit: (x, y, side, yaw) => Math.hypot(x, y) > 20 && (more.folded && (more.both || side < 0) ? more.folded : path)
    .some(([a, b, c, r]) => Math.hypot(x - (side*a*Math.cos(yaw) + c*Math.sin(yaw))*SIZE, y - b*SIZE) < r*SIZE+1) })
const upright: Ear['path'] = [[13.6,8,-1,9.4], [15.4,17.5,-1.2,7.6], [17.4,25.5,-1,5], [18.6,32,-.6,2.4]]
const tip: Ear['path'] = [[13.6,9,-1,8.6], [16,19,-1,7.2], [22.5,24,.4,6.4], [28.6,17,1.6,3.4]]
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
export const ears = {
  tipped: ear(upright, { folded: tip, fold: .42, swing: .7 }),
  button: ear(upright, { folded: tip, both: true, fold: .42, swing: .7 }),
  small: ear([[13.2,9,-1,9.6], [14.8,16.5,-1.2,7.4], [16.6,23.5,-1,4.4], [17.6,28.4,-.6,2]]),
  tall: ear([[13.2,8,-1,10.4], [16,18.5,-1.2,9.4], [19.2,28.5,-1,6.4], [21.2,36,-.6,2.6]]),
  bat: ear([[15,8,-1,8.4], [17.2,15.5,-1.1,8], [19,21.5,-1,6.9], [20.2,26,-.7,5]]),
  // Only the tips tip over.
  half: ear(upright, { folded: [[13.6,8,-1,9.4], [15.8,18.5,-1.2,7.6], [20,25.6,0,5.8], [25.8,23,1.6,3.6]], both: true, fold: .55, swing: .8 }),
  hanging: drop([[13,13,-3,5.8], [21.6,14,-3.5,7.8], [28.2,4.6,-2.5,10], [28,-7,-1,7.6]], { flat: .5, open: [18,82] }),
  // Long and low, round at the end.
  long: drop([[15,7,-3,5.4], [22.6,6,-3.5,7.4], [27,-5,-2.5,9.2], [26.2,-17,-1,8.6]], { flat: .46, open: [18,82] }),
  // Short, close to the cheek, down to a soft point.
  close: drop([[13.5,13,-3,6.4], [21,13,-3,8], [25.6,4.5,-2,8], [25.4,-5,-.5,4.4]], { flat: .5, open: [18,82] }),
  // High and thin, a narrow leaf.
  leaf: drop([[11.5,15,-2,5.6], [19.5,17.5,-2,6.8], [25.8,9,-1,7], [27,-2,.5,3.4]], { flat: .5, open: [14,70] }),
  short: drop([[14.5,12,-1,6], [20.5,15.5,0,6.6], [25.4,9.6,1,5.8], [26.6,2.6,2,3]]),
  woolly: drop([[17,9,-1,7], [22.5,5,0,8.6], [25,-3,1,9.6], [25,-9,1.5,8.4]], { root: [17,9], flat: .85 }),
} satisfies Record<string, Ear>

// Out to the side and up, clear of long ears.
const up: V3[] = [[1,9,-26],[6,8.5,-33],[14,9,-38],[23,11.5,-41],[31.5,16,-42.5],[38.5,22,-43],[43,29.5,-43],[45.5,37.5,-42]]
/** Lying on the floor, and pulled in around the side. */
const flat: V3[] = [[2,9,-30],[7,6.5,-37],[14,5,-42],[22,4.5,-45],[31,4.5,-46],[40,4.5,-45],[48,4.5,-42],[55,4.5,-38]]
/** On its back, the tail over the edge. */
const aside: V3[] = [[28,12,-8],[36,11,-7],[44,8,-5],[50,3,-3],[53,-3,0],[52,-8,3],[48,-12,5],[42,-14,7]]
/** Up along the back, seen from behind. */
const beside: V3[] = [[2,2,-15],[8,2,-21],[16,4,-24],[24,8,-24],[31,14,-22],[36,21,-19],[39,29,-16],[40,37,-13]]
const tucked: V3[] = [[2,9,-28],[9,6,-30],[17,4,-27],[23,3.6,-21],[26,3.6,-14],[27,3.6,-7],[26,3.6,0],[24,3.6,6]]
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
  /** Stout ones are wider all over, their legs further apart. */
  const put = (s: Sketch, build = pose) => {
    const across = <P extends number[]>([x, ...rest]: P) => [x*stout, ...rest] as unknown as P, thick = ([y, z, r]: V3): V3 => [y, z, r*stout]
    return build({ ...s, hip: thick(s.hip), mid: thick(s.mid), chest: thick(s.chest), shoulder: across(s.shoulder), paw: across(s.paw), joint: across(s.joint), knee: across(s.knee), foot: across(s.foot) })
  }
  /** The tail as it is worn when sitting, wherever the hips have gone. */
  const behind = (y: number, z: number) => tail.guide.map(([a, b, c]): V3 => [a, b+y-14.5, c+z+15])
  // On its back, all four paws in the air, bent and limp.
  const belly = put({ hip: [-5,0,14], mid: [8,-2,14.4], chest: [21,-1,13.8], neck: [31,2,13.4], head: [44,7],
    shoulder: [9,20,6,6.2], paw: [17,12,23], joint: [8.4,-4,3,10.4], knee: [17.6,-6,11,7.6], foot: [19,-17,18], tail: aside }, toppled)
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
    shader: '#define DOG\n', arch: 0, paw: 1, size: SIZE, ear, tail: { ...tail, inward: .3 },
    skull: [{ shell: shell(30, 44, face), mat: SKULL }, { shell: nose, mat: PAD },
      ...curls.map(([x, y, z, r]) => ({ shell: shell(9, 14, p => [x + p[0]*r, y + p[1]*r, z + p[2]*r]), mat: SKULL }))],
    // Small and dark, nearly round.
    eye: ([wide, upper, lower, open, x, y]) => [wide*.52, upper*.49, lower*.48, open, x, y],
    moves, paddle: 1, rump: tail.long[0] < 15 ? 1.9 : 1,
    poses: {
      // Straight front legs, the back one slope from the ears down to the rump.
      sit: put({ hip: [14.5,-15,15], mid: [23-low*.5,-8.5,14.4], chest: [29-low,0,14.4], neck: [38-low,3.5,14.4], head: [52-low,7],
        shoulder: [7,24-low,7.5,6.4], paw: [7.4,2.6,13], joint: [9.4,16.5-low*.4,-8,11.6], knee: [14.8,10,-2.5,8.2], foot: [14.4,2.8,4], tail: tail.guide }),
      stand: put({ hip: [29-low,-19,12.8], mid: [29.5-low,-6,13], chest: [30-low,7,13.4], neck: [39-low,13,12.6], head: [53-low,18],
        shoulder: [7,26-low,8,6.4], paw: [7,2.6,10], joint: [7.4,25-low,-18,9], knee: [8.4,14-low*.6,-16,6.4], foot: [7.6,2.6,-19], tail: behind(29-low,-19) }),
      crouch: put({ hip: [17-low*.3,-15,14.2], mid: [20-low*.5,-4,14], chest: [17.5-low*.3,8,13], neck: [26-low*.5,13,12.8], head: [37-low*.6,17],
        shoulder: [8,17-low*.3,9,6.4], paw: [8.4,2.6,15], joint: [9.4,15,-13,10.8], knee: [14.4,10,-6,8], foot: [13,2.7,-6], tail: behind(17-low*.3,-15) }),
      // Down on the elbows, rump up: an invitation.
      bow: put({ hip: [33-low*.9,-19,13], mid: [26-low*.5,-7,12.8], chest: [15.5,8,12.6], neck: [21,15,12.2], head: [31,22],
        shoulder: [8,13,11,6.2], paw: [9.4,2.4,34], joint: [7.8,29-low*.9,-19,9.2], knee: [8.8,16-low*.6,-16,6.4], foot: [8,2.6,-20], tail: behind(33-low*.9,-19) }),
      // Lying at the door, head up.
      peer: put({ hip: [13.5,-18,14.4], mid: [16.5,-6,14], chest: [19-low*.3,6,13.2], neck: [28-low*.4,10,13], head: [42-low*.5,14],
        shoulder: [9,14,10,6.4], paw: [9.6,2.4,34], joint: [10.8,11.5,-15,11], knee: [16.4,8.8,-6,8.6], foot: [15.4,2.6,4], tail: flat }),
      // Dropped flat, chin on its front paws, hind legs left lying behind.
      sleep: put({ hip: [11.5,-19,13], mid: [13.5,-6,13.6], chest: [13,7,13], neck: [15,15,12.2], head: [23.5,22],
        shoulder: [10,9,12,6.2], paw: [9,2.4,43], joint: [11.6,9.6,-19,10.4], knee: [16,5.4,-27,6.8], foot: [16,2.6,-37], tail: flat }),
      // Flat as well, but ready to get up as soon as someone says so.
      mope: put({ hip: [13.5,-17,14.4], mid: [14.5,-5,14], chest: [12.5,8,13], neck: [14.5,15,12.2], head: [23,22],
        shoulder: [9.6,10,12,6.2], paw: [9.6,2.2,42], joint: [10.8,11.5,-15,10.8], knee: [16,8.8,-6,8.4], foot: [15,2.6,4], tail: tucked }),
      // Up on its haunches, the front paws hanging in front of its chest.
      ask: put({ hip: [15,-12,15.2], mid: [26-low*.3,-8.5,14.4], chest: [37-low*.8,-4.5,14], neck: [46-low*.9,-2,13.8], head: [60-low,1.5],
        shoulder: [8,32-low*.8,3,6.2], paw: [7.4,23-low*.7,17], joint: [9.6,16,-7,11.6], knee: [15,9.8,1,8.2], foot: [14.4,2.8,8], tail: tail.guide }),
      // Landed on its seat, front paws apart.
      catch: put({ hip: [13.4,-15,15.4], mid: [21-low*.4,-9.5,14.6], chest: [27-low*.8,-2,14.2], neck: [36-low*.9,1,14], head: [49-low,4.5],
        shoulder: [8.4,22-low*.8,6,6.4], paw: [12.4,2.6,13], joint: [10,14.5,-7,11.6], knee: [17,8.6,2,8.2], foot: [17.6,4,11], tail: behind(13.4,-15) }),
      belly, hug: belly,
      // Picked up under the chest: the legs hang from it and run on.
      held: put({ hip: [14,-14,13.2], mid: [21,-5,13.2], chest: [27,4,13.6], neck: [37,7,13], head: [50,11],
        shoulder: [7.6,23,6,6.4], paw: [8.4,5+low*.5,10], joint: [8.4,10,-14,10], knee: [10.6,0,-11,7.2], foot: [9.2,-10+low*.6,-13], tail: behind(14,-14) }),
      // Flies with everything stretched out.
      fall: put({ hip: [21,-15,13], mid: [27,-5,13], chest: [28.5,6,13.4], neck: [38,10,12.8], head: [51,14],
        shoulder: [8.4,23,9,6.4], paw: [14.4,8,23], joint: [9,17,-15,9.6], knee: [13.4,9,-20,7], foot: [15,2,-27], tail: behind(21,-15) }),
      // Belly to the wall, seen from behind. Its arms are too short for this.
      grip: put({ hip: [6,-4,15.4], mid: [18,-4,15], chest: [31,-1,14.2], neck: [40,2,13], head: [52,3],
        shoulder: [11,36,4,6.6], paw: [28,60,13], joint: [9,4,-2,10.4], knee: [18,2,5,7.4], foot: [19,-10,12], tail: beside }) },
  }
}
