// The duckling: a big round head on a small tub of a body, a flat bill, stubs of wings, webbed feet and a tail that turns up.
// It stands on the skeleton the cat has. The spine is the tub, the front legs are its wings and the hind legs its feet.
import type { Look } from './gl.ts'
import { DEG, add, clamp, cross, dot, mix, scale, size, smooth, unit, type V3 } from './math.ts'
import { rgb, rims } from './look.ts'
import { duckFs } from './duckShader.ts'
import { NAP, duckMoves } from './duckClips.ts'
import { C, FP, FS, H, HEAD, HJ, HP, M, pose as cast, shell, type Animal, type Limbs, type PoseName, type Sketch } from './rig.ts'
import { duckEyes, duckPatterns, type Plumage, type Profile } from '../profile.ts'

type P4 = [number, number, number, number]
/** Everything below is written for a smaller one. */
const BIG = 1.07
// Materials. The light of gl.ts leaves 13 dull, and 14 shines a little.
const FACE = 1, HAIR = 2, WING = 3, HORN = 13, CHIN = 14
const SKULL = { wide: 22.3, high: 21.2, deep: 20.4, e: 2.12 }
/** Where an eye sits on the face, and its half width and height. */
const EYE = { at: [9.3, 3.6], r: [6.1, 7] }

/** All but a ball, a little fuller at the cheeks. */
const skull = shell(32, 48, p => {
  const k = (Math.abs(p[0])**SKULL.e + Math.abs(p[1])**SKULL.e + Math.abs(p[2])**SKULL.e)**(-1/SKULL.e), [x, y, z] = scale(p, k)
  return [x*SKULL.wide*(1 + .035*Math.exp(-(((y+.3)/.4)**2)) - .03*smooth(.3, 1, y)), y*SKULL.high, z*SKULL.deep]
})
/** Both halves of a bill: how wide at the face and further out, where it ends, how thick, how high it sits and how far its corners turn up. */
const bills: Record<Plumage['duckBill'], { face: number, wide: number, tip: number, thick: number, y: number, curl: number }> = {
  small: { face: 4.9, wide: 5.9, tip: 28.6, thick: 2.2, y: -5.7, curl: .018 },
  wide: { face: 10.4, wide: 15, tip: 33.5, thick: 2.5, y: -6.9, curl: .009 },
}
const ROOT = 13
function bill({ face, wide, tip, thick, y: high, curl }: typeof bills['small']) {
  const e = 2.5, half = (p: V3, much: number, long: number, lower = false): V3 => {
    const [x, y, z] = scale(p, (Math.abs(p[0])**e + Math.abs(p[1])**e + Math.abs(p[2])**e)**(-1/e)), t = (1+z)/2*long, tall = thick*(1.5 - .75*smooth(.3, 1, t))
    const X = x*much*(face + (wide-face)*smooth(.35, .85, t))
    // The lower half lies all along under the upper one, its top just inside.
    const drop = lower ? tall*((1 - Math.abs(2*t-1)**e)**(1/e) - .24) : 0
    // Thick at the face, thin and turned up a little at its end, the corners of the mouth higher than its middle.
    return [X, high - drop - 1.3*Math.sin(Math.PI*Math.min(1, t*1.1)) + 1.5*smooth(.55, 1, t) + curl*X*X + y*tall*(lower ? .42 : 1), ROOT + t*(tip-ROOT)]
  }
  return [shell(20, 36, p => half(p, 1, 1)), shell(16, 32, p => half(p, .8, .84, true))]
}
/** A point on the smooth curve through all of `path`, `t` running from 0 to 1. */
function along<P extends number[]>(path: P[], t: number) {
  const last = path.length-1, s = clamp(t, 0, 1)*last, i = Math.min(last-1, Math.floor(s)), f = s-i, [a, b, c, d] = [-1, 0, 1, 2].map(k => path[clamp(i+k, 0, last)])
  return a.map((_, k) => .5*(2*b[k] + (c[k]-a[k])*f + (2*a[k]-5*b[k]+4*c[k]-d[k])*f*f + (3*b[k]-a[k]-3*c[k]+d[k])*f*f*f)) as P
}
/** A tapering tube along a few points in head space, its foot widening into the head. */
function strand(path: P4[], flat: number) {
  return shell(34, 20, ([x, y, z]) => {
    const t = (1+y)/2, round = Math.sqrt(Math.max(1e-6, 1-y*y)), [cx, cy, cz, r] = along(path, t), a = along(path, t-.02), b = along(path, t+.02), on = unit([b[0]-a[0], b[1]-a[1], b[2]-a[2]])
    const side = unit(cross(on, [0, 0, 1])), front = cross(side, on), above = (size([cx/SKULL.wide, cy/SKULL.high, cz/SKULL.deep])-1)*21
    const w = r*Math.min(1, 2.6*Math.sqrt(1-t))*(1 + .2*smooth(3, 0, above))/round
    return add(add([cx, cy, cz], side, x*w), front, z*w*flat)
  })
}
const hairs: Record<Plumage['duckHair'], () => ReturnType<typeof shell>[]> = {
  none: () => [],
  // One lock that stands up and falls over to the side.
  tuft: () => [strand([[-1,18.6,-1,2.5], [-1,22.6,-.8,2.3], [.6,26.8,-.1,2.15], [4,29.2,.7,1.95], [7.6,28.5,1.3,1.6]], .85)],
  // Three soft blades, each its own length and way, like something that sprouted there.
  sprigs: () => [strand([[-1.9,18.8,-1,1.7], [-3.6,22.6,-1,1.3], [-6.4,26.2,-.6,1.35], [-10,28.6,0,1.15]], .9), strand([[0,19,-1.6,1.7], [.2,24,-1.8,1.35], [-.4,29.2,-1.4,1.45], [.9,34.2,-.6,1.2]], .9), strand([[1.9,18.8,-1,1.7], [4,22.2,-1,1.3], [6.9,24.8,-.6,1.35], [10.4,25.8,0,1.15]], .9)],
}

