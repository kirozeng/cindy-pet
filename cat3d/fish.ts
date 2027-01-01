// Fish: no legs and no neck, so a body of its own instead of the cat's skeleton. Same space and units as rig.ts:
// +z is where the fish looks, +y up, the ledge at y 0. A single wave runs through it from the head to the tips of the fins.
import { MAX_VERTS, STRIDE, sceneFs, type Face, type Fx, type Look } from './gl.ts'
import { add, clamp, cross, smooth, unit, type V3 } from './math.ts'
import { contrast } from '../coat.ts'
import { blend, lookOf, rgb } from './look.ts'
import { fishBodies, fishExtras, fishEyes, fishFins, fishPatterns, fishTails, initial, type Profile } from '../profile.ts'

/** The shader in gl.ts with the part of the fish open. */
export const FISH = sceneFs.replace('\n', '\n#define FISH\n')
const BODY = 0, FIN = 2, EYE = 3, SPINE = 9, WHISKER = 10
type Fin = {
  /** Where a ray starts, k running from the front of the root to its back. On the right side of the fish. */
  root(k: number): V3
  /** Direction of the first and of the last ray, in degrees: 0 straight back, 90 up. */
  fan: [number, number]
  /** Length of a ray, s running from −1 to 1. */
  long(s: number): number
  /** How far it leans out to the side, in degrees. Leaning fins come in pairs. */
  lean?: number
  /** How far the rays bend back on their way out, 0 for straight ones. */
  sweep?: number
  /** How far the tips sink, how much the edge ripples and how hard it paddles. */
  droop?: number, ripple?: number, paddle?: number
  /** How thick it is where it grows out of the body, twice as thick as its edge by default. One that lies close to the body stays thin. */
  stout?: number
  /** Lies flat, like the tail of a whale. */
  flat?: boolean
}
/** What a fish is put together from. */
export type Outfit = { extra: typeof fishExtras[number], body: typeof fishBodies[number], eyes: typeof fishEyes[number], tail: typeof fishTails[number], fin: typeof fishFins[number], pattern: typeof fishPatterns[number],
  color: string, /** Markings. */ accent: string, /** Edge of the fins. */ trim: string }

type Body = {
  /** Half the length, height and width. `stem`: height of the root of the tail, `taper`: how late it narrows, `head`: how much fuller the head is. */
  long: number, high: number, wide: number, stem: number, taper: number, head: number
  /** Scale of the whole fish. */
  size: number
  /** Height and distance ahead, as a part of the body, and radius. */
  eye: [y: number, z: number, r: number]
  /** How far the tail swings, and beats per second. */
  swing: number, pace: number
}
const bodies: Record<Outfit['body'], Body> = {
  round: { size: .95, long: 25, high: 25, wide: 23.5, stem: .22, taper: .82, head: 0, eye: [.20,.60,8.6], swing: 6.4, pace: .9 },
  oval: { size: 1.01, long: 30, high: 20, wide: 15, stem: .40, taper: 1.15, head: 0, eye: [.23,.64,7.2], swing: 7, pace: 1.12 },
  tall: { size: .91, long: 23, high: 32, wide: 12, stem: .26, taper: .9, head: 0, eye: [.10,.60,7.4], swing: 5.2, pace: .85 },
  slim: { size: .98, long: 39, high: 12.4, wide: 12, stem: .46, taper: 1.05, head: .30, eye: [.28,.62,8.9], swing: 7.4, pace: .9 },
  whale: { size: 1.144, long: 42, high: 22, wide: 21, stem: .16, taper: .98, head: 0, eye: [.06,.52,7.6], swing: 6, pace: .68 },
}
/** How thick the body is, from the nose at 1 to the root of the tail at −1. */
const girth = ({ stem, taper, head }: Body, z: number) => (z > 0 ? (1 - z**2.35)**(1/2.1) : (stem + (1-stem)*(Math.cos(Math.PI*(-z)**taper)+1)/2)*Math.sqrt(Math.max(0, 1 - z**14)))*(1 + head*Math.exp(-(((z-.42)/.42)**2)))
/** A whale has a full throat. */
const throat = (body: Body, y: number, z: number) => body !== bodies.whale || y > 0 ? y : y*(1 + .13*Math.exp(-(((z-.42)/.36)**2)))
/** A point of the skin, y and z as a part of the body, `deep` below it. */
const skin = (body: Body, y: number, z: number, deep = .92): V3 => {
  const r = girth(body, z), high = y*body.high
  return [body.wide*r*Math.sqrt(Math.max(0, 1 - (y/r)**2))*deep, high, z*body.long]
}
/** Along the back at 1 or the belly at −1, from one z to another. */
const ridge = (body: Body, side: number, from: number, to: number, x = 0) => (k: number): V3 => { const z = from + (to-from)*k; return [x*body.wide, side*body.high*girth(body, z)*(x ? .86 : .93), z*body.long] }

