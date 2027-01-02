// The rabbit on the cat's skeleton: round all over, on big hind feet, with two long ears that have a life of their own.
import { contrast } from '../coat.ts'
import { rabbitEars, type Profile } from '../profile.ts'
import type { Look } from './gl.ts'
import { blend, rgb, rims } from './look.ts'
import { DEG, add, clamp, cross, dot, scale, size, smooth, unit, type V3 } from './math.ts'
import { SKULL, pose, shell, toppled, type Animal, type Drape, type Ear } from './rig.ts'
import { moves } from './rabbitTasks.ts'
import { rabbitFs } from './rabbitShader.ts'

const SIZE = 1.07 // of the head with its ears
const W = 22.3, H = 20.8, D = 19.8
/** All but round: full in the cheeks, with a small muzzle that swells out of them. */
const face = (p: V3): V3 => {
  const e = 2.12, k = (Math.abs(p[0])**e + Math.abs(p[1])**e + Math.abs(p[2])**e)**(-1/e), [x, y, z] = p.map(v => v*k)
  const cheek = 1 + .045*Math.exp(-(((y+.34)/.36)**2)) - .05*smooth(.2, 1, y), side = Math.abs(x)
  // Two plump upper lips with a cleft between them, and a small lower one.
  const lips = Math.max(0, z)*(2.6*Math.exp(-(((side-.2)/.25)**2) - ((y+.40)/.25)**2) + 1.3*Math.exp(-((x/.3)**2) - ((y+.5)/.3)**2))
  return [x*W*cheek, y*H, z*D + lips]
}

type P4 = [number, number, number, number]
/** `hang`: how much its own weight takes it down. */
type Kind = { path: P4[], hang: number, lop?: boolean, bent?: boolean }
const up: Kind = { path: [[8,13,-3,5.4], [9.5,22,-3.6,7], [11.1,31,-3.8,7.9], [12.6,39,-3.6,7.7], [13.6,45.4,-3.2,6.3]], hang: .04 }
const kinds: Record<Profile['rabbitEars'], [left: Kind, right: Kind]> = {
  up: [up, up],
  // One of them gives way in the middle and looks out to the side.
  half: [{ path: [[8,13,-3,5.4], [10,22.4,-3.4,7], [15.6,29.6,-1.6,7.8], [24,28.4,2,7.7], [29,21.6,4.6,6.3]], hang: .1, bent: true }, up],
  // Out of the top of the head and straight down past the cheeks, widest at the end.
  lop: [0, 1].map((): Kind => ({ path: [[10,11.5,-3,5], [17.8,14.6,-3,6.4], [23.8,7.4,-1.8,7.5], [26,-2.8,-.4,8.4], [26,-12.6,1,8.6], [25.4,-20,1.8,7.2]], hang: .5, lop: true })) as [Kind, Kind],
}
/** How much of a turn has arrived by each stretch of an ear. Up to a point it turns from the root, beyond that it bends in the middle. */
const bend = (angle: number, u: number) => { const stiff = clamp(angle, -.45, .45); return stiff*(.75 + .5*u) + (angle-stiff)*(.25 + 1.5*smooth(.1, .55, u)) }

