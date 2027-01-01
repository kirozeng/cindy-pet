// The owl: an egg of a body that runs straight into a big round head, a flat face with two huge eyes, wings folded at
// its sides and two small feet. It stands on the skeleton the cat has. The spine is the egg, the front legs are its
// wings and the hind legs its feet.
import type { Look } from './gl.ts'
import { DEG, add, clamp, cross, dot, mix, scale, smooth, unit, type V3 } from './math.ts'
import { rgb, rims } from './look.ts'
import { owlFs } from './owlShader.ts'
import { owlMoves } from './owlClips.ts'
import { FP, FS, HJ, HP, pose, shell, type Animal, type Limbs, type PoseName } from './rig.ts'
import { owlEars, owlPatterns, type Profile } from '../profile.ts'

type P4 = [number, number, number, number]
/** Materials. 13 is the one that takes no highlight, see `light` in gl.ts. */
const FACE = 1, WING = 3, HORN = 13
const SKULL = { wide: 26, high: 19, front: 18.6, back: 19.4 }
/** Where an eye sits on the face, and its radius. */
const EYE: V3 = [10.2, 1, 8.3]

/** A point on the head in the direction of `p`, which runs over the unit sphere. */
function surface(p: V3): V3 {
  const e = 2.3, [x, y, z] = scale(p, (Math.abs(p[0])**e + Math.abs(p[1])**e + Math.abs(p[2])**e)**(-1/e))
  const X = x*SKULL.wide, Y = y*SKULL.high
  // Two shallow dishes around the eyes, and the brow and beak between them stand out a little.
  const far = Math.hypot((Math.abs(X)-EYE[0])/12, (Y-EYE[1])/11.5), dish = z > 0 ? (1.1*Math.exp(-((far-1.15)**2)/.05) - 1.3*Math.exp(-(far**2)*1.6))*smooth(.1, .6, z) : 0
  return [X, Y, z > 0 ? z*SKULL.front + dish : z*SKULL.back]
}
const skull = shell(32, 48, surface)
// Short and hooked, its tip turned down.
const beak = shell(12, 14, ([x, y, z]) => {
  const t = (1-y)/2, slim = 1 - .62*t**1.6
  return [x*3.3*slim, -4.6 + y*5.3, 16.6 + z*3.5*slim + 1.9*Math.sin(Math.PI*Math.min(1, t*1.05))]
})
const bead = [shell(6, 10), shell(10, 16)]

/** The little fan of a tail, from its root back and down. */
const fan = (y: number, z: number, down = 34): V3[] => Array.from({ length: 8 }, (_, i) => [0, y - Math.sin(down*DEG)*i*2.2, z - Math.cos(down*DEG)*i*2.2])
const feet = { joint: [10,10.6,.6,5.6] as P4, knee: [10.5,6.2,7,4.8] as P4, foot: [11,2.5,13] as V3 }
// A ball with a head on it, widest low down. The spine hardly bends: a body this wide would fold on the inside of a bend.
const sit = pose({ hip: [27,-3.8,28], mid: [30,-3.8,27.6], chest: [34.8,-3.5,24.8], neck: [40.6,-2.8,19.4], head: [46.8,4.4],
  shoulder: [22.6,34,-2.4,6.8], paw: [18,8.4,-15], ...feet, tail: fan(14, -25) })
// Low and wide, ready to go or just landed.
const crouch = pose({ hip: [26.6,-4,28.2], mid: [28.8,-4,28], chest: [32.4,-3.8,25.4], neck: [36.6,-3.2,19.6], head: [39.4,5.2],
  shoulder: [23.2,28.4,-1.4,6.8], paw: [18.4,4.4,-14], ...feet, foot: [12,2.5,13.4], tail: fan(13, -26, 20) })
// Leaning right over the edge, tail up.
const lean = pose({ hip: [26,-8.6,26.8], mid: [28.6,-5,26.8], chest: [32,0,24], neck: [35,5.4,19.4], head: [36.8,16.4],
  shoulder: [20.8,31,2,6.8], paw: [21,14,-19], ...feet, foot: [10.4,2.5,10.6], tail: fan(22, -27, -4) })
const low = pose({ hip: [26,-6.2,27.2], mid: [28,-5,27], chest: [30.8,-3.4,24.2], neck: [32.8,-1.4,19], head: [33,10.4],
  shoulder: [22,23.4,0,6.8], paw: [30,2.6,-6], ...feet, foot: [12.4,2.5,13.4], tail: fan(10, -25, 14) })
const held = pose({ hip: [0,.2,22.4], mid: [6.4,-.8,24], chest: [18,-1.2,22.6], neck: [28.4,.6,18.6], head: [39.6,3.4],
  shoulder: [18.4,22.6,-.6,6.8], paw: [34,5,-4], joint: [8.4,-9,3,6], knee: [8.8,-15.6,4,4.8], foot: [9.2,-21.4,5.6], tail: fan(-7, -15, 62) })
