// Owns the canvas, the clock and every spring. mascot.ts and winterCatCarry.ts
// keep deciding what the cat does. This file only decides how the body gets there.
import { ginger, charcoal, contrast, ink } from '../coat.ts'
import { initial, patterns, collars, type Profile } from '../profile.ts'
import type { Reaction } from '../reactions.ts'
import { greetings, moods, pulses, reaction, type Beat, type Clip, type Expression, type Greeting } from './clips.ts'
import { createRenderer, type Fx, type Look, type Renderer } from './gl.ts'
import { C, FP, FS, H, HEAD, HJ, HK, HP, M, N, SIZE, TAIL, TL, createRig, poses, type PoseName } from './rig.ts'

const UNIT = 38 / 86                       // CSS px per cat unit
const ORIGIN_X = 41 * UNIT                 // ledge origin inside the 38 px mascot box
const DEG = Math.PI / 180
const REST_YAW = -40 * DEG, REST_HEAD = -9 * DEG
const SLEEP_YAW = -50 * DEG
const BREATH_MS = 4800, BREATH_FPS = 15

export type Coat = Omit<Profile, 'nickname'>
const wrap = (a: number) => a - Math.round(a / (2 * Math.PI)) * 2 * Math.PI
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n))
const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) }
const rgb = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
const mix = (a: number[], b: number[], t: number) => a.map((v, i) => v + (b[i] - v) * t)

function lookOf(cat: Coat, dark: boolean): Look {
  const fur = rgb(cat.fur), line = rgb(ink(cat.fur)), white = rgb('#fbf9f4')
  const luminous = ink(cat.fur) === '#fbf9f4'
  const pads = contrast(cat.fur, '#e8838c') >= 2 ? '#e8838c' : luminous ? '#ffbfc5' : '#8e2849'
  const palette = new Float32Array([
    fur, white, mix(fur, line, .42), rgb(ginger), rgb(charcoal), rgb('#d83a43'),
    mix(fur, rgb(pads), luminous ? .30 : .38), rgb('#218c83'), rgb('#9472be'), rgb('#e3e6ec'), rgb('#6b7280'), rgb('#bb98db'), rgb(pads), rgb('#b69d83'),
  ].flat())
  const darkIris = contrast(cat.eyes, '#1c1b21') < 2.4
  const near = cat.pattern === 'calico' ? Math.min(contrast(ginger, cat.eyes), contrast(charcoal, cat.eyes)) : contrast(cat.fur, cat.eyes)
  const bib = cat.pattern === 'bib'
  return {
    palette, pattern: patterns.indexOf(cat.pattern),
    eye: rgb(cat.eyes), pupil: rgb(darkIris ? '#100e14' : '#1c1b21'), ink: cat.pattern === 'calico' ? rgb('#19171e') : near < 2.6 ? rgb(ink(cat.eyes)) : line,
    line: mix(fur, line, luminous ? .34 : .52),
    nose: rgb(bib || contrast(cat.fur, '#a75460') >= 3 && !luminous ? '#a75460' : ink(cat.fur)),
    eyeRim: near < 1.35 ? .84 : near < 2.6 ? .58 : 0, gloss: darkIris ? 1 : 0,
    rim: (dark ? ['#91c5e3', '#847888', '#efa397'] : ['#7891ad', '#5e555e', '#ac7b78']).map(rgb) as Look['rim'],
    shade: luminous ? .70 : .87, sheen: luminous ? .045 : .02,
  }
}

// cubic-bezier(.2,.82,.24,1), the hose curve shared by every joint in reactions.ts
const hose = (() => {
  const table = new Float32Array(65), at = (a: number, b: number, t: number) => 3*a*t*(1-t)**2 + 3*b*t*t*(1-t) + t**3
  for (let i = 0; i <= 64; i++) { let lo = 0, hi = 1; for (let k = 0; k < 22; k++) { const m = (lo+hi)/2; if (at(.2,.24,m) < i/64) lo = m; else hi = m } table[i] = at(.82,1,lo) }
  return (x: number) => { const p = clamp(x, 0, 1)*64, i = Math.min(63, Math.floor(p)); return table[i] + (table[i+1]-table[i])*(p-i) }
})()
/** Value of one column of a beat list. Before the first beat it leaves from rest. */
function at(beats: readonly (readonly (number | undefined)[])[] | undefined, t: number, column: number, base = 0) {
  if (!beats?.length) return base
  let i = 0
  while (i < beats.length && beats[i][0]! <= t) i++
  if (i === beats.length) return beats[i-1][column] ?? base
  const to = beats[i], from = i ? beats[i-1] : undefined, start = from ? from[0]! : 0, a = from ? from[column] ?? base : base, b = to[column] ?? base
  return a === b ? a : a + (b-a)*hose((t-start)/Math.max(1, to[0]!-start))
}

/** When a clip next changes anything: 0 while it is moving, otherwise ms from its start. */
function nextChange(c: Clip, e: number) {
  let next = c.ms
  const edge = (ms: number) => { if (ms > e && ms < next) next = ms }
  for (const beats of [c.head, c.back, c.ear, c.otherEar, c.paw, c.otherPaw, c.pads, c.otherPads, c.tail, c.curl, c.raise, c.eyes] as (readonly (readonly (number | undefined)[])[] | undefined)[]) {
    if (!beats?.length) continue
    let i = 0
    while (i < beats.length && beats[i][0]! <= e) i++
    if (i === beats.length) continue
    const to = beats[i], from = i ? beats[i-1] : []
    if (to.some((v, k) => k && (v ?? 0) !== (from[k] ?? (beats === c.back && k > 3 ? 1 : 0)))) return 0
    edge(to[0]!)
  }
  for (const list of [c.face, c.near, c.far, c.pose, c.turn, c.tongue]) for (const [ms] of list ?? []) edge(ms)
  for (const span of [c.shake && [c.shake.at, c.shake.ms], c.shed && [c.shed[0], 1200*c.shed[2]]]) {
    if (!span) continue
    const [from, ms] = span
    if (e >= from && e < from+ms) return 0
    edge(from)
  }
  if (c.charm) edge(c.charm[0])
  return next
}

