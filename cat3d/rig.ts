// Skeleton, base poses and the per-frame mesh. Cat space: +z is where the cat
// faces, +y up, −x is the paw on the viewer's left while the cat looks at them.
import { MAX_VERTS, STRIDE, sceneFs, type Look } from './gl.ts'
import { DEG, add, clamp, cross, dot, mix, scale, size, smooth, unit, type V3 } from './math.ts'
import type { Profile } from '../profile.ts'
import { lookOf } from './look.ts'
import { greetings, pulses, reactions, type Moves } from './clips.ts'
import { party } from './party.ts'
import { patience, recover, stance } from './stances.ts'

// A pose names the guide points of the tail, eight for a cat. The tail itself is a chain of short
// equal links that only ever turn, so it can neither crumple nor change its length.
/** Guide points of the longest tail there is. A pet with fewer leaves the rest at zero. */
export const TAIL = 18
// Flat channel layout. Every channel gets its own spring, so a pose change
// travels through the body instead of cross-fading.
export const H = 0, M = 4, C = 8, N = 12, HEAD = 16          // hip, mid, chest, neck: x y z r. head: x y z
export const FS = 19, FP = 27                                 // front shoulder x y z r, paw x y z — left then right
export const HJ = 33, HK = 41, HP = 49                        // hind joint x y z r, knee x y z r, paw x y z
export const TL = 55                                          // root of the tail x y z, then from each point to the next
export const SIZE = TL + TAIL * 3

type P4 = [number, number, number, number]
export type Sketch = { hip: V3, mid: V3, chest: V3, neck: V3, head: [number, number], shoulder: P4, paw: V3, joint: P4, knee: P4, foot: V3, tail: V3[] }
// Body points are y z r, limbs are given for the right side and mirrored.
export function pose(s: Sketch): Float64Array {
  const out = new Float64Array(SIZE)
  for (const [at, p] of [[H, s.hip], [M, s.mid], [C, s.chest], [N, s.neck]] as const) out.set([0, ...p], at)
  out.set([0, ...s.head], HEAD)
  for (const side of [0, 1]) {
    const m = side ? 1 : -1
    const put = (at: number, p: number[]) => { out.set(p, at); out[at] *= m }
    put(FS + side * 4, s.shoulder); put(FP + side * 3, s.paw)
    put(HJ + side * 4, s.joint); put(HK + side * 4, s.knee); put(HP + side * 3, s.foot)
  }
  s.tail.forEach((p, i) => out.set(i ? add(p, s.tail[i-1], -1) : p, TL + i * 3))
  return out
}
/** The same body toppled over onto its left, belly to the viewer. The tail is given as it lies. */
export function toppled(s: Sketch) {
  const out = pose(s), sin = Math.sin(TOPPLE), cos = Math.cos(TOPPLE)
  const turn = (i: number) => { const x = out[i], y = out[i + 1]; out[i] = x * cos - y * sin + 17; out[i + 1] = x * sin + y * cos + 14.5 }
  for (const i of [H, M, C, N, HEAD, ...[0, 1].flatMap(side => [FS + side * 4, FP + side * 3, HJ + side * 4, HK + side * 4, HP + side * 3])]) turn(i)
  return out
}
const TOPPLE = 78 * DEG
const upright: V3[] = [[0,29,-28],[0,31,-37],[1,37,-43],[3,46,-45],[5,55,-43],[7,63,-39],[8,69,-34],[8,72,-28]]
// Sitting with the tail up: pleased, or asking what that was.
const raised: V3[] = [[-2.7,6.8,-25.0],[12.5,6.5,-24.0],[23.8,12.8,-23.0],[28.5,22.5,-22.0],[28.1,32.7,-21.0],[29.6,42.1,-20.0],[36.3,49.0,-19.0],[44.9,48.5,-18.0]]
// Lying on its side: from the rump over the ledge, tip free to swish.
const spread: V3[] = [[31,12,-10],[42,10,-9],[51,5,-6],[56,-3,-3],[55,-11,0],[48,-15,3],[39,-15,5],[31,-11,6]]
export const poses = {
  // Rounded back, chest up, two front legs together. The tail leaves the rump
  // sideways, drops over the ledge and turns its tip back in.
  sit: pose({ hip: [15.8,-15,16.8], mid: [23.5,-7.5,15.6], chest: [25,3.5,13], neck: [33,7,10.5], head: [43.5,10],
    shoulder: [7.6,22,8,6.6], paw: [7.4,2.6,15.5], joint: [9,14,-10,11], knee: [14.2,10.5,.5,8.6], foot: [13,2.8,9],
    tail: [[10.1,10.8,-25],[20.5,8.1,-24.1],[27.9,2.7,-21.8],[30.6,-3.8,-18.7],[28.3,-9.9,-15.3],[21.8,-13.9,-12.2],[13.1,-15,-9.9],[4.4,-12.9,-9]] }),
  stand: pose({ hip: [29,-17,12.6], mid: [31.5,-5,12.4], chest: [29,8,12.2], neck: [38,15,9.8], head: [49,19],
    shoulder: [7,25,9,6.6], paw: [7,2.6,12], joint: [7.4,25,-17,8.8], knee: [8.6,14,-14,6.2], foot: [7.6,2.6,-19],
    tail: upright }),
  // Weight gathered over all four feet, before a rise, a pounce or a landing.
  crouch: pose({ hip: [17,-15,14.8], mid: [19.5,-4,14.2], chest: [15.5,8,12.4], neck: [22,14,10], head: [31.5,18],
    shoulder: [9,17,9,6.4], paw: [9.4,2.6,16], joint: [9.4,15,-14,10.5], knee: [14,10,-7,7.4], foot: [12,2.7,-8],
    tail: [[9.4,8.7,-30],[20.7,7.1,-29],[29.5,3.2,-26.4],[33.9,-2.2,-22.9],[33.3,-7.5,-19.1],[28.3,-11.4,-15.6],[20.6,-13.1,-13],[12.1,-12.2,-12]] }),
  // Sitting with its own tail held in both front paws.
  catch: pose({ hip: [15.8,-15,16.8], mid: [22.5,-7,15.4], chest: [23,4,13], neck: [30.5,8,10.5], head: [41,11],
    shoulder: [7.6,20,9,6.6], paw: [8,11,27], joint: [9,14,-10,11], knee: [14.2,10.5,.5,8.6], foot: [13,2.8,9],
    tail: [[10,10,-25],[22,7,-23],[32,5,-12],[34,5,3],[28,6,17],[16,9,24],[3,12,26],[-10,17,25]] }),
  bow: pose({ hip: [33,-19,12.4], mid: [26,-7,12.2], chest: [13.5,8,11.6], neck: [18,16,9.6], head: [27,22],
    shoulder: [8,13,11,6.2], paw: [8.8,2.4,37], joint: [7.6,30,-19,8.8], knee: [8.6,17,-15,6.2], foot: [8,2.6,-21],
    tail: [[0,37,-29],[0,41,-37],[0,47,-43],[1,55,-46],[2,63,-46],[3,70,-42],[4,74,-36],[4,75,-30]] }),
  // Down on the elbows, chin low and stretched ahead, rump and tail up.
  peer: pose({ hip: [23,-17,15.4], mid: [21.5,-6,14.4], chest: [14.5,8,12.2], neck: [18,17,10.2], head: [23.5,26],
    shoulder: [9,13,11,6.2], paw: [9.4,2.2,24], joint: [9.2,18,-16,10], knee: [13,11,-9,7.4], foot: [11.5,2.7,-10],
    tail: [[0,24,-29],[1,27,-38],[2,33,-44],[4,42,-46],[6,51,-44],[8,59,-39],[9,65,-33],[9,67,-26]] }),
  // Leaning over the ledge, haunches down, to see what is below it.
  ask: pose({ hip: [16.5,-17,16.4], mid: [22,-7,15], chest: [21,6,12.6], neck: [26,13,10.4], head: [33,20],
    shoulder: [8.4,18,11,6.4], paw: [8.4,2.4,22], joint: [9.4,14,-13,11], knee: [14.4,10.5,-3,8.6], foot: [13,2.8,5],
    tail: [[10.1,10.8,-27],[20.5,8.1,-26.1],[27.9,2.7,-23.8],[30.6,-3.8,-20.7],[28.3,-9.9,-17.3],[21.8,-13.9,-14.2],[13.1,-15,-11.9],[4.4,-12.9,-11]] }),
  // Down on its chest at the very edge, back flat, tail let go.
  mope: pose({ hip: [13.5,-17,15.6], mid: [16,-5,14.6], chest: [12.5,8,12.4], neck: [14,16,10.4], head: [18.5,25],
    shoulder: [9.6,10,12,6.2], paw: [15,1.8,5], joint: [10.8,11.5,-15,11], knee: [15.6,8.8,-6,8.6], foot: [14,2.6,-6],
    tail: [[6,8,-29],[16,5,-28.5],[23,-1,-26.5],[26,-8,-23.5],[25.5,-15,-20],[22,-21,-17],[17.5,-25,-15],[12,-27,-14]] }),
  // On its back, all four paws in the air.
  belly: toppled({ hip: [-4,0,14.6], mid: [10,-2,15], chest: [24,-1,12.8], neck: [36,2,10], head: [47,7],
    shoulder: [9,24,4,6.4], paw: [17,24,15], joint: [8,-4,3,9.6], knee: [17,-4,11,7.4], foot: [18,-17,17], tail: spread }),
  // Curled around whatever it holds, hind paws drawn up for a kick.
  hug: toppled({ hip: [-2,-1,14.8], mid: [11,-5,14.8], chest: [24,-2,12.8], neck: [35,3,10], head: [45,9],
    shoulder: [9,24,6,6.4], paw: [6,18,28], joint: [8,-2,4,9.6], knee: [15,2,15,7.6], foot: [9,-6,26], tail: spread }),
  // Chin on the ledge, back rising behind it, tail hanging and hooked.
  sleep: pose({ hip: [16,-17,16.8], mid: [21,-5,16.4], chest: [15,8,13.2], neck: [16,15,10.6], head: [19,22],
    shoulder: [9.5,11,12,6.2], paw: [15,1.8,5], joint: [10.5,12.5,-15,11.4], knee: [15.4,9.4,-6,8.8], foot: [13.6,2.6,-6],
    tail: [[4.4,9.4,-30],[18,6.1,-28.8],[27.7,0.1,-25.6],[31.4,-6.8,-21.3],[29,-13,-16.7],[22.1,-16.7,-12.4],[12.7,-17.2,-9.2],[3.4,-14.6,-8]] }),
  // Lifted by the scruff. Back legs and tail fall under their own weight.
  held: pose({ hip: [-9,1,12.8], mid: [8,-2,11.8], chest: [25,-1,12], neck: [36,2,10.4], head: [45,8],
    shoulder: [8.6,26,4,6.4], paw: [10.2,5.5,12.5], joint: [7,-11,1,8.8], knee: [9.8,-20,5.5,6.6], foot: [8.4,-31,5],
    tail: [[0,-15,-8],[0,-21,-13.5],[1,-28,-15],[2,-35,-13],[3.5,-41,-9],[5.5,-45,-3.5],[7.5,-45.5,2.5],[8.5,-42.5,7]] }),
  fall: pose({ hip: [19,-14,13], mid: [27,-5,12.4], chest: [27.5,6,12.2], neck: [36,11,10], head: [46.5,14],
    shoulder: [9,23,8,6.4], paw: [12.5,-1,17], joint: [8.6,17,-13,9.4], knee: [13,8,-9,7], foot: [13.4,-4,-9],
    tail: [[0,23,-26],[-1,28,-33],[-2,35,-39],[-2,43,-42],[-1,51,-43],[1,59,-41],[3,65,-37],[4,69,-32]] }),
  // Belly to the wall. With the body turned, this one is seen from behind.
  grip: pose({ hip: [2,-2,13.4], mid: [17,-3,12.4], chest: [32,0,12.2], neck: [42,3,10.4], head: [51,4],
    shoulder: [9.5,38,4,6.6], paw: [15,70,13], joint: [8.6,1,-1,9.6], knee: [16,-3,6,7.2], foot: [13.5,-14.5,13],
    tail: [[0,-3,-14],[2,-9,-20],[6,-16,-22],[11,-23,-20],[16,-29,-16],[20,-33,-11],[21,-34,-5],[19,-32,1]] }),
}
export type PoseName = keyof typeof poses

