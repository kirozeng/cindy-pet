// The lizard: a small wedge of a head between two big eyes, one spike behind it, toed hands
// and a tail that rolls itself up. Ported from Loopyla's Little Lizard (kirozeng/cindy-pet#1)
// onto the rig the cat and the dog share.
import type { Look } from './gl.ts'
import { DEG, mix, smooth, type V3 } from './math.ts'
import { rgb } from './look.ts'
import { lizardPatterns, lizardSkins, type Profile } from '../profile.ts'
import { BALL, EYE_X, EYE_Y, EYE_Z, lizardFs } from './lizardShader.ts'
import { moves } from './lizardClips.ts'
import { FP, FS, H, HEAD, HJ, HK, HP, M, C, N, pose, shell, type Animal, type PoseName, type Sketch } from './rig.ts'

// 0 skin, 1 belly, 2 markings and the spike, 3 legs, 4 tail, 13 tongue. The rest are the collars'.
const FACE = 1, SPIKE = 2
const POINTS = 18

// A cone with a closed root and a soft point.
const thorn = shell(8, 9, ([x, y, z]) => {
  const t = (y + 1) / 2, round = Math.sqrt(Math.max(1e-6, 1 - y*y)), r = Math.min(round*1.7, (1-t)*1.1 + .06*round) / round
  return [x*r, t, z*r]
})
// Head space: x across, y up, z towards the viewer. Mostly two eyeballs, held by a small wedge.
const skull = shell(30, 44, p => {
  const k = (Math.abs(p[0])**2.4 + Math.abs(p[1])**2.4 + Math.abs(p[2])**2.4)**(-1/2.4), [x, y, z] = [p[0]*k, p[1]*k, p[2]*k]
  const wide = 1 - .05*smooth(-.5, -1, y) - .1*smooth(.1, 1, y)
  const snout = Math.max(0, z)**.8 * Math.exp(-((x/.5)**2) - ((y+.55)/.42)**2) * 6
  return [x*24.2*wide, -3.4 + (y > 0 ? y*13 : y*12.4), z*14*(1 - .42*smooth(-.1, .8, y)) + snout]
})
// In the face's own coordinates, so that the face paints across them.
const socket = (side: number) => shell(20, 30, ([x, y, z]) => [side*EYE_X + x*BALL, EYE_Y + y*BALL, EYE_Z + z*BALL])

// Poses are written for a cat's build. The lizard is slighter all over, most of all at the neck.
const SLIM = { hip: .85, mid: .8, chest: .78, neck: .64, shoulder: .72, joint: .74, knee: .68 }
function slim(s: Sketch) {
  const out = { ...s }
  for (const part of Object.keys(SLIM) as (keyof typeof SLIM)[]) out[part] = out[part].map((n, i, all) => i === all.length-1 ? n*SLIM[part] : n) as never
  return pose(out)
}
/** Lying on its back: the upright body tipped over, the tail as it should look. */
function tipped(s: Sketch) {
  const out = slim(s), sin = Math.sin(78*DEG), cos = Math.cos(78*DEG)
  for (const i of [H, M, C, N, HEAD, ...[0, 1].flatMap(side => [FS+side*4, FP+side*3, HJ+side*4, HK+side*4, HP+side*3])]) {
    const x = out[i], y = out[i+1]
    out[i] = x*cos - y*sin + 17; out[i+1] = x*sin + y*cos + 14.5
  }
  return out
}

type Curve = { y: number, z: number, heading?: number, base?: number, rise?: number, bend?: number, turns?: number, outer?: number, inner?: number, x?: number, out?: number }
/** The tail in its own plane, u back from the body, v up: off the rump, up, and into a spiral. */
function curve({ y, z, heading = -14, base = 16, rise = 62, bend = 20, turns = 1.12, outer = 10.4, inner = 3.6, x = 0, out = 13 }: Curve): V3[] {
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
  go(base, -heading*DEG/Math.max(1, base)); go(bend, rise*DEG/bend)
  // The radius falls evenly with the angle, so the coil stays open all the way in.
  go(turns*2*Math.PI*(outer+inner)/2, t => 1/Math.sqrt(outer*outer + (inner*inner - outer*outer)*t))
  // Joints sit closer where the curve is tight.
  const weight = [0]
  for (let i = 1; i < path.length; i++) weight.push(weight[i-1] + 1 + 1.5*smooth(.35, 1, i/path.length))
  const end = weight.at(-1)!
  return Array.from({ length: POINTS }, (_, i) => {
    const [pu, pv] = path[Math.max(0, weight.findIndex(w => w >= end*i/(POINTS-1)))]
    return [x + out*smooth(.45, 1, i/(POINTS-1)), y + pv, z - pu]
  })
}
const sitTail = curve({ y: 9, z: -21, heading: -28, base: 19, rise: 78, bend: 24 })
// Lying on its back the body faces the viewer, so this one is laid out across the picture.
const sideTail = curve({ y: 6, z: 0, heading: 0, base: 12, rise: 70, bend: 22 }).map(([, y, z]): V3 => [30 - z*.92, y-3, -8])

