// The turtle: a round hard shell that head, legs and tail come out of and can be drawn back into.
import { turtlePatterns, type Profile } from '../profile.ts'
import type { Look } from './gl.ts'
import { DEG, add, clamp, cross, dot, mix, scale, smooth, unit, type V3 } from './math.ts'
import { rgb, rims } from './look.ts'
import { turtleFs } from './turtleShader.ts'
import { turtleMoves } from './turtleClips.ts'
import { SKULL, pose, shell, type Animal, type Case, type PoseName } from './rig.ts'

type Head = Profile['turtleHead']; type Back = Profile['turtleBack']; type Tail = Profile['turtleTail']

// ————— The shell. In its own space: x across, y up, z ahead, the middle of its rim at zero —————
const WIDE = 29, LONG = 29.5, TOP = 38, BOTTOM = -9, FLOOR = -2
const SHELL = 2, OUTSIDE = 0, RIM = 1, PLATE = 2, INSIDE = 3, HORN = 13, RIBS = 9
const bump = (a: number, at: number, wide: number) => Math.exp(-(Math.abs((Math.abs(a)-at)/wide)**3))
const THICK = 3.3
/** Row and column of a shell as how far along (0 to 1) and which way round. */
const polar = ([x, y, z]: V3) => [Math.acos(clamp(y, -1, 1))/Math.PI, Math.atan2(x, z)]
/** How high the dome ends, all the way round: an arch for the head, lower ones for the legs and the tail. */
const edge = (a: number) => -1 + 26.5*bump(a, 0, .78) + 4*bump(a, 1.0, .5) + 6*bump(a, Math.PI, .9)
const until = (a: number) => Math.acos(clamp((edge(a)-FLOOR)/(TOP-FLOOR), 0, 1)**(2.25/2))/(Math.PI/2)
// A blunt knob, wide where it grows out of the shell.
const knob = shell(12, 22, ([x, y, z]) => {
  const t = (y+1)/2, round = Math.sqrt(Math.max(1e-6, 1-y*y)), r = Math.min(round*1.7, .82*Math.sqrt(Math.max(0, 1-t**2.2)) + .34*(1-t)**4)/round
  return [x*r, t, z*r]
})
/** Where they sit: which way round, how far down from the top, half their width, their height. */
const knobs: [number, number, number, number][] = [[0,.06,9,11], [Math.PI,.36,8,9.4], [Math.PI,.72,6,6.6],
  ...[-1, 1].flatMap((m): [number, number, number, number][] => [[m*1.3,.5,7.2,7.6], [m*2.25,.62,6,6.2]])]
