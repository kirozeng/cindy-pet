// The pony on the cat's skeleton: a head like an egg with a big round muzzle, a strong neck, stout legs that end in hooves, and a mane in a
// few big waves. With a horn it is a unicorn, with stripes a zebra. At rest it sits, and gets up for whatever it does.
import { contrast } from '../coat.ts'
import type { Profile } from '../profile.ts'
import type { Look } from './gl.ts'
import { blend, rgb, rims } from './look.ts'
import { DEG, add, mix, smooth, type V3 } from './math.ts'
import { moves } from './ponyTasks.ts'
import { mane, type Lock } from './ponyMane.ts'
import { ponyFs } from './ponyShader.ts'
import { SKULL, pose, shell, type Animal, type Ear } from './rig.ts'

const HORN = 14
type Outfit = Pick<Profile, 'ponyHorn' | 'ponyMane' | 'ponyTail'>

const W = 18.8, H = 20, D = 18.2
/** The muzzle: its middle and half its size. The shader has the same numbers. */
const MUZZLE: V3 = [0,-11.2,12.4], FULL: V3 = [13.4,10.8,12.4]
// Narrow on top, with a full forehead, and wider in the cheeks. The muzzle is a form of its own, as wide as the face almost.
const skull = shell(28, 40, ([x, y, z]) => {
  const k = (Math.abs(x)**2.15 + Math.abs(y)**2.15 + Math.abs(z)**2.15)**(-1/2.15), wide = 1 - .075*y*k
  return [x*k*W*wide, y*k*H, z*k*D*(1 - .03*y*k)]
})
const muzzle = shell(20, 34, ([x, y, z]) => {
  const k = (Math.abs(x)**2.3 + Math.abs(y)**2.3 + Math.abs(z)**2.3)**(-1/2.3)
  return [MUZZLE[0]+x*k*FULL[0], MUZZLE[1]+y*k*FULL[1], MUZZLE[2]+z*k*FULL[2]]
})

/** Short and stout, its winding in three soft turns. */
const horn = (() => {
  const root: V3 = [0,13.4,11.6], tip: V3 = [0,36,20.6]
  const way = add(tip, root, -1), long = Math.hypot(...way), up = way.map(v => v/long) as V3, ahead: V3 = [0,-up[2],up[1]]
  return shell(40, 24, ([x, y, z]) => {
    const t = (1-Math.acos(Math.max(-1, Math.min(1, y)))/Math.PI), a = Math.atan2(x, z), r = 4.9*(1-t)**.72*smooth(0, .03, t+.01)
    const turn = .5+.5*Math.cos(a + t*Math.PI*2*3.1), swell = r*(1 + .17*(turn-.5)*smooth(1, .8, t))
    return add(add(mix(root, tip, t), [1,0,0], Math.sin(a)*swell), ahead, Math.cos(a)*swell)
  })
})()

