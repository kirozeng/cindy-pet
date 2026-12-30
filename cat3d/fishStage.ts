// The fish above the input box. Answers to the same calls as stage.ts, so mascot.ts and winterCatCarry.ts drive it
// unchanged. It has no skeleton: a posture is a handful of numbers, each on a spring, with the moves added on top.
import type { NapStage, Reaction } from './reactions.ts'
import type { Greeting } from './clips.ts'
import { blink, BLINK_MS, createFish, faceOf, FISH, jets, lookOfFish, paceOf, shapeOf, sizeOf, type Outfit, type Swim } from './fish.ts'
import { angles, channels, greetingsOf, party, patience, pulses, reactions, recover, reminders, sided, type Channel, type Move } from './fishMoves.ts'
import { createRenderer, STRIDE, TILT_Y, TILT_Z, type Fx, type Renderer } from './gl.ts'
import { rgb } from './look.ts'
import { clamp, DEG, smooth, wrap } from './math.ts'
import type { Stance } from './stances.ts'

const UNIT = 38 / 86, ORIGIN_X = 41 * UNIT, HOVER = 43
/** It shows its side: never closer to facing you than NEAREST, except in passing. */
const REST_YAW = -60, NEAREST = 44, TWO_PI = Math.PI * 2
/** Pictures a second: hanging in the water, and lying at the bottom. A move is drawn as often as the screen allows. */
const CALM_FPS = 24, STILL_FPS = 12
/** How much has to change before it is painted again: a tenth of a pixel or so, for each number that makes the picture. */
const GRAIN = { beat: .02, yaw: .003, pitch: .003, roll: .003, x: .12, y: .12, amp: .02, stroke: .03, puff: .003, stretch: .003, fold: .01, bend: .006, trail: .006 }, FACE_GRAIN = .012
/** The water it swims in, a little less than the picture in the chat. */
const WATER = { left: -93, right: 97, top: 131 }
const cream = rgb('#f6efdf'), outline = rgb('#887f82'), dots = rgb('#63575d')

type Point = { x: number, y: number }
type Slot = 'task' | 'reaction' | 'greeting' | 'ambient'
type Playing = { move: Move, side: number, start: number, slot: Slot, done?: () => void, blown: number, wet?: boolean }
type Pose = Record<Channel, number>
type Bubble = { x: number, y: number, r: number, born: number, life: number, way: number, phase: number }
const none = Object.fromEntries(channels.map(c => [c, 0])) as Pose
const rested: Pose = { ...none, amp: 1, pace: 1, stroke: 1, puff: 1, stretch: 1, open: 1, arc: 1, smile: 1 }
/** How fast each number follows, and how much it swings past. */
const rates: Partial<Record<Channel, [w: number, z: number]>> = { x: [7,.7], y: [5.4,.62], pitch: [6,.75], roll: [5.5,.7], open: [22,1], arc: [40,1], jaw: [18,1], worry: [14,1], smile: [14,1], gx: [18,1], gy: [18,1], puff: [15,.35], stretch: [15,.38], bend: [9,.7] }

function along(keys: [number, number][], t: number) {
  let i = 0
  while (i < keys.length && keys[i][0] <= t) i++
  const from = keys[i-1] ?? [0, 0], to = keys[i]
  return to ? from[1] + (to[1]-from[1])*smooth(from[0], Math.max(from[0]+1, to[0]), t) : from[1]
}

/** How long it swims at first, and then by turns swims and rests, in ms: at least, and up to so much more. */
const spells = { idle: [[1200,1000], [4200,2000], [5000,4000]], waiting: [[1200,1000], [2400,1000], [6000,3000]], napping: [[2600,0], [2200,0], [4600,0]] }
const spell = ([least, more]: number[]) => least + (more && Math.random()*more)