/** World transform of the whole figure. */
export type Root = {
  chest: number; hip: number              // yaw of the shoulders and of the hips, radians
  feet: Float64Array                      // yaw of each planted foot: FL FR HL HR
  x: number; y: number                    // offset in view space
  roll: number; px: number; py: number    // swing around the scruff
  sway: number                            // sideways sway of the hips, view space
  shake: number                           // roll wave through head → chest → hips
  tail: number; curl: number; raise: number // tail swing in radians, lift of the tip
  drift: { x: number, y: number }         // how far the whole page moved since the last frame
}
export type HeadPose = { yaw: number, pitch: number, roll: number, ears: number[] } // ears: L out, L back, R out, R back
export type Extras = { collar: number, bell: number, bow: number, scarf: number, pads: number[],
  /** Tongue out, 0 to about 1.4, and its angle in degrees: 0 straight down, 140 round to the eye. */
  flick?: number, flickTo?: number
  /** How much of the tongue shoots straight ahead instead, 0 to 1, and how far a beard is puffed out. */
  ahead?: number, puff?: number
  /** How far a beak is open, 0 to 1. */
  open?: number }

// Materials 0–4 are told apart in the shader, the rest index the palette directly.
const FUR = 0, EAR = 2, LEG = 3, BRUSH = 4, RED = 5, SCARF = 7, BOW = 8, CLAPPER = 10, WING = 11
export const SKULL = 1, BELL = 9, PAD = 12, TONGUE = 13

// Closed shapes that only ever get moved around: position and normal per vertex.
export type Shell = { data: Float32Array, rows: number, columns: number }
export function shell(rows: number, columns: number, bend = (p: V3) => p): Shell {
  const point = (row: number, column: number) => {
    const a = column / columns * Math.PI * 2, b = row / rows * Math.PI
    return bend([Math.sin(b) * Math.sin(a), Math.cos(b), Math.sin(b) * Math.cos(a)])
  }
  const data: number[] = [], h = .03
  for (let i = 0; i <= rows; i++) for (let j = 0; j <= columns; j++) {
    const row = clamp(i, h, rows - h), p = point(row, j) // the poles have no normal of their own
    data.push(...p, ...unit(cross(add(point(row + h / 2, j), p, -1), add(point(row, j + h / 2), p, -1))))
  }
  return { data: Float32Array.from(data), rows: rows + 1, columns: columns + 1 }
}
const bead = shell(7, 12), globes = [shell(9, 14), shell(12, 18)]
// Wide, slightly flat on top, fuller below the eyes, small muzzle.
const skull = shell(24, 36, p => {
  const e = 2.25, [x, y, z] = scale(p, (Math.abs(p[0]) ** e + Math.abs(p[1]) ** e + Math.abs(p[2]) ** e) ** (-1 / e))
  const cheek = 1 + .035 * Math.exp(-(((y + .22) / .38) ** 2))
  const muzzle = Math.max(0, z) * Math.exp(-((x / .36) ** 2) - (((y + .30) / .30) ** 2)) * 3.4
  return [x * 25.4 * cheek, y * 20.8, z * 20.6 + muzzle]
})

/** Right ear from root to tip, turning about `root`. `open`: how far it faces sideways, seen from the front and from the side.
 *  `folded` is the same ear when it is down, on the left side or on `both`. */
export type Ear = { path: P4[], root: [x: number, y: number], flat: number, open: [number, number], folded?: P4[], both?: boolean,
  /** So long that it comes to lie on the floor when the head is down. */
  trails?: boolean
  /** So many points from its root lie on the head and stay there whatever the rest does. */
  firm?: number
  /** How much of a gesture reaches it, 1 by default. */
  swing?: number
  /** Bends along its length and swings after the head, instead of turning about its root in one piece. One of these for every rig. */
  soft?(): Drape
  /** Whether a point is on it: from the middle of the head, up being positive, `side` −1 for the left one. */
  hit(x: number, y: number, side: number, yaw: number): boolean }
/** Where a soft ear is now: its points with their radii, which way it opens, and whether it still moves. `axes` carry the head,
 *  whose middle is `at`. `out` and `back` are what a gesture asks for, in radians. */
export type Drape = (side: 0 | 1, head: { at: V3, axes: V3[], yaw: number, out: number, back: number, asleep: boolean, air: boolean }, dt: number) => { points: P4[], open: V3, energy: number }
/** The means to draw limbs of another build: `place` takes a point of the skeleton to where it is now, `k` being 0 for the hips and 1 for the shoulders. */
export type Limbs = (c: Float64Array, root: Root, tools: {
  place(p: V3, yaw: number, k: number): V3
  hose(points: number[][], rings: number, sides: number, mat: number, up: V3, detail?: number, flat?: number): unknown
  stamp(shell: Shell, at: V3, ax: V3, ay: V3, az: V3, mat: number, detail?: number): void
  /** Large enough on the page that a corner would show. */
  fine: boolean }) => void
/** Puts a shell around the trunk, whose hips, back and chest are where the pose, the gestures and the turn have taken them. */
export type Case = (body: { hip: V3, mid: V3, chest: V3, mesh: Float32Array, verts: number, stride: number,
  stamp(form: Shell, at: V3, ax: V3, ay: V3, az: V3, mat: number, detail?: number): void }) => void
/** Hair that hangs from the head, whose middle is `at` and whose `axes` carry it. It is drawn with `hose`, and `free` moves a point
 *  until it is so far out of head, body and ledge. Tells how much it still moves. */