// Out from the root of one ear, over the forehead to the other side in one wave, and up at its end. Behind a horn it stays further back.
const wave: P4[] = [[9.6,15,-8.6,4.6], [7.4,21,-3.4,7.4], [.4,23,3,9], [-7.2,19.8,8.6,9.2], [-14.2,14.2,10.4,7.2], [-19.6,10.6,9.6,4.2], [-23.4,11.6,9,2], [-25.2,14.6,8.6,.6]]
const aside: P4[] = [[9.6,15,-9,4.6], [7,20.8,-5.6,7], [0,22.4,-2.4,7.8], [-8,19.2,2.8,7.8], [-14.6,13.8,7,6.6], [-19.6,10.4,8.4,4], [-23.4,11.4,8.4,2], [-25.2,14.4,8.2,.6]]
const manes: Record<Outfit['ponyMane'], Lock[]> = {
  // Three layers down the back of the neck and a little to one side, each with its end turned out.
  long: [
    { path: [[5,-6,-12,6.6], [7.8,-14,-14.4,8.6], [10.4,-20.6,-17,7.2], [13.4,-24.4,-21.4,4.2], [16,-24,-26,2], [17.2,-21.4,-28.8,.6]], fixed: 2, flat: .62, up: [.6,0,-.8], limp: .05 },
    { path: [[5,5,-13,7.6], [8,-4.6,-16.4,10], [10.6,-12.6,-18.4,8.6], [13.6,-17.4,-22.4,5], [16.4,-17.2,-27.4,2.2], [17.6,-14.6,-30.6,.6]], fixed: 2, flat: .62, up: [.6,0,-.8], limp: .05 },
    { path: [[4,18.4,-5,7.6], [6.6,15.6,-12.6,10], [9.6,6.8,-17.6,10.6], [12.4,-1.4,-20.4,8.6], [15.4,-5.8,-24.4,5], [18,-5,-29.4,2.2], [19.2,-2,-32.4,.6]], fixed: 3, flat: .62, up: [.5,.5,-.8], limp: .05 },
    { path: wave, fixed: 6, flat: .6, up: [.25,.85,.45], limp: .03, rings: 34 },
  ],
  // Cut short, it stands up by itself in round steps from the forehead down to the nape.
  short: [
    { path: [30, 15, 1, -13, -27, -41, -55, -69, -83, -97, -110].map((a, i): P4 => [0, 21*Math.cos(a*DEG)-.5, 20*Math.sin(a*DEG)-1, [3.4,4.7,6.2,5,6.4,5,6.2,4.8,5.6,4.2,3.2][i]]), fixed: 11, flat: 2.9, up: [0,1,.3], rings: 40 },
    { path: [[7,18,-3,4.4], [3.6,21.6,2.4,6.8], [-2.6,20.6,8.4,7], [-8.6,16.8,10.6,5], [-12.6,14.8,10.4,2.4], [-14.6,16.6,10.2,.6]], fixed: 6, flat: .62, up: [.25,.85,.45], limp: .03 },
  ],
  // The same wave and layers in round curls.
  curly: [
    { path: [[5,4,-13,7], [8,-5,-16.6,9.6], [9.4,-12.6,-16.4,7], [11,-20,-18,8.8], [12,-26.6,-18,5.6], [14,-30.6,-21.6,5.6], [16,-29,-25.4,3.2]], fixed: 2, flat: .8, up: [.6,0,-.8], limp: .06, rings: 34 },
    { path: [[4,18.4,-5,7.4], [6.6,16,-12.4,10.2], [9.4,8.4,-17,8], [12.4,.6,-20,9.6], [13.6,-6.6,-21,6.2], [16.4,-11.6,-24.4,6.4], [18.4,-10,-29,3.4]], fixed: 3, flat: .8, up: [.5,.5,-.8], limp: .06, rings: 34 },
    { path: [[9,15,-7,5], [7.4,20.6,-1,8.6], [1.6,21.6,5.6,7], [-4.4,20,9.4,8.8], [-10.6,16,10.4,6], [-15.4,13.6,9.6,6.8], [-19.6,10.4,8.4,4], [-22,12.6,8,2.8]], fixed: 6, flat: .8, up: [.3,.9,.3], limp: .05, rings: 34 },
  ],
}
type P4 = [number, number, number, number]

// Thick and round, well apart, tips a little outwards.
const leaf: Ear['path'] = [[11.6,12.6,-2.6,5.6], [13.6,18.2,-2.8,6.9], [15.4,23.6,-2.6,6.8], [16.8,27.8,-2.3,5.7], [17.7,30.4,-2,4], [18.1,31.7,-1.9,2.2], [18.25,32.1,-1.8,.4]]
const ear: Ear = { path: leaf, root: [11,14], flat: .62, open: [10,62], swing: .8,
  hit: (x, y, side, yaw) => y > 15 && leaf.some(([a, b, c, r]) => Math.hypot(x-(side*a*Math.cos(yaw)+c*Math.sin(yaw)), y-b) < r+2.5) }