/** Every stretch of an ear is sprung by itself, later and softer towards the tip. So a turn, a landing or a shake runs through it. */
const drape = (pair: [Kind, Kind]) => (): Drape => {
  const ways: V3[][] = [[], []], spins: V3[][] = [[], []], was: (V3 | null)[] = [null, null], speed: V3[] = [[0,0,0],[0,0,0]], laid = [0, 0] // asleep it lies along the back, turned over
  return (side, { at, axes, yaw, out: far, back, asleep, air }, dt) => {
    // One that hangs over already goes only half as far down, or it would curl up.
    const { path, hang, lop, bent } = pair[side], out = bent && far > 0 ? far*.5 : far, m = side ? 1 : -1, big = size(axes[0]), n = path.length-1
    const onHead = (p: ArrayLike<number>) => axes.reduce((sum, axis, k) => add(sum, axis, p[k]), [0,0,0] as V3)
    const beside = smooth(.42, .94, Math.abs(Math.sin(yaw))), open = (62*beside + (side ? 150 : 20)*(laid[side] += ((asleep ? 1 : 0)-laid[side])*(dt > 0 ? 1-Math.exp(-dt/.3) : 1)))*DEG, limp = hang + (air && !lop ? .06 : 0)
    const aim = path.slice(1).map((p, i): V3 => {
      const u = i/(n-1), [x, y, z] = p.map((v, k) => v-path[i][k]), a = bend(out, u)*(lop ? -.35 : 1) + (lop || side ? 0 : laid[0]*(1.45+.9*u)), b = bend(back, u) + laid[side]*(lop ? .25 : side ? 1.25+.5*u : .3)
      const X = x*Math.cos(a) + y*Math.sin(a), Y = y*Math.cos(a) - x*Math.sin(a)
      const way = unit(onHead([m*X, Y*Math.cos(b) + (lop ? z*Math.sin(b) : 0), z*Math.cos(b) - Y*Math.sin(b)]))
      return unit(add(way, [0,-1,0], limp*(.4 + 1.2*u)*(1 - .8*Math.max(0, -way[1]))))
    })
    let energy = 0
    const link = ways[side], spin = spins[side]
    if (dt <= 0 || !link.length || !was[side]) { aim.forEach((way, i) => { link[i] = way; spin[i] = [0,0,0] }); speed[side] = [0,0,0] }
    else {
      // What the head does to its ears: they stay behind when it sets off and go on when it stops.
      const now = scale(add(at, was[side]!, -1), 1/Math.max(dt, 1/240)), jolt = scale(add(now, speed[side], -1), -1)
      speed[side] = now
      const steps = Math.max(1, Math.ceil(dt/.006)), h = dt/steps
      for (let i = 0; i < n; i++) {
        const u = i/(n-1), w = 25 - 11*u, z = .34 + .06*u, push = cross(link[i], scale(jolt, .026*(.2+u)))
        spin[i] = add(spin[i], push, Math.min(1, 7/(size(push) || 1)))
        for (let s = 0; s < steps; s++) {
          const to = aim[i], axis = cross(link[i], to), sin = size(axis), angle = Math.atan2(sin, dot(link[i], to)), pull = scale(axis, angle/(sin || 1))
          // A stretch also follows the one below it.
          const lag = i ? add(spin[i-1], spin[i], -1) : [0,0,0] as V3
          spin[i] = add(add(scale(spin[i], 1 - 2*z*w*h), pull, w*w*h), lag, 9*h)
          link[i] = unit(add(link[i], cross(spin[i], link[i]), h))
          if (s === steps-1) energy = Math.max(energy, size(spin[i])*2.2, angle*16)
        }
      }
    }
    was[side] = at
    let p = add(at, onHead([m*path[0][0], path[0][1], path[0][2]]))
    const points = [[...p, path[0][3]*big] as P4]
    for (let i = 0; i < n; i++) {
      p = add(p, link[i], size(add(path[i+1].slice(0, 3) as V3, path[i].slice(0, 3) as V3, -1))*big)
      // Each keeps to its own side of the head.
      const aside = dot(add(p, at, -1), axes[0])/(big*big)*m, least = path[i+1][3]*.9 + .6
      if (aside < least) p = add(p, axes[0], m*(least-aside))
      points.push([...p, path[i+1][3]*big])
    }
    return { points, energy, open: lop ? onHead([m*.65*(.3+.7*beside), -.75*(.3+.7*beside), 1-.9*beside]) : onHead([m*Math.sin(open), 0, Math.cos(open)]) }
  }
}
const ears = Object.fromEntries(rabbitEars.map((kind): [string, Ear] => [kind, { path: up.path, root: [7.6,13], flat: kind === 'lop' ? .5 : .52, open: [0,62], soft: drape(kinds[kind]),
  hit: (x, y, side, yaw) => Math.hypot(x, y) > 17 && kinds[kind][side < 0 ? 0 : 1].path.some(([a, b, c, r]) => Math.hypot(x-(side*a*Math.cos(yaw)+c*Math.sin(yaw))*SIZE, y-b*SIZE) < r+2.5) }])) as Record<Profile['rabbitEars'], Ear>