export type Hair = (head: { at: V3, axes: V3[] }, dt: number, tools: {
  hose(points: number[][], rings: number, sides: number, mat: number, up: V3, detail?: number, flat?: number): unknown
  free(p: V3, off: number, way: V3): V3
  /** The way a lock takes that would go `way`: along the back while the head is down there. */
  along(way: V3): V3
  /** How much it does, 0 to 1. */
  over: number
  /** Large enough on the page that a corner would show. */
  fine: boolean }) => number
/** Everything one kind of pet does not share with another. */
export type Animal = {
  look(profile: Profile, dark: boolean): Look
  /** The whole scene shader, with the uniforms of its `look`. */
  shader: string
  /** Its mouth opens and its brows move, where a cat only yawns. */
  jaw?: boolean
  poses: Record<PoseName, Float64Array>
  /** Scale of the head with all that is on it. */
  size?: number
  /** Half the width, height and depth of the head where the neck and the ears meet it, and how boxy it is (2 is an egg). */
  round?: [number, number, number, number]
  /** In head space, all moved as one. */
  skull: { shell: Shell, mat: number,
    /** Turns down about this point in head space, up and ahead, by so many degrees as the mouth opens. */
    jaw?: [up: number, ahead: number, degrees: number]
    /** Something soft that stands on the head: it lags behind a quick move about this height, by a few degrees, and swings out. */
    springs?: number }[]
  /** Without ears there is still a place that answers like one. */
  ear: Ear | { path?: undefined, folded?: undefined, swing?: undefined, hit: Ear['hit'] }
  /** Spikes on the head, from root to tip in head space. */
  crown?: { shell: Shell, at: V3, tip: V3, r: number, mat: number, puffs?: boolean }[]
  /** Length on the ground and in the air, radius along it. `inward`: how much of a wag goes back behind the body, 1 by default. */
  tail: { long: [number, number], radius(u: number): number, inward?: number,
    /** Of another colour, so it is set in instead of growing out of the body. A soft root would make the border ragged. */
    apart?: boolean
    /** All but its two ends is hidden, so these are rounded with care. */
    ball?: boolean
    /** How thick it is for its width, 1 being round. */
    flat?: number
    /** Guide points in a pose and links in the chain, 8 and 16 by default. */
    points?: number, links?: number
    /** Where the tip goes when the tail is up, one point per guide. */
    raised?: V3[]
    /** Rings and sides of the tube, and which way its first ring faces. */
    tube?: [rings: number, sides: number, up: V3]
    /** A curl rolls it up joint by joint, instead of lifting the tip. */
    coils?: boolean
    /** How far it swings ahead of the hips as they turn, in degrees. */
    lead?: number
    /** How much of the clips' rolling up and letting go a coiling tail takes. A straight one barely joins in. */
    roll?: number
    /** The same for swinging it aside. A long straight tail would sweep out of the picture. */
    sweep?: number }
  paw: number
  /** Hind feet of their own, as parts of a paw: how wide, high and long. */
  foot?: V3
  /** How thick a leg is just above its paw, about 5 by default. */
  shank?: number
  /** Wool, grown on the body once its tube is there, and how finely that tube is cut for it. */
  fleece?: { grow(mesh: Float32Array, rows: number, columns: number, caps: number[][]): void, rings: number, sides: number }
  /** Toed hands of this size instead of paws, and how thick the leg is just above them. */
  hand?: [size: number, wrist: number]
  /** Holds its head still and snaps it round in one go, instead of following the pointer smoothly. */
  darts?: boolean
  /** Which way it faces when nothing goes on, body and head, in degrees. A long animal turns more of its side to you. */
  rest?: [number, number]
  /** The same while it sleeps, −50 and −30 by default, and how far its head is raised, −5. */
  nap?: [body: number, head: number, raised?: number]
  /** Its skin goes darker at work, grey after a failure and bright when it is happy, as a chameleon's does. */
  tones?: boolean
  /** Which way an elbow bends, for the right leg: out, up, ahead. A cat's tuck in under it, a lizard's stick out. */
  elbow?: V3
  /** Spikes or plates along the back, from the neck (0) to the hips (1) and on into the tail. */
  ridge?: { shell: Shell, mat: number, count: number, from: number, to: number, high(u: number): number, wide(u: number): number }
  /** Puts its tongue out, see `Extras.flick`, from this point in head space: up, ahead. */
  mouth?: [number, number]
  /** How much slower than a cat's its hips follow its shoulders round, and how far the middle of its back swings out
   *  the other way meanwhile: the S of a lizard turning. */
  lag?: number, wiggle?: number
  /** Picked up, it rolls its tail up this much tighter, the way a lizard holds on, and hangs turned this far round
   *  (degrees, body and head) instead of nearly facing you. */
  clings?: number, carried?: [body: number, head: number]
  /** How far its head turns before the body comes along, and how far at most, in degrees. A cat's 58 and 102 by default.
   *  A gesture may turn it on from there, all the way round. */
  neck?: [before: number, most: number]
  /** Draws what it has instead of four legs. */
  limbs?: Limbs
  /** Broader than it is long, with its tail behind it: the rings of its body never cut into each other, and looking down it pushes its head forward. */
  stout?: boolean
  /** How far the back rounds, seen from the side. */
  arch: number
  moves: Moves
  /** How hard its legs run in the air. A cat hangs still. */
  paddle?: number
  /** Whether it may catch hold of a wall on its way down. */
  climbs?: boolean
  /** Runs in a circle on quick feet, where a cat turns on the spot. */
  trots?: boolean
  /** Lets go of what it does by itself once something else begins. Paws at its ear would get in the way of a hop. */
  drops?: boolean
  /** Always built as finely as it is close up: big round feet show their corners. */
  even?: boolean
  /** Without pads under its feet. */
  hoofs?: boolean
  /** Another form for a foot than a ball. */
  sole?: Shell
  /** Markings on its body keep their size, as on a stout one, but along its middle. */
  measured?: boolean
  /** A mane. One of these for every rig, as it has a swing of its own. */
  hair?(): Hair
  /** Where a collar goes round the neck, if not at the shoulders: the middle of the ring, and where what hangs on it is. */
  collared?(body: { hip: V3, mid: V3, chest: V3, neck: V3, head: V3, front: V3, floor: number }): { at: V3, along: V3, knot: V3 }
  /** A hard shell around the trunk. It is drawn last, and what it covers can be shaded first. */
  encase?: Case
  /** Turns the lids and pupils of a mood into its own. */
  eye(mood: number[], pupil?: number): number[]
}
export const cat: Animal = {
  look: lookOf, shader: sceneFs, poses, climbs: true, skull: [{ shell: skull, mat: SKULL }], round: [25.9, 20.8, 20.6, 2.25],
  // Triangular, rounded tip.
  ear: { path: [[13.2,8,-1,11.4], [15.2,18,-1.4,8.2], [17.4,27.5,-1.2,4.4], [18.6,33.4,-.6,1.9]], root: [13.6,10], flat: .6, open: [0,68],
    hit: (x, y, side, yaw) => y >= 13 && y <= 39 && Math.abs(x - side*(14+(y-14)*.22)*Math.cos(yaw)) < 2.5+9*(1-(y-13)/26)*Math.max(.5, Math.abs(Math.cos(yaw))) },
  tail: { long: [68,56], radius: u => 5.75 - .55*u - u**4 }, paw: 1, arch: 1, eye: mood => mood,
  moves: { reactions, greetings, pulses, stance, recover, patience, party },
}

// A hose starts and ends in a dome: sine and cosine of the latitude of each ring.
const domed = (...lats: number[]) => lats.map(lat => [Math.sin(lat * DEG), Math.max(1e-3, Math.cos(lat * DEG))])
const dome = domed(25, 55, 90), rump = domed(12, 24, 36, 48, 60, 75, 90) // the rump is an outline of its own
const circles: Record<number, [cos: number, sin: number][]> = {}
const circle = (sides: number) => circles[sides] ??= Array.from({ length: sides + 1 }, (_, i) => [Math.cos(i / sides * Math.PI * 2), Math.sin(i / sides * Math.PI * 2)])

/** Points with one more at each end, mirrored, so that a curve does not stall there. */
function extend<P extends number[]>(points: P[]) {
  const beyond = (a: P, b: P) => a.map((v, k) => 2 * v - b[k]) as P
  return [beyond(points[0], points[1]), ...points, beyond(points.at(-1)!, points.at(-2)!)]
}
/** Weighted sum of four neighbouring points. */
function blend(path: number[][], j: number, a: number, b: number, c: number, d: number) {
  const [p, q, r, s] = [path[j], path[j + 1], path[j + 2], path[j + 3]]
  const at = (k: number) => a * p[k] + b * q[k] + c * r[k] + d * s[k]
  return [at(0), at(1), at(2), at(3)]
}
/** Shortest turn from one direction to another, as a rotation vector. */
function turn(from: V3, to: V3) {
  const axis = cross(from, to), sin = size(axis), cos = dot(from, to), angle = Math.atan2(sin, cos)
  // Straight about: swing out sideways, the whole tail the same way round.
  if (sin < .05 && cos < 0) { axis[2] += .05; return scale(axis, angle / size(axis)) }
  return sin > 1e-6 ? scale(axis, angle / sin) : axis
}
/** Directions of an upright frame that faces `yaw`: x to its right, y up, z ahead. */
function facing(yaw: number) {
  const s = Math.sin(yaw), c = Math.cos(yaw)
  return (x: number, y: number, z: number): V3 => [c * x + s * z, y, c * z - s * x]
}
const xyz = (c: ArrayLike<number>, i = 0): V3 => [c[i], c[i + 1], c[i + 2]]

