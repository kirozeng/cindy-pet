// The sheep on the cat's skeleton: a cloud on four short legs with a small smooth face. At rest it stands, where the cat and
// the dog sit, and asleep it is down on folded legs, all wool.
import { contrast } from '../coat.ts'
import type { Profile } from '../profile.ts'
import { fleece, heap, type Ball } from './fleece.ts'
import type { Look } from './gl.ts'
import { blend, rgb, rims } from './look.ts'
import { DEG, add, cross, dot, scale, smooth, unit, type V3 } from './math.ts'
import { SKULL, TONGUE as CAP, pose, shell, toppled, type Animal, type Ear, type Sketch } from './rig.ts'
import { moves } from './sheepTasks.ts'
import { sheepFs } from './sheepShader.ts'

const HORN = 14
type Outfit = Pick<Profile, 'sheepHorns' | 'sheepWool' | 'sheepFace'>

const SIZE = 1.18 // of the head, which with its wool is as large on its body as the cat's and the dog's
const W = 17.6, H = 16.8, D = 15.4
/** How far out and how high the eyes are, how high the nose, how far out the cheeks. */
const MARK = [8.9,-.9,-7.4,12.2]
const both = (x: number, y: number, z: number, r: number): Ball[] => [[x,y,z,r], [-x,y,z,r]]
/** All but round, a touch wider than high, where the muzzle swells out of it. */
const face = (p: V3): V3 => {
  const e = 2.1, k = (Math.abs(p[0])**e + Math.abs(p[1])**e + Math.abs(p[2])**e)**(-1/e), [x, y, z] = p.map(v => v*k)
  const swell = Math.max(0, z)*Math.exp(-((x/.5)**2) - ((y+.46)/.38)**2)
  return [x*W*(1 - .06*smooth(-.1, -.95, y)), y*H, z*D + 5.4*swell]
}
/** A cap of wool: three curls over the forehead, a tuft on top, and down the back of the head into the body. */
const cap = shell(36, 48, heap([0,12.3,0], [[0,15.6,-2,9.1], ...both(12.2,12.4,-3,8.5), ...both(17.4,5,-6,6.8), [0,15,7.4,7], ...both(9.6,12.8,6.4,6.4), [0,8,-12,11.8], ...both(10,-3,-11,8.8), [0,-6.4,-12,10.8]]))

/** And on around the face: down either cheek in big soft swellings that grow smaller towards the chin. The ears come out between it and the cap. */
const ruff = shell(24, 40, heap([0,-3,-7], [[0,-2,-9,13.6], ...both(16.4,-4.8,-4,6.9), ...both(11.8,-11.8,-3.6,6.2), [0,-14,-4.8,5.4]]))

/** A horn from its root, thinner all the way along `path`, rounded off over the last `blunt` of it. Its rings turn along with it and never twist. */
function horn(path: (t: number) => V3, thick: (t: number) => number, side: number, blunt: number, rows = 30) {
  const columns = 12, data: number[] = []
  let x: V3 = [0, 0, 1]
  for (let i = 0; i <= rows; i++) {
    const t = i/rows, at = path(t), z = unit(add(path(Math.min(1, t+.01)), path(Math.max(0, t-.01)), -1))
    x = unit(add(x, z, -dot(x, z)))
    const y = cross(z, x), past = Math.max(0, (t-1+blunt)/blunt), r = thick(t)*Math.sqrt(Math.max(0, 1-past*past)) + .01
    for (let j = 0; j <= columns; j++) {
      const a = j/columns*Math.PI*2, out = add(scale(x, Math.cos(a)), y, Math.sin(a)), p = add(at, out, r), n = add(scale(out, 1-past*.85), z, past)
      data.push(p[0]*side, p[1], p[2], n[0]*side, n[1], n[2])
    }
  }
  return { mat: HORN, shell: { data: Float32Array.from(data), rows: rows+1, columns: columns+1 } }
}
/** Almost a turn and a half beside the head, above the ear: out of the wool, over the top, down on the outside, and forward in again, closed in the middle.
 *  It opens halfway to the front, so that the curl shows from there as well as from the side. */
const coil = (t: number): V3 => {
  const a = (184-500*t)*DEG, r = 8.5-7.9*t, out = Math.cos(a)*r, ahead = 3.4*t
  return [19 + out*.8 + ahead*.45, 16 + Math.sin(a)*r, -.5 - out*.6 + ahead*.7]
}
const horns: Record<Outfit['sheepHorns'], Animal['skull']> = {
  none: [],
  buds: [1, -1].map(side => horn(t => [10.4+4.3*t+1.9*t*t, 17+14*t-1.2*t*t, 1-3.8*t*t], t => 4.5-2.2*t, side, .15)),
  // And a low dome in the middle, so that nothing shows through the curl.
  curled: [1, -1].flatMap(side => [horn(coil, t => 4.1-.95*t, side, .1), horn(t => [18.6+1.6*t, 16, -1+2.3*t], () => 4.6, side, 1, 8)]),
}