/** A short tail, from its root back and up. */
const tip = (y: number, z: number, up: number, from: number): V3[] => {
  let p: V3 = [0, y, z]
  return Array.from({ length: 8 }, (_, i) => { const a = (from + (up-from)*i/5)*DEG, q = p; p = add(p, [0, Math.sin(a), -Math.cos(a)], 2.9); return q })
}
const pose = (s: Sketch) => cast(s).map(n => n*BIG)
const feet = { joint: [6.8,10,-2,3.4] as P4, knee: [8,6,2,3.2] as P4, foot: [8.4,0,4.6] as V3 }
const sit = pose({ hip: [18,-6.4,16.8], mid: [20.2,-3,16.9], chest: [24.9,-1.6,16], neck: [31,-.6,13.4], head: [47.4,5],
  shoulder: [12.6,24.4,1,0], paw: [13.6,18.4,-18], ...feet, tail: tip(21, -19.4, 74, 14) })
// Low and wide, ready to go or just landed.
const crouch = pose({ hip: [17.8,-5.8,17.5], mid: [19.2,-3.2,17.6], chest: [22,-1.8,16.6], neck: [26,0,13.8], head: [39,7],
  shoulder: [13,23,1,0], paw: [15.4,16,-17], ...feet, foot: [10,0,5.4], tail: tip(19.6, -19.8, 67, 12) })
/** Flat on its belly, neck out, looking at what is ahead. */
const peer = pose({ hip: [18.2,-6.8,17.3], mid: [18.5,-4,17.3], chest: [20.4,-1,16], neck: [22.4,3,13.6], head: [32,13.6],
  shoulder: [13,21.6,1,0], paw: [15,15.4,-17], ...feet, foot: [10.4,0,4.6], tail: tip(20.8, -20.6, 76, 14) })
/** Leans over the edge. */
const ask = pose({ hip: [18.4,-7,16.8], mid: [20.2,-3.2,16.9], chest: [24,.4,15.8], neck: [29,4,13.2], head: [43,12.6],
  shoulder: [12.6,23.6,3,0], paw: [14,17.6,-15.6], ...feet, tail: tip(21.2, -20.2, 73, 14) })
/** All the air out of it, wings on the ground. */
const mope = pose({ hip: [16.8,-5.8,18], mid: [17.2,-3.8,17.8], chest: [18.6,-1.4,16.6], neck: [20,1.6,13.8], head: [29,10.4],
  shoulder: [14,18.4,1,0], paw: [24,7,-5], ...feet, foot: [11.4,0,5.4], tail: tip(15.4, -19.4, 36, -4) })
/** Sat down hard: on its behind with both feet up in front. */
const seated = pose({ hip: [17,-5,17.4], mid: [20,-5,17.4], chest: [24.6,-4.4,16], neck: [30.4,-3.6,13.4], head: [45.6,.6],
  shoulder: [12.8,24.4,-1,0], paw: [18,16,-13], joint: [8,9,4,3.6], knee: [9,8,9,3.2], foot: [10.6,7.4,15], tail: tip(15, -19.2, 52, 8) })
const held = pose({ hip: [5,-3,16], mid: [10.8,-2.4,16], chest: [18.4,-.4,14.8], neck: [28,.6,12.6], head: [43.4,4],
  shoulder: [13.4,22.4,1.6,0], paw: [26,9,-4], joint: [7,-4,1,3.6], knee: [7.4,-10,2,3], foot: [7.8,-16.6,2], tail: tip(2, -13.4, 28, -34) })