const poses: Record<PoseName, Float64Array> = {
  sit,
  // Tall and thinner: what was that?
  stand: pose({ hip: [22.4,-3,22.8], mid: [28.4,-2.6,23.2], chest: [39,-1.6,21], neck: [47.4,.4,17], head: [57,2.2],
    shoulder: [17.6,42,-1.6,6.6], paw: [16,14,-13], ...feet, foot: [9.8,2.5,10.8], tail: fan(14, -18, 54) }),
  crouch, catch: crouch, bow: lean, peer: lean, ask: lean, mope: low, belly: low, hug: low,
  // All feathers: the head sinks into the body until there is only a ball.
  sleep: pose({ hip: [25.2,-4.4,27.6], mid: [27.2,-4.3,27.2], chest: [32,-3.9,23.6], neck: [41.2,-3,17.8], head: [38,4],
    shoulder: [23,27,-1.4,7], paw: [17.6,3,-14], ...feet, foot: [11.2,2.3,12.8], tail: fan(12, -27, 18) }),
  held, grip: held,
  fall: pose({ hip: [21.4,-4.6,23.2], mid: [26,-3.2,24.4], chest: [33.4,-1.6,22.6], neck: [40.8,.8,18.2], head: [49.6,3.6],
    shoulder: [19,34.6,-1.6,7], paw: [42,50,-4], joint: [9,7.6,2.6,6], knee: [9.6,1,7,5], foot: [10.2,-4.6,11.2], tail: fan(14, -19, 4) }),
}

/** Wings and feet. A wing always keeps its length: where its end is asked to be only says which way it points. The
 *  further it is lifted the more it opens, from flat against the body to spread for everyone to see. */
const limbs: Limbs = (c, root, { place, hose, stamp, fine }) => {
  for (const [side, m] of [[0, -1], [1, 1]]) {
    const fs = FS+side*4, fp = FP+side*3, origin = place([0, 0, 0], root.chest, 1)
    const at = ([x, y, z]: V3) => place([x*m, y, z], root.chest, 1), way = (p: V3) => add(at(p), origin, -1)
    const s: V3 = [c[fs]*m, c[fs+1], c[fs+2]], d = unit(add([c[fp]*m, c[fp+1], c[fp+2]], s, -1))
    const open = smooth(-.86, -.1, d[1]), long = 26 + 10*open
    // Across the wing, from its front edge to the back one.
    const square = (v: V3) => unit(add(v, d, -dot(v, d))), w = square(mix([-.42, -.12, -.9], [0, -1, -.3], open)), n = cross(d, w)
    const p = (along: number, across: number, out = 0): V3 => add(add(add(s, d, along*long), w, across), n, out)
    const belly = 5.4*(1-open)
    // Three long feathers, one over the other when it is shut and a fan when it is open.
    for (const i of [2, 1, 0]) {
      const a = (i*(5 + 17*open) - 3*open)*DEG, reach = long*(1 - i*(.15 - .06*open)), go = add(scale(d, Math.cos(a)), w, Math.sin(a)), from = p(.38, i*2.2, belly - i*.9)
      const along = (k: number, out = 0): number[] => at(add(add(from, go, (reach-long*.38)*k), n, out - belly*k*.55))
      hose([[...along(0), 4.8], [...along(.5, .5), 5.8 + .5*open], [...along(.86), 4.9 + .8*open]], fine ? 18 : 10, fine ? 18 : 12, WING, way(n), i+1, .42)
    }
    // And the round upper part over them.
    hose([[...at(p(-.04, 0, 0)), 5.4], [...at(p(.2, 1.4, belly*.8)), 9], [...at(p(.46, 2.6 + open, belly)), 9.8], [...at(p(.66, 3 + open, belly*.7)), 7.2]], fine ? 24 : 14, fine ? 24 : 16, WING, way(n), 0, .46)

    const hp = HP+side*3, hj = HJ+side*4, planted = root.feet[2+side], foot = place([c[hp], c[hp+1], c[hp+2]], planted, 0), joint = place([c[hj], c[hj+1], c[hj+2]], root.hip, 0)
    const ground = place([0, 0, 0], planted, 0), to = (x: number, y: number, z: number): V3 => add(place([x, y, z], planted, 0), ground, -1)
    hose([[...add(foot, to(0, 2.6, -1)), 4], [...mix(foot, joint, .55), 5.4], [...joint, c[hj+3]]], fine ? 12 : 8, fine ? 18 : 12, WING, to(0, 0, 1), 4)
    // Lifted, the toes hang and close a little.
    const hang = clamp((c[hp+1]-2.6)*.06, 0, .5) + (c[hp+1] < -2 ? .7 : 0), globe = bead[+fine]
    for (const toe of [-1, 0, 1]) {
      const a = toe*(.52 - .2*Math.min(1, hang)), ahead = to(Math.sin(a), -hang, Math.cos(a)*(1-hang*.4)), long = unit(ahead), across = to(Math.cos(a), 0, -Math.sin(a)), up = unit(cross(long, across))
      stamp(globe, add(add(foot, long, 3.1), up, -.2), scale(across, 2.25), scale(up, 2.2), scale(long, 4.5), HORN)
    }
  }
}