const round = (long: number, less = .22, power = 2.4) => (s: number) => long*(1 - less*Math.abs(s)**power)
/** An edge of so many petals. */
const petals = (n: number, deep: number, sharp = .7) => (s: number) => deep*Math.abs(Math.cos(s*Math.PI/2*n))**sharp
/** `tip`: where its edge begins. One with a long veil is drawn smaller altogether, or it would take up more room than the others. */
const tails: Record<Outfit['tail'], Omit<Fin, 'root'> & { tip: number, scale?: number }> = {
  round: { tip: .78, fan: [36,-36], long: round(20,.20), ripple: .8 },
  fork: { tip: .66, fan: [48,-48], long: s => 13 + 17*Math.abs(s)**1.4, sweep: .25, ripple: .8 },
  // Two of them, like a skirt.
  skirt: { tip: .66, fan: [50,-66], long: s => 34*(1 - .30*Math.abs(s)**3) + petals(3,5)(s), sweep: .42, lean: 34, droop: 9, ripple: 1.8 },
  // Longer towards the bottom, where it hangs like cloth.
  veil: { tip: .66, scale: .87, fan: [84,-94], long: s => (45 + 9*s)*(1 - .20*Math.abs(s)**3) + petals(5,9.5,.85)(s), sweep: .44, droop: 11, ripple: 3.2 },
  // Two broad lobes with a notch between them.
  fluke: { tip: .84, fan: [74,-74], long: s => 14 + 33*Math.abs(s)**2.5, sweep: .44, droop: -5, ripple: .5, flat: true },
}
/** The fins on the back, and the one under the tail that goes with it. */
const backs: Record<Outfit['fin'], (body: Body) => Fin[]> = {
  none: () => [],
  small: b => [{ root: ridge(b,1,.18,-.5), fan: [88,28], long: round(13.5,.24), ripple: .6 }, { root: ridge(b,-1,-.28,-.66), fan: [-78,-22], long: round(11.5,.24), ripple: .6 }],
  sail: b => [{ root: ridge(b,1,.22,-.42), fan: [92,58], long: s => 27 - 9*s - 5*Math.abs(s)**4, sweep: .42, ripple: 1 }, { root: ridge(b,-1,-.1,-.6), fan: [-88,-54], long: s => 19 - 8*s - 4*Math.abs(s)**4, sweep: .42, ripple: 1 }],
  wavy: b => [{ root: ridge(b,1,.34,-.78), fan: [98,34], long: s => 17*(1 - .30*Math.abs(s)**3) + petals(5,3.6)(s), sweep: .30, ripple: 1.5 }, { root: ridge(b,-1,.05,-.8), fan: [-88,-34], long: s => 13*(1 - .30*Math.abs(s)**3) + petals(5,3)(s), sweep: .30, ripple: 1.5 }],
  spiky: b => [{ root: ridge(b,1,.42,-.56), fan: [104,38], long: s => 7.5 + petals(5,9.5,1.5)(s)*(1 - .25*s) }, { root: ridge(b,-1,-.25,-.68), fan: [-80,-28], long: s => 5.5 + petals(3,6.5,1.5)(s) }],
}
function finsOf(outfit: Outfit): Fin[] {
  const b = bodies[outfit.body], half = b.high*b.stem*.72, whale = outfit.body === 'whale'
  return [
    { ...tails[outfit.tail], root: k => [0, half*(1-2*k), -.87*b.long], stout: Math.max(2.6, b.wide*b.stem*.8) },
    ...backs[outfit.fin](b),
    whale ? { root: k => skin(b, -.46-.14*k, .22-.16*k), fan: [-12,-34], long: s => 29*(1 - .30*Math.abs(s-.1)**2), lean: 42, paddle: 1 } : { root: k => skin(b, -.20-.34*k, .20-.05*k), fan: [14,-52], long: round(14.5,.18), lean: 40, paddle: 1.2 },
    ...whale ? [] : [{ root: ridge(b,-1,.24,.02,.28), fan: [-84,-38], long: round(12), lean: 14 } as Fin],
  ]
}