/** The hard parts of one kind of back. */
function caseOf(back: Back) {
  /** A point of the dome, `t` from its top (0) to its widest place (1), `off` further out. */
  const dome = (a: number, t: number, off = 0): V3 => {
    const E = 2/2.25, s = Math.sin(t*Math.PI/2)**E, c = Math.cos(Math.min(t, .9999)*Math.PI/2)**E
    const rib = back === 'scallop' ? 1 + .07*Math.cos(a*RIBS)*smooth(.1, .7, t) : 1
    return [Math.sin(a)*(WIDE+off)*s*rib, FLOOR + (TOP-FLOOR+off)*c, Math.cos(a)*(LONG+off)*s*rib]
  }
  const outside = shell(18, back === 'scallop' ? 90 : 48, p => { const [s, a] = polar(p); return dome(a, s*until(a)) })
  const inside = shell(8, 32, p => { const [s, a] = polar(p); return dome(a, (1-s)*until(a), -2.2) })
  // A fat roll along the edge.
  const rim = shell(10, back === 'scallop' ? 90 : 60, p => {
    const [s, a] = polar(p), at = (b: number) => dome(b, until(b), -.6), here = at(a), on = unit(add(at(a+.02), at(a-.02), -1))
    const up = unit(add(dome(a, until(a)-.04), here, -1)), out = unit(cross(on, up)), c = Math.cos(s*Math.PI*2), q = Math.sin(s*Math.PI*2)
    return add(add(here, out, -c*THICK), up, q*THICK*1.06)
  })
  const studs = back !== 'studded' ? [] : knobs.map(([a, t, wide, high]) => {
    const at = dome(a, t, -2.4), up = unit(cross(add(dome(a, t+.02), dome(a, t-.02), -1), add(dome(a+.02, t), dome(a-.02, t), -1))), side = unit(cross(up, [Math.cos(a), 0, -Math.sin(a)]))
    return { at, x: scale(cross(up, side), wide), y: scale(up, high+1.4), z: scale(side, wide) }
  })
  return { outside, inside, rim, studs }
}
const cases = new Map<Back, ReturnType<typeof caseOf>>()
// The plate it lies on: up to the rim at the sides, open in front and behind, thick and round all along its edge.
const LIP = 4.2, bowl = (a: number, r: number, under: boolean): V3 => {
  const side = bump(a, Math.PI/2, .66), high = BOTTOM + 8.8 + 3.4*side*r**3
  const y = under ? high - LIP - (high-LIP-BOTTOM)*Math.cos(Math.asin(Math.min(1, r)))**.9 : high - 2*(1-r**3) - LIP*Math.max(0, (r-.86)/.14)**2
  return [Math.sin(a)*(WIDE-2.4)*r, y, Math.cos(a)*(LONG-3.4)*r]
}
const plate = shell(14, 36, p => { const [s, a] = polar(p); return s < .3 ? bowl(a, .7 + .3*Math.sin(s/.3*Math.PI/2), false) : bowl(a, Math.sin((1-s)/.7*Math.PI/2)**.72, true) })
// Its body fills the shell down to that plate. Without it one would look into an empty bowl between the legs.
const flesh = shell(8, 24, ([x, y, z]) => [x*(WIDE-4.6), -4.4 + y*(y > 0 ? 6.5 : 3), z*(LONG-7.5)])
/** Where the spine runs through it. */
const SPINE = 5, HALF = 13, CROWN = 9
/** How high something on the head may reach on its way in, at this place under the shell. In front of the edge it may stand
 *  up again, once the head is `free`. */
function ceiling(x: number, z: number, free: number) {
  const a = Math.atan2(x, z), far = Math.hypot(x/WIDE, z/LONG), ends = Math.sin(until(a)*Math.PI/2)**(2/2.25)
  const under = FLOOR + (TOP-FLOOR-4)*Math.max(0, 1-Math.min(1, far)**2.25)**(1/2.25)
  return under + (edge(a)-THICK-.6-under)*smooth(ends-.3, ends-.1, far) + 60*free*smooth(ends+.12, ends+.45, far)
}
/** Hips, chest and the middle of the back are three points of one hard thing. Whatever moves them only turns it. */
function frameOf({ hip, mid, chest }: { hip: V3, mid: V3, chest: V3 }) {
  const ahead = unit(add(chest, hip, -1)), middle = mix(hip, chest, .5), lean = add(mid, middle, -1)
  const side = unit(cross(lean, ahead)), up = cross(ahead, side)
  return { ahead, side, up, at: add(middle, up, -SPINE) }
}
const encaseIn = (back: Back): Case => ({ hip, mid, chest, stamp, mesh, verts, stride }) => {
  const { outside, inside, rim, studs } = cases.get(back) ?? cases.set(back, caseOf(back)).get(back)!
  const { ahead, side, up, at } = frameOf({ hip, mid, chest })
  stamp(flesh, at, side, up, ahead, 0)
  // How far out the middle of the head is: 0 behind the edge, 1 clear of it.
  let sum = 0, n = 0
  for (let o = 0; o < verts*stride; o += stride) if (mesh[o+9] === SKULL) { sum += (mesh[o]-at[0])*ahead[0]+(mesh[o+1]-at[1])*ahead[1]+(mesh[o+2]-at[2])*ahead[2]; n++ }
  const free = smooth(27, 38, sum/n)
  // What is under it lies in its shade.
  for (let o = 0, end = verts*stride + flesh.data.length/6*stride; o < end; o += stride) {
    const mat = mesh[o+9]
    if (mat > 4 && mat !== HORN) continue
    const x = mesh[o]-at[0], y = mesh[o+1]-at[1], z = mesh[o+2]-at[2]
    const a = x*side[0]+y*side[1]+z*side[2], b = x*up[0]+y*up[1]+z*up[2], c = x*ahead[0]+y*ahead[1]+z*ahead[2]
    mesh[o+10] = b/TOP < -.42 ? 0 : smooth(1.0, .66, Math.hypot(a/WIDE, b/TOP, c/LONG))*smooth(-.42, -.1, b/TOP)
    // Horns and fins lie down under the edge instead of going through it, and the crown of the head squeezes by.
    if (mat !== HORN && mat !== SKULL || c < -4) continue
    const over = (b - ceiling(a, c, free))*(mat === HORN ? 1 : (1-free)*smooth(12, 18, b))
    if (over > 0) for (const k of [0, 1, 2]) mesh[o+k] -= up[k]*over
  }
  stamp(outside, at, side, up, ahead, SHELL, OUTSIDE); stamp(inside, at, side, up, ahead, SHELL, INSIDE)
  stamp(rim, at, side, up, ahead, SHELL, RIM); stamp(plate, at, side, up, ahead, SHELL, PLATE)
  const turned = ([x, y, z]: V3) => add(add(scale(side, x), up, y), ahead, z)
  for (const { at: p, x, y, z } of studs) stamp(knob, add(at, turned(p)), turned(x), turned(y), turned(z), HORN)
}
/** The shoulders are inside the shell, so a collar goes right behind the head and in with it. What hangs on it is under the
 *  chin, in front of it where the chin is on the ground, and out on the doorstep while nobody is to be seen, to one side
 *  there: a scarf in front of the mouth looks like a tongue. */