type Tail = Animal['tail'] & { guide: V3[] }
/** Lying down, it lies along the side. */
const laid: V3[] = [[2,16,-27],[8,12.5,-33.5],[16,10,-36.5],[25,9,-35],[32,8.6,-29.5],[36.4,8.4,-22],[38.4,8,-14],[38.6,7,-6]]
// Short and full: up out of the rump, over and down, with its end turned out, or rolled up.
const tails: Record<Outfit['ponyTail'], Tail> = {
  straight: { guide: [[1,3,-14],[2.4,8,-19],[4.6,9.6,-25],[7,5.4,-29.6],[8.6,-1,-31.4],[10,-6.6,-33],[12,-9.4,-37],[14,-8.4,-41.6]], long: [37,35], radius: u => 4 + 4.4*Math.sin(Math.PI*Math.min(1,u*1.02)**.8) - 3.3*u**3 },
  curly: { guide: [[1,3,-14],[2.4,8.6,-19],[5,9.6,-25.4],[8.6,4.4,-30],[11.4,-3,-31.6],[16,-7.6,-31],[21.6,-6,-29.6],[23,0,-28.6]], long: [47,42], radius: u => 4 + (3.9 - 1.3*Math.cos(u*Math.PI*6.4))*Math.sin(Math.PI*Math.min(1,u*.97)**.8), tube: [60,16,[0,.3,1]] },
}
const poses = (tail: V3[]) => {
  /** The tail with the hips at y and z, never down through the ledge. */
  const behind = (y: number, z: number, low = 7): V3[] => tail.map(([a, b, c]) => [a, Math.max(low + .12*(b+28), b+y+2), c+z+2])
  return {
    sit: pose({ hip: [15.8,-14,16.2], mid: [23.5,-7.4,15.4], chest: [29,.4,13.8], neck: [40.5,4,12.2], head: [57,7],
      shoulder: [7.8,27,5,6.6], paw: [8,2.8,10], joint: [9.8,13.2,-13,10.8], knee: [15,9.4,-6.5,8], foot: [16.4,2.8,0], tail: behind(16,-16) }),
    stand: pose({ hip: [27.6,-13,16.4], mid: [27.4,-4,15.6], chest: [30,5,14.4], neck: [42,10,12.2], head: [58,14],
      shoulder: [7.9,23,7.5,6.2], paw: [8.4,2.8,10], joint: [8.8,22,-14,7.4], knee: [9.6,12,-14.5,6], foot: [9.4,2.8,-14.5], tail: behind(28,-13.5) }),
    crouch: pose({ hip: [19,-13.5,16.6], mid: [20.6,-4.5,16], chest: [21,5.5,14.6], neck: [30,11,12.2], head: [43,16],
      shoulder: [7.6,16,8.5,6.2], paw: [8.8,2.8,12.5], joint: [9,15,-12,8.4], knee: [12.6,9.8,-7,6.8], foot: [12.4,2.8,-5], tail: behind(20,-14) }),
    // Head down to the ground in front, rump up.
    bow: pose({ hip: [28,-16,16.6], mid: [24,-6.5,16], chest: [18.5,5,14.4], neck: [20.5,14,12], head: [29,23.5],
      shoulder: [7.8,14,7,6], paw: [10.8,2.6,11], joint: [7.8,22,-17,7], knee: [9,12,-17,5.6], foot: [9,2.8,-17], tail: behind(28,-16) }),
    peer: pose({ hip: [24,-15,16.8], mid: [22.5,-5.5,16.2], chest: [20,5.5,14.6], neck: [23.5,14,12], head: [32,23],
      shoulder: [7.4,15,10,6], paw: [9,2.6,17], joint: [8.2,18,-15,7.2], knee: [10.6,10.5,-14,5.8], foot: [10.4,2.8,-14], tail: behind(24,-15) }),
    // Reared up, forelegs bent in the air before its chest.
    ask: pose({ hip: [20.5,-9.5,17.6], mid: [30.5,-6.5,16.6], chest: [40,-1.5,14.8], neck: [51,2.6,12.4], head: [65,8],
      shoulder: [8,37,6,6.2], paw: [9.8,30.5,25.5], joint: [9.4,16,-7,8.4], knee: [11.6,9.5,-4,6.6], foot: [11,2.8,-3], tail: behind(22,-11) }),
    // Down on folded legs, chin on the ground.
    sleep: pose({ hip: [16,-13,16.8], mid: [16.8,-4,16.8], chest: [15.5,6,15], neck: [18.4,13,12.4], head: [22.4,21],
      shoulder: [10.4,10,7,6.2], paw: [16.4,2.8,3], joint: [11,10.5,-9,7.4], knee: [16,6.4,-10,5.8], foot: [17,2.8,-6], tail: laid }),
    mope: pose({ hip: [16,-14,16.6], mid: [16.4,-5,16.4], chest: [14.8,5,14.8], neck: [17.6,13.6,12.2], head: [23.4,23],
      shoulder: [10.6,10,7,6.2], paw: [16.6,2.8,3], joint: [11,10.5,-10,7.4], knee: [16,6.4,-11,5.8], foot: [17,2.8,-7], tail: laid }),
    held: pose({ hip: [12,-11.5,16.2], mid: [18.5,-4,16], chest: [25,3.5,14.6], neck: [36,7,12.2], head: [50,12],
      shoulder: [7.2,17,6,5.8], paw: [8.8,0,10], joint: [7.8,5,-12,7], knee: [9.4,-4,-10.5,5.6], foot: [9,-12,-9], tail: behind(12,-11.5,-40) }),
    fall: pose({ hip: [23,-14,16.2], mid: [25.5,-4.5,16], chest: [27.5,5.5,14.6], neck: [38.5,9.5,12.2], head: [52,15],
      shoulder: [7.2,20,8.5,5.8], paw: [12,5,17], joint: [7.8,17,-15,7], knee: [11,9.5,-20,5.6], foot: [12.5,3,-24], tail: behind(26,-14,-40) }),
    get catch() { return this.sit }, get grip() { return this.fall },
    // It never lies on its back.
    get belly() { return this.mope }, get hug() { return this.mope },
  } satisfies Animal['poses']
}