const ink = rgb('#1d1a21') as V3
const bright = (c: V3) => c[0]*.3 + c[1]*.59 + c[2]*.11
/** `c`, darker or lighter if that is what it takes to be seen on `ground`. */
function seen(c: V3, ground: V3, least: number): V3 {
  const d = bright(c)-bright(ground), lack = least-Math.abs(d)
  if (lack <= 0) return c
  const to: V3 = bright(ground) > .42 ? [.08,.07,.1] : [1,.97,.93]
  return mix(c, to, clamp((d < 0 === bright(ground) > .42 ? lack : least+Math.abs(d))/Math.max(.1, Math.abs(bright(to)-bright(c))), 0, 1))
}
function look(o: Profile, dark: boolean): Look {
  const feather = rgb(o.owlFeather) as V3, belly = rgb(o.owlBelly) as V3, mark = seen(rgb(o.owlMark) as V3, belly, .2), iris = rgb(o.owlIris) as V3
  return {
    fur: feather,
    coat: {
      uPal: [feather, belly, mark, mix(feather, mark, .42), mix(feather, mark, .2), rgb(o.owlBeak), rgb('#5a2a38')].flat(),
      uPattern: owlPatterns.indexOf(o.owlPattern), uRound: +(o.owlFace === 'round'), uBrow: owlEars.indexOf(o.owlEars), uSeam: .27*(1-smooth(.04, .2, Math.hypot(...add(feather, belly, -1)))),
      uEyeAt: EYE, uEye: iris, uPupil: ink,
    },
    edge: rims(dark),
  }
}
type Path = NonNullable<Animal['ear']['path']>
/** A point of the face, `out` over it. */
function on(x: number, y: number, r: number, out = 0): P4 {
  const [a, b] = [x/SKULL.wide, y/SKULL.high].map(v => Math.abs(v)**2.3), z = Math.max(0, 1-a-b)**(1/2.3)
  return [x, y, surface([x/SKULL.wide, y/SKULL.high, z])[2] + out, r]
}
// Two low corners pinched out of the top of the head, wide where they begin.
const corners: Path = [[13.4,10.4,2,8.7], [17.2,13.4,1.6,6], [21,16.4,1,3.2], [24.4,19,.4,.9]]
// One thick soft brow each, as if rolled of clay: from over the beak it runs up and out across the corner of the face,
// thickest where it leaves the head, and narrows to a soft point not far from it. Around a single disc the two meet higher up,
// so that it stays whole between the eyes.
const brows: Record<Profile['owlFace'], Path> = {
  twin: [on(.8, 5.4, 1.8), on(4.8, 9.9, 2.7), on(10, 13.8, 3.8, .4), [16,16.6,8.4,4.7]],
  round: [on(1.2, 11.9, 2), on(5.8, 13.5, 2.9), on(10.8, 15, 3.9, .4), [16.4,16.9,8.2,4.7]],
}
const tip: Path = [[21.4,19.4,4.8,4.7], [25.6,25.2,2.2,1.8]]
const grown = new Map<string, Animal>()
/** The owl of a profile. Only its ears change its shape, and its face where the long ones begin. */
export function owlOf({ owlEars: ears, owlFace }: Pick<Profile, 'owlEars' | 'owlFace'>): Animal {
  const long = ears === 'horns', key = long ? owlFace : ears, had = grown.get(key)
  if (had) return had
  const hit: Animal['ear']['hit'] = (x, y, side, yaw) => Math.cos(yaw) > -.2 && y > (long ? 12 : 9) && y < (long ? 28 : 25) && Math.abs(x - side*(long ? 20 : 18)*Math.cos(yaw)) < 9
  const animal: Animal = {
    look, shader: owlFs, jaw: true, poses, moves: owlMoves, limbs, stout: true, neck: [118, 168], arch: 0, paw: 1, darts: true, rest: [-26, -8],
    round: [SKULL.wide, SKULL.high, SKULL.back, 2.3],
    skull: [{ shell: skull, mat: FACE }, { shell: beak, mat: HORN }],
    ear: ears === 'none' ? { hit } : long ? { path: [...brows[owlFace], ...tip], root: [17,16], flat: .84, open: [0,0], firm: 4, hit } : { path: corners, root: [13,10], flat: .62, open: [0,30], hit },
    tail: { long: [13,12], radius: u => 6 + 2.4*smooth(0, .9, u), flat: .46, links: 6, tube: [14, 14, [0, 1, 0]], raised: fan(0, 0, -30).map(([x, y, z]): V3 => [x, y+15, z-15]), inward: .6 },
    // Round eyes whose upper lid comes down. The pupil is wide when it is pleased or surprised.
    eye: ([r, up, down, open, wide], pupil = 0) => {
      const wake = clamp(smooth(.9, 3.6, wide) + pupil, 0, 1), size = (3.9 + 2.6*wake)/1.14
      const less = Math.max(0, 7.8-up)
      return [r, Math.max(-.6, 9.6 - less - .24*less*less)/1.12, (9 + (down-7.8)*1.6)/1.12, open, size, size]
    },
  }
  grown.set(key, animal)
  return animal
}
