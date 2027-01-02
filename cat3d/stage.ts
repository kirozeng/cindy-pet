// Owns the canvas, the clock and every spring. mascot.ts and winterCatCarry.ts
// keep deciding what the cat does. This file only decides how the body gets there.
import { collarOf, collars, initial, type Profile } from '../profile.ts'
import type { Reaction } from './reactions.ts'
import { moods, type Beats, type Clip, type Expression, type Greeting, type Mood, type Pulse, type Wave } from './clips.ts'
import { createRenderer, shadow, type Face, type Fx, type Renderer } from './gl.ts'
import { rgb } from './look.ts'
import type { Size } from './party.ts'
import type { Stance } from './stances.ts'
import { DEG, clamp, dot, size, smooth, wrap, type V3 } from './math.ts'
import { C, FP, FS, H, HEAD, HJ, HK, HP, M, N, SIZE, TL, cat as feline, createRig, type Animal, type PoseName } from './rig.ts'

const UNIT = 38 / 86                       // CSS px per cat unit
const ORIGIN_X = 41 * UNIT                 // ledge origin inside the 38 px mascot box
const REST_YAW = -40 * DEG, REST_HEAD = -9 * DEG
const SLEEP_YAW = -50 * DEG
const BREATH_MS = 4800, BREATH_FPS = 15

type Point = { x: number, y: number }
type Spring = { x: number, v: number }
const spring = (x = 0): Spring => ({ x, v: 0 })
const cream = rgb('#f6efdf'), outline = rgb('#887f82'), dots = rgb('#63575d')

// cubic-bezier(.2,.82,.24,1), the hose curve shared by every joint in reactions.ts
const hose = (() => {
  const bezier = (a: number, b: number, t: number) => 3*a*t*(1-t)**2 + 3*b*t*t*(1-t) + t**3
  const table = Float32Array.from({ length: 65 }, (_, i) => {
    let lo = 0, hi = 1
    for (let k = 0; k < 22; k++) { const mid = (lo+hi)/2; if (bezier(.2,.24,mid) < i/64) lo = mid; else hi = mid }
    return bezier(.82,1,lo)
  })
  return (x: number) => { const p = clamp(x, 0, 1)*64, i = Math.min(63, Math.floor(p)); return table[i] + (table[i+1]-table[i])*(p-i) }
})()

/** The beats around a moment: the last one passed and the next one due. */
function around(beats: Beats, t: number) {
  let i = 0
  while (i < beats.length && beats[i][0]! <= t) i++
  return [beats[i-1], beats[i]] as const
}
/** Value of one column of a beat list. Before the first beat it leaves from rest. */
function at(beats: Beats | undefined, t: number, column: number, base = 0) {
  if (!beats) return base
  const [from, to] = around(beats, t), a = from?.[column] ?? base
  if (!to) return a
  const b = to[column] ?? base, start = from?.[0] ?? 0
  return a === b ? a : a + (b-a)*hose((t-start)/Math.max(1, to[0]!-start))
}
/** The same without the snap: it sets off and arrives gently. */
function gently(beats: Beats, t: number, column: number) {
  const [from, to] = around(beats, t), a = from?.[column] ?? 0, b = to?.[column] ?? a
  return a + (b-a)*smooth(from?.[0] ?? 0, to?.[0] ?? Infinity, t)
}
/** A wave that swells until `full` and dies down from `fade` on, both as parts of its time. */
function swing(wave: Wave | undefined, t: number, full: number, fade: number) {
  if (!wave || t <= wave.at || t >= wave.at+wave.ms) return 0
  const since = t-wave.at, u = since/wave.ms
  return Math.sin(since/1000*Math.PI*2*wave.hz)*wave.power*smooth(0,full,u)*(1-smooth(fade,1,u))
}
/** The last entry of a step list that has begun. */
function current<T>(steps: [number, T][] | undefined, t: number) { return steps?.filter(([ms]) => t >= ms).at(-1)?.[1] }

/** When a clip next changes anything: 0 while it is moving, otherwise ms from its start. */
function nextChange(c: Clip, e: number) {
  let next = c.ms
  const edge = (ms: number) => { if (ms > e && ms < next) next = ms }
  for (const beats of [c.head, c.back, c.ear, c.otherEar, c.paw, c.otherPaw, c.foot, c.pads, c.otherPads, c.tail, c.curl, c.raise, c.eyes, c.worry, c.flick, c.stray, c.puff, c.pupil, c.crane, c.otherFoot, c.go] as (Beats | undefined)[]) {
    const [from, to] = beats ? around(beats, e) : []
    if (!to) continue
    if (to.some((v, k) => k && (v ?? 0) !== (from?.[k] ?? (beats === c.back && k > 3 ? 1 : 0)))) return 0
    edge(to[0]!)
  }
  for (const steps of [c.face, c.near, c.far, c.pose, c.turn, c.lead, c.tongue] as ([number, unknown][] | undefined)[]) for (const [ms] of steps ?? []) edge(ms)
  c.own?.forEach(edge)
  for (const [from, ms] of [...[c.shake, c.kick, c.wag, c.swish, c.scratch].map(wave => wave && [wave.at, wave.ms]), ...c.hop ?? [], c.shed && [c.shed[0], 1200*c.shed[2]]].filter(span => !!span)) {
    if (e >= from && e < from+ms) return 0
    edge(from)
  }
  if (c.charm) edge(c.charm[0])
  return next
}

// Gesture offsets, added on top of the sprung skeleton.
const O = { hx: 0, hy: 1, hr: 2, hyaw: 3, hpitch: 4, bx: 5, broll: 6, bw: 7, bh: 8, earL: 9, foldL: 10, earR: 11, foldR: 12, pawL: 13, pawR: 16, padL: 19, padR: 20, tail: 21, curl: 22, ex: 23, ey: 24, shake: 25, raise: 26, kick: 27, wag: 28, hop: 29, swish: 30, worry: 31, footL: 32, footR: 35, flick: 38, flickTo: 39, stray: 40, ahead: 44, puff: 45, pupil: 46, crane: 47, go: 49, size: 50 }

type Slot = 'task' | 'reaction' | 'greeting' | 'ambient' | 'ear' | 'blink'
type Playing = { clip: Clip, side: number, start: number, from: number, slot: Slot, done?: () => void, reach?: [number, number], rung?: boolean }