/** Short spines all over, but clear of the eyes, the mouth and the root of the tail. */
function spinesOf(body: Body): { at: V3, out: V3 }[] {
  const list: { at: V3, out: V3 }[] = [], n = 66, [eyeY, eyeZ, r0] = body.eye, eye = skin(body, eyeY, eyeZ)
  for (let i = 0; i < n; i++) {
    const z = 1 - 2*(i+.5)/n, a = i*2.39996, r = girth(body, z), side = Math.sin(a), up = Math.cos(a)
    const at: V3 = [side*body.wide*r, up*body.high*r, z*body.long]
    if (z > .82 || z < -.56 || Math.abs(side) < .16 && up > 0 && z < .3) continue
    if (Math.hypot(Math.abs(at[0])-eye[0], at[1]-eye[1], at[2]-eye[2]) < r0*1.45 || z > .3 && Math.hypot(at[0], at[1]+.27*body.high) < 8.5) continue
    list.push({ at, out: unit([at[0]/body.wide**2, at[1]/body.high**2, at[2]/body.long**2]) })
  }
  return list
}
/** One of a pair at the corners of the mouth, hanging clear of the chin and curling out at the tip. */
function whiskerOf(body: Body) {
  const z = .88, long = 13, from = skin(body, -.52*girth(body, z), z, .97)
  return (u: number): V3 => [from[0] + long*(.30*u + .28*u*u), from[1] - long*(1.25*u - .62*u*u), from[2] + long*(.55*u - .25*u*u)]
}