export function createFishStage(el: HTMLElement, wearing: Outfit) {
  let outfit = wearing, look = lookOfFish(outfit, false), size = sizeOf(outfit)
  /** Built when it is painted, for the size it has there. */
  let fish: ReturnType<typeof createFish> | null = null
  let canvas: HTMLCanvasElement | null = null, renderer: Renderer | null = null, absent = false
  let visible = false, reduced = false, frame = 0, last = 0, page: { w: number, h: number, x: number, y: number, k: number } | null = null
  const now = () => performance.now(), has = (name: string) => el.hasAttribute('data-' + name)
  const lifted = () => parseFloat(el.style.marginBottom) || 0

  const at = { ...rested, y: HOVER }, speed = { ...none }, add = { ...none }, rest = { ...none }, o = { ...none }
  let playing: Playing[] = [], cut = false, bubbles: Bubble[] = [], nextBubble = 0
  let heading = REST_YAW, strainedAt = 0, yaw = REST_YAW, yawV = 0, turnV = 0, lag = 0, beat = 0, slow = 0, lungs = 0
  const view = { x: 0, v: 0 }
  /** Left alone it swims a stretch, glides to a halt and hangs there for a while. `live` is how fast the water runs, 0 at rest. */
  const bout = { live: 1, rests: false, until: 0 }
  /** What was painted last. Nothing is painted twice, unless something from outside asked for it. */
  let painted: number[] | null = null, movedAt = -Infinity, moved = true
  /** Swimming up and down while there is nothing to look at, and what the water does to a body on its way. */
  const cruise = { side: -1, x: 0, v: 0 }, flow = { y: HOVER, rise: 0, bank: 0, free: 1 }
  /** Water thrown up from the blowhole: since when, for how long, how high. */
  let spout: { start: number, ms: number, power: number } | null = null, nextSpout = 0
  let turning = false, homing = false, turnedAt = 0
  let pointer: Point | null = null, caret: Point | null = null, caretUntil = 0
  let carryLook = { x: 0, y: 0 }, carrying = false, queued = false, heldAt = 0, freeAt = 0, above = 0, dark = false
  let posture: Stance | null = null, reminded = 0, thinking = false, mouth: Point = { x: -25, y: HOVER }, tail: Point = { x: 30, y: HOVER }

  // ————— Moves —————
  function begin(move: Move, side: number, slot: Slot, done?: () => void) {
    playing = playing.filter(p => p.slot !== slot)
    playing.push({ move, side: side < 0 ? -1 : 1, start: now(), slot, done, blown: 0 })
    cut = true; wake()
    return move.ms
  }
  function stop(slot: Slot) {
    if (!playing.some(p => p.slot === slot)) return
    playing = playing.filter(p => p.slot !== slot); cut = true; wake()
  }
  /** Which way it goes round: on from where it looks. */
  const facing = () => heading > 0 ? 1 : -1

  // The posture of an unfinished task gives way to everything else and is taken up again afterwards.
  function attend() {
    const want = (el.dataset.task ?? null) as Stance | null
    const away = has('carry') || has('napping') || playing.some(p => p.slot === 'reaction' || p.slot === 'greeting') || want !== 'running' && has('affection')
    const next = away ? null : want
    if (next === posture) return
    const was = posture
    posture = next; window.clearTimeout(timers.remind)
    if (!next) {
      if (was === 'failed' && !away && !reduced) begin(recover, 1, 'task')
      else stop('task')
      return
    }
    const fresh = has('knock')
    if (fresh) { el.removeAttribute('data-knock'); reminded = 0 }
    stop('task')
    if (reduced || next === 'done') return
    if (fresh) later('remind', 620, remind)
    else later('remind', patience(next, reminded), remind)
  }
  function remind() {
    if (!posture || posture === 'done' || !visible || reduced) return
    begin(reminders[posture], posture === 'running' ? facing() : 1, 'task')
    later('remind', patience(posture, reminded++), remind)
  }

  // ————— Clock —————
  const timers = { next: 0, retry: 0, remind: 0 }
  function later(name: keyof typeof timers, ms: number, run: () => void) { window.clearTimeout(timers[name]); timers[name] = window.setTimeout(run, ms) }
  function halt() { cancelAnimationFrame(frame); frame = 0; Object.values(timers).forEach(id => window.clearTimeout(id)) }
  function wake() { painted = null; next() }
  function next() {
    if (!visible || absent || frame || carrying) return
    window.clearTimeout(timers.next); frame = requestAnimationFrame(tick)
  }
  function tick(t: number) {
    frame = 0
    if (!visible || absent || carrying) return
    if (last && t-last < 1000/75) { frame = requestAnimationFrame(tick); return }
    const busy = render(t)
    if (reduced || frame) return
    // Calm water needs fewer pictures. Where nothing moves it only looks whether something does again.
    if (busy) frame = requestAnimationFrame(tick)
    else if (moved) later('next', 1000/(has('napping') || posture === 'failed' ? STILL_FPS : CALM_FPS) - 6, next)
    // At rest that is only worth a look now and then, and in time for the next blink.
    else later('next', bout.live || playing.length ? 1000/STILL_FPS : has('napping') ? 250 : Math.min(250, BLINK_MS - t%BLINK_MS + 8), () => tick(now()))
  }

  // ————— One frame —————
  /** How high the middle is when it touches the ledge, tilted like this. */
  const under = (pitch: number, roll = 0) => {
    const s = Math.sin(pitch*DEG), c = Math.cos(pitch*DEG), high = size.high*(1 - .12*Math.abs(Math.sin(roll*DEG)))
    return Math.hypot(size.long*s, high*c)
  }
  function goalOf(t: number): Pose {
    const g = { ...rested, y: HOVER }
    if (has('held')) {
      // It struggles, and gives up again for a moment.
      const e = t-heldAt, fight = smooth(-.1, .7, Math.sin(e/230))
      g.x = 2 - 11.7*Math.sin(heading*DEG); g.y = 69 - size.high*.92; g.amp = 1 + fight; g.pace = 1.3 + 1.7*fight; g.stroke = 1.5 + .7*fight
      g.pitch = -9 + 6*fight*Math.sin(e/92); g.roll = 6*fight*Math.sin(e/110); g.bend = .24*fight*Math.sin(e/98)
      g.stretch = 1.05; g.fold = .6; g.jaw = .3 + .4*fight; g.smile = -.6; g.gy = -.7
    } else if (has('falling')) {
      // Let go it swims down, nose first, and levels out as it gets there.
      const deep = smooth(0, 70, above)
      g.x = 2 - 11.7*Math.sin(heading*DEG)*deep + 5*deep*Math.sin((t-freeAt)/300); g.pitch = -30*deep; g.roll = 5*deep*Math.sin((t-freeAt)/300)
      g.amp = 1 + .5*deep; g.pace = 1.2 + .8*deep; g.stroke = 1 + .5*deep; g.stretch = 1 + .03*deep; g.fold = .3*deep; g.gy = -.5*deep
    } else if (has('napping')) {
      g.pitch = -4; g.roll = 7; g.y = under(4, 7) + 6; g.amp = .22; g.pace = .34; g.stroke = .25; g.fold = .6; g.open = 0
    } else if (posture === 'running') {
      g.pace = 1.7; g.amp = 1.4; g.stroke = 1.3; g.y = HOVER + 4; g.pitch = 3; g.fold = .3; g.stretch = 1.045; g.x = 8*Math.sin(t/1150)
    } else if (posture === 'waiting') {
      g.pitch = -30; g.y = under(30) + 6; g.pace = .8; g.amp = .8; g.stroke = 1.5; g.gy = -.7; g.smile = .3
    } else if (posture === 'failed') {
      g.pitch = -9; g.roll = 15; g.y = under(9, 15) + 6; g.amp = .16; g.pace = .4; g.stroke = .15; g.fold = .95; g.open = .74; g.worry = 1; g.smile = -1.5; g.gy = -1; g.bend = .10
    } else if (posture === 'done') { g.open = 0; g.arc = -1; g.jaw = .8; g.y = HOVER + 6; g.fold = -.4 }
    return g
  }

  /** Alone, asleep, or waiting for an answer. A reminder or a touch gets it going again. */
  function settle(t: number, dt: number) {
    const [first, swims, rests] = has('napping') ? spells.napping : posture === 'waiting' ? spells.waiting : spells.idle
    const alone = !reduced && (!posture || posture === 'waiting') && !turning && !has('held') && !has('falling') && !has('carry') && t > Math.max(movedAt+1200, caretUntil) && playing.every(p => p.slot === 'ambient')
    if (!alone) { bout.rests = false; bout.until = 0 }
    else if (!bout.until) bout.until = t + spell(first)
    else if (t > bout.until) {
      bout.rests = !bout.rests
      bout.until = t + spell(bout.rests ? rests : swims)
      if (!bout.rests) cruise.side *= -1 // and back again
    }
    bout.live += ((bout.rests ? 0 : 1)-bout.live)*(1-Math.exp(-dt/(bout.rests ? .6 : .25)))
    if (bout.rests && bout.live < .02) bout.live = 0
  }
  /** Eyes first. The body only follows once the eyes would have to strain. */
  function aim(t: number, dt: number) {
    const target = t < caretUntil ? caret : pointer, carried = has('carry'), idle = !target || has('napping') || reduced
    const free = idle && !carried && !reduced && !posture && !has('napping') && !has('held') && !has('falling')
    if (!free) cruise.side = facing()
    const { side } = cruise
    let want = side*-REST_YAW, lift = 0, sees = want, to = free ? side*13 : 0
    if (reduced) want = REST_YAW
    if (carried) want = side*56
    else if (!idle) {
      const dx = (target.x-ORIGIN_X)/UNIT, dy = (37-target.y)/UNIT - at.y
      // The eyes look at you, the body keeps its side to you.
      sees = clamp(Math.atan2(dx, 40)/DEG, -64, 64)
      want = (Math.abs(dx) > 16 ? Math.sign(dx) : side)*clamp(Math.atan2(Math.abs(dx), 26)/DEG, NEAREST, 68)
      lift = clamp(Math.atan2(dy, Math.hypot(dx, 46))/DEG, -40, 40)
      if (!posture) to = clamp(dx*.11, -11, 11)
    }
    // A few strokes and a long glide.
    const n = Math.max(1, Math.ceil(dt/.016)), h = dt/n
    for (let i = 0; i < n; i++) { cruise.v += ((to-cruise.x)*1.7 - 2.5*cruise.v)*h; cruise.x += cruise.v*h }
    if (reduced) cruise.x = cruise.v = 0
    const strain = Math.abs(want-heading)
    if (idle || carried) { heading = want; strainedAt = 0 }
    else if (strain > 24) { strainedAt ||= t; if (t-strainedAt > 130) heading = want }
    else strainedAt = 0
    return { sees, lift, target: idle || carried ? null : target }
  }

  function springs(goal: Pose, dt: number) {
    let energy = 0
    for (const c of channels) {
      if (reduced) { at[c] = goal[c]; speed[c] = 0; continue }
      let [w, z] = rates[c] ?? [9, .9]
      if (c === 'y' && has('napping')) { w = 2.6; z = .9 }
      if (c === 'y' && has('held')) { w = 16; z = .8 }
      if (c === 'y' && has('falling')) { w = 4; z = 1 }
      if (c === 'y' && posture === 'failed') { w = 3.4; z = .8 }
      const n = Math.max(1, Math.ceil(dt/.008)), h = dt/n
      for (let i = 0; i < n; i++) { speed[c] += ((goal[c]-at[c])*w*w - 2*z*w*speed[c])*h; at[c] += speed[c]*h }
      const much = c === 'x' || c === 'y' ? .25 : c === 'pitch' || c === 'roll' ? .15 : 4
      // Swimming on the spot is not a move.
      if (!['pace', 'amp', 'stroke', 'bend', 'x'].includes(c)) energy = Math.max(energy, Math.abs(goal[c]-at[c])*much, Math.abs(speed[c])*much*.12)
    }
    return energy
  }

  function gestures(t: number, dt: number) {
    for (const c of channels) add[c] = 0
    const ended = playing.filter(p => t-p.start >= p.move.ms)
    if (ended.length) { playing = playing.filter(p => !ended.includes(p)); cut = true }
    for (const p of playing) {
      const e = t-p.start, { keys, waves, bubbles: blow } = p.move
      for (const c in keys) add[c as Channel] += along(keys[c as Channel]!, e)*(sided.has(c as Channel) ? p.side : 1)
      for (const c in waves) {
        const [hz, power, from, to] = waves[c as Channel]!, u = (e-from)/(to-from)
        if (u > 0 && u < 1) add[c as Channel] += Math.sin((e-from)/1000*TWO_PI*hz)*power*smooth(0,.16,u)*(1-smooth(.62,1,u))*(sided.has(c as Channel) ? p.side : 1)
      }
      // Around in a circle, always the way it looks: it swims there instead of spinning on the spot.
      if (p.move.circle) {
        const { turns, wide, from, to } = p.move.circle, u = smooth(from, to, e), gone = p.side*360*turns*u, start = yaw*DEG, now = start + gone*DEG
        add.yaw += gone
        add.x += p.side*wide*(Math.cos(start)*(1 - Math.sin(Math.PI*u)**2) - Math.cos(now))
        add.y -= p.side*wide*.22*(Math.sin(now)-Math.sin(start))
      }
      while (blow && p.blown < blow.length && blow[p.blown][0] <= e) blowOut(blow[p.blown++][1], t)
      if (p.move.spout && !p.wet && e >= p.move.spout[0]) { p.wet = true; throwUp(t, p.move.spout[1], 1) }
    }
    for (const p of ended) p.done?.()
    const fade = reduced ? 0 : Math.exp(-dt/.09)
    let energy = 0
    for (const c of channels) {
      let left = cut ? o[c]-add[c] : rest[c]
      // Once around is the same as not at all.
      if (cut && angles.has(c)) left -= 360*Math.round(left/360)
      rest[c] = left*fade
      o[c] = add[c]+rest[c]
      energy = Math.max(energy, Math.abs(rest[c])*(angles.has(c) || c === 'x' || c === 'y' ? .1 : 2))
    }
    cut = false
    return energy
  }

  function throwUp(t: number, ms: number, power: number) { if (outfit.extra === 'spout') { spout = { start: t, ms, power }; nextSpout = t + 12_000 + Math.random()*8000 } }
  function blowOut(count: number, t: number) {
    for (let i = 0; i < count; i++) bubbles.push({ x: mouth.x + (Math.random()-.5)*5*(count > 1 ? 1 : 0), y: mouth.y + i*2, r: 1.5 + Math.random()*1.5, born: t + i*70, life: 1500 + Math.random()*700, way: Math.sin(turnV), phase: Math.random()*6 })
    if (bubbles.length > 14) bubbles = bubbles.slice(-14)
  }

  /** Paints the fish as it is at `t` and tells whether it is in the middle of something. */
  function render(t: number) {
    const dt = last ? clamp((t-last)/1000, 1/480, .1) : 1/60
    last = t
    if (reduced) { playing = []; bubbles = []; spout = null }
    attend()
    const held = has('held'), air = held || has('falling'), napping = has('napping')
    settle(t, dt)
    const { sees, lift, target } = aim(t, dt), goal = goalOf(t)
    if (target && !air && !posture) { goal.pitch += lift*.45; goal.y += clamp((19-target.y)*.05, -3, 4) }
    goal.bend += lag // the tail stays behind in a turn
    let energy = Math.max(springs(goal, dt), gestures(t, dt))
    if (reduced) { at.yaw = heading; yaw = heading; yawV = 0 }
    else {
      const n = Math.max(1, Math.ceil(dt/.008)), h = dt/n
      for (let i = 0; i < n; i++) { yawV += ((heading-yaw)*34 - 9.6*yawV)*h; yaw += yawV*h }
      energy = Math.max(energy, Math.abs(heading-yaw)*.05, Math.abs(yawV)*.01)
    }
    if (!turning) {
      view.x = wrap(view.x)
      if (homing || Math.abs(view.v) < 1 && Math.abs(view.x) < 16*DEG) { view.v += (-view.x*81 - 18*view.v)*Math.min(dt,.02); view.x += view.v*Math.min(dt,.02) }
      else { view.v *= Math.exp(-dt/.28); view.x += view.v*dt }
      energy = Math.max(energy, Math.abs(view.x)*(homing ? 5 : 0), Math.abs(view.v))
    }

    const front = clamp(o.front, 0, 1), pose = { ...at }
    for (const c of channels) if (c !== 'front' && c !== 'yaw') pose[c] += o[c]
    // It works to get going and glides once it is under way.
    const lying = napping || posture === 'failed', effort = lying || air || reduced ? 0 : Math.min(1, Math.abs(cruise.v)/11 + Math.abs(yawV)/150)
    pose.amp *= 1 + .55*effort; pose.pace *= 1 + .5*effort; pose.fold += .3*effort - (posture || lying || air ? 0 : .12)
    beat += dt*bout.live*paceOf(outfit)*Math.max(.1, pose.pace)*TWO_PI; slow += dt*bout.live*Math.max(.35, Math.min(1.3, at.pace)); lungs += dt*bout.live
    // The current rocks it a little, less so where it lies on the ground.
    const sea = reduced || air ? 0 : lying ? .12 : posture === 'waiting' ? .45 : 1
    const breath = lying && !reduced ? .028*Math.sin(lungs*TWO_PI/(napping ? 2.4 : 4.8)) : 0
    const facingNow = (yaw*(1-.42*front) + 5*Math.sin(slow*.55+1.2)*sea + o.yaw)*DEG + view.x
    const turned = wrap(facingNow - turnV)/dt; turnV = facingNow
    lag = reduced ? 0 : clamp(turned*.05, -.34, .34)
    // The nose goes first when it rises or sinks, and it leans into a turn.
    const soft = 1-Math.exp(-dt/.13), swims = lying || air || reduced ? 0 : 1
    flow.rise += (clamp((pose.y-flow.y)/dt, -90, 90)*swims-flow.rise)*soft; flow.y = pose.y
    flow.free += ((air ? 0 : 1)-flow.free)*(1-Math.exp(-dt/.16))
    flow.bank += (clamp(turned*3.2, -15, 15)*swims-flow.bank)*soft
    const pitch = pose.pitch + clamp(flow.rise*.24, -15, 15) + 2.4*Math.sin(slow*1.05+1)*sea, roll = pose.roll - flow.bank + 1.4*Math.sin(slow*.75)*sea
    const angle = air ? parseFloat(el.style.rotate) || 0 : 0
    const [tx, ty = 0] = (el.style.translate || '0px 0px').split(' ').map(n => parseFloat(n) || 0)
    const [px, py = .5] = air && el.style.transformOrigin ? el.style.transformOrigin.split(' ').map(n => parseFloat(n)/100) : [.5, .5]
    const rootX = tx/UNIT, rootY = (lifted()/(page?.k ?? 1)-ty)/UNIT
    // Its weight stays over the middle, whichever way it looks. It may touch the ledge, but not sink into it.
    const x = pose.x + cruise.x*flow.free + 11.7*Math.sin(facingNow) + 3.4*Math.sin(slow*.5)*sea
    const y = Math.max(pose.y + 3.2*Math.sin(slow*1.05)*sea, air ? -99 : under(pitch, roll)*(1 + (pose.puff-1)*.85) - .5)
    const flat = outfit.tail === 'fluke', recoil = 2.6*DEG*Math.min(1.6, Math.max(0, pose.amp))*Math.sin(beat+.5)
    const swim = { beat, yaw: facingNow - (flat ? 0 : recoil), pitch: pitch*DEG + (flat ? recoil : 0), roll: roll*DEG, x: rootX + x, y: rootY + y, amp: Math.max(0, pose.amp), stroke: pose.stroke, puff: pose.puff + breath, stretch: pose.stretch, fold: pose.fold, bend: pose.bend, trail: clamp(-flow.rise*.0045, -.3, .3), swung: [-angle, rootX + px*86-41, rootY + 84-py*84] as [number, number, number] }
    const reach = size.long*pose.stretch, c = Math.cos(pitch*DEG)
    mouth = { x: swim.x + Math.sin(facingNow)*c*reach, y: swim.y + Math.sin(pitch*DEG)*reach }
    tail = { x: x - Math.sin(facingNow)*c*reach*1.35, y: y - Math.sin(pitch*DEG)*reach*1.35 }

    // Now and then a bubble of its own accord, more of them at work. Asleep a slow one that grows first.
    if (!reduced && !air && t > nextBubble && bout.live > .5) {
      if (nextBubble) blowOut(1, t)
      nextBubble = t + (napping ? 9000 : posture === 'running' ? 620 : posture === 'failed' ? 8000 : 4200)*(.7+Math.random()*.6)
    }
    // And a whale has to breathe.
    if (!nextSpout) nextSpout = t + 5000
    if (!reduced && !air && !lying && !playing.length && t > nextSpout && bout.live > .5) throwUp(t, 420, .7)
    const drawn = reduced ? 1 : playing.some(p => p.move.keys?.open) || napping ? 1 : blink(t)
    // What the body has not turned yet, the eyes do.
    const watches = target && !lying && posture !== 'waiting' && !air
    const gx = .13*Math.sin(yaw*DEG) + (watches ? .34*Math.sin(clamp(sees-yaw, -90, 90)*DEG) : air ? carryLook.x*.16 : 0) + pose.gx*.17, gy = .04 + (watches ? .30*Math.sin((lift-pitch)*DEG) : 0) + pose.gy*.17
    gaze.x += (gx-gaze.x)*(reduced ? 1 : 1-Math.exp(-dt/.045)); gaze.y += (gy-gaze.y)*(reduced ? 1 : 1-Math.exp(-dt/.045))
    energy = Math.max(energy, Math.abs(gx-gaze.x)*6)
    const face = faceOf(clamp(Math.min(pose.open, drawn), 0, 1), clamp(gaze.x,-.36,.36), clamp(gaze.y,-.30,.32), clamp(pose.arc,-1,1), clamp(pose.worry,0,1), clamp(pose.jaw,0,1.1), pose.smile)
    moved = fresh(swim, face) || air || turning || !!spout || bubbles.length > 0
    if (moved) paint(t, swim, face, air)
    return playing.length > 0 && !playing.every(p => p.slot === 'ambient' && p.move === pulses.bored) || energy > .15 || turning || !!spout
  }
  const gaze = { x: -.10, y: .04 }
  /** Whether this looks any different from what is there. */
  function fresh(swim: Record<keyof typeof GRAIN, number>, face: ReturnType<typeof faceOf>) {
    const { uGaze, uOpen, uFace } = face as unknown as { uGaze: number[], uOpen: number, uFace: number[] }
    // The wave shows as much as the tail swings.
    const now = [...(Object.keys(GRAIN) as (keyof typeof GRAIN)[]).map(key => swim[key]/GRAIN[key]*(key === 'beat' ? Math.max(.15, swim.amp) : 1)), ...[...uGaze, uOpen, ...uFace].map(v => v/FACE_GRAIN)]
    if (painted && now.every((v, i) => Math.abs(v-painted![i]) < 1)) return false
    painted = now
    return true
  }

  const dot = (x: number, y: number, r: number, color: number[], alpha = 1, x2 = x, soft = 0): Fx => ({ uSeg: [x, y, x2, y], uR: r, uSoft: soft, uTint: [...color, alpha] })
  /** However long the tail and high the leap, it stays below the surface and between the edges. */
  function contain(mesh: Float32Array, end: number, hole: number[], air: boolean) {
    // In the hand it may go anywhere, as far as the picture reaches.
    const { x: ox, w, k } = page!, from = air ? 5 - ox/(UNIT*k) : WATER.left, to = air ? (w-ox)/(UNIT*k) - 5 : WATER.right
    let left = 0, right = 0, top = 0, low = Infinity
    for (let i = 0; i < end; i += STRIDE) {
      // A long tail lies down on the ground.
      if (!air && mesh[i+1] < 1) mesh[i+1] = 1 + (mesh[i+1]-1)*.15
      const x = mesh[i], y = mesh[i+1]*TILT_Y - mesh[i+2]*TILT_Z
      if (x < left) left = x
      if (x > right) right = x
      if (y > top) top = y
      if (mesh[i+1] < low) low = mesh[i+1]
    }
    // Down only as far as the ground, and a little flatter where that is not enough.
    const dx = Math.max(0, from-left) - Math.max(0, right-to), over = air ? 0 : Math.max(0, top-WATER.top)/TILT_Y, dy = Math.min(over, Math.max(0, low-1))
    const flat = over > dy ? 1 - (over-dy)/Math.max(1, top/TILT_Y-low) : 1
    const move = (at: Float32Array | number[], i: number) => { at[i] += dx; at[i+1] = low - dy + (at[i+1]-low)*flat }
    if (dx || over) { for (let i = 0; i < end; i += STRIDE) move(mesh, i); move(hole, 0) }
  }
  function fountain(t: number, x: number, y: number, over: Fx[]) {
    const { start, ms, power } = spout!, jet = jets(t-start, ms, power, x, y, look.edge.uRimA as number[], dark)
    if (jet) over.push(...jet)
    else spout = null
  }
  function paint(t: number, swim: Swim, face: ReturnType<typeof faceOf>, air: boolean) {
    if (!canvas || !renderer) return
    if (!page) {
      const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight, k = el.offsetWidth/38 || 1
      page = { w, h, x: el.offsetLeft+ORIGIN_X*k, y: h-el.offsetTop-el.offsetHeight-lifted(), k }
      fish = null
    }
    // At the size of the chat half the detail looks the same.
    fish ??= createFish(outfit, page.k > 1.5 ? 1 : .55)
    const { mesh, verts, indices, hole } = fish.build(swim), under: Fx[] = [], over: Fx[] = []
    contain(mesh, verts*STRIDE, hole, air)
    if (!air) {
      // Darker and tighter the closer it is to the ground.
      const close = 1 - clamp((swim.y-size.high)/34, 0, 1)
      under.push(dot(swim.x-9-4*close, -.5, 13+3*close, [0,0,0], .11 + .15*close, swim.x+9+4*close, 4.6))
    }
    const ring = look.edge.uRimA as number[], water = dark ? [.24,.29,.36] : [.90,.96,1]
    if (spout) fountain(t, hole[0], hole[1]*TILT_Y - hole[2]*TILT_Z, over)
    bubbles = bubbles.filter(b => t-b.born < b.life)
    for (const b of bubbles) {
      const u = (t-b.born)/b.life
      if (u <= 0) continue
      const drift = b.x + 2.2*Math.sin(u*7+b.phase) + 13*b.way*(1-Math.exp(-u*7)), bx = air ? drift : clamp(drift, WATER.left+3, WATER.right-3), by = Math.min(b.y + 3 + u*46, 131), r = b.r*Math.min(1, u*7), alpha = (1 - u**4)*(1-smooth(118,130,by))
      over.push(dot(bx, by, r+1.1, ring, alpha), dot(bx, by, r, water, alpha))
    }
    if (thinking && !air) {
      const m = mouth.x < 0 ? -1 : 1
      for (const [bx, by, r, x2] of [[27,74,1.5,27], [32,80,2.6,32], [45,90,7,37]]) over.push(dot(bx*m, by, r+1.2, outline, 1, x2*m), dot(bx*m, by, r, cream, 1, x2*m))
      for (const bx of [45, 41, 37]) over.push(dot(bx*m, 90, 1.35, dots))
    }
    const dpr = window.devicePixelRatio || 1, pixels = (n: number) => Math.max(1, Math.round(n*dpr))
    renderer.draw(mesh, verts, indices, look, face, pixels(page.w), pixels(page.h), dpr, UNIT*dpr*page.k, page.x*dpr, page.y*dpr, under, over)
  }

  // ————— Inputs —————
  const pulse = (move: Move) => (on: boolean) => { if (on && !reduced) begin(move, 1, 'ambient') }
  const states: Record<string, (on: boolean) => void> = {
    falling(on) { if (on) freeAt = now() }, carry() {}, task() {},
    held(on) { if (on) heldAt = now() },
    napping(on) { if (!on) stop('ambient') },
    thinking(on) { thinking = on },
    bored(on) { on ? pulse(pulses.bored)(on) : stop('ambient') },
    yawn: pulse(pulses.yawn), typing: pulse(pulses.typing), listening: pulse(pulses.listening), 'context-menu': pulse(pulses.startle),
    affection(on) { if (on) begin(pulses.affection, parseFloat(el.style.getPropertyValue('--rub')) || 1, 'ambient') },
  }
  const observer = new MutationObserver(records => {
    for (const name of new Set(records.map(r => r.attributeName!.slice(5)))) states[name](has(name))
    wake()
  })
  observer.observe(el, { attributes: true, attributeFilter: Object.keys(states).map(name => 'data-' + name) })
  const events = new AbortController(), { signal } = events, refit = () => { page = null; wake() }
  matchMedia('(resolution: 1dppx)').addEventListener('change', refit, { signal })
  window.addEventListener('resize', refit, { signal })

  // ————— The picture may go away and come back, as in stage.ts —————
  function connect() {
    const next = document.createElement('canvas'), open = () => {
      try { renderer = createRenderer(next, FISH) } catch (error) { renderer = null; if (!next.getContext('webgl2')?.isContextLost()) console.warn(error) }
      if (renderer) { window.clearTimeout(timers.retry); page = null; appear(true) }
      return !!renderer
    }
    if (!open()) return false
    next.className = 'cat3d'; next.setAttribute('aria-hidden', 'true')
    next.addEventListener('webglcontextlost', event => { event.preventDefault(); if (next === canvas) { renderer = null; expectBack() } }, { signal })
    next.addEventListener('webglcontextrestored', () => { if (next === canvas) open() }, { signal })
    canvas?.remove(); canvas = next; el.after(next)
    return true
  }
  const expectBack = () => { if (visible) later('retry', 3000, () => { connect() || appear(false) }) }
  function appear(there: boolean) {
    if (absent === there) { absent = !there; el.toggleAttribute('data-absent', absent); el.dispatchEvent(new Event('presence')) }
    wake()
  }
  connect() || appear(false)

  return {
    dress(next: Outfit, night: boolean) {
      if (shapeOf(next) !== shapeOf(outfit)) { fish = null; size = sizeOf(next) }
      outfit = next; dark = night; look = lookOfFish(next, night); wake()
    },
    front() { homing = true; wake() },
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
      if (!next) { halt(); playing = []; bubbles = []; posture = null; pointer = caret = null; cut = true; last = 0 }
      else { wake(); if (!renderer) absent ? connect() : expectBack() }
    },
    motion(value: boolean) { if (value !== reduced) { playing = []; posture = null; cut = true } reduced = value; if (value) pointer = null; wake() },
    react(name: Reaction, side: number, nap: NapStage | undefined, done: () => void) {
      if (name === 'done') return begin(party('small'), facing(), 'reaction', done)
      if (name === 'triumph') return begin(party('big'), facing(), 'reaction', () => { begin(party('big'), facing(), 'reaction', done) })
      const round = name === 'chase' || name === 'nest'
      return begin(reactions[name](nap), round ? facing() : side, 'reaction', done)
    },
    stopReaction() { stop('reaction') },
    greet(name: Greeting, side: number, done: () => void) {
      if (name === 'delighted') return begin(party(), facing(), 'greeting', done)
      return begin(greetingsOf(outfit.extra)[name], name === 'knead' ? facing() : side, 'greeting', done)
    },
    stopGreeting() { stop('greeting') },
    touched(_at: Point | null) {},
    earAt: (_x: number, _y: number): 'left' | 'right' | null => null,
    hangs: () => false,
    climbs: () => false,
    swims: () => true,
    tailAt(x: number, y: number) { return Math.hypot((x-ORIGIN_X)/UNIT-tail.x, (37-y)/UNIT-tail.y) < 16 },
    point(x: number, y: number) {
      if (has('napping') || reduced) return
      if (!pointer || Math.hypot(pointer.x-x, pointer.y-y) > 1) movedAt = now()
      pointer = { x, y }; wake()
    },
    leave() { pointer = null; wake() },
    typed(where: Point | null) { if (!reduced && where) { caret = where; caretUntil = now()+720; wake() } },
    carryLook(x: number, y: number) { carryLook = { x, y } },
    carry(_x: number, y: number) {
      above = -y
      if (!carrying) { carrying = true; cancelAnimationFrame(frame); frame = 0; window.clearTimeout(timers.next) }
      if (queued) return
      queued = true
      queueMicrotask(() => { queued = false; if (visible && !absent && carrying) render(now()) })
    },
    drop() { carrying = false; wake() },
    dispose() { events.abort(); observer.disconnect(); visible = false; halt(); renderer?.dispose(); renderer = null; canvas?.remove() },
  }
}