const ASIDE = 12
const collared: NonNullable<Animal['collared']> = ({ neck, head, front, floor, ...body }) => {
  const along = unit(add(head, neck, -1)), { ahead, side, up, at } = frameOf(body)
  const down = clamp(head[1]-floor-6.5, 4, 20), out = (1 - (down/(HEAD[1]+4))**2.15)**(1/2.15)*(HEAD[2]+3.5)
  const flat = unit([front[0], 0, front[2]]), ring = add(head, along, -15.5), under = add(ring, unit(add(scale(along, along[1]), [0, 1, 0], -1)), 12)
  const chin = mix(add(add(head, flat, out), [0, -down, 0]), under, .45*smooth(13, 20, down)), from = add(chin, at, -1)
  const c = dot(from, ahead), short = Math.max(0, LONG+5-c), a = dot(from, side), b = dot(from, up), sill = smooth(0, 6, short)
  return { at: ring, along, knot: add(add(add(chin, ahead, short), side, (ASIDE-a)*sill), up, Math.max(0, -1-b)*sill) }
}

// ————— Head —————
const HEAD: V3 = [19, 17, 18]
// Full in the cheeks, a little flat on top, the snout only hinted at. A horned one has a brow over each eye and a blunt beak.
const skullOf = (head: Head) => shell(22, 34, p => {
  const e = 2.15, [x, y, z] = scale(p, (Math.abs(p[0])**e + Math.abs(p[1])**e + Math.abs(p[2])**e)**(-1/e)), front = Math.max(0, z)
  const cheek = 1 + .05*Math.exp(-(((y+.3)/.4)**2)), snout = 1.5*front*Math.exp(-((x/.6)**2) - (((y+.28)/.36)**2))
  const beak = head === 'horned' ? 6*front**2*Math.exp(-((x/.36)**2) - (((y+.2)/.24)**2)) : 0
  const brow = head === 'horned' ? 1.9*front*Math.exp(-(((Math.abs(x)-.5)/.26)**2) - (((y-.56)/.17)**2)) : 0
  return [x*HEAD[0]*cheek*(1 - .07*smooth(.1, 1, y)), y*HEAD[1] + brow*.5, z*HEAD[2] + snout + beak + brow]
})
/** The point of the head right below or above this one, `off` times as far out. */
const onHead = (x: number, z: number, off = 1): V3 => [x, HEAD[1]*off*Math.max(.05, 1 - Math.abs(x/HEAD[0]/off)**2.15 - Math.abs(z/HEAD[2]/off)**2.15)**(1/2.15), z]
// A wave about to break, its tip curling over ahead. In head space: its root spreads out and runs into the head without an edge.
const crest = (t: number, a: number): V3 => {
  const r = (1-t)**.72*(1+.35*t) + .12*Math.sqrt(Math.max(0, 1-(2*t-1)**2)), wide = 7.6
  return [Math.sin(a)*r*wide*.8, 13.2 + 16.3*t, 2 - 3*t + wide*(Math.cos(a)*r - .8*Math.sin(t*1.9) + 1.15*t**2.6)]
}
const WAIST = .42, ROOT = .9, fin = shell(26, 24, p => {
  const [s, a] = polar(p), free = .58
  if (s < free) return crest(1 - (1-WAIST)*(1-Math.cos(s/free*Math.PI/2))**.8, a)
  const top = crest(WAIST, a), steep = scale(add(crest(WAIST-.02, a), crest(WAIST+.02, a), -1), 7), [x, z] = [Math.sin(a)*11.4, -1.4 + Math.cos(a)*13]
  const foot = onHead(x, z, .995), run = scale(add(foot, onHead(x*.86, (z+1.4)*.86-1.4, .995), -1), 5), u = Math.min(1, (s-free)/(ROOT-free)), v = u*u, w = v*u
  const at = add(add(add(scale(top, 2*w-3*v+1), steep, w-2*v+u), foot, 3*v-2*w), run, w-v)
  return s > ROOT ? mix(at, [0, 10, 0], (s-ROOT)/(1-ROOT)) : at
})
function crownOf(head: Head): NonNullable<Animal['crown']> {
  if (head !== 'horned') return []
  return [-1, 1].map(m => ({ shell: knob, at: [m*10.4,11.4,.5] as V3, tip: [m*18.4,20.6,-3] as V3, r: 6.2, mat: HORN }))
}