const WHITE = '#fbf9f4', DARK = '#2a252c', NO = 999
type Marks = { uBand?: number[], uBelly?: number[], uMask?: number[], uBack?: number, uDot?: number[] }
// y and z are parts of the body here too. A dot is z, y, radius and 1 for the dark ones.
const dots = (list: number[][]) => Array.from({ length: 8 }, (_, i) => list[i] ?? [0,0,0,0]).flat()
const marks: Record<Outfit['pattern'], (body: Body) => Marks> = {
  solid: () => ({}),
  belly: b => ({ uBelly: b === bodies.whale ? [-.40*b.high,.05] : [-.38*b.high,.10] }),
  bands: b => ({ uBand: [.25*b.long,.11*b.long,-.24/b.high,1.5, -.33*b.long,.115*b.long,.24/b.high,1.5, -.82*b.long,.06*b.long,0,1.3] }),
  mask: b => ({ uMask: [.40*b.long,.17/b.high] }),
  patches: () => ({ uDot: dots([[.62,.80,.46,0],[-.14,.62,.44,0],[-.66,-.02,.34,0],[.08,-.72,.30,0],[.22,.30,.17,1],[-.44,.42,.19,1],[-.20,-.30,.16,1]]) }),
  spots: () => ({ uDot: dots([[.20,.66,.16,0],[-.06,.18,.18,0],[-.26,.62,.15,0],[-.42,.02,.15,0],[.06,-.46,.16,0],[-.26,-.44,.14,0],[-.66,.16,.11,0],[.52,.74,.13,0]]) }),
  halves: b => ({ uMask: [-.06*b.long,.10/b.high] }),
  back: b => ({ uBack: .30*b.high }),
}
export function lookOfFish(outfit: Outfit, dark: boolean): Look {
  const { color, accent, trim, pattern } = outfit, b = bodies[outfit.body]
  // The outline is the cat's own.
  const { fur, edge } = lookOf({ ...initial, fur: color, pattern: 'solid' }, dark), body = rgb(color)
  // Markings always show: in a shade of their own where both colours are alike.
  const second = contrast(color, accent) < 1.2 ? blend(body, rgb(contrast(color, '#000000') < 3 ? WHITE : DARK), .4) : rgb(accent)
  const fin = blend(blend(body, rgb(WHITE), .10), rgb(trim), contrast(trim, '#000000') < 3 ? 0 : .28), tip = contrast(color, trim) < 1.12 ? blend(body, rgb(WHITE), .45) : rgb(trim)
  const faced = pattern === 'mask' || pattern === 'halves', { uBand = Array(12).fill(0), uBelly = [-NO,0], uMask = [NO,0], uBack = NO, uDot = dots([]) } = marks[pattern](b)
  // Only pale bands have a dark edge.
  if (contrast(accent, DARK) < 5) for (const i of [3, 7, 11]) uBand[i] = 0
  return { fur, edge, coat: { uLazy: outfit.eyes === 'lazy' ? 1 : 0, uBand, uBelly, uMask, uBack, uDot, uHalf: [b.long, b.high], uPleat: outfit.body === 'whale' && uBelly[0] > -NO ? 1 : 0, uMouth: outfit.body === 'whale' ? [-.36*b.high,14,.016] : [-.27*b.high,2.9,.075], uTip: tails[outfit.tail].tip,
    uPal: [body, second, rgb(DARK), fin, tip, rgb(WHITE), rgb('#1c1b21'), rgb(DARK), faced ? second : body, blend(body, rgb(WHITE), .5), contrast(color, DARK) > 9 ? blend(body, rgb('#c9764a'), .72) : contrast(color, DARK) > 3.5 ? body.map(v => v*.68) : blend(body, rgb(WHITE), .45)].flat() } }
}

/** Ready-made ones to start from. */
export const species = {
  goldfish: { extra: 'none', body: 'round', eyes: 'big', tail: 'skirt', fin: 'small', pattern: 'belly', color: '#ee7a35', accent: '#ffe3bd', trim: '#ffd9a6' },
  clownfish: { extra: 'none', body: 'oval', eyes: 'big', tail: 'round', fin: 'small', pattern: 'bands', color: '#ee7a2e', accent: '#fbf9f4', trim: '#2a252c' },
  betta: { extra: 'none', body: 'slim', eyes: 'big', tail: 'veil', fin: 'wavy', pattern: 'mask', color: '#3f74cf', accent: '#2c4a96', trim: '#a884e0' },
  angelfish: { extra: 'none', body: 'tall', eyes: 'big', tail: 'fork', fin: 'sail', pattern: 'bands', color: '#f3ead2', accent: '#3a3542', trim: '#f0c65a' },
  koi: { extra: 'whiskers', body: 'slim', eyes: 'big', tail: 'fork', fin: 'small', pattern: 'patches', color: '#fbf4e8', accent: '#e2512f', trim: '#f6c7a8' },
  puffer: { extra: 'spines', body: 'round', eyes: 'big', tail: 'round', fin: 'small', pattern: 'spots', color: '#f2c84b', accent: '#a9713a', trim: '#e39a3c' },
  whale: { extra: 'spout', body: 'whale', eyes: 'big', tail: 'fluke', fin: 'none', pattern: 'belly', color: '#4d6bfe', accent: '#fbf9f4', trim: '#4d6bfe' },
} satisfies Record<string, Outfit>
/** The fish of a profile. */
export const outfitOf = (pet: Profile): Outfit =>
  ({ extra: pet.fishExtra, body: pet.fishBody, eyes: pet.fishEyes, tail: pet.fishTail, fin: pet.fishFin, pattern: pet.fishPattern, color: pet.fishColor, accent: pet.fishAccent, trim: pet.fishTrim })