/** Something a tube grows out of. */
type Trunk = {
  /** Whether a ring of the tube comes close, asked before its points are. One that is all inside does not count: nobody sees it. */
  near(ring: number[], soft: number): boolean
  /** How far a point is from the surface, below 0 inside. The way out is left in `out`. Beyond `reach` it may just say Infinity. */
  from(x: number, y: number, z: number, reach?: number): number }
const out = new Float64Array(3)
/** `p` moved out until it is `off` from the surface, sideways or, right in the middle, off towards `way`. */
function clear(p: V3, off: number, trunk: Trunk, way: V3) {
  trunk.near([...p, Infinity], 0)
  for (let n = 0; n < 3; n++) {
    const deep = off - trunk.from(...p, off)
    if (deep <= 0) break
    p = add(p, unit(add(xyz(out), way, .7*smooth(0, 9, deep))), deep)
  }
  return p
}
/** Another tube, by its rings. */
function tubular(rings: number[][]): Trunk {
  // Each stretch from one ring to the next: where it begins, its radius, the way to the next, how the radius changes, and one over its length squared.
  const spans = new Float64Array((rings.length-1)*9)
  for (let i = 0; i < rings.length-1; i++) {
    const a = rings[i], b = rings[i+1], x = b[0]-a[0], y = b[1]-a[1], z = b[2]-a[2]
    spans.set([a[0], a[1], a[2], a[3], x, y, z, b[3]-a[3], 1/(x*x + y*y + z*z || 1)], i*9)
  }
  let first = 0
  return {
    near([x, y, z, r], soft) {
      let best = Infinity, at = 0
      for (let i = 0; i < rings.length; i++) { const p = rings[i], u = x-p[0], v = y-p[1], w = z-p[2], d = Math.sqrt(u*u + v*v + w*w) - p[3]; if (d < best) { best = d; at = i } }
      first = clamp(at-2, 0, rings.length-5)
      return best < r + soft && best > -r
    },
    from(x, y, z) {
      let best = Infinity, bx = 0, by = 0, bz = 0
      for (let o = first*9, end = o+36; o < end; o += 9) {
        const px = x-spans[o], py = y-spans[o+1], pz = z-spans[o+2], dx = spans[o+4], dy = spans[o+5], dz = spans[o+6]
        let t = (px*dx + py*dy + pz*dz)*spans[o+8]
        t = t < 0 ? 0 : t > 1 ? 1 : t
        const u = px-dx*t, v = py-dy*t, w = pz-dz*t, l = Math.sqrt(u*u + v*v + w*w) || 1, d = l - spans[o+3] - spans[o+7]*t
        if (d < best) { best = d; bx = u/l; by = v/l; bz = w/l }
      }
      out[0] = bx; out[1] = by; out[2] = bz
      return best
    } }
}
/** An egg with these half axes, boxier the higher `e`. */
function rounded([cx, cy, cz]: V3, axes: V3[], e = 2): Trunk {
  const [[ax, ay, az], [bx, by, bz], [dx, dy, dz]] = axes.map(axis => scale(axis, 1/dot(axis, axis))), long = Math.max(...axes.map(size)), thin = Math.min(...axes.map(size))
  // A box is never further away than an egg times this.
  const least = 3**(1/e - .5)
  return {
    near([x, y, z, r], soft) {
      x -= cx; y -= cy; z -= cz
      if (x*x + y*y + z*z > (long + r + soft)**2) return false
      const egg = Math.hypot(x*ax + y*ay + z*az, x*bx + y*by + z*bz, x*dx + y*dy + z*dz)
      return egg*thin + r > thin && (egg*thin - r)*least < thin + soft
    },
    from(x, y, z, reach = Infinity) {
      x -= cx; y -= cy; z -= cz
      const a = x*ax + y*ay + z*az, b = x*bx + y*by + z*bz, c = x*dx + y*dy + z*dz, egg = Math.sqrt(a*a + b*b + c*c) || 1e-6
      if ((egg*least - 1)*thin > reach) return Infinity
      let f = egg, i = a/f, j = b/f, k = c/f
      if (e !== 2 && egg > .9) {
        const p = Math.abs(a)**e, q = Math.abs(b)**e, r = Math.abs(c)**e, sum = p + q + r || 1e-9
        f = sum**(1/e)
        const per = f/sum; i = a ? p/a*per : 0; j = b ? q/b*per : 0; k = c ? r/c*per : 0
      }
      const u = ax*i + bx*j + dx*k, v = ay*i + by*j + dy*k, w = az*i + bz*j + dz*k, l = Math.sqrt(u*u + v*v + w*w) || 1
      out[0] = u/l; out[1] = v/l; out[2] = w/l
      return (f-1)/l
    } }
}