// Two small petals level with the eyes: narrow where they leave the wool, round in the middle, the ends hanging a little. A hop flings them up.
const down: Ear['path'] = [[17.2,.4,.6,1.7], [21.2,0,1.2,3.1], [25,-1.6,1.8,3.1], [28.2,-3.8,2.2,1.3]]
const flung: Ear['path'] = [[17.2,.4,.6,1.7], [21.1,.8,1.2,3.1], [24.9,.8,1.8,3], [28.4,.8,2.2,1.3]]
const ear: Ear = { path: flung, folded: down, both: true, root: [17.2,.4], flat: .62, open: [8,70], swing: .5,
  hit: (x, y, side, yaw) => Math.hypot(x, y) > 15 && down.some(([a, b, c, r]) => Math.hypot(x-(side*a*Math.cos(yaw)+c*Math.sin(yaw))*SIZE, y-b*SIZE) < r*SIZE+2.5) }

/** A short drop of wool that hangs behind it, with the rump at y and z. */
const tail = (y: number, z: number): V3[] => Array.from({ length: 8 }, (_, i) => [1*i/7, y-.05*i*i, z-6.5-i*1.1])
/** On its back, all but the legs. */
const over = { hip: [0,0,13.6], mid: [10,-2,14.4], chest: [20,-1,13.6], neck: [30,3,11.4], head: [39,9], tail: tail(-6,-8).map(([x, y, z], i): V3 => [20+i*1.6, 9-i*.8, z+6]) } satisfies Partial<Sketch>
const poses = {
  // Four short straight legs under a cloud.
  sit: pose({ hip: [27.5,-11.5,16], mid: [27.5,-3.5,16], chest: [27.5,5,14.4], neck: [37.5,11,11.6], head: [50.5,19.5],
    shoulder: [6.4,20,7.5,4.6], paw: [7.6,2.6,9.5], joint: [6.8,20,-14,4.8], knee: [8,11,-14.5,4.4], foot: [8,2.6,-14], tail: tail(35,-32) }),
  stand: pose({ hip: [29.5,-13,14.8], mid: [29.5,-4.5,13.8], chest: [31.5,5,13], neck: [43.5,10,11], head: [57.5,16.5],
    shoulder: [6.4,23,7,4.6], paw: [7.6,2.6,9], joint: [6.8,22,-14,4.8], knee: [8,12,-14.5,4.4], foot: [8,2.6,-15], tail: tail(37,-32) }),
  crouch: pose({ hip: [23,-13,14], mid: [22,-4,14.4], chest: [21,5.5,13.8], neck: [30,12,11.2], head: [39.5,20],
    shoulder: [6.4,15,8,4.8], paw: [9,2.6,11.5], joint: [8,15,-11,5], knee: [13.4,9.5,-7.5,4.8], foot: [14.5,2.6,-8.5], tail: tail(28,-31) }),
  // Rocked back with the head down, about to push.
  bow: pose({ hip: [24,-19,14], mid: [24.5,-10,14.6], chest: [23,0,14], neck: [27,11.5,11.2], head: [30.8,23.6],
    shoulder: [6.4,18,2,4.8], paw: [8.2,2.6,12], joint: [6.8,16.5,-18,5], knee: [8.6,9.5,-15.5,4.6], foot: [8.4,2.6,-15], tail: tail(25,-35) }),
  // And into it: forward over its front legs, crown first.
  peer: pose({ hip: [28.5,-7,14.2], mid: [28.5,2.5,15], chest: [26,13,14], neck: [26.5,23.5,11.2], head: [27.5,36],
    shoulder: [6.4,21,14,4.8], paw: [8.2,2.6,12], joint: [6.8,22,-8,4.8], knee: [8,11.5,-13,4.4], foot: [8.4,2.6,-16], tail: tail(33,-21) }),
  ask: pose({ hip: [25,-14,13.4], mid: [26.5,-4.5,14], chest: [28.5,5.5,13.2], neck: [39.5,12.5,11.2], head: [51,21],
    shoulder: [6.4,20,7.5,4.6], paw: [7.6,2.6,10.5], joint: [6.8,19,-14,4.8], knee: [8.4,11,-13.5,4.4], foot: [8,2.6,-15], tail: tail(29,-27) }),
  // Down on folded legs with its chin on the ground.
  sleep: pose({ hip: [14.5,-13,14], mid: [16,-4,14.8], chest: [15.5,5.5,14], neck: [19,13,11.6], head: [22,21],
    shoulder: [9,10,8,4.8], paw: [9.5,2.4,18], joint: [10,10,-9,5], knee: [16,5,-2,4.6], foot: [18,2.6,4], tail: tail(18,-26) }),
  mope: pose({ hip: [14.5,-14,14], mid: [16,-5,14.6], chest: [15,4.5,13.8], neck: [18,14,11.4], head: [23.5,24.5],
    shoulder: [9,10,8,4.8], paw: [10,2.4,18], joint: [10,10,-10,5], knee: [16,5,-2,4.6], foot: [18,2.6,4], tail: tail(18,-27) }),
  held: pose({ hip: [13,-12,13.2], mid: [19,-4,13.8], chest: [25,4,13.2], neck: [36,8.5,11], head: [49,14.5],
    shoulder: [6.4,16,6,4.6], paw: [8.4,-1,9], joint: [6.8,6,-12,4.8], knee: [8.6,-3,-10.5,4.4], foot: [8.4,-11,-9.5], tail: tail(16,-25) }),
  fall: pose({ hip: [24,-14,13.2], mid: [26.5,-4.5,13.8], chest: [28.5,5.5,13.2], neck: [38.5,11,11], head: [51.5,17.5],
    shoulder: [6.4,20,8,4.6], paw: [12,4,15], joint: [6.8,18,-14,4.8], knee: [10.5,10,-18,4.4], foot: [12,3,-22], tail: tail(29,-27) }),
  get catch() { return this.sit }, get grip() { return this.fall },
  belly: toppled({ ...over, shoulder: [8,10.5,8,4.8], paw: [16.5,8,20], joint: [8,0,6,5], knee: [12.5,-5,13,4.6], foot: [16.5,-10,18] }),
  // On its way over or up again: the legs stay drawn in until the head is out of their way.
  hug: toppled({ ...over, shoulder: [6.5,9,8,4.8], paw: [7.5,8.5,19], joint: [7,0,6,5], knee: [9,-5,13,4.6], foot: [11,-19,17] }),
} satisfies Animal['poses']