// Gesture offsets, added on top of the sprung skeleton.
const O = { hx: 0, hy: 1, hr: 2, hyaw: 3, hpitch: 4, bx: 5, broll: 6, bw: 7, bh: 8, earL: 9, foldL: 10, earR: 11, foldR: 12, pawL: 13, pawR: 16, padL: 19, padR: 20, tail: 21, curl: 22, ex: 23, ey: 24, shake: 25, charm: 26, raise: 27, size: 28 }

type Playing = { clip: Clip, side: number, start: number, slot: string, done?: () => void, reach?: [number, number] }

export function createStage(el: HTMLElement) {
  const canvas = document.createElement('canvas')
  canvas.className = 'cat3d'; canvas.setAttribute('aria-hidden', 'true')
  let renderer: Renderer | null = null
  try { renderer = createRenderer(canvas) } catch (error) { console.error(error) }
  const options = document.documentElement.dataset
  // Only the demo page sets these. The chat page always uses the nominal size.
  const zoom = Number(options.zoom) || 1, scale = () => Number(options.size) || 1

  const rig = createRig()
  let look = lookOf(initial, false), collar = collars.indexOf(initial.collar)
  let live = !!renderer, visible = false, reduced = false, frame = 0, timer = 0, blinkTimer = 0, last = 0, dirty = true
  const value = Float64Array.from(poses.sit), speed = new Float64Array(SIZE), goal = new Float64Array(SIZE), out = new Float64Array(SIZE)
  // Shoulders lead, hips follow, limbs in between.
  const rate = new Float64Array(SIZE).fill(1)
  const range = (from: number, n: number, k: number) => rate.fill(k, from, from + n)
  range(H,4,.80); range(M,4,.90); range(C,4,1.04); range(N,4,1.08); range(HEAD,3,1.02); range(FS,8,1.05); range(FP,6,1.12); range(HJ,8,.84); range(HK,8,.90); range(HP,6,.98); range(TL,TAIL*3,.82)

  let playing: Playing[] = []
  const add = new Float64Array(O.size), seen = new Float64Array(O.size), rest = new Float64Array(O.size)
  let blend = false
  const feet = new Float64Array(4).fill(REST_YAW), footFrom = new Float64Array(4), footTo = new Float64Array(4), footAt = new Float64Array(4).fill(-1), footLift = new Float64Array(4)
  const yaw = { chest: REST_YAW, hip: REST_YAW, vc: 0, vh: 0, goal: REST_YAW, stand: 0 }
  const skull = { yaw: REST_HEAD, pitch: 0, vy: 0, vp: 0 }
  const lids = [moods.open.slice(), moods.open.slice()], gaze = { x: 0, y: 0 }
  const charm = { x: 0, v: 0 }, squash = { x: 0, v: 0 }, sway = { x: 0, v: 0 }, spin = { x: 0, v: 0 }
  let pointer: { x: number, y: number } | null = null, caret: { x: number, y: number } | null = null, caretUntil = 0
  let behind = false, wantTurn = 0, movedAt = 0, peekSide = 1
  let carryLook = { x: 0, y: 0 }, carrying = false, carryQueued = false
  let world: { x: number, y: number } | null = null, drift = { x: 0, y: 0 }
  let asleepAt = 0, settledAsleep = false, taps: { at: number, side: number }[] = [], tapSide = 0
  let thinking = false, workTimer = 0, looksAt = 0
  let touch: { x: number, y: number } | null = null, spot: { x: number, y: number } | null = null
  let headBox = { x: 0, y: 43.5 }

  const has = (name: string) => el.hasAttribute('data-' + name)
  const now = () => performance.now()

  function start(clip: Clip, side: number, slot: string, done?: () => void) {
    const t = now()
    stopSlot(slot)
    playing.push({ clip, side: side < 0 ? -1 : 1, start: t, slot, done })
    blend = true
    wake()
    return clip.ms
  }
  function stopSlot(slot: string) {
    if (!playing.some(p => p.slot === slot)) return
    playing = playing.filter(p => p.slot !== slot); blend = true; wake()
  }

  // ————— Clock. Nothing runs while hidden, resting frames are not repeated. —————
  function wake() {
    dirty = true
    if (!live || !visible || frame) return
    window.clearTimeout(timer); timer = 0
    frame = requestAnimationFrame(tick)
  }
  function tick(t: number) {
    frame = 0
    if (!live || !visible) return
    // winterCatCarry owns the clock while the cat is in the air, so the picture
    // is painted in the same frame as the coordinate it posts.
    if (carrying) return
    // A 120 Hz display does not make a 38 px cat smoother.
    if (last && t - last < 1000/75) { frame = requestAnimationFrame(tick); return }
    const more = render(t)
    if (more) frame = requestAnimationFrame(tick)
    else if (settledAsleep && !reduced) timer = window.setTimeout(() => { timer = 0; wake() }, 1000/BREATH_FPS)
    else {
      last = 0
      // Something is due later: a released caret or a look over the shoulder.
      const due = Math.min(...playing.map(p => p.start+nextChange(p.clip, t-p.start)), looksAt > t ? looksAt : Infinity, caretUntil > t ? caretUntil : Infinity)
      if (due < Infinity) timer = window.setTimeout(() => { timer = 0; wake() }, due-t+8)
    }
  }
  function carried() {
    if (carryQueued) return
    carryQueued = true
    // After the carry callback has written its pose, still inside its frame.
    queueMicrotask(() => { carryQueued = false; if (live && visible && carrying) render(now()) })
  }
  function scheduleBlink() {
    window.clearTimeout(blinkTimer)
    if (!live || !visible || reduced) return
    blinkTimer = window.setTimeout(() => {
      if (!has('napping') && !playing.some(p => p.clip.face)) start({ ms: 190, face: [[0,'rest'],[95,'rest'],[110,'open']] }, 1, 'blink')
      scheduleBlink()
    }, 3600 + Math.random()*2600)
  }
  function work() {
    window.clearTimeout(workTimer); workTimer = 0
    if (!live || !visible || reduced || !has('paw-at-status')) return
    if (!el.matches('[data-play],[data-greeting],[data-carry],[data-napping],[data-reaction]')) start(pulses.work, -1, 'ambient')
    workTimer = window.setTimeout(work, 8200)
  }

  // ————— One frame —————
  function settle(t: number) {
    const held = has('held'), gripping = has('grip'), falling = has('falling') && !gripping, napping = has('napping')
    let name: PoseName = held ? 'held' : gripping ? 'grip' : falling ? 'fall' : napping ? 'sleep' : 'sit'
    let turn: number | null = null, turnSide = 1
    if (name === 'sit' || napping) for (const p of playing) {
      const e = t - p.start
      for (const [ms, next] of p.clip.pose ?? []) if (e >= ms) name = next
      for (const [ms, next] of p.clip.turn ?? []) if (e >= ms) { turn = next; turnSide = p.clip.oneWay ? 1 : p.side }
    }
    return { held, gripping, falling, napping, name, turn, turnSide, airborne: held || gripping || falling }
  }

  function render(t: number) {
    const elapsed = last ? (t-last)/1000 : 1/60, dt = clamp(elapsed, 1/480, .1)
    last = t; dirty = false
    const s = settle(t), sleeping = s.name === 'sleep', air = s.airborne
    let energy = 0
    if (reduced) playing = []

    // Skeleton goal, then springs.
    const target = poses[s.name]
    const longness = s.held || s.falling ? clamp((Number(el.style.getPropertyValue('--body-y')) || 1) - 1, 0, .5) / .4 : 0
    const upright = air || sleeping || s.name !== 'sit' ? 0 : yaw.stand
    for (let i = 0; i < SIZE; i++) goal[i] = upright ? target[i] + (poses.stand[i]-target[i])*upright*(i < TL ? .62 : .2) : target[i]
    if (s.held) for (let i = 0; i < SIZE; i++) goal[i] = poses.fall[i] + (poses.held[i]-poses.fall[i])*clamp(longness, 0, 1.12)
    const omega = s.held ? 17 : s.gripping ? 24 : s.falling ? 22 : sleeping ? 3.4 : s.name === 'crouch' ? 17 : s.name === 'sit' ? 14 : 13
    const zeta = sleeping ? .92 : s.held ? .62 : .56
    if (reduced) { value.set(goal); speed.fill(0) }
    else {
      const steps = Math.max(1, Math.ceil(dt/.008)), h = dt/steps
      for (let i = 0; i < SIZE; i++) {
        const w = omega*rate[i], k = w*w, c = 2*zeta*w
        let x = value[i], v = speed[i]
        for (let n = 0; n < steps; n++) { v += ((goal[i]-x)*k - v*c)*h; x += v*h }
        value[i] = x; speed[i] = v
        const e = Math.abs(v)*.12 + Math.abs(goal[i]-x)
        if (e > energy) energy = e
      }
    }

    // Gesture offsets. When one is cut short, its last pose eases out instead of jumping.
    gestures(t)
    if (blend) { blend = false; for (let i = 0; i < O.size; i++) rest[i] = seen[i]-add[i] }
    const fade = Math.exp(-dt/.085)
    for (let i = 0; i < O.size; i++) {
      rest[i] *= reduced ? 0 : fade
      seen[i] = add[i]+rest[i]
      if (Math.abs(rest[i]) > .02) energy = Math.max(energy, Math.abs(rest[i]))
    }
    const o = seen

    energy = Math.max(energy, aim(t, dt, s))
    springTo(charm, 0, 14, .16, dt); springTo(squash, 0, 20, .34, dt)
    // A page that moves drags hips, limbs and tail behind it.
    const pull = air ? 1 : .35
    if (!reduced) { sway.v -= drift.x*9*pull; charm.v -= drift.x*.05; spin.v += drift.x*.055*pull }
    springTo(sway, 0, 9.5, .30, dt); springTo(spin, 0, 7, .42, dt)
    sway.x = clamp(sway.x, -13, 13); spin.x = clamp(spin.x, -1.15, 1.15)
    energy = Math.max(energy, Math.abs(charm.x)*3, Math.abs(charm.v)*.2, Math.abs(squash.x)*8, Math.abs(sway.x), Math.abs(sway.v)*.1, Math.abs(spin.x)*6)

    // Compose the body for this frame.
    out.set(value)
    const w = 1 + o[O.bw] - squash.x*.35, tall = 1 + o[O.bh] + squash.x*.8
    for (const j of [H, M, C, N]) { out[j+1] *= j === N ? (1+tall)/2 : tall; out[j+3] *= w }
    const follow = [[H,0],[M,.35],[C,.75],[N,1]] as const
    for (const [j, k] of follow) { out[j] += o[O.bx]*k; out[j] += o[O.broll]*DEG*out[j+1] }
    const hx = o[O.hx], hy = -o[O.hy], lift = (value[N+1]*((1+tall)/2) - value[N+1])*.8
    out[HEAD] += hx + o[O.bx]; out[HEAD+1] += hy + lift; out[N] += hx*.5; out[N+1] += hy*.5; out[C] += hx*.18; out[C+1] += Math.min(0,hy)*.22
    for (const side of [0, 1]) { out[FS+side*4] += o[O.bx]*.7 + hx*.18; out[FS+side*4+1] *= tall; out[HJ+side*4+1] *= tall }
    let breath = 0
    if (sleeping && !reduced) {
      const since = t-asleepAt-2850
      if (since > 0) {
        const p = (since%BREATH_MS)/BREATH_MS
        breath = p < .39 ? smooth(0,.39,p) : 1-smooth(.39,.94,p)
        for (const [j, k] of [[H,.75],[M,1]] as const) { out[j+1] += 2.3*breath*k; out[j+3] += .75*breath*k }
        out[C+1] += .7*breath; out[HJ+1] += .8*breath; out[HJ+5] += .8*breath
      }
    }
    paws(t, dt, s, o)

    const kick = s.held ? kicks() : 0
    if (s.held || s.falling) {
      out[FP] += kick*2.2; out[FP+3] += kick*2.2; out[FP+1] -= Math.max(0,kick)*5; out[FP+4] -= Math.max(0,-kick)*5
      out[HP+1] += Math.max(0,kick)*7; out[HP+4] += Math.max(0,-kick)*7; out[HP+2] += kick*6; out[HP+5] -= kick*6
      out[HK+1] += Math.max(0,kick)*4; out[HK+5] += Math.max(0,-kick)*4
    }
    if (s.gripping) {
      // The two holds slip in turn, each dragging its shoulder along.
      const l = parseFloat(el.style.getPropertyValue('--grip-l')) || 0, r = parseFloat(el.style.getPropertyValue('--grip-r')) || 0
      out[FP+4] -= l*1.1; out[FP+1] -= r*1.1; out[FS+5] -= l*.5; out[FS+1] -= r*.5; out[C] += (r-l)*.28; out[H] += (l-r)*.5
      out[HP+1] -= l*.8; out[HP+4] -= r*.8
    }
    const sw = parseFloat(el.style.getPropertyValue('--tail-swish')) || 0
    const angle = air ? parseFloat(el.style.rotate) || 0 : 0
    const [tx, ty = 0] = (el.style.translate || '0px 0px').split(' ').map(n => parseFloat(n) || 0)
    const [px, py = .5] = air ? (el.style.transformOrigin || '50% 50%').split(' ').map(n => parseFloat(n)/100) : [.5, .5]
    const root = {
      chest: yaw.chest + spin.x + o[O.hyaw]*DEG*.16, hip: yaw.hip + spin.x*.8, feet,
      x: tx/UNIT, y: -ty/UNIT, roll: -angle, px: px*86-41, py: 84-py*84,
      sway: sway.x, shake: o[O.shake], tail: (o[O.tail]*1.15 - (air ? sw : 0))*DEG, curl: o[O.curl], raise: clamp(o[O.raise],0,1),
      driftX: reduced ? 0 : drift.x, driftY: reduced ? 0 : drift.y,
    }
    drift = { x: 0, y: 0 }
    // A gesture may look further round, but not so far that the face is gone.
    const turned = Math.max(35*DEG, Math.abs(skull.yaw))
    const head = {
      yaw: clamp(skull.yaw + (o[O.hx]*1.7+o[O.hyaw])*DEG, -turned, turned) + spin.x*.6, pitch: skull.pitch + (-o[O.hy]*.7+o[O.hpitch])*DEG,
      roll: -(o[O.hr] + o[O.shake]*1.15)*DEG,
      ears: Float64Array.of(o[O.earL]*DEG + ear(0,o), o[O.foldL], o[O.earR]*DEG + ear(1,o), o[O.foldR]),
    }
    const result = rig.build(out, root, head, {
      collar, bell: charm.x + (air ? -angle*.4 : 0), bow: -Math.abs(charm.x)*.35 + charm.x*.15, scarf: charm.x*1.2 + (air ? -angle*.5 : 0),
      pads: [o[O.padL], o[O.padR], s.held ? .35 : 0, s.held ? .35 : 0],
    }, reduced ? 0 : dt, air ? .55 : sleeping ? .35 : 0)
    if (result.changed) renderer!.indices(result.indices)
    headBox = { x: result.head[0], y: result.head[1] }
    energy = Math.max(energy, result.energy*.07)
    energy = Math.max(energy, expression(t, dt, s, o, head, result.axes))

    paint(t, result.mesh, result.verts, s, root)
    if (sleeping && !settledAsleep && energy < .35 && !playing.length && t-asleepAt > 2600) settledAsleep = true
    if (!sleeping) settledAsleep = false
    if (reduced) return false
    const acting = playing.some(p => !nextChange(p.clip, t-p.start))
    if (settledAsleep) return acting
    return acting || taps.length > 0 || energy > .045 || footAt.some(n => n >= 0) || dirty
  }

  function springTo(state: { x: number, v: number }, to: number, w: number, z: number, dt: number) {
    if (reduced) { state.x = to; state.v = 0; return }
    const steps = Math.max(1, Math.ceil(dt/.008)), h = dt/steps
    for (let i = 0; i < steps; i++) { state.v += ((to-state.x)*w*w - 2*z*w*state.v)*h; state.x += state.v*h }
  }
  // Ears sit a touch lower on a sleeping or falling cat.
  function ear(_side: number, o: Float64Array) { return (has('napping') ? .10 : has('falling') ? .22 : 0) + Math.abs(o[O.shake])*.012 }
  function kicks() {
    const y = (name: string) => parseFloat((el.style.getPropertyValue(name).split(' ')[1]) ?? '') || 0
    return clamp((y('--hind-r')-y('--hind-l'))/4, -1, 1)
  }

  function gestures(t: number) {
    add.fill(0)
    const ended: Playing[] = []
    for (const p of playing) {
      const c = p.clip, e = t-p.start, m = p.side
      if (e >= c.ms) { ended.push(p); continue }
      const k = 1
      add[O.hx] += at(c.head,e,1)*m; add[O.hy] += at(c.head,e,2); add[O.hr] += at(c.head,e,3)*m; add[O.hyaw] += at(c.head,e,4)*m; add[O.hpitch] += at(c.head,e,5)
      add[O.bx] += at(c.back,e,1)*m; add[O.broll] += -at(c.back,e,3)*m; add[O.bw] += at(c.back,e,4,1)-1; add[O.bh] += at(c.back,e,5,1)-1
      const near = m < 0 ? O.earL : O.earR, far = m < 0 ? O.earR : O.earL
      add[near] += at(c.ear,e,1); add[near+1] += at(c.ear,e,2); add[far] += at(c.otherEar,e,1); add[far+1] += at(c.otherEar,e,2)
      for (const [beats, pads, left] of [[c.paw, c.pads, m < 0], [c.otherPaw, c.otherPads, m > 0]] as const) {
        const j = left ? O.pawL : O.pawR, dir = left ? -1 : 1
        const up = -at(beats,e,2)
        add[j] += at(beats,e,1)*dir*(p.reach?.[0] ?? 1); add[j+1] += up*(p.reach?.[1] ?? 1); add[j+2] += at(beats,e,5) + Math.max(0,up)*.16
        add[left ? O.padL : O.padR] += at(pads,e,1)
      }
      add[O.tail] += at(c.tail,e,1)*m; add[O.curl] += at(c.curl,e,1); add[O.raise] += at(c.raise,e,1)
      add[O.ex] += at(c.eyes,e,1)*m; add[O.ey] += at(c.eyes,e,2)
      if (c.shake && e > c.shake.at && e < c.shake.at+c.shake.ms) {
        const u = (e-c.shake.at)/c.shake.ms
        add[O.shake] += Math.sin((e-c.shake.at)/1000*Math.PI*2*c.shake.hz)*c.shake.power*smooth(0,.16,u)*(1-smooth(.45,1,u))*k
      }
      if (c.charm && e >= c.charm[0] && !(p as { rung?: boolean }).rung) { (p as { rung?: boolean }).rung = true; charm.v += 9*c.charm[1]*m }
    }
    if (ended.length) { playing = playing.filter(p => !ended.includes(p)); blend = true; for (const p of ended) p.done?.() }
  }

  // ————— Attention: eyes first, then skull, then shoulders, hips and feet —————
  function aim(t: number, dt: number, s: ReturnType<typeof settle>) {
    const look = t < caretUntil ? caret : pointer
    let want = REST_HEAD, pitch = 0, body = REST_YAW, eager = false
    looksAt = 0
    if (s.held || s.falling) { body = (-14 + carryLook.x*16)*DEG; want = body*.5 + carryLook.x*34*DEG; pitch = -Math.max(0,carryLook.y)*13*DEG }
    else if (s.gripping) { body = Math.PI*(yaw.chest < 0 ? -1 : 1); want = body - (yaw.chest < 0 ? -1 : 1)*(98 + carryLook.x*8)*DEG; pitch = -.30*carryLook.y - .02 }
    else if (s.name === 'sleep') { body = SLEEP_YAW; want = SLEEP_YAW + 20*DEG; pitch = -5*DEG }
    else if (look && !reduced && !s.napping) {
      const dx = look.x-(ORIGIN_X + headBox.x*UNIT), dy = look.y-(37 - headBox.y*UNIT)
      // Screen to space. A pointer beside the cat is level with it. Only one that
      // came around the side and rose past the ears is treated as being behind.
      if (behind ? dy > -20 : dy < -32 && Math.abs(dx) > 26 && Math.abs(wrap(yaw.chest)) > 40*DEG) behind = !behind
      const depth = behind ? Math.max(-120, 26 + (dy+20)*1.35) : 34
      want = Math.atan2(dx, depth)
      pitch = clamp(Math.atan2(-dy, Math.hypot(dx, Math.max(30, Math.abs(depth)))), -34*DEG, 40*DEG)
      if (behind) pitch *= .35
      body = want - Math.sign(wrap(want))*20*DEG
      eager = true
      // Back turned and nothing moves: check over the shoulder now and then.
      if (Math.abs(wrap(yaw.chest)) > 110*DEG && t-movedAt > 1100) {
        want = yaw.chest + peekSide*98*DEG; pitch = .04
      } else if (behind) looksAt = movedAt + 1150
    }
    if (s.turn !== null) body = s.turnSide*s.turn*DEG

    // Shoulders only join in once the neck would have to work for it.
    const relative = wrap(want-yaw.chest)
    if (!eager || s.turn !== null || air()) { yaw.goal = yaw.chest + wrap(body-yaw.chest); wantTurn = 0 }
    else if (Math.abs(relative) > 58*DEG && !(Math.abs(wrap(yaw.chest)) > 110*DEG && t-movedAt > 1100)) {
      if (!wantTurn) wantTurn = t
      if (t-wantTurn > 130) yaw.goal = yaw.chest + wrap(body-yaw.chest)
      else looksAt = Math.max(looksAt, wantTurn+140)
    } else if (Math.abs(relative) < 40*DEG) wantTurn = 0
    if (reduced) { yaw.chest = yaw.hip = yaw.goal; yaw.vc = yaw.vh = 0; feet.fill(yaw.goal); skull.yaw = want; skull.pitch = pitch; return 0 }
    const c = { x: yaw.chest, v: yaw.vc }, h = { x: yaw.hip, v: yaw.vh }
    const rapid = s.gripping ? 24 : s.falling ? 20 : s.held ? 7 : s.name === 'sleep' ? 2.8 : 8.2
    springTo(c, yaw.goal, rapid, s.falling || s.gripping ? .9 : .74, dt); springTo(h, c.x, rapid*1.35, .78, dt)
    yaw.chest = c.x; yaw.vc = c.v; yaw.hip = h.x; yaw.vh = h.v
    // Half rise while the feet have to walk around. It keeps the haunches clear of the ledge.
    const rise = clamp((Math.abs(yaw.goal-yaw.hip)-.30)*1.5, 0, 1)
    yaw.stand += (rise-yaw.stand)*(1-Math.exp(-dt*(rise > yaw.stand ? 14 : 5)))
    const limited = yaw.chest + clamp(wrap(want-yaw.chest), -102*DEG, 102*DEG)
    const y = { x: skull.yaw, v: skull.vy }, p = { x: skull.pitch, v: skull.vp }
    // Going through the back of the neck is never the short way.
    const quick = s.name === 'sleep' ? 3 : s.gripping ? 20 : air() ? 9 : 13
    springTo(y, limited, quick, .70, dt); springTo(p, pitch, quick, .72, dt)
    skull.yaw = yaw.chest + clamp(y.x-yaw.chest, -112*DEG, 112*DEG); skull.vy = y.v; skull.pitch = p.x; skull.vp = p.v
    // Keep numbers near zero after a full circle.
    if (Math.abs(yaw.chest) > 2*Math.PI && Math.abs(yaw.vc) < .4) {
      const turn = Math.round(yaw.chest/(2*Math.PI))*2*Math.PI
      yaw.chest -= turn; yaw.hip -= turn; yaw.goal -= turn; skull.yaw -= turn
      for (let i = 0; i < 4; i++) { feet[i] -= turn; footFrom[i] -= turn; footTo[i] -= turn }
    }
    return Math.max(Math.abs(yaw.goal-yaw.hip)*14, Math.abs(yaw.vc)*3, Math.abs(limited-skull.yaw)*12, Math.abs(skull.vy)*2, Math.abs(pitch-skull.pitch)*12, Math.abs(skull.vp)*2, yaw.stand > .01 ? yaw.stand*4 : 0)
  }
  const air = () => has('carry')

  // Feet stay where they are until the body has turned away from them, then step
  // in diagonal pairs. Key presses borrow the two front ones.
  function paws(t: number, dt: number, s: ReturnType<typeof settle>, o: Float64Array) {
    footLift.fill(0)
    if (s.airborne || s.name === 'sleep' || reduced) {
      const k = reduced ? 1 : 1-Math.exp(-dt*(s.airborne ? 22 : 6))
      for (let i = 0; i < 4; i++) { feet[i] += ((i < 2 ? yaw.chest : yaw.hip)-feet[i])*k; footAt[i] = -1 }
    } else for (let i = 0; i < 4; i++) {
      const to = i < 2 ? yaw.chest*.7+yaw.goal*.3 : yaw.hip*.7+yaw.goal*.3
      if (footAt[i] < 0) {
        const moving = Math.abs(yaw.goal-yaw.hip) > .12
        const partner = i === 0 ? 3 : i === 1 ? 2 : i === 2 ? 1 : 0
        const busy = [0,1,2,3].some(j => j !== i && j !== partner && footAt[j] >= 0)
        if (Math.abs(to-feet[i]) > (moving ? .36 : .07) && !busy) { footAt[i] = t; footFrom[i] = feet[i]; footTo[i] = to }
      }
      if (footAt[i] >= 0) {
        const u = clamp((t-footAt[i])/165, 0, 1)
        feet[i] = footFrom[i] + (footTo[i]-footFrom[i])*smooth(0,1,u)
        footLift[i] = Math.sin(u*Math.PI)*Math.min(7, 2+Math.abs(footTo[i]-footFrom[i])*7)
        if (u >= 1) footAt[i] = -1
      }
    }
    for (let i = 0; i < 2; i++) {
      const j = FP+i*3, a = i ? O.pawR : O.pawL
      out[j] += o[a]; out[j+1] += o[a+1] + footLift[i]; out[j+2] += o[a+2] + footLift[i]*.25
      out[HP+i*3+1] += footLift[2+i]; out[HK+i*4+1] += footLift[2+i]*.5
      // A raised arm brings its shoulder along.
      const raise = clamp(o[a+1],0,40)
      out[FS+i*4+1] += raise*.16; out[FS+i*4+2] += raise*.10
    }
    taps = taps.filter(k => t-k.at < 170)
    for (const k of taps) {
      const u = (t-k.at)/170, j = FP+(k.side ? 3 : 0)
      out[j+1] += u < .45 ? 7.5*smooth(0,.45,u) : 7.5*(1-smooth(.45,.8,u)); out[j+2] += 5*Math.sin(u*Math.PI)
      out[HEAD+1] -= 1.1*Math.sin(u*Math.PI); out[C] += (k.side ? -1 : 1)*Math.sin(u*Math.PI)
    }
  }

  function moodNow(t: number, s: ReturnType<typeof settle>, side: number): [Mood: string, instant: boolean] {
    let mood = s.napping ? 'rest' : s.held || s.falling || s.gripping ? 'alert' : has('typing') ? 'track' : 'open'
    let best = -Infinity
    for (const p of playing) {
      const lists: (Expression[] | undefined)[] = [p.clip.face, (side ? 1 : -1) === p.side ? p.clip.near : p.clip.far]
      for (const list of lists) if (list) {
        const e = t-p.start
        let current: string | undefined
        for (const [ms, name] of list) if (e >= ms) current = name
        const rank = p.slot === 'reaction' ? p.start+1e6 : p.slot === 'greeting' ? p.start+5e5 : p.start
        if (current && rank > best) { best = rank; mood = current }
      }
    }
    return [mood, false]
  }
  const face = { lid: new Float32Array(8), pupil: new Float32Array(8), arc: new Float32Array(2), tongue: 0 }
  function expression(t: number, dt: number, s: ReturnType<typeof settle>, o: Float64Array, head: { yaw: number, pitch: number, roll: number }, axes: [number[], number[], number[]]) {
    let energy = 0
    // Pupils work in skull space: whatever the head has not covered yet, the eyes do.
    const look = t < caretUntil ? caret : pointer
    let dir = [0, 0, 1]
    if (air()) dir = [carryLook.x*.9, -carryLook.y*.5, .8]
    else if (look && !reduced && !s.napping) {
      const dx = look.x-(ORIGIN_X + headBox.x*UNIT), dy = look.y-(37 - headBox.y*UNIT)
      dir = [dx, -dy, behind ? -40 : 30]
    }
    const l = Math.hypot(...dir) || 1
    const local = axes.map(a => (a[0]*dir[0]+a[1]*dir[1]+a[2]*dir[2])/l)
    const reach = Math.hypot(local[0], local[1]) || 1, amount = Math.min(1, reach*1.5)
    const gx = local[0]/reach*amount*3.0 + o[O.ex]*1.1, gy = local[1]/reach*amount*2.7 - o[O.ey]*1.1
    const quick = reduced ? 1 : 1-Math.exp(-dt/.034)
    gaze.x += (gx-gaze.x)*quick; gaze.y += (gy-gaze.y)*quick
    energy = Math.max(Math.abs(gx-gaze.x), Math.abs(gy-gaze.y))
    let tongue = 0
    for (const p of playing) for (const [ms, v] of p.clip.tongue ?? []) if (t-p.start >= ms) tongue = v
    if (tongue < 0 || face.tongue < 0) {
      const d = Math.min(0,tongue)-face.tongue
      face.tongue = Math.abs(d) < .02 ? Math.min(0,tongue) : face.tongue + d*(1-Math.exp(-dt/.075))
      energy = Math.max(energy, Math.abs(d))
    } else face.tongue = tongue
    for (let i = 0; i < 2; i++) {
      const [mood] = moodNow(t, s, i), want = moods[mood as keyof typeof moods], lid = lids[i]
      const lidQuick = reduced ? 1 : 1-Math.exp(-dt/.030), irisQuick = reduced ? 1 : 1-Math.exp(-dt/.055)
      for (let k = 0; k < 6; k++) {
        const d = want[k]-lid[k]
        lid[k] += d*(k < 4 ? lidQuick : irisQuick)
        if (Math.abs(d) > energy) energy = Math.abs(d)
      }
      if (want[3] === 0) face.arc[i] = mood === 'smile' ? -1 : 1
      face.lid.set([lid[0]*1.12, lid[1]*1.12, lid[2]*1.12, lid[3]], i*4)
      // Keep the pupil inside narrowed lids.
      const top = Math.max(.6, lid[1]-lid[5]*.35), low = Math.max(.6, lid[2]-lid[5]*.35)
      const centre = (Math.min(lid[1],7.8)-Math.min(lid[2],7.8))*.5
      face.pupil.set([gaze.x*1.05, clamp(gaze.y*1.05+centre*.5, -low, top), lid[4]*1.14, lid[5]*1.14], i*4)
    }
    return energy
  }

  const furDot = () => look.palette.slice(0,3) as unknown as number[]
  function paint(t: number, mesh: Float32Array, verts: number, s: ReturnType<typeof settle>, root: { x: number, y: number }) {
    const box = canvas.getBoundingClientRect(), dpr = (window.devicePixelRatio || 1)*zoom
    const width = Math.max(1, Math.round((box.width || innerWidth)*dpr)), height = Math.max(1, Math.round((box.height || innerHeight)*dpr))
    renderer!.resize(width, height, dpr)
    const unit = UNIT*dpr*scale()
    const ox = (el.offsetLeft+ORIGIN_X-box.left)*dpr, oy = (box.bottom-(el.offsetTop+el.offsetHeight))*dpr
    const under: Fx[] = [], over: Fx[] = []
    if (!s.airborne) {
      const long = s.name === 'sleep' || s.name === 'bow' ? 30 : 23
      under.push({ x: root.x+3-long*.5, y: -.5, x2: root.x+3+long*.5, y2: -.5, r: 17, soft: 4.6, color: [0,0,0], alpha: .30 })
    }
    if (s.gripping) {
      const a = Number(el.style.getPropertyValue('--scrape')) || 0
      for (const m of [-1,1]) for (let i = -1; i <= 1; i++) over.push({ x: root.x+m*15+i*3.4, y: 81, x2: root.x+m*15+i*3.4, y2: 90+(i?0:4), r: .7, soft: 0, color: look.rim[1].map(c => c*.9+.1), alpha: a*1.4 })
    }
    for (const p of playing) if (p.clip.shed) {
      const [from, count, size, life] = p.clip.shed, e = t-p.start-from
      const arcs = [[-1,0,25,23,16,640],[1,118,29,18,16,590],[-1,288,22,13,26,790]]
      for (let i = 0; i < count; i++) {
        const [way,lag,reach,rise,fall,ms] = arcs[i], u = (e-lag*size)/(ms*life)
        if (u <= 0 || u >= 1) continue
        const dir = way*p.side, x = (dir > 0 ? 24 : -26) + dir*reach*size*hose(u*1.1), y = 34 + (rise*Math.sin(Math.min(1,u*1.5)*Math.PI*.62) - fall*u*u*1.5)*size
        over.push({ x, y, x2: x, y2: y, r: [1.7,1.4,1.52][i], soft: 0, color: furDot(), alpha: .8*smooth(0,.12,u)*(1-smooth(.62,1,u)) })
      }
    }
    if (thinking && !s.airborne) {
      const cream = rgb('#f6efdf'), edge = rgb('#887f82'), dot = rgb('#63575d')
      const bubble = (x: number, y: number, x2: number, r: number) => { over.push({ x, y, x2, y2: y, r: r+1.2, soft: 0, color: edge, alpha: 1 }, { x, y, x2, y2: y, r, soft: 0, color: cream, alpha: 1 }) }
      bubble(-27,72,-27,1.5); bubble(-32,78,-32,2.6); bubble(-45,88,-37,7)
      for (let i = 0; i < 3; i++) over.push({ x: -45+i*4, y: 88, x2: -45+i*4, y2: 88, r: 1.35, soft: 0, color: dot, alpha: 1 })
    }
    if (options.bones !== undefined) skeleton(over)
    renderer!.draw(mesh, verts, look, face, unit, ox, oy, under, over)
  }
  function skeleton(list: Fx[]) {
    const b = rig.bones, c = Math.cos(9*DEG), k = Math.sin(9*DEG), pt = (p: number[]) => [p[0], p[1]*c-p[2]*k]
    const chain = (ids: number[], color: number[]) => ids.forEach((id, i) => {
      if (!b[id]) return
      const [x,y] = pt(b[id])
      if (i && b[ids[i-1]]) { const [X,Y] = pt(b[ids[i-1]]); list.push({ x: X, y: Y, x2: x, y2: y, r: .55, soft: 0, color, alpha: 1 }) }
      list.push({ x, y, x2: x, y2: y, r: 1.25, soft: 0, color, alpha: 1 })
    })
    chain([0,1,2,3,4], [1,.78,.25])
    for (const side of [0,1]) { const o = 5+side*6; chain([2,o,o+1,o+2], [.35,.82,1]); chain([0,o+3,o+4,o+5], [1,.42,.5]) }
    const tail = 17; chain([0, ...Array.from({ length: 9 }, (_, i) => tail+i)], [.72,.58,1])
    const ears = tail+9; chain([4,ears,ears+1], [.45,.9,.6]); chain([4,ears+2,ears+3], [.45,.9,.6])
  }

  // ————— Inputs —————
  // Ambient states arrive as attributes from mascot.ts and winterCatCarry.ts.
  const observer = new MutationObserver(records => {
    if (!live) return
    const names = new Set(records.map(r => r.attributeName!.slice(5)))
    for (const name of names) {
      const on = has(name)
      if (name === 'napping') {
        if (on) { asleepAt = now(); settledAsleep = false } else { settledAsleep = false; stopSlot('ambient') }
      } else if (name === 'thinking') thinking = on
      else if (name === 'paw-at-status') { if (on) work(); else { window.clearTimeout(workTimer); workTimer = 0 } }
      else if (name === 'play') { if (on && !has('feather')) start(pulses.stalk, el.dataset.play === 'left' ? -1 : 1, 'ambient') }
      else if (name === 'brushed') { if (on && !has('petted')) start(pulses.brushed, el.dataset.brushed === 'left' ? -1 : 1, 'ear') }
      else if (name in pulses && on && !(name === 'typing' && playing.some(p => p.slot === 'ambient' && p.clip === pulses.typing))) {
        const side = name === 'listening' ? (el.dataset.listen === 'right' ? 1 : -1) : name === 'affection' ? Number(el.style.getPropertyValue('--rub')) || 1 : 1
        start(pulses[name], side, 'ambient')
      } else if (name === 'bored' && !on) stopSlot('ambient')
      if (name === 'landed' && on) squash.v -= 5.5
    }
    wake()
  })
  observer.observe(el, { attributes: true, attributeFilter: ['napping','thinking','paw-at-status','play','brushed','landed','carry','held','falling','grip',...Object.keys(pulses).filter(k => !['work','stalk','brushed'].includes(k))].map(n => 'data-'+n) })
  const media = matchMedia('(resolution: 1dppx)'), resized = new ResizeObserver(() => wake())
  media.addEventListener('change', wake); resized.observe(canvas)
  canvas.addEventListener('webglcontextlost', event => { event.preventDefault(); fallBack() })
  canvas.addEventListener('webglcontextrestored', () => {
    try { renderer = createRenderer(canvas) } catch { renderer = null }
    if (renderer) { live = true; attach(); restart() }
  })
  function attach() { el.setAttribute('data-3d', ''); canvas.hidden = false; if (!canvas.isConnected) document.body.append(canvas) }
  // The SVG cat has been tracking the same state all along. Just show it.
  function fallBack() { live = false; cancelAnimationFrame(frame); frame = 0; window.clearTimeout(timer); window.clearTimeout(blinkTimer); window.clearTimeout(workTimer); el.removeAttribute('data-3d'); canvas.hidden = true }
  function restart() { rig.rest(); last = 0; scheduleBlink(); if (has('paw-at-status')) work(); wake() }
  if (live) attach()

  return {
    get live() { return live },
    coat(cat: Coat, dark: boolean) { look = lookOf(cat, dark); collar = collars.indexOf(cat.collar); wake() },
    visible(next: boolean) {
      if (next === visible) return
      visible = next
      if (!next) { cancelAnimationFrame(frame); frame = 0; window.clearTimeout(timer); timer = 0; window.clearTimeout(blinkTimer); window.clearTimeout(workTimer); playing = []; taps = []; pointer = caret = null; blend = true; last = 0 }
      else if (live) restart()
    },
    motion(value: boolean) { reduced = value; if (value) { playing = []; pointer = null } scheduleBlink(); wake() },
    react(name: Reaction, side: number, nap: string | undefined, done: () => void) {
      if (name === 'soft' || name === 'firm') squash.v -= name === 'firm' ? 7 : 3
      // It sits turned to the left, so a wave only shows on that side.
      return start(reaction(name, nap), name === 'return' ? -1 : side, 'reaction', done)
    },
    stopReaction() { stopSlot('reaction') },
    greet(name: Greeting, side: number, done: () => void) {
      const clip = greetings[name], ms = start(clip, side, 'greeting', done)
      if (clip.bat && spot) {
        // Near the fingertip, though never tucked in front of the chest.
        const x = (spot.x-ORIGIN_X)/UNIT/scale()*(side < 0 ? -1 : 1), y = (37-spot.y)/UNIT/scale()
        playing.at(-1)!.reach = [clamp(x-3,15,24)/20, clamp(y,24,44)/34]
      }
      spot = null
      return ms
    },
    stopGreeting() { stopSlot('greeting') },
    touched(at: { x: number, y: number } | null) { touch = at },
    /** Side of the ear under the last tap, judged in skull space. Asks once. */
    tappedEar() {
      const at = spot = touch
      touch = null
      if (!at) return 0
      const c = Math.cos(skull.yaw), px = ((at.x-ORIGIN_X)/UNIT/scale()-headBox.x), py = ((37-at.y)/UNIT/scale()-headBox.y)
      if (py < 13 || py > 39) return 0
      for (const m of [-1, 1]) if (Math.abs(px - m*(14+(py-14)*.22)*c) < 2.5+9*(1-(py-13)/26)*Math.max(.5, Math.abs(c))) return m
      return 0
    },
    point(x: number, y: number) {
      if (has('napping') || reduced) return
      if (!pointer || Math.hypot(pointer.x-x, pointer.y-y) > 1) { movedAt = now(); peekSide = wrap(yaw.chest) > 0 ? -1 : 1 }
      pointer = { x, y }; wake()
    },
    leave() { pointer = null; behind = false; wake() },
    typed(at: { x: number, y: number } | null) {
      if (reduced) return
      const t = now()
      if (at) { caret = at; caretUntil = t+720 }
      // Tap along, alternating paws, and no faster than a cat could.
      if (!has('reaction') || el.dataset.reaction === 'keys') if (!taps.length || t-taps[taps.length-1].at > 88) { tapSide = 1-tapSide; taps.push({ at: t, side: tapSide }) }
      wake()
    },
    carryLook(x: number, y: number) { carryLook = { x, y } },
    carry(x: number, y: number) {
      if (!carrying) { carrying = true; cancelAnimationFrame(frame); frame = 0; world = null }
      // A release changes the reference point. That step is bookkeeping, not wind.
      if (world) { drift.x += clamp((x-world.x)/UNIT, -26, 26); drift.y -= clamp((y-world.y)/UNIT, -26, 26) }
      world = { x, y }
      carried()
    },
    drop() { carrying = false; world = null; behind = false; wake() },
    dispose() {
      observer.disconnect(); resized.disconnect(); media.removeEventListener('change', wake)
      visible = false; live = false
      cancelAnimationFrame(frame); window.clearTimeout(timer); window.clearTimeout(blinkTimer); window.clearTimeout(workTimer)
      renderer?.dispose(); renderer = null; canvas.remove(); el.removeAttribute('data-3d')
    },
  }
}
export type Stage = ReturnType<typeof createStage>