const poses: Record<PoseName, Float64Array> = {
  sit,
  // As tall as it gets.
  stand: pose({ hip: [20.4,-6.6,16], mid: [23.8,-3.4,16.1], chest: [29.6,-2.6,14.8], neck: [37,-1,13], head: [54,4],
    shoulder: [13.6,32,2,0], paw: [18,21,-13], ...feet, foot: [7.6,0,4], tail: tip(25.6, -18.4, 74, 14) }),
  crouch, catch: seated, bow: crouch, peer, ask, mope, belly: seated, hug: seated,
  // Its head on its shoulder, the bill above the wing there.
  sleep: pose({ hip: [17.9,-5.4,17.7], mid: [19.8,-3.2,17.8], chest: [22.8,-2.8,16], neck: [26.6,-1.8,12], head: [38.2,1],
    shoulder: [13.4,17.2,-5,0], paw: [19,9.2,-19], ...feet, foot: [9,0,-2.4], tail: tip(19.4, -19.6, 64, 12) }),
  held, grip: held,
  fall: pose({ hip: [18.8,-6.2,16.1], mid: [22,-3.8,16.1], chest: [27.4,-2,14.8], neck: [35,0,13], head: [51,5.4],
    shoulder: [13.6,29.6,2.4,0], paw: [34,40,0], joint: [7.4,10,-1,3.6], knee: [8,4,2,3], foot: [9,-5,5], tail: tip(23.4, -17.4, 50, 10) }),
}

/** A webbed foot: three round toes at the front of a fan, its heel at the origin. */
const web = [[10, 28], [16, 44]].map(([rows, columns]) => shell(rows, columns, ([x, y, z]) => {
  const out = Math.sqrt(x*x + z*z), a = Math.atan2(x, z), off = Math.abs(a)/DEG, front = smooth(112, 52, off)
  const long = 3.4 + (8.6 + 1.5*Math.cos(Math.min(off, 62)/40*Math.PI*2)*smooth(.5, 1, out))*front
  return [Math.sin(a)*long*out**.8, 1.5 + y*(y > 0 ? 2.1 - 1.1*smooth(.1, .9, out)*front : 1.4), Math.cos(a)*long*out**.8]
}))

const FLAT = .34, LONG = 16.8*BIG
/** Half the width of a wing from its root to its end. */
const leaf = [3.6, 5.3, 6.6, 7.3, 7.3, 6.5, 5, 3, .6]
/** Wings and feet. A wing bends around the head when it is laid against it: where its end is asked to
 *  be only says which way it points. Raised it reaches a little further. */
const limbs: Limbs = (c, root, { place, hose, stamp, fine }) => {
  const origin = place([0, 0, 0], root.chest, 1), head: V3 = [c[HEAD], c[HEAD+1], c[HEAD+2]], trunk = [H, M, C].map((at): [V3, number] => [[c[at], c[at+1], c[at+2]], c[at+3]])
  for (const [side, m] of [[0, -1], [1, 1]]) {
    const fs = FS+side*4, fp = FP+side*3, s: V3 = [c[fs], c[fs+1], c[fs+2]], d = unit(add([c[fp], c[fp+1], c[fp+2]], s, -1)), high = smooth(-.2, .8, d[1]), end = add(s, d, LONG*(1 + .6*high))
    // Flat against its side, and turned to be seen where it is spread.
    const out = smooth(.3, .95, d[0]*m), normal = mix([m, .1, 0], [0, .3, 1], out), up = unit(add(normal, d, -dot(normal, d)))
    const bend = add(mix(s, end, .5), [m*1.6, -2.6*(1-high)*(1-out), 0]), course = [3.6, 6.4, 7.4, 5.6, 2.4].map((wide, i, all): V3 => {
      const t = i/(all.length-1), r = wide*BIG
      let p = add(add(scale(s, (1-t)**2), bend, 2*t*(1-t)), end, t*t)
      // On the body and around the head, never in them.
      for (const [ball, round] of [...trunk, [head, SKULL.wide*BIG]] as [V3, number][]) {
        const away = add(p, ball, -1), least = round + r*FLAT*(ball === head ? 1 : .5) + 1, far = size(away)
        if (i && far < least) p = add(ball, away, least/far)
      }
      return p
    })
    // Its outline has more points than its bend, to end round.
    const points = leaf.map((wide, i) => [...place(along(course, i/(leaf.length-1)), root.chest, 1), wide*BIG])
    hose(points, fine ? 20 : 14, fine ? 20 : 14, WING, add(place(up, root.chest, 1), origin, -1), 0, FLAT)

    const hp = HP+side*3, hj = HJ+side*4, yaw = root.feet[2+side] + m*14*DEG, foot = place([c[hp], c[hp+1], c[hp+2]], root.feet[2+side], 0), joint = place([c[hj] + c[H], c[hj+1], c[hj+2]], root.hip, 0)
    const ground = place([0, 0, 0], yaw, 0), to = (x: number, y: number, z: number): V3 => add(place([x, y, z], yaw, 0), ground, -1)
    // Lifted, the toes hang.
    const hang = c[hp+1] < -2 ? .95 : clamp(c[hp+1]*.075, 0, .6), ahead = to(0, -Math.sin(hang), Math.cos(hang)), across = to(1, 0, 0)
    hose([[...add(foot, to(0, 2.2, .4)), 3.2], [...mix(foot, joint, .5), 3.2], [...joint, c[hj+3]]], fine ? 10 : 6, fine ? 16 : 10, HORN, to(0, 0, 1))
    stamp(web[+fine], foot, scale(across, BIG), scale(unit(cross(ahead, across)), BIG), scale(ahead, BIG), HORN)
  }
}