/** Of the three colours a horn comes in, the one that stands off best from wool and face. */
const keratin = (wool: string, face: string) => ['#f4e3bf', '#b98549', '#7a5238'].map(horn => [Math.min(contrast(horn, wool), 1.6*contrast(horn, face)), horn] as const).sort((a, b) => b[0]-a[0])[0][1]
/** The eyes are white with a dark pupil on every face. On a pale one a thin darker line sets them off. */
function look(profile: Profile, dark: boolean): Look {
  const { sheepWool, sheepFace } = profile, wool = rgb(sheepWool), skin = rgb(sheepFace), deep = contrast(sheepFace, '#241d22') < 4
  const line = deep ? blend(skin, rgb('#fff3e2'), .62) : blend(skin, rgb('#2a1a1e'), .78), hoof = deep ? blend(skin, rgb('#17131a'), .5) : blend(skin, rgb('#4a2f2c'), .62)
  return {
    fur: wool,
    coat: {
      uPal: [wool, skin, blend(skin, rgb('#f08f8f'), deep ? .42 : .5), skin, hoof, ...['#d83a43', '#d83a43', '#cf4d3c', '#8b67bd', '#e3e6ec', '#6b7280', '#bb98db'].map(rgb), hoof, wool, rgb(keratin(sheepWool, sheepFace))].flat(),
      uEye: rgb(deep ? '#fff6e6' : '#fffdf8'), uPupil: rgb('#211a20'), uSet: deep ? rgb('#fff6e6') : blend(skin, rgb('#5a3530'), .55), uWide: 1.1, uMark: MARK, uLine: line, uBlush: blend(skin, rgb('#f0817f'), deep ? .38 : .5),
    },
    edge: rims(dark),
  }
}

const grown = new Map<string, Animal>()
/** The sheep of a profile, made once for each kind of horns. */
export function sheepOf({ sheepHorns: kind }: Pick<Outfit, 'sheepHorns'>): Animal {
  const had = grown.get(kind)
  if (had) return had
  const animal: Animal = {
    look, shader: sheepFs, jaw: true, poses, moves, ear, size: SIZE, round: [W, H, D, 2.1], arch: 0, paw: .82, hoofs: true, trots: true, elbow: [.05,0,-.35],
    fleece: { grow: fleece, rings: 44, sides: 40 },
    skull: [{ shell: shell(30, 44, face), mat: SKULL }, { shell: cap, mat: CAP }, { shell: ruff, mat: CAP }, ...horns[kind]],
    tail: { long: [13,13], apart: true, radius: u => 5 + 1.6*Math.sin(Math.PI*Math.min(1, u*1.05)) - 1.4*u**4, raised: tail(30,-27).map(([x, y, z], i) => [x, y+i*1.2, z]), tube: [16,14,[0,.3,1]], inward: .6 },
    eye: ([wide, upper, lower, open, x]) => [wide*.45, upper*.49, lower*.49, open, 1.3+x*.38, 1.25+x*.32],
  }
  grown.set(kind, animal)
  return animal
}