/** A ball of wool behind it, with the rump at y and z. */
const tail = (y: number, z: number, lift = .3): V3[] => Array.from({ length: 8 }, (_, i) => [0, y + i*.8*lift, z + 5 - i*.8])
const poses = {
  // A round heap on its haunches, short front legs together between its hind feet.
  sit: pose({ hip: [18.5,-11.5,20], mid: [23.2,-6.5,19], chest: [26.4,0,16.4], neck: [34.8,3.5,13.4], head: [45.5,8],
    shoulder: [6.8,19.5,8.5,5.8], paw: [5.8,2.5,15.5], joint: [8.6,16,-8,13.2], knee: [12.6,11.5,0,9.6], foot: [13,2.9,9], tail: tail(15,-35.5) }),
  stand: pose({ hip: [23.5,-13,18.2], mid: [23.5,-4,18], chest: [27,5,14.6], neck: [37,11,11.6], head: [47.5,16],
    shoulder: [6.6,22,9,5.6], paw: [6,2.6,13], joint: [9,22,-14,11], knee: [12.6,13,-11,8], foot: [11.6,3.1,-10], tail: tail(25,-34) }),
  crouch: pose({ hip: [17.5,-14,18], mid: [19.5,-5,17], chest: [18.5,6,14], neck: [25,12,11.8], head: [34.5,16.5],
    shoulder: [7.4,15,10,5.6], paw: [8.6,2.6,20], joint: [10.4,15,-12,12.2], knee: [15.4,11,-4,9.4], foot: [15,3.1,4], tail: tail(15,-35) }),
  // Nose to the ground, rump up.
  bow: pose({ hip: [25,-16,17.6], mid: [21.5,-6,16], chest: [15.5,7,13], neck: [20,14.5,11.4], head: [27.5,20.5],
    shoulder: [7.6,13,12,5.4], paw: [13,2.4,31], joint: [9.6,22,-16,11.4], knee: [13.6,13,-13,8.4], foot: [13,3.1,-12], tail: tail(25,-36) }),
  peer: pose({ hip: [18,-16,17.8], mid: [18.5,-6,16.6], chest: [15.5,7,13.4], neck: [21,15,11.6], head: [29.5,21.5],
    shoulder: [8,13,12,5.4], paw: [8,2.4,25], joint: [10.4,15,-14,12], knee: [15.4,10.5,-7,9.2], foot: [15,3.1,1], tail: tail(16,-37) }),
  // Up on its hind legs, as tall as it gets, front paws before its chest.
  ask: pose({ hip: [17,-9,19], mid: [28,-6,17.4], chest: [38,-2.5,14.2], neck: [47,0,11.8], head: [57,3.5],
    shoulder: [7.4,33,5,5.4], paw: [5.6,27,19.5], joint: [10,15,-5,12.6], knee: [14.6,11,2,9.4], foot: [14.4,3.1,10], tail: tail(12,-30) }),
  // A loaf: all feet drawn in under it.
  sleep: pose({ hip: [16.5,-12.5,18.4], mid: [18.5,-4,18], chest: [16,6.5,15], neck: [17.5,13,12.4], head: [20.5,19],
    shoulder: [8.5,10,11,5.4], paw: [14.4,2.6,32], joint: [10.6,13.5,-10,12.2], knee: [15,10,-3,9], foot: [14.6,3,2], tail: tail(13,-33) }),
  // Flat on the ground with its chin on it.
  mope: pose({ hip: [15,-15,17.4], mid: [15.5,-5,16], chest: [13,7,13.4], neck: [15,14.5,11.6], head: [20.5,21.5],
    shoulder: [9,10,12,5.4], paw: [17,2.6,31], joint: [11,12.5,-13,11.6], knee: [16,9.5,-6,8.8], foot: [15.6,3,0], tail: tail(11,-36,.1) }),
  // Held round the chest. The long hind legs hang down.
  held: pose({ hip: [5,-5,17.4], mid: [15,-3,16.4], chest: [25.5,0,13.8], neck: [35.5,3,11.8], head: [45.5,7.5],
    shoulder: [7.4,22,6,5.4], paw: [8.6,11,15], joint: [8.8,0,-1,11.2], knee: [11.4,-6.5,7,8], foot: [11,-20.5,8.5], tail: tail(0,-24) }),
  fall: pose({ hip: [19,-13,17.6], mid: [25,-5,16.4], chest: [27,4,13.8], neck: [36.5,9,11.8], head: [46.5,13],
    shoulder: [7.6,21,9,5.4], paw: [12,8,20], joint: [9.6,15,-13,11.4], knee: [13,8,-14,8], foot: [13,1,-16], tail: tail(16,-33) }),
  get catch() { return this.sit }, get grip() { return this.fall },
  belly: toppled({ hip: [-2,0,17.4], mid: [10,-2,17], chest: [21,-1,14.2], neck: [31,2,11.8], head: [41,7],
    shoulder: [8.4,18,7,5.4], paw: [11,15.5,20.5], joint: [9.4,-3,5,11.6], knee: [15.4,-6,14,8.2], foot: [14.4,-15,19], tail: tail(-10,-18).map(([x, y, z], i) => [30+i*1.5, 12-i*.5, z+6]) }),
  get hug() { return this.belly },
} satisfies Animal['poses']