export const poses: Record<PoseName, Float64Array> = {
  sit: slim({ hip: [13.4,-13,13.6], mid: [21,-7,12.4], chest: [25.5,2,10.8], neck: [34,5.5,8.6], head: [44.5,9],
    shoulder: [7.4,23,5.4,4.9], paw: [9.6,2,15], joint: [8.6,12,-9,8.8], knee: [17,10.4,-1,6.4], foot: [17.4,2.2,8.6], tail: sitTail }),
  stand: slim({ hip: [21,-15,11.4], mid: [23,-5,11], chest: [24,7,10.4], neck: [32.5,13,8.4], head: [43.5,17],
    shoulder: [7.4,21,8.6,4.9], paw: [10.6,2,13.6], joint: [7.6,18.6,-15,7.4], knee: [14.6,12,-12,5.2], foot: [13.4,2.1,-15],
    tail: curve({ y: 22, z: -25, heading: 6, base: 12, rise: 66, bend: 24 }) }),
  crouch: slim({ hip: [13,-15,12.8], mid: [15,-4,12], chest: [13.5,8,10.6], neck: [21,14,8.6], head: [31.5,18],
    shoulder: [8.6,14,9,4.9], paw: [12.4,2,17], joint: [9,12,-13,8.6], knee: [18,9.6,-7,5.8], foot: [17,2.1,-5],
    tail: curve({ y: 8, z: -23, heading: -20, base: 16, rise: 74, bend: 24 }) }),
  catch: slim({ hip: [13.4,-13,13.6], mid: [20.5,-6.5,12.4], chest: [24,3,10.8], neck: [32,7,8.6], head: [42.5,11],
    shoulder: [7.4,21,7.4,4.9], paw: [8,11,26], joint: [8.6,12,-9,8.8], knee: [17,10.4,-1,6.4], foot: [17.4,2.2,8.6], tail: sitTail }),
  bow: slim({ hip: [24,-17,11.4], mid: [19,-6,11], chest: [11.8,8,10.2], neck: [16.5,15.5,8.2], head: [26.5,21.5],
    shoulder: [8.4,12,10.4,4.8], paw: [12,2,27], joint: [7.8,22,-17,7.4], knee: [15,13.4,-14,5.2], foot: [13.8,2.1,-18],
    tail: curve({ y: 25, z: -27, heading: 14, base: 12, rise: 64, bend: 24 }) }),
  peer: slim({ hip: [14,-17,12.8], mid: [14.4,-6,12], chest: [12.4,7,10.4], neck: [16,15.6,8.6], head: [23,24],
    shoulder: [8.6,12,10,4.8], paw: [12.4,2,23], joint: [9.2,12,-15,8.6], knee: [18.4,9.4,-9,5.8], foot: [17.6,2.1,-6],
    tail: curve({ y: 8, z: -25, heading: -18, base: 16, rise: 76, bend: 26 }) }),
  // Up on its hind legs, hands together.
  ask: slim({ hip: [20,-11,12.4], mid: [28,-7.6,11.4], chest: [36.5,-2.4,10], neck: [45,1,8.2], head: [55.5,4.4],
    shoulder: [7.6,33.5,2,4.8], paw: [5.6,25,15.5], joint: [8.4,17,-8.6,8.2], knee: [14.6,11.6,1,5.8], foot: [13,2.2,5],
    tail: curve({ y: 12, z: -19, heading: -24, base: 18, rise: 82, bend: 26 }) }),
  // Flat on the ground, the tail unrolled.
  mope: slim({ hip: [11.4,-16,12.8], mid: [12.4,-5,12], chest: [10.8,7.6,10.2], neck: [12.6,15,8.4], head: [18.6,23],
    shoulder: [9,9.4,11,4.8], paw: [14,1.7,25], joint: [10,10,-14,8.6], knee: [19,7.6,-7,5.8], foot: [18.6,2,1],
    tail: curve({ y: 7, z: -24, heading: -16, base: 26, rise: 30, bend: 18, turns: .72, outer: 9.4, inner: 5 }) }),
  belly: tipped({ hip: [-4,0,12.8], mid: [9,-2,12.4], chest: [21,-1,10.6], neck: [31,2,8.6], head: [42,7],
    shoulder: [8.6,21,4,4.9], paw: [18.4,22,14], joint: [8.4,-3,3,8.2], knee: [18,-4,9,5.6], foot: [20.4,-14,15], tail: sideTail }),
  hug: tipped({ hip: [-2,-1,12.8], mid: [10,-4.6,12.2], chest: [21,-2,10.6], neck: [30,3,8.6], head: [40.5,8.6],
    shoulder: [8.6,21,6,4.9], paw: [6,16,25], joint: [8.4,-2,4,8.2], knee: [16.4,2,13,5.8], foot: [10,-5,23], tail: sideTail }),
  // Rolled up tight beside it.
  sleep: slim({ hip: [12,-16,13.4], mid: [14.4,-5,12.8], chest: [12,7,10.8], neck: [13.4,14.4,8.8], head: [18.6,21.5],
    shoulder: [9,9.6,11,4.8], paw: [12.6,1.7,22], joint: [9.8,10.6,-14,8.8], knee: [18.6,8,-7,5.8], foot: [18,2,1.6],
    tail: curve({ y: 7, z: -24, heading: -16, base: 17, rise: 66, bend: 18, turns: 1.6, outer: 11, inner: 2.4 }) }),
  held: slim({ hip: [-7,1,11], mid: [8,-2,10.4], chest: [23.5,-1,10], neck: [33.5,2,8.4], head: [44,7.6],
    shoulder: [8,24.5,4,4.9], paw: [13.4,6.5,12.5], joint: [7,-9,1,7.6], knee: [13,-16,5,5.2], foot: [12.4,-26,5],
    tail: curve({ y: -13, z: -7, heading: -78, base: 14, rise: 96, bend: 20, turns: 1.3, outer: 10.6 }) }),
  fall: slim({ hip: [17,-13,11.6], mid: [22,-5,11], chest: [23.5,6,10.4], neck: [31.5,11,8.4], head: [42,14],
    shoulder: [8.6,20,7.6,4.9], paw: [17.4,4,17], joint: [8.4,15,-13,7.8], knee: [16.6,9,-9,5.4], foot: [18.4,-1,-9],
    tail: curve({ y: 17, z: -22, heading: 34, base: 14, rise: 66, bend: 22 }) }),
  // Climbing down backwards, hands high: seen from behind.
  grip: slim({ hip: [2,-2,11.8], mid: [16,-3,11], chest: [30,0,10.4], neck: [40,3,8.6], head: [50,4],
    shoulder: [9,35.6,4,5], paw: [18,66,13], joint: [8.6,1,-1,8], knee: [18,-1,6,5.6], foot: [18.6,-12,13],
    tail: curve({ y: -4, z: -11, heading: -64, base: 15, rise: 92, bend: 20, turns: 1.3, outer: 10.6 }) }),
}