// ————— Poses —————
type Stand = { /** height of the rim's middle, and how far ahead */ y: number, z?: number, /** nose up, degrees */ pitch?: number, /** up and ahead */ head: [number, number],
  /** up, ahead, thickness */ neck?: V3, throat?: number, paw?: V3, foot?: V3, tail?: V3[] }
/** From where it leaves the body: a stub that hangs, a club held level, a wave that rises and curls its tip over. */
const course: Record<Tail, (i: number) => [up: number, back: number]> = { stub: i => [-i*.5, i*1.9], club: i => [-1.4*Math.sin(i/7*Math.PI), i*3.5], splash: i => [14*(i/7)**1.7, 13.5*Math.sin(i/7*2.3)] }
const posesFor = (kind: Tail): Record<PoseName, Float64Array> => {
  /** Eight points of it, from its root on. */
  const tailed = (point: (i: number) => [up: number, ahead: number]) => Array.from({ length: 8 }, (_, i): V3 => [i*.1, ...point(i)])
  function stand({ y, z = -12, pitch = 0, head, neck, throat = 9.4, paw = [17.5,2.6,7], foot = [17,2.6,-27], tail }: Stand) {
    const s = Math.sin(pitch*DEG), c = Math.cos(pitch*DEG), at = (up: number, ahead: number): [number, number] => [y + up*c + ahead*s, z + ahead*c - up*s]
    const shoulder = at(1.5, 14), joint = at(1, -14), [rootY, rootZ] = at(-1, -25)
    return pose({ hip: [...at(SPINE, -HALF), 8.5], mid: [...at(SPINE+CROWN, 0), 8.5], chest: [...at(SPINE, HALF), throat],
      neck: neck ?? [...mix([...at(SPINE, HALF), 0], [head[0], head[1], 0], .55).slice(0, 2) as [number, number], 8.2], head,
      shoulder: [14, ...shoulder, 7.6], paw, joint: [14, ...joint, 7.6], knee: [(14+foot[0])/2+1, (joint[0]+foot[1])/2, (joint[1]+foot[2])/2, 7], foot,
      tail: tail ?? tailed(i => { const [up, back] = course[kind](i); return [rootY + up, rootZ - back] }) })
  }
  /** In the air it hangs. */
  const limp = (y: number, z: number) => tailed(i => [y - i*(kind === 'stub' ? 1.3 : 2.1), z - i*(kind === 'stub' ? 1.4 : 1.9)])
  const sit = stand({ y: 15, head: [34, 34.5] })
  /** Head, legs and tail all in, the shell on the ground. The tail is level and low, so that it slips in and out below the edge. */
  const tucked = stand({ y: 9.6, head: [17.8, -1.5], neck: [15, -11, 7], throat: 8, paw: [20.5, 4.6, 4], foot: [17, 5, -28], tail: tailed(i => [6.5 - i*.1, -19 - i*(kind === 'stub' ? 1.9 : 2.6)]) })
  return {
    sit,
    // The neck as long as it gets.
    stand: stand({ y: 18.5, pitch: 9, head: [47, 36], neck: [33, 23, 7.6] }),
    crouch: stand({ y: 12.5, head: [23, 34] }),
    bow: stand({ y: 14, pitch: -9, head: [20, 40], paw: [18, 2.4, 24] }),
    peer: stand({ y: 12.5, pitch: -4, head: [19, 41] }),
    ask: stand({ y: 17, pitch: 5, head: [31, 40] }),
    mope: stand({ y: 9.6, head: [16.6, 18.5], neck: [14, 3, 8], throat: 9, paw: [21, 4, 6], foot: [17, 3, -27] }),
    sleep: tucked, catch: tucked,
    held: stand({ y: 24, pitch: 16, head: [43, 32], paw: [20, 9, 14], foot: [19, 0, -24], tail: limp(13.5, -34) }),
    fall: stand({ y: 22, head: [35, 35], paw: [23, 12, 16], foot: [22, 11, -30], tail: limp(19, -36) }),
    // It never lies on its back and never climbs.
    belly: tucked, hug: tucked, grip: sit,
  }
}