type Marks = { mark?: [blaze: number, muzzle: number, belly: number, collar: number], trim?: V3 }
const marks: Record<Profile['rabbitPattern'], Marks> = {
  plain: {},
  belly: { mark: [0,7.4,.22,0], trim: [.12,.12,0] },
  dutch: { mark: [3.4,8.6,.22,0], trim: [.95,.38,0] },
  tips: { trim: [.13,.13,.36] },
}
/** Dark eyes with a light in them. In dark fur a pale line sets them off. */
function look(profile: Profile, dark: boolean): Look {
  const { rabbitFur, rabbitAccent, rabbitPattern, rabbitEars: ear } = profile, { mark = [0,0,0,0], trim = [0,0,0] } = marks[rabbitPattern]
  const fur = rgb(rabbitFur), second = rgb(rabbitAccent), deep = contrast(rabbitFur, '#241d22') < 4, on = mark[1] ? rabbitAccent : rabbitFur, dim = contrast(on, '#241d22') < 4
  const line = dim ? blend(rgb(on), rgb('#fff3e2'), .62) : blend(rgb(on), rgb('#3a2027'), .74)
  const lining = blend(fur, rgb(deep ? '#e79a9a' : '#f19a9d'), deep ? .5 : .62)
  return {
    fur,
    coat: {
      uPal: [fur, mark[1] ? second : blend(fur, rgb('#fffaf2'), deep ? .34 : .4), lining, second, second, ...['#d83a43', '#d83a43', '#cf4d3c', '#8b67bd', '#e3e6ec', '#6b7280', '#bb98db'].map(rgb), blend(fur, rgb('#e8838c'), .5), second].flat(),
      uEye: rgb('#211a20'), uSet: deep ? rgb('#fff6e6') : rgb('#211a20'), uLine: line,
      uNose: dim ? rgb('#f0a0a0') : rgb('#c9606c'), uBlush: blend(rgb(on), rgb('#f0817f'), .5), uMark: mark, uTrim: trim, uLining: ear === 'lop' ? 0 : 1.6,
    },
    edge: rims(dark),
  }
}

const head = { shell: shell(30, 44, face), mat: SKULL }, grown = new Map<string, Animal>()
/** The rabbit of a profile, made once for each kind of ears. */
export function rabbitOf({ rabbitEars: kind }: Pick<Profile, 'rabbitEars'>): Animal {
  const had = grown.get(kind)
  if (had) return had
  const animal: Animal = {
    look, shader: rabbitFs, jaw: true, poses, moves, ear: ears[kind], round: [W, H, D, 2.12], arch: 0, size: SIZE, paw: .8, foot: [1,1.04,1.12], trots: true, drops: true, paddle: .8, elbow: [.3,0,-.5],
    skull: [head],
    // A ball: as thick as it is long.
    tail: { long: [6,6], apart: true, ball: true, radius: u => 8.4 + .5*Math.sin(Math.PI*u), raised: tail(16,-29,.8), tube: [16,16,[0,1,.3]], inward: .5 },
    // Small dark ovals, taller than wide.
    eye: ([wide, upper, lower, open, x, y]) => [wide*.335, upper*.415, lower*.405, open, x, y],
  }
  grown.set(kind, animal)
  return animal
}