export function createStage(el: HTMLElement, animal = feline) {
  let { poses, moves } = animal
  let canvas: HTMLCanvasElement | null = null, renderer: Renderer | null = null, absent = false
  const show = 'show' in el.dataset // in the wardrobe

  let rig = createRig(animal)
  let look = animal.look(initial, false), collar = collars.indexOf(collarOf(initial))
  let visible = false, reduced = false, frame = 0, last = 0, dirty = true
  const value = Float64Array.from(poses.sit), speed = new Float64Array(SIZE), goal = new Float64Array(SIZE), out = new Float64Array(SIZE)
  // Shoulders lead, hips follow, limbs in between.
  const rate = new Float64Array(SIZE)
  for (const [from, k] of [[H,.80], [M,.90], [C,1.04], [N,1.08], [HEAD,1.02], [FS,1.05], [FP,1.12], [HJ,.84], [HK,.90], [HP,.98], [TL,.82]]) rate.fill(k, from)

  let playing: Playing[] = []
  const add = new Float64Array(O.size), o = new Float64Array(O.size), rest = new Float64Array(O.size)
  let cut = false
  /** Which way a trunk faces that cannot twist. */
  const trunk = () => (chest.x+hip.x)/2
  let faced = REST_YAW
  const feet = new Float64Array(4).fill(REST_YAW), steps: ({ from: number, to: number, at: number } | null)[] = [null, null, null, null]
  const chest = spring(REST_YAW), hip = spring(REST_YAW), skull = { yaw: spring(REST_HEAD), pitch: spring() }
  // How much of the attention is on the pointer.
  let heading = REST_YAW, rise = 0, heed = 1
  // The turntable of the wardrobe. It stays where it was let go.
  const view = spring()
  let turning = false, homing = false, turnedAt = 0
  const charm = spring(), squash = spring(), sway = spring(), spin = spring(), tilt = spring(), hang = spring()
  const lids = [moods.open.slice(), moods.open.slice()], gaze = { x: 0, y: 0 }
  // Where a lizard's head was last pointed. It stays there until the pointer has gone far enough, then snaps over.
  const held = { yaw: REST_HEAD, pitch: 0, at: 0 }, uTone = new Float32Array(3)
  const face: Face = { uLid: new Float32Array(8), uIris: new Float32Array(8), uArc: new Float32Array(2), uTongue: 0, uTone }
  let pointer: Point | null = null, caret: Point | null = null, caretUntil = 0
  let behind = false, wantTurn = 0, movedAt = 0, peekSide = 1, looksAt = 0
  let carryLook = { x: 0, y: 0 }, carrying = false, carryQueued = false
  let world: Point | null = null, drift = { x: 0, y: 0 }
  let asleepAt = 0, settledAsleep = false, taps: { at: number, side: number }[] = [], tapSide = 0
  let thinking = false, touch: Point | null = null
  let headBox = { x: 0, y: 43.5 }, tail: V3[] = [], page: { w: number, h: number, x: number, y: number, k: number } | null = null

  const now = () => performance.now()
  const has = (name: string) => el.hasAttribute('data-' + name)
  const css = (name: string) => parseFloat(el.style.getPropertyValue(name)) || 0
  /** The wardrobe lifts the cat by its margin, in px of the page. */
  const lifted = () => parseFloat(el.style.marginBottom) || 0
  /** Page coordinates in cat units. */
  const toCat = (p: Point) => ({ x: (p.x-ORIGIN_X)/UNIT, y: (37-p.y)/UNIT })
  /** From the middle of the head to a point on the page, in CSS px, y down. */
  const fromHead = (p: Point) => [p.x-(ORIGIN_X + headBox.x*UNIT), p.y-(37 - headBox.y*UNIT)]

  function start(clip: Clip, side: number, slot: Slot, done?: () => void) {
    begin(clip, side, slot, done)
    wake()
    return clip.ms
  }
  /** Within a frame, where the clock is already running. */
  function begin(clip: Clip, side: number, slot: Slot, done?: () => void) {
    playing = playing.filter(p => p.slot !== slot && !(animal.drops && p.clip === fidgeting && (slot === 'reaction' || slot === 'greeting')))
    const run: Playing = { clip, side: side < 0 ? -1 : 1, start: now(), from: heading, slot, done }
    if (clip.bat && touch) {
      // Near the fingertip, though never tucked in front of the chest.
      const { x, y } = toCat(touch)
      run.reach = [clamp(x*run.side-3,15,24)/20, clamp(y,24,44)/34]
    }
    playing.push(run)
    cut = dirty = true
  }
  function celebrate(slot: Slot, done: () => void, size?: Size) {
    const { clip, side } = moves.party(size)
    return start(clip, side, slot, done)
  }
  /** Two of the big ones in a row, for a task that took its time. */
  function triumph(done: () => void) {
    return celebrate('reaction', () => { const { clip, side } = moves.party('big'); begin(clip, side, 'reaction', done) }, 'big')
  }

  // The posture of an unfinished task. It gives way to everything else the cat
  // does and is taken up again afterwards, without the fuss of the first time.
  let posture: Stance | null = null, pats = 0
  function attend(t: number) {
    const want = (el.dataset.task ?? null) as Stance | null
    const away = has('carry') || has('napping') || playing.some(p => p.slot === 'reaction' || p.slot === 'greeting') || want !== 'running' && has('affection')
    const next = away ? null : want
    if (next === posture) return
    const was = posture
    posture = next
    window.clearTimeout(timers.knock)
    if (!next) {
      if (was === 'failed' && !away && !reduced) begin(moves.recover(), 1, 'task')
      else { playing = playing.filter(p => p.slot !== 'task'); cut = true }
      return
    }
    const fresh = has('knock')
    if (fresh) { el.removeAttribute('data-knock'); pats = 0 }
    // Whatever it was doing on its own gives way to the task.
    if (playing.some(p => p.clip === fidgeting)) { playing = playing.filter(p => p.clip !== fidgeting); cut = true }
    begin(moves.stance(next, fresh ? 2 : 0), 1, 'task')
    if (reduced) playing.at(-1)!.start = t-1e6
    else stirs()
  }
  function stirs() {
    const ms = moves.patience(posture!, pats)
    if (ms < Infinity) later('knock', ms, knock)
  }
  function knock() {
    if (!posture || !visible) return
    start(moves.stance(posture, 1, true), 1, 'task')
    pats++; stirs()
  }
  function stop(slot: Slot) {
    if (!playing.some(p => p.slot === slot)) return
    playing = playing.filter(p => p.slot !== slot); cut = true; wake()
  }

  // ————— Clock. Nothing runs while hidden, resting frames are not repeated. —————
  const timers = { next: 0, blink: 0, work: 0, retry: 0, knock: 0, fidget: 0 }
  function later(name: keyof typeof timers, ms: number, run: () => void) {
    window.clearTimeout(timers[name])
    timers[name] = window.setTimeout(run, ms)
  }
  function halt() {
    cancelAnimationFrame(frame); frame = 0
    Object.values(timers).forEach(id => window.clearTimeout(id))
  }
  function wake() {
    dirty = true
    if (!visible || absent || frame) return
    window.clearTimeout(timers.next)
    frame = requestAnimationFrame(tick)
  }
  function tick(t: number) {
    frame = 0
    // winterCatCarry owns the clock while the cat is in the air, so the picture
    // is painted in the same frame as the coordinate it posts.
    if (!visible || absent || carrying) return
    // A 120 Hz display does not make a 38 px cat smoother.
    if (last && t-last < 1000/75 || render(t)) { frame = requestAnimationFrame(tick); return }
    if (settledAsleep && !reduced) { later('next', 1000/BREATH_FPS, wake); return }
    last = 0
    // Something is due later: a released caret or a look over the shoulder.
    const due = Math.min(...playing.map(p => p.start+nextChange(p.clip, t-p.start)), ...[looksAt, caretUntil].filter(ms => ms > t))
    if (due < Infinity) later('next', due-t+8, wake)
  }
  function carried() {
    if (carryQueued) return
    carryQueued = true
    // After the carry callback has written its pose, still inside its frame.
    queueMicrotask(() => { carryQueued = false; if (visible && !absent && carrying) render(now()) })
  }
  function blink() {
    window.clearTimeout(timers.blink)
    if (!visible || reduced) return
    later('blink', 3600 + Math.random()*2600, () => {
      if (!has('napping') && !playing.some(p => p.clip.face && p.slot !== 'task')) start(posture ? { ms: 110, face: [[0,'rest']] } : { ms: 190, face: [[0,'rest'],[95,'rest'],[110,'open']] }, 1, 'blink')
      blink()
    })
  }
  /** Now and then, while nothing else goes on, something of its own. */
  let fidgeting: Clip | null = null
  function fidget() {
    window.clearTimeout(timers.fidget)
    if (!visible || reduced || !moves.fidget) return
    later('fidget', 5200 + Math.random()*5200, () => {
      if (!moves.fidget) return // it has turned into another animal since
      if (!playing.length && !el.matches('[data-carry],[data-napping],[data-reaction],[data-greeting],[data-play],[data-task],[data-typing]')) start(fidgeting = moves.fidget(), Math.random() < .5 ? -1 : 1, 'ambient')
      fidget()
    })
  }
  function work() {
    window.clearTimeout(timers.work)
    if (!visible || reduced || !has('paw-at-status')) return
    if (!el.matches('[data-play],[data-greeting],[data-carry],[data-napping],[data-reaction],[data-task=waiting],[data-task=failed]')) start(moves.pulses.work, -1, 'ambient')
    later('work', 8200, work)
  }

  // ————— One frame —————
  function settle(t: number) {
    const held = has('held'), gripping = has('grip'), falling = has('falling') && !gripping, napping = has('napping')
    let name: PoseName = held ? 'held' : gripping ? 'grip' : falling ? 'fall' : napping ? 'sleep' : 'sit', turn: number | null = null, lead: number | null = null, reading = false, own = false
    if (name === 'sit' || napping) for (const { clip, side, start, from } of playing) {
      name = current(clip.pose, t-start) ?? name
      const to = current(clip.turn, t-start)
      if (to !== undefined) turn = to === null ? to : to*(clip.oneWay ? 1 : side)*DEG + (clip.spin ? from : 0)
      lead = current(clip.lead, t-start) ?? null
      if (lead !== null && clip.spin) lead *= side
      reading ||= !!clip.caret
      own ||= !!clip.own && t-start >= clip.own[0] && t-start < clip.own[1]
    }
    return { held, gripping, falling, napping, name, turn, lead, reading, own, air: held || gripping || falling, sleeping: name === 'sleep', lying: name === 'belly' || name === 'hug' }
  }
  type State = ReturnType<typeof settle>

  function springTo(state: Spring, to: number, w: number, z: number, dt: number) {
    if (reduced) { state.x = to; state.v = 0; return }
    const n = Math.max(1, Math.ceil(dt/.008)), h = dt/n
    for (let i = 0; i < n; i++) { state.v += ((to-state.x)*w*w - 2*z*w*state.v)*h; state.x += state.v*h }
  }

  /** Paints the cat as it is at `t` and tells whether it is still moving. */
  function render(t: number) {
    const dt = last ? clamp((t-last)/1000, 1/480, .1) : 1/60
    last = t; dirty = false
    if (reduced) playing = playing.filter(p => p.slot === 'task')
    attend(t)
    const s = settle(t), { air, sleeping } = s
    let energy = Math.max(body(dt, s), gestures(t, dt), glide(dt), aim(t, dt, s), ornaments(dt, air))
    compose(t, dt, s)

    const angle = air ? parseFloat(el.style.rotate) || 0 : 0
    const [tx, ty = 0] = (el.style.translate || '0px 0px').split(' ').map(n => parseFloat(n) || 0)
    const [px, py = .5] = air && el.style.transformOrigin ? el.style.transformOrigin.split(' ').map(n => parseFloat(n)/100) : [.5, .5]
    const root = {
      chest: view.x + (animal.encase ? trunk() : chest.x) + spin.x + o[O.hyaw]*DEG*(animal.neck ? 0 : .16), hip: view.x + (animal.encase ? trunk() : hip.x) + spin.x*.8 - o[O.swish]*1.6*DEG, feet: feet.map(yaw => view.x + yaw),
      x: tx/UNIT + o[O.go], y: (lifted()/(page?.k ?? 1)-ty)/UNIT + Math.max(0, o[O.hop]), roll: -angle, px: px*86-41, py: 84-py*84,
      sway: sway.x + o[O.wag], shake: o[O.shake], tail: (o[O.tail]*1.15 - (air ? css('--tail-swish') : 0))*DEG, curl: o[O.curl], raise: clamp(o[O.raise],0,1),
      drift: reduced ? { x: 0, y: 0 } : drift,
    }
    drift = { x: 0, y: 0 }
    // A gesture may look further round, but not so far that the face is gone.
    const turned = animal.neck ? Infinity : Math.max(35*DEG, Math.abs(skull.yaw.x))
    // Ears sit a touch lower on a sleeping or falling cat.
    const droop = (s.napping ? .10 : has('falling') ? .22 : 0) + Math.abs(o[O.shake])*.012
    // Soft ears are flung the way the head goes.
    const { swing = 1 } = animal.ear, flap = animal.ear.folded ? o[O.shake]*.028 : 0
    const head = {
      yaw: view.x + clamp(skull.yaw.x + (o[O.hx]*1.7+o[O.hyaw])*DEG, -turned, turned) + spin.x*.6, pitch: skull.pitch.x + (-o[O.hy]*.7+o[O.hpitch])*DEG,
      roll: tilt.x - (o[O.hr] + o[O.shake]*1.15 + o[O.swish]*.9)*DEG,
      ears: [o[O.earL]*DEG*swing + droop + flap, o[O.foldL]*swing, o[O.earR]*DEG*swing + droop - flap, o[O.foldR]*swing],
    }
    const hind = s.held ? .35 : 0
    // Something that clings rolls its tail up tight while held. Only then: even adding nothing turns a −0 into a 0, and
    // the cat would not be quite the same cat.
    if (animal.clings) {
      springTo(hang, s.held ? 1 : 0, 11, .5, reduced ? 1 : dt)
      root.curl += animal.clings*clamp(hang.x, 0, 1.1)
    }
    const cat = rig.build(out, root, head, {
      collar, bell: charm.x - angle*.4, bow: -Math.abs(charm.x)*.35 + charm.x*.15, scarf: charm.x*1.2 - angle*.5,
      pads: [o[O.padL], o[O.padR], hind, hind], flick: o[O.flick], flickTo: o[O.flickTo], ahead: o[O.ahead], puff: o[O.puff], open: Math.min(1, Math.abs(face.uTongue)),
    }, reduced ? 0 : dt, air ? .55 : sleeping ? .35 : 0, (measured()?.k ?? 1) > 2)
    headBox = { x: cat.head[0], y: cat.head[1] }; tail = cat.tail
    energy = Math.max(energy, cat.energy*.07, expression(t, dt, s, cat.axes))
    paint(t, cat, s, root)

    settledAsleep = sleeping && (settledAsleep || energy < .35 && !playing.length && t-asleepAt > 2600)
    if (reduced) return false
    const acting = playing.some(p => !nextChange(p.clip, t-p.start))
    return acting || !settledAsleep && (taps.length > 0 || energy > .045 || steps.some(step => step) || dirty)
  }

  /** The skeleton follows its pose, one spring per channel. */
  function body(dt: number, s: State) {
    const target = poses[s.name]
    if (s.held) {
      const long = clamp(((css('--body-y') || 1) - 1)/.4, 0, 1.12)
      for (let i = 0; i < SIZE; i++) goal[i] = poses.fall[i] + (poses.held[i]-poses.fall[i])*long
    } else {
      const upright = s.name === 'sit' ? rise : 0
      for (let i = 0; i < SIZE; i++) goal[i] = target[i] + (poses.stand[i]-target[i])*upright*(i < TL ? .62 : .2)
    }
    if (s.name === 'sit') {
      // Seen from the side the back is one round arc, from the shoulders to the tail.
      // Chest and neck stay where they are: the collar hangs there, right under the chin.
      const k = animal.arch*smooth(.70, .97, Math.abs(Math.sin(view.x + hip.x)))
      goal[M+1] -= 3*k; goal[M+2] -= 2*k; goal[H+1] += k; goal[H+2] += .5*k
    }
    if (s.name === 'hug' && touch && !animal.fleece) {
      // One paw above the pointer, one below. The legs of a sheep are too short for that.
      const at = toCat(touch), x = clamp(at.x,-16,14), y = clamp(at.y,16,40)
      goal[FP] = x-2; goal[FP+1] = y-5; goal[FP+3] = x+2; goal[FP+4] = y+6
    }
    if (reduced) { value.set(goal); speed.fill(0); return 0 }
    const omega = s.held ? 17 : s.gripping ? 24 : s.falling ? 22 : s.sleeping ? 3.4 : s.name === 'crouch' ? 17 : s.name === 'sit' ? 14 : 13
    const zeta = s.sleeping ? .92 : s.held ? .62 : .56, n = Math.max(1, Math.ceil(dt/.008)), h = dt/n
    // A tail on its way up leaves with its tip first, on its way down with its root, and so goes around the body and not through it.
    let climb = 0
    if (!animal.tail.points) for (let i = TL+4; i < SIZE; i += 3) climb += goal[i]-value[i]
    climb = clamp(climb/12, -1, 1)*.75
    let energy = 0
    for (let i = 0; i < SIZE; i++) {
      const w = omega*rate[i]*(climb && i >= TL ? 1 + climb*(Math.floor((i-TL)/3)/3.5 - 1) : 1), k = w*w, c = 2*zeta*w
      let x = value[i], v = speed[i]
      for (let j = 0; j < n; j++) { v += ((goal[i]-x)*k - v*c)*h; x += v*h }
      value[i] = x; speed[i] = v
      energy = Math.max(energy, Math.abs(v)*.12 + Math.abs(goal[i]-x))
    }
    return energy
  }

  /** Sums up every clip that plays. One cut short eases out instead of jumping. */
  function gestures(t: number, dt: number) {
    add.fill(0)
    const ended = playing.filter(p => t-p.start >= p.clip.ms)
    if (ended.length) { playing = playing.filter(p => !ended.includes(p)); cut = true }
    for (const p of playing) {
      const c = p.clip, e = t-p.start, m = p.side
      add[O.hx] += at(c.head,e,1)*m; add[O.hy] += at(c.head,e,2); add[O.hr] += at(c.head,e,3)*m; add[O.hyaw] += at(c.head,e,4)*m; add[O.hpitch] += at(c.head,e,5)
      add[O.bx] += at(c.back,e,1)*m; add[O.broll] -= at(c.back,e,3)*m; add[O.bw] += at(c.back,e,4,1)-1; add[O.bh] += at(c.back,e,5,1)-1
      add[O.tail] += at(c.tail,e,1)*m; add[O.curl] += at(c.curl,e,1); add[O.raise] += at(c.raise,e,1)
      add[O.ex] += at(c.eyes,e,1)*m; add[O.ey] += at(c.eyes,e,2); add[O.worry] += at(c.worry,e,1)
      if (c.flick) { add[O.flick] += at(c.flick,e,1); add[O.flickTo] += at(c.flick,e,2)*m; add[O.ahead] += at(c.flick,e,3) }
      if (c.puff) add[O.puff] += at(c.puff,e,1)
      if (c.pupil) add[O.pupil] += at(c.pupil,e,1)
      if (c.crane) { add[O.crane] += gently(c.crane,e,1); add[O.crane+1] += gently(c.crane,e,2) }
      if (c.go) add[O.go] += at(c.go,e,1)*m
      // The near eye is the one on the side of the touch.
      if (c.stray) for (const eye of [0, 1]) { const from = (m > 0 ? eye : 1-eye)*2; add[O.stray+eye*2] += at(c.stray,e,from+1)*m; add[O.stray+eye*2+1] += at(c.stray,e,from+2) }
      for (const [dir, ear, paw, pads, foot] of [[m, c.ear, c.paw, c.pads, c.foot], [-m, c.otherEar, c.otherPaw, c.otherPads, c.otherFoot]] as const) {
        const [lobe, hand, pad, hind] = dir < 0 ? [O.earL, O.pawL, O.padL, O.footL] : [O.earR, O.pawR, O.padR, O.footR], up = -at(paw,e,2), [far, high] = p.reach ?? [1, 1]
        add[lobe] += at(ear,e,1); add[lobe+1] += at(ear,e,2)
        add[hand] += at(paw,e,1)*dir*far; add[hand+1] += up*high; add[hand+2] += at(paw,e,5) + Math.max(0,up)*.16
        add[pad] += at(pads,e,1)
        if (foot) { const beat = swing(c.scratch,e,.1,.85); add[hind] += at(foot,e,1)*dir; add[hind+1] += beat-at(foot,e,2); add[hind+2] += at(foot,e,5)+beat*.6 }
      }
      add[O.shake] += swing(c.shake,e,.16,.45); add[O.kick] += swing(c.kick,e,.12,.85); add[O.wag] += swing(c.wag,e,.12,.85)*m
      if (c.swish) { add[O.swish] += swing(c.swish,e,.16,.72)*m; const whip = 10*swing(c.swish,e-50,.16,.72)*m; add[O.tail] -= whip < 0 ? whip*(animal.tail.inward ?? 1) : whip }
      for (const [at, ms, high] of c.hop ?? []) if (e > at && e < at+ms) { const u = (e-at)/ms; add[O.hop] += 4*u*(1-u)*high }
      if (c.charm && e >= c.charm[0] && !p.rung) { p.rung = true; charm.v += 9*c.charm[1]*m }
    }
    for (const p of ended) p.done?.()
    // A head that went all the way round is back where it was. It must not unwind.
    if (animal.neck && cut) o[O.hyaw] -= Math.round((o[O.hyaw]-add[O.hyaw])/360)*360
    let energy = 0
    const fade = reduced ? 0 : Math.exp(-dt/.085)
    for (let i = 0; i < O.size; i++) {
      rest[i] = (cut ? o[i]-add[i] : rest[i])*fade
      o[i] = add[i]+rest[i]
      if (Math.abs(rest[i]) > .02) energy = Math.max(energy, Math.abs(rest[i]))
    }
    cut = false
    return energy
  }

  /** A page that moves drags hips, limbs, tail and collar behind it. */
  function ornaments(dt: number, air: boolean) {
    springTo(charm, 0, 14, .16, dt); springTo(squash, 0, 20, .34, dt)
    const pull = air ? 1 : .35
    if (!reduced) { sway.v -= drift.x*9*pull; charm.v -= drift.x*.05; spin.v += drift.x*.055*pull }
    springTo(sway, 0, 9.5, .30, dt); springTo(spin, 0, 7, .42, dt)
    sway.x = clamp(sway.x, -13, 13); spin.x = clamp(spin.x, -1.15, 1.15)
    return Math.max(Math.abs(charm.x)*3, Math.abs(charm.v)*.2, Math.abs(squash.x)*8, Math.abs(sway.x), Math.abs(sway.v)*.1, Math.abs(spin.x)*6)
  }

  /** Skeleton plus gestures, breath, steps and what the carry controller asks for. */
  function compose(t: number, dt: number, s: State) {
    out.set(value)
    const wide = 1 + o[O.bw] - squash.x*.35, tall = 1 + o[O.bh] + squash.x*.8, half = (1+tall)/2, hx = o[O.hx], hy = -o[O.hy]
    for (const [j, k, high] of [[H,0,tall], [M,.35,tall], [C,.75,tall], [N,1,half]]) {
      out[j+1] *= high; out[j+3] *= wide
      out[j] += o[O.bx]*k + o[O.broll]*DEG*out[j+1]
    }
    out[HEAD] += hx + o[O.bx]; out[HEAD+1] += hy + value[N+1]*(half-1)*.8; out[N] += hx*.5; out[N+1] += hy*.5; out[C] += hx*.18; out[C+1] += Math.min(0,hy)*.22
    const far = o[O.crane], up = o[O.crane+1]
    if (far || up) { out[HEAD+2] += far; out[HEAD+1] += up; out[N+2] += far*.5; out[N+1] += up*.5 }
    for (const i of [0, 4]) { out[FS+i] += o[O.bx]*.7 + hx*.18; out[FS+i+1] *= tall; out[HJ+i+1] *= tall }
    if (animal.limbs) {
      // One that sits on its own round bottom stays on top of the ledge, however flat it is pressed, and never swells out through its own face.
      const sunk = s.air ? 0 : Math.max(0, out[H+3]-out[H+1]-.8)
      for (const j of [H, M, C, N, HEAD, FS, FS+4]) out[j+1] += sunk
      out[HEAD+1] = Math.max(out[HEAD+1], out[N+1]+4.4)
      if (animal.stout) {
        // Looking down it pushes its head forward, or its chin would go into its chest.
        const nod = Math.max(0, (o[O.hy]*.7-o[O.hpitch])*DEG - skull.pitch.x), side = Math.cos(skull.yaw.x-chest.x + (o[O.hx]*1.7+o[O.hyaw])*DEG)
        out[HEAD+2] += 20*Math.sin(Math.min(nod,.6))*Math.max(0,side)
      }
      out[C+3] = Math.min(out[C+3], out[HEAD+2]+17.6-out[C+2]); out[N+3] = Math.min(out[N+3], out[HEAD+2]+15.6-out[N+2])
    }
    const since = t-asleepAt-2850
    if (s.sleeping && !reduced && since > 0) {
      const p = since%BREATH_MS/BREATH_MS, breath = p < .39 ? smooth(0,.39,p) : 1-smooth(.39,.94,p)
      for (const [j, k] of [[H,.75], [M,1]]) { out[j+1] += 2.3*breath*k; out[j+3] += .75*breath*k }
      out[C+1] += .7*breath; out[HJ+1] += .8*breath; out[HJ+5] += .8*breath
    }
    paws(t, dt, s)
    for (const [i, foot] of [[0, O.footL], [1, O.footR]]) for (const k of [0, 1, 2]) if (o[foot+k]) { out[HP+i*3+k] += o[foot+k]; out[HK+i*4+k] += o[foot+k]*.55 }
    const push = o[O.kick]
    if (push) for (const [i, k] of [[0, push], [1, -push]]) { out[HP+i*3] += k*7; out[HP+i*3+2] += k*3; out[HK+i*4] += k*3 }
    const swish = o[O.swish]
    if (swish) {
      for (const [i, k] of [[H,1], [M,.55], [C,-.15], [N,-.25], [HEAD,-.35], [HJ,.9], [HJ+4,.9], [HK,.45], [HK+4,.45]]) out[i] += swish*k
      out[TL] += swish
    }
    if (animal.paddle && s.air && !reduced) {
      // Each leg against the one beside it, in bouts. On a wall they run in place.
      const beat = t/1000*Math.PI*2*(s.held ? 2.5 : 4), much = animal.paddle*(s.held ? .35+.65*smooth(-.2,.6,Math.sin(t/780)) : 1)
      for (const [i, phase] of [[0, 0], [1, Math.PI]]) for (const [at, late] of [[FP+i*3, 0], [HP+i*3, 2]]) {
        const u = beat+phase+late
        out[at+1] += Math.max(0,Math.sin(u))*7*much; out[at+2] += s.gripping ? 0 : Math.cos(u)*6*much
      }
    }
    if (s.held || s.falling) {
      const y = (name: string) => parseFloat(el.style.getPropertyValue(name).split(' ')[1]) || 0
      const kick = s.held ? clamp((y('--hind-r')-y('--hind-l'))/4, -1, 1) : 0, l = Math.max(0,kick), r = Math.max(0,-kick)
      out[FP] += kick*2.2; out[FP+3] += kick*2.2; out[FP+1] -= l*5; out[FP+4] -= r*5
      out[HP+1] += l*7; out[HP+4] += r*7; out[HP+2] += kick*6; out[HP+5] -= kick*6
      out[HK+1] += l*4; out[HK+5] += r*4
    }
    if (s.gripping) {
      // The two holds slip in turn, each dragging its shoulder along.
      const l = css('--grip-l'), r = css('--grip-r')
      out[FP+4] -= l*1.1; out[FP+1] -= r*1.1; out[FS+5] -= l*.5; out[FS+1] -= r*.5; out[C] += (r-l)*.28; out[H] += (l-r)*.5
      out[HP+1] -= l*.8; out[HP+4] -= r*.8
    }
  }

  /** The turntable runs out on its own and comes to rest at the front if it ends up close. */
  function glide(dt: number) {
    if (turning) return 0
    view.x = wrap(view.x)
    if (homing || Math.abs(view.v) < 1 && Math.abs(view.x) < 16*DEG) { springTo(view, 0, 9, 1, dt); return Math.max(Math.abs(view.x)*20, Math.abs(view.v)*2) }
    view.v *= Math.exp(-dt/.28); view.x += view.v*dt
    return Math.abs(view.v)*2
  }

  // ————— Attention: eyes first, then skull, then shoulders, hips and feet —————
  function aim(t: number, dt: number, s: State) {
    const target = t < caretUntil ? caret : pointer, carried = has('carry')
    const away = Math.abs(wrap(chest.x)), idle = away > 110*DEG && t-movedAt > 1100
    const [restYaw, restHead] = animal.rest ? [animal.rest[0]*DEG, animal.rest[1]*DEG] : [REST_YAW, REST_HEAD]
    let want = restHead, pitch = 0, body = restYaw, eager = false
    looksAt = 0
    if (s.held && animal.carried) { body = (animal.carried[0] + carryLook.x*12)*DEG; want = (animal.carried[1] + carryLook.x*24)*DEG; pitch = -Math.max(0,carryLook.y)*13*DEG }
    else if (s.held || s.falling) { body = (-14 + carryLook.x*16)*DEG; want = body*.5 + carryLook.x*34*DEG; pitch = -Math.max(0,carryLook.y)*13*DEG }
    else if (s.gripping) { const way = chest.x < 0 ? -1 : 1; body = Math.PI*way; want = body - way*(98 + carryLook.x*8)*DEG; pitch = -.30*carryLook.y - .02 }
    else if (s.sleeping) { body = animal.nap ? animal.nap[0]*DEG : SLEEP_YAW; want = animal.nap ? animal.nap[1]*DEG : SLEEP_YAW + 20*DEG; pitch = (animal.nap?.[2] ?? -5)*DEG }
    else if (s.lying) { body = 0; want = 6*DEG; pitch = -.04 }
    else if (s.reading && caret) {
      // Low over the ledge. The face stays in sight, however far away the cursor is.
      const way = Math.atan2(fromHead(caret)[0], 34)
      body = clamp(way, -52*DEG, 52*DEG); want = clamp(way, -62*DEG, 62*DEG); pitch = -15*DEG
    }
    else if (s.own) {
      // Stays as it sits, unless its back is turned.
      if (target && !show) body = clamp(wrap(heading), -60*DEG, 60*DEG)
      want = (s.turn ?? body)*.225
      if (show) want -= view.x
    }
    else if (target && !reduced && !s.napping) {
      const [dx, dy] = fromHead(target)
      // Screen to space. A pointer beside the cat is level with it. Only one that
      // came around the side and rose past the ears is treated as being behind.
      if (show) behind = false
      else if (behind ? dy > -20 : dy < -32 && Math.abs(dx) > 26 && away > 40*DEG) behind = !behind
      const depth = behind ? Math.max(-120, 26 + (dy+20)*1.35) : show ? 90 : 34
      want = Math.atan2(dx, depth)
      pitch = clamp(Math.atan2(-dy, Math.hypot(dx, Math.max(30, Math.abs(depth)))), -34*DEG, 40*DEG)*(behind ? .35 : 1)
      body = want - Math.sign(wrap(want))*20*DEG
      eager = !show
      // On show it keeps its seat, and its face never turns away for good.
      if (show) { body = restYaw; want = clamp(want, -30*DEG, 30*DEG)-view.x }
      // Back turned and nothing moves: check over the shoulder now and then.
      if (idle) { want = chest.x + peekSide*98*DEG; pitch = .04 }
      else if (behind) looksAt = movedAt + 1150
    }
    if (s.turn !== null) body = s.turn
    // The head comes back to the pointer unhurried.
    heed = reduced || !target ? 1 : s.own ? 0 : heed > .98 ? 1 : heed + (1-heed)*(1-Math.exp(-dt/.28))
    if (s.lead !== null) want = body + s.lead*DEG
    springTo(tilt, s.lying ? 64*DEG : 0, s.lying ? 12 : 14, .62, dt)

    // Shoulders only join in once the neck would have to work for it.
    const [before, most] = animal.neck ?? [58, 102], strain = Math.abs(wrap(want-chest.x)), follow = () => { heading = chest.x + wrap(body-chest.x) }
    if (!eager || s.turn !== null || carried) { follow(); wantTurn = 0 }
    else if (strain > before*DEG && !idle) {
      wantTurn ||= t
      if (t-wantTurn > 130) follow()
      else looksAt = Math.max(looksAt, wantTurn+140)
    } else if (strain < (before-18)*DEG) wantTurn = 0
    if (reduced) {
      for (const [state, to] of [[chest, heading], [hip, heading], [skull.yaw, want], [skull.pitch, pitch]] as const) springTo(state, to, 0, 0, dt)
      feet.fill(heading)
      return 0
    }
    const rapid = s.gripping ? 24 : s.falling ? 20 : s.lead !== null ? 13 : s.held ? 7 : s.sleeping ? 2.8 : 8.2
    springTo(chest, heading, rapid, s.falling || s.gripping ? .9 : .74, dt); springTo(hip, chest.x, rapid*1.35/(animal.lag ?? 1), .78, dt)
    // Half rise while the feet have to walk around. It keeps the haunches clear of the ledge.
    // A lizard's hips trail on purpose (`lag`): it bends round low instead of getting up.
    const up = animal.lag ? 0 : clamp((Math.abs(heading-hip.x)-.30)*1.5, 0, 1)
    rise += (up-rise)*(1-Math.exp(-dt*(up > rise ? 14 : 5)))
    // Going through the back of the neck is never the short way.
    let snap = false
    if (animal.darts && target && !s.own && s.lead === null && !s.sleeping && !carried && !idle) {
      const off = Math.max(Math.abs(wrap(want-held.yaw)), Math.abs(pitch-held.pitch)*1.4)
      if (off > 15*DEG || (off > 3*DEG && t-held.at > 1100)) { held.yaw = want; held.pitch = pitch; held.at = t }
      want = held.yaw; pitch = held.pitch; snap = t-held.at < 280
    } else { held.yaw = want; held.pitch = pitch }
    const limited = chest.x + clamp(wrap(want-chest.x), -most*DEG, most*DEG), quick = snap ? 26 : s.sleeping ? 3 : s.gripping || s.lead !== null ? 20 : carried ? 9 : s.own ? 8 : 4+9*heed
    springTo(skull.yaw, limited, quick, snap ? .84 : .70, dt); springTo(skull.pitch, pitch, quick, snap ? .86 : .72, dt)
    skull.yaw.x = chest.x + clamp(skull.yaw.x-chest.x, -(most+10)*DEG, (most+10)*DEG)
    const energy = Math.max(Math.abs(heading-hip.x)*14, Math.abs(chest.v)*3, Math.abs(limited-skull.yaw.x)*12, Math.abs(skull.yaw.v)*2, Math.abs(pitch-skull.pitch.x)*12, Math.abs(skull.pitch.v)*2, Math.abs(tilt.v)*3, rise > .01 ? rise*4 : 0)
    // Keep numbers near zero after a full circle.
    if (Math.abs(chest.x) > 2*Math.PI && Math.abs(chest.v) < .4) {
      const turn = chest.x-wrap(chest.x)
      for (const state of [chest, hip, skull.yaw]) state.x -= turn
      held.yaw -= turn
      heading -= turn
      faced -= turn
      feet.forEach((_, i) => { feet[i] -= turn })
      for (const step of steps) if (step) { step.from -= turn; step.to -= turn }
    }
    return energy
  }

  // Feet stay where they are until the body has turned away from them, then step
  // in diagonal pairs. Key presses borrow the two front ones.
  function paws(t: number, dt: number, s: State) {
    const turned = trunk()-faced, tucked = animal.encase && ['catch', 'sleep', 'mope'].includes(s.name)
    faced += turned
    const lift = [0, 0, 0, 0], circling = playing.some(p => p.clip.spin && t-p.start < p.clip.turn!.at(-1)![0])
    for (let i = 0; i < 4; i++) {
      const above = animal.encase ? trunk() : i < 2 ? chest.x : hip.x
      // Inside a shell they go round with it, at any speed.
      if (tucked && !reduced) { feet[i] += turned + (above-turned-feet[i])*(1-Math.exp(-dt*14)); steps[i] = null; continue }
      // In a stretch the front paws slide out side by side.
      const slides = s.name === 'bow' && i < 2
      if (s.air || s.sleeping || s.lying || slides || reduced) { feet[i] += (above-feet[i])*(reduced ? 1 : 1-Math.exp(-dt*(s.air ? 22 : slides ? 12 : 6))); steps[i] = null; continue }
      const to = above*.7+heading*.3, turning = Math.abs(heading-hip.x) > .12
      if (animal.trots && circling) {
        // In step with the body, one diagonal pair at a time. Legs that come out of wool are hardly lifted: the hooves would vanish in it.
        feet[i] += (above-feet[i])*(1-Math.exp(-dt*34)); steps[i] = null
        lift[i] = Math.max(0, Math.sin(t/62 + (i === 0 || i === 3 ? 0 : Math.PI)))*(animal.fleece ? 1 : 6)
        continue
      }
      if (!steps[i] && Math.abs(to-feet[i]) > (turning ? .36 : .07) && !steps.some((step, j) => step && j !== i && j !== 3-i)) steps[i] = { from: feet[i], to, at: t }
      const step = steps[i]
      if (!step) continue
      const u = clamp((t-step.at)/165, 0, 1), far = step.to-step.from
      feet[i] = step.from + far*smooth(0,1,u)
      lift[i] = Math.sin(u*Math.PI)*Math.min(7, 2+Math.abs(far)*7)
      if (u >= 1) steps[i] = null
    }
    for (const i of [0, 1]) {
      const j = FP+i*3, a = i ? O.pawR : O.pawL, raise = clamp(o[a+1],0,40)
      out[j] += o[a]; out[j+1] += o[a+1] + lift[i]; out[j+2] += o[a+2] + lift[i]*.25
      out[HP+i*3+1] += lift[2+i]; out[HK+i*4+1] += lift[2+i]*.5
      // A raised arm brings its shoulder along.
      out[FS+i*4+1] += raise*.16; out[FS+i*4+2] += raise*.10
    }
    taps = taps.filter(tap => t-tap.at < 170)
    for (const tap of taps) {
      const u = (t-tap.at)/170, j = FP+tap.side*3, wave = Math.sin(u*Math.PI)
      out[j+1] += 11*(u < .45 ? smooth(0,.45,u) : 1-smooth(.45,.8,u)); out[j+2] += 6*wave
      out[HEAD+1] -= 2.4*wave; out[C] += 1.5*(tap.side ? -1 : 1)*wave
    }
  }

  /** The newest expression wins, reactions before greetings before the rest. */
  function moodOf(t: number, s: State, side: number) {
    let mood: Mood = s.napping ? 'rest' : s.air ? 'alert' : has('typing') ? 'track' : 'open', best = -Infinity
    for (const p of playing) for (const steps of [p.clip.face, side === p.side ? p.clip.near : p.clip.far] as (Expression[] | undefined)[]) {
      const next = current(steps, t-p.start), rank = p.start + (p.slot === 'reaction' ? 1e6 : p.slot === 'greeting' ? 5e5 : 0)
      if (next && rank > best) { best = rank; mood = next }
    }
    return mood
  }
  function expression(t: number, dt: number, s: State, axes: V3[]) {
    const ease = (seconds: number) => reduced ? 1 : 1-Math.exp(-dt/seconds)
    // Pupils work in skull space: whatever the head has not covered yet, the eyes do.
    const target = t < caretUntil || s.reading ? caret : pointer
    let dir: V3 = [0, 0, 1]
    if (has('carry')) dir = [carryLook.x*.9, -carryLook.y*.5, .8]
    else if (target && !reduced && !s.napping && !s.own) { const [dx, dy] = fromHead(target); dir = [dx, -dy, behind ? -40 : 30] }
    const [lx, ly] = axes.map(axis => dot(axis, dir)/(size(dir) || 1)), reach = Math.hypot(lx, ly) || 1, amount = Math.min(1, reach*1.5)/reach
    const gx = lx*amount*3.0 + o[O.ex]*1.1, gy = ly*amount*2.7 - o[O.ey]*1.1
    gaze.x += (gx-gaze.x)*ease(.034); gaze.y += (gy-gaze.y)*ease(.034)
    let energy = Math.max(Math.abs(gx-gaze.x), Math.abs(gy-gaze.y)), tongue = 0
    face.uWorry = clamp(o[O.worry],0,1)
    // Eyes on the sides of the head: the far one goes out of sight as the face turns.
    const facing = Math.atan2(axes[2][0], axes[2][2]), away = Math.abs(facing)
    face.uFacing = Math.sign(facing)*.95*smooth(.12,1.5,away)*(1-smooth(1.9,2.7,away))
    if (animal.tones) {
      // Slowly, the way a chameleon's skin goes: darker at work, grey after a failure, bright when it is glad.
      const glad = posture === 'done' || playing.some(p => p.slot === 'reaction' || p.slot === 'greeting') || has('petted') || has('affection')
      const goal = [posture === 'running' && !glad ? .6 : 0, posture === 'failed' ? 1 : 0, glad && posture !== 'failed' ? 1 : 0]
      for (let i = 0; i < 3; i++) { uTone[i] += (goal[i]-uTone[i])*ease(.7); energy = Math.max(energy, Math.abs(goal[i]-uTone[i]) > .01 ? .2 : 0) }
    }
    for (const p of playing) tongue = current(p.clip.tongue, t-p.start) ?? tongue
    if (animal.jaw || tongue < 0 || face.uTongue < 0) {
      // The jaw takes a moment, the cat's tongue does not.
      // A lick, from 2 to 3, starts and ends with the mouth shut and never passes through a laugh.
      if (tongue >= 2 && face.uTongue < 2) face.uTongue = 2
      else if (tongue < 2 && face.uTongue > 2.04) tongue = 2
      else if (face.uTongue >= 2 && tongue < 2) face.uTongue = 0
      const to = animal.jaw ? tongue : Math.min(0,tongue), d = to-face.uTongue
      face.uTongue = Math.abs(d) < .02 ? to : face.uTongue + d*ease(animal.jaw ? .045 : .075)
      energy = Math.max(energy, Math.abs(d))
    } else face.uTongue = tongue
    lids.forEach((lid, i) => {
      const mood = moodOf(t, s, i ? 1 : -1), want = moods[mood]
      want.forEach((to, k) => {
        const d = to-lid[k]
        lid[k] += d*ease(k < 4 ? .030 : .055)
        energy = Math.max(energy, Math.abs(d))
      })
      const [wide, upper, lower, open, irisX, irisY] = animal.eye(lid, o[O.pupil])
      if (!want[3]) face.uArc[i] = mood === 'smile' ? -1 : 1
      face.uLid.set([wide*1.12, upper*1.12, lower*1.12, open], i*4)
      // Keep the pupil inside narrowed lids.
      const top = Math.max(.6, upper-irisY*.35), low = Math.max(.6, lower-irisY*.35), centre = (Math.min(upper,7.8)-Math.min(lower,7.8))*.5
      face.uIris.set([gaze.x*1.05 + o[O.stray+i*2], clamp(gaze.y*1.05 + o[O.stray+i*2+1] + centre*.5, -low, top), irisX*1.14, irisY*1.14], i*4)
    })
    return energy
  }

  /** Where the pet is on its page. Reading the layout is only needed again after that was resized. */
  function measured() {
    if (!page && canvas) {
      const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight, k = el.offsetWidth/38 || 1
      page = { w, h, x: el.offsetLeft+ORIGIN_X*k, y: h-el.offsetTop-el.offsetHeight-lifted(), k }
    }
    return page
  }
  const stroke = (x: number, y: number, r: number, color: number[], alpha = 1, x2 = x, y2 = y): Fx => ({ uSeg: [x, y, x2, y2], uR: r, uSoft: 0, uTint: [...color, alpha] })
  function paint(t: number, cat: ReturnType<typeof rig.build>, s: State, root: Point) {
    const page = measured()
    if (!page || !renderer) return
    const under: Fx[] = [], over: Fx[] = []
    if (!s.air) {
      const half = s.lying ? 24 : s.sleeping || s.name === 'bow' || s.name === 'peer' ? 15 : 11.5, x = root.x+3
      under.push(...shadow(x, half, 17, .24, 1.1))
    }
    if (s.gripping) {
      const claws = (look.edge.uRimB as number[]).map(c => c*.9+.1), alpha = css('--scrape')*1.4
      const wide = poses.grip[FP+3], high = poses.grip[FP+1]+11
      for (const m of [-wide, wide]) for (const i of [-1, 0, 1]) { const x = root.x+m+i*3.4; over.push(stroke(x, high, .7, claws, alpha, x, high+(i ? 9 : 13))) }
    }
    for (const { clip, side, start } of playing) if (clip.shed) {
      const [from, count, much, life] = clip.shed, e = t-start-from
      for (const [way,lag,reach,up,fall,ms,r] of [[-1,0,25,23,16,640,1.7],[1,118,29,18,16,590,1.4],[-1,288,22,13,26,790,1.52]].slice(0, count)) {
        const u = (e-lag*much)/(ms*life), dir = way*side
        if (u <= 0 || u >= 1) continue
        over.push(stroke((dir > 0 ? 24 : -26) + dir*reach*much*hose(u*1.1), 34 + (up*Math.sin(Math.min(1,u*1.5)*Math.PI*.62) - fall*u*u*1.5)*much, r, look.fur, .8*smooth(0,.12,u)*(1-smooth(.62,1,u))))
      }
    }
    if (thinking && !s.air && !s.lying) {
      for (const [x, y, r, x2] of [[-27,72,1.5,-27], [-32,78,2.6,-32], [-45,88,7,-37]]) over.push(stroke(x, y, r+1.2, outline, 1, x2), stroke(x, y, r, cream, 1, x2))
      for (const x of [-45, -41, -37]) over.push(stroke(x, 88, 1.35, dots))
    }
    const dpr = window.devicePixelRatio || 1, pixels = (n: number) => Math.max(1, Math.round(n*dpr))
    renderer.draw(cat.mesh, cat.verts, cat.indices, look, face, pixels(page.w), pixels(page.h), dpr, UNIT*dpr*page.k, page.x*dpr, page.y*dpr, under, over)
  }

  // ————— Inputs —————
  // Ambient states arrive as attributes from mascot.ts and winterCatCarry.ts.
  const states: Record<string, (on: boolean) => void> = {
    held() {}, falling() {}, grip() {}, carry() {}, task() {},
    napping(on) { settledAsleep = false; if (on) { asleepAt = now(); if (moves.bed && !reduced) start(moves.bed(), 1, 'ambient') } else stop('ambient') },
    thinking(on) { thinking = on },
    'paw-at-status': work,
    landed(on) { if (on) squash.v -= 5.5 },
    play(on) { if (on && !has('feather')) start(moves.pulses.stalk, el.dataset.play === 'left' ? -1 : 1, 'ambient') },
    brushed(on) { if (on && !has('petted')) start(moves.pulses.brushed, el.dataset.brushed === 'left' ? -1 : 1, 'ear') },
    bored(on) { if (on) start(moves.pulses.bored, 1, 'ambient'); else stop('ambient') },
    typing(on) { if (on && !playing.some(p => p.clip === moves.pulses.typing)) start(moves.pulses.typing, 1, 'ambient') },
    listening(on) { if (on) start(moves.pulses.listening, el.dataset.listen === 'right' ? 1 : -1, 'ambient') },
    affection(on) { if (on) start(moves.pulses.affection, css('--rub') || 1, 'ambient') },
  }
  for (const name of ['yawn', 'context-menu'] satisfies Pulse[]) states[name] = on => { if (on) start(moves.pulses[name], 1, 'ambient') }
  const observer = new MutationObserver(records => {
    for (const name of new Set(records.map(r => r.attributeName!.slice(5)))) states[name](has(name))
    wake()
  })
  observer.observe(el, { attributes: true, attributeFilter: Object.keys(states).map(name => 'data-' + name) })

  const events = new AbortController(), { signal } = events, refit = () => { page = null; wake() }
  matchMedia('(resolution: 1dppx)').addEventListener('change', refit, { signal })
  window.addEventListener('resize', refit, { signal })

  // ————— The picture may go away: a reset of the graphics process, a computer
  // that slept. The cat lives on unseen and is painted again where it is by then. —————
  const WAIT_MS = 3000
  /** Paints on a new canvas, if the browser grants one. */
  function connect() {
    const next = document.createElement('canvas'), begin = () => {
      try { renderer = createRenderer(next, animal.shader) } catch (error) { renderer = null; if (!absent && !next.getContext('webgl2')?.isContextLost()) console.warn(error) }
      if (renderer) { window.clearTimeout(timers.retry); page = null; appear(true) }
      return !!renderer
    }
    if (!begin()) return false
    next.className = 'cat3d'; next.setAttribute('aria-hidden', 'true')
    next.addEventListener('webglcontextlost', event => {
      event.preventDefault() // or it never comes back
      if (next === canvas) { renderer = null; expectBack() }
    }, { signal })
    next.addEventListener('webglcontextrestored', () => { if (next === canvas) begin() }, { signal })
    canvas?.remove(); canvas = next; el.after(next)
    return true
  }
  const expectBack = () => { if (visible) later('retry', WAIT_MS, () => { connect() || appear(false) }) }
  /** Without WebGL there is no cat. pet.tsx then gives its place back to the chat. */
  function appear(there: boolean) {
    if (absent === there) { absent = !there; el.toggleAttribute('data-absent', absent); el.dispatchEvent(new Event('presence')) }
    wake()
  }
  connect() || appear(false)

  return {
    /** Another animal starts afresh, though a nap and the posture of a task go on. Other parts only change its shape. */
    wear(next: Animal, profile: Profile, dark: boolean) {
      if (next !== animal) {
        const other = next.shader !== animal.shader
        animal = next; ({ poses, moves } = next); rig = createRig(next)
        if (!next.tones) uTone.fill(0)
        if (other) {
          const over = playing
          playing = []; posture = null; settledAsleep = false; o.fill(0); rest.fill(0); speed.fill(0); value.set(poses[has('napping') ? 'sleep' : 'sit'])
          for (const p of over) p.done?.()
          renderer?.dispose(); renderer = null
          connect() || appear(false)
          fidget()
        }
      }
      const ring = collars.indexOf(collarOf(profile))
      if (ring !== collar) charm.v += 7 // put on with a swing
      look = animal.look(profile, dark); collar = ring; wake()
    },
    front() { homing = true; wake() },
    /** Turns the seat by hand, in radians. Without an angle it is let go. */
    turn(by?: number) {
      const t = now()
      turning = by !== undefined; homing = false
      if (by !== undefined) { view.x += by; view.v = clamp(by/Math.max(.008, (t-turnedAt)/1000), -9, 9); turnedAt = t }
      else if (reduced || t-turnedAt > 60) view.v = 0
      wake()
    },
    visible(next: boolean) {
      if (next === visible) return
      visible = next
      if (!next) { halt(); playing = []; posture = null; taps = []; pointer = caret = null; cut = true; last = 0 }
      else {
        rig.rest(); blink(); fidget(); work(); wake()
        if (!renderer) absent ? connect() : expectBack()
      }
    },
    motion(value: boolean) { if (value !== reduced) { playing = []; posture = null } reduced = value; if (value) pointer = null; blink(); fidget(); wake() },
    react(name: Reaction, side: number, nap: string | undefined, done: () => void) {
      if (name === 'done') return celebrate('reaction', done, 'small')
      if (name === 'triumph') return triumph(done)
      if (name === 'soft' || name === 'firm') squash.v -= name === 'firm' ? 7 : 3
      if (name === 'belly') homing = true // it shows its belly to you, however the seat was turned
      // A stretch goes the way it already faces.
      if (name === 'extend') side = wrap(heading) > 0 ? -1 : 1
      // It sits turned to the left, so a wave only shows on that side.
      const clip = moves.reactions[name](nap, posture === 'failed')
      return start(clip, name === 'return' ? -1 : side, 'reaction', done)
    },
    act(clip: Clip, side = 1, done?: () => void) { return start(clip, side, 'reaction', done) },
    stopReaction() { stop('reaction') },
    greet(name: Greeting, side: number, done: () => void) {
      return name === 'delighted' ? celebrate('greeting', done) : start(moves.greetings[name], side, 'greeting', done)
    },
    stopGreeting() { stop('greeting') },
    touched(at: Point | null) { touch = at },
    /** Which ear is under a point of the mascot box, judged in skull space. */
    earAt(at: number, down: number) {
      const { x, y } = toCat({ x: at, y: down })
      return (['left', 'right'] as const).find((_, i) => animal.ear.hit(x-headBox.x, y-headBox.y, i ? 1 : -1, skull.yaw.x)) ?? null
    },
    hangs: () => !!animal.ear.folded,
    climbs: () => !!animal.climbs,
    swims: () => false,
    /** Within 4 px of the tail, wherever that is by now. */
    tailAt(at: number, down: number) {
      const { x, y } = toCat({ x: at, y: down })
      // The short fan of one that sits on its round bottom is behind it, all but the end: its belly is not its tail.
      if (animal.stout && Math.abs(x) < 14) return false
      return tail.some(p => Math.hypot(p[0]-x, p[1]-y) < 10)
    },
    point(x: number, y: number) {
      if (has('napping') || reduced) return
      if (!pointer || Math.hypot(pointer.x-x, pointer.y-y) > 1) { movedAt = now(); peekSide = wrap(chest.x) > 0 ? -1 : 1 }
      pointer = { x, y }; wake()
    },
    leave() { pointer = null; behind = false; wake() },
    typed(at: Point | null) {
      if (reduced) return
      const t = now(), previous = taps.at(-1)
      if (at) { caret = at; caretUntil = t+720 }
      // Tap along, alternating paws, and no faster than a cat could.
      if ((!has('reaction') || el.dataset.reaction === 'keys') && (!previous || t-previous.at > 88)) taps.push({ at: t, side: tapSide = 1-tapSide })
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
      events.abort(); observer.disconnect()
      visible = false
      halt()
      renderer?.dispose(); renderer = null; canvas?.remove()
    },
  }
}
export type Stage = ReturnType<typeof createStage>