/** As wide as the leg, a little wider at the ground, flat below. */
const hoof = shell(12, 22, ([x, y, z]) => {
  const flat = Math.sign(y)*Math.abs(y)**.5, k = (1-Math.abs(flat)**6)**(1/6) || 0, r = Math.hypot(x, z) || 1, wide = Math.max(.02, k)*(1 - .07*(flat+1)/2)
  return [x/r*wide, flat*(flat > 0 ? .66 : .94), z/r*wide*(z < 0 ? 1.02 : .74)]
})

/** Around the body from the back, in half turns, along it from the hips, and how large. Most are on the rump. */
const spots = [[.34,-5,3.8],[.20,2,3.2],[.14,-13,3.4],[.32,11,2.8],[.22,19,2.4],[.44,20,2.2],[-.28,-3,3.8],[-.12,10,2.8],[-.34,9,2.8],[-.30,-15,2.8],[-.44,20,2.2],[-.02,-7,2.6]]
  .flatMap(([turn, along, r]) => { const over = Math.max(0, -along)/17, wide = 17*Math.cos(over); return [wide*Math.sin(turn*Math.PI), wide*Math.cos(turn*Math.PI), along > 0 ? along : -17*Math.sin(over), r] })
function look(profile: Profile, dark: boolean): Look {
  const { ponyCoat, ponyHair, ponyTip, ponyPattern } = profile, coat = rgb(ponyCoat), deep = contrast(ponyCoat, '#241d22') < 4, dim = contrast(ponyCoat, '#241d22') < 2.2, pale = contrast(ponyCoat, '#fffaf0') < 1.5
  const striped = ponyPattern === 'stripes'
  // Stripes have the colour of the mane, and so has the muzzle then. Where that is the colour of the coat as well, they are dark, or white on a dark coat.
  const stripe = contrast(ponyCoat, ponyHair) > 1.5 ? rgb(ponyHair) : rgb(deep ? '#fff6ea' : '#4a3a3a')
  const nose = striped ? blend(stripe, coat, .16) : pale ? blend(coat, rgb('#f6b9bd'), .46) : blend(coat, rgb('#ffdfaa'), deep ? .44 : .56), line = blend(nose, rgb('#4a2418'), .74)
  // Markings are white, on a white coat a shade of the mane.
  const mark = striped ? stripe : pale ? blend(coat, rgb(ponyHair), .6) : rgb('#fff6ea')
  const hoof = ponyPattern === 'socks' ? mark : striped ? blend(stripe, coat, .08) : deep ? blend(coat, rgb('#f3dcc0'), .55) : pale ? blend(rgb(ponyTip), rgb('#8a6f86'), .35) : blend(coat, rgb('#4a2a20'), .62)
  return {
    fur: coat,
    coat: {
      uPal: [coat, nose, blend(coat, rgb('#f4a69b'), deep ? .42 : .62), mark, rgb(ponyHair), ...['#d83a43', '#d83a43', '#218c83', '#9472be', '#e3e6ec', '#6b7280', '#bb98db'].map(rgb), hoof, rgb(ponyHair), rgb('#ffdc94'), rgb(ponyTip)].flat(),
      // An eye all black. Only on a dark coat it needs a fine pale line around it.
      uPupil: rgb('#1d171a'), uSet: [...dim ? rgb('#f3e2cc') : coat, +dim], uLine: line, uNose: striped ? blend(nose, rgb('#0d0b10'), .6) : blend(nose, rgb('#7a3b22'), .5), uBlush: [...rgb('#f0817f'), pale && !striped ? .34 : 0],
      uMark: [+(ponyPattern === 'star'), +(ponyPattern === 'socks'), +(ponyPattern === 'spots'), +striped], uSpot: spots,
    },
    edge: rims(dark),
  }
}