/** How far the rings of a stout body may turn, of what would make them touch. */
const STOUT = .5
/** `mesh` may be shared by rigs that are drawn one after the other. */
export function createRig(animal: Animal, mesh = new Float32Array(MAX_VERTS * STRIDE)) {
  const { points: TAIL_POINTS = 8, links: LINKS = 16, raised: lifted = raised, tube: [rings, sides, tubeUp] = [48, 14, [0, .3, 1]] } = animal.tail
  let verts = 0, grids: number[][] = [], shape = '', indices = new Uint16Array(0)
  let links: V3[] = [], spins: V3[] = [], long = 0
  let fine = false, globe = globes[0]
  const drape = animal.ear.path ? animal.ear.soft?.() : undefined
  const hair = animal.hair?.()
  let over = 0
  let fold = { x: 1, v: 0 }, was: { yaw: number, y: number, roll: number } | null = null
  const nod = { x: 0, v: 0 }, lean = { x: 0, v: 0 }
  let stood: [yaw: number, pitch: number, roll: number, y: number] | null = null

  function vertex(x: number, y: number, z: number, nx: number, ny: number, nz: number, a: number, b: number, c: number, mat: number, detail: number) {
    const o = verts++ * STRIDE
    mesh[o] = x; mesh[o+1] = y; mesh[o+2] = z; mesh[o+3] = nx; mesh[o+4] = ny; mesh[o+5] = nz
    mesh[o+6] = a; mesh[o+7] = b; mesh[o+8] = c; mesh[o+9] = mat; mesh[o+10] = detail
  }

  // Rubber hose: a round tube along a Catmull-Rom curve of x y z radius.
  // The frame is carried along the curve, so bends and curls never pinch. Over the last `soft` units before one of its
  // `roots` it widens and meets that without an edge, as if cast in one piece.
  function hose(points: number[][], rings: number, sides: number, mat: number, up: V3, detail = 0, flat = 1, caps = dome, roots: [trunk: Trunk, soft: number][] = []) {
    const course: number[][] = []
    const path = extend(points), spans = points.length - 1, around = circle(sides), measured = animal.measured && mat === FUR
    // A body wider than it is long: from ring to ring it turns no further than they can without cutting through each other.
    const stout = animal.stout && mat === FUR
    let last: V3 | null = null, lastAt: V3 = [0, 0, 0], run = 0, belly: V3 = [0, 0, 0]
    for (let i = -caps.length; i <= rings + caps.length; i++) {
      const t = clamp(i / rings, 0, 1), j = Math.min(spans - 1, Math.floor(t * spans)), f = t * spans - j, f2 = f * f, f3 = f2 * f
      const p = blend(path, j, -.5*f3+f2-.5*f, 1.5*f3-2.5*f2+1, -1.5*f3+2*f2+.5*f, .5*f3-.5*f2)
      const g = blend(path, j, -1.5*f2+2*f-.5, 4.5*f2-5*f, -4.5*f2+4*f+.5, 1.5*f2-f)
      const pace = size(xyz(g)) || 1
      let ahead = scale(xyz(g), 1 / pace)
      if (stout) {
        const at = xyz(p)
        if (last) {
          const turn = Math.acos(clamp(dot(last, ahead), -1, 1)), most = STOUT*size(add(at, lastAt, -1))/Math.max(1, p[3])
          if (turn > most) ahead = unit(add(scale(last, Math.sin(turn-most)), ahead, Math.sin(most)))
        }
        last = ahead; lastAt = at
      }
      up = add(up, ahead, -dot(up, ahead))
      up = unit(size(up) < 1e-3 ? [ahead[1], ahead[2], ahead[0]] : up)
      const [tx, ty, tz] = ahead, [nx, ny, nz] = up, [bx, by, bz] = cross(ahead, up)
      const past = i < 0 ? -i : i - rings, [sin, cos] = past > 0 ? caps[past - 1] : [0, 1], end = i < 0 ? -sin : sin
      const r = Math.max(.05, p[3]), wide = cos * r, beyond = end * r, slope = past > 0 ? end / cos : -g[3] / pace, close = roots.filter(([trunk, soft]) => trunk.near(p, soft))
      if (past <= 0) course.push(p)
      // Markings on a body that is mostly rump keep their size: there the way along the belly is measured, from the hips up and, below 0, down over the round.
      let along = t
      if (stout || measured) {
        const front = stout ? add(xyz(p), up, -r) : xyz(p)
        if (i > 0 && past <= 0) run += size(add(front, belly, -1))
        belly = front; along = i < 0 ? -Math.asin(sin)*r : run
      }
      // No lists taken apart in here: this runs for every corner of the pet in every frame.
      for (let k = 0; k < around.length; k++) {
        const cw = around[k][0], sw = around[k][1], u = cw * flat, w = cw / flat
        let mx = nx*w + bx*sw + tx*slope, my = ny*w + by*sw + ty*slope, mz = nz*w + bz*sw + tz*slope, l = 1 / (Math.sqrt(mx*mx + my*my + mz*mz) || 1)
        let x = p[0] + (nx*u + bx*sw)*wide + tx*beyond, y = p[1] + (ny*u + by*sw)*wide + ty*beyond, z = p[2] + (nz*u + bz*sw)*wide + tz*beyond
        for (let n = 0; n < close.length; n++) {
          const soft = close[n][1], far = close[n][0].from(x, y, z, soft)
          if (far >= soft) continue
          // Most of a quarter circle: off sideways along the trunk, facing its way more and more. Not all of it, or the two
          // surfaces would graze each other and the line between two colours be ragged.
          const sin = 1 - Math.max(0, far)/soft, cos = Math.sqrt(1 - sin*sin), ox = out[0], oy = out[1], oz = out[2]
          mx *= l; my *= l; mz *= l
          const lean = mx*ox + my*oy + mz*oz, off = Math.min(.5, 1-cos)*soft
          x += (mx - ox*lean)*off; y += (my - oy*lean)*off; z += (mz - oz*lean)*off
          mx = mx*cos + ox*sin; my = my*cos + oy*sin; mz = mz*cos + oz*sin; l = 1 / (Math.sqrt(mx*mx + my*my + mz*mz) || 1)
        }
        // uv: distance along the bone, sine and cosine of the angle from the back
        vertex(x, y, z, mx*l, my*l, mz*l, along, sw, cw, mat, detail)
      }
    }
    grids.push([rings + 1 + 2 * caps.length, sides + 1])
    return course
  }
  /** Puts a shell in place. The axes carry its orientation and its radii. */
  function stamp({ data, rows, columns }: Shell, at: V3, ax: V3, ay: V3, az: V3, mat: number, detail = 0, along?: number) {
    const ix = 1 / dot(ax, ax), iy = 1 / dot(ay, ay), iz = 1 / dot(az, az)
    for (let i = 0; i < data.length; i += 6) {
      const x = data[i], y = data[i+1], z = data[i+2], a = data[i+3]*ix, b = data[i+4]*iy, c = data[i+5]*iz
      const mx = ax[0]*a + ay[0]*b + az[0]*c, my = ax[1]*a + ay[1]*b + az[1]*c, mz = ax[2]*a + ay[2]*b + az[2]*c, l = 1 / Math.sqrt(mx*mx + my*my + mz*mz)
      vertex(at[0] + ax[0]*x + ay[0]*y + az[0]*z, at[1] + ax[1]*x + ay[1]*y + az[1]*z, at[2] + ax[2]*x + ay[2]*y + az[2]*z, mx*l, my*l, mz*l, along ?? x, y, z, mat, detail)
    }
    grids.push([rows, columns])
  }

  /** What the leg above it runs into. */
  function paw(p: V3, yaw: number, pads: number, lift: number, along: number, [wide, high, long]: V3 = [animal.paw, 1, animal.paw]): Trunk {
    if (animal.hand) return hand(p, yaw, pads, lift, along, animal.hand[0])
    // A raised paw tips over, so its pads show for a moment.
    const tip = Math.min(1.25, Math.max(0, lift) * .035 + pads * 1.1), c = Math.cos(tip), s = Math.sin(tip)
    const to = facing(yaw), side = to(1, 0, 0), top = to(0, c, -s), toe = to(0, s, c), at = add(p, to(0, .6, 1.6))
    const axes = [scale(side, 5.7*wide), scale(top, 4.7*high), scale(toe, 6.7*long)] as const, trunk = rounded(at, [...axes])
    stamp(animal.sole ?? globe, at, ...axes, LEG, 1, along)
    if (pads <= .02 || animal.hoofs) return trunk
    const k = Math.min(1, pads * 1.4), sole = add(at, top, -3.6)
    for (const [x, z, r] of [[0,-1.1,2.5], [-2.9,2.9,1.15], [0,3.9,1.2], [2.9,2.9,1.15]])
      stamp(globes[0], add(add(sole, side, x), toe, z), scale(side, r*k), scale(top, -1.7*k), scale(toe, r*k), PAD)
    return trunk
  }

  /** A small palm and three toes that fan out, a little wider when the hand opens. */
  function hand(p: V3, yaw: number, open: number, lift: number, along: number, r: number): Trunk {
    const tip = Math.min(1.1, Math.max(0, lift) * .03 + open * .9), c = Math.cos(tip), s = Math.sin(tip)
    const to = facing(yaw), side = to(1, 0, 0), top = to(0, c, -s), ahead = to(0, s, c), at = add(p, to(0, .2, .9))
    const axes = [scale(side, r * .82), scale(top, r * .66), scale(ahead, r * .9)] as const
    stamp(globes[0], at, ...axes, LEG, 1, along)
    for (const toe of [-1, 0, 1]) {
      const a = toe * (.78 + open * .25), dir = add(scale(ahead, Math.cos(a)), side, Math.sin(a)), across = add(scale(side, Math.cos(a)), ahead, -Math.sin(a))
      stamp(bead, add(add(at, dir, r * 1.25), top, -.4), scale(across, r * .42), scale(top, r * .42), scale(dir, r * 1.1), LEG, 1, along)
    }
    return rounded(at, [...axes])
  }
  /** A spike from `a` to its tip, `r` half its width, thin across its own plane. */
  function spike(form: Shell, a: V3, tip: V3, r: number, side: V3, mat: number) {
    const axis = add(tip, a, -1), across = unit(add(side, axis, -dot(side, axis) / dot(axis, axis))), front = unit(cross(across, axis))
    stamp(form, a, scale(across, r * .62), axis, scale(front, r), mat, 1)
  }
  /** Spikes along the top of the back and the tail, upright whatever way the body faces. */
  function ridge({ shell, mat, count, from, to, high, wide }: NonNullable<Animal['ridge']>, back: number[][], tip: V3[], cr: number, sr: number, behind: V3) {
    const path = [...back, ...tip.map((p, i) => [...p, animal.tail.radius(i/(tip.length-1))])]
    // The tail starts inside the round of the rump: there the way over the top is longer than the way through.
    const rear = xyz(path[3]), round = path[3][3], run = [0]
    for (let i = 1; i < path.length; i++) run.push(run[i-1] + size(add(xyz(path[i]), xyz(path[i-1]), -1))*(i > 3 && size(add(xyz(path[i]), rear, -1)) < round ? 1.6 : 1))
    // 0 to 1 is the back, beyond 1 the tail, 2 its end.
    const along = (u: number) => u <= 1 ? u*run[3] : run[3] + (u-1)*(run.at(-1)! - run[3])
    const sky: V3 = [-sr, cr, 0]
    // The way on at each joint, halfway between its two sides, so that a close crest bends and never breaks.
    const steps = path.slice(1).map((p, i) => unit(add(xyz(p), xyz(path[i]), -1))), on = path.map((_, i) => unit(add(steps[Math.max(0, i-1)], steps[Math.min(steps.length-1, i)])))
    let j = 0
    for (let k = 0; k < count; k++) {
      const u = from + (to-from)*k/Math.max(1, count-1), s = along(u)
      while (j < path.length-2 && run[j+1] < s) j++
      const f = clamp((s-run[j])/Math.max(1e-6, run[j+1]-run[j]), 0, 1), a = xyz(path[j]), b = xyz(path[j+1])
      const at = mix(a, b, f), r = path[j][3] + (path[j+1][3]-path[j][3])*f, ahead = unit(mix(on[j], on[j+1], f))
      const h = high(u)
      // Upright, its back is behind it and not above it.
      const down = clamp(-dot(ahead, sky), 0, 1), out = add(scale(sky, 1-down*down), behind, down)
      let up = unit(add(out, ahead, -dot(out, ahead))), base = add(at, up, r*.96 - h*.12)
      const over = add(base, rear, -1), sunk = round*.97 - size(over)
      if (u > 1 && sunk > 0) { up = unit(over); base = add(base, up, sunk) }
      spike(shell, base, add(add(base, up, h), ahead, h*.35), wide(u), cross(ahead, up), mat)
    }
  }
  /** Bends every joint more (k > 0, rolls up) or less (k < 0, unrolls), most towards the tip. */
  function coil(points: V3[], k: number) {
    const steps = points.slice(1).map((p, i) => add(p, points[i], -1)), turned = [steps[0]], out = [points[0], points[1]]
    for (let i = 1; i < steps.length; i++) {
      const amount = Math.max(0, 1 + k * smooth(.15, .6, i / steps.length)), axis = turn(unit(steps[i-1]), unit(steps[i])), angle = size(axis) * amount
      let dir = unit(turned[i-1])
      if (angle > 1e-5) {
        const n = unit(axis), c = Math.cos(angle), s = Math.sin(angle)
        dir = add(add(scale(dir, c), cross(n, dir), s), n, dot(n, dir) * (1 - c))
      }
      const step = scale(dir, size(steps[i]))
      turned.push(step); out.push(add(out[i], step))
    }
    return out
  }

  // A B-spline through the guide points gives the wanted curve, with no corner
  // anywhere. Every link then turns towards its own part of that curve: quickly
  // at the rump, later and softer at the tip.
  function tail(guide: V3[], drift: Root['drift'], dt: number, loose: number, trunk: Trunk) {
    const path = extend(guide), spans = guide.length - 1, curve: V3[] = [], run = [0], fresh = !links.length || dt <= 0
    for (let i = 0; i <= 64; i++) {
      const t = i / 64 * spans, j = Math.min(spans - 1, Math.floor(t)), f = t - j, g = 1 - f
      curve.push(xyz(blend(path, j, g*g*g/6, (3*f*f*f-6*f*f+4)/6, (-3*f*f*f+3*f*f+3*f+1)/6, f*f*f/6)))
      if (i) run.push(run[i-1] + size(add(curve[i], curve[i-1], -1)))
    }
    let last = curve[0], j = 0
    const aim = Array.from({ length: LINKS }, (_, i) => {
      const s = run[64] * (i + 1) / LINKS
      while (j < 63 && run[j+1] < s) j++
      const p = mix(curve[j], curve[j+1], Math.min(1, (s - run[j]) / Math.max(1e-6, run[j+1] - run[j]))), way = unit(add(p, last, -1))
      last = p
      return way
    })
    // Between two poses the guides bunch up. The tail keeps its length regardless,
    // a little shorter in the air so that a hard swing stays on the page.
    const full = animal.tail.long[loose > .5 ? 1 : 0]
    long = fresh ? full : long + (full - long) * (1 - Math.exp(-dt / .14))
    let energy = 0
    if (fresh) { links = aim; spins = aim.map(() => [0, 0, 0]) }
    else {
      const steps = Math.max(1, Math.ceil(dt / .008)), h = dt / steps
      // What a link shares with its neighbours keeps the bend even.
      const beside = (list: V3[], i: number) => mix(list[Math.max(0, i-1)], list[Math.min(LINKS-1, i+1)], .5)
      // Air drags the tail against the way the page moves.
      spins = spins.map((spin, i) => add(spin, cross(links[i], [-drift.x*.30, -drift.y*.30, 0]), i / (LINKS-1)))
      for (let n = 1; n <= steps; n++) {
        const twist = links.map((link, i) => turn(link, aim[i]))
        for (let i = 0; i < LINKS; i++) {
          const u = i / (LINKS-1), w = (27 - 14*u) * (1 - loose*.30), z = .66 - .12*u
          const error = mix(twist[i], beside(twist, i), .5), lag = add(beside(spins, i), spins[i], -1)
          const spin = add(add(scale(spins[i], 1 - 2*z*w*h), error, w*w*h), lag, 26*h), fast = size(spin)
          spins[i] = fast > 24 ? scale(spin, 24 / fast) : spin
          links[i] = unit(add(links[i], cross(spins[i], links[i]), h))
          if (n === steps) energy = Math.max(energy, fast * 2.2, size(error) * 16)
        }
      }
    }
    let at = curve[0]
    const points = [at, ...links.map(link => at = add(at, link, long / LINKS))]
    hose(points.map(([x, y, z], i) => {
      // The page ends 24 px below the ledge. Ease the curve flat well before it.
      const u = i / LINKS, low = -34 + z*.158 - y
      return [x, low > 0 ? y + low - 12.5*(1 - Math.exp(-low/12.5)) : y, z, animal.tail.radius(u)]
    }), fine && !animal.even ? Math.max(rings, 64) : rings, fine && !animal.even ? Math.max(sides, 16) : sides, BRUSH, tubeUp, 0, animal.tail.flat ?? 1, animal.even || animal.tail.ball ? rump : dome, animal.tail.apart ? [] : [[trunk, 3]])
    return { energy, points }
  }

  /** A folded tip is loose: a quick turn or a drop throws it up, then it flops back. */
  function flop(yaw: number, y: number, roll: number, dt: number) {
    if (!was || dt <= 0) fold = { x: 1, v: 0 }
    else {
      fold.v -= Math.abs(yaw-was.yaw)*5 + Math.abs(roll-was.roll)*3 + Math.max(0, was.y-y)*.5
      const steps = Math.max(1, Math.ceil(dt/.008)), h = dt/steps
      for (let n = 0; n < steps; n++) { fold.v += ((1-fold.x)*190 - fold.v*9)*h; fold.x = clamp(fold.x + fold.v*h, 0, 1.2) }
    }
    was = { yaw, y, roll }
    return Math.max(Math.abs(fold.v)*3, Math.abs(1-fold.x)*20)
  }

  /** What stands on the head comes after it: back and forth, and from side to side. At rest both are exactly 0. */
  function trail(yaw: number, pitch: number, roll: number, y: number, dt: number) {
    if (!stood || dt <= 0) nod.x = nod.v = lean.x = lean.v = 0
    else {
      const turned = yaw-stood[0]
      nod.v += clamp((pitch-stood[1])*7 + (stood[3]-y)*.16, -2.4, 2.4)
      lean.v += clamp((turned - Math.round(turned/Math.PI/2)*Math.PI*2)*5 + (roll-stood[2])*-7, -2.4, 2.4)
      const steps = Math.max(1, Math.ceil(dt/.008)), h = dt/steps
      for (const s of [nod, lean]) {
        for (let n = 0; n < steps; n++) { s.v += (-s.x*330 - s.v*13)*h; s.x = clamp(s.x + s.v*h, -.2, .2) }
        if (Math.abs(s.x) < .002 && Math.abs(s.v) < .02) s.x = s.v = 0
      }
    }
    stood = [yaw, pitch, roll, y]
    return Math.max(Math.abs(nod.x), Math.abs(lean.x))*20 + Math.max(Math.abs(nod.v), Math.abs(lean.v))
  }

  /** `floor` is where the bell comes to lie. */
  function collar(floor: number, kind: number, body: Trunk, head: Trunk | undefined, chest: number[], neck: number[], yaw: number, look: number, roll: number, { bell, bow, scarf }: Extras, own?: { at: V3, along: V3, knot: V3 }) {
    // Sits square to the spine just above the shoulders, whatever the pose.
    const k = .22, centre = own?.at ?? mix(xyz(chest), xyz(neck), k), axis = own?.along ?? unit(add(xyz(neck), xyz(chest), -1))
    const to = facing(yaw + clamp(look - yaw, -.7, .7) * .4), side = to(1, 0, 0), up = to(0, 1, 0), front = to(0, 0, 1)
    // Front of the ring: where the chest faces, flattened into the ring's plane.
    const ahead: V3 = [front[0]*Math.cos(roll), front[0]*Math.sin(roll), front[2]], fore = unit(add(ahead, axis, -dot(ahead, axis))), left = cross(axis, fore)
    const wide = chest[3]*(1-k) + neck[3]*k, sits = kind === 3 ? .6 : .2
    body.near([...centre, wide], 9)
    /** Follows the body all the way round, `off` above it. */
    const around = (a: number, off: number, lift = 0) => {
      const way = add(scale(left, Math.sin(a)), fore, Math.cos(a))
      let r = wide + sits
      for (let n = 0; n < 2; n++) { const far = body.from(...add(centre, way, r)); r -= (far-sits)/Math.max(.5, way[0]*out[0] + way[1]*out[1] + way[2]*out[2]) }
      return add(add(centre, way, r + off), axis, lift)
    }
    hose(Array.from({ length: 13 }, (_, i) => [...around(i/12*Math.PI*2 + Math.PI, 0), kind === 3 ? 3.5 : 2.3]), fine ? 48 : 36, fine ? 12 : 8, [RED, BOW, SCARF][kind - 1], axis)
    // Never up in the chin.
    const free = (p: V3, r: number) => head ? clear(p, r, head, add(front, up, -.5)) : p, knot = own?.knot ?? free(around(0, 1.4, -1.6), 2.6)
    if (kind === 1) {
      const hung = add(knot, to(Math.sin(bell)*4.4, -Math.cos(bell)*3.4, 1.2)), at = own ? hung : free(hung, 3.4)
      at[1] = Math.max(at[1], floor + 3.9)
      stamp(globe, at, scale(side, 3.9), scale(up, 3.9), scale(front, 3.9), BELL)
      stamp(globes[0], add(at, to(0, -1.1, 2.7)), scale(side, 1.3), scale(up, 1.3), scale(front, 1.4), CLAPPER)
    } else if (kind === 2) {
      for (const m of [-1, 1]) {
        const s = Math.sin(.34*m), c = Math.cos(.34*m), h = 4.8*(1 + bow)
        stamp(globe, add(knot, to(m*6.4, -.6, 1.4)), to(6.6*c, 6.6*s, 0), to(-h*s, h*c, 0), scale(front, 2.6), WING)
      }
      stamp(globe, add(knot, to(0, -.6, 2.2)), scale(side, 2.8), scale(up, 2.8), scale(front, 2.6), BOW)
    } else {
      const base = own ? add(knot, side, 3) : around(.55, 1.2, -1)
      hose([0, 1, 2, 3].map(i => [...add(add(base, to(Math.sin(scarf)*5.2, -Math.cos(scarf)*5.2, .5), i), [side[0], 0, 0], i*.9), i < 3 ? 4 : 4.4]), 10, 10, SCARF, front, 1, .5)
    }
  }

  /** `close`: large enough on the page that a corner would show. */
  function build(c: Float64Array, root: Root, head: HeadPose, extra: Extras, dt: number, loose: number, close = false) {
    verts = 0; grids = []; fine = close || !!animal.even; globe = globes[+fine]
    const cr = Math.cos(root.roll), sr = Math.sin(root.roll)
    // Cat space → view space. `k` blends hips (0) to shoulders (1).
    const place = (p: V3, yaw: number, k: number): V3 => {
      const [x, y, z] = facing(yaw)(...p), wave = root.shake * (k - .35)
      const X = x + root.sway*(1-k) + wave*p[1]*.05 - root.px, Y = y - wave*p[0]*.05 - root.py
      return [X*cr - Y*sr + root.px + root.x, X*sr + Y*cr + root.py + root.y, z]
    }
    const bend = (animal.wiggle ?? 0)*(root.chest - root.hip)
    const spine = ([[H, 0], [M, .5], [C, 1], [N, 1]] as const).map(([at, k]) => [...place(bend && at === M ? add(xyz(c, at), [-bend, 0, 0]) : xyz(c, at), root.hip + (root.chest - root.hip)*k, k), c[at+3]])
    const [hip, , chest, neck] = spine, skullAt = place(xyz(c, HEAD), root.chest, 1)
    // Yaw, then pitch about the ears, then roll in the picture plane.
    const roll = head.roll + root.roll + root.shake*.05, cz = Math.cos(roll), sz = Math.sin(roll), cp = Math.cos(head.pitch), sp = Math.sin(head.pitch), look = facing(head.yaw)
    const axes = ([[1, 0, 0], [0, cp, -sp], [0, sp, cp]] as V3[]).map((v): V3 => { const [x, y, z] = look(...v); return [x*cz - y*sz, x*sz + y*cz, z] }) as [V3, V3, V3]
    if (animal.size) for (const axis of axes) for (const k of [0, 1, 2]) axis[k] *= animal.size
    // Finish the neck inside the skull. The seam stays hidden at every angle.
    spine.push([...mix(xyz(neck), skullAt, .55), c[N+3]*.92])
    // "Up" of the first ring points away from the belly, so coats keep their side.
    const [ux, uy, uz] = facing(root.hip)(...cross(add(xyz(c, M), xyz(c, H), -1), add(xyz(c, HJ+4), xyz(c, HJ), -1)))
    const { round, fleece } = animal, skullIs = round && rounded(skullAt, axes.map((axis, i) => scale(axis, round[i])), round[3])
    const course = hose(spine, fleece?.rings ?? (fine ? 36 : 26), fleece?.sides ?? (fine ? 30 : 20), FUR, [ux*cr - uy*sr, ux*sr + uy*cr, uz], 0, 1, rump, skullIs ? [[skullIs, 4]] : [])
    if (fleece) fleece.grow(mesh, ...grids[0] as [number, number], rump)
    const trunk = tubular(course), ankle = animal.hand ? 1.5 : 3
    // A thick leg ends higher up and rounder, or it would come out below its paw.
    const heel = animal.shank ? animal.shank - 3 : .8, sole = animal.shank ? rump : dome
    // Out of wool a leg just comes: a wider root would show through.
    const thigh: [trunk: Trunk, soft: number][] = fleece ? [] : [[trunk, 5]]

    const body = facing(root.chest), front = body(0, 0, 1)
    // In a fast spin the feet come along, or the legs would cross. The hind ones sooner: they would get in front of the others.
    // The front ones of a sheep stay closer to straight ahead: that near to each other, they would overlap.
    const follow = (foot: number, yaw: number, most: number) => yaw + clamp(foot-yaw, -most, most)
    if (animal.limbs) animal.limbs(c, root, { place, hose, stamp, fine })
    else for (const [side, m] of [[0, -1], [1, 1]]) {
      const fs = FS+side*4, fp = FP+side*3, a = place(xyz(c, fs), root.chest, 1), turned = follow(root.feet[side], root.chest, fleece ? .45 : .8)
      let b = place(xyz(c, fp), turned, 1)
      // A raised paw goes around the skull, or rests on it. Never through it.
      const raised = clamp((c[fp+1]-7)/6, 0, 1), away = add(add(b, skullAt, -1), body(m*2, 0, 0)), deep = Math.hypot(away[0]/29, away[1]/24, away[2]/25)
      if (raised && deep < 1) b = add(b, away, (1/Math.max(.2, deep) - 1)*raised)
      b = clear(b, 2, trunk, body(m, 0, 0))
      // The elbow gives whatever length the shoulder–paw distance leaves over.
      const slack = Math.sqrt(Math.max(0, 25*25 - size(add(a, b, -1))**2)) * .30
      const [ex, ey, ez] = animal.elbow ?? [.55, -.12, -.75], elbow = add(mix(a, b, .5), body(m*ex, ey, ez), slack)
      // A leg that may point straight ahead has its front on top then.
      const shin = animal.sole ? cross(body(1, 0, 0), unit(add(elbow, b, -1))) : front
      hose([[b[0], b[1]+heel, b[2], animal.hand?.[1] ?? animal.shank ?? 5.1], [...elbow, c[fs+3]*.74], [...a, c[fs+3]]], fine ? 22 : 14, fine ? 20 : 12, LEG, shin, 0, 1, sole,
        [[paw(b, turned, extra.pads[side], c[fp+1]-2.6, .1), ankle], ...thigh])

      const hj = HJ+side*4, hk = HK+side*4, hp = HP+side*3, planted = follow(root.feet[2+side], root.hip, .36)
      const foot = clear(place(xyz(c, hp), planted, 0), 2, trunk, facing(root.hip)(m, 0, 0)), knee = place(xyz(c, hk), (root.hip+planted)/2, 0), joint = place(xyz(c, hj), root.hip, 0)
      hose([[foot[0], foot[1]+heel, foot[2], animal.hand ? animal.hand[1] + .4 : animal.shank ?? 5], [...knee, c[hk+3]], [...joint, c[hj+3]]], fine ? 22 : 16, fine ? 20 : 14, LEG, front, -1, 1, sole,
        [[paw(foot, planted, extra.pads[2+side], c[hp+1]-2.6, .2, animal.foot), ankle], ...thigh])
    }

    const start = place(xyz(c, TL), root.hip, 0), guide = [mix(xyz(hip), start, .5), start]
    // A coiling tail swings ahead of the hips and is then rolled up or let go joint by joint. Any other only lifts its tip.
    const { coils, lead = 0, roll: rolls = 1, sweep = 1 } = animal.tail, swing = lead*DEG*Math.sin(2*root.hip), curl = root.curl*rolls
    let far: V3 = [0, 0, 0]
    let joints = Array.from({ length: TAIL_POINTS }, (_, i) => { far = add(far, xyz(c, TL+i*3)); return add(place(mix(far, lifted[i], root.raise), root.hip + swing*smooth(0, .16, i/(TAIL_POINTS-1)), 0), start, -1) })
    if (coils && Math.abs(curl) > .01) joints = coil(joints, Math.min(.5, curl/16))
    for (let i = 1; i < TAIL_POINTS; i++) {
      const u = i/(TAIL_POINTS-1), [x, y, z] = joints[i], a = root.tail*sweep*u*(2-u), s = Math.sin(a), q = Math.cos(a)
      guide.push(add(start, [x*q - y*s, x*s + y*q + (coils ? 0 : curl*u*u*1.5), z]))
    }
    const { energy, points } = tail(guide, root.drift, dt, loose, trunk)
    if (animal.ridge) ridge(animal.ridge, [neck, chest, spine[1], hip], points, cr, sr, add(place([0, 0, -1], root.hip, 0), place([0, 0, 0], root.hip, 0), -1))

    const onHead = (p: ArrayLike<number>) => axes.reduce((at, axis, k) => add(at, axis, p[k]), skullAt), ground = loose > .5 ? -Infinity : root.y
    const trails = animal.skull.some(part => part.springs) ? trail(head.yaw, head.pitch, roll, skullAt[1], dt) : 0
    for (const { shell, mat, jaw, springs } of animal.skull) {
      if (springs && (nod.x || lean.x)) {
        const ca = Math.cos(nod.x), sa = Math.sin(nod.x), cb = Math.cos(lean.x), sb = Math.sin(lean.x), to = (x: number, y: number, z: number) => add(onHead([x, y, z]), skullAt, -1)
        stamp(shell, onHead([sb*ca*springs, springs - cb*ca*springs, -sa*springs]), to(cb, sb, 0), to(-sb*ca, cb*ca, sa), to(sb*sa, -cb*sa, ca), mat)
        continue
      }
      if (!jaw) { stamp(shell, skullAt, ...axes, mat); continue }
      const [up, ahead, degrees] = jaw, a = degrees*DEG*(extra.open ?? 0), cos = Math.cos(a), sin = Math.sin(a), [ax, ay, az] = axes
      stamp(shell, onHead([0, up - up*cos + ahead*sin, ahead - up*sin - ahead*cos]), ax, add(scale(ay, cos), az, sin), add(scale(az, cos), ay, -sin), mat)
    }
    const puff = extra.puff ?? 0
    for (const { shell, at, tip, r, mat, puffs } of animal.crown ?? []) {
      // A puffed beard stands its spikes out and longer.
      const out = puffs && puff ? add(add(tip, at, -1), [Math.sign(at[0])*.45, -.1, -.1], size(add(tip, at, -1))*.5*puff) : add(tip, at, -1)
      spike(shell, onHead(at), onHead(add(at, out, puffs ? 1 + .4*puff : 1)), r*(animal.size ?? 1), axes[0], mat)
    }
    let swung = 0
    if (hair) {
      // With the head down by the chest it lies on the back. Without that it would go through the body and hang out below.
      over += (smooth(27, 13, skullAt[1]-chest[1])*smooth(.4, .7, axes[1][1]) - over)*(dt > 0 ? 1-Math.exp(-dt/.03) : 1)
      const astern = unit(add(unit(add(xyz(hip), xyz(chest), -1)), [0, -.35, 0])), abeam = unit(cross(astern, [0, 1, 0]))
      swung = hair({ at: skullAt, axes }, dt, { hose, fine, over, along: way => over ? unit(mix(way, add(astern, abeam, 1.6*dot(way, abeam)), over)) : way, free(p, off, way) {
        if (skullIs) p = clear(p, off, skullIs, way)
        p = clear(p, off, trunk, over ? add(way, [0, 1, 0], over*3) : way)
        return [p[0], Math.max(p[1], ground + off), p[2]]
      } })
    }
    if (drape) for (const [side, m] of [[0, -1], [1, 1]] as const) {
      const first = verts, { points, open, energy } = drape(side, { at: skullAt, axes, yaw: head.yaw, out: head.ears[side*2], back: head.ears[side*2+1], asleep: loose > .3 && loose < .5, air: loose > .5 }, dt)
      // Past its root it lies on the head, on the shoulder or on the ground, never in them.
      const lies = points.map(([x, y, z, r], i): number[] => {
        let p: V3 = [x, y, z]
        if (i > 1) { if (skullIs) p = clear(p, r*.5, skullIs, scale(axes[0], m)); p = clear(p, r*.5, trunk, scale(axes[0], m)); p[1] = Math.max(p[1], ground + r*.6) }
        return [...p, r]
      })
      hose(lies, fine ? 24 : 16, fine ? 22 : 14, EAR, open, 0, animal.ear.path ? animal.ear.flat : .5, fine ? rump : dome, skullIs ? [[skullIs, 3]] : [])
      for (let o = first*STRIDE; o < verts*STRIDE; o += STRIDE) { mesh[o+10] = mesh[o+8]; mesh[o+8] = mesh[o+6]; mesh[o+6] = m }
      swung = Math.max(swung, energy)
    }
    else if (animal.ear.path) {
      // From the side an ear opens outwards. Edge on, the pair would look like horns.
      const { path, root: [rx, ry], flat, open: [ahead, aside], folded, both, trails, firm = 0 } = animal.ear, open = (ahead + (aside-ahead) * smooth(.42, .94, Math.abs(Math.sin(head.yaw)))) * DEG
      if (folded) swung = Math.max(swung, flop(head.yaw, skullAt[1], roll, dt))
      for (const [side, m] of [[0, -1], [1, 1]]) {
        const out = head.ears[side*2], back = head.ears[side*2+1], co = Math.cos(out), so = Math.sin(out), first = verts
        const folds = folded && (both || !side), ear = folds ? path.map((p, i) => p.map((v, k) => v + (folded[i][k]-v)*fold.x) as P4) : path
        hose(ear.map(([x, y, z, r], i) => {
          const dx = x-rx, h = y-ry, up = h*co - dx*so
          const p: V3 = i < firm ? [m*x, y, z] : [m*(rx + dx*co + h*so), ry + up*Math.cos(back), z - up*Math.sin(back)]
          const at = onHead(p), wide = r*(animal.size ?? 1), under = trails ? Math.max(0, ground + wide - at[1]) : 0
          const lies = add(add(at, [axes[0][0], 0, axes[0][2]], m*under*1.4), [0, under, 0])
          // One that hangs lies on the shoulder.
          return [...folds && i > 1 ? clear(lies, wide*.6, trunk, scale(axes[0], m)) : lies, wide]
        }), folded ? 20 : fine ? 20 : 12, fine ? 22 : 14, EAR, add(add(scale(axes[2], Math.cos(open)), axes[0], m*Math.sin(open)), axes[1], folded ? Math.sin(open) : 0), 0, flat, folded || firm ? rump : dome, skullIs ? [[skullIs, 2]] : []) // a blunt tip is an outline of its own
        // x keeps the patch colour of that side, z runs up the ear, detail tells its front. A folded ear counts double.
        for (let o = first*STRIDE; o < verts*STRIDE; o += STRIDE) { mesh[o+10] = mesh[o+8]; mesh[o+8] = mesh[o+6]; mesh[o+6] = folds ? m*(1+fold.x) : m }
      }
    }
    const { flick = 0, flickTo = 0, ahead: shoot = 0 } = extra
    if (animal.mouth && flick > .02) {
      // Out of the mouth, along an angle from straight down round to the eye, forked at its end.
      // `ahead` sends it straight out in front instead, the way a chameleon catches a fly.
      const a = flickTo*DEG, side = Math.sin(a)*(1-shoot), down = -Math.cos(a)*(1-shoot), long = 17*flick, fork = 4.6*Math.min(1, flick*1.6)
      const [my, mz] = animal.mouth
      const along = (t: number): V3 => [side*long*t, my + down*long*t - 2.2*Math.sin(Math.PI*t)*(1-shoot), mz + 5.5*Math.sin(Math.PI*Math.min(1, t*.8))*(1-shoot) + shoot*long*t], end = along(1)
      hose([0, .3, .65, 1].map(t => [...onHead(along(t)), 1.75 - .35*t]), 14, 8, TONGUE, axes[2], 0, .75)
      // Shot out, it ends in a sticky club rather than a fork.
      if (shoot > .5) hose([[...onHead(add(end, [0, 0, -1.2])), 1.8], [...onHead(end), 2.9], [...onHead(add(end, [0, 0, 1.6])), 1.2]], 6, 8, TONGUE, axes[2], 0, 1)
      else for (const f of [-.5, .5]) hose([end, [end[0] + Math.sin(a+f)*fork, end[1] - Math.cos(a+f)*fork, end[2]] as V3].map((q, i) => [...onHead(q), 1.35 - .75*i]), 4, 7, TONGUE, axes[2], 0, .8)
    }
    /** The trunk as one stiff piece. */
    const stiff = () => { const turn = (root.hip+root.chest)/2, at = (i: number) => place(xyz(c, i), turn, .5); return { hip: at(H), mid: at(M), chest: at(C) } }
    if (extra.collar) collar(ground, extra.collar, trunk, skullIs, chest, neck, root.chest, head.yaw, root.roll, extra, animal.collared?.({ ...stiff(), neck: xyz(neck), head: skullAt, front: look(0, 0, 1), floor: ground }))

    if (animal.encase) animal.encase({ ...stiff(), mesh, verts, stride: STRIDE, stamp })

    // The triangles only change with the collar or when pads come into view.
    const next = grids.join(';')
    if (next !== shape) {
      shape = next
      const list: number[] = []
      let base = 0
      for (const [rows, columns] of grids) {
        for (let i = 0; i < rows-1; i++) for (let a = base + i*columns; a < base + (i+1)*columns - 1; a++) list.push(a, a+columns, a+1, a+1, a+columns, a+columns+1)
        base += rows*columns
      }
      indices = new Uint16Array(list)
    }
    return { mesh, verts, indices, energy: Math.max(energy, swung, trails), head: skullAt, axes, tail: points }
  }
  return { build, rest() { links = []; was = stood = null } }
}