const ink = rgb('#1d1a21') as V3, white = rgb('#fffdf8') as V3
function look(profile: Profile, dark: boolean): Look {
  const feather = rgb(profile.duckFeather) as V3, pale = smooth(.8, .96, dot(feather, [.3, .6, .1])), mark = rgb(profile.duckMark) as V3, beak = rgb(profile.duckBeak) as V3
  const deep = (c: V3): V3 => [c[0]*c[0]*.86, c[1]*c[1]*.74, c[2]*c[2]*.72]
  return {
    fur: feather,
    coat: {
      uPal: [feather, mix(feather, white, .72), mark, mix(mix(feather, deep(feather), .16), [feather[0]*.925, feather[1]*.895, feather[2]*.85], pale), rgb('#8c3340'), beak, mix(beak, deep(beak), .45)].flat(),
      uPattern: duckPatterns.indexOf(profile.duckPattern), uEyes: duckEyes.indexOf(profile.duckEyes), uBill: [bills[profile.duckBill].wide, bills[profile.duckBill].y],
      uEyeAt: profile.duckEyes === 'beads' ? [9.6, 2.7] : EYE.at, uEyeR: EYE.r, uEye: white, uPupil: ink,
    },
    edge: rims(dark), nook: .42,
  }
}
const grown = new Map<string, Animal>()
/** The duck of a profile, made once for each set of parts. */
export function duckOf({ duckHair, duckBill, duckEyes: eyes }: Plumage): Animal {
  const key = [duckHair, duckBill, eyes].join(), had = grown.get(key)
  if (had) return had
  const [upper, lower] = bill(bills[duckBill])
  const animal: Animal = {
    look, shader: duckFs, jaw: true, poses, moves: duckMoves, limbs, neck: [74, 168], arch: 0, paw: 1, size: BIG, rest: [-36, -15], nap: [NAP, 14, -18],
    round: [SKULL.wide, SKULL.high, SKULL.deep, SKULL.e],
    skull: [{ shell: skull, mat: FACE }, { shell: upper, mat: HORN }, { shell: lower, mat: CHIN, jaw: [bills[duckBill].y-3, ROOT+2, 24] }, ...hairs[duckHair]().map(shell => ({ shell, mat: HAIR, springs: 19 }))],
    // Where a cat has its ears: the top of its head, left and right.
    ear: { hit: (x, y, side, yaw) => Math.cos(yaw) > -.2 && y > 9 && y < 30 && Math.abs(x - side*10*Math.cos(yaw)) < 9 },
    tail: { long: [20,18], radius: u => 9.2*(1-u)**.62 + .5, flat: .5, links: 6, tube: [14, 14, [0, 1, 0]], raised: tip(22, -19.8, 90, 20).map(p => scale(p, BIG)), inward: .6 },
    // Round eyes whose lids come over them. Dazed, the pupil stays a dot, whatever it sees.
    // Calm, the lids hang a third of the way down and only a surprise lifts them. Beads have none and get flatter instead.
    eye: ([r, up, down, open, wide], pupil = 0) => {
      const wake = clamp(smooth(2, 3.8, wide) + pupil, 0, 1), less = 7.8-up, full = 8.6 - .8*less - .18*less*less, top = eyes === 'calm' ? Math.min(full, 2.4 + 2*wake - .5*Math.max(0, less-1.5)) : full
      const [p, q] = eyes === 'daze' ? [1.9, 1.9] : eyes === 'beads' ? [3.6 + .4*wake, (4.7 + .6*wake)*clamp(1.2 - .15*less, .4, 1)] : [3.3 + 1.1*wake, (3.3 + 1.1*wake)*1.18]
      return [r, top/1.12, (8.4 - (7.8-down)*1.4)/1.12, open, p/1.14, q/1.14]
    },
  }
  grown.set(key, animal)
  return animal
}