const grown = new Map<string, Animal>()
/** The pony of a profile, made once for each set of parts. */
export function ponyOf({ ponyHorn, ponyMane, ponyTail }: Outfit): Animal {
  const key = ponyHorn+ponyMane+ponyTail, had = grown.get(key)
  if (had) return had
  const { guide, ...tail } = tails[ponyTail]
  // A horn has the forehead to itself: the mane begins behind it.
  const locks = ponyHorn === 'none' ? manes[ponyMane] : ponyMane === 'short' ? [{ ...manes.short[0], path: [[0,20.6,3.4,3.4], ...manes.short[0].path.slice(2)] as P4[], fixed: 10 }]
    : manes[ponyMane].map(lock => lock.path === wave ? { ...lock, path: aside } : lock)
  const animal: Animal = {
    look, shader: ponyFs, jaw: true, poses: poses(guide), moves, ear, round: [W, H, D, 2.15], arch: 0, paw: .96, hoofs: true, sole: hoof, measured: true, trots: true, paddle: .5, elbow: [.1,0,-.4], rest: [-40,-30],
    skull: [{ shell: skull, mat: SKULL }, { shell: muzzle, mat: SKULL }, ...ponyHorn === 'horn' ? [{ shell: horn, mat: HORN }] : []], hair: mane(locks),
    tail: { ...tail, apart: true, inward: .5, raised: guide.map(([a, b, c], i): V3 => [a, b+28+i*3.4, c-10+i*1.2]) },
    eye: ([wide, upper, lower, open, x, y]) => [wide*.285, upper*.35, lower*.335, open, x, y],
  }
  grown.set(key, animal)
  return animal
}