/** And back: what a profile keeps of a fish. */
export const wornBy = ({ extra, body, eyes, tail, fin, pattern, color, accent, trim }: Outfit) =>
  ({ fishExtra: extra, fishBody: body, fishEyes: eyes, fishTail: tail, fishFin: fin, fishPattern: pattern, fishColor: color, fishAccent: accent, fishTrim: trim }) satisfies Partial<Profile>

export type Swim = { yaw: number, pitch: number, roll: number, x: number, y: number,
  /** How far the wave has come, in radians. */
  beat: number
  /** All 1 at rest: how far the tail swings, how hard the fins paddle, how round and how long it is. */
  amp?: number, stroke?: number, puff?: number, stretch?: number
  /** 1 with its fins folded, below 0 spread wide. The curve of the body while it turns. */
  fold?: number, bend?: number
  /** How far the tail trails above the body, for one that sinks. */
  trail?: number
  /** Swings the whole fish around a point of the picture, in radians. */
  swung?: [angle: number, x: number, y: number] }
/** What the shader needs to know about the face. */
export const faceOf = (uOpen = 1, x = -.10, y = .04, arc = 1, worry = 0, jaw = 0, smile = 1) => ({ uGaze: [x, y], uOpen, uFace: [arc, worry, jaw, smile] }) as unknown as Face
const scaleOf = ({ body, tail }: Outfit) => bodies[body].size*(tails[tail].scale ?? 1)
/** The same for two that differ only in their colours: they share one body. */
export const shapeOf = ({ body, eyes, tail, fin, extra }: Outfit) => [body, eyes, tail, fin, extra].join()
/** Half the length and half the height of the body, on the page. */
export const sizeOf = (outfit: Outfit) => { const { long, high } = bodies[outfit.body], scale = scaleOf(outfit); return { long: long*scale, high: high*scale } }
export const paceOf = ({ body }: Outfit) => bodies[body].pace
/** A closed surface before it moves, rows from one end to the other and columns around it. */
type Surface<P> = { rows: number, columns: number, mat: number, detail: number, points: P[] }
/** Where a point of the skin is, and where it is on the pattern. */
type Spot = { at: V3, uv: V3 }
/** `fine` is how closely it is modelled, 1 for a large picture. What does not depend on the way it swims is worked out here, once. */
export function createFish(outfit: Outfit, fine = 1) {
  const mesh = new Float32Array(MAX_VERTS*STRIDE), body = bodies[outfit.body], size = scaleOf(outfit), { long, high, wide } = body
  // A whale beats its tail up and down, and carries it high, unless it dives.
  const upright = tails[outfit.tail].flat
  let verts = 0, indices: Uint16Array | null = null

  function surface<P>(rows: number, columns: number, mat: number, point: (u: number, a: number) => P, detail = 0): Surface<P> {
    // Spines are as plain as they can be already.
    if (columns > 6) { rows = Math.max(6, Math.round(rows*fine)); columns = Math.max(6, Math.round(columns*fine)) }
    const points: P[] = []
    for (let i = 0; i <= rows; i++) for (let j = 0; j <= columns; j++) points.push(point(i/rows, j/columns*Math.PI*2))
    return { rows, columns, mat, detail, points }
  }
  const trunk = surface(34, 32, BODY, (u, a): Spot => {
    const z = Math.cos(Math.PI*u), r = girth(body, z), y = Math.cos(a), at: V3 = [Math.sin(a)*wide*r, throat(body, y, z)*high*r, z*long]
    return { at, uv: at }
  })
  const fins = finsOf(outfit).map(fin => ({ fin, skin: surface(14, 52, FIN, (u, a) => {
    const s = Math.sign(Math.cos(a))*Math.abs(Math.cos(a))**.8, k = (s+1)/2, [first, last] = fin.fan
    return { uv: [u, s, 0] as V3, root: fin.root(k), angle: first + (last-first)*k, reach: u*fin.long(s), thick: (1.25 + ((fin.stout ?? (fin.paddle ? 1.25 : 2.6)) - 1.25)*(1 - Math.min(1, u/.3))**2)*Math.sin(a)*Math.sqrt(Math.max(0, 1 - u**5)),
      ripple: (fin.ripple ?? 0)*u*u, phase: s*5.2 + u*1.6, bend: (fin.sweep ?? 0)*u, droop: (fin.droop ?? 0)*u*u*(fin.flat ? Math.abs(s) : 1) }
  }) }))
  const spines = outfit.extra === 'spines' ? spinesOf(body).map(({ at, out }) => {
    const right = unit(cross(Math.abs(out[1]) > .9 ? [0,0,1] : [0,1,0], out)), up = cross(out, right)
    return { out, skin: surface(3, 6, SPINE, (u, a): Spot => { const r = 3*(1-u)**.8; return { at: add(add(at, right, Math.cos(a)*r), up, Math.sin(a)*r), uv: [u, 0, 0] } }) }
  }) : []
  const whisker = outfit.extra === 'whiskers' ? whiskerOf(body) : null
  const whiskers = whisker && surface(10, 7, WHISKER, (u, a): Spot => {
    const [x, y, z] = whisker(u), r = (1.5 - .6*u)*Math.sqrt(Math.max(0, 1 - u**12))
    return { at: [x + Math.cos(a)*r, y + Math.sin(a)*r*.4, z + Math.sin(a)*r*.9], uv: [u, 0, 0] }
  })
  const [eyeY, eyeZ, full] = body.eye, ball = full*(outfit.eyes === 'small' ? .70 : 1), socket = skin(body, eyeY, eyeZ, .94), gaze = body === bodies.whale ? [.88,.08,.46] : [.70,.10,.70]
  const eyes = [1, -1].map(m => {
    const ahead = unit([gaze[0]*m, gaze[1], gaze[2]]), right = unit(cross([0,1,0], ahead)), up = cross(ahead, right)
    return surface(14, 20, EYE, (u, a): Spot => {
      const b = Math.PI*u, x = Math.sin(b)*Math.cos(a), y = Math.sin(b)*Math.sin(a), z = Math.cos(b)
      return { at: add(add(add([socket[0]*m, socket[1], socket[2]], right, x*ball), up, y*ball*1.06), ahead, z*ball*.62), uv: [x, y, z] }
    }, m)
  })

  function build({ yaw, pitch, roll, x: X, y: Y, beat, amp = 1, stroke = 1, puff = 1, stretch = 1, fold = 0, bend = 0, trail = 0, swung: [swing, px, py] = [0, 0, 0] }: Swim) {
    verts = 0
    const list: number[] = [], sw = Math.sin(swing), cw = Math.cos(swing), slim = 1/Math.sqrt(stretch)
    const sy = Math.sin(yaw), cy = Math.cos(yaw), sp = Math.sin(pitch), cp = Math.cos(pitch), sr = Math.sin(roll), cr = Math.cos(roll)
    const thick = puff*slim, tall = (1 + (puff-1)*.85)*slim, sway = .7*Math.sin(beat), lifted = upright ? .80*(1 - .6*clamp(fold, 0, 1))*clamp(1 + pitch*1.7, .1, 1) : 0
    /** The wave, then the way the fish faces. */
    const place = (x: number, y: number, z: number, k: number) => {
      const far = clamp((long*.5 - z)/(long*1.5), 0, 2.2)
      const wave = amp*(body.swing*(far**1.7)*.62*Math.sin(beat - far*2.2) - sway)
      x = x*thick + (upright ? 0 : wave) + bend*far*far*long*.5; y = y*tall + (upright ? wave + lifted*far**2.4*long*.62 : 0) + trail*far*far*long*.5; z *= stretch
      x *= size; y *= size; z *= size
      const a = x*cr - y*sr, b = x*sr + y*cr, c = b*cp + z*sp, d = z*cp - b*sp
      const u = cy*a + sy*d + X - px, v = c + Y - py
      mesh[k] = u*cw - v*sw + px; mesh[k+1] = u*sw + v*cw + py; mesh[k+2] = cy*d - sy*a
    }
    /** Every point where `now` has it, and which way the skin faces there. */
    function put<P extends { uv: V3 }>({ rows, columns, mat, detail, points }: Surface<P>, now: (point: P) => V3) {
      const base = verts, wide = columns+1, count = points.length, first = base*STRIDE
      let mx = 0, my = 0, mz = 0, side = 0, k = first
      for (const point of points) {
        const [x, y, z] = now(point), { uv } = point
        place(x, y, z, k)
        mx += mesh[k]; my += mesh[k+1]; mz += mesh[k+2]
        mesh[k+6] = uv[0]; mesh[k+7] = uv[1]; mesh[k+8] = uv[2]; mesh[k+9] = mat; mesh[k+10] = detail
        k += STRIDE
      }
      mx /= count; my /= count; mz /= count; k = first
      for (let i = 0; i <= rows; i++) {
        const up = first + Math.min(rows, i+1)*wide*STRIDE, down = first + Math.max(0, i-1)*wide*STRIDE, row = first + clamp(i, 1, rows-1)*wide*STRIDE
        for (let n = 0; n <= columns; n++, k += STRIDE) {
          const j = n % columns, a = up + j*STRIDE, b = down + j*STRIDE, c = row + (j+1)%columns*STRIDE, d = row + (j+columns-1)%columns*STRIDE
          const ax = mesh[a]-mesh[b], ay = mesh[a+1]-mesh[b+1], az = mesh[a+2]-mesh[b+2], bx = mesh[c]-mesh[d], by = mesh[c+1]-mesh[d+1], bz = mesh[c+2]-mesh[d+2]
          const x = ay*bz - az*by, y = az*bx - ax*bz, z = ax*by - ay*bx, l = Math.sqrt(x*x + y*y + z*z) || 1
          side += x*(mesh[k]-mx) + y*(mesh[k+1]-my) + z*(mesh[k+2]-mz)
          mesh[k+3] = x/l; mesh[k+4] = y/l; mesh[k+5] = z/l
        }
      }
      verts += count
      if (side < 0) for (let k = first; k < verts*STRIDE; k += STRIDE) { mesh[k+3] *= -1; mesh[k+4] *= -1; mesh[k+5] *= -1 }
      if (!indices) for (let i = 0; i < rows; i++) for (let a = base+i*wide; a < base+(i+1)*wide-1; a++) list.push(a, a+wide, a+1, a+1, a+wide, a+wide+1)
    }
    const still = ({ at }: Spot) => at

    put(trunk, still)
    for (const { fin, skin } of fins) for (const m of fin.lean ? [1, -1] : [1]) {
      const { paddle, flat } = fin, narrow = paddle ? 1 : 1 - .32*Math.max(0, fold), short = paddle ? 1 : 1 - .42*fold
      const lean = ((fin.lean ?? 0) + (paddle ? Math.sin(beat*paddle + (m > 0 ? 0 : 1.1))*13*stroke : 0))*Math.PI/180*m, sl = Math.sin(lean), cl = Math.cos(lean)
      put(skin, p => {
        const angle = p.angle*narrow*Math.PI/180, reach = p.reach*short, sin = Math.sin(angle), rise = Math.abs(sin), [x, y, z] = p.root
        const thick = p.thick + (fin.lean ? m : 1)*p.ripple*Math.sin(p.phase - beat*1.15), up = reach*sin*(1 - p.bend), behind = reach*(Math.cos(angle) + p.bend*rise)
        if (flat) return [y + up, x + thick - p.droop, z - behind]
        // A paired fin leans away from the middle: a tail around the length of the fish, the others about their root.
        if (paddle) return [x*m + thick + behind*sl, y + up - p.droop, z - behind*cl]
        return [x*m + thick + (fin.lean ? Math.abs(reach)*sl*(.35+.65*rise) : 0), y + up*cl - p.droop, z - behind]
      })
    }
    for (const { out, skin } of spines) put(skin, ({ at, uv: [u] }) => add(at, out, 7.4*u*(1 + 2.4*(puff-1)) - .8))
    if (whiskers) for (const m of [1, -1]) { const sway = Math.sin(beat*.8 + m); put(whiskers, ({ at: [x, y, z], uv: [u] }) => [x*m + 1.5*u*u*sway, y, z]) }
    for (const eye of eyes) put(eye, still)
    indices ??= new Uint16Array(list)
    // Where it blows, right behind the last vertex.
    place(0, high*girth(body, .22)*.97, .22*long, verts*STRIDE)
    return { mesh, verts, indices, hole: Array.from(mesh.subarray(verts*STRIDE, verts*STRIDE+3)) }
  }
  return { build }
}
export const BLINK_MS = 4300
/** Shut for a moment every few seconds, 1 is open. */
export const blink = (ms: number) => { const t = ms/1000 % (BLINK_MS/1000); return t > .22 ? 1 : 1 - smooth(0, .08, t) + smooth(.12, .22, t) }