function look(c: Profile, dark: boolean): Look {
  return {
    fur: rgb(c.turtleMark),
    coat: {
      uPal: [c.turtleSkin, c.turtleBelly, c.turtleShell, c.turtleMark, c.turtleRim, '#d83a43', '#d83a43', '#cf4d3c', '#8b67bd', '#e3e6ec', '#6b7280', '#bb98db', '#6a2c36', '#ef97a0'].map(rgb).flat(),
      uPattern: turtlePatterns.indexOf(c.turtlePattern), uEye: rgb('#26222b'), uHorn: rgb(c.turtleHorn), uStern: c.turtleHead === 'horned' ? 1 : 0,
    },
    edge: rims(dark),
  }
}

// None is long enough to need the rings of a cat's.
const SHORT: Animal['tail']['tube'] = [30, 14, [0, .3, 1]]
const tails: Record<Tail, Animal['tail']> = {
  stub: { tube: SHORT, long: [13, 12], radius: u => 4 - 2.6*u },
  club: { tube: [40, 22, [0, .3, 1]], long: [25, 23], radius: u => 3.5 + 4.1*smooth(.46, .8, u) - 1.5*smooth(.84, 1, u) },
  splash: { tube: SHORT, long: [24, 22], radius: u => 3.4 + 2.4*Math.sin(Math.PI*u**.8)**1.4 - 2.6*u },
}
const made = new Map<string, Animal>()
/** The turtle with these parts. Its colours come with every look. */
export function turtleOf({ turtleHead: head, turtleBack: back, turtleTail: tail }: Profile): Animal {
  const key = [head, back, tail].join(), known = made.get(key)
  if (known) return known
  const next: Animal = {
    look, shader: turtleFs, poses: posesFor(tail), moves: turtleMoves, jaw: true, arch: 0, paw: 1.06, shank: 6, elbow: [.3, .1, 0], encase: encaseIn(back), collared, even: true, hoofs: true,
    rest: [-46, -16], nap: [-32, -25], paddle: .55, skull: [{ shell: skullOf(head), mat: SKULL }, ...head === 'finned' ? [{ shell: fin, mat: HORN }] : []], crown: crownOf(head), round: [...HEAD, 2.15],
    ridge: tail === 'club' ? { shell: knob, mat: HORN, count: 1, from: 1.84, to: 1.84, high: () => 6.6, wide: () => 4.6 } : undefined,
    ear: { hit: (x, y) => y > 5 && Math.hypot(x, y) < 16 },
    tail: tails[tail],
    eye: ([wide, upper, lower, open, x, y]) => [wide*.51, upper*.60, lower*.60, open, x, y],
  }
  made.set(key, next)
  return next
}
