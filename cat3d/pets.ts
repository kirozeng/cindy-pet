// Development page: the cat and the dog side by side, enlarged and at their real size.
import { collars, presets } from '../profile.ts'
import { breeds } from './breeds.ts'
import { dream, party, pat, play, rise, shakeOff, tilt, wag } from './dogClips.ts'
import type { Clip } from './clips.ts'
import type { Coat } from './look.ts'
import { cat } from './rig.ts'
import { createStage } from './stage.ts'

const $ = (q: string) => document.querySelector<HTMLElement>(q)!
// One dog that turns into another while its stage keeps running.
const dog = { ...breeds[0].animal }, kinds = { dog, cat }
type Kind = keyof typeof kinds
let shown: Kind | 'both' = 'both', dark = matchMedia('(prefers-color-scheme: dark)').matches, breed = 0, collar: Coat['collar'] | null = null, side = 1

const pets = (['cat', 'dog'] as const).flatMap(kind => [$('#big'), $('#row')].map(room => {
  const box = document.createElement('div'), el = document.createElement('span')
  box.className = 'pet'; el.className = 'winter-mascot'; el.dataset.show = ''
  box.append(el); room.append(box)
  const stage = createStage(el, kinds[kind])
  let from: number | null = null, moved = false, tapped = 0
  box.onpointerdown = event => { from = event.clientX; moved = false; box.setPointerCapture(event.pointerId) }
  box.onpointermove = event => {
    if (from === null || !moved && Math.abs(event.clientX-from) < 6) return
    moved = true; stage.turn((event.clientX-from)*.012); from = event.clientX
  }
  box.onpointerup = box.onpointercancel = event => {
    if (moved) stage.turn()
    else if (kind === 'dog' && event.type === 'pointerup') { if (event.timeStamp-tapped < 320) act('tilt'); else act('wag'); tapped = event.timeStamp }
    from = null
  }
  return { kind, box, el, stage }
}))
const dogs = () => pets.filter(pet => pet.kind === 'dog')
// What the dog can be asked to do, by the name of its button.
const deeds: Record<string, () => Clip> = { wag, tilt: () => tilt(side), pat, play, shake: shakeOff, dream, wriggle: () => party('any', 'wriggle').clip, leap: () => party('any', 'leap').clip, whirl: () => party('any', 'whirl').clip }
type Task = 'idle' | 'running' | 'waiting' | 'failed' | 'done'
let task: Task = 'idle', asleep = false, twitch = 0
function mark() {
  for (const button of document.querySelectorAll<HTMLElement>('#tasks button')) button.setAttribute('aria-pressed', String(button.dataset.v === task))
  $('#sleep').textContent = asleep ? '叫醒' : '睡觉'
}
function act(name: string) {
  if (name === 'sleep') return sleep(!asleep)
  if (shown === 'cat') show('dog')
  if (asleep && name !== 'dream') sleep(false, true)
  if (name === 'tilt') side = -side
  for (const { stage } of dogs()) { stage.front(); stage.act(deeds[name](), side) }
}
/** Both go to bed, and both wake up in their own way. */
function sleep(next: boolean, hurried = false) {
  if (next === asleep) return
  asleep = next; window.clearTimeout(twitch)
  if (asleep) work('idle')
  for (const { kind, el, stage } of pets) {
    stage.front(); el.toggleAttribute('data-napping', asleep)
    if (!asleep && !hurried) kind === 'dog' ? stage.act(rise()) : stage.react('shake', 1, undefined, () => {})
  }
  const again = () => { act('dream'); for (const { kind, stage } of pets) if (kind === 'cat') stage.react('dream', -1, undefined, () => {}); twitch = window.setTimeout(again, 9000) }
  if (asleep) twitch = window.setTimeout(again, 5200)
  mark()
}
/** The state of a task, the way mascot.ts tells it to the stage. */
function work(next: Task) {
  if (next !== 'idle') sleep(false, true)
  task = next
  for (const { el, stage } of pets) {
    stage.front()
    if (next === 'waiting') el.dataset.knock = ''
    if (next === 'idle' || next === 'done') delete el.dataset.task; else el.dataset.task = next
    if (next === 'done') stage.react('triumph', 1, undefined, () => { if (task === 'done') { task = 'idle'; mark() } })
  }
  mark()
}
function dress() {
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  $('#theme').textContent = dark ? '浅色' : '深色'
  const { animal, coat } = breeds[breed]
  Object.assign(dog, animal, { poses: Object.assign(dog.poses, animal.poses) })
  for (const { kind, stage } of pets) { const own = kind === 'dog' ? coat : presets[0]; stage.coat({ ...own, collar: collar ?? own.collar }, dark) }
  document.querySelectorAll('#breeds button').forEach((button, i) => button.setAttribute('aria-pressed', String(i === breed)))
}
function show(next: typeof shown) {
  shown = next
  for (const { kind, box, stage } of pets) { box.hidden = shown !== 'both' && kind !== shown; stage.visible(!box.hidden && !document.hidden) }
  for (const button of document.querySelectorAll<HTMLElement>('#kind button')) button.setAttribute('aria-pressed', String(button.dataset.v === shown))
  dispatchEvent(new Event('resize')) // the stages measure their page again
}
function fit() {
  const room = $('#big'), wide = room.clientWidth/(shown === 'both' ? 2 : 1)
  room.style.setProperty('--size', Math.min(wide*.6, room.clientHeight*.6)+'px')
}
$('#kind').onclick = event => { const next = (event.target as HTMLElement).dataset.v; if (next) show(next as typeof shown) }
$('#acts').onclick = event => { const name = (event.target as HTMLElement).dataset.v; if (name) act(name) }
$('#tasks').onclick = event => { const next = (event.target as HTMLElement).dataset.v; if (next) work(next as Task) }
$('#breeds').append(...breeds.map(({ name }, i) => { const button = document.createElement('button'); button.textContent = name; button.onclick = () => { breed = i; collar = null; if (shown === 'cat') show('dog'); dress() }; return button }))
$('#collar').onclick = () => { collar = collars[(collars.indexOf(collar ?? breeds[breed].coat.collar)+1) % collars.length]; dress() }
$('#theme').onclick = () => { dark = !dark; dress() }
// Everyone keeps an eye on the mouse. A finger is only there while it touches.
addEventListener('pointermove', event => {
  if (event.pointerType !== 'mouse' || event.buttons) return
  for (const { el, stage } of pets) { const box = el.getBoundingClientRect(), k = 38/(box.width || 38); stage.point((event.clientX-box.x)*k, (event.clientY-box.y)*k) }
})
document.documentElement.addEventListener('pointerleave', () => pets.forEach(pet => pet.stage.leave()))
document.addEventListener('visibilitychange', () => show(shown))
addEventListener('resize', fit)
const still = matchMedia('(prefers-reduced-motion: reduce)'), calm = () => pets.forEach(pet => pet.stage.motion(still.matches))
still.addEventListener('change', calm); calm()
dress(); show('both'); mark()
Object.assign(window, { act, work, pets, show, look: (next: { breed?: number, dark?: boolean }) => { breed = next.breed ?? breed; dark = next.dark ?? dark; dress() } }) // for the recording script