/** Colours of one lizard. The rim that sets it off from the chat, light and dark, is the cat's. */
function look({ lizardSkin, lizardPattern }: Profile, dark: boolean): Look {
  const [base, spots, belly, spike, lids] = lizardSkins[lizardSkin].map(rgb), skin = base
  const [rimA, rimB, rimC] = (dark ? ['#91c5e3', '#847888', '#efa397'] : ['#7891ad', '#5e555e', '#ac7b78']).map(rgb)
  return {
    fur: spots,
    coat: {
      uPal: [skin, belly, spots, spike, lids, ...['#d83a43', '#d83a43', '#cf4d3c', '#8b67bd', '#e3e6ec', '#6b7280', '#bb98db', '#4a2432', '#d97a8c'].map(rgb)].flat(),
      uPattern: lizardPatterns.indexOf(lizardPattern), uEye: rgb('#fffdf5'), uPupil: rgb('#17151a'), uShade: .83, uSheen: .02,
    },
    edge: { uRimA: rimA, uRimB: rimB, uRimC: rimC, uLine: mix(skin as V3, rgb('#19171e') as V3, .62) },
  }
}

export const lizard: Animal = {
  look, shader: '#define LIZARD\n', fragment: lizardFs, poses, moves, climbs: true, arch: .5, size: 1.04, paw: 1, hand: 3.7, wrist: 2.6, flicks: true,
  skull: [{ shell: skull, mat: FACE }, { shell: socket(-1), mat: FACE }, { shell: socket(1), mat: FACE }],
  // What answers to a touch where a cat has its ears: the top of either eye. The spike sits behind the head.
  ear: { root: [16, 8], swing: .55, crown: [{ shell: thorn, at: [0, -1, -11.5], tip: [0, 4.6, -24], r: 5, mat: SPIKE }],
    hit: (x, y, side, yaw) => Math.hypot(x - side*EYE_X*Math.cos(yaw), y - EYE_Y) < 15 && y > 11 },
  tail: { long: [104, 90], radius: u => 5.6*(1-u)**2.6 + 2.15 - .55*u, points: POINTS, links: 30, tube: [78, 12, [0, 1, .02]], coils: true,
    raised: curve({ y: 9, z: -21, heading: -20, base: 15, rise: 88, bend: 34, turns: 1.35, outer: 11.4 }),
    // The coil is there to be seen, so the tail swings aside sooner than the body turns.
    yaw: hip => hip + 40*DEG*Math.sin(2*hip) },
  // The cat's moods over a much bigger eye: how far the lids are from the middle, and slit to disc.
  eye: ([r, up, low, open, wide, tall]) => {
    const full = smooth(2.3, 3.8, wide)
    return [r, (13 + (up-7.8)*2.8)/1.12, (13 + (low-7.8)*2)/1.12, open, (1.75 + 6.1*full)/1.14, (5.1 + 3.1*full + (tall-3.2)*.4)/1.14]
  },
}