/** Water from the blowhole, `e` ms after it began: two streams that part at the top and fall to the sides, and a few drops between them. */
export function jets(e: number, ms: number, power: number, x: number, y: number, ring: number[], dark: boolean): Fx[] | null {
  const FLIGHT = 640, high = Math.max(8, Math.min(38*power, 126-y)), wide = 27*power**.5
  if (e > ms+FLIGHT) return null
  const water = dark ? [.42,.56,.80] : [.74,.87,1], lines: [number, number, number, number, number][] = []
  const way = (a: number, side: number, up = 1) => [x + side*wide*a*(.35+.65*a), y - 1 + up*high*4*a*(1-a)]
  const lo = clamp((e-ms)/FLIGHT, 0, 1), hi = clamp(e/FLIGHT, 0, .92), n = 11
  if (hi > lo) for (const side of [-1, 1]) for (let i = 0; i < n; i++) {
    const a = lo + (hi-lo)*i/n, b = lo + (hi-lo)*(i+1)/n, [ax, ay] = way(a, side), [bx, by] = way(b, side)
    lines.push([ax, ay, bx, by, 2.3*(1 - .5*b)])
  }
  for (let i = 0; i < 7; i++) {
    const a = (e - 60 - i*(ms-80)/7)/(FLIGHT*1.05)
    if (a > 0 && a < 1) { const [dx, dy] = way(a, [-.45,.5,-1.5,1.45,.05,-1.2,1.2][i], [1.16,1.1,.70,.76,1.24,.94,.9][i]); lines.push([dx, dy, dx, dy, 2*Math.min(1, (1-a)*5)]) }
  }
  const drawn = (grown: number, color: number[]) => lines.map(([ax, ay, bx, by, r]): Fx => ({ uSeg: [ax, ay, bx, by], uR: r+grown, uSoft: 0, uTint: [...color, 1] }))
  return [...drawn(1.1, ring), ...drawn(0, water)]
}
